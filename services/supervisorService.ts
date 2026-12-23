import axios from 'axios';
import api from '../lib/axios';
import { dateParams, type Decimal, type GodownStock } from './dashboardService';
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
  pending_godown_unloading_count?: number;
  today_godown_unloading_count?: number;
  total_raw_paddy_available_kg?: Decimal;
  total_raw_paddy_available_bags?: number;
  godown_stock_summary?: GodownStock[];
  running_milling_batches_count?: number;
  today_completed_milling_batches_count?: number;
  unpacked_head_rice_kg?: Decimal;
  unpacked_broken_rice_kg?: Decimal;
  pending_rate_entry_count?: number;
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

  // GET /staff/supervisor/dashboard?target_date=YYYY-MM-DD (date optional, server default = today UTC).
  // Falls back to the workflow alias GET /supervisor/inward/dashboard when the primary route is missing.
  getDashboard: async (date?: string): Promise<SupervisorDashboard> => {
    const params = dateParams(date);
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
