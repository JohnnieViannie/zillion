
import AddDeposit from "./addDeposit";

// Define types
type IncomingDeposit = {
  id: number;
  first_name: string;
  last_name: string;
  loan_amount: number;
  duration: number;
  payback: number;
  total_savings: number;
  phone_number: string;
  profile_picture?: string;
  path?:string;
};

type IncomingDepositProps = {
  IncomingDeposits: IncomingDeposit[];
};

function IncomingDeposit({ IncomingDeposits }: IncomingDepositProps) {
 


  


 

  return (
    <>
      <div style ={{marginTop:'20px'}} className="card shadow border-0 mb-7">
        <div className="card-header">
  <div className="col-sm-6 col-12 mb-4 mb-sm-0">
                    <h1 className="h2 mb-0 ls-tight">Incoming deposits</h1>
                  </div>
        </div>
        <div className="table-responsive">
          <table className="table table-hover table-nowrap">
            <thead className="thead-light">
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Deposit recipt</th>
                <th scope="col">Phone Number</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {IncomingDeposits.map((loan, index) => (
                <tr key={index}>
                  <td>
                    <img
                      alt="Profile"
                      src={loan.profile_picture ? `https://zillioncapital.app/server/${loan.profile_picture}` : '/avatar.png'}
                      className="avatar avatar-sm rounded-circle me-2"
                    />
                    <a className="text-heading font-semibold" href="#">
                      {loan.first_name} {loan.last_name}
                    </a>
                  </td>
<td>
                   <a href={`https://zillioncapital.app/server/${loan.path}`}>
                                     <button  className="btn btn-sm btn-neutral"> Receipt</button>
                 </a> 
  
</td>


                  <td>{loan.phone_number}</td>
                  <td className="text-end">
<AddDeposit/>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer border-0 py-5">
          <span className="text-muted text-sm">Showing {IncomingDeposits.length} items</span>
        </div>
      </div>


    </>
  );
}

export default IncomingDeposit;
