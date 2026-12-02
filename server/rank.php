<?php
include'config.php';

    $queryRank = "WITH user_savings AS (
      SELECT 
        users.user_id, 
        users.first_name, 
        users.last_name, 
        COALESCE(d.total_deposit, 0) AS total_deposit, 
        COALESCE(w.total_withdraw, 0) AS total_withdraw, 
        COALESCE(f.total_interest, 0) AS total_interest, 
        COALESCE(f.total_interest, 0) + (COALESCE(d.total_deposit, 0) - COALESCE(w.total_withdraw, 0)) AS total_savings
      FROM users 
      LEFT JOIN (SELECT user_id, SUM(deposit_amount) AS total_deposit FROM deposit GROUP BY user_id) d ON users.user_id = d.user_id 
      LEFT JOIN (SELECT user_id, SUM(amount) AS total_withdraw FROM withdraw WHERE status <> 'pending' GROUP BY user_id) w ON users.user_id = w.user_id 
      LEFT JOIN (SELECT user_id, SUM(amount) AS total_interest FROM fund_payout GROUP BY user_id) f ON users.user_id = f.user_id 
      WHERE users.deleted_at IS NULL
    )
    SELECT 
      *, 
      RANK() OVER (ORDER BY total_savings DESC) AS user_rank 
    FROM user_savings 
    ORDER BY total_savings DESC, user_id ASC;";

    $stmt = $pdo->prepare($queryRank);
    $stmt->execute();
    $usersRank = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Find the rank and savings of the current user
    $currentUser = null;
    foreach ($usersRank as $user) {
        if ((int)$user['user_id'] === (int)$userId) { 
            $currentUser = [
                'rank' => $user['user_rank'],
                'totalSavings' => number_format($user['total_savings'], 2)
            ];
            break;
        }
    }

    // Get the top 5 users by savings
    $topUsers = [];
    foreach (array_slice($usersRank, 0, 5) as $user) {
        $topUsers[] = [
            'rank' => $user['user_rank'],
            'name' => $user['first_name'] . ' ' . $user['last_name'],
            'totalSavings' => number_format($user['total_savings'], 2)
        ];
    }

    // Prepare the ranking response data
    $ranker = [
        'currentUser' => $currentUser,
        'topUsers' => $topUsers
    ];

    // Output the rank as a JSON response

?>
