import { useNavigate } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, ChevronRight, PiggyBank } from 'lucide-react';
import { Card, Skeleton } from '../ui';
import { cn, formatNumber, formatUGX } from '../../lib/format';
import type { AdminStats } from '../../types';

/**
 * The three totals admins look for first: what members hold now, everything ever saved,
 * and everything ever withdrawn. Each one opens the transactions behind it.
 */
export default function TotalsStrip({ stats, loading, className }: { stats?: AdminStats | null; loading?: boolean; className?: string }) {
  const navigate = useNavigate();

  if (loading || !stats) {
    return <Skeleton className={cn('h-24 rounded-2xl', className)} />;
  }

  const items = [
    {
      label: 'Total member savings',
      value: stats.memberSavings,
      note: 'Owed to members today',
      icon: <PiggyBank className="h-4 w-4" />,
      tone: 'text-brand-700 bg-brand-50',
      to: '/admin/transactions?tab=savings',
    },
    {
      label: 'All-time savings',
      value: stats.allTime.deposits,
      note: `${formatNumber(stats.allTime.deposit_count)} deposits`,
      icon: <ArrowDownToLine className="h-4 w-4" />,
      tone: 'text-emerald-700 bg-emerald-50',
      to: '/admin/transactions?tab=savings',
    },
    {
      label: 'All-time withdrawals',
      value: stats.allTime.withdrawals_cash,
      note: `${formatNumber(stats.allTime.withdrawal_count)} withdrawals`,
      icon: <ArrowUpFromLine className="h-4 w-4" />,
      tone: 'text-rose-700 bg-rose-50',
      to: '/admin/transactions?tab=withdrawals',
    },
  ];

  return (
    <Card className={cn('grid divide-y divide-slate-100 overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-y-0', className)}>
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          onClick={() => navigate(it.to)}
          className="group flex items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-50 active:bg-slate-100"
        >
          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', it.tone)}>{it.icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-slate-500">{it.label}</span>
            <span className="block font-display text-xl font-bold tracking-tight text-slate-900 tabular-nums">{formatUGX(it.value)}</span>
            <span className="block text-xs text-slate-400">{it.note}</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
        </button>
      ))}
    </Card>
  );
}
