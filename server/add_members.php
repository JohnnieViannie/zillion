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

$data = json_decode(file_get_contents('php://input'), true);
include 'config.php';  // Include the database configuration file

if ($_SERVER["REQUEST_METHOD"] == "POST") {

    // Validate and sanitize input
    function validateInput($data)
    {
        return htmlspecialchars(stripslashes(trim($data)));
    }

    $groupId = validateInput($data['user_id'] ?? '');
    $fullName = validateInput($data['name'] ?? '');
    $phone = validateInput($data['phone'] ?? '');
    $email = validateInput($data['email'] ?? '');
    $created = date('Y-m-d H:i:s');

    // Check if the required fields are filled
    if (empty($groupId) || empty($fullName) || empty($phone) || empty($email)) {
        echo json_encode(['status' => 'error', 'message' => 'All fields are required', 'data'=>$data]);
        exit();
    }

    // Check if the email already exists in members
    $query = "SELECT * FROM members WHERE email = :email";
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->execute();

    if ($stmt->rowCount() > 0) {
        echo json_encode(['status' => 'error', 'message' => 'Email already exists in members']);
        exit();
    }

    // Prepare the SQL statement to insert the new member
    $query = "INSERT INTO members (group_id, `full_name`, email, phone, created) VALUES (:groupId, :fullName, :email, :phone, :created)";
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':groupId', $groupId);
    $stmt->bindParam(':fullName', $fullName);
    $stmt->bindParam(':email', $email);
    $stmt->bindParam(':phone', $phone);
    $stmt->bindParam(':created', $created);

    // Execute the query and check if the insertion was successful
    try {
        if ($stmt->execute()) {
            include 'invite_member.php';
            echo json_encode(['status' => 'success', 'message' => 'Member added successfully']);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'Failed to add member, please try again']);
        }
    } catch (PDOException $e) {
        echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
    }
} else {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method']);
}

?>