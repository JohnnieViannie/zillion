import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Users } from 'lucide-react';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Badge, Button, Card, Input, Skeleton } from '../ui';
import useCountdown, { formatCountdown } from '../../hooks/useCountdown';
import {
  cycleLabel,
  fetchWithdrawSchedule,
  formatScheduleDate,
  saveWithdrawSchedule,
  setWithdrawalsEnabled,
  toLocalInput,
} from '../../lib/withdrawSchedule';
import type { WithdrawScheduleRow } from '../../types';

function CycleCard({
  row,
  serverNow,
  onSaved,
}: {
  row: WithdrawScheduleRow;
  serverNow?: string;
  onSaved: () => void;
}) {
  const [opensAt, setOpensAt] = useState(toLocalInput(row.opens_at));
  const [closesAt, setClosesAt] = useState(toLocalInput(row.closes_at));
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setOpensAt(toLocalInput(row.opens_at));
    setClosesAt(toLocalInput(row.closes_at));
  }, [row.opens_at, row.closes_at]);

  const opens = useCountdown(row.opens_at, serverNow);
  const closes = useCountdown(row.closes_at, serverNow);

  const dirty =
    opensAt !== toLocalInput(row.opens_at) ||
    closesAt !== toLocalInput(row.closes_at);

  // Save schedule dates ONLY. Never touches withdrawals_enabled.
  const save = async () => {
    setError('');
    setSaved(false);
    if (opensAt && closesAt && closesAt <= opensAt) {
      setError('The closing time must be after the opening time.');
      return;
    }
    setSaving(true);
    try {
      const res = await saveWithdrawSchedule(row.cycle, opensAt, closesAt);
      if (res.status === 'success') {
        setSaved(true);
        onSaved();
      } else {
        setError(res.message || 'Could not save the schedule.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Toggle withdrawals ON/OFF. Independent of schedule.
  const toggle = async () => {
    setError('');
    setToggling(true);
    try {
      const res = await setWithdrawalsEnabled(row.cycle, !row.withdrawals_enabled);
      if (res.status === 'success') {
        onSaved();
      } else {
        setError(res.message || 'Could not change withdrawal status.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setToggling(false);
    }
  };

  let status: React.ReactNode;
  if (row.withdrawals_enabled) {
    status = (
      <Badge tone="accent" dot>
        ON{closes && !closes.done ? ` · closes in ${formatCountdown(closes)}` : ''}
      </Badge>
    );
  } else {
    status = <Badge tone="slate">OFF</Badge>;
  }

  return (
    <Card
      className={`flex flex-col border-t-4 ${row.cycle === 'april' ? 'border-t-sky-500' : 'border-t-amber-500'
        }`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            {cycleLabel(row.cycle)} cycle
          </h3>
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-slate-500">
            <Users className="h-4 w-4" />
            {row.member_count} {row.member_count === 1 ? 'member' : 'members'}
          </p>
        </div>
        {status}
      </div>

      {/* ===== ADMIN SWITCH: independent of schedule ===== */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Withdrawals are {row.withdrawals_enabled ? 'ON' : 'OFF'}
          </p>
          <p className="text-xs text-slate-500">
            Only you control this. The schedule below never turns it on automatically.
          </p>
        </div>
        <Button
          variant={row.withdrawals_enabled ? 'outline' : 'primary'}
          onClick={toggle}
          loading={toggling}
        >
          {row.withdrawals_enabled ? 'Turn OFF withdrawals' : 'Turn ON withdrawals'}
        </Button>
      </div>

      {/* ===== SCHEDULE: display only, does not affect switch ===== */}
      <div className="flex-1 space-y-4 p-5">
        <div>
          <h4 className="text-sm font-semibold text-slate-700">
            Schedule (shown to members)
          </h4>
          <p className="text-xs text-slate-500">
            View-only countdown. Saving dates here does <strong>not</strong> turn
            withdrawals on or off.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-slate-500">Opens</dt>
            <dd className="font-medium text-slate-900">
              {formatScheduleDate(row.opens_at)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Closes</dt>
            <dd className="font-medium text-slate-900">
              {row.closes_at ? formatScheduleDate(row.closes_at) : 'No end date'}
            </dd>
          </div>
        </dl>

        {!row.withdrawals_enabled && opens && !opens.done && (
          <Alert tone="info">
            Members see: “Opens in {formatCountdown(opens)}”. Withdrawals stay
            off until you turn them on.
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Opens at"
            type="datetime-local"
            value={opensAt}
            onChange={(e) => setOpensAt(e.target.value)}
          />
          <Input
            label="Closes at"
            type="datetime-local"
            value={closesAt}
            min={opensAt || undefined}
            onChange={(e) => setClosesAt(e.target.value)}
            hint="Leave empty to show an open-ended countdown. A typical window is two weeks."
          />
        </div>

        {opensAt && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const start = new Date(opensAt);
              if (Number.isNaN(start.getTime())) return;
              start.setDate(start.getDate() + 14);
              const pad = (n: number) => String(n).padStart(2, '0');
              setClosesAt(
                `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(
                  start.getDate(),
                )}T${pad(start.getHours())}:${pad(start.getMinutes())}`,
              );
            }}
          >
            Close 2 weeks after opening
          </Button>
        )}

        {error && <Alert tone="error">{error}</Alert>}
        {saved && !dirty && (
          <Alert tone="success">
            Schedule saved. Members see the new countdown on their next visit.
          </Alert>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">
        <Button onClick={save} loading={saving} disabled={!dirty}>
          Save schedule
        </Button>
      </div>
    </Card>
  );
}

export default function WithdrawSchedule() {
  const [rows, setRows] = useState<WithdrawScheduleRow[]>([]);
  const [serverNow, setServerNow] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchWithdrawSchedule();
      if (res.status === 'success') {
        setRows(res.schedule ?? []);
        setServerNow(res.server_now);
      } else {
        setError(res.message || 'Could not load the withdrawal schedule.');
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Withdrawal schedule"
        description=""
        actions={
          <Button
            variant="outline"
            onClick={load}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Refresh
          </Button>
        }
      />

      {error && <Alert tone="error">{error}</Alert>}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {rows.map((row) => (
            <CycleCard
              key={row.cycle}
              row={row}
              serverNow={serverNow}
              onSaved={load}
            />
          ))}
        </div>
      )}

      <Alert tone="info">
        Assign members to a cycle from the Users page. New members join the
        October cycle by default.
      </Alert>
    </div>
  );
}