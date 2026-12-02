import {
    PiggyBank,
    Wallet,
    Percent,
    HandCoins,
    ArrowDownToLine,
    ChevronRight,
    type LucideIcon,
} from 'lucide-react';
import { cn, formatNumber, toNumber } from '../../lib/format';
import type { MemberLoan } from '../../types';

export type StatKey = 'deposits' | 'savings' | 'interest' | 'loans' | 'withdrawals';

interface MemberStatsProps {
    deposits: number;
    savings: number;
    interest: number;
    loans: MemberLoan[];
    withdrawals: number;
    active: StatKey | null;
    onSelect: (key: StatKey) => void;
    loading?: boolean;
}

interface CardDef {
    key: StatKey;
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    tone: string;
}

const StatCard = ({
    def,
    active,
    onClick,
    loading,
}: {
    def: CardDef;
    active: boolean;
    onClick: () => void;
    loading?: boolean;
}) => {
    const Icon = def.icon;
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'group relative flex w-full flex-col gap-1 rounded-2xl border p-4 text-left transition',
                'focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20',
                active
                    ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm',
            )}
        >
            <div className="flex items-center justify-between">
                <span className={cn('rounded-lg p-2', def.tone)}>
                    <Icon className="h-4 w-4" />
                </span>
                <ChevronRight
                    className={cn(
                        'h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500',
                        active && 'text-brand-500',
                    )}
                />
            </div>
            <span className="mt-2 text-xs font-medium text-slate-500">{def.label}</span>
            {loading ? (
                <span className="mt-0.5 block h-6 w-24 animate-pulse rounded bg-slate-100" />
            ) : (
                <span className="text-lg font-bold tabular-nums text-slate-900">{def.value}</span>
            )}
            <span className="text-[11px] text-slate-400">{def.hint}</span>
        </button>
    );
};

export function MemberStats({ deposits, savings, interest, loans, withdrawals, active, onSelect, loading }: MemberStatsProps) {
    const outstanding = loans.reduce((s, l) => s + Math.max(0, toNumber(l.balance)), 0);
    const openLoans = loans.filter((l) => toNumber(l.balance) > 0).length;

    const cards: CardDef[] = [
        {
            key: 'deposits',
            label: 'Total deposits',
            value: `UGX ${formatNumber(deposits)}`,
            hint: 'All money put in',
            icon: PiggyBank,
            tone: 'bg-emerald-50 text-emerald-600',
        },
        {
            key: 'savings',
            label: 'Savings',
            value: `UGX ${formatNumber(savings)}`,
            hint: 'Current balance',
            icon: Wallet,
            tone: 'bg-brand-50 text-brand-600',
        },
        {
            key: 'interest',
            label: 'Interest',
            value: `UGX ${formatNumber(interest)}`,
            hint: 'Earned from loans',
            icon: Percent,
            tone: 'bg-violet-50 text-violet-600',
        },
        {
            key: 'loans',
            label: 'Loans',
            value: `UGX ${formatNumber(outstanding)}`,
            hint: openLoans ? `${openLoans} open` : 'None open',
            icon: HandCoins,
            tone: 'bg-amber-50 text-amber-600',
        },
        {
            key: 'withdrawals',
            label: 'Withdrawn',
            value: `UGX ${formatNumber(withdrawals)}`,
            hint: 'Total taken out',
            icon: ArrowDownToLine,
            tone: 'bg-sky-50 text-sky-600',
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {cards.map((def) => (
                <StatCard key={def.key} def={def} active={active === def.key} onClick={() => onSelect(def.key)} loading={loading} />
            ))}
        </div>
    );
}