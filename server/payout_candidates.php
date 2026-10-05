<?php
ini_set('display_errors', 0);
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, Authorization");
header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Everyone who could share in an interest payout, with the facts the admin filters on.
try {
    $rows = $pdo->query("
        SELECT u.user_id, u.first_name, u.last_name, u.phone_number, u.profile_picture, u.created_at,
               COALESCE(d.total, 0) AS total_deposit,
               d.first_date AS first_deposit,
               COALESCE(w.total, 0) AS total_withdraw,
               COALESCE(l.ongoing, 0) AS ongoing_loans,
               COALESCE(l.outstanding, 0) AS loan_balance,
               l.oldest AS oldest_loan
        FROM users u
        LEFT JOIN (
            SELECT user_id, SUM(deposit_amount) AS total, MIN(date) AS first_date
            FROM deposit GROUP BY user_id
        ) d ON d.user_id = u.user_id
        LEFT JOIN (
            SELECT user_id, SUM(amount) AS total FROM withdraw GROUP BY user_id
        ) w ON w.user_id = u.user_id
        LEFT JOIN (
            SELECT l.user_id,
                   COUNT(*) AS ongoing,
                   SUM(GREATEST(l.payback - COALESCE(pl.paid, 0), 0)) AS outstanding,
                   MIN(STR_TO_DATE(l.created, '%d:%m:%Y')) AS oldest
            FROM loan l
            LEFT JOIN (SELECT loan_id, SUM(amount) AS paid FROM pay_loan GROUP BY loan_id) pl ON pl.loan_id = l.id
            WHERE l.status = 'ongoing'
            GROUP BY l.user_id
        ) l ON l.user_id = u.user_id
        WHERE COALESCE(d.total, 0) > 0
        ORDER BY u.first_name, u.last_name
    ")->fetchAll(PDO::FETCH_ASSOC);

    foreach ($rows as &$row) {
        $row['savings'] = (float) $row['total_deposit'] - (float) $row['total_withdraw'];
        $row['first_deposit'] = $row['first_deposit'] ? date('Y-m-d', strtotime($row['first_deposit'])) : null;
    }
    unset($row);

    echo json_encode(['status' => 'success', 'members' => $rows]);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
