import React from 'react';
import PortfolioCard from '../elements/card';

interface Portfolio {
  investmentName: string;
  currentValue: number;
  growthRate: number;
  balance: number;
  transactions: {
    type: string;
    amount: number;
    date: string;
  }[];
}

const PortfolioList: React.FC = () => {
  const portfolioData: Portfolio[] = [
    {
      investmentName: 'Stock A',
      currentValue: 1050.25,
      growthRate: 5.2,
      balance: 800.50,
      transactions: [
        { type: 'deposit', amount: 500, date: '2023-01-15' },
        { type: 'interest', amount: 25.25, date: '2023-03-01' },
        { type: 'cashout', amount: 200, date: '2023-06-10' },
      ],
    },
    {
      investmentName: 'Real Estate',
      currentValue: 20000,
      growthRate: 8.9,
      balance: 18500,
      transactions: [
        { type: 'deposit', amount: 15000, date: '2022-11-30' },
        { type: 'interest', amount: 1000, date: '2023-05-05' },
        { type: 'cashout', amount: 1500, date: '2023-08-20' },
      ],
    },
    // Add more portfolio data here...
  ];

  return (
    <div className="portfolio-list">
      {portfolioData.map((portfolio, index) => (
        <PortfolioCard
          key={index}
          investmentName={portfolio.investmentName}
          currentValue={portfolio.currentValue}
          growthRate={portfolio.growthRate}
          balance={portfolio.balance}
          transactions={portfolio.transactions}
        />
      ))}
    </div>
  );
};

export default PortfolioList;