import { useState } from 'react';
import axios from 'axios';
import { HandCoins } from 'lucide-react';
import { Alert, Button, Input, Modal, PhoneField } from '../ui';
import WithdrawPreview from './WithdrawPreview';

function OfflineWithdraw() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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

    try {
      setIsLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/OflineWithdraw.php', { phone, amount });
      if (response.data.status === 'success') {
        setSuccess('Offline withdrawal recorded.');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        setFormError(response.data.message || 'Failed to make the withdrawal. Please try again.');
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
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<HandCoins className="h-4 w-4 text-slate-500" />}>
        Offline withdraw
      </Button>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Record an offline withdrawal"
        description="Cash already given to the member"
        icon={<HandCoins className="h-5 w-5" />}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <PhoneField label="Member phone number" value={phone} onChange={setPhone} required autoFocus />
          <Input label="Amount" type="number" prefix="UGX" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" required />
          <WithdrawPreview phone={phone} amount={amount} />
          <Alert tone="info">Offline: no money is sent. This only records cash you have already handed over and takes it off the member&apos;s balance.</Alert>
          {formError && <Alert tone="error">{formError}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" loading={isLoading}>
              {isLoading ? 'Processing...' : 'Record offline withdrawal'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default OfflineWithdraw;
