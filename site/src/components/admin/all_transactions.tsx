import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Search } from 'lucide-react';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Badge, Button, Card, CardFooter, DataTable, EmptyState, type Column, type Tone } from '../ui';
import PersonCell from './PersonCell';
import { channelLabel, cn, toNumber, formatNumber, formatUGX, formatWhen } from '../../lib/format';
import { SERVER_URL } from '../../lib/user';
import { cycleLabel } from '../../lib/withdrawSchedule';
import type { DepositRow, WithdrawalRow, WithdrawCycle } from '../../types';

interface Transaction {
  id: string;
  user_id: string;
  transaction_id?: string;
  transaction_type: string;
  type?: string;
  amount: string | number;
  balance?: string;
  created: string;
  status: string | null;
  message: string | null;
  customer_reference: string | null;
  internal_reference: string | null;
  msisdn: string | null;
  currency: string | null;
  provider: string | null;
  charge: string;
  processed: string;
  first_name: string;
  last_name: string;
  user_phone: string;
  user_name: string;
}

const typeMapping: Record<string, { label: string; tone: Tone }> = {
  deposit: { label: 'Deposit', tone: 'accent' },
  deposit_user: { label: 'Deposit', tone: 'accent' },
  withdrawal: { label: 'Withdrawal', tone: 'rose' },
  withdraw: { label: 'Withdrawal', tone: 'rose' },
  loan: { label: 'Loan', tone: 'sky' },
  loan_user: { label: 'Loan payment', tone: 'brand' },
  'loan payment': { label: 'Loan payment', tone: 'brand' },
  investment: { label: 'Investment', tone: 'amber' },
  admin_withdrawal: { label: 'Admin withdrawal', tone: 'rose' },
  admin_withdrawal_offline: { label: 'Admin withdrawal (offline)', tone: 'rose' },
};

const statusMapping: Record<string, { label: string; tone: Tone }> = {
  success: { label: 'Success', tone: 'accent' },
  failed: { label: 'Failed', tone: 'rose' },
  pending: { label: 'Pending', tone: 'amber' },
};

const PAGE = 15;

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="form-input block h-10 w-full rounded-xl border-slate-300 pl-10 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      />
    </div>
  );
}

const withdrawStatusTone = (status: string): Tone => {
  const s = status.toLowerCase();
  if (s === 'completed' || s === 'success' || s === 'approved') return 'accent';
  if (s === 'failed' || s === 'rejected') return 'rose';
  return 'amber';
};

function WithdrawalsList() {
  const [rows, setRows] = useState<WithdrawalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [cycle, setCycle] = useState<'all' | WithdrawCycle>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE);

  useEffect(() => {
    axios
      .get(`${SERVER_URL}/withdrawals_list.php`)
      .then(({ data }) => {
        if (data.status === 'success') setRows(data.withdrawals ?? []);
        else setError(data.message || 'Could not load withdrawals.');
      })
      .catch(() => setError('Network error. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((w) => {
      if (cycle !== 'all' && (w.withdraw_cycle ?? 'october') !== cycle) return false;
      if (!q) return true;
      return [`${w.first_name ?? ''} ${w.last_name ?? ''}`, w.phone_number, w.mm, w.status, w.created].some((v) =>
        String(v ?? '').toLowerCase().includes(q),
      );
    });
  }, [rows, query, cycle]);

  const total = filtered.reduce((sum, w) => sum + toNumber(w.amount), 0);
  const visible = filtered.slice(0, visibleCount);

  const columns: Column<WithdrawalRow>[] = [
    {
      key: 'member',
      header: 'Member',
      primary: true,
      render: (w) => <PersonCell firstName={w.first_name} lastName={w.last_name} picture={w.profile_picture} subtitle={w.phone_number} />,
    },
    { key: 'cycle', header: 'Cycle', render: (w) => <Badge tone={w.withdraw_cycle === 'april' ? 'sky' : 'amber'}>{cycleLabel(w.withdraw_cycle)}</Badge> },
    { key: 'date', header: 'Date', render: (w) => <span className="text-slate-500">{formatWhen(w.created)}</span> },
    { key: 'to', header: 'Sent to', render: (w) => <span className="text-slate-500">{w.mm || '—'}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (w) => (
        <Badge tone={withdrawStatusTone(w.status || 'pending')} dot>
          <span className="capitalize">{w.status || 'pending'}</span>
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (w) => <span className="font-semibold tabular-nums text-slate-900">{formatUGX(w.amount)}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}

      <Card className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <p className="text-sm text-slate-500">Withdrawals shown</p>
          <p className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 tabular-nums">{filtered.length}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-slate-500">Total withdrawn</p>
          <p className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 tabular-nums">{formatUGX(total)}</p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v);
              setVisibleCount(PAGE);
            }}
            placeholder="Filter by name, phone, status…"
          />
          <CycleChips
            value={cycle}
            onChange={(c) => {
              setCycle(c);
              setVisibleCount(PAGE);
            }}
          />
        </div>
        <DataTable
          columns={columns}
          rows={visible}
          rowKey={(w) => w.id}
          loading={loading}
          empty={
            <EmptyState
              icon={<ArrowUpFromLine className="h-6 w-6" />}
              title={query || cycle !== 'all' ? 'No matching withdrawals' : 'No withdrawals yet'}
              description="Member withdrawals appear here as they are made."
            />
          }
        />
        <CardFooter>
          <span className="text-sm text-slate-500">
            Showing {visible.length} of {filtered.length}
          </span>
          {visible.length < filtered.length && (
            <Button variant="outline" size="sm" onClick={() => setVisibleCount((c) => c + PAGE)}>
              Load more
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

function CycleChips({ value, onChange }: { value: 'all' | WithdrawCycle; onChange: (c: 'all' | WithdrawCycle) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1 text-sm">
      {(['all', 'april', 'october'] as const).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            'rounded-lg px-3 py-1.5 font-medium transition',
            value === c ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
          )}
        >
          {c === 'all' ? 'All cycles' : cycleLabel(c)}
        </button>
      ))}
    </div>
  );
}

