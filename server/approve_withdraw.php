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


if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Get the withdrawal ID from the POST request
    $withdrawId = $data['id'];
    
    try {
          $stmt = $pdo->prepare("SELECT * FROM withdraw WHERE id = :id AND status='pending'");
    $stmt->bindParam(':id', $withdrawId, PDO::PARAM_INT);
    
   if($stmt->execute()){
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
   
    $amount = $row['amount'];
    $transactionId = $withdrawId;
    $transactionType = 'Withdraw';
    $userId = $row['user_id'];
    $date = date('d:m:Y');
    
        // Prepare an SQL statement to update the withdrawal status to 'approved'
        $stmt = $pdo->prepare("UPDATE withdraw SET status = :status WHERE id = :id");

        // Bind parameters
        $stmt->bindParam(':status', $status);
        $stmt->bindParam(':id', $withdrawId);

        // Define the status to update
        $status = 'success'; // Or whatever status you want to set, e.g., 'approved'

        // Execute the statement
        if ($stmt->execute()) {
          include 'transaction.php';
            // Send a success response
            echo json_encode(['success' => 'yes', 'message' => 'Withdrawal approved successfully.']);
        } else {
            // Send an error response if the query fails
            echo json_encode(['success' => false, 'message' => 'Failed to approve withdrawal.']);
        }
   }
    } catch (PDOException $e) {
        // Handle any PDO errors
        echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
    }
} else {
    // If the request method is not POST, deny access
    echo json_encode(['success' => false, 'message' => 'Invalid request method.']);
}
