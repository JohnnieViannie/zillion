<?php
ini_set('display_errors', 0);
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization");
header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

try {
    $stmt = $pdo->query("
        SELECT w.id, w.user_id, w.amount, w.mm, w.status, w.created,
               u.first_name, u.last_name, u.phone_number, u.profile_picture, u.withdraw_cycle
        FROM withdraw w
        LEFT JOIN users u ON u.user_id = w.user_id
        ORDER BY w.id DESC
    ");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $total = 0;
    foreach ($rows as $row) {
        $total += (float) $row['amount'];
    }

    echo json_encode([
        'status' => 'success',
        'withdrawals' => $rows,
        'total' => $total,
    ]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
