
<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Handle preflight requests
$method = $_SERVER['REQUEST_METHOD'];
if ($method === "OPTIONS") {
    http_response_code(200);
    exit;
}

include 'config.php';

$data = json_decode(file_get_contents('php://input'), true);

$withdrawAmount = $data['amount'] ?? null;
$phoneNumber = $data['phone'] ?? null;
$withdrawMethod = 'offline';

// ✅ Validate required fields
$requiredFields = [
    'phoneNumber' => $phoneNumber,
    'withdrawAmount' => $withdrawAmount,
];

$missingFields = [];
foreach ($requiredFields as $field => $value) {
    if (empty($value) && $value !== '0') {
        $missingFields[] = $field;
    }
}

if (!empty($missingFields)) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Missing required fields: ' . implode(', ', $missingFields),
        'missing_fields' => $missingFields
    ]);
    exit;
}

try {
    // ✅ Fetch user
    $stmt = $pdo->prepare("SELECT * FROM users WHERE phone_number = :phone_number");
    $stmt->bindParam(':phone_number', $phoneNumber, PDO::PARAM_STR);
    $stmt->execute();
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode(['status' => 'error', 'message' => 'User not found']);
        exit;
    }

    $userId = $user['user_id'];

    // ✅ Calculate balances
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(deposit_amount),0) AS total_deposit FROM deposit WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $totalDeposit = $stmt->fetchColumn();

    $stmt = $pdo->prepare("SELECT COALESCE(SUM(amount),0) AS total_interest FROM fund_payout WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $totalInterest = $stmt->fetchColumn();

    $stmt = $pdo->prepare("SELECT COALESCE(SUM(amount),0) AS total_withdraw FROM withdraw WHERE user_id = :user_id");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $totalWithdraw = $stmt->fetchColumn();

    $amountW = $withdrawAmount;
    $totalBalance = $totalInterest + $totalDeposit - $totalWithdraw;

    if ($totalBalance < $amountW) {
        echo json_encode([
            'status' => 'error',
            'message' => 'Insufficient balance. Your available balance is ' . number_format($totalBalance, 2)
        ]);
        exit;
    }

    // ✅ Calculate new balance after withdrawal
    $newBalance = $totalBalance - $amountW;

    // ✅ Fetch user's phone number for withdrawal
    $userPhone = $user['phone_number'];
    if (strpos($userPhone, '+') !== 0) {
        $userPhone = '+' . ltrim($userPhone, '+');
    }

    // ✅ Check if user is a group leader
    $stmtGroup = $pdo->prepare("SELECT COUNT(*) as count FROM members WHERE group_id = :user_id");
    $stmtGroup->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmtGroup->execute();
    $isGroupLeader = $stmtGroup->fetch(PDO::FETCH_ASSOC)['count'] > 0;

    $allocated = $isGroupLeader ? 0 : '';
    $date = date('Y-m-d H:i:s');
    $status = 'completed';

    // Begin transaction for data consistency
    $pdo->beginTransaction();

    try {
        // ✅ Insert withdrawal record
        $stmt = $pdo->prepare("
            INSERT INTO withdraw (user_id, amount, mm, created, status, allocated)
            VALUES (:user_id, :amount, :mm, :created, :status, :allocated)
        ");
        $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $stmt->bindParam(':amount', $amountW, PDO::PARAM_STR);
        $stmt->bindParam(':mm', $userPhone, PDO::PARAM_STR);
        $stmt->bindParam(':created', $date, PDO::PARAM_STR);
        $stmt->bindParam(':status', $status, PDO::PARAM_STR);
        $stmt->bindParam(':allocated', $allocated, PDO::PARAM_STR);
        
        if (!$stmt->execute()) {
            throw new Exception('Failed to insert withdrawal record');
        }

        $withdrawId = $pdo->lastInsertId();

        // ✅ Generate unique transaction ID
        $transactionId = 'W' . time() . rand(1000, 9999);
        
        // ✅ Insert transaction record
        $stmtTransaction = $pdo->prepare("
            INSERT INTO transaction (
                user_id, transaction_id, transaction_type, amount, balance,
                status, message, customer_reference, internal_reference,
                msisdn, currency, provider, charge, processed
            ) VALUES (
                :user_id, :transaction_id, :transaction_type, :amount, :balance,
                :status, :message, :customer_reference, :internal_reference,
                :msisdn, :currency, :provider, :charge, :processed
            )
        ");

        $transactionData = [
            ':user_id' => $userId,
            ':transaction_id' => $transactionId,
            ':transaction_type' => 'withdrawal',
            ':amount' => $amountW, // Negative amount for withdrawal
            ':balance' => $newBalance,
            ':status' => 'completed',
            ':message' => 'Withdrawal processed successfully',
            ':customer_reference' => 'WD' . $withdrawId,
            ':internal_reference' => 'WITHDRAW_' . $withdrawId,
            ':msisdn' => $userPhone,
            ':currency' => 'UGX',
            ':provider' => $withdrawMethod,
            ':charge' => 0.00, // You can calculate charges if needed
            ':processed' => 1
        ];

        if (!$stmtTransaction->execute($transactionData)) {
            throw new Exception('Failed to insert transaction record');
        }

        // Commit both operations
        $pdo->commit();

        echo json_encode([
            'status' => 'success',
            'message' => 'Withdraw submitted and processed successfully.',
            'transaction_id' => $transactionId,
            'withdrawal_id' => $withdrawId,
            'new_balance' => $newBalance
        ]);

    } catch (Exception $e) {
        // Rollback both operations if any fails
        $pdo->rollBack();
        throw $e;
    }

} catch (PDOException $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database error: ' . $e->getMessage()
    ]);
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Transaction failed: ' . $e->getMessage()
    ]);
}
