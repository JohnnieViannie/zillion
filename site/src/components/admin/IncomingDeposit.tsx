import { FileText } from 'lucide-react';
import AddDeposit from './addDeposit';
import PersonCell from './PersonCell';
import { PageHeader } from '../layout/DashboardLayout';
import { Card, CardFooter, DataTable, EmptyState, type Column } from '../ui';
import { SERVER_URL } from '../../lib/user';

type IncomingDepositRow = {
  id: number;
  first_name: string;
  last_name: string;
  phone_number: string;
  profile_picture?: string;
  path?: string;
};

type IncomingDepositProps = {
  IncomingDeposits: IncomingDepositRow[];
  loading?: boolean;
};

const columns: Column<IncomingDepositRow>[] = [
  {
    key: 'name',
    header: 'Member',
    primary: true,
    render: (d) => <PersonCell firstName={d.first_name} lastName={d.last_name} picture={d.profile_picture} />,
  },
  { key: 'phone', header: 'Phone number', render: (d) => d.phone_number },
  {
    key: 'receipt',
    header: 'Receipt',
    render: (d) =>
      d.path ? (
        <a
          href={`${SERVER_URL}/${d.path}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
        >
          <FileText className="h-4 w-4" />
          View receipt
        </a>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
  { key: 'action', header: '', align: 'right', actions: true, render: () => <AddDeposit label="Record deposit" /> },
];

function IncomingDeposit({ IncomingDeposits, loading }: IncomingDepositProps) {
  return (
    <>
      <PageHeader title="Incoming deposits" description="Receipts uploaded by members awaiting confirmation." />
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={IncomingDeposits}
          rowKey={(d) => d.id}
          loading={loading}
          empty={<EmptyState title="No incoming deposits" description="Uploaded deposit receipts will appear here." />}
        />
        <CardFooter>
          <span className="text-sm text-slate-500">Showing {IncomingDeposits.length} deposits</span>
        </CardFooter>
      </Card>
    </>
  );
}

export default IncomingDeposit;
