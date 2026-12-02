<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
$method = $_SERVER['REQUEST_METHOD'];
if ($method == "OPTIONS") {
    header("HTTP/1.1 200 OK");
    die();
}

// Include the database configuration file
include 'config.php';
require_once 'channel_lib.php';
include_once 'withdraw_window.php';

// Enable exceptions for PDO errors
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$data = json_decode(file_get_contents('php://input'), true);

if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($data['id'])) {
    $userId = $data['id'];
    include 'rank.php';
    try {
        // Debug log
        $debugLog = [];

        // 1. Get user details
        $stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = :user_id");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_STR);
        $stmt->execute();
        $userDetailz = $stmt->fetch(PDO::FETCH_ASSOC);

        // 2. Get total savings
        $stmt = $pdo->prepare("SELECT SUM(deposit_amount) AS total_deposit FROM deposit WHERE user_id = :user_id");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $totalDeposit = $stmt->fetch(PDO::FETCH_ASSOC)['total_deposit'] ?? 0;

        $stmt = $pdo->prepare("SELECT SUM(amount) AS total_withdraw FROM withdraw WHERE user_id = :user_id");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $totalWithdraw = $stmt->fetch(PDO::FETCH_ASSOC)['total_withdraw'] ?? 0;

        $savings = $totalDeposit - $totalWithdraw;
        $debugLog[] = "Savings: Deposits=$totalDeposit, Withdrawals=$totalWithdraw, Net=$savings";

        // 3. Get total interest
        $stmt = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_interest FROM fund_payout WHERE user_id = :user_id");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $totalIntrest = $stmt->fetch(PDO::FETCH_ASSOC)['total_interest'] ?? 0;

        // Interest credited per year (by the date it was credited), and every payout.
        $payoutDate = "COALESCE(STR_TO_DATE(created, '%d:%m:%Y'), STR_TO_DATE(created, '%d/%m/%Y'), STR_TO_DATE(LEFT(created, 19), '%Y-%m-%d %H:%i:%s'), STR_TO_DATE(LEFT(created, 10), '%Y-%m-%d'))";
        $stmt = $pdo->prepare("SELECT amount, created, YEAR($payoutDate) AS year FROM fund_payout WHERE user_id = :user_id ORDER BY $payoutDate DESC, id DESC");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $interestPayouts = [];
        $interestByYear = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $p) {
            $yr = $p['year'] !== null ? (int) $p['year'] : null;
            $interestPayouts[] = ['amount' => (float) $p['amount'], 'created' => $p['created'], 'year' => $yr];
            $key = $yr === null ? 'unknown' : (string) $yr;
            if (!isset($interestByYear[$key])) {
                $interestByYear[$key] = ['year' => $yr, 'amount' => 0.0, 'payouts' => 0];
            }
            $interestByYear[$key]['amount'] += (float) $p['amount'];
            $interestByYear[$key]['payouts']++;
        }
        $interestByYear = array_values($interestByYear);

        // 4. Calculate total balance
        $totalBalance = $totalIntrest + $totalDeposit - $totalWithdraw;
        $totalIntrestAvailable = ($totalBalance + $totalWithdraw) - $totalDeposit;

        // 5. Fetch ongoing loan details
        $stmt = $pdo->prepare("SELECT id, amount, payback, duration, created FROM loan 
            WHERE user_id = :user_id AND status = 'ongoing' LIMIT 1");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->execute();
        $loan = $stmt->fetch(PDO::FETCH_ASSOC);

        $totalLoan = 0;
        $totalPaid = 0;
        $days_left = 0;
        $loanBalance = 0;
        $loansPaid = [];

        if ($loan) {
            $loanId = $loan['id'];
            $loanAmount = $loan['amount'];
            $loanPayback = $loan['payback'];
            $loanDuration = $loan['duration'];
            $loanCreated = $loan['created'];

            // Calculate days passed since loan creation
            $dateCreated = DateTime::createFromFormat('d:m:Y', $loanCreated);
            $currentDate = new DateTime();
            $daysPassed = $dateCreated->diff($currentDate)->days;
            $days_left = max(0, $loanDuration - $daysPassed);

            // Fetch total payments for this loan
            $stmt = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_paid FROM pay_loan WHERE loan_id = :loan_id");
            $stmt->bindParam(':loan_id', $loanId, PDO::PARAM_INT);
            $stmt->execute();
            $totalPaid = $stmt->fetch(PDO::FETCH_ASSOC)['total_paid'];

            // Fetch payment details
            $stmt = $pdo->prepare("SELECT amount, created FROM pay_loan WHERE loan_id = :loan_id ORDER BY id ASC");
            $stmt->bindParam(':loan_id', $loanId, PDO::PARAM_INT);
            $stmt->execute();
            $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $runningTotal = 0;
            foreach ($payments as $payment) {
                $runningTotal += floatval($payment['amount']);
                $balance = floatval($loanPayback) - $runningTotal;
                $loansPaid[] = [
                    'total_payback' => floatval($loanPayback),
                    'amount_paid_back' => floatval($payment['amount']),
                    'balance' => $balance,
                    'created' => $payment['created']
                ];
            }

            $loanBalance = $loanPayback - $totalPaid;
            $totalLoan = $loanPayback;
            $debugLog[] = "Loan $loanId: Payback=$loanPayback, Paid=$totalPaid, Balance=$loanBalance, Days Passed=$daysPassed";

            // Handle renewals
            if ($daysPassed >= $loanDuration && $loanBalance > 0) {
                $stmt = $pdo->prepare("
                    SELECT id, amount, payback, created, duration 
                    FROM loan 
                    WHERE (id = :loan_id OR renewed_from = :loan_id OR id IN (
                        SELECT renewed_from FROM loan WHERE renewed_from IS NOT NULL
                    )) 
                    AND status = 'ongoing' 
                    ORDER BY created DESC 
                    LIMIT 1
                ");
                $stmt->bindParam(':loan_id', $loanId, PDO::PARAM_INT);
                $stmt->execute();
                $currentLoan = $stmt->fetch(PDO::FETCH_ASSOC);

                if ($currentLoan) {
                    $currentDateCreated = DateTime::createFromFormat('d:m:Y', $currentLoan['created']);
                    $daysSinceLastRenewal = $currentDateCreated->diff($currentDate)->days;
                    $totalDaysPassed = DateTime::createFromFormat('d:m:Y', $loanCreated)->diff($currentDate)->days;
                    $expectedRenewals = floor($totalDaysPassed / $loanDuration);

                    $stmt = $pdo->prepare("
                        SELECT COUNT(*) 
                        FROM loan 
                        WHERE renewed_from = :loan_id OR id = :loan_id
                    ");
                    $stmt->bindParam(':loan_id', $loanId, PDO::PARAM_INT);
                    $stmt->execute();
                    $existingRenewals = $stmt->fetchColumn() - 1;

                    if ($daysSinceLastRenewal >= $loanDuration && $existingRenewals < $expectedRenewals) {
                        $pdo->beginTransaction();
                        try {
                            $currentAmount = $currentLoan['amount'];
                            $currentPayback = $currentLoan['payback'];
                            $interestRate = ($currentPayback - $currentAmount) / $currentAmount;
                            $newLoanAmount = $loanBalance;
                            $newPayback = $newLoanAmount * (1 + $interestRate);

                            // Close current loan
                            $stmt = $pdo->prepare("UPDATE loan SET status = 'closed' WHERE id = :loan_id AND status = 'ongoing'");
                            $stmt->bindParam(':loan_id', $currentLoan['id'], PDO::PARAM_INT);
                            $stmt->execute();

                            // Create new renewal
                            $dateNow = date('d:m:Y');
                            $stmt = $pdo->prepare("
                                INSERT INTO loan (user_id, amount, payback, duration, created, status, approved, renewed_from) 
                                VALUES (:user_id, :amount, :payback, :duration, :created, 'ongoing', '1', :renewed_from)
                            ");
                            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
                            $stmt->bindParam(':amount', $newLoanAmount, PDO::PARAM_STR);
                            $stmt->bindParam(':payback', $newPayback, PDO::PARAM_STR);
                            $stmt->bindParam(':duration', $loanDuration, PDO::PARAM_INT);
                            $stmt->bindParam(':created', $dateNow, PDO::PARAM_STR);
                            $stmt->bindParam(':renewed_from', $currentLoan['id'], PDO::PARAM_INT);
                            $stmt->execute();

                            // Update response variables
                            $loanBalance = $newPayback;
                            $days_left = $loanDuration;
                            $totalPaid = 0;
                            $loansPaid = [];
                            $totalLoan = $newPayback;
                            $debugLog[] = "Renewed loan {$currentLoan['id']} to new loan: Amount=$newLoanAmount, Payback=$newPayback";

                            $pdo->commit();
                        } catch (Exception $e) {
                            $pdo->rollBack();
                            $debugLog[] = "Renewal failed for loan {$currentLoan['id']}: " . $e->getMessage();
                        }
                    } else {
                        $debugLog[] = "No renewal needed for loan {$currentLoan['id']}: Days since last renewal=$daysSinceLastRenewal, Expected renewals=$expectedRenewals, Existing=$existingRenewals";
                    }
                }
            }
        }

        // 6. Calculate credit score
        $stmt = $pdo->prepare("SELECT id, amount, payback, duration, created, status, renewed_from FROM loan 
            WHERE user_id = :user_id AND approved = '1' ORDER BY created ASC");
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
        $totalCreditPaid = 0;
        $totalCreditPayback = 0;
        $outstandingBalance = 0;
        $loanTypes = [];
        $today = new DateTime();
        $sevenYearsAgo = (clone $today)->modify('-7 years');

        $processedLoanIds = [];
        foreach ($loans as $loan) {
            $loanId = $loan['id'];
            if (in_array($loanId, $processedLoanIds)) {
                $debugLog[] = "Loan $loanId skipped: Already processed in renewal chain";
                continue;
            }

            $createdDate = DateTime::createFromFormat('d:m:Y', $loan['created']);
            if ($createdDate < $sevenYearsAgo) {
                $debugLog[] = "Loan $loanId (created {$loan['created']}) skipped: Older than 7 years";
                continue;
            }

            $totalLoans++;
            $loanAmount = floatval($loan['amount']);
            $loanPayback = floatval($loan['payback']);
            $loanDuration = intval($loan['duration']);
            $loanCreated = $loan['created'];
            $loanStatus = $loan['status'];
            $renewedFrom = $loan['renewed_from'];

            $loanTypes[$loanDuration <= 30 ? 'short-term' : 'long-term'] = true;

            $currentLoanId = $loanId;
            $totalLoanPayback = $loanPayback;
            $totalLoanPaid = 0;
            $lastPaymentDate = $loanCreated;
            $renewalChain = [$loanId];
            $originalCreatedDate = $createdDate;
            $originalDuration = $loanDuration;

            while ($currentLoanId !== null) {
                $processedLoanIds[] = $currentLoanId;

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

                    if ($cumulativePaid >= $totalLoanPayback && $lastPaymentDate == $loanCreated) {
                        $lastPaymentDate = $payment['created'];
                    }

                    if ($daysSincePayment <= 730) {
                        $dueDate = (clone $originalCreatedDate)->modify("+{$originalDuration} days");
                        if ($paymentDate <= $dueDate) {
                            $recentEarlyPayments += $weight;
                        }
                    }
                }
                $totalLoanPaid = $cumulativePaid;

                $debugLog[] = "Loan $currentLoanId: Paid $totalLoanPaid of $totalLoanPayback, Status: $loanStatus";

                $stmt3 = $pdo->prepare("SELECT id, payback, created, duration FROM loan 
                    WHERE renewed_from = :loan_id AND user_id = :user_id AND approved = '1'");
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

            if ($loanStatus == 'closed') {
                $totalLoanPaid = $totalLoanPayback;
                $debugLog[] = "Loan $loanId (chain: " . implode(", ", $renewalChain) . ") marked closed, setting outstanding balance to 0";
            }

            $totalCreditPaid += $totalLoanPaid;
            $totalCreditPayback += $totalLoanPayback;
            $outstandingBalance += ($totalLoanPayback - $totalLoanPaid);

            $dueDate = (clone $originalCreatedDate)->modify("+{$originalDuration} days");
            $delayWeight = $today->diff($dueDate)->days <= 365 ? 1.0 : ($today->diff($dueDate)->days <= 1095 ? 0.5 : ($today->diff($dueDate)->days <= 1825 ? 0.1 : 0.01));

            if ($totalLoanPaid == 0 && $today > $dueDate && $loanStatus == 'ongoing') {
                $delay = $today->diff($dueDate)->days;
                $latePayments++;
                $weightedDelayDays += min($delay, 365) * $delayWeight;
                $debugLog[] = "Loan $loanId: Unpaid, ongoing, delay $delay days";
            } elseif ($totalLoanPaid >= $totalLoanPayback) {
                $lastPaidDate = DateTime::createFromFormat('d:m:Y', $lastPaymentDate);
                if ($lastPaidDate && $dueDate && $lastPaidDate > $dueDate) {
                    $delay = $lastPaidDate->diff($dueDate)->days;
                    $latePayments++;
                    $weightedDelayDays += min($delay, 365) * $delayWeight;
                    $weightedOnTimePayments += $delayWeight;
                    $debugLog[] = "Loan $loanId: Paid late, delay $delay days";
                } else {
                    $onTimePayments++;
                    $weightedOnTimePayments += $delayWeight;
                    $debugLog[] = "Loan $loanId: Paid on time or early";
                }
            } elseif ($totalLoanPaid < $totalLoanPayback && $today > $dueDate) {
                $delay = $today->diff($dueDate)->days;
                $latePayments++;
                $weightedDelayDays += min($delay, 365) * $delayWeight;
                $debugLog[] = "Loan $loanId: Partially paid, delay $delay days";
            }
        }

        // Calculate savings percentile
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

        // Calculate credit score
        $paymentScore = ($totalCreditPayback > 0) ? min(1, $totalCreditPaid / $totalCreditPayback) : 0;
        $onTimeRatio = $weightedPayments > 0 ? $weightedOnTimePayments / $weightedPayments : 1;
        $delayPenalty = ($totalLoans > 0) ? min(1, $weightedDelayDays / ($totalLoans * 7)) : 0;
        $creditUtilization = ($totalCreditPayback > 0) ? $outstandingBalance / $totalCreditPayback : 0;
        $utilizationScore = max(0, 1 - $creditUtilization);
        $loanDiversityScore = count($loanTypes) >= 2 ? 1 : count($loanTypes) * 0.5;
        $trendBonus = min(5, ($recentEarlyPayments / max(1, $totalPayments)) * 5);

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

        $score = (
            $weights['payment'] * $paymentScore +
            $weights['on_time'] * $onTimeRatio +
            $weights['delay'] * (1 - $delayPenalty) +
            $weights['savings'] * $savingsScore +
            $weights['utilization'] * $utilizationScore +
            $weights['diversity'] * $loanDiversityScore
        ) * 100 + $trendBonus;
        $score = max(0, min(100, round($score)));

        // Three-line explanation
        $explanation = [];
        $explanation[] = "Your credit score is {$score}/100.";
        $explanation[] = sprintf("You paid %.0f%% of loans with %.0f%% on time; %d late payment(s).", $paymentScore * 100, $onTimeRatio * 100, $latePayments);
        $explanation[] = sprintf("Savings in %.0fth percentile and %.1f-point trend bonus %s score; reduce UGX %s balance.", $savingsPercentile, $trendBonus, $trendBonus > 0 ? "boost" : "limit", number_format($outstandingBalance));

        // 7. Fetch transactions
        $transactions = zillion_member_transactions($pdo, $userId, 6);

        // 8. Get notifications
        $query = "
            SELECT 
                n.id, n.note, 
                CASE 
                    WHEN rn.status = 1 THEN 'read' 
                    ELSE 'unread' 
                END AS status
            FROM 
                note n
            LEFT JOIN 
                read_note rn 
                ON n.id = rn.note_id AND rn.user_id = :user_id
            ORDER BY n.id DESC LIMIT 5";
        $stmt = $pdo->prepare($query);
        $stmt->execute(['user_id' => $userId]);
        $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);
 
        // 9. Prepare response
        $responseData = [
            'rank'=>$ranker,
            'userDetails' => $userDetailz,
            'loanButton' => $loanBalance === 0,
            'total_intrest' => $totalIntrestAvailable,
            'interest_by_year' => $interestByYear,
            'interest_payouts' => $interestPayouts,
            'total_deposit' => $totalDeposit,
            'total_withdraw' => $totalWithdraw,
            'total_balance' => $totalBalance,
            'total_loan' => $totalLoan,
            'total_paid' => $totalPaid,
            'days_left' => $days_left,
            'loan_balance' => $loanBalance,
            'transactions' => $transactions,
            'note' => $notes,
            'paidLoan' => $totalPaid,
            'loans_paid' => $loansPaid,
            'withdraw_window' => getWithdrawWindow($pdo, $userId),
            'savings' => $savings,
            'credit_score' => $score,
            'credit_details' => [
                'explanation' => implode(' ', $explanation),
                'payment_score' => round($paymentScore * 100, 2),
                'on_time_ratio' => round($onTimeRatio * 100, 2),
                'delay_penalty' => round($delayPenalty * 100, 2),
                'savings_score' => round($savingsScore * 100, 2),
                'savings_percentile' => $savingsPercentile,
                'utilization_score' => round($utilizationScore * 100, 2),
                'diversity_score' => round($loanDiversityScore * 100, 2),
                'trend_bonus' => round($trendBonus, 2),
                'total_paid' => $totalCreditPaid,
                'total_payback' => $totalCreditPayback,
                'total_savings' => $savings,
                'outstanding_balance' => $outstandingBalance,
                'late_payments' => $latePayments,
                'total_delay_days' => $weightedDelayDays,
                'loan_types' => array_keys($loanTypes)
            ],
            'debug_log' => $debugLog
        ];

        echo json_encode([
            'status' => 'success',
            'message' => 'Data retrieved successfully',
            'data' => $responseData
        ]);

    } catch (PDOException $e) {
        echo json_encode([
            'status' => 'error',
            'message' => 'PDO Exception: ' . $e->getMessage()
        ]);
    }
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid request method or user ID not provided'
    ]);
}
?>