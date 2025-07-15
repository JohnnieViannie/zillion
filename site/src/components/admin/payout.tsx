import { useState, useEffect } from 'react';
import axios from 'axios';

// Modal Component
const Modal = ({
  show,
  amount,
  onClose,
  onConfirmFullPayment,
  onSubmitPartialPayment,
  isProcessing,
  error,
}: {
  show: boolean;
  amount: number;
  onClose: () => void;
  onConfirmFullPayment: (password: string) => void;
  onSubmitPartialPayment: (value: number, password: string) => void;
  isProcessing: boolean;
  error: string;
}) => {
  // Set initial state values with proper types
  const [step, setStep] = useState<number>(1);
  const [partialAmount, setPartialAmount] = useState<number | undefined>(undefined);
  const [password, setPassword] = useState<string>('');
  const [percentage, setPercentage] = useState<number | undefined>(undefined); // For percentage input
  const [isPercentageSelected, setIsPercentageSelected] = useState<boolean>(false); // Track user selection

  const handleNextStep = () => {
    setStep(2);
  };

  const handleFullPaymentStep = () => {
    setStep(3);
  };

  const handlePartialPaymentSubmit = () => {
    // Check if partialAmount is defined before comparison
    if (partialAmount !== undefined && partialAmount > amount) {
      alert('The amount entered cannot exceed the available interest.');
    } else {
      setStep(4);
    }
  };

  const handlePartialPaymentConfirm = () => {
    if (partialAmount !== undefined) {
      onSubmitPartialPayment(partialAmount, password); // Send partial payment with password
    }
  };

  const handleFullPaymentSubmit = () => {
    onConfirmFullPayment(password); // Send password for verification
  };

  // Handle amount calculation based on percentage
  const handlePercentageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputPercentage = Number(e.target.value);
    setPercentage(inputPercentage);
    setPartialAmount(Math.floor((inputPercentage / 100) * amount)); // Calculate the amount equivalent to the percentage
  };

  // Handle switching between amount and percentage
  const handleSelectOption = (option: 'percentage' | 'amount') => {
    setIsPercentageSelected(option === 'percentage');
    setPartialAmount(0); // Reset the partial amount
    setStep(2.5); // Step to choose percentage or amount
  };

  if (!show) {
    return null;
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <span className="right" onClick={onClose}>X</span>

        {step === 1 ? (
          <>
            <h3>Do you want to pay all the {amount}?</h3>
            <div className="modal-buttons">
              <button 
                className="left"
                onClick={handleFullPaymentStep}
                disabled={isProcessing}
              >
                Yes, proceed
              </button>
              <button 
                className="right"
                onClick={handleNextStep}
                disabled={isProcessing}
              >
                No, add amount
              </button>
            </div>
          </>
        ) : step === 2 ? (
          <>
            <h3>Select how you want to pay out:</h3>
            <div className="modal-buttons">
              <button 
                onClick={() => handleSelectOption('percentage')} 
                className="left"
                disabled={isProcessing}
              >
                Pay by Percentage
              </button>
              <button 
                onClick={() => handleSelectOption('amount')} 
                className="right"
                disabled={isProcessing}
              >
                Pay by Amount
              </button>
            </div>
          </>
        ) : step === 2.5 && isPercentageSelected ? (
          <>
            <h3>Enter the percentage of interest to pay out:</h3>
            <input
              type="number"
              value={percentage}
              onChange={handlePercentageChange}
              placeholder="Enter percentage"
              className="modal-input"
              min={0}
              max={100}
            />
            <p>Amount equivalent to {percentage}%: {partialAmount}</p>
            <div className="modal-buttons">
              <button 
                onClick={() => { setStep(2); }} 
                className="left"
                disabled={isProcessing}
              >
                Back
              </button>
              <button 
                className="right"
                onClick={handlePartialPaymentSubmit}
                disabled={isProcessing || partialAmount === undefined || partialAmount <= 0}
              >
                Next
              </button>
            </div>
          </>
        ) : step === 2.5 && !isPercentageSelected ? (
          <>
            <h3>Enter the amount you want to pay out (max: {amount}):</h3>
            <input
              type="number"
              value={partialAmount || ''}
              onChange={(e) => setPartialAmount(Number(e.target.value))}
              placeholder="Enter amount"
              className="modal-input"
              min={0}
              max={amount}
            />
            <div className="modal-buttons">
              <button 
                onClick={() => { setStep(2); }} 
                className="left"
                disabled={isProcessing}
              >
                Back
              </button>
              <button 
                className="right"
                onClick={handlePartialPaymentSubmit}
                disabled={isProcessing || partialAmount === undefined || partialAmount <= 0}
              >
                Next
              </button>
            </div>
          </>
        ) : step === 3 ? (
          <>
            <h3>Enter your password to confirm full payment:</h3>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="modal-input"
            />
            <div className="modal-buttons">
              <button 
                onClick={() => { setStep(1); }} 
                className="left"
                disabled={isProcessing}
              >
                Back
              </button>
              <button 
                className="right"
                onClick={handleFullPaymentSubmit}
                disabled={isProcessing}
              >
                {isProcessing ? 'Processing...' : 'Confirm Payment'}
              </button>
            </div>
          </>
        ) : (
          <>
            <h3>Enter your password to confirm partial payment of {partialAmount}:</h3>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="modal-input"
            />
            <div className="modal-buttons">
              <button 
                onClick={() => { setStep(2); }} 
                className="left"
                disabled={isProcessing}
              >
                Back
              </button>
              <button 
                className="right"
                onClick={handlePartialPaymentConfirm}
                disabled={isProcessing || !password || partialAmount === undefined}
              >
                {isProcessing ? 'Processing...' : 'Confirm Payment'}
              </button>
            </div>
          </>
        )}
        {error && <div style={{ color: 'red', marginTop: '10px' }}>{error}</div>}
      </div>
    </div>
  );
};

