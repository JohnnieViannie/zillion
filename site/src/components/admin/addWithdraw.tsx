import { useState } from 'react';
import axios from 'axios';
import { ArrowUpFromLine } from 'lucide-react';
import { Alert, Button, Input, Modal, PaymentResultModal, PhoneField, type PaymentResult } from '../ui';
import { formatUGX } from '../../lib/format';
import { payoutFailure, payoutResult } from '../../lib/relworx';
import WithdrawPreview from './WithdrawPreview';

function AddWithdraw() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [payResult, setPayResult] = useState<PaymentResult | null>(null);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setFormError(null);
    setSuccess(null);
    setPhone('');
    setAmount('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!phone || !amount || parseFloat(amount) <= 0) {
      setFormError('Please enter a valid phone number and amount.');
      return;
    }

    const details: [string, string][] = [['Amount', formatUGX(parseFloat(amount))], ['Sent to', phone]];
    try {
      setIsLoading(true);
      setPayResult({ state: 'waiting', title: 'Sending through Relworx…', message: `Sending ${formatUGX(parseFloat(amount))} to ${phone}.` });
      const response = await axios.post('https://zillioncapital.app/server/addWithdraw.php', { phone, amount }, { timeout: 90000 });
      const result = payoutResult(response.data, {
        okTitle: 'Withdrawal sent',
        okMessage: `${formatUGX(parseFloat(amount))} was sent to ${phone} and taken off the member's balance.`,
        failTitle: 'Withdrawal not sent',
        details,
      });
      setPayResult(result);
      if (result.state === 'success') setSuccess('Withdraw successful!');
      else setFormError(result.message);
    } catch (error) {
      const result = payoutFailure(error, 'Withdrawal not sent', details);
      setPayResult(result);
      setFormError(result.message);
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<ArrowUpFromLine className="h-4 w-4 text-slate-500" />}>
        Online withdraw
      </Button>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Record an online withdrawal"
        description="Debit a member's savings account"
        icon={<ArrowUpFromLine className="h-5 w-5" />}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <PhoneField label="Member phone number" value={phone} onChange={setPhone} required autoFocus />
          <Input label="Amount" type="number" prefix="UGX" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" required />
          <WithdrawPreview phone={phone} amount={amount} />
          <Alert tone="info">Online: the money is sent to the member&apos;s mobile money number and taken off their balance.</Alert>
          {formError && <Alert tone="error">{formError}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" loading={isLoading}>
              {isLoading ? 'Processing...' : 'Send online withdrawal'}
            </Button>
          </div>
        </form>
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
}

export default AddWithdraw;
