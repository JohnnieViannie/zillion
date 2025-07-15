import { useState, useEffect } from 'react';
import axios from 'axios';

// Define the types for investments, transactions, and invest data
type Investment = {
  id: string;
  assets: string;
  amountout: number;
  created: number;
};

type Transaction = {
  id: string;
  type: string; // Could be 'cash in' or 'cash out'
  amount: number;
  date: number;
};



type InvestData = {
  investment_id: string; // Ensure this property exists
  original_investment: number;
  investment_balance: number;
  total_cash_out: number;
  percentage_increase: number;
  transactions: Transaction[]; // Ensure transactions is part of this type
};
// Define props type
type InvestmentsProps = {
  Investment: Investment[];
  InvestData: InvestData[];
};

function Investments({ Investment, InvestData }: InvestmentsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentInvestment, setCurrentInvestment] = useState<Investment | null>(null);
  const [investmentValue, setInvestmentValue] = useState('');
  const [Rate, setRate] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [email, setUserEmail] = useState('');
  const [isPartlyCashOut, setIsPartlyCashOut] = useState(true);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false); // State for portfolio details modal
  const [transactions, setTransactions] = useState<Transaction[]>([]); // Transactions for selected investment
  const [isInterestModalOpen, setIsInterestModalOpen] = useState(false); // State for the "Add Interest" modal
  const [interestAmount, setInterestAmount] = useState<number | string>(''); // Interest amount input state
