import React, { useEffect, useState } from 'react';
import axios from 'axios';

// Define the type for each transaction object based on API response
interface Transaction {
  id: string;
  user_id: string;
  transaction_id?: string;
  transaction_type: string;
  type?: string;
  amount: string | number;
  balance?: string;
  created: string;
  status: string | null;
  message: string | null;
  customer_reference: string | null;
  internal_reference: string | null;
  msisdn: string | null;
  currency: string | null;
  provider: string | null;
  charge: string;
  processed: string;
  first_name: string;
  last_name: string;
  user_phone: string;
  user_name: string;
}

const badgeMapping: Record<string, { label: string; bgColor: string; textColor: string }> = {
  deposit: {
    label: 'Deposit',
    bgColor: '#e6f4ea',
    textColor: '#2e7d32',
  },
  deposit_user: {
    label: 'Deposit',
    bgColor: '#e6f4ea',
    textColor: '#2e7d32',
  },
  withdrawal: {
    label: 'Withdrawal',
    bgColor: '#ffebee',
    textColor: '#c62828',
  },
  withdraw: {
    label: 'Withdrawal',
    bgColor: '#ffebee',
    textColor: '#c62828',
  },
  loan: {
    label: 'Loan',
    bgColor: '#e3f2fd',
    textColor: '#1565c0',
  },
  loan_user: {
    label: 'Loan payment',
    bgColor: '#bbdefb',
    textColor: '#0d47a1',
  },
  'loan payment': {
    label: 'Loan Payment',
    bgColor: '#f3e5f5',
    textColor: '#6a1b9a',
  },
   'investment': {
    label: 'Investment',
    bgColor: '#f3e5f5',
    textColor: '#6a1b9a',
  },
};

// Status badge mapping
const statusBadgeMapping: Record<string, { label: string; bgColor: string; textColor: string }> = {
  success: {
    label: 'Success',
    bgColor: '#e6f4ea',
    textColor: '#2e7d32',
  },
  failed: {
    label: 'Failed',
    bgColor: '#ffebee',
    textColor: '#c62828',
  },
  pending: {
    label: 'Pending',
    bgColor: '#fff3e0',
    textColor: '#f57c00',
  },
};

