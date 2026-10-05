import { useState } from 'react';
import { Receipt } from 'lucide-react';
import { Button, CardLinkButton, DataTable, EmptyState, Modal, type Column } from '../ui';
import { formatDateTime, formatNumber } from '../../lib/format';
import type { ExpenseRow } from '../../types';

const columns: Column<ExpenseRow>[] = [
  { key: 'expense', header: 'Expense', primary: true, render: (e) => <span className="font-medium text-slate-900">{e.expense}</span> },
  { key: 'amount', header: 'Amount', align: 'right', render: (e) => <span className="font-semibold tabular-nums">UGX {formatNumber(e.amount)}</span> },
  { key: 'description', header: 'Description', render: (e) => <span className="text-slate-500">{e.description || '—'}</span> },
  { key: 'date', header: 'Date', render: (e) => formatDateTime(e.created_at) },
];

function Expense({ expensez }: { expensez: ExpenseRow[] }) {
  const [showModal, setShowModal] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);
  const currentYear = new Date().getFullYear();

  return (
    <>
      <CardLinkButton onClick={() => setShowModal(true)}>View expenses</CardLinkButton>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={`Expenses for ${currentYear}`}
        description={`${expensez.length} recorded expense${expensez.length === 1 ? '' : 's'}`}
        icon={<Receipt className="h-5 w-5" />}
        size="xl"
        footer={
          visibleCount < expensez.length ? (
            <Button variant="outline" onClick={() => setVisibleCount((c) => c + 10)}>
              Show more
            </Button>
          ) : undefined
        }
      >
        <div className="-mx-5 -my-5 sm:-mx-6">
          <DataTable
            columns={columns}
            rows={expensez.slice(0, visibleCount)}
            rowKey={(e) => e.id}
            empty={<EmptyState title="No expenses yet" description="Expenses recorded this year will appear here." />}
          />
        </div>
      </Modal>
    </>
  );
}

export default Expense;
