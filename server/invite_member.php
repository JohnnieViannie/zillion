<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method,Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require_once 'vendor/autoload.php';
include 'config.php';
include 'email_encryptor.php';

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
    $mail->addAddress($email, $fullName ?? $name);   // Add a recipient
    $mail->addReplyTo('hello@zillioncapital.app', 'Zillioncapital');

    // Content
    $mail->isHTML(true);
    $mail->Subject = 'Welcome to Zillion! Create Your Membership Password';

    // Generate a password creation link (replace with your actual frontend URL)
    $baseUrl = 'https://app.zillioncapital.app/member-set-password';
    $encryptedEmail = encrypt_email($email);
    $createPasswordLink = $baseUrl . '?token=' . urlencode($encryptedEmail);

    $message = "<html><body>";
    $message .= "<h2>Welcome, " . htmlspecialchars($fullName ?? $name) . "!</h2>";
    $message .= "<p>You have been added as a member to Zillion. To activate your membership, please create a password by clicking the link below:</p>";
    $message .= "<p><a href='" . $createPasswordLink . "'>Create Your Password</a></p>";
    $message .= "<p>If you did not expect this email, you can ignore it.</p>";
    $message .= "<br><p>Best regards,<br>Zillion Team</p>";
    $message .= "</body></html>";

    $mail->Body = $message;
    $mail->send();
    // Optionally, you can log or handle success here
} catch (Exception $e) {
    // Optionally, you can log or handle errors here
} 