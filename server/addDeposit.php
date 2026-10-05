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
$transactionType = 'Deposit';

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
    $stmtGroup = $pdo->prepare("SELECT COUNT(*) as count FROM members WHERE group_id = :user_id");
    $stmtGroup->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmtGroup->execute();
    $groupResult = $stmtGroup->fetch(PDO::FETCH_ASSOC);
    $isGroupLeader = $groupResult['count'] > 0;

    // Prepare deposit insertion with allocated status
    $allocated = $isGroupLeader ? 0 : ''; // Set allocated to 0 if user is a group leader, else 1
    $date = date('Y-m-d H:i:s');
    // Now insert the deposit into the deposit table
    $stmt = $pdo->prepare("INSERT INTO deposit (user_id, deposit_amount, date, allocated) VALUES (:user_id, :amount, :created, :allocated)");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':amount', $amount, PDO::PARAM_STR);
    $stmt->bindParam(':created', $date, PDO::PARAM_STR);
    $stmt->bindParam(':allocated', $allocated, PDO::PARAM_INT);
    if ($stmt->execute()) {
        echo json_encode(['status' => 'success', 'message' => 'Deposit successful.']);
       
        $transactionId  = $pdo->lastInsertId();
        $date = date('Y-m-d H:i:s');
        include 'transaction.php';
        $reference = date('YmdHis') . '_zillion_interest';
        $data['user_id'] = $userId;
        $data['type'] = 'Deposit';
        $data['amount'] = $amount;
        $data['reference'] = $reference;
        $data['msisdn'] = '+256 773 173315';
        $data['currency'] = 'UGX';
        $relworx_response = [
            'message' => 'transaction was successful',
            'internal_reference' => null
        ];

        include 'off_transaction.php';
        ///check of user has deposit receipt 
        $stmt = $pdo->prepare("SELECT user_id FROM deposit_reciept WHERE user_id = :user_id AND status= '0'");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_STR);
    $stmt->execute();
    $path = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($path === false) {}else{
      
              $stmt = $pdo->prepare("UPDATE  deposit_reciept set status= '1' WHERE user_id = :user_id ");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_STR);
    $stmt->execute();
    }
    
    } else {
        echo json_encode(['status' => 'failed', 'message' => 'Failed to process the deposit.']);
    }

} catch (PDOException $e) {
    // Catch any PDO exceptions and return an error message
    echo json_encode(['status' => 'failed', 'message' => 'Database error: ' . $e->getMessage()]);
}
