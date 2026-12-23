import api from '../lib/axios';

/** Decimal fields arrive as strings ("12800.00"). */
export type Decimal = string | number;

export interface GodownStock {
  godown_id?: number;
  godown_name: string;
  capacity_kg?: Decimal | null;
  available_kg: Decimal;
  available_bags: number;
}

/** GET /dashboard/overview - any role. Financial fields are null for roles that may not see them. */
export interface OverviewDashboard {
  target_date: string;
  role: string;
  visibility_scope: 'FULL' | 'FINANCE' | 'OPERATIONAL' | 'HR' | string;
  total_paddy_received_kg: Decimal | null;
  today_paddy_received_kg: Decimal | null;
  paddy_currently_available_kg: Decimal | null;
  paddy_currently_available_bags: number | null;
  godown_wise_stock: GodownStock[] | null;
  total_quality_deductions_bata_kg: Decimal | null;
  avg_moisture_percent: Decimal | null;
  milling_input_quantity_kg: Decimal | null;
  head_rice_production_kg: Decimal | null;
  avg_head_rice_recovery_percent: Decimal | null;
  broken_rice_production_kg: Decimal | null;
  husk_production_kg: Decimal | null;
  bran_production_kg: Decimal | null;
  dust_production_kg: Decimal | null;
  finished_rice_stock_kg: Decimal | null;
  finished_rice_stock_bags: number | null;
  total_sales_orders_count: number | null;
  total_dispatches_count: number | null;
  total_dispatched_kg: Decimal | null;
  total_sales_amount: Decimal | null;
  farmer_payable_amount: Decimal | null;
  outstanding_payables: Decimal | null;
  outstanding_receivables: Decimal | null;
  overdue_receivables: Decimal | null;
  total_bank_balance: Decimal | null;
  petty_cash_balance: Decimal | null;
  cash_and_bank_position: Decimal | null;
  total_active_staff: number | null;
  on_duty_staff_count: number | null;
}

/** GET /accounts/dashboard - accounts, admin, owner. */
export interface AccountsDashboard {
  target_date?: string;
  total_pending_payables_amount: Decimal;
  pending_payables_bills_count: number;
  today_payouts_amount: Decimal;
  pending_rate_entry_inward_count: number;
  total_receivables_amount: Decimal;
  overdue_receivables_amount: Decimal;
  overdue_invoices_count: number;
  today_receipts_amount: Decimal;
  total_bank_balance: Decimal;
  petty_cash_balance: Decimal;
  unreconciled_transactions_count: number;
  bank_accounts: Record<string, unknown>[];
  today_expenses_amount: Decimal;
  today_counter_sales_amount: Decimal;
}

/** The server defaults to today when target_date is omitted. */
export const dateParams = (date?: string) => (date ? { target_date: date } : undefined);

async function get<T>(url: string, date?: string): Promise<T> {
  return (await api.get<T>(url, { params: dateParams(date) })).data;
}

export const dashboardService = {
  getOverview: (date?: string) => get<OverviewDashboard>('/dashboard/overview', date),
  getAccounts: (date?: string) => get<AccountsDashboard>('/accounts/dashboard', date),
  // The response shape is not documented, so it is rendered generically.
  getChecker: (date?: string) => get<Record<string, unknown>>('/staff/checker/dashboard', date),
};
