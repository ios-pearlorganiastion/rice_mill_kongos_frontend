'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import attendanceService, { type AttendanceDashboard } from '../../../services/attendanceService';
import type { GpsFix } from '../../../lib/attendanceCapture';
import { extractErrorMessage } from './attendanceUtils';

export function formatHMS(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${h}h ${m}m ${s}s`;
}

export interface AttendanceContextValue {
  data: AttendanceDashboard | null;
  loading: boolean;
  error: string | null;
  liveText: string;
  punchInLoading: boolean;
  punchOutLoading: boolean;
  actionError: string | null;
  actionSuccess: string | null;
  selfiePunch: (kind: 'in' | 'out', selfie: Blob, gps: GpsFix) => Promise<boolean>;
  punchIn: () => Promise<boolean>;
  punchOut: () => Promise<boolean>;
  clearActionError: () => void;
  clearActionSuccess: () => void;
  refresh: () => Promise<void>;
  subscribeOnChanged: (listener: () => void) => () => void;
}

const AttendanceContext = createContext<AttendanceContextValue | undefined>(undefined);

/**
 * Single shared attendance store for DashboardLayout (header pill) and AttendanceDashboardCard.
 * Calls GET /attendance/dashboard once on mount, on tab resume (>30s), at 12:00 AM IST cutoff,
 * and after punch/manual refresh - avoiding duplicate /attendance/my-status calls.
 */
export function AttendanceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AttendanceDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [punchInLoading, setPunchInLoading] = useState(false);
  const [punchOutLoading, setPunchOutLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [fetchedAt, setFetchedAt] = useState(() => Date.now());

  const lastVisibleFetch = useRef(0);
  const mounted = useRef(true);
  const listenersRef = useRef<Set<() => void>>(new Set());

  const subscribeOnChanged = useCallback((listener: () => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const notifyChanged = useCallback(() => {
    listenersRef.current.forEach((listener) => listener());
  }, []);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const res = await attendanceService.getDashboard();
      if (!mounted.current) return;
      const ts = Date.now();
      setFetchedAt(ts);
      setNow(ts);
      setData(res);
      setError(null);
    } catch (err) {
      if (!mounted.current) return;
      setError(extractErrorMessage(err));
    } finally {
      if (mounted.current && !quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    lastVisibleFetch.current = Date.now();
    const timer = window.setTimeout(() => void load(), 0);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastVisibleFetch.current > 30000) {
        lastVisibleFetch.current = Date.now();
        void load(true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      mounted.current = false;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  useEffect(() => {
    if (!data?.is_live_counting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [data?.is_live_counting, data?.cycle_end]);

  useEffect(() => {
    if (!data?.cycle_end) return;
    const ms = new Date(data.cycle_end).getTime() - Date.now();
    if (!Number.isFinite(ms) || ms > 2_000_000_000) return;
    const timer = window.setTimeout(() => void load(true), Math.max(ms, 0) + 1500);
    return () => window.clearTimeout(timer);
  }, [data?.cycle_end, load]);

  const punch = useCallback(
    async (kind: 'in' | 'out'): Promise<boolean> => {
      const setBusy = kind === 'in' ? setPunchInLoading : setPunchOutLoading;
      setBusy(true);
      setActionError(null);
      setActionSuccess(null);
      try {
        if (kind === 'in') await attendanceService.punchIn({ method: 'SELF_BUTTON' });
        else await attendanceService.punchOut({ method: 'SELF_BUTTON' });
        if (!mounted.current) return true;
        setActionSuccess(
          kind === 'in'
            ? 'Punched in. Your duty session is now active.'
            : 'Punched out. Today\u2019s working hours are saved.'
        );
        await load(true);
        notifyChanged();
        return true;
      } catch (err) {
        if (!mounted.current) return false;
        setActionError(extractErrorMessage(err));
        void load(true);
        return false;
      } finally {
        if (mounted.current) setBusy(false);
      }
    },
    [load, notifyChanged]
  );

  const selfiePunch = useCallback(
    async (kind: 'in' | 'out', selfie: Blob, gps: GpsFix): Promise<boolean> => {
      const setBusy = kind === 'in' ? setPunchInLoading : setPunchOutLoading;
      setBusy(true);
      setActionError(null);
      setActionSuccess(null);
      try {
        await attendanceService.selfiePunch(kind === 'in' ? 'punch-in' : 'punch-out', selfie, gps);
        if (!mounted.current) return true;
        setActionSuccess(
          kind === 'in'
            ? 'Punched in with selfie & GPS. Your duty session is now active.'
            : 'Punched out with selfie & GPS. Today\u2019s working hours are saved.'
        );
        await load(true);
        notifyChanged();
        return true;
      } catch (err) {
        if (!mounted.current) return false;
        setActionError(extractErrorMessage(err));
        void load(true);
        return false;
      } finally {
        if (mounted.current) setBusy(false);
      }
    },
    [load, notifyChanged]
  );

  const liveSeconds = data
    ? data.todays_working_seconds +
      (data.is_live_counting ? Math.max(0, Math.floor((now - fetchedAt) / 1000)) : 0)
    : 0;

  const punchIn = useCallback(() => punch('in'), [punch]);
  const punchOut = useCallback(() => punch('out'), [punch]);
  const clearActionError = useCallback(() => setActionError(null), []);
  const clearActionSuccess = useCallback(() => setActionSuccess(null), []);
  const refresh = useCallback(() => load(), [load]);

  return (
    <AttendanceContext.Provider
      value={{
        data,
        loading,
        error,
        liveText: formatHMS(liveSeconds),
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
        subscribeOnChanged,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendanceContext(): AttendanceContextValue {
  const ctx = useContext(AttendanceContext);
  if (!ctx) {
    throw new Error('useAttendanceContext must be used within AttendanceProvider');
  }
  return ctx;
}
