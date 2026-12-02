import type { MouseEvent, ReactNode } from 'react';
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
  /** Makes the whole card clickable. */
  onClick?: () => void;
}

/**
 * True when a click inside a clickable card came from one of its own controls, or from a
 * modal a control opened (portals bubble through React but are not in the card's DOM).
 * Those clicks belong to the control, not to the card.
 */
function fromControl(e: MouseEvent<HTMLElement>) {
  const target = e.target as HTMLElement;
  if (!e.currentTarget.contains(target)) return true;
  const control = target.closest('button, a, input, select, textarea, label, [role="switch"]');
  return !!control && control !== e.currentTarget;
}

export default function StatCard({ label, value, icon, tone = 'brand', hint, badge, footer, className, onClick }: StatCardProps) {
  return (
    <Card
      className={cn('flex flex-col', onClick && 'cursor-pointer transition hover:border-brand-300 hover:shadow-md', className)}
      onClick={onClick ? (e: MouseEvent<HTMLElement>) => !fromControl(e) && onClick() : undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())
          : undefined
      }
    >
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
      {footer && (
        <div className="border-t border-slate-100 px-5 py-3">{footer}</div>
      )}
    </Card>
  );
}
