export const SERVER_URL = 'https://zillioncapital.app/server';

export interface StoredUser {
  user_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone_number?: string;
  profile_picture?: string;
  user_type?: string;
  [key: string]: unknown;
}

export const getStoredUser = (): StoredUser => {
  try {
    const raw = localStorage.getItem('userData');
    return raw ? (JSON.parse(raw).user ?? {}) : {};
  } catch {
    return {};
  }
};

export const avatarUrl = (path?: string | null): string =>
  path ? `${SERVER_URL}/${path}` : '/avatar.png';

export const logout = () => {
  localStorage.clear();
  window.location.href = '/';
};
