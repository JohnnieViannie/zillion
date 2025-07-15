import { useState } from 'react';
import axios from 'axios';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

// Define types
type LoanRequest = {
  id: number; // Loan ID
  user_id: number; // Added user_id for credit score API
  first_name: string;
  last_name: string;
  loan_amount: number;
  duration: number;
  payback: number;
  total_savings: number;
  phone_number: string;
  profile_picture?: string;
};

type CreditScoreDetails = {
  payment_score: number;
  on_time_ratio: number;
  delay_penalty: number;
  savings_score: number;
  total_paid: number;
  total_payback: number;
  total_savings: number;
  late_payments: number;
  total_delay_days: number;
};

type LoanRequestProps = {
  loanRequests: LoanRequest[];
};

function LoanRequest({ loanRequests }: LoanRequestProps) {
  const [showModal, setShowModal] = useState(false); // Accept modal
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false); // Reject modal
  const [isCreditScoreModalOpen, setIsCreditScoreModalOpen] = useState<boolean>(false); // Credit score modal
  const [currentStep, setCurrentStep] = useState(0); // For reject modal steps
  const [selectedLoan, setSelectedLoan] = useState<LoanRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>(''); // Rejection reason
  const [formError, setFormError] = useState<string | null>(null); // Form errors
  const [isLoading, setIsLoading] = useState<boolean>(false); // Loading state
  const [creditScore, setCreditScore] = useState<number | null>(null); // Credit score
  const [creditScoreDetails, setCreditScoreDetails] = useState<CreditScoreDetails | null>(null); // Credit score details
  const [creditScoreError, setCreditScoreError] = useState<string | null>(null); // Credit score fetch error

  const handleAcceptClick = (loan: LoanRequest) => {
    setSelectedLoan(loan);
    setShowModal(true);
  };

  const handleConfirmClick = async () => {
    if (selectedLoan) {
      setIsLoading(true);
      try {
        const response = await axios.post('https://zillioncapital.app/server/accept_loan.php', {
          loanId: selectedLoan.id,
          status: 'ongoing',
          updatedDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
        });

        if (response.data.status === 'success') {
          setShowModal(false);
          window.location.reload();
        }
      } catch (error) {
        console.error('🔴 [LoanRequest] Error updating loan status:', error);
        setFormError('Failed to accept the loan. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const openRejectModal = (loan: LoanRequest) => {
    setSelectedLoan(loan);
    setIsRejectModalOpen(true);
    setCurrentStep(0);
  };

  const closeRejectModal = () => {
    setIsRejectModalOpen(false);
    setRejectionReason('');
    setFormError(null);
    setCurrentStep(0);
  };

  const handleRejectSubmit = async () => {
    if (!selectedLoan) return;

    if (!rejectionReason) {
      setFormError('Please provide a reason for rejecting the loan.');
      return;
    }

    try {
      setIsLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/rejectLoan.php', {
        reason: rejectionReason,
        loanId: selectedLoan.id,
      });

      if (response.data.status === 'success') {
        alert('Loan Rejected Successfully');
        closeRejectModal();
        window.location.reload();
      } else {
        setFormError(response.data.message || 'Failed to reject the loan. Please try again.');
      }
    } catch (error) {
      setFormError('Network error. Please try again.');
      console.error('🔴 [LoanRequest] Error rejecting loan:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const openCreditScoreModal = async (loan: LoanRequest) => {
    setSelectedLoan(loan);
    setIsCreditScoreModalOpen(true);
    setIsLoading(true);
    setCreditScoreError(null);

    try {
      const response = await axios.post('https://zillioncapital.app/server/credit_score.php', {
        id: loan.user_id, // Use user_id instead of loan.id
      });
      if (response.data.status === 'success') {
        setCreditScore(response.data.credit_score);
        setCreditScoreDetails(response.data.details);
      } else {
        setCreditScoreError(response.data.message || 'Failed to fetch credit score.');
      }
    } catch (error) {
      setCreditScoreError('Network error. Please try again.');
      console.error('🔴 [LoanRequest] Credit score fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const closeCreditScoreModal = () => {
    setIsCreditScoreModalOpen(false);
    setCreditScore(null);
    setCreditScoreDetails(null);
    setCreditScoreError(null);
  };

  const formatNumber = (number: number) => {
    return number.toLocaleString();
  };

  return (
    <>
      <div style={{ marginTop: '20px' }} className="card shadow border-0 mb-7">
        <div className="card-header">
          <h1 className="mb-0">Loan Requests</h1>
        </div>
        <div className="table-responsive">
          <table className="table table-hover table-nowrap">
            <thead className="thead-light">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Loan Amount</th>
                <th scope="col">Duration</th>
                <th scope="col">Payback</th>
                <th scope="col">Total Savings</th>
                <th scope="col">Phone Number</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loanRequests.map((loan, index) => (
                <tr key={index}>
                  <td>
                    <img
                      alt="Profile"
                      src={
                        loan.profile_picture
                          ? `https://zillioncapital.app/server/${loan.profile_picture}`
                          : '/avatar.png'
                      }
                      className="avatar avatar-sm rounded-circle me-2"
                    />
                    <a className="text-heading font-semibold" href="#">
                      {loan.first_name} {loan.last_name}
                    </a>
                  </td>
                  <td>UGX {formatNumber(loan.loan_amount)}</td>
                  <td>{loan.duration} days</td>
                  <td>UGX {formatNumber(loan.payback)}</td>
                  <td>UGX {formatNumber(loan.total_savings)}</td>
                  <td>{loan.phone_number}</td>
                  <td className="text-end">
                    <button
                      onClick={() => openCreditScoreModal(loan)}
                      className="btn btn-sm btn-info"
                      style={{ marginRight: '8px' }}
                    >
                      View Credit Score
                    </button>
                    <button
                      onClick={() => handleAcceptClick(loan)}
                      className="btn btn-sm btn-neutral"
                      style={{ marginRight: '8px' }}
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => openRejectModal(loan)}
                      className="btn btn-sm btn-success"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer border-0 py-5">
          <span className="text-muted text-sm">Showing {loanRequests.length} items</span>
        </div>
      </div>

      {/* Accept Loan Modal */}
      {showModal && selectedLoan && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4>Authorize Loan</h4>
            <p>
              Do you want to authorize this loan for {selectedLoan.first_name}{' '}
              {selectedLoan.last_name}?
            </p>
            <br />
            <div className="modal-actions">
              <button
                style={{ float: 'left' }}
                onClick={handleConfirmClick}
                className="btn btn-primary"
                disabled={isLoading}
              >
                {isLoading ? 'Accepting...' : 'Yes, Authorize'}
              </button>
              <button
                style={{ float: 'right' }}
                onClick={() => setShowModal(false)}
                className="btn btn-secondary"
                disabled={isLoading}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Loan Modal */}
      {isRejectModalOpen && selectedLoan && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <span className="close-modal" onClick={closeRejectModal}>
              X
            </span>
            {/* Step 1: Confirm rejection */}
            {currentStep === 0 && (
              <>
                <br />
                <h2>
                  Do you really want to reject a loan of UGX{' '}
                  {formatNumber(selectedLoan.loan_amount)} from{' '}
                  {selectedLoan.first_name} {selectedLoan.last_name}?
                </h2>
                <div className="modal-actions">
                  <button
                    className="right btn btn-primary"
                    onClick={closeRejectModal}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => setCurrentStep(1)}
                  >
                    Yes, proceed
                  </button>
                </div>
              </>
            )}
            {/* Step 2: Enter rejection reason */}
            {currentStep === 1 && (
              <>
                <h2>Please enter the reason for rejecting the loan:</h2>
                {formError && (
                  <p className="error" style={{ color: '#df3670' }}>
                    {formError}
                  </p>
                )}
                <br />
                <div className="form-group">
                  <textarea
                    placeholder="Enter reason here"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    style={{
                      border: '2px solid #000',
                      borderRadius: '5px',
                      padding: '10px',
                      width: '100%',
                      minHeight: '100px',
                    }}
                  />
                </div>
                <div className="modal-actions">
                  <button
                    className="left btn btn-primary"
                    onClick={() => setCurrentStep(0)}
                  >
                    Previous
                  </button>
                  <button
                    className="right btn btn-primary"
                    onClick={handleRejectSubmit}
                  >
                    {isLoading ? 'Processing...' : 'Submit Rejection'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Credit Score Modal */}
      {isCreditScoreModalOpen && selectedLoan && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <span className="close-modal" onClick={closeCreditScoreModal}>
              X
            </span>
            <div role="region" aria-labelledby="credit-score-title">
              <h2
                id="credit-score-title"
                style={{ fontSize: '20px', marginBottom: '16px' }}
              >
                Credit Score for {selectedLoan.first_name}{' '}
                {selectedLoan.last_name}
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
                        pathColor:
                          creditScore >= 70
                            ? '#28a745'
                            : creditScore >= 50
                            ? '#ffc107'
                            : '#df3670',
                        textColor: '#007bff',
                        trailColor: '#e0e0e0',
                        textSize: '24px',
                      })}
                    />
                  </div>
                  <p style={{ fontSize: '14px', color: '#555', marginBottom: '16px' }}>
                    Credit score reflects financial reliability based on multiple
                    factors.
                  </p>
                  <h4 style={{ fontSize: '16px', marginBottom: '8px' }}>
                    Credit Score Details:
                  </h4>
                  <ul
                    style={{
                      listStyleType: 'disc',
                      paddingLeft: '20px',
                      textAlign: 'left',
                      fontSize: '14px',
                    }}
                  >
                    <li>
                      <strong>Total Savings (30%):</strong> UGX{' '}
                      {creditScoreDetails.total_savings.toLocaleString()} (Score
                      Contribution:{' '}
                      {(creditScoreDetails.savings_score * 100).toFixed(2)}%).
                      Higher savings up to 1M UGX improve the score.
                    </li>
                    <li>
                      <strong>Payment History (50%):</strong> Paid UGX{' '}
                      {creditScoreDetails.total_paid.toLocaleString()} of UGX{' '}
                      {creditScoreDetails.total_payback.toLocaleString()} (Score
                      Contribution:{' '}
                      {(creditScoreDetails.payment_score * 100).toFixed(2)}%).
                    </li>
                    <li>
                      <strong>Timely Payments (20%):</strong>{' '}
                      {creditScoreDetails.on_time_ratio === 1 &&
                      creditScoreDetails.total_paid === 0
                        ? 'No payments recorded yet.'
                        : `${(creditScoreDetails.on_time_ratio * 100).toFixed(
                            2
                          )}% of payments were on time.`}
                    </li>
                    <li>
                      <strong>Late Payments Penalty (-20%):</strong>{' '}
                      {creditScoreDetails.late_payments === 0
                        ? 'No late payments (Penalty: 0%).'
                        : `${creditScoreDetails.late_payments} late payment(s) totaling ${creditScoreDetails.total_delay_days} days overdue (Penalty: ${(creditScoreDetails.delay_penalty * 100).toFixed(
                            2
                          )}%).`}
                    </li>
                  </ul>
                  {creditScore < 50 && (
                    <p
                      style={{
                        color: '#df3670',
                        fontSize: '12px',
                        marginTop: '8px',
                      }}
                    >
                      This score is low. The user can improve it by increasing
                      savings and paying loans on time.
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <p style={{ color: '#df3670' }}>
                    {creditScoreError || 'Unable to fetch credit score.'}
                  </p>
                  <button
                    className="btn btn-primary"
                    onClick={() => openCreditScoreModal(selectedLoan)}
                    style={{ marginTop: '8px' }}
                  >
                    Retry
                  </button>
                </div>
              )}
              <div className="modal-actions" style={{ marginTop: '16px' }}>
                <button
                  className="btn btn-secondary"
                  onClick={closeCreditScoreModal}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default LoanRequest;