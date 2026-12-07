import axios from 'axios';
import api from '../lib/axios';

export interface PunchInPayload {
  method?: string;
  device_meta?: string;
  qr_code?: string;
}

export interface PunchOutPayload {
  method?: string;
  device_meta?: string;
  qr_code?: string;
}

/** Entry / exit GPS fix returned with selfie attendance (Cloudinary selfie + live GPS). */
export interface AttendanceLocation {
  latitude: number | null;
  longitude: number | null;
  accuracy_meters?: number | null;
  address?: string | null;
  google_maps_url?: string | null;
}

export interface AttendanceRecord {
  id: number;
  user_id: number;
  user_name: string;
  user_role?: string;
  user_mobile?: string;
  shift_name?: string | null;
  attendance_date: string;
  punch_in_time: string;
  punch_out_time?: string | null;
  punch_in_method?: string | null;
  punch_out_method?: string | null;
  qr_location_code?: string | null;
  qr_location_name?: string | null;
  gross_duration_minutes?: number;
  net_duration_minutes?: number;
  late_minutes?: number;
  overtime_minutes?: number;
  status: string;
  marked_by_name?: string | null;
  manual_reason?: string | null;
  // Selfie + GPS proof (Cloudinary HTTPS URLs)
  punch_in_selfie_url?: string | null;
  punch_out_selfie_url?: string | null;
  punch_in_location?: AttendanceLocation | null;
  punch_out_location?: AttendanceLocation | null;
  punch_in_google_maps_url?: string | null;
  punch_out_google_maps_url?: string | null;
  google_maps_url?: string | null;
}

export interface MyStatusResponse {
  status: string;
  shift_name?: string | null;
  shift_timings?: string | null;
  on_duty_since?: string | null;
  elapsed_minutes: number;
  attendance_record?: AttendanceRecord | null;
  // /attendance/my-status is an alias of /attendance/dashboard, so these may be present too.
  can_punch_in?: boolean;
  can_punch_out?: boolean;
  punch_in_display?: string;
  punch_out_display?: string;
  is_live_counting?: boolean;
  todays_working_seconds?: number;
  todays_working_formatted?: string;
}

/** GET /attendance/dashboard - any role, daily 12:00 AM IST cycle, shift-free. */
export type DashboardAttendanceStatus =
  | 'NOT_CHECKED_IN'
  | 'ON_DUTY'
  | 'PRESENT'
  | 'HALF_DAY'
  | 'INCOMPLETE'
  | 'ABSENT';

export interface AttendanceDashboard {
  attendance_date: string;
  cycle_start: string;
  cycle_end: string;
  user_id: number;
  user_name: string;
  role: string;
  status: DashboardAttendanceStatus | string;
  can_punch_in: boolean;
  can_punch_out: boolean;
  punch_in_time: string | null;
  punch_out_time: string | null;
  punch_in_selfie_url?: string | null;
  punch_out_selfie_url?: string | null;
  punch_in_location?: AttendanceLocation | null;
  punch_out_location?: AttendanceLocation | null;
  punch_in_display: string; // "12:30 PM" or "N/A"
  punch_out_display: string; // "06:30 PM" or "N/A"
  is_live_counting: boolean;
  todays_working_seconds: number;
  todays_working_minutes: number;
  todays_working_hours: number;
  todays_working_formatted: string; // "02h 15m 30s"
  server_time: string;
}

export interface MonthlySummary {
  month: number;
  year: number;
  total_calendar_days: number;
  present_days: number;
  absent_days: number;
  half_days: number;
  late_arrivals: number;
  total_net_hours: number;
  overtime_hours: number;
}

