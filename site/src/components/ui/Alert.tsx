import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { cn } from '../../lib/format';

type AlertTone = 'info' | 'success' | 'warning' | 'error';

interface AlertProps {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const styles: Record<AlertTone, { box: string; icon: ReactNode }> = {
  info: { box: 'border-brand-200 bg-brand-50 text-brand-800', icon: <Info className="h-5 w-5 text-brand-600" /> },
  success: { box: 'border-accent-200 bg-accent-50 text-accent-800', icon: <CheckCircle2 className="h-5 w-5 text-accent-600" /> },
  warning: { box: 'border-amber-200 bg-amber-50 text-amber-800', icon: <TriangleAlert className="h-5 w-5 text-amber-600" /> },
  error: { box: 'border-rose-200 bg-rose-50 text-rose-800', icon: <AlertCircle className="h-5 w-5 text-rose-600" /> },
};

export default function Alert({ tone = 'info', title, children, onDismiss, className }: AlertProps) {
  const s = styles[tone];
  return (
    <div className={cn('flex gap-3 rounded-xl border px-4 py-3 text-sm', s.box, className)} role="alert">
      <span className="mt-px shrink-0">{s.icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5', 'break-words')}>{children}</div>}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="shrink-0 opacity-60 hover:opacity-100" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
