<?php

        try {
          /// Get ranking 
          include 'rank.php';
            // Get user Details 
            $stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_STR);
            $stmt->execute();
            $userDetailz = $stmt->fetch(PDO::FETCH_ASSOC);

            // Fetch total deposits
            $stmt = $pdo->prepare("SELECT SUM(deposit_amount) AS total_deposit FROM deposit WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $totalDeposit = $stmt->fetch(PDO::FETCH_ASSOC)['total_deposit'] ?? 0;
//// get total interest 
$stmt = $pdo->prepare("
    SELECT 
        (SELECT COALESCE(SUM(amount), 0) FROM fund_payout WHERE user_id = :id) AS total_interest
");


$stmt->bindParam(':id', $userId, PDO::PARAM_INT); // Bind the user ID
$stmt->execute();
$totalIntrest = $stmt->fetch(PDO::FETCH_ASSOC)['total_interest'] ?? 0;


            // Fetch total withdrawals
            $stmt = $pdo->prepare("SELECT SUM(amount) AS total_withdraw FROM withdraw WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $totalWithdraw = $stmt->fetch(PDO::FETCH_ASSOC)['total_withdraw'] ?? 0;

            // Fetch total loans
            $stmt = $pdo->prepare("SELECT SUM(payback) AS total_loan, amount, created, duration FROM loan WHERE user_id = :user_id AND approved='1' AND status='ongoing'");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            $totalLoan = $row['total_loan'] ?? 0;
            $amount = $row['amount'] ?? 0;
            $payback = $row['total_loan'] ?? 0;
            $days_left = 0;

            if ($totalLoan > 0) {
                $duration = $row['duration'];
                $day_created = $row['created']; // Date in the format 'd:m:Y'
                $date_created = DateTime::createFromFormat('d:m:Y', $day_created);
                $current_date = new DateTime();
                $days_passed = $date_created->diff($current_date)->days;
                $days_left = $duration - $days_passed;
                $days_left = max(0, $days_left);


            // Fetch total payments made towards loans
            $stmt = $pdo->prepare("SELECT SUM(pl.amount) AS total_paid FROM pay_loan pl JOIN loan ln ON ln.id= pl.loan_id WHERE ln.user_id = :user_id AND ln.status= 'ongoing'");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $totalPaid = $stmt->fetch(PDO::FETCH_ASSOC)['total_paid'] ?? 0;

            // Calculate the loan balance
            $loanBalance = $totalLoan - $totalPaid;

            // Loan button visibility
            $loanButton = $loanBalance === 0 ? true : false;

            // Get loan payment history
            $stmt = $pdo->prepare("SELECT * FROM pay_loan WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $paidLoans = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Fetch transactions
            $stmt = $pdo->prepare("SELECT * FROM transaction WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Calculate total balance (deposits - withdrawals)
            $totalBalance = $totalIntrest+ $totalDeposit - $totalWithdraw;

            // Get notifications
            $query = "
                SELECT 
                    n.id, n.note, 
                    CASE 
                        WHEN rn.status = 1 THEN 'read' 
                        ELSE 'unread' 
                    END as status
                FROM 
                    note n
                LEFT JOIN 
                    read_note rn 
                    ON n.id = rn.note_id AND rn.user_id = :user_id
                ORDER BY n.id DESC LIMIT 5";
            $stmt = $pdo->prepare($query);
            $stmt->execute(['user_id' => $userId]);
            $notes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            }
            
     $totalIntrestAvailable =    ($totalBalance  + $totalWithdraw)- $totalDeposit;
            // Prepare response data
            $responseData = [
                'userDetails' => $userDetailz,
                'loanButton' => $loanButton,
                'total_intrest'=> $totalIntrestAvailable,
                'total_deposit' => $totalDeposit,
                'total_withdraw' => $totalWithdraw,
                'total_balance' => $totalBalance,
                'total_loan' => $totalLoan,
                'total_paid' => $totalPaid,
                'days_left' => $days_left,
                'loan_balance' => $loanBalance,
                'transactions' => $transactions,
                'note' => $notes,
                'paidLoan' => $paidLoans,
                'rank' => $rank
            ];

            // Send the JSON response
            echo json_encode([
                'status' => 'success',
                'message' => 'Data retrieved successfully',
                'data' => $responseData
            ]);

        } catch (PDOException $e) {
            // Handle database errors
            echo json_encode([
                'status' => 'error',
                'message' => 'PDO Exception: ' . $e->getMessage()
            ]);
        }


?>
