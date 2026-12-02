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

$data = json_decode(file_get_contents('php://input'), true);

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (isset($data['password']) && isset($data['mobileMoneyNumber']) && isset($data['amount'])) {
        
        $password = $data['password'];
        $phone = $data['mobileMoneyNumber'];
        $amount = filter_var($data['amount'], FILTER_SANITIZE_NUMBER_FLOAT, FILTER_FLAG_ALLOW_FRACTION);
        
        try {
            // Validate admin password first (use a fixed admin phone or email)
            $adminPhone = 'admin'; // or your real admin phone number
            $stmt = $pdo->prepare("SELECT password FROM users WHERE phone_number = :adminPhone");
            $stmt->bindParam(':adminPhone', $phone, PDO::PARAM_STR);
            $stmt->execute();
            $admin = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$admin || !password_verify($password, $admin['password'])) {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Invalid admin password'
                ]);
                exit;
            }

            // Use $phone (from mobileMoneyNumber) as the recipient
            $userPhone = $phone;
            $userName = "Admin Withdrawal";

            // Ensure phone number starts with '+'
            if (strpos($userPhone, '+') !== 0) {
                $userPhone = '+' . ltrim($userPhone, '+');
            }

            // Offline: cash already taken by hand. Record it only, no mobile money payout.
            if (($data['method'] ?? 'online') === 'offline') {
                $reference = substr(md5(uniqid('offline_admin', true)), 0, 20);
                $data['user_id'] = 2;
                $data['type'] = 'admin_withdrawal_offline';
                $data['amount'] = $amount;
                $data['status'] = 'success';
                $data['reference'] = $reference;
                $data['msisdn'] = $userPhone;
                $data['currency'] = 'UGX';
                $data['provider'] = 'offline';
                $relworx_response = ['message' => 'Offline admin withdrawal (cash)', 'internal_reference' => null];
                include 'off_transaction.php';

                echo json_encode([
                    'status' => 'success',
                    'message' => 'Offline withdrawal of UGX ' . number_format((float) $amount) . ' recorded. No money was sent.',
                    'user_name' => $userName,
                ]);
                exit;
            }

            // Prepare payment API call
            $account_no = 'REL4F0B5510CF';
            $api_key = '5a45e516458d74.zwsjHt9bULeBfrzWWTPhdg';
            $reference = substr(md5(uniqid('withdraw'.$userId, true)), 0, 20);
            $currency = 'UGX';
            $description = 'Withdrawal for ' . $userName . ' (User ID: ' . $userId . ')';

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

            // Return success response
            if ($payment_result['success'] === true) {
                // Prepare data for off_transaction.php
                $data['user_id'] = 2; // Set to null or actual admin user id if available
                $data['type'] = 'admin_withdrawal';
                $data['amount'] = $amount;
                $data['status'] = 'success';
                $data['reference'] = $reference;
                $data['msisdn'] = $userPhone;
                $data['currency'] = $currency;
                $relworx_response = [
                    'message' => $payment_result['message'] ?? '',
                    'internal_reference' => $payment_result['internal_reference'] ?? null
                ];
                include 'off_transaction.php';

                echo json_encode([
                    'status' => 'success',
                    'message' => 'Withdrawal of UGX ' . number_format($amount) . ' sent to ' . $userPhone . ' successfully',
                    'user_name' => $userName,
                    'relworx_message' => relworx_success_message($payment_result),
                    'reference' => $reference,
                    'payment_response' => $payment_result
                ]);
                
            } else {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Payment API failed or did not return the expected response',
                    'payment_response' => $payment_result
                ]);
            }
        } catch (PDOException $e) {
            echo json_encode([
                'status' => 'error',
                'message' => 'PDO Exception: ' . $e->getMessage()
            ]);
        }
    } else {
        echo json_encode([
            'status' => 'error',
            'message' => 'Password, phone number, and amount are required'
        ]);
    }
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid request method'
    ]);
}
?> 