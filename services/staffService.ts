import axios from 'axios';
import api from '../lib/axios';

/**
 * HR Staff Hiring & Onboarding (v2.0)
 *  - POST  /staff/hr/hire-json                    centralized hiring for every role
 *  - GET   /staff/hr/all                          master staff list (skip, limit, role, search)
 *  - GET   /staff/supervisor[/{id}]               supervisor list / profile
 *  - PATCH /staff/hr/status/{id}                  activate / deactivate ANY staff (is_active)
 *  - GET   /staff/hr/{id}                         staff details
 *  - PATCH /staff/hr/{id}                         update staff (name, mobile, email, address, password)
 *  - DELETE /staff/hr/{id}                        soft-delete staff
 */
export const STAFF_ENDPOINTS = {
  hire: '/staff/hr/hire-json',
  all: '/staff/hr/all',
  supervisors: '/staff/supervisor',
  supervisor: (id: number | string) => `/staff/supervisor/${id}`,
  byId: (id: number | string) => `/staff/hr/${id}`,
  status: (id: number | string) => `/staff/hr/status/${id}`,
} as const;

export type HireRole =
  | 'supervisor'
  | 'weighbridge'
  | 'gate_guard'
  | 'godown_incharge'
  | 'checker'
  | 'accounts';

export const HIRE_ROLES: { value: HireRole; label: string }[] = [
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'weighbridge', label: 'Weighbridge Operator' },
  { value: 'gate_guard', label: 'Gate Guard' },
  { value: 'godown_incharge', label: 'Godown Incharge' },
  { value: 'checker', label: 'Quality Checker' },
  { value: 'accounts', label: 'Accounts Staff' },
];

export interface HireStaffPayload {
  role: HireRole;
  name: string;
  mobile: string;
  address: string;
  email: string;
  password: string;
}

export interface HiredStaff {
  id: number;
  name: string;
  email?: string | null;
  mobile: string;
  address?: string | null;
  profile_pic_url?: string | null;
  role: string;
  role_display?: string;
  is_active: boolean;
}

export interface StaffListItem {
  user_id: number;
  username?: string;
  full_name: string;
  role: string;
  role_display?: string;
  mobile: string;
  email?: string | null;
  address?: string | null;
  profile_pic_url?: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface StaffListResponse {
  total: number;
  items: StaffListItem[];
}

export interface StaffListParams {
  skip?: number;
  limit?: number;
  role?: string;
  search?: string;
}

// PATCH /staff/hr/status/{id} -> { user_id, name, username, role, role_display, mobile, email, is_active, detail }
export interface StatusResponse {
  user_id: number;
  name?: string;
  username?: string;
  role?: string;
  role_display?: string;
  mobile?: string;
  email?: string | null;
  is_active: boolean;
  detail?: string;
}

// GET/PATCH /staff/hr/{id} -> note: the detail schema uses `name` (the list uses `full_name`)
export interface StaffDetail {
  user_id: number;
  name: string;
  username?: string;
  role: string;
  role_display?: string;
  mobile: string;
  email?: string | null;
  address?: string | null;
  profile_pic_url?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

// Partial update: send only the fields that changed. Empty password must NOT be sent.
export interface UpdateStaffPayload {
  name?: string;
  mobile?: string;
  address?: string;
  email?: string;
  password?: string;
}

export function extractStaffError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d: { loc?: unknown[]; msg?: string }) =>
          `${Array.isArray(d.loc) ? d.loc[d.loc.length - 1] + ': ' : ''}${d.msg ?? ''}`,
        )
        .join(', ');
    }
    if (err.response?.status === 403) return 'You do not have permission to do this.';
    if (err.response?.status === 401) return 'Session expired. Please login again.';
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred';
}

export const staffService = {
  // POST /staff/hr/hire-json -> 201 | 400 ("This mobile number already exists")
  hire: async (payload: HireStaffPayload): Promise<HiredStaff> => {
    const res = await api.post<HiredStaff>(STAFF_ENDPOINTS.hire, {
      role: payload.role,
      name: payload.name.trim(),
      mobile: payload.mobile.trim(),
      address: payload.address.trim(),
      email: payload.email.trim(),
      password: payload.password,
    });
    return res.data;
  },

  // GET /staff/hr/all?skip=&limit=&role=&search=
  listAll: async (params: StaffListParams = {}): Promise<StaffListResponse> => {
    const query: Record<string, string | number> = {
      skip: params.skip ?? 0,
      limit: params.limit ?? 100,
    };
    if (params.role) query.role = params.role;
    if (params.search?.trim()) query.search = params.search.trim();
    const res = await api.get<StaffListResponse | StaffListItem[]>(STAFF_ENDPOINTS.all, {
      params: query,
    });
    const data = res.data;
    if (Array.isArray(data)) return { total: data.length, items: data };
    return { total: data?.total ?? data?.items?.length ?? 0, items: data?.items ?? [] };
  },

  listSupervisors: async (): Promise<HiredStaff[]> => {
    const res = await api.get<HiredStaff[] | { items: HiredStaff[] }>(STAFF_ENDPOINTS.supervisors);
    return Array.isArray(res.data) ? res.data : res.data?.items ?? [];
  },

  getSupervisor: async (id: number | string): Promise<HiredStaff> => {
    const res = await api.get<HiredStaff>(STAFF_ENDPOINTS.supervisor(id));
    return res.data;
  },

  // PATCH /staff/hr/status/{id}  { is_active } -> works for every role
  setStatus: async (id: number | string, is_active: boolean): Promise<StatusResponse> => {
    const res = await api.patch<StatusResponse>(STAFF_ENDPOINTS.status(id), { is_active });
    return res.data;
  },

  // GET /staff/hr/{id}
  getById: async (id: number | string): Promise<StaffDetail> => {
    const res = await api.get<StaffDetail>(STAFF_ENDPOINTS.byId(id));
    return res.data;
  },

  // PATCH /staff/hr/{id} -> updated staff (partial update)
  update: async (id: number | string, payload: UpdateStaffPayload): Promise<StaffDetail> => {
    const res = await api.patch<StaffDetail>(STAFF_ENDPOINTS.byId(id), payload);
    return res.data;
  },

  // DELETE /staff/hr/{id} -> soft delete (200 with body or 204 without)
  remove: async (id: number | string): Promise<{ detail?: string }> => {
    const res = await api.delete<{ detail?: string } | undefined>(STAFF_ENDPOINTS.byId(id));
    return res.data ?? {};
  },
};
