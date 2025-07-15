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

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Retrieve the JSON payload from the request body
    $input = json_decode(file_get_contents('php://input'), true);

    // Validate and sanitize input
    $amount = filter_var($input['amount'], FILTER_SANITIZE_NUMBER_FLOAT, FILTER_FLAG_ALLOW_FRACTION);
    $period = filter_var($input['period'], FILTER_SANITIZE_NUMBER_INT);
    $payback = filter_var($input['payback'], FILTER_SANITIZE_NUMBER_FLOAT, FILTER_FLAG_ALLOW_FRACTION);
    $internalReference = $input['internal_reference'] ?? null;

    $date = date('Y-m-d H:i:s');
    $status = 'ongoing';
    $approved = '1';
    // Assuming $pdo is your PDO connection object and $input contains the user input
    $phone = $input['phone'];

    // Prepare the SQL statement
    $stmt = $pdo->prepare("SELECT user_id FROM users WHERE phone_number = :phone");

    // Bind the phone number parameter securely
    $stmt->bindParam(':phone', $phone, PDO::PARAM_STR);

    // Execute the statement
    $stmt->execute();

    // Fetch the result
    $user = $stmt->fetch(PDO::FETCH_ASSOC);


    if ($user) {
        $idz = $user['user_id'];
        
        // Check transaction status if internal_reference is provided
        if ($internalReference) {
            $stmt = $pdo->prepare("SELECT status FROM mobile_money_transaction WHERE internal_reference = :internal_reference AND user_id = :user_id");
            $stmt->bindParam(':internal_reference', $internalReference, PDO::PARAM_STR);
            $stmt->bindParam(':user_id', $idz, PDO::PARAM_INT);
            $stmt->execute();
            
            $transaction = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$transaction) {
                echo json_encode(['status' => 'failed', 'message' => 'Transaction not found.']);
                exit;
            }
            
            if ($transaction['status'] !== 'pending') {
                echo json_encode(['status' => 'failed', 'message' => 'Transaction not completed. Current status: ' . $transaction['status']]);
                exit;
            }
        }
        
        // Now you have the user ID, do something with it
        // Insert data into the database
        $stmt = $pdo->prepare("INSERT INTO loan (user_id, amount, duration, payback, created, approved, status, internal_reference) VALUES (:user_id,:amount, :duration, :payback, :created, :approved, :status, :internal_reference)");

        if ($stmt->execute([
            'user_id' => $idz,
            'amount' => $amount,
            'duration' => $period,
            'payback' => $payback,
            'created' => $date,
            'approved' => $approved,
            'status' => $status,
            'internal_reference' => $internalReference
        ])) {
            // Send a success response
            echo json_encode(['status' => 'success', 'message' => 'Loan request stored successfully.']);

            $transactionId = $pdo->lastInsertId();
            $transactionType = "loan";
            
            include 'transaction.php';
       
        }
    } else {
        echo json_encode(['status' => 'failed', 'message' => 'User with that phone number is not registered.']);

    }

} else {
    // Handle wrong HTTP method
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
}
