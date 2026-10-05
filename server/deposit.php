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

// Validate required fields for new payment flow
if (!isset($input['user_id']) || !isset($input['amount']) || floatval($input['amount']) <= 0) {
    echo json_encode(['status' => 'failed', 'message' => 'Invalid user_id or amount.']);
    exit;
}

$userId = $input['user_id'];
$amount = floatval($input['amount']);
$internalReference = $input['internal_reference'] ?? null;
$transactionType = 'Deposit';

try {
    // Verify user exists
    $stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();

    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    $lname = $user['last_name'];
    $fname = $user['first_name'];
    $name = "{$lname} {$fname}";
    $phone = $user['phone_number'];
    $email = $user['email'];

    if ($user === false) {
        echo json_encode(['status' => 'failed', 'message' => 'User not found.']);
        exit;
    }

    // Check transaction status if internal_reference is provided
    if ($internalReference) {
        $stmt = $pdo->prepare("SELECT status FROM mobile_money_transaction WHERE internal_reference = :internal_reference AND user_id = :user_id");
        $stmt->bindParam(':internal_reference', $internalReference, PDO::PARAM_STR);
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        
        $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$transaction) {
            echo json_encode(['status' => 'failed', 'message' => 'Transaction not found.']);
            exit;
        }
        
        // Normalize status
        $status = strtolower(trim((string)$transaction['status']));
        if (in_array($status, ['pending', 'failed', '', null], true)) {
            echo json_encode(['status' => 'failed', 'message' => 'Transaction not completed. Current status: ' . $transaction['status']]);
            exit;
        }
        // Accept 'success', '1', 'true', 1, true as valid
        // Otherwise, proceed with deposit
    }

    $date = date('Y-m-d H:i:s');

    // Insert the deposit into the deposit table with internal_reference if provided
    if ($internalReference) {


        $stmtGroup = $pdo->prepare("SELECT COUNT(*) as count FROM members WHERE group_id = :user_id");
        $stmtGroup->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmtGroup->execute();
        $groupResult = $stmtGroup->fetch(PDO::FETCH_ASSOC);
        $isGroupLeader = $groupResult['count'] > 0;

        // Prepare deposit insertion with allocated status
        $allocated = $isGroupLeader ? 0 : ''; // Set allocated to 0 if user is a group leader, else 1
        $date = date('Y-m-d H:i:s');
        $stmt = $pdo->prepare("INSERT INTO deposit (user_id, deposit_amount,`date`, 
        internal_reference,allocated) VALUES (:user_id, :amount, :created, :internal_reference, :allocated)");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->bindParam(':amount', $amount, PDO::PARAM_STR);
        $stmt->bindParam(':created', $date, PDO::PARAM_STR);
        $stmt->bindParam(':internal_reference', $internalReference, PDO::PARAM_STR);
        $stmt->bindParam(':allocated', $allocated, PDO::PARAM_INT);
        
    } else {
        $stmt = $pdo->prepare("INSERT INTO deposit (user_id, deposit_amount, deposit_date,allocated) VALUES (:user_id, :amount, :created, :allocated)");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->bindParam(':amount', $amount, PDO::PARAM_STR);
        $stmt->bindParam(':created', $date, PDO::PARAM_STR);
        $stmt->bindParam(':allocated', $allocated, PDO::PARAM_INT);
        
    }

    if ($stmt->execute()) {

        include'deposit_note_to_admin.php';
        include 'deposit_note_to_user.php';
        echo json_encode(['status' => 'success', 'message' => 'Deposit successful.']);

        $transactionId = $pdo->lastInsertId();
        $transactionType = "deposit";

        // Include transaction.php for balance calculation
        include 'transaction.php';

        // Check if user has deposit receipt 
        $stmt = $pdo->prepare("SELECT user_id FROM deposit_reciept WHERE user_id = :user_id AND status= '0'");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_STR);
        $stmt->execute();
        $path = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($path !== false) {
            $stmt = $pdo->prepare("UPDATE deposit_reciept set status= '1' WHERE user_id = :user_id ");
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
