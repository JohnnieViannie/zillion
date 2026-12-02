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
// 1. Get POST data
$data = json_decode(file_get_contents('php://input'), true);

// Validate required fields
$required = ['account_no', 'reference', 'msisdn', 'currency', 'amount', 'user_id'];
foreach ($required as $field) {
    if (empty($data[$field])) {
        echo json_encode(['status' => 'error', 'message' => "Missing field: $field"]);
        exit;
    }
}

// 2. Make POST request to Relworx API
$relworx_url = "https://payments.relworx.com/api/mobile-money/request-payment";
$api_key = "5a45e516458d74.zwsjHt9bULeBfrzWWTPhdg"; // <-- Replace with your actual API key

$payload = [
    "account_no" => $data['account_no'],
    "reference" => $data['reference'],
    "msisdn" => $data['msisdn'],
    "currency" => $data['currency'],
    "amount" => (float) $data['amount'],
    "description" => $data['description'] ?? "Payment Request"
];

require_once __DIR__ . '/relworx_lib.php';
$ch = curl_init($relworx_url);
relworx_set_timeouts($ch);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "Content-Type: application/json",
    "Accept: application/vnd.relworx.v2",
    "Authorization: Bearer $api_key"
]);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
$response = curl_exec($ch);
$httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curl_error = curl_error($ch);
curl_close($ch);

$relworx_response = $response ? json_decode($response, true) : null;

// 3. Save transaction to database
require_once 'config.php'; // <-- Your DB connection file

try {
    $stmt = $pdo->prepare("INSERT INTO mobile_money_transaction (
        user_id, transaction_type, amount, status, message, customer_reference, internal_reference, msisdn, currency, provider, charge, processed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

    $stmt->execute([
        $data['user_id'],
        $data['type'] ?? 'mobile-money_deposit',
        $data['amount'],
        'pending',
        $relworx_response['message'] ?? '',
        $data['reference'],
        $relworx_response['internal_reference'] ?? null,
        $data['msisdn'],
        $data['currency'],
        'relworx', // provider
        0, // charge (set as needed)
        0  // processed (set as needed)
    ]);
    $transaction_id = $pdo->lastInsertId();
} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => 'DB error: ' . $e->getMessage()]);
    exit;
}

// 4. Return response
if ($httpcode == 200 && $relworx_response && !empty($relworx_response['success'])) {
    echo json_encode([
        'status' => 'success',
        'message' => $relworx_response['message'] ?? 'Request payment in progress.',
        'internal_reference' => $relworx_response['internal_reference'] ?? null,
        'transaction_id' => $transaction_id
    ]);
} else {
    echo json_encode([
        'status' => 'error',
        'message' => relworx_error_message($relworx_response, $curl_error, $response),
    ]);
}
exit;
?>