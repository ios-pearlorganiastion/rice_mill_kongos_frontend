'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from '../../context/ThemeContext';
import { subscribeToStorage } from '../../../services/authService';
import { useAttendance } from './useAttendance';
import { useAttendanceContext } from './AttendanceContext';
import AttendanceDashboardCard from './components/AttendanceDashboardCard';
import {
  CalendarDays,
  List,
  RotateCcw,
  UserCheck,
  Sparkles,
} from 'lucide-react';

// Leaf-level Island Architecture: lazy-load secondary metrics & history chunks on demand
const AttendanceSummary = dynamic(() => import('./components/AttendanceSummary'), {
  loading: () => (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 h-48 animate-pulse" />
  ),
  ssr: false,
});

const AttendanceHistory = dynamic(() => import('./components/AttendanceHistory'), {
  loading: () => (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 h-64 animate-pulse" />
  ),
  ssr: false,
});

const AttendanceCalendar = dynamic(() => import('./components/AttendanceCalendar'), {
  loading: () => (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 h-96 animate-pulse" />
  ),
  ssr: false,
});

function getStoredEmployeeSnapshot(): string {
  if (typeof window === 'undefined') return '';
  let name = '';
  let role = '';
  let mobile = '';
  try {
    const p = JSON.parse(localStorage.getItem('user_profile') || '{}') as {
      name?: string;
      full_name?: string;
      role?: string;
      mobile?: string;
    };
    name = p.name || p.full_name || '';
    role = p.role || '';
    mobile = p.mobile || '';
  } catch {}
  return JSON.stringify({
    name: name || localStorage.getItem('kognos_user') || '',
    role: role || localStorage.getItem('user_role') || '',
    mobile: mobile || localStorage.getItem('user_mobile') || '',
  });
}

export default function AttendancePage() {
  const { accent } = useTheme();
  const { refresh: refreshDashboard, loading: dashboardLoading } = useAttendanceContext();
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');
  const [calendarRefreshSignal, setCalendarRefreshSignal] = useState(0);

  const {
    selectedMonth,
    selectedYear,
    summary,
    summaryLoading,
    summaryError,
    changeMonthYear,

    history,
    historyLoading,
    historyError,
    page,
    hasMore,
    nextPage,
    prevPage,

    refreshSummary,
    refreshHistory,
    refreshAll,
  } = useAttendance();

  const storedSnapshot = useSyncExternalStore(subscribeToStorage, getStoredEmployeeSnapshot, () => '');
  const stored = useMemo(() => {
    if (!storedSnapshot) return { name: '', role: '', mobile: '' };
    try {
      return JSON.parse(storedSnapshot) as { name: string; role: string; mobile: string };
    } catch {
      return { name: '', role: '', mobile: '' };
    }
  }, [storedSnapshot]);

  const latestRecord = history[0];
  const userName = latestRecord?.user_name || stored.name || 'Logged-in Employee';
  const userRole = (latestRecord?.user_role || stored.role || '').replace(/_/g, ' ');
  const userMobile = latestRecord?.user_mobile || stored.mobile || '';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Title & User Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Self-Service Attendance
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-400 dark:border-teal-800">
              <Sparkles className="w-3 h-3 text-teal-600 dark:text-teal-400" />
              Live Sync
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Punch in to start your duty session, record attendance, and review personal attendance logs.
          </p>
        </div>

        {/* User Badge & Sync Button */}
        <div className="flex items-center gap-3">
          {(userName || userRole) && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white dark:bg-[#111726] border border-slate-200/80 dark:border-slate-800 shadow-2xs">
              <div
                className="w-7 h-7 rounded-xl flex items-center justify-center text-white text-xs font-black shadow-xs shrink-0"
                style={{ backgroundColor: accent.primary }}
              >
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="text-left leading-tight">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                  {userName}
                </div>
                <div className="text-[10px] text-slate-400 capitalize">
                  {userRole ? `${userRole} • ` : ''}{userMobile || 'Staff'}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              void refreshDashboard();
              void refreshAll();
              setCalendarRefreshSignal((n) => n + 1);
            }}
            disabled={dashboardLoading || summaryLoading || historyLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111726] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh All Attendance Data"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${dashboardLoading || summaryLoading || historyLoading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* 1. Any-role daily 12:00 AM IST cycle card (GET /attendance/dashboard + punch in/out) */}
      <AttendanceDashboardCard
        onChanged={() => {
          void refreshSummary();
          void refreshHistory();
          setCalendarRefreshSignal((n) => n + 1);
        }}
      />

      {/* 2. Monthly Attendance Summary Metrics */}
      <AttendanceSummary
        summary={summary}
        loading={summaryLoading}
        error={summaryError}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        onMonthYearChange={changeMonthYear}
        onRefresh={refreshSummary}
      />

      {/* 3. View Switcher + Monthly Calendar / Table Logs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">Attendance Logs</h2>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-2xs dark:border-slate-800 dark:bg-[#111726]">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
                viewMode === 'calendar'
                  ? 'text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
              style={viewMode === 'calendar' ? { backgroundColor: accent.primary } : undefined}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Calendar
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
                viewMode === 'table'
                  ? 'text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
              style={viewMode === 'table' ? { backgroundColor: accent.primary } : undefined}
            >
              <List className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        </div>

        {viewMode === 'calendar' ? (
          <AttendanceCalendar
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            onMonthYearChange={changeMonthYear}
            refreshSignal={calendarRefreshSignal}
          />
        ) : (
          <AttendanceHistory
            history={history}
            loading={historyLoading}
            error={historyError}
            page={page}
            hasMore={hasMore}
            onNextPage={nextPage}
            onPrevPage={prevPage}
            onRefresh={refreshHistory}
          />
        )}
      </div>
    </div>
  );
}
