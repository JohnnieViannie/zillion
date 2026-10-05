import axios from 'axios';
import { SERVER_URL } from './user';
import type { WithdrawCycle, WithdrawScheduleResponse } from '../types';

export const CYCLES: WithdrawCycle[] = ['april', 'october'];

export const cycleLabel = (cycle?: string | null) => (cycle === 'april' ? 'April' : 'October');

export async function fetchWithdrawSchedule(): Promise<WithdrawScheduleResponse> {
  const { data } = await axios.get<WithdrawScheduleResponse>(`${SERVER_URL}/withdraw_schedule.php`);
  return data;
}

export async function saveWithdrawSchedule(cycle: WithdrawCycle, opensAt: string, closesAt: string): Promise<WithdrawScheduleResponse> {
  const { data } = await axios.post<WithdrawScheduleResponse>(`${SERVER_URL}/withdraw_schedule.php`, {
    cycle,
    opens_at: opensAt || null,
    closes_at: closesAt || null,
  });
  return data;
}

/** Server returns ISO strings in East Africa Time; datetime-local inputs want the wall-clock part. */
export const toLocalInput = (iso: string | null | undefined) => (iso ? iso.slice(0, 16) : '');

export function formatScheduleDate(iso: string | null | undefined): string {
  if (!iso) return 'Not set';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    timeZone: 'Africa/Kampala',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
