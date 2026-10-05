import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PiggyBank } from 'lucide-react';
import { CardLinkButton, StatCard } from '../ui';
import { formatUGX } from '../../lib/format';
import { cycleLabel, fetchWithdrawSchedule } from '../../lib/withdrawSchedule';
import type { WithdrawScheduleRow } from '../../types';

function Savings({ totalSavings }: { totalSavings: number }) {
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState<WithdrawScheduleRow[]>([]);

  useEffect(() => {
    fetchWithdrawSchedule()
      .then((res) => setSchedule(res.schedule ?? []))
      .catch(() => setSchedule([]));
  }, []);

  const open = schedule.filter((s) => s.is_open);
  const hint =
    open.length > 0
      ? `Withdrawals open: ${open.map((s) => cycleLabel(s.cycle)).join(' & ')} cycle`
      : 'Withdrawals closed for all cycles';

  return (
    <StatCard
      label="Total savings available"
      value={formatUGX(totalSavings)}
      icon={<PiggyBank className="h-5 w-5" />}
      tone="brand"
      hint={schedule.length ? <span className={open.length ? 'text-accent-700' : undefined}>{hint}</span> : undefined}
      footer={<CardLinkButton onClick={() => navigate('/admin/withdraw-schedule')}>Withdrawal schedule</CardLinkButton>}
    />
  );
}

export default Savings;
