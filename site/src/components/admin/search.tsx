import React, { useState } from 'react';
import axios from 'axios';

const SearchBar: React.FC = () => {
  const [searchInput, setSearchInput] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  // State for user details and additional data
  const [userData, setUserData] = useState<any>(null);
  const [totalDeposit, setTotalDeposit] = useState<string>('');
  const [totalWithdraw, setTotalWithdraw] = useState<string>('');
  const [totalBalance, setTotalBalance] = useState<string>('');
    const [loanTaken, setTaken] = useState<string>('');
  const [totalInterest, setTotalInterest] = useState<number>(0);
  const [loanBalance, setLoanBalance] = useState<number>(0);
  const [rank, setRank] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);

  const handleSearch = () => {
    if (searchInput) {
      setError(null);
      setLoading(true);
      setUserData(null);

      axios
        .post('https://zillioncapital.app/server/search.php', { query: searchInput })
        .then((response) => {
          const data = response.data.data;
          
          // Set all relevant state variables
          setUserData(data.userDetails);
          setTotalDeposit(data.total_deposit);
          setTotalWithdraw(data.total_withdraw);
          setTotalBalance(data.total_balance);
          setTaken(data.total_loan)
          setTotalInterest(data.total_intrest);
          setLoanBalance(data.loan_balance);
          setRank(data.rank.currentUser);
          setTransactions(data.transactions || []);
          setLoans(data.paidLoan || []);

          setLoading(false);
          setShowModal(true);
        })
        .catch(() => {
          setError('User not found. Please try again.');
          setLoading(false);
        });
    } else {
      setError('Please enter a valid email or phone number');
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  return (
    <div className="search-bar-container" style={{ marginTop: '20px' }}>
      <div style={{ position: 'relative', display: 'inline-block', width: '100%', maxWidth: '400px' }}>
        <input
          type="text"
          placeholder="Search user"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 20px 10px 40px',
            borderRadius: '30px',
            border: '2px solid #ddd',
            outline: 'none',
            fontSize: '18px',
            transition: 'border-color 0.3s',
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = '#007bff')}
          onBlur={(e) => (e.currentTarget.style.borderColor = '#ddd')}
        />
        <button
          onClick={handleSearch}
          style={{
            position: 'absolute',
            top: '50%',
            right: '10px',
            transform: 'translateY(-50%)',
            padding: '5px 15px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '20px',
            cursor: 'pointer',
            fontSize: '16px',
          }}
        >
          search
        </button>
      </div>
      {error && <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>}
      {loading && <p style={{ marginTop: '10px' }}>Loading...</p>}

      {/* Modal Popup */}
      {showModal && userData && (
        <div
          className="modal"
          style={{
            position: 'fixed',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
          }}
        >
          <div
            className="modal-content"
            style={{
              backgroundColor: 'white',
              padding: '20px',
              borderRadius: '10px',
              maxWidth: '800px',
              width: '100%',
              boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            {/* Top section for profile picture and user info */}
            <div className="header-section" style={{ display: 'flex', flexDirection: 'row', gap: '20px' }}>
              {/* Left section for profile picture */}
              <div
                className="profile-section"
                style={{
                  width: '150px',
                  height: '150px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: '3px solid #007bff',
                }}
              >
                <img
                  alt="Profile"
                  src={
                    userData.profile_picture
                      ? `https://zillioncapital.app/server/${userData.profile_picture}`
                      : 'https://via.placeholder.com/150'
                  }
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              {/* Right section for user details */}
              <div className="details-section" style={{ textAlign: 'left' }}>
                <h3 style={{ marginBottom: '10px', color: '#007bff' }}>
                  {userData.first_name} {userData.last_name}
                </h3>
                <p>
                  <strong>Email:</strong> {userData.email}
                </p>
                <p>
                  <strong>Phone:</strong> {userData.phone_number}
                </p>
              </div>
            </div>

            {/* Center section for financial data */}
            <div className="financial-section" style={{ marginTop: '20px', textAlign: 'left' }}>
              <h4 style={{ marginBottom: '10px' }}>Account Overview</h4>
              <p>
                <strong>Total Deposit:</strong> UGX {totalDeposit}
              </p>
              <p>
                <strong>Total Interest:</strong> UGX {totalInterest}
              </p>
              <p>
                <strong>Total Withdrawals:</strong> UGX {totalWithdraw}
              </p>
              <p>
                <strong>Total Balance:</strong> UGX {totalBalance}
              </p>
                            <p>
                <strong>Total Loan:</strong> UGX {loanTaken}
              </p>
              <p>
                <strong>Total Loan Balance:</strong> UGX {loanBalance}
              </p>
              <p>
                <strong>Savings Rank:</strong> {rank ? rank.rank : 'N/A'}
              </p>
            </div>

            {/* Loan section */}
            <div className="loan-section" style={{ marginTop: '20px', textAlign: 'left' }}>
              <h4 style={{ marginBottom: '10px' }}>Loan Payment Details</h4>
              {loans && loans.length > 0 ? (
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    marginBottom: '20px',
                    border: '1px solid #ddd',
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ border: '1px solid #ddd', padding: '8px' }}>Amount (UGX)</th>
                      <th style={{ border: '1px solid #ddd', padding: '8px' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loans.map((loan) => (
                      <tr key={loan.id}>
                        <td style={{ border: '1px solid #ddd', padding: '8px' }}>{loan.amount}</td>
                        <td style={{ border: '1px solid #ddd', padding: '8px' }}>{loan.created}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No loan details available.</p>
              )}
            </div>

            {/* Transaction section */}
            <div className="transaction-section" style={{ marginTop: '20px', textAlign: 'left' }}>
              <h4 style={{ marginBottom: '10px' }}>Recent Transactions</h4>
              {transactions && transactions.length > 0 ? (
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    marginBottom: '20px',
                    border: '1px solid #ddd',
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ border: '1px solid #ddd', padding: '8px' }}>Amount (UGX)</th>
                      <th style={{ border: '1px solid #ddd', padding: '8px' }}>Date</th>
                      <th style={{ border: '1px solid #ddd', padding: '8px' }}>Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td style={{ border: '1px solid #ddd', padding: '8px' }}>{transaction.amount}</td>
                        <td style={{ border: '1px solid #ddd', padding: '8px' }}>{transaction.created}</td>
                        <td style={{ border: '1px solid #ddd', padding: '8px' }}>{transaction.transaction_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No transactions available.</p>
              )}
            </div>

            {/* Close button */}
            <button
              onClick={handleCloseModal}
              style={{
                padding: '10px 20px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                alignSelf: 'flex-end',
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchBar;
