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
}

export interface MyStatusResponse {
  status: string;
  shift_name?: string | null;
  shift_timings?: string | null;
  on_duty_since?: string | null;
  elapsed_minutes: number;
  attendance_record?: AttendanceRecord | null;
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

function getBrowserDeviceMeta(): string {
  if (typeof window === 'undefined') return 'Web Browser';
  const ua = window.navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android Web Browser';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Web Browser';
  if (/Windows/i.test(ua)) return 'Windows Desktop Web';
  if (/Mac/i.test(ua)) return 'Mac Desktop Web';
  return 'Web Browser';
}

export const attendanceService = {
  // Step 1: Punch In (POST /attendance/punch-in)
  punchIn: async (payload?: PunchInPayload): Promise<AttendanceRecord> => {
    const body: PunchInPayload = {
      method: payload?.method || 'SELF_BUTTON',
      device_meta: payload?.device_meta || 'Android Mobile App',
      ...(payload?.qr_code ? { qr_code: payload.qr_code } : {}),
    };
    const res = await api.post<AttendanceRecord>('/attendance/punch-in', body);
    return res.data;
  },

  // Step 2: Read Current Duty Status & Live Timer (GET /attendance/my-status)
  getMyStatus: async (): Promise<MyStatusResponse> => {
    const res = await api.get<MyStatusResponse>('/attendance/my-status');
    return res.data;
  },

  // Step 3: Punch Out (POST /attendance/punch-out)
  punchOut: async (payload?: PunchOutPayload): Promise<AttendanceRecord> => {
    const body: PunchOutPayload = {
      method: payload?.method || 'SELF_BUTTON',
      device_meta: payload?.device_meta || 'Android Mobile App',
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
  getMySummary: async (month: number, year: number): Promise<MonthlySummary> => {
    const res = await api.get<MonthlySummary>('/attendance/my-summary', {
      params: { month, year },
    });
    return res.data;
  },
};

export default attendanceService;
