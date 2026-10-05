import { NavLink } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '../../lib/format';
import type { NavItem } from './Sidebar';

interface BottomNavProps {
  items: NavItem[];
  onMoreClick?: () => void;
}

const itemClass = (active: boolean) =>
  cn(
    'flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition',
    active ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800',
  );

export default function BottomNav({ items, onMoreClick }: BottomNavProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-lg">
        {items.map(({ label, to, icon: Icon, end }) => (
          <li key={to} className="flex flex-1">
            <NavLink to={to} end={end} className={({ isActive }) => itemClass(isActive)}>
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-8 w-12 items-center justify-center rounded-full transition',
                      isActive && 'bg-brand-50',
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="max-w-[5rem] truncate">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
        {onMoreClick && (
          <li className="flex flex-1">
            <button type="button" onClick={onMoreClick} className={itemClass(false)}>
              <span className="flex h-8 w-12 items-center justify-center rounded-full">
                <MoreHorizontal className="h-5 w-5" />
              </span>
              More
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
