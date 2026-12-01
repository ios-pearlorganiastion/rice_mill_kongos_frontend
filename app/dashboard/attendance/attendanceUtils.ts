import React from 'react';
import { CheckCircle2, Clock, AlertCircle, Coffee, ShieldCheck, UserX } from 'lucide-react';

/**
 * Format UTC ISO timestamp into local employee time (e.g., "09:05 AM")
 */
export function formatLocalTime(isoString?: string | null): string {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  } catch {
    return '—';
  }
}

/**
 * Format short local time without seconds (e.g., "09:05 AM")
 */
export function formatShortTime(isoString?: string | null): string {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '—';
  }
}

/**
 * Format date string or ISO timestamp into readable string (e.g., "Wed, 25 Nov 2026")
 */
export function formatLocalDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    // If it's pure YYYY-MM-DD
    const parts = dateStr.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const date = new Date(year, month, day);
      return date.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }

    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

/**
 * Format minutes into "Xh Ym" or "0m"
 */
export function formatDurationMinutes(minutes?: number | null): string {
  if (minutes === undefined || minutes === null || isNaN(minutes) || minutes <= 0) {
    return '0m';
  }
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

/**
 * Format seconds into HH:MM:SS for live clock display
 */
export function formatSecondsToHMS(totalSeconds: number): {
  hours: string;
  minutes: string;
  seconds: string;
  display: string;
} {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  const hh = String(hrs).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');

  return {
    hours: hh,
    minutes: mm,
    seconds: ss,
    display: `${hh}:${mm}:${ss}`,
  };
}

export interface StatusBadgeConfig {
  label: string;
  badgeClass: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  icon: React.ElementType;
}

/**
 * Get visual styling config for attendance status
 */
export function getAttendanceStatusConfig(rawStatus?: string | null): StatusBadgeConfig {
  const normalized = (rawStatus || '').toUpperCase().trim();

  switch (normalized) {
    case 'ON_DUTY':
      return {
        label: 'On Duty',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800',
        textClass: 'text-emerald-600 dark:text-emerald-400',
        bgClass: 'bg-emerald-500',
        borderClass: 'border-emerald-500',
        icon: Clock,
      };
    case 'PRESENT':
      return {
        label: 'Present',
        badgeClass: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-400 dark:border-teal-800',
        textClass: 'text-teal-600 dark:text-teal-400',
        bgClass: 'bg-teal-500',
        borderClass: 'border-teal-500',
        icon: CheckCircle2,
      };
    case 'HALF_DAY':
      return {
        label: 'Half Day',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
        textClass: 'text-amber-600 dark:text-amber-400',
        bgClass: 'bg-amber-500',
        borderClass: 'border-amber-500',
        icon: Coffee,
      };
    case 'OFF_DUTY':
      return {
        label: 'Off Duty',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800',
        textClass: 'text-blue-600 dark:text-blue-400',
        bgClass: 'bg-blue-500',
        borderClass: 'border-blue-500',
        icon: ShieldCheck,
      };
    case 'INCOMPLETE':
      return {
        label: 'Incomplete (no punch out)',
        badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-800',
        textClass: 'text-orange-600 dark:text-orange-400',
        bgClass: 'bg-orange-500',
        borderClass: 'border-orange-500',
        icon: AlertCircle,
      };
    case 'ABSENT':
      return {
        label: 'Absent',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
        textClass: 'text-rose-600 dark:text-rose-400',
        bgClass: 'bg-rose-500',
        borderClass: 'border-rose-500',
        icon: UserX,
      };
    case 'NOT_CHECKED_IN':
    default:
      return {
        label: 'Not Checked In',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        textClass: 'text-slate-500 dark:text-slate-400',
        bgClass: 'bg-slate-400',
        borderClass: 'border-slate-400',
        icon: AlertCircle,
      };
  }
}

/**
 * Extract user-friendly error message from Axios or API rejection
 */
export function extractErrorMessage(error: unknown): string {
  if (!error) return 'An unexpected error occurred. Please try again.';
  const err = error as {
    response?: {
      data?: {
        detail?: string | Array<{ msg?: string }>;
        message?: string;
      };
      status?: number;
    };
    message?: string;
  };

  const detail = err.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (err.response?.data?.message) return err.response.data.message;
  if (err.message?.includes('timeout') || err.message?.includes('Network Error')) {
    return 'Backend server / DevTunnel is unreachable or timed out. Please verify your backend server is running.';
  }
  if (err.response?.status === 400) return 'Invalid request or already checked in.';
  if (err.response?.status === 401) return 'Session expired. Please log in again.';
  if (err.response?.status === 500) return 'Server error. Please try again shortly.';
  if (err.message) return err.message;

  return 'Failed to complete attendance request. Please check your network connection.';
}
