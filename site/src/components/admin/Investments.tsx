import { useState, useEffect } from 'react';
import axios from 'axios';
import { Banknote, Briefcase, Info, Plus, TrendingUp, Wallet } from 'lucide-react';
import { PageHeader } from '../layout/DashboardLayout';
import { Alert, Badge, Button, Card, CardFooter, DataTable, EmptyState, Input, Modal, Stepper, type Column } from '../ui';
import { formatDate, formatUGX } from '../../lib/format';
import { getStoredUser } from '../../lib/user';
import type { InvestDataRow as InvestData, InvestmentRow as Investment, InvestmentTransaction as Transaction } from '../../types';

type InvestmentsProps = {
  Investment: Investment[];
  InvestData: InvestData[];
  loading?: boolean;
};

function Investments({ Investment, InvestData, loading }: InvestmentsProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentInvestment, setCurrentInvestment] = useState<Investment | null>(null);
  const [investmentValue, setInvestmentValue] = useState('');
  const [Rate, setRate] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [email, setUserEmail] = useState('');
  const [isPartlyCashOut, setIsPartlyCashOut] = useState(true);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isInterestModalOpen, setIsInterestModalOpen] = useState(false);
  const [interestAmount, setInterestAmount] = useState<number | string>('');
  const [currentInvestmentData, setCurrentInvestmentData] = useState<InvestData | null>(null);

  useEffect(() => {
    setUserEmail(getStoredUser().email ?? '');
  }, []);

  const openModal = (investment: Investment, isPartly: boolean) => {
    setCurrentInvestment(investment);
    setIsPartlyCashOut(isPartly);
    setIsModalOpen(true);
    setStep(1);
    setError('');
    setSuccessMessage('');
  };

  const openDetailModal = (investment: Investment) => {
    const foundData = InvestData.find((data) => data.investment_id === investment.id);
    if (foundData) {
      setCurrentInvestment(investment);
      setCurrentInvestmentData(foundData);
      setTransactions(foundData.transactions);
      setIsDetailModalOpen(true);
    } else {
      console.error('Investment data not found for the selected investment.');
    }
  };

  const openInterestModal = (investment: Investment) => {
    setCurrentInvestment(investment);
    setIsInterestModalOpen(true);
    setInterestAmount('');
    setPassword('');
    setError('');
  };

  const closeInterestModal = () => {
    setIsInterestModalOpen(false);
    setInterestAmount('');
  };

  const addInterest = async () => {
    if (!interestAmount || isNaN(Number(interestAmount))) {
      setError('Please enter a valid interest amount.');
      return;
    }
    setIsProcessing(true);
    try {
      const requestData = {
        investmentId: currentInvestment?.id,
        email,
        amount: interestAmount,
        password,
        rate: 100,
      };
      const response = await axios.post('https://zillioncapital.app/server/addIntrest.php', requestData);
      if (response.data.status === 'success') {
        setSuccessMessage('Interest added successfully!');
        closeInterestModal();
        window.location.reload();
      } else {
        setError(response.data.message || 'Failed to add interest.');
      }
    } catch (err) {
      console.error('Error:', err);
      if (axios.isAxiosError(err) && err.code === 'ERR_NETWORK') {
        setError('Network error: Please check your internet connection or try again later.');
      } else {
        setError('There was an error processing your request.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setInvestmentValue('');
    setPassword('');
    setError('');
    setIsProcessing(false);
  };

  const closeDetailModal = () => {
    setIsDetailModalOpen(false);
    setTransactions([]);
  };

  const handleNextStep = () => {
    if (step === 1 && (!investmentValue || isNaN(Number(investmentValue)))) {
      setError('Please enter a valid investment value.');
      return;
    }
    setError('');
    setStep(2);
  };

  const handlePreviousStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleCashOut = async () => {
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setIsProcessing(true);
    const url = isPartlyCashOut ? 'https://zillioncapital.app/server/cashpart.php' : 'https://zillioncapital.app/server/cashout.php';
    try {
      const response = await axios.post(url, {
        investmentId: currentInvestment?.id,
        amount: investmentValue,
        password,
        email,
        rate: Rate,
      });
      if (response.data.status === 'success') {
        setSuccessMessage(isPartlyCashOut ? 'Partly cash out successful!' : 'Cash out successful!');
        closeModal();
        window.location.reload();
      } else {
        setError(response.data.message || 'Cash out failed. Please try again.');
      }
    } catch (err) {
      console.error(err);
      setError('There was an error processing your request.');
    }
    setIsProcessing(false);
  };

  const columns: Column<Investment>[] = [
    {
      key: 'asset',
      header: 'Asset',
      primary: true,
      render: (i) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Briefcase className="h-4 w-4" />
          </span>
          <span className="font-medium text-slate-900">{i.assets}</span>
        </div>
      ),
    },
    { key: 'amount', header: 'Amount invested', align: 'right', render: (i) => <span className="font-semibold text-slate-900">{formatUGX(i.amountout)}</span> },
    { key: 'created', header: 'Created', render: (i) => <span className="text-slate-500">{i.created}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      actions: true,
      render: (i) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => openDetailModal(i)} leftIcon={<Info className="h-4 w-4" />}>
            Details
          </Button>
          <Button variant="outline" size="sm" onClick={() => openInterestModal(i)} leftIcon={<Plus className="h-4 w-4" />}>
            Interest
          </Button>
          <Button variant="outline" size="sm" onClick={() => openModal(i, true)}>
            Partial cash out
          </Button>
          <Button variant="secondary" size="sm" onClick={() => openModal(i, false)}>
            Cash out all
          </Button>
        </div>
      ),
    },
  ];

  const txColumns: Column<Transaction>[] = [
    { key: 'type', header: 'Type', primary: true, render: (t) => <Badge tone={/out/i.test(t.type) ? 'slate' : 'accent'}>{t.type}</Badge> },
    { key: 'amount', header: 'Amount', align: 'right', render: (t) => formatUGX(t.amount) },
    { key: 'date', header: 'Date', render: (t) => formatDate(t.date) },
  ];

  return (
    <>
      <PageHeader title="Investments" description="Track company investments, add interest and cash out returns." />
      <Card className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={Investment}
          rowKey={(i) => i.id}
          loading={loading}
          empty={<EmptyState icon={<Briefcase className="h-6 w-6" />} title="No investments yet" description="New investments created from the overview will appear here." />}
        />
        <CardFooter>
          <span className="text-sm text-slate-500">Showing {Investment.length} investments</span>
        </CardFooter>
      </Card>

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title={isPartlyCashOut ? 'Partial cash out' : 'Cash out all'}
        description={currentInvestment?.assets}
        icon={<Banknote className="h-5 w-5" />}
        footer={
          step === 1 ? (
            <>
              <Button variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button onClick={handleNextStep}>Continue</Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handlePreviousStep}>
                Back
              </Button>
              <Button onClick={handleCashOut} loading={isProcessing}>
                {isProcessing ? 'Processing...' : 'Cash out'}
              </Button>
            </>
          )
        }
      >
        <Stepper steps={['Amount', 'Confirm']} current={step} />
        <div className="space-y-4">
          {step === 1 && (
            <>
              <Input
                label={isPartlyCashOut ? 'Partial amount to cash out' : 'Full amount of the investment'}
                type="number"
                prefix="UGX"
                value={investmentValue}
                onChange={(e) => setInvestmentValue(e.target.value)}
                placeholder="0"
                autoFocus
              />
              <Input label="Interest rate (%)" type="number" value={Rate} onChange={(e) => setRate(e.target.value)} placeholder="e.g. 10" />
            </>
          )}
          {step === 2 && (
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Confirm with your password"
              autoFocus
            />
          )}
          {error && <Alert tone="error">{error}</Alert>}
          {successMessage && <Alert tone="success">{successMessage}</Alert>}
        </div>
      </Modal>

      <Modal
        open={isDetailModalOpen && !!currentInvestmentData}
        onClose={closeDetailModal}
        title={currentInvestment?.assets ?? 'Investment details'}
        description="Performance and transaction history"
        icon={<TrendingUp className="h-5 w-5" />}
        size="lg"
      >
        {currentInvestmentData && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Original', value: formatUGX(currentInvestmentData.original_investment), icon: <Wallet className="h-4 w-4" /> },
                { label: 'Balance', value: formatUGX(currentInvestmentData.investment_balance), icon: <Briefcase className="h-4 w-4" /> },
                { label: 'Cashed out', value: formatUGX(currentInvestmentData.total_cash_out), icon: <Banknote className="h-4 w-4" /> },
                { label: 'Growth', value: `${currentInvestmentData.percentage_increase}%`, icon: <TrendingUp className="h-4 w-4" /> },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    {s.icon}
                    {s.label}
                  </div>
                  <p className="mt-1 truncate font-display text-sm font-bold text-slate-900">{s.value}</p>
                </div>
              ))}
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <DataTable
                columns={txColumns}
                rows={transactions}
                rowKey={(t) => t.id}
                empty={<EmptyState title="No transactions" description="This investment has no transactions yet." />}
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={isInterestModalOpen}
        onClose={closeInterestModal}
        title="Add interest"
        description={currentInvestment?.assets}
        icon={<Plus className="h-5 w-5" />}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={closeInterestModal}>
              Cancel
            </Button>
            <Button onClick={addInterest} loading={isProcessing}>
              {isProcessing ? 'Processing...' : 'Add interest'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Interest amount"
            type="number"
            prefix="UGX"
            value={interestAmount}
            onChange={(e) => setInterestAmount(e.target.value)}
            placeholder="0"
            autoFocus
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Confirm with your password"
          />
          {error && <Alert tone="error">{error}</Alert>}
        </div>
      </Modal>
    </>
  );
}

export default Investments;
