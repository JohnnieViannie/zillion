import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Badge, Button, Card, DataTable, EmptyState, type Column } from '../ui';
import { channelLabel, cn, formatUGX, formatWhen, parseServerDate } from '../../lib/format';
import { SERVER_URL } from '../../lib/user';
import type { ActivityRow, MemberActivityResponse } from '../../types';

type Tab = 'deposits' | 'withdrawals' | 'loans' | 'loan_payments';

const tabs: { id: Tab; label: string }[] = [
  { id: 'deposits', label: 'Deposits' },
  { id: 'withdrawals', label: 'Withdrawals' },
  { id: 'loans', label: 'Loans' },
  { id: 'loan_payments', label: 'Loan payments' },
];

const dateOf = (r: ActivityRow) => r.date ?? r.created ?? r.created_at ?? '';
const amountOf = (r: ActivityRow) => r.deposit_amount ?? r.amount ?? 0;

const baseColumns: Column<ActivityRow>[] = [
  { key: 'date', header: 'Date', primary: true, render: (r) => <span className="font-medium text-slate-900">{formatWhen(dateOf(r))}</span> },
  { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="font-semibold tabular-nums">{formatUGX(amountOf(r))}</span> },
];

const loanColumns: Column<ActivityRow>[] = [
  ...baseColumns,
  { key: 'payback', header: 'Payback', align: 'right', render: (r) => <span className="tabular-nums">{formatUGX(r.payback)}</span> },
  { key: 'duration', header: 'Duration', render: (r) => (r.duration ? `${r.duration} days` : '—') },
  {
    key: 'status',
    header: 'Status',
    render: (r) => <Badge tone={r.status === 'ongoing' ? 'amber' : r.status === 'paid' ? 'accent' : 'slate'}>{String(r.status ?? '—')}</Badge>,
  },
];

export default function MemberActivity({ memberId }: { memberId: string | number }) {
  const [tab, setTab] = useState<Tab>('deposits');
  const [activity, setActivity] = useState<MemberActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.post<MemberActivityResponse>(`${SERVER_URL}/get_members_activity.php`, { member_id: memberId });
      if (data.status === 'success') {
        setActivity(data);
      } else {
        setError(data.message || 'Could not load activity.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => {
    load();
  }, [load]);

  // Dates come in mixed formats (dd:mm:YYYY, YYYY-mm-dd …), so sort by the parsed time, newest first.
  const timeOf = (r: ActivityRow) => parseServerDate(dateOf(r))?.date.getTime() ?? 0;
  const rows = [...(activity?.[tab] ?? [])].sort((a, b) => timeOf(b) - timeOf(a));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Group activity"
        description="Every deposit, withdrawal and loan on your group's account."
        actions={
          <Button variant="outline" onClick={load} loading={loading} leftIcon={<RefreshCw className="h-4 w-4" />}>
            Refresh
          </Button>
        }
      />

      {error && <Alert tone="error">{error}</Alert>}

      <Card className="overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                '-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition',
                tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800',
              )}
            >
              {t.label}
              {activity && <span className="ml-1.5 text-xs text-slate-400">{activity[t.id]?.length ?? 0}</span>}
            </button>
          ))}
        </div>
        <DataTable
          columns={
            tab === 'loans'
              ? loanColumns
              : tab === 'deposits'
                ? [
                    ...baseColumns,
                    { key: 'via', header: 'Via', render: (r) => <span className="text-slate-600">{channelLabel(r.channel) ?? '—'}</span> },
                  ]
                : baseColumns
          }
          rows={rows}
          rowKey={(r, i) => String(r.id ?? i)}
          loading={loading}
          empty={<EmptyState title={`No ${tabs.find((t) => t.id === tab)?.label.toLowerCase()} yet`} />}
        />
      </Card>
    </div>
  );
}
