'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from '../../context/ThemeContext';
import { useAttendance } from './useAttendance';
import AttendanceActionCard from './components/AttendanceActionCard';
import {
  RotateCcw,
  UserCheck,
  ShieldCheck,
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

export default function AttendancePage() {
  const { accent } = useTheme();

  const {
    statusData,
    statusLoading,
    statusError,
    liveSeconds,
    lastRecord,

    punchInLoading,
    punchOutLoading,
    actionError,
    actionSuccessMessage,
    punchIn,
    punchOut,
    clearActionError,
    clearActionSuccess,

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
    limit,
    hasMore,
    nextPage,
    prevPage,

    refreshStatus,
    refreshSummary,
    refreshHistory,
    refreshAll,
  } = useAttendance();

  // Extract user info from attendance record if available
  const activeRecord = statusData?.attendance_record || lastRecord;
  const userName = activeRecord?.user_name || 'Logged-in Employee';
  const userRole = activeRecord?.user_role || '';
  const userMobile = activeRecord?.user_mobile || '';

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
            onClick={refreshAll}
            disabled={statusLoading || punchInLoading || punchOutLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111726] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh All Attendance Data"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${statusLoading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* 1. Punch In/Out Action Card with Live Duty Timer */}
      <AttendanceActionCard
        statusData={statusData}
        statusLoading={statusLoading}
        statusError={statusError}
        liveSeconds={liveSeconds}
        lastRecord={lastRecord}
        punchInLoading={punchInLoading}
        punchOutLoading={punchOutLoading}
        actionError={actionError}
        actionSuccessMessage={actionSuccessMessage}
        onPunchIn={punchIn}
        onPunchOut={punchOut}
        onClearError={clearActionError}
        onClearSuccess={clearActionSuccess}
        onRetry={refreshStatus}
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

      {/* 3. Personal Attendance History Logs */}
      <AttendanceHistory
        history={history}
        loading={historyLoading}
        error={historyError}
        page={page}
        limit={limit}
        hasMore={hasMore}
        onNextPage={nextPage}
        onPrevPage={prevPage}
        onRefresh={refreshHistory}
      />
    </div>
  );
}
