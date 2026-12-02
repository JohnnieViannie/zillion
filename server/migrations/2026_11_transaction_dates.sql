-- Backfill transaction.created for rows saved as 0000-00-00 00:00:00.
--
-- Cause: transaction.php wrote a "dd:mm:YYYY" string into the DATETIME column, which the
-- database stores as zero. transaction.php now lets the column default to the current
-- date and time, so new rows are fine. This script recovers the DATE of old rows from the
-- record each one came from. Deposits and loans keep their full date AND time; withdrawals
-- and loan payments only ever stored the day, so those get a 00:00:00 time and the app
-- shows them as a date without a time.
--
-- Safe to run more than once: it only touches rows still dated 0000-00-00.
-- Take a backup of the `transaction` table first.

-- Deposits: transaction.transaction_id = deposit.id
UPDATE `transaction` t
JOIN deposit d ON d.id = t.transaction_id AND d.user_id = t.user_id AND d.deposit_amount = t.amount
SET t.created = COALESCE(STR_TO_DATE(d.date, '%d:%m:%Y'), STR_TO_DATE(d.date, '%d/%m/%Y'), STR_TO_DATE(LEFT(d.date, 19), '%Y-%m-%d %H:%i:%s'), STR_TO_DATE(LEFT(d.date, 10), '%Y-%m-%d'))
WHERE t.created = '0000-00-00 00:00:00'
  AND t.transaction_type = 'Deposit';

-- Withdrawals: transaction.transaction_id = withdraw.id
UPDATE `transaction` t
JOIN withdraw w ON w.id = t.transaction_id AND w.user_id = t.user_id AND w.amount = t.amount
SET t.created = COALESCE(STR_TO_DATE(w.created, '%d:%m:%Y'), STR_TO_DATE(w.created, '%d/%m/%Y'), STR_TO_DATE(LEFT(w.created, 10), '%Y-%m-%d'))
WHERE t.created = '0000-00-00 00:00:00'
  AND t.transaction_type = 'Withdraw';

-- Loan payments have no link id: pair the n-th payment of an amount by a member with the
-- n-th pay_loan row of the same member and amount.
UPDATE `transaction` t
JOIN (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id, amount ORDER BY id) rn, user_id, amount
    FROM `transaction` WHERE transaction_type = 'loan payment'
) tx ON tx.id = t.id
JOIN (
    SELECT user_id, amount, created, ROW_NUMBER() OVER (PARTITION BY user_id, amount ORDER BY id) rn
    FROM pay_loan
) pl ON pl.user_id = tx.user_id AND pl.amount = tx.amount AND pl.rn = tx.rn
SET t.created = COALESCE(STR_TO_DATE(pl.created, '%d:%m:%Y'), STR_TO_DATE(pl.created, '%d/%m/%Y'), STR_TO_DATE(LEFT(pl.created, 10), '%Y-%m-%d'))
WHERE t.created = '0000-00-00 00:00:00';

-- Loans: the transaction amount is the loan's payback amount.
UPDATE `transaction` t
JOIN (
    SELECT user_id, payback, MIN(id) id FROM loan GROUP BY user_id, payback
) lk ON lk.user_id = t.user_id AND lk.payback = t.amount
JOIN loan l ON l.id = lk.id
SET t.created = COALESCE(STR_TO_DATE(l.created, '%d:%m:%Y'), STR_TO_DATE(l.created, '%d/%m/%Y'), STR_TO_DATE(LEFT(l.created, 19), '%Y-%m-%d %H:%i:%s'), STR_TO_DATE(LEFT(l.created, 10), '%Y-%m-%d'))
WHERE t.created = '0000-00-00 00:00:00'
  AND t.transaction_type = 'loan';

-- What is left could not be matched (shown as "—" in the app):
SELECT transaction_type, COUNT(*) AS still_undated
FROM `transaction`
WHERE created = '0000-00-00 00:00:00'
GROUP BY transaction_type;
