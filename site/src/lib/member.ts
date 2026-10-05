import type { GroupMemberProfile, MemberDashboardData } from '../types';

const KEY = 'memberSession';

export interface MemberSession {
  member: GroupMemberProfile;
  data: MemberDashboardData;
  signedInAt: string;
}

export const getMemberSession = (): MemberSession | null => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as MemberSession) : null;
  } catch {
    return null;
  }
};

export const saveMemberSession = (member: GroupMemberProfile, data: MemberDashboardData) => {
  const session: MemberSession = { member, data, signedInAt: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(session));
};

export const memberLogout = () => {
  localStorage.removeItem(KEY);
  window.location.href = '/member-login';
};
