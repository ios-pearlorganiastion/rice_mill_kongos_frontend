import { useState, useEffect, useCallback, useRef } from 'react';
import attendanceService, {
  AttendanceRecord,
  MyStatusResponse,
  MonthlySummary,
} from '../../../services/attendanceService';
import { extractErrorMessage } from './attendanceUtils';

export interface UseAttendanceReturn {
  // Duty Status
  statusData: MyStatusResponse | null;
  statusLoading: boolean;
  statusError: string | null;
  liveSeconds: number;
  lastRecord: AttendanceRecord | null;

  // Punch actions
  punchInLoading: boolean;
  punchOutLoading: boolean;
  actionError: string | null;
  actionSuccessMessage: string | null;
  punchIn: () => Promise<boolean>;
  punchOut: () => Promise<boolean>;
  clearActionError: () => void;
  clearActionSuccess: () => void;

  // Monthly summary
  selectedMonth: number;
  selectedYear: number;
  summary: MonthlySummary | null;
  summaryLoading: boolean;
  summaryError: string | null;
  changeMonthYear: (month: number, year: number) => void;

  // History
  history: AttendanceRecord[];
  historyLoading: boolean;
  historyError: string | null;
  page: number;
  limit: number;
  hasMore: boolean;
  nextPage: () => void;
  prevPage: () => void;
  setPage: (p: number) => void;

