import { useState } from 'react';
import { CalendarClock, Coins, Landmark, RefreshCw } from 'lucide-react';
import TransactionList from './transactions';
import LoanSection from './loan';
import DepositSection from './deposit';
import Rank from './rank';
import CreditScoreCard from './creditScore';
import useCreditScore from '../hooks/useCreditScore';
import SlideOver from './layout/SlideOver';
import { InterestByYear, type MemberProfile } from './admin/search';
import { Alert, Badge, Button, Card, Skeleton, StatCard } from './ui';
import { formatUGX, greeting, toNumber } from '../lib/format';
import { getStoredUser } from '../lib/user';
import type { UserDashboardResponse } from '../types';

interface MainBodyProps {
  userData: UserDashboardResponse | null;
  isLoading: boolean;
  error: Error | null;
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-56 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-96 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}

function MainBody({ userData, isLoading, error }: MainBodyProps) {
  const creditScore = useCreditScore();
  const firstName = getStoredUser().first_name;
  const [interestOpen, setInterestOpen] = useState(false);

  if (error) {
    return (
      <Card className="p-6">
        <Alert tone="error" title="We couldn't load your dashboard">
          {error.message}
        </Alert>
        <Button className="mt-4" variant="outline" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => window.location.reload()}>
          Try again
        </Button>
      </Card>
    );
  }

  if (isLoading || !userData) {
    return <OverviewSkeleton />;
  }

  const data = userData.data;
  const totalBalance = toNumber(data?.total_balance);
  const totalIntrest = toNumber(data?.total_intrest);
  const loanBalance = toNumber(data?.loan_balance);
  const daysLeft = toNumber(data?.days_left);
  const savings = data?.savings !== undefined ? toNumber(data.savings) : toNumber(data?.total_deposit) - toNumber(data?.total_withdraw);
  const transactions = data?.transactions || [];
  const myRank = data?.rank || { currentUser: { rank: '', totalSavings: '' }, topUsers: [] };
  const interestProfile: MemberProfile = {
    user_id: 0,
    userDetails: {},
    total_deposit: data?.total_deposit ?? 0,
    total_withdraw: data?.total_withdraw ?? 0,
    total_balance: totalBalance,
    total_intrest: totalIntrest,
    total_loan: data?.total_loan ?? 0,
    loan_balance: loanBalance,
    interest_by_year: data?.interest_by_year ?? [],
    interest_payouts: data?.interest_payouts ?? [],
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          {greeting()}{firstName ? `, ${firstName}` : ''}
        </h2>
        <p className="mt-1 text-sm text-slate-500">Here's an overview of your savings, interest and loans.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DepositSection totalBalance={totalBalance} withdrawWindow={data?.withdraw_window} />
        </div>
        <LoanSection
          loanBalance={loanBalance}
          daysLeft={daysLeft}
          totalBalance={totalBalance}
          savings={savings}
          totalLoan={toNumber(data?.total_loan)}
          loanPayments={data?.loans_paid || []}
          creditScore={creditScore}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Interest earned"
          value={formatUGX(totalIntrest)}
          icon={<Coins className="h-5 w-5" />}
          tone="accent"
          hint="View by year"
          onClick={() => setInterestOpen(true)}
        />
        <StatCard
          label="Loan balance"
          value={formatUGX(loanBalance)}
          icon={<Landmark className="h-5 w-5" />}
          tone="peach"
          badge={
            loanBalance > 0 ? (
              <Badge tone={daysLeft <= 7 ? 'rose' : 'amber'} dot>
                <CalendarClock className="h-3 w-3" />
                {daysLeft} days left
              </Badge>
            ) : (
              <Badge tone="accent" dot>
                No active loan
              </Badge>
            )
          }
        />
        <CreditScoreCard state={creditScore} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TransactionList transactions={transactions} />
        </div>
        <Rank myRank={myRank} />
      </div>

      <SlideOver
        open={interestOpen}
        onClose={() => setInterestOpen(false)}
        title="Interest earned"
        description="Each credit, grouped by the year it was paid to you."
      >
        <div className="p-5">
          <InterestByYear profile={interestProfile} />
        </div>
      </SlideOver>
    </div>
  );
}

export default MainBody;
