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
    if (isset($data['loanId'])) {
        
        $loanId = $data['loanId'];
        $rejectMessage = $data['reason'];
        $status = 'rejected';
        $date = date('d:m:Y');
        $transactionType = 'loan';
        $transactionId = $data['loanId'];
        
        try {
            // Fetch user_id from loan table based on loanId
            $stmt = $pdo->prepare("SELECT ln.user_id, payback, email, first_name FROM loan ln LEFT JOIN users uz ON uz.user_id = ln.user_id WHERE ln.id = :loanId");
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
             $amount = $user['payback'];
             $email = $user['email'];
             $name = $user['first_name'];
            // Update the loan status and set the updated date
            $stmt = $pdo->prepare("UPDATE loan SET status = :status, created = :updatedDate, approved = '1' WHERE id = :loanId");
            $stmt->bindParam(':status', $status);
            $stmt->bindParam(':updatedDate', $date);
            $stmt->bindParam(':loanId', $loanId);

            if ($stmt->execute()) {
                // Include the transaction script to log the transaction after successful loan update
                
                
                echo json_encode([
                    'status' => 'success',
                    'message' => 'Loan status updated and transaction logged successfully'
                ]);
                include 'rejectLoan_email.php';
            } else {
                echo json_encode([
                    'status' => 'error',
                    'message' => 'Failed to update loan status'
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
