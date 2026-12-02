import { useMemo, useState } from 'react';
import { DataTable, EmptyState, type Column } from '../ui';
import { cn, formatNumber, parseServerDate, toNumber } from '../../lib/format';

/* ------------------------------------------------------------------ types */

interface TxLike {
    created: string;
    amount: number | string;
    transaction_type?: string;
}

interface Bucket {
    key: string;
    label: string;
    count: number;
    total: number;
}

/* ------------------------------------------------------------------ helpers */

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

const parse = (v: string) => parseServerDate(v)?.date ?? null;
const yearKey = (d: Date) => `${d.getFullYear()}`;
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Build buckets (year or month) with counts + totals, newest first. */
function bucketBy<T extends TxLike>(
    rows: T[],
    grain: 'year' | 'month',
    filter?: { year?: string | null },
): Bucket[] {
    const map = new Map<string, Bucket>();
    for (const row of rows) {
        const d = parse(row.created);
        if (!d) continue;
        if (filter?.year && String(d.getFullYear()) !== filter.year) continue;

        const key = grain === 'year' ? yearKey(d) : monthKey(d);
        const label =
            grain === 'year'
                ? key
                : `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;

        let b = map.get(key);
        if (!b) {
            b = { key, label, count: 0, total: 0 };
            map.set(key, b);
        }
        b.count += 1;
        b.total += toNumber(row.amount);
    }
    return [...map.values()].sort((a, b) => (a.key < b.key ? 1 : -1));
}

/* ------------------------------------------------------------------ chip */

function Chip({
    label,
    active,
    onClick,
}: {
    label: string;
    active?: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition',
                active
                    ? 'bg-slate-900 text-white ring-slate-900'
                    : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
            )}
        >
            {label}
        </button>
    );
}

/* ------------------------------------------------------------------ main */

export interface GroupedTransactionsProps<T extends TxLike> {
    rows: T[];
    columns: Column<T>[];
    loading?: boolean;
    /** Noun used in counts, e.g. "deposit", "withdrawal". */
    unit?: string;
    emptyTitle?: string;
}

/**
 * Opens with the full table visible. Year/month/day are quick filters above
 * the table; totals track whatever is currently filtered.
 */
export function GroupedTransactions<T extends TxLike>({
    rows,
    columns,
    loading,
    unit = 'transaction',
    emptyTitle = 'No transactions yet',
}: GroupedTransactionsProps<T>) {
    const [year, setYear] = useState<string | null>(null);
    const [month, setMonth] = useState<string | null>(null); // format YYYY-MM

    const years = useMemo(() => bucketBy(rows, 'year'), [rows]);
    const months = useMemo(() => (year ? bucketBy(rows, 'month', { year }) : []), [rows, year]);

    const visible = useMemo(() => {
        return rows
            .filter((r) => {
                const d = parse(r.created);
                if (!d) return false;
                if (year && String(d.getFullYear()) !== year) return false;
                if (month && monthKey(d) !== month) return false;
                return true;
            })
            .sort((a, b) => {
                const ta = parseServerDate(a.created)?.date.getTime() ?? 0;
                const tb = parseServerDate(b.created)?.date.getTime() ?? 0;
                return tb - ta;
            });
    }, [rows, year, month]);

    const total = useMemo(() => visible.reduce((s, r) => s + toNumber(r.amount), 0), [visible]);

    const reset = () => {
        setYear(null);
        setMonth(null);
    };

    if (loading) {
        return (
            <div className="space-y-2">
                <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            </div>
        );
    }

    if (!rows.length) {
        return <EmptyState title={emptyTitle} />;
    }

    const activeMonthLabel = month
        ? `${MONTHS_LONG[parseInt(month.slice(5), 10) - 1]} ${month.slice(0, 4)}`
        : null;

    return (
        <div className="space-y-4">
            {/* Summary — always visible, always reflects the current filter */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-xs text-slate-500">
                        {visible.length} {unit}
                        {visible.length === 1 ? '' : 's'}
                        {year ? ` in ${year}` : ' in total'}
                        {activeMonthLabel ? ` · ${activeMonthLabel}` : ''}
                    </p>
                    <p className="text-lg font-bold tabular-nums text-slate-900">UGX {formatNumber(total)}</p>
                </div>
            </div>

            {/* Year chips */}
            <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Year</p>
                <div className="flex flex-wrap gap-1.5">
                    <Chip label={`All (${rows.length})`} active={!year} onClick={reset} />
                    {years.map((y) => (
                        <Chip
                            key={y.key}
                            label={`${y.label} (${y.count})`}
                            active={year === y.key}
                            onClick={() => {
                                setYear(y.key);
                                setMonth(null);
                            }}
                        />
                    ))}
                </div>
            </div>

            {/* Month chips — only when a year is selected */}
            {year && months.length > 0 && (
                <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                        Month in {year}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        <Chip label="All months" active={!month} onClick={() => setMonth(null)} />
                        {months.map((m) => (
                            <Chip
                                key={m.key}
                                label={`${m.label} (${m.count})`}
                                active={month === m.key}
                                onClick={() => setMonth(m.key)}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* The table — always shown */}
            <div className="rounded-xl border border-slate-200">
                <DataTable
                    columns={columns}
                    rows={visible}
                    loading={false}
                    empty={<EmptyState title="No transactions for this filter" />}
                />
            </div>
        </div>
    );
}

export default GroupedTransactions;