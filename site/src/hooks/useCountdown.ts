import { useEffect, useMemo, useState } from 'react';

export interface CountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

function split(ms: number): CountdownParts {
  const totalMs = Math.max(0, ms);
  const s = Math.floor(totalMs / 1000);
  return {
    totalMs,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    done: totalMs === 0,
  };
}

/**
 * Ticks every second towards `target`. `serverNow` lets the countdown follow the
 * server's clock instead of a device clock that may be wrong.
 */
export default function useCountdown(target: string | null | undefined, serverNow?: string | null): CountdownParts | null {
  const offset = useMemo(() => {
    const server = serverNow ? Date.parse(serverNow) : NaN;
    return Number.isNaN(server) ? 0 : server - Date.now();
  }, [serverNow]);

  const targetMs = target ? Date.parse(target) : NaN;
  const [now, setNow] = useState(() => Date.now() + offset);

  useEffect(() => {
    if (Number.isNaN(targetMs)) return;
    setNow(Date.now() + offset);
    const id = window.setInterval(() => setNow(Date.now() + offset), 1000);
    return () => window.clearInterval(id);
  }, [targetMs, offset]);

  if (Number.isNaN(targetMs)) return null;
  return split(targetMs - now);
}

export function formatCountdown(c: CountdownParts): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${c.days}d ${pad(c.hours)}h ${pad(c.minutes)}m ${pad(c.seconds)}s`;
}
