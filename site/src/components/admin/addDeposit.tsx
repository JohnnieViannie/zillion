import { useState } from 'react';
import axios from 'axios';
import { ArrowDownToLine } from 'lucide-react';
import { Alert, Button, Input, Modal, PhoneField } from '../ui';

function AddDeposit({ label = 'Deposit' }: { label?: string }) {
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
      const response = await axios.post('https://zillioncapital.app/server/addDeposit.php', { phone, amount });
      if (response.data.status === 'success') {
        setSuccess('Deposit successful!');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        setFormError(response.data.message || 'Failed to make the deposit. Please try again.');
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
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<ArrowDownToLine className="h-4 w-4 text-accent-600" />}>
        {label}
      </Button>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Record a deposit"
        description="Credit a member's savings account"
        icon={<ArrowDownToLine className="h-5 w-5" />}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <PhoneField label="Member phone number" value={phone} onChange={setPhone} required autoFocus />
          <Input label="Amount" type="number" prefix="UGX" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" required />
          {formError && <Alert tone="error">{formError}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" loading={isLoading}>
              {isLoading ? 'Processing...' : 'Record deposit'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default AddDeposit;
