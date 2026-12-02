export interface Transaction {
  id?: string;
  amount: number | string;
  transaction_type: string;
  type?: string;
  created: string;
  /** 'relworx' or 'cash' on deposit rows. */
  channel?: string | null;
}

export interface Saver {
  rank: string;
  name: string;
  totalSavings: string;
  profilePic?: string;
}

export interface RankInfo {
  currentUser: {
    rank: string;
    totalSavings: string;
  };
  topUsers: Saver[];
}

export interface LoanPayment {
  amount: number;
  created: string;
  total_loan: number;
  total_payback: number;
  amount_paid_back: number;
  balance: number;
}

export interface UserNote {
  id: number;
  note: string;
  status: 'read' | 'unread';
}

export interface UserDashboardData {
  total_deposit: number;
  total_withdraw: number;
  total_balance: number;
  total_loan: number;
  loan_balance: number;
  total_intrest: number;
  interest_by_year?: { year: number | null; amount: number; payouts: number }[];
  interest_payouts?: { amount: number; created: string; year: number | null }[];
  userDetails: Record<string, unknown>;
  transactions: Transaction[];
  days_left: number;
  rank: RankInfo;
  topUsers: Saver[];
  loans_paid: LoanPayment[];
  note: UserNote[];
  withdraw_window?: WithdrawWindow;
  savings?: number;
}

export type WithdrawCycle = 'april' | 'october';

export interface WithdrawWindow {
  cycle: WithdrawCycle;
  opens_at: string | null;
  closes_at: string | null;
  is_open: boolean;
  server_now: string;
}

export type WithdrawScheduleRow = {
  cycle: "april" | "october";
  opens_at: string | null;
  closes_at: string | null;
  withdrawals_enabled: boolean; // ← new
  member_count: number;
};

export interface WithdrawScheduleResponse {
  status: 'success' | 'error';
  message?: string;
  schedule?: WithdrawScheduleRow[];
  server_now?: string;
}

export interface DepositRow {
  id: number | string;
  user_id: number | string;
  first_name: string;
  last_name: string;
  phone_number: string;
  profile_picture?: string | null;
  withdraw_cycle: WithdrawCycle;
  amount: number | string;
  created: string;
  channel?: string | null;
}

export interface WithdrawalRow {
  id: number | string;
  user_id: number | string;
  first_name: string;
  last_name: string;
  phone_number: string;
  profile_picture?: string | null;
  withdraw_cycle: WithdrawCycle;
  amount: number | string;
  mm?: string | null;
  status: string;
  created: string;
}

export interface UserDashboardResponse {
  data: UserDashboardData;
}

export interface AdminUser {
  user_id: string;
  profile_picture?: string;
  first_name: string;
  last_name: string;
  created_at: string;
  gender?: string;
  email: string;
  total_deposit: number;
  total_savings: number;
  phone_number: string;
  withdraw_cycle?: WithdrawCycle;
  total_interest?: number;
  /** People in this member's group (members table). */
  members?: { id?: number | string; full_name?: string; email?: string; phone?: string }[];
}

export interface MemberLoan {
  id: number | string;
  amount: number | string;
  payback: number | string;
  duration: number | string;
  created: string;
  status: string;
  approved: string;
  paid: number | string;
  balance: number | string;
}

export interface PayoutCandidate {
  user_id: number | string;
  first_name: string;
  last_name: string;
  phone_number: string;
  profile_picture?: string | null;
  created_at: string;
  total_deposit: number | string;
  first_deposit: string | null;
  total_withdraw: number | string;
  savings: number;
  ongoing_loans: number | string;
  loan_balance: number | string;
  oldest_loan: string | null;
}

export interface LoanRequestRow {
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
}

export interface OngoingLoanRow {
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
}

export interface InvestmentRow {
  id: string;
  assets: string;
  amountout: number;
  created: number | string;
}

export interface InvestmentTransaction {
  id: string;
  type: string;
  amount: number;
  date: number | string;
}

export interface InvestDataRow {
  investment_id: string;
  original_investment: number;
  investment_balance: number;
  total_cash_out: number;
  percentage_increase: number;
  transactions: InvestmentTransaction[];
}

