<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === "OPTIONS") {
    header("HTTP/1.1 200 OK");
    exit;
}

include 'config.php';

try {
    // Enable PDO exceptions
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Get input data
    $input = json_decode(file_get_contents('php://input'), true);

    // Validate input
    if (!isset($input['user_id']) || !isset($input['total']) || !isset($input['allocations']) || !is_array($input['allocations'])) {
        echo json_encode(['status' => 'error', 'message' => 'Invalid input data: user_id, total, or allocations missing.']);
        exit;
    }

    $userId = $input['user_id']; // Maps to group_id in members_deposit
    $total = floatval($input['total']);
    $allocations = $input['allocations'];

    // Validate total_non_allocated
    $stmtNonAllocated = $pdo->prepare("SELECT COALESCE(SUM(deposit_amount), 0) AS total_non_allocated FROM deposit WHERE user_id = ? AND allocated = 0");
    $stmtNonAllocated->execute([$userId]);
    $totalNonAllocated = $stmtNonAllocated->fetch(PDO::FETCH_ASSOC)['total_non_allocated'];

    // Calculate sum of allocations
    $sumAllocations = array_sum(array_map('floatval', $allocations));

    // Validate allocations against total and total_non_allocated
    if ($sumAllocations > $total) {
        echo json_encode([
            'status' => 'error',
            'message' => "Sum of allocations (UGX $sumAllocations) exceeds total amount (UGX $total)."
        ]);
        exit;
    }

    if ($sumAllocations > $totalNonAllocated) {
        echo json_encode([
            'status' => 'error',
            'message' => "Sum of allocations (UGX $sumAllocations) exceeds available non-allocated amount (UGX $totalNonAllocated)."
        ]);
        exit;
    }

    // Validate member_ids exist in members table
    $validMemberIds = array_keys($allocations);
    if (!empty($validMemberIds)) {
        $placeholders = implode(',', array_fill(0, count($validMemberIds), '?'));
        $stmtValidateMembers = $pdo->prepare("SELECT id FROM members WHERE id IN ($placeholders) AND group_id = ?");
        $stmtValidateMembers->execute([...$validMemberIds, $userId]);
        $existingMembers = $stmtValidateMembers->fetchAll(PDO::FETCH_COLUMN, 0);
        $invalidMembers = array_diff($validMemberIds, $existingMembers);

        if (!empty($invalidMembers)) {
            echo json_encode([
                'status' => 'error',
                'message' => "Invalid member IDs: " . implode(', ', $invalidMembers)
            ]);
            exit;
        }
    }

    // Begin transaction
    $pdo->beginTransaction();

    // Insert allocations into members_deposit
    $stmtDeposit = $pdo->prepare("INSERT INTO members_deposits (member_id, group_id, amount, status, created) VALUES (:member_id, :group_id, :amount, :status, :created)");
    $date = date('Y-m-d H:i:s');
    $status = 1; // Assuming status = 1 means active/confirmed deposit

    foreach ($allocations as $memberId => $amount) {
        $amount = floatval($amount);
        if ($amount > 0) {
            $stmtDeposit->execute([
                ':member_id' => $memberId,
                ':group_id' => $userId, // user_id maps to group_id
                ':amount' => $amount,
                ':status' => $status,
                ':created' => $date,
            ]);
        }
    }

    // Update deposit table to mark records as allocated
    $remainingAllocation = $sumAllocations;
    $stmtDeposits = $pdo->prepare("SELECT id, deposit_amount FROM deposit WHERE user_id = :user_id AND allocated = '0' ORDER BY date ASC");
    $stmtDeposits->execute([':user_id' => $userId]);
    $deposits = $stmtDeposits->fetchAll(PDO::FETCH_ASSOC);

    $stmtUpdate = $pdo->prepare("UPDATE deposit SET allocated = 1 WHERE id = :id");

    foreach ($deposits as $deposit) {
        if ($remainingAllocation <= 0)
            break;

        $depositAmount = floatval($deposit['deposit_amount']);
        if ($depositAmount <= $remainingAllocation) {
            // Mark this deposit as fully allocated
            $stmtUpdate->execute([':id' => $deposit['id']]);
            $remainingAllocation -= $depositAmount;
        } else {
            // Partial allocation not supported; skip or handle differently if needed
            continue;
        }
    }

    if ($remainingAllocation > 0) {
        $pdo->rollBack();
        echo json_encode([
            'status' => 'error',
            'message' => "Insufficient non-allocated deposits to cover allocations (UGX $sumAllocations)."
        ]);
        exit;
    }

    // Commit transaction
    $pdo->commit();

    echo json_encode(['status' => 'success', 'message' => 'Deposits allocated successfully.']);

} catch (PDOException $e) {
    // Roll back transaction on error
    $pdo->rollBack();
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}