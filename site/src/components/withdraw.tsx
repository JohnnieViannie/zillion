import React, { useState } from 'react';
import axios from 'axios';
import { ArrowUpFromLine, Smartphone } from 'lucide-react';
import { Alert, Button, Input, Modal, OptionCard, PaymentResultModal, Stepper, type PaymentResult } from './ui';
import { formatUGX } from '../lib/format';
import { payoutFailure, payoutResult } from '../lib/relworx';
import { getStoredUser } from '../lib/user';

const WithdrawSection: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setSending] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [withdrawMethod, setWithdrawMethod] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const phoneNumber = getStoredUser().phone_number ?? '';
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [accountPassword, setAccountPassword] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [payResult, setPayResult] = useState<PaymentResult | null>(null);

  const registeredNumber = phoneNumber || 'Not found';

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentStep(1);
    setWithdrawMethod('');
    setWithdrawAmount('');
    setAccountNumber('');
    setAccountPassword('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const nextStep = () => setCurrentStep((prevStep) => prevStep + 1);
  const prevStep = () => {
    setErrorMessage('');
    setCurrentStep((prevStep) => prevStep - 1);
  };

  const validateFields = () => {
    if (!withdrawAmount || !accountPassword) {
      setErrorMessage('Please fill in all required fields.');
      return false;
    }
    if (withdrawMethod === 'mobile-money' && !phoneNumber) {
      setErrorMessage('Please provide a mobile money number.');
      return false;
    }
    if (withdrawMethod === 'bank-account' && !accountNumber) {
      setErrorMessage('Please provide a bank account number.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateFields()) return;

    setSending(true);
    setErrorMessage('');
    setSuccessMessage('');
    const value = formatUGX(parseFloat(withdrawAmount));
    const online = withdrawMethod === 'mobile-money';
    const details: [string, string][] = [['Amount', value]];
    if (online) details.push(['Sent to', registeredNumber]);
    if (online) {
      setPayResult({ state: 'waiting', title: 'Sending through Relworx…', message: `Sending ${value} to ${registeredNumber}.` });
    }
    try {
      const userId = getStoredUser().user_id;
      if (!userId) {
        throw new Error('User data not found in local storage.');
      }
      const formData = new FormData();
      formData.append('user_id', userId);
      formData.append('withdrawMethod', withdrawMethod);
      formData.append('withdrawAmount', withdrawAmount);
      formData.append('accountPassword', accountPassword);

      if (withdrawMethod === 'mobile-money') {
        formData.append('phoneNumber', phoneNumber);
      } else if (withdrawMethod === 'bank-account') {
        formData.append('accountNumber', accountNumber);
      }

      const response = await axios.post('https://zillioncapital.app/server/withdraw.php', formData, { timeout: 90000 });
      const result = payoutResult(response.data, {
        okTitle: online ? 'Withdrawal sent' : 'Withdrawal request submitted',
        okMessage: online
          ? `${value} was sent to ${registeredNumber}. You will get a mobile money message shortly.`
          : `Your request for ${value} was submitted and will be processed by the admin.`,
        failTitle: 'Withdrawal not completed',
        details,
      });
      setPayResult(result);
      if (result.state === 'success') setSuccessMessage('Withdraw submitted successfully.');
      else setErrorMessage(result.message);
    } catch (error) {
      const result = payoutFailure(error, 'Withdrawal not completed', details);
      if (error instanceof Error && !('isAxiosError' in error)) result.message = error.message || result.message;
      setPayResult(result);
      setErrorMessage(result.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Button variant="glass" onClick={openModal} leftIcon={<ArrowUpFromLine className="h-4 w-4" />}>
        Withdraw
      </Button>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Withdraw funds"
        description="Move money from your savings to your wallet"
        icon={<ArrowUpFromLine className="h-5 w-5" />}
        footer={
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
            {currentStep === 1 ? (
              <Button onClick={nextStep} disabled={!withdrawMethod}>
                Continue
              </Button>
            ) : (
              <Button onClick={handleSubmit} loading={isSending}>
                {isSending ? 'Processing...' : 'Submit withdrawal'}
              </Button>
            )}
          </>
        }
      >
        <Stepper steps={['Method', 'Details']} current={currentStep} />

        {currentStep === 1 && (
          <div className="space-y-3" role="radiogroup">
            <OptionCard
              selected={withdrawMethod === 'mobile-money'}
              onSelect={() => setWithdrawMethod('mobile-money')}
              icon={<Smartphone className="h-5 w-5" />}
              title="Mobile Money"
              description="Sent to your registered phone number"
            />
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-4">
            {withdrawMethod === 'bank-account' && (
              <Input
                label="Bank account number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Enter bank account number"
              />
            )}
            {withdrawMethod === 'mobile-money' && (
              <Alert tone="info">
                All withdrawals will be sent to your registered number: <strong>{registeredNumber}</strong>
              </Alert>
            )}
            <Input
              label="Amount"
              prefix="UGX"
              inputMode="numeric"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="0"
            />
            <Input
              label="Account password"
              type="password"
              value={accountPassword}
              onChange={(e) => setAccountPassword(e.target.value)}
              placeholder="Confirm with your password"
              autoComplete="current-password"
            />
            {errorMessage && <Alert tone="error">{errorMessage}</Alert>}
            {successMessage && <Alert tone="success">{successMessage}</Alert>}
          </div>
        )}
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

export default WithdrawSection;
