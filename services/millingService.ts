import api from '../lib/axios';
import { createHttp, type Row } from './moduleApiClient';

/**
 * Phase 2 - Milling Production  ·  /milling
 * Allowed roles: supervisor, godown_incharge, admin, owner.
 */
export const OUTPUT_TYPES = ['HEAD_RICE', 'BROKEN_RICE', 'HUSK', 'BRAN', 'DUST'] as const;
export type OutputType = (typeof OUTPUT_TYPES)[number];

/** Defaults taken from the Postman "Complete Milling Batch" example. */
export const DEFAULT_DISPOSITION: Record<OutputType, string> = {
  HEAD_RICE: 'STOCK',
  BROKEN_RICE: 'SALE',
  HUSK: 'FUEL',
  BRAN: 'OIL_EXTRACTION',
  DUST: 'DISPOSAL',
};
export const DISPOSITIONS = ['STOCK', 'SALE', 'FUEL', 'OIL_EXTRACTION', 'DISPOSAL'] as const;

export interface Machine {
  id: number;
  name: string;
  code?: string | null;
  capacity_tph?: number | string | null;
  [key: string]: unknown;
}

export interface MillingBatch {
  id: number;
  status?: string | null;
  [key: string]: unknown;
}

const http = createHttp('Milling Production', 'supervisor, godown_incharge, admin, owner');

export const millingService = {
  listMachines: () => http.list<Machine>('/milling/machines'),
  createMachine: (b: Record<string, unknown>) => http.post<Machine>('/milling/machines', b),

  listBatches: (p: { machine_id?: number | string; shift_id?: number | string; status?: string } = {}) =>
    http.list<MillingBatch>('/milling/batches', p),
  /** Auto-issues paddy FIFO and returns the allocated inputs[]. */
  startBatch: (b: Record<string, unknown>) => http.post<Row>('/milling/batches', b),
  completeBatch: (id: number | string, b: Record<string, unknown>) =>
    http.post<Row>(`/milling/batches/${id}/complete`, b),

  outputStock: () => http.one('/milling/output-stock', { available_only: true }),
  productionSummary: () => http.one('/milling/reports/production-summary', { format: 'json' }),
  downloadProductionSummaryCsv: async () => {
    const res = await api.get('/milling/reports/production-summary', {
      params: { format: 'csv' },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'production-summary.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

export default millingService;
