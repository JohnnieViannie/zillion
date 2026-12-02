<?php

header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');
ini_set('display_errors', 0);

if ($_SERVER['REQUEST_METHOD'] == "OPTIONS") {
    header("HTTP/1.1 200 OK");
    die();
}

include 'config.php';
require_once 'stats_lib.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$data = json_decode(file_get_contents('php://input'), true);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode(['status' => 'error', 'message' => 'Invalid request method']);
    exit;
}
if (!isset($data['id'])) {
    echo json_encode(['status' => 'error', 'message' => 'User ID not provided']);
    exit;
}

$cycle = zs_cycle($data['cycle'] ?? null);
$cp = $cycle ? ['cycle' => $cycle] : [];
// Filter for queries that join users as `u`
$userCycle = $cycle ? ' AND u.withdraw_cycle = :cycle' : '';

function zs_all(PDO $pdo, string $sql, array $params = []): array
{
    $stmt = $pdo->prepare($sql);
    foreach ($params as $k => $v) {
        if (strpos($sql, ':' . $k) !== false) {
            $stmt->bindValue(':' . $k, $v);
        }
    }
    $stmt->execute();
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

try {
    // All overview figures come from one place (stats_lib.php).
    $stats = zillionStats($pdo, $cycle);
    [$fyStart, $fyEnd] = [$stats['year']['from'], $stats['year']['to']];

    // Members table: one row per active member with their own totals.
    $users = zs_all($pdo, "
        SELECT u.user_id, u.first_name, u.last_name, u.gender, u.status, u.phone_number, u.profile_picture,
               u.created_at, u.email, u.withdraw_cycle,
               COALESCE(d.total, 0) AS total_deposit,
               COALESCE(w.total, 0) AS total_withdraw,
               COALESCE(f.total, 0) AS total_interest
        FROM users u
        LEFT JOIN (SELECT user_id, SUM(deposit_amount) total FROM deposit GROUP BY user_id) d ON d.user_id = u.user_id
        LEFT JOIN (SELECT user_id, SUM(amount) total FROM withdraw WHERE status <> 'pending' GROUP BY user_id) w ON w.user_id = u.user_id
        LEFT JOIN (SELECT user_id, SUM(amount) total FROM fund_payout GROUP BY user_id) f ON f.user_id = u.user_id
        WHERE u.deleted_at IS NULL$userCycle
        ORDER BY u.first_name, u.last_name", $cp);

    $members = [];
    foreach (zs_all($pdo, "SELECT id, group_id, full_name, email, phone, created FROM members") as $m) {
        $members[$m['group_id']][] = $m;
    }
    $userTable = [];
    foreach ($users as $u) {
        $u['total_interest'] = (float) $u['total_interest'];
        $u['total_savings'] = (float) $u['total_deposit'] - (float) $u['total_withdraw'] + $u['total_interest'];
        $u['members'] = $members[$u['user_id']] ?? [];
        $userTable[] = $u;
    }

    // Open investments
    $myInvestments = zs_all($pdo, "SELECT * FROM other_investments WHERE status = '0'" . ($cycle ? ' AND cycle = :cycle' : ''), $cp);

    $row = $pdo->query("SELECT authwithdraw FROM users LIMIT 1")->fetch(PDO::FETCH_ASSOC);
    $authWithdraw = (bool) ($row['authwithdraw'] ?? false);

    // Deposit receipts waiting for review
    $incomingDeposit = zs_all($pdo, "
        SELECT u.user_id, u.first_name, u.last_name, u.phone_number, u.profile_picture, dr.path
        FROM deposit_reciept dr
        INNER JOIN users u ON dr.user_id = u.user_id
        WHERE dr.status = '0'$userCycle
        GROUP BY dr.user_id, dr.path", $cp);

    // Withdrawals waiting for approval
    $incomingWithdraw = zs_all($pdo, "
        SELECT w.id, u.first_name, u.last_name, u.phone_number, u.profile_picture, w.amount
        FROM withdraw w
        INNER JOIN users u ON w.user_id = u.user_id
        WHERE w.status = 'pending'$userCycle", $cp);

    // Ongoing loans
    $loans = zs_all($pdo, "
        SELECT u.first_name, u.last_name, u.user_id, u.profile_picture, l.id, u.phone_number,
               l.amount, l.payback, l.created, l.duration,
               " . zs_date('l.created') . " AS start_date,
               COALESCE(SUM(pl.amount), 0) AS amount_paid_so_far,
               (l.payback - COALESCE(SUM(pl.amount), 0)) AS loan_balance
        FROM users u
        INNER JOIN loan l ON u.user_id = l.user_id
        LEFT JOIN pay_loan pl ON l.id = pl.loan_id
        WHERE l.status = 'ongoing'$userCycle
        GROUP BY u.user_id, l.id
        ORDER BY u.first_name, u.last_name", $cp);
    $today = new DateTime('today');
    $onGoingLoans = [];
    foreach ($loans as $loan) {
        $loan['days_left'] = 0;
        if ($loan['start_date']) {
            $end = (new DateTime($loan['start_date']))->modify('+' . (int) $loan['duration'] . ' days');
            $loan['days_left'] = $today > $end ? 0 : $today->diff($end)->days;
        }
        unset($loan['start_date']);
        $onGoingLoans[] = $loan;
    }

    // Pending loan requests
    $loanRequests = zs_all($pdo, "
        SELECT u.user_id, u.first_name, u.last_name, u.phone_number, u.profile_picture,
               l.amount AS loan_amount, l.duration, l.payback, l.id,
               (SELECT COALESCE(SUM(d.deposit_amount), 0) FROM deposit d WHERE d.user_id = u.user_id)
             - (SELECT COALESCE(SUM(w.amount), 0) FROM withdraw w WHERE w.user_id = u.user_id AND w.status <> 'pending')
             + (SELECT COALESCE(SUM(f.amount), 0) FROM fund_payout f WHERE f.user_id = u.user_id) AS total_savings
        FROM loan l
        INNER JOIN users u ON l.user_id = u.user_id
        WHERE l.status = 'pending'$userCycle
        GROUP BY u.user_id, l.id", $cp);

    // Investment summary with each investment's cash-outs
    $investmentsData = zs_all($pdo, "
        SELECT oi.id AS investment_id,
               oi.amountout AS original_investment,
               LEAST(COALESCE(SUM(iu.amount), 0), oi.amountout) AS total_savings,
               (oi.amountout - LEAST(COALESCE(SUM(iu.amount), 0), oi.amountout)) AS investment_balance,
               COALESCE(SUM(iu.amount), 0) AS total_cash_out,
               ROUND((COALESCE(SUM(iu.amount), 0) - oi.amountout) / oi.amountout * 100, 2) AS percentage_increase
        FROM other_investments oi
        LEFT JOIN investment_update iu ON oi.id = iu.inv_id
        " . ($cycle ? 'WHERE oi.cycle = :cycle' : '') . "
        GROUP BY oi.id, oi.amountout", $cp);
    $txStmt = $pdo->prepare("
        SELECT amount, inv_id, CASE WHEN rate < 100 THEN 'cashout' ELSE 'interest' END AS type, created AS date
        FROM investment_update WHERE inv_id = :id
        UNION ALL
        SELECT amount, inv_id, 'interest' AS type, created AS date
        FROM investment_intrest WHERE inv_id = :id2");
    foreach ($investmentsData as &$investment) {
        $txStmt->execute(['id' => $investment['investment_id'], 'id2' => $investment['investment_id']]);
        $investment['transactions'] = $txStmt->fetchAll(PDO::FETCH_ASSOC);
    }
    unset($investment);

    // Expenses for the current financial year
    $allExpenses = zs_all($pdo, "SELECT * FROM expenses WHERE DATE(created_at) BETWEEN :from AND :to"
        . ($cycle ? ' AND cycle = :cycle' : '') . " ORDER BY created_at DESC",
        $cp + ['from' => $fyStart, 'to' => $fyEnd]);

    $all = $stats['allTime'];
    $year = $stats['thisYear'];

    $responseData = [
        'cycle' => $cycle,
        'stats' => $stats,

        // Cards (same keys the admin console already reads)
        'totalUsers' => $stats['members']['total'],
        'total_deposit' => $stats['memberSavings'],          // Member savings owed
        'total_balance' => $year['deposits'],                // Deposits this financial year
        'depositsAllTime' => $all['deposits'],
        'totalInterest' => $stats['interestAvailable'],      // Interest available
        'interestEarnedYear' => $year['interest_earned'],
        'interestRate' => $stats['interestRate'],
        'loan_balance' => $stats['loans']['balance'],
        'loanBefore' => $stats['loans']['principal'],
        'totalInvested' => $stats['invested']['total'],
        'totalExpenses' => $year['expenses'],
        'totalExpenseYear' => $year['expenses'],
        'total_withdraw' => $all['withdrawals_cash'],
        'loanButton' => $stats['loans']['balance'] == 0,

        // Lists
        'investmentData' => $investmentsData,
        'myInvestments' => $myInvestments,
        'authWithdraw' => $authWithdraw,
        'allExpenses' => $allExpenses,
        'IncomingDeposit' => $incomingDeposit,
        'IncomingWithdraw' => $incomingWithdraw,
        'ongoingLoan' => $onGoingLoans,
        'userTable' => $userTable,
        'loanRequests' => $loanRequests,
    ];

    echo json_encode([
        'status' => 'success',
        'message' => 'Data retrieved successfully',
        'data' => $responseData,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Server error: ' . $e->getMessage()]);
}
