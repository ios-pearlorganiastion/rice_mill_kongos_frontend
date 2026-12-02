'use client';

import React from 'react';
import {
  History,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Clock,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  formatLocalDate,
  formatLocalTime,
  formatDurationMinutes,
  getAttendanceStatusConfig,
} from '../attendanceUtils';
import type { AttendanceRecord } from '../../../../services/attendanceService';
import { MapLink, SelfieThumb, resolveMapUrl } from '../../../components/AttendanceProof';

interface AttendanceHistoryProps {
  history: AttendanceRecord[];
  loading: boolean;
  error: string | null;
  page: number;
  limit: number;
  hasMore: boolean;
  onNextPage: () => void;
  onPrevPage: () => void;
  onRefresh: () => void;
}

export default function AttendanceHistory({
  history,
  loading,
  error,
  page,
  limit,
  hasMore,
  onNextPage,
  onPrevPage,
  onRefresh,
}: AttendanceHistoryProps) {
  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] shadow-sm overflow-hidden transition-all">
      {/* Table Header / Action Bar */}
      <div className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <History className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Personal Attendance History
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Log of your verified punch ins, punch outs, durations, and compliance statuses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh History"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-50 transition cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="p-6">
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Failed to load history: {error}</span>
            </div>
            <button
              onClick={onRefresh}
              className="font-bold underline hover:no-underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      ) : loading && history.length === 0 ? (
        <div className="p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
          <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">Loading attendance history...</span>
        </div>
      ) : history.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto">
            <Calendar className="w-6 h-6" />
          </div>
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
            No attendance records found
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
            Your shift records will appear here as soon as you record your first punch in.
          </p>
        </div>
      ) : (
        <>
          {/* Responsive Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-[#0e1422] text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200/60 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-4">Shift</th>
                  <th className="py-3.5 px-4">Punch In</th>
                  <th className="py-3.5 px-4">Punch Out</th>
                  <th className="py-3.5 px-4">Net Duty</th>
                  <th className="py-3.5 px-4">Late</th>
                  <th className="py-3.5 px-4">Overtime</th>
                  <th className="py-3.5 px-4">Selfie In</th>
                  <th className="py-3.5 px-4">Selfie Out</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Method</th>
                  <th className="py-3.5 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {history.map((record) => {
                  const cfg = getAttendanceStatusConfig(record.status);
                  const isLate = (record.late_minutes || 0) > 0;
                  const hasOT = (record.overtime_minutes || 0) > 0;

                  return (
                    <tr
                      key={record.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Date */}
                      <td className="py-4 px-6 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatLocalDate(record.attendance_date)}
                      </td>

                      {/* Shift */}
                      <td className="py-4 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {record.shift_name || 'General Shift'}
                      </td>

                      {/* Punch In */}
                      <td className="py-4 px-4 font-mono font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {formatLocalTime(record.punch_in_time)}
                      </td>

                      {/* Punch Out */}
                      <td className="py-4 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {record.punch_out_time ? (
                          formatLocalTime(record.punch_out_time)
                        ) : record.status === 'ON_DUTY' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Active
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>

                      {/* Net Duration */}
                      <td className="py-4 px-4 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {record.net_duration_minutes !== undefined && record.net_duration_minutes !== null
                          ? formatDurationMinutes(record.net_duration_minutes)
                          : '—'}
                      </td>

                      {/* Late Arrival */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {isLate ? (
                          <span className="text-amber-600 dark:text-amber-400 font-bold">
                            +{record.late_minutes}m
                          </span>
                        ) : (
                          <span className="text-slate-400">0m</span>
                        )}
                      </td>

                      {/* Overtime */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {hasOT ? (
                          <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                            +{formatDurationMinutes(record.overtime_minutes)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Selfie proofs + GPS map links (Cloudinary / Google Maps) */}
                      <td className="py-4 px-4">
                        <SelfieThumb url={record.punch_in_selfie_url} label="Entry" />
                      </td>
                      <td className="py-4 px-4">
                        <SelfieThumb url={record.punch_out_selfie_url} label="Exit" />
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <MapLink url={resolveMapUrl(record, 'in')} label="Entry map" />
                          {resolveMapUrl(record, 'out') && <MapLink url={resolveMapUrl(record, 'out')} label="Exit map" />}
                        </div>
                      </td>

                      {/* Punch Method */}
                      <td className="py-4 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap text-[11px]">
                        {record.punch_in_method || '—'}
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${cfg.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.bgClass}`} />
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="p-4 sm:p-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <div>
              Showing Page <span className="font-bold text-slate-800 dark:text-slate-200">{page + 1}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrevPage}
                disabled={page === 0 || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={onNextPage}
                disabled={!hasMore || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
