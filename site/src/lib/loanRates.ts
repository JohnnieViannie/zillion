export const LOAN_PERIODS = [30, 60, 90, 180] as const;

const STANDARD_RATES: Record<number, number> = { 30: 0.04, 60: 0.07, 90: 0.1, 180: 0.15 };
const REDUCED_RATES: Record<number, number> = { 30: 0.03, 60: 0.05, 90: 0.08, 180: 0.12 };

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

/** 30 -> "1 month", 60 -> "2 months"; other lengths fall back to days. */
export const periodLabel = (days: number) => {
  if (days > 0 && days % 30 === 0) {
    const m = days / 30;
    return `${m} month${m > 1 ? 's' : ''}`;
  }
  return `${days} day${days === 1 ? '' : 's'}`;
};
