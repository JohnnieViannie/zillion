<?php
require_once 'config.php'; // <-- Your DB connection file


try {
    $stmt = $pdo->prepare("INSERT INTO mobile_money_transaction (
        user_id, transaction_type, amount, status, message, customer_reference, internal_reference, msisdn, currency, provider, charge, processed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");

    $stmt->execute([
        $data['user_id'],
        $data['type'] ?? 'mobile-money_deposit',
        $data['amount'],
        'success',
        $relworx_response['message'] ?? '',
        $data['reference'],
        $relworx_response['internal_reference'] ?? null,
        $data['msisdn'],
        $data['currency'],
        $data['provider'] ?? 'relworx', // provider
        0, // charge (set as needed)
        0  // processed (set as needed)
    ]);
    $transaction_id = $pdo->lastInsertId();
} catch (Exception $e) {
    echo json_encode(['status' => 'error', 'message' => 'DB error: ' . $e->getMessage()]);
    exit;
}


?>