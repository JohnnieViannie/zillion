import { useEffect, useState } from 'react';
import axios from 'axios';
import { CalendarClock, Landmark } from 'lucide-react';
import { Alert, Button, Input, Modal, OptionCard, PhoneField, Stepper } from '../ui';
import { formatUGX } from '../../lib/format';
import { LOAN_PERIODS, formatRate, getLoanPayback, getLoanRate, isReducedRate, periodLabel } from '../../lib/loanRates';
import { SERVER_URL } from '../../lib/user';

type SavingsLookup =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'found'; name: string; savings: number }
  | { kind: 'missing'; message: string };

function AddLoan() {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loanAmount, setLoanAmount] = useState<number | undefined>(undefined);
  const [phone, setPhone] = useState<string | undefined>(undefined);
  const [loanPeriod, setLoanPeriod] = useState<number>(30);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [lookup, setLookup] = useState<SavingsLookup>({ kind: 'idle' });

  // Look up the member's savings so only the rate that applies is shown
  // (reduced if the loan is within savings, standard otherwise), same rule as addLoan.php.
  useEffect(() => {
    const digits = (phone ?? '').replace(/\D/g, '');
    if (digits.length < 9) {
      setLookup({ kind: 'idle' });
      return;
    }
    let cancelled = false;
    setLookup({ kind: 'loading' });
    const t = window.setTimeout(async () => {
      try {
        const { data } = await axios.post(`${SERVER_URL}/search.php`, { query: phone });
        if (cancelled) return;
        if (data?.status === 'success' && data.data?.userDetails) {
          const d = data.data.userDetails;
          const name = [d.first_name, d.last_name].filter(Boolean).join(' ') || d.email || 'Member';
          const savings = Number(data.data.loan_savings ?? (Number(data.data.total_deposit) || 0) - (Number(data.data.total_withdraw) || 0)) || 0;
          setLookup({ kind: 'found', name, savings });
        } else {
          setLookup({ kind: 'missing', message: data?.message || 'No member found for this number.' });
        }
      } catch (err) {
        if (cancelled) return;
        const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
        setLookup({ kind: 'missing', message: message || 'Could not look up this member.' });
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [phone]);

  const savings = lookup.kind === 'found' ? lookup.savings : 0;
  const reduced = isReducedRate(loanAmount, savings);
  const rateText = (period: number) => `${formatRate(getLoanRate(period, loanAmount, savings))}${reduced ? ' (within savings)' : ''}`;

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentStep(1);
    setFormError(null);
    setSuccess(null);
  };

  const nextStep = () => {
    setFormError(null);
    setCurrentStep(currentStep + 1);
  };
  const prevStep = () => {
    setFormError(null);
    setCurrentStep(currentStep - 1);
  };

  const paybackRange = (period: number): string => formatUGX(getLoanPayback(period, loanAmount, savings));

  const handleSubmit = async () => {
    if (loanAmount === undefined || loanAmount <= 0) {
      setFormError('Loan amount must be greater than zero.');
      return;
    }
    if (!phone) {
      setFormError('Phone number is required.');
      return;
    }

    const loanData = {
      amount: loanAmount,
      period: loanPeriod,
      phone,
    };

    try {
      setLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/addLoan.php', loanData);
      if (response.data.status === 'success') {
        const { payback, rate, reduced_rate } = response.data;
        setSuccess(
          payback
            ? `Loan recorded at ${formatRate(Number(rate))}${reduced_rate ? ' (reduced rate)' : ''}. Total payback ${formatUGX(payback)}.`
            : 'Loan recorded successfully!',
        );
        setTimeout(() => window.location.reload(), 3000);
      } else {
        setFormError(response.data.message || 'Failed to request the loan. Please try again.');
      }
    } catch (error) {
      setFormError('Failed to request the loan. Please try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<Landmark className="h-4 w-4 text-brand-600" />}>
        Issue loan
      </Button>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Issue a loan"
        description="Record a loan for a member"
        icon={<Landmark className="h-5 w-5" />}
        footer={
          <>
            {currentStep > 1 ? (
              <Button variant="outline" onClick={prevStep} disabled={isLoading}>
                Back
              </Button>
            ) : (
              <Button variant="outline" onClick={closeModal}>
                Cancel
              </Button>
            )}
            {currentStep < 3 ? (
              <Button onClick={nextStep} disabled={currentStep === 1 && (!phone || !loanAmount || loanAmount <= 0 || lookup.kind !== 'found')}>
                Continue
              </Button>
            ) : (
              <Button onClick={handleSubmit} loading={isLoading}>
                {isLoading ? 'Processing...' : 'Submit loan'}
              </Button>
            )}
          </>
        }
      >
        <Stepper steps={['Amount', 'Plan', 'Review']} current={currentStep} />
        <div className="space-y-4">
          {currentStep === 1 && (
            <>
              <PhoneField label="Member's registered number" value={phone} onChange={setPhone} />
              <Input
                label="Loan amount"
                type="number"
                prefix="UGX"
                placeholder="0"
                value={loanAmount ?? ''}
                onChange={(e) => setLoanAmount(e.target.value === '' ? undefined : Number(e.target.value))}
              />
              {lookup.kind === 'loading' && <p className="text-xs text-slate-500">Looking up member…</p>}
              {lookup.kind === 'missing' && <p className="text-xs text-rose-600">{lookup.message}</p>}
              {lookup.kind === 'found' && (
                <p className="text-xs text-slate-500">
                  {lookup.name} · savings {formatUGX(lookup.savings)}
                </p>
              )}
              {lookup.kind === 'found' && loanAmount !== undefined && loanAmount > 0 && (
                <Alert tone={reduced ? 'success' : 'info'}>
                  {reduced ? 'Within savings: the reduced rate applies.' : 'More than savings: the standard rate applies.'}
                </Alert>
              )}
              {lookup.kind === 'found' && loanAmount !== undefined && loanAmount > 0 && (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
                  {LOAN_PERIODS.map((p) => (
                    <li key={p} className="flex flex-wrap justify-between gap-x-3 px-4 py-2.5">
                      <span className="text-slate-600">
                        {periodLabel(p)} <span className="text-slate-400">· {rateText(p)}</span>
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">{paybackRange(p)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {currentStep === 2 && (
            <div className="space-y-3" role="radiogroup">
              {LOAN_PERIODS.map((p) => (
                <OptionCard
                  key={p}
                  selected={loanPeriod === p}
                  onSelect={() => setLoanPeriod(p)}
                  icon={<CalendarClock className="h-5 w-5" />}
                  title={periodLabel(p)}
                  description={rateText(p)}
                />
              ))}
            </div>
          )}
          {currentStep === 3 && (
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
              {[
                ['Phone', phone ? `+${phone}` : '—'],
                ['Amount', formatUGX(loanAmount)],
                ['Loan period', periodLabel(loanPeriod)],
                ['Interest rate', rateText(loanPeriod)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-4 py-3">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="text-right font-medium text-slate-900">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-3 bg-brand-50/50 px-4 py-3">
                <dt className="font-medium text-slate-700">Total to pay back</dt>
                <dd className="text-right font-display font-bold text-brand-700">{paybackRange(loanPeriod)}</dd>
              </div>
              <div className="px-4 py-3 text-xs text-slate-500">
                {reduced
                  ? `Within the member's savings (${formatUGX(savings)}), so the reduced rate applies.`
                  : `More than the member's savings (${formatUGX(savings)}), so the standard rate applies.`}
              </div>
            </dl>
          )}
          {formError && <Alert tone="error">{formError}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
        </div>
      </Modal>
    </>
  );
}

export default AddLoan;
