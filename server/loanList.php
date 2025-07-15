<?php

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');


    // Handle preflight requests
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method == "OPTIONS") {
        header("HTTP/1.1 200 OK");
        die();
    }

    // Include the database configuration file
    include 'config.php';

try {
   
    $input = json_decode(file_get_contents('php://input'), true);
    $phone = $input['phone'] ?? '';

    // Check if phone number is provided
    if (empty($phone)) {
        echo json_encode(['status' => 'failed', 'message' => 'Phone number is required.']);
        exit;
    }

    // Prepare and execute SQL to find the user by phone number
    $stmt = $pdo->prepare("SELECT user_id FROM users WHERE phone_number = :phone");
    $stmt->bindParam(':phone', $phone, PDO::PARAM_STR);
    $stmt->execute();
    
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user === false) {
        echo json_encode(['status' => 'failed', 'message' => 'User with that phone number is not registered.']);
        exit;
    }

    // Fetch the user ID
    $userId = $user['user_id'];

    // Prepare and execute SQL to fetch loans for the user
$stmt = $pdo->prepare("
        SELECT 
            l.id,
            l.amount AS loan_amount, 
            l.payback - COALESCE(SUM(pl.amount), 0) AS loan_balance
        FROM 
            loan l
        LEFT JOIN 
            pay_loan pl ON l.id = pl.loan_id
        WHERE 
            l.user_id = :user_id 
            AND l.status = 'ongoing'
        GROUP BY 
            l.id, l.amount, l.payback
    ");
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();

    $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (empty($loans)) {
        echo json_encode(['status' => 'failed', 'message' => 'No loans found for this user.']);
    } else {
      
                  // Get total interest
            $stmt = $pdo->prepare("
                SELECT COALESCE(SUM(amount), 0) AS total_interest
                FROM fund_payout WHERE user_id = :user_id
            ");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $totalIntrest = $stmt->fetch(PDO::FETCH_ASSOC)['total_interest'] ?? 0;

            // Fetch total withdrawals
            $stmt = $pdo->prepare("SELECT SUM(amount) AS total_withdraw FROM withdraw WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $totalWithdraw = $stmt->fetch(PDO::FETCH_ASSOC)['total_withdraw'] ?? 0;
            
                        // Fetch total deposits
            $stmt = $pdo->prepare("SELECT SUM(deposit_amount) AS total_deposit FROM deposit WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $totalDeposit = $stmt->fetch(PDO::FETCH_ASSOC)['total_deposit'] ?? 0;
         $totalBalance = $totalIntrest + $totalDeposit - $totalWithdraw;   
        echo json_encode(['status' => 'success', 'loans' => $loans, 'userSaving'=> $totalBalance]);
    }

} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}

?>
