<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header("HTTP/1.1 200 OK");
    die();
}

include 'config.php';

// Read JSON body (axios sends application/json by default)
$raw = file_get_contents('php://input');
$body = json_decode($raw, true);

// Fall back to $_POST in case a form-encoded request is used
if (!is_array($body)) {
    $body = $_POST;
}

$cycle = $body['cycle'] ?? null;
$enabled = isset($body['enabled']) ? (int) $body['enabled'] : null;

if (!$cycle || $enabled === null) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Missing cycle or enabled flag.',
        'debug' => ['raw' => $raw, 'post' => $_POST],
    ]);
    exit;
}

if (!in_array($cycle, ['april', 'october'], true)) {
    echo json_encode(['status' => 'error', 'message' => 'Invalid cycle.']);
    exit;
}

try {
    $stmt = $pdo->prepare(
        "UPDATE withdraw_schedule SET withdrawals_enabled = :e WHERE cycle = :c"
    );
    $stmt->execute([
        ':e' => $enabled ? 1 : 0,
        ':c' => $cycle,
    ]);

    echo json_encode([
        'status' => 'success',
        'cycle' => $cycle,
        'withdrawals_enabled' => (bool) $enabled,
    ]);
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage(),
    ]);
}