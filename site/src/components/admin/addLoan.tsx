import { useState } from 'react';
import axios from 'axios';
import { CalendarClock, Landmark } from 'lucide-react';
import { Alert, Button, Input, Modal, OptionCard, PhoneField, Stepper } from '../ui';
import { formatUGX } from '../../lib/format';
import { LOAN_PERIODS, formatRate, reducedRate, standardRate } from '../../lib/loanRates';

const rateText = (period: number) => `${formatRate(standardRate(period))} (${formatRate(reducedRate(period))} if within savings)`;

function AddLoan() {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loanAmount, setLoanAmount] = useState<number | undefined>(undefined);
  const [phone, setPhone] = useState<string | undefined>(undefined);
  const [loanPeriod, setLoanPeriod] = useState<number>(30);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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

  const paybackRange = (period: number): string => {
    if (loanAmount === undefined) return formatUGX(0);
    const low = Math.round(loanAmount * (1 + reducedRate(period)));
    const high = Math.round(loanAmount * (1 + standardRate(period)));
    return `${formatUGX(low)} – ${formatUGX(high)}`;
  };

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
              <Button onClick={nextStep} disabled={currentStep === 1 && (!phone || !loanAmount || loanAmount <= 0)}>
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
              {loanAmount !== undefined && loanAmount > 0 && (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
                  {LOAN_PERIODS.map((p) => (
                    <li key={p} className="flex flex-wrap justify-between gap-x-3 px-4 py-2.5">
                      <span className="text-slate-600">
                        {p} days <span className="text-slate-400">· {rateText(p)}</span>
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
                  title={`${p} days`}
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
                ['Loan period', `${loanPeriod} days`],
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
                The reduced rate applies automatically when the loan is no more than the member's savings.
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
