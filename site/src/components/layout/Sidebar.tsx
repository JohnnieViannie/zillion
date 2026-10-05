import { NavLink } from 'react-router-dom';
import { LogOut, X, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/format';
import { logout } from '../../lib/user';
import Avatar from '../ui/Avatar';
import { storedLayoutUser, type LayoutUser } from './layoutUser';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

interface SidebarProps {
  sections: NavSection[];
  area: string;
  open: boolean;
  onClose: () => void;
  user?: LayoutUser;
  onLogout?: () => void;
}

function SidebarContent({ sections, area, onClose, user, onLogout }: Omit<SidebarProps, 'open'>) {
  const display = user ?? storedLayoutUser();

  return (
    <div className="flex h-full flex-col bg-brand-950 text-brand-100">
      <div className="flex h-16 items-center justify-between gap-3 px-5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
            <img src="/logo.png" alt="" className="h-full w-full object-contain" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-[15px] font-bold text-white">Zillion Capital</p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-brand-300">{area}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-brand-300 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sections.map((section, i) => (
          <div key={section.title ?? i}>
            {section.title && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-brand-400/80">
                {section.title}
              </p>
            )}
            <ul className="space-y-1">
              {section.items.map(({ label, to, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                        isActive
                          ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]'
                          : 'text-brand-200/80 hover:bg-white/5 hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={cn('h-[18px] w-[18px]', isActive ? 'text-peach-300' : 'text-brand-300 group-hover:text-white')} />
                        {label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar path={display.picture} name={display.name} size="sm" className="ring-brand-800" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{display.name || 'Member'}</p>
            <p className="truncate text-xs text-brand-300">{display.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout ?? logout}
            className="rounded-lg p-2 text-brand-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar({ sections, area, open, onClose, user, onLogout }: SidebarProps) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarContent sections={sections} area={area} onClose={() => undefined} user={user} onLogout={onLogout} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-slide-in-left shadow-2xl">
            <SidebarContent sections={sections} area={area} onClose={onClose} user={user} onLogout={onLogout} />
          </aside>
        </div>
      )}
    </>
  );
}
