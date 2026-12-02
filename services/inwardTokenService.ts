import api from '../lib/axios';

/** Item returned by GET /inward/tokens and GET /inward/godown-unloading/tokens */
export interface InwardTokenItem {
  inward_id: number;
  gate_token: string;
  vehicle_number: string;
  label: string; // "GIN-20261202-0001 — UP32AA1002 (Paddy)"
  driver_name?: string | null;
  material_type?: string | null;
  procurement_channel?: string | null;
  mandi_name?: string | null;
  status: string;
  is_godown_unloaded: boolean;
  arrival_date_time?: string | null;
}

export interface InwardTokenList {
  total: number;
  items: InwardTokenItem[];
}

export interface InwardTokenParams {
  search?: string;
  status?: string;
  include_cancelled?: boolean;
  skip?: number;
  limit?: number;
}

export const inwardTokenService = {
  // Inward Settlement / general selector
  list: async (params: InwardTokenParams = {}): Promise<InwardTokenList> => {
    const res = await api.get<InwardTokenList>('/inward/tokens', {
      params: {
        pending_unloading_only: false,
        include_cancelled: false,
        skip: 0,
        limit: 100,
        ...clean(params),
      },
    });
    return res.data;
  },

  // Godown Unloading pending queue only
  listGodownPending: async (params: InwardTokenParams = {}): Promise<InwardTokenList> => {
    const res = await api.get<InwardTokenList>('/inward/godown-unloading/tokens', {
      params: {
        pending_unloading_only: true,
        include_cancelled: false,
        skip: 0,
        limit: 100,
        ...clean(params),
      },
    });
    return res.data;
  },
};

function clean(p: InwardTokenParams): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  (Object.keys(p) as (keyof InwardTokenParams)[]).forEach((k) => {
    const v = p[k];
    if (v !== undefined && v !== null && v !== '') out[k] = v;
  });
  return out;
}
