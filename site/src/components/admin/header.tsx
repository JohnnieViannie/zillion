import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Calculator, ChevronRight, CalendarRange, Coins, HandCoins, Landmark, ListOrdered, Percent, Receipt, TrendingUp, Users, Wallet } from 'lucide-react';
import TotalsStrip from './TotalsStrip';
import Payout from './payout';
import Expense from './expense';
import Invest from './invest';
import Savings from './savings';
import AddDeposit from './addDeposit';
import AddWithdraw from './addWithdraw';
import OfflineWithdraw from './offlineWithdraw';
import AddNote from './addNote';
import AddLoan from './addLoan';
import AddExpense from './addExpenses';
import AddUser from './addUser';
import PayLoan from './payLoan';
import AdminWithdraw from './Adminwitdraw';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Badge, Button, Card, DataTable, Modal, Skeleton, StatCard, type Column } from '../ui';
import { formatNumber, formatUGX } from '../../lib/format';
import type { AdminStats, ExpenseRow, InterestYear } from '../../types';

type HeaderProps = {
  loading?: boolean;
  error?: string;
  stats?: AdminStats | null;
  cycleSwitch?: ReactNode;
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
  error,
  stats,
  cycleSwitch,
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
  const [showBreakdown, setShowBreakdown] = useState(false);
  const navigate = useNavigate();
  const yearLabel = stats?.year.label ?? String(new Date().getFullYear());
  const rate = stats?.interestRate;
  const pct = (v: number | null | undefined) => `${(v ?? 0).toFixed(1)}%`;

  return (
    <>
      <PageHeader
        title="Admin overview"
        description={
          stats
            ? `Figures as of ${stats.asOf}. Financial year ${yearLabel} runs ${stats.year.from} to ${stats.year.to}.`
            : 'Monitor savings, lending and investments across Zillion Capital.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {cycleSwitch}
            <Button variant="outline" size="sm" onClick={() => setShowBreakdown(true)} disabled={!stats} leftIcon={<Calculator className="h-4 w-4" />}>
              How these numbers are made
            </Button>
          </div>
        }
      />
      {error && <Alert tone="error" className="mb-6">{error}</Alert>}

      <Card className="mb-6 p-4 sm:p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Quick actions</p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>button]:h-11 [&>button]:w-full [&>button]:justify-start sm:[&>button]:h-9 sm:[&>button]:w-auto">
          <AddUser />
          <AddDeposit />
          <AddWithdraw />
          <OfflineWithdraw />
          <AddLoan />
          <PayLoan />
          <AddExpense />
          <AdminWithdraw />
          <AddNote />
          <Button variant="outline" size="sm" onClick={() => navigate('/admin/transactions?tab=savings')} leftIcon={<ListOrdered className="h-4 w-4 text-slate-500" />}>
            View deposits
          </Button>
        </div>
      </Card>

      <TotalsStrip stats={stats} loading={loading} className="mb-6" />

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Cash at hand"
            value={stats ? formatUGX(stats.cashAtHand) : '—'}
            icon={<Wallet className="h-5 w-5" />}
            tone="accent"
            badge={stats && stats.cashAtHand < 0 ? <Badge tone="rose">Check records</Badge> : undefined}
            hint="Money in the fund not out on loans or investments"
            onClick={() => setShowBreakdown(true)}
            footer={
              <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
                How it&apos;s worked out <ChevronRight className="h-4 w-4" />
              </span>
            }
          />
          <Savings totalSavings={totalSavings} />
          <StatCard
            label={`Deposits ${yearLabel}`}
            value={formatUGX(totalDepositYear)}
            icon={<CalendarRange className="h-5 w-5" />}
            tone="sky"
            onClick={() => navigate('/admin/transactions?tab=savings')}
            footer={
              <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
                See savings <ChevronRight className="h-4 w-4" />
              </span>
            }
            hint={stats ? `${formatNumber(stats.thisYear.deposit_count)} deposits since ${stats.year.from}` : undefined}
          />
          <StatCard
            label="Cash invested"
            value={formatUGX(totalInvested)}
            icon={<Briefcase className="h-5 w-5" />}
            tone="amber"
            footer={<Invest userSavings={totalSavings} />}
          />
          <StatCard
            label="Members"
            value={formatNumber(totalUsers)}
            icon={<Users className="h-5 w-5" />}
            tone="brand"
            onClick={() => navigate('/admin/users')}
            footer={
              <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-700">
                View all members <ChevronRight className="h-4 w-4" />
              </span>
            }
            hint={stats ? `${stats.members.savers} saving · ${stats.members.joined_year} joined in ${yearLabel}` : 'Active members'}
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
            label="Ongoing loans (principal)"
            value={formatUGX(totalAllLoans)}
            icon={<Landmark className="h-5 w-5" />}
            tone="slate"
          />
          <StatCard
            label="Interest available"
            value={formatUGX(totalInterest)}
            icon={<Coins className="h-5 w-5" />}
            tone="accent"
            badge={
              rate ? (
                <Badge tone="accent">
                  <Percent className="h-3 w-3" />
                  {pct(rate.thisYear)} so far in {yearLabel}
                </Badge>
              ) : undefined
            }
            hint={
              rate?.lastYearLabel
                ? `${rate.lastYearLabel}: earned ${pct(rate.lastYear)}, paid members ${pct(rate.lastYearPaid)}`
                : undefined
            }
            footer={<Payout totalInterest={totalInterest} />}
          />
          <StatCard
            label={`Interest made in ${yearLabel}`}
            value={stats ? formatUGX(stats.thisYear.interest_earned) : '—'}
            icon={<TrendingUp className="h-5 w-5" />}
            tone="accent"
            hint={stats ? `Earned since ${stats.year.from}` : undefined}
          />
          <StatCard
            label={`Expenses ${yearLabel}`}
            value={formatUGX(totalExpense)}
            icon={<Receipt className="h-5 w-5" />}
            tone="rose"
            footer={<Expense expensez={Expensez} />}
          />
        </div>
      )}


      <Modal
        open={showBreakdown && !!stats}
        onClose={() => setShowBreakdown(false)}
        size="xl"
        title="How these numbers are made"
        description={stats ? `${stats.cycle ? `${stats.cycle === 'april' ? 'April' : 'October'} books` : 'All books'} · as of ${stats.asOf}` : undefined}
        icon={<Calculator className="h-5 w-5" />}
      >
        {stats && <Breakdown stats={stats} />}
      </Modal>
    </>
  );
}

