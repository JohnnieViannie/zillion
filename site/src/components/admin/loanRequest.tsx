import { useState } from 'react';
import axios from 'axios';
import { Check, Gauge, X, ShieldCheck, ShieldX } from 'lucide-react';
import PersonCell from './PersonCell';
import { PageHeader } from '../layout/DashboardLayout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardFooter,
  DataTable,
  EmptyState,
  Modal,
  PaymentResultModal,
  ScoreRing,
  Skeleton,
  Textarea,
  scoreLabel,
  type Column,
  type PaymentResult,
} from '../ui';
import { formatNumber, formatUGX } from '../../lib/format';
import { payoutFailure, payoutResult } from '../../lib/relworx';
import type { CreditScoreDetails } from '../../types';

type LoanRequestRow = {
  id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  loan_amount: number;
  duration: number;
  payback: number;
  total_savings: number;
  phone_number: string;
  profile_picture?: string;
};

type LoanRequestProps = {
  loanRequests: LoanRequestRow[];
  loading?: boolean;
};

const ugx = (n: number) => `UGX ${formatNumber(n)}`;

function LoanRequest({ loanRequests, loading }: LoanRequestProps) {
  const [showModal, setShowModal] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState<boolean>(false);
  const [isCreditScoreModalOpen, setIsCreditScoreModalOpen] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedLoan, setSelectedLoan] = useState<LoanRequestRow | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [creditScore, setCreditScore] = useState<number | null>(null);
  const [creditScoreDetails, setCreditScoreDetails] = useState<CreditScoreDetails | null>(null);
  const [creditScoreError, setCreditScoreError] = useState<string | null>(null);
  const [payResult, setPayResult] = useState<PaymentResult | null>(null);

  const handleAcceptClick = (loan: LoanRequestRow) => {
    setSelectedLoan(loan);
    setFormError(null);
    setShowModal(true);
  };

  const handleConfirmClick = async () => {
    if (selectedLoan) {
      setIsLoading(true);
      const name = `${selectedLoan.first_name ?? ''} ${selectedLoan.last_name ?? ''}`.trim() || 'the member';
      const value = formatUGX(selectedLoan.loan_amount);
      const details: [string, string][] = [['Member', name], ['Amount', value], ['Sent to', selectedLoan.phone_number]];
      setPayResult({ state: 'waiting', title: 'Sending loan through Relworx…', message: `Sending ${value} to ${name} (${selectedLoan.phone_number}).` });
      try {
        const response = await axios.post(
          'https://zillioncapital.app/server/accept_loan.php',
          {
            loanId: selectedLoan.id,
            status: 'ongoing',
            updatedDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
          },
          { timeout: 90000 },
        );
        const result = payoutResult(response.data, {
          okTitle: 'Loan sent',
          okMessage: `${value} was sent to ${name} and the loan is now ongoing.`,
          failTitle: 'Loan not sent',
          details,
        });
        setPayResult(result);
        if (result.state === 'success') setShowModal(false);
        else setFormError(result.message);
      } catch (error) {
        console.error('[LoanRequest] Error updating loan status:', error);
        const result = payoutFailure(error, 'Loan not sent', details);
        setPayResult(result);
        setFormError(result.message);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const openRejectModal = (loan: LoanRequestRow) => {
    setSelectedLoan(loan);
    setIsRejectModalOpen(true);
    setCurrentStep(0);
  };

  const closeRejectModal = () => {
    setIsRejectModalOpen(false);
    setRejectionReason('');
    setFormError(null);
    setCurrentStep(0);
  };

  const handleRejectSubmit = async () => {
    if (!selectedLoan) return;
    if (!rejectionReason) {
      setFormError('Please provide a reason for rejecting the loan.');
      return;
    }
    try {
      setIsLoading(true);
      const response = await axios.post('https://zillioncapital.app/server/rejectLoan.php', {
        reason: rejectionReason,
        loanId: selectedLoan.id,
      });
      if (response.data.status === 'success') {
        closeRejectModal();
        window.location.reload();
      } else {
        setFormError(response.data.message || 'Failed to reject the loan. Please try again.');
      }
    } catch (error) {
      setFormError('Network error. Please try again.');
      console.error('[LoanRequest] Error rejecting loan:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const openCreditScoreModal = async (loan: LoanRequestRow) => {
    setSelectedLoan(loan);
    setIsCreditScoreModalOpen(true);
    setIsLoading(true);
    setCreditScoreError(null);
    try {
      const response = await axios.post('https://zillioncapital.app/server/credit_score.php', { id: loan.user_id });
      if (response.data.status === 'success') {
        setCreditScore(response.data.credit_score);
        setCreditScoreDetails(response.data.details);
      } else {
        setCreditScoreError(response.data.message || 'Failed to fetch credit score.');
      }
    } catch (error) {
      setCreditScoreError('Network error. Please try again.');
      console.error('[LoanRequest] Credit score fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const closeCreditScoreModal = () => {
    setIsCreditScoreModalOpen(false);
    setCreditScore(null);
    setCreditScoreDetails(null);
    setCreditScoreError(null);
  };

  const columns: Column<LoanRequestRow>[] = [
    {
      key: 'name',
      header: 'Member',
      primary: true,
      render: (l) => <PersonCell firstName={l.first_name} lastName={l.last_name} picture={l.profile_picture} subtitle={l.phone_number} />,
    },
    { key: 'amount', header: 'Requested', align: 'right', render: (l) => <span className="font-semibold text-slate-900">{ugx(l.loan_amount)}</span> },
    { key: 'duration', header: 'Duration', render: (l) => <Badge tone="brand">{l.duration} days</Badge> },
    { key: 'payback', header: 'Payback', align: 'right', render: (l) => ugx(l.payback) },
    { key: 'savings', header: 'Savings', align: 'right', render: (l) => ugx(l.total_savings) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      actions: true,
      render: (l) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => openCreditScoreModal(l)} leftIcon={<Gauge className="h-4 w-4" />}>
            Score
          </Button>
          <Button variant="outline" size="sm" onClick={() => openRejectModal(l)} leftIcon={<X className="h-4 w-4 text-rose-500" />}>
            Reject
          </Button>
          <Button variant="success" size="sm" onClick={() => handleAcceptClick(l)} leftIcon={<Check className="h-4 w-4" />}>
            Approve
          </Button>
        </div>
      ),
    },
  ];

  const selectedName = selectedLoan ? `${selectedLoan.first_name} ${selectedLoan.last_name}` : '';

  return (
    <>
      <PageHeader title="Loan requests" description="Review pending applications, check credit scores and approve or reject." />
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={loanRequests}
          rowKey={(l) => l.id}
          loading={loading}
          empty={<EmptyState title="No pending requests" description="New loan applications will appear here." />}
        />
        <CardFooter>
          <span className="text-sm text-slate-500">Showing {loanRequests.length} requests</span>
        </CardFooter>
      </Card>

      <Modal
        open={showModal && !!selectedLoan}
        onClose={() => setShowModal(false)}
        size="sm"
        title="Approve loan?"
        icon={<ShieldCheck className="h-5 w-5" />}
        footer={
          <>
            <Button variant="outline" onClick={() => setShowModal(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button variant="success" onClick={handleConfirmClick} loading={isLoading}>
              {isLoading ? 'Approving...' : 'Yes, approve'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Authorize a loan of <strong>{selectedLoan && ugx(selectedLoan.loan_amount)}</strong> for <strong>{selectedName}</strong>?
        </p>
        {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
      </Modal>

      <Modal
        open={isRejectModalOpen && !!selectedLoan}
        onClose={closeRejectModal}
        title="Reject loan request"
        description={selectedLoan ? `${ugx(selectedLoan.loan_amount)} requested by ${selectedName}` : undefined}
        icon={<ShieldX className="h-5 w-5" />}
        footer={
          currentStep === 0 ? (
            <>
              <Button variant="outline" onClick={closeRejectModal}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => setCurrentStep(1)}>
                Yes, proceed
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setCurrentStep(0)}>
                Back
              </Button>
              <Button variant="danger" onClick={handleRejectSubmit} loading={isLoading}>
                {isLoading ? 'Processing...' : 'Submit rejection'}
              </Button>
            </>
          )
        }
      >
        {currentStep === 0 ? (
          <p className="text-sm text-slate-600">Do you really want to reject this loan request?</p>
        ) : (
          <div className="space-y-4">
            <Textarea
              label="Reason for rejection"
              hint="The member will see this reason."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter reason here"
              autoFocus
            />
            {formError && <Alert tone="error">{formError}</Alert>}
          </div>
        )}
      </Modal>

      <Modal
        open={isCreditScoreModalOpen && !!selectedLoan}
        onClose={closeCreditScoreModal}
        title="Credit score"
        description={selectedName}
        icon={<Gauge className="h-5 w-5" />}
        footer={
          <Button variant="outline" onClick={closeCreditScoreModal}>
            Close
          </Button>
        }
      >
        {isLoading ? (
          <div className="flex flex-col items-center gap-4 py-6">
            <Skeleton className="h-32 w-32 rounded-full" />
            <Skeleton className="h-4 w-48" />
          </div>
        ) : creditScore !== null && creditScoreDetails ? (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-brand-50 px-4 py-6">
              <ScoreRing value={creditScore} size={132} label="out of 100" />
              <Badge tone={creditScore >= 70 ? 'accent' : creditScore >= 50 ? 'amber' : 'rose'} dot>
                {scoreLabel(creditScore)}
              </Badge>
            </div>
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
              <div className="px-4 py-3">
                <dt className="font-semibold text-slate-900">Total savings · 30%</dt>
                <dd className="mt-0.5 text-slate-600">
                  {ugx(creditScoreDetails.total_savings)} (contribution {(creditScoreDetails.savings_score * 100).toFixed(2)}%). Higher
                  savings up to UGX 1M improve the score.
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="font-semibold text-slate-900">Payment history · 50%</dt>
                <dd className="mt-0.5 text-slate-600">
                  Paid {ugx(creditScoreDetails.total_paid)} of {ugx(creditScoreDetails.total_payback)} (contribution{' '}
                  {(creditScoreDetails.payment_score * 100).toFixed(2)}%).
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="font-semibold text-slate-900">Timely payments · 20%</dt>
                <dd className="mt-0.5 text-slate-600">
                  {creditScoreDetails.on_time_ratio === 1 && creditScoreDetails.total_paid === 0
                    ? 'No payments recorded yet.'
                    : `${(creditScoreDetails.on_time_ratio * 100).toFixed(2)}% of payments were on time.`}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="font-semibold text-slate-900">Late payment penalty · -20%</dt>
                <dd className="mt-0.5 text-slate-600">
                  {creditScoreDetails.late_payments === 0
                    ? 'No late payments (penalty: 0%).'
                    : `${creditScoreDetails.late_payments} late payment(s) totalling ${creditScoreDetails.total_delay_days} days overdue (penalty: ${(
                        creditScoreDetails.delay_penalty * 100
                      ).toFixed(2)}%).`}
                </dd>
              </div>
            </dl>
            {creditScore < 50 && (
              <Alert tone="warning">This score is low. The member can improve it by increasing savings and paying loans on time.</Alert>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Alert tone="error">{creditScoreError || 'Unable to fetch credit score.'}</Alert>
            {selectedLoan && (
              <Button variant="outline" onClick={() => openCreditScoreModal(selectedLoan)}>
                Retry
              </Button>
            )}
          </div>
        )}
      </Modal>
      <PaymentResultModal
        result={payResult}
        onClose={() => {
          const done = payResult?.state === 'success';
          setPayResult(null);
          if (done) window.location.reload();
        }}
      />
    </>
  );
}

export default LoanRequest;
