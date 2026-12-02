import type { ReactNode } from 'react';
import { cn } from '../../lib/format';
import EmptyState from './EmptyState';
import Skeleton from './Skeleton';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T, index: number) => ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  /** Rendered as the card heading on small screens. */
  primary?: boolean;
  /** Rendered as the card footer on small screens (e.g. row actions). */
  actions?: boolean;
  /** Only shown in the desktop table; left out of the mobile cards. */
  desktopOnly?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey?: (row: T, index: number) => string | number;
  onRowClick?: (row: T) => void;
  loading?: boolean;
  empty?: ReactNode;
  className?: string;
}

const alignClass = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

export default function DataTable<T>({
  columns,
  rows,
  rowKey = (_, i) => i,
  onRowClick,
  loading,
  empty,
  className,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="space-y-3 p-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return <>{empty ?? <EmptyState title="Nothing here yet" description="Records will appear here once available." />}</>;
  }

  const primary = columns.filter((c) => c.primary);
  const actions = columns.filter((c) => c.actions);
  const details = columns.filter((c) => !c.primary && !c.actions && !c.desktopOnly);

  return (
    <div className={className}>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500',
                    alignClass[col.align ?? 'left'],
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((row, i) => (
              <tr
                key={rowKey(row, i)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn('transition-colors hover:bg-slate-50/70', onRowClick && 'cursor-pointer')}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'whitespace-nowrap px-5 py-3.5 text-slate-700',
                      alignClass[col.align ?? 'left'],
                      col.className,
                    )}
                  >
                    {col.render(row, i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-100 md:hidden">
        {rows.map((row, i) => (
          <li
            key={rowKey(row, i)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn('space-y-3 px-4 py-4 transition-colors', onRowClick && 'cursor-pointer active:bg-slate-100')}
          >
            {primary.length > 0 && (
              <div className="space-y-1">
                {primary.map((col) => (
                  <div key={col.key}>{col.render(row, i)}</div>
                ))}
              </div>
            )}
            {details.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                {details.map((col) => (
                  <div key={col.key} className="min-w-0">
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{col.header}</dt>
                    <dd className="mt-0.5 truncate text-sm text-slate-700">{col.render(row, i)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {actions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                {actions.map((col) => (
                  <div key={col.key} className="contents">
                    {col.render(row, i)}
                  </div>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
