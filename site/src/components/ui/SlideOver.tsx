import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/format';

interface SlideOverProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    icon?: ReactNode;
    children: ReactNode;
    actions?: ReactNode;
    width?: 'sm' | 'md' | 'lg';
}

/**
 * Right-side drawer on md+ screens, bottom sheet on small screens.
 * One component, one Escape handler, body scroll locked while open.
 */
export function SlideOver({ open, onClose, title, description, icon, children, actions, width = 'md' }: SlideOverProps) {
    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    const panelWidth = width === 'sm' ? 'sm:max-w-md' : width === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-xl';

    return (
        <div aria-hidden={!open} className={cn('fixed inset-0 z-50', open ? 'pointer-events-auto' : 'pointer-events-none')}>
            <div
                onClick={onClose}
                className={cn(
                    'absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-200',
                    open ? 'opacity-100' : 'opacity-0',
                )}
            />

            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className={cn(
                    'absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-white shadow-2xl transition-transform duration-300 ease-out',
                    'sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-full sm:rounded-none sm:rounded-l-2xl',
                    panelWidth,
                    open ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-y-0 sm:translate-x-full',
                )}
            >
                <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-slate-300 sm:hidden" />

                <header className="flex items-start gap-3 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4">
                    {icon && <div className="mt-0.5 rounded-xl bg-slate-100 p-2 text-slate-600">{icon}</div>}
                    <div className="min-w-0 flex-1">
                        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
                    </div>
                    {actions}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
            </div>
        </div>
    );
}