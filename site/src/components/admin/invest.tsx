import { useState, useEffect } from 'react';
import axios from 'axios';

// Define the type for the props
type InvestProps = {
  userSavings: number; // Explicitly define the type for userSavings
};

function Invest({ userSavings }: InvestProps) {
  const [email, setUserEmail] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [investmentAsset, setInvestmentAsset] = useState('');
   const [investmentRate, setInvestmentRate] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(1); // Controls which step of the form you're on
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(''); // Success state to show success message
  const [isSubmitting, setIsSubmitting] = useState(false); // Track form submission

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => {
    setIsModalOpen(false);
    setStep(1); // Reset the form when modal is closed
    setAmount('');
    setInvestmentAsset('');
    setPassword('');
    setError('');
    setSuccess(''); // Clear success message when modal is closed
    setIsSubmitting(false); // Reset submitting state
  };

  useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      const parsedUserData = JSON.parse(storedUserData);
      setUserEmail(parsedUserData.user.email);
    }
  }, []);

  const handleNextStep = () => {
    if (step === 1) {
      // Validate amount
      if (parseFloat(amount) > userSavings) {
        setError('Entered amount exceeds your available savings.');
        return;
      } else if (!amount || isNaN(parseFloat(amount))) {
        setError('Please enter a valid amount.');
        return;
      }
      setError(''); // Clear errors if any
      setStep(2); // Move to the next step
    } else if (step === 2) {
      if (!investmentAsset) {
        setError('Please enter an investment asset.');
        return;
      }
      setError(''); // Clear errors if any
      setStep(3); // Move to the final step
    }
  };

  const handlePreviousStep = () => {
    if (step > 1) {
      setStep(step - 1); // Go back to the previous step
      setError(''); // Clear errors when moving back
    }
  };

  const handleSubmit = async () => {
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsSubmitting(true); // Set the form as submitting

    // Make the post request to submit the investment
    try {
      const response = await axios.post('https://zillioncapital.app/server/invest.php', {
        email,
        amount,
        investmentAsset,
        password,
        rate: investmentRate,
      });
  console.log(response.data)
      if (response.data.status === 'success') {
        // Set success message
        setSuccess('Investment successful!');
        setIsSubmitting(false); // Reset submitting state
        // Clear form inputs
        setUserEmail('');
        setAmount('');
        setInvestmentAsset('');
        setPassword('');
        window.location.reload(); // Corrected syntax: removed 'to'
      } else {
        setError(response.data.message);
        setIsSubmitting(false); // Reset submitting state
      }
    } catch (error) {
      console.error(error);
      setError('There was an error processing your request.');
      setIsSubmitting(false); // Reset submitting state
    }
  };

  return (
    <>
      <div className="button-container-reg">
        <div className="button-container" style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
          <button type="submit" onClick={openModal}>
            Invest
          </button>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <span className="right" onClick={closeModal}>X</span>
            <h2>Investment Form</h2>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {success && <p style={{ color: 'green' }}>{success}</p>} {/* Success message */}

            {step === 1 && (
              <>
                <p>Savings available: UGX {userSavings}</p>
                <label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount"
                  />
                </label>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <button onClick={closeModal}>Cancel</button>
                  <button onClick={handleNextStep}>Next</button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <label>
                  Enter Investment Asset:
                  <input
                    type="text"
                    value={investmentAsset}
                    onChange={(e) => setInvestmentAsset(e.target.value)}
                    placeholder="Enter asset name"
                  />
                </label>
                                <label>
                                  <br></br>
                  Enter Investment rate in percentage:
                  <input
                    type="number"
                    value={investmentRate}
                    onChange={(e) => setInvestmentRate(e.target.value)}
                    placeholder="Enter interest rate (in %)"
                  />
                </label>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <button onClick={handlePreviousStep}>Previous</button>
                  <button onClick={handleNextStep}>Next</button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <label>
                  Enter Password:
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                </label>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <button onClick={handlePreviousStep}>Previous</button>
                  <button onClick={handleSubmit} disabled={isSubmitting}>
                    {isSubmitting ? 'Processing...' : 'Submit'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default Invest;
