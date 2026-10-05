<?php
// Shared helper: resolves a member's withdrawal cycle and whether its window is open.
// Times are stored in the server timezone set in config.php (Africa/Nairobi).

function getWithdrawWindow(PDO $pdo, $userId)
{
    $stmt = $pdo->prepare("SELECT withdraw_cycle FROM users WHERE user_id = :user_id");
    $stmt->execute([':user_id' => $userId]);
    $cycle = $stmt->fetchColumn() ?: 'october';

    $stmt = $pdo->prepare("SELECT opens_at, closes_at FROM withdraw_schedule WHERE cycle = :cycle");
    $stmt->execute([':cycle' => $cycle]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC) ?: ['opens_at' => null, 'closes_at' => null];

    $now = time();
    $opens = $row['opens_at'] ? strtotime($row['opens_at']) : null;
    $closes = $row['closes_at'] ? strtotime($row['closes_at']) : null;
    $isOpen = $opens !== null && $now >= $opens && ($closes === null || $now < $closes);

    return [
        'cycle' => $cycle,
        'opens_at' => $opens ? date('c', $opens) : null,
        'closes_at' => $closes ? date('c', $closes) : null,
        'is_open' => $isOpen,
        'server_now' => date('c', $now),
    ];
}
