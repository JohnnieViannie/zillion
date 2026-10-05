<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require_once 'vendor/autoload.php';
include 'config.php';

// Decode the JSON data sent from the frontend
$data = json_decode(file_get_contents('php://input'), true);

// Check if the email field is provided
if (!empty($data['email'])) {
    // Sanitize form data
    $email = htmlspecialchars($data['email']);

    // Check if the email exists in the database
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = :email LIMIT 1");
    $stmt->bindParam(':email', $email);
    $stmt->execute();

    if ($stmt->rowCount() > 0) {
        // Generate a unique token
        $token = bin2hex(random_bytes(50));

        // Set token expiration (e.g., 1 hour from now)
        $expires_at = date("Y-m-d H:i:s", strtotime('+1 hour'));

        // Insert token into password_resets table
        $stmt = $pdo->prepare("INSERT INTO password_resets (email, token, expires_at) VALUES (:email, :token, :expires_at)");
        $stmt->bindParam(':email', $email);
        $stmt->bindParam(':token', $token);
        $stmt->bindParam(':expires_at', $expires_at);
        $stmt->execute();

        // Prepare the email
        $mail = new PHPMailer(true);
        
        try {
            // Server settings
            $mail->isSMTP();
            $mail->Host = 'mail.zillioncapital.app';
            $mail->SMTPAuth = true;
            $mail->Username = 'hello@zillioncapital.app';
            $mail->Password = '774137204aS#!';
            $mail->SMTPOptions = array(
                'ssl' => array(
                    'verify_peer' => false,
                    'verify_peer_name' => false,
                    'allow_self_signed' => true
                )
            );
            $mail->SMTPSecure = 'ssl';
            $mail->Port = 465;

            // Recipients
            $mail->setFrom('hello@zillioncapital.app');
            $mail->addAddress($email, 'Zillioncapital');
            $mail->addReplyTo('hello@zillioncapital.app', 'Zillioncapital');

            // Content
            $mail->isHTML(true);
            $mail->Subject = 'Password Reset Request';

            // Construct the reset link
            $resetLink = "https://zillioncapital.app/server/check.php?token=$token";

            // Construct the email body
            $message = "
            <h1>Password Reset Request</h1>
            <p>You requested a password reset. Click the link below to reset your password:</p>
            <a href='$resetLink'>Reset Password</a>
            <p>If you did not request a password reset, please ignore this email.</p>
            ";

            $mail->Body = $message;

            // Send the email
            $mail->send();

            echo json_encode(array("success" => true, "message" => "Password reset email has been sent."));
        } catch (Exception $e) {
            echo json_encode(array("success" => false, "message" => "Message could not be sent. Mailer Error: {$mail->ErrorInfo}"));
        }

    } else {
        // Return JSON response if the email does not exist
        echo json_encode(array("success" => false, "message" => " '.$email.' does not exist."));
    }

} else {
    // Return JSON response if the email field is empty
    echo json_encode(array("success" => false, "message" => "Please provide an email address."));
    exit;
}
?>
