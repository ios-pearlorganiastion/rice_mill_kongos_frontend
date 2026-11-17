import api from '../lib/axios';
import type { InwardTruck } from './weighbridgeService';

export interface MandiUpdatePayload {
  mandi_name: string; // 2-150 chars
  remarks?: string;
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
};
