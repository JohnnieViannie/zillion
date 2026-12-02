<?php
// Set CORS headers
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("HTTP/1.1 200 OK");
    exit(0);
}

include 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Get the user_id from JSON body
    $input = json_decode(file_get_contents('php://input'), true);
    $user_id = isset($input['user_id']) ? (int) $input['user_id'] : null;

    if ($user_id) {
        try {
            // Set status to '0' AND set deleted_at to NOW() so all other files recognize it
            $stmt = $pdo->prepare("UPDATE users SET status = '0', deleted_at = NOW() WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();

            // Check if the user was actually found and updated
            if ($stmt->rowCount() > 0) {
                echo json_encode(['status' => 'success', 'message' => 'User deleted successfully']);
            } else {
                http_response_code(404);
                echo json_encode(['status' => 'error', 'message' => 'User not found or already deleted']);
            }
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Failed to delete user: ' . $e->getMessage()]);
        }
    } else {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid user_id']);
    }
} else {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
}