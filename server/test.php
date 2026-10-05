<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// CORS headers
header('Access-Control-Allow-Origin: *');
header("Access-Control-Allow-Methods: HEAD, GET, POST, PUT, PATCH, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: X-API-KEY, Origin, X-Requested-With, Content-Type, Accept, Access-Control-Request-Method, Access-Control-Request-Headers, Authorization");
header("Access-Control-Expose-Headers: Content-Length, X-JSON");
header("Access-Control-Max-Age: 86400");
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit(0);
}

// Sample data with dates for proper interest calculation
$users = [
  ['user_id' => 1, 'email' => 'user1@example.com', 'password' => password_hash('password123', PASSWORD_DEFAULT)],
  ['user_id' => 2, 'email' => 'user2@example.com', 'password' => password_hash('password123', PASSWORD_DEFAULT)]
];
$loans = [
  ['id' => 1, 'amount' => 10000, 'payback' => 12000],
  ['id' => 2, 'amount' => 5000, 'payback' => 6000]
];
$pay_loans = [
  ['loan_id' => 1, 'amount' => 6000],
  ['loan_id' => 2, 'amount' => 3000]
];
$investment_updates = [
  ['inv_id' => 1, 'amount' => 10000, 'rate' => 5]
];
$other_investments = [
  ['id' => 1, 'name' => 'Investment A']
];
$expenses = [
  ['id' => 1, 'amount' => 500]
];
$deposits = [
  ['user_id' => 1, 'amount' => 1000, 'date' => '2024-01-01', 'type' => 'deposit'],
  ['user_id' => 1, 'amount' => 7000, 'date' => '2024-07-01', 'type' => 'deposit'],
  ['user_id' => 2, 'amount' => 5000, 'date' => '2024-01-01', 'type' => 'deposit']
];
$withdrawals = [
  ['user_id' => 1, 'amount' => 6000, 'date' => '2024-08-01', 'type' => 'withdrawal'],
  ['user_id' => 2, 'amount' => 1000, 'date' => '2024-06-01', 'type' => 'withdrawal']
];
$fund_payouts = [];

// Mock PDO with enhanced query handling
class MockPDO
{
  private $tables;
  public function __construct($tables)
  {
    $this->tables = $tables;
  }
  public function beginTransaction()
  {
    return true;
  }
  public function commit()
  {
    return true;
  }
  public function rollBack()
  {
    return true;
  }
  public function inTransaction()
  {
    return true;
  }
  public function prepare($query)
  {
    return new MockPDOStatement($query, $this->tables);
  }
  public function query($query)
  {
    return new MockPDOStatement($query, $this->tables);
  }
}

class MockPDOStatement
{
  private $query;
  private $tables;
  private $params = [];

  public function __construct($query, $tables)
  {
    $this->query = $query;
    $this->tables = $tables;
  }

  public function bindParam($param, $value, $type)
  {
    $this->params[$param] = $value;
  }

  public function execute($params = [])
  {
    if (!empty($params)) {
      $this->params = array_merge($this->params, $params);
    }
    return true;
  }

  public function fetchAll($fetch_style)
  {
    // Combined transactions query
    if (strpos($this->query, 'SELECT * FROM transactions') !== false) {
      return array_merge($this->tables['deposits'], $this->tables['withdrawals']);
    }
    // Other queries remain the same as before
    elseif (strpos($this->query, 'SELECT password FROM users') !== false) {
      foreach ($this->tables['users'] as $user) {
        if ($user['email'] === $this->params[':email']) {
          return [$user];
        }
      }
      return [];
    } elseif (strpos($this->query, 'SELECT id, amount, payback FROM loan') !== false) {
      return $this->tables['loans'];
    } elseif (strpos($this->query, 'SELECT amount FROM pay_loan') !== false) {
      $loan_id = $this->params[0];
      return array_filter($this->tables['pay_loans'], fn($p) => $p['loan_id'] == $loan_id);
    } elseif (strpos($this->query, 'SELECT SUM(iu.amount * (iu.rate / 100))') !== false) {
      $total = 0;
      foreach ($this->tables['investment_updates'] as $iu) {
        if (in_array(['id' => $iu['inv_id']], $this->tables['other_investments'])) {
          $total += $iu['amount'] * ($iu['rate'] / 100);
        }
      }
      return [['total_otherInvestment' => $total]];
    } elseif (strpos($this->query, 'SELECT SUM(amount) AS total_amount FROM fund_payout') !== false) {
      $total = array_sum(array_column($this->tables['fund_payouts'], 'amount'));
      return [['total_amount' => $total]];
    } elseif (strpos($this->query, 'SELECT SUM(amount) AS total_amount FROM expenses') !== false) {
      $total = array_sum(array_column($this->tables['expenses'], 'amount'));
      return [['total_amount' => $total]];
    } elseif (strpos($this->query, 'SELECT user_id FROM users') !== false) {
      return array_map(fn($u) => ['user_id' => $u['user_id']], $this->tables['users']);
    }
    return [];
  }