  // Refresh
  refreshStatus: () => Promise<void>;
  refreshSummary: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

export function useAttendance(): UseAttendanceReturn {
  // Initial date reference
  const now = new Date();
  const initialMonth = now.getMonth() + 1; // 1-12
  const initialYear = now.getFullYear();

  // 1. Status state
  const [statusData, setStatusData] = useState<MyStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [liveSeconds, setLiveSeconds] = useState<number>(0);
  const [lastRecord, setLastRecord] = useState<AttendanceRecord | null>(null);

  // 2. Action states
  const [punchInLoading, setPunchInLoading] = useState<boolean>(false);
  const [punchOutLoading, setPunchOutLoading] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // 3. Summary states
  const [selectedMonth, setSelectedMonth] = useState<number>(initialMonth);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // 4. History states
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [page, setPage] = useState<number>(0);
  const limit = 15;
  const [hasMore, setHasMore] = useState<boolean>(false);

  // Unmount & active tracker to ignore stale requests
  const isMounted = useRef<boolean>(true);
  const lastResumeFetchTime = useRef<number>(Date.now());

  // -------------------------------------------------------------
  // Load Duty Status (GET /attendance/my-status)
  // -------------------------------------------------------------
  const loadStatus = useCallback(async (quiet = false) => {
    if (!quiet) setStatusLoading(true);
    setStatusError(null);

    try {
      const data = await attendanceService.getMyStatus();
      if (!isMounted.current) return;

      const isUnclosed = Boolean(
        data.attendance_record?.punch_in_time && !data.attendance_record?.punch_out_time
      );
      const normalizedStatus = isUnclosed ? 'ON_DUTY' : (data.status || 'NOT_CHECKED_IN');

      setStatusData({
        ...data,
        status: normalizedStatus,
      });
      if (data.attendance_record) {
        setLastRecord(data.attendance_record);
      }
    } catch (err: unknown) {
      if (!isMounted.current) return;
      const msg = extractErrorMessage(err);
      setStatusError(msg);
    } finally {
      if (isMounted.current && !quiet) {
        setStatusLoading(false);
      }
    }
  }, []);

  // -------------------------------------------------------------
  // Load Monthly Summary (GET /attendance/my-summary?month=MM&year=YYYY)
  // -------------------------------------------------------------
  const loadSummary = useCallback(async (month: number, year: number) => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await attendanceService.getMySummary(month, year);
      if (!isMounted.current) return;
      setSummary(res);
    } catch (err: unknown) {
      if (!isMounted.current) return;
      setSummaryError(extractErrorMessage(err));
    } finally {
      if (isMounted.current) {
        setSummaryLoading(false);
      }
    }
  }, []);

  // -------------------------------------------------------------
  // Load History (GET /attendance/my-history?skip=X&limit=Y)
  // -------------------------------------------------------------
  const loadHistory = useCallback(async (pageNum: number) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const skip = pageNum * limit;
      const res = await attendanceService.getMyHistory(skip, limit + 1);
      if (!isMounted.current) return;

      if (Array.isArray(res)) {
        if (res.length > limit) {
          setHasMore(true);
          setHistory(res.slice(0, limit));
        } else {
          setHasMore(false);
          setHistory(res);
        }

        // Auto-sync: if page 0 has a record with punch_in but no punch_out, user is ON_DUTY!
        if (pageNum === 0 && res.length > 0) {
          const latest = res[0];
          if (latest && latest.punch_in_time && !latest.punch_out_time) {
            setLastRecord(latest);
            setStatusData((prev) => {
              if (prev?.status === 'ON_DUTY') return prev;
              return {
                status: 'ON_DUTY',
                shift_name: latest.shift_name || prev?.shift_name || 'General Shift',
                shift_timings: prev?.shift_timings || '09:00 - 18:00',
                on_duty_since: latest.punch_in_time,
                elapsed_minutes: 0,
                attendance_record: latest,
              };
            });
          }
        }
      } else {
        setHistory([]);
        setHasMore(false);
      }
    } catch (err: unknown) {
      if (!isMounted.current) return;
      setHistoryError(extractErrorMessage(err));
    } finally {
      if (isMounted.current) {
        setHistoryLoading(false);
      }
    }
  }, [limit]);

  // -------------------------------------------------------------
  // 1. Initial Status Fetch on Mount
  // -------------------------------------------------------------
  useEffect(() => {
    isMounted.current = true;
    loadStatus();

    // Throttled visibilitychange listener (min 30s interval, NO focus listener spam)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const nowMs = Date.now();
        if (nowMs - lastResumeFetchTime.current > 30000) {
          lastResumeFetchTime.current = nowMs;
          loadStatus(true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      isMounted.current = false;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadStatus]);

  // -------------------------------------------------------------
  // 2. Summary Fetch: ONLY runs when month or year changes
  // -------------------------------------------------------------
  useEffect(() => {
    loadSummary(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, loadSummary]);

  // -------------------------------------------------------------
  // 3. History Fetch: ONLY runs when page changes
  // -------------------------------------------------------------
  useEffect(() => {
    loadHistory(page);
  }, [page, loadHistory]);

  // -------------------------------------------------------------
  // Punch In Action (POST /attendance/punch-in)
  // -------------------------------------------------------------
  const punchIn = useCallback(async (): Promise<boolean> => {
    setPunchInLoading(true);
    setActionError(null);
    setActionSuccessMessage(null);

    try {
      const result = await attendanceService.punchIn();
      if (!isMounted.current) return false;

      setLastRecord(result);
      setStatusData((prev) => ({
        status: 'ON_DUTY',
        shift_name: result.shift_name || prev?.shift_name || 'General Shift',
        shift_timings: prev?.shift_timings || '09:00 - 18:00',
        on_duty_since: result.punch_in_time,
        elapsed_minutes: 0,
        attendance_record: result,
      }));

      setActionSuccessMessage('Successfully punched in! Duty session is now active.');

      // Refresh summary & history in background
      loadSummary(selectedMonth, selectedYear);
      loadHistory(0);
      return true;
    } catch (err: unknown) {
      if (!isMounted.current) return false;
      const errorMsg = extractErrorMessage(err);

      // Auto-detect if user is already checked in and switch UI to ON_DUTY immediately
      const isAlreadyCheckedIn =
        errorMsg.toLowerCase().includes('already checked in') ||
        errorMsg.toLowerCase().includes('already punched in') ||
        errorMsg.toLowerCase().includes('duty session');

      if (isAlreadyCheckedIn) {
        setStatusData((prev) => ({
          status: 'ON_DUTY',
          shift_name: prev?.shift_name || 'General Shift',
          shift_timings: prev?.shift_timings || '09:00 - 18:00',
          on_duty_since: prev?.on_duty_since || new Date().toISOString(),
          elapsed_minutes: 0,
          attendance_record: prev?.attendance_record || null,
        }));
        setActionError(null);
        setActionSuccessMessage('Active duty session detected. Switched to Punch Out.');
        loadHistory(0);
        return false;
      }

      setActionError(errorMsg);

      // In case 400 means already checked in, re-fetch status to synchronize UI
      loadStatus(true);
      return false;
    } finally {
      if (isMounted.current) {
        setPunchInLoading(false);
      }
    }
  }, [loadStatus, loadSummary, loadHistory, selectedMonth, selectedYear]);

  // -------------------------------------------------------------
  // Punch Out Action (POST /attendance/punch-out)
  // -------------------------------------------------------------
  const punchOut = useCallback(async (): Promise<boolean> => {
    setPunchOutLoading(true);
    setActionError(null);
    setActionSuccessMessage(null);

    try {
      const result = await attendanceService.punchOut();
      if (!isMounted.current) return false;

      setLastRecord(result);
      setLiveSeconds(0);

      setStatusData((prev) => ({
        status: result.status || 'HALF_DAY',
        shift_name: result.shift_name || prev?.shift_name || 'General Shift',
        shift_timings: prev?.shift_timings || '09:00 - 18:00',
        on_duty_since: null,
        elapsed_minutes: 0,
        attendance_record: result,
      }));

      setActionSuccessMessage(
        `Punch out recorded! Status: ${result.status} • Net duration: ${result.net_duration_minutes || 0} mins.`
      );

      // Refresh summary & history in background
      loadSummary(selectedMonth, selectedYear);
      loadHistory(0);
      return true;
    } catch (err: unknown) {
      if (!isMounted.current) return false;
      const errorMsg = extractErrorMessage(err);
      setActionError(errorMsg);

      // In case 400 means no active duty session, re-fetch status to synchronize UI
      loadStatus(true);
      return false;
    } finally {
      if (isMounted.current) {
        setPunchOutLoading(false);
      }
    }
  }, [loadStatus, loadSummary, loadHistory, selectedMonth, selectedYear]);

  // Month navigation
  const changeMonthYear = useCallback(
    (month: number, year: number) => {
      setSelectedMonth(month);
      setSelectedYear(year);
    },
    []
  );

  // Pagination navigation
  const nextPage = useCallback(() => {
    if (hasMore) {
      setPage((prev) => prev + 1);
    }
  }, [hasMore]);

  const prevPage = useCallback(() => {
    if (page > 0) {
      setPage((prev) => prev - 1);
    }
  }, [page]);

  const handleSetPage = useCallback((p: number) => {
    setPage(p);
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadStatus(),
      loadSummary(selectedMonth, selectedYear),
      loadHistory(page),
    ]);
  }, [loadStatus, loadSummary, selectedMonth, selectedYear, loadHistory, page]);

  return {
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
    clearActionError: () => setActionError(null),
    clearActionSuccess: () => setActionSuccessMessage(null),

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
    setPage: handleSetPage,

    refreshStatus: () => loadStatus(),
    refreshSummary: () => loadSummary(selectedMonth, selectedYear),
    refreshHistory: () => loadHistory(page),
    refreshAll,
  };
}