const historyColumns: Column<InterestYear>[] = [
  {
    key: 'year',
    header: 'Year',
    primary: true,
    render: (h) => (
      <span className="font-medium text-slate-900">
        {h.label}
        {!h.complete && <span className="ml-1 text-xs font-normal text-slate-500">(so far)</span>}
      </span>
    ),
  },
  { key: 'earned', header: 'Interest earned', align: 'right', render: (h) => formatUGX(h.interest_earned) },
  { key: 'rate', header: 'Earned %', align: 'right', render: (h) => <span className="font-semibold">{h.rate.toFixed(1)}%</span> },
  { key: 'paid', header: 'Paid to members', align: 'right', render: (h) => (h.interest_paid_to_members === null ? '—' : formatUGX(h.interest_paid_to_members)) },
  { key: 'paid_rate', header: 'Paid %', align: 'right', render: (h) => (h.paid_rate === null ? '—' : `${h.paid_rate.toFixed(1)}%`) },
  { key: 'savings', header: 'Savings at year end', align: 'right', render: (h) => formatUGX(h.closing_savings) },
];

function Breakdown({ stats }: { stats: AdminStats }) {
  return (
    <div className="space-y-6">
      <div>
        <h4 className="mb-1 text-sm font-semibold text-slate-900">Interest by year</h4>
        <p className="mb-2 text-xs text-slate-500">
          % = interest ÷ member savings at the end of the year (before that year&apos;s payout). Since the start the fund
          has earned {stats.interestRate.allTime.toFixed(1)}% of everything ever deposited.
        </p>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <DataTable columns={historyColumns} rows={stats.history} rowKey={(h) => h.label} />
        </div>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold text-slate-900">Every figure, step by step</h4>
        <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
          {stats.parts.map((p) => (
            <div key={p.key} className="flex flex-col gap-0.5 px-4 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <dt className="min-w-0">
                <span className="font-medium text-slate-900">{p.label}</span>
                <span className="block text-xs text-slate-500">{p.how}</span>
              </dt>
              <dd className="shrink-0 font-semibold tabular-nums text-slate-900">{formatUGX(p.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export default Header;
