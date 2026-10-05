import { ArrowDownLeft, ArrowUpRight, Bell, Landmark, RefreshCw, UsersRound, Wallet } from 'lucide-react';
import TransactionList from '../transactions';
import { Badge, Button, Card, CardHeader, EmptyState, StatCard } from '../ui';
import { formatDateTime, formatUGX, greeting, toNumber } from '../../lib/format';
import { memberLogout, type MemberSession } from '../../lib/member';

export default function MemberOverview({ session }: { session: MemberSession }) {
  const { member, data } = session;
  const owner = data.userDetails ?? {};
  const ownerName = [owner.first_name, owner.last_name].filter(Boolean).join(' ') || 'your group owner';
  const loanBalance = toNumber(data.loan_balance);
  const daysLeft = toNumber(data.days_left);
  const notes = data.note ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {greeting()}, {member.full_name.split(' ')[0]}
          </h2>
          <p className="mt-1 text-sm text-slate-500">Last updated {formatDateTime(session.signedInAt)}</p>
        </div>
        <Button variant="outline" size="sm" onClick={memberLogout} leftIcon={<RefreshCw className="h-4 w-4" />}>
          Sign in again to refresh
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col justify-between gap-6 rounded-2xl bg-brand-700 p-6 text-white shadow-card">
          <div className="flex items-center gap-2 text-sm font-medium text-brand-100">
            <Wallet className="h-4 w-4" /> My savings
          </div>
          <p className="font-display text-4xl font-bold tracking-tight tabular-nums">{formatUGX(data.my_total_savings)}</p>
          <p className="text-sm text-brand-100">Your share in {ownerName}'s group</p>
        </div>
        <StatCard label="My deposits" value={formatUGX(data.my_total_deposit)} icon={<ArrowDownLeft className="h-5 w-5" />} tone="accent" />
        <StatCard label="My withdrawals" value={formatUGX(data.my_total_withdraw)} icon={<ArrowUpRight className="h-5 w-5" />} tone="slate" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TransactionList transactions={data.transactions ?? []} />
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Group" description={ownerName} icon={<UsersRound className="h-5 w-5" />} />
            <dl className="divide-y divide-slate-100 px-5 pb-2 sm:px-6">
              <div className="flex items-center justify-between py-3 text-sm">
                <dt className="text-slate-500">Group balance</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">{formatUGX(data.total_balance)}</dd>
              </div>
              <div className="flex items-center justify-between py-3 text-sm">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <Landmark className="h-4 w-4" /> Active loan
                </dt>
                <dd className="text-right">
                  {loanBalance > 0 ? (
                    <span className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 tabular-nums">{formatUGX(loanBalance)}</span>
                      <Badge tone={daysLeft <= 7 ? 'rose' : 'amber'}>{daysLeft} days left</Badge>
                    </span>
                  ) : (
                    <span className="text-slate-500">None</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Notices" icon={<Bell className="h-5 w-5" />} />
            {notes.length === 0 ? (
              <EmptyState title="No notices" description="Announcements from Zillion Capital will appear here." className="py-8" />
            ) : (
              <ul className="divide-y divide-slate-100 px-5 pb-3 sm:px-6">
                {notes.map((n) => (
                  <li key={n.id} className="py-3 text-sm text-slate-700">
                    {n.note}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
