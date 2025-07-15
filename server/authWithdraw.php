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

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Decode the JSON data
    $data = json_decode(file_get_contents('php://input'), true);

    // Check if JSON decoding succeeded
    if ($data === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON payload']);
        exit();
    }

    // Retrieve the 'auth' field
    $auth = $data['auth'] ?? null; // Default to null if 'auth' is not set

    // Check if 'auth' is provided and is a boolean
    if (is_bool($auth)) {
        // Update the users' authwithdraw based on the boolean value of $auth
        $stmt = $pdo->prepare("UPDATE users SET authwithdraw = :auth");
        if ($stmt->execute(['auth' => $auth])) {
            // Success response
            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Withdrawal authorization updated successfully']);
        } else {
            // Handle failure in query execution
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to update withdrawal authorization']);
        }
    } else {
        // Handle invalid 'auth' value
        http_response_code(400);
        echo json_encode(['error' => 'Invalid auth value. Expected a boolean.']);
    }
} else {
    // Handle unsupported request methods
    http_response_code(405); // 405 Method Not Allowed
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid request method'
    ]);
}
?>
