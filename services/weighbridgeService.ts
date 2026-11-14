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

export interface WeighbridgeLookupResponse {
  inward_id?: number | null;
  gate_token?: string | null;
  procurement_channel?: string | null;
  mandi_name?: string | null;
  tender_number?: string | null;
  unit_price?: number | string | null;
  vehicle_number?: string | null;
  driver_name?: string | null;
  driver_mobile?: string | null;
  transporter_name?: string | null;
  material_type?: string | null;
  material_type_other?: string | null;
  source_type?: string | null;
  source_name?: string | null;
  source_location?: string | null;
  reference_number?: string | null;
  challan_number?: string | null;
  expected_quantity?: number | string | null;
  expected_quantity_unit?: string | null;
  expected_bags?: number | string | null;
  expected_weight_kg?: number | string | null;
  inward_status?: string | null;
  weighment_stage?: string | null;
  existing_gross_weight?: number | string | null;
  existing_gross_slip_number?: string | null;
  existing_tare_weight?: number | string | null;
  existing_net_weight_kg?: number | string | null;
  existing_net_weight_quintals?: number | string | null;
  arrival_date_time?: string | null;
}

export interface GrossWeightPayload {
  gate_token: string;
  gross_weight: number;
  mandi_name: string;
  remarks: string;
}

export interface GrossWeighmentResponse {
  id?: number | null;
  inward_id?: number | null;
  gate_token?: string | null;
  vehicle_number?: string | null;
  procurement_channel?: string | null;
  mandi_name?: string | null;
  tender_number?: string | null;
  unit_price?: number | string | null;
  material_type?: string | null;
  source_name?: string | null;
  status?: string | null;
  gross_weight?: number | string | null;
  gross_date_time?: string | null;
  gross_slip_number?: string | null;
  gross_operator_id?: number | null;
  gross_operator_name?: string | null;
  gross_manual_override?: boolean | null;
  gross_remarks?: string | null;
  tare_weight?: number | string | null;
  tare_date_time?: string | null;
  tare_slip_number?: string | null;
  tare_operator_id?: number | null;
  tare_operator_name?: string | null;
  tare_manual_override?: boolean | null;
  tare_remarks?: string | null;
  net_weight_kg?: number | string | null;
  net_weight_quintals?: number | string | null;
  net_weight_mt?: number | string | null;
  expected_weight_kg?: number | string | null;
  weight_difference_kg?: number | string | null;
  weight_difference_quintals?: number | string | null;
  discrepancy_percentage?: number | string | null;
  has_discrepancy?: boolean | null;
  discrepancy_reason?: string | null;
  discrepancy_status?: string | null;
  discrepancy_reviewed_by?: number | null;
  discrepancy_reviewed_by_name?: string | null;
  discrepancy_reviewed_at?: string | null;
  discrepancy_review_notes?: string | null;
  created_at?: string | null;
}

export interface GrossWeighmentSlip {
  mill_name?: string | null;
  slip_title?: string | null;
  slip_number?: string | null;
  gate_token?: string | null;
  procurement_channel?: string | null;
  mandi_name?: string | null;
  tender_number?: string | null;
  unit_price?: number | string | null;
  vehicle_number?: string | null;
  driver_name?: string | null;
  driver_mobile?: string | null;
  transporter_name?: string | null;
  material_type?: string | null;
  source_type?: string | null;
  source_name?: string | null;
  source_location?: string | null;
  reference_number?: string | null;
  challan_number?: string | null;
  gross_weight_kg?: number | string | null;
  gross_date_time?: string | null;
  tare_weight_kg?: number | string | null;
  tare_date_time?: string | null;
  net_weight_kg?: number | string | null;
  net_weight_quintals?: number | string | null;
  net_weight_mt?: number | string | null;
  expected_quantity_declared?: number | string | null;
  weight_difference_kg?: number | string | null;
  has_discrepancy?: boolean | null;
  discrepancy_reason?: string | null;
  gross_operator_name?: string | null;
  tare_operator_name?: string | null;
  barcode_data?: string | null;
  barcode_image?: string | null;
  next_step?: string | null;
  instructions?: string[] | null;
}

export const weighbridgeService = {
  getPendingGrossQueue: async (): Promise<PendingGrossQueueItem[]> => {
    const response = await api.get<PendingGrossQueueItem[]>('/staff/weighbridge/operations/queue/pending-gross');
    return response.data;
  },

  lookupByGateToken: async (gateToken: string): Promise<WeighbridgeLookupResponse> => {
    const response = await api.get<WeighbridgeLookupResponse>(
      `/staff/weighbridge/operations/lookup/${encodeURIComponent(gateToken.trim())}`,
    );
    return response.data;
  },

  submitGrossWeight: async (payload: GrossWeightPayload): Promise<GrossWeighmentResponse> => {
    const response = await api.post<GrossWeighmentResponse>(
      '/staff/weighbridge/operations/gross-weighment',
      payload,
    );
    return response.data;
  },

  getGrossWeighmentSlip: async (gateToken: string): Promise<GrossWeighmentSlip> => {
    const response = await api.get<GrossWeighmentSlip>(
      `/staff/weighbridge/operations/slips/${encodeURIComponent(gateToken.trim())}`,
    );
    return response.data;
  },
};
