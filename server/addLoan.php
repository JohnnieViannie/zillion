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

        if ((float) $amount <= 0 || !array_key_exists($period, loanStandardRates())) {
            echo json_encode(['status' => 'error', 'message' => 'Choose a valid amount and a 1, 2, 3 or 6 month plan.']);
            exit;
        }

           $date = date('d:m:Y');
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

    
if($user){
  $idz = $user['user_id'];
  $terms = computeLoanTerms($pdo, $idz, $amount, $period);
  $payback = $terms['payback'];


    // Now you have the user ID, do something with it
          // Insert data into the database
        $stmt = $pdo->prepare("INSERT INTO loan (user_id, amount, duration, payback, created, approved, status) VALUES (:user_id,:amount, :duration, :payback, :created, :approved, :status)");
        

     if(  $stmt->execute([
            'user_id' => $idz, 
            'amount' => $amount, 
            'duration' => $period, 
            'payback' => $payback, 
            'created' => $date, 
            'approved' => $approved, 
            'status' => $status
        ])){
            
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
          echo json_encode(['status' => 'failed', 'message' => 'User with that phone number is not registered.']);
  
}

    } else {
        // Handle wrong HTTP method
        http_response_code(405);
        echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
    }
    