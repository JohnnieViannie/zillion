-- Restore the TIME on transactions that 2026_11_transaction_dates.sql backfilled with
-- the date only (00:00:00) although the source record had a time.
--
-- Only needed if the first version of 2026_11_transaction_dates.sql was already run.
-- Safe to run more than once: it only touches rows whose time is exactly 00:00:00 and
-- whose source record (same day) has a real time.

-- Deposits: transaction.transaction_id = deposit.id
UPDATE `transaction` t
JOIN deposit d ON d.id = t.transaction_id AND d.user_id = t.user_id AND d.deposit_amount = t.amount
SET t.created = STR_TO_DATE(LEFT(d.date, 19), '%Y-%m-%d %H:%i:%s')
WHERE t.transaction_type = 'Deposit'
  AND TIME(t.created) = '00:00:00'
  AND STR_TO_DATE(LEFT(d.date, 19), '%Y-%m-%d %H:%i:%s') IS NOT NULL
  AND DATE(STR_TO_DATE(LEFT(d.date, 19), '%Y-%m-%d %H:%i:%s')) = DATE(t.created);

-- Loans: the transaction amount is the loan's payback amount.
UPDATE `transaction` t
JOIN (
    SELECT user_id, payback, MIN(id) id FROM loan GROUP BY user_id, payback
) lk ON lk.user_id = t.user_id AND lk.payback = t.amount
JOIN loan l ON l.id = lk.id
SET t.created = STR_TO_DATE(LEFT(l.created, 19), '%Y-%m-%d %H:%i:%s')
WHERE t.transaction_type = 'loan'
  AND TIME(t.created) = '00:00:00'
  AND STR_TO_DATE(LEFT(l.created, 19), '%Y-%m-%d %H:%i:%s') IS NOT NULL
  AND DATE(STR_TO_DATE(LEFT(l.created, 19), '%Y-%m-%d %H:%i:%s')) = DATE(t.created);

-- How many rows still show a date without a time (withdrawals and loan payments never
-- stored a time, so these are expected):
SELECT transaction_type, COUNT(*) AS date_only
FROM `transaction`
WHERE TIME(created) = '00:00:00'
GROUP BY transaction_type;
