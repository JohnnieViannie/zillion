<?php
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header('Content-Type: application/json');

// Include the database configuration file
include 'config.php';

try {
    // Enable PDO exceptions for error handling
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Check for POST request
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // Retrieve the JSON data from the request body
        $input = json_decode(file_get_contents('php://input'), true);

        // Extract form data
        $investmentId = $input['investmentId'] ?? '';
        $amount = $input['amount'] ?? 0;
        $password = $input['password'] ?? '';
                $rate = $input['rate'];
        $email = $input['email'];
        $date = date('Y-m-d');  // Use Y-m-d for SQL date format

        // Validate input
        if (empty($investmentId) || empty($amount) || empty($password)) {
            throw new Exception('All fields are required.');
        }

        // Fetch the user's password from the database
        $stmtUser = $pdo->prepare("SELECT password FROM users WHERE email = :email");
        $stmtUser->bindParam(':email', $email, PDO::PARAM_STR);
        $stmtUser->execute();
        $user = $stmtUser->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, $user['password'])) {
            throw new Exception('Incorrect password.');
        }

        // Begin transaction
        $pdo->beginTransaction();

        // Insert into the investment_update table
        $stmtInsert = $pdo->prepare("
            INSERT INTO investment_update (inv_id, amount, rate, created)
            VALUES (:investmentId, :amount, :rate, :date)
        ");
        $stmtInsert->bindParam(':investmentId', $investmentId, PDO::PARAM_STR);
        $stmtInsert->bindParam(':amount', $amount, PDO::PARAM_STR);
        $stmtInsert->bindParam(':rate', $rate, PDO::PARAM_STR);
        $stmtInsert->bindParam(':date', $date, PDO::PARAM_STR);

        
        if ($stmtInsert->execute()) {
            // Update the other_investments table
            $stmtUpdate = $pdo->prepare("
                UPDATE other_investments
                SET  status='1'
                WHERE id = :investmentId
            ");
            
            $stmtUpdate->bindParam(':investmentId', $investmentId, PDO::PARAM_STR);

            if ($stmtUpdate->execute()) {
                // Commit the transaction
                $pdo->commit();
                echo json_encode(['status' => 'success', 'message' => 'Investment updated successfully.']);
            } else {
                throw new Exception('Failed to update other_investments.');
            }
        }
    } else {
        throw new Exception('Invalid request method.');
    }
} catch (PDOException $e) {
    // Rollback in case of SQL error
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    // Send SQL error response with detailed error information
    echo json_encode([
        'status' => 'error',
        'message' => 'SQL Error: ' . $e->getMessage(),
        'errorInfo' => $e->errorInfo  // Provides the SQLSTATE error code, driver-specific error code, and driver-specific error message
    ]);
} catch (Exception $e) {
    // Rollback in case of general error
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    // Send general error response
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>
