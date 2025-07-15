import { useState } from 'react';
import axios from 'axios';

function AddExpense() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [expense, setExpense] = useState('');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const openModal = () => setIsModalOpen(true);
    const closeModal = () => {
        setIsModalOpen(false);
        setFormError(null);
        setExpense('');
        setAmount('');
        setDescription('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);

        // Check for empty fields and validate amount
        if (!expense || !amount || !description || isNaN(Number(amount)) || parseFloat(amount) <= 0) {
            setFormError('Please enter a valid expense and amount.');
            return;
        }

        // Prepare data to send
        const addExpenseData = {
            expense,
            amount,
            description // Description is optional
        };

        try {
            setIsLoading(true);
            const response = await axios.post('https://zillioncapital.app/server/addExpense.php', addExpenseData);

            if (response.data.status === 'success') {
                alert('Expense added successfully!');
                window.location.reload();
                closeModal();
              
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
            <a href="#" onClick={openModal} className="btn d-inline-flex btn-sm btn-primary border-base mx-1">
                <span className="pe-2">
                    <i className="bi bi-plus"></i>
                </span>
                <span>Expenses</span>
            </a>

            {isModalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-content">
                        <span className="close-modal" onClick={closeModal}>X</span>
                        <h2>Make an Expense</h2>
                        <br />
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <input
                                    type="text"
                                    id="expense"
                                    value={expense}
                                    onChange={(e) => setExpense(e.target.value)}
                                    placeholder="Enter expense name e.g food"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <input
                                    type="number"
                                    id="amount"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="Enter amount"
                                    min="0" // Ensure it's not negative
                                    step="0.01" // Allow decimal values
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <input
                                    type="text"
                                    id="description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Enter description (optional)"
                                />
                            </div>
                            {formError && <p className="error">{formError}</p>}
                            <div className="form-group">
                                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                                    {isLoading ? 'Processing...' : 'Submit'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}

export default AddExpense;
