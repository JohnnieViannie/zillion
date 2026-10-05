import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar, { type NavSection } from './Sidebar';
import Topbar from './Topbar';
import BottomNav from './BottomNav';
import { cn } from '../../lib/format';
import type { LayoutArea, LayoutUser } from './layoutUser';

interface DashboardLayoutProps {
  sections: NavSection[];
  area: LayoutArea;
  onNotificationsClick?: () => void;
  unreadCount?: number;
  user?: LayoutUser;
  onLogout?: () => void;
  children: ReactNode;
}

const areaLabels: Record<LayoutArea, string> = {
  member: 'Member portal',
  admin: 'Admin console',
  group: 'Group member',
};

export default function DashboardLayout({
  sections,
  area,
  onNotificationsClick,
  unreadCount,
  user,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  const allItems = sections.flatMap((s) => s.items);
  const current = allItems
    .filter((item) => (item.end ? pathname === item.to || pathname === `${item.to}/` : pathname.startsWith(item.to)))
    .sort((a, b) => b.to.length - a.to.length)[0];
  const title = current?.label ?? (area === 'admin' ? 'Admin' : 'Dashboard');

  // Admin navigation always comes from the left: a slide-in drawer on small screens, never a bottom bar.
  const drawerNav = area === 'admin';
  const MAX_TABS = 5;
  const overflow = allItems.length > MAX_TABS;
  const tabs = overflow ? allItems.slice(0, MAX_TABS - 1) : allItems;
  const openMenu = () => setMobileOpen(true);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
      <Sidebar
        sections={sections}
        area={areaLabels[area]}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        user={user}
        onLogout={onLogout}
      />
      <div className="lg:pl-64">
        <Topbar
          title={title}
          area={area}
          onMenuClick={drawerNav || overflow ? openMenu : undefined}
          onNotificationsClick={onNotificationsClick}
          unreadCount={unreadCount}
          user={user}
          onLogout={onLogout}
        />
        <main
          className={cn(
            'mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8 lg:py-8',
            drawerNav ? 'pb-10' : 'pb-28',
          )}
        >
          {children}
        </main>
      </div>
      {!drawerNav && <BottomNav items={tabs} onMoreClick={overflow ? openMenu : undefined} />}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
