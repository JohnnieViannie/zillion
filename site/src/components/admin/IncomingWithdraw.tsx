import { useState } from 'react';
import axios from 'axios';
import { Check, ShieldCheck } from 'lucide-react';
import PersonCell from './PersonCell';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Button, Card, CardFooter, DataTable, EmptyState, Modal, type Column } from '../ui';
import { formatUGX } from '../../lib/format';

type IncomingWithdrawRow = {
  id: number;
  first_name: string;
  last_name: string;
  amount: number;
  phone_number: string;
  profile_picture?: string;
};

type IncomingWithdrawProps = {
  IncomingWithdraws: IncomingWithdrawRow[];
  loading?: boolean;
};

function IncomingWithdraw({ IncomingWithdraws, loading }: IncomingWithdrawProps) {
  const [showModal, setShowModal] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedWithdraw, setSelectedWithdraw] = useState<number | null>(null);

  const handleApproveClick = (withdrawId: number) => {
    setSelectedWithdraw(withdrawId);
    setError(null);
    setShowModal(true);
  };

  const handleConfirm = async () => {
    setProcessing(true);
    setError(null);
    try {
      const response = await axios.post('https://zillioncapital.app/server/approve_withdraw.php', { id: selectedWithdraw });
      if (response.data.success === 'yes') {
        window.location.reload();
      } else {
        setError('Failed to approve withdrawal: ' + response.data.message);
      }
    } catch (err) {
      setError('Failed to approve withdraw. Please try again. ' + err);
    } finally {
      setProcessing(false);
    }
  };

  const selected = IncomingWithdraws.find((w) => w.id === selectedWithdraw);

  const columns: Column<IncomingWithdrawRow>[] = [
    {
      key: 'name',
      header: 'Member',
      primary: true,
      render: (w) => <PersonCell firstName={w.first_name} lastName={w.last_name} picture={w.profile_picture} />,
    },
    { key: 'amount', header: 'Amount', align: 'right', render: (w) => <span className="font-semibold text-slate-900">{formatUGX(w.amount)}</span> },
    { key: 'phone', header: 'Phone number', render: (w) => w.phone_number },
    {
      key: 'action',
      header: '',
      align: 'right',
      actions: true,
      render: (w) => (
        <Button variant="success" size="sm" onClick={() => handleApproveClick(w.id)} leftIcon={<Check className="h-4 w-4" />}>
          Approve
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Incoming withdrawals" description="Withdrawal requests from members awaiting approval." />
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={IncomingWithdraws}
          rowKey={(w) => w.id}
          loading={loading}
          empty={<EmptyState title="No pending withdrawals" description="Withdrawal requests will appear here." />}
        />
        <CardFooter>
          <span className="text-sm text-slate-500">Showing {IncomingWithdraws.length} requests</span>
        </CardFooter>
      </Card>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        size="sm"
        title="Approve withdrawal?"
        icon={<ShieldCheck className="h-5 w-5" />}
        footer={
          <>
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="success" onClick={handleConfirm} loading={processing}>
              {processing ? 'Processing...' : 'Yes, approve'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Approve the withdrawal of <strong>{selected ? formatUGX(selected.amount) : ''}</strong>
          {selected ? ` for ${selected.first_name} ${selected.last_name}` : ''}?
        </p>
        {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      </Modal>
    </>
  );
}

export default IncomingWithdraw;
