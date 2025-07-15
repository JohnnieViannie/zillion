import React from 'react';

// Define the type for each transaction object
interface Transaction {
    transaction_type: string;
    type?: string;
    created: string;
    amount: number;
}

// Define the type for the props of TransactionList
interface TransactionListProps {
    transactions: Transaction[];
}

const iconMapping: Record<string, { iconClass: string; iconType: string; amountPrefix: string }> = {
    deposit: {
        iconClass: 'fas fa-arrow-down',
        iconType: 'deposit',
        amountPrefix: 'UGX',
    },
    withdrawal: {
        iconClass: 'fas fa-arrow-up',
        iconType: 'withdraw',
        amountPrefix: '-UGX',
    },
    withdraw: {
        iconClass: 'fas fa-arrow-up',
        iconType: 'withdraw',
        amountPrefix: 'UGX',
    },
    loan: {
        iconClass: 'fas fa-university',
        iconType: 'loan-received',
        amountPrefix: 'UGX',
    },
    'loan payment': {
        iconClass: 'fas fa-hand-holding-usd',
        iconType: 'loan-payment',
        amountPrefix: 'UGX',
    },
    'investment': {
        iconClass: 'fas fa-hand-holding-usd',
        iconType: 'loan-payment',
        amountPrefix: 'UGX',
    },
};

const TransactionList: React.FC<TransactionListProps> = ({ transactions }) => {
    return (
        <div className="transaction-list-container">
            <h2>Transaction History</h2>
            <ul className="transaction-list">
                {transactions.length === 0 ? (
                    <p className="transaction-item" style={{ padding: '10px' }}>
                        Make a deposit, withdraw, or get a loan to have transaction history.
                    </p>
                ) : (
                    transactions.map((transaction, index) => {
                        const transactionType = transaction.transaction_type.toLowerCase();
                        const { iconClass, iconType, amountPrefix } = iconMapping[transactionType] || {};

                        return (
                            <li style={{ backgroundColor: "#e0e4e8", padding: '10px', borderRadius: '20px' }} key={index} className="transaction-item">
                                <div className={`icon ${iconType}`}>
                                    <i className={iconClass}></i>
                                </div>
                                <div className="details">
                                    <span className="type">{transaction.type || transaction.transaction_type}</span>
                                    <br />
                                    <span className="date-time">

                                        {transaction.created}
                                    </span>
                                </div>
                                <div className="amount">
                                    {amountPrefix}
                                    {parseFloat(transaction.amount.toString()).toLocaleString()}
                                </div>
                            </li>
                        );
                    })
                )}
            </ul>
        </div>
    );
};

export default TransactionList;