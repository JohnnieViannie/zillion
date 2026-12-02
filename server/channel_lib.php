<?php
/**
 * A deposit is Relworx when it was stored with Relworx's internal_reference
 * (deposit.php). Cash deposits (addDeposit.php) have no reference.
 * transaction.transaction_id for a deposit is the deposit row id.
 */

function zillion_deposit_channel($internalReference): string
{
    return trim((string) $internalReference) !== '' ? 'relworx' : 'cash';
}

function zillion_member_transactions(PDO $pdo, $userId, ?int $limit = null): array
{
    $sql = "
        SELECT t.*,
          CASE
            WHEN LOWER(t.transaction_type) NOT LIKE '%deposit%' THEN NULL
            WHEN d.id IS NULL THEN NULL
            WHEN NULLIF(TRIM(d.internal_reference), '') IS NOT NULL THEN 'relworx'
            ELSE 'cash'
          END AS channel
        FROM transaction t
        LEFT JOIN deposit d
          ON LOWER(t.transaction_type) LIKE '%deposit%'
         AND d.id = t.transaction_id
        WHERE t.user_id = :user_id
        ORDER BY t.id DESC
    ";
    if ($limit) {
        $sql .= ' LIMIT ' . (int) $limit;
    }
    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function zillion_tag_deposits(array $rows): array
{
    foreach ($rows as &$row) {
        $row['channel'] = zillion_deposit_channel($row['internal_reference'] ?? '');
    }
    unset($row);
    return $rows;
}
