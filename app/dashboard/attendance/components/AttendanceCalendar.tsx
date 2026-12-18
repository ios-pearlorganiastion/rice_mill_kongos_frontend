'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  RotateCcw,
  X,
} from 'lucide-react';
import attendanceService, { type AttendanceRecord } from '../../../../services/attendanceService';
import { extractErrorMessage } from '../attendanceUtils';
import {
  formatDurationMinutes,
  formatLocalDate,
  formatLocalTime,
  getAttendanceStatusConfig,
} from '../attendanceUtils';
import { MapLink, SelfieThumb, resolveMapUrl } from '../../../components/AttendanceProof';
import { ModalPortal } from '../../../components/ModalPortal';

interface AttendanceCalendarProps {
  selectedMonth: number; // 1-12
  selectedYear: number;
  onMonthYearChange: (month: number, year: number) => void;
  refreshSignal?: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toYMD(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function formatHHMM(iso?: string | null): string {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function getCalendarPillStyle(status?: string | null): { code: string; cls: string } {
  const s = (status || '').toUpperCase().trim();
  switch (s) {
    case 'PRESENT':
      return {
        code: 'P',
        cls: 'bg-emerald-600 text-white dark:bg-emerald-700',
      };
    case 'ON_DUTY':
      return {
        code: 'ON',
        cls: 'bg-teal-600 text-white dark:bg-teal-700',
      };
    case 'HALF_DAY':
      return {
        code: 'HD',
        cls: 'bg-amber-500 text-white dark:bg-amber-600',
      };
    case 'ABSENT':
      return {
        code: 'A',
        cls: 'bg-rose-600 text-white dark:bg-rose-700',
      };
    case 'OFF_DUTY':
      return {
        code: 'OFF',
        cls: 'bg-blue-600 text-white dark:bg-blue-700',
      };
    case 'INCOMPLETE':
    default:
      return {
        code: 'A',
        cls: 'bg-slate-500 text-white dark:bg-slate-600',
      };
  }
}

export default function AttendanceCalendar({
  selectedMonth,
  selectedYear,
  onMonthYearChange,
  refreshSignal = 0,
}: AttendanceCalendarProps) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDayRecord, setSelectedDayRecord] = useState<AttendanceRecord | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await attendanceService.getMyHistory(0, 100);
      setRecords(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadRecords(), 0);
    return () => window.clearTimeout(timer);
  }, [loadRecords, refreshSignal]);

  const byDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord[]>();
    for (const r of records) {
      const key = (r.attendance_date || '').slice(0, 10);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(r);
      map.set(key, list);
    }
    return map;
  }, [records]);

  const cells = useMemo(() => {
    const firstWeekday = new Date(selectedYear, selectedMonth - 1, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const prevMonthYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
    const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
    const daysInPrevMonth = new Date(prevMonthYear, prevMonth, 0).getDate();
    const nextMonthYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
    const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;

    const list: { day: number; dateStr: string; inMonth: boolean }[] = [];

    for (let i = firstWeekday - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      list.push({ day: d, dateStr: toYMD(prevMonthYear, prevMonth, d), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ day: d, dateStr: toYMD(selectedYear, selectedMonth, d), inMonth: true });
    }
    const trailing = (7 - (list.length % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      list.push({ day: d, dateStr: toYMD(nextMonthYear, nextMonth, d), inMonth: false });
    }
    return list;
  }, [selectedMonth, selectedYear]);

  const [todayStr] = useState(() => {
    const now = new Date();
    return toYMD(now.getFullYear(), now.getMonth() + 1, now.getDate());
  });

  const shiftMonth = (delta: number) => {
    let m = selectedMonth + delta;
    let y = selectedYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    onMonthYearChange(m, y);
  };

  const jumpToToday = () => {
    const now = new Date();
    onMonthYearChange(now.getMonth() + 1, now.getFullYear());
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] shadow-sm overflow-hidden transition-all">
      {/* Header */}
      <div className="p-5 sm:px-7 sm:py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <CalendarDays className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear} Calendar
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-700 dark:text-slate-300">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> P = Present</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> HD = Half Day</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-teal-600" /> ON = On Duty</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-slate-500" /> Incomplete</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-rose-600" /> A = Absent</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous Month"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={jumpToToday}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next Month"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => void loadRecords()}
            disabled={loading}
            title="Refresh Calendar"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-50 transition cursor-pointer"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="m-5 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </span>
          <button type="button" onClick={() => void loadRecords()} className="font-bold underline cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="p-4 sm:p-6 overflow-x-auto">
        <div className="min-w-[700px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
          {/* Weekday Header */}
          <div className="grid grid-cols-7 bg-slate-950 text-white text-xs font-bold">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2.5 text-center border-r border-slate-800 last:border-r-0">
                {w}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#111726]">
            {cells.map((cell) => {
              const dayRecords = byDate.get(cell.dateStr) ?? [];
              const isToday = cell.dateStr === todayStr;
              return (
                <div
                  key={cell.dateStr}
                  className={`min-h-[92px] p-2 flex flex-col justify-between transition-colors ${
                    !cell.inMonth
                      ? 'bg-slate-50/70 dark:bg-slate-900/40 text-slate-400 dark:text-slate-600'
                      : isToday
                        ? 'bg-amber-50/70 dark:bg-amber-950/20'
                        : 'bg-white dark:bg-[#111726]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    {isToday ? (
                      <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        Today
                      </span>
                    ) : (
                      <span />
                    )}
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        !cell.inMonth
                          ? 'text-slate-500 dark:text-slate-600'
                          : isToday
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-slate-950 dark:text-slate-100'
                      }`}
                    >
                      {cell.day}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1">
                    {dayRecords.map((rec) => {
                      const pill = getCalendarPillStyle(rec.status);
                      const inTime = formatHHMM(rec.punch_in_time);
                      const outTime = rec.punch_out_time
                        ? formatHHMM(rec.punch_out_time)
                        : rec.status === 'ON_DUTY'
                          ? 'Live'
                          : 'N/A';

                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => setSelectedDayRecord(rec)}
                          title="Click to inspect attendance details"
                          className={`w-full rounded-md px-2 py-1 text-left text-[10px] font-bold leading-tight shadow-2xs transition hover:opacity-90 cursor-pointer truncate ${pill.cls}`}
                        >
                          {pill.code} In: {inTime} Out: {outTime}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Day Detail Modal */}
      {selectedDayRecord && (
        <ModalPortal onClose={() => setSelectedDayRecord(null)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedDayRecord(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#111726] space-y-4"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatLocalDate(selectedDayRecord.attendance_date)}
                </h4>
                <p className="text-xs text-slate-400">{selectedDayRecord.shift_name || 'General Shift'}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDayRecord(null)}
                aria-label="Close"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const cfg = getAttendanceStatusConfig(selectedDayRecord.status);
              return (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${cfg.badgeClass}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${cfg.bgClass}`} />
                      {cfg.label}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-700 dark:text-slate-200">
                      <Clock className="w-3.5 h-3.5 text-teal-600" />
                      {formatDurationMinutes(selectedDayRecord.net_duration_minutes)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">Punch In</span>
                      <div className="mt-0.5 font-mono font-bold text-slate-900 dark:text-white">
                        {formatLocalTime(selectedDayRecord.punch_in_time)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">Punch Out</span>
                      <div className="mt-0.5 font-mono font-bold text-slate-900 dark:text-white">
                        {selectedDayRecord.punch_out_time ? formatLocalTime(selectedDayRecord.punch_out_time) : 'N/A'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">Method</span>
                      <div className="mt-0.5 font-medium text-slate-700 dark:text-slate-300">
                        {selectedDayRecord.punch_in_method || '—'}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">Late / OT</span>
                      <div className="mt-0.5 font-medium text-slate-700 dark:text-slate-300">
                        {selectedDayRecord.late_minutes || 0}m late · {selectedDayRecord.overtime_minutes || 0}m OT
                      </div>
                    </div>
                  </div>

                  {(selectedDayRecord.punch_in_selfie_url ||
                    selectedDayRecord.punch_out_selfie_url ||
                    resolveMapUrl(selectedDayRecord, 'in') ||
                    resolveMapUrl(selectedDayRecord, 'out')) && (
                    <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <SelfieThumb url={selectedDayRecord.punch_in_selfie_url} label="Entry" />
                        <div className="text-[11px]">
                          <p className="font-semibold text-slate-500">Entry proof</p>
                          <MapLink url={resolveMapUrl(selectedDayRecord, 'in')} label="Entry map" />
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <SelfieThumb url={selectedDayRecord.punch_out_selfie_url} label="Exit" />
                        <div className="text-[11px]">
                          <p className="font-semibold text-slate-500">Exit proof</p>
                          <MapLink url={resolveMapUrl(selectedDayRecord, 'out')} label="Exit map" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
