<?php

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
include_once 'withdraw_window.php';

// Use $_POST to retrieve form data since the frontend is sending FormData (multipart/form-data)
$userId = $_POST['user_id'] ?? null;
$withdrawMethod = $_POST['withdrawMethod'] ?? null;
$withdrawAmount = $_POST['withdrawAmount'] ?? null;
$accountPassword = $_POST['accountPassword'] ?? null;
$phoneNumber = $_POST['phoneNumber'] ?? null;
$accountNumber = $_POST['accountNumber'] ?? null;

// Validate required fields
if (!$userId || !$withdrawMethod || !$withdrawAmount || !$accountPassword) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Required fields are missing.'
    ]);
    exit;
}

// Verify user password (hashed in the database)
try {
    $stmt = $pdo->prepare("SELECT password FROM users WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($accountPassword, $user['password'])) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Incorrect password.'
        ]);
        exit;
    }

    $window = getWithdrawWindow($pdo, $userId);
    if (!$window['is_open']) {
        echo json_encode([
            'status' => 'error',
            'message' => $window['opens_at']
                ? 'Withdrawals for your ' . ucfirst($window['cycle']) . ' cycle are not open right now.'
                : 'The withdrawal date for your cycle has not been announced yet.',
            'withdraw_window' => $window
        ]);
        exit;
    }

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
    $amountW = $withdrawAmount + $withdrawAmount * 0.01;
    $totalBalance = $totalInterest + $totalDeposit - $totalWithdraw;

    if ($totalBalance < $amountW) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Insufficient balance.'
        ]);
        exit;
    }

    // For mobile-money withdrawals, fetch user's registered phone number
    if ($withdrawMethod === 'mobile-money') {
        $stmtUser = $pdo->prepare("SELECT phone_number FROM users WHERE user_id = :userId");
        $stmtUser->bindParam(':userId', $userId, PDO::PARAM_INT);
        $stmtUser->execute();
        $userRow = $stmtUser->fetch(PDO::FETCH_ASSOC);
        if (!$userRow || empty($userRow['phone_number'])) {
            echo json_encode([
                'status' => 'error',
                'message' => 'Could not fetch user phone number for withdrawal.'
            ]);
            exit;
        }
        $userPhone = $userRow['phone_number'];
        if (strpos($userPhone, '+') !== 0) {
            $userPhone = '+' . ltrim($userPhone, '+');
        }

        // Prepare payment API call
        $account_no = 'REL4F0B5510CF'; // TODO: Replace with your business account number
        $api_key = '5a45e516458d74.zwsjHt9bULeBfrzWWTPhdg'; // TODO: Replace with your real API key
        $reference = substr(md5(uniqid('withdraw'.$userId, true)), 0, 20);
        $currency = 'UGX';
        $description = 'Withdraw to User (User ID: ' . $userId . ')';
        $payload = json_encode([
            'account_no' => $account_no,
            'reference' => $reference,
            'msisdn' => $userPhone,
            'currency' => $currency,
            'amount' => (float)$withdrawAmount,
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
        // Insert the withdrawal record as completed
        $status = 'completed';
        $date = date('Y-m-d H:i:s');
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
        $stmt->bindParam(':amount', $amountW, PDO::PARAM_STR);
        $stmt->bindParam(':mm', $userPhone, PDO::PARAM_STR);
        $stmt->bindParam(':status', $status, PDO::PARAM_STR);
        $stmt->bindParam(':created', $date, PDO::PARAM_STR);
        $stmt->bindParam(':allocated', $allocated, PDO::PARAM_STR);

        
        if ($stmt->execute()) {
            echo json_encode([
                'status' => 'success',
                'message' => 'Withdraw submitted and processed successfully.',
                'relworx_message' => relworx_success_message($payment_result),
                'reference' => $reference,
                'payment_response' => $payment_result
            ]);
        } else {
            echo json_encode([
                'status' => 'failed',
                'message' => 'Withdraw insert failed after payment succeeded.',
                'error_code' => $errorInfo[0],
                'driver_error_code' => $errorInfo[1],
                'driver_error_message' => $errorInfo[2]
            ]);
        }
    } else {
        // For other methods (e.g., bank), keep existing logic
        $amount = $withdrawAmount;
        $status = 'pending';
        $date = date('Y-m-d H:i:s');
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
            echo json_encode([
                'status' => 'success',
                'message' => 'Withdraw submitted successfully.'
            ]);
        } else {
            echo json_encode([
                'status' => 'failed',
                'message' => 'Withdraw insert failed.'
            ]);
        }
    }
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
