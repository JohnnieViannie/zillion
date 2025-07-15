import React, { useState } from 'react';
import axios from 'axios';

const WithdrawSection: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setSending] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [withdrawMethod, setWithdrawMethod] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [accountPassword, setAccountPassword] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentStep(1);
    setWithdrawMethod('');
    setWithdrawAmount('');
    setPhoneNumber('');
    setAccountNumber('');
    setAccountPassword('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleMethodChange = (method: string) => setWithdrawMethod(method);

  const nextStep = () => setCurrentStep((prevStep) => prevStep + 1);
  const prevStep = () => setCurrentStep((prevStep) => prevStep - 1);

  const validateFields = () => {
    if (!withdrawAmount || !accountPassword) {
      setErrorMessage('Please fill in all required fields.');
      return false;
    }
    if (withdrawMethod === 'mobile-money' && !phoneNumber) {
      setErrorMessage('Please provide a mobile money number.');
      return false;
    }
    if (withdrawMethod === 'bank-account' && !accountNumber) {
      setErrorMessage('Please provide a bank account number.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateFields()) return;

    setSending(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const storedUserData = localStorage.getItem('userData');
      if (!storedUserData) {
        throw new Error('User data not found in local storage.');
      }
      const parsedUserData = JSON.parse(storedUserData);
      const userId = parsedUserData.user?.user_id;
      const formData = new FormData();
      formData.append('user_id', userId);
      formData.append('withdrawMethod', withdrawMethod);
      formData.append('withdrawAmount', withdrawAmount);
      formData.append('accountPassword', accountPassword);

      if (withdrawMethod === 'mobile-money') {
        formData.append('phoneNumber', phoneNumber);
      } else if (withdrawMethod === 'bank-account') {
        formData.append('accountNumber', accountNumber);
      }

      const response = await axios.post('https://zillioncapital.app/server/withdraw.php', formData);
      if (response.data.status === 'success') {
        setSuccessMessage('Withdraw submitted successfully.');
        window.location.reload();
      } else {
        setErrorMessage(response.data.message || 'An error occurred while submitting the withdraw request.');
      }
    } catch (error) {
      // Type guard to check if the error is an instance of Error
      if (error instanceof Error) {
        setErrorMessage(error.message || 'An error occurred.');
      } else {
        setErrorMessage('An unexpected error occurred.');
      }
    } finally {
      setSending(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="review">
            <h2>Step 1: Choose Withdraw Option</h2>
            <select value={withdrawMethod} onChange={(e) => handleMethodChange(e.target.value)}>
              <option value="">Select a method</option>
              <option value="mobile-money">Mobile Money</option>
              {/**<option value="bank-account">Bank Account</option>**/}
            </select>
            <div className="button-container">
              <button className="next-button" onClick={nextStep} disabled={!withdrawMethod}>
                Next
              </button>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="review">
            {withdrawMethod === 'bank-account' && (
              <>
                <h2>Step 2: Bank Account Details</h2>
                <label>Bank Account Number</label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Enter bank account number"
                />
              </>
            )}
            {withdrawMethod === 'mobile-money' && (
  <>
    <h2>Step 2: Mobile Money Withdraw</h2>
    {/* Show the user's registered number for mobile money withdraws */}
    <div style={{ marginBottom: 8 }}>
      <strong>All withdrawals will be sent to your registered number: </strong>
      <span style={{ color: '#007bff' }}>{JSON.parse(localStorage.getItem('userData')||'{}').user?.phone_number || 'Not found'}</span>
    </div>
  </>
)}
            <label>Withdraw Amount</label>
            <input
              type="text"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="Enter amount"
            />
            <label>Account Password</label>
            <input
              type="password"
              value={accountPassword}
              onChange={(e) => setAccountPassword(e.target.value)}
              placeholder="Enter account password"
            />
            {errorMessage && <p style={{ color: 'red' }}>{errorMessage}</p>}
            {successMessage && <p style={{ color: 'green' }}>{successMessage}</p>}
            <div className="button-container">
              <button className="prev-button" onClick={prevStep}>Previous</button>
              <button className="next-button" onClick={handleSubmit} disabled={isSending}>
                {isSending ? 'Processing...' : 'Submit Withdraw'}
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
      <div className="center" onClick={openModal}>
        <button className="fancy-button">Withdraw</button>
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

export default WithdrawSection;
