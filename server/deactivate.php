<?php
// Set CORS headers to allow requests from your frontend application
header('Access-Control-Allow-Origin: http://localhost:3000'); // Change this to your actual frontend origin
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("HTTP/1.1 200 OK");
    exit(0); // End script execution for OPTIONS request
}

// Include the database configuration file
include 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Get the user_id from the request
    $input = json_decode(file_get_contents('php://input'), true);
    $user_id = isset($input['user_id']) ? $input['user_id'] : null;

    if ($user_id) {
        try {
            // Prepare the DELETE statement
            $stmt = $pdo->prepare("UPDATE users set status='0' WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            if($stmt->execute()) {
                // If the user was deleted, respond with a success message
                echo json_encode(['message' => 'User deleted successfully']);
            } else {
                // If no user was deleted (e.g., invalid user_id), respond with an error message
                http_response_code(404);
                echo json_encode(['error' => 'User not found']);
            }
        } catch (PDOException $e) {
            // Handle any errors during deletion
            http_response_code(500);
            echo json_encode(['error' => 'Failed to delete user: ' . $e->getMessage()]);
        }
    } else {
        // Respond with an error if no user_id was provided
        http_response_code(400);
        echo json_encode(['error' => 'Invalid user_id']);
    }
} else {
    // Respond with an error if the request method is not POST
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
}
