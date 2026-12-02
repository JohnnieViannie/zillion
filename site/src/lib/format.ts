export { clsx as cn } from 'clsx';

export const toNumber = (value: unknown): number => {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : 0;
};

export const formatNumber = (value: unknown, maximumFractionDigits = 0): string =>
  toNumber(value).toLocaleString(undefined, { maximumFractionDigits });

export const formatUGX = (value: unknown): string => `UGX ${formatNumber(value)}`;

export const formatLongDate = (date: Date = new Date()): string =>
  date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

export const formatDate = (value: string | number | Date | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

export const formatDateTime = (value: string | number | Date | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Parse any date the server stores: "dd:mm:YYYY", "dd/mm/YYYY", "YYYY-mm-dd" or
 * "YYYY-mm-dd HH:MM:SS". Returns null for empty or zero dates ("0000-00-00 …").
 * `hasTime` is false when no time was stored (or it is exactly midnight).
 */
export const parseServerDate = (value: unknown): { date: Date; hasTime: boolean } | null => {
  const s = String(value ?? '').trim();
  if (!s || s.startsWith('0000-00-00')) return null;
  let m = s.match(/^(\d{1,2})[:/](\d{1,2})[:/](\d{4})$/);
  if (m) return { date: new Date(+m[3], +m[2] - 1, +m[1]), hasTime: false };
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    const [h, min, sec] = [+(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)];
    // The server stores East Africa wall-clock time with no timezone. Rebuild those
    // numbers directly so the browser does not shift them (e.g. treating them as UTC).
    return { date: new Date(+m[1], +m[2] - 1, +m[3], h, min, sec), hasTime: m[4] !== undefined };
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : { date: d, hasTime: true };
};

/** "19 Nov 2026, 23:22" when a time was recorded, otherwise "19 Nov 2026". */
export const formatWhen = (value: unknown): string => {
  const p = parseServerDate(value);
  if (!p) return '—';
  return p.hasTime
    ? p.date.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    : p.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

/** "Relworx" or "Cash" for a deposit channel, or null when the row has none. */
export const channelLabel = (channel: unknown): string | null => {
  const c = String(channel ?? '').trim().toLowerCase();
  if (c === 'relworx' || c === 'mobile-money' || c === 'mobile money') return 'Relworx';
  if (c === 'cash' || c === 'offline') return 'Cash';
  return null;
};

export const greeting =(date: Date = new Date()): string => {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export const capitalize = (value: string): string =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
