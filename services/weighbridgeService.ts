import api from '../lib/axios';
import { dateParams, type GodownStock } from './dashboardService';

/**
 * Revised inward workflow (v2.0 - "Weighbridge First"):
 *   1. Weighbridge  -> register truck + gross weight  (WEIGHBRIDGE_REGISTERED)
 *   2. Gate guard   -> verify vehicle & allow entry    (GATE_ENTRY_COMPLETED)
 *   3. Supervisor   -> update mandi name               (SUPERVISOR_UPDATED)
 *
 * NOTE: Tare weighment / net weight calculation
 * (POST /staff/weighbridge/operations/tare-weighment) is intentionally NOT
 * implemented here for now.
 */

// Single place to switch between the "clean" and "/staff/..." alias endpoints.
export const INWARD_ENDPOINTS = {
  register: '/weighbridge/inward/register', // alias: /staff/weighbridge/inward/register
  list: '/weighbridge/inward/list',
  detail: (token: string) => `/weighbridge/inward/${encodeURIComponent(token.trim())}`,
  dashboard: '/staff/weighbridge/dashboard',
} as const;

export type ProcurementChannel = 'Government' | 'Private';

export type InwardStatus =
  | 'WEIGHBRIDGE_REGISTERED'
  | 'GATE_ENTRY_COMPLETED'
  | 'SUPERVISOR_UPDATED'
  | 'WEIGHMENT_TARE_DONE'
  | 'COMPLETED'
  | 'CANCELLED';

export interface WeighbridgeRegisterPayload {
  vehicle_number: string;
  driver_name: string;
  material_type: string;
  expected_quantity_unit: string;
  procurement_channel: ProcurementChannel;
  gross_weight: number;
  arrival_date_time?: string | null;
  transporter_name?: string | null;
  remarks?: string | null;
  challan_number?: string | null;
  private_procurement_details?: string | null;
}

export interface PrintableSlip {
  mill_name: string;
  slip_title: string;
  slip_number?: string | null;
  gross_slip_number?: string | null;
  tare_slip_number?: string | null;
  gate_token: string;
  vehicle_number: string;
  driver_name?: string | null;
  transporter_name?: string | null;
  material_type?: string | null;
  expected_quantity_unit?: string | null;
  procurement_channel?: string | null;
  mandi_name?: string | null;
  challan_number?: string | null;
  private_procurement_details?: string | null;
  gross_weight_kg?: number | string | null;
  gross_date_time?: string | null;
  tare_weight_kg?: number | string | null;
  tare_date_time?: string | null;
  net_weight_kg?: number | string | null;
  gross_operator_name?: string | null;
  tare_operator_name?: string | null;
  arrival_date_time?: string | null;
  remarks?: string | null;
  status: string;
  barcode_data?: string | null;
  barcode_image?: string | null;
  next_step?: string | null;
}

export interface InwardTruck {
  inward_id?: number | null;
  gate_token: string;
  vehicle_number: string;
  driver_name?: string | null;
  transporter_name?: string | null;
  material_type?: string | null;
  expected_quantity_unit?: string | null;
  procurement_channel?: string | null;
  mandi_name?: string | null;
  gross_weight_kg?: number | string | null;
  gross_slip_number?: string | null;
  arrival_date_time?: string | null;
  gate_entry_date_time?: string | null;
  mandi_updated_at?: string | null;
  gate_verified_by_name?: string | null;
  status: InwardStatus | string;
  challan_number?: string | null;
  private_procurement_details?: string | null;
  remarks?: string | null;
  barcode_data?: string | null;
  barcode_image?: string | null;
  gross_date_time?: string | null;
  gross_operator_name?: string | null;
  tare_weight_kg?: number | string | null;
  tare_slip_number?: string | null;
  tare_date_time?: string | null;
  tare_operator_name?: string | null;
  net_weight_kg?: number | string | null;
  /** Full printable slip (list / edit responses) - used by View modal + Print slip. */
  slip?: PrintableSlip | null;
}

/** PATCH /weighbridge/inward/{token} - send only the changed fields. */
export interface InwardUpdatePayload {
  vehicle_number?: string;
  driver_name?: string;
  transporter_name?: string | null;
  material_type?: string;
  expected_quantity_unit?: string;
  procurement_channel?: ProcurementChannel;
  gross_weight?: number;
  challan_number?: string | null;
  private_procurement_details?: string | null;
  arrival_date_time?: string | null;
  remarks?: string | null;
}

export interface InwardDeleteResponse {
  status: string;
  detail: string;
  inward_id: number;
  gate_token: string;
  vehicle_number: string;
}

/** GET /staff/weighbridge/dashboard */
export interface WeighbridgeDashboard {
  target_date: string;
  operator_id: number;
  operator_name: string;
  role: string;
  total_completed_weighments: number;
  total_gross_weighments: number;
  total_tare_weighments: number;
  today_completed_weighments: number;
  today_gross_weighments: number;
  today_tare_weighments: number;
  my_completed_weighments: number;
  my_gross_weighments: number;
  my_today_completed_weighments: number;
  my_today_gross_weighments: number;
  pending_gross_count: number;
  pending_tare_count: number;
  discrepancy_flagged_count: number;
  cancelled_count: number;
  total_net_weight_kg: string;
  total_net_weight_quintals: string;
  total_net_weight_mt: string;
  today_net_weight_kg: string;
  today_net_weight_quintals: string;
  today_net_weight_mt: string;
  pending_godown_unloading_count?: number;
  godown_unloaded_today_count?: number;
  ready_for_tare_after_unloading_count?: number;
  godown_stock_summary?: GodownStock[];
}

/** Only WEIGHBRIDGE_REGISTERED rows can be edited / deleted (backend returns 400 otherwise). */
export const canModifyInward = (status?: string | null): boolean => status === 'WEIGHBRIDGE_REGISTERED';

export interface InwardListResponse {
  total: number;
  items: InwardTruck[];
}

export interface InwardListParams {
  status?: string;
  search?: string;
  skip?: number;
  limit?: number;
}

export const weighbridgeService = {
  // Step 1: POST /weighbridge/inward/register -> 201
  registerTruck: async (payload: WeighbridgeRegisterPayload): Promise<InwardTruck> => {
    const response = await api.post<InwardTruck>(INWARD_ENDPOINTS.register, payload);
    return response.data;
  },

  // GET /weighbridge/inward/list?status=&search=&skip=&limit=
  listInward: async (params: InwardListParams = {}): Promise<InwardListResponse> => {
    const cleaned: Record<string, string | number> = {};
    if (params.status) cleaned.status = params.status;
    if (params.search?.trim()) cleaned.search = params.search.trim();
    cleaned.skip = params.skip ?? 0;
    cleaned.limit = params.limit ?? 50;

    const response = await api.get<InwardListResponse | InwardTruck[]>(INWARD_ENDPOINTS.list, {
      params: cleaned,
    });
    const data = response.data;
    if (Array.isArray(data)) return { total: data.length, items: data };
    return { total: data?.total ?? data?.items?.length ?? 0, items: data?.items ?? [] };
  },

  // GET /weighbridge/inward/{token}  (gate token OR vehicle number)
  getInwardByToken: async (tokenOrVehicle: string): Promise<InwardTruck> => {
    const response = await api.get<InwardTruck>(INWARD_ENDPOINTS.detail(tokenOrVehicle));
    return response.data;
  },

  // PATCH /weighbridge/inward/{token}  (only while status === WEIGHBRIDGE_REGISTERED)
  updateInward: async (token: string, payload: InwardUpdatePayload): Promise<InwardTruck> => {
    const response = await api.patch<InwardTruck>(INWARD_ENDPOINTS.detail(token), payload);
    return response.data;
  },

  // DELETE /weighbridge/inward/{token}  (only while status === WEIGHBRIDGE_REGISTERED)
  deleteInward: async (token: string): Promise<InwardDeleteResponse> => {
    const response = await api.delete<InwardDeleteResponse>(INWARD_ENDPOINTS.detail(token));
    return response.data;
  },

  // GET /staff/weighbridge/dashboard?target_date=YYYY-MM-DD  (date optional)
  getDashboard: async (date?: string): Promise<WeighbridgeDashboard> => {
    const response = await api.get<WeighbridgeDashboard>(INWARD_ENDPOINTS.dashboard, {
      params: dateParams(date),
    });
    return response.data;
  },
};
