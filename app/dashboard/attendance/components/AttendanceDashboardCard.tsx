'use client';

import React, { useState } from 'react';
import { Camera, LogIn, LogOut, RefreshCw, AlertCircle, CheckCircle2, X, Timer } from 'lucide-react';
import SelfieCaptureModal from '../../../components/SelfieCaptureModal';
import { MapLink, SelfieThumb, resolveMapUrl } from '../../../components/AttendanceProof';
import { getAttendanceStatusConfig } from '../attendanceUtils';
import { useAttendanceDashboard } from '../useAttendanceDashboard';

/**
 * Any-role attendance widget - daily 12:00 AM IST cycle, shift-free, selfie + live GPS.
 * Shows "N/A" until punch in / punch out happen, counts working hours live,
 * and auto-resets at 12:00 AM IST (forgotten sessions show as INCOMPLETE).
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
    selfiePunch,
    punchIn,
    punchOut,
    clearActionError,
    clearActionSuccess,
    refresh,
  } = useAttendanceDashboard(onChanged);
  const [capture, setCapture] = useState<'in' | 'out' | null>(null);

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
      {((actionError && !capture) || error) && (
        <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50 px-5 py-3 text-xs font-medium text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> {(!capture && actionError) || error}
          </span>
          <button
            type="button"
            onClick={actionError && !capture ? clearActionError : () => void refresh()}
            className="rounded px-2 py-1 font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/40"
          >
            {actionError && !capture ? <X className="h-3.5 w-3.5" /> : 'Retry'}
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 p-4 sm:gap-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-8 min-w-0">
          <div className="space-y-1.5">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${cfg.badgeClass}`}>
              <StatusIcon className="h-3.5 w-3.5" />
              {loading && !data ? 'Loading…' : cfg.label}
            </span>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Day resets daily at 12:00 AM IST</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 sm:gap-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 pt-3 sm:pt-0 sm:pl-6">
            <div className="pr-3 sm:pr-6">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-400">Punch in</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-950 dark:text-white">{data?.punch_in_display ?? 'N/A'}</p>
            </div>
            <div className="pl-3 sm:px-6 border-l border-slate-200 dark:border-slate-800 sm:border-l-0">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-400">Punch out</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-950 dark:text-white">{data?.punch_out_display ?? 'N/A'}</p>
            </div>
            <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 sm:pl-6">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-400 whitespace-nowrap">
                <Timer className={`h-3 w-3 shrink-0 ${data?.is_live_counting ? 'animate-pulse text-emerald-500' : ''}`} /> Working hours
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-950 dark:text-white whitespace-nowrap">{data ? liveText : '00h 00m 00s'}</p>
            </div>
          </div>

          {(data?.punch_in_selfie_url || data?.punch_out_selfie_url || data?.punch_in_location || data?.punch_out_location) && (
            <div className="grid grid-cols-2 gap-5 border-t border-slate-100 pt-3 dark:border-slate-800 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
              <div className="flex items-center gap-2.5">
                <SelfieThumb url={data?.punch_in_selfie_url} label="Entry" />
                <div className="text-[11px] leading-tight">
                  <p className="font-semibold text-slate-500">Entry proof</p>
                  <MapLink url={data ? resolveMapUrl(data, 'in') : null} />
                  {data?.punch_in_location?.address && <p className="mt-0.5 max-w-[160px] truncate text-slate-400">{data.punch_in_location.address}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <SelfieThumb url={data?.punch_out_selfie_url} label="Exit" />
                <div className="text-[11px] leading-tight">
                  <p className="font-semibold text-slate-500">Exit proof</p>
                  <MapLink url={data ? resolveMapUrl(data, 'out') : null} />
                  {data?.punch_out_location?.address && <p className="mt-0.5 max-w-[160px] truncate text-slate-400">{data.punch_out_location.address}</p>}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading || busy}
            title="Refresh"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer transition-colors shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {data?.can_punch_in && (
            <>
              <button
                type="button"
                onClick={() => { clearActionError(); setCapture('in'); }}
                disabled={busy}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer shadow-xs transition-all active:scale-95 whitespace-nowrap"
              >
                {punchInLoading && capture === 'in' ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4 shrink-0" />}
                Punch In with Selfie
              </button>
              <button
                type="button"
                onClick={() => { clearActionError(); void punchIn(); }}
                disabled={busy}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
              >
                {punchInLoading && !capture ? <RefreshCw className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4 shrink-0" />}
                Without Selfie
              </button>
            </>
          )}
          {data?.can_punch_out && (
            <>
              <button
                type="button"
                onClick={() => { clearActionError(); setCapture('out'); }}
                disabled={busy}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer shadow-xs transition-all active:scale-95 whitespace-nowrap"
              >
                {punchOutLoading && capture === 'out' ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4 shrink-0" />}
                Punch Out with Selfie
              </button>
              <button
                type="button"
                onClick={() => { clearActionError(); void punchOut(); }}
                disabled={busy}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
              >
                {punchOutLoading && !capture ? <RefreshCw className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4 shrink-0" />}
                Without Selfie
              </button>
            </>
          )}
        </div>
      </div>

      {capture && (
        <SelfieCaptureModal
          mode={capture}
          busy={capture === 'in' ? punchInLoading : punchOutLoading}
          error={actionError}
          note={capture === 'out' ? `Your working hours so far (${liveText}) will be saved and the timer will stop.` : undefined}
          onClose={() => setCapture(null)}
          onSubmit={async (selfie, gps) => {
            const ok = await selfiePunch(capture, selfie, gps);
            if (ok) setCapture(null);
          }}
          onFallback={async () => {
            const ok = capture === 'in' ? await punchIn() : await punchOut();
            if (ok) setCapture(null);
          }}
        />
      )}
    </div>
  );
}
