<?php
ini_set('display_errors', 0);
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?: [];
$loanId = $input['loan_id'] ?? null;
$email = trim((string) ($input['email'] ?? ''));
$password = (string) ($input['password'] ?? '');

if (!$loanId || $email === '' || $password === '') {
    echo json_encode(['status' => 'error', 'message' => 'Loan and admin password are required.']);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT password, user_type FROM users WHERE email = :email");
    $stmt->execute([':email' => $email]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$admin || !password_verify($password, $admin['password'])) {
        echo json_encode(['status' => 'error', 'message' => 'Incorrect password.']);
        exit;
    }
    if (($admin['user_type'] ?? '') !== 'admin') {
        echo json_encode(['status' => 'error', 'message' => 'Only admins can delete loans.']);
        exit;
    }

    $stmt = $pdo->prepare("SELECT id FROM loan WHERE id = :id");
    $stmt->execute([':id' => $loanId]);
    if (!$stmt->fetchColumn()) {
        echo json_encode(['status' => 'error', 'message' => 'Loan not found.']);
        exit;
    }

    $pdo->beginTransaction();

    $stmt = $pdo->prepare("DELETE FROM pay_loan WHERE loan_id = :id");
    $stmt->execute([':id' => $loanId]);
    $paymentsDeleted = $stmt->rowCount();

    // Renewals that pointed at this loan become standalone loans.
    $stmt = $pdo->prepare("UPDATE loan SET renewed_from = NULL WHERE renewed_from = :id");
    $stmt->execute([':id' => $loanId]);

    $stmt = $pdo->prepare("DELETE FROM loan WHERE id = :id");
    $stmt->execute([':id' => $loanId]);

    $pdo->commit();

    echo json_encode([
        'status' => 'success',
        'message' => 'Loan deleted.',
        'payments_deleted' => $paymentsDeleted,
    ]);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
