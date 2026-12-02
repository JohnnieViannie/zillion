<?php
// Set CORS headers BEFORE any output
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Return early for preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

// Include the database configuration file
include 'config.php';

// Get POST data
$data = json_decode(file_get_contents('php://input'), true);

// Get internal_reference from POST data
$internal_reference = $data['internal_reference'] ?? null;

if (!$internal_reference) {
    echo json_encode(['status' => false, 'message' => 'Internal reference is required']);
    exit;
}

try {
    // Get transaction status from database using internal_reference
    $stmt = $pdo->prepare("SELECT status, message FROM mobile_money_transaction WHERE internal_reference = ?");
    $stmt->execute([$internal_reference]);
    $transaction = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$transaction) {
        echo json_encode(['status' => false, 
        'message' => 'Transaction not found for reference: ' . $internal_reference]);
        exit;
    }

    echo json_encode([
        'status' => 'success',
        'transaction_status' => $transaction['status'],
        'relworx_message' => $transaction['message'] ?? null
    ]);

} catch (Exception $e) {
    echo json_encode(['status' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}

exit;
?>