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
$userId = $input['user_id'] ?? null;
$cycle = $input['withdraw_cycle'] ?? null;

if (!$userId) {
    echo json_encode(['status' => 'error', 'message' => 'user_id is required']);
    exit;
}

$sets = [];
$params = [':user_id' => $userId];
if ($cycle !== null) {
    if (!in_array($cycle, ['april', 'october'], true)) {
        echo json_encode(['status' => 'error', 'message' => 'withdraw_cycle must be april or october']);
        exit;
    }
    $sets[] = 'withdraw_cycle = :cycle';
    $params[':cycle'] = $cycle;
}
// Optional profile edits from the admin "Manage member" window.
foreach (['first_name', 'last_name', 'email', 'phone_number', 'gender'] as $field) {
    if (array_key_exists($field, $input)) {
        $value = trim((string) $input[$field]);
        if ($value === '' && $field !== 'gender') {
            echo json_encode(['status' => 'error', 'message' => str_replace('_', ' ', $field) . ' cannot be empty']);
            exit;
        }
        $sets[] = "$field = :$field";
        $params[":$field"] = $value;
    }
}
if (!$sets) {
    echo json_encode(['status' => 'error', 'message' => 'Nothing to update']);
    exit;
}

try {
    $stmt = $pdo->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE user_id = :user_id');
    $stmt->execute($params);

    $stmt = $pdo->prepare("SELECT user_id, first_name, last_name, email, phone_number, gender, withdraw_cycle FROM users WHERE user_id = :user_id");
    $stmt->execute([':user_id' => $userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode(['status' => 'error', 'message' => 'User not found']);
        exit;
    }

    echo json_encode(['status' => 'success', 'message' => 'Member updated', 'user' => $user]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
