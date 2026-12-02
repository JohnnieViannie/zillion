import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Briefcase, HandCoins, Landmark, Receipt } from 'lucide-react';
import { Card, CardHeader, EmptyState, Button } from './ui';
import { cn, formatNumber, formatWhen, capitalize, channelLabel } from '../lib/format';
import type { Transaction } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
}

type Kind = { icon: React.ReactNode; chip: string; sign: '+' | '-' | ''; amount: string };

const kinds: Record<string, Kind> = {
  deposit: { icon: <ArrowDownLeft className="h-4 w-4" />, chip: 'bg-accent-50 text-accent-600', sign: '+', amount: 'text-accent-700' },
  withdrawal: { icon: <ArrowUpRight className="h-4 w-4" />, chip: 'bg-slate-100 text-slate-600', sign: '-', amount: 'text-slate-900' },
  withdraw: { icon: <ArrowUpRight className="h-4 w-4" />, chip: 'bg-slate-100 text-slate-600', sign: '-', amount: 'text-slate-900' },
  loan: { icon: <Landmark className="h-4 w-4" />, chip: 'bg-brand-50 text-brand-600', sign: '+', amount: 'text-brand-700' },
  'loan payment': { icon: <HandCoins className="h-4 w-4" />, chip: 'bg-peach-100 text-peach-600', sign: '-', amount: 'text-slate-900' },
  investment: { icon: <Briefcase className="h-4 w-4" />, chip: 'bg-sky-50 text-sky-600', sign: '', amount: 'text-slate-900' },
};

const fallback: Kind = { icon: <Receipt className="h-4 w-4" />, chip: 'bg-slate-100 text-slate-600', sign: '', amount: 'text-slate-900' };

const PAGE = 8;

const TransactionList: React.FC<TransactionListProps> = ({ transactions }) => {
  const [visible, setVisible] = useState(PAGE);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Recent transactions"
        description={transactions.length ? `${transactions.length} transaction${transactions.length > 1 ? 's' : ''} in total` : undefined}
      />
      <div className="mt-3 flex-1">
        {transactions.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title="No transactions yet"
            description="Make a deposit, withdrawal or get a loan to see your transaction history here."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {transactions.slice(0, visible).map((transaction, index) => {
              const typeKey = transaction.transaction_type.toLowerCase();
              const kind = kinds[typeKey] ?? fallback;
              return (
                <li key={transaction.id ?? index} className="flex items-center gap-3.5 px-5 py-3.5 sm:px-6">
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', kind.chip)}>{kind.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {capitalize(transaction.type || transaction.transaction_type)}
                      {channelLabel(transaction.channel) && (
                        <span className="ml-2 text-xs font-medium text-slate-500">{channelLabel(transaction.channel)}</span>
                      )}
                    </p>
                    <p className="truncate text-xs text-slate-500">{formatWhen(transaction.created)}</p>
                  </div>
                  <p className={cn('shrink-0 text-sm font-semibold tabular-nums', kind.amount)}>
                    {kind.sign}UGX {formatNumber(transaction.amount)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {visible < transactions.length && (
        <div className="border-t border-slate-100 p-3 text-center">
          <Button variant="ghost" size="sm" onClick={() => setVisible((v) => v + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </Card>
  );
};

export default TransactionList;
