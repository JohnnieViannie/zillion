import { useState } from 'react';
import axios from 'axios';
import { Receipt } from 'lucide-react';
import { Alert, Button, Input, Modal } from '../ui';

function AddExpense() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expense, setExpense] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setFormError(null);
    setSuccess(null);
    setExpense('');
    setAmount('');
    setDescription('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!expense || !amount || !description || isNaN(Number(amount)) || parseFloat(amount) <= 0) {
      setFormError('Please enter a valid expense, amount and description.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/addExpense.php', { expense, amount, description });
      if (response.data.status === 'success') {
        setSuccess('Expense added successfully!');
        setTimeout(() => window.location.reload(), 1200);
      } else {
        setFormError(response.data.message || 'Failed to add expense. Please try again.');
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
      <Button variant="outline" size="sm" onClick={openModal} leftIcon={<Receipt className="h-4 w-4 text-rose-500" />}>
        Expense
      </Button>

      <Modal open={isModalOpen} onClose={closeModal} title="Record an expense" icon={<Receipt className="h-5 w-5" />} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Expense" value={expense} onChange={(e) => setExpense(e.target.value)} placeholder="e.g. Office supplies" required autoFocus />
          <Input
            label="Amount"
            type="number"
            prefix="UGX"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            required
          />
          <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" />
          {formError && <Alert tone="error">{formError}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" loading={isLoading}>
              {isLoading ? 'Processing...' : 'Save expense'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default AddExpense;
