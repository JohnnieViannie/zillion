import React, { useState } from 'react';
import axios from 'axios';
import { ArrowUpFromLine, Smartphone } from 'lucide-react';
import { Alert, Button, Input, Modal, OptionCard, Stepper } from './ui';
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

      const response = await axios.post('https://zillioncapital.app/server/withdraw.php', formData);
      if (response.data.status === 'success') {
        setSuccessMessage('Withdraw submitted successfully.');
        window.location.reload();
      } else {
        setErrorMessage(response.data.message || 'An error occurred while submitting the withdraw request.');
      }
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message || 'An error occurred.');
      } else {
        setErrorMessage('An unexpected error occurred.');
      }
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
    </>
  );
};

export default WithdrawSection;
