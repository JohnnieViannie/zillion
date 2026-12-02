import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import { friendlyRelworx } from '../../lib/relworx';
import { cn } from '../../lib/format';

export type PaymentResult =
  | { state: 'waiting'; title?: string; message: string }
  | { state: 'success' | 'error' | 'pending'; title?: string; message: string; relworxMessage?: string | null; details?: [string, string][] };

const look = {
  waiting: { icon: Loader2, ring: 'bg-brand-50 text-brand-600', title: 'Waiting for Relworx…' },
  success: { icon: CheckCircle2, ring: 'bg-accent-50 text-accent-600', title: 'Successful' },
  error: { icon: XCircle, ring: 'bg-rose-50 text-rose-600', title: 'Not successful' },
  pending: { icon: Clock, ring: 'bg-amber-50 text-amber-600', title: 'Still processing' },
} as const;

/**
 * One modal for every Relworx money movement (deposits, loan payments, withdrawals, loan payouts).
 * While waiting it cannot be closed; afterwards it shows Relworx's own answer so nobody keeps waiting.
 */
export default function PaymentResultModal({ result, onClose }: { result: PaymentResult | null; onClose: () => void }) {
  const [seconds, setSeconds] = useState(0);
  const waiting = result?.state === 'waiting';

  useEffect(() => {
    if (!waiting) return;
    setSeconds(0);
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [waiting]);

  if (!result) return null;
  const l = look[result.state];
  const Icon = l.icon;
  const relworx = result.state !== 'waiting' ? result.relworxMessage : null;
  const friendly = friendlyRelworx(relworx) ?? friendlyRelworx(result.message);

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!waiting}
      size="sm"
      footer={waiting ? undefined : <Button onClick={onClose}>Done</Button>}
    >
      <div className="flex flex-col items-center py-4 text-center" role="status" aria-live="polite">
        <span className={cn('flex h-14 w-14 items-center justify-center rounded-full', l.ring)}>
          <Icon className={cn('h-7 w-7', waiting && 'animate-spin')} />
        </span>
        <p className="mt-4 font-display text-lg font-semibold text-slate-900">{result.title ?? l.title}</p>
        {friendly && result.state === 'error' && <p className="mt-1 max-w-sm text-sm font-medium text-slate-800">{friendly}</p>}
        <p className="mt-1 max-w-sm text-sm text-slate-500">{result.message}</p>

        {waiting && (
          <p className="mt-3 text-xs tabular-nums text-slate-400">
            {seconds}s · please keep this page open
          </p>
        )}

        {relworx && relworx !== result.message && (
          <p className="mt-3 max-w-sm rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-600">Relworx said:</span> {relworx}
          </p>
        )}

        {result.state !== 'waiting' && result.details && result.details.length > 0 && (
          <dl className="mt-4 w-full divide-y divide-slate-100 rounded-xl border border-slate-200 text-left text-sm">
            {result.details.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 px-4 py-2">
                <dt className="text-slate-500">{k}</dt>
                <dd className="break-all font-medium text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {result.state === 'pending' && (
          <p className="mt-3 flex max-w-sm items-start gap-1.5 text-left text-xs text-amber-700">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Do not pay again yet. Check your mobile money messages, then refresh this page in a few minutes.
          </p>
        )}
      </div>
    </Modal>
  );
}
