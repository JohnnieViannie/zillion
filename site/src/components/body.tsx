import MyData from '../hooks/user';
import TransactionList from './transactions';
import LoanSection from './loan';
import DepositSection from './deposit';
import Rank from './rank';

interface Transaction {
  id: string;
  amount: number;
  transaction_type: string;
  created: string;
}

interface Saver {
  rank: string;
  name: string;
  totalSavings: string;
  profilePic?: string;
}

interface UserData {
  data: {
    total_deposit: number;
    total_withdraw: number;
    total_balance: number;
    total_loan: number;
    loan_balance: number;
    total_intrest: number;
    userDetails: any;
    transactions: Transaction[];
    days_left: number;
    authwithdraw: number;
    rank: {
      currentUser: {
        rank: string;
        totalSavings: string;
      };
      topUsers: Saver[];
    };
    topUsers: Saver[];
  };
}

interface ErrorType {
  message: string;
}

function MainBody() {
  const { userData, isLoading, error } = MyData() as {
    userData: UserData | null;
    isLoading: boolean;
    error: ErrorType | null;
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error.message}</div>;
  }

  const totalBalance = userData?.data?.total_balance || 0;
    const totalIntrest = userData?.data?.total_intrest || 0;
  const loanBalance = userData?.data?.loan_balance || 0;
  const daysLeft = userData?.data?.days_left || 0;
  // Ensure authwithdraw is a number
  const authwithdraw = userData?.data?.userDetails?.authwithdraw ?? 0; // Default to 0 if undefined

  const transactions = userData?.data?.transactions || [];
  const myRank = userData?.data?.rank || {
    currentUser: { rank: '', totalSavings: '' },
    topUsers: [],
  };

  const getCurrentDate = () => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' };
    return now.toLocaleDateString(undefined, options);
  };

  const currentDate = getCurrentDate();

  return (
    <>
      <div className="projects-section">
        <div className="projects-section-header">
          <p>Dashboard</p>
          <p className="time">{currentDate}</p>
        </div>
        <Rank myRank={myRank} />
        <div className="project-boxes jsGridView">
          <DepositSection
          totalBalance={totalBalance} 
          authwithdraw={authwithdraw}
          totalIntrest={totalIntrest}
          />
          <LoanSection loanBalance={loanBalance} daysLeft={daysLeft}
             totalBalance={totalBalance} />
          <TransactionList transactions={transactions} />
        </div>
      </div>
    </>
  );
}

export default MainBody;
