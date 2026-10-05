import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Settings, ShieldCheck, LayoutDashboard } from 'lucide-react';
import { cn, formatLongDate } from '../../lib/format';
import { logout } from '../../lib/user';
import Avatar from '../ui/Avatar';
import { storedLayoutUser, type LayoutArea, type LayoutUser } from './layoutUser';

interface TopbarProps {
  title: string;
  onMenuClick?: () => void;
  onNotificationsClick?: () => void;
  unreadCount?: number;
  area: LayoutArea;
  user?: LayoutUser;
  onLogout?: () => void;
}

export default function Topbar({ title, onMenuClick, onNotificationsClick, unreadCount = 0, area, user, onLogout }: TopbarProps) {
  const display = user ?? storedLayoutUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        {onMenuClick ? (
          <button
            type="button"
            onClick={onMenuClick}
            className="-ml-2 rounded-xl p-2 text-slate-700 transition hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        ) : (
          <img src="/logo.png" alt="Zillion Capital" className="h-8 w-8 object-contain lg:hidden" />
        )}

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg font-semibold text-slate-900">{title}</h1>
          <p className="hidden text-xs text-slate-500 sm:block">{formatLongDate()}</p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          {onNotificationsClick && (
            <button
              type="button"
              onClick={onNotificationsClick}
              className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-peach-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-slate-100"
            >
              <Avatar path={display.picture} name={display.name} size="sm" />
              <span className="hidden text-sm font-medium text-slate-700 sm:block">{display.name.split(' ')[0]}</span>
              <ChevronDown className={cn('hidden h-4 w-4 text-slate-400 transition sm:block', menuOpen && 'rotate-180')} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 animate-scale-in overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-slate-900">{display.name || 'Member'}</p>
                  <p className="truncate text-xs text-slate-500">{display.email}</p>
                </div>
                <div className="p-1.5">
                  {area === 'group' ? null : area === 'member' ? (
                    <>
                      <MenuLink to="/dashboard/settings" icon={<Settings className="h-4 w-4" />} onClick={() => setMenuOpen(false)}>
                        Settings
                      </MenuLink>
                      {display.isAdmin && (
                        <MenuLink to="/admin" icon={<ShieldCheck className="h-4 w-4" />} onClick={() => setMenuOpen(false)}>
                          Admin console
                        </MenuLink>
                      )}
                    </>
                  ) : (
                    <MenuLink to="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />} onClick={() => setMenuOpen(false)}>
                      Member dashboard
                    </MenuLink>
                  )}
                  <button
                    type="button"
                    onClick={onLogout ?? logout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function MenuLink({ to, icon, children, onClick }: { to: string; icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
    >
      <span className="text-slate-400">{icon}</span>
      {children}
    </Link>
  );
}
