<?php
// Enable CORS (Cross-Origin Resource Sharing)
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Enable PHP error reporting for debugging
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// Include PHPMailer classes
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// Include the Composer autoloader and database configuration
require_once 'vendor/autoload.php';
include 'config.php';

// Decode the JSON data sent from the frontend
$data = json_decode(file_get_contents('php://input'), true);



// Check if all required fields are filled
if (!empty($data['name']) && !empty($data['email']) && !empty($data['subject']) && !empty($data['message']) && !empty($data['phone'])) {
    try {
        // Sanitize form data
        $name = htmlspecialchars($data['name']);
        $email = filter_var($data['email'], FILTER_SANITIZE_EMAIL);
        $subject = htmlspecialchars($data['subject']);
        $message = htmlspecialchars($data['message']);
        $phone = htmlspecialchars($data['phone']);

        // Instantiate PHPMailer
        $mail = new PHPMailer(true);

        // Server settings
   $mail->isSMTP();                                            // Send using SMTP
    $mail->Host = 'mail.zillioncapital.app';              // SMTP server
    $mail->SMTPAuth = true;                                   // Enable SMTP authentication
    $mail->Username = 'hello@zillioncapital.app';           // SMTP username
    $mail->Password = '774137204aS#!';                         // SMTP password
    $mail->SMTPOptions = array(
        'ssl' => array(
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true
        )
    );
    $mail->SMTPSecure = 'ssl';                               // Enable TLS encryption
    $mail->Port = 465;                                    // TCP port to connect to

    // Recipients
    $mail->setFrom('hello@zillioncapital.app');
    $mail->addAddress('hello@zillioncapital.app', 'Zillioncapital');   // Add a recipient
    $mail->addReplyTo($email, 'Zillioncapital');                                   // Add a reply-to address

    //                        // Reply-to email and name

        // Content
        $mail->isHTML(true);                                        // Set email format to HTML
        $mail->Subject = $subject;                                  // Email subject

        // Construct the message body
        $emailMessage = "Contact Form Submission:<br><br>";
        $emailMessage .= "<strong>Name:</strong> " . $name . "<br>";
        $emailMessage .= "<strong>Email:</strong> " . $email . "<br>";
        $emailMessage .= "<strong>Phone:</strong> " . $phone . "<br>";
        $emailMessage .= "<strong>Subject:</strong> " . $subject . "<br>";
        $emailMessage .= "<strong>Message:</strong> " . $message . "<br>";

        $mail->Body = $emailMessage;

        // Try to send email, do not store in database
        $emailSent = false;
        $emailError = '';
        try {
            $emailSent = $mail->send();
        } catch (Exception $e) {
            $emailError = $mail->ErrorInfo;
            // Log email error
            error_log(date('Y-m-d H:i:s') . " - Email send error: " . $emailError . "\n", 3, __DIR__ . '/contact_error.log');
        }

        if ($emailSent) {
            echo json_encode(["success" => true, "message" => "Message has been sent."]);
        } else {
            echo json_encode(["success" => false, "message" => "Failed to send email.", "email_error" => $emailError]);
        }
    } catch (Exception $e) {
        // Catch and display any exceptions
        echo json_encode(array("success" => false, "message" => "Error: " . $e->getMessage()));
    }
} else {
    // Return JSON response if any form field is empty
    echo json_encode(array("success" => false, "message" => "Please fill in all fields of the contact form, including phone number."));
}
?>