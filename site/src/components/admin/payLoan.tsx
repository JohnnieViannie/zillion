import { useState } from 'react';
import axios from 'axios';
import { HandCoins } from 'lucide-react';
import { Alert, Button, Checkbox, Input, Modal, PhoneField, Select, Stepper } from '../ui';
import { formatUGX } from '../../lib/format';

function PayLoan() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phone, setPhone] = useState('');
    const [loans, setLoans] = useState<{ id: string; loan_balance: string | number }[]>([]);
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [selectedLoanBalance, setSelectedLoanBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [userSaving, setUserSaving] = useState(0);
  const [payWithSavings, setPayWithSavings] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setFormError(null);
    setSuccess(null);
    setPhone('');
    setLoans([]);
    setSelectedLoanId('');
    setAmount('');
    setPayWithSavings(false);
    setCurrentStep(1);
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!phone) {
      setFormError('Please enter a valid phone number.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/loanList.php', { phone });
      if (response.data.status === 'success' && response.data.loans.length > 0) {
        setLoans(response.data.loans);
        setUserSaving(response.data.userSaving);
        setCurrentStep(2);
      } else {
        setFormError(response.data.message || 'No loans found for this phone number.');
      }
    } catch (error) {
      setFormError('An error occurred. Please try again.');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoanSelection = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedLoan = loans.find((loan) => loan.id === e.target.value);
    if (selectedLoan) {
      setSelectedLoanId(selectedLoan.id);
      setSelectedLoanBalance(parseFloat(String(selectedLoan.loan_balance)));
    }
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const paymentAmount = parseFloat(amount);

    if (!selectedLoanId || !amount || paymentAmount <= 0) {
      setFormError('Please select a loan and enter a valid amount.');
      return;
    }
    if (paymentAmount > selectedLoanBalance) {
      setFormError('The entered amount cannot be greater than the loan balance.');
      return;
    }
    if (payWithSavings && paymentAmount > userSaving) {
      setFormError('The entered amount cannot be greater than your available savings.');
      return;
    }

    const depositData = {
      loan_id: selectedLoanId,
      amount: paymentAmount,
      phone,
      payWithSavings,
    };

    try {
      setIsLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/admin_payloan.php', depositData);
      if (response.data.status === 'success') {
        setSuccess('Loan paid successfully!');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        setFormError(response.data.message || 'Failed to make the payment. Please try again.');
      }
    } catch (error) {
      setFormError('An error occurred. Please try again.');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<HandCoins className="h-4 w-4 text-peach-500" />}>
        Record repayment
      </Button>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Record loan repayment"
        description="Apply a payment to a member's outstanding loan"
        icon={<HandCoins className="h-5 w-5" />}
      >
        <Stepper steps={['Find member', 'Payment']} current={currentStep} />

        {currentStep === 1 && (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <PhoneField label="Member phone number" value={phone} onChange={setPhone} required autoFocus />
            {formError && <Alert tone="error">{formError}</Alert>}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" loading={isLoading}>
                {isLoading ? 'Searching...' : 'Find loans'}
              </Button>
            </div>
          </form>
        )}

        {currentStep === 2 && (
          <form onSubmit={handleDepositSubmit} className="space-y-4">
            <Select label="Loan" value={selectedLoanId} onChange={handleLoanSelection} required>
              <option value="">Select a loan</option>
              {loans.map((loan, index) => (
                <option key={loan.id} value={loan.id}>
                  Loan #{index + 1} — Balance {formatUGX(loan.loan_balance)}
                </option>
              ))}
            </Select>

            <Checkbox
              checked={payWithSavings}
              onChange={() => setPayWithSavings(!payWithSavings)}
              label="Pay using savings"
              description={`Available savings: ${formatUGX(userSaving)}`}
            />

            <Input
              label={payWithSavings ? `Amount from savings (max ${formatUGX(userSaving)})` : 'Amount'}
              type="number"
              prefix="UGX"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              required
              min="1"
              max={payWithSavings ? userSaving : selectedLoanBalance}
              hint={selectedLoanId ? `Loan balance: ${formatUGX(selectedLoanBalance)}` : undefined}
            />

            {formError && <Alert tone="error">{formError}</Alert>}
            {success && <Alert tone="success">{success}</Alert>}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCurrentStep(1)}>
                Back
              </Button>
              <Button type="submit" loading={isLoading}>
                {isLoading ? 'Processing...' : 'Record payment'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}

export default PayLoan;
