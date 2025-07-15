<?php
// Allow any origin to access the resource
header('Access-Control-Allow-Origin: *');

// Allow specific HTTP methods
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");

// Allow specific HTTP headers
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");

// Set the content type to JSON
header('Content-Type: application/json');

// Handle OPTIONS request (preflight request)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    // Set the response code to 200 OK
    http_response_code(200);
    exit();
}

// Include your database configuration
include 'config.php';

// Get the input data and decode it from JSON format
$data = json_decode(file_get_contents('php://input'), true);

// Validate and sanitize input
if (isset($data['message']) && !empty($data['message'])) {
    // Sanitize the message input
    $message = htmlspecialchars($data['message']);
    
    // Get the current date in 'day:month:year' format
    $created = date('d:m:Y');

    // Prepare the SQL statement to insert the notification into the database
    $stmt = $pdo->prepare("INSERT INTO note (note, created) VALUES (:message, :created)");

    // Execute the query with the provided parameters
    if ($stmt->execute(['message' => $message, 'created' => $created])) {
        // Return a success response
        echo json_encode(['status' => 'success', 'message' => 'Notification sent successfully']);
    } else {
        // Return a server error response
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Failed to send notification']);
    }
} else {
    // Return a bad request response if the input is invalid
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid input']);
}
?>