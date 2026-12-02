import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Coins } from 'lucide-react';
import { Alert, DataTable, EmptyState, Skeleton, type Column } from '../ui';
import { cn, formatUGX, formatWhen } from '../../lib/format';
import { SERVER_URL } from '../../lib/user';

type Row = { id?: string | number; amount: number | string; created: string; transaction_type?: string };

export interface MemberProfile {
  user_id: number;
  userDetails: {
    user_id?: number | string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone_number?: string;
    profile_picture?: string;
  };
  total_deposit: number | string;
  total_withdraw: number | string;
  total_balance: number | string;
  total_intrest: number | string;
  total_loan: number | string;
  loan_balance: number | string;
  rank?: { currentUser?: { rank: string } | null } | null;
  interest_by_year?: { year: number | null; amount: number; payouts: number }[];
  interest_payouts?: { amount: number; created: string; year: number | null }[];
  transactions?: Row[];
  loans_paid?: Row[];
}

type Match = { user_id: number | string; first_name: string; last_name: string; phone_number: string; email: string };

type LookupResult =
  | { kind: 'found'; profile: MemberProfile }
  | { kind: 'multiple'; matches: Match[] }
  | { kind: 'error'; message: string };

/** Look a member up by email / phone / name (`query`) or directly by `user_id`. */
export async function lookupMember(payload: { query?: string; user_id?: number | string }): Promise<LookupResult> {
  try {
    const { data } = await axios.post(`${SERVER_URL}/search.php`, payload);
    if (data?.status === 'success' && data.data?.userDetails) return { kind: 'found', profile: data.data };
    if (data?.status === 'multiple') return { kind: 'multiple', matches: data.matches ?? [] };
    return { kind: 'error', message: data?.message || 'Member not found.' };
  } catch (err) {
    const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
    return { kind: 'error', message: message || 'Could not reach the server. Please try again.' };
  }
}

type Payout = NonNullable<MemberProfile['interest_payouts']>[number];

const payoutColumns: Column<Payout>[] = [
  { key: 'date', header: 'Credited on', primary: true, render: (p) => <span className="font-medium text-slate-900">{formatWhen(p.created)}</span> },
  { key: 'amount', header: 'Interest', align: 'right', render: (p) => <span className="font-semibold tabular-nums text-accent-700">{formatUGX(p.amount)}</span> },
];

/** Interest credited to a member, one year at a time (pick 2026, 2025, … or All years). */
export const InterestByYear: React.FC<{ profile: MemberProfile }> = ({ profile }) => {
  const years = profile.interest_by_year ?? [];
  const payouts = profile.interest_payouts ?? [];
  const [year, setYear] = useState<number | null | 'all'>(years[0]?.year ?? 'all');

  const total = years.reduce((s, y) => s + Number(y.amount || 0), 0);
  const picked = year === 'all' ? null : years.find((y) => y.year === year);
  const rows = year === 'all' ? payouts : payouts.filter((p) => p.year === year);

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-3 flex items-center gap-2">
        <Coins className="h-4 w-4 text-accent-600" />
        <h4 className="text-sm font-semibold text-slate-900">Interest by year</h4>
      </div>
      {years.length === 0 ? (
        <p className="text-sm text-slate-500">No interest has been credited to this member yet.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {[...years.map((y) => y.year), 'all' as const].map((y) => (
              <button
                key={String(y)}
                type="button"
                onClick={() => setYear(y)}
                aria-pressed={year === y}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition',
                  year === y ? 'bg-accent-600 text-white ring-accent-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50',
                )}
              >
                {y === 'all' ? 'All years' : y === null ? 'Undated' : y}
              </button>
            ))}
          </div>
          <div className="mb-4 rounded-xl bg-accent-50 p-4 ring-1 ring-inset ring-accent-600/20">
            <p className="text-xs font-medium text-slate-500">
              {year === 'all' ? 'All interest credited' : `Interest credited in ${year === null ? 'undated payouts' : year}`}
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-accent-700">{formatUGX(picked ? picked.amount : total)}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {rows.length} payout{rows.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
            <DataTable columns={payoutColumns} rows={rows} empty={<EmptyState title="No payouts" />} />
          </div>
        </>
      )}
    </div>
  );
};

/** The six headline numbers for a member. */
export const MemberStats: React.FC<{ profile: MemberProfile }> = ({ profile }) => {
  const stats = [
    { label: 'Total balance', value: formatUGX(profile.total_balance) },
    { label: 'Total deposits', value: formatUGX(profile.total_deposit) },
    { label: 'Withdrawals', value: formatUGX(profile.total_withdraw) },
    { label: 'Interest', value: formatUGX(profile.total_intrest) },
    { label: 'Current loan', value: formatUGX(profile.total_loan) },
    { label: 'Loan balance', value: formatUGX(profile.loan_balance) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {stats.map((s) => (
        <div key={s.label} className="rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">{s.label}</p>
          <p className="mt-1 truncate font-display text-base font-bold text-slate-900">{s.value}</p>
        </div>
      ))}
    </div>
  );
};

/** Loads a member's numbers by user_id (used on the member page). */
export const MemberSummary: React.FC<{ userId: number | string }> = ({ userId }) => {
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setProfile(null);
    setError('');
    lookupMember({ user_id: userId }).then((r) => {
      if (!live) return;
      if (r.kind === 'found') setProfile(r.profile);
      else setError(r.kind === 'error' ? r.message : 'Member not found.');
    });
    return () => {
      live = false;
    };
  }, [userId]);

  if (error) return <Alert tone="error">{error}</Alert>;
  if (!profile) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[74px] rounded-xl" />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <MemberStats profile={profile} />
      <InterestByYear profile={profile} />
    </div>
  );
};