/** Every savings deposit across all members (opened from the Member savings card). */
function DepositsList() {
  const [rows, setRows] = useState<DepositRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [cycle, setCycle] = useState<'all' | WithdrawCycle>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE);

  useEffect(() => {
    axios
      .get(`${SERVER_URL}/deposits_list.php`)
      .then(({ data }) => {
        if (data.status === 'success') setRows(data.deposits ?? []);
        else setError(data.message || 'Could not load savings.');
      })
      .catch(() => setError('Network error. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((d) => {
      if (cycle !== 'all' && (d.withdraw_cycle ?? 'october') !== cycle) return false;
      if (!q) return true;
      return [`${d.first_name ?? ''} ${d.last_name ?? ''}`, d.phone_number, d.created].some((v) =>
        String(v ?? '').toLowerCase().includes(q),
      );
    });
  }, [rows, query, cycle]);

  const total = filtered.reduce((sum, d) => sum + toNumber(d.amount), 0);
  const visible = filtered.slice(0, visibleCount);

  const columns: Column<DepositRow>[] = [
    {
      key: 'member',
      header: 'Member',
      primary: true,
      render: (d) => <PersonCell firstName={d.first_name} lastName={d.last_name} picture={d.profile_picture} subtitle={d.phone_number} />,
    },
    { key: 'cycle', header: 'Cycle', render: (d) => <Badge tone={d.withdraw_cycle === 'april' ? 'sky' : 'amber'}>{cycleLabel(d.withdraw_cycle)}</Badge> },
    { key: 'via', header: 'Via', render: (d) => <span className="text-slate-600">{channelLabel(d.channel) ?? '—'}</span> },
    { key: 'date', header: 'Date', render: (d) => <span className="text-slate-500">{formatWhen(d.created)}</span> },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (d) => <span className="font-semibold tabular-nums text-emerald-700">+ {formatUGX(d.amount)}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}

      <Card className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <p className="text-sm text-slate-500">Deposits shown</p>
          <p className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 tabular-nums">{formatNumber(filtered.length)}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-slate-500">Total saved</p>
          <p className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 tabular-nums">{formatUGX(total)}</p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v);
              setVisibleCount(PAGE);
            }}
            placeholder="Filter by name, phone, date…"
          />
          <CycleChips
            value={cycle}
            onChange={(c) => {
              setCycle(c);
              setVisibleCount(PAGE);
            }}
          />
        </div>
        <DataTable
          columns={columns}
          rows={visible}
          rowKey={(d) => d.id}
          loading={loading}
          empty={
            <EmptyState
              icon={<ArrowDownToLine className="h-6 w-6" />}
              title={query || cycle !== 'all' ? 'No matching savings' : 'No savings yet'}
              description="Member deposits appear here as they are made."
            />
          }
        />
        <CardFooter>
          <span className="text-sm text-slate-500">
            Showing {visible.length} of {filtered.length}
          </span>
          {visible.length < filtered.length && (
            <Button variant="outline" size="sm" onClick={() => setVisibleCount((c) => c + PAGE)}>
              Load more
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

const TABS = [
  ['savings', 'Savings'],
  ['withdrawals', 'Withdrawals'],
  ['mobile-money', 'Mobile money'],
] as const;
type Tab = (typeof TABS)[number][0];

const TransactionList: React.FC = () => {
  // The tab lives in the URL (?tab=savings) so overview cards can link straight to it and Back works.
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: Tab = TABS.some(([id]) => id === requested) ? (requested as Tab) : 'mobile-money';
  const setTab = (id: Tab) => setParams({ tab: id }, { replace: true });

  return (
    <>
      <PageHeader title="All transactions" description="Savings, withdrawals and mobile money activity across the platform." />
      <div className="mb-4 inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1 text-sm">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'rounded-lg px-4 py-1.5 font-medium transition',
              tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'savings' ? <DepositsList /> : tab === 'withdrawals' ? <WithdrawalsList /> : <MobileMoneyList />}
    </>
  );
};

function MobileMoneyList() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const fetchTransactions = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get('https://zillioncapital.app/server/all_transactions.php');
        if (response.data && response.data.status === 'success' && Array.isArray(response.data.transactions)) {
          const sortedTransactions = response.data.transactions.sort(
            (a: Transaction, b: Transaction) => Number(b.id) - Number(a.id),
          );
          setTransactions(sortedTransactions);
        } else {
          setError('No transactions available or invalid response format');
          setTransactions([]);
        }
      } catch (err) {
        console.error('Fetch error:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
        setTransactions([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter((t) =>
      [t.user_name, t.user_phone, t.transaction_type, t.status].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [transactions, query]);

  const visible = filtered.slice(0, visibleCount);

  const columns: Column<Transaction>[] = [
    {
      key: 'user',
      header: 'Member',
      primary: true,
      render: (t) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{t.user_name}</p>
          <p className="truncate text-xs text-slate-500">{t.user_phone}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (t) => {
        const m = typeMapping[t.transaction_type.toLowerCase()];
        return <Badge tone={m?.tone ?? 'slate'}>{m?.label ?? t.transaction_type}</Badge>;
      },
    },
    { key: 'date', header: 'Date', render: (t) => <span className="text-slate-500">{formatWhen(t.created)}</span> },
    { key: 'via', header: 'Via', render: (t) => <span className="text-slate-600">{channelLabel(t.provider) ?? '—'}</span> },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (t) => {
        const amount = toNumber(t.amount);
        return (
          <span className="font-semibold tabular-nums text-slate-900">
            {t.currency || 'UGX'} {Number.isNaN(amount) ? 'Invalid amount' : formatNumber(amount)}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => {
        const status = t.status?.toLowerCase() || 'unknown';
        const m = statusMapping[status];
        return (
          <Badge tone={m?.tone ?? 'slate'} dot>
            {m?.label ?? status}
          </Badge>
        );
      },
    },
  ];

  return (
    <>
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <SearchInput
            value={query}
            onChange={(v) => {
              setQuery(v);
              setVisibleCount(PAGE);
            }}
            placeholder="Filter by name, phone, type…"
          />
        </div>
        <DataTable
          columns={columns}
          rows={visible}
          rowKey={(t) => t.id}
          loading={loading}
          empty={
            <EmptyState
              icon={<ArrowLeftRight className="h-6 w-6" />}
              title={query ? 'No matching transactions' : 'No transactions yet'}
              description={query ? 'Try a different search term.' : 'Transactions will appear here as members save and borrow.'}
            />
          }
        />
        <CardFooter>
          <span className="text-sm text-slate-500">
            Showing {visible.length} of {filtered.length}
          </span>
          {visible.length < filtered.length && (
            <Button variant="outline" size="sm" onClick={() => setVisibleCount((c) => c + PAGE)}>
              Load more
            </Button>
          )}
        </CardFooter>
      </Card>
    </>
  );
}

export default TransactionList;
