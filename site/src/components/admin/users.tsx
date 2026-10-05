import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Eye, Trash2, UserX, Users, UsersRound } from 'lucide-react';
import SearchBar from './search';
import PersonCell from './PersonCell';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Badge, Button, Card, CardFooter, DataTable, EmptyState, Input, Modal, type Column, type Tone } from '../ui';
import { formatNumber, formatUGX, toNumber } from '../../lib/format';
import { SERVER_URL, getStoredUser } from '../../lib/user';
import type { AdminUser, MemberLoan, WithdrawCycle } from '../../types';

type User = AdminUser;

interface Transaction {
  created: string;
  amount: number;
  transaction_type: string;
}

interface LoanPaymentRow {
  id?: number | string;
  loan_id: number | string;
  created: string;
  amount: number | string;
}

interface UserTableProps {
  userTable: User[];
  loading?: boolean;
}

const loanStatusTone = (l: MemberLoan): Tone => {
  if (l.status === 'closed' || toNumber(l.balance) <= 0) return 'accent';
  if (l.status === 'pending') return 'sky';
  if (l.status === 'rejected') return 'slate';
  return 'amber';
};

const UsersTable: React.FC<UserTableProps> = ({ userTable, loading }) => {
  const navigate = useNavigate();
  const [visibleUsers, setVisibleUsers] = useState<number>(10);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showViewModal, setShowViewModal] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loanPayments, setLoanPayments] = useState<LoanPaymentRow[]>([]);
  const [loans, setLoans] = useState<MemberLoan[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [cycles, setCycles] = useState<Record<string, WithdrawCycle>>({});
  const [savingCycle, setSavingCycle] = useState<string | null>(null);
  const [cycleError, setCycleError] = useState('');

  const [loanToDelete, setLoanToDelete] = useState<MemberLoan | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingLoan, setDeletingLoan] = useState(false);
  const [loanError, setLoanError] = useState('');
  const [loanNotice, setLoanNotice] = useState('');

  const cycleFor = (u: User): WithdrawCycle => cycles[u.user_id] ?? u.withdraw_cycle ?? 'october';

  const updateCycle = async (u: User, cycle: WithdrawCycle) => {
    setSavingCycle(u.user_id);
    setCycleError('');
    try {
      const { data } = await axios.post(`${SERVER_URL}/set_member_flags.php`, { user_id: u.user_id, withdraw_cycle: cycle });
      if (data.status === 'success') {
        setCycles((prev) => ({ ...prev, [u.user_id]: data.user.withdraw_cycle }));
      } else {
        setCycleError(data.message || 'Could not update the member.');
      }
    } catch {
      setCycleError('Network error. Please try again.');
    } finally {
      setSavingCycle(null);
    }
  };

  const sortedUsers = useMemo(
    () => [...userTable].sort((a, b) => (a.first_name ?? '').localeCompare(b.first_name ?? '')),
    [userTable],
  );

  const handleDeleteClick = (user: User) => {
    setSelectedUser(user);
    setResult(null);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedUser) return;
    setBusy(true);
    try {
      const response = await axios.post(`${SERVER_URL}/deactivate.php`, {
        user_id: selectedUser.user_id,
      });
      if (response.status === 200) {
        setResult({ tone: 'success', message: 'User deleted successfully' });
      } else {
        setResult({ tone: 'error', message: 'Failed to delete user' });
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      setResult({ tone: 'error', message: 'Failed to delete user' });
    } finally {
      setBusy(false);
    }
  };

  const handleViewClick = async (user: User) => {
    setSelectedUser(user);
    setBusy(true);
    setShowViewModal(true);
    setLoanNotice('');
    setTransactions([]);
    setLoanPayments([]);
    setLoans([]);
    try {
      const response = await axios.post(`${SERVER_URL}/loan_transaction_details.php`, {
        user_id: user.user_id,
      });
      setTransactions(response.data.transactions || []);
      setLoanPayments(response.data.loan_details || []);
      setLoans(response.data.loans || []);
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setBusy(false);
    }
  };

  const openDeleteLoan = (loan: MemberLoan) => {
    setLoanToDelete(loan);
    setDeletePassword('');
    setLoanError('');
  };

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
        setLoanNotice(`Loan of ${formatUGX(loanToDelete.amount)} deleted${data.payments_deleted ? ` with ${data.payments_deleted} payment(s)` : ''}.`);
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

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'Member',
      primary: true,
      render: (u) => <PersonCell firstName={u.first_name} lastName={u.last_name} picture={u.profile_picture} subtitle={u.email} />,
    },
    { key: 'phone', header: 'Phone', render: (u) => u.phone_number },
    { key: 'joined', header: 'Joined', render: (u) => <span className="text-slate-500">{u.created_at}</span> },
    { key: 'gender', header: 'Gender', render: (u) => (u.gender ? <Badge>{u.gender}</Badge> : <span className="text-slate-400">—</span>) },
    { key: 'deposits', header: 'Total deposits', align: 'right', render: (u) => `UGX ${formatNumber(u.total_deposit)}` },
    { key: 'savings', header: 'Savings', align: 'right', render: (u) => <span className="font-semibold text-slate-900">UGX {formatNumber(u.total_savings)}</span> },
    {
      key: 'cycle',
      header: 'Withdraw cycle',
      render: (u) => (
        <select
          aria-label="Withdrawal cycle"
          value={cycleFor(u)}
          disabled={savingCycle === u.user_id}
          onChange={(e) => updateCycle(u, e.target.value as WithdrawCycle)}
          className="form-select h-9 rounded-lg border-slate-300 py-1 pl-3 pr-8 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:opacity-50"
        >
          <option value="april">April</option>
          <option value="october">October</option>
        </select>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      actions: true,
      render: (u) => (
        <div className="flex justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => handleViewClick(u)} leftIcon={<Eye className="h-4 w-4" />}>
            View
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/admin/groups/${u.user_id}`, { state: { name: `${u.first_name} ${u.last_name}`.trim() } })}
            leftIcon={<UsersRound className="h-4 w-4" />}
          >
            Group
          </Button>
          <Button variant="ghost" size="sm" onClick={() => handleDeleteClick(u)} aria-label="Delete user" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const loanColumns: Column<MemberLoan>[] = [
    { key: 'date', header: 'Taken', primary: true, render: (l) => <span className="font-medium text-slate-900">{l.created}</span> },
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
        <Button variant="ghost" size="sm" onClick={() => openDeleteLoan(l)} aria-label="Delete loan" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">
          <Trash2 className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const txColumns: Column<Transaction>[] = [
    { key: 'date', header: 'Date', primary: true, render: (t) => <span className="font-medium text-slate-900">{t.created}</span> },
    { key: 'type', header: 'Type', render: (t) => <span className="capitalize">{t.transaction_type}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (t) => `UGX ${formatNumber(t.amount)}` },
  ];

  const paymentColumns: Column<LoanPaymentRow>[] = [
    { key: 'date', header: 'Date', primary: true, render: (p) => <span className="font-medium text-slate-900">{p.created}</span> },
    { key: 'loan', header: 'Loan', render: (p) => <span className="text-slate-500">#{p.loan_id}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (p) => `UGX ${formatNumber(p.amount)}` },
  ];

  return (
    <>
      <PageHeader title="Members" description={`${userTable.length} registered members`} actions={<SearchBar />} />

      {cycleError && (
        <Alert tone="error" className="mb-4" onDismiss={() => setCycleError('')}>
          {cycleError}
        </Alert>
      )}

      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={sortedUsers.slice(0, visibleUsers)}
          rowKey={(u) => u.user_id}
          loading={loading}
          empty={<EmptyState icon={<Users className="h-6 w-6" />} title="No members yet" />}
        />
        <CardFooter>
          <span className="text-sm text-slate-500">
            Showing {Math.min(visibleUsers, userTable.length)} of {userTable.length}
          </span>
          {visibleUsers < userTable.length && (
            <Button variant="outline" size="sm" onClick={() => setVisibleUsers((prev) => prev + 10)}>
              Load more
            </Button>
          )}
        </CardFooter>
      </Card>

      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        size="sm"
        title="Delete member?"
        icon={<UserX className="h-5 w-5" />}
        footer={
          <>
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              {result?.tone === 'success' ? 'Close' : 'Cancel'}
            </Button>
            {result?.tone !== 'success' && (
              <Button variant="danger" onClick={handleDeleteConfirm} loading={busy}>
                Delete
              </Button>
            )}
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{' '}
          <strong>
            {selectedUser?.first_name} {selectedUser?.last_name}
          </strong>
          ? Their account will be deactivated.
        </p>
        {result && <Alert tone={result.tone} className="mt-4">{result.message}</Alert>}
      </Modal>

      <Modal
        open={showViewModal}
        onClose={() => setShowViewModal(false)}
        size="xl"
        title={`${selectedUser?.first_name ?? ''} ${selectedUser?.last_name ?? ''}`}
        description={selectedUser?.email}
        icon={<Eye className="h-5 w-5" />}
      >
        <div className="space-y-6">
          <div>
            <h4 className="mb-2 text-sm font-semibold text-slate-900">Loans</h4>
            {loanNotice && (
              <Alert tone="success" className="mb-3" onDismiss={() => setLoanNotice('')}>
                {loanNotice}
              </Alert>
            )}
            <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
              <DataTable columns={loanColumns} rows={loans} rowKey={(l) => l.id} loading={busy} empty={<EmptyState title="No loans" />} />
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h4 className="mb-2 text-sm font-semibold text-slate-900">Transactions</h4>
              <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                <DataTable columns={txColumns} rows={transactions} loading={busy} empty={<EmptyState title="No transactions found" />} />
              </div>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-semibold text-slate-900">Loan payments</h4>
              <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                <DataTable columns={paymentColumns} rows={loanPayments} loading={busy} empty={<EmptyState title="No loan payments" />} />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!loanToDelete}
        onClose={() => setLoanToDelete(null)}
        size="sm"
        title="Delete this loan?"
        description={selectedUser ? `${selectedUser.first_name} ${selectedUser.last_name}` : undefined}
        icon={<Trash2 className="h-5 w-5" />}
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
                ['Taken', loanToDelete.created],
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
