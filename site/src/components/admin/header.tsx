import { Briefcase, CalendarRange, Coins, HandCoins, Landmark, Percent, Receipt, Users } from 'lucide-react';
import Payout from './payout';
import Expense from './expense';
import Invest from './invest';
import Savings from './savings';
import AddDeposit from './addDeposit';
import AddWithdraw from './addWithdraw';
import AddNote from './addNote';
import AddLoan from './addLoan';
import AddExpense from './addExpenses';
import AddUser from './addUser';
import PayLoan from './payLoan';
import AdminWithdraw from './Adminwitdraw';
import { PageHeader } from '../layout/DashboardLayout';
import { Badge, Card, Skeleton, StatCard } from '../ui';
import { formatNumber, formatUGX } from '../../lib/format';
import type { ExpenseRow } from '../../types';

type HeaderProps = {
  loading?: boolean;
  totalSavings: number;
  totalUsers: number;
  totalLoans: number;
  totalInterest: number;
  totalExpense: number;
  Expensez: ExpenseRow[];
  totalDepositYear: number;
  totalAllLoans: number;
  totalInvested: number;
  pendingLoanRequests?: number;
  ongoingLoanCount?: number;
};

function Header({
  loading,
  totalSavings,
  totalUsers,
  totalLoans,
  totalAllLoans,
  totalInterest,
  totalExpense,
  Expensez,
  totalInvested,
  totalDepositYear,
  pendingLoanRequests = 0,
  ongoingLoanCount = 0,
}: HeaderProps) {
  const currentYear = new Date().getFullYear();
  const perIntrest = totalDepositYear > 0 ? ((totalInterest / totalDepositYear) * 100).toFixed(1) : '0.0';

  return (
    <>
      <PageHeader title="Admin overview" description="Monitor savings, lending and investments across Zillion Capital." />

      <Card className="mb-6 p-4 sm:p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Quick actions</p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>button]:h-11 [&>button]:w-full [&>button]:justify-start sm:[&>button]:h-9 sm:[&>button]:w-auto">
          <AddUser />
          <AddDeposit />
          <AddWithdraw />
          <AddLoan />
          <PayLoan />
          <AddExpense />
          <AdminWithdraw />
          <AddNote />
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <Savings totalSavings={totalSavings} />
          <StatCard
            label={`Total deposits ${currentYear}`}
            value={formatUGX(totalDepositYear)}
            icon={<CalendarRange className="h-5 w-5" />}
            tone="sky"
          />
          <StatCard
            label="Cash invested"
            value={formatUGX(totalInvested)}
            icon={<Briefcase className="h-5 w-5" />}
            tone="amber"
            footer={<Invest userSavings={totalSavings} />}
          />
          <StatCard
            label="Total users"
            value={formatNumber(totalUsers)}
            icon={<Users className="h-5 w-5" />}
            tone="brand"
            hint="Registered members"
          />
          <StatCard
            label="Ongoing loans"
            value={formatUGX(totalLoans)}
            icon={<HandCoins className="h-5 w-5" />}
            tone="peach"
            badge={<Badge tone="peach">{ongoingLoanCount} active</Badge>}
            hint={pendingLoanRequests > 0 ? `${pendingLoanRequests} pending requests` : undefined}
          />
          <StatCard
            label="Loans before interest"
            value={formatUGX(totalAllLoans)}
            icon={<Landmark className="h-5 w-5" />}
            tone="slate"
          />
          <StatCard
            label="Total interest"
            value={formatUGX(totalInterest)}
            icon={<Coins className="h-5 w-5" />}
            tone="accent"
            badge={
              <Badge tone="accent">
                <Percent className="h-3 w-3" />
                {perIntrest}% of deposits
              </Badge>
            }
            footer={<Payout totalInterest={totalInterest} />}
          />
          <StatCard
            label={`Expenses ${currentYear}`}
            value={formatUGX(totalExpense)}
            icon={<Receipt className="h-5 w-5" />}
            tone="rose"
            footer={<Expense expensez={Expensez} />}
          />
        </div>
      )}
    </>
  );
}

export default Header;
