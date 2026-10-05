import type { ReactNode } from 'react';
import { cn } from '../../lib/format';
import { Card } from './Card';
import { toneSoft, type Tone } from './tones';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  hint?: ReactNode;
  badge?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export default function StatCard({ label, value, icon, tone = 'brand', hint, badge, footer, className }: StatCardProps) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          {icon && (
            <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset', toneSoft[tone])}>
              {icon}
            </div>
          )}
        </div>
        <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
        {(hint || badge) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            {badge}
            {hint && <span>{hint}</span>}
          </div>
        )}
      </div>
      {footer && <div className="border-t border-slate-100 px-5 py-3">{footer}</div>}
    </Card>
  );
}
