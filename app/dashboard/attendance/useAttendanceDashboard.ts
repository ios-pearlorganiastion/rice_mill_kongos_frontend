import { useCallback, useEffect, useRef, useState } from 'react';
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

/**
 * Any-role attendance card state (daily 12:00 AM IST cycle, shift-free).
 *  - GET /attendance/dashboard           -> status, "N/A" punch times, selfies, GPS, working seconds
 *  - POST /attendance/selfie/punch-in    -> multipart selfie + GPS (Cloudinary), then re-fetch
 *  - POST /attendance/selfie/punch-out   -> multipart exit selfie + GPS, then re-fetch
 *  - POST /attendance/punch-in | punch-out -> JSON fallback (SELF_BUTTON)
 * The working-hours timer ticks locally (no polling) and the card re-fetches
 * automatically when the 12:00 AM IST cycle boundary (cycle_end) is crossed.
 */
export function useAttendanceDashboard(onChanged?: () => void) {
  const [data, setData] = useState<AttendanceDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [punchInLoading, setPunchInLoading] = useState(false);
  const [punchOutLoading, setPunchOutLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const fetchedAt = useRef(Date.now());
  const lastVisibleFetch = useRef(Date.now());
  const mounted = useRef(true);
  const onChangedRef = useRef(onChanged);

  useEffect(() => {
    onChangedRef.current = onChanged;
  }, [onChanged]);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const res = await attendanceService.getDashboard();
      if (!mounted.current) return;
      fetchedAt.current = Date.now();
      setNow(Date.now());
      setData(res);
      setError(null);
    } catch (err) {
      if (!mounted.current) return;
      setError(extractErrorMessage(err));
    } finally {
      if (mounted.current && !quiet) setLoading(false);
    }
  }, []);

  // Initial load + re-sync when the tab becomes visible again (throttled to 30s).
  useEffect(() => {
    mounted.current = true;
    void load();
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
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  // Live working-hours ticker (only while ON_DUTY / is_live_counting).
  useEffect(() => {
    if (!data?.is_live_counting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [data?.is_live_counting, data?.cycle_end]);

  // 12:00 AM IST cutoff -> fetch the fresh day automatically.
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
        setActionSuccess(kind === 'in' ? 'Punched in. Your duty session is now active.' : 'Punched out. Today\u2019s working hours are saved.');
        await load(true);
        onChangedRef.current?.();
        return true;
      } catch (err) {
        if (!mounted.current) return false;
        setActionError(extractErrorMessage(err));
        void load(true); // re-sync buttons with the server state
        return false;
      } finally {
        if (mounted.current) setBusy(false);
      }
    },
    [load],
  );

  // Selfie + live GPS punch (multipart). Throws nothing: returns true on success, error is exposed via actionError.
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
          kind === 'in' ? 'Punched in with selfie & GPS. Your duty session is now active.' : 'Punched out with selfie & GPS. Today\u2019s working hours are saved.',
        );
        await load(true);
        onChangedRef.current?.();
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
    [load],
  );

  const liveSeconds = data
    ? data.todays_working_seconds +
      (data.is_live_counting ? Math.max(0, Math.floor((now - fetchedAt.current) / 1000)) : 0)
    : 0;

  return {
    data,
    loading,
    error,
    liveText: formatHMS(liveSeconds),
    punchInLoading,
    punchOutLoading,
    actionError,
    actionSuccess,
    selfiePunch,
    punchIn: () => punch('in'),
    punchOut: () => punch('out'),
    clearActionError: () => setActionError(null),
    clearActionSuccess: () => setActionSuccess(null),
    refresh: () => load(),
  };
}
