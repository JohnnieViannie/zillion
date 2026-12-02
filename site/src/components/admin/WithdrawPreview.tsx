import { useEffect, useState } from 'react';
import axios from 'axios';
import { formatUGX } from '../../lib/format';
import { SERVER_URL } from '../../lib/user';

type Lookup =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'found'; name: string; balance: number }
  | { kind: 'missing'; message: string };

/**
 * Shows who the member is, their current balance, and what is left after the withdrawal.
 * Balance uses the same formula as addWithdraw.php / OflineWithdraw.php (deposits + interest - withdrawals),
 * read from search.php.
 */
function WithdrawPreview({ phone, amount }: { phone: string; amount: string }) {
  const [lookup, setLookup] = useState<Lookup>({ kind: 'idle' });

  useEffect(() => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) {
      setLookup({ kind: 'idle' });
      return;
    }
    let cancelled = false;
    setLookup({ kind: 'loading' });
    const t = window.setTimeout(async () => {
      try {
        const { data } = await axios.post(`${SERVER_URL}/search.php`, { query: phone });
        if (cancelled) return;
        if (data?.status === 'success' && data.data?.userDetails) {
          const d = data.data.userDetails;
          const name = [d.first_name, d.last_name].filter(Boolean).join(' ') || d.email || 'Member';
          setLookup({ kind: 'found', name, balance: Number(data.data.total_balance) || 0 });
        } else {
          setLookup({ kind: 'missing', message: data?.message || 'No member found for this number.' });
        }
      } catch (err) {
        if (cancelled) return;
        const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
        setLookup({ kind: 'missing', message: message || 'Could not look up this member.' });
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [phone]);

  if (lookup.kind === 'idle') return null;
  if (lookup.kind === 'loading') return <p className="text-xs text-slate-500">Looking up member…</p>;
  if (lookup.kind === 'missing') return <p className="text-xs text-rose-600">{lookup.message}</p>;

  const value = parseFloat(amount) || 0;
  const after = lookup.balance - value;
  const rows: [string, string, string?][] = [
    ['Member', lookup.name],
    ['Current balance', formatUGX(lookup.balance)],
    ['Withdrawal', value > 0 ? `− ${formatUGX(value)}` : '—'],
  ];

  return (
    <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between px-4 py-2">
          <dt className="text-slate-500">{k}</dt>
          <dd className="font-medium text-slate-900 tabular-nums">{v}</dd>
        </div>
      ))}
      <div className="flex items-center justify-between bg-slate-50 px-4 py-2">
        <dt className="font-medium text-slate-700">Balance after</dt>
        <dd className={`font-semibold tabular-nums ${after < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
          {formatUGX(after)}
          {after < 0 && <span className="ml-1 text-xs font-normal">(not enough balance)</span>}
        </dd>
      </div>
    </dl>
  );
}

export default WithdrawPreview;
