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

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $phone = $input['phone'] ?? '';
    $loan_id = $input['loan_id'] ?? '';
    $amount = $input['amount'] ?? '';
    $payWithSavings = $input['payWithSavings'] ?? false;  // Check if the user is paying with savings
    $date = date('d:m:Y'); // Current timestamp for the 'created' field

    // Validate input
    if (empty($phone) || empty($loan_id) || empty($amount) || floatval($amount) <= 0) {
        echo json_encode(['status' => 'failed', 'message' => 'Invalid input data.']);
        exit;
    }

    // Fetch the user's ID based on their phone number
    $stmt = $pdo->prepare("SELECT user_id FROM users WHERE phone_number = :phone");
    $stmt->bindParam(':phone', $phone, PDO::PARAM_STR);
    $stmt->execute();

    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$user) {
        echo json_encode(['status' => 'failed', 'message' => 'User not found.']);
        exit;
    }
    $userId = $user['user_id'];
   



    // Prepare the SQL insert statement for loan payment
    $stmt = $pdo->prepare("
        INSERT INTO pay_loan (user_id, loan_id, amount, created)
        VALUES (:user_id, :loan_id, :amount, :created)
    ");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':loan_id', $loan_id, PDO::PARAM_INT);
    $stmt->bindParam(':amount', $amount, PDO::PARAM_STR);
    $stmt->bindParam(':created', $date, PDO::PARAM_STR);

    // Execute the statement and handle payment logic
    if ($stmt->execute()) {
        // Calculate total paid and update loan status if fully paid
        $stmt = $pdo->prepare("
            SELECT loan.payback, SUM(pay_loan.amount) AS totalPaid 
            FROM loan 
            JOIN pay_loan ON pay_loan.loan_id = loan.id 
            WHERE loan.id = :loan_id
        ");
        $stmt->bindParam(':loan_id', $loan_id, PDO::PARAM_INT);
        $stmt->execute();
        $loanData = $stmt->fetch(PDO::FETCH_ASSOC);

        $payback = $loanData['payback'];
        $totalPaid = $loanData['totalPaid'];

        if (floatval($totalPaid) >= floatval($payback)) {
            // Mark loan as closed if the total paid equals or exceeds the loan amount
            $stmt = $pdo->prepare("UPDATE loan SET status = 'closed' WHERE id = :loan_id");
            $stmt->bindParam(':loan_id', $loan_id, PDO::PARAM_INT);
            $stmt->execute();
        }

        echo json_encode(['status' => 'success', 'message' => 'Payment recorded successfully.']);
        
        // Log the transaction in the transaction history
        $transactionId = $pdo->lastInsertId();
        $transactionType = 'loan payment';
        include 'transaction.php';

        // Check if user is paying with savings
        if ($payWithSavings) {
            // Deduct the amount from the user's savings and insert into the 'withdraw' table
            $stmt = $pdo->prepare("
                INSERT INTO withdraw (user_id, amount, created) 
                VALUES (:user_id, :amount, :created)
            ");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->bindParam(':amount', $amount, PDO::PARAM_STR);
            $stmt->bindParam(':created', $date, PDO::PARAM_STR);
            $stmt->execute();
        }

    } else {
        echo json_encode(['status' => 'failed', 'message' => 'Payment failed. Please try again.']);
    }
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}