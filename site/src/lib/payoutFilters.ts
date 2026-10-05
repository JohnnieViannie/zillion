import { formatUGX, toNumber } from './format';
import type { PayoutCandidate } from '../types';

export interface ExclusionFilters {
  unpaidLoan: boolean;
  minLoanBalance: string;
  lowDeposits: boolean;
  depositsBelow: string;
  newDepositors: boolean;
  firstDepositAfter: string;
}

export const emptyFilters: ExclusionFilters = {
  unpaidLoan: false,
  minLoanBalance: '',
  lowDeposits: false,
  depositsBelow: '',
  newDepositors: false,
  firstDepositAfter: '',
};

/** Manual choices made in the list win over the filters. */
export type Overrides = Record<string, 'include' | 'exclude'>;

export function filterReasons(m: PayoutCandidate, f: ExclusionFilters): string[] {
  const reasons: string[] = [];
  const balance = toNumber(m.loan_balance);
  if (f.unpaidLoan && toNumber(m.ongoing_loans) > 0 && balance > 0 && balance >= toNumber(f.minLoanBalance)) {
    reasons.push(`Unpaid loan ${formatUGX(balance)}`);
  }
  if (f.lowDeposits && f.depositsBelow !== '' && toNumber(m.total_deposit) < toNumber(f.depositsBelow)) {
    reasons.push('Low deposits');
  }
  if (f.newDepositors && f.firstDepositAfter && m.first_deposit && m.first_deposit >= f.firstDepositAfter) {
    reasons.push(`New since ${m.first_deposit}`);
  }
  return reasons;
}

export function isExcluded(m: PayoutCandidate, f: ExclusionFilters, overrides: Overrides): boolean {
  const o = overrides[String(m.user_id)];
  if (o) return o === 'exclude';
  return filterReasons(m, f).length > 0;
}
