<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');
header('Access-Control-Allow-Headers: Content-Type, Cache-Control');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

include 'config.php';

try {
    // Check if user_id is provided
    $groupId = isset($_GET['user_id']) ? $_GET['user_id'] : null;
    if (!$groupId) {
        echo json_encode([
            'status' => 'error',
            'message' => 'user_id is required'
        ]);
        exit;
    }
    /// non allocated amount
    $stmtNonAllocated = $pdo->prepare("SELECT COALESCE(SUM(deposit_amount), 0) AS total_non_allocated FROM deposit WHERE user_id = ? AND allocated = '0'");
    $stmtNonAllocated->execute([$groupId]);
    $totalNonAllocated = $stmtNonAllocated->fetch(PDO::FETCH_ASSOC)['total_non_allocated'];

    //non allocated withdraw
    $stmtNonAllocatedWithdraw = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_non_allocated_withdraw FROM withdraw WHERE user_id = ? AND allocated = '0'");
    $stmtNonAllocatedWithdraw->execute([$groupId]);
    $totalNonAllocatedWithdraw = $stmtNonAllocatedWithdraw->fetch(PDO::FETCH_ASSOC)['total_non_allocated_withdraw'];

    // Get all members for the group
    $stmtMember = $pdo->prepare("SELECT * FROM members WHERE group_id = ?");
    $stmtMember->execute([$groupId]);
    $members = $stmtMember->fetchAll(PDO::FETCH_ASSOC);

    if (!$members) {
        echo json_encode([
            'status' => 'success',
            'members' => [],
            'total_non_allocated' => $totalNonAllocated,
            'total_non_allocated_withdraw' => $totalNonAllocatedWithdraw
        ]);
        exit;
    }

    // Initialize array to store enhanced member data
    $enhancedMembers = [];

    foreach ($members as $member) {
        $memberId = $member['id']; // Assuming each member has a unique 'id' field

        // Get member's total deposits
        $stmtDeposit = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_deposit FROM members_deposits WHERE member_id = ?");
        $stmtDeposit->execute([$memberId]);
        $totalDeposit = $stmtDeposit->fetch(PDO::FETCH_ASSOC)['total_deposit'];

        // Get member's total withdrawals
        $stmtWithdraw = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_withdraw FROM member_withdraws WHERE member_id = ?");
        $stmtWithdraw->execute([$memberId]);
        $totalWithdraw = $stmtWithdraw->fetch(PDO::FETCH_ASSOC)['total_withdraw'];

        // Calculate available savings
        $availableSavings = $totalDeposit - $totalWithdraw;

     

        // Get all deposit transactions
        $stmtDepositTrans = $pdo->prepare("SELECT * FROM members_deposits WHERE member_id = ? ORDER BY created DESC");
        $stmtDepositTrans->execute([$memberId]);
        $depositTransactions = $stmtDepositTrans->fetchAll(PDO::FETCH_ASSOC);

        // Get all withdrawal transactions
        $stmtWithdrawTrans = $pdo->prepare("SELECT * FROM member_withdraws WHERE member_id = ? ORDER BY created DESC");
        $stmtWithdrawTrans->execute([$memberId]);
        $withdrawTransactions = $stmtWithdrawTrans->fetchAll(PDO::FETCH_ASSOC);

        // Add financial data to member array
        $member['total_deposits'] = $totalDeposit;
        $member['total_withdrawals'] = $totalWithdraw;
        $member['total_savings_available'] = $availableSavings;
        $member['deposit_transactions'] = $depositTransactions;
        $member['withdraw_transactions'] = $withdrawTransactions;

        $enhancedMembers[] = $member;
    }

    echo json_encode([
        'status' => 'success',
        'members' => $enhancedMembers,
        'total_non_allocated' => $totalNonAllocated,
        'total_non_allocated_withdraw' => $totalNonAllocatedWithdraw
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}