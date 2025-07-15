
// Define the type for a loan item
type Loan = {
  id: string; // or number, depending on your backend
  profile_picture: string | null;
  first_name: string;
  last_name: string;
  phone_number: string;
  amount: number;
  payback: number;
  amount_paid_so_far: number;
  loan_balance: number;
  days_left: number | null;
};

// Define props type
type OngoingLoanProps = {
  ongoingLoan: Loan[];
};

import { useState } from 'react';
import axios from 'axios';

function OngoingLoan({ ongoingLoan }: OngoingLoanProps) {
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  type Payment = {
    date: string;
    amount: number;
    balance: number;
  };

  const fetchPaymentHistory = async (loan_id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post('https://zillioncapital.app/server/loan_pay_history.php', { loan_id });
      const data = response.data;
      console.log(data);
      if (data.status === 'success' && Array.isArray(data.history)) {
        setPaymentHistory(
          data.history.map((item: any) => ({
            date: item.date,
            amount: item.amount_paid,
            balance: item.balance,
          }))
        );
      } else {
        setPaymentHistory([]);
      }
    } catch (err: any) {
      setError(err.message || 'Unknown error');
      setPaymentHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (loan: Loan) => {
    
    setSelectedLoan(loan);
    setShowModal(true);
    setPaymentHistory([]);
    fetchPaymentHistory(loan.id);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedLoan(null);
    setPaymentHistory([]);
    setError(null);
  };

  return (
    <>
      <div className="card shadow border-0 mb-7">
        <div className="card-header">
          <h5 className="mb-0">Ongoing loans</h5>
        </div>
        <div className="table-responsive">
          <table className="table table-hover table-nowrap">
            <thead className="thead-light">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Phone Number</th>
                <th scope="col">Amount</th>
                <th scope="col">Payback Amount</th>
                <th scope="col">Amount Paid</th>
                <th scope="col">Loan Balance</th>
                <th scope="col">Days Left</th>
              </tr>
            </thead>
            <tbody>
              {ongoingLoan.map((loan, index) => (
                <tr key={index} style={{ cursor: 'pointer' }} onClick={() => handleRowClick(loan)}>
                  <td>
                    <img
                      alt="Profile"
                      src={loan.profile_picture ? `https://zillioncapital.app/server/${loan.profile_picture}` : '/avatar.png'}
                      className="avatar avatar-sm rounded-circle me-2"
                    />
                    <a className="text-heading font-semibold" href="#">
                      {loan.first_name} {loan.last_name}
                    </a>
                  </td>
                  <td>{loan.phone_number}</td>
                  <td>UGX {loan.amount.toLocaleString()}</td>
                  <td>UGX {loan.payback.toLocaleString()}</td>
                  <td>UGX {loan.amount_paid_so_far.toLocaleString()}</td>
                  <td>UGX {loan.loan_balance.toLocaleString()}</td>
                  <td>{loan.days_left !== null ? `${loan.days_left} days` : 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer border-0 py-5">
          <span className="text-muted text-sm">Showing {ongoingLoan.length} items</span>
        </div>
      </div>

      {/* Modal for payment history */}
      {showModal && selectedLoan && (
        <div className="modal show" style={{ display: 'block', background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Payment History for {selectedLoan.first_name} {selectedLoan.last_name}</h5>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>
              <div className="modal-body">
                {loading ? (
                  <div>Loading...</div>
                ) : error ? (
                  <div className="alert alert-danger">{error}</div>
                ) : paymentHistory.length === 0 ? (
                  <div>No payment history found.</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-bordered">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Amount Paid</th>
                          <th>Balance After Payment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentHistory.map((payment, idx) => (
                          <tr key={idx}>
                            <td>{payment.date}</td>
                            <td>UGX {payment.amount.toLocaleString()}</td>
                            <td>UGX {payment.balance.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default OngoingLoan;
