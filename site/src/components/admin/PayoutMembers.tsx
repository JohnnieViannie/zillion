import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Alert, Avatar, Badge, Button, Input, Skeleton } from '../ui';
import { cn, formatUGX, toNumber } from '../../lib/format';
import { emptyFilters, filterReasons, isExcluded, type ExclusionFilters, type Overrides } from '../../lib/payoutFilters';
import type { PayoutCandidate } from '../../types';

function FilterRow({
  checked,
  onToggle,
  label,
  children,
}: {
  checked: boolean;
  onToggle: (v: boolean) => void;
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn('rounded-xl border px-4 py-3 transition', checked ? 'border-brand-300 bg-brand-50/40' : 'border-slate-200')}>
      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-800">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onToggle(e.target.checked)}
          className="form-checkbox h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        {label}
      </label>
      {checked && children && <div className="mt-3 pl-7">{children}</div>}
    </div>
  );
}

interface Props {
  members: PayoutCandidate[];
  loading: boolean;
  error: string;
  filters: ExclusionFilters;
  onFiltersChange: (f: ExclusionFilters) => void;
  overrides: Overrides;
  onOverridesChange: (o: Overrides) => void;
  amount: number;
}

export default function PayoutMembers({ members, loading, error, filters, onFiltersChange, overrides, onOverridesChange, amount }: Props) {
  const [query, setQuery] = useState('');
  const [show, setShow] = useState<'all' | 'excluded'>('all');

  const set = (patch: Partial<ExclusionFilters>) => onFiltersChange({ ...filters, ...patch });

  const excludedCount = members.filter((m) => isExcluded(m, filters, overrides)).length;
  const includedCount = members.length - excludedCount;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (show === 'excluded' && !isExcluded(m, filters, overrides)) return false;
      if (!q) return true;
      return `${m.first_name} ${m.last_name} ${m.phone_number}`.toLowerCase().includes(q);
    });
  }, [members, query, show, filters, overrides]);

  const toggle = (m: PayoutCandidate) => {
    const id = String(m.user_id);
    const nowExcluded = isExcluded(m, filters, overrides);
    const byFilter = filterReasons(m, filters).length > 0;
    const next = { ...overrides };
    const wanted = nowExcluded ? 'include' : 'exclude';
    if ((wanted === 'exclude') === byFilter) delete next[id];
    else next[id] = wanted;
    onOverridesChange(next);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && <Alert tone="error">{error}</Alert>}

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-900">Exclude members who…</p>
        <div className="space-y-2">
          <FilterRow checked={filters.unpaidLoan} onToggle={(v) => set({ unpaidLoan: v })} label="Have an unpaid loan">
            <Input
              label="Only if the balance is at least"
              type="number"
              prefix="UGX"
              min={0}
              value={filters.minLoanBalance}
              onChange={(e) => set({ minLoanBalance: e.target.value })}
              placeholder="Any amount"
            />
          </FilterRow>
          <FilterRow checked={filters.lowDeposits} onToggle={(v) => set({ lowDeposits: v })} label="Have deposited less than a set amount">
            <Input
              label="Total deposits below"
              type="number"
              prefix="UGX"
              min={0}
              value={filters.depositsBelow}
              onChange={(e) => set({ depositsBelow: e.target.value })}
              placeholder="e.g. 100000"
            />
          </FilterRow>
          <FilterRow checked={filters.newDepositors} onToggle={(v) => set({ newDepositors: v })} label="Are new (first deposit is recent)">
            <Input
              label="First deposit on or after"
              type="date"
              value={filters.firstDepositAfter}
              onChange={(e) => set({ firstDepositAfter: e.target.value })}
            />
          </FilterRow>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-accent-50 px-4 py-3">
          <p className="text-xs font-medium text-accent-700">Getting interest</p>
          <p className="font-display text-xl font-bold text-accent-800 tabular-nums">{includedCount}</p>
        </div>
        <div className="rounded-xl bg-amber-50 px-4 py-3">
          <p className="text-xs font-medium text-amber-700">Excluded</p>
          <p className="font-display text-xl font-bold text-amber-800 tabular-nums">{excludedCount}</p>
        </div>
      </div>
      {excludedCount > 0 && (
        <p className="text-xs text-slate-500">
          Excluded members' share of the {formatUGX(amount)} is split among the {includedCount} members getting interest.
        </p>
      )}

      <div className="rounded-xl border border-slate-200">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search members"
              className="form-input h-9 w-full rounded-lg border-slate-300 pl-9 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
            />
          </div>
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
            {(['all', 'excluded'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setShow(s)}
                className={cn('rounded-md px-3 py-1.5 font-medium', show === s ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}
              >
                {s === 'all' ? 'All' : 'Excluded only'}
              </button>
            ))}
          </div>
          {(Object.keys(overrides).length > 0 || excludedCount > 0) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onOverridesChange({});
                onFiltersChange(emptyFilters);
              }}
            >
              Include everyone
            </Button>
          )}
        </div>
        <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
          {visible.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No members match.</li>}
          {visible.map((m) => {
            const excluded = isExcluded(m, filters, overrides);
            const reasons = filterReasons(m, filters);
            const manual = overrides[String(m.user_id)];
            const name = `${m.first_name} ${m.last_name}`.trim();
            return (
              <li key={m.user_id}>
                <label className={cn('flex cursor-pointer items-center gap-3 px-4 py-2.5', excluded && 'bg-amber-50/40')}>
                  <input
                    type="checkbox"
                    checked={!excluded}
                    onChange={() => toggle(m)}
                    aria-label={`${excluded ? 'Include' : 'Exclude'} ${name}`}
                    className="form-checkbox h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500"
                  />
                  <Avatar path={m.profile_picture} name={name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className={cn('truncate text-sm font-medium', excluded ? 'text-slate-500' : 'text-slate-900')}>{name}</p>
                    <p className="truncate text-xs text-slate-500">
                      Savings {formatUGX(m.savings)}
                      {toNumber(m.loan_balance) > 0 && ` · Loan ${formatUGX(m.loan_balance)}`}
                    </p>
                  </div>
                  <div className="hidden shrink-0 flex-wrap justify-end gap-1 sm:flex">
                    {manual === 'exclude' && <Badge tone="amber">Excluded by you</Badge>}
                    {manual === 'include' && reasons.length > 0 && <Badge tone="accent">Kept by you</Badge>}
                    {!manual && reasons.map((r) => <Badge key={r} tone="amber">{r}</Badge>)}
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
