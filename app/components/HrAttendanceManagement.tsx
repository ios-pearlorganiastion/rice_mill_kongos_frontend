'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Loader2,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  UserCog,
  Trash2,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { ModalPortal } from './ModalPortal';
import {
  attendanceService,
  extractAttendanceError,
  type AttendanceStatus,
  type HrAttendanceRecord,
  type HrDashboard,
  type ManualEntryAction,
  type MonthlyStatement,
  type PunchMethod,
  type Shift,
  type ShiftAssignment,
} from '../../services/attendanceService';
import { staffService, type StaffListItem } from '../../services/staffService';
import { MapLink, SelfieThumb, resolveMapUrl } from './AttendanceProof';
import { ConfirmDialog } from './hr/HrUi';

/* ----------------------------- helpers ----------------------------- */

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-950 dark:text-white placeholder:text-slate-600 placeholder:font-normal dark:placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30';
const labelCls = 'block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5';
const cardCls =
  'bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 shadow-xs';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// Local-time YYYY-MM-DD (toISOString would shift the day for IST users)
function toYmd(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function fmtTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function fmtMinutes(min?: number | null): string {
  if (min === undefined || min === null) return '—';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function fmt12h(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h)) return hhmm;
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(m || 0).padStart(2, '0')} ${ap}`;
}

function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const STATUS_STYLE: Record<string, string> = {
  PRESENT: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400',
  ON_DUTY: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 animate-pulse',
  HALF_DAY: 'bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-400',
  ABSENT: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400',
  OFF_DUTY: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
        STATUS_STYLE[status] || 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
      }`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}

function ErrorBox({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-medium">
      <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
      <span>{text}</span>
    </div>
  );
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <ModalPortal onClose={onClose}>
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
        <div
          className={`bg-white dark:bg-[#111726] rounded-3xl w-full ${
            wide ? 'max-w-lg' : 'max-w-md'
          } border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 my-auto`}
        >
          <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{title}</h3>
              {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </ModalPortal>
  );
}

/* ------------------- employee autocomplete (GET /staff/hr/all) ------------------- */

