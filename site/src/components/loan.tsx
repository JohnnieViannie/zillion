import { useState, useEffect } from 'react';
import axios from 'axios';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import MyData from '../hooks/user';
import PaymentHelper from '../paymentHelper';

// Interfaces remain unchanged
interface LoanSectionProps {
  loanBalance: number;
  daysLeft: number;
  totalBalance: number;
}

interface Transaction {
  amount: number;
  created: string;
  total_loan: number;
  total_payback: number;
  amount_paid_back: number;
  balance: number;
}

interface UserData {
  data: {
    loans_paid: Transaction[];
    total_loan: number;
  };
}

interface CreditScoreDetails {
  payment_score: number;
  on_time_ratio: number;
  delay_penalty: number;
  savings_score: number;
  total_paid: number;
  total_payback: number;
  total_savings: number;
  late_payments: number;
  total_delay_days: number;
  explanation:string;
}

const LoanSection: React.FC<LoanSectionProps> = ({ loanBalance, daysLeft, totalBalance }) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isTransactionModalOpen, setTransactionModalOpen] = useState<boolean>(false);
  const [isCreditScoreModalOpen, setCreditScoreModalOpen] = useState<boolean>(false); // New state for credit score modal
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [loanAmount, setLoanAmount] = useState<number | undefined>(undefined);
  const [loanPeriod, setLoanPeriod] = useState<number>(30);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [isopenPayModal, setPaymodal] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [creditScore, setCreditScore] = useState<number | null>(null);
  const [creditScoreDetails, setCreditScoreDetails] = useState<CreditScoreDetails | null>(null);
  const [creditScoreError, setCreditScoreError] = useState<string | null>(null);

  const { userData } = MyData() as { userData: UserData | null };
  const transactionData = userData?.data?.loans_paid || [];
  const totalLoan = userData?.data?.total_loan;
  const maxLoanAmount = totalBalance * 3;

  // Fetch credit score logic remains unchanged
  const fetchCreditScore = async () => {
    const storedUserData = localStorage.getItem('userData');
    if (!storedUserData) {
      setCreditScoreError('User data not found.');
      return;
    }

    const parsedUserData = JSON.parse(storedUserData);
    const userId = parsedUserData.user?.user_id;

    try {
      setLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/credit_score.php', { id: userId });
       console.log("my explanation is", response);
      if (response.data.status === 'success') {
        setCreditScore(response.data.credit_score);
        setCreditScoreDetails(response.data.details);
        setCreditScoreError(null);
      } else {
        setCreditScoreError(response.data.message || 'Failed to fetch credit score.');
      }
    } catch (error) {
      setCreditScoreError('Network error. Please try again.');
      console.error('🔴 [LoanSection] Credit score fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreditScore();
  }, []);

  const openModal = () => {
    if (totalBalance === 0) {
      alert('You need to start saving before you can request a loan.');
    } else {
      setIsModalOpen(true);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setCurrentStep(1);
    setFormError(null);
  };

  const openPayModal = () => setPaymodal(true);
  const closePayModal = () => {
    setPaymodal(false);
    setCurrentStep(1);
    setFormError(null);
  };

  const openTransactionModal = () => setTransactionModalOpen(true);
  const closeTransactionModal = () => setTransactionModalOpen(false);

  const openCreditScoreModal = () => setCreditScoreModalOpen(true); // New function to open credit score modal
  const closeCreditScoreModal = () => setCreditScoreModalOpen(false); // New function to close credit score modal

  const nextStep = () => setCurrentStep(currentStep + 1);
  const prevStep = () => setCurrentStep(currentStep - 1);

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
    if (loanAmount > maxLoanAmount) {
      setFormError(`The maximum loan amount you can request is Ugx ${maxLoanAmount.toLocaleString()}.`);
      return;
    }
    const storedUserData = localStorage.getItem('userData');
    if (!storedUserData) {
      setFormError('User data not found.');
      return;
    }

    const parsedUserData = JSON.parse(storedUserData);
    const userId = parsedUserData.user?.user_id;

    const loanData = {
      amount: loanAmount,
      period: loanPeriod,
      payback: calculateTotalPaybackForPeriod(loanPeriod),
      id: userId,
    };

    try {
      setLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/getLoan.php', loanData);
      if (response.data.status === 'success') {
        alert('Loan Requested Successfully!');
        setLoading(false);
        closeModal();
      }
    } catch (error) {
      setLoading(false);
      setFormError('Network error. Please try again.');
      console.error('🔴 [LoanSection] Loan request error:', error);
    }
  };

  const PayloanStep = () => {
    const handlePayLoan = async () => {
      if (loanAmount === undefined || loanAmount <= 0) {
        setFormError('Please enter a valid loan amount.');
        return;
      }
      const storedUserData = localStorage.getItem('userData');
      if (!storedUserData) {
        setFormError('User data not found.');
        return;
      }
      const parsedUserData = JSON.parse(storedUserData);
      const userId = parsedUserData.user?.user_id;
      try {
        setLoading(true);
        const response = await PaymentHelper.payLoan({ user_id: userId, amount: loanAmount });
        if (response.status === 'success') {
          await fetchCreditScore();
          setLoading(false);
          closePayModal();
        } else {
          setFormError(response.message || 'Failed to pay the loan. Please try again.');
          setLoading(false);
        }
      } catch (error) {
        setLoading(false);
        setFormError('An error occurred. Please try again.');
        console.error('🔴 [LoanSection] Pay loan error:', error);
      }
    };

    return (
      <div>
        <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Pay Loan</h2>
        <div style={{ marginBottom: 8 }}>
          <strong>All loan payments will be done using your registered number: </strong>
          <span style={{ color: '#007bff' }}>
            {JSON.parse(localStorage.getItem('userData') || '{}').user?.phone_number || 'Not found'}
          </span>
        </div>
        <input
          type="number"
          placeholder="Loan Amount"
          value={loanAmount}
          onChange={(e) => setLoanAmount(Number(e.target.value))}
          style={{ width: '100%', padding: '8px', fontSize: '14px' }}
        />
        {formError && <p className="error">{formError}</p>}
        <div className="button-container" style={{ marginTop: '16px' }}>
          <button className="next-button" onClick={handlePayLoan}>
            {isLoading ? 'Processing' : 'Pay Loan'}
          </button>
        </div>
      </div>
    );
  };

  const renderCreditScoreDetails = () => (
    <div role="region" aria-labelledby="credit-score-modal">
      <h2 id="credit-score-modal" style={{ fontSize: '20px', marginBottom: '16px' }}>
        Your Credit Score
      </h2>
      {isLoading ? (
        <p>Loading...</p>
      ) : creditScore !== null && creditScoreDetails ? (
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '120px', margin: '0 auto 16px' }}>
            <CircularProgressbar
              value={creditScore}
              maxValue={100}
              text={`${creditScore}`}
              styles={buildStyles({
                pathColor: creditScore >= 70 ? '#28a745' : creditScore >= 50 ? '#ffc107' : '#df3670',
                textColor: '#007bff',
                trailColor: '#e0e0e0',
                textSize: '24px',
              })}
            />
          </div>
          <p style={{ fontSize: '14px', color: '#555', marginBottom: '16px' }}>
            Your credit score reflects your financial reliability.
          </p>
          <h4 style={{ fontSize: '16px', marginBottom: '8px' }}>Factors Affecting Your Credit Score:</h4>
          <ul style={{ listStyleType: 'disc', paddingLeft: '20px', textAlign: 'left', fontSize: '14px' }}>
            <li>
              <strong>Total Savings (30%):</strong> Ugx{' '}
              {creditScoreDetails.total_savings.toLocaleString()}. Higher savings (up to 1M UGX)
              improve your score.
            </li>
            <li>
              <strong>Payment History (50%):</strong> Paid Ugx{' '}
              {creditScoreDetails.total_paid.toLocaleString()} of{' '}
              {creditScoreDetails.total_payback.toLocaleString()} (
              {Math.round(creditScoreDetails.payment_score * 100)}% complete).
            </li>
            <li>
              <strong>Timely Payments (20%):</strong>{' '}
              {creditScoreDetails.on_time_ratio === 1 && creditScoreDetails.total_paid === 0
                ? 'No payments recorded yet.'
                : `${Math.round(creditScoreDetails.on_time_ratio * 100)}% of payments were on time.`}
            </li>
            <li>
              <strong>Late Payments Penalty (-20%):</strong>{' '}
              {creditScoreDetails.late_payments === 0
                ? 'No late payments, which is positive.'
                : `${creditScoreDetails.late_payments} late payment(s) totaling ${creditScoreDetails.total_delay_days} days overdue.`}
            </li>
            <li><p style={{ fontSize: '18px', wordBreak: 'break-word' }}>
                {creditScoreDetails.explanation}
              </p>
           </li>
          </ul>
        
            
              
         
        </div>
      ) : (
        <div>
          <p style={{ color: '#df3670' }}>{creditScoreError || 'Unable to fetch credit score.'}</p>
          <button
            className="next-button"
            onClick={fetchCreditScore}
            style={{ marginTop: '8px' }}
          >
            Retry
          </button>
        </div>
      )}
      <div className="button-container" style={{ marginTop: '16px' }}>
        <button className="next-button" onClick={closeCreditScoreModal}>
          Close
        </button>
      </div>
    </div>
  );

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return renderCreditScoreDetails();
      case 2:
        return (
          <div>
            <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Step 2: Enter Loan Amount</h2>
            <input
              type="number"
              placeholder="Loan Amount"
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              style={{ width: '100%', padding: '8px', fontSize: '14px', marginBottom: '16px' }}
            />
            {loanAmount !== undefined && loanAmount > 0 && (
              <div className="review">
                <p>Estimated Payback:</p>
                <p>
                  <span className="b">30 Days (4% Interest Rate):</span> Ugx{' '}
                  {calculateTotalPaybackForPeriod(30).toLocaleString()}
                </p>
                <p>
                  <span className="b">90 Days (10% Interest Rate):</span> Ugx{' '}
                  {calculateTotalPaybackForPeriod(90).toLocaleString()}
                </p>
                <p>
                  <span className="b">180 Days (15% Interest Rate):</span> Ugx{' '}
                  {calculateTotalPaybackForPeriod(180).toLocaleString()}
                </p>
                <small>Based on the entered amount and available loan periods</small>
              </div>
            )}
            <div className="button-container" style={{ marginTop: '16px' }}>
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
          <div>
            <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Step 3: Choose Repayment Plan</h2>
            <select
              value={loanPeriod}
              onChange={(e) => setLoanPeriod(Number(e.target.value))}
              style={{ width: '100%', padding: '8px', fontSize: '14px', marginBottom: '16px' }}
            >
              <option value={30}>30 Days (4% Interest)</option>
              <option value={90}>90 Days (10% Interest)</option>
              <option value={180}>180 Days (15% Interest)</option>
            </select>
            <div className="button-container" style={{ marginTop: '16px' }}>
              <button className="prev-button" onClick={prevStep}>
                Previous
              </button>
              <button className="next-button" onClick={nextStep}>
                Next
              </button>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="review">
            <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Step 4: Review & Submit</h2>
            <div style={{ marginBottom: 8 }}>
              <strong>All loan disbursements will be done using your registered number: </strong>
              <span style={{ color: '#007bff' }}>
                {JSON.parse(localStorage.getItem('userData') || '{}').user?.phone_number || 'Not found'}
              </span>
            </div>
            <p>Review your loan request before submitting.</p>
            {formError && <p className="error">{formError}</p>}
            <ul style={{ listStyleType: 'disc', paddingLeft: '20px', marginBottom: '16px' }}>
              <li>
                <span className="b">Amount:</span> Ugx {loanAmount?.toLocaleString()}
              </li>
              <li>
                <span className="b">Loan Period:</span> {loanPeriod} {loanPeriod > 1 ? 'Days' : 'Day'}
              </li>
              <li>
                <span className="b">Interest rate:</span> {getInterestRateForPeriod(loanPeriod) * 100}%
              </li>
              <li>
                <span className="b">Total Amount to Pay Back:</span> Ugx{' '}
                {calculateTotalPaybackForPeriod(loanPeriod).toLocaleString()}
              </li>
            </ul>
            <div className="button-container">
              <button className="prev-button" onClick={prevStep}>
                Previous
              </button>
              <button className="submit-button" onClick={handleSubmit}>
                {isLoading ? 'Processing' : 'Submit'}
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const renderTransactionList = () => {
    if (transactionData.length > 0) {
      return (
        <div className="responsive-table-container">
          <table className="transaction-history-table">
            <thead>
              <tr>
                <th>Total Payback (UGX)</th>
                <th>Amount Paid Back (UGX)</th>
                <th>Balance (UGX)</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {transactionData.map((transaction: Transaction, index: number) => (
                <tr key={index}>
                  <td data-label="Total Payback (UGX)">
                    {typeof transaction.total_payback === 'number'
                      ? transaction.total_payback.toLocaleString()
                      : '0'}
                  </td>
                  <td data-label="Amount Paid Back (UGX)">
                    {typeof transaction.amount_paid_back === 'number'
                      ? transaction.amount_paid_back.toLocaleString()
                      : '0'}
                  </td>
                  <td data-label="Balance (UGX)">
                    {typeof transaction.balance === 'number' ? transaction.balance.toLocaleString() : '0'}
                  </td>
                  <td data-label="Date">{transaction.created}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else {
      return (
        <>
          <br />
          <hr />
          <p>You have not taken a loan or made any payment to your pending loan.</p>
        </>
      );
    }
  };

  return (
    <>
      <div className="zi project-box-wrapper">
        <div className="project-box" style={{ backgroundColor: '#ffd3e2' }}>
          <div onClick={openTransactionModal} className="project-box-content-header">
            <br />
            <div className="more-wrapper">
              <button className="project-btn-more">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="feather feather-more-vertical"
                >
                  <circle cx="12" cy="12" r="1" />
                  <circle cx="12" cy="5" r="1" />
                  <circle cx="12" cy="19" r="1" />
                </svg>
              </button>
            </div>
            <p className="zi box-content-header">Ugx {parseFloat(loanBalance.toString()).toLocaleString()}</p>
            <br />
            <p className="box-content-subheader">Total Loan Balance</p>
            <div className="days-left" style={{ color: '#df3670' }}>
              {daysLeft} days left
            </div>
          </div>

         

<div onClick={openCreditScoreModal}   onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.boxShadow = '0 4px 8px rgba(0, 0, 0, 0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = 'none';
            }}
            aria-label="View credit score details"style={{ position: 'relative', width: '140px', margin: '0 auto 16px' }}>
  <CircularProgressbar
    value={creditScore || 0}
    maxValue={100}
    text={''} // We leave it empty to overlay custom content
    styles={buildStyles({
      pathColor: (creditScore || 0) >= 70 ? '#28a745' : (creditScore || 0) >= 50 ? '#ffc107' : '#df3670',
      trailColor: '#f0f0f0',
      textColor: '#000', // not used here
    })}
  />
  
  <div
    style={{
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#007bff', lineHeight: 1 }}>
      {creditScore}
    </div>
    <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
      Credit Score
    </div>
  </div>
</div>


          <div className="project-box-footer">
            {loanBalance > 0 ? (
              <div className="center" style={{ color: '#df3670', cursor: 'pointer' }} onClick={openPayModal}>
                <button className="fancy-button">Pay Loan</button>
              </div>
            ) : (
              <div className="center" style={{ color: '#df3670', cursor: 'pointer' }} onClick={openModal}>
                <button className="fancy-button">Get Loan</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <span className="close-modal" onClick={closeModal}>
              X
            </span>
            {renderStep()}
          </div>
        </div>
      )}

      {isopenPayModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <span className="close-modal" onClick={closePayModal}>
              X
            </span>
            {PayloanStep()}
          </div>
        </div>
      )}

      {isTransactionModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content transaction-modal">
            <span style={{ float: 'right' }} onClick={closeTransactionModal}>
              X
            </span>
            <h2 className="modal-title text-[15px]">Loan Payment History</h2>
            <b>
              <p>
                <span style={{ color: 'green' }}>
                  Ugx {parseFloat(loanBalance.toString()).toLocaleString()}
                </span>{' '}
                loan balance from{' '}
                <span style={{ color: 'red' }}>{totalLoan?.toLocaleString() || '0'}</span>
              </p>
            </b>
            <br />
            {renderTransactionList()}
          </div>
        </div>
      )}

      {isCreditScoreModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            <span className="close-modal" onClick={closeCreditScoreModal}>
              X
            </span>
            {renderCreditScoreDetails()}
          </div>
        </div>
      )}
    </>
  );
};

export default LoanSection;