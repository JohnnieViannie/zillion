<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Authorization");
header('Content-Type: application/json');

include'config.php';

// Get the POST data
$data = json_decode(file_get_contents("php://input"), true);
$email = $data['email'];
$currentPassword = $data['currentPassword'];
$newPassword = $data['newPassword'];

// Validate inputs
if (empty($email) || empty($currentPassword) || empty($newPassword)) {
    echo json_encode(['status' => 'error', 'message' => 'Invalid input']);
    exit;
}

// Fetch the current password hash from the database
$stmt = $pdo->prepare('SELECT password FROM users WHERE email = :email');
$stmt->execute(['email' => $email]);
$user = $stmt->fetch();

if (!$user) {
    echo json_encode(['status' => 'error', 'message' => 'User not found']);
    exit;
}

// Verify the current password
if (!password_verify($currentPassword, $user['password'])) {
    echo json_encode(['status' => 'error', 'message' => 'Current password is incorrect']);
    exit;
}

// Hash the new password
$newPasswordHash = password_hash($newPassword, PASSWORD_BCRYPT);

// Update the password in the database
$stmt = $pdo->prepare('UPDATE users SET password = :newPassword WHERE email = :email');
$updateSuccess = $stmt->execute(['newPassword' => $newPasswordHash, 'email' => $email]);

if ($updateSuccess) {
    echo json_encode(['status' => 'success', 'message' => 'Password successfully updated']);
} else {
    echo json_encode(['status' => 'error', 'message' => 'Failed to update password']);
}
?>
