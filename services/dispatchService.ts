import { createHttp, type Row } from './moduleApiClient';
import { rowsOf } from './accountsService';

/**
 * Phase 4 - Sales Order & Dispatch  ·  /dispatch
 *
 * Flow: create order -> create dispatch (reserves stock FIFO + loading slip + payment snapshot)
 *       -> weighment & LR -> 3 verifications (godown, weighbridge, accounts)
 *       -> outbound gate pass (barcode) -> gate guard exit -> finalize (auto SalesInvoice).
 */
export interface SalesOrder {
  id: number;
  status?: string | null;
  [key: string]: unknown;
}
export interface Dispatch {
  id: number;
  status?: string | null;
  loading_slip_number?: string | null;
  [key: string]: unknown;
}

export type VerifyStep = 'godown' | 'weighbridge' | 'accounts';

const http = createHttp('Sales & Dispatch', 'sales_dispatch_incharge, accounts, admin, owner');
const verifyHttp: Record<VerifyStep, ReturnType<typeof createHttp>> = {
  godown: createHttp('Godown verification', 'godown_incharge, packaging, supervisor, admin, owner'),
  weighbridge: createHttp('Weighbridge verification', 'weighbridge, supervisor, admin, owner'),
  accounts: createHttp('Accounts verification', 'accounts, sales_dispatch_incharge, admin, owner'),
};
const passHttp = createHttp('Outbound gate pass', 'gate_guard, godown, packaging, weighbridge, supervisor, sales, accounts, admin, owner');
const exitHttp = createHttp('Gate exit', 'gate_guard, supervisor, admin, owner');

export const dispatchService = {
  listOrders: (p: { buyer_id?: number | string; status?: string } = {}) => http.list<SalesOrder>('/dispatch/orders', p),
  createOrder: (b: Record<string, unknown>) => http.post<SalesOrder>('/dispatch/orders', b),

  listDispatches: (p: { status?: string } = {}) => http.list<Dispatch>('/dispatch/dispatches', p),
  createDispatch: (b: Record<string, unknown>) => http.post<Dispatch>('/dispatch/dispatches', b),
  recordWeighmentLr: (id: number | string, b: Record<string, unknown>) =>
    http.patch<Dispatch>(`/dispatch/dispatches/${id}/weighment-lr`, b),

  verify: (id: number | string, step: VerifyStep, b: Record<string, unknown>) =>
    verifyHttp[step].post<Row>(`/dispatch/dispatches/${id}/verify/${step}`, b),

  issueGatePass: (id: number | string) => http.post<Row>(`/dispatch/dispatches/${id}/gate-pass`),
  getGatePass: (id: number | string) => passHttp.one<Row>(`/dispatch/dispatches/${id}/gate-pass`),

  exitQueue: async (includeExited = false): Promise<Row[]> =>
    rowsOf<Row>(await exitHttp.one('/dispatch/outbound/exit-queue', { include_exited: String(includeExited) })),
  /** identifier: dispatch id, gate pass number, dispatch number or vehicle number. */
  verifyExit: (identifier: string, b: Record<string, unknown>) =>
    exitHttp.post<Row>(`/dispatch/outbound/${encodeURIComponent(identifier)}/exit-verify`, b),

  /** Returns { status: DISPATCHED, sales_invoice_id, ... }. */
  finalize: (id: number | string) => http.post<Row>(`/dispatch/dispatches/${id}/finalize`),
};

export default dispatchService;
