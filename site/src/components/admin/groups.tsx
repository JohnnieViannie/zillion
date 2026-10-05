import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ChevronRight, RefreshCw, Search, UsersRound } from 'lucide-react';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Avatar, Button, Card, DataTable, EmptyState, type Column } from '../ui';
import { formatUGX, toNumber } from '../../lib/format';
import { SERVER_URL } from '../../lib/user';
import type { AdminGroup } from '../../types';

const columns: Column<AdminGroup>[] = [
  {
    key: 'owner',
    header: 'Group owner',
    primary: true,
    render: (g) => (
      <div className="flex items-center gap-3">
        <Avatar name={g.group_name} size="sm" />
        <p className="truncate font-medium text-slate-900">{g.group_name || 'Unnamed group'}</p>
      </div>
    ),
  },
  { key: 'members', header: 'Members', align: 'right', render: (g) => <span className="tabular-nums">{g.member_count ?? 0}</span> },
  { key: 'deposits', header: 'Total deposits', align: 'right', render: (g) => <span className="tabular-nums">{formatUGX(g.total_deposit)}</span> },
  { key: 'withdrawals', header: 'Total withdrawals', align: 'right', render: (g) => <span className="tabular-nums">{formatUGX(g.total_withdraw)}</span> },
  {
    key: 'unallocatedDeposits',
    header: 'Unallocated deposits',
    align: 'right',
    render: (g) => (
      <span className={toNumber(g.total_non_allocated) > 0 ? 'font-semibold text-amber-700 tabular-nums' : 'text-slate-500 tabular-nums'}>
        {formatUGX(g.total_non_allocated)}
      </span>
    ),
  },
  {
    key: 'open',
    header: '',
    align: 'right',
    actions: true,
    render: () => (
      <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">
        Manage <ChevronRight className="h-4 w-4" />
      </span>
    ),
  },
];

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-5 py-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}

export default function AdminGroups() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get(`${SERVER_URL}/get_group.php`);
      if (data.status === 'success') {
        const normalized: AdminGroup[] = (data.groups ?? []).map((g: AdminGroup) => ({
          ...g,
          members: g.members ?? [],
          user_id: g.user_id ?? g.members?.[0]?.group_id,
          member_count: g.member_count ?? g.members?.length ?? 0,
        }));
        setGroups(normalized);
      } else {
        setError(data.message || 'Could not load groups.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.group_name.toLowerCase().includes(q) ||
        g.members.some((m) => `${m.full_name} ${m.email} ${m.phone}`.toLowerCase().includes(q)),
    );
  }, [groups, query]);

  const totalMembers = groups.reduce((sum, g) => sum + toNumber(g.member_count), 0);
  const totalUnallocated = groups.reduce((sum, g) => sum + toNumber(g.total_non_allocated), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Groups"
        description="Every savings group, its members and what still needs allocating. To start a new group, open a user from Users and choose Group."
        actions={
          <Button variant="outline" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>
            Refresh
          </Button>
        }
      />

      {error && <Alert tone="error">{error}</Alert>}

      <Card className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Summary label="Groups" value={String(groups.length)} />
        <Summary label="Members" value={String(totalMembers)} />
        <Summary label="Unallocated deposits" value={formatUGX(totalUnallocated)} />
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search groups or members"
              className="form-input h-10 w-full rounded-xl border-slate-300 pl-9 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
            />
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={filtered}
          rowKey={(g, i) => g.user_id ?? i}
          loading={loading}
          onRowClick={(g) => g.user_id !== undefined && navigate(`/admin/groups/${g.user_id}`, { state: { name: g.group_name } })}
          empty={
            <EmptyState
              icon={<UsersRound className="h-6 w-6" />}
              title={query ? 'No matching groups' : 'No groups yet'}
              description={query ? 'Try a different name, email or phone number.' : 'Groups appear here once an account holder adds members.'}
            />
          }
        />
      </Card>
    </div>
  );
}