function EmployeePicker({
  value,
  onChange,
}: {
  value: StaffListItem | null;
  onChange: (u: StaffListItem | null) => void;
}) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<StaffListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    if (value) return;
    const id = setTimeout(async () => {
      const mine = ++seq.current;
      setLoading(true);
      try {
        const res = await staffService.listAll({ skip: 0, limit: 20, search: q || undefined });
        if (mine === seq.current) setItems(res.items.filter((u) => u.is_active !== false));
      } catch {
        if (mine === seq.current) setItems([]);
      } finally {
        if (mine === seq.current) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [q, value]);

  if (value) {
    return (
      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/30 text-xs">
        <div>
          <div className="font-bold text-slate-900 dark:text-white">{value.full_name}</div>
          <div className="text-[11px] text-slate-500">
            {value.role_display || value.role} · {value.mobile}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search by name, username or phone"
          className={`${inputCls} pl-9`}
        />
      </div>
      {open && (
        <div className="absolute z-10 mt-1 w-full max-h-52 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg">
          {loading && (
            <div className="p-3 text-xs text-slate-400 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching…
            </div>
          )}
          {!loading && items.length === 0 && (
            <div className="p-3 text-xs text-slate-400">No employees found</div>
          )}
          {items.map((u) => (
            <button
              type="button"
              key={u.user_id}
              onClick={() => {
                onChange(u);
                setOpen(false);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-700/60 cursor-pointer"
            >
              <div className="text-xs font-semibold text-slate-900 dark:text-white">{u.full_name}</div>
              <div className="text-[11px] text-slate-500">
                {u.role_display || u.role} · {u.mobile}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------- 1. DASHBOARD ----------------------------- */

function DashboardTab({ primary }: { primary: string }) {
  const [date, setDate] = useState(toYmd(new Date()));
  const [data, setData] = useState<HrDashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        setData(await attendanceService.getHrDashboard(date));
      } catch (e) {
        setError(extractAttendanceError(e));
      } finally {
        setLoading(false);
      }
    },
    [date],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  // Auto-refresh every 60s, only while viewing today
  useEffect(() => {
    if (date !== toYmd(new Date())) return;
    const id = setInterval(() => load(true), 60000);
    return () => clearInterval(id);
  }, [date, load]);

  const kpis = data
    ? [
        { label: 'Total Active Staff', value: data.total_active_staff, Icon: Users, tone: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400' },
        { label: 'Currently On Duty', value: data.on_duty_count, Icon: UserCheck, tone: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' },
        { label: 'Not Checked In', value: data.not_checked_in_count, Icon: UserX, tone: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400' },
        { label: 'Late Arrivals', value: data.late_arrivals_count, Icon: Clock, tone: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400' },
      ]
    : [];

  const methodTotal = data
    ? data.qr_scan_punches_count + data.self_button_punches_count + data.hr_manual_punches_count
    : 0;
  const methods = data
    ? [
        { label: 'QR Scan', value: data.qr_scan_punches_count, color: '#0d9488' },
        { label: 'Self Button', value: data.self_button_punches_count, color: '#6366f1' },
        { label: 'HR Manual', value: data.hr_manual_punches_count, color: '#f59e0b' },
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={`${inputCls} w-auto`} />
          <button type="button" onClick={() => setDate(toYmd(new Date()))} className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            Today
          </button>
        </div>
        <button type="button" onClick={() => load()} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 cursor-pointer" title="Refresh">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <ErrorBox text={error} />

      {loading && !data ? (
        <div className="py-10 flex justify-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map(({ label, value, Icon, tone }) => (
              <div key={label} className={`${cardCls} p-5 space-y-2`}>
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="text-xs font-semibold">{label}</span>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${tone}`}><Icon className="w-4 h-4" /></div>
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`${cardCls} p-5 space-y-3`}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Punch Method Breakdown</h3>
              {methodTotal === 0 ? (
                <p className="text-xs text-slate-400">No punches recorded for {data.date}.</p>
              ) : (
                <>
                  <div className="flex h-3 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {methods.map((m) => (
                      <div key={m.label} style={{ width: `${(m.value / methodTotal) * 100}%`, backgroundColor: m.color }} />
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    {methods.map((m) => (
                      <div key={m.label} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                          {m.label}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {m.value} <span className="text-slate-400 font-normal">({Math.round((m.value / methodTotal) * 100)}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className={`${cardCls} p-5 space-y-3`}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Shift Completion</h3>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 dark:text-white">{data.off_duty_completed_count}</span>
                <span className="text-xs text-slate-500">staff completed shift (punched in & out)</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${data.total_active_staff ? (data.off_duty_completed_count / data.total_active_staff) * 100 : 0}%`,
                    backgroundColor: primary,
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-400">Data for {data.date}{date === toYmd(new Date()) ? ' · auto-refreshes every 60s' : ''}</p>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ----------------------------- Manual entry modal ----------------------------- */

function ManualEntryModal({
  presetUser,
  presetDate,
  onClose,
  onDone,
}: {
  presetUser?: StaffListItem | null;
  presetDate?: string;
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [user, setUser] = useState<StaffListItem | null>(presetUser || null);
  const [date, setDate] = useState(presetDate || toYmd(new Date()));
  const [action, setAction] = useState<ManualEntryAction>('FULL_DAY_RECORD');
  const [inTime, setInTime] = useState('08:00');
  const [outTime, setOutTime] = useState('18:00');
  const [status, setStatus] = useState<'PRESENT' | 'HALF_DAY' | 'ON_DUTY'>('PRESENT');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const needIn = action !== 'PUNCH_OUT';
  const needOut = action !== 'PUNCH_IN';
  const reasonOk = reason.trim().length >= 3;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return setError('Please select an employee.');
    if (!reasonOk) return setError('Reason must be at least 3 characters.');
    if (needIn && !inTime) return setError('Punch In time is required.');
    if (needOut && !outTime) return setError('Punch Out time is required.');
    setSaving(true);
    setError('');
    try {
      await attendanceService.createManualEntry({
        target_user_id: user.user_id,
        attendance_date: date,
        action,
        ...(needIn ? { punch_in_time: inTime } : {}),
        ...(needOut ? { punch_out_time: outTime } : {}),
        status,
        reason: reason.trim(),
      });
      onDone('Manual attendance entry recorded successfully.');
    } catch (err) {
      setError(extractAttendanceError(err));
    } finally {
      setSaving(false);
    }
  };

  const radio = (v: ManualEntryAction, label: string) => (
    <label key={v} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
      <input type="radio" name="manual-action" checked={action === v} onChange={() => setAction(v)} />
      {label}
    </label>
  );

  return (
    <Modal title="Manual Attendance Entry" subtitle="Recorded as HR_MANUAL and saved in the audit log" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Employee *</label>
          <EmployeePicker value={user} onChange={setUser} />
        </div>
        <div>
          <label className={labelCls}>Attendance Date *</label>
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Entry Type</label>
          <div className="flex flex-wrap gap-4">
            {radio('FULL_DAY_RECORD', 'Complete Day')}
            {radio('PUNCH_IN', 'Punch In Only')}
            {radio('PUNCH_OUT', 'Punch Out Only')}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Punch In Time</label>
            <input type="time" disabled={!needIn} value={inTime} onChange={(e) => setInTime(e.target.value)} className={`${inputCls} disabled:opacity-40`} />
          </div>
          <div>
            <label className={labelCls}>Punch Out Time</label>
            <input type="time" disabled={!needOut} value={outTime} onChange={(e) => setOutTime(e.target.value)} className={`${inputCls} disabled:opacity-40`} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'PRESENT' | 'HALF_DAY' | 'ON_DUTY')} className={inputCls}>
            <option value="PRESENT">PRESENT</option>
            <option value="HALF_DAY">HALF_DAY</option>
            <option value="ON_DUTY">ON_DUTY</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Reason for Manual Entry *</label>
          <textarea
            rows={3}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Phone battery dead; verified in person at mill gate."
            className={inputCls}
          />
          <div className="text-[10px] text-right text-slate-400">{reason.length}/300</div>
        </div>
        <ErrorBox text={error} />
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={saving || !reasonOk || !user} className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer flex items-center gap-2">
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Entry
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ----------------------------- Assign shift modal ----------------------------- */

function AssignShiftModal({
  shifts,
  presetUser,
  presetShiftId,
  onClose,
  onDone,
}: {
  shifts: Shift[];
  presetUser?: StaffListItem | null;
  presetShiftId?: number;
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const active = shifts.filter((s) => s.is_active);
  const [user, setUser] = useState<StaffListItem | null>(presetUser || null);
  const [shiftId, setShiftId] = useState<number | ''>(presetShiftId ?? active[0]?.id ?? '');
  const [from, setFrom] = useState(toYmd(new Date()));
  const [hasEnd, setHasEnd] = useState(false);
  const [to, setTo] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return setError('Please select an employee.');
    if (shiftId === '') return setError('Please select a shift.');
    if (hasEnd && (!to || to < from)) return setError('End date must be on or after the start date.');
    setSaving(true);
    setError('');
    try {
      const res = await attendanceService.assignShift({
        user_id: user.user_id,
        shift_id: Number(shiftId),
        effective_from: from,
        effective_to: hasEnd ? to : null,
      });
      onDone(res.message || 'Shift assigned successfully.');
    } catch (err) {
      setError(extractAttendanceError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Assign Shift" subtitle="Used to calculate on-time / late punches" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Employee *</label>
          <EmployeePicker value={user} onChange={setUser} />
        </div>
        <div>
          <label className={labelCls}>Shift *</label>
          <select value={shiftId} onChange={(e) => setShiftId(e.target.value ? Number(e.target.value) : '')} className={inputCls}>
            {active.length === 0 && <option value="">No active shifts</option>}
            {active.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({fmt12h(s.start_time)} – {fmt12h(s.end_time)})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Effective From *</label>
          <input type="date" required value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={hasEnd} onChange={(e) => setHasEnd(e.target.checked)} /> Has end date (temporary roster)
        </label>
        {hasEnd && (
          <div>
            <label className={labelCls}>Effective To</label>
            <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inputCls} />
          </div>
        )}
        <ErrorBox text={error} />
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={saving || active.length === 0} className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer flex items-center gap-2">
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Assign Shift
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ----------------------------- 2. RECORDS ----------------------------- */

const ROLE_OPTIONS = [
  ['', 'All Roles'],
  ['supervisor', 'Supervisor'],
  ['weighbridge', 'Weighbridge'],
  ['gate_guard', 'Gate Guard'],
  ['godown_incharge', 'Godown Incharge'],
  ['checker', 'Quality Checker'],
  ['accounts', 'Accounts'],
  ['labor_contractor', 'Labor Contractor'],
  ['hr', 'HR'],
];

function RecordsTab({
  shifts,
  onToast,
  onShiftsChanged,
}: {
  shifts: Shift[];
  onToast: (t: 'success' | 'error', text: string) => void;
  onShiftsChanged: () => void;
}) {
  const [date, setDate] = useState(toYmd(new Date()));
  const [role, setRole] = useState('');
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [method, setMethod] = useState<PunchMethod | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);

  const [records, setRecords] = useState<HrAttendanceRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [manualOpen, setManualOpen] = useState(false);
  const [assignFor, setAssignFor] = useState<HrAttendanceRecord | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError('');
    try {
      const res = await attendanceService.getHrRecords({
        date, role, status, method, search, skip: page * pageSize, limit: pageSize,
      });
      if (mine !== seq.current) return;
      setRecords(res.records);
      setTotal(res.total);
    } catch (e) {
      if (mine === seq.current) setError(extractAttendanceError(e));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [date, role, status, method, search, page, pageSize]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Exports ALL rows matching current filters (pages through API, 200 per call)
  const exportCsv = async () => {
    setExporting(true);
    try {
      const all: HrAttendanceRecord[] = [];
      let skip = 0;
      for (;;) {
        const res = await attendanceService.getHrRecords({ date, role, status, method, search, skip, limit: 200 });
        all.push(...res.records);
        skip += 200;
        if (all.length >= res.total || res.records.length === 0) break;
      }
      downloadCsv(`attendance-${date}.csv`, [
        ['Employee', 'Role', 'Date', 'Punch In', 'Punch Out', 'In Method', 'Out Method', 'Status', 'Late', 'Late Minutes', 'Net Hours', 'Overtime Minutes'],
        ...all.map((r) => [
          r.user_name, r.user_role, r.attendance_date, fmtTime(r.punch_in_time), fmtTime(r.punch_out_time),
          r.punch_in_method, r.punch_out_method, r.status, r.is_late ? 'Yes' : 'No', r.late_minutes ?? 0,
          fmtMinutes(r.net_working_minutes), r.overtime_minutes ?? 0,
        ]),
      ]);
    } catch (e) {
      onToast('error', extractAttendanceError(e));
    } finally {
      setExporting(false);
    }
  };

  const sel = `${inputCls} w-auto`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(0); }} className={sel} />
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }} className={sel}>
          {ROLE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={status} onChange={(e) => { setStatus(e.target.value as AttendanceStatus | ''); setPage(0); }} className={sel}>
          <option value="">All Status</option>
          {['PRESENT', 'HALF_DAY', 'ON_DUTY', 'OFF_DUTY', 'ABSENT'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={method} onChange={(e) => { setMethod(e.target.value as PunchMethod | ''); setPage(0); }} className={sel}>
          <option value="">All Methods</option>
          {['SELFIE_GPS', 'SELF_BUTTON', 'QR_SCAN', 'HR_MANUAL'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search name or phone" className={`${inputCls} pl-9`} />
        </div>
        <button type="button" onClick={exportCsv} disabled={exporting || total === 0} className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer">
          {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />} Export CSV
        </button>
        <button type="button" onClick={() => setManualOpen(true)} className="px-3.5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Manual Attendance Entry
        </button>
      </div>

      <ErrorBox text={error} />

      <div className={`${cardCls} overflow-x-auto`}>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
              {['Employee', 'Role', 'Punch In', 'Punch Out', 'Method', 'Selfie In', 'Selfie Out', 'GPS', 'Status', 'Late?', 'Net Hours', ''].map((h) => (
                <th key={h} className="p-3 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
            {loading && records.length === 0 && (
              <tr><td colSpan={12} className="p-8 text-center text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline" /></td></tr>
            )}
            {!loading && records.length === 0 && !error && (
              <tr><td colSpan={12} className="p-8 text-center text-slate-400">No attendance records found for these filters.</td></tr>
            )}
            {records.map((r) => (
              <tr key={r.id} className="hover:bg-violet-50/30 dark:hover:bg-slate-800/40">
                <td className="p-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{r.user_name}</td>
                <td className="p-3 capitalize whitespace-nowrap">{(r.user_role || '—').replace('_', ' ')}</td>
                <td className="p-3 font-mono whitespace-nowrap">{fmtTime(r.punch_in_time)}</td>
                <td className="p-3 font-mono whitespace-nowrap">{fmtTime(r.punch_out_time)}</td>
                <td className="p-3 whitespace-nowrap text-[11px]">{r.punch_in_method || '—'}</td>
                <td className="p-3"><SelfieThumb url={r.punch_in_selfie_url} label={`${r.user_name} · entry`} /></td>
                <td className="p-3"><SelfieThumb url={r.punch_out_selfie_url} label={`${r.user_name} · exit`} /></td>
                <td className="p-3 whitespace-nowrap">
                  <div className="flex flex-col gap-0.5">
                    <MapLink url={resolveMapUrl(r, 'in')} label="Entry" />
                    {resolveMapUrl(r, 'out') && <MapLink url={resolveMapUrl(r, 'out')} label="Exit" />}
                  </div>
                </td>
                <td className="p-3"><StatusBadge status={r.status} /></td>
                <td className="p-3 whitespace-nowrap">
                  {r.is_late ? <span className="text-amber-600 dark:text-amber-400 font-semibold">{r.late_minutes ?? 0} min</span> : <span className="text-slate-400">No</span>}
                </td>
                <td className="p-3 font-mono whitespace-nowrap">{fmtMinutes(r.net_working_minutes)}</td>
                <td className="p-3 text-right">
                  <button type="button" onClick={() => setAssignFor(r)} className="text-[11px] font-semibold text-teal-600 hover:underline cursor-pointer whitespace-nowrap">
                    Assign Shift
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>{total} record{total === 1 ? '' : 's'}</span>
        <div className="flex items-center gap-2">
          <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }} className={`${inputCls} w-auto py-1.5`}>
            {[25, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
          </select>
          <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer">Previous</button>
          <span>Page {page + 1} of {totalPages}</span>
          <button type="button" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer">Next</button>
        </div>
      </div>

      {manualOpen && (
        <ManualEntryModal
          presetDate={date}
          onClose={() => setManualOpen(false)}
          onDone={(msg) => { setManualOpen(false); onToast('success', msg); load(); }}
        />
      )}
      {assignFor && (
        <AssignShiftModal
          shifts={shifts}
          presetUser={{
            user_id: assignFor.user_id,
            full_name: assignFor.user_name,
            role: assignFor.user_role || '',
            mobile: '',
            is_active: true,
          }}
          onClose={() => setAssignFor(null)}
          onDone={(msg) => { setAssignFor(null); onToast('success', msg); onShiftsChanged(); }}
        />
      )}
    </div>
  );
}

/* ----------------------------- 3. SHIFTS ----------------------------- */

const EMPTY_SHIFT = {
  name: '', code: '', start_time: '08:00', end_time: '20:00', is_overnight: false,
  grace_period_minutes: 15, break_duration_minutes: 60, full_day_minimum_minutes: 480, half_day_minimum_minutes: 240,
};

function ShiftModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [f, setF] = useState(EMPTY_SHIFT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const num = (k: keyof typeof EMPTY_SHIFT) => (
    <input
      type="number" min={0} required value={f[k] as number}
      onChange={(e) => setF({ ...f, [k]: e.target.value === '' ? 0 : Number(e.target.value) })}
      className={inputCls}
    />
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = f.code.trim().toUpperCase();
    if (!f.name.trim()) return setError('Shift name is required.');
    if (!/^[A-Z0-9_]+$/.test(code)) return setError('Shift code can only contain letters, numbers and underscores (no spaces).');
    if (f.start_time === f.end_time) return setError('Start time and end time cannot be the same.');
    if (f.half_day_minimum_minutes > f.full_day_minimum_minutes) return setError('Half-day minimum cannot exceed full-day minimum.');
    setSaving(true);
    setError('');
    try {
      await attendanceService.createShift({ ...f, name: f.name.trim(), code });
      onDone(`Shift "${f.name.trim()}" created successfully.`);
    } catch (err) {
      setError(extractAttendanceError(err)); // e.g. "Shift code already exists"
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add New Shift" subtitle="Times use 24-hour format" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Shift Name *</label>
            <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Harvest Season Day Shift" className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>Shift Code *</label>
            <input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="HARVEST_DAY" className={`${inputCls} font-mono`} required />
          </div>
          <div>
            <label className={labelCls}>Start Time *</label>
            <input type="time" value={f.start_time} onChange={(e) => setF({ ...f, start_time: e.target.value })} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>End Time *</label>
            <input type="time" value={f.end_time} onChange={(e) => setF({ ...f, end_time: e.target.value })} className={inputCls} required />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={f.is_overnight} onChange={(e) => setF({ ...f, is_overnight: e.target.checked })} />
          Crosses midnight (Overnight shift)
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelCls}>Grace Period (min)</label>{num('grace_period_minutes')}</div>
          <div><label className={labelCls}>Break Duration (min)</label>{num('break_duration_minutes')}</div>
          <div><label className={labelCls}>Full Day Minimum (min)</label>{num('full_day_minimum_minutes')}</div>
          <div><label className={labelCls}>Half Day Minimum (min)</label>{num('half_day_minimum_minutes')}</div>
        </div>
        <ErrorBox text={error} />
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer flex items-center gap-2">
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Create Shift
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ----------------------------- Edit shift modal ----------------------------- */

const hhmm = (t?: string | null) => (t ? t.slice(0, 5) : '');

function shiftLength(start: string, end: string): string {
  if (!start || !end) return '';
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const mins = (eh * 60 + em - (sh * 60 + sm) + 1440) % 1440;
  return `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ''}`;
}

function EditShiftModal({ shift, onClose, onDone }: { shift: Shift; onClose: () => void; onDone: (msg: string) => void }) {
  const [f, setF] = useState({
    name: shift.name,
    start_time: hhmm(shift.start_time),
    end_time: hhmm(shift.end_time),
    grace_period_minutes: shift.grace_period_minutes,
    break_duration_minutes: shift.break_duration_minutes,
    full_day_minimum_minutes: shift.full_day_minimum_minutes,
    half_day_minimum_minutes: shift.half_day_minimum_minutes,
    is_active: shift.is_active,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // A shift whose end is earlier than its start crosses midnight (e.g. 22:00 - 06:00)
  const overnight = !!f.start_time && !!f.end_time && f.end_time < f.start_time;

  const num = (k: 'grace_period_minutes' | 'break_duration_minutes' | 'full_day_minimum_minutes' | 'half_day_minimum_minutes') => (
    <input
      type="number" min={0} required value={f[k]}
      onChange={(e) => setF({ ...f, [k]: e.target.value === '' ? 0 : Number(e.target.value) })}
      className={inputCls}
    />
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setError('Shift name is required.');
    if (f.start_time === f.end_time) return setError('Start time and end time cannot be the same.');
    if (f.half_day_minimum_minutes > f.full_day_minimum_minutes) return setError('Half-day minimum cannot exceed full-day minimum.');
    setSaving(true);
    setError('');
    try {
      await attendanceService.updateShift(shift.id, { ...f, name: f.name.trim(), is_overnight: overnight });
      onDone(`Shift "${f.name.trim()}" updated successfully.`);
    } catch (err) {
      setError(extractAttendanceError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Edit Shift" subtitle={`${shift.code} · changes apply to new punches`} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Shift Name *</label>
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Start Time *</label>
            <input type="time" value={f.start_time} onChange={(e) => setF({ ...f, start_time: e.target.value })} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>End Time *</label>
            <input type="time" value={f.end_time} onChange={(e) => setF({ ...f, end_time: e.target.value })} className={inputCls} required />
          </div>
        </div>
        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" /> Length: <b>{shiftLength(f.start_time, f.end_time) || '—'}</b>
          {overnight && <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300 font-semibold"><Moon className="w-3 h-3" /> Overnight (crosses midnight)</span>}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelCls}>Grace Period (min)</label>{num('grace_period_minutes')}</div>
          <div><label className={labelCls}>Break Duration (min)</label>{num('break_duration_minutes')}</div>
          <div><label className={labelCls}>Full Day Minimum (min)</label>{num('full_day_minimum_minutes')}</div>
          <div><label className={labelCls}>Half Day Minimum (min)</label>{num('half_day_minimum_minutes')}</div>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> Shift is active
        </label>
        <ErrorBox text={error} />
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">Cancel</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer flex items-center gap-2">
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ShiftsTab({
  shifts, loading, error, reload, onToast,
}: {
  shifts: Shift[]; loading: boolean; error: string; reload: () => void;
  onToast: (t: 'success' | 'error', text: string) => void;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [assignShiftId, setAssignShiftId] = useState<number | null | undefined>(undefined);
  const [editShift, setEditShift] = useState<Shift | null>(null);
  const [assignments, setAssignments] = useState<ShiftAssignment[]>([]);
  const [assignError, setAssignError] = useState('');
  const [removeTarget, setRemoveTarget] = useState<ShiftAssignment | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState('');

  const loadAssignments = useCallback(async () => {
    setAssignError('');
    try {
      setAssignments(await attendanceService.getShiftAssignments());
    } catch (err) {
      setAssignError(extractAttendanceError(err));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAssignments();
  }, [loadAssignments]);

  const confirmUnassign = async () => {
    if (!removeTarget || removing) return;
    setRemoving(true);
    setRemoveError('');
    try {
      await attendanceService.deleteShiftAssignment(removeTarget.id);
      onToast('success', `${removeTarget.user_name || 'Employee'} is now Shift-Free.`);
      setRemoveTarget(null);
      await loadAssignments();
    } catch (err) {
      setRemoveError(extractAttendanceError(err));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">{shifts.length} shift{shifts.length === 1 ? '' : 's'} configured</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAssignShiftId(null)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer">
            <UserCog className="w-3.5 h-3.5" /> Assign Shift
          </button>
          <button type="button" onClick={() => setCreateOpen(true)} className="px-3.5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add New Shift
          </button>
        </div>
      </div>

      <ErrorBox text={error} />

      {loading && shifts.length === 0 ? (
        <div className="py-10 flex justify-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {shifts.map((s) => (
            <div key={s.id} className={`${cardCls} p-5 space-y-3`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">{s.name}</div>
                  <div className="font-mono text-[11px] text-slate-400">{s.code}</div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.is_active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>
                  {s.is_active ? 'ACTIVE' : 'INACTIVE'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <CalendarClock className="w-4 h-4 text-teal-600" />
                {fmt12h(s.start_time)} – {fmt12h(s.end_time)}
                {s.is_overnight && <Moon className="w-3.5 h-3.5 text-indigo-500" />}
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                {s.is_overnight && <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300">Overnight</span>}
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Grace: {s.grace_period_minutes} min</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Break: {s.break_duration_minutes} min</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Full day ≥ {fmtMinutes(s.full_day_minimum_minutes)}</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Half day ≥ {fmtMinutes(s.half_day_minimum_minutes)}</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                {s.is_active ? (
                  <button type="button" onClick={() => setAssignShiftId(s.id)} className="text-[11px] font-semibold text-teal-600 hover:underline cursor-pointer">
                    Assign to employee →
                  </button>
                ) : <span />}
                <button type="button" onClick={() => setEditShift(s)} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                  <Pencil className="w-3 h-3" /> Edit
                </button>
              </div>
            </div>
          ))}
          {shifts.length === 0 && !error && <p className="text-xs text-slate-400">No shifts found.</p>}
        </div>
      )}

      {/* Active assignments */}
      <div className={`${cardCls} p-5 space-y-3`}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Shift assignments</h3>
            <p className="text-[11px] text-slate-400">Employees without an assignment work Shift-Free.</p>
          </div>
          <button type="button" onClick={loadAssignments} aria-label="Refresh assignments" className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <ErrorBox text={assignError} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                <th className="pb-2 pl-1">Employee</th>
                <th className="pb-2">Shift</th>
                <th className="pb-2">Effective</th>
                <th className="pb-2 pr-1 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 font-medium">
              {assignments.length === 0 ? (
                <tr><td colSpan={4} className="py-5 text-center text-slate-400">No active shift assignments.</td></tr>
              ) : assignments.map((a) => {
                const sh = shifts.find((x) => x.id === a.shift_id);
                return (
                  <tr key={a.id} className="hover:bg-violet-50/30 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pl-1">
                      <div className="font-bold text-slate-900 dark:text-white">{a.user_name || `User #${a.user_id}`}</div>
                      {a.user_role && <div className="text-[11px] text-slate-400">{a.user_role}</div>}
                    </td>
                    <td className="py-2.5">
                      <div>{a.shift_name || sh?.name || `Shift #${a.shift_id}`}</div>
                      {sh && <div className="text-[11px] text-slate-400">{fmt12h(sh.start_time)} – {fmt12h(sh.end_time)}</div>}
                    </td>
                    <td className="py-2.5 font-mono text-[11px]">{a.effective_from} → {a.effective_to || 'Ongoing'}</td>
                    <td className="py-2.5 pr-1 text-right">
                      <button
                        type="button"
                        onClick={() => { setRemoveError(''); setRemoveTarget(a); }}
                        aria-label={`Unassign ${a.user_name || a.user_id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-[11px] font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Unassign
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <ShiftModal
          onClose={() => setCreateOpen(false)}
          onDone={(msg) => { setCreateOpen(false); onToast('success', msg); reload(); }}
        />
      )}
      {editShift && (
        <EditShiftModal
          shift={editShift}
          onClose={() => setEditShift(null)}
          onDone={(msg) => { setEditShift(null); onToast('success', msg); reload(); loadAssignments(); }}
        />
      )}
      {assignShiftId !== undefined && (
        <AssignShiftModal
          shifts={shifts}
          presetShiftId={assignShiftId ?? undefined}
          onClose={() => setAssignShiftId(undefined)}
          onDone={(msg) => { setAssignShiftId(undefined); onToast('success', msg); loadAssignments(); }}
        />
      )}
      {removeTarget && (
        <ConfirmDialog
          title="Unassign shift?"
          message={<><span className="font-bold">{removeTarget.user_name || `User #${removeTarget.user_id}`}</span> will go back to Shift-Free mode.</>}
          confirmText="Unassign"
          busy={removing}
          error={removeError}
          onCancel={() => setRemoveTarget(null)}
          onConfirm={confirmUnassign}
        />
      )}
    </div>
  );
}

/* ----------------------------- 4. MONTHLY STATEMENT ----------------------------- */

function StatementTab({ onToast }: { onToast: (t: 'success' | 'error', text: string) => void }) {
  const [initialDate] = useState(() => new Date());
  const [month, setMonth] = useState(() => initialDate.getMonth() + 1);
  const [year, setYear] = useState(() => initialDate.getFullYear());
  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statement, setStatement] = useState<MonthlyStatement | null>(null);

  const defaultTitle = `${MONTHS[month - 1]} ${year} Attendance Statement`;
  const shownTitle = titleTouched ? title : defaultTitle;
  const currentYear = initialDate.getFullYear();
  const years = useMemo(() => Array.from({ length: 5 }, (_, i) => currentYear - 2 + i), [currentYear]);

  const generate = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await attendanceService.generateStatement({
        month, year, title: shownTitle.trim() || defaultTitle,
      });
      setStatement(res);
      onToast('success', 'Monthly statement generated (DRAFT).');
    } catch (e) {
      setError(extractAttendanceError(e));
    } finally {
      setBusy(false);
    }
  };

  const totals = useMemo(() => {
    const items = statement?.items || [];
    return {
      employees: items.length,
      payable: items.reduce((s, i) => s + (i.payable_days || 0), 0),
      overtime: items.reduce((s, i) => s + (i.overtime_hours || 0), 0),
    };
  }, [statement]);

  const exportCsv = () => {
    if (!statement) return;
    downloadCsv(`attendance-statement-${statement.year}-${String(statement.month).padStart(2, '0')}.csv`, [
      ['Employee', 'Role', 'Present Days', 'Half Days', 'Absent Days', 'Paid Leaves', 'Overtime (Hrs)', 'Total Working Hrs', 'Payable Days'],
      ...statement.items.map((i) => [
        i.user_name, i.user_role, i.present_days, i.half_days, i.absent_days,
        i.approved_paid_leaves, i.overtime_hours, i.total_working_hours, i.payable_days,
      ]),
    ]);
  };

  return (
    <div className="space-y-5">
      <div className={`${cardCls} p-5`}>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelCls}>Month</label>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={`${inputCls} w-auto`}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Year</label>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${inputCls} w-auto`}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[220px]">
            <label className={labelCls}>Title (optional)</label>
            <input value={shownTitle} onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }} className={inputCls} />
          </div>
          <button type="button" onClick={generate} disabled={busy} className="px-4 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold disabled:opacity-60 cursor-pointer flex items-center gap-2">
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
            {busy ? 'Calculating…' : 'Generate Monthly Statement'}
          </button>
        </div>
      </div>

      <ErrorBox text={error} />

      {statement && (
        <>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
            <span>
              Statement is in <b>{statement.status}</b> mode. Review all employee attendance records before final submission.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{statement.title}</h3>
              <p className="text-[11px] text-slate-400">
                #{statement.id} · generated by {statement.generated_by_name || '—'}
              </p>
            </div>
            <button type="button" onClick={exportCsv} className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['Total Employees', totals.employees],
              ['Total Mill Payable Days', totals.payable.toFixed(1)],
              ['Total Overtime Hours', totals.overtime.toFixed(1)],
            ].map(([l, v]) => (
              <div key={l} className={`${cardCls} p-4`}>
                <div className="text-xs font-semibold text-slate-500">{l}</div>
                <div className="text-2xl font-black text-slate-900 dark:text-white">{v}</div>
              </div>
            ))}
          </div>

          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                  {['Employee', 'Role', 'Present Days', 'Half Days', 'Absent Days', 'Paid Leaves', 'Overtime (Hrs)', 'Payable Days'].map((h) => (
                    <th key={h} className="p-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {statement.items.length === 0 && (
                  <tr><td colSpan={8} className="p-8 text-center text-slate-400">No employee data for this month.</td></tr>
                )}
                {statement.items.map((i) => (
                  <tr key={i.id} className="hover:bg-violet-50/30 dark:hover:bg-slate-800/40">
                    <td className="p-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{i.user_name}</td>
                    <td className="p-3 capitalize whitespace-nowrap">{(i.user_role || '—').replace('_', ' ')}</td>
                    <td className="p-3 font-mono">{i.present_days}</td>
                    <td className="p-3 font-mono">{i.half_days}</td>
                    <td className="p-3 font-mono text-rose-600 dark:text-rose-400">{i.absent_days}</td>
                    <td className="p-3 font-mono">{i.approved_paid_leaves}</td>
                    <td className="p-3 font-mono">{i.overtime_hours}</td>
                    <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{i.payable_days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/* ----------------------------- ROOT ----------------------------- */

type TabKey = 'dashboard' | 'records' | 'shifts' | 'statement';
const TABS: { key: TabKey; label: string }[] = [
  { key: 'dashboard', label: 'Live Dashboard' },
  { key: 'records', label: 'Attendance Records' },
  { key: 'shifts', label: 'Shifts & Roster' },
  { key: 'statement', label: 'Monthly Statement' },
];

export default function HrAttendanceManagement() {
  const { accent } = useTheme();
  const primary = accent?.primary || '#0d9488';

  const [tab, setTab] = useState<TabKey>('dashboard');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Shifts are cached here and shared by the Records ("Assign Shift") and Shifts tabs
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [shiftsLoading, setShiftsLoading] = useState(false);
  const [shiftsError, setShiftsError] = useState('');

  const loadShifts = useCallback(async () => {
    setShiftsLoading(true);
    setShiftsError('');
    try {
      setShifts(await attendanceService.getShifts());
    } catch (e) {
      setShiftsError(extractAttendanceError(e));
    } finally {
      setShiftsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadShifts();
  }, [loadShifts]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => setToast({ type, text }), []);

  return (
    <section className="space-y-5">
      {toast && (
        <ModalPortal>
          <div
            className={`fixed top-4 right-4 z-[95] max-w-sm flex items-start gap-2 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold text-white ${
              toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{toast.text}</span>
          </div>
        </ModalPortal>
      )}

      <div>
        <h2 className="text-base font-black text-slate-900 dark:text-white">Workforce Attendance</h2>
        <p className="text-xs text-slate-500">Live attendance, manual entries, shifts and monthly payroll statements</p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 text-xs font-bold -mb-px border-b-2 cursor-pointer transition-colors ${
              tab === t.key ? 'text-slate-900 dark:text-white' : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
            style={tab === t.key ? { borderColor: primary } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <DashboardTab primary={primary} />}
      {tab === 'records' && <RecordsTab shifts={shifts} onToast={showToast} onShiftsChanged={loadShifts} />}
      {tab === 'shifts' && <ShiftsTab shifts={shifts} loading={shiftsLoading} error={shiftsError} reload={loadShifts} onToast={showToast} />}
      {tab === 'statement' && <StatementTab onToast={showToast} />}
    </section>
  );
}
