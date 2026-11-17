import api from '../lib/axios';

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
}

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
};
