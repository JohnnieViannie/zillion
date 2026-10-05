import { useState } from 'react';
import { Gauge, PiggyBank, Receipt, Timer, TriangleAlert, ChevronRight } from 'lucide-react';
import type { CreditScoreState } from '../hooks/useCreditScore';
import { Alert, Badge, Button, Card, Modal, ScoreRing, Skeleton, scoreLabel } from './ui';
import { formatNumber } from '../lib/format';

export function CreditScoreBreakdown({ state }: { state: CreditScoreState }) {
  const { score, details, error, loading, refresh } = state;

  if (loading && score === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-6">
        <Skeleton className="h-32 w-32 rounded-full" />
        <Skeleton className="h-4 w-48" />
      </div>
    );
  }

  if (score === null || !details) {
    return (
      <div className="space-y-4">
        <Alert tone="error">{error || 'Unable to fetch credit score.'}</Alert>
        <Button variant="outline" onClick={refresh} loading={loading}>
          Retry
        </Button>
      </div>
    );
  }

  const factors = [
    {
      icon: <PiggyBank className="h-4 w-4" />,
      title: 'Total savings',
      weight: '30%',
      text: `UGX ${formatNumber(details.total_savings)} saved. Higher savings (up to UGX 1M) improve your score.`,
    },
    {
      icon: <Receipt className="h-4 w-4" />,
      title: 'Payment history',
      weight: '50%',
      text: `Paid UGX ${formatNumber(details.total_paid)} of UGX ${formatNumber(details.total_payback)} (${Math.round(
        details.payment_score * 100,
      )}% complete).`,
    },
    {
      icon: <Timer className="h-4 w-4" />,
      title: 'Timely payments',
      weight: '20%',
      text:
        details.on_time_ratio === 1 && details.total_paid === 0
          ? 'No payments recorded yet.'
          : `${Math.round(details.on_time_ratio * 100)}% of payments were made on time.`,
    },
    {
      icon: <TriangleAlert className="h-4 w-4" />,
      title: 'Late payment penalty',
      weight: '-20%',
      text:
        details.late_payments === 0
          ? 'No late payments. Keep it up!'
          : `${details.late_payments} late payment(s) totalling ${details.total_delay_days} days overdue.`,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-brand-50 px-4 py-6 text-center">
        <ScoreRing value={score} size={132} label="out of 100" />
        <Badge tone={score >= 70 ? 'accent' : score >= 50 ? 'amber' : 'rose'} dot>
          {scoreLabel(score)}
        </Badge>
        <p className="max-w-sm text-sm text-slate-500">Your credit score reflects your financial reliability with Zillion Capital.</p>
      </div>

      <ul className="space-y-2.5">
        {factors.map((f) => (
          <li key={f.title} className="flex gap-3 rounded-xl border border-slate-200 p-3.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">{f.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{f.title}</p>
                <span className="text-xs font-medium text-slate-400">{f.weight}</span>
              </div>
              <p className="mt-0.5 text-sm text-slate-600">{f.text}</p>
            </div>
          </li>
        ))}
      </ul>

      {details.explanation && <Alert tone="info">{details.explanation}</Alert>}
    </div>
  );
}

export default function CreditScoreCard({ state }: { state: CreditScoreState }) {
  const [open, setOpen] = useState(false);
  const { score, loading } = state;

  return (
    <>
      <Card className="flex flex-col">
        <div className="flex flex-1 items-center gap-4 p-5">
          {loading && score === null ? (
            <Skeleton className="h-[84px] w-[84px] rounded-full" />
          ) : (
            <ScoreRing value={score ?? 0} size={84} stroke={8} />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">Credit score</p>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900">
              {score === null ? '—' : scoreLabel(score)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Based on savings and repayments</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm font-medium text-brand-700 transition hover:bg-brand-50/50"
        >
          View breakdown
          <ChevronRight className="h-4 w-4" />
        </button>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Your credit score"
        icon={<Gauge className="h-5 w-5" />}
        footer={<Button variant="outline" onClick={() => setOpen(false)}>Close</Button>}
      >
        <CreditScoreBreakdown state={state} />
      </Modal>
    </>
  );
}
