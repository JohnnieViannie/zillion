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
    if (isset($data['loanId']) && isset($data['status'])) {
        
        $loanId = $data['loanId'];
        $status = 'ongoing';
        $date = date('d:m:Y');
        $transactionType = 'loan';
        $transactionId = $data['loanId'];
        
        try {
            // Fetch user_id from loan table based on loanId
            $stmt = $pdo->prepare("SELECT user_id, amount FROM loan WHERE id = :loanId");
            $stmt->bindParam(':loanId', $loanId, PDO::PARAM_INT);
            $stmt->execute();
            $user = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$user) {
                // Handle case where no user is found for the given loanId
                echo json_encode([
                    'status' => 'error',
                    'message' => 'No user found for the given loan ID'
                ]);
                exit;
            }

            $userId = $user['user_id'];
             $amount = $user['amount'];

            // Fetch user's phone number from users table
            $stmtUser = $pdo->prepare("SELECT * FROM users WHERE user_id = :userId");
            $stmtUser->bindParam(':userId', $userId, PDO::PARAM_INT);
            $stmtUser->execute();
            $userRow = $stmtUser->fetch(PDO::FETCH_ASSOC);
            $name   = $userRow['last_name'];
           $fname = $userRow['first_name'];
           $name = "{$lname}{$fname}";
           $phone = $userRow['phone_number'];
           $email = $userRow['email'];
            if (!$userRow || empty($userRow['phone_number'])) {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Could not fetch user phone number for payment.'
                ]);
                exit;
            }
            $userPhone = $userRow['phone_number'];
            // Ensure phone number starts with '+'
            if (strpos($userPhone, '+') !== 0) {
                $userPhone = '+' . ltrim($userPhone, '+');
            }

            // Prepare payment API call
            $account_no = 'REL4F0B5510CF'; // TODO: Replace with your real business account number
            $api_key = '5a45e516458d74.zwsjHt9bULeBfrzWWTPhdg'; // TODO: Replace with your real API key
            $reference = substr(md5(uniqid('loan'.$loanId, true)), 0, 20); // 20-char unique ref
            $currency = 'UGX'; // Set as needed
            $description = 'Send Payment to Loan User (Loan ID: ' . $loanId . ')';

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

            // If payment is successful, update loan status and log transaction
            $stmt = $pdo->prepare("UPDATE loan SET status = :status, created = :updatedDate, approved = '1' WHERE id = :loanId");
            $stmt->bindParam(':status', $status);
            $stmt->bindParam(':updatedDate', $date);
            $stmt->bindParam(':loanId', $loanId);

            // Only update loan status if payment API response matches the expected structure
            if (
                
                $payment_result['success'] === true 
               
            ) {
                $stmt = $pdo->prepare("UPDATE loan SET status = :status, created = :updatedDate, approved = '1' WHERE id = :loanId");
                $stmt->bindParam(':status', $status);
                $stmt->bindParam(':updatedDate', $date);
                $stmt->bindParam(':loanId', $loanId);
                if ($stmt->execute()) {
                    // Include the transaction script to log the transaction after successful loan update
                   include'loan_sent_to_user_note.php';
                    echo json_encode([
                        'status' => 'success',
                        'message' => 'Payment sent to '.$userPhone.', loan status updated, and transaction logged successfully',
                        'relworx_message' => relworx_success_message($payment_result),
                        'reference' => $reference,
                        'payment_response' => $payment_result
                    ]);

                    
                } else {
                    echo json_encode([
                        'status' => 'error',
                        'message' => 'Payment sent but failed to update loan status'
                    ]);
                }
            } else {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Payment API failed or did not return the expected response',
                    'payment_response' => $payment_result
                ]);
            }
        } catch (PDOException $e) {
            // Handle database errors
            echo json_encode([
                'status' => 'error',
                'message' => 'PDO Exception: ' . $e->getMessage()
            ]);
        }
    } else {
        // Handle missing data
        echo json_encode([
            'status' => 'error',
            'message' => 'Loan ID or status not provided'
        ]);
    }
} else {
    // Handle unsupported request methods
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid request method'
    ]);
}
?>