// ---------------------------------------------------------------------------
// HR & ADMIN ATTENDANCE (owner / admin / hr roles)
// Dates: YYYY-MM-DD, times: 24h HH:MM  (QR location APIs intentionally skipped)
// ---------------------------------------------------------------------------
export type PunchMethod = 'QR_SCAN' | 'SELF_BUTTON' | 'HR_MANUAL' | 'SELFIE_GPS';
export type AttendanceStatus = 'PRESENT' | 'HALF_DAY' | 'ABSENT' | 'ON_DUTY' | 'OFF_DUTY';
export type ManualEntryAction = 'FULL_DAY_RECORD' | 'PUNCH_IN' | 'PUNCH_OUT';

export interface HrDashboard {
  date: string;
  total_active_staff: number;
  on_duty_count: number;
  not_checked_in_count: number;
  late_arrivals_count: number;
  off_duty_completed_count: number;
  qr_scan_punches_count: number;
  self_button_punches_count: number;
  hr_manual_punches_count: number;
}

export interface HrRecordsParams {
  date?: string;
  role?: string;
  search?: string;
  method?: PunchMethod | '';
  status?: AttendanceStatus | '';
  skip?: number;
  limit?: number; // default 50, max 200
}

export interface HrAttendanceRecord {
  id: number;
  user_id: number;
  user_name: string;
  user_role?: string;
  attendance_date: string;
  punch_in_time?: string | null;
  punch_out_time?: string | null;
  punch_in_method?: string | null;
  punch_out_method?: string | null;
  punch_in_selfie_url?: string | null;
  punch_out_selfie_url?: string | null;
  punch_in_location?: AttendanceLocation | null;
  punch_out_location?: AttendanceLocation | null;
  punch_in_google_maps_url?: string | null;
  punch_out_google_maps_url?: string | null;
  status: string;
  is_late?: boolean;
  late_minutes?: number;
  net_working_minutes?: number;
  overtime_minutes?: number;
}

export interface HrRecordsResponse {
  total: number;
  skip: number;
  limit: number;
  records: HrAttendanceRecord[];
}

export interface ManualEntryPayload {
  target_user_id: number;
  attendance_date: string;
  action: ManualEntryAction;
  punch_in_time?: string;
  punch_out_time?: string;
  status: 'PRESENT' | 'HALF_DAY' | 'ON_DUTY';
  reason: string; // mandatory, min 3 chars
}

export interface Shift {
  id: number;
  name: string;
  code: string;
  start_time: string;
  end_time: string;
  is_overnight: boolean;
  grace_period_minutes: number;
  break_duration_minutes: number;
  full_day_minimum_minutes: number;
  half_day_minimum_minutes: number;
  is_active: boolean;
}

export type ShiftCreatePayload = Omit<Shift, 'id' | 'is_active'>;

/** PATCH /attendance/hr/shifts/{id} - every field optional */
export type ShiftUpdatePayload = Partial<Omit<Shift, 'id' | 'code'>>;

/** GET /attendance/hr/shift-assignments row (extra display fields are optional) */
export interface ShiftAssignment {
  id: number;
  user_id: number;
  user_name?: string | null;
  user_role?: string | null;
  shift_id: number;
  shift_name?: string | null;
  shift_code?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  effective_from: string;
  effective_to: string | null;
  is_active?: boolean;
}

export interface ShiftAssignmentPayload {
  user_id: number;
  shift_id: number;
  effective_from: string;
  effective_to: string | null;
}

export interface ShiftAssignmentResponse {
  success: boolean;
  message: string;
}

export interface StatementGeneratePayload {
  month: number;
  year: number;
  title?: string;
}

export interface StatementItem {
  id: number;
  user_id: number;
  user_name: string;
  user_role?: string;
  present_days: number;
  absent_days: number;
  half_days: number;
  approved_paid_leaves: number;
  overtime_hours: number;
  total_working_hours: number;
  payable_days: number;
  notes?: string | null;
}

export interface MonthlyStatement {
  id: number;
  month: number;
  year: number;
  title: string;
  status: string; // DRAFT on generation
  generated_by_name?: string | null;
  approved_by_name?: string | null;
  submitted_at?: string | null;
  created_at: string;
  items: StatementItem[];
}

