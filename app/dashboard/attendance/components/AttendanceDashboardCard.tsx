'use client';

import React, { useState } from 'react';
import { LogIn, LogOut, RefreshCw, AlertCircle, CheckCircle2, X, Timer } from 'lucide-react';
import { getAttendanceStatusConfig } from '../attendanceUtils';
import { useAttendanceDashboard } from '../useAttendanceDashboard';

/**
 * Any-role attendance widget - daily 12:00 PM IST cycle.
 * Shows "N/A" until punch in / punch out happen, counts working hours live,
 * and auto-resets after 12:00 PM IST (forgotten sessions show as INCOMPLETE).
 */
export default function AttendanceDashboardCard({ onChanged }: { onChanged?: () => void }) {
  const {
    data,
    loading,
    error,
    liveText,
    punchInLoading,
    punchOutLoading,
    actionError,
    actionSuccess,
    punchIn,
    punchOut,
    clearActionError,
    clearActionSuccess,
    refresh,
  } = useAttendanceDashboard(onChanged);
  const [confirmOut, setConfirmOut] = useState(false);

  const cfg = getAttendanceStatusConfig(data?.status);
  const StatusIcon = cfg.icon;
  const busy = punchInLoading || punchOutLoading;

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
      {actionSuccess && (
        <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {actionSuccess}
          </span>
          <button type="button" onClick={clearActionSuccess} aria-label="Dismiss" className="rounded p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900/40">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {(actionError || error) && (
        <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50 px-5 py-3 text-xs font-medium text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> {actionError || error}
          </span>
          <button
            type="button"
            onClick={actionError ? clearActionError : () => void refresh()}
            className="rounded px-2 py-1 font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/40"
          >
            {actionError ? <X className="h-3.5 w-3.5" /> : 'Retry'}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${cfg.badgeClass}`}>
              <StatusIcon className="h-3.5 w-3.5" />
              {loading && !data ? 'Loading…' : cfg.label}
            </span>
            <span className="text-[11px] text-slate-400">Day resets daily at 12:00 PM IST</span>
          </div>

          <div className="grid grid-cols-3 gap-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Punch in</p>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{data?.punch_in_display ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Punch out</p>
              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{data?.punch_out_display ?? 'N/A'}</p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                <Timer className={`h-3 w-3 ${data?.is_live_counting ? 'animate-pulse text-emerald-500' : ''}`} /> Working hours
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">{data ? liveText : '00h 00m 00s'}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading || busy}
            title="Refresh"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {data?.can_punch_in && (
            <button
              type="button"
              onClick={() => void punchIn()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {punchInLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              Punch In
            </button>
          )}
          {data?.can_punch_out && (
            <button
              type="button"
              onClick={() => setConfirmOut(true)}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {punchOutLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              Punch Out
            </button>
          )}
        </div>
      </div>

      {confirmOut && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setConfirmOut(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Punch out now?</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Your working hours so far ({liveText}) will be saved and the timer will stop.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmOut(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOut(false);
                  void punchOut();
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Yes, punch out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
