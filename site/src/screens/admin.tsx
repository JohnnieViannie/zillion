import { useEffect, useState } from 'react';
import axios from 'axios';
import { Routes, Route } from 'react-router-dom';

import Header from '../components/admin/header';
import LoanRequest from '../components/admin/loanRequest';
import OngoingLoan from '../components/admin/ongoingLoan';
import UsersTable from '../components/admin/users';

import Investments from '../components/admin/Investments';
import IncomingDeposit from '../components/admin/IncomingDeposit';
import IncomingWithdraw from '../components/admin/IncomingWithdraw';
import NavBar from '../components/admin/nav';
import AllTransactionList from '../components/admin/all_transactions';

interface User {
  profile_picture?: string;
  user_type?: string;
}

interface ServerData {
  total_deposit?: number;
  totalUsers?: number;
  loan_balance?: number;
  loanBefore?: number;
  totalInterest?: number; // Corrected property name
  total_balance?: number;
  totalInvested?: number; // Added missing property
  authWithdraw?: boolean; // Added missing property
  myInvestments?: any[]; // Added missing property
  investmentData?: any[];
  IncomingDeposit?: any[]; // Added missing property
  totalExpenseYear?: number;
  allExpenses?: any[];
    IncomingWithdraw?: any[]; // Added missing property
  userTable?: any[];
  ongoingLoan?: any[];
  loanRequests?: any[];
}

interface AdminState {
  totalSavings: number;
  totalUsers: number;
  totalLoans: number;
  totalInterest: number;
  totalInvested: number;
  authWithdraw: boolean;
  userTable: any[];
  ongoingLoan: any[];
  loanRequestz: any[];
  InvestData: any[];
  Investment: any[];
  IncomingDepositz: any[];
  IncomingWithdrawz: any[];
  allExpenses: any[];
  totalExpenseYear: number;
  totalDepositYear: number;
  totalAllLoans: number;
}

function Admin() {
  
  const [data, setData] = useState<AdminState>({
    totalSavings: 0,
    totalUsers: 0,
    totalLoans: 0,
    totalInterest: 0,
    totalInvested: 0,
    authWithdraw: false,
    userTable: [],
    ongoingLoan: [],
    loanRequestz: [],
    InvestData:[],
    Investment: [],
    IncomingDepositz: [],
    IncomingWithdrawz: [],
    allExpenses: [],
    totalExpenseYear: 0,
    totalDepositYear:0,
    totalAllLoans:0,
  });

  useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      const parsedUserData = JSON.parse(storedUserData) as { user: User };


      const userType = parsedUserData.user?.user_type;
      if (userType !== 'admin') {
        window.location.href = '/';
      }
    }

    const link1 = document.createElement('link');
    link1.href = 'https://unpkg.com/@webpixels/css@1.1.5/dist/index.css';
    link1.rel = 'stylesheet';

    const link2 = document.createElement('link');
    link2.href = 'https://cdnjs.cloudflare.com/ajax/libs/bootstrap-icons/1.4.0/font/bootstrap-icons.min.css';
    link2.rel = 'stylesheet';

    document.head.appendChild(link1);
    document.head.appendChild(link2);

    return () => {
      document.head.removeChild(link1);
      document.head.removeChild(link2);
    };
  }, []);

  useEffect(() => {
    axios
      .post('https://zillioncapital.app/server/adminData.php', { id: 1 })
      .then(response => {
        const serverData: ServerData = response.data.data || {};
   
        setData({
          totalSavings: Number(serverData.total_deposit) || 0,
          totalUsers: Number(serverData.totalUsers) || 0,
          totalLoans: Number(serverData.loan_balance) || 0,
          totalAllLoans: Number(serverData.loanBefore) || 0,
          totalInterest: Number(serverData.totalInterest) || 0,
          totalInvested: Number(serverData.totalInvested) || 0,
          totalDepositYear: Number(serverData.total_balance) || 0,
          allExpenses: serverData.allExpenses || [],
          totalExpenseYear: serverData.totalExpenseYear || 0,
          authWithdraw: Boolean(serverData.authWithdraw) || false,
          userTable: serverData.userTable || [],
          ongoingLoan: serverData.ongoingLoan || [],
          loanRequestz: serverData.loanRequests || [],
         InvestData: serverData.investmentData || [],
          Investment: serverData.myInvestments || [],
          IncomingDepositz: serverData.IncomingDeposit || [],
          IncomingWithdrawz: serverData.IncomingWithdraw || [],
          
        });
      })
      .catch(error => {
        console.error('There was an error fetching the data!', error);
      });
  }, []);

  return (
    <>
      <div className="d-flex flex-column flex-lg-row h-lg-full bg-surface-secondary">
        {/* Sidebar with fixed width on large screens */}
        <NavBar />

        {/* Content Area */}
        <div className="  content-area flex-grow-1 overflow-y-lg-auto" style={{ marginLeft: '0', paddingLeft: '0' }}>
          <main className="py-6 bg-surface-secondary">
            <div className="container-fluid">
              <Routes>
                <Route
                  path="/"
                  element={
                    <Header
                      totalSavings={data.totalSavings}
                      totalUsers={data.totalUsers}
                      totalLoans={data.totalLoans}
                      totalInterest={data.totalInterest}
                      totalInvested={data.totalInvested}
                      authwithdraw={data.authWithdraw}
                      totalExpense={data.totalExpenseYear}
                      Expensez={data.allExpenses}
                      totalDepositYear={data.totalDepositYear}
                      totalAllLoans={data.totalAllLoans}
                    />
                  }
                />
                
                <Route path="loan-requests" element={<LoanRequest loanRequests={data.loanRequestz} />} />
                <Route path="incoming-deposits" element={<IncomingDeposit IncomingDeposits={data.IncomingDepositz} />} />
                <Route path="incoming-withdraws" element={<IncomingWithdraw IncomingWithdraws={data.IncomingWithdrawz} />} />
                <Route path="investments" element={<Investments Investment={data.Investment}
                InvestData={data.InvestData}
                />} />
                <Route path="ongoing-loans" element={<OngoingLoan ongoingLoan={data.ongoingLoan} />} />
                <Route path="users" element={<UsersTable userTable={data.userTable} />} />
                <Route path="transactions" element={<AllTransactionList />} />
              </Routes>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

export default Admin;
