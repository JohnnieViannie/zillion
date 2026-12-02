<?php
// Loan interest rates by term (days). Loans that are no more than the member's own
// savings (deposits minus withdrawals) get the reduced rate.
// Keep in sync with site/src/lib/loanRates.ts.

function loanStandardRates()
{
    return [30 => 0.04, 60 => 0.07, 90 => 0.10, 180 => 0.15];
}

function loanReducedRates()
{
    return [30 => 0.03, 60 => 0.05, 90 => 0.08, 180 => 0.12];
}

function memberSavings(PDO $pdo, $userId)
{
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(deposit_amount), 0) FROM deposit WHERE user_id = :user_id");
    $stmt->execute([':user_id' => $userId]);
    $deposits = (float) $stmt->fetchColumn();

    $stmt = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) FROM withdraw WHERE user_id = :user_id");
    $stmt->execute([':user_id' => $userId]);
    $withdrawals = (float) $stmt->fetchColumn();

    return $deposits - $withdrawals;
}

/** Returns ['rate' => float, 'payback' => int, 'reduced' => bool, 'savings' => float]. */
function computeLoanTerms(PDO $pdo, $userId, $amount, $period)
{
    $amount = (float) $amount;
    $period = (int) $period;
    $savings = memberSavings($pdo, $userId);
    $reduced = $amount > 0 && $savings > 0 && $amount <= $savings;

    $table = $reduced ? loanReducedRates() : loanStandardRates();
    $rate = $table[$period] ?? $table[30];

    return [
        'rate' => $rate,
        'payback' => (int) round($amount * (1 + $rate)),
        'reduced' => $reduced,
        'savings' => $savings,
    ];
}
