import { useState } from 'react';
import { Mail, Phone } from 'lucide-react';
import { Avatar, EmptyState, Modal } from '../ui';
import { cn, formatDateTime, formatUGX } from '../../lib/format';
import type { GroupMember, MemberTransaction } from '../../types';

interface MemberDetailModalProps {
  member: GroupMember | null;
  onClose: () => void;
}

type Tab = 'deposits' | 'withdrawals';

function TransactionRows({ rows, kind }: { rows: MemberTransaction[]; kind: Tab }) {
  if (rows.length === 0) {
    return <EmptyState title={`No ${kind} yet`} description={`Allocated ${kind} for this member will show here.`} />;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {rows.map((t) => (
        <li key={t.id} className="flex items-center justify-between py-3 text-sm">
          <span className="text-slate-500">{formatDateTime(t.created)}</span>
          <span className={cn('font-semibold tabular-nums', kind === 'deposits' ? 'text-accent-700' : 'text-slate-900')}>
            {kind === 'deposits' ? '+' : '−'}
            {formatUGX(t.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function MemberDetailModal({ member, onClose }: MemberDetailModalProps) {
  const [tab, setTab] = useState<Tab>('deposits');

  return (
    <Modal open={!!member} onClose={onClose} title="Member details" size="md">
      {member && (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar name={member.full_name} size="lg" />
            <div className="min-w-0 space-y-1">
              <p className="truncate font-display text-lg font-semibold text-slate-900">{member.full_name}</p>
              <p className="flex items-center gap-1.5 truncate text-sm text-slate-500">
                <Mail className="h-3.5 w-3.5" /> {member.email}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-slate-500">
                <Phone className="h-3.5 w-3.5" /> {member.phone}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-3">
            {[
              ['Deposits', member.total_deposits],
              ['Withdrawals', member.total_withdrawals],
              ['Balance', member.total_savings_available],
            ].map(([label, value]) => (
              <div key={label as string} className="rounded-xl border border-slate-200 px-3 py-3">
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="mt-1 truncate text-sm font-semibold text-slate-900 tabular-nums">{formatUGX(value)}</dd>
              </div>
            ))}
          </dl>

          <div>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {(['deposits', 'withdrawals'] as Tab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={cn(
                    'flex-1 rounded-lg py-2 text-sm font-medium capitalize transition',
                    tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="mt-2 max-h-72 overflow-y-auto">
              <TransactionRows
                kind={tab}
                rows={tab === 'deposits' ? member.deposit_transactions ?? [] : member.withdraw_transactions ?? []}
              />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
