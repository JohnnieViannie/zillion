<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// CORS headers
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header("Access-Control-Expose-Headers: Content-Length, X-JSON");
header("Access-Control-Max-Age: 86400"); // Cache preflight response
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204); // No content for OPTIONS requests
    exit(0);
}

// Include the database configuration file
include 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Retrieve input data
    $input = json_decode(file_get_contents('php://input'), true);
    $password = $input['password'] ?? '';
    $email = $input['email'] ?? '';
    $myPayout = $input['partialAmount'] ?? 0;  // Ensure partialAmount is always set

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
        $stmt = $pdo->query("SELECT id, amount, payback FROM loan");
        $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $totalLoanInterest = 0;

        foreach ($loans as $loan) {
            $loan_id = $loan['id'];
            $loanAmount = $loan['amount'];
            $paybackAmount = $loan['payback'];

            $stmt = $pdo->prepare("SELECT amount FROM pay_loan WHERE loan_id = ?");
            $stmt->execute([$loan_id]);
            $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

            foreach ($payments as $payment) {
                $principalRatio = $loanAmount / $paybackAmount;
                $interestPaid = $payment['amount'] - ($payment['amount'] * $principalRatio);
                $totalLoanInterest += $interestPaid;
            }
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
        $totalInterestAvailable = $totalOtherInterest + $totalLoanInterest - $totalInterestPaid - $totalExpenseAmount;

        // Step 6: Ensure requested payout does not exceed available interest
        if ($myPayout > $totalInterestAvailable) {
            throw new Exception('Requested payout exceeds available interest.');
        }

        // Step 7: Calculate total deposits and withdrawals
        $stmt = $pdo->query("SELECT SUM(deposit_amount) AS total_deposit FROM deposit");
        $totalDeposits = $stmt->fetch(PDO::FETCH_ASSOC)['total_deposit'] ?? 0;

        $stmt = $pdo->query("SELECT SUM(amount) AS total_withdrawal FROM withdraw");
        $totalWithdrawals = $stmt->fetch(PDO::FETCH_ASSOC)['total_withdrawal'] ?? 0;

        $totalNetDeposits = $totalDeposits - $totalWithdrawals;
        if ($totalNetDeposits <= 0) {
            throw new Exception('No net savings available to distribute interest.');
        }

        // Step 8: Fetch all users and calculate interest payout for each
        $stmt = $pdo->query("
            SELECT users.user_id, 
                (SELECT SUM(deposit_amount) FROM deposit WHERE user_id = users.user_id) AS total_deposit,
                (SELECT SUM(amount) FROM withdraw WHERE user_id = users.user_id) AS total_withdrawal
            FROM users
        ");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($users as $user) {
            $userId = $user['user_id'];
            $userDeposits = $user['total_deposit'] ?? 0;
            $userWithdrawals = $user['total_withdrawal'] ?? 0;
            $netDeposit = $userDeposits - $userWithdrawals;

            if ($netDeposit > 0) {
                $percentageInterest = $netDeposit / $totalNetDeposits;
                $interestAmount = $percentageInterest * $myPayout;

                // Insert interest payout into fund_payout table
                $stmt = $pdo->prepare("
                    INSERT INTO fund_payout (user_id, amount, created) 
                    VALUES (:user_id, :amount, :created)
                ");
                $stmt->execute([
                    ':user_id' => $userId,
                    ':amount' => $interestAmount,
                    ':created' => date('Y-m-d'),
                ]);
            }
        }

        // Commit transaction
        $pdo->commit();
        echo json_encode(['status' => 'success', 'message' => 'Interest calculated and recorded for all users']);
    } catch (Exception $e) {
        // Rollback transaction on error
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
    }
}
?>