// Payout Component
function Payout({ totalInterest }: { totalInterest: number }) {
  const [showModal, setShowModal] = useState(false);
  const [amount, setAmount] = useState<number>(0); 
  const [email, setUserEmail] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    setAmount(Math.floor(totalInterest));
  }, [totalInterest]);

  useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      const parsedUserData = JSON.parse(storedUserData);
      setUserEmail(parsedUserData.user.email);
    }
  }, []);

  const handlePayInterest = () => {
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleConfirmFullPayment = (password: string) => {
    setError('');
    setIsProcessing(true);

    axios.post('https://zillioncapital.app/server/fullIntrestPay.php', { amount, password, email })
      .then(response => {
        if (response.data.status === 'success') {
          setShowModal(false);
          window.location.reload();
        } else {
          setError(response.data.message || 'Failed to process payment.');
        }
        
        setIsProcessing(false);
      })
      .catch(error => {
        setError(error.response?.data?.message || 'Failed to process payment. Please check your password and try again.');
        setIsProcessing(false);
      });
  };

  const handlePartialPayment = (partialAmount: number, password: string) => {
    setError('');
    setIsProcessing(true);

    axios.post('https://zillioncapital.app/server/partIntrestPay.php', { partialAmount, password, email })
      .then(response => {
        if (response.data.status === 'success') {
          setShowModal(false);
          window.location.reload();
        } else {
          setError(response.data.message || 'Failed to process payment.');
          
        }
        setIsProcessing(false);
      })
      .catch(error => {
        setError(error.response?.data?.message || 'Failed to process payment. Please check your password and try again.');
        setIsProcessing(false);
      });
  };

  return (
    <div>
      <button onClick={handlePayInterest} className="btn btn-primary">
        Pay out Interest
      </button>
      <Modal
        show={showModal}
        amount={amount}
        onClose={handleCloseModal}
        onConfirmFullPayment={handleConfirmFullPayment}
        onSubmitPartialPayment={handlePartialPayment}
        isProcessing={isProcessing}
        error={error}
      />
    </div>
  );
}

export default Payout;
