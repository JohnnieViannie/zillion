<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

require_once 'config.php'; // Include your database configuration

// Get the token from the URL or the request
$token = isset($_GET['token']) ? htmlspecialchars($_GET['token']) : null;

if ($token) {
    // Check if the token is valid and has not expired
    $stmt = $pdo->prepare("SELECT * FROM password_resets WHERE token = :token AND expires_at > NOW() LIMIT 1");
    $stmt->bindParam(':token', $token);
    $stmt->execute();

    if ($stmt->rowCount() == 1) {
        // Token is valid, get the associated email
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        $email = urlencode($row['email']);

        // Redirect to the password change component with email and token in the URL
        header("Location: https://app.zillioncapital.app/changepassword?email=$email");
        exit;
    } else {
        // If the token is invalid or expired
        echo json_encode(array("success" => false, "message" => "Invalid or expired token."));
        exit;
    }
} else {
    echo json_encode(array("success" => false, "message" => "Token is missing."));
    exit;
}
?>
