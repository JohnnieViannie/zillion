<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Authorization");
header('Content-Type: application/json');

include 'config.php';
include 'email_encryptor.php';

// Get the POST data
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Retrieve the JSON input from the request
    $input = json_decode(file_get_contents('php://input'), true);

    // Extract the token and passwords from the input
    $token = $input['token'] ?? '';
    $newPassword = $input['newPassword'];
    $confirmPassword = $input['confirmPassword'];

    // Decrypt the email from the token
    $email = $token ? decrypt_email($token) : null;
    $email = filter_var($email, FILTER_SANITIZE_EMAIL);

    // Basic validation
    if (!$email || !$newPassword || !$confirmPassword) {
        echo json_encode(['status' => 'error', 'message' => 'All fields are required.']);
        exit;
    }

    if ($newPassword !== $confirmPassword) {
        echo json_encode(['status' => 'error', 'message' => 'Passwords do not match.']);
        exit;
    }

    // Hash the new password
    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

    try {
        // Prepare the SQL statement to update the user's password
        $stmt = $pdo->prepare('UPDATE members SET password = :password WHERE email = :email');

        // Bind parameters
        $stmt->bindParam(':password', $hashedPassword);
        $stmt->bindParam(':email', $email);

        // Execute the statement
        if ($stmt->execute()) {
            echo json_encode(['status' => 'success', 'message' => 'Your password has been successfully changed.']);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'Failed to update the password. Please try again.']);
        }
    } catch (PDOException $e) {
        echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
    }
} else {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
}
