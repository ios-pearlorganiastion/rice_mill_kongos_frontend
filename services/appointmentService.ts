import api from '../lib/axios';

/**
 * Appointments & Meetings Module (12 endpoints)
 * Source: Postman collection "Kongos Rice Mill CRM - Appointments & Meetings Module"
 *         + APPOINTMENTS_MODULE_FRONTEND_API_DOCS.md
 */
export const APPOINTMENT_ENDPOINTS = {
  availableSlots: '/appointments/available-slots', // GET
  book: '/appointments/book', // POST
  mine: '/appointments/my-appointments', // GET
  cancel: (id: number) => `/appointments/${id}/cancel`, // PATCH (staff)
  reschedule: (id: number) => `/appointments/${id}/reschedule`, // POST (staff request / admin instant)
  adminAll: '/appointments/admin/all', // GET
  adminPending: '/appointments/admin/pending-reschedules', // GET
  adminReview: (id: number) => `/appointments/admin/${id}/review-reschedule`, // POST
  adminBlock: '/appointments/admin/block-slot', // POST
  adminCancel: (id: number) => `/appointments/admin/${id}/cancel`, // PATCH
  adminStatus: (id: number) => `/appointments/admin/${id}/status`, // PATCH
} as const;

export type AppointmentType = 'call' | 'video_call' | 'in_person';
export type AppointmentStatus =
  | 'SCHEDULED'
  | 'RESCHEDULE_REQUESTED'
  | 'BUSY_BLOCKED'
  | 'CANCELLED'
  | 'COMPLETED';

export const APPOINTMENT_TYPES: { value: AppointmentType; label: string; hint: string }[] = [
  { value: 'in_person', label: 'In Office', hint: 'Physical appearance in office' },
  { value: 'video_call', label: 'Video Call', hint: 'Google Meet / Zoom' },
  { value: 'call', label: 'Phone Call', hint: 'Direct telephonic discussion' },
];

export interface TimeSlot {
  slot_index: number;
  start_time: string; // "10:00"
  end_time: string;
  is_available: boolean;
  status: 'AVAILABLE' | 'BOOKED' | 'BUSY_BLOCKED';
  appointment_id?: number | null;
  appointment_type?: AppointmentType | null;
  appointment_type_display?: string | null;
  booked_by_name?: string | null;
  booked_by_role?: string | null;
  purpose?: string | null;
}

export interface AvailableSlotsResponse {
  meeting_date: string;
  slot_duration_minutes: number;
  total_slots: number;
  available_slots: number;
  booked_slots: number;
  busy_blocked_slots: number;
  slots: TimeSlot[];
}

export interface Appointment {
  id: number;
  booked_by_user_id: number;
  booked_by_name: string;
  booked_by_mobile?: string | null;
  staff_role: string;
  staff_role_display: string;
  meeting_date: string;
  start_time: string;
  end_time: string;
  appointment_type: AppointmentType;
  appointment_type_display: string;
  purpose?: string | null;
  status: AppointmentStatus;
  cancelled_by_user_id?: number | null;
  cancelled_by_name?: string | null;
  cancellation_reason?: string | null;
  reschedule_requested_date?: string | null;
  reschedule_requested_start_time?: string | null;
  reschedule_requested_end_time?: string | null;
  reschedule_reason?: string | null;
  reschedule_reviewed_by_id?: number | null;
  reschedule_reviewed_by_name?: string | null;
  reschedule_review_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookAppointmentPayload {
  meeting_date: string;
  start_time: string;
  end_time: string;
  appointment_type: AppointmentType;
  purpose?: string;
}
export interface ReschedulePayload {
  new_meeting_date: string;
  new_start_time: string;
  new_end_time: string;
  reason?: string;
}
export interface AdminReviewReschedulePayload {
  action: 'APPROVE' | 'REJECT';
  notes?: string;
}
export interface AdminBlockSlotPayload {
  meeting_date: string;
  start_time: string;
  end_time: string;
  reason?: string;
}
export interface AdminAppointmentFilters {
  date?: string;
  from_date?: string;
  to_date?: string;
  status?: string;
  staff_role?: string;
}

/** Backend always sends FastAPI `{ detail }` (string, or a list for 422 validation errors). */
export function extractAppointmentError(err: unknown, fallback = 'Something went wrong'): string {
  const e = err as {
    response?: { data?: { detail?: unknown } };
    message?: string;
  };
  const detail = e?.response?.data?.detail;
  if (typeof detail === 'string' && detail) return detail;
  if (Array.isArray(detail)) {
    const msg = detail
      .map((d) => (d && typeof d === 'object' && 'msg' in d ? String((d as { msg: unknown }).msg) : ''))
      .filter(Boolean)
      .join(', ');
    if (msg) return msg;
  }
  return e?.message || fallback;
}

/** Strip empty optional values so we never send "" / undefined fields. */
const clean = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null)) as T;

export const appointmentService = {
  // ---- Staff & general
  getAvailableSlots: async (date: string, slotMinutes = 30) =>
    (await api.get<AvailableSlotsResponse>(APPOINTMENT_ENDPOINTS.availableSlots, {
      params: { date, slot_minutes: slotMinutes },
    })).data,

  book: async (payload: BookAppointmentPayload) =>
    (await api.post<Appointment>(APPOINTMENT_ENDPOINTS.book, clean(payload))).data,

  getMine: async () => (await api.get<Appointment[]>(APPOINTMENT_ENDPOINTS.mine)).data,

  cancelMine: async (id: number, reason?: string) =>
    (await api.patch<Appointment>(APPOINTMENT_ENDPOINTS.cancel(id), clean({ reason }))).data,

  /** Staff => RESCHEDULE_REQUESTED (needs admin approval). Admin => instant move. */
  reschedule: async (id: number, payload: ReschedulePayload) =>
    (await api.post<Appointment>(APPOINTMENT_ENDPOINTS.reschedule(id), clean(payload))).data,

  // ---- Admin / owner
  adminList: async (filters: AdminAppointmentFilters = {}) =>
    (await api.get<Appointment[]>(APPOINTMENT_ENDPOINTS.adminAll, { params: clean(filters) })).data,

  adminPending: async () => (await api.get<Appointment[]>(APPOINTMENT_ENDPOINTS.adminPending)).data,

  adminReview: async (id: number, payload: AdminReviewReschedulePayload) =>
    (await api.post<Appointment>(APPOINTMENT_ENDPOINTS.adminReview(id), clean(payload))).data,

  adminBlockSlot: async (payload: AdminBlockSlotPayload) =>
    (await api.post<Appointment>(APPOINTMENT_ENDPOINTS.adminBlock, clean(payload))).data,

  adminCancel: async (id: number, reason?: string) =>
    (await api.patch<Appointment>(APPOINTMENT_ENDPOINTS.adminCancel(id), clean({ reason }))).data,

  adminUpdateStatus: async (id: number, status: AppointmentStatus) =>
    (await api.patch<Appointment>(APPOINTMENT_ENDPOINTS.adminStatus(id), { status })).data,
};

export default appointmentService;
