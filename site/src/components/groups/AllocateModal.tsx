import { useEffect, useState } from 'react';
import axios from 'axios';
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2 } from 'lucide-react';
import { Alert, Avatar, Button, Modal } from '../ui';
import { cn, formatUGX, toNumber } from '../../lib/format';
import { SERVER_URL } from '../../lib/user';
import type { GroupMember } from '../../types';

interface AllocateModalProps {
  groupId: string | number | undefined;
  kind: 'deposit' | 'withdraw';
  open: boolean;
  onClose: () => void;
  onAllocated: () => void;
  members: GroupMember[];
  available: number;
}

const config = {
  deposit: {
    title: 'Allocate deposits',
    endpoint: 'allocate_deposits.php',
    icon: ArrowDownToLine,
    success: 'Deposits allocated',
  },
  withdraw: {
    title: 'Allocate withdrawals',
    endpoint: 'allocate_withdraw.php',
    icon: ArrowUpFromLine,
    success: 'Withdrawals allocated',
  },
} as const;

export default function AllocateModal({ groupId, kind, open, onClose, onAllocated, members, available }: AllocateModalProps) {
  const c = config[kind];
  const Icon = c.icon;
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setAmounts({});
      setError('');
      setDone(false);
    }
  }, [open]);

  const allocated = Object.values(amounts).reduce((sum, v) => sum + toNumber(v), 0);
  const remaining = available - allocated;
  const memberLimit = (m: GroupMember) => (kind === 'withdraw' ? toNumber(m.total_savings_available) : Infinity);
  const overLimit = members.filter((m) => toNumber(amounts[String(m.id)]) > memberLimit(m));

  const splitEvenly = () => {
    if (members.length === 0) return;
    const share = Math.floor(available / members.length);
    const extra = available - share * members.length;
    setAmounts(Object.fromEntries(members.map((m, i) => [String(m.id), String(i === 0 ? share + extra : share)])));
  };

  const submit = async () => {
    setError('');
    if (allocated <= 0) {
      setError('Enter an amount for at least one member.');
      return;
    }
    if (allocated > available) {
      setError(`You've allocated ${formatUGX(allocated)}, which is more than the ${formatUGX(available)} available.`);
      return;
    }
    if (overLimit.length > 0) {
      setError(`${overLimit[0].full_name} doesn't have enough savings for that withdrawal.`);
      return;
    }
    const allocations = Object.fromEntries(
      Object.entries(amounts)
        .filter(([, v]) => toNumber(v) > 0)
        .map(([id, v]) => [id, toNumber(v)]),
    );
    setLoading(true);
    try {
      const { data } = await axios.post(`${SERVER_URL}/${c.endpoint}`, {
        user_id: groupId,
        total: available,
        allocations,
      });
      if (data.status === 'success') {
        setDone(true);
        onAllocated();
      } else {
        setError(data.message || 'Allocation failed. Please try again.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={c.title}
      description={`${formatUGX(available)} available to allocate`}
      icon={<Icon className="h-5 w-5" />}
      footer={
        done ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} loading={loading} disabled={available <= 0}>
              Save allocations
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="flex flex-col items-center py-6 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-50 text-accent-600">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <p className="mt-4 font-display text-lg font-semibold text-slate-900">{c.success}</p>
          <p className="mt-1 text-sm text-slate-500">{formatUGX(allocated)} has been shared across your members.</p>
        </div>
      ) : available <= 0 ? (
        <Alert tone="info">
          There's nothing to allocate right now. New {kind === 'deposit' ? 'deposits' : 'withdrawals'} on your account will
          appear here.
        </Alert>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-700">Amount per member</p>
            <button type="button" onClick={splitEvenly} className="text-sm font-medium text-brand-600 hover:text-brand-700">
              Split evenly
            </button>
          </div>

          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {members.map((m) => {
              const id = String(m.id);
              const limit = memberLimit(m);
              const tooMuch = toNumber(amounts[id]) > limit;
              return (
                <li key={id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={m.full_name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{m.full_name}</p>
                    <p className={cn('truncate text-xs', tooMuch ? 'text-rose-600' : 'text-slate-500')}>
                      {kind === 'withdraw' ? `Available ${formatUGX(limit)}` : `Balance ${formatUGX(m.total_savings_available)}`}
                    </p>
                  </div>
                  <div className="relative w-36 shrink-0">
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-medium text-slate-400">
                      UGX
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="0"
                      aria-label={`Amount for ${m.full_name}`}
                      value={amounts[id] ?? ''}
                      onChange={(e) => setAmounts({ ...amounts, [id]: e.target.value })}
                      className={cn(
                        'form-input h-10 w-full rounded-lg border-slate-300 pl-11 text-right text-sm tabular-nums focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15',
                        tooMuch && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15',
                      )}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-500">
              Allocated <span className="font-semibold text-slate-900 tabular-nums">{formatUGX(allocated)}</span> of{' '}
              {formatUGX(available)}
            </span>
            <span className={cn('font-medium tabular-nums', remaining < 0 ? 'text-rose-600' : 'text-slate-500')}>
              {remaining < 0 ? `${formatUGX(-remaining)} over` : `${formatUGX(remaining)} left`}
            </span>
          </div>

          {error && <Alert tone="error">{error}</Alert>}
        </div>
      )}
    </Modal>
  );
}
