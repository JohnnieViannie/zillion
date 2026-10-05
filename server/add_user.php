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
    function validateInput($data) {
        return htmlspecialchars(stripslashes(trim($data)));
    }

    $firstName = validateInput($data['firstName']);
    $secondName = validateInput($data['secondName']);
    $email = validateInput($data['email']);
    $phoneNumber = validateInput($data['phoneNumber']);
    $dateOfBirth = validateInput($data['dateOfBirth']);
    $gender = validateInput($data['gender']);
   

    // Check if the required fields are filled
    if (empty($firstName) || empty($secondName) || empty($email) || empty($phoneNumber) || empty($dateOfBirth) || empty($gender) ) {
        echo json_encode(['status' => 'error', 'message' => 'All fields are required']);
        exit();
    }

    // Check if the email or phone number already exists
    $query = "SELECT * FROM users WHERE email = :email OR phone_number = :phoneNumber";
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->bindParam(':phoneNumber', $phoneNumber);
    $stmt->execute();

    if ($stmt->rowCount() > 0) {
        echo json_encode(['status' => 'error', 'message' => 'Email or phone number already exists']);
        exit();
    }


    $status = "1";

    // Prepare the SQL statement to insert the new user along with the verification code
    $query = "INSERT INTO users (first_name, last_name, email, phone_number, dob, gender, `status`) 
              VALUES (:firstName, :secondName, :email, :phoneNumber, :dateOfBirth, :gender, :status)";
    
    $stmt = $pdo->prepare($query);

    // Bind parameters to the query
    $stmt->bindParam(':firstName', $firstName);
    $stmt->bindParam(':secondName', $secondName);
    $stmt->bindParam(':email', $email);
    $stmt->bindParam(':phoneNumber', $phoneNumber);
    $stmt->bindParam(':dateOfBirth', $dateOfBirth);
    $stmt->bindParam(':gender', $gender);
    $stmt->bindParam(':status', $status);

    
    // Execute the query and check if the insertion was successful
    try {
       
        if ($stmt->execute()) {
            echo json_encode(['status' => 'success', 'message' => 'Signup successful, verification code sent']);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'Signup failed, please try again']);
        }
    } catch (PDOException $e) {
        echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
    }
} else {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method']);
}

?>