const [currentInvestmentData, setCurrentInvestmentData] = useState<InvestData | null>(null);

  useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      const parsedUserData = JSON.parse(storedUserData);
      setUserEmail(parsedUserData.user.email);
    }
  }, []);

  const openModal = (investment: Investment, isPartly: boolean) => {
    setCurrentInvestment(investment);
    setIsPartlyCashOut(isPartly);
    setIsModalOpen(true);
    setStep(1);
    setError('');
    setSuccessMessage('');
  };

  const openDetailModal = async (investment: Investment) => {
    const foundData = InvestData.find((data) => data.investment_id === investment.id);

    if (foundData) {
      setCurrentInvestment(investment);
      setCurrentInvestmentData(foundData);
      setTransactions(foundData.transactions);
      setIsDetailModalOpen(true);
    } else {
      console.error('Investment data not found for the selected investment.');
    }
  };

  const openInterestModal = (investment: Investment) => {
    setCurrentInvestment(investment);
    setIsInterestModalOpen(true);
    setInterestAmount('');
  };

  const closeInterestModal = () => {
    setIsInterestModalOpen(false);
    setInterestAmount('');
  };

  const addInterest = async () => {
    if (!interestAmount || isNaN(Number(interestAmount))) {
      setError('Please enter a valid interest amount.');
      return;
    }
  
    setIsProcessing(true);
  
    try {
      const requestData = {
        investmentId: currentInvestment?.id,
        email: email,
        amount: interestAmount,
        password: password,
        rate: 100,
      };
  
      const response = await axios.post('https://zillioncapital.app/server/addIntrest.php', requestData);
  
      if (response.data.status === 'success') {
        setSuccessMessage('Interest added successfully!');
        closeInterestModal();
        window.location.reload();
      } else {
        setError(response.data.message || 'Failed to add interest.');
      }
    } catch (error) {
      console.error('Error:', error);
      if (error && typeof error === 'object' && 'code' in error && (error as any).code === 'ERR_NETWORK') {
        setError('Network error: Please check your internet connection or try again later.');
      } else {
        setError('There was an error processing your request.');
      }
    } finally {
      setIsProcessing(false);
    }
  };
  const closeModal = () => {
    setIsModalOpen(false);
    setInvestmentValue('');
    setPassword('');
    setError('');
    setIsProcessing(false);
  };

  const closeDetailModal = () => {
    setIsDetailModalOpen(false);
    setTransactions([]);
  };

  const handleNextStep = () => {
    if (step === 1 && (!investmentValue || isNaN(Number(investmentValue)))) {
      setError('Please enter a valid investment value.');
      return;
    }
    setError('');
    setStep(2);
  };

  const handlePreviousStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleCashOut = async () => {
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsProcessing(true);

    const url = isPartlyCashOut
      ? 'https://zillioncapital.app/server/cashpart.php'
      : 'https://zillioncapital.app/server/cashout.php';

    try {
      const response = await axios.post(url, {
        investmentId: currentInvestment?.id,
        amount: investmentValue,
        password: password,
        email: email,
        rate: Rate,
      });

      if (response.data.status === 'success') {
        setSuccessMessage(isPartlyCashOut ? 'Partly cash out successful!' : 'Cash out successful!');
        closeModal();
        window.location.reload();
      } else {
        setError(response.data.message || 'Cash out failed. Please try again.');
      }
    } catch (error) {
      console.error(error);
      setError('There was an error processing your request.');
    }

    setIsProcessing(false);
  };

    return (
    <>
      <div style={{ marginTop: '20px' }} className="card shadow border-0 mb-7">
        <div className="card-header">
          <h1 className="mb-0">Ongoing Investments</h1>
        </div>
        <div className="table-responsive">
          <table className="table table-hover table-nowrap">
            <thead className="thead-light">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Amount invested</th>
                <th scope="col">Created on</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {Investment.map((loan, index) => (
                <tr key={index}>
                  <td>
                    <a className="text-heading font-semibold" href="#">
                      {loan.assets}
                    </a>
                  </td>
                  <td>UGX {loan.amountout.toLocaleString()}</td>
                  <td>{loan.created}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className=" left btn btn-sm btn-neutral"
                      onClick={() => openModal(loan, true)}
                    >
                      Partly cash out
                    </button>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="left btn btn-sm btn-neutral"
                      onClick={() => openModal(loan, false)}
                    >
                      Cash all out
                    </button>
                  </td>
                                    <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-neutral"
                      onClick={() => openInterestModal(loan)}
                    >
                      Add Interest
                    </button>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-neutral"
                      onClick={() => openDetailModal(loan)}
                    >
                      More Details
                    </button>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer border-0 py-5">
          <span className="text-muted text-sm">Showing {Investment.length} items</span>
        </div>
      </div>

      {/* Modal for Cash Out */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <span className="right" onClick={closeModal}>X</span>
            <h2>{isPartlyCashOut ? 'Partly Cash Out' : 'Cash Out All'} - {currentInvestment?.assets}</h2>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            {successMessage && <p style={{ color: 'green' }}>{successMessage}</p>}

            {step === 1 && (
              <>
                <label>
                  {isPartlyCashOut
                    ? 'Enter the partial amount you wish to cash out:'
                    : 'Enter the full amount of the investment:'}
                  <input
                    type="number"
                    value={investmentValue}
                    onChange={(e) => setInvestmentValue(e.target.value)}
                    placeholder={isPartlyCashOut ? 'Enter partial amount' : 'Enter full amount'}
                  />
                </label>
                            <label>
            
              <input
                type="number"
                value={Rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder="Enter interest rate (%)"
              />
            </label>
                <button className="left"onClick={handleNextStep}>Next</button>
              </>
            )}

            {step === 2 && (
              <>
                <label>
                  Password:
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                  />
                </label>
                <button onClick={handleCashOut} disabled={isProcessing}>
                  {isProcessing ? 'Processing...' : 'Cash Out'}
                </button>
                <button className="right" onClick={handlePreviousStep}>Back</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal for More Details */}
      {isDetailModalOpen && currentInvestmentData && (
        <div className="modal-overlay">
          <div className="modal-content">
            <span className="right" onClick={closeDetailModal}>X</span>
            <h2>Details for {currentInvestment?.assets}</h2>
<div style={{ textAlign: 'left', margin: '0 auto', marginTop: '20px' }}>
  <p>
    <span style={{ fontWeight: 'bold' }}>Original Investment:</span> 
    <span style={{ color: 'green' }}>UGX {currentInvestmentData.original_investment}</span>
  </p>

  <p>
    <span style={{ fontWeight: 'bold' }}>Investment Balance: </span> 
    <span style={{ color: 'green' }}>UGX {currentInvestmentData.investment_balance}</span>
  </p>

  <p>
    <span style={{ fontWeight: 'bold' }}>Total Cash Out: </span> 
    <span style={{ color: 'green' }}>UGX {currentInvestmentData.total_cash_out}</span>
  </p>

  <p>
    <span style={{ fontWeight: 'bold' }}>Percentage Increase: </span> 
    <span style={{ color: 'green' }}>{currentInvestmentData.percentage_increase}%</span>
  </p>
</div>


            <h3>Transaction History</h3>
<table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
  <thead>
    <tr>
      <th style={{ borderBottom: '2px solid #ddd', padding: '10px', textAlign: 'left' }}>Type</th>
      <th style={{ borderBottom: '2px solid #ddd', padding: '10px', textAlign: 'left' }}>Amount</th>
      <th style={{ borderBottom: '2px solid #ddd', padding: '10px', textAlign: 'left' }}>Date</th>
    </tr>
  </thead>
  <tbody>
    {transactions.map((transaction) => (
      <tr key={transaction.id} style={{ borderBottom: '1px solid #ddd' }}>
        <td style={{ padding: '10px' }}>{transaction.type}</td>
        <td style={{ padding: '10px' }}>UGX {transaction.amount.toLocaleString()}</td>
        <td style={{ padding: '10px' }}>{new Date(transaction.date).toLocaleDateString()}</td>
      </tr>
    ))}
  </tbody>
</table>
          </div>
        </div>
      )}

      {/* Modal for Add Interest */}
      {isInterestModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <span className="right" onClick={closeInterestModal}>X</span>
            <h2>Add Interest - {currentInvestment?.assets}</h2>
            {error && <p style={{ color: 'red' }}>{error}</p>}
            <label>
              Interest Amount (UGX):
              <input
                type="number"
                value={interestAmount}
                onChange={(e) => setInterestAmount(e.target.value)}
                placeholder="Enter interest amount"
              />
            </label>
                            <label>
                
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                  />
                </label>
            <button onClick={addInterest} disabled={isProcessing}>
              {isProcessing ? 'Processing...' : 'Add Interest'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Investments;