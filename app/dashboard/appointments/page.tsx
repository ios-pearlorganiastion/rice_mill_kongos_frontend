'use client';

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Phone,
  RefreshCw,
  ShieldBan,
  Video,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { ModalPortal } from '../../components/ModalPortal';
import { getStoredRole, subscribeToStorage } from '../../../services/authService';
import {
  APPOINTMENT_TYPES,
  appointmentService,
  extractAppointmentError,
  type Appointment,
  type AppointmentStatus,
  type AppointmentType,
  type AvailableSlotsResponse,
  type TimeSlot,
} from '../../../services/appointmentService';

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */
const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-950 placeholder:text-slate-600 placeholder:font-normal outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/25 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400';
const cardClass =
  'rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111726]';
const labelClass = 'mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-slate-900 dark:text-slate-200';
const ghostBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer';

const STAFF_ROLE_FILTERS = [
  'gate_guard',
  'weighbridge',
  'supervisor',
  'checker',
  'godown_incharge',
  'packaging',
  'hr',
  'accounts',
  'sales_dispatch_incharge',
];

const STATUS_STYLES: Record<AppointmentStatus, { cls: string; label: string }> = {
  SCHEDULED: {
    cls: 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    label: 'Scheduled',
  },
  RESCHEDULE_REQUESTED: {
    cls: 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    label: 'Reschedule Pending',
  },
  COMPLETED: {
    cls: 'bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
    label: 'Completed',
  },
  CANCELLED: {
    cls: 'bg-red-100 text-red-800 border border-red-300 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
    label: 'Cancelled',
  },
  BUSY_BLOCKED: {
    cls: 'bg-gray-100 text-gray-800 border border-gray-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600',
    label: 'Admin Busy',
  },
};

const TYPE_ICON: Record<AppointmentType, React.ElementType> = {
  in_person: Building2,
  call: Phone,
  video_call: Video,
};

const pad = (n: number) => String(n).padStart(2, '0');
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const toMinutes = (t: string) => {
  const [h, m] = t.split(':');
  return Number(h) * 60 + Number(m || 0);
};
const withSeconds = (t: string) => (t.length === 5 ? `${t}:00` : t);
const fmtTime = (t?: string | null) => {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${pad(m || 0)} ${h >= 12 ? 'PM' : 'AM'}`;
};
const fmtDate = (d?: string | null) => {
  if (!d) return '—';
  const dt = new Date(`${d}T00:00:00`);
  return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

// Storage helpers imported from authService

function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.SCHEDULED;
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${s.cls}`}>{s.label}</span>;
}

type Notice = { type: 'ok' | 'err'; text: string } | null;
function NoticeBar({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  if (!notice) return null;
  const ok = notice.type === 'ok';
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
        ok
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
          : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300'
      }`}
    >
      {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <span className="flex-1">{notice.text}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss">
        <X className="h-4 w-4" />
      </button>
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
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
        <div
          className={`max-h-[90vh] w-full overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#111726] ${
            wide ? 'max-w-3xl' : 'max-w-md'
          }`}
        >
          <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
              {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </ModalPortal>
  );
}

/* ------------------------------------------------------------------ */
/* Slot picker (24h grid from GET /appointments/available-slots)        */
/* ------------------------------------------------------------------ */
function SlotPicker({
  date,
  onDateChange,
  selected,
  onSelect,
  readOnly = false,
  allowPastDates = false,
  refreshKey = 0,
}: {
  date: string;
  onDateChange: (d: string) => void;
  selected: TimeSlot | null;
  onSelect?: (s: TimeSlot | null) => void;
  readOnly?: boolean;
  allowPastDates?: boolean;
  refreshKey?: number;
}) {
  const { accent } = useTheme();
  const [data, setData] = useState<AvailableSlotsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassed, setShowPassed] = useState(false);

  const load = useCallback(async () => {
    if (!date) return;
    setLoading(true);
    setError('');
    try {
      setData(await appointmentService.getAvailableSlots(date, 30));
    } catch (e) {
      setData(null);
      setError(extractAppointmentError(e, 'Could not load slots'));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
      onSelect?.(null);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, refreshKey]);

  const isToday = date === todayStr();
  const isPastDate = date < todayStr();

  const groupedSlots = useMemo(() => {
    if (!data) return [];
    const groups: { key: string; title: string; slots: { slot: TimeSlot; past: boolean }[] }[] = [
      { key: 'morning', title: 'Morning (6:00 AM – 12:00 PM)', slots: [] },
      { key: 'afternoon', title: 'Afternoon (12:00 PM – 5:00 PM)', slots: [] },
      { key: 'evening', title: 'Evening (5:00 PM – 9:00 PM)', slots: [] },
      { key: 'night', title: 'Night (9:00 PM – 6:00 AM)', slots: [] },
    ];
    for (const s of data.slots) {
      const mins = toMinutes(s.start_time);
      const past = !allowPastDates && (isPastDate || (isToday && mins < nowMinutes()));
      if (isToday && !allowPastDates && past && !showPassed) continue;
      if (mins >= 360 && mins < 720) groups[0].slots.push({ slot: s, past });
      else if (mins >= 720 && mins < 1020) groups[1].slots.push({ slot: s, past });
      else if (mins >= 1020 && mins < 1260) groups[2].slots.push({ slot: s, past });
      else groups[3].slots.push({ slot: s, past });
    }
    return groups.filter((g) => g.slots.length > 0);
  }, [data, allowPastDates, isPastDate, isToday, showPassed]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className={labelClass}>Meeting date</label>
          <input
            type="date"
            value={date}
            min={allowPastDates ? undefined : todayStr()}
            onChange={(e) => onDateChange(e.target.value)}
            className={`${inputClass} w-44 font-semibold`}
          />
        </div>
        <button type="button" onClick={load} className={ghostBtn} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
        {isToday && !allowPastDates && (
          <button
            type="button"
            onClick={() => setShowPassed((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              showPassed
                ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {showPassed ? 'Hide passed' : 'Show passed'}
          </button>
        )}
        {data && (
          <div className="ml-auto flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              {data.available_slots} free
            </span>
            <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {data.booked_slots} booked
            </span>
            <span className="rounded-full border border-orange-300 bg-orange-50 px-2.5 py-1 text-orange-900 dark:border-orange-900 dark:bg-orange-950/50 dark:text-orange-300">
              {data.busy_blocked_slots} admin busy
            </span>
          </div>
        )}
      </div>

      {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}
      {loading && !data && (
        <div className="flex items-center gap-2 py-6 text-xs font-medium text-slate-700 dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading slots…
        </div>
      )}

      {data && groupedSlots.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
          All slots for today have passed.{' '}
          <button
            type="button"
            onClick={() => setShowPassed(true)}
            className="font-bold underline text-slate-950 dark:text-white cursor-pointer"
          >
            Show passed slots
          </button>
        </div>
      )}

      {data && groupedSlots.length > 0 && (
        <div className="space-y-4">
          {groupedSlots.map((group) => (
            <div key={group.key} className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1 dark:border-slate-800">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300">
                  {group.title}
                </h3>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  {group.slots.filter(({ slot, past }) => slot.is_available && slot.status === 'AVAILABLE' && !past).length} open
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {group.slots.map(({ slot: s, past }) => {
                  const free = s.is_available && s.status === 'AVAILABLE' && !past;
                  const isSel = selected?.slot_index === s.slot_index;
                  let cls =
                    'border-emerald-300 bg-emerald-50/80 text-slate-950 hover:border-emerald-500 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200';
                  let subCls = 'text-emerald-800 dark:text-emerald-300';
                  if (s.status === 'BOOKED') {
                    cls = 'border-slate-300 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
                    subCls = 'text-slate-600 dark:text-slate-400';
                  } else if (s.status === 'BUSY_BLOCKED') {
                    cls = 'border-orange-300 bg-orange-50 text-orange-950 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-200';
                    subCls = 'text-orange-800 dark:text-orange-300';
                  } else if (past) {
                    cls = 'border-slate-200 bg-slate-100/80 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500';
                    subCls = 'text-slate-500 dark:text-slate-500';
                  }
                  if (isSel) {
                    cls = 'border-teal-600 bg-emerald-100 text-slate-950 ring-2 ring-teal-600/30 dark:bg-teal-950/60 dark:text-white';
                    subCls = 'text-teal-900 dark:text-teal-300';
                  }
                  const clickable = free && !readOnly;
                  return (
                    <button
                      key={s.slot_index}
                      type="button"
                      disabled={!clickable}
                      onClick={() => onSelect?.(isSel ? null : s)}
                      title={s.booked_by_name ? `${s.booked_by_name}${s.purpose ? ` — ${s.purpose}` : ''}` : undefined}
                      style={isSel ? { borderColor: accent.primary } : undefined}
                      className={`rounded-xl border px-3 py-2 text-left transition-all ${cls} ${
                        clickable ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-mono text-xs font-bold whitespace-nowrap">
                        <span>{fmtTime(s.start_time)}</span>
                        <span className="text-[10px] font-semibold opacity-75">→ {fmtTime(s.end_time)}</span>
                      </div>
                      <div className={`mt-0.5 truncate text-[10px] font-semibold ${subCls}`}>
                        {s.status === 'AVAILABLE'
                          ? past
                            ? 'Passed'
                            : 'Available'
                          : s.status === 'BUSY_BLOCKED'
                          ? 'Admin busy'
                          : s.booked_by_name || 'Booked'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Appointment card                                                    */
/* ------------------------------------------------------------------ */
function AppointmentCard({
  a,
  showStaff,
  actions,
}: {
  a: Appointment;
  showStaff?: boolean;
  actions?: React.ReactNode;
}) {
  const Icon = TYPE_ICON[a.appointment_type] || CalendarDays;
  return (
    <div className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">{fmtDate(a.meeting_date)}</div>
            <div className="font-mono text-xs text-slate-600 dark:text-slate-300">
              {fmtTime(a.start_time)} – {fmtTime(a.end_time)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-400">{a.appointment_type_display}</div>
          </div>
        </div>
        <StatusBadge status={a.status} />
      </div>

      {showStaff && (
        <div className="mt-3 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold">{a.booked_by_name}</span>
          <span className="text-slate-400"> · {a.staff_role_display}</span>
          {a.booked_by_mobile && <span className="text-slate-400"> · {a.booked_by_mobile}</span>}
        </div>
      )}

      {a.purpose && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{a.purpose}</p>}

      {a.status === 'RESCHEDULE_REQUESTED' && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="font-bold">Requested new slot</div>
          <div className="font-mono">
            {fmtDate(a.reschedule_requested_date)} · {fmtTime(a.reschedule_requested_start_time)} –{' '}
            {fmtTime(a.reschedule_requested_end_time)}
          </div>
          {a.reschedule_reason && <div className="mt-1 opacity-80">Reason: {a.reschedule_reason}</div>}
        </div>
      )}

      {a.status === 'CANCELLED' && (a.cancellation_reason || a.cancelled_by_name) && (
        <p className="mt-2 text-[11px] text-rose-600 dark:text-rose-400">
          Cancelled{a.cancelled_by_name ? ` by ${a.cancelled_by_name}` : ''}
          {a.cancellation_reason ? `: ${a.cancellation_reason}` : ''}
        </p>
      )}

      {a.reschedule_review_notes && (
        <p className="mt-2 text-[11px] text-slate-400">
          Admin note{a.reschedule_reviewed_by_name ? ` (${a.reschedule_reviewed_by_name})` : ''}: {a.reschedule_review_notes}
        </p>
      )}

      {actions && <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable modals                                                     */
/* ------------------------------------------------------------------ */
function ReasonModal({
  title,
  subtitle,
  label,
  confirmLabel,
  danger,
  onClose,
  onConfirm,
}: {
  title: string;
  subtitle?: string;
  label: string;
  confirmLabel: string;
  danger?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose}>
      <label className={labelClass}>{label}</label>
      <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} />
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={ghostBtn}>
          Close
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm(reason.trim());
            } finally {
              setBusy(false);
            }
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${
            danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-600 hover:bg-teal-700'
          }`}
        >
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

function RescheduleModal({
  appt,
  isAdmin,
  onClose,
  onDone,
}: {
  appt: Appointment;
  isAdmin: boolean;
  onClose: () => void;
  onDone: (a: Appointment) => void;
}) {
  const [date, setDate] = useState(appt.meeting_date >= todayStr() ? appt.meeting_date : todayStr());
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    if (!slot) return;
    setBusy(true);
    setErr('');
    try {
      const res = await appointmentService.reschedule(appt.id, {
        new_meeting_date: date,
        new_start_time: withSeconds(slot.start_time),
        new_end_time: withSeconds(slot.end_time),
        reason: reason.trim(),
      });
      onDone(res);
    } catch (e) {
      setErr(extractAppointmentError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      wide
      title={isAdmin ? 'Move appointment (instant)' : 'Request reschedule'}
      subtitle={`Current: ${fmtDate(appt.meeting_date)} · ${fmtTime(appt.start_time)} – ${fmtTime(appt.end_time)}${
        isAdmin ? '' : ' — admin must approve the new time'
      }`}
      onClose={onClose}
    >
      <SlotPicker date={date} onDateChange={setDate} selected={slot} onSelect={setSlot} />
      <div className="mt-4">
        <label className={labelClass}>Reason (optional)</label>
        <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} />
      </div>
      {err && <p className="mt-3 text-xs font-medium text-rose-600">{err}</p>}
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-slate-500">
          {slot ? `New: ${fmtDate(date)} · ${fmtTime(slot.start_time)} – ${fmtTime(slot.end_time)}` : 'Pick a new slot'}
        </span>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className={ghostBtn}>
            Close
          </button>
          <button
            type="button"
            disabled={!slot || busy}
            onClick={submit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isAdmin ? 'Move now' : 'Send request'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* STAFF VIEW                                                          */
/* ------------------------------------------------------------------ */
function StaffView() {
  const { accent } = useTheme();
  const [tab, setTab] = useState<'book' | 'mine'>('book');
  const [notice, setNotice] = useState<Notice>(null);

  // booking
  const [date, setDate] = useState(todayStr());
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const [type, setType] = useState<AppointmentType>('in_person');
  const [purpose, setPurpose] = useState('');
  const [booking, setBooking] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // mine
  const [mine, setMine] = useState<Appointment[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [sub, setSub] = useState<'upcoming' | 'history'>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);

  const loadMine = useCallback(async () => {
    setLoadingMine(true);
    try {
      setMine(await appointmentService.getMine());
    } catch (e) {
      setNotice({ type: 'err', text: extractAppointmentError(e, 'Could not load appointments') });
    } finally {
      setLoadingMine(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadMine(), 0);
    return () => window.clearTimeout(timer);
  }, [loadMine]);

  const book = async () => {
    if (!slot) return;
    setBooking(true);
    setNotice(null);
    try {
      await appointmentService.book({
        meeting_date: date,
        start_time: withSeconds(slot.start_time),
        end_time: withSeconds(slot.end_time),
        appointment_type: type,
        purpose: purpose.trim(),
      });
      setNotice({ type: 'ok', text: `Appointment booked for ${fmtDate(date)} at ${fmtTime(slot.start_time)}.` });
      setPurpose('');
      setSlot(null);
      setRefreshKey((k) => k + 1);
      loadMine();
    } catch (e) {
      setNotice({ type: 'err', text: extractAppointmentError(e, 'Booking failed') });
      setRefreshKey((k) => k + 1); // slot may have been taken - refresh grid
    } finally {
      setBooking(false);
    }
  };

  const upcoming = useMemo(
    () =>
      mine
        .filter((a) => a.status === 'SCHEDULED' || a.status === 'RESCHEDULE_REQUESTED')
        .sort((a, b) => `${a.meeting_date}${a.start_time}`.localeCompare(`${b.meeting_date}${b.start_time}`)),
    [mine]
  );
  const history = useMemo(
    () =>
      mine
        .filter((a) => a.status === 'COMPLETED' || a.status === 'CANCELLED')
        .sort((a, b) => `${b.meeting_date}${b.start_time}`.localeCompare(`${a.meeting_date}${a.start_time}`)),
    [mine]
  );
  const list = sub === 'upcoming' ? upcoming : history;

  return (
    <div className="max-w-6xl space-y-5">
      <Tabs
        value={tab}
        onChange={(v) => setTab(v as 'book' | 'mine')}
        tabs={[
          { id: 'book', label: 'Book appointment', icon: CalendarClock },
          { id: 'mine', label: `My appointments${upcoming.length ? ` (${upcoming.length})` : ''}`, icon: CalendarDays },
        ]}
      />
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      {tab === 'book' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className={`${cardClass} xl:col-span-2`}>
            <h2 className="mb-1 text-base font-bold text-slate-950 dark:text-white">Meet the Owner / Admin</h2>
            <p className="mb-4 text-xs font-medium text-slate-700 dark:text-slate-300">Pick a date, then tap an available slot.</p>
            <SlotPicker date={date} onDateChange={setDate} selected={slot} onSelect={setSlot} refreshKey={refreshKey} />
          </div>

          <div className={`${cardClass} h-fit space-y-4`}>
            <h2 className="text-base font-bold text-slate-950 dark:text-white">Booking details</h2>
            <div
              className={`rounded-xl border p-3.5 text-xs ${
                slot
                  ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                  : 'border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
              }`}
            >
              {slot ? (
                <>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Selected slot
                  </div>
                  <div className="mt-0.5 font-bold text-slate-950 dark:text-white">{fmtDate(date)}</div>
                  <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {fmtTime(slot.start_time)} – {fmtTime(slot.end_time)}
                  </div>
                </>
              ) : (
                <span className="font-medium text-slate-700 dark:text-slate-300">Select a green time slot on the left</span>
              )}
            </div>

            <div>
              <label className={labelClass}>Meeting type</label>
              <div className="space-y-2">
                {APPOINTMENT_TYPES.map((t) => {
                  const Icon = TYPE_ICON[t.value];
                  return (
                    <label
                      key={t.value}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                        type === t.value
                          ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
                          : 'border-slate-300 hover:bg-slate-50 dark:border-slate-700'
                      }`}
                    >
                      <input type="radio" name="appt-type" checked={type === t.value} onChange={() => setType(t.value)} />
                      <Icon className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                      <span>
                        <span className="block font-bold text-slate-950 dark:text-slate-100">{t.label}</span>
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-400">{t.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={labelClass}>Purpose / agenda</label>
              <textarea
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Briefly describe the meeting topic (optional)"
                className={inputClass}
              />
            </div>

            <button
              type="button"
              disabled={!slot || booking}
              onClick={book}
              style={slot && !booking ? { backgroundColor: accent.primary } : undefined}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                slot && !booking
                  ? 'text-white shadow-xs hover:opacity-95 active:scale-95 cursor-pointer'
                  : 'bg-slate-200 text-slate-600 cursor-not-allowed dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {booking && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Confirm appointment
            </button>
          </div>
        </div>
      )}

      {tab === 'mine' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {(['upcoming', 'history'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSub(s)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
                  sub === s
                    ? 'border-slate-900 bg-white text-slate-900 dark:border-white dark:bg-slate-800 dark:text-white'
                    : 'border-slate-200 text-slate-500 dark:border-slate-800'
                }`}
              >
                {s === 'upcoming' ? `Upcoming (${upcoming.length})` : `History (${history.length})`}
              </button>
            ))}
            <button type="button" onClick={loadMine} className={`${ghostBtn} ml-auto`} disabled={loadingMine}>
              <RefreshCw className={`h-3.5 w-3.5 ${loadingMine ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {list.length === 0 ? (
            <Empty text={loadingMine ? 'Loading…' : sub === 'upcoming' ? 'No upcoming appointments.' : 'No past appointments.'} />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {list.map((a) => (
                <AppointmentCard
                  key={a.id}
                  a={a}
                  actions={
                    (a.status === 'SCHEDULED' || a.status === 'RESCHEDULE_REQUESTED') && (
                      <>
                        {a.status === 'SCHEDULED' && (
                          <button type="button" className={ghostBtn} onClick={() => setRescheduleTarget(a)}>
                            <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                          </button>
                        )}
                        <button
                          type="button"
                          className={`${ghostBtn} !border-rose-200 !text-rose-600 dark:!border-rose-900 dark:!text-rose-400`}
                          onClick={() => setCancelTarget(a)}
                        >
                          Cancel
                        </button>
                      </>
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {cancelTarget && (
        <ReasonModal
          danger
          title="Cancel appointment"
          subtitle={`${fmtDate(cancelTarget.meeting_date)} · ${fmtTime(cancelTarget.start_time)}`}
          label="Reason"
          confirmLabel="Cancel appointment"
          onClose={() => setCancelTarget(null)}
          onConfirm={async (reason) => {
            try {
              await appointmentService.cancelMine(cancelTarget.id, reason);
              setNotice({ type: 'ok', text: 'Appointment cancelled.' });
              setCancelTarget(null);
              setRefreshKey((k) => k + 1);
              loadMine();
            } catch (e) {
              setNotice({ type: 'err', text: extractAppointmentError(e) });
              setCancelTarget(null);
            }
          }}
        />
      )}

      {rescheduleTarget && (
        <RescheduleModal
          appt={rescheduleTarget}
          isAdmin={false}
          onClose={() => setRescheduleTarget(null)}
          onDone={() => {
            setNotice({ type: 'ok', text: 'Reschedule request sent. Waiting for admin approval.' });
            setRescheduleTarget(null);
            setRefreshKey((k) => k + 1);
            loadMine();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ADMIN / OWNER VIEW                                                  */
/* ------------------------------------------------------------------ */
function AdminView() {
  const [tab, setTab] = useState<'roster' | 'pending' | 'calendar'>('roster');
  const [notice, setNotice] = useState<Notice>(null);

  const [all, setAll] = useState<Appointment[]>([]);
  const [pending, setPending] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusF, setStatusF] = useState('');
  const [roleF, setRoleF] = useState('');

  const [calDate, setCalDate] = useState(todayStr());
  const [calKey, setCalKey] = useState(0);

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{ appt: Appointment; action: 'APPROVE' | 'REJECT' } | null>(null);
  const [showBlock, setShowBlock] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [list, pend] = await Promise.all([
        appointmentService.adminList({
          from_date: fromDate,
          to_date: toDate,
          status: statusF,
          staff_role: roleF,
        }),
        appointmentService.adminPending(),
      ]);
      setAll(list);
      setPending(pend);
    } catch (e) {
      setNotice({ type: 'err', text: extractAppointmentError(e, 'Could not load appointments') });
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, statusF, roleF]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAll(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAll]);

  const refreshAll = () => {
    loadAll();
    setCalKey((k) => k + 1);
  };

  const markCompleted = async (a: Appointment) => {
    try {
      await appointmentService.adminUpdateStatus(a.id, 'COMPLETED');
      setNotice({ type: 'ok', text: 'Marked as completed.' });
      refreshAll();
    } catch (e) {
      setNotice({ type: 'err', text: extractAppointmentError(e) });
    }
  };

  const rosterActions = (a: Appointment) => {
    if (a.status === 'BUSY_BLOCKED')
      return (
        <button type="button" className={ghostBtn} onClick={() => setCancelTarget(a)}>
          Unblock
        </button>
      );
    if (a.status === 'SCHEDULED')
      return (
        <>
          <button type="button" className={ghostBtn} onClick={() => markCompleted(a)}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Mark completed
          </button>
          <button type="button" className={ghostBtn} onClick={() => setRescheduleTarget(a)}>
            <CalendarClock className="h-3.5 w-3.5" /> Move
          </button>
          <button
            type="button"
            className={`${ghostBtn} !border-rose-200 !text-rose-600 dark:!border-rose-900 dark:!text-rose-400`}
            onClick={() => setCancelTarget(a)}
          >
            Cancel
          </button>
        </>
      );
    if (a.status === 'RESCHEDULE_REQUESTED')
      return (
        <>
          <button type="button" className={ghostBtn} onClick={() => { setTab('pending'); }}>
            Review request
          </button>
          <button
            type="button"
            className={`${ghostBtn} !border-rose-200 !text-rose-600 dark:!border-rose-900 dark:!text-rose-400`}
            onClick={() => setCancelTarget(a)}
          >
            Cancel
          </button>
        </>
      );
    return null;
  };

  return (
    <div className="max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={(v) => setTab(v as 'roster' | 'pending' | 'calendar')}
          tabs={[
            { id: 'roster', label: 'All appointments', icon: CalendarDays },
            { id: 'pending', label: `Pending reschedules${pending.length ? ` (${pending.length})` : ''}`, icon: CalendarClock },
            { id: 'calendar', label: 'Day calendar', icon: Clock },
          ]}
        />
        <button
          type="button"
          onClick={() => setShowBlock(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
        >
          <ShieldBan className="h-4 w-4" /> Block time
        </button>
      </div>

      {pending.length > 0 && tab !== 'pending' && (
        <button
          type="button"
          onClick={() => setTab('pending')}
          className="flex w-full items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <AlertCircle className="h-4 w-4" />
          You have {pending.length} pending reschedule request{pending.length > 1 ? 's' : ''} — tap to review
        </button>
      )}

      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      {tab === 'roster' && (
        <>
          <div className={`${cardClass} grid grid-cols-2 gap-3 lg:grid-cols-5`}>
            <div>
              <label className={labelClass}>From</label>
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>To</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select value={statusF} onChange={(e) => setStatusF(e.target.value)} className={inputClass}>
                <option value="">All</option>
                {(['SCHEDULED', 'RESCHEDULE_REQUESTED', 'COMPLETED', 'CANCELLED'] as AppointmentStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_STYLES[s].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Staff role</label>
              <select value={roleF} onChange={(e) => setRoleF(e.target.value)} className={inputClass}>
                <option value="">All</option>
                {STAFF_ROLE_FILTERS.map((r) => (
                  <option key={r} value={r}>
                    {r.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button type="button" className={ghostBtn} onClick={loadAll} disabled={loading}>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button
                type="button"
                className={ghostBtn}
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                  setStatusF('');
                  setRoleF('');
                }}
              >
                Clear
              </button>
            </div>
          </div>

          {all.length === 0 ? (
            <Empty text={loading ? 'Loading…' : 'No appointments found.'} />
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {all.map((a) => (
                <AppointmentCard key={a.id} a={a} showStaff actions={rosterActions(a)} />
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'pending' &&
        (pending.length === 0 ? (
          <Empty text={loading ? 'Loading…' : 'No pending reschedule requests.'} />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {pending.map((a) => (
              <AppointmentCard
                key={a.id}
                a={a}
                showStaff
                actions={
                  <>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      onClick={() => setReviewTarget({ appt: a, action: 'APPROVE' })}
                    >
                      Approve new time
                    </button>
                    <button
                      type="button"
                      className={`${ghostBtn} !border-rose-200 !text-rose-600 dark:!border-rose-900 dark:!text-rose-400`}
                      onClick={() => setReviewTarget({ appt: a, action: 'REJECT' })}
                    >
                      Reject &amp; keep original
                    </button>
                  </>
                }
              />
            ))}
          </div>
        ))}

      {tab === 'calendar' && (
        <div className={cardClass}>
          <h2 className="mb-1 text-sm font-bold text-slate-900 dark:text-white">Day calendar</h2>
          <p className="mb-4 text-xs text-slate-400">Hover a booked slot to see who booked it and why.</p>
          <SlotPicker
            readOnly
            allowPastDates
            date={calDate}
            onDateChange={setCalDate}
            selected={null}
            refreshKey={calKey}
          />
        </div>
      )}

      {cancelTarget && (
        <ReasonModal
          danger
          title={cancelTarget.status === 'BUSY_BLOCKED' ? 'Unblock time' : 'Cancel appointment'}
          subtitle={`${fmtDate(cancelTarget.meeting_date)} · ${fmtTime(cancelTarget.start_time)} – ${fmtTime(cancelTarget.end_time)}`}
          label="Reason"
          confirmLabel={cancelTarget.status === 'BUSY_BLOCKED' ? 'Unblock' : 'Cancel appointment'}
          onClose={() => setCancelTarget(null)}
          onConfirm={async (reason) => {
            try {
              await appointmentService.adminCancel(cancelTarget.id, reason);
              setNotice({ type: 'ok', text: 'Done.' });
              refreshAll();
            } catch (e) {
              setNotice({ type: 'err', text: extractAppointmentError(e) });
            } finally {
              setCancelTarget(null);
            }
          }}
        />
      )}

      {rescheduleTarget && (
        <RescheduleModal
          isAdmin
          appt={rescheduleTarget}
          onClose={() => setRescheduleTarget(null)}
          onDone={() => {
            setNotice({ type: 'ok', text: 'Appointment moved.' });
            setRescheduleTarget(null);
            refreshAll();
          }}
        />
      )}

      {reviewTarget && (
        <ReasonModal
          title={reviewTarget.action === 'APPROVE' ? 'Approve reschedule' : 'Reject reschedule'}
          subtitle={`${reviewTarget.appt.booked_by_name} · requested ${fmtDate(reviewTarget.appt.reschedule_requested_date)} ${fmtTime(
            reviewTarget.appt.reschedule_requested_start_time
          )}`}
          label="Notes (optional)"
          confirmLabel={reviewTarget.action === 'APPROVE' ? 'Approve' : 'Reject'}
          danger={reviewTarget.action === 'REJECT'}
          onClose={() => setReviewTarget(null)}
          onConfirm={async (notes) => {
            try {
              await appointmentService.adminReview(reviewTarget.appt.id, { action: reviewTarget.action, notes });
              setNotice({
                type: 'ok',
                text: reviewTarget.action === 'APPROVE' ? 'Reschedule approved.' : 'Reschedule rejected, original slot kept.',
              });
              refreshAll();
            } catch (e) {
              setNotice({ type: 'err', text: extractAppointmentError(e) });
            } finally {
              setReviewTarget(null);
            }
          }}
        />
      )}

      {showBlock && (
        <BlockModal
          onClose={() => setShowBlock(false)}
          onDone={() => {
            setNotice({ type: 'ok', text: 'Time blocked. Any overlapping staff meetings were auto-cancelled.' });
            setShowBlock(false);
            refreshAll();
          }}
        />
      )}
    </div>
  );
}

function BlockModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [date, setDate] = useState(todayStr());
  const [start, setStart] = useState('13:00');
  const [end, setEnd] = useState('14:00');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    if (!start || !end || start >= end) {
      setErr('End time must be after start time.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await appointmentService.adminBlockSlot({
        meeting_date: date,
        start_time: withSeconds(start),
        end_time: withSeconds(end),
        reason: reason.trim(),
      });
      onDone();
    } catch (e) {
      setErr(extractAppointmentError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Block time window" subtitle="Staff cannot book during this window. Overlapping meetings are auto-cancelled." onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className={labelClass}>Date</label>
          <input type="date" min={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>From</label>
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>To</label>
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Reason</label>
          <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} placeholder="Lunch, mandi meeting…" />
        </div>
        {err && <p className="text-xs font-medium text-rose-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={ghostBtn}>
            Close
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={submit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Block time
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Small UI bits + page                                                */
/* ------------------------------------------------------------------ */
function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: string; label: string; icon: React.ElementType }[];
  value: string;
  onChange: (v: string) => void;
}) {
  const { accent } = useTheme();
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = value === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              active
                ? 'text-white'
                : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200'
            }`}
            style={active ? { backgroundColor: accent?.primary || '#0d9488', borderColor: accent?.primary || '#0d9488' } : undefined}
          >
            <Icon className="h-4 w-4" /> {t.label}
          </button>
        );
      })}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className={`${cardClass} py-12 text-center`}>
      <CalendarDays className="mx-auto mb-2 h-8 w-8 text-slate-500 dark:text-slate-600" />
      <p className="text-xs font-medium text-slate-700 dark:text-slate-400">{text}</p>
    </div>
  );
}

export default function AppointmentsPage() {
  const role = useSyncExternalStore(subscribeToStorage, getStoredRole, () => '');
  if (!role) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
      </div>
    );
  }
  return role === 'owner' ? <AdminView /> : <StaffView />;
}
