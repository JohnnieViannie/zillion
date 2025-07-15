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

        // Extract form data
        $investmentId = $input['investmentId'] ?? '';
        $amount = $input['amount'] ?? 0;
        $password = $input['password'] ?? '';
        $email = $input['email'];
  $date = date('d:m:Y');
        // Validate input
        if (empty($investmentId) || empty($amount) || empty($password)) {
            throw new Exception('All fields are required.');
        }

        // Fetch the user's password from the database
        $stmtUser = $pdo->prepare("SELECT password FROM users WHERE email = :email");
        $stmtUser->bindParam(':email', $email, PDO::PARAM_STR); // Assuming you have $email from session or token
        $stmtUser->execute();
        $user = $stmtUser->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, $user['password'])) {
            throw new Exception('Incorrect password.');
        }

        // Begin transaction
        $pdo->beginTransaction();

        // Insert into the investment_update table
        $stmtInsert = $pdo->prepare("
            INSERT INTO investment_update (inv_id, amount, created_at)
            VALUES (:investmentId, :amount, :date
        ");

        $stmtInsert->bindParam(':investmentId', $investmentId, PDO::PARAM_STR);
        $stmtInsert->bindParam(':amount', $amount, PDO::PARAM_STR);
$stmtInsert->bindParam(':date', $date, PDO::PARAM_STR);
        if ($stmtInsert->execute()) {
            // Commit the transaction
            $pdo->commit();
            echo json_encode(['status' => 'success', 'message' => 'Investment update recorded successfully.']);
        } else {
            throw new Exception('Failed to record investment update.');
        }
    } else {
        throw new Exception('Invalid request method.');
    }
} catch (Exception $e) {
    // Rollback in case of error
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    // Send error response
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>
