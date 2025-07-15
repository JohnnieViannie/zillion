import React, { useState, useEffect } from 'react';
import axios from 'axios';
import WithdrawSection from './withdraw';
import PaymentHelper from '../paymentHelper';

// Define the type for the props
interface DepositSectionProps {
  totalBalance: number;
  authwithdraw: any; // Changed to number as per your interface
  totalIntrest: number; // Added this to fix the missing prop error
}

const DepositSection: React.FC<DepositSectionProps> = ({ totalBalance, authwithdraw, totalIntrest }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [auth, setAuth] = useState(false); // Keep as boolean
  const [isSending, setSending] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [depositMethod, setDepositMethod] = useState<string>('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [mobileMoneyAmount, setMobileMoneyAmount] = useState('');

  // Fetch user data from local storage using useEffect
  useEffect(() => {
    // No need to use parseInt, since authwithdraw is already a number
    if (parseInt(authwithdraw) === 1) {
      setAuth(true);
    }
  }, [authwithdraw]); // This will update `auth` when `authwithdraw` changes

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentStep(1);
    setDepositMethod('');
    setReceiptFile(null);
  };

  const handleMethodChange = (method: string) => setDepositMethod(method);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setReceiptFile(e.target.files[0]);
    }
  };

  const nextStep = () => setCurrentStep((prevStep) => prevStep + 1);
  const prevStep = () => setCurrentStep((prevStep) => prevStep - 1);

  const handleSubmit = async () => {
    setSending(true);
    try {
      const storedUserData = localStorage.getItem('userData');
      if (!storedUserData) {
        throw new Error("User data not found in local storage.");
      }
      const parsedUserData = JSON.parse(storedUserData);
      const userId = parsedUserData.user?.user_id;

      const formData = new FormData();
      formData.append('user_id', userId);

      if (receiptFile) {
        formData.append('receipt', receiptFile);
      }

      const response = await axios.post('https://zillioncapital.app/server/collection.php', formData);
      if (response.data.status === 'success') {
        alert('Deposit submitted successfully');
        setSending(false);
      } else {
        alert('Failed to send receipt. Check image type and try again');
        setSending(false);
      }
      closeModal();
    } catch (error) {
      setSending(false);
      console.error(error);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="review">
            <h2>Step 1: Choose Deposit Option</h2>
            <select value={depositMethod} onChange={(e) => handleMethodChange(e.target.value)}>
              <option value="">Select a method</option>
              <option value="mobile-money">Mobile Money</option>
              <option value="bank-account">Bank Account</option>
              <option value="upload-receipt">Upload Deposit Receipt</option>
            </select>
            <div className="button-container">
              <button className="next-button" onClick={nextStep} disabled={!depositMethod}>
                Next
              </button>
            </div>
          </div>
        );
      case 2:
        if (depositMethod === 'bank-account') {
          return (
            <div className="review">
              <h2>Step 2: Bank Account Details</h2>
              <p>Please deposit to the following bank account:</p>
              <ul>
                <li><strong>Bank:</strong> [Bank Name]</li>
                <li><strong>Account Number:</strong> [Account Number]</li>
                <li><strong>Account Name:</strong> [Account Name]</li>
              </ul>
              <p>After making the deposit, please upload the receipt in the next step.</p>
              <div className="button-container">
                <button className="prev-button" onClick={prevStep}>Previous</button>
                <button className="next-button" onClick={nextStep}>Next</button>
              </div>
            </div>
          );
        } else if (depositMethod === 'mobile-money') {
          return (
            <div className="review">
              <h2>Step 2 Mobile Money</h2>
              
              
              {/* Show the user's registered number for mobile money deposits */}
              <div style={{ marginBottom: 8 }}>
                <strong>All deposits will be made using your registered number: </strong>
                <span style={{ color: '#007bff' }}>{JSON.parse(localStorage.getItem('userData')||'{}').user?.phone_number || 'Not found'}</span>
              </div>
              <label>Enter Amount:
                <input
                  type="number"
                  value={mobileMoneyAmount}
                  onChange={e => setMobileMoneyAmount(e.target.value)}
                  placeholder="Enter amount to deposit"
                  style={{ marginLeft: 8 }}
                />
              </label>
              <div className="button-container">
                <button className="prev-button" onClick={prevStep}>Previous</button>
                <button className="nxt-button" onClick={async () => {
                  setSending(true);
                  try {
                    const storedUserData = localStorage.getItem('userData');
                    if (!storedUserData) throw new Error('User data not found in local storage.');
                    const parsedUserData = JSON.parse(storedUserData);
                    const userId = parsedUserData.user?.user_id;
                    const amount = parseFloat(mobileMoneyAmount);
                    const result = await PaymentHelper.mobileMoneyDeposit({ user_id: userId, amount: amount as number, category: 'deposit_user' });
                   
                    if (
                      result.status === 'success' ||
                      (result.status === 'error' && result.message && result.message.includes('Current status: success'))
                    ) {
                      
                      closeModal();
                    } else {
                      alert(result.message || 'Transaction failed.');
                    }
                    setSending(false);
                  } catch (error) {
                    setSending(false);
                    alert('An error occurred. Please try again.');
                  }
                }} disabled={isSending}>{isSending ? 'Sending...' : 'Send'}</button>
              </div>
            </div>
          );
        } else if (depositMethod === 'upload-receipt') {
          return (
            <div className="review">
              <h2>Step 2: Upload Deposit Receipt</h2>
              <p>Upload pdf or screenshot </p>
              <input type="file" accept="image/*,application/pdf" onChange={handleFileUpload} />
              <div className="button-container">
                <button className="prev-button" onClick={prevStep}>Previous</button>
                <button className="nxt-button" onClick={handleSubmit}>{isSending ? 'Sending...' : 'Send'}</button>
              </div>
            </div>
          );
        } else {
          return null;
        }
      default:
        return null;
    }
  };

  return (
    <>
      <div className="project-box-wrapper">
        <div className="project-box" style={{ backgroundColor: '#fee4cb' }}>
          <div className="project-box-content-header">
            <br />
            <p className="box-content-header">Ugx {parseFloat(totalBalance.toString()).toLocaleString()}</p>
            <br />
            <p className="box-content-subheader">Total Savings</p>
            <br />
            <hr style={{ border: '0', height: '0.5px', width: '100%', backgroundColor: 'white', marginBottom: '5px' }} />
            <br />
            <p className="box-content-header">Ugx {parseFloat(totalIntrest.toString()).toLocaleString()}</p>
            <br />
            <p className="box-content-subheader">Total Interest</p>
          </div>
          <div className="project-box-footer">
            <div className="center" onClick={openModal}>
              <button className="fancy-button">Deposit</button>
            </div>
            {auth ? <WithdrawSection /> : null}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <span className="close-modal" onClick={closeModal}>X</span>
            {renderStep()}
          </div>
        </div>
      )}
    </>
  );
};

export default DepositSection;
