<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// CORS headers
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header("Access-Control-Expose-Headers: Content-Length, X-JSON");
header("Access-Control-Max-Age: 86400");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit(0);
}

// Include the database configuration file
include 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Retrieve input data
    $input = json_decode(file_get_contents('php://input'), true);
    $password = $input['password'] ?? '';
    $email = $input['email'] ?? '';
    $myPayout = isset($input['partialAmount']) && $input['partialAmount'] > 0 ? $input['partialAmount'] : null;

    try {
        // Input validation
        if (empty($email) || empty($password)) {
            throw new Exception('Email and password are required');
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new Exception('Invalid email format');
        }

        // Begin transaction
        $pdo->beginTransaction();

        // Verify user password
        $passwordQuery = $pdo->prepare("SELECT password FROM users WHERE email = :email");
        $passwordQuery->bindParam(':email', $email, PDO::PARAM_STR);
        $passwordQuery->execute();
        $user = $passwordQuery->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, $user['password'])) {
            throw new Exception('Invalid email or password');
        }

        // Step 1: Calculate total loan interest
        $stmt = $pdo->query("SELECT id, amount, payback FROM loan WHERE payback > 0");
        $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $totalLoanInterest = 0;
        $loanStatusDebug = [];

        foreach ($loans as $loan) {
            $loan_id = $loan['id'];
            $loanAmount = $loan['amount'];
            $paybackAmount = $loan['payback'];

            $totalInterestForLoan = $paybackAmount - $loanAmount;

            $stmt = $pdo->prepare("SELECT SUM(amount) AS total_paid FROM pay_loan WHERE loan_id = ?");
            $stmt->execute([$loan_id]);
            $totalPaid = $stmt->fetch(PDO::FETCH_ASSOC)['total_paid'] ?? 0;

            if ($totalPaid == 0) {
                $loanStatusDebug[] = [
                    'loan_id' => $loan_id,
                    'status' => 'no_payments',
                    'interest_paid' => 0,
                    'total_paid' => $totalPaid,
                    'loan_amount' => $loanAmount,
                    'payback_amount' => $paybackAmount
                ];
                continue;
            }

            if ($totalPaid >= $paybackAmount) {
                $interestPaid = $totalInterestForLoan;
                $totalLoanInterest += $interestPaid;
                $loanStatusDebug[] = [
                    'loan_id' => $loan_id,
                    'status' => 'fully_paid',
                    'interest_paid' => $interestPaid,
                    'total_paid' => $totalPaid,
                    'loan_amount' => $loanAmount,
                    'payback_amount' => $paybackAmount
                ];
                continue;
            }

            $paymentProportion = $totalPaid / $paybackAmount;
            $interestPaid = $totalInterestForLoan * $paymentProportion;
            $totalLoanInterest += $interestPaid;
            $loanStatusDebug[] = [
                'loan_id' => $loan_id,
                'status' => 'partially_paid',
                'interest_paid' => round($interestPaid, 3),
                'total_paid' => $totalPaid,
                'loan_amount' => $loanAmount,
                'payback_amount' => $paybackAmount
            ];
        }

        // Step 2: Calculate total other investment interest
        $stmt = $pdo->prepare("
            SELECT SUM(iu.amount * (iu.rate / 100)) AS total_otherInvestment
            FROM investment_update iu
            JOIN other_investments oi ON iu.inv_id = oi.id
        ");
        $stmt->execute();
        $totalOtherInterest = $stmt->fetch(PDO::FETCH_ASSOC)['total_otherInvestment'] ?? 0;

        // Step 3: Calculate total interest paid out
        $stmt = $pdo->prepare("SELECT SUM(amount) AS total_amount FROM fund_payout");
        $stmt->execute();
        $totalInterestPaid = $stmt->fetch(PDO::FETCH_ASSOC)['total_amount'] ?? 0;

        // Step 4: Calculate total expenses
        $stmt = $pdo->prepare("SELECT SUM(amount) AS total_amount FROM expenses");
        $stmt->execute();
        $totalExpenseAmount = $stmt->fetch(PDO::FETCH_ASSOC)['total_amount'] ?? 0;

        // Step 5: Calculate total available interest
        $stmt = $pdo->prepare("SELECT SUM(amount) AS total_investments FROM investment_intrest");
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        $totalInvestmentsInterest = $result['total_investments'];
        $totalInterestAvailable = (int) $totalInvestmentsInterest + (int) $totalOtherInterest + (int) $totalLoanInterest - (int) $totalInterestPaid - (int) $totalExpenseAmount;

        // Set payout to total available if not passed manually
        $myPayout = $myPayout ?? $totalInterestAvailable;

        // Step 6: Ensure requested payout does not exceed available interest
        if ($myPayout > $totalInterestAvailable) {
            throw new Exception('Requested payout exceeds available interest.');
        }

        // Step 7: Get all transactions (deposits and withdrawals) with dates
        $stmt = $pdo->query("SELECT user_id, deposit_amount AS amount, date, 'deposit' AS type FROM deposit WHERE date IS NOT NULL");
        if ($stmt === false) {
            throw new Exception('Failed to execute deposit query: ' . implode(', ', $pdo->errorInfo()));
        }
        $deposits = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $stmt = $pdo->query("SELECT user_id, -amount AS amount, created AS date, 'withdrawal' AS type FROM withdraw WHERE created IS NOT NULL");
        if ($stmt === false) {
            throw new Exception('Failed to execute withdrawal query: ' . implode(', ', $pdo->errorInfo()));
        }
        $withdrawals = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $allTransactions = array_merge($deposits, $withdrawals);
        usort($allTransactions, function ($a, $b) {
            return strtotime($a['date']) - strtotime($b['date']);
        });

        // Step 8: Calculate daily weighted balances
        $userWeightedBalances = [];
        $calculationStartDate = new DateTime('2020-01-01');
        $calculationEndDate = new DateTime(); // Current date

        $dateRangeDebug = [
            'start_date' => $calculationStartDate->format('Y-m-d'),
            'end_date' => $calculationEndDate->format('Y-m-d'),
            'sample_deposit_dates' => array_slice(array_column($deposits, 'date'), 0, 5),
            'sample_withdrawal_dates' => array_slice(array_column($withdrawals, 'date'), 0, 5)
        ];

        // Members the admin excluded in the payout step give up their share; it goes to everyone else.
        $excludedIds = array_map('strval', (array) ($input['excluded_ids'] ?? []));
        $stmt = $pdo->query("SELECT user_id FROM users");
        $users = array_values(array_filter(
            $stmt->fetchAll(PDO::FETCH_ASSOC),
            fn($u) => !in_array((string) $u['user_id'], $excludedIds, true)
        ));

        foreach ($users as $user) {
            $userId = $user['user_id'];
            $balance = 0;
            $weightedSum = 0;
            $previousDate = clone $calculationStartDate;

            // Filter and sort transactions for this user
            $userTransactions = array_filter($allTransactions, fn($t) => $t['user_id'] == $userId);
            usort($userTransactions, fn($a, $b) => strtotime($a['date']) - strtotime($b['date']));

            // Process each day in the period
            $period = new DatePeriod(
                $calculationStartDate,
                new DateInterval('P1D'),
                $calculationEndDate->modify('+1 day') // Include end date
            );

            foreach ($period as $date) {
                $dateStr = $date->format('Y-m-d');

                // Process all transactions up to and including the current date
                foreach ($userTransactions as $transaction) {
                    $transactionDate = date('Y-m-d', strtotime($transaction['date']));
                    if ($transactionDate > $dateStr) {
                        break; // No more transactions for this date
                    }
                    if ($transactionDate <= $dateStr) {
                        $balance += $transaction['amount'];
                    }
                }

                // Ensure balance doesn't go negative (if applicable)
                $balance = max(0, $balance);

                // Calculate days since previous date for weighting
                $days = $previousDate->diff($date)->days;
                $weightedSum += $balance * $days;
                $previousDate = clone $date;
            }

            $userWeightedBalances[$userId] = $weightedSum;
        }

        $debugInfo = [
            'deposits_found' => count($deposits),
            'withdrawals_found' => count($withdrawals),
            'total_transactions' => count($allTransactions),
            'user_weighted_balances' => $userWeightedBalances,
            'total_weighted_balance' => array_sum($userWeightedBalances),
            'date_range_debug' => $dateRangeDebug
        ];

        $totalWeightedBalance = array_sum($userWeightedBalances);

        if ($totalWeightedBalance <= 0) {
            throw new Exception('No weighted balance available to distribute interest. Debug info: ' . json_encode($debugInfo));
        }

        // Step 9: Distribute interest
        $payoutDetails = [];
        foreach ($userWeightedBalances as $userId => $weightedBalance) {
            if ($weightedBalance > 0) {
                $sharePercentage = ($weightedBalance / $totalWeightedBalance) * 100;
                $interestAmount = ($sharePercentage / 100) * $myPayout;

                $stmt = $pdo->prepare("
                    INSERT INTO fund_payout (user_id, amount, created)
                    VALUES (:user_id, :amount, :created)
                ");
                $stmt->execute([
                    ':user_id' => $userId,
                    ':amount' => $interestAmount,
                    ':created' => date('Y-m-d'),
                ]);

                $payoutDetails[] = [
                    'user_id' => $userId,
                    'weighted_balance' => $weightedBalance,
                    'share_percentage' => round($sharePercentage, 3),
                    'payout_amount' => round($interestAmount, 3)
                ];
            }
        }

        $pdo->commit();

        echo json_encode([
            'status' => 'success',
            'message' => 'Interest calculated and distributed based on daily weighted balances',
            'total_available_interest' => $totalInterestAvailable,
            'total_distributed' => $myPayout,
            'excluded_count' => count($excludedIds),
            'payout_details' => $payoutDetails,
            'debug_info' => array_merge($debugInfo, ['loan_status' => $loanStatusDebug])
        ]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
    }
}
?>