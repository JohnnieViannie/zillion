import { useState } from 'react';
import axios from 'axios';

// Define the IncomingWithdraw type
type IncomingWithdraw = {
  id: number;
  first_name: string;
  last_name: string;
  amount: number;
  phone_number: string;
  profile_picture?: string; // Optional
};

type IncomingWithdrawProps = {
  IncomingWithdraws: IncomingWithdraw[];
};

function IncomingWithdraw({ IncomingWithdraws }: IncomingWithdrawProps) {
  const [showModal, setShowModal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWithdraw, setSelectedWithdraw] = useState<number | null>(null); // Track selected withdraw ID

  const handleApproveClick = (withdrawId: number) => {
    setSelectedWithdraw(withdrawId); // Save the withdraw ID to process later
    setShowModal(true); // Show the confirmation modal
  };

  const handleConfirm = async () => {
    setLoading(true);
    setError(null); // Reset error state

    try {
      const response = await axios.post('https://zillioncapital.app/server/approve_withdraw.php', { id: selectedWithdraw }); // API request

      if (response.data.success === 'yes') {
        // Remove the approved item from the list
        window.location.reload();
      } else {
        setError('Failed to approve withdrawal: ' + response.data.message);
      }
    } catch (err) {
      setError('Failed to approve withdraw. Please try again.' + err);
    } finally {
      setLoading(false);
      setShowModal(false);
    }
  };

  const handleCancel = () => {
    setShowModal(false); // Close the modal on cancel
  };

  return (
    <>
      <div style ={{marginTop:'20px'}} className="card shadow border-0 mb-7">
        <div className="card-header">
          <h1 className="mb-0">Incoming Withdraws</h1>
        </div>
        <div className="table-responsive">
          <table className="table table-hover table-nowrap">
            <thead className="thead-light">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Amount</th>
                <th scope="col">Phone Number</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {IncomingWithdraws.map((withdraw, index) => (
                <tr key={index}>
                  <td>
                    <img
                      alt="Profile"
                      src={
                        withdraw.profile_picture
                          ? `https://zillioncapital.app/server/${withdraw.profile_picture}`
                          : '/avatar.png'
                      }
                      className="avatar avatar-sm rounded-circle me-2"
                    />
                    <a className="text-heading font-semibold" href="#">
                      {withdraw.first_name} {withdraw.last_name}
                    </a>
                  </td>
                  <td>{withdraw.amount}</td>
                  <td>{withdraw.phone_number}</td>
                  <td className="text-end">
                    <button
                      className={`btn btn-sm btn-success ${loading && selectedWithdraw === withdraw.id ? 'disabled' : ''}`}
                      onClick={() => handleApproveClick(withdraw.id)}
                    >
                      {loading && selectedWithdraw === withdraw.id ? 'Loading...' : 'Approve'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card-footer border-0 py-5">
          <span className="text-muted text-sm">Showing {IncomingWithdraws.length} items</span>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" tabIndex={-1}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirmation</h5>
                <button type="button" className="btn-close" onClick={handleCancel}></button>
              </div>
              <div className="modal-body">
                <p>Do you really want to approve this withdraw request?</p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={handleCancel}>Cancel</button>
                <button className="btn btn-primary" onClick={handleConfirm} disabled={loading}>
                  {loading ? 'Processing...' : 'Yes, Approve'}
                </button>
                {/* Error Message */}
                {error && <div className="alert alert-danger">{error}</div>}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default IncomingWithdraw;
