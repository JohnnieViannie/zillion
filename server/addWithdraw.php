<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');


    // Handle preflight requests
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method == "OPTIONS") {
        header("HTTP/1.1 200 OK");
        die();
    }

    // Include the database configuration file
    include 'config.php';

    // Enable exceptions for PDO errors
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$input = json_decode(file_get_contents('php://input'), true);

if (!isset($input['phone']) || !isset($input['amount']) || floatval($input['amount']) <= 0) {
    echo json_encode(['status' => 'failed', 'message' => 'Invalid phone number or amount.']);
    exit;
}

$phone = $input['phone'];
$amount = floatval($input['amount']);
$transactionType = 'Withdraw';

try {
    // Prepare the SQL statement to get the user ID based on the phone number
    $stmt = $pdo->prepare("SELECT user_id FROM users WHERE phone_number = :phone");
    $stmt->bindParam(':phone', $phone, PDO::PARAM_STR);
    $stmt->execute();

    // Fetch the user ID
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user === false) {
        // No user found with that phone number
        echo json_encode(['status' => 'failed', 'message' => 'User with that phone number is not registered.']);
        exit;
    }

    $userId = $user['user_id'];
 $date = date('d:m:Y');
 $status = "success";
     // Fetch total deposits
    $stmt = $pdo->prepare("SELECT SUM(deposit_amount) AS total_deposit FROM deposit WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $totalDeposit = $stmt->fetch(PDO::FETCH_ASSOC)['total_deposit'] ?? 0;

    // Fetch total interest
    $stmt = $pdo->prepare("
        SELECT 
            COALESCE(SUM(amount), 0) AS total_interest
        FROM fund_payout 
        WHERE user_id = :id
    ");
    $stmt->bindParam(':id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $totalInterest = $stmt->fetch(PDO::FETCH_ASSOC)['total_interest'] ?? 0;

    // Fetch total withdrawals
    $stmt = $pdo->prepare("SELECT SUM(amount) AS total_withdraw FROM withdraw WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $totalWithdraw = $stmt->fetch(PDO::FETCH_ASSOC)['total_withdraw'] ?? 0;

    // Calculate the total balance
    $totalBalance = $totalInterest + $totalDeposit - $totalWithdraw;

    if ($totalBalance < $amount) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Insufficient balance.'
        ]);
        exit;
    }

    // Prepare payment API call (like in admin_withdraw.php)
    $account_no = 'REL4F0B5510CF';
    $api_key = '5a45e516458d74.zwsjHt9bULeBfrzWWTPhdg';
    $reference = substr(md5(uniqid('withdraw'.$userId, true)), 0, 20);
    $currency = 'UGX';
    $description = 'Withdrawal for user ' . $userId;
    $userPhone = $phone;
    if (strpos($userPhone, '+') !== 0) {
        $userPhone = '+' . ltrim($userPhone, '+');
    }
    $payload = json_encode([
        'account_no' => $account_no,
        'reference' => $reference,
        'msisdn' => $userPhone,
        'currency' => $currency,
        'amount' => (float)$amount,
        'description' => $description
    ]);
    require_once __DIR__ . '/relworx_lib.php';
    $ch = curl_init('https://payments.relworx.com/api/mobile-money/send-payment');
    relworx_set_timeouts($ch);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Accept: application/vnd.relworx.v2',
        'Authorization: Bearer ' . $api_key
    ]);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
    $api_response = curl_exec($ch);
    $curl_error = curl_error($ch);
    curl_close($ch);
    $payment_result = json_decode($api_response, true);

    if ($curl_error || !$payment_result || !isset($payment_result['success']) || !$payment_result['success']) {
        echo json_encode([
            'status' => 'error',
            'message' => relworx_error_message($payment_result, $curl_error, $api_response),
            'payment_response' => $payment_result,
            'payment_error' => $curl_error
        ]);
        exit;
    }
    $stmtGroup = $pdo->prepare("SELECT COUNT(*) as count FROM members WHERE group_id = :user_id");
    $stmtGroup->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmtGroup->execute();
    $groupResult = $stmtGroup->fetch(PDO::FETCH_ASSOC);
    $isGroupLeader = $groupResult['count'] > 0;

    // Prepare deposit insertion with allocated status
    $allocated = $isGroupLeader ? 0 : '';
    // Now insert the withdraw into the withdraw table
    $stmt = $pdo->prepare("INSERT INTO  withdraw(user_id, amount,mm, created, status,allocated) VALUES (:user_id, :amount,:mm, :created, :status,:allocated)");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':amount', $amount, PDO::PARAM_STR);
    $stmt->bindParam(':mm', $phone, PDO::PARAM_STR);
    $stmt->bindParam(':status', $status, PDO::PARAM_STR);
    $stmt->bindParam(':created', $date, PDO::PARAM_STR);
    $stmt->bindParam(':allocated', $allocated, PDO::PARAM_STR);

    if ($stmt->execute()) {
        echo json_encode(['status' => 'success', 'message' => 'Withdraw successful.', 'relworx_message' => relworx_success_message($payment_result), 'reference' => $reference]);
        $transactionId  = $pdo->lastInsertId();
        // Prepare data for off_transaction.php
        $data['user_id'] = $userId;
        $data['type'] = 'user_withdrawal';
        $data['amount'] = $amount;
        $data['reference'] = $reference;
        $data['msisdn'] = $userPhone;
        $data['currency'] = $currency;
        $relworx_response = [
            'message' => $payment_result['message'] ?? '',
            'internal_reference' => $payment_result['internal_reference'] ?? null
        ];
        include 'off_transaction.php';
        include 'transaction.php';
        ///check of user has deposit receipt 
    } else {
        echo json_encode(['status' => 'failed', 'message' => 'Failed to process the withdraw.']);
    }

} catch (PDOException $e) {
    // Catch any PDO exceptions and return an error message
    echo json_encode(['status' => 'failed', 'message' => 'Database error: ' . $e->getMessage()]);
}
