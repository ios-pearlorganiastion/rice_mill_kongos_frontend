'use client';

import React from 'react';
import {
  CalendarDays,
  UserCheck,
  UserX,
  Coffee,
  AlertTriangle,
  Clock,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import type { MonthlySummary } from '../../../../services/attendanceService';

interface AttendanceSummaryProps {
  summary: MonthlySummary | null;
  loading: boolean;
  error: string | null;
  selectedMonth: number;
  selectedYear: number;
  onMonthYearChange: (month: number, year: number) => void;
  onRefresh: () => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function AttendanceSummary({
  summary,
  loading,
  error,
  selectedMonth,
  selectedYear,
  onMonthYearChange,
  onRefresh,
}: AttendanceSummaryProps) {
  const handlePrevMonth = () => {
    let m = selectedMonth - 1;
    let y = selectedYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    }
    onMonthYearChange(m, y);
  };

  const handleNextMonth = () => {
    let m = selectedMonth + 1;
    let y = selectedYear;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    onMonthYearChange(m, y);
  };

  const handleMonthSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onMonthYearChange(parseInt(e.target.value, 10), selectedYear);
  };

  const handleYearSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onMonthYearChange(selectedMonth, parseInt(e.target.value, 10));
  };

  // Safe metrics fallbacks
  const presentDays = summary?.present_days ?? 0;
  const absentDays = summary?.absent_days ?? 0;
  const halfDays = summary?.half_days ?? 0;
  const lateArrivals = summary?.late_arrivals ?? 0;
  const totalNetHours = summary?.total_net_hours ?? 0;
  const overtimeHours = summary?.overtime_hours ?? 0;
  const totalCalendarDays = summary?.total_calendar_days ?? 30;

  const currentYear = new Date().getFullYear();
  const yearOptions = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] shadow-sm p-6 sm:p-7 space-y-6 transition-all">
      {/* Header with Month/Year Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-100 dark:border-slate-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
              <CalendarDays className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Monthly Attendance Summary
            </h3>
          </div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Consolidated duty breakdown, payable days, and cumulative hours.
          </p>
        </div>

        {/* Month & Year Selectors */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={loading}
            aria-label="Previous Month"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-50 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <select
              value={selectedMonth}
              onChange={handleMonthSelect}
              disabled={loading}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 px-2 py-1 outline-none cursor-pointer"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1} className="dark:bg-slate-900">
                  {name}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={handleYearSelect}
              disabled={loading}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 px-2 py-1 outline-none cursor-pointer border-l border-slate-200 dark:border-slate-700"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr} className="dark:bg-slate-900">
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            disabled={loading}
            aria-label="Next Month"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-50 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh Summary"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-50 transition cursor-pointer"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
          <span>Failed to load monthly summary: {error}</span>
          <button
            onClick={onRefresh}
            className="font-bold underline hover:no-underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : (
        /* Summary Metric Cards */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {/* 1. Present Days */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161d2f] border border-slate-100 dark:border-slate-800/80 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-[11px] font-bold">Present Days</span>
              <div className="p-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {loading ? '...' : presentDays.toFixed(1)}
            </div>
            <div className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">
              Of {totalCalendarDays} calendar days
            </div>
          </div>

          {/* 2. Absent Days */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161d2f] border border-slate-100 dark:border-slate-800/80 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-[11px] font-bold">Absent Days</span>
              <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                <UserX className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {loading ? '...' : absentDays.toFixed(1)}
            </div>
            <div className="text-[10px] font-medium text-slate-600 dark:text-slate-400">Unaccounted absence</div>
          </div>

          {/* 3. Half Days */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161d2f] border border-slate-100 dark:border-slate-800/80 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-[11px] font-bold">Half Days</span>
              <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                <Coffee className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {loading ? '...' : halfDays}
            </div>
            <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
              4 to &lt;8 net hours
            </div>
          </div>

          {/* 4. Late Arrivals */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161d2f] border border-slate-100 dark:border-slate-800/80 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-[11px] font-bold">Late Arrivals</span>
              <div className="p-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
                <AlertTriangle className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {loading ? '...' : lateArrivals}
            </div>
            <div className="text-[10px] font-medium text-slate-600 dark:text-slate-400">Shift delay instances</div>
          </div>

          {/* 5. Total Net Hours */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161d2f] border border-slate-100 dark:border-slate-800/80 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-[11px] font-bold">Total Net Hours</span>
              <div className="p-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {loading ? '...' : `${totalNetHours.toFixed(1)}h`}
            </div>
            <div className="text-[10px] text-sky-600 dark:text-sky-400 font-medium">
              Effective worked time
            </div>
          </div>

          {/* 6. Overtime Hours */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#161d2f] border border-slate-100 dark:border-slate-800/80 shadow-2xs space-y-1">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-[11px] font-bold">Overtime Hours</span>
              <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {loading ? '...' : `${overtimeHours.toFixed(1)}h`}
            </div>
            <div className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">
              Time beyond 8 net hrs
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
