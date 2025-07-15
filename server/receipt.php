<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

include 'config.php'; 

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
      $status='0';
        // Check if a file was uploaded
        if (!isset($_FILES['receipt']) || $_FILES['receipt']['error'] != UPLOAD_ERR_OK) {
            throw new Exception('File upload failed. Please try again.');
        }

        // Validate file type (e.g., only images and PDFs allowed)
        $allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
        if (!in_array($_FILES['receipt']['type'], $allowedTypes)) {
            throw new Exception('Invalid file type. Only JPG, PNG, and PDF files are allowed.');
        }

        // Validate file size (e.g., max 5MB)
        $maxFileSize = 5 * 1024 * 1024; // 5 MB
        if ($_FILES['receipt']['size'] > $maxFileSize) {
            throw new Exception('File size exceeds the 5MB limit.');
        }

        // Generate a unique file name and move the uploaded file
        $uploadDir = 'uploads/'; // Ensure this directory exists and is writable
        $fileName = uniqid() . '_' . basename($_FILES['receipt']['name']);
        $uploadFile = $uploadDir . $fileName;

        if (!move_uploaded_file($_FILES['receipt']['tmp_name'], $uploadFile)) {
            throw new Exception('Failed to move uploaded file.');
        }

        // Get other form data
        $user_id = filter_var($_POST['user_id'], FILTER_SANITIZE_STRING);

        // Insert file information into the database
        $stmt = $pdo->prepare("INSERT INTO deposit_reciept (user_id, path, created, status) VALUES (:user_id, :receipt_path, :created_at, :status)");

        // Execute the query and check if the insert was successful
        if ($stmt->execute([
            ':user_id' => $user_id,
            ':receipt_path' => $uploadFile,
            ':created_at' => date('Y-m-d H:i:s'), ':status'=>$status
        ])) {
            // Send a success response
            echo json_encode(['status' => 'success', 'message' => 'Deposit and file uploaded successfully.']);
        } else {
            // If execution fails, throw an exception with the error info
            $errorInfo = $stmt->errorInfo();
            throw new Exception('Database error: ' . $errorInfo[2]);
        }
    } else {
        
        echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
    }

