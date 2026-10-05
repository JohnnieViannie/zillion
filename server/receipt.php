<?php
ini_set('display_errors', 0);
error_reporting(E_ALL);
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method.']);
    exit();
}

try {
    $status = '0';

    $user_id = trim($_POST['user_id'] ?? '');
    if ($user_id === '') {
        throw new Exception('User ID is required.');
    }

    // Check if a file was uploaded
    if (!isset($_FILES['receipt']) || $_FILES['receipt']['error'] != UPLOAD_ERR_OK) {
        throw new Exception('File upload failed. Please try again.');
    }

    // Validate file type (only images and PDFs allowed)
    $allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!in_array($_FILES['receipt']['type'], $allowedTypes)) {
        throw new Exception('Invalid file type. Only JPG, PNG, and PDF files are allowed.');
    }

    // Validate file size (max 5MB)
    $maxFileSize = 5 * 1024 * 1024;
    if ($_FILES['receipt']['size'] > $maxFileSize) {
        throw new Exception('File size exceeds the 5MB limit.');
    }

    // Generate a unique file name and move the uploaded file
    $uploadDir = 'uploads/'; // Ensure this directory exists and is writable
    $fileName = uniqid() . '_' . basename($_FILES['receipt']['name']);
    $uploadFile = $uploadDir . $fileName;

    if (!move_uploaded_file($_FILES['receipt']['tmp_name'], $uploadFile)) {
        throw new Exception('Failed to save the uploaded file.');
    }

    $stmt = $pdo->prepare("INSERT INTO deposit_reciept (user_id, path, created, status) VALUES (:user_id, :receipt_path, :created_at, :status)");

    if (!$stmt->execute([
        ':user_id' => $user_id,
        ':receipt_path' => $uploadFile,
        ':created_at' => date('Y-m-d H:i:s'),
        ':status' => $status,
    ])) {
        $errorInfo = $stmt->errorInfo();
        throw new Exception('Database error: ' . $errorInfo[2]);
    }

    echo json_encode(['status' => 'success', 'message' => 'Deposit receipt uploaded successfully.']);
} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
