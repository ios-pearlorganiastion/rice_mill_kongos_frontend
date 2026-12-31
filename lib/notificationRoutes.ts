import type { AppNotification } from '../services/notificationService';

const ROUTES: Record<string, [path: string, tab?: string]> = {
  WEIGHBRIDGE_REGISTERED: ['/dashboard/weighment'],
  GATE_ENTRY: ['/dashboard/gate'],
  MANDI_UPDATED: ['/dashboard/supervisor'],
  GROSS_WEIGHED: ['/dashboard/inward-settlement', 'tare'],
  GODOWN_UNLOADED: ['/dashboard/inward-settlement', 'tare'],
  TARE_WEIGHED: ['/dashboard/inward-settlement', 'tare'],
  QC_FLAGGED: ['/dashboard/inward-settlement', 'qc'],
  QC_DECISION: ['/dashboard/inward-settlement', 'qc'],
  SETTLEMENT_FINALIZED: ['/dashboard/godown'],
  GODOWN_TRANSFER: ['/dashboard/godown'],
  MILLING_STARTED: ['/dashboard/milling'],
  MILLING_COMPLETED: ['/dashboard/milling'],
  FINISHED_PACKED: ['/dashboard/packaging'],
  SALES_ORDER_CREATED: ['/dashboard/sales'],
  DISPATCH_FINALIZED: ['/dashboard/sales'],
  OUTBOUND_GATE_PASS: ['/dashboard/gate', 'exit'],
  OUTBOUND_TRUCK_EXITED: ['/dashboard/sales', 'dispatches'],
  PAYMENT_POSTED: ['/dashboard/accounts'],
  RECEIPT_POSTED: ['/dashboard/accounts'],
  HR_STATEMENT_SUBMITTED: ['/dashboard/hr'],
};

function parseData(raw: AppNotification['data_json']): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw !== 'string') return raw;
  try {
    return (JSON.parse(raw) as Record<string, unknown>) || {};
  } catch {
    return {};
  }
}

/** Returns where a notification leads, or null if it has no screen. */
export function notificationTarget(item: AppNotification): { path: string; href: string } | null {
  const data = parseData(item.data_json);
  const route = ROUTES[item.notification_type || ''];
  if (!route) return data.screen === 'dashboard' ? { path: '/dashboard', href: '/dashboard' } : null;

  const [path, tab] = route;
  const query = new URLSearchParams();
  if (tab) query.set('tab', tab);
  if (tab && typeof data.gate_token === 'string') query.set('token', data.gate_token);
  return { path, href: query.size ? `${path}?${query}` : path };
}
