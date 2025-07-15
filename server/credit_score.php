<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] == "OPTIONS") {
    header("HTTP/1.1 200 OK");
    die();
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$data = json_decode(file_get_contents('php://input'), true);

if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($data['id'])) {
    $userId = $data['id'];
    try {
        // 1. Get total savings
        $stmt = $pdo->prepare("SELECT SUM(deposit_amount) AS total_deposit FROM deposit WHERE user_id = :user_id");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $totalDeposit = $stmt->fetch(PDO::FETCH_ASSOC)['total_deposit'] ?? 0;

        $stmt = $pdo->prepare("SELECT SUM(amount) AS total_withdraw FROM withdraw WHERE user_id = :user_id");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $totalWithdraw = $stmt->fetch(PDO::FETCH_ASSOC)['total_withdraw'] ?? 0;

        $savings = $totalDeposit - $totalWithdraw;

        // 2. Get savings for all users to calculate percentile
        $stmt = $pdo->prepare("
            SELECT SUM(d.deposit_amount) - COALESCE(SUM(w.amount), 0) AS savings
            FROM deposit d
            LEFT JOIN withdraw w ON d.user_id = w.user_id
            GROUP BY d.user_id
            HAVING savings IS NOT NULL
            ORDER BY savings ASC
        ");
        $stmt->execute();
        $allSavings = $stmt->fetchAll(PDO::FETCH_COLUMN);

        // Calculate savings percentile
        $savingsScore = 0;
        $savingsPercentile = 0;
        if (!empty($allSavings)) {
            $rank = 0;
            $totalUsers = count($allSavings);
            foreach ($allSavings as $index => $otherSavings) {
                if ($savings > $otherSavings) {
                    $rank++;
                } elseif ($savings == $otherSavings) {
                    $rank += 0.5;
                }
            }
            $savingsScore = min(1, $rank / $totalUsers);
            $savingsPercentile = round($savingsScore * 100, 2);
        } else {
            $savingsScore = ($savings > 0) ? 0.5 : 0;
            $savingsPercentile = $savingsScore * 100;
        }

        // 3. Get loan history, handling renewals
        $stmt = $pdo->prepare("SELECT id, amount, payback, duration, created, status, renewed_from FROM loan WHERE user_id = :user_id AND approved = '1' AND status != 'rejected' ORDER BY created ASC");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $onTimePayments = 0;
        $latePayments = 0;
        $totalPayments = 0;
        $weightedPayments = 0;
        $weightedOnTimePayments = 0;
        $weightedDelayDays = 0;
        $recentEarlyPayments = 0;
        $totalLoans = 0;
        $totalPaid = 0;
        $totalPayback = 0;
        $outstandingBalance = 0;
        $loanTypes = [];
        $today = new DateTime();
        $sevenYearsAgo = (clone $today)->modify('-7 years');

        // Track processed loans to avoid double-counting renewals
        $processedLoanIds = [];

        foreach ($loans as $loan) {
            $loanId = $loan['id'];
            if (in_array($loanId, $processedLoanIds)) {
                continue; // Skip if already processed
            }

            // Skip loans older than 7 years
            $createdDate = DateTime::createFromFormat('d:m:Y', $loan['created']);
            if ($createdDate < $sevenYearsAgo) {
                continue;
            }

            $totalLoans++;
            $loanAmount = floatval($loan['amount']);
            $loanPayback = floatval($loan['payback']);
            $loanDuration = intval($loan['duration']);
            $loanCreated = $loan['created'];
            $loanStatus = $loan['status'];
            $renewedFrom = $loan['renewed_from'];

            // Track loan type
            $loanTypes[$loanDuration <= 30 ? 'short-term' : 'long-term'] = true;

            // Handle renewals: Aggregate payments across chain
            $currentLoanId = $loanId;
            $totalLoanPayback = $loanPayback;
            $totalLoanPaid = 0;
            $lastPaymentDate = $loanCreated;
            $renewalChain = [$loanId];
            $originalCreatedDate = $createdDate; // Use original loan's created date
            $originalDuration = $loanDuration;   // Use original loan's duration

            // Follow renewal chain
            while ($currentLoanId !== null) {
                $processedLoanIds[] = $currentLoanId;

                // Get payments for current loan
                $stmt2 = $pdo->prepare("SELECT amount, created FROM pay_loan WHERE loan_id = :loan_id ORDER BY created ASC");
                $stmt2->bindParam(':loan_id', $currentLoanId, PDO::PARAM_INT);
                $stmt2->execute();
                $payments = $stmt2->fetchAll(PDO::FETCH_ASSOC);

                $cumulativePaid = $totalLoanPaid;
                foreach ($payments as $payment) {
                    $cumulativePaid += floatval($payment['amount']);
                    $paymentDate = DateTime::createFromFormat('d:m:Y', $payment['created']);
                    $daysSincePayment = $today->diff($paymentDate)->days;
                    $weight = $daysSincePayment <= 365 ? 1.0 : ($daysSincePayment <= 1095 ? 0.5 : ($daysSincePayment <= 1825 ? 0.1 : 0.01));
                    $totalPayments++;
                    $weightedPayments += $weight;

                    // Track when loan is fully paid
                    if ($cumulativePaid >= $totalLoanPayback && $lastPaymentDate == $loanCreated) {
                        $lastPaymentDate = $payment['created'];
                    }

                    // Check for recent early payments (within 2 years)
                    if ($daysSincePayment <= 730) {
                        $dueDate = (clone $originalCreatedDate)->modify("+{$originalDuration} days");
                        if ($paymentDate <= $dueDate) {
                            $recentEarlyPayments += $weight;
                        }
                    }
                }
                $totalLoanPaid = $cumulativePaid;

                // Find next loan in renewal chain
                $stmt3 = $pdo->prepare("SELECT id, payback, created, duration FROM loan WHERE renewed_from = :loan_id AND user_id = :user_id AND approved = '1'");
                $stmt3->bindParam(':loan_id', $currentLoanId, PDO::PARAM_INT);
                $stmt3->bindParam(':user_id', $userId, PDO::PARAM_INT);
                $stmt3->execute();
                $nextLoan = $stmt3->fetch(PDO::FETCH_ASSOC);
                if ($nextLoan) {
                    $currentLoanId = $nextLoan['id'];
                    $totalLoanPayback += floatval($nextLoan['payback']);
                    $renewalChain[] = $currentLoanId;
                } else {
                    $currentLoanId = null;
                }
            }

            $totalPaid += $totalLoanPaid;
            $totalPayback += $totalLoanPayback;
            $outstandingBalance += ($totalLoanPayback - $totalLoanPaid);

            // Calculate delay using original loan's due date
            $dueDate = (clone $originalCreatedDate)->modify("+{$originalDuration} days");
            $delayWeight = $today->diff($dueDate)->days <= 365 ? 1.0 : ($today->diff($dueDate)->days <= 1095 ? 0.5 : ($today->diff($dueDate)->days <= 1825 ? 0.1 : 0.01));

            if ($totalLoanPaid == 0 && $today > $dueDate && $loanStatus == 'ongoing') {
                // Unpaid ongoing loan
                $delay = $today->diff($dueDate)->days;
                $latePayments++;
                $weightedDelayDays += min($delay, 365) * $delayWeight;
            } elseif ($totalLoanPaid >= $totalLoanPayback) {
                // Fully paid loan
                $lastPaidDate = DateTime::createFromFormat('d:m:Y', $lastPaymentDate);
                if ($lastPaidDate && $dueDate && $lastPaidDate > $dueDate) {
                    // Late payment
                    $delay = $lastPaidDate->diff($dueDate)->days;
                    $latePayments++;
                    $weightedDelayDays += min($delay, 365) * $delayWeight;
                    $weightedOnTimePayments += $delayWeight; // Count as a payment
                } else {
                    // On-time or early payment
                    $onTimePayments++;
                    $weightedOnTimePayments += $delayWeight;
                }
            } elseif ($totalLoanPaid < $totalLoanPayback && $today > $dueDate) {
                // Partially paid, past due
                $delay = $today->diff($dueDate)->days;
                $latePayments++;
                $weightedDelayDays += min($delay, 365) * $delayWeight;
            }
        }

        // 4. Calculate score components
        $paymentScore = ($totalPayback > 0) ? min(1, $totalPaid / $totalPayback) : 0;
        $onTimeRatio = $weightedPayments > 0 ? $weightedOnTimePayments / $weightedPayments : 1;
        $delayPenalty = ($totalLoans > 0) ? min(1, $weightedDelayDays / ($totalLoans * 7)) : 0;
        $creditUtilization = ($totalPayback > 0) ? $outstandingBalance / $totalPayback : 0;
        $utilizationScore = max(0, 1 - $creditUtilization);
        $loanDiversityScore = count($loanTypes) >= 2 ? 1 : count($loanTypes) * 0.5;

        // Trend bonus: Reward recent early payments
        $trendBonus = min(5, ($recentEarlyPayments / max(1, $totalPayments)) * 5); // Up to 5 points

        // Dynamic weights
        $weights = $totalLoans > 0 ? [
            'payment' => 0.35,
            'on_time' => 0.20,
            'delay' => 0.15,
            'savings' => 0.15,
            'utilization' => 0.10,
            'diversity' => 0.05
        ] : [
            'payment' => 0.10,
            'on_time' => 0.10,
            'delay' => 0.10,
            'savings' => 0.50,
            'utilization' => 0.10,
            'diversity' => 0.10
        ];

        // Calculate final score
        $score = (
            $weights['payment'] * $paymentScore +
            $weights['on_time'] * $onTimeRatio +
            $weights['delay'] * (1 - $delayPenalty) +
            $weights['savings'] * $savingsScore +
            $weights['utilization'] * $utilizationScore +
            $weights['diversity'] * $loanDiversityScore
        ) * 100 + $trendBonus;
        $score = max(0, min(100, round($score)));

        // 5. Generate concise 3-line explanation
        $explanation = [];
        $explanation[] = "Your credit score is {$score}/100.";
        $explanation[] = sprintf("You paid %.0f%% of loans with %.0f%% on time; %d late payment(s).", $paymentScore * 100, $onTimeRatio * 100, $latePayments);
        if ($savingsPercentile >= 50) {
            $savingsText = "Your savings are above average";
        } else {
            $savingsText = "Your savings are below average, save more money to increase score";
        }
        $utilization = ($totalPayback > 0) ? ($outstandingBalance / $totalPayback) : 0;
        $reduceBalanceAdvice = ($utilization >= 0.7)
            ? " Try to reduce your balance (UGX " . number_format($outstandingBalance) . ")."
            : "";
        $explanation[] = sprintf(
            "%s. Bonus for early loan payments: %.1f points.%s",
            $savingsText,
            $trendBonus,
            $reduceBalanceAdvice
        );

        // 6. Output response
        echo json_encode([
            'status' => 'success',
            'credit_score' => $score,
            'details' => [
                'explanation' => implode(' ', $explanation),
                'payment_score' => round($paymentScore * 100, 2),
                'on_time_ratio' => round($onTimeRatio * 100, 2),
                'delay_penalty' => round($delayPenalty * 100, 2),
                'savings_score' => round($savingsScore * 100, 2),
                'savings_percentile' => $savingsPercentile,
                'utilization_score' => round($utilizationScore * 100, 2),
                'diversity_score' => round($loanDiversityScore * 100, 2),
                'trend_bonus' => round($trendBonus, 2),
                'total_paid' => $totalPaid,
                'total_payback' => $totalPayback,
                'total_savings' => $savings,
                'outstanding_balance' => $outstandingBalance,
                'late_payments' => $latePayments,
                'total_delay_days' => $weightedDelayDays,
                'loan_types' => array_keys($loanTypes)
            ]
        ]);
    } catch (PDOException $e) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Database error: ' . $e->getMessage()
        ]);
    }
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid request method or user ID not provided'
    ]);
}
?>