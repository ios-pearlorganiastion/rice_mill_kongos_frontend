import { createHttp, type Row } from './moduleApiClient';

/**
 * Phase 1 - Paddy Stock & Godown (FIFO)  ·  /godown
 * Allowed roles: godown_incharge, supervisor, admin, owner.
 * Source: Kongos Rice Mill CRM - Godown, Milling, Packaging & Dispatch (Postman) + Frontend Guide.
 */
export const GODOWN_TYPES = ['RAW_PADDY', 'FINISHED_RICE'] as const;
export type GodownType = (typeof GODOWN_TYPES)[number];

export interface Godown {
  id: number;
  name: string;
  code?: string | null;
  godown_type: GodownType | string;
  capacity_kg?: number | string | null;
  location?: string | null;
  [key: string]: unknown;
}

export interface PaddyLot {
  id: number;
  godown_id?: number | null;
  variety?: string | null;
  status?: string | null;
  [key: string]: unknown;
}

const http = createHttp('Paddy Stock & Godown', 'godown_incharge, supervisor, admin, owner');

export const godownService = {
  listGodowns: (p: { godown_type?: string } = {}) => http.list<Godown>('/godown/godowns', p),
  createGodown: (b: Record<string, unknown>) => http.post<Godown>('/godown/godowns', b),

  listLots: (p: { godown_id?: number | string; status?: string } = {}) => http.list<PaddyLot>('/godown/lots', p),
  createLot: (b: Record<string, unknown>) => http.post<PaddyLot>('/godown/lots', b),

  /** Available lots, oldest received_date first (FIFO). */
  millingQueue: (p: { godown_id?: number | string } = {}) => http.list<PaddyLot>('/godown/milling-queue', p),

  transfer: (b: Record<string, unknown>) => http.post('/godown/transfer', b),
  adjust: (b: Record<string, unknown>) => http.post('/godown/adjust', b),
  issueFifo: (b: Record<string, unknown>) => http.post<Row>('/godown/issue-fifo', b),

  movements: (p: { paddy_lot_id?: number | string; godown_id?: number | string } = {}) =>
    http.list('/godown/movements', p),
  /** Godown-wise available kg & active lots. */
  summary: () => http.list('/godown/summary'),
  analytics: (period: string) => http.one('/godown/analytics', { period }),
};

export default godownService;
