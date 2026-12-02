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
require_once 'stats_lib.php';
require_once 'channel_lib.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Every savings deposit, newest first, with the member it belongs to.
try {
    $stmt = $pdo->query("
        SELECT d.id, d.user_id, d.deposit_amount AS amount, d.date AS created,
               CASE WHEN NULLIF(TRIM(d.internal_reference), '') IS NOT NULL THEN 'relworx' ELSE 'cash' END AS channel,
               u.first_name, u.last_name, u.phone_number, u.profile_picture, u.withdraw_cycle
        FROM deposit d
        LEFT JOIN users u ON u.user_id = d.user_id
        ORDER BY " . zs_date('d.date') . " DESC, d.date DESC, d.id DESC
    ");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $total = 0;
    foreach ($rows as $row) {
        $total += (float) $row['amount'];
    }

    echo json_encode([
        'status' => 'success',
        'deposits' => $rows,
        'total' => $total,
    ]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
