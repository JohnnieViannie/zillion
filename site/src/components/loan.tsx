import { useState } from 'react';
import axios from 'axios';
import { CalendarClock, CheckCircle2, HandCoins, History, Landmark } from 'lucide-react';
import PaymentHelper from '../paymentHelper';
import { CreditScoreBreakdown } from './creditScore';
import type { CreditScoreState } from '../hooks/useCreditScore';
import { Alert, Badge, Button, Card, DataTable, EmptyState, Input, Modal, OptionCard, PaymentResultModal, Stepper, type Column, type PaymentResult } from './ui';
import { formatNumber, formatUGX } from '../lib/format';
import { getStoredUser } from '../lib/user';
import { LOAN_PERIODS, formatRate, getLoanPayback, getLoanRate, isReducedRate, periodLabel, reducedRate } from '../lib/loanRates';
import type { LoanPayment } from '../types';

interface LoanSectionProps {
  loanBalance: number;
  daysLeft: number;
  totalBalance: number;
  savings: number;
  totalLoan: number;
  loanPayments: LoanPayment[];
  creditScore: CreditScoreState;
}

const historyColumns: Column<LoanPayment>[] = [
  { key: 'date', header: 'Date', primary: true, render: (t) => <span className="font-medium text-slate-900">{t.created}</span> },
  { key: 'payback', header: 'Total payback', align: 'right', render: (t) => `UGX ${formatNumber(t.total_payback)}` },
  { key: 'paid', header: 'Amount paid', align: 'right', render: (t) => <span className="text-accent-700">UGX {formatNumber(t.amount_paid_back)}</span> },
  { key: 'balance', header: 'Balance', align: 'right', render: (t) => <span className="font-semibold">UGX {formatNumber(t.balance)}</span> },
];

const LoanSection: React.FC<LoanSectionProps> = ({ loanBalance, daysLeft, totalBalance, savings, totalLoan, loanPayments, creditScore }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTransactionModalOpen, setTransactionModalOpen] = useState(false);
  const [isopenPayModal, setPaymodal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [loanAmount, setLoanAmount] = useState<number | undefined>(undefined);
  const [payAmount, setPayAmount] = useState<number | undefined>(undefined);
  const [loanPeriod, setLoanPeriod] = useState<number>(30);
  const [isLoading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [eligibilityNotice, setEligibilityNotice] = useState(false);
  const [payResult, setPayResult] = useState<PaymentResult | null>(null);

  const maxLoanAmount = totalBalance * 3;
  const phoneNumber = getStoredUser().phone_number || 'Not found';
  const openModal = () => {
    if (totalBalance === 0) {
      setEligibilityNotice(true);
    } else {
      setIsModalOpen(true);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentStep(1);
    setFormError(null);
    setSuccess(null);
  };

  const closePayModal = () => {
    setPaymodal(false);
    setPayAmount(undefined);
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

  const reduced = isReducedRate(loanAmount, savings);
  const rateFor = (period: number) => getLoanRate(period, loanAmount, savings);
  const calculateTotalPaybackForPeriod = (period: number): number => getLoanPayback(period, loanAmount, savings);

  const handleSubmit = async () => {
    if (loanAmount === undefined || loanAmount <= 0) {
      setFormError('Loan amount must be greater than zero.');
      return;
    }
    if (loanAmount > maxLoanAmount) {
      setFormError(`The maximum loan amount you can request is UGX ${maxLoanAmount.toLocaleString()}.`);
      return;
    }
    const userId = getStoredUser().user_id;
    if (!userId) {
      setFormError('User data not found.');
      return;
    }

    const loanData = {
      amount: loanAmount,
      period: loanPeriod,
      payback: calculateTotalPaybackForPeriod(loanPeriod),
      id: userId,
    };

    try {
      setLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/getLoan.php', loanData);
      if (response.data.status === 'success') {
        setSuccess('Your loan request has been submitted. You will be notified once it is reviewed.');
      } else {
        setFormError(response.data.message || 'Failed to request the loan. Please try again.');
      }
    } catch (error) {
      setFormError('Network error. Please try again.');
      console.error('[LoanSection] Loan request error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayLoan = async () => {
    if (payAmount === undefined || payAmount <= 0) {
      setFormError('Please enter a valid loan amount.');
      return;
    }
    const userId = getStoredUser().user_id;
    if (!userId) {
      setFormError('User data not found.');
      return;
    }
    try {
      setLoading(true);
      setFormError(null);
      const phone = getStoredUser().phone_number || 'your phone';
      setPayResult({ state: 'waiting', title: 'Contacting Relworx…', message: `Requesting ${formatUGX(payAmount)} from ${phone}.` });
      const response = await PaymentHelper.payLoan({
        user_id: userId,
        amount: payAmount,
        onUpdate: () =>
          setPayResult({
            state: 'waiting',
            title: 'Check your phone',
            message: `Enter your Mobile Money PIN on ${phone} to approve ${formatUGX(payAmount)}. We will show the result here.`,
          }),
      });
      const details: [string, string][] = [['Amount', formatUGX(payAmount)], ['Phone', phone]];
      if (response.reference) details.push(['Reference', response.reference]);
      if (response.status === 'success') {
        await creditScore.refresh();
        setSuccess(`Your payment of ${formatUGX(payAmount)} was received.`);
        setPayResult({ state: 'success', title: 'Loan payment received', message: `${formatUGX(payAmount)} has been paid towards your loan.`, relworxMessage: response.relworxMessage, details });
      } else if (response.status === 'pending') {
        setPayResult({ state: 'pending', message: response.message || 'Relworx has not confirmed this payment yet.', relworxMessage: response.relworxMessage, details });
      } else {
        setFormError(response.message || 'Failed to pay the loan. Please try again.');
        setPayResult({ state: 'error', title: 'Loan payment not completed', message: response.message || 'Failed to pay the loan.', relworxMessage: response.relworxMessage, details });
      }
    } catch (error) {
      setFormError('An error occurred. Please try again.');
      setPayResult({ state: 'error', title: 'Loan payment not completed', message: 'An error occurred. Please try again.' });
      console.error('[LoanSection] Pay loan error:', error);
    } finally {
      setLoading(false);
    }
  };

  const successView = (title: string) => (
    <div className="flex flex-col items-center py-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-50 text-accent-600">
        <CheckCircle2 className="h-7 w-7" />
      </span>
      <p className="mt-4 font-display text-lg font-semibold text-slate-900">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{success}</p>
    </div>
  );

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <CreditScoreBreakdown state={creditScore} />;
      case 2:
        return (
          <div className="space-y-4">
            <Input
              label="How much would you like to borrow?"
              type="number"
              prefix="UGX"
              inputMode="numeric"
              placeholder="0"
              value={loanAmount ?? ''}
              onChange={(e) => setLoanAmount(e.target.value === '' ? undefined : Number(e.target.value))}
              hint={`You can borrow up to ${formatUGX(maxLoanAmount)} (3x your savings).`}
              error={loanAmount !== undefined && loanAmount > maxLoanAmount ? `Maximum is ${formatUGX(maxLoanAmount)}` : undefined}
              autoFocus
            />
            {savings > 0 && !reduced && (
              <p className="text-xs text-slate-500">
                Borrow up to {formatUGX(savings)} (your savings) to get reduced rates from {formatRate(reducedRate(30))}.
              </p>
            )}
            {loanAmount !== undefined && loanAmount > 0 && (
              <div className="rounded-xl border border-slate-200">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{reduced ? 'Your reduced-rate payback' : 'Estimated payback'}</p>
                  {reduced && <Badge tone="accent">Reduced rate</Badge>}
                </div>
                <ul className="divide-y divide-slate-100">
                  {LOAN_PERIODS.map((period) => (
                    <li key={period} className="flex items-center justify-between px-4 py-2.5 text-sm">
                      <span className="text-slate-600">
                        {periodLabel(period)} <span className="text-slate-400">· {formatRate(rateFor(period))} interest</span>
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatUGX(calculateTotalPaybackForPeriod(period))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {reduced && <Alert tone="success">Reduced rate: your loan is within your savings.</Alert>}
          </div>
        );
      case 3:
        return (
          <div className="space-y-3" role="radiogroup">
            {LOAN_PERIODS.map((period) => (
              <OptionCard
                key={period}
                selected={loanPeriod === period}
                onSelect={() => setLoanPeriod(period)}
                icon={<CalendarClock className="h-5 w-5" />}
                title={periodLabel(period)}
                description={`${formatRate(rateFor(period))} interest${reduced ? ' · reduced rate' : ''}`}
                meta={formatUGX(calculateTotalPaybackForPeriod(period))}
              />
            ))}
          </div>
        );
      case 4:
        return (
          <div className="space-y-4">
            <Alert tone="info">
              Loan disbursements will be sent to your registered number: <strong>{phoneNumber}</strong>
            </Alert>
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {[
                ['Amount', formatUGX(loanAmount)],
                ['Loan period', periodLabel(loanPeriod)],
                ['Interest rate', `${formatRate(rateFor(loanPeriod))}${reduced ? ' (reduced)' : ''}`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between px-4 py-3 text-sm">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-900">{v}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between bg-brand-50/50 px-4 py-3 text-sm">
                <dt className="font-medium text-slate-700">Total to pay back</dt>
                <dd className="font-display text-base font-bold text-brand-700">
                  {formatUGX(calculateTotalPaybackForPeriod(loanPeriod))}
                </dd>
              </div>
            </dl>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Card className="flex h-full flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
              <Landmark className="h-4 w-4" />
            </span>
            <p className="text-sm font-semibold text-slate-900">{loanBalance > 0 ? 'Active loan' : 'Loans'}</p>
          </div>
          <button
            type="button"
            onClick={() => setTransactionModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <History className="h-3.5 w-3.5" /> History
          </button>
        </div>

        {loanBalance > 0 ? (
          <div className="mt-6 flex flex-1 flex-col">
            <p className="text-sm text-slate-500">Outstanding balance</p>
            <p className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{formatUGX(loanBalance)}</p>
            <div className="mt-3">
              <Badge tone={daysLeft <= 7 ? 'rose' : 'amber'} dot>
                {daysLeft} days left
              </Badge>
            </div>
            <div className="mt-auto pt-4">
              <Button fullWidth onClick={() => setPaymodal(true)} leftIcon={<HandCoins className="h-4 w-4" />}>
                Pay loan
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-1 flex-col">
            <p className="text-sm text-slate-500">You can borrow up to</p>
            <p className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{formatUGX(maxLoanAmount)}</p>
            {eligibilityNotice && (
              <Alert tone="warning" className="mt-3" onDismiss={() => setEligibilityNotice(false)}>
                You need to start saving before you can request a loan.
              </Alert>
            )}
            <div className="mt-auto pt-4">
              <Button fullWidth onClick={openModal} leftIcon={<Landmark className="h-4 w-4" />}>
                Request a loan
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Request a loan"
        description="Quick loans based on your savings"
        icon={<Landmark className="h-5 w-5" />}
        footer={
          success ? (
            <Button onClick={closeModal}>Done</Button>
          ) : (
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
              {currentStep < 4 ? (
                <Button
                  onClick={nextStep}
                  disabled={currentStep === 2 && (loanAmount === undefined || loanAmount <= 0 || loanAmount > maxLoanAmount)}
                >
                  Continue
                </Button>
              ) : (
                <Button onClick={handleSubmit} loading={isLoading}>
                  {isLoading ? 'Processing...' : 'Submit request'}
                </Button>
              )}
            </>
          )
        }
      >
        {success ? (
          successView('Loan requested')
        ) : (
          <>
            <Stepper steps={['Credit score', 'Amount', 'Plan', 'Review']} current={currentStep} />
            {renderStep()}
            {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
          </>
        )}
      </Modal>

      <Modal
        open={isopenPayModal}
        onClose={closePayModal}
        title="Pay loan"
        description={`Outstanding balance: ${formatUGX(loanBalance)}`}
        icon={<HandCoins className="h-5 w-5" />}
        size="sm"
        footer={
          success ? (
            <Button onClick={closePayModal}>Done</Button>
          ) : (
            <>
              <Button variant="outline" onClick={closePayModal}>
                Cancel
              </Button>
              <Button onClick={handlePayLoan} loading={isLoading}>
                {isLoading ? 'Processing...' : 'Pay now'}
              </Button>
            </>
          )
        }
      >
        {success ? (
          successView('Payment received')
        ) : (
          <div className="space-y-4">
            <Alert tone="info">
              Loan payments will be made from your registered number: <strong>{phoneNumber}</strong>
            </Alert>
            <Input
              label="Amount"
              type="number"
              prefix="UGX"
              inputMode="numeric"
              placeholder="0"
              value={payAmount ?? ''}
              onChange={(e) => setPayAmount(e.target.value === '' ? undefined : Number(e.target.value))}
              autoFocus
            />
            <button
              type="button"
              onClick={() => setPayAmount(loanBalance)}
              className="text-xs font-medium text-brand-700 hover:underline"
            >
              Pay full balance ({formatUGX(loanBalance)})
            </button>
            {formError && <Alert tone="error">{formError}</Alert>}
          </div>
        )}
      </Modal>

      <Modal
        open={isTransactionModalOpen}
        onClose={() => setTransactionModalOpen(false)}
        title="Loan payment history"
        description={`${formatUGX(loanBalance)} outstanding of ${formatUGX(totalLoan)}`}
        icon={<History className="h-5 w-5" />}
        size="lg"
      >
        <div className="-mx-5 -my-5 sm:-mx-6">
          <DataTable
            columns={historyColumns}
            rows={loanPayments}
            empty={
              <EmptyState
                title="No loan activity"
                description="You have not taken a loan or made any payment to a pending loan."
              />
            }
          />
        </div>
      </Modal>
      <PaymentResultModal
        result={payResult}
        onClose={() => {
          const done = payResult?.state === 'success';
          setPayResult(null);
          if (done) window.location.reload();
        }}
      />
    </>
  );
};

export default LoanSection;
