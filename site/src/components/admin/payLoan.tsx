import { useState } from 'react';
import axios from 'axios';
import 'react-phone-input-2/lib/style.css';
import PhoneInput from 'react-phone-input-2';

function PayLoan() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [phone, setPhone] = useState('');
    const [loans, setLoans] = useState<any[]>([]);
    const [selectedLoanId, setSelectedLoanId] = useState('');
    const [selectedLoanBalance, setSelectedLoanBalance] = useState(0); 
    const [amount, setAmount] = useState('');
    const [userSaving, setUserSaving] = useState(0);  // Store user's savings
    const [payWithSavings, setPayWithSavings] = useState(false);  // Track if user wants to pay with savings
    const [currentStep, setCurrentStep] = useState(1);
    const [formError, setFormError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const openModal = () => setIsModalOpen(true);
    const closeModal = () => {
        setIsModalOpen(false);
        setFormError(null);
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
                setUserSaving(response.data.userSaving);  // Set user's savings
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
            setSelectedLoanBalance(parseFloat(selectedLoan.loan_balance));  // Store the loan balance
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
            phone: phone,
            payWithSavings: payWithSavings,  // Add a flag for paying with savings
        };

        try {
            setIsLoading(true);
            const response = await axios.post('https://zillioncapital.app/server/admin_payloan.php', depositData);

            if (response.data.status === 'success') {
                alert('Loan paid successfully!');
                closeModal();
                window.location.reload();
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
            <a href="#" onClick={openModal} className="btn d-inline-flex btn-sm btn-primary border-base mx-1">
                <span className="pe-2">
                    <i className="bi bi-plus"></i>
                </span>
                <span>Pay loan</span>
            </a>

            {isModalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-content">
                        <span className="close-modal" onClick={closeModal}>X</span>
                        <h2> Pay Loan</h2>
                        <br></br>
                        {currentStep === 1 && (
                            <form onSubmit={handlePhoneSubmit}>
                                <div className="form-group">
                                    <label htmlFor="phone">Enter user phone number</label>
                                    <PhoneInput
                                        country={'ug'}
                                        value={phone}
                                        onChange={(value) => setPhone(value)}
                                        placeholder="Enter phone number"
                                        enableAreaCodes={true}
                                        enableTerritories={true}
                                        disableDropdown={false}
                                        autoFormat={true}
                                        inputProps={{
                                            name: 'phone',
                                            required: true,
                                            autoFocus: true,
                                        }}
                                    />
                                </div>
                                {formError && <p className="error">{formError}</p>}
                                <div className="form-group">
                                    <button type="submit" className="btn btn-primary" disabled={isLoading}>
                                        {isLoading ? 'Searching...' : 'Next'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {currentStep === 2 && (
                            <form onSubmit={handleDepositSubmit}>
                                <div className="form-group">
                                    <label htmlFor="loan">Select Loan</label>
                                    <select
                                        id="loan"
                                        value={selectedLoanId}
                                        onChange={handleLoanSelection}
                                        required
                                    >
                                        <option value="">-- Select Loan --</option>
                                        {loans.map((loan, index) => (
                                            <option key={loan.id} value={loan.id}>
                                                Loan #{index + 1} - Balance: {loan.loan_balance}
                                            </option>
                                        ))}
                                    </select>
                                </div>


<div className="form-group" style={{ display: 'flex', alignItems: 'center' }}>
    <label>
        <input 
            type="checkbox" 
            checked={payWithSavings}
            onChange={() => setPayWithSavings(!payWithSavings)} 
        />
        Pay using savings
    </label>
</div>

                                {payWithSavings && (
                                    <div className="form-group">
                                        <label htmlFor="savingsAmount">Enter amount to pay from savings (Max: {userSaving})</label>
                                        <input
                                            type="number"
                                            id="savingsAmount"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="Enter amount"
                                            required
                                            min="1"
                                            max={userSaving}  // Prevent exceeding savings
                                        />
                                    </div>
                                )}

                                {!payWithSavings && (
                                    <div className="form-group">
                                        <label htmlFor="amount">Enter Amount</label>
                                        <input
                                            type="number"
                                            id="amount"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="Enter amount"
                                            required
                                            min="1"
                                            max={selectedLoanBalance}  // Prevents the user from entering more than the balance
                                        />
                                    </div>
                                )}

                                {formError && <p className="error">{formError}</p>}
                                <div className="form-group">
                                    <button type="submit" className="btn btn-primary" disabled={isLoading}>
                                        {isLoading ? 'Processing...' : 'Submit'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

export default PayLoan;
