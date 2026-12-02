<?php
// Shared helper
function getWithdrawWindow(PDO $pdo, $userId)
{
    $stmt = $pdo->prepare("SELECT withdraw_cycle FROM users WHERE user_id = :user_id");
    $stmt->execute([':user_id' => $userId]);
    $cycle = $stmt->fetchColumn() ?: 'october';

    $stmt = $pdo->prepare("SELECT opens_at, closes_at FROM withdraw_schedule WHERE cycle = :cycle");
    $stmt->execute([':cycle' => $cycle]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC) ?: ['opens_at' => null, 'closes_at' => null];

    // Check the toggle file instead of dates!
    $toggleFile = __DIR__ . '/withdraw_toggles.json';
    $toggles = file_exists($toggleFile) ? json_decode(file_get_contents($toggleFile), true) : [];
    $isOpen = !empty($toggles[$cycle]);

    return [
        'cycle' => $cycle,
        'opens_at' => $row['opens_at'] ? date('c', strtotime($row['opens_at'])) : null,
        'closes_at' => $row['closes_at'] ? date('c', strtotime($row['closes_at'])) : null,
        'is_open' => $isOpen,
        'server_now' => date('c'),
    ];
}