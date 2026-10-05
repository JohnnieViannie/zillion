import { Check } from 'lucide-react';
import { cn } from '../../lib/format';

interface StepperProps {
  steps: string[];
  current: number;
  className?: string;
}

export default function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol className={cn('mb-6 flex items-center gap-2', className)}>
      {steps.map((label, i) => {
        const index = i + 1;
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className={cn('flex items-center gap-2', i < steps.length - 1 && 'flex-1')}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition',
                  done && 'bg-brand-600 text-white',
                  active && 'bg-brand-600 text-white ring-4 ring-brand-100',
                  !done && !active && 'bg-slate-100 text-slate-500',
                )}
              >
                {done ? <Check className="h-4 w-4" /> : index}
              </span>
              <span
                className={cn(
                  'hidden text-xs font-medium sm:block',
                  active ? 'text-slate-900' : 'text-slate-500',
                )}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <span className={cn('h-px flex-1 rounded', done ? 'bg-brand-500' : 'bg-slate-200')} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
