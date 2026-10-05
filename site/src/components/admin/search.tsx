import React, { useState } from 'react';
import axios from 'axios';
import { Mail, Phone, Search, Trophy } from 'lucide-react';
import { Alert, Avatar, Button, DataTable, EmptyState, Modal, type Column } from '../ui';
import { formatUGX } from '../../lib/format';

type Row = { id?: string | number; amount: number | string; created: string; transaction_type?: string };

const SearchBar: React.FC = () => {
  const [searchInput, setSearchInput] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  const [userData, setUserData] = useState<{
    first_name?: string;
    last_name?: string;
    email?: string;
    phone_number?: string;
    profile_picture?: string;
  } | null>(null);
  const [totalDeposit, setTotalDeposit] = useState<string>('');
  const [totalWithdraw, setTotalWithdraw] = useState<string>('');
  const [totalBalance, setTotalBalance] = useState<string>('');
  const [loanTaken, setTaken] = useState<string>('');
  const [totalInterest, setTotalInterest] = useState<number>(0);
  const [loanBalance, setLoanBalance] = useState<number>(0);
  const [rank, setRank] = useState<{ rank: string } | null>(null);
  const [transactions, setTransactions] = useState<Row[]>([]);
  const [loans, setLoans] = useState<Row[]>([]);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (searchInput) {
      setError(null);
      setLoading(true);
      setUserData(null);

      axios
        .post('https://zillioncapital.app/server/search.php', { query: searchInput })
        .then((response) => {
          const data = response.data.data;
          setUserData(data.userDetails);
          setTotalDeposit(data.total_deposit);
          setTotalWithdraw(data.total_withdraw);
          setTotalBalance(data.total_balance);
          setTaken(data.total_loan);
          setTotalInterest(data.total_intrest);
          setLoanBalance(data.loan_balance);
          setRank(data.rank.currentUser);
          setTransactions(data.transactions || []);
          setLoans(data.paidLoan || []);
          setLoading(false);
          setShowModal(true);
        })
        .catch(() => {
          setError('User not found. Please try again.');
          setLoading(false);
        });
    } else {
      setError('Please enter a valid email or phone number');
    }
  };

  const fullName = userData ? `${userData.first_name ?? ''} ${userData.last_name ?? ''}`.trim() : '';

  const stats = [
    { label: 'Total balance', value: formatUGX(totalBalance) },
    { label: 'Total deposits', value: formatUGX(totalDeposit) },
    { label: 'Withdrawals', value: formatUGX(totalWithdraw) },
    { label: 'Interest', value: formatUGX(totalInterest) },
    { label: 'Total loans', value: formatUGX(loanTaken) },
    { label: 'Loan balance', value: formatUGX(loanBalance) },
  ];

  const loanColumns: Column<Row>[] = [
    { key: 'date', header: 'Date', primary: true, render: (r) => <span className="font-medium text-slate-900">{r.created}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => formatUGX(r.amount) },
  ];
  const txColumns: Column<Row>[] = [
    { key: 'date', header: 'Date', primary: true, render: (r) => <span className="font-medium text-slate-900">{r.created}</span> },
    { key: 'type', header: 'Type', render: (r) => <span className="capitalize">{r.transaction_type}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => formatUGX(r.amount) },
  ];

  return (
    <div>
      <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by email or phone number"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="form-input block h-10 w-full rounded-xl border-slate-300 pl-10 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          />
        </div>
        <Button type="submit" loading={loading}>
          Search
        </Button>
      </form>
      {error && <Alert tone="error" className="mt-3 max-w-md">{error}</Alert>}

      <Modal open={showModal && !!userData} onClose={() => setShowModal(false)} title="Member profile" size="xl">
        {userData && (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar path={userData.profile_picture} name={fullName} size="xl" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-bold text-slate-900">{fullName}</p>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-4 w-4" />
                    {userData.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4" />
                    {userData.phone_number}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="h-4 w-4" />
                    Rank {rank ? rank.rank : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-medium text-slate-500">{s.label}</p>
                  <p className="mt-1 truncate font-display text-base font-bold text-slate-900">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h4 className="mb-2 text-sm font-semibold text-slate-900">Loan payments</h4>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <DataTable columns={loanColumns} rows={loans} empty={<EmptyState title="No loan payments" />} />
                </div>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-slate-900">Recent transactions</h4>
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <DataTable columns={txColumns} rows={transactions} empty={<EmptyState title="No transactions" />} />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SearchBar;
