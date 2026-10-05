import { useState } from 'react';
import axios from 'axios';
import { History } from 'lucide-react';
import PersonCell from './PersonCell';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Badge, Card, CardFooter, DataTable, EmptyState, Modal, type Column } from '../ui';
import { formatNumber } from '../../lib/format';

type Loan = {
  id: string;
  profile_picture: string | null;
  first_name: string;
  last_name: string;
  phone_number: string;
  amount: number;
  payback: number;
  amount_paid_so_far: number;
  loan_balance: number;
  days_left: number | null;
};

type Payment = {
  date: string;
  amount: number;
  balance: number;
};

type OngoingLoanProps = {
  ongoingLoan: Loan[];
  loading?: boolean;
};

const ugx = (n: number) => `UGX ${formatNumber(n)}`;

const columns: Column<Loan>[] = [
  {
    key: 'name',
    header: 'Member',
    primary: true,
    render: (l) => <PersonCell firstName={l.first_name} lastName={l.last_name} picture={l.profile_picture} subtitle={l.phone_number} />,
  },
  { key: 'amount', header: 'Amount', align: 'right', render: (l) => ugx(l.amount) },
  { key: 'payback', header: 'Payback', align: 'right', render: (l) => ugx(l.payback) },
  { key: 'paid', header: 'Paid', align: 'right', render: (l) => <span className="text-accent-700">{ugx(l.amount_paid_so_far)}</span> },
  { key: 'balance', header: 'Balance', align: 'right', render: (l) => <span className="font-semibold text-slate-900">{ugx(l.loan_balance)}</span> },
  {
    key: 'days',
    header: 'Days left',
    align: 'right',
    render: (l) =>
      l.days_left === null ? (
        <Badge>N/A</Badge>
      ) : (
        <Badge tone={l.days_left < 0 ? 'rose' : l.days_left <= 7 ? 'amber' : 'accent'} dot>
          {l.days_left} days
        </Badge>
      ),
  },
];

function OngoingLoan({ ongoingLoan, loading }: OngoingLoanProps) {
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<Payment[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPaymentHistory = async (loan_id: string) => {
    setHistoryLoading(true);
    setError(null);
    try {
      const response = await axios.post('https://zillioncapital.app/server/loan_pay_history.php', { loan_id });
      const data = response.data;
      if (data.status === 'success' && Array.isArray(data.history)) {
        setPaymentHistory(
          data.history.map((item: { date: string; amount_paid: number; balance: number }) => ({
            date: item.date,
            amount: item.amount_paid,
            balance: item.balance,
          })),
        );
      } else {
        setPaymentHistory([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setPaymentHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRowClick = (loan: Loan) => {
    setSelectedLoan(loan);
    setPaymentHistory([]);
    fetchPaymentHistory(loan.id);
  };

  const closeModal = () => {
    setSelectedLoan(null);
    setPaymentHistory([]);
    setError(null);
  };

  const historyColumns: Column<Payment>[] = [
    { key: 'date', header: 'Date', primary: true, render: (p) => <span className="font-medium text-slate-900">{p.date}</span> },
    { key: 'amount', header: 'Amount paid', align: 'right', render: (p) => <span className="text-accent-700">{ugx(p.amount)}</span> },
    { key: 'balance', header: 'Balance after', align: 'right', render: (p) => ugx(p.balance) },
  ];

  return (
    <>
      <PageHeader title="Ongoing loans" description="Active loans being repaid. Select a loan to view its payment history." />
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={ongoingLoan}
          rowKey={(l) => l.id}
          onRowClick={handleRowClick}
          loading={loading}
          empty={<EmptyState title="No ongoing loans" description="Approved loans will appear here." />}
        />
        <CardFooter>
          <span className="text-sm text-slate-500">Showing {ongoingLoan.length} loans</span>
        </CardFooter>
      </Card>

      <Modal
        open={!!selectedLoan}
        onClose={closeModal}
        title="Payment history"
        description={selectedLoan ? `${selectedLoan.first_name} ${selectedLoan.last_name}` : undefined}
        icon={<History className="h-5 w-5" />}
        size="lg"
      >
        {error ? (
          <Alert tone="error">{error}</Alert>
        ) : (
          <div className="-mx-5 -my-5 sm:-mx-6">
            <DataTable
              columns={historyColumns}
              rows={paymentHistory}
              loading={historyLoading}
              empty={<EmptyState title="No payments yet" description="No payment history found for this loan." />}
            />
          </div>
        )}
      </Modal>
    </>
  );
}

export default OngoingLoan;
