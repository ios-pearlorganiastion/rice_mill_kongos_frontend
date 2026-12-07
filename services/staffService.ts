import axios from 'axios';
import api from '../lib/axios';

/**
 * HR Staff Hiring & Onboarding (v2.0)
 *  - POST  /staff/hr/hire-json                    centralized hiring for every role
 *  - GET   /staff/hr/all                          master staff list (skip, limit, role, search)
 *  - GET   /staff/supervisor[/{id}]               supervisor list / profile
 *  - PATCH /staff/hr/status/{id}                  activate / deactivate ANY staff (is_active)
 *  - GET   /staff/hr/{id}                         staff details
 *  - PATCH /staff/hr/{id}                         update staff (profile, KYC images, bank, dept/desg)
 *  - PATCH /staff/hr/{id}/mapping                 quick-assign department & designation
 *  - DELETE /staff/hr/{id}                        soft-delete staff
 */
export const STAFF_ENDPOINTS = {
  hire: '/staff/hr/hire-json',
  all: '/staff/hr/all',
  supervisors: '/staff/supervisor',
  supervisor: (id: number | string) => `/staff/supervisor/${id}`,
  byId: (id: number | string) => `/staff/hr/${id}`,
  status: (id: number | string) => `/staff/hr/status/${id}`,
  mapping: (id: number | string) => `/staff/hr/${id}/mapping`,
} as const;

/** Image rules enforced by the backend (magic-byte check, JPG/PNG/WEBP, <= 2 MB). */
export const KYC_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const KYC_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImageFile(file: File): string | null {
  if (!KYC_IMAGE_TYPES.includes(file.type)) return 'Only JPG, PNG or WEBP images are allowed.';
  if (file.size > KYC_IMAGE_MAX_BYTES) return 'Image must be 2 MB or smaller.';
  return null;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

/** ifsc_code: ^[A-Z]{4}0[A-Z0-9]{6}$ (auto-uppercased); account_number: 6-30 alphanumeric. */
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
export const ACCOUNT_REGEX = /^[A-Za-z0-9]{6,30}$/;

/** Shared KYC + bank + mapping fields (all optional). Images are Base64 data URIs. */
export interface StaffExtras {
  profile_pic?: string;
  aadhar_image?: string;
  pan_card_image?: string;
  bank_name?: string;
  account_number?: string;
  ifsc_code?: string;
  department_id?: number | null;
  designation_id?: number | null;
}

export interface StaffExtraFields {
  aadhar_image_url?: string | null;
  pan_card_image_url?: string | null;
  bank_name?: string | null;
  account_number?: string | null;
  ifsc_code?: string | null;
  department_id?: number | null;
  department_name?: string | null;
  designation_id?: number | null;
  designation_name?: string | null;
}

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

export interface HireStaffPayload extends StaffExtras {
  role: HireRole;
  name: string;
  mobile: string;
  address: string;
  email: string;
  password?: string;
}

export interface HiredStaff extends StaffExtraFields {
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

export interface StaffListItem extends StaffExtraFields {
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
  department_id?: number;
  designation_id?: number;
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
export interface StaffDetail extends StaffExtraFields {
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
export interface UpdateStaffPayload extends StaffExtras {
  name?: string;
  mobile?: string;
  address?: string;
  email?: string;
  password?: string;
}

export interface MappingPayload {
  department_id: number | null;
  designation_id: number | null;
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
    const body: Record<string, unknown> = {
      role: payload.role,
      name: payload.name.trim(),
      mobile: payload.mobile.trim(),
      address: payload.address.trim(),
      email: payload.email.trim(),
    };
    if (payload.password) body.password = payload.password;
    // Optional KYC / bank / mapping: only send what was actually filled in
    const optional: (keyof StaffExtras)[] = [
      'profile_pic', 'aadhar_image', 'pan_card_image', 'bank_name', 'account_number',
      'ifsc_code', 'department_id', 'designation_id',
    ];
    for (const k of optional) {
      const v = payload[k];
      if (v !== undefined && v !== null && v !== '') body[k] = v;
    }
    const res = await api.post<HiredStaff>(STAFF_ENDPOINTS.hire, body);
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
    if (params.department_id) query.department_id = params.department_id;
    if (params.designation_id) query.designation_id = params.designation_id;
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

  // PATCH /staff/hr/{id}/mapping -> quick assign department & designation
  updateMapping: async (id: number | string, payload: MappingPayload): Promise<StaffDetail> => {
    const res = await api.patch<StaffDetail>(STAFF_ENDPOINTS.mapping(id), payload);
    return res.data;
  },

  // DELETE /staff/hr/{id} -> soft delete (200 with body or 204 without)
  remove: async (id: number | string): Promise<{ detail?: string }> => {
    const res = await api.delete<{ detail?: string } | undefined>(STAFF_ENDPOINTS.byId(id));
    return res.data ?? {};
  },
};
