import api from '../lib/axios';
import type { InwardListResponse, InwardTruck } from './weighbridgeService';

/**
 * Step 2 (Gate Guard): the guard only types / scans the vehicle number.
 * No data is re-entered - the truck was already registered at the weighbridge.
 */
export const GATE_ENDPOINTS = {
  verifyEntry: '/gate/inward/entry', // alias: /staff/gate_guard/inward/verify-entry
  list: '/gate/inward/list',
} as const;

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
};
