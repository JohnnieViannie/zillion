import { getStoredUser } from '../../lib/user';

export type LayoutArea = 'member' | 'admin' | 'group';

export interface LayoutUser {
  name: string;
  email?: string;
  picture?: string | null;
  isAdmin?: boolean;
}

export function storedLayoutUser(): LayoutUser {
  const u = getStoredUser();
  return {
    name: [u.first_name, u.last_name].filter(Boolean).join(' '),
    email: u.email ?? u.phone_number ?? '',
    picture: u.profile_picture,
    isAdmin: u.user_type === 'admin',
  };
}
