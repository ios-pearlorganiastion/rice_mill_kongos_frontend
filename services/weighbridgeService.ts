import api from '../lib/axios';

export interface PendingGrossQueueItem {
  inward_id?: number;
  gate_token?: string;
  procurement_channel?: string | null;
  mandi_name?: string | null;
  tender_number?: string | null;
  vehicle_number?: string;
  driver_name?: string;
  driver_mobile?: string;
  transporter_name?: string;
  material_type?: string;
  source_name?: string;
  expected_quantity?: number | string | null;
  expected_quantity_unit?: string | null;
  expected_bags?: number | string | null;
  arrival_date_time?: string;
  inward_status?: string | null;
  gross_weight?: number | string | null;
  gross_date_time?: string | null;
  gross_slip_number?: string | null;
}

export interface GrossWeightPayload {
  inward_id: number;
  gate_token?: string;
  tare_weight: number;
  moisture_percentage?: number;
  godown_name?: string;
  remarks?: string;
}

export const weighbridgeService = {
  getPendingGrossQueue: async (): Promise<PendingGrossQueueItem[]> => {
    const response = await api.get<PendingGrossQueueItem[]>('/staff/weighbridge/operations/queue/pending-gross');
    return response.data;
  },

  submitGrossWeight: async (payload: GrossWeightPayload) => {
    const response = await api.post('/staff/weighbridge/operations/gross', payload);
    return response.data;
  },
};
