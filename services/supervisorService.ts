import axios from 'axios';
import api from '../lib/axios';
import type { InwardTruck } from './weighbridgeService';

export interface MandiUpdatePayload {
  mandi_name: string; // 2-150 chars
  remarks?: string;
}

/** GET /staff/supervisor/dashboard (alias: GET /supervisor/inward/dashboard) */
export interface SupervisorDashboard {
  target_date: string;
  supervisor_id: number;
  supervisor_name: string;
  role: string;
  total_weighbridge_records: number;
  today_weighbridge_records: number;
  completed_weighbridge_records: number;
  pending_tare_weighbridge_records: number;
  total_gate_guard_entries: number;
  today_gate_guard_entries: number;
  pending_gate_verification_count: number;
  total_mandi_updates: number;
  today_mandi_updates: number;
  my_total_mandi_updates: number;
  my_today_mandi_updates: number;
  pending_mandi_update_count: number;
}

export const supervisorService = {
  // PATCH /supervisor/inward/{token}/mandi   (alias: /staff/weighbridge/inward/{token}/mandi)
  // {token} accepts gate token (GIN-...) or vehicle number. Updates the same record -> SUPERVISOR_UPDATED.
  updateMandi: async (tokenOrVehicle: string, payload: MandiUpdatePayload): Promise<InwardTruck> => {
    const response = await api.patch<InwardTruck>(
      `/supervisor/inward/${encodeURIComponent(tokenOrVehicle.trim())}/mandi`,
      {
        mandi_name: payload.mandi_name.trim(),
        ...(payload.remarks?.trim() ? { remarks: payload.remarks.trim() } : {}),
      },
    );
    return response.data;
  },

  // GET /staff/supervisor/dashboard?date=YYYY-MM-DD (date optional, server default = today UTC).
  // Falls back to the workflow alias GET /supervisor/inward/dashboard when the primary route is missing.
  getDashboard: async (date?: string): Promise<SupervisorDashboard> => {
    const params = date ? { date } : undefined;
    try {
      const res = await api.get<SupervisorDashboard>('/staff/supervisor/dashboard', { params });
      return res.data;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        const res = await api.get<SupervisorDashboard>('/supervisor/inward/dashboard', { params });
        return res.data;
      }
      throw err;
    }
  },
};
