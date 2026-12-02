import { useState } from 'react';
import axios from 'axios';
import { HandCoins, Smartphone, Vault } from 'lucide-react';
import { Alert, Button, Input, Modal, OptionCard, PaymentResultModal, PhoneField, type PaymentResult } from '../ui';
import { formatUGX } from '../../lib/format';
import { payoutFailure, payoutResult } from '../../lib/relworx';

function AdminWithdraw() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [mobileMoneyNumber, setMobileMoneyNumber] = useState('');
  const [amount, setamount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [method, setMethod] = useState<'online' | 'offline'>('online');
  const [payResult, setPayResult] = useState<PaymentResult | null>(null);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setFormError(null);
    setSuccess(null);
    setPassword('');
    setMobileMoneyNumber('');
    setamount('');
    setMethod('online');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!password || !mobileMoneyNumber || !amount || parseFloat(amount) <= 0) {
      setFormError('Please enter a valid password, mobile money number and amount.');
      return;
    }

    const value = formatUGX(parseFloat(amount));
    const online = method === 'online';
    const details: [string, string][] = [
      ['Type', online ? 'Online (mobile money)' : 'Offline (cash)'],
      ['Amount', value],
      [online ? 'Sent to' : 'Admin phone', mobileMoneyNumber],
    ];
    const failTitle = online ? 'Withdrawal not sent' : 'Withdrawal not recorded';
    try {
      setIsLoading(true);
      setPayResult({
        state: 'waiting',
        title: online ? 'Sending through Relworx…' : 'Recording…',
        message: online ? `Sending ${value} to ${mobileMoneyNumber}.` : `Recording an offline withdrawal of ${value}.`,
      });
      const response = await axios.post(
        'https://zillioncapital.app/server/admin_withdraw.php',
        { password, mobileMoneyNumber, amount, method },
        { timeout: 90000 },
      );
      const result = payoutResult(response.data, {
        okTitle: online ? 'Withdrawal sent' : 'Offline withdrawal recorded',
        okMessage: online ? `${value} was sent to ${mobileMoneyNumber}.` : `${value} was recorded. No money was sent.`,
        failTitle,
        details,
      });
      setPayResult(result);
      if (result.state === 'success') setSuccess(response.data.message || 'Withdraw successful!');
      else setFormError(result.message);
    } catch (error) {
      const result = payoutFailure(error, failTitle, details);
      setPayResult(result);
      setFormError(result.message);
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
        description="Withdraw company funds online (mobile money) or record cash taken offline"
        icon={<Vault className="h-5 w-5" />}
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2" role="radiogroup">
            <OptionCard
              selected={method === 'online'}
              onSelect={() => setMethod('online')}
              icon={<Smartphone className="h-5 w-5" />}
              title="Online"
              description="Money is sent to the mobile money number below."
            />
            <OptionCard
              selected={method === 'offline'}
              onSelect={() => setMethod('offline')}
              icon={<HandCoins className="h-5 w-5" />}
              title="Offline"
              description="Cash already taken. Nothing is sent; the withdrawal is only recorded."
            />
          </div>
          <PhoneField
            label={method === 'online' ? 'Mobile money number' : 'Admin phone number'}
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
              {isLoading ? 'Processing...' : method === 'online' ? 'Send withdrawal' : 'Record offline withdrawal'}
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

export default AdminWithdraw;
