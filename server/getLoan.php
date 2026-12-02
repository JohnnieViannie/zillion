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
    include_once 'loan_rates.php';

    // Enable exceptions for PDO errors
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Retrieve the JSON payload from the request body
        $input = json_decode(file_get_contents('php://input'), true);

        // Validate and sanitize input
        $amount = filter_var($input['amount'], FILTER_SANITIZE_NUMBER_FLOAT, FILTER_FLAG_ALLOW_FRACTION);
        $period = (int) filter_var($input['period'], FILTER_SANITIZE_NUMBER_INT);

           $date = date('d:m:Y');
        $status = 'pending';
        $approved = '0';
$id =  $input['id'];

if ((float) $amount <= 0 || !array_key_exists($period, loanStandardRates())) {
    echo json_encode(['status' => 'error', 'message' => 'Choose a valid amount and a 1, 2, 3 or 6 month plan.']);
    exit;
}

$terms = computeLoanTerms($pdo, $id, $amount, $period);
$payback = $terms['payback'];

$stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = :id");

// Bind the phone number parameter securely
$stmt->bindParam(':id', $id, PDO::PARAM_STR);

// Execute the statement
$stmt->execute();

// Fetch the result
$user = $stmt->fetch(PDO::FETCH_ASSOC);
    $lname = $user['last_name'];
    $fname = $user['first_name'];
    $name = "{$lname}{$fname}";
        // Insert data into the database
        $stmt = $pdo->prepare("INSERT INTO loan (user_id, amount, duration, payback, created, approved, status) VALUES (:user_id,:amount, :duration, :payback, :created, :approved, :status)");
     if(  $stmt->execute([
            'user_id' => $id, 
            'amount' => $amount, 
            'duration' => $period, 
            'payback' => $payback, 
            'created' => $date, 
            'approved' => $approved, 
            'status' => $status
        ])){
        include 'request_loan_note_to_admin.php';
        // Send a success response
        echo json_encode([
            'status' => 'success',
            'message' => 'Loan request stored successfully.',
            'payback' => $payback,
            'rate' => $terms['rate'],
            'reduced_rate' => $terms['reduced']
        ]);
        }
    } else {
        // Handle wrong HTTP method
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
    }
