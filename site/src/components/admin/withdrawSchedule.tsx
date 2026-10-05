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
  toLocalInput,
} from '../../lib/withdrawSchedule';
import type { WithdrawScheduleRow } from '../../types';

const nowInKampala = () => new Date().toLocaleString('sv-SE', { timeZone: 'Africa/Kampala' }).slice(0, 16).replace(' ', 'T');

function CycleCard({ row, serverNow, onSaved }: { row: WithdrawScheduleRow; serverNow?: string; onSaved: () => void }) {
  const [opensAt, setOpensAt] = useState(toLocalInput(row.opens_at));
  const [closesAt, setClosesAt] = useState(toLocalInput(row.closes_at));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setOpensAt(toLocalInput(row.opens_at));
    setClosesAt(toLocalInput(row.closes_at));
  }, [row.opens_at, row.closes_at]);

  const opens = useCountdown(row.opens_at, serverNow);
  const closes = useCountdown(row.closes_at, serverNow);
  const isOpen = !!opens?.done && !closes?.done;

  const dirty = opensAt !== toLocalInput(row.opens_at) || closesAt !== toLocalInput(row.closes_at);

  const save = async (nextOpens = opensAt, nextCloses = closesAt) => {
    setError('');
    setSaved(false);
    if (nextOpens && nextCloses && nextCloses <= nextOpens) {
      setError('The closing time must be after the opening time.');
      return;
    }
    setSaving(true);
    try {
      const res = await saveWithdrawSchedule(row.cycle, nextOpens, nextCloses);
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

  let status: React.ReactNode = <Badge tone="slate">Not scheduled</Badge>;
  if (isOpen) {
    status = (
      <Badge tone="accent" dot>
        Open{closes ? ` · closes in ${formatCountdown(closes)}` : ''}
      </Badge>
    );
  } else if (opens && !opens.done) {
    status = <Badge tone="brand">Opens in {formatCountdown(opens)}</Badge>;
  } else if (closes?.done) {
    status = <Badge tone="slate">Closed</Badge>;
  }

  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">{cycleLabel(row.cycle)} cycle</h3>
          <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-slate-500">
            <Users className="h-4 w-4" />
            {row.member_count} {row.member_count === 1 ? 'member' : 'members'}
          </p>
        </div>
        {status}
      </div>

      <div className="flex-1 space-y-4 p-5">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-slate-500">Opens</dt>
            <dd className="font-medium text-slate-900">{formatScheduleDate(row.opens_at)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Closes</dt>
            <dd className="font-medium text-slate-900">{row.closes_at ? formatScheduleDate(row.closes_at) : 'No end date'}</dd>
          </div>
        </dl>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Opens at" type="datetime-local" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} />
          <Input
            label="Closes at"
            type="datetime-local"
            value={closesAt}
            min={opensAt || undefined}
            onChange={(e) => setClosesAt(e.target.value)}
            hint="Leave empty to keep it open until you close it."
          />
        </div>

        {error && <Alert tone="error">{error}</Alert>}
        {saved && !dirty && <Alert tone="success">Schedule saved. Members see the new countdown on their next visit.</Alert>}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3">
        {isOpen && (
          <Button variant="outline" onClick={() => save(toLocalInput(row.opens_at), nowInKampala())} disabled={saving}>
            Close now
          </Button>
        )}
        {(row.opens_at || row.closes_at) && (
          <Button variant="ghost" onClick={() => save('', '')} disabled={saving}>
            Clear
          </Button>
        )}
        <Button onClick={() => save()} loading={saving} disabled={!dirty}>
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
        description="Members withdraw once a year, in either the April or the October cycle. Set when each window opens and closes; members see a countdown and the Withdraw button turns on automatically. Times are in East Africa Time."
        actions={
          <Button variant="outline" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>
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
            <CycleCard key={row.cycle} row={row} serverNow={serverNow} onSaved={load} />
          ))}
        </div>
      )}

      <Alert tone="info">
        Assign members to a cycle from the Users page. New members join the October cycle by default.
      </Alert>
    </div>
  );
}
