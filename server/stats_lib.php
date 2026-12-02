<?php
/**
 * One source of truth for the admin figures.
 *
 * Every endpoint that shows fund totals (adminData.php, stats_breakdown.php) calls
 * zillionStats() so the cards, the breakdown and the April/October views always agree.
 *
 * Rules (checked against the production dump of 20 Nov 2026):
 *  - Cycle: deposit / withdraw / loan / pay_loan / fund_payout have no cycle column, so the
 *    cycle comes from the member (users.withdraw_cycle). Tables with their own `cycle`
 *    column (expenses, other_investments) are filtered on it.
 *  - Dates are stored in mixed formats (dd:mm:YYYY, dd/mm/YYYY, YYYY-mm-dd, datetimes);
 *    zs_date() parses all of them.
 *  - Financial year: October cycle runs 11 Oct → 10 Oct, April cycle 11 Apr → 10 Apr.
 *  - Withdrawals: pending ones are not counted. Rows with account = 'savings' are loan
 *    repayments taken from savings (they mirror pay_loan.source = 'savings'): they reduce
 *    member savings but are not cash paid out.
 *  - Loans: only 'ongoing' and 'closed' count (rejected / pending never left the fund).
 *    A renewal closes the old loan and opens a new one for the unpaid balance, charging
 *    fresh interest, so each loan's own interest is (payback − amount).
 *  - fund_payout already holds the final interest credited to each member (admin changes
 *    at payout are logged in interest_adjustment but already included), so adjustments
 *    are NOT added again. Retained interest is simply interest never credited.
 */

const ZS_CYCLES = ['october', 'april'];

/** SQL expression that turns any of the stored date formats into a DATE. */
function zs_date(string $col): string
{
    return "COALESCE(STR_TO_DATE($col, '%d:%m:%Y'), STR_TO_DATE($col, '%d/%m/%Y'), STR_TO_DATE(LEFT($col, 10), '%Y-%m-%d'))";
}

function zs_cycle(?string $cycle): ?string
{
    return in_array($cycle, ZS_CYCLES, true) ? $cycle : null;
}

/**
 * Financial year containing $today for a cycle: [start, end] as Y-m-d (inclusive).
 * October year: 11 Oct → 10 Oct. April year: 11 Apr → 10 Apr. "All" uses October.
 */
function zs_financial_year(?string $cycle, ?DateTimeInterface $today = null, int $back = 0): array
{
    $today = $today ?: new DateTime('now', new DateTimeZone('Africa/Nairobi'));
    $month = $cycle === 'april' ? 4 : 10;
    $y = (int) $today->format('Y');
    $boundary = sprintf('%04d-%02d-11', $y, $month);
    $startYear = $today->format('Y-m-d') >= $boundary ? $y : $y - 1;
    $startYear -= $back;
    return [
        sprintf('%04d-%02d-11', $startYear, $month),
        sprintf('%04d-%02d-10', $startYear + 1, $month),
    ];
}

/** Member filter fragment for tables keyed by user_id (alias of that table given). */
function zs_member_filter(string $alias, ?string $cycle): string
{
    if (!$cycle) {
        return '1=1';
    }
    return "$alias.user_id IN (SELECT user_id FROM users WHERE withdraw_cycle = :cycle)";
}

function zs_fetch(PDO $pdo, string $sql, array $params = [])
{
    $stmt = $pdo->prepare($sql);
    // Only bind the placeholders the statement uses (PDO errors on unused ones).
    foreach ($params as $k => $v) {
        if (strpos($sql, ':' . $k) !== false) {
            $stmt->bindValue(':' . $k, $v);
        }
    }
    $stmt->execute();
    return $stmt->fetch(PDO::FETCH_ASSOC) ?: [];
}

/**
 * Money figures between two dates (inclusive). $from = null means "since the start".
 * Returns raw sums; zillionStats() combines them.
 */
function zs_period(PDO $pdo, ?string $cycle, ?string $from, string $to): array
{
    $p = ['to' => $to];
    if ($cycle) {
        $p['cycle'] = $cycle;
    }
    $range = function (string $expr) use ($from) {
        return ($from ? "$expr >= :from AND " : '') . "$expr <= :to";
    };
    if ($from) {
        $p['from'] = $from;
    }

    $dep = zs_fetch($pdo, "SELECT COUNT(*) n, COALESCE(SUM(d.deposit_amount), 0) total
        FROM deposit d WHERE " . zs_member_filter('d', $cycle) . " AND " . $range(zs_date('d.date')), $p);

    $wd = zs_fetch($pdo, "SELECT
            COALESCE(SUM(CASE WHEN COALESCE(w.account, '') <> 'savings' THEN w.amount END), 0) cash,
            COALESCE(SUM(CASE WHEN w.account = 'savings' THEN w.amount END), 0) to_loans,
            COALESCE(SUM(w.fee), 0) fees,
            COUNT(CASE WHEN COALESCE(w.account, '') <> 'savings' THEN 1 END) n
        FROM withdraw w WHERE w.status <> 'pending' AND " . zs_member_filter('w', $cycle) . " AND " . $range(zs_date('w.created')), $p);

    $fp = zs_fetch($pdo, "SELECT COALESCE(SUM(f.amount), 0) total, COUNT(*) n
        FROM fund_payout f WHERE " . zs_member_filter('f', $cycle) . " AND " . $range(zs_date('f.created')), $p);

    // Loan interest. Closed loans: the whole (payback − amount) was earned (paid, or rolled
    // into a renewal). Ongoing loans: only the interest share of what has been paid so far.
    // Dated by the loan's start date.
    $ln = zs_fetch($pdo, "SELECT
            COALESCE(SUM(CASE WHEN l.status = 'closed' THEN l.payback - l.amount END), 0) closed_interest,
            COALESCE(SUM(CASE WHEN l.status = 'ongoing' AND l.payback > 0
                THEN LEAST(COALESCE(pl.paid, 0), l.payback) * (l.payback - l.amount) / l.payback END), 0) ongoing_interest,
            COALESCE(SUM(CASE WHEN l.is_renewal = 0 THEN l.amount END), 0) new_lending,
            COUNT(CASE WHEN l.is_renewal = 0 THEN 1 END) new_loans
        FROM loan l
        LEFT JOIN (SELECT loan_id, SUM(amount) paid FROM pay_loan GROUP BY loan_id) pl ON pl.loan_id = l.id
        WHERE l.status IN ('closed', 'ongoing') AND " . zs_member_filter('l', $cycle) . " AND " . $range(zs_date('l.created')), $p);

    // Fund-level rows carry their own cycle column.
    $cyc = $cycle ? ' AND x.cycle = :cycle' : '';
    $exp = zs_fetch($pdo, "SELECT COALESCE(SUM(x.amount), 0) total, COUNT(*) n
        FROM expenses x WHERE " . $range('DATE(x.created_at)') . $cyc, $p);

    $invCyc = $cycle ? ' AND oi.cycle = :cycle' : '';
    // Interest paid to us by investments (rows in investment_intrest).
    $ii = zs_fetch($pdo, "SELECT COALESCE(SUM(ii.amount), 0) total
        FROM investment_intrest ii JOIN other_investments oi ON oi.id = ii.inv_id
        WHERE " . $range(zs_date('ii.created')) . $invCyc, $p);

    // Gain / loss on closed investments: everything cashed out − what was put in,
    // dated by the last cash-out.
    $ig = zs_fetch($pdo, "SELECT COALESCE(SUM(g.cashout - g.amountout), 0) total FROM (
            SELECT oi.amountout, SUM(iu.amount) cashout, MAX(" . zs_date('iu.created') . ") last_out
            FROM other_investments oi JOIN investment_update iu ON iu.inv_id = oi.id
            WHERE oi.status = '1'$invCyc
            GROUP BY oi.id, oi.amountout
        ) g WHERE " . $range('g.last_out'), $p);

    $loanInterest = (float) $ln['closed_interest'] + (float) $ln['ongoing_interest'];
    $earned = $loanInterest + (float) $ii['total'] + (float) $ig['total'];

    return [
        'deposits' => (float) $dep['total'],
        'deposit_count' => (int) $dep['n'],
        'withdrawals_cash' => (float) $wd['cash'],
        'withdrawal_count' => (int) $wd['n'],
        'savings_to_loans' => (float) $wd['to_loans'],
        'withdraw_fees' => (float) $wd['fees'],
        'interest_credited' => (float) $fp['total'],
        'loan_interest' => round($loanInterest, 2),
        'new_lending' => (float) $ln['new_lending'],
        'new_loans' => (int) $ln['new_loans'],
        'investment_interest' => (float) $ii['total'],
        'investment_gains' => (float) $ig['total'],
        'interest_earned' => round($earned, 2),
        'expenses' => (float) $exp['total'],
    ];
}

/** Member savings (what the fund owes members) at the end of a given day. */
function zs_member_savings(PDO $pdo, ?string $cycle, string $asOf): float
{
    $t = zs_period($pdo, $cycle, null, $asOf);
    return $t['deposits'] - $t['withdrawals_cash'] - $t['savings_to_loans'] + $t['interest_credited'];
}

function zs_pct(float $part, float $whole): float
{
    return $whole > 0 ? round($part / $whole * 100, 2) : 0.0;
}

/**
 * All admin overview figures for a cycle ('october', 'april' or null for everything).
 */
function zillionStats(PDO $pdo, ?string $cycle = null, ?DateTimeInterface $today = null): array
{
    $cycle = zs_cycle($cycle);
    $today = $today ?: new DateTime('now', new DateTimeZone('Africa/Nairobi'));
    $todayStr = $today->format('Y-m-d');
    [$fyStart, $fyEnd] = zs_financial_year($cycle, $today);

    $all = zs_period($pdo, $cycle, null, $todayStr);
    $year = zs_period($pdo, $cycle, $fyStart, $todayStr);
    $p = $cycle ? ['cycle' => $cycle] : [];

    // Members
    $mf = $cycle ? ' AND withdraw_cycle = :cycle' : '';
    $members = zs_fetch($pdo, "SELECT COUNT(*) total,
            COUNT(CASE WHEN DATE(created_at) >= :from THEN 1 END) joined_year
        FROM users WHERE deleted_at IS NULL$mf", $p + ['from' => $fyStart]);
    $savers = zs_fetch($pdo, "SELECT COUNT(DISTINCT d.user_id) n FROM deposit d
        JOIN users u ON u.user_id = d.user_id AND u.deleted_at IS NULL
        WHERE " . zs_member_filter('d', $cycle), $p);

    // Loans still out
    $loans = zs_fetch($pdo, "SELECT COUNT(*) n,
            COALESCE(SUM(GREATEST(l.payback - COALESCE(pl.paid, 0), 0)), 0) balance,
            COALESCE(SUM(CASE WHEN l.payback > 0
                THEN GREATEST(l.amount - LEAST(COALESCE(pl.paid, 0), l.payback) * l.amount / l.payback, 0) END), 0) principal
        FROM loan l
        LEFT JOIN (SELECT loan_id, SUM(amount) paid FROM pay_loan GROUP BY loan_id) pl ON pl.loan_id = l.id
        WHERE l.status = 'ongoing' AND " . zs_member_filter('l', $cycle), $p);
    $pending = zs_fetch($pdo, "SELECT COUNT(*) n FROM loan l WHERE l.status = 'pending' AND " . zs_member_filter('l', $cycle), $p);

    // Money still in open investments: put in − principal already returned (capped).
    $invCyc = $cycle ? ' AND oi.cycle = :cycle' : '';
    $inv = zs_fetch($pdo, "SELECT COUNT(*) n, COALESCE(SUM(oi.amountout - LEAST(COALESCE(c.cashout, 0), oi.amountout)), 0) open_total
        FROM other_investments oi
        LEFT JOIN (SELECT inv_id, SUM(amount) cashout FROM investment_update GROUP BY inv_id) c ON c.inv_id = oi.id
        WHERE oi.status = '0'$invCyc", $p);

    $retained = zs_fetch($pdo, "SELECT COALESCE(SUM(amount), 0) total FROM interest_retained" . ($cycle ? ' WHERE cycle = :cycle' : ''), $p);

    $memberSavings = $all['deposits'] - $all['withdrawals_cash'] - $all['savings_to_loans'] + $all['interest_credited'];
    $interestAvailable = $all['interest_earned'] - $all['interest_credited'] - $all['expenses'];
    // Cash at hand: what the fund holds (member savings + interest available) minus
    // where that money currently sits (loan principal still out + open investments).
    $cashAtHand = $memberSavings + $interestAvailable - (float) $loans['principal'] - (float) $inv['open_total'];
    $savingsAtYearStart = zs_member_savings($pdo, $cycle, date('Y-m-d', strtotime("$fyStart -1 day")));

    // Interest history per financial year: what the fund earned and what it paid
    // members, as a % of member savings at the close of that year (before the payout).
    // For the year still running, the base is savings today.
    $history = [];
    $firstYear = 2024;
    for ($back = 0; ; $back++) {
        [$s, $e] = zs_financial_year($cycle, $today, $back);
        if ((int) substr($s, 0, 4) < $firstYear) {
            break;
        }
        $complete = $e < $todayStr;
        $end = $complete ? $e : $todayStr;
        $t = zs_period($pdo, $cycle, $s, $end);
        $closing = zs_member_savings($pdo, $cycle, $end);
        // The year's interest is credited just after it closes (first days of the next year).
        $paidOut = null;
        if ($complete) {
            $ns = date('Y-m-d', strtotime("$e +1 day"));
            $paidOut = zs_period($pdo, $cycle, $ns, date('Y-m-d', strtotime("$ns +30 days")))['interest_credited'];
        }
        $history[] = [
            'label' => substr($s, 0, 4) . '/' . substr($e, 2, 2),
            'from' => $s,
            'to' => $e,
            'complete' => $complete,
            'interest_earned' => $t['interest_earned'],
            'loan_interest' => $t['loan_interest'],
            'investment_income' => round($t['investment_interest'] + $t['investment_gains'], 2),
            'expenses' => $t['expenses'],
            'interest_paid_to_members' => $paidOut,
            'closing_savings' => round($closing, 2),
            'rate' => zs_pct($t['interest_earned'], $closing),
            'paid_rate' => $paidOut === null ? null : zs_pct($paidOut, $closing),
        ];
    }
    $history = array_reverse($history);

    $allTimeRate = zs_pct($all['interest_earned'], $all['deposits']);
    $current = end($history) ?: null;
    $lastComplete = null;
    foreach ($history as $h) {
        if ($h['complete']) {
            $lastComplete = $h;
        }
    }

    $parts = [
        ['key' => 'deposits_all', 'label' => 'All deposits ever', 'value' => $all['deposits'], 'how' => 'Sum of every deposit'],
        ['key' => 'withdrawals_cash', 'label' => 'Withdrawals paid out', 'value' => $all['withdrawals_cash'], 'how' => 'Approved withdrawals (pending excluded)'],
        ['key' => 'savings_to_loans', 'label' => 'Savings used to repay loans', 'value' => $all['savings_to_loans'], 'how' => 'Withdrawals from the savings account that paid off loans'],
        ['key' => 'interest_credited', 'label' => 'Interest credited to members', 'value' => $all['interest_credited'], 'how' => 'All interest payouts (fund_payout), after admin changes'],
        ['key' => 'member_savings', 'label' => 'Member savings (owed to members)', 'value' => round($memberSavings, 2), 'how' => 'Deposits − withdrawals − savings used for loans + interest credited'],
        ['key' => 'loan_interest', 'label' => 'Loan interest earned', 'value' => $all['loan_interest'], 'how' => 'Closed loans: payback − amount. Ongoing loans: interest share of what has been paid'],
        ['key' => 'investment_interest', 'label' => 'Investment interest received', 'value' => $all['investment_interest'], 'how' => 'Interest payments recorded on investments'],
        ['key' => 'investment_gains', 'label' => 'Gain / loss on closed investments', 'value' => $all['investment_gains'], 'how' => 'Cashed out − put in, for investments that are closed'],
        ['key' => 'interest_earned', 'label' => 'Total interest earned', 'value' => $all['interest_earned'], 'how' => 'Loan interest + investment interest + investment gains'],
        ['key' => 'expenses', 'label' => 'Expenses', 'value' => $all['expenses'], 'how' => 'All recorded expenses'],
        ['key' => 'interest_available', 'label' => 'Interest available', 'value' => round($interestAvailable, 2), 'how' => 'Interest earned − interest credited to members − expenses'],
        ['key' => 'interest_retained', 'label' => 'Of which retained at payouts', 'value' => (float) $retained['total'], 'how' => 'Interest withheld from members at payout (already inside interest available)'],
        ['key' => 'loan_balance', 'label' => 'Ongoing loans (balance due)', 'value' => round((float) $loans['balance'], 2), 'how' => 'Ongoing loans: payback − paid so far'],
        ['key' => 'loan_principal', 'label' => 'Ongoing loans (principal)', 'value' => round((float) $loans['principal'], 2), 'how' => 'Ongoing loans: amount lent − principal share of payments'],
        ['key' => 'invested', 'label' => 'Cash in open investments', 'value' => (float) $inv['open_total'], 'how' => 'Open investments: put in − principal already returned'],
        ['key' => 'cash_at_hand', 'label' => 'Cash at hand', 'value' => round($cashAtHand, 2), 'how' => 'Member savings + interest available − loan principal out − cash in open investments'],
    ];

    return [
        'cycle' => $cycle,
        'asOf' => $todayStr,
        'year' => ['from' => $fyStart, 'to' => $fyEnd, 'label' => substr($fyStart, 0, 4) . '/' . substr($fyEnd, 2, 2)],
        'members' => [
            'total' => (int) $members['total'],
            'savers' => (int) $savers['n'],
            'joined_year' => (int) $members['joined_year'],
        ],
        'allTime' => $all,
        'thisYear' => $year,
        'memberSavings' => round($memberSavings, 2),
        'savingsAtYearStart' => round($savingsAtYearStart, 2),
        'loans' => [
            'ongoing' => (int) $loans['n'],
            'pending' => (int) $pending['n'],
            'balance' => round((float) $loans['balance'], 2),
            'principal' => round((float) $loans['principal'], 2),
        ],
        'invested' => ['open' => (int) $inv['n'], 'total' => (float) $inv['open_total']],
        'interestAvailable' => round($interestAvailable, 2),
        'cashAtHand' => round($cashAtHand, 2),
        'interestRetained' => (float) $retained['total'],
        'interestRate' => [
            'allTime' => $allTimeRate,                        // interest earned ÷ all deposits ever
            'thisYear' => $current ? $current['rate'] : 0.0,  // earned so far this year ÷ savings today
            'lastYear' => $lastComplete ? $lastComplete['rate'] : null,          // earned ÷ closing savings
            'lastYearPaid' => $lastComplete ? $lastComplete['paid_rate'] : null, // paid to members ÷ closing savings
            'lastYearLabel' => $lastComplete ? $lastComplete['label'] : null,
        ],
        'history' => $history,
        'parts' => $parts,
    ];
}
