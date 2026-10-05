<?php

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

$data = json_decode(file_get_contents('php://input'), true);

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    if (isset($data['id'])) {
        $userId = $data['id'];

        try {
            // Get total users
            $stmt = $pdo->prepare("SELECT COUNT(*) AS total_users FROM users");
            $stmt->execute();
            $totalUsers = (int) $stmt->fetch(PDO::FETCH_ASSOC)['total_users'] ?? 0;

            // Fetch total deposits and calculate total savings
            $stmt = $pdo->prepare("
    SELECT 
        (SELECT COALESCE(SUM(deposit_amount), 0) FROM deposit) 
        - 
        (SELECT COALESCE(SUM(amount), 0) FROM withdraw) 
        - 
        (SELECT COALESCE(SUM(amountout), 0) FROM other_investments WHERE status= '0')
      

        AS total_savings
");

            $stmt->execute();
            $totalDeposit = (float) $stmt->fetch(PDO::FETCH_ASSOC)['total_savings'] ?? 0;





            $totalSavings = $totalDeposit;
            // Fetch total loan amount and payback amount from loan table

            $stmt = $pdo->prepare("
    SELECT 
        (SELECT COALESCE(SUM(deposit_amount), 0) FROM deposit) 
        - 
        (SELECT COALESCE(SUM(amount), 0) FROM withdraw) 
    

        AS total_savings
");

            $stmt->execute();
            $totalDepositYear = (float) $stmt->fetch(PDO::FETCH_ASSOC)['total_savings'] ?? 0;


            $loanQuery = $pdo->query("SELECT SUM(amount) AS total_loan, SUM(payback) AS total_payback FROM loan");
            $loanResult = $loanQuery->fetch(PDO::FETCH_ASSOC);
            $totalLoanAmount = (float) $loanResult['total_loan'] ?? 0;
            $totalPaybackAmount = (float) $loanResult['total_payback'] ?? 0;


            // Fetch total installments paid from pay_loan table
            $installmentQuery = $pdo->query("SELECT SUM(amount) AS total_installments FROM pay_loan");
            $installmentResult = $installmentQuery->fetch(PDO::FETCH_ASSOC);
            $totalInstallmentsPaid = (float) $installmentResult['total_installments'] ?? 0;

            // Fetch total interest withdrawn
            $withdrawQuery = $pdo->query("SELECT SUM(amount) AS total_withdrawn FROM withdraw");
            $withdrawResult = $withdrawQuery->fetch(PDO::FETCH_ASSOC);
            $totalWithdrawn = (float) $withdrawResult['total_withdrawn'] ?? 0;

            // Fetch interest paid out
            function calculateTotalInterest($pdo)
            {
                // Step 1: Fetch all loans (principal and payback amounts)
                $stmt = $pdo->query("SELECT id, amount, payback FROM loan");
                $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);

                if (!$loans) {
                    return "No loans found.";
                }

                $totalInterest = 0;

                // Step 2: Iterate over each loan to fetch its payments and calculate interest
                foreach ($loans as $loan) {
                    $loan_id = $loan['id'];
                    $loanAmount = $loan['amount'];    // Principal
                    $paybackAmount = $loan['payback']; // Expected payback with interest

                    // Fetch all payments for this loan from the Pay_loan table
                    $stmt = $pdo->prepare("SELECT amount FROM pay_loan WHERE loan_id = ?");
                    $stmt->execute([$loan_id]);
                    $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

                    if (!$payments) {
                        continue;  // Skip loans without payments
                    }

                    // Calculate the principal ratio (how much of each payment goes to the principal)
                    $principalRatio = $loanAmount / $paybackAmount;

                    // Step 3: Calculate the interest portion for each payment
                    foreach ($payments as $payment) {
                        $paymentAmount = $payment['amount'];

                        // Calculate the principal paid from this payment
                        $principalPaid = $paymentAmount * $principalRatio;

                        // The rest of the payment is interest
                        $interestPaid = $paymentAmount - $principalPaid;

                        // Add to the total interest earned
                        $totalInterest += $interestPaid;
                    }
                }

                return $totalInterest;
            }

            // Example usage
            $totalLoanInterest = calculateTotalInterest($pdo);

            /// calculate % of loan that go to savings 
            $stmt = $pdo->prepare("
    SELECT 
        (SELECT COALESCE(SUM(payback), 0) FROM loan WHERE status= 'ongoing') 
        - 
        (SELECT COALESCE(SUM(amount), 0) FROM loan WHERE status= 'ongoing') 

        AS total_savings
");

            $stmt->execute();
            $totalDepositOnloan = (float) $stmt->fetch(PDO::FETCH_ASSOC)['total_savings'] ?? 0;

            $savingPercentage = ($totalDepositOnloan > 0) ? $totalDepositOnloan / $totalPaybackAmount : 0;

            $savingInstallmentLoans = $totalInstallmentsPaid * $savingPercentage;

            /// Get a percentage of Other investment that goes to back to savings 

            // Step 1: Get the original investment amounts from other_investments
            $stmt = $pdo->query("SELECT id, amountout FROM other_investments");
            $investments = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Array to track the remaining savings for each investment
            $remainingSavings = [];

            // Initialize the total savings variable
            $totalSavingsfromInvest = 0;

            // Step 2: Initialize each investment's remaining savings to its original amount
            foreach ($investments as $investment) {
                $remainingSavings[$investment['id']] = $investment['amountout'];
            }

            // Step 3: Get all cash-outs from the investment_update table
            $stmt = $pdo->query("SELECT inv_id, amount, rate FROM investment_update");
            $cashOuts = $stmt->fetchAll(PDO::FETCH_ASSOC);

            foreach ($cashOuts as $cashOut) {
                $investmentId = $cashOut['inv_id'];
                $cashOutAmount = $cashOut['amount'];
                $rate = $cashOut['rate']; // Rate is in percentage

                // Calculate the interest from the cash-out
                $interestAmount = ($cashOutAmount * $rate) / 100;


                $maxSavingsAvailable = $remainingSavings[$investmentId] ?? 0;
                $savingsFromCashOut = min($cashOutAmount - $interestAmount, $maxSavingsAvailable);

                // Subtract the savings portion from the remaining available savings for this investment
                $remainingSavings[$investmentId] -= $savingsFromCashOut;

                // Add this to the total savings
                $totalSavingsfromInvest += $savingsFromCashOut;


            }



            // Fetch other investment interest
            $stmt = $pdo->prepare("
    SELECT 
    SUM(iu.amount * (iu.rate / 100)) AS total_otherInvestment
FROM 
    investment_update iu
JOIN 
    other_investments oi 
ON 
    iu.inv_id = oi.id;

");
            $stmt->execute();
            $totalOtherInterest = (float) $stmt->fetch(PDO::FETCH_ASSOC)['total_otherInvestment'] ?? 0;

            // Get all expenses
            $stmt = $pdo->prepare("
    SELECT SUM(amount) AS total_year_amount 
    FROM expenses 
    WHERE DATE(created_at) = DATE(CONCAT(YEAR(CURRENT_DATE), '-10-10'))
");
            $stmt->execute();

            $totalYearAmountExpenses = (float) ($stmt->fetch(PDO::FETCH_ASSOC)['total_year_amount'] ?? 0);

            $stmt->execute();
            $totalYearAmountExpenses = (float) $stmt->fetch(PDO::FETCH_ASSOC)['total_year_amount'] ?? 0;


            // Define the financial year start and end dates // Get the current year
            $currentYear = date('Y');
            $currentMonth = date('m');
            $currentDay = date('d');

            // Determine if we're in the current financial year or the next
            if ($currentMonth > 10 || ($currentMonth == 10 && $currentDay > 10)) {
                $financialYearStart = "$currentYear-10-11";
                $financialYearEnd = ($currentYear + 1) . "-10-10";
            } else {
                $financialYearStart = ($currentYear - 1) . "-10-11";
                $financialYearEnd = "$currentYear-10-10";
            }

            // Prepare and execute the query
            $stmt = $pdo->prepare("
    SELECT SUM(amount) AS total_expenses
    FROM expenses 
    WHERE created_at >= :financialYearStart 
      AND created_at <= :financialYearEnd
");
            $stmt->bindValue(':financialYearStart', $financialYearStart);
            $stmt->bindValue(':financialYearEnd', $financialYearEnd);
            $stmt->execute();
            $totalExpenseAmount = $stmt->fetch(PDO::FETCH_ASSOC)['total_expenses'] ?? 0;

            // Fetch expenses data

            $stmt = $pdo->prepare("
SELECT * FROM expenses 
WHERE created_at >= :financialYearStart 
  AND created_at <= :financialYearEnd
");

            // Bind parameters
            $stmt->bindValue(':financialYearStart', $financialYearStart);
            $stmt->bindValue(':financialYearEnd', $financialYearEnd);

            // Execute the query
            $stmt->execute();

            // Fetch all expenses
            $allExpenses = $stmt->fetchAll(PDO::FETCH_ASSOC);
/// get total intrest paid
            $stmt4 = $pdo->prepare("SELECT SUM(amount) AS total_paid FROM fund_payout");
            $stmt4->execute();
            $resultzx = $stmt4->fetch(PDO::FETCH_ASSOC);
            $totalInterestPaid = $resultzx['total_paid'];

            ///Get intres fron investments 

            $stmt = $pdo->prepare("SELECT SUM(amount) AS total_investments FROM investment_intrest");
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            $totalInvestmentsInterest = $result['total_investments'];
            // Calculate total interest available
            $totalInterestAvailable = (int) $totalInvestmentsInterest + (int) $totalOtherInterest + (int) $totalLoanInterest - (int) $totalInterestPaid - (int) $totalExpenseAmount;



            // Fetch total withdrawals
            $stmt = $pdo->prepare("SELECT SUM(amount) AS total_withdraw FROM withdraw");
            $stmt->execute();
            $totalWithdraw = (float) $stmt->fetch(PDO::FETCH_ASSOC)['total_withdraw'] ?? 0;

            // Fetch total loan before interests 



            function getTotalOngoingLoanAmountBeforeInterest($pdo)
            {
                try {

                    // Query to calculate the total loan amount for ongoing loan
                    $stmt = $pdo->prepare("SELECT SUM(amount) as total_loan_amount FROM loan WHERE status = 'ongoing'");
                    $stmt->execute();
                    $result = $stmt->fetch(PDO::FETCH_ASSOC);
                    $totalLoanAmount = $result['total_loan_amount'];

                    // Query to calculate the total principal paid back for ongoing loans
                    $stmt = $pdo->prepare("SELECT p.loan_id, p.amount 
                                           FROM pay_loan p
                                           JOIN loan l ON p.loan_id = l.id
                                           WHERE l.status = 'ongoing'");
                    $stmt->execute();
                    $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

                    // Adjust the total loan amount by subtracting the principal portion of each repayment for ongoing loans
                    foreach ($payments as $payment) {
                        // Fetch the total amount and payback amount of the loan, only if the loan status is ongoing
                        $stmt = $pdo->prepare("SELECT amount, payback FROM loan WHERE id = :loan_id AND status = 'ongoing'");
                        $stmt->bindParam(':loan_id', $payment['loan_id'], PDO::PARAM_INT);
                        $stmt->execute();
                        $loan = $stmt->fetch(PDO::FETCH_ASSOC);

                        if ($loan) {
                            // Calculate the interest rate
                            $interestRate = ($loan['payback'] - $loan['amount']) / $loan['amount'];

                            // Calculate the principal portion of the payment
                            $principalPaid = $payment['amount'] / (1 + $interestRate);

                            // Subtract the principal paid from the total loan amount
                            $totalLoanAmount -= $principalPaid;
                        }
                    }

                    return $totalLoanAmount;
                } catch (PDOException $e) {
                    echo 'Connection failed: ' . $e->getMessage();
                    return false;
                }
            }





            // Example usage

            $totalLoanAmountBeforeInterest = getTotalOngoingLoanAmountBeforeInterest($pdo);



            // Step 10: Display results


            $totalLoanBeforeIntrest = $totalLoanAmountBeforeInterest;



            function calculateTotalLoanBalance($pdo)
            {
                try {
                    // Step 1: Fetch loans with status 'on'
                    $loanQuery = "SELECT id, amount, payback FROM loan WHERE status= 'ongoing'";
                    $stmt = $pdo->prepare($loanQuery);
                    $stmt->execute();
                    $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);

                    $totalBalance = 0;

                    foreach ($loans as $loan) {
                        $loanId = $loan['id'];
                        $loanPayback = $loan['payback'];

                        // Step 2: Calculate total amount paid for this loan
                        $payLoanQuery = "SELECT SUM(amount) as totalPaid FROM pay_loan WHERE loan_id = :loan_id";
                        $payStmt = $pdo->prepare($payLoanQuery);
                        $payStmt->execute(['loan_id' => $loanId]);
                        $result = $payStmt->fetch(PDO::FETCH_ASSOC);
                        $totalPaid = $result['totalPaid'] ?? 0;

                        // Calculate the balance for this loan
                        $loanBalance = $loanPayback - $totalPaid;
                        $totalBalance += $loanBalance;
                    }

                    return $totalBalance;

                } catch (PDOException $e) {
                    // Handle database errors
                    echo "Error: " . $e->getMessage();
                    return false;
                }
            }

            // Example usage
            $loanbalance = calculateTotalLoanBalance($pdo);

            $totalSavings = $totalDeposit + $totalInvestedSavingsInstallment + $totalSavingsfromInvest - $loanbalance - $savingInstallmentLoans;
            // Determine if the loan button should be displayed
            $loanButton = ($loanbalance === 0);

            // Fetch transactions for users
            $stmt = $pdo->prepare("SELECT user_id, first_name, last_name, gender, status, phone_number, profile_picture, created_at, email, withdraw_cycle FROM users");
            $stmt->execute();
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $userTable = [];
            foreach ($users as $user) {
                $userId = $user['user_id'];

                // Fetch total deposit
                $stmtDeposit = $pdo->prepare("SELECT COALESCE(SUM(deposit_amount), 0) AS total_deposit FROM deposit WHERE user_id = ?");
                $stmtDeposit->execute([$userId]);
                $totalzDeposit = $stmtDeposit->fetch(PDO::FETCH_ASSOC)['total_deposit'];

                // Fetch total withdraw
                $stmtWithdraw = $pdo->prepare("SELECT COALESCE(SUM(amount), 0) AS total_withdraw FROM withdraw WHERE user_id = ?");
                $stmtWithdraw->execute([$userId]);
                $totalzWithdraw = $stmtWithdraw->fetch(PDO::FETCH_ASSOC)['total_withdraw'];

                // Calculate total savings
                $totalzUserSavings = $totalzDeposit - $totalzWithdraw;

                // Fetch members under this user
                $stmtMembers = $pdo->prepare("SELECT id, full_name, email, phone, created FROM members WHERE group_id = ?");
                $stmtMembers->execute([$userId]);
                $members = $stmtMembers->fetchAll(PDO::FETCH_ASSOC);

                // fetch total interest earned
                $stmtInterest = $pdo->prepare("SELECT SUM(amount) as amount from fund_payout WHERE user_id = ?");
                $stmtInterest->execute([$userId]);
                $totalInterest = (float)($stmtInterest->fetchColumn() ?? 0);
$totalAvailableSavings= $totalzUserSavings + $totalInterest;

                // Push to userTable
                $userTable[] = array_merge($user, [
                    'total_deposit' => $totalzDeposit,
                    'total_interest'=> $totalInterest,
                    'total_withdraw' => $totalzWithdraw,
                    'total_savings' => $totalAvailableSavings,
                    'members' => $members
                ]);
            }


            /// Get my current other_investments

            $paidQuery = $pdo->query("
        SELECT *  FROM other_investments
   WHERE status = '0'");
            $myInvestments = $paidQuery->fetchAll(PDO::FETCH_ASSOC);

            /// All cash available 

            $allCash = $totalInterestAvailable + $totalDeposit;
            // Get the withdraw auth
            $authsql = $pdo->query("SELECT authwithdraw FROM users LIMIT 1");
            $row = $authsql->fetch(PDO::FETCH_ASSOC);

            // Retrieve the boolean value from the result
            $authWithdraw = (bool) $row['authwithdraw'];  // Cast to boolean


            //// Get deposit recei
            $stmt = $pdo->prepare("SELECT 
    u.user_id,
    u.first_name, 
    u.last_name, 
    u.phone_number,
    u.profile_picture, 
    dr.path
FROM 
    deposit_reciept dr
INNER JOIN 
    users u ON dr.user_id = u.user_id
WHERE 
    dr.status = '0'
GROUP BY 
    dr.user_id, 
    dr.path
");
            $stmt->execute();
            $incomingDeposit = $stmt->fetchAll(PDO::FETCH_ASSOC);



            ///Imcncoming withdraw 
            $stmt = $pdo->prepare("SELECT 
    w.id,
    u.first_name, 
    u.last_name, 
    u.phone_number,
    u.profile_picture,
    w.amount
FROM 
    withdraw w
INNER JOIN 
    users u ON w.user_id = u.user_id
WHERE 
    w.status = 'pending'
   ");
            $stmt->execute();
            $incomingWitthdraw = $stmt->fetchAll(PDO::FETCH_ASSOC);

            ///Ongoing loans 
            $onGoingLoans = [];

            // Fetch user's ongoing loans and related details
            $stmt = $pdo->prepare("
                SELECT 
                    u.first_name, u.last_name, u.user_id,
                    u.profile_picture,
                    l.id,
                    u.phone_number,
                    l.amount,
                    l.payback,
                    l.created,
                    l.duration,
                    COALESCE(SUM(pl.amount), 0) AS amount_paid_so_far,
                    (l.payback - COALESCE(SUM(pl.amount), 0)) AS loan_balance
                FROM 
                    users u
                INNER JOIN 
                    loan l ON u.user_id = l.user_id
                LEFT JOIN 
                    pay_loan pl ON l.id = pl.loan_id
                WHERE 
                    l.status = 'ongoing'
                GROUP BY 
                    u.user_id, l.id
                ORDER BY 
                    u.first_name, u.last_name
            ");
            $stmt->execute();
            $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Calculate days_left for each loan and push into the response array
            foreach ($loans as &$loan) {
                $created_date = DateTime::createFromFormat('d:m:Y', $loan['created']);
                if ($created_date === false) {
                    throw new Exception('Failed to parse the created date: ' . $loan['created']);
                }

                $end_date = clone $created_date;
                $end_date->modify("+{$loan['duration']} days");
                $today = new DateTime();
                $loan['days_left'] = $today > $end_date ? 0 : $today->diff($end_date)->days;
                $onGoingLoans[] = $loan;
            }
            ////Total invested

            $paidQuery = $pdo->query("
        SELECT SUM(amountout) AS total_invest   FROM other_investments WHERE status= '0'");
            $row = $paidQuery->fetch(PDO::FETCH_ASSOC);
            $totalInvestednow = $row['total_invest'];

            $paidQueryz = $pdo->query("
        SELECT SUM(amount) AS cashout   FROM investment_update");
            $row = $paidQueryz->fetch(PDO::FETCH_ASSOC);
            $totalInvested = $totalInvestednow - $row['cashout'];

            // Fetch pending loan requests
            $stmt = $pdo->prepare("SELECT 
    u.user_id,
    u.first_name, 
    u.last_name, 
    u.phone_number,
    u.profile_picture, 
    l.amount AS loan_amount, 
    l.duration, 
    l.payback,
    l.id,
    (
        SELECT COALESCE(SUM(d.deposit_amount), 0) 
        FROM deposit d 
        WHERE d.user_id = u.user_id
    ) 
    - 
    (
        SELECT COALESCE(SUM(w.amount), 0) 
        FROM withdraw w 
        WHERE w.user_id = u.user_id
    ) AS total_savings
FROM 
    loan l
INNER JOIN 
    users u ON l.user_id = u.user_id
WHERE 
    l.status = 'pending'
GROUP BY 
    u.user_id, l.id;
");
            $stmt->execute();
            $loanRequests = $stmt->fetchAll(PDO::FETCH_ASSOC);



            $sql = "
    SELECT 
        oi.id AS investment_id,
        oi.amountout AS original_investment, 
        LEAST(COALESCE(SUM(iu.amount * ((100 - iu.rate) / 100)), 0), oi.amountout) AS total_savings, 
        (oi.amountout - LEAST(COALESCE(SUM(iu.amount * ((100 - iu.rate) / 100)), 0), oi.amountout)) AS investment_balance,
        COALESCE(SUM(iu.amount), 0) AS total_cash_out,
        ROUND((COALESCE(SUM(iu.amount), 0) - oi.amountout) / oi.amountout * 100, 2) AS percentage_increase
    FROM 
        other_investments oi
    LEFT JOIN 
        investment_update iu 
    ON 
        oi.id = iu.inv_id
    GROUP BY 
        oi.id, oi.amountout;
    ";

            // Execute the query for investment summary
            $stmt = $pdo->query($sql);
            $investmentsData = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // For each investment, fetch the transactions in investment_update
            foreach ($investmentsData as &$investment) {
                $investment_id = $investment['investment_id'];

                // SQL to get the transactions for each investment
                $sql_transactions = "
    SELECT 
        amount, 
        inv_id, 
        CASE WHEN rate < 100 THEN 'cashout' ELSE 'interest' END AS type, 
        created AS date
    FROM 
        investment_update 
    WHERE 
        inv_id = :investment_id
";
                $stmt_transactions = $pdo->prepare($sql_transactions);
                $stmt_transactions->bindParam(':investment_id', $investment_id);
                $stmt_transactions->execute();

                // Fetch transactions and add them to the investment array
                $transactions = $stmt_transactions->fetchAll(PDO::FETCH_ASSOC);
                $investment['transactions'] = $transactions;
            }





            // Prepare the response data
            $responseData = [

                'totalUsers' => $totalUsers,
                'investmentData' => $investmentsData,
                'allcash' => $allCash,
                'authWithdraw' => $authWithdraw,
                'totalExpenses' => $totalExpenseAmount,
                'totalExpenseYear' => $totalExpenseAmount,
                'allExpenses' => $allExpenses,
                'myInvestments' => $myInvestments,
                'totalInvested' => $totalInvested,
                'totalInterest' => $totalInterestAvailable,
                'IncomingDeposit' => $incomingDeposit,
                'IncomingWithdraw' => $incomingWitthdraw,
                'ongoingLoan' => $onGoingLoans,
                'userTable' => $userTable,
                'loanButton' => $loanButton,
                'total_deposit' => $totalSavings,
                'total_withdraw' => $totalWithdraw,
                'total_balance' => $totalDepositYear,
                'total_loan' => $totalLoan,
                'total_paid' => $totalLoansPaid,
                'loan_balance' => $loanbalance,
                'loanRequests' => $loanRequests,
                'loanBefore' => $totalLoanBeforeIntrest,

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

    } else {
        // Handle missing user ID
        echo json_encode([
            'status' => 'error',
            'message' => 'User ID not provided'
        ]);
    }
} else {
    // Handle unsupported request methods
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid request method'
    ]);
}

?>