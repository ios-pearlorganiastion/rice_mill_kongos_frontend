import api from '../lib/axios';
import { clean, rowsOf, type Row } from './moduleHttp';
const get = async (url: string, p: Record<string, unknown> = {}) => (await api.get(url, { params: clean(p) })).data;
export const dec22 = {
  vehicles: async (search = '') => rowsOf<Row>(await get('/inward/vehicles', { search })),
  addVehicle: async (b: Row) => (await api.post('/inward/vehicles', b)).data,
  rawGodowns: async () => rowsOf<Row>(await get('/godown/godowns', { godown_type: 'RAW_PADDY' })),
  farmerHistory: (id: unknown) => get(`/inward/farmers/${id}/history`),
  analytics: (period: string) => get('/godown/analytics', { period }),
  outputStock: () => get('/milling/output-stock', { available_only: true }),
  summary: () => get('/milling/reports/production-summary', { format: 'json' }),
  summaryCsv: async () => {
    const res = await api.get('/milling/reports/production-summary', { params: { format: 'csv' }, responseType: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(res.data);
    a.download = 'production-summary.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  },
};
