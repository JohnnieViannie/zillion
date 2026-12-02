<?php

// Fetch total deposits
$stmt = $pdo->prepare("SELECT SUM(deposit_amount) AS total_deposit FROM deposit WHERE user_id = :user_id");
$stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
$stmt->execute();
$totalDeposit = $stmt->fetch(PDO::FETCH_ASSOC)['total_deposit'] ?? 0;

// Fetch total interest 
$stmt = $pdo->prepare("
    SELECT 
        COALESCE(SUM(amount), 0) AS total_interest
    FROM fund_payout 
    WHERE user_id = :id
");
$stmt->bindParam(':id', $userId, PDO::PARAM_INT);
$stmt->execute();
$totalInterest = $stmt->fetch(PDO::FETCH_ASSOC)['total_interest'] ?? 0;

// Fetch total withdrawals
$stmt = $pdo->prepare("SELECT SUM(amount) AS total_withdraw FROM withdraw WHERE user_id = :user_id AND status <> 'pending'");
$stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
$stmt->execute();
$totalWithdraw = $stmt->fetch(PDO::FETCH_ASSOC)['total_withdraw'] ?? 0;

// Calculate the total balance
$totalBalance = $totalInterest + $totalDeposit - $totalWithdraw;

// Insert the transaction with the real date and time (East Africa Time, set in config.php).
// $date from the callers is a "dd:mm:YYYY" string, which the DATETIME column stored as
// 0000-00-00 00:00:00, so it is not used here.
$createdAt = date('Y-m-d H:i:s');
$stmt = $pdo->prepare("INSERT INTO transaction (user_id, transaction_id, transaction_type, amount, balance, created)
                       VALUES (:user_id, :transaction_id, :transaction_type, :amount, :balance, :created)");
$stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
$stmt->bindParam(':transaction_id', $transactionId, PDO::PARAM_INT);
$stmt->bindParam(':transaction_type', $transactionType, PDO::PARAM_STR);
$stmt->bindParam(':amount', $amount, PDO::PARAM_INT);
$stmt->bindParam(':balance', $totalBalance, PDO::PARAM_INT);
$stmt->bindParam(':created', $createdAt, PDO::PARAM_STR);

$stmt->execute();
