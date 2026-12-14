import { createHttp, type Row } from './moduleHttp';

/**
 * Phase 4 - Sales Order & Dispatch  ·  /dispatch
 * Allowed roles: sales_dispatch_incharge, accounts, admin, owner.
 *
 * Flow: create order -> create dispatch (reserves stock FIFO + loading slip)
 *       -> weighment & LR -> finalize (DISPATCHED + auto SalesInvoice).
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

const http = createHttp('Sales & Dispatch', 'sales_dispatch_incharge, accounts, admin, owner');

export const dispatchService = {
  listOrders: (p: { buyer_id?: number | string; status?: string } = {}) => http.list<SalesOrder>('/dispatch/orders', p),
  createOrder: (b: Record<string, unknown>) => http.post<SalesOrder>('/dispatch/orders', b),

  listDispatches: (p: { status?: string } = {}) => http.list<Dispatch>('/dispatch/dispatches', p),
  createDispatch: (b: Record<string, unknown>) => http.post<Dispatch>('/dispatch/dispatches', b),
  recordWeighmentLr: (id: number | string, b: Record<string, unknown>) =>
    http.patch<Dispatch>(`/dispatch/dispatches/${id}/weighment-lr`, b),
  /** Returns { status: DISPATCHED, sales_invoice_id, ... }. */
  finalize: (id: number | string) => http.post<Row>(`/dispatch/dispatches/${id}/finalize`),
};

export default dispatchService;
