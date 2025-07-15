import Payout from './payout';
import Expense from './expense'
import Invest from './invest';
import Savings from './savings';
import AddDeposit from './addDeposit';
import AddWithdraw from './addWithdraw';
import AddNote from './addNote';
import AddLoan from './addLoan';
import AddExpense from './addExpenses';
import AddUser from './addUser';
import PayLoan from './payLoan';
import AdminWithdraw from './Adminwitdraw';
// Define props type with corrected property names
type HeaderProps = {
  totalSavings: number;
  totalUsers: number;
  totalLoans: number;
  totalInterest: number;
  totalExpense: number;
 Expensez: any[];
 totalDepositYear: number;
 totalAllLoans: number;
  // Updated from totalIntrest to totalInterest
  totalInvested: number;
  authwithdraw: boolean; // Add authwithdraw to props
};

function Header({
  totalSavings,
  totalUsers,
  totalLoans,
  totalAllLoans,
  totalInterest,
  totalExpense,
  Expensez,
  totalInvested,
  authwithdraw,
  totalDepositYear,
}: HeaderProps) {
  // Format numbers with commas
  const formatNumber = (number: number): string => {
    return number.toLocaleString(); 
  };
 const currentYear = new Date().getFullYear();
 const perIntrest = ((totalInterest/totalDepositYear)*100).toFixed(1);
  return (
    <>
                <header style ={{marginTop:'20px'}}className="bg-surface-primary border-bottom pt-6">
            <div className="container-fluid">
                <div className="col-sm-6 col-12 mb-4 mb-sm-0">
                    <h1 className="h2 mb-0 ls-tight">Admin dashboard</h1>
                  </div>
              <div className="mb-npx">
                  <div className="col-sm-6 col-12 text-sm-end">
                    <div className="row g-2">
                      <div className="col-12 col-lg-auto">
                        <AddUser />
                      </div>
                      <div className="col-12 col-lg-auto">
                        <AddLoan />
                      </div>
                                            <div className="col-12 col-lg-auto">
                        <AddExpense />
                      </div>
                      <div className="col-12 col-lg-auto">
                        <AddDeposit />
                      </div>
                                            <div className="col-12 col-lg-auto">
                        <AddWithdraw />
                      </div>
                      <div className="col-12 col-lg-auto">
                        <PayLoan />
                      </div>
                <div className="col-12 col-lg-auto">
                  <AdminWithdraw />
                </div>
                      <div className="col-12 col-lg-auto">
                        <AddNote />
                      </div>
                    </div>
                  </div>
              </div>
            </div>
          </header>
<div style={{ marginTop: '20px' }} className="row g-6 mb-6">
  <div className="col-lg-4 col-md-6 col-12">
    <Savings 
      totalSavings={totalSavings}
      allowWithdraw={authwithdraw} // Corrected property name from allowWitdraw to allowWithdraw
    />
  </div>
      <div className="col-lg-4 col-md-6 col-12">
    <div className="card shadow border-0">
      <div className="card-body">
        <div className="row">
          <div className="col">
            <span className="h6 font-semibold text-muted text-sm d-block mb-2">Total deposits {currentYear}</span>
            <span className="h3 font-bold mb-0">UGX {formatNumber(totalDepositYear)}</span>
          </div>
          <div className="col-auto">
            <div className="icon icon-shape bg-info text-white text-lg rounded-circle">
              <i className="bi bi-clock-history"></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div className="col-lg-4 col-md-6 col-12">
    <div className="card shadow border-0">
      <div className="card-body">
        <div className="row">
          <div className="col">
            <span className="h6 font-semibold text-muted text-sm d-block mb-2">Cash invested</span>
            <span className="h3 font-bold mb-0">UGX {formatNumber(totalInvested)}</span>
          </div>
          <div className="col-auto">
            <div className="icon icon-shape bg-warning text-white text-lg rounded-circle">
              <i className="bi bi-wallet"></i>
            </div>
          </div>
        </div>
        <Invest userSavings={totalSavings} />
      </div>
    </div>
  </div>
  <div className="col-lg-4 col-md-6 col-12">
    <div className="card shadow border-0">
      <div className="card-body">
        <div className="row">
          <div className="col">
            <span className="h6 font-semibold text-muted text-sm d-block mb-2">Total users</span>
            <span className="h3 font-bold mb-0">{formatNumber(totalUsers)}</span>
          </div>
          <div className="col-auto">
            <div className="icon icon-shape bg-primary text-white text-lg rounded-circle">
              <i className="bi bi-people"></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div className="col-lg-4 col-md-6 col-12">
    <div className="card shadow border-0">
      <div className="card-body">
        <div className="row">
          <div className="col">
            <span className="h6 font-semibold text-muted text-sm d-block mb-2">Total ongoing loans</span>
            <span className="h3 font-bold mb-0">UGX {formatNumber(totalLoans)}</span>
          </div>
          <div className="col-auto">
            <div className="icon icon-shape bg-info text-white text-lg rounded-circle">
              <i className="bi bi-clock-history"></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div className="col-lg-4 col-md-6 col-12">
    <div className="card shadow border-0">
      <div className="card-body">
        <div className="row">
          <div className="col">
            <span className="h6 font-semibold text-muted text-sm d-block mb-2">Total loans before interest</span>
            <span className="h3 font-bold mb-0">UGX {formatNumber(totalAllLoans)}</span>
          </div>
          <div className="col-auto">
            <div className="icon icon-shape bg-info text-white text-lg rounded-circle">
              <i className="bi bi-clock-history"></i>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div className="col-lg-4 col-md-6 col-12">
    <div className="card shadow border-0">
      <div className="card-body">
        <div className="row">
          <div className="col">
            <span className="h6 font-semibold text-muted text-sm d-block mb-2">Total Interest</span>
            <span className="h3 font-bold mb-0">UGX {formatNumber(totalInterest)}</span>
                        <br></br>
                        <span className="h6 font-semibold text-muted text-sm d-block mb-2">Percentage interest</span>
            <span className="h3 font-bold mb-0">{perIntrest}%</span>
          </div>
                    
          <br></br>

        </div>
        <Payout totalInterest={totalInterest} />
      </div>
    </div>
  </div>
  <div className="col-lg-4 col-md-6 col-12">
    <div className="card shadow border-0">
      <div className="card-body">
        <div className="row">
          <div className="col">
            <span className="h6 font-semibold text-muted text-sm d-block mb-2">Expenses {currentYear}</span>
            <span className="h3 font-bold mb-0">UGX {formatNumber(totalExpense)}</span>
          </div>
          <div className="col-auto">
            <div className="icon icon-shape bg-danger text-white text-lg rounded-circle">
              <i className="bi bi-arrow-down"></i>
            </div>
          </div>
        </div>
        <Expense expensez={Expensez} />
      </div>
    </div>
  </div>
</div>

    </>
  );
}

export default Header;
