import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/format';

interface OptionCardProps {
  selected: boolean;
  onSelect: () => void;
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  disabled?: boolean;
}

export default function OptionCard({ selected, onSelect, icon, title, description, meta, disabled }: OptionCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-4 rounded-xl border p-4 text-left transition',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        selected
          ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      {icon && (
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            selected ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600',
          )}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-900">{title}</span>
        {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
      </span>
      {meta && <span className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">{meta}</span>}
      <span
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
          selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300',
        )}
      >
        {selected && <Check className="h-3 w-3" />}
      </span>
    </button>
  );
}