export interface IncomingDepositRow {
  id: number;
  first_name: string;
  last_name: string;
  phone_number: string;
  profile_picture?: string;
  path?: string;
}

export interface IncomingWithdrawRow {
  id: number;
  first_name: string;
  last_name: string;
  amount: number;
  phone_number: string;
  profile_picture?: string;
}

export interface ExpenseRow {
  id: string;
  expense: string;
  amount: string;
  description: string;
  created_at: string;
}

export interface CreditScoreDetails {
  payment_score: number;
  on_time_ratio: number;
  delay_penalty: number;
  savings_score: number;
  total_paid: number;
  total_payback: number;
  total_savings: number;
  late_payments: number;
  total_delay_days: number;
  explanation?: string;
}

export interface MemberTransaction {
  id: string | number;
  member_id: string | number;
  group_id: string | number;
  amount: number | string;
  status?: number | string;
  created: string;
}

export interface GroupMember {
  id: string | number;
  group_id: string | number;
  full_name: string;
  email: string;
  phone: string;
  created: string;
  total_deposits: number | string;
  total_withdrawals: number | string;
  total_savings_available: number | string;
  deposit_transactions: MemberTransaction[];
  withdraw_transactions: MemberTransaction[];
}

export interface AdminGroupMember extends Omit<GroupMember, 'total_deposits' | 'total_withdrawals'> {
  total_deposit: number | string;
  total_withdraw: number | string;
}

export interface AdminGroup {
  user_id?: string | number;
  group_name: string;
  member_count?: number;
  total_deposit: number | string;
  total_non_allocated: number | string;
  total_withdraw: number | string;
  total_non_allocated_withdraw?: number | string;
  members: AdminGroupMember[];
}

export interface GroupMemberProfile {
  id: string | number;
  group_id: string | number;
  full_name: string;
  email: string;
  phone: string;
  created?: string;
}

export interface MemberDashboardData {
  userDetails: Record<string, unknown> | null;
  total_balance: number | string;
  total_deposit: number | string;
  total_withdraw: number | string;
  total_loan: number | string;
  loan_balance: number | string;
  days_left: number | string;
  transactions: Transaction[];
  note: UserNote[];
  my_total_savings: number | string;
  my_total_deposit: number | string;
  my_total_withdraw: number | string;
}

export type ActivityRow = Record<string, string | number | null>;

export interface MemberActivityResponse {
  status: 'success' | 'error';
  message?: string;
  deposits?: ActivityRow[];
  withdrawals?: ActivityRow[];
  loans?: ActivityRow[];
  loan_payments?: ActivityRow[];
}

export interface GroupMembersResponse {
  status: 'success' | 'error';
  message?: string;
  members?: GroupMember[];
  total_non_allocated?: number | string;
  total_non_allocated_withdraw?: number | string;
}

/** One line of the "How these numbers are made" breakdown (server: stats_lib.php). */
export interface StatPart {
  key: string;
  label: string;
  value: number;
  how: string;
}

export interface InterestYear {
  label: string;
  from: string;
  to: string;
  complete: boolean;
  interest_earned: number;
  loan_interest: number;
  investment_income: number;
  expenses: number;
  interest_paid_to_members: number | null;
  closing_savings: number;
  rate: number;
  paid_rate: number | null;
}

export interface InterestRate {
  allTime: number;
  thisYear: number;
  lastYear: number | null;
  lastYearPaid: number | null;
  lastYearLabel: string | null;
}

export interface AdminStats {
  cycle: WithdrawCycle | null;
  asOf: string;
  year: { from: string; to: string; label: string };
  members: { total: number; savers: number; joined_year: number };
  memberSavings: number;
  interestAvailable: number;
  cashAtHand: number;
  allTime: { deposits: number; deposit_count: number; withdrawals_cash: number; withdrawal_count: number };
  interestRate: InterestRate;
  history: InterestYear[];
  parts: StatPart[];
  thisYear: { deposits: number; deposit_count: number; interest_earned: number; expenses: number };
  loans: { ongoing: number; pending: number; balance: number; principal: number };
}
