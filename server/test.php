<?php
include 'config.php';

       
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
$stmt->bindParam(':financialYearStart', $financialYearStart);
$stmt->bindParam(':financialYearEnd', $financialYearEnd);
$stmt->execute();
$totalExpenseAmount = $stmt->fetch(PDO::FETCH_ASSOC)['total_expenses'] ?? 0;

echo json_encode(['total_expenses' => $totalExpenseAmount]);
            
            // Fetch expenses data
$stmt = $pdo->prepare("
SELECT * FROM expenses 
WHERE created_at >= :financialYearStart 
  AND created_at <= :financialYearEnd
");

// Bind parameters
$stmt->bindParam(':financialYearStart', $financialYearStart);
$stmt->bindParam(':financialYearEnd', $financialYearEnd);

// Execute the query
$stmt->execute();

// Fetch all expenses
$allExpenses = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Output the data as JSON
echo json_encode($allExpenses);

?>