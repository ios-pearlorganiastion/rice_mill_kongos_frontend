import api from '../lib/axios';
import { clean, rowsOf, type Row } from './moduleApiClient';
import { dateParams, type GodownStock } from './dashboardService';
import type { InwardListResponse, InwardTruck } from './weighbridgeService';

/**
 * Step 2 (Gate Guard): the guard only types / scans the vehicle number.
 * No data is re-entered - the truck was already registered at the weighbridge.
 */
export const GATE_ENDPOINTS = {
  verifyEntry: '/gate/inward/entry', // alias: /staff/gate_guard/inward/verify-entry
  list: '/gate/inward/list',
  dashboard: '/staff/gate_guard/dashboard', // alias: /gate/inward/dashboard
  entry: (identifier: string) => `/gate/inward/${encodeURIComponent(identifier)}`, // PATCH / DELETE
} as const;

export interface GateGuardRecentEntry {
  inward_id: number;
  gate_token: string;
  vehicle_number: string;
  driver_name: string;
  material_type: string;
  procurement_channel: string;
  gross_weight_kg: string | null;
  gate_entry_date_time: string | null;
  status: string;
  verified_by_name: string | null;
  godown_number?: string | number | null;
}

export interface GateGuardDashboard {
  target_date: string;
  guard_id: number;
  guard_name: string;
  role: string;
  total_gate_entries_done: number;
  today_gate_entries_done: number;
  my_total_gate_entries_done: number;
  my_today_gate_entries_done: number;
  pending_gate_verification_count: number;
  trucks_inside_mill_count: number;
  completed_exited_trucks_count: number;
  cancelled_entries_count: number;
  legacy_registered_entries_count: number;
  government_channel_entries_count: number;
  private_channel_entries_count: number;
  today_total_gross_weight_kg: string;
  today_total_gross_weight_mt: string;
  recent_gate_entries: GateGuardRecentEntry[];
  pending_godown_unloading_count?: number;
  godown_unloaded_today_count?: number;
  godown_stock_summary?: GodownStock[];
}

export interface GateEntryUpdatePayload {
  driver_name?: string;
  driver_mobile?: string;
  transporter_name?: string;
  challan_number?: string;
  gate_entry_date_time?: string;
  remarks?: string;
}

export interface GateEntryDeleteResponse {
  status: string;
  action_taken: 'reverted_to_weighbridge_registered' | 'soft_deleted';
  detail: string;
  inward_id: number;
  gate_token: string;
  vehicle_number: string;
  current_entry_status: string;
}

/** Edit / delete are allowed only while the truck has not moved past the gate. */
export const canModifyGateEntry = (status?: string | null) =>
  status === 'GATE_ENTRY_COMPLETED' || status === 'REGISTERED';

export interface GateEntryPayload {
  vehicle_number: string;
  remarks?: string;
}

export interface GateEntryResponse extends InwardTruck {
  gate_entry_date_time?: string | null;
  gate_verified_by_name?: string | null;
}

export const gateService = {
  // POST /gate/inward/entry -> 200 | 404 (not registered) | 400 (already entered)
  verifyEntry: async (payload: GateEntryPayload): Promise<GateEntryResponse> => {
    const response = await api.post<GateEntryResponse>(GATE_ENDPOINTS.verifyEntry, {
      vehicle_number: payload.vehicle_number.trim().toUpperCase(),
      ...(payload.remarks?.trim() ? { remarks: payload.remarks.trim() } : {}),
    });
    return response.data;
  },

  // GET /gate/inward/list
  listInward: async (): Promise<InwardListResponse> => {
    const response = await api.get<InwardListResponse | InwardTruck[]>(GATE_ENDPOINTS.list);
    const data = response.data;
    if (Array.isArray(data)) return { total: data.length, items: data };
    return { total: data?.total ?? data?.items?.length ?? 0, items: data?.items ?? [] };
  },

  // GET /staff/gate_guard/dashboard?target_date=YYYY-MM-DD
  getDashboard: async (date?: string): Promise<GateGuardDashboard> => {
    const response = await api.get<GateGuardDashboard>(GATE_ENDPOINTS.dashboard, {
      params: dateParams(date),
    });
    return response.data;
  },

  // PATCH /gate/inward/{token}  (partial update; 400 once past GATE_ENTRY_COMPLETED)
  editEntry: async (identifier: string, payload: GateEntryUpdatePayload): Promise<GateEntryResponse> => {
    const body = Object.fromEntries(
      Object.entries(payload).filter(([, v]) => typeof v === 'string' && v.trim() !== ''),
    );
    const response = await api.patch<GateEntryResponse>(GATE_ENDPOINTS.entry(identifier), body);
    return response.data;
  },

  // DELETE /gate/inward/{token}?permanent=false|true
  deleteEntry: async (identifier: string, permanent = false): Promise<GateEntryDeleteResponse> => {
    const response = await api.delete<GateEntryDeleteResponse>(GATE_ENDPOINTS.entry(identifier), {
      params: { permanent },
    });
    return response.data;
  },

  // GET /inward/vehicles?search=
  listVehicles: async (search = ''): Promise<Row[]> =>
    rowsOf<Row>((await api.get('/inward/vehicles', { params: clean({ search }) })).data),

  // POST /inward/vehicles
  addVehicle: async (body: Row): Promise<Row> =>
    (await api.post<Row>('/inward/vehicles', body)).data,
};
