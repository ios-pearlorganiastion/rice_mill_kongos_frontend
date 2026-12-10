import api from '../lib/axios';

/**
 * Accounts & Finance API (Module 8) - 33 endpoints
 * Source: "Kongos Rice Mill CRM - Accounts & Finance" Postman collection + Frontend Guide.
 * Allowed roles: accounts, admin, owner.
 *
 * Response shapes are read defensively (array, or { items | entries | data: [] }) because the
 * list endpoints are documented by purpose, not by schema.
 */

export type Row = Record<string, unknown>;

export const PARTY_TYPES = ['FARMER', 'VENDOR', 'TRANSPORTER', 'COMMISSION_AGENT', 'BUYER'] as const;
export type PartyType = (typeof PARTY_TYPES)[number];

export const BILL_CATEGORIES = ['FARMER', 'TRANSPORT', 'COMMISSION', 'VENDOR'] as const;
export type BillCategory = (typeof BILL_CATEGORIES)[number];

/** Which party type belongs to which bill / payment category. */
export const CATEGORY_PARTY_TYPE: Record<BillCategory, PartyType> = {
  FARMER: 'FARMER',
  TRANSPORT: 'TRANSPORTER',
  COMMISSION: 'COMMISSION_AGENT',
  VENDOR: 'VENDOR',
};

export const PAYMENT_MODES = ['CASH', 'RTGS', 'NEFT', 'IMPS', 'UPI', 'CHEQUE'] as const;
export const BANK_STATUSES = ['PENDING', 'CLEARED', 'FAILED'] as const;
export const COA_TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'] as const;
export const EXPENSE_CATEGORIES = ['ELECTRICITY', 'LABOUR', 'MAINTENANCE', 'OTHER'] as const;

export interface Party {
  id: number;
  name: string;
  party_type: PartyType;
  phone?: string | null;
  address?: string | null;
  bank_name?: string | null;
  account_number?: string | null;
  ifsc_code?: string | null;
  gstin?: string | null;
  credit_days?: number | null;
  credit_limit?: number | string | null;
  [key: string]: unknown;
}

export interface BankAccount {
  id: number;
  account_name: string;
  bank_name?: string | null;
  account_number?: string | null;
  ifsc_code?: string | null;
  branch_name?: string | null;
  opening_balance?: number | string | null;
  current_balance?: number | string | null;
  [key: string]: unknown;
}

/** Drops empty strings / null / undefined so optional fields are never sent as "". */
export function clean<T extends Record<string, unknown>>(obj?: T): Partial<T> {
  const out: Record<string, unknown> = {};
  Object.entries(obj ?? {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    out[k] = v;
  });
  return out as Partial<T>;
}

/** Accepts [] | { items: [] } | { entries: [] } | { data: [] } | first array property of an object. */
export function rowsOf<T = Row>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const o = data as Record<string, unknown>;
    for (const k of ['items', 'entries', 'data', 'results', 'records', 'rows', 'accounts']) {
      if (Array.isArray(o[k])) return o[k] as T[];
    }
    const first = Object.values(o).find(Array.isArray);
    if (first) return first as T[];
  }
  return [];
}

const get = async <T = Row>(url: string, params?: Record<string, unknown>): Promise<T[]> =>
  rowsOf<T>((await api.get(url, { params: clean(params) })).data);
const getOne = async <T = Row>(url: string, params?: Record<string, unknown>): Promise<T> =>
  (await api.get<T>(url, { params: clean(params) })).data;
const post = async <T = Row>(url: string, body: Record<string, unknown>): Promise<T> =>
  (await api.post<T>(url, body)).data;

