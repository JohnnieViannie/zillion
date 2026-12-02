import React, { useState } from 'react';
import axios from 'axios';
import { ArrowDownToLine, Building2, CheckCircle2, Clock, FileUp, Lock, Smartphone, Wallet } from 'lucide-react';
import WithdrawSection from './withdraw';
import PaymentHelper from '../paymentHelper';
import useCountdown, { formatCountdown } from '../hooks/useCountdown';
import { Alert, Button, FileInput, Input, Modal, OptionCard, PaymentResultModal, Stepper, type PaymentResult } from './ui';
import { formatUGX } from '../lib/format';
import { getStoredUser } from '../lib/user';
import type { WithdrawWindow } from '../types';

interface DepositSectionProps {
  totalBalance: number;
  withdrawWindow?: WithdrawWindow;
}

type Method = '' | 'mobile-money' | 'bank-account' | 'upload-receipt';

const cycleLabel = (cycle?: string) => (cycle === 'april' ? 'April cycle' : 'October cycle');

function WithdrawStatus({ window: w }: { window?: WithdrawWindow }) {
  const opens = useCountdown(w?.opens_at, w?.server_now);
  const closes = useCountdown(w?.closes_at, w?.server_now);

  const isOpen = !!opens?.done && !closes?.done;

  if (isOpen) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <WithdrawSection />
        <span className="inline-flex items-center gap-1.5 text-sm text-brand-100">
          <Clock className="h-4 w-4" />
          {closes ? (
            <>
              Closes in <span className="font-semibold tabular-nums text-white">{formatCountdown(closes)}</span>
            </>
          ) : (
            'Withdrawals open'
          )}
        </span>
      </div>
    );
  }

  let message: React.ReactNode = 'Withdrawal date not announced';
  if (opens && !opens.done) {
    message = (
      <>
        Withdrawals open in <span className="font-semibold tabular-nums text-white">{formatCountdown(opens)}</span>
      </>
    );
  } else if (closes?.done) {
    message = 'Withdrawal window closed. Next date not announced';
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-brand-100">
      <Lock className="h-4 w-4" />
      {message}
      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-white">{cycleLabel(w?.cycle)}</span>
    </span>
  );
}