  public function fetch($fetch_style)
  {
    $result = $this->fetchAll($fetch_style);
    return $result[0] ?? [];
  }
}

// Initialize mock PDO with transactions
$pdo = new MockPDO([
  'users' => $users,
  'loans' => $loans,
  'pay_loans' => $pay_loans,
  'investment_updates' => $investment_updates,
  'other_investments' => $other_investments,
  'expenses' => $expenses,
  'deposits' => $deposits,
  'withdrawals' => $withdrawals,
  'fund_payouts' => $fund_payouts
]);

// Debug output array
$debug = [];

// Allow GET for browser testing, POST for API
$input = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $input = json_decode(file_get_contents('php://input'), true) ?? [];
  $debug[] = ['step' => 'Input Received', 'data' => $input];
} elseif ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $input = ['email' => 'user1@example.com', 'password' => 'password123', 'partialAmount' => 1000];
  $debug[] = ['step' => 'Using Default GET Input', 'data' => $input];
} else {
  echo json_encode(['status' => 'error', 'message' => 'Invalid request method', 'debug' => $debug], JSON_PRETTY_PRINT);
  exit;
}

$password = $input['password'] ?? '';
$email = $input['email'] ?? '';
$myPayout = $input['partialAmount'] ?? 0;

try {
  // Input validation
  if (empty($email) || empty($password)) {
    throw new Exception('Email and password are required');
  }
  $debug[] = ['step' => 'Input Validation', 'email' => $email, 'password' => !empty($password) ? 'provided' : 'missing'];

  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    throw new Exception('Invalid email format');
  }

  // Verify user password
  $passwordQuery = $pdo->prepare("SELECT password FROM users WHERE email = :email");
  $passwordQuery->bindParam(':email', $email, PDO::PARAM_STR);
  $passwordQuery->execute();
  $user = $passwordQuery->fetch(PDO::FETCH_ASSOC);
  $debug[] = ['step' => 'User Query', 'user_found' => !empty($user)];

  if (!$user || !password_verify($password, $user['password'])) {
    throw new Exception('Invalid email or password');
  }

  // Step 1: Calculate total loan interest
  $stmt = $pdo->query("SELECT id, amount, payback FROM loan");
  $loans = $stmt->fetchAll(PDO::FETCH_ASSOC);
  $totalLoanInterest = 0;

  foreach ($loans as $loan) {
    $loan_id = $loan['id'];
    $loanAmount = $loan['amount'];
    $paybackAmount = $loan['payback'];

    $stmt = $pdo->prepare("SELECT amount FROM pay_loan WHERE loan_id = ?");
    $stmt->execute([$loan_id]);
    $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($payments as $payment) {
      $principalRatio = $loanAmount / $paybackAmount;
      $interestPaid = $payment['amount'] - ($payment['amount'] * $principalRatio);
      $totalLoanInterest += $interestPaid;
    }
  }
  $debug[] = ['step' => 'Loan Interest', 'totalLoanInterest' => $totalLoanInterest];

  // Step 2: Calculate total other investment interest
  $stmt = $pdo->prepare("SELECT SUM(iu.amount * (iu.rate / 100)) AS total_otherInvestment FROM investment_update iu JOIN other_investments oi ON iu.inv_id = oi.id");
  $stmt->execute();
  $totalOtherInterest = $stmt->fetch(PDO::FETCH_ASSOC)['total_otherInvestment'] ?? 0;
  $debug[] = ['step' => 'Other Investment Interest', 'totalOtherInterest' => $totalOtherInterest];

  // Step 3: Calculate total interest paid out
  $stmt = $pdo->prepare("SELECT SUM(amount) AS total_amount FROM fund_payout");
  $stmt->execute();
  $totalInterestPaid = $stmt->fetch(PDO::FETCH_ASSOC)['total_amount'] ?? 0;
  $debug[] = ['step' => 'Interest Paid Out', 'totalInterestPaid' => $totalInterestPaid];

  // Step 4: Calculate total expenses
  $stmt = $pdo->prepare("SELECT SUM(amount) AS total_amount FROM expenses");
  $stmt->execute();
  $totalExpenseAmount = $stmt->fetch(PDO::FETCH_ASSOC)['total_amount'] ?? 0;
  $debug[] = ['step' => 'Expenses', 'totalExpenseAmount' => $totalExpenseAmount];

  // Step 5: Calculate total available interest
  $totalInterestAvailable = $totalOtherInterest + $totalLoanInterest - $totalInterestPaid - $totalExpenseAmount;
  $debug[] = ['step' => 'Available Interest', 'totalInterestAvailable' => $totalInterestAvailable];

  // Step 6: Ensure requested payout does not exceed available interest
  if ($myPayout > $totalInterestAvailable) {
    throw new Exception('Requested payout exceeds available interest.');
  }

  // Step 7: Get all transactions (deposits and withdrawals) with dates
  $stmt = $pdo->query("SELECT * FROM transactions ORDER BY date");
  $allTransactions = $stmt->fetchAll(PDO::FETCH_ASSOC);
  $debug[] = ['step' => 'All Transactions', 'count' => count($allTransactions)];

  // Step 8: Calculate daily weighted balances for each user
  $userWeightedBalances = [];
  $currentDate = new DateTime('2024-01-01');
  $endDate = new DateTime('2024-12-31');
  $interval = new DateInterval('P1D');
  $period = new DatePeriod($currentDate, $interval, $endDate);

  // Get all users
  $stmt = $pdo->query("SELECT user_id FROM users");
  $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

  foreach ($users as $user) {
    $userId = $user['user_id'];
    $balance = 0;
    $weightedSum = 0;
    $transactionPointer = 0;
    $userTransactions = array_filter($allTransactions, fn($t) => $t['user_id'] == $userId);
    usort($userTransactions, fn($a, $b) => strtotime($a['date']) - strtotime($b['date']));

    foreach ($period as $date) {
      $dateStr = $date->format('Y-m-d');

      // Process any transactions for this day
      while (
        $transactionPointer < count($userTransactions) &&
        $userTransactions[$transactionPointer]['date'] == $dateStr
      ) {
        $balance += $userTransactions[$transactionPointer]['amount'];
        $transactionPointer++;
      }

      // Add to weighted sum (balance × 1 day)
      $weightedSum += $balance;
    }

    $userWeightedBalances[$userId] = $weightedSum;
  }

  $totalWeightedBalance = array_sum($userWeightedBalances);
  $debug[] = ['step' => 'Weighted Balances', 'userWeightedBalances' => $userWeightedBalances, 'totalWeightedBalance' => $totalWeightedBalance];

  // Step 9: Distribute interest based on weighted balances
  $payouts = [];
  foreach ($userWeightedBalances as $userId => $weightedBalance) {
    if ($weightedBalance > 0 && $totalWeightedBalance > 0) {
      $sharePercentage = ($weightedBalance / $totalWeightedBalance) * 100;
      $interestAmount = ($sharePercentage / 100) * $myPayout;

      $payouts[] = [
        'user_id' => $userId,
        'weighted_balance' => $weightedBalance,
        'share_percentage' => round($sharePercentage, 3),
        'payout_amount' => round($interestAmount, 3),
        'calculation_date' => date('Y-m-d')
      ];
    }
  }

  // Output result with debug info
  echo json_encode([
    'status' => 'success',
    'message' => 'Interest calculated with proper withdrawal accounting',
    'payouts' => $payouts,
    'debug' => $debug
  ], JSON_PRETTY_PRINT);
} catch (Exception $e) {
  $debug[] = ['step' => 'Error', 'message' => $e->getMessage()];
  echo json_encode(['status' => 'error', 'message' => $e->getMessage(), 'debug' => $debug], JSON_PRETTY_PRINT);
}
?>