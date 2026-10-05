<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$data = json_decode(file_get_contents('php://input'), true);

// Validate required fields
if (empty($data['user_id']) || empty($data['amount']) || empty($data['password'])) {
    echo json_encode(['status' => 'error', 'message' => 'Missing user_id, amount, or password.']);
    exit;
}

$user_id = $data['user_id'];
$amount = $data['amount'];
$password = $data['password'];
$email = $data['email'];

// Validate user and password
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
$userPhone =$user['phone_number'];

if (!$user) {
    echo json_encode(['status' => 'error', 'message' => 'User not found.']);
    exit;
}

// Assuming passwords are stored hashed (recommended)
if (!password_verify($password, $user['password'])) {
    echo json_encode(['status' => 'error', 'message' => 'Invalid password.']);
    exit;
}

// Insert interest payment
$stmt = $pdo->prepare('INSERT INTO fund_payout(user_id, amount, created) VALUES (?, ?, NOW())');

if ($stmt->execute([$user_id, $amount])) {
    echo json_encode(['status' => 'success', 'message' => 'Interest payment recorded.']);
    $reference = date('YmdHis') . '_zillion_interest';
    $data['user_id'] = $user_id;
    $data['type'] = 'interest payment';
    $data['amount'] = $amount;
    $data['reference'] = $reference;
    $data['msisdn'] = $userPhone;
    $data['currency'] = 'UGX';
    $relworx_response = [
        'message' => 'transaction was successful',
        'internal_reference' => null
    ];

    include 'off_transaction.php';
} else {
    echo json_encode(['status' => 'error', 'message' => 'Failed to record interest payment.']);
} 