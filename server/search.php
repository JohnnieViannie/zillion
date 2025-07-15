<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization');
header('Content-Type: application/json');

// Handle OPTIONS preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    // Send OK status for preflight requests
    http_response_code(200);
    exit;
}

// Your regular POST logic below...
include 'config.php';

// Check if the request method is POST
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Handle the POST request logic
    $data = json_decode(file_get_contents('php://input'), true);

    if (!isset($data['query'])) {
        echo json_encode(['error' => 'No search query provided.']);
        exit;
    }

    $searchQuery = $data['query'];

    // Validate email or phone number
    if (filter_var($searchQuery, FILTER_VALIDATE_EMAIL)) {
        $sql = "SELECT * FROM users WHERE email = :query";
    } elseif (preg_match('/^\+?[1-9]\d{1,14}$/', $searchQuery)) {
        $sql = "SELECT * FROM users WHERE phone_number = :query";
    } else {
        echo json_encode(['error' => 'Invalid email or phone number']);
        exit;
    }

    try {
        $stmt = $pdo->prepare($sql);
        $stmt->bindParam(':query', $searchQuery);
        $stmt->execute();
        $user = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if ($user) {
            $userId =  $user[0]['user_id'];
            include 'get_search.php';
        } else {
            echo json_encode(['error' => 'User not found.']);
        }
    } catch (PDOException $e) {
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
} else {
    echo json_encode(['error' => 'Invalid request method.']);
}