const DepositSection: React.FC<DepositSectionProps> = ({ totalBalance, withdrawWindow }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setSending] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [depositMethod, setDepositMethod] = useState<Method>('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [mobileMoneyAmount, setMobileMoneyAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [payResult, setPayResult] = useState<PaymentResult | null>(null);

  const phoneNumber = getStoredUser().phone_number || 'Not found';

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentStep(1);
    setDepositMethod('');
    setReceiptFile(null);
    setMobileMoneyAmount('');
    setError(null);
    setSuccessMessage(null);
  };

  const nextStep = () => {
    setError(null);
    setCurrentStep((prevStep) => prevStep + 1);
  };
  const prevStep = () => {
    setError(null);
    setCurrentStep((prevStep) => prevStep - 1);
  };

  const handleSubmit = async () => {
    setSending(true);
    setError(null);
    try {
      const userId = getStoredUser().user_id;
      if (!userId) {
        throw new Error('User data not found in local storage.');
      }

      const formData = new FormData();
      formData.append('user_id', userId);

      if (receiptFile) {
        formData.append('receipt', receiptFile);
      }

      const response = await axios.post('https://zillioncapital.app/server/receipt.php', formData);
      if (response.data.status === 'success') {
        setSuccessMessage('Your deposit receipt has been submitted. We will confirm it shortly.');
      } else {
        setError(response.data.message || 'Failed to send receipt. Check the file type and try again.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleMobileMoney = async () => {
    const amount = parseFloat(mobileMoneyAmount);
    if (!amount || amount <= 0) {
      setError('Enter the amount you want to deposit.');
      return;
    }
    setSending(true);
    setError(null);
    setPayResult({ state: 'waiting', title: 'Contacting Relworx…', message: `Requesting ${formatUGX(amount)} from ${phoneNumber}.` });
    try {
      const userId = getStoredUser().user_id;
      if (!userId) throw new Error('User data not found in local storage.');
      const result = await PaymentHelper.mobileMoneyDeposit({
        user_id: userId,
        amount,
        category: 'deposit_user',
        onUpdate: () =>
          setPayResult({
            state: 'waiting',
            title: 'Check your phone',
            message: `Enter your Mobile Money PIN on ${phoneNumber} to approve ${formatUGX(amount)}. Confirmation waits about a minute`,
          }),
      });
      const details: [string, string][] = [['Amount', formatUGX(amount)], ['Phone', phoneNumber]];
      if (result.reference) details.push(['Reference', result.reference]);

      if (result.status === 'success') {
        setSuccessMessage(`Your deposit of ${formatUGX(amount)} was received successfully.`);
        setPayResult({ state: 'success', title: 'Deposit received', message: `${formatUGX(amount)} has been added to your savings.`, relworxMessage: result.relworxMessage, details });
      } else if (result.status === 'pending') {
        setPayResult({ state: 'pending', message: result.message || 'Relworx has not confirmed this payment yet.', relworxMessage: result.relworxMessage, details });
      } else {
        setError(result.message || 'Transaction failed.');
        setPayResult({ state: 'error', title: 'Deposit not completed', message: result.message || 'Transaction failed.', relworxMessage: result.relworxMessage, details });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred. Please try again.';
      setError(message);
      setPayResult({ state: 'error', title: 'Deposit not completed', message });
    } finally {
      setSending(false);
    }
  };

  const closePayResult = () => {
    const done = payResult?.state === 'success';
    setPayResult(null);
    if (done) {
      closeModal();
      window.location.reload();
    }
  };

  const steps =
    depositMethod === 'bank-account' ? ['Method', 'Bank details', 'Upload receipt'] : ['Method', 'Details'];

  const isReceiptStep =
    (depositMethod === 'upload-receipt' && currentStep === 2) || (depositMethod === 'bank-account' && currentStep === 3);

  const renderStep = () => {
    if (currentStep === 1) {
      return (
        <div className="space-y-3" role="radiogroup">
          <OptionCard
            selected={depositMethod === 'mobile-money'}
            onSelect={() => setDepositMethod('mobile-money')}
            icon={<Smartphone className="h-5 w-5" />}
            title="Mobile Money"
            description="Instant deposit from your registered number"
          />
          <OptionCard
            selected={depositMethod === 'bank-account'}
            onSelect={() => setDepositMethod('bank-account')}
            icon={<Building2 className="h-5 w-5" />}
            title="Bank transfer"
            description="Deposit to our account, then upload the receipt"
          />
          <OptionCard
            selected={depositMethod === 'upload-receipt'}
            onSelect={() => setDepositMethod('upload-receipt')}
            icon={<FileUp className="h-5 w-5" />}
            title="Upload deposit receipt"
            description="Already paid? Send us the proof of payment"
          />
        </div>
      );
    }

    if (depositMethod === 'bank-account' && currentStep === 2) {
      return (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Please deposit to the following bank account:</p>
          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {[
              ['Bank', '[Bank Name]'],
              ['Account number', '[Account Number]'],
              ['Account name', '[Account Name]'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-4 py-3 text-sm">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-semibold text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
          <Alert tone="info">After making the deposit, upload the receipt in the next step.</Alert>
        </div>
      );
    }

    if (depositMethod === 'mobile-money') {
      return (
        <div className="space-y-4">
          <Alert tone="info">
            All deposits will be made using your registered number: <strong>{phoneNumber}</strong>
          </Alert>
          <Input
            label="Amount"
            type="number"
            prefix="UGX"
            inputMode="numeric"
            value={mobileMoneyAmount}
            onChange={(e) => setMobileMoneyAmount(e.target.value)}
            placeholder="0"
            autoFocus
          />
        </div>
      );
    }

    if (isReceiptStep) {
      return (
        <FileInput
          label="Deposit receipt"
          hint="Upload a PDF or screenshot of your payment."
          accept="image/jpeg,image/png,application/pdf"
          file={receiptFile}
          onChange={setReceiptFile}
        />
      );
    }

    return null;
  };

  const renderFooter = () => {
    if (successMessage) {
      return <Button onClick={closeModal}>Done</Button>;
    }
    const isLast =
      (depositMethod === 'mobile-money' && currentStep === 2) || isReceiptStep;
    return (
      <>
        {currentStep > 1 ? (
          <Button variant="outline" onClick={prevStep} disabled={isSending}>
            Back
          </Button>
        ) : (
          <Button variant="outline" onClick={closeModal}>
            Cancel
          </Button>
        )}
        {!isLast ? (
          <Button onClick={nextStep} disabled={!depositMethod}>
            Continue
          </Button>
        ) : depositMethod === 'mobile-money' ? (
          <Button onClick={handleMobileMoney} loading={isSending} disabled={!mobileMoneyAmount}>
            {isSending ? 'Sending...' : 'Deposit now'}
          </Button>
        ) : (
          <Button onClick={handleSubmit} loading={isSending} disabled={!receiptFile}>
            {isSending ? 'Sending...' : 'Submit receipt'}
          </Button>
        )}
      </>
    );
  };

  return (
    <>
      <div className="flex h-full flex-col justify-between gap-8 rounded-2xl bg-brand-700 p-6 text-white shadow-card sm:p-8">
        <div className="flex items-center gap-2 text-sm font-medium text-brand-100">
          <Wallet className="h-4 w-4" />
          Total savings
        </div>

        <p className="font-display text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{formatUGX(totalBalance)}</p>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="white" onClick={openModal} leftIcon={<ArrowDownToLine className="h-4 w-4" />}>
            Deposit
          </Button>
          <WithdrawStatus window={withdrawWindow} />
        </div>
      </div>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Make a deposit"
        description="Add funds to your Zillion Capital savings"
        icon={<ArrowDownToLine className="h-5 w-5" />}
        footer={renderFooter()}
      >
        {successMessage ? (
          <div className="flex flex-col items-center py-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-50 text-accent-600">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <p className="mt-4 font-display text-lg font-semibold text-slate-900">Deposit submitted</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">{successMessage}</p>
          </div>
        ) : (
          <>
            <Stepper steps={steps} current={currentStep} />
            {renderStep()}
            {error && <Alert tone="error" className="mt-4">{error}</Alert>}
          </>
        )}
      </Modal>
      <PaymentResultModal result={payResult} onClose={closePayResult} />
    </>
  );
};

export default DepositSection;
