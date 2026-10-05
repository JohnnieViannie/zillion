import { Navigate, Route, Routes } from 'react-router-dom';
import { Activity, LayoutDashboard } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import type { NavSection } from '../components/layout/Sidebar';
import MemberOverview from '../components/memberPortal/MemberOverview';
import MemberActivity from '../components/memberPortal/MemberActivity';
import { getMemberSession, memberLogout } from '../lib/member';

const sections: NavSection[] = [
  {
    title: 'Menu',
    items: [
      { label: 'Overview', to: '/member', icon: LayoutDashboard, end: true },
      { label: 'Activity', to: '/member/activity', icon: Activity },
    ],
  },
];

export default function MemberPortal() {
  const session = getMemberSession();
  if (!session) return <Navigate to="/member-login" replace />;

  return (
    <DashboardLayout
      sections={sections}
      area="group"
      user={{ name: session.member.full_name, email: session.member.email }}
      onLogout={memberLogout}
    >
      <Routes>
        <Route path="/" element={<MemberOverview session={session} />} />
        <Route path="activity" element={<MemberActivity memberId={session.member.id} />} />
      </Routes>
    </DashboardLayout>
  );
}