/** Turns FastAPI/axios errors into the messages the guide asks for (400/401/403/404). */
export function extractAttendanceError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d: { loc?: unknown[]; msg?: string }) =>
          `${Array.isArray(d.loc) ? d.loc[d.loc.length - 1] + ': ' : ''}${d.msg ?? ''}`,
        )
        .join(', ');
    }
    if (status === 401) return 'Session expired. Please login again.';
    if (status === 403) return 'You do not have HR/Admin permissions.';
    if (status === 404) return 'Selected employee or shift not found.';
    if (!err.response) return 'Cannot reach the server. Check your connection.';
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred';
}

function getBrowserDeviceMeta(): string {
  if (typeof window === 'undefined') return 'Web Browser';
  const ua = window.navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android Web Browser';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Web Browser';
  if (/Windows/i.test(ua)) return 'Windows Desktop Web';
  if (/Mac/i.test(ua)) return 'Mac Desktop Web';
  return 'Web Browser';
}

export interface SelfiePunchGps {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
}

export const attendanceService = {
  // POST /attendance/selfie/punch-in | /attendance/selfie/punch-out  (multipart/form-data)
  // Selfie goes to Cloudinary (JPG/PNG/WEBP, <= 2 MB). The shared axios client defaults to JSON,
  // so Content-Type is overridden here; the browser adds the multipart boundary itself.
  selfiePunch: async (
    mode: 'punch-in' | 'punch-out',
    selfie: Blob,
    gps: SelfiePunchGps,
    address?: string,
  ): Promise<AttendanceRecord> => {
    const form = new FormData();
    form.append('selfie', selfie, `${mode}-${Date.now()}.jpg`);
    form.append('latitude', String(gps.latitude));
    form.append('longitude', String(gps.longitude));
    if (gps.accuracy != null) form.append('accuracy_meters', String(Math.round(gps.accuracy)));
    if (address) form.append('location_address', address);
    form.append('device_meta', getBrowserDeviceMeta().slice(0, 120));
    const res = await api.post<AttendanceRecord>(`/attendance/selfie/${mode}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return res.data;
  },

  // JSON fallback Punch In (POST /attendance/punch-in)
  punchIn: async (payload?: PunchInPayload): Promise<AttendanceRecord> => {
    const body: PunchInPayload = {
      method: payload?.method || 'SELF_BUTTON',
      ...(payload?.device_meta ? { device_meta: payload.device_meta } : {}),
      ...(payload?.qr_code ? { qr_code: payload.qr_code } : {}),
    };
    const res = await api.post<AttendanceRecord>('/attendance/punch-in', body);
    return res.data;
  },

  // Any-role dashboard: 12 AM IST cycle, "N/A" punch times, selfies, GPS, live working hours (GET /attendance/dashboard)
  getDashboard: async (): Promise<AttendanceDashboard> => {
    const res = await api.get<AttendanceDashboard>('/attendance/dashboard');
    return res.data;
  },

  // Step 2: Read Current Duty Status & Live Timer (GET /attendance/my-status)
  getMyStatus: async (): Promise<MyStatusResponse> => {
    const res = await api.get<MyStatusResponse>('/attendance/my-status');
    return res.data;
  },

  // JSON fallback Punch Out (POST /attendance/punch-out)
  punchOut: async (payload?: PunchOutPayload): Promise<AttendanceRecord> => {
    const body: PunchOutPayload = {
      method: payload?.method || 'SELF_BUTTON',
      ...(payload?.device_meta ? { device_meta: payload.device_meta } : {}),
      ...(payload?.qr_code ? { qr_code: payload.qr_code } : {}),
    };
    const res = await api.post<AttendanceRecord>('/attendance/punch-out', body);
    return res.data;
  },

  // Step 4: Personal Attendance History (GET /attendance/my-history)
  getMyHistory: async (skip = 0, limit = 30): Promise<AttendanceRecord[]> => {
    const res = await api.get<AttendanceRecord[]>('/attendance/my-history', {
      params: { skip, limit },
    });
    return res.data;
  },

  // Step 5: Monthly Attendance Summary (GET /attendance/my-summary)
  getMySummary: async (month?: number, year?: number): Promise<MonthlySummary> => {
    const res = await api.get<MonthlySummary>('/attendance/my-summary', {
      params: month && year ? { month, year } : undefined,
    });
    return res.data;
  },

  // ===================== HR & ADMIN =====================

  // 1. GET /attendance/hr/dashboard?target_date=YYYY-MM-DD (defaults to today on server)
  getHrDashboard: async (targetDate?: string): Promise<HrDashboard> => {
    const res = await api.get<HrDashboard>('/attendance/hr/dashboard', {
      params: targetDate ? { target_date: targetDate } : undefined,
    });
    return res.data;
  },

  // 2. GET /attendance/hr/records  (empty filters are not sent)
  getHrRecords: async (params: HrRecordsParams = {}): Promise<HrRecordsResponse> => {
    const clean: Record<string, string | number> = {};
    (Object.keys(params) as (keyof HrRecordsParams)[]).forEach((k) => {
      const v = params[k];
      if (v !== undefined && v !== null && v !== '') clean[k] = v as string | number;
    });
    const res = await api.get<HrRecordsResponse>('/attendance/hr/records', { params: clean });
    return res.data;
  },

  // 3. POST /attendance/hr/manual-entry
  createManualEntry: async (payload: ManualEntryPayload): Promise<unknown> => {
    const res = await api.post('/attendance/hr/manual-entry', payload);
    return res.data;
  },

  // 4. GET /attendance/hr/shifts
  getShifts: async (): Promise<Shift[]> => {
    const res = await api.get<Shift[]>('/attendance/hr/shifts');
    return res.data;
  },

  // 5. POST /attendance/hr/shifts  (400 "Shift code already exists")
  createShift: async (payload: ShiftCreatePayload): Promise<Shift> => {
    const res = await api.post<Shift>('/attendance/hr/shifts', payload);
    return res.data;
  },

  // PATCH /attendance/hr/shifts/{id}  (HR / Admin / Owner edit timings, grace, break, min hours)
  updateShift: async (id: number, payload: ShiftUpdatePayload): Promise<Shift> => {
    const res = await api.patch<Shift>(`/attendance/hr/shifts/${id}`, payload);
    return res.data;
  },

  // GET /attendance/hr/shift-assignments?user_id=
  getShiftAssignments: async (params: { user_id?: number } = {}): Promise<ShiftAssignment[]> => {
    const res = await api.get<ShiftAssignment[] | { items: ShiftAssignment[] }>(
      '/attendance/hr/shift-assignments',
      { params },
    );
    return Array.isArray(res.data) ? res.data : res.data?.items ?? [];
  },

  // DELETE /attendance/hr/shift-assignments/{id}  (employee reverts to Shift-Free)
  deleteShiftAssignment: async (id: number): Promise<{ message?: string }> => {
    const res = await api.delete<{ message?: string } | undefined>(`/attendance/hr/shift-assignments/${id}`);
    return res.data ?? {};
  },

  // 6. POST /attendance/hr/shift-assignments  (effective_to: null = permanent)
  assignShift: async (payload: ShiftAssignmentPayload): Promise<ShiftAssignmentResponse> => {
    const res = await api.post<ShiftAssignmentResponse>('/attendance/hr/shift-assignments', payload);
    return res.data;
  },

  // 7. POST /attendance/hr/statements/generate  (creates a DRAFT statement)
  generateStatement: async (payload: StatementGeneratePayload): Promise<MonthlyStatement> => {
    const res = await api.post<MonthlyStatement>('/attendance/hr/statements/generate', payload);
    return res.data;
  },
};

export default attendanceService;
