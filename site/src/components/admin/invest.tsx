import { useState, useEffect } from 'react';
import axios from 'axios';
import { Briefcase } from 'lucide-react';
import { Alert, Button, CardLinkButton, Input, Modal, Stepper } from '../ui';
import { formatUGX } from '../../lib/format';
import { getStoredUser } from '../../lib/user';

type InvestProps = {
  userSavings: number;
};

function Invest({ userSavings }: InvestProps) {
  const [email, setUserEmail] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [investmentAsset, setInvestmentAsset] = useState('');
  const [investmentRate, setInvestmentRate] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setStep(1);
    setAmount('');
    setInvestmentAsset('');
    setPassword('');
    setError('');
    setSuccess('');
    setIsSubmitting(false);
  };

  useEffect(() => {
    setUserEmail(getStoredUser().email ?? '');
  }, []);

  const handleNextStep = () => {
    if (step === 1) {
      if (parseFloat(amount) > userSavings) {
        setError('Entered amount exceeds your available savings.');
        return;
      } else if (!amount || isNaN(parseFloat(amount))) {
        setError('Please enter a valid amount.');
        return;
      }
      setError('');
      setStep(2);
    } else if (step === 2) {
      if (!investmentAsset) {
        setError('Please enter an investment asset.');
        return;
      }
      setError('');
      setStep(3);
    }
  };

  const handlePreviousStep = () => {
    if (step > 1) {
      setStep(step - 1);
      setError('');
    }
  };

  const handleSubmit = async () => {
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await axios.post('https://zillioncapital.app/server/invest.php', {
        email,
        amount,
        investmentAsset,
        password,
        rate: investmentRate,
      });
      if (response.data.status === 'success') {
        setSuccess('Investment successful!');
        setIsSubmitting(false);
        setUserEmail('');
        setAmount('');
        setInvestmentAsset('');
        setPassword('');
        window.location.reload();
      } else {
        setError(response.data.message);
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error(err);
      setError('There was an error processing your request.');
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <CardLinkButton onClick={openModal}>New investment</CardLinkButton>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="New investment"
        description={`Savings available: ${formatUGX(userSavings)}`}
        icon={<Briefcase className="h-5 w-5" />}
        footer={
          <>
            {step > 1 ? (
              <Button variant="outline" onClick={handlePreviousStep}>
                Back
              </Button>
            ) : (
              <Button variant="outline" onClick={closeModal}>
                Cancel
              </Button>
            )}
            {step < 3 ? (
              <Button onClick={handleNextStep}>Continue</Button>
            ) : (
              <Button onClick={handleSubmit} loading={isSubmitting}>
                {isSubmitting ? 'Processing...' : 'Invest'}
              </Button>
            )}
          </>
        }
      >
        <Stepper steps={['Amount', 'Asset', 'Confirm']} current={step} />
        <div className="space-y-4">
          {step === 1 && (
            <Input
              label="Amount to invest"
              type="number"
              prefix="UGX"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              autoFocus
            />
          )}
          {step === 2 && (
            <>
              <Input
                label="Investment asset"
                value={investmentAsset}
                onChange={(e) => setInvestmentAsset(e.target.value)}
                placeholder="e.g. Treasury bonds"
                autoFocus
              />
              <Input
                label="Expected interest rate (%)"
                type="number"
                value={investmentRate}
                onChange={(e) => setInvestmentRate(e.target.value)}
                placeholder="e.g. 12"
              />
            </>
          )}
          {step === 3 && (
            <>
              <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-slate-500">Amount</dt>
                  <dd className="font-semibold text-slate-900">{formatUGX(amount)}</dd>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-slate-500">Asset</dt>
                  <dd className="font-semibold text-slate-900">{investmentAsset}</dd>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-slate-500">Rate</dt>
                  <dd className="font-semibold text-slate-900">{investmentRate || 0}%</dd>
                </div>
              </dl>
              <Input
                label="Your password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Confirm with your password"
                autoFocus
              />
            </>
          )}
          {error && <Alert tone="error">{error}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
        </div>
      </Modal>
    </>
  );
}

export default Invest;
