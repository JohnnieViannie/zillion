import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import TotalsStrip from './TotalsStrip';
import { MemberSummary } from './search';
import PersonCell from './PersonCell';
import { PageHeader } from '../layout/DashboardLayout';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardFooter,
  DataTable,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  type Column,
  type Tone,
} from '../ui';
import { channelLabel, cn, formatNumber, formatUGX, formatWhen, parseServerDate, toNumber } from '../../lib/format';
import { SERVER_URL, getStoredUser } from '../../lib/user';
import { GroupedTransactions } from './GroupedTransactions';
import { cycleLabel, cycleTone } from '../../lib/withdrawSchedule';
import type { AdminStats, AdminUser, MemberLoan, WithdrawCycle } from '../../types';
import { SlideOver } from '../ui/SlideOver';
import { MemberStats, type StatKey } from './MemberStats';

type User = AdminUser;

interface Transaction {
  created: string;
  amount: number;
  transaction_type: string;
  channel?: string | null;
}

interface LoanPaymentRow {
  id?: number | string;
  loan_id: number | string;
  created: string;
  amount: number | string;
}

interface WithdrawRow {
  id?: number | string;
  created: string;
  amount: number | string;
  status?: string;
  method?: string;
}

const loanStatusTone = (l: MemberLoan): Tone => {
  if (l.status === 'closed' || toNumber(l.balance) <= 0) return 'accent';
  if (l.status === 'pending') return 'sky';
  if (l.status === 'rejected') return 'slate';
  return 'amber';
};

export const CycleBadge = ({ cycle }: { cycle?: string | null }) => (
  <Badge tone={cycleTone(cycle)}>{cycleLabel(cycle)}</Badge>
);

const fullName = (u: { first_name?: string; last_name?: string }) =>
  `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();

/* ------------------------------------------------------------------ dates */

const dateParts = (v: string) => {
  const p = parseServerDate(v);
  if (!p) return { date: v || '—', time: '' };
  return {
    date: p.date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }),
    time: p.hasTime
      ? p.date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      : '',
  };
};

const toTime = (v: string) => parseServerDate(v)?.date.getTime() ?? 0;

/* ------------------------------------------------------------------ search */

const phoneLocal = (v?: string | null) => {
  const d = String(v ?? '').replace(/\D+/g, '');
  if (d.startsWith('256')) return d.slice(3);
  if (d.startsWith('0')) return d.slice(1);
  return d;
};

function filterMembers(users: User[], rawQuery: string): User[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return users;

  const digits = q.replace(/[\s+\-()]/g, '');
  if (/^\d{3,}$/.test(digits)) {
    const local = phoneLocal(digits);
    return users.filter((u) =>
      [u.phone_number, ...(u.members ?? []).map((m) => m.phone)].some((p) => phoneLocal(p).includes(local)),
    );
  }

  const words = q.split(/\s+/);
  const scored: { u: User; score: number }[] = [];
  for (const u of users) {
    const first = (u.first_name ?? '').toLowerCase();
    const last = (u.last_name ?? '').toLowerCase();
    const hay = [first, last, u.email, u.phone_number, ...(u.members ?? []).flatMap((m) => [m.full_name, m.email])]
      .map((v) => String(v ?? '').toLowerCase())
      .join(' | ');
    if (!words.every((w) => hay.includes(w))) continue;
    const nameHit = words.every((w) => first.startsWith(w) || last.startsWith(w) || `${first} ${last}`.includes(w));
    scored.push({
      u,
      score: (nameHit ? 0 : 1) + (first.startsWith(words[0]) || last.startsWith(words[0]) ? 0 : 0.5),
    });
  }
  return scored.sort((a, b) => a.score - b.score).map((s) => s.u);
}

/* ------------------------------------------------------------------ edit */

export function EditMemberModal({
  user,
  onClose,
  onSaved,
}: {
  user: User | null;
  onClose: () => void;
  onSaved: (u: Partial<User>) => void;
}) {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    gender: '',
    withdraw_cycle: 'october' as WithdrawCycle,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setForm({
      first_name: user.first_name ?? '',
      last_name: user.last_name ?? '',
      email: user.email ?? '',
      phone_number: user.phone_number ?? '',
      gender: user.gender ?? '',
      withdraw_cycle: (user.withdraw_cycle ?? 'october') as WithdrawCycle,
    });
    setMsg(null);
  }, [user]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    setMsg(null);
    try {
      const { data } = await axios.post(`${SERVER_URL}/set_member_flags.php`, { user_id: user.user_id, ...form });
      if (data.status === 'success') {
        onSaved(data.user ?? form);
        setMsg({ tone: 'success', message: 'Member details saved.' });
      } else {
        setMsg({ tone: 'error', message: data.message || 'Could not update the member.' });
      }
    } catch {
      setMsg({ tone: 'error', message: 'Network error. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={!!user}
      onClose={onClose}
      size="md"
      title="Edit member"
      description={user ? fullName(user) : undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={save} loading={saving}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="First name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        <Input label="Last name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        <Input label="Phone" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
        <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Select label="Gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
          <option value="">Not specified</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </Select>
        <Select
          label="Withdrawal cycle"
          value={form.withdraw_cycle}
          onChange={(e) => setForm({ ...form, withdraw_cycle: e.target.value as WithdrawCycle })}
        >
          <option value="october">October</option>
          <option value="april">April</option>
        </Select>
      </div>
      {msg && (
        <Alert tone={msg.tone} className="mt-4">
          {msg.message}
        </Alert>
      )}
    </Modal>
  );
}

function DeleteMemberModal({
  user,
  onClose,
  onDeleted,
}: {
  user: User | null;
  onClose: () => void;
  onDeleted: (u: User) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setError(''), [user]);

  const confirm = async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      const response = await axios.post(`${SERVER_URL}/deactivate.php`, { user_id: user.user_id });
      if (response.status === 200) onDeleted(user);
      else setError('Failed to delete member.');
    } catch {
      setError('Failed to delete member.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={!!user}
      onClose={onClose}
      size="sm"
      title="Delete member?"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirm} loading={busy}>
            Delete
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-600">
        Are you sure you want to delete <strong>{user ? fullName(user) : ''}</strong>? Their account will be deactivated.
      </p>
      {error && (
        <Alert tone="error" className="mt-4">
          {error}
        </Alert>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ members list */

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

const UsersTable: React.FC<{ userTable: User[]; loading?: boolean; stats?: AdminStats | null }> = ({
  userTable,
  loading,
  stats,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [cycle, setCycle] = useState<'all' | WithdrawCycle>('all');
  const [visible, setVisible] = useState(20);
  const [overrides, setOverrides] = useState<Record<string, Partial<User>>>({});
  const [editing, setEditing] = useState<User | null>(null);
  const [savingCycle, setSavingCycle] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const users = useMemo(
    () =>
      userTable
        .map((u) => ({ ...u, ...overrides[u.user_id] }))
        .sort((a, b) => fullName(a).localeCompare(fullName(b))),
    [userTable, overrides],
  );

  const counts = useMemo(() => {
    const april = users.filter((u) => u.withdraw_cycle === 'april').length;
    return { all: users.length, april, october: users.length - april };
  }, [users]);

  const filtered = useMemo(
    () => filterMembers(cycle === 'all' ? users : users.filter((u) => (u.withdraw_cycle ?? 'october') === cycle), query),
    [users, cycle, query],
  );

  useEffect(() => setVisible(20), [query, cycle]);

  const patch = (id: string, p: Partial<User>) =>
    setOverrides((prev) => ({ ...prev, [id]: { ...prev[id], ...p } }));

  const updateCycle = async (u: User, next: WithdrawCycle) => {
    setSavingCycle(u.user_id);
    setNotice(null);
    try {
      const { data } = await axios.post(`${SERVER_URL}/set_member_flags.php`, { user_id: u.user_id, withdraw_cycle: next });
      if (data.status === 'success') patch(u.user_id, { withdraw_cycle: data.user.withdraw_cycle });
      else setNotice({ tone: 'error', message: data.message || 'Could not update the member.' });
    } catch {
      setNotice({ tone: 'error', message: 'Network error. Please try again.' });
    } finally {
      setSavingCycle(null);
    }
  };

  const open = (u: User) => navigate(`/admin/users/${u.user_id}`);

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'Member',
      primary: true,
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <PersonCell firstName={u.first_name} lastName={u.last_name} picture={u.profile_picture} subtitle={u.email} />
          </div>
          <span className="text-slate-300 md:hidden">›</span>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', render: (u) => u.phone_number || <span className="text-slate-400">—</span> },
    { key: 'joined', header: 'Joined', render: (u) => <span className="text-slate-500">{formatWhen(u.created_at)}</span> },
    {
      key: 'deposits',
      header: 'Total deposits',
      align: 'right',
      render: (u) => <span className="tabular-nums">UGX {formatNumber(u.total_deposit)}</span>,
    },
    {
      key: 'savings',
      header: 'Savings',
      align: 'right',
      render: (u) => (
        <span className="font-semibold tabular-nums text-slate-900">UGX {formatNumber(u.total_savings)}</span>
      ),
    },
    {
      key: 'cycle',
      header: 'Withdraw cycle',
      render: (u) => (
        <select
          aria-label="Withdrawal cycle"
          value={u.withdraw_cycle ?? 'october'}
          disabled={savingCycle === u.user_id}
          onClick={stop}
          onChange={(e) => updateCycle(u, e.target.value as WithdrawCycle)}
          className={cn(
            'form-select h-9 rounded-lg py-1 pl-3 pr-8 text-sm font-medium focus:ring-4 focus:ring-brand-500/15 disabled:opacity-50',
            u.withdraw_cycle === 'april'
              ? 'border-sky-300 bg-sky-50 text-sky-700'
              : 'border-amber-300 bg-amber-50 text-amber-700',
          )}
        >
          <option value="october">October</option>
          <option value="april">April</option>
        </select>
      ),
    },
    {
      key: 'open',
      header: '',
      align: 'right',
      desktopOnly: true,
      render: (u) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              stop(e);
              setEditing(u);
            }}
            aria-label={`Edit ${fullName(u)}`}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            Edit
          </button>
          <span className="text-slate-300">›</span>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Members" description={`${users.length} registered members`} />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-md sm:flex-1">
          <input
            type="search"
            placeholder="Search name, phone or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="form-input block h-11 w-full rounded-xl border-slate-300 pl-10 pr-10 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
            >
              ×
            </button>
          )}
        </div>
        <div className="inline-flex flex-wrap gap-2">
          {(['all', 'october', 'april'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              aria-pressed={cycle === c}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition',
                cycle === c
                  ? c === 'april'
                    ? 'bg-sky-500 text-white ring-sky-500'
                    : c === 'october'
                      ? 'bg-amber-500 text-white ring-amber-500'
                      : 'bg-slate-900 text-white ring-slate-900'
                  : c === 'april'
                    ? 'bg-sky-50 text-sky-700 ring-sky-600/20'
                    : c === 'october'
                      ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
                      : 'bg-white text-slate-600 ring-slate-300',
              )}
            >
              {c === 'all' ? 'All' : cycleLabel(c)} ({counts[c]})
            </button>
          ))}
        </div>
      </div>

      <TotalsStrip stats={stats} loading={loading} className="mb-4" />

      {notice && (
        <Alert tone={notice.tone} className="mb-4" onDismiss={() => setNotice(null)}>
          {notice.message}
        </Alert>
      )}

      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={filtered.slice(0, visible)}
          rowKey={(u) => u.user_id}
          onRowClick={open}
          loading={loading}
          empty={
            <EmptyState
              title={users.length ? `No member matches "${query}"` : 'No members yet'}
              description={
                users.length
                  ? 'Try part of a name, or a phone number in any format (0772…, 256772…).'
                  : undefined
              }
            />
          }
        />
        <CardFooter>
          <span className="text-sm text-slate-500">
            Showing {Math.min(visible, filtered.length)} of {filtered.length}
          </span>
          {visible < filtered.length && (
            <Button variant="outline" size="sm" onClick={() => setVisible((v) => v + 20)}>
              Load more
            </Button>
          )}
        </CardFooter>
      </Card>

      <EditMemberModal
        user={editing}
        onClose={() => setEditing(null)}
        onSaved={(p) => editing && patch(editing.user_id, p)}
      />
    </>
  );
};

/* ------------------------------------------------------------------ one member */

export const MemberDetail: React.FC<{ userTable: User[]; loading?: boolean }> = ({ userTable, loading }) => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [overrides, setOverrides] = useState<Partial<User>>({});
  const base = userTable.find((u) => String(u.user_id) === String(userId));
  const user = base ? { ...base, ...overrides } : null;

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [_loanPayments, setLoanPayments] = useState<LoanPaymentRow[]>([]);
  const [loans, setLoans] = useState<MemberLoan[]>([]);
  const [withdraws, setWithdraws] = useState<WithdrawRow[]>([]);
  const [busy, setBusy] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [sheet, setSheet] = useState<StatKey | null>(null);

  const [loanToDelete, setLoanToDelete] = useState<MemberLoan | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingLoan, setDeletingLoan] = useState(false);
  const [loanError, setLoanError] = useState('');
  const [loanNotice, setLoanNotice] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    setBusy(true);
    setOverrides({});
    axios
      .post(`${SERVER_URL}/loan_transaction_details.php`, { user_id: userId })
      .then((response) => {
        if (!live) return;
        const tx: Transaction[] = response.data.transactions || [];
        setTransactions(tx);
        setLoanPayments(response.data.loan_details || []);
        setLoans(response.data.loans || []);

        const apiWithdraws: WithdrawRow[] = response.data.withdraws || [];
        setWithdraws(
          apiWithdraws.length
            ? apiWithdraws
            : tx.filter((t) => /withdraw/i.test(t.transaction_type)).map((t) => ({ created: t.created, amount: t.amount })),
        );
      })
      .catch((error) => console.error('Error fetching user details:', error))
      .finally(() => live && setBusy(false));
    return () => {
      live = false;
    };
  }, [userId]);

  const confirmDeleteLoan = async () => {
    if (!loanToDelete) return;
    setDeletingLoan(true);
    setLoanError('');
    try {
      const { data } = await axios.post(`${SERVER_URL}/delete_loan.php`, {
        loan_id: loanToDelete.id,
        email: getStoredUser().email,
        password: deletePassword,
      });
      if (data.status === 'success') {
        const id = String(loanToDelete.id);
        setLoans((prev) => prev.filter((l) => String(l.id) !== id));
        setLoanPayments((prev) => prev.filter((p) => String(p.loan_id) !== id));
        setLoanNotice(
          `Loan of ${formatUGX(loanToDelete.amount)} deleted${data.payments_deleted ? ` with ${data.payments_deleted} payment(s)` : ''}.`,
        );
        setLoanToDelete(null);
      } else {
        setLoanError(data.message || 'Could not delete the loan.');
      }
    } catch {
      setLoanError('Network error. Please try again.');
    } finally {
      setDeletingLoan(false);
    }
  };

  /* ---- derived figures for the stat cards ---- */

  const depositRows = useMemo(
    () => transactions.filter((t) => !/withdraw/i.test(t.transaction_type)),
    [transactions],
  );

  const depositTotal = useMemo(() => depositRows.reduce((s, t) => s + toNumber(t.amount), 0), [depositRows]);

  const sortedWithdraws = useMemo(
    () => [...withdraws].sort((a, b) => toTime(b.created) - toTime(a.created)),
    [withdraws],
  );

  const withdrawnTotal = useMemo(() => sortedWithdraws.reduce((s, w) => s + toNumber(w.amount), 0), [sortedWithdraws]);

  const savings = depositTotal - withdrawnTotal;

  const interest = useMemo(
    () => loans.reduce((s, l) => s + Math.max(0, toNumber(l.payback) - toNumber(l.amount)), 0),
    [loans],
  );

  /* ---- columns ---- */

  const loanColumns: Column<MemberLoan>[] = [
    {
      key: 'date',
      header: 'Taken',
      primary: true,
      render: (l) => <span className="font-medium text-slate-900">{formatWhen(l.created)}</span>,
    },
    { key: 'amount', header: 'Amount', align: 'right', render: (l) => <span className="tabular-nums">{formatUGX(l.amount)}</span> },
    { key: 'payback', header: 'Payback', align: 'right', render: (l) => <span className="tabular-nums">{formatUGX(l.payback)}</span> },
    { key: 'paid', header: 'Paid', align: 'right', render: (l) => <span className="tabular-nums text-accent-700">{formatUGX(l.paid)}</span> },
    { key: 'balance', header: 'Balance', align: 'right', render: (l) => <span className="font-semibold tabular-nums">{formatUGX(l.balance)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (l) => (
        <Badge tone={loanStatusTone(l)} dot>
          <span className="capitalize">{l.status}</span>
        </Badge>
      ),
    },
    {
      key: 'delete',
      header: '',
      align: 'right',
      actions: true,
      render: (l) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setLoanToDelete(l);
            setDeletePassword('');
            setLoanError('');
          }}
          aria-label="Delete loan"
          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          Delete
        </Button>
      ),
    },
  ];

  const txColumns: Column<Transaction>[] = [
    {
      key: 'date',
      header: 'Date & time',
      primary: true,
      render: (t) => {
        const { date, time } = dateParts(t.created);
        return (
          <div className="leading-tight">
            <span className="font-medium text-slate-900">{date}</span>
            {time && <span className="ml-2 text-xs tabular-nums text-slate-500">{time}</span>}
          </div>
        );
      },
    },
    { key: 'type', header: 'Type', render: (t) => <span className="capitalize">{t.transaction_type}</span> },
    {
      key: 'channel',
      header: 'Via',
      render: (t) => <span className="text-slate-600">{channelLabel(t.channel) ?? '—'}</span>,
    },
    { key: 'amount', header: 'Amount', align: 'right', render: (t) => `UGX ${formatNumber(t.amount)}` },
  ];



  const withdrawColumns: Column<WithdrawRow>[] = [
    {
      key: 'date',
      header: 'Date & time',
      primary: true,
      render: (w) => {
        const { date, time } = dateParts(w.created);
        return (
          <div className="leading-tight">
            <span className="font-medium text-slate-900">{date}</span>
            {time && <span className="ml-2 text-xs tabular-nums text-slate-500">{time}</span>}
          </div>
        );
      },
    },
    { key: 'amount', header: 'Amount', align: 'right', render: (w) => <span className="tabular-nums">UGX {formatNumber(w.amount)}</span> },
    ...(sortedWithdraws.some((w) => w.method)
      ? [{ key: 'method', header: 'Method', render: (w: WithdrawRow) => <span className="capitalize">{w.method}</span> } as Column<WithdrawRow>]
      : []),
  ];

  const back = (
    <Button variant="ghost" size="sm" onClick={() => navigate('/admin/users')} className="mb-4">
      ← All members
    </Button>
  );

  if (!user) {
    return (
      <>
        {back}
        {loading ? (
          <Skeleton className="h-40 rounded-2xl" />
        ) : (
          <Card>
            <EmptyState title="Member not found" />
          </Card>
        )}
      </>
    );
  }

  const name = fullName(user);

  /* ---- sheet payloads ---- */

  const sheetMeta = (() => {
    switch (sheet) {
      case 'deposits':
        return {
          title: 'Deposits',
          description: `${depositRows.length} deposit${depositRows.length === 1 ? '' : 's'} · total UGX ${formatNumber(depositTotal)}`,
          badge: `${depositRows.length}`,
          body: (
            <GroupedTransactions
              rows={depositRows}
              columns={txColumns}
              loading={busy}
              unit="deposit"
              emptyTitle="No deposits yet"
            />
          ),
        };
      case 'savings':
        return {
          title: 'Savings',
          description: `Balance UGX ${formatNumber(savings)} = deposits − withdrawals`,
          badge: 'Balance',
          body: (
            <div className="space-y-4">
              <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
                <div className="flex justify-between px-4 py-2.5">
                  <dt className="text-slate-500">Total deposits</dt>
                  <dd className="font-medium tabular-nums">UGX {formatNumber(depositTotal)}</dd>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <dt className="text-slate-500">Withdrawals</dt>
                  <dd className="font-medium tabular-nums text-rose-600">− UGX {formatNumber(withdrawnTotal)}</dd>
                </div>
                <div className="flex justify-between px-4 py-2.5">
                  <dt className="font-semibold text-slate-900">Balance</dt>
                  <dd className="font-bold tabular-nums">UGX {formatNumber(savings)}</dd>
                </div>
              </dl>
              <GroupedTransactions
                rows={transactions}
                columns={txColumns}
                loading={busy}
                unit="transaction"
                emptyTitle="No transactions yet"
              />
            </div>
          ),
        };
      case 'interest':
        return {
          title: 'Interest',
          description: `UGX ${formatNumber(interest)} earned across ${loans.length} loan${loans.length === 1 ? '' : 's'}`,
          badge: `${loans.length}`,
          body: <DataTable columns={loanColumns} rows={loans} rowKey={(l) => l.id} loading={busy} empty={<EmptyState title="No loans" />} />,
        };
      case 'loans':
        return {
          title: 'Loans',
          description: `${loans.length} loan${loans.length === 1 ? '' : 's'}`,
          badge: `${loans.length}`,
          body: (
            <>
              {loanNotice && (
                <Alert tone="success" className="mb-3" onDismiss={() => setLoanNotice('')}>
                  {loanNotice}
                </Alert>
              )}
              <DataTable columns={loanColumns} rows={loans} rowKey={(l) => l.id} loading={busy} empty={<EmptyState title="No loans" />} />
            </>
          ),
        };
      case 'withdrawals':
        return {
          title: 'Withdrawals',
          description: `${sortedWithdraws.length} withdrawal${sortedWithdraws.length === 1 ? '' : 's'} · total UGX ${formatNumber(withdrawnTotal)}`,
          badge: `${sortedWithdraws.length}`,
          body: (
            <GroupedTransactions
              rows={sortedWithdraws}
              columns={withdrawColumns}
              loading={busy}
              unit="withdrawal"
              emptyTitle="No withdrawals yet"
            />
          ),
        };
      default:
        return null;
    }
  })();

  return (
    <>
      {back}

      <Card className="mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Avatar path={user.profile_picture} name={name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-xl font-bold text-slate-900">{name}</p>
            <CycleBadge cycle={user.withdraw_cycle} />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
            {user.phone_number && <span>{user.phone_number}</span>}
            {user.email && <span>{user.email}</span>}
            {user.created_at && <span>Joined {formatWhen(user.created_at)}</span>}
          </div>
        </div>
        <Button onClick={() => setEditing(true)} className="self-start sm:self-center">
          Edit member
        </Button>
      </Card>

      <MemberStats
        deposits={depositTotal}
        savings={savings}
        interest={interest}
        loans={loans}
        withdrawals={withdrawnTotal}
        active={sheet}
        loading={busy}
        onSelect={(k) => setSheet(k)}
      />

      <div className="mt-6">
        <MemberSummary userId={user.user_id} />
      </div>

      <Card className="mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <p className="text-sm text-slate-500">More for {name}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate(`/admin/groups/${user.user_id}`, { state: { name } })}>
            View group
          </Button>
          <Button
            variant="outline"
            onClick={() => setDeleting(true)}
            className="text-rose-600 ring-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            Delete member
          </Button>
        </div>
      </Card>

      <SlideOver
        open={!!sheet}
        onClose={() => setSheet(null)}
        title={sheetMeta?.title ?? ''}
        description={sheetMeta?.description}
        actions={
          sheetMeta && (
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 sm:inline">
              {sheetMeta.badge}
            </span>
          )
        }
        width="md"
      >
        {sheetMeta?.body}
      </SlideOver>

      <EditMemberModal
        user={editing ? user : null}
        onClose={() => setEditing(false)}
        onSaved={(p) => setOverrides((prev) => ({ ...prev, ...p }))}
      />
      <DeleteMemberModal
        user={deleting ? user : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate('/admin/users')}
      />

      <Modal
        open={!!loanToDelete}
        onClose={() => setLoanToDelete(null)}
        size="sm"
        title="Delete this loan?"
        description={name}
        footer={
          <>
            <Button variant="outline" onClick={() => setLoanToDelete(null)} disabled={deletingLoan}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDeleteLoan} loading={deletingLoan} disabled={!deletePassword}>
              Delete loan
            </Button>
          </>
        }
      >
        {loanToDelete && (
          <div className="space-y-4">
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
              {[
                ['Taken', formatWhen(loanToDelete.created)],
                ['Amount', formatUGX(loanToDelete.amount)],
                ['Payback', formatUGX(loanToDelete.payback)],
                ['Paid so far', formatUGX(loanToDelete.paid)],
                ['Balance', formatUGX(loanToDelete.balance)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <Alert tone="warning">
              The loan and all its recorded payments are removed permanently. This changes the member's balance and the
              platform's interest totals.
            </Alert>
            <Input
              label="Your admin password"
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter password to confirm"
              autoFocus
            />
            {loanError && <Alert tone="error">{loanError}</Alert>}
          </div>
        )}
      </Modal>
    </>
  );
};

export default UsersTable;