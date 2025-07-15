import { useState } from 'react';

interface Expense {
  id: string;
  amount: number;
  description: string;
  created_at: string;
}

// Modal Component
const Modal = ({
  show,
  onClose,
  expenses,
}: {
  show: boolean;
  onClose: () => void;
  expenses: { id: string; expense: string; amount: string; description: string; created_at: string }[];
}) => {
  const [visibleCount, setVisibleCount] = useState(5); // State to control visible rows

  const handleSeeMore = () => {
    setVisibleCount((prevCount) => prevCount + 5); // Show 5 more expenses
  };

  if (!show) {
    return null;
  }

  const currentYear = new Date().getFullYear();

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <span className="close-modal" onClick={onClose}>
          X
        </span>
        <h2>Expenses for the year {currentYear}</h2>
        {/* Expense Table */}
        <div className="table-container">
          <table className="expense-table">
            <thead>
              <tr>
                <th>Expense</th>
                <th>Amount (UGX)</th>
                <th>Description</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {expenses.slice(0, visibleCount).map((expense) => (
                <tr key={expense.id}>
                  <td>{expense.expense}</td>
                  <td>{Number(expense.amount).toLocaleString()}</td>
                  <td>{expense.description}</td>
                  <td>{new Date(expense.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visibleCount < expenses.length && (
          <button className="see-more-button" onClick={handleSeeMore}>
            See More
          </button>
        )}
      </div>
    </div>
  );
};

// Expense Component
function Expense({
  expensez,
}: {
  expensez: { id: string; expense: string; amount: string; description: string; created_at: string }[];
}) {
  const [showModal, setShowModal] = useState(false);

  const handleSeeExpenses = () => {
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  return (
    <>
      <div className="button-container-reg">
        <div className="button-container" style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
          <button type="submit" onClick={handleSeeExpenses}>
            See Expenses
          </button>
        </div>
      </div>

      {/* Modal */}
      <Modal show={showModal} onClose={handleCloseModal} expenses={expensez} />
    </>
  );
}

export default Expense;
