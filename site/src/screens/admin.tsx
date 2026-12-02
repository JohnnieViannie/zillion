import { useEffect, useState } from 'react';
import axios from 'axios';
import { Routes, Route } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Briefcase,
  CalendarClock,
  ClipboardList,
  HandCoins,
  LayoutDashboard,
  Undo2,
  Users,
  UsersRound,
} from 'lucide-react';

import DashboardLayout from '../components/layout/DashboardLayout';
import type { NavSection } from '../components/layout/Sidebar';
import Header from '../components/admin/header';
import LoanRequest from '../components/admin/loanRequest';
import OngoingLoan from '../components/admin/ongoingLoan';
import UsersTable, { MemberDetail } from '../components/admin/users';
import Investments from '../components/admin/Investments';
import IncomingDeposit from '../components/admin/IncomingDeposit';
import IncomingWithdraw from '../components/admin/IncomingWithdraw';
import AllTransactionList from '../components/admin/all_transactions';
import AdminGroups from '../components/admin/groups';
import AdminGroupDetail from '../components/admin/groupDetail';
import WithdrawSchedule from '../components/admin/withdrawSchedule';
import { getStoredUser } from '../lib/user';
import { cycleLabel } from '../lib/withdrawSchedule';
import { cn } from '../lib/format';
import type {
  AdminStats,
  AdminUser,
  ExpenseRow,
  IncomingDepositRow,
  IncomingWithdrawRow,
  InvestDataRow,
  InvestmentRow,
  LoanRequestRow,
  OngoingLoanRow,
  WithdrawCycle,
} from '../types';

interface ServerData {
  stats?: AdminStats;
  total_deposit?: number;
  totalUsers?: number;
  loan_balance?: number;
  loanBefore?: number;
  totalInterest?: number;
  total_balance?: number;
  totalInvested?: number;
  myInvestments?: InvestmentRow[];
  investmentData?: InvestDataRow[];
  IncomingDeposit?: IncomingDepositRow[];
  totalExpenseYear?: number;
  allExpenses?: ExpenseRow[];
  IncomingWithdraw?: IncomingWithdrawRow[];
  userTable?: AdminUser[];
  ongoingLoan?: OngoingLoanRow[];
  loanRequests?: LoanRequestRow[];
}

interface AdminState {
  stats: AdminStats | null;
  totalSavings: number;
  totalUsers: number;
  totalLoans: number;
  totalInterest: number;
  totalInvested: number;
  userTable: AdminUser[];
  ongoingLoan: OngoingLoanRow[];
  loanRequestz: LoanRequestRow[];
  InvestData: InvestDataRow[];
  Investment: InvestmentRow[];
  IncomingDepositz: IncomingDepositRow[];
  IncomingWithdrawz: IncomingWithdrawRow[];
  allExpenses: ExpenseRow[];
  totalExpenseYear: number;
  totalDepositYear: number;
  totalAllLoans: number;
}

function Admin() {
  const [loading, setLoading] = useState(true);
  const [cycle, setCycle] = useState<'all' | WithdrawCycle>('all');
  const [error, setError] = useState('');
  const [data, setData] = useState<AdminState>({
    stats: null,
    totalSavings: 0,
    totalUsers: 0,
    totalLoans: 0,
    totalInterest: 0,
    totalInvested: 0,
    userTable: [],
    ongoingLoan: [],
    loanRequestz: [],
    InvestData: [],
    Investment: [],
    IncomingDepositz: [],
    IncomingWithdrawz: [],
    allExpenses: [],
    totalExpenseYear: 0,
    totalDepositYear: 0,
    totalAllLoans: 0,
  });

  useEffect(() => {
    if (getStoredUser().user_type !== 'admin') {
      window.location.href = '/';
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    axios
      .post('https://zillioncapital.app/server/adminData.php', { id: 1, cycle: cycle === 'all' ? null : cycle })
      .then((response) => {
        if (response.data?.status !== 'success') {
          setError(response.data?.message || 'Could not load the admin figures.');
          return;
        }
        const serverData: ServerData = response.data.data || {};
        setData({
          stats: serverData.stats ?? null,
          totalSavings: Number(serverData.total_deposit) || 0,
          totalUsers: Number(serverData.totalUsers) || 0,
          totalLoans: Number(serverData.loan_balance) || 0,
          totalAllLoans: Number(serverData.loanBefore) || 0,
          totalInterest: Number(serverData.totalInterest) || 0,
          totalInvested: Number(serverData.totalInvested) || 0,
          totalDepositYear: Number(serverData.total_balance) || 0,
          allExpenses: serverData.allExpenses || [],
          totalExpenseYear: Number(serverData.totalExpenseYear) || 0,
          userTable: serverData.userTable || [],
          ongoingLoan: serverData.ongoingLoan || [],
          loanRequestz: serverData.loanRequests || [],
          InvestData: serverData.investmentData || [],
          Investment: serverData.myInvestments || [],
          IncomingDepositz: serverData.IncomingDeposit || [],
          IncomingWithdrawz: serverData.IncomingWithdraw || [],
        });
      })
      .catch((err) => {
        console.error('There was an error fetching the data!', err);
        setError(axios.isAxiosError(err) && err.response?.data?.message ? err.response.data.message : 'Could not load the admin figures.');
      })
      .finally(() => setLoading(false));
  }, [cycle]);

  const cycleSwitch = (
    <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Books">
      {(['all', 'october', 'april'] as const).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => setCycle(c)}
          aria-pressed={cycle === c}
          className={cn(
            'rounded-lg px-3 py-1.5 text-sm font-medium transition',
            cycle === c ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
          )}
        >
          {c === 'all' ? 'All books' : `${cycleLabel(c)} books`}
        </button>
      ))}
    </div>
  );

  const sections: NavSection[] = [
    { items: [{ label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true }] },
    {
      title: 'Lending',
      items: [
        { label: 'Loan requests', to: '/admin/loan-requests', icon: ClipboardList },
        { label: 'Ongoing loans', to: '/admin/ongoing-loans', icon: HandCoins },
      ],
    },
    {
      title: 'Finance',
      items: [
        { label: 'Investments', to: '/admin/investments', icon: Briefcase },
        { label: 'Incoming deposits', to: '/admin/incoming-deposits', icon: ArrowDownToLine },
        { label: 'Incoming withdrawals', to: '/admin/incoming-withdraws', icon: ArrowUpFromLine },
        { label: 'Withdrawal schedule', to: '/admin/withdraw-schedule', icon: CalendarClock },
        { label: 'Transactions', to: '/admin/transactions', icon: ArrowLeftRight },
      ],
    },
    {
      title: 'People',
      items: [
        { label: 'Users', to: '/admin/users', icon: Users },
        { label: 'Groups', to: '/admin/groups', icon: UsersRound },
      ],
    },
    { title: 'Switch', items: [{ label: 'Member dashboard', to: '/dashboard', icon: Undo2 }] },
  ];

  return (
    <DashboardLayout sections={sections} area="admin">
      <Routes>
        <Route
          path="/"
          element={
            <Header
              loading={loading}
              error={error}
              stats={data.stats}
              cycleSwitch={cycleSwitch}
              totalSavings={data.totalSavings}
              totalUsers={data.totalUsers}
              totalLoans={data.totalLoans}
              totalInterest={data.totalInterest}
              totalInvested={data.totalInvested}
              totalExpense={data.totalExpenseYear}
              Expensez={data.allExpenses}
              totalDepositYear={data.totalDepositYear}
              totalAllLoans={data.totalAllLoans}
              pendingLoanRequests={data.loanRequestz.length}
              ongoingLoanCount={data.ongoingLoan.length}
            />
          }
        />
        <Route path="loan-requests" element={<LoanRequest loanRequests={data.loanRequestz} loading={loading} />} />
        <Route path="incoming-deposits" element={<IncomingDeposit IncomingDeposits={data.IncomingDepositz} loading={loading} />} />
        <Route path="incoming-withdraws" element={<IncomingWithdraw IncomingWithdraws={data.IncomingWithdrawz} loading={loading} />} />
        <Route path="investments" element={<Investments Investment={data.Investment} InvestData={data.InvestData} loading={loading} />} />
        <Route path="ongoing-loans" element={<OngoingLoan ongoingLoan={data.ongoingLoan} loading={loading} />} />
        <Route path="users" element={<UsersTable userTable={data.userTable} loading={loading} stats={data.stats} />} />
        <Route path="users/:userId" element={<MemberDetail userTable={data.userTable} loading={loading} />} />
        <Route path="transactions" element={<AllTransactionList />} />
        <Route path="withdraw-schedule" element={<WithdrawSchedule />} />
        <Route path="groups" element={<AdminGroups />} />
        <Route path="groups/:groupId" element={<AdminGroupDetail />} />
      </Routes>
    </DashboardLayout>
  );
}

export default Admin;
