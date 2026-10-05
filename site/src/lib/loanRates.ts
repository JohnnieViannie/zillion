export const LOAN_PERIODS = [30, 90, 180] as const;

const STANDARD_RATES: Record<number, number> = { 30: 0.04, 90: 0.1, 180: 0.15 };
const REDUCED_RATES: Record<number, number> = { 30: 0.03, 90: 0.08, 180: 0.12 };

/** Must stay in sync with server/loan_rates.php, which is the source of truth for the stored payback. */
export const isReducedRate = (amount: number | undefined, savings: number) =>
  amount !== undefined && amount > 0 && savings > 0 && amount <= savings;

export const standardRate = (period: number) => STANDARD_RATES[period] ?? STANDARD_RATES[30];
export const reducedRate = (period: number) => REDUCED_RATES[period] ?? REDUCED_RATES[30];

export function getLoanRate(period: number, amount: number | undefined, savings: number): number {
  return isReducedRate(amount, savings) ? reducedRate(period) : standardRate(period);
}

export function getLoanPayback(period: number, amount: number | undefined, savings: number): number {
  if (amount === undefined || amount <= 0) return 0;
  return Math.round(amount * (1 + getLoanRate(period, amount, savings)));
}

export const formatRate = (rate: number) => `${Math.round(rate * 1000) / 10}%`;