const TransactionList: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [visibleTransactions, setVisibleTransactions] = useState<Transaction[]>([]);
  const [currentIndex, setCurrentIndex] = useState(10); // Start with first 10 records
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
  const fetchTransactions = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('https://zillioncapital.app/server/all_transactions.php');
      console.log('API response:', response.data);

      if (response.data && response.data.status === 'success' && Array.isArray(response.data.transactions)) {
        // Sort by ID in DESCENDING order (largest ID first)
        const sortedTransactions = response.data.transactions.sort(
          (a: Transaction, b: Transaction) => Number(b.id) - Number(a.id)
        );
       
        setTransactions(sortedTransactions);
        setVisibleTransactions(sortedTransactions.slice(0, 10));
      } else {
        setError('No transactions available or invalid response format');
        setTransactions([]);
        setVisibleTransactions([]);
      }
    } catch (err: any) {
      console.error('Fetch error:', err);
      setError(err.message || 'Failed to fetch transactions');
      setTransactions([]);
      setVisibleTransactions([]);
    } finally {
      setLoading(false);
    }
  };
  fetchTransactions();
}, []);

  // Handle "See More" button click
  const handleSeeMore = () => {
    const newIndex = currentIndex + 10;
    setVisibleTransactions(transactions.slice(0, newIndex));
    setCurrentIndex(newIndex);
  };

  console.log('Visible transactions before render:', visibleTransactions);

  return (
    <div className="transaction-list-container" style={styles.container}>
      <h2 style={styles.header}>Transaction History</h2>
      {loading ? (
        <p style={styles.message}>Loading...</p>
      ) : error ? (
        <p style={{ ...styles.message, color: '#d32f2f' }}>{error}</p>
      ) : visibleTransactions.length === 0 ? (
        <p style={styles.message}>
          Make a deposit, withdraw, or get a loan to have transaction history.
        </p>
      ) : (
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeader}>
                <th style={styles.th}>Type</th>
                <th style={styles.th}>User Name</th>
                <th style={styles.th}>Phone</th>
                <th style={styles.th}>Date</th>
                <th style={styles.th}>Amount</th>
                <th style={styles.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleTransactions.map((transaction) => {
                const transactionType = transaction.transaction_type.toLowerCase();
                const { label, bgColor, textColor } = badgeMapping[transactionType] || {
                  label: transaction.transaction_type,
                  bgColor: '#f5f5f5',
                  textColor: '#424242',
                };
                const status = transaction.status?.toLowerCase() || 'unknown';
                const { label: statusLabel, bgColor: statusBgColor, textColor: statusTextColor } =
                  statusBadgeMapping[status] || {
                    label: status,
                    bgColor: '#f5f5f5',
                    textColor: '#424242',
                  };
                const amount = typeof transaction.amount === 'string' ? parseFloat(transaction.amount) : transaction.amount;
                const currency = transaction.currency || 'UGX';

                return (
                  <tr key={transaction.id} style={styles.tr}>
                    <td style={styles.td}>
                      <span style={{ ...styles.badge, backgroundColor: bgColor, color: textColor }}>
                        {label}
                      </span>
                    </td>
                    <td style={styles.td}>{transaction.user_name}</td>
                    <td style={styles.td}>{transaction.user_phone}</td>
                    <td style={styles.td}>{transaction.created}</td>
                    <td style={styles.td}>
                      {currency} {isNaN(amount) ? 'Invalid Amount' : amount.toLocaleString()}
                    </td>
                    <td style={styles.td}>
                      <span style={{ ...styles.badge, backgroundColor: statusBgColor, color: statusTextColor }}>
                        {statusLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visibleTransactions.length < transactions.length && (
            <button
              onClick={handleSeeMore}
              style={styles.seeMoreButton}
              onMouseOver={(e) => (e.currentTarget.style.background = String(styles.seeMoreButtonHover.background || ''))}
              onMouseOut={(e) => (e.currentTarget.style.background = String(styles.seeMoreButton.background || ''))}
            >
              See More
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// Modern, responsive CSS styles
const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '24px',
    background: 'linear-gradientほう135deg, #f5f7fa 0%, #e4e7eb 100%)',
    borderRadius: '12px',
  },
  header: {
    fontSize: '28px',
    fontWeight: '700',
    marginBottom: '24px',
    textAlign: 'center',
    color: '#1a237e',
    fontFamily: "'Inter', sans-serif",
  },
  message: {
    padding: '12px',
    textAlign: 'center',
    fontSize: '16px',
    fontFamily: "'Inter', sans-serif",
    color: '#424242',
  },
  tableWrapper: {
    overflowX: 'auto',
    backgroundColor: '#fff',
    borderRadius: '12px',
    boxShadow: '0 6px 12px rgba(0, 0, 0, 0.1)',
  },
  table: {
    width: '100%',
    borderCollapse: 'separate',
    borderSpacing: 0,
    fontFamily: "'Inter', sans-serif",
  },
  tableHeader: {
    background: 'linear-gradient(90deg, #3f51b5 0%, #7986cb 100%)',
    color: '#fff',
  },
  th: {
    padding: '16px',
    textAlign: 'left',
    fontSize: '14px',
    fontWeight: '600',
    borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  tr: {
    transition: 'transform 0.2s, background-color 0.2s',
  },
  td: {
    padding: '16px',
    borderBottom: '1px solid #e0e0e0',
    fontSize: '14px',
    color: '#424242',
  },
  badge: {
    display: 'inline-block',
    padding: '6px 12px',
    borderRadius: '16px',
    fontSize: '12px',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  seeMoreButton: {
    display: 'block',
    margin: '24px auto',
    padding: '12px 24px',
    background: 'linear-gradient(90deg, #3f51b5 0%, #7986cb 100%)',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background 0.3s, transform 0.2s',
    fontFamily: "'Inter', sans-serif",
  },
  seeMoreButtonHover: {
    background: 'linear-gradient(90deg, #283593 0%, #5c6bc0 100%)',
  },
};

// Responsive styles using media queries
const responsiveStyles = `
  @media (max-width: 768px) {
    .transaction-list-container {
      max-width: 100% !important;
      width: 100% !important;
      padding: 4px !important;
      margin: 0 !important;
      border-radius: 0 !important;
    }
    table {
      display: block;
      overflow-x: auto;
      white-space: nowrap;
      min-width: 900px;
    }
    th, td {
      padding: 12px;
      font-size: 13px;
      min-width: 100px;
    }
    th:first-child, td:first-child {
      min-width: 120px;
    }
    th:nth-child(2), td:nth-child(2) {
      min-width: 140px;
    }
    th:nth-child(3), td:nth-child(3) {
      min-width: 120px;
    }
    th:nth-child(4), td:nth-child(4) {
      min-width: 140px;
    }
    th:nth-child(5), td:nth-child(5) {
      min-width: 100px;
    }
    th:nth-child(6), td:nth-child(6) {
      min-width: 100px;
    }
  }
  @media (max-width: 480px) {
    th, td {
      padding: 8px;
      font-size: 12px;
      min-width: 80px;
    }
    .see-more-button {
      width: 100%;
      padding: 10px;
      font-size: 14px;
    }
  }
  tr:hover {
    background-color: #f5f5f5;
    transform: scale(1.01);
  }
`;

// Inject responsive styles
const styleSheet = document.createElement('style');
styleSheet.textContent = responsiveStyles;
document.head.appendChild(styleSheet);

export default TransactionList;