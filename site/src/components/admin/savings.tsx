import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PiggyBank, Loader2 } from 'lucide-react';
import { CardLinkButton, StatCard } from '../ui';
import { cn, formatUGX } from '../../lib/format';
import useCountdown, { formatCountdown } from '../../hooks/useCountdown';
import { cycleLabel, fetchWithdrawSchedule, setWithdrawalsEnabled } from '../../lib/withdrawSchedule';
import type { WithdrawScheduleRow } from '../../types';

function CycleStatus({
  row,
  serverNow,
  onToggled,
}: {
  row: WithdrawScheduleRow;
  serverNow?: string;
  onToggled: () => void;
}) {
  const april = row.cycle === 'april';
  const opens = useCountdown(row.opens_at, serverNow);
  const closes = useCountdown(row.closes_at, serverNow);
  const waiting = !!opens && !opens.done;
  const [isOn, setIsOn] = useState(row.withdrawals_enabled);
  const [toggling, setToggling] = useState(false);

  useEffect(() => { setIsOn(row.withdrawals_enabled); }, [row.withdrawals_enabled]);

  let detail = isOn ? 'Withdrawals ON' : 'Withdrawals OFF';
  if (isOn) {
    detail = closes && !closes.done ? `Open · closes in ${formatCountdown(closes)}` : 'Withdrawals ON';
  } else if (waiting && opens) {
    detail = `Closed · opens in ${formatCountdown(opens)}`;
  }

  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOn(!isOn);
    setToggling(true);
    try {
      await setWithdrawalsEnabled(row.cycle, !isOn);
      onToggled();
    } catch {
      setIsOn(isOn);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className={cn('flex items-center justify-between gap-3 rounded-xl px-3 py-2 ring-1 ring-inset transition-colors', april ? 'bg-sky-50 ring-sky-600/20' : 'bg-amber-50 ring-amber-600/20')}>
      <div>
        <p className={cn('text-sm font-semibold', april ? 'text-sky-800' : 'text-amber-800')}>{cycleLabel(row.cycle)}</p>
        {/* Uses row.member_count which is now accurate from the DB */}
        <p className="text-xs text-slate-500">{row.member_count} members · {detail}</p>
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={toggling}
        className={cn('relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out', isOn ? 'bg-emerald-500' : 'bg-slate-300', toggling && 'opacity-70 cursor-wait')}
      >
        <span className={cn('inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out', isOn ? 'translate-x-[22px]' : 'translate-x-0.5')}>
          {toggling && <Loader2 className="h-3 w-3 animate-spin text-slate-400" />}
        </span>
      </button>
    </div>
  );
}

function Savings({ totalSavings }: { totalSavings: number }) {
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState<WithdrawScheduleRow[]>([]);
  const [serverNow, setServerNow] = useState<string | undefined>();

  const load = () => {
    fetchWithdrawSchedule().then((res) => {
      setSchedule(res.schedule ?? []);
      setServerNow(res.server_now);
    }).catch(() => setSchedule([]));
  };

  useEffect(() => { load(); }, []);

  return (
    <StatCard
      label="Member savings"
      value={formatUGX(totalSavings)}
      icon={<PiggyBank className="h-5 w-5" />}
      tone="brand"
      onClick={() => navigate('/admin/transactions?tab=savings')}
      hint={schedule.length ? (
        <span className="mt-1 flex w-full flex-col gap-2">
          {schedule.map((row) => (
            <CycleStatus key={row.cycle} row={row} serverNow={serverNow} onToggled={load} />
          ))}
        </span>
      ) : undefined}
      footer={<CardLinkButton onClick={() => navigate('/admin/withdraw-schedule')}>Withdrawal schedule</CardLinkButton>}
    />
  );
}

export default Savings;