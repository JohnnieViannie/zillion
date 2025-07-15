<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Include the database configuration file
include 'config.php';

try {
    // Check for POST request
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Retrieve the JSON data from the request body
        $input = json_decode(file_get_contents('php://input'), true);

        $email = $input['email'] ?? '';
        $amount = $input['amount'] ?? 0;
        $investmentAsset = $input['investmentAsset'] ?? '';
        $password = $input['password'] ?? '';
        $rate = $input['rate'];
        // Validate input
        if (empty($email) || empty($amount) || empty($investmentAsset) || empty($password)) {
            throw new Exception('All fields are required.');
        }

        // Check if the email is in a valid format
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new Exception('Invalid email format.');
        }

        // Fetch the user's savings from the database
        $stmtSavings = $pdo->prepare("SELECT password FROM users WHERE email = :email");
        $stmtSavings->bindParam(':email', $email, PDO::PARAM_STR);
        $stmtSavings->execute();
        $user = $stmtSavings->fetch(PDO::FETCH_ASSOC);

        if (!$user) {
            throw new Exception('User not found.');
        }

        // Verify password
        if (!password_verify($password, $user['password'])) {
            throw new Exception('Incorrect password.');
        }

        // Begin a transaction
        $pdo->beginTransaction();
        $date = date('d:m:Y');
       
        // Insert investment details into the investments table
        $stmtInvestment = $pdo->prepare("
            INSERT INTO other_investments (amountout, assets, created, status, rate)
            VALUES (:amount, :asset, :date, '0', :rate)
        ");

        $stmtInvestment->bindParam(':amount', $amount, PDO::PARAM_STR);
       $stmtInvestment->bindParam(':rate', $rate, PDO::PARAM_STR);
        $stmtInvestment->bindParam(':asset', $investmentAsset, PDO::PARAM_STR);
        $stmtInvestment->bindParam(':date', $date, PDO::PARAM_STR);

        if (!$stmtInvestment->execute()) {
            // Retrieve the SQL error details
            $errorInfo = $stmtInvestment->errorInfo();
            throw new Exception('Failed to record investment. SQL error: ' . $errorInfo[2]);
        }

        // Prepare data for off_transaction.php
        $data['user_id'] = 2; // Set to actual user id if available
        $data['type'] = 'investment';
        $data['status'] = 'success';
        $data['amount'] = $amount;
        $data['reference'] = uniqid('invest_');
        $data['msisdn'] = $email;
        $data['currency'] = 'UGX';
        $relworx_response = [
            'message' => 'Investment recorded',
            'internal_reference' => null
        ];
        include 'off_transaction.php';

        // Commit the transaction
        $pdo->commit();

        // Send a successful response
        echo json_encode(['status' => 'success', 'message' => 'Investment successful!']);
    } else {
        throw new Exception('Invalid request method.');
    }
} catch (Exception $e) {
    // Rollback the transaction in case of error
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    // Send an error response with the actual reason
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>
