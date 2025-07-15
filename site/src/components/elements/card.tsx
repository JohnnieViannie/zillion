import React, { useState } from 'react';

interface Transaction {
  type: string; // 'interest', 'cashout', or 'deposit'
  amount: number;
  date: string;
}

interface CardProps {
  investmentName: string;
  currentValue: number;
  growthRate: number;
  balance: number;
  transactions: Transaction[];
}

const Card: React.FC<CardProps> = ({ investmentName, currentValue, growthRate, balance, transactions }) => {
  const [isInvested, setIsInvested] = useState(true);

  const toggleInvestment = () => {
    setIsInvested(!isInvested);
  };

  return (
    <div className="portfolio-card">
      <h3>{investmentName}</h3>
      <p>Current Value: ${currentValue.toFixed(2)}</p>
      <p>Growth Rate: {growthRate.toFixed(2)}%</p>
      <p>Balance: ${balance.toFixed(2)}</p>

      <button className="investment-button" onClick={toggleInvestment}>
        {isInvested ? 'Cashout' : 'Invest'}
      </button>

      <h4>Previous Transactions:</h4>
      <ul className="transaction-list">
        {transactions.map((transaction, index) => (
          <li key={index}>
            {transaction.type === 'interest' && 'Interest Added:'}
            {transaction.type === 'cashout' && 'Cashout:'}
            {transaction.type === 'deposit' && 'Deposit:'} ${transaction.amount.toFixed(2)} on {transaction.date}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Card;