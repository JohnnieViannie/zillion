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

$data = json_decode(file_get_contents('php://input'), true);


try {
    // Create a new PDO instance


    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Retrieve POST data
        $expense = $data['expense'] ?? '';
        $amount = $data['amount'] ?? '';
        $description = $data['description'] ?? '';
        $date = date('d:m:Y'); // Get the current date and time

        // Validate the input
        if (empty($expense) || empty($amount) || !is_numeric($amount) || floatval($amount) <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'Please enter a valid expense and amount.']);
            exit;
        }

        // Prepare SQL statement
        $stmt = $pdo->prepare("INSERT INTO expenses (expense, amount, description) VALUES (:expense, :amount, :description)");

        // Bind parameters
        $stmt->bindParam(':expense', $expense);
        $stmt->bindParam(':amount', $amount);
        $stmt->bindParam(':description', $description);
        

        // Execute the statement
        if ($stmt->execute()) {

            $reference = date('YmdHis') . '_zillion_interest';
            $data['user_id'] = 2;
            $data['type'] = 'Expense';
            $data['amount'] = $amount;
            $data['reference'] = $reference;
            $data['msisdn'] = '+256 773 173315';
            $data['currency'] = 'UGX';
            $relworx_response = [
                'message' => 'transaction was successful',
                'internal_reference' => null
            ];
            include 'off_transaction.php';
            echo json_encode(['status' => 'success', 'message' => 'Expense added successfully.']);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'Failed to add expense.']);
        }
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
    }
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
?>
