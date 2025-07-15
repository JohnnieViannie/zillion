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

// Enable exceptions for PDO
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Log the webhook request for debugging
$webhook_data = file_get_contents('php://input');
$log_file = 'webhook_log.txt';
file_put_contents($log_file, date('Y-m-d H:i:s') . " - Webhook received: " . $webhook_data . "\n", FILE_APPEND);

// Parse the webhook data
$data = json_decode($webhook_data, true);

// Validate webhook data
if (!$data) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid JSON data']);
    exit;
}

// Check for required fields
$required_fields = ['status', 'internal_reference', 'amount', 'currency', 'msisdn'];
foreach ($required_fields as $field) {
    if (!isset($data[$field])) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => "Missing required field: $field"]);
        exit;
    }
}

try {
    $internal_reference = trim($data['internal_reference']);

    // Find the transaction with the matching internal_reference
    $stmt = $pdo->prepare("SELECT * FROM `mobile_money_transaction` WHERE internal_reference = ?");
    $stmt->execute([$internal_reference]);
    $transaction = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$transaction) {
        file_put_contents($log_file, date('Y-m-d H:i:s') . " - Transaction not found for internal_reference: " . $internal_reference . "\n", FILE_APPEND);
        http_response_code(200);
        echo json_encode(['status' => 'error', 'message' => 'Transaction not found']);
        exit;
    }

    // Prepare update values
    $new_status = $data['status'];
    $message = $data['message'] ?? '';
    $charge = floatval($data['charge'] ?? 0);
    $provider = $data['provider'] ?? 'unknown';

    // Update the transaction
    $update_stmt = $pdo->prepare("UPDATE `mobile_money_transaction` SET 
        status = ?, 
        message = ?, 
        charge = ?, 
        provider = ?, 
        processed = 1
        WHERE internal_reference = ?");

    $update_result = $update_stmt->execute([
        $new_status,
        $message,
        $charge,
        $provider,
        $internal_reference
    ]);

    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => 'Webhook processed successfully',
        'transaction_status' => $new_status,
        'internal_reference' => $internal_reference
    ]);

} catch (Exception $e) {
    file_put_contents($log_file, date('Y-m-d H:i:s') . " - Exception: " . $e->getMessage() . "\n", FILE_APPEND);
    http_response_code(200);
    echo json_encode([
        'status' => 'error',
        'message' => 'Internal server error: ' . $e->getMessage()
    ]);
}
exit;
?>
