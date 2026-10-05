import { useCallback, useEffect, useState, type ReactNode } from 'react';
import axios from 'axios';
import { ArrowDownToLine, ArrowUpFromLine, RefreshCw, UserPlus, Users } from 'lucide-react';
import { PageHeader } from '../layout/DashboardLayout';
import AddMemberModal from './AddMemberModal';
import AllocateModal from './AllocateModal';
import MemberDetailModal from './MemberDetailModal';
import { Alert, Avatar, Button, Card, DataTable, EmptyState, type Column } from '../ui';
import { formatDate, formatUGX, toNumber } from '../../lib/format';
import { SERVER_URL } from '../../lib/user';
import type { GroupMember, GroupMembersResponse } from '../../types';

const columns: Column<GroupMember>[] = [
  {
    key: 'name',
    header: 'Member',
    primary: true,
    render: (m) => (
      <div className="flex items-center gap-3">
        <Avatar name={m.full_name} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{m.full_name}</p>
          <p className="truncate text-xs text-slate-500">{m.email || m.phone}</p>
        </div>
      </div>
    ),
  },
  { key: 'deposits', header: 'Total deposits', align: 'right', render: (m) => <span className="tabular-nums">{formatUGX(m.total_deposits)}</span> },
  { key: 'withdrawals', header: 'Total withdrawals', align: 'right', render: (m) => <span className="tabular-nums">{formatUGX(m.total_withdrawals)}</span> },
  {
    key: 'balance',
    header: 'Available balance',
    align: 'right',
    render: (m) => <span className="font-semibold text-slate-900 tabular-nums">{formatUGX(m.total_savings_available)}</span>,
  },
  { key: 'joined', header: 'Joined', align: 'right', render: (m) => <span className="text-slate-500">{formatDate(m.created)}</span> },
];

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-5 py-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}

interface GroupManagerProps {
  groupId: string | number | undefined;
  title?: ReactNode;
  description?: ReactNode;
  headerExtra?: ReactNode;
}

export default function GroupManager({
  groupId,
  title = 'Group',
  description = 'Manage your members and share deposits and withdrawals between them.',
  headerExtra,
}: GroupManagerProps) {
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [unallocatedDeposits, setUnallocatedDeposits] = useState(0);
  const [unallocatedWithdrawals, setUnallocatedWithdrawals] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [allocate, setAllocate] = useState<'deposit' | 'withdraw' | null>(null);
  const [selected, setSelected] = useState<GroupMember | null>(null);

  const load = useCallback(async () => {
    setError('');
    if (!groupId) {
      setError('Group not found.');
      setLoading(false);
      return;
    }
    try {
      const { data } = await axios.get<GroupMembersResponse>(`${SERVER_URL}/get_members.php`, {
        params: { user_id: groupId },
      });
      if (data.status === 'success') {
        setMembers(data.members ?? []);
        setUnallocatedDeposits(toNumber(data.total_non_allocated));
        setUnallocatedWithdrawals(toNumber(data.total_non_allocated_withdraw));
      } else if (data.message?.toLowerCase().includes('no members')) {
        setMembers([]);
      } else {
        setError(data.message || 'Could not load your group.');
      }
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  const totalBalance = members.reduce((sum, m) => sum + toNumber(m.total_savings_available), 0);
  const hasMembers = members.length > 0;

  return (
    <div className="space-y-6">
      {headerExtra}
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button onClick={() => setAddOpen(true)} leftIcon={<UserPlus className="h-4 w-4" />}>
            Add member
          </Button>
        }
      />

      {error && (
        <Alert tone="error" title="Something went wrong">
          {error}{' '}
          <button type="button" onClick={load} className="inline-flex items-center gap-1 font-semibold underline">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </Alert>
      )}

      <Card className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Summary label="Members" value={String(members.length)} />
        <div className="flex items-center justify-between gap-3 pr-5">
          <Summary label="Unallocated deposits" value={formatUGX(unallocatedDeposits)} />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAllocate('deposit')}
            disabled={!hasMembers || unallocatedDeposits <= 0}
            leftIcon={<ArrowDownToLine className="h-4 w-4" />}
          >
            Allocate
          </Button>
        </div>
        <div className="flex items-center justify-between gap-3 pr-5">
          <Summary label="Unallocated withdrawals" value={formatUGX(unallocatedWithdrawals)} />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setAllocate('withdraw')}
            disabled={!hasMembers || unallocatedWithdrawals <= 0}
            leftIcon={<ArrowUpFromLine className="h-4 w-4" />}
          >
            Allocate
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <p className="font-semibold text-slate-900">Members</p>
            <p className="text-sm text-slate-500">Combined balance {formatUGX(totalBalance)}</p>
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={members}
          rowKey={(m) => m.id}
          loading={loading}
          onRowClick={setSelected}
          empty={
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No members yet"
              description="Add the people who save with you, then allocate deposits and withdrawals to each of them."
              action={
                <Button onClick={() => setAddOpen(true)} leftIcon={<UserPlus className="h-4 w-4" />}>
                  Add your first member
                </Button>
              }
            />
          }
        />
      </Card>

      <AddMemberModal groupId={groupId} open={addOpen} onClose={() => setAddOpen(false)} onAdded={load} />
      <AllocateModal
        groupId={groupId}
        kind={allocate ?? 'deposit'}
        open={allocate !== null}
        onClose={() => setAllocate(null)}
        onAllocated={load}
        members={members}
        available={allocate === 'withdraw' ? unallocatedWithdrawals : unallocatedDeposits}
      />
      <MemberDetailModal member={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
