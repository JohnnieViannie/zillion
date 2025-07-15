import { useState, useEffect } from "react";
import axios from "axios";

function Savings({ totalSavings, allowWithdraw }: { totalSavings: number, allowWithdraw: boolean }) {
  const [withdrawalsEnabled, setWithdrawalsEnabled] = useState(false); // State to track withdrawal toggle
  const [loading, setLoading] = useState(false); // Loading state for the request
  const [error, setError] = useState<string | null>(null); // Error state
  const [showModal, setShowModal] = useState(false); // Modal visibility state

  // Function to handle withdrawals toggle
  const handleToggleWithdrawals = () => {
    setShowModal(true); // Show the confirmation modal
  };
  
    useEffect(() => {
    setWithdrawalsEnabled(allowWithdraw); // Round off the total interest to 0 dp using Math.floor
  }, [allowWithdraw]);

  // Function to confirm and toggle withdrawals
  const confirmToggle = async () => {
    try {
      setLoading(true);
      setError(null);
      setShowModal(false); // Close the modal

      // Make the post request to update the withdrawal status
      const response = await axios.post('https://zillioncapital.app/server/authWithdraw.php', {
        auth: !withdrawalsEnabled,
      })
      if (response.data.success ===true) {
        setWithdrawalsEnabled(!withdrawalsEnabled); // Toggle withdrawals state on success
      } else {
        throw new Error('Failed to update withdrawals status');
      }
    } catch (err) {
      console.log(err)
      setError('Error updating withdrawals. Please try again.');
    } finally {
      setLoading(false); // Always stop loading after the request
    }
  };

  return (
    <>
     
        <div className="card shadow border-0">
          <div className="card-body">
            <div className="row">
              <div className="col">
                <span className="h6 font-semibold text-muted text-sm d-block mb-2">Total savings available</span>
                <span className="h3 font-bold mb-0">UGX {totalSavings.toLocaleString()}</span>
              </div>
              <div className="col-auto">
                <div className="icon icon-shape bg-tertiary text-white text-lg rounded-circle">
                  <i className="bi bi-credit-card"></i>
                </div>
              </div>
            </div>

            {/* Withdrawals toggle button */}
            <div className="mt-3">
              <span className="h6 font-semibold text-muted text-sm d-block mb-2">Withdrawals</span>
              <button
                className={`btn btn-sm ${withdrawalsEnabled ? 'btn-success' : 'btn-danger'}`}
                onClick={handleToggleWithdrawals}
                disabled={loading} // Disable the button when processing
              >
                {loading ? 'Processing...' : withdrawalsEnabled ? 'Enabled' : 'Disabled'}
              </button>
              {error && <div className="text-danger mt-2">{error}</div>}
            </div>
          </div>
        </div>
    

      {/* Modal for confirmation */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true">
          <div className="modal-overlay" role="document">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirmation</h5>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body">
                <p>
                  {withdrawalsEnabled
                    ? 'Do you really want to disable withdrawals?'
                    : 'Do you really want to allow withdrawals?'}
                </p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={confirmToggle}
                  disabled={loading} // Disable the button while loading
                >
                  {loading ? 'Processing...' : 'Yes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Savings;
