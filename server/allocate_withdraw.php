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

    $userId = $input['user_id']; // Maps to group_id in members_withdraw
    $total = floatval($input['total']);
    $allocations = $input['allocations'];

    // Validate total_non_allocated
    $stmtNonAllocated = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_non_allocated FROM withdraw WHERE user_id = ? AND allocated = 0");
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

    // Insert allocations into members_withdraw
    $stmtwithdraw = $pdo->prepare("INSERT INTO member_withdraws (member_id, group_id, amount, status, created) VALUES (:member_id, :group_id, :amount, :status, :created)");
    $date = date('Y-m-d H:i:s');
    $status = 1; // Assuming status = 1 means active/confirmed withdraw

    foreach ($allocations as $memberId => $amount) {
        $amount = floatval($amount);
        if ($amount > 0) {
            $stmtwithdraw->execute([
                ':member_id' => $memberId,
                ':group_id' => $userId,
                ':amount' => $amount,
                ':status' => $status,
                ':created' => $date,
            ]);
        }
    }

    // Update withdraw table to mark records as allocated
    $remainingAllocation = $sumAllocations;
    $stmtwithdraws = $pdo->prepare("SELECT id, amount FROM withdraw WHERE user_id = :user_id AND allocated = '0' ORDER BY created ASC");
    $stmtwithdraws->execute([':user_id' => $userId]);
    $withdraws = $stmtwithdraws->fetchAll(PDO::FETCH_ASSOC);

    $stmtUpdate = $pdo->prepare("UPDATE withdraw SET allocated = 1 WHERE id = :id");

    foreach ($withdraws as $withdraw) {
        if ($remainingAllocation <= 0)
            break;

        $withdrawAmount = floatval($withdraw['amount']);
        if ($withdrawAmount <= $remainingAllocation) {
            // Mark this withdraw as fully allocated
            $stmtUpdate->execute([':id' => $withdraw['id']]);
            $remainingAllocation -= $withdrawAmount;
        } else {
            // Partial allocation not supported; skip or handle differently if needed
            continue;
        }
    }

    if ($remainingAllocation > 0) {
        $pdo->rollBack();
        echo json_encode([
            'status' => 'error',
            'message' => "Insufficient non-allocated withdraws to cover allocations (UGX $sumAllocations)."
        ]);
        exit;
    }

    // Commit transaction
    $pdo->commit();

    echo json_encode(['status' => 'success', 'message' => 'Withdraws allocated successfully.']);

} catch (PDOException $e) {
    // Try rolling back transaction safely
    try {
        $pdo->rollBack();
    } catch (PDOException $rollbackError) {
        // Rollback failed (e.g., no transaction), ignore or log
    }

    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