export const accountsService = {
  // ---------------------------------------------------------------- Masters
  listCoa: () => get('/accounts/coa'),
  createCoa: (b: Record<string, unknown>) => post('/accounts/coa', b),

  listParties: (p: { party_type?: string; search?: string } = {}) => get<Party>('/accounts/parties', p),
  createParty: (b: Record<string, unknown>) => post<Party>('/accounts/parties', b),
  updateParty: async (id: number, b: Record<string, unknown>): Promise<Party> =>
    (await api.patch<Party>(`/accounts/parties/${id}`, b)).data,

  listBanks: () => get<BankAccount>('/accounts/banks'),
  createBank: (b: Record<string, unknown>) => post<BankAccount>('/accounts/banks', b),

  // ---------------------------------------------------------------- Purchase
  listBills: (p: { party_id?: number | string; category?: string } = {}) => get('/accounts/purchase/bills', p),
  createBill: (b: Record<string, unknown>) => post('/accounts/purchase/bills', b),
  listPayments: (p: { category?: string; party_id?: number | string } = {}) => get('/accounts/purchase/payments', p),
  createPayment: (b: Record<string, unknown>) => post('/accounts/purchase/payments', b),
  listRtgsNeft: (p: { party_id?: number | string; bank_status?: string } = {}) => get('/accounts/purchase/rtgs-neft', p),
  pendingPayables: (p: { category?: string } = {}) => get('/accounts/purchase/pending-payables', p),
  purchaseLedger: (partyId: number | string) => getOne(`/accounts/purchase/ledger/${partyId}`),

  // ---------------------------------------------------------------- Sales
  listInvoices: (p: { buyer_id?: number | string } = {}) => get('/accounts/sales/invoices', p),
  createInvoice: (b: Record<string, unknown>) => post('/accounts/sales/invoices', b),
  listReceipts: (p: { buyer_id?: number | string } = {}) => get('/accounts/sales/receipts', p),
  createReceipt: (b: Record<string, unknown>) => post('/accounts/sales/receipts', b),
  settle: (b: Record<string, unknown>) => post('/accounts/sales/settle', b),
  receivables: (p: { buyer_id?: number | string } = {}) => get('/accounts/sales/receivables', p),
  overdue: (p: { buyer_id?: number | string } = {}) => get('/accounts/sales/overdue', p),
  salesLedger: (buyerId: number | string) => getOne(`/accounts/sales/ledger/${buyerId}`),

  // ---------------------------------------------------------------- General
  /** Returns { current_balance, entries } */
  pettyCash: async (): Promise<{ current_balance: number | string | null; entries: Row[] }> => {
    const data = (await api.get('/accounts/general/petty-cash')).data as Row;
    return {
      current_balance: (data?.current_balance ?? null) as number | string | null,
      entries: rowsOf(data),
    };
  },
  createPettyCash: (b: Record<string, unknown>) => post('/accounts/general/petty-cash', b),
  listCounterSales: () => get('/accounts/general/counter-sales'),
  createCounterSale: (b: Record<string, unknown>) => post('/accounts/general/counter-sales', b),
  listBankTxns: (p: { bank_account_id?: number | string; txn_type?: string } = {}) =>
    get('/accounts/general/bank-transactions', p),
  createBankTxn: (b: Record<string, unknown>) => post('/accounts/general/bank-transactions', b),
  listReconciliation: (p: { bank_account_id?: number | string; reconciled_only?: boolean } = {}) =>
    get('/accounts/general/reconciliation', { reconciled_only: false, ...p }),
  reconcile: (b: Record<string, unknown>) => post('/accounts/general/reconcile', b),
  listExpenses: (p: { category?: string } = {}) => get('/accounts/general/expenses', p),
  createExpense: (b: Record<string, unknown>) => post('/accounts/general/expenses', b),

  // ---------------------------------------------------------------- Reports
  stockSummary: () => getOne('/accounts/reports/stock-summary'),
  dayBook: (from_date: string, to_date: string) => getOne('/accounts/reports/day-book', { from_date, to_date }),
  trialBalance: (as_of_date: string) => getOne('/accounts/reports/trial-balance', { as_of_date }),
  profitAndLoss: (from_date: string, to_date: string) =>
    getOne('/accounts/reports/profit-and-loss', { from_date, to_date }),
};

export default accountsService;
