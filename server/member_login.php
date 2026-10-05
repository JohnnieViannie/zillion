<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$data = json_decode(file_get_contents('php://input'), true);
$email = $data['email'] ?? '';
$password = $data['password'] ?? '';

if (empty($email) || empty($password)) {
    echo json_encode(['status' => 'error', 'message' => 'Email and password are required']);
    exit();
}

try {
    $stmt = $pdo->prepare('SELECT * FROM members WHERE email = :email');
    $stmt->bindParam(':email', $email);
    $stmt->execute();
    $member = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$member) {
        echo json_encode(['status' => 'error', 'message' => 'Invalid email or password']);
        exit();
    }

    // Check password (assume password is hashed in 'password' column)
    if (!isset($member['password']) || !password_verify($password, $member['password'])) {
        echo json_encode(['status' => 'error', 'message' => 'Invalid email or password']);
        exit();
    }

    // Remove password from response
    unset($member['password']);

    $group_id = $member['group_id'];
    $member_id = $member['id'];

    // --- Begin userData.php logic, using group_id as user_id ---
    include 'rank.php';
    $userId = $group_id;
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

    // 3. Get total interest
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_interest FROM fund_payout WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $totalIntrest = $stmt->fetch(PDO::FETCH_ASSOC)['total_interest'] ?? 0;

    // 4. Calculate total balance
    $totalBalance = $totalIntrest + $totalDeposit - $totalWithdraw;
    $totalIntrestAvailable = ($totalBalance + $totalWithdraw) - $totalDeposit;

    // 5. Fetch ongoing loan details
    $stmt = $pdo->prepare("SELECT id, amount, payback, duration, created FROM loan WHERE user_id = :user_id AND status = 'ongoing' LIMIT 1");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $loan = $stmt->fetch(PDO::FETCH_ASSOC);

    $stmtDeposit = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_deposit FROM members_deposits WHERE member_id = ?");
    $stmtDeposit->execute([$member_id]);
    $MytotalDeposit = $stmtDeposit->fetch(PDO::FETCH_ASSOC)['total_deposit'];

    $stmtWithdraw = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_withdraw FROM member_withdraws WHERE member_id = ?");
    $stmtWithdraw->execute([$member_id]);
    $MytotalWithdraw = $stmtWithdraw->fetch(PDO::FETCH_ASSOC)['total_withdraw'];

    $MytotalSavings = $MytotalDeposit - $MytotalWithdraw;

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
    }

    // 6. Fetch transactions
    $stmt = $pdo->prepare("SELECT * FROM transaction WHERE user_id = :user_id ORDER BY id DESC LIMIT 6");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // 7. Get notifications
    $query = "SELECT n.id, n.note, CASE WHEN rn.status = 1 THEN 'read' ELSE 'unread' END AS status FROM note n LEFT JOIN read_note rn ON n.id = rn.note_id AND rn.user_id = :user_id ORDER BY n.id DESC LIMIT 5";
    $stmt = $pdo->prepare($query);
    $stmt->execute(['user_id' => $userId]);
    $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // 8. Prepare response
    $responseData = [
        'rank' => $ranker ?? null,
        'userDetails' => $userDetailz,
        'loanButton' => $loanBalance === 0,
        'total_intrest' => $totalIntrestAvailable,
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
        'my_total_savings' => $MytotalSavings,
        'my_total_deposit' => $MytotalDeposit,
        'my_total_withdraw' => $MytotalWithdraw,
    ];

    echo json_encode([
        'status' => 'success',
        'member' => $member,
        'data' => $responseData
    ]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
} 