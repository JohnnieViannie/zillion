import { useEffect, useState } from 'react';
import { useNavigate, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { LayoutDashboard, Settings as SettingsIcon, ShieldCheck, Users } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout';
import type { NavSection } from '../components/layout/Sidebar';
import MainBody from '../components/body';
import Settings from '../screens/settings';
import Groups from '../screens/groups';
import Note from '../components/note';
import MyData from '../hooks/user';
import { getStoredUser } from '../lib/user';
import type { UserDashboardResponse } from '../types';

function Dashboard() {
  const navigate = useNavigate();
  const [isNoteVisible, setIsNoteVisible] = useState(false);
  const [notesRead, setNotesRead] = useState(false);
  const { userData, isLoading, error } = MyData() as unknown as {
    userData: UserDashboardResponse | null;
    isLoading: boolean;
    error: Error | null;
  };

  useEffect(() => {
    const isAuthenticated = localStorage.getItem('token');
    if (!isAuthenticated) {
      navigate('/');
    }
  }, [navigate]);

  const user = getStoredUser();
  const notes = userData?.data?.note ?? [];
  const unreadCount = notesRead ? 0 : notes.filter((n) => n.status === 'unread').length;

  const sections: NavSection[] = [
    {
      title: 'Menu',
      items: [
        { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
        { label: 'Groups', to: '/dashboard/groups', icon: Users },
        { label: 'Settings', to: '/dashboard/settings', icon: SettingsIcon },
      ],
    },
    ...(user.user_type === 'admin'
      ? [{ title: 'Administration', items: [{ label: 'Admin console', to: '/admin', icon: ShieldCheck }] }]
      : []),
  ];

  const handleNoteClose = async () => {
    try {
      const userId = user.user_id;
      if (userId) {
        const response = await axios.post('https://zillioncapital.app/server/mark_read.php', {
          user_id: userId,
        });
        if (response.data.success) {
          setNotesRead(true);
        } else {
          console.error('Failed to mark notes as read');
        }
      } else {
        console.error('User ID is missing');
      }
    } catch (err) {
      console.error('Error making the request:', err);
    }
    setIsNoteVisible(false);
  };

  return (
    <DashboardLayout
      sections={sections}
      area="member"
      onNotificationsClick={() => setIsNoteVisible(true)}
      unreadCount={unreadCount}
    >
      <Routes>
        <Route path="/" element={<MainBody userData={userData} isLoading={isLoading} error={error} />} />
        <Route path="groups" element={<Groups />} />
        <Route path="settings" element={<Settings />} />
      </Routes>
      <Note isVisible={isNoteVisible} onClose={handleNoteClose} notes={notes} />
    </DashboardLayout>
  );
}

export default Dashboard;
