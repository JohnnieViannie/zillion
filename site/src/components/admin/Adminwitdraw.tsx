import { useState } from 'react';
import axios from 'axios';
import { Vault } from 'lucide-react';
import { Alert, Button, Input, Modal, PhoneField } from '../ui';

function AdminWithdraw() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [mobileMoneyNumber, setMobileMoneyNumber] = useState('');
  const [amount, setamount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setFormError(null);
    setSuccess(null);
    setPassword('');
    setMobileMoneyNumber('');
    setamount('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!password || !mobileMoneyNumber || !amount || parseFloat(amount) <= 0) {
      setFormError('Please enter a valid password, mobile money number and amount.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/admin_withdraw.php', {
        password,
        mobileMoneyNumber,
        amount,
      });
      if (response.data.status === 'success') {
        setSuccess('Withdraw successful!');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        setFormError(response.data.message || 'Failed to make the withdraw. Please try again.');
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
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<Vault className="h-4 w-4 text-slate-500" />}>
        Admin withdraw
      </Button>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title="Admin withdrawal"
        description="Withdraw company funds to a mobile money number"
        icon={<Vault className="h-5 w-5" />}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <PhoneField
            label="Mobile money number"
            value={mobileMoneyNumber}
            onChange={setMobileMoneyNumber}
            name="mobileMoneyNumber"
            required
            autoFocus
          />
          <Input label="Amount" type="number" prefix="UGX" value={amount} onChange={(e) => setamount(e.target.value)} placeholder="0" required />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Confirm with your password"
            required
          />
          {formError && <Alert tone="error">{formError}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" loading={isLoading}>
              {isLoading ? 'Processing...' : 'Withdraw'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default AdminWithdraw;
