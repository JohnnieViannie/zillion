import { useState } from 'react';
import axios from 'axios';
import 'react-phone-input-2/lib/style.css'; // Import the styling for the phone input
import PhoneInput from 'react-phone-input-2';

function AddLoan() {
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [currentStep, setCurrentStep] = useState<number>(1);
    const [loanAmount, setLoanAmount] = useState<number | undefined>(undefined);
    const [phone, setPhone] = useState<string | undefined>(undefined); // Changed to string to match PhoneInput type
    const [loanPeriod, setLoanPeriod] = useState<number>(30);
    const [isLoading, setLoading] = useState<boolean>(false);
    const [formError, setFormError] = useState<string | null>(null);

    const openModal = () => setIsModalOpen(true);
    const closeModal = () => {
        setIsModalOpen(false);
        setCurrentStep(1);
        setFormError(null);
    };

    const nextStep = () => {
        setCurrentStep(currentStep + 1);
    };

    const prevStep = () => {
        setCurrentStep(currentStep - 1);
    };

    const calculateTotalPaybackForPeriod = (period: number): number => {
        if (loanAmount === undefined) return 0;
        const interestRate = getInterestRateForPeriod(period);
        const totalInterest = loanAmount * interestRate;
        return Math.round(loanAmount + totalInterest);
    };

    const getInterestRateForPeriod = (period: number): number => {
        switch (period) {
            case 30:
                return 0.04;
            case 90:
                return 0.10;
            case 180:
                return 0.15;
            default:
                return 0.04;
        }
    };

    const handleSubmit = async () => {
        if (loanAmount === undefined || loanAmount <= 0) {
            setFormError('Loan amount must be greater than zero.');
            return;
        }

        if (!phone) {
            setFormError('Phone number is required.');
            return;
        }

        const loanData = {
            amount: loanAmount,
            period: loanPeriod,
            payback: calculateTotalPaybackForPeriod(loanPeriod),
            phone: phone,
        };

        try {
            setLoading(true);
            const response = await axios.post('https://zillioncapital.app/server/addLoan.php', loanData);
            
            setLoading(false);
            if (response.data.status === 'success') {
                alert('Loan Requested Successfully!');
                window.location.reload();
                closeModal();
            } else {
                setFormError(response.data.message || 'Failed to request the loan. Please try again.');
            }
        } catch (error) {
            setLoading(false);
            setFormError('Failed to request the loan. Please try again.');
            console.error(error);
        }
    };

    const renderStep = () => {
        switch (currentStep) {
            case 1:
                return (
                    <div>
                        <h2>Step 1: Enter Loan Amount</h2>
                        <p style={{ textAlign: 'left' }}>Enter user's registered number</p>
                        <PhoneInput
                            country={'ug'}
                            value={phone}
                            onChange={(value) => setPhone(value)}
                            placeholder="Phone Number"
                            enableAreaCodes={true}
                            enableTerritories={true}
                            disableDropdown={false}
                            autoFormat={true}
                        />
                        <input
                            type="number"
                            placeholder="Loan Amount"
                            value={loanAmount ?? ''}
                            onChange={(e) => setLoanAmount(Number(e.target.value))}
                        />
                        {loanAmount !== undefined && loanAmount > 0 && (
                            <div className="review">
                                <br />
                                <p>Estimated Payback:</p>
                                <p>
                                    <span className="b">30 Days (4% Interest Rate):</span> Ugx {calculateTotalPaybackForPeriod(30).toLocaleString()}
                                </p>
                                <p>
                                    <span className="b">90 Days (10% Interest Rate):</span> Ugx {calculateTotalPaybackForPeriod(90).toLocaleString()}
                                </p>
                                <p>
                                    <span className="b">180 Days (15% Interest Rate):</span> Ugx {calculateTotalPaybackForPeriod(180).toLocaleString()}
                                </p>
                                <small>Based on the entered amount and available loan periods</small>
                            </div>
                        )}
                        <div className="button-container">
                            <button className="next-button" onClick={nextStep}>
                                Next
                            </button>
                        </div>
                    </div>
                );
            case 2:
                return (
                    <div>
                        <h2>Step 2: Choose Repayment Plan</h2>
                        <select value={loanPeriod} onChange={(e) => setLoanPeriod(Number(e.target.value))}>
                            <option value={30}>30 Days (4% Interest)</option>
                            <option value={90}>90 Days (10% Interest)</option>
                            <option value={180}>180 Days (15% Interest)</option>
                        </select>
                        <div className="button-container">
                            <button className="prev-button" onClick={prevStep}>
                                Previous
                            </button>
                            <button className="next-button" onClick={nextStep}>
                                Next
                            </button>
                        </div>
                    </div>
                );
            case 3:
                return (
                    <div className="review">
                        <h2>Step 3: Review & Submit</h2>
                        <p>Review your loan request before submitting.</p>
                        {formError && <p className="error">{formError}</p>}
                        <ul>
                            <li><span className="b">Amount:</span> Ugx {loanAmount?.toLocaleString()}</li>
                            <li><span className="b">Loan Period:</span> {loanPeriod} {loanPeriod > 1 ? 'Days' : 'Day'}</li>
                            <li><span className="b">Interest rate:</span> {getInterestRateForPeriod(loanPeriod) * 100}%</li>
                            <li><span className="b">Total Amount to Pay Back:</span> Ugx {calculateTotalPaybackForPeriod(loanPeriod).toLocaleString()}</li>
                        </ul>
                        <div className="button-container">
                            <button className="prev-button" onClick={prevStep}>
                                Previous
                            </button>
                            <button className="next-button" onClick={handleSubmit}>
                                {isLoading ? 'Processing' : 'Submit'}
                            </button>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <>
            <button onClick={openModal} className="btn d-inline-flex btn-sm btn-primary mx-1">
                <span className="pe-2">
                    <i className="bi bi-plus"></i>
                </span>
                <span>Loan</span>
            </button>

            {isModalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-content">
                        <span className="close-modal" onClick={closeModal}>X</span>
                        <br />
                        {renderStep()}
                    </div>
                </div>
            )}
        </>
    );
}

export default AddLoan;
