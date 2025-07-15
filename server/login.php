<?php

// Set headers for CORS and content type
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

include 'config.php';  // Include the database configuration file
$data = json_decode(file_get_contents('php://input'), true);
if ($_SERVER["REQUEST_METHOD"] == "POST") {

    // Validate and sanitize input
    function validateInput($data) {
        return htmlspecialchars(stripslashes(trim($data)));
    }

    $email = validateInput($data['email']);
    $password = validateInput($data['password']);

    // Check if email and password are provided
    if (empty($email) || empty($password)) {
        echo json_encode(['status' => 'error', 'message' => 'Email and password are required']);
        exit();
    }

    // Prepare the SQL statement to select the user by email
    $query = "SELECT * FROM users WHERE email = :email";
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->execute();

    // Check if user exists
    if ($stmt->rowCount() == 0) {
        echo json_encode(['status' => 'error', 'message' => 'Invalid email or password']);
        exit();
    }

    // Fetch user data
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    // Verify the password
    if (password_verify($password, $user['password'])) {
        // User is authenticated
        echo json_encode(['status' => 'success', 'message' => 'Login successful', 'user' => $user]);
    } else {
        // Password is incorrect
        echo json_encode(['status' => 'error', 'message' => 'Invalid email or password']);
    }
} else {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method']);
}

?>