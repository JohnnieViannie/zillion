import { useEffect, useState } from 'react';
import axios from 'axios';
import { Coins, Percent, Hash } from 'lucide-react';
import PayoutMembers from './PayoutMembers';
import { Alert, Button, CardLinkButton, Input, Modal, OptionCard, Stepper } from '../ui';
import { formatUGX } from '../../lib/format';
import { SERVER_URL, getStoredUser } from '../../lib/user';
import { emptyFilters, isExcluded, type ExclusionFilters, type Overrides } from '../../lib/payoutFilters';
import type { PayoutCandidate } from '../../types';

type Step = 'choose' | 'mode' | 'percentage' | 'amount' | 'members' | 'confirm';
type Kind = 'full' | 'partial';

const stepIndex: Record<Step, number> = { choose: 1, mode: 1, percentage: 1, amount: 1, members: 2, confirm: 3 };

function PayoutModal({
  show,
  amount,
  onClose,
  onSubmit,
  isProcessing,
  error,
}: {
  show: boolean;
  amount: number;
  onClose: () => void;
  onSubmit: (kind: Kind, value: number, password: string, excludedIds: string[]) => void;
  isProcessing: boolean;
  error: string;
}) {
  const [step, setStep] = useState<Step>('choose');
  const [kind, setKind] = useState<Kind>('full');
  const [partialAmount, setPartialAmount] = useState<number | undefined>(undefined);
  const [password, setPassword] = useState<string>('');
  const [percentage, setPercentage] = useState<number | undefined>(undefined);
  const [localError, setLocalError] = useState('');

  const [members, setMembers] = useState<PayoutCandidate[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [filters, setFilters] = useState<ExclusionFilters>(emptyFilters);
  const [overrides, setOverrides] = useState<Overrides>({});

  useEffect(() => {
    if (!show) return;
    setMembersLoading(true);
    setMembersError('');
    axios
      .get(`${SERVER_URL}/payout_candidates.php`)
      .then(({ data }) => {
        if (data.status === 'success') setMembers(data.members ?? []);
        else setMembersError(data.message || 'Could not load members.');
      })
      .catch(() => setMembersError('Network error. Could not load members.'))
      .finally(() => setMembersLoading(false));
  }, [show]);

  const close = () => {
    setStep('choose');
    setKind('full');
    setPartialAmount(undefined);
    setPassword('');
    setPercentage(undefined);
    setLocalError('');
    setFilters(emptyFilters);
    setOverrides({});
    onClose();
  };

  const payoutValue = kind === 'full' ? amount : partialAmount ?? 0;
  const excludedIds = members.filter((m) => isExcluded(m, filters, overrides)).map((m) => String(m.user_id));
  const includedCount = members.length - excludedIds.length;

  const handlePartialContinue = () => {
    if (partialAmount !== undefined && partialAmount > amount) {
      setLocalError('The amount entered cannot exceed the available interest.');
    } else {
      setLocalError('');
      setKind('partial');
      setStep('members');
    }
  };

  const handlePercentageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputPercentage = Number(e.target.value);
    setPercentage(inputPercentage);
    setPartialAmount(Math.floor((inputPercentage / 100) * amount));
  };

  const partialInvalid = isProcessing || partialAmount === undefined || partialAmount <= 0;

  const footer = () => {
    switch (step) {
      case 'choose':
        return (
          <>
            <Button variant="outline" onClick={() => setStep('mode')} disabled={isProcessing}>
              Pay a portion
            </Button>
            <Button
              onClick={() => {
                setKind('full');
                setStep('members');
              }}
              disabled={isProcessing}
            >
              Pay all {formatUGX(amount)}
            </Button>
          </>
        );
      case 'mode':
        return (
          <Button variant="outline" onClick={() => setStep('choose')}>
            Back
          </Button>
        );
      case 'percentage':
      case 'amount':
        return (
          <>
            <Button variant="outline" onClick={() => setStep('mode')} disabled={isProcessing}>
              Back
            </Button>
            <Button onClick={handlePartialContinue} disabled={partialInvalid}>
              Continue
            </Button>
          </>
        );
      case 'members':
        return (
          <>
            <Button variant="outline" onClick={() => setStep(kind === 'full' ? 'choose' : 'mode')}>
              Back
            </Button>
            <Button onClick={() => setStep('confirm')} disabled={membersLoading || includedCount === 0}>
              Continue with {includedCount} {includedCount === 1 ? 'member' : 'members'}
            </Button>
          </>
        );
      case 'confirm':
        return (
          <>
            <Button variant="outline" onClick={() => setStep('members')} disabled={isProcessing}>
              Back
            </Button>
            <Button onClick={() => onSubmit(kind, payoutValue, password, excludedIds)} loading={isProcessing} disabled={!password}>
              {isProcessing ? 'Processing...' : 'Confirm payout'}
            </Button>
          </>
        );
    }
  };

  return (
    <Modal
      open={show}
      onClose={close}
      size={step === 'members' ? 'lg' : 'md'}
      title="Pay out interest"
      description={`Available interest: ${formatUGX(amount)}`}
      icon={<Coins className="h-5 w-5" />}
      footer={footer()}
    >
      <Stepper steps={['Amount', 'Who gets it', 'Confirm']} current={stepIndex[step]} />
      <div className="space-y-4">
        {step === 'choose' && (
          <p className="text-sm text-slate-600">
            Do you want to pay out all <strong>{formatUGX(amount)}</strong> of interest, or only a portion?
          </p>
        )}
        {step === 'mode' && (
          <div className="space-y-3" role="radiogroup">
            <OptionCard
              selected={false}
              onSelect={() => {
                setPartialAmount(0);
                setStep('percentage');
              }}
              icon={<Percent className="h-5 w-5" />}
              title="Pay by percentage"
              description="Enter a percentage of the available interest"
            />
            <OptionCard
              selected={false}
              onSelect={() => {
                setPartialAmount(0);
                setStep('amount');
              }}
              icon={<Hash className="h-5 w-5" />}
              title="Pay by amount"
              description="Enter an exact amount to pay out"
            />
          </div>
        )}
        {step === 'percentage' && (
          <>
            <Input
              label="Percentage of interest"
              type="number"
              min={0}
              max={100}
              value={percentage ?? ''}
              onChange={handlePercentageChange}
              placeholder="e.g. 50"
              autoFocus
            />
            <p className="text-sm text-slate-600">
              Equivalent amount: <strong>{formatUGX(partialAmount)}</strong>
            </p>
          </>
        )}
        {step === 'amount' && (
          <Input
            label={`Amount (max ${formatUGX(amount)})`}
            type="number"
            prefix="UGX"
            min={0}
            max={amount}
            value={partialAmount || ''}
            onChange={(e) => setPartialAmount(Number(e.target.value))}
            placeholder="0"
            autoFocus
          />
        )}
        {step === 'members' && (
          <PayoutMembers
            members={members}
            loading={membersLoading}
            error={membersError}
            filters={filters}
            onFiltersChange={setFilters}
            overrides={overrides}
            onOverridesChange={setOverrides}
            amount={payoutValue}
          />
        )}
        {step === 'confirm' && (
          <>
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
              {[
                ['Payout', `${formatUGX(payoutValue)}${kind === 'full' ? ' (all available)' : ''}`],
                ['Members getting interest', String(includedCount)],
                ['Members excluded', String(excludedIds.length)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password to confirm"
              autoFocus
            />
          </>
        )}
        {(localError || error) && <Alert tone="error">{localError || error}</Alert>}
      </div>
    </Modal>
  );
}

function Payout({ totalInterest }: { totalInterest: number }) {
  const [showModal, setShowModal] = useState(false);
  const [amount, setAmount] = useState<number>(0);
  const [error, setError] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    setAmount(Math.floor(totalInterest));
  }, [totalInterest]);

  const handleSubmit = (kind: Kind, value: number, password: string, excludedIds: string[]) => {
    setError('');
    setIsProcessing(true);
    const email = getStoredUser().email ?? '';
    const request =
      kind === 'full'
        ? axios.post(`${SERVER_URL}/fullIntrestPay.php`, { amount, password, email, excluded_ids: excludedIds })
        : axios.post(`${SERVER_URL}/partIntrestPay.php`, { partialAmount: value, password, email, excluded_ids: excludedIds });

    request
      .then((response) => {
        if (response.data.status === 'success') {
          setShowModal(false);
          window.location.reload();
        } else {
          setError(response.data.message || 'Failed to process payment.');
        }
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to process payment. Please check your password and try again.');
      })
      .finally(() => setIsProcessing(false));
  };

  return (
    <>
      <CardLinkButton onClick={() => setShowModal(true)}>Pay out interest</CardLinkButton>
      <PayoutModal
        show={showModal}
        amount={amount}
        onClose={() => setShowModal(false)}
        onSubmit={handleSubmit}
        isProcessing={isProcessing}
        error={error}
      />
    </>
  );
}

export default Payout;
