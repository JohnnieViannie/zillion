import { useState } from 'react';
import axios from 'axios';
import   SearchBar from './search';
// Define types for user and transaction data
interface User {
  user_id: string;
  profile_picture?: string;
  first_name: string;
  last_name: string;
  created_at: string;
  gender?: string;
  email: string;
  total_deposit: number;
  total_savings: number;
  phone_number: string;
}

interface Transaction {
  created: string;
  amount: number;
  transaction_type: string;
}

interface LoanDetail {
  created: string;
  amount: number;
  status: string;
  due_date: string;
}

interface UserTableProps {
  userTable: User[];
}

const UsersTable: React.FC<UserTableProps> = ({ userTable }) => {
  const [visibleUsers, setVisibleUsers] = useState<number>(10);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showViewModal, setShowViewModal] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loanDetails, setLoanDetails] = useState<LoanDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Function to show more users
  const handleSeeMore = () => {
    setVisibleUsers(prev => prev + 10);
  };
 
  // Function to handle delete button click
  const handleDeleteClick = (user: User) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  // Function to handle user deletion
  const handleDeleteConfirm = async () => {
    if (selectedUser) {
      setLoading(true);
      try {
        const response = await axios.post('https://zillioncapital.app/server/deactivate.php', {
          user_id: selectedUser.user_id
        });

        if (response.status === 200) {
          alert('User deleted successfully');
          setShowDeleteModal(false);
          // Optionally, you could refresh the list or remove the user from the state here
        } else {
          alert('Failed to delete user');
        }
      } catch (error) {
        console.error('Error deleting user:', error);
        alert('Failed to delete user');
      } finally {
        setLoading(false);
      }
    }
  };

  // Function to format numbers with commas
  const formatNumberWithCommas = (number: number): string => {
    return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  // Function to handle view button click
  const handleViewClick = async (userId: string) => {
    setLoading(true);
    setShowViewModal(true);
    try {
      const response = await axios.post('https://zillioncapital.app/server/loan_transaction_details.php', {
        user_id: userId
      });

      // Assuming the response contains both transactions and loan details
      setTransactions(response.data.transactions);
      setLoanDetails(response.data.loan_details);

    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style ={{marginTop:'20px'}}  className="card shadow border-0 mb-7">        <SearchBar/>
        <div className="card-header">
          <h1 className="mb-0">App users list</h1>

        </div>
        <div className="table-responsive">
          <table className="table table-hover table-nowrap">
            <thead className="thead-light">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Join Date</th>
                <th scope="col">Gender</th>
                <th scope="col">Email</th>
                <th scope="col">Total Deposits</th>
                <th scope="col">Total Savings</th>
                <th scope="col">Phone Number</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
             {userTable.sort((a, b) => a.first_name.localeCompare(b.first_name)).slice(0, visibleUsers).map((user, index) => (
                <tr key={index}>
                  <td>                    <img
                      alt="Profile"
                      src={user.profile_picture ? `https://zillioncapital.app/server/${user.profile_picture}` : '/avatar.png'}
                      className="avatar avatar-sm rounded-circle me-2"
                    />

                    <a className="text-heading font-semibold" href="#">
                      {user.first_name} {user.last_name}
                    </a>
                  </td>
                  <td>{user.created_at}</td>
                  <td>{user.gender || 'Not specified'}</td>
                  <td>{user.email}</td>
                  <td>UGX {formatNumberWithCommas(user.total_deposit)}</td>
                  <td>UGX {formatNumberWithCommas(user.total_savings)}</td>
                  <td>{user.phone_number}</td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-neutral"
                      onClick={() => handleViewClick(user.user_id)}
                    >
                      View
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-square btn-neutral text-danger-hover"
                      onClick={() => handleDeleteClick(user)}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visibleUsers < userTable.length && (
          <div className="card-footer border-0 py-5">
            <button onClick={handleSeeMore} className="btn btn-primary">
              See More
            </button>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <div className="modal-overlay show" style={{ display: 'block' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Delete Confirmation</h5>
                <button type="button" className="btn-close" onClick={() => setShowDeleteModal(false)}></button>
              </div>
              <div className="modal-body">
                <p>Are you sure you want to delete {selectedUser?.first_name} {selectedUser?.last_name}?</p>
                {loading && <p>Loading...</p>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm} disabled={loading}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View user details modal */}
{showViewModal && (
  <div className="modal-overlay show" style={{ display: 'block' }}>
    <div className="modal-dialog modal-lg">
      <div className="modal-content">
        <div className="modal-header">
          <h5 className="modal-title">User Details - {selectedUser?.first_name} {selectedUser?.last_name}</h5>
          <button type="button" className="btn-close" onClick={() => setShowViewModal(false)}></button>
        </div>
        <div className="modal-body">
          <h6>Transactions</h6>
          <div className="table-responsive" style={{ maxHeight: '200px', overflowY: 'auto' }}>
            <table className="table table-hover table-nowrap">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={3}>Loading...</td></tr>
                ) : (transactions.length > 0 ? (
                  transactions.map((transaction, index) => (
                    <tr key={index}>
                      <td>{transaction.created}</td>
                      <td>{formatNumberWithCommas(transaction.amount)}</td>
                      <td>{transaction.transaction_type}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="text-center">No transactions found</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <br /><br />
          <h6>Loan Payment Details</h6>
          <div className="table-responsive" style={{ maxHeight: '200px', overflowY: 'auto' }}>
            <table className="table table-hover table-nowrap">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4}>Loading...</td></tr>
                ) : (loanDetails.length > 0 ? (
                  loanDetails.map((loan, index) => (
                    <tr key={index}>
                      <td>{loan.created}</td>
                      <td>{formatNumberWithCommas(loan.amount)}</td>
                      <td>{loan.status}</td>
                      <td>{loan.due_date}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="text-center">No loan details found</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={() => setShowViewModal(false)}>Close</button>
        </div>
      </div>
    </div>
  </div>
)}
    </>
  );
};

export default UsersTable;
