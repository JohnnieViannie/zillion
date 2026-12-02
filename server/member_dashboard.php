<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include 'config.php';
require_once 'channel_lib.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$data = json_decode(file_get_contents('php://input'), true);
$member_id = $data['member_id'] ?? null;

if (!$member_id) {
    echo json_encode(['status' => 'error', 'message' => 'member_id is required']);
    exit();
}

try {
    // 1. Get the group_id for this member
    $stmt = $pdo->prepare('SELECT group_id FROM members WHERE id = :id');
    $stmt->bindParam(':id', $member_id, PDO::PARAM_INT);
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    $group_id = $row['group_id'] ?? null;

    if (!$group_id) {
        echo json_encode(['status' => 'error', 'message' => 'No group_id found for this member']);
        exit();
    }

    // 2. Use group_id as user_id to fetch all activity
    $deposits = [];
    $withdrawals = [];
    $loans = [];
    $loan_payments = [];

    // Deposits
    $stmt2 = $pdo->prepare('SELECT * FROM deposit WHERE user_id = :user_id');
    $stmt2->bindParam(':user_id', $group_id, PDO::PARAM_INT);
    $stmt2->execute();
    $deposits = zillion_tag_deposits($stmt2->fetchAll(PDO::FETCH_ASSOC));

    // Withdrawals
    $stmt2 = $pdo->prepare('SELECT * FROM withdraw WHERE user_id = :user_id');
    $stmt2->bindParam(':user_id', $group_id, PDO::PARAM_INT);
    $stmt2->execute();
    $withdrawals = $stmt2->fetchAll(PDO::FETCH_ASSOC);

    // Loans
    $stmt2 = $pdo->prepare('SELECT * FROM loan WHERE user_id = :user_id');
    $stmt2->bindParam(':user_id', $group_id, PDO::PARAM_INT);
    $stmt2->execute();
    $loans = $stmt2->fetchAll(PDO::FETCH_ASSOC);

    // Loan payments
    $stmt2 = $pdo->prepare('SELECT * FROM pay_loan WHERE user_id = :user_id');
    $stmt2->bindParam(':user_id', $group_id, PDO::PARAM_INT);
    $stmt2->execute();
    $loan_payments = $stmt2->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'group_id' => $group_id,
        'deposits' => $deposits,
        'withdrawals' => $withdrawals,
        'loans' => $loans,
        'loan_payments' => $loan_payments
    ]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
} 