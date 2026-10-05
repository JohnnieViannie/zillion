<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("HTTP/1.1 200 OK");
    exit(0);  // End script execution for OPTIONS request
}

// Include the database configuration file
include 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Get the user_id from the request
    $input = json_decode(file_get_contents('php://input'), true);
    $user_id = isset($input['user_id']) ? $input['user_id'] : null;

    if ($user_id) {
        try {
            // Initialize an empty response array
            $response = [
                'transactions' => [],
                'loan_details' => []
            ];

            // Fetch user's transactions
            $stmt = $pdo->prepare("SELECT * FROM transaction WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();
            $response['transactions'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Fetch user's loan details
            $stmt = $pdo->prepare("SELECT * FROM pay_loan WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();
            $response['loan_details'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Every loan the member has, with how much is paid and still owed.
            $stmt = $pdo->prepare("
                SELECT l.id, l.amount, l.payback, l.duration, l.created, l.status, l.approved,
                       COALESCE(pl.paid, 0) AS paid,
                       GREATEST(l.payback - COALESCE(pl.paid, 0), 0) AS balance
                FROM loan l
                LEFT JOIN (SELECT loan_id, SUM(amount) AS paid FROM pay_loan GROUP BY loan_id) pl ON pl.loan_id = l.id
                WHERE l.user_id = :user_id
                ORDER BY l.id DESC
            ");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();
            $response['loans'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Send the response as JSON
            echo json_encode($response);

        } catch (PDOException $e) {
            // Handle any errors
            http_response_code(500);
            echo json_encode(['error' => 'Failed to fetch user details: ' . $e->getMessage()]);
        }
    } else {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid user_id']);
    }
} else {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
}

?>