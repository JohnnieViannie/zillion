import axios from "axios";
import { SERVER_URL } from "./user";
import type { WithdrawCycle, WithdrawScheduleResponse } from "../types";

export const CYCLES: WithdrawCycle[] = ["april", "october"];

export const cycleLabel = (cycle?: string | null) =>
  cycle === "april" ? "April" : "October";

export async function fetchWithdrawSchedule(): Promise<WithdrawScheduleResponse> {
  const { data } = await axios.get<WithdrawScheduleResponse>(
    `${SERVER_URL}/withdraw_schedule.php`,
  );
  return data;
}

export async function saveWithdrawSchedule(
  cycle: WithdrawCycle,
  opensAt: string,
  closesAt: string,
): Promise<WithdrawScheduleResponse> {
  const { data } = await axios.post<WithdrawScheduleResponse>(
    `${SERVER_URL}/withdraw_schedule.php`,
    {
      cycle,
      opens_at: opensAt || null,
      closes_at: closesAt || null,
    },
  );
  return data;
}

/**
 * Independent admin switch: turns withdrawals ON or OFF for a cycle.
 * Does NOT touch the schedule dates — they are display only.
 */
export async function setWithdrawalsEnabled(
  cycle: WithdrawCycle,
  enabled: boolean,
): Promise<{
  status: string;
  message?: string;
  withdrawals_enabled?: boolean;
}> {
  const { data } = await axios.post(`${SERVER_URL}/toggle_withdrawals.php`, {
    cycle,
    enabled: enabled ? 1 : 0,
  });
  return data;
}

/** Server returns ISO strings in East Africa Time; datetime-local inputs want the wall-clock part. */
export const toLocalInput = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 16) : "";

export function formatScheduleDate(iso: string | null | undefined): string {
  if (!iso) return "Not set";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    timeZone: "Africa/Kampala",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Colour used everywhere a cycle is shown: October = amber, April = sky. */
export const cycleTone = (cycle?: string | null): "amber" | "sky" =>
  cycle === "april" ? "sky" : "amber";
