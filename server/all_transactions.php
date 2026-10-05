<?php

header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');
header('Access-Control-Allow-Headers: Content-Type, Cache-Control');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');


// Handle preflight requests
$method = $_SERVER['REQUEST_METHOD'];
if ($method == "OPTIONS") {
    header("HTTP/1.1 200 OK");
    die();
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

try {
    $stmt = $pdo->prepare("SELECT t.*, u.first_name, u.last_name, u.phone_number as user_phone FROM mobile_money_transaction t JOIN users u ON t.user_id = u.user_id ORDER BY t.id DESC");
    $stmt->execute();
    $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $result = [];
    foreach ($transactions as $row) {
        $row['user_name'] = $row['first_name'] . ' ' . $row['last_name'];
      
        $result[] = $row;
    }

    echo json_encode([
        'status' => 'success',
        'transactions' => $result
    ]);
} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'PDO Exception: ' . $e->getMessage()
    ]);
} 