'use client';

import React, { useState } from 'react';
import {
  LogIn,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Briefcase,
  Timer,
  AlertCircle,
  X,
  Sparkles,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import {
  formatLocalTime,
  formatLocalDate,
  formatDurationMinutes,
  getAttendanceStatusConfig,
} from '../attendanceUtils';
import type { AttendanceRecord, MyStatusResponse } from '../../../../services/attendanceService';
import { ModalPortal } from '../../../components/ModalPortal';

interface AttendanceActionCardProps {
  statusData: MyStatusResponse | null;
  statusLoading: boolean;
  statusError: string | null;
  liveSeconds: number;
  lastRecord: AttendanceRecord | null;
  punchInLoading: boolean;
  punchOutLoading: boolean;
  actionError: string | null;
  actionSuccessMessage: string | null;
  onPunchIn: () => Promise<boolean>;
  onPunchOut: () => Promise<boolean>;
  onClearError: () => void;
  onClearSuccess: () => void;
  onRetry: () => void;
}

export default function AttendanceActionCard({
  statusData,
  statusLoading,
  statusError,
  lastRecord,
  punchInLoading,
  punchOutLoading,
  actionError,
  actionSuccessMessage,
  onPunchIn,
  onPunchOut,
  onClearError,
  onClearSuccess,
  onRetry,
}: AttendanceActionCardProps) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Active or completed record details
  const activeRecord = statusData?.attendance_record || lastRecord;
  const hasUnclosedRecord = Boolean(activeRecord?.punch_in_time && !activeRecord?.punch_out_time);

  const rawStatus = (statusData?.status || (hasUnclosedRecord ? 'ON_DUTY' : 'NOT_CHECKED_IN')).toUpperCase();
  const isOnDuty = rawStatus === 'ON_DUTY' || hasUnclosedRecord;
  const status = isOnDuty ? 'ON_DUTY' : rawStatus;
  const hasPreviousShiftToday =
    !isOnDuty && (status === 'PRESENT' || status === 'HALF_DAY' || status === 'OFF_DUTY');

  const statusCfg = getAttendanceStatusConfig(status);

  const shiftName = statusData?.shift_name || activeRecord?.shift_name || 'General Shift';
  const shiftTimings = statusData?.shift_timings || '09:00 - 18:00';
  const punchInTime = activeRecord?.punch_in_time;
  const punchOutTime = activeRecord?.punch_out_time;

  const handleConfirmPunchOut = async () => {
    setShowConfirmModal(false);
    await onPunchOut();
  };

  return (
    <>
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] shadow-sm overflow-hidden transition-all">
        {/* Banner Alert for Errors or Success */}
        {actionSuccessMessage && (
          <div className="px-6 py-3.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-100 dark:border-emerald-800/60 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 animate-in fade-in">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccessMessage}</span>
            </div>
            <button
              onClick={onClearSuccess}
              className="p-1 rounded-md text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {actionError && (
          <div className="px-6 py-3.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-800/60 flex items-center justify-between text-xs text-rose-800 dark:text-rose-300 animate-in fade-in">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              onClick={onClearError}
              className="p-1 rounded-md text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {statusError && !statusLoading && (
          <div className="px-6 py-3.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-100 dark:border-amber-800/60 flex items-center justify-between text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Failed to fetch today&apos;s status: {statusError}</span>
            </div>
            <button
              onClick={onRetry}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* HERO PUNCH CONTROLLER */}
        <div className="p-6 sm:p-7 bg-white dark:bg-[#111726] border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            {/* Left Info & Status Badges */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors shadow-2xs">
                  <span className={`w-2 h-2 rounded-full ${statusCfg.bgClass} ${isOnDuty ? 'animate-ping' : ''}`} />
                  <span className={statusCfg.textClass}>{statusCfg.label}</span>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>{formatLocalDate(new Date().toISOString().split('T')[0])}</span>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  <span>{shiftName} ({shiftTimings})</span>
                </div>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {isOnDuty
                    ? 'Active Duty Session'
                    : hasPreviousShiftToday
                      ? 'Shift Recorded Today'
                      : 'Ready to Start Duty'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-xl">
                  {isOnDuty
                    ? 'You are currently on duty. Click Punch Out when you finish your shift.'
                    : hasPreviousShiftToday
                      ? `Current status: ${status}. Click Punch In to record another session.`
                      : 'Tap Punch In to start your work shift and record attendance.'}
                </p>
              </div>
            </div>

            {/* DYNAMIC PRIMARY ACTION BUTTON: SWITCHES BETWEEN COMPACT PUNCH IN & LIGHT-RED PUNCH OUT */}
            <div className="flex items-center gap-3 shrink-0">
              {isOnDuty ? (
                /* 🔴 PUNCH OUT BUTTON - COMPACT & LIGHT RED */
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  disabled={punchOutLoading}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100/90 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 font-semibold text-xs sm:text-sm shadow-2xs hover:shadow-xs disabled:opacity-60 transition-all cursor-pointer active:scale-95"
                  title="Punch Out and end duty session"
                >
                  {punchOutLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                      <span>Punching Out...</span>
                    </>
                  ) : (
                    <>
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Punch Out</span>
                    </>
                  )}
                </button>
              ) : (
                /* 🟢 PUNCH IN BUTTON - COMPACT & CLEAN */
                <button
                  type="button"
                  onClick={onPunchIn}
                  disabled={punchInLoading}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/90 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60 font-semibold text-xs sm:text-sm shadow-2xs hover:shadow-xs disabled:opacity-60 transition-all cursor-pointer active:scale-95"
                  title="Punch In to start duty"
                >
                  {punchInLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                      <span>Punching In...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 text-emerald-600" />
                      <span>Punch In</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Clean Shift Details (NO RUNNING TIMER) */}
        <div className="p-6 sm:p-7 bg-slate-50/60 dark:bg-[#0e1422]/60">
          {isOnDuty ? (
            /* Clean On-Duty Info Cards (No digital live timer) */
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[11px] font-medium">Punch In Time</span>
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {formatLocalTime(punchInTime)}
                </div>
                <div className="text-[10px] text-emerald-600 font-medium">Server verified</div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[11px] font-medium">Duty Status</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <div className="text-sm sm:text-base font-bold text-emerald-600 dark:text-emerald-400">
                  ON DUTY
                </div>
                <div className="text-[10px] text-slate-400">Shift active</div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[11px] font-medium">Assigned Shift</span>
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {shiftName}
                </div>
                <div className="text-[10px] text-slate-400">{shiftTimings}</div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[11px] font-medium">Arrival Status</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className={`text-sm sm:text-base font-bold ${(activeRecord?.late_minutes || 0) > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'
                  }`}>
                  {activeRecord?.late_minutes ? `${activeRecord.late_minutes}m late` : 'On Time'}
                </div>
                <div className="text-[10px] text-slate-400">Against shift window</div>
              </div>
            </div>
          ) : hasPreviousShiftToday ? (
            /* Completed Shift Statistics Breakdown */
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Today&apos;s Shift Breakdown</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 font-medium">Punch In</span>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
                    {formatLocalTime(punchInTime)}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 font-medium">Punch Out</span>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
                    {formatLocalTime(punchOutTime)}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 font-medium">Gross Duration</span>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
                    {formatDurationMinutes(activeRecord?.gross_duration_minutes)}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 font-medium">Net Duty</span>
                  <div className="text-sm font-bold text-teal-600 dark:text-teal-400 mt-1">
                    {formatDurationMinutes(activeRecord?.net_duration_minutes)}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 font-medium">Overtime</span>
                  <div className={`text-sm font-bold mt-1 ${(activeRecord?.overtime_minutes || 0) > 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-300'
                    }`}>
                    {formatDurationMinutes(activeRecord?.overtime_minutes)}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161d2f] border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400 font-medium">Final Status</span>
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1">
                    <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-bold border ${statusCfg.badgeClass}`}>
                      {status}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Not Checked In State Guidelines */
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <Timer className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Shift Timings: {shiftTimings}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Standard shift policy with automatic break deduction.
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Single-tap verification with logged-in credentials</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Punch Out */}
      {showConfirmModal && (
        <ModalPortal onClose={() => setShowConfirmModal(false)}>
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <LogOut className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Confirm Punch Out?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Are you sure you want to punch out now and end your duty session?
              </p>
            </div>

            {punchInTime && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 text-xs flex justify-between text-slate-500 dark:text-slate-400">
                <span>Punch-In Time:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {formatLocalTime(punchInTime)}
                </span>
              </div>
            )}

            <div className="pt-1 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPunchOut}
                disabled={punchOutLoading}
                className="w-1/2 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {punchOutLoading ? (
                  <>
                    <div className="w-3 h-3 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                    <span>Closing...</span>
                  </>
                ) : (
                  <span>Yes, Punch Out</span>
                )}
              </button>
            </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
