<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization, Cache-Control');
header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

include 'config.php';

try {
    // Fetch all users (each user is a group owner)
    $stmt = $pdo->prepare("SELECT user_id, first_name, last_name FROM users");
    $stmt->execute();
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $groups = [];
    foreach ($users as $user) {
        $userId = $user['user_id'];
        $groupName = trim($user['first_name'] . ' ' . $user['last_name']);

        // Fetch members with aggregated financial data
        $stmtMembers = $pdo->prepare("
            SELECT 
                m.*,
                (SELECT COALESCE(SUM(md.amount), 0) FROM members_deposits md WHERE md.member_id = m.id) AS total_deposit,
                (SELECT COALESCE(SUM(mw.amount), 0) FROM member_withdraws mw WHERE mw.member_id = m.id) AS total_withdraw
            FROM members m
            WHERE m.group_id = ?
        ");
        $stmtMembers->execute([$userId]);
        $members = $stmtMembers->fetchAll(PDO::FETCH_ASSOC);

        // Only include groups with at least one member
        if (empty($members)) {
            continue;
        }

        // Enhance member data with transactions
        $enhancedMembers = [];
        foreach ($members as $member) {
            $memberId = $member['id'];
            $member['total_savings_available'] = $member['total_deposit'] - $member['total_withdraw'];

            // Fetch deposit transactions
            $stmtDepositTrans = $pdo->prepare("SELECT * FROM members_deposits WHERE member_id = ? ORDER BY created DESC LIMIT 100");
            $stmtDepositTrans->execute([$memberId]);
            $member['deposit_transactions'] = $stmtDepositTrans->fetchAll(PDO::FETCH_ASSOC);

            // Fetch withdrawal transactions
            $stmtWithdrawTrans = $pdo->prepare("SELECT * FROM member_withdraws WHERE member_id = ? ORDER BY created DESC LIMIT 100");
            $stmtWithdrawTrans->execute([$memberId]);
            $member['withdraw_transactions'] = $stmtWithdrawTrans->fetchAll(PDO::FETCH_ASSOC);

            $enhancedMembers[] = $member;
        }

        // Fetch total deposit for this group
        $stmtDeposit = $pdo->prepare("SELECT COALESCE(SUM(deposit_amount), 0) AS total_deposit FROM deposit WHERE user_id = ?");
        $stmtDeposit->execute([$userId]);
        $totalDeposit = $stmtDeposit->fetch(PDO::FETCH_ASSOC)['total_deposit'];

        // Non-allocated amount
        $stmtNonAllocated = $pdo->prepare("SELECT COALESCE(SUM(deposit_amount), 0) AS total_non_allocated FROM deposit WHERE user_id = ? AND allocated = 0");
        $stmtNonAllocated->execute([$userId]);
        $totalNonAllocated = $stmtNonAllocated->fetch(PDO::FETCH_ASSOC)['total_non_allocated'];

        // Fetch total withdrawals for this group
        $stmtWithdraw = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_withdraw FROM withdraw WHERE user_id = ?");
        $stmtWithdraw->execute([$userId]);
        $totalWithdraw = $stmtWithdraw->fetch(PDO::FETCH_ASSOC)['total_withdraw'];

        // Non-allocated withdrawals
        $stmtNonAllocatedWithdraw = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_non_allocated_withdraw FROM withdraw WHERE user_id = ? AND allocated = 0");
        $stmtNonAllocatedWithdraw->execute([$userId]);
        $totalNonAllocatedWithdraw = $stmtNonAllocatedWithdraw->fetch(PDO::FETCH_ASSOC)['total_non_allocated_withdraw'];

        $groups[] = [
            'user_id' => $userId,
            'group_name' => $groupName,
            'member_count' => count($enhancedMembers),
            'total_deposit' => $totalDeposit,
            'total_non_allocated' => $totalNonAllocated,
            'total_withdraw' => $totalWithdraw,
            'total_non_allocated_withdraw' => $totalNonAllocatedWithdraw,
            'members' => $enhancedMembers
        ];
    }

    echo json_encode([
        'status' => 'success',
        'groups' => $groups
    ]);
} catch (PDOException $e) {
    error_log("PDO Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error occurred'
    ]);
} catch (Exception $e) {
    error_log("General Error: " . $e->getMessage());
    echo json_encode([
        'status' => 'error',
        'message' => 'An unexpected error occurred'
    ]);
}