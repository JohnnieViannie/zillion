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

include 'config.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$data = json_decode(file_get_contents('php://input'), true);

if (isset($data['loan_id'])) {
    $loanId = $data['loan_id'];
    try {
        $stmt = $pdo->prepare("SELECT id, payback FROM loan WHERE id = :loan_id");
        $stmt->bindParam(':loan_id', $loanId, PDO::PARAM_INT);
        $stmt->execute();
        $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $result = [];
        foreach ($loans as $loan) {
            $loanId = $loan['id'];
            $payback = floatval($loan['payback']);
            $stmt2 = $pdo->prepare("SELECT amount, created FROM pay_loan WHERE loan_id = :loan_id ORDER BY id ASC");
            $stmt2->bindParam(':loan_id', $loanId, PDO::PARAM_INT);
            $stmt2->execute();
            $payments = $stmt2->fetchAll(PDO::FETCH_ASSOC);

            $runningTotal = 0;
            foreach ($payments as $payment) {
                $runningTotal += floatval($payment['amount']);
                $balance = $payback - $runningTotal;
                $result[] = [
                    'loan_id' => $loanId,
                    'amount_paid' => floatval($payment['amount']),
                    'balance' => $balance,
                    'date' => $payment['created']
                ];
            }
        }

        echo json_encode([
            'status' => 'success',
            'history' => $result
        ]);
    } catch (PDOException $e) {
        echo json_encode([
            'status' => 'error',
            'message' => 'PDO Exception: ' . $e->getMessage()
        ]);
    }
} else {
    echo json_encode([
        'status' => 'error',
        'message' => 'Loan ID not provided'
    ]);
} 