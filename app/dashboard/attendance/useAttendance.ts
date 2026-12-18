import { useState, useEffect, useCallback, useRef } from 'react';
import attendanceService, {
  AttendanceRecord,
  MonthlySummary,
} from '../../../services/attendanceService';
import { extractErrorMessage } from './attendanceUtils';

export interface UseAttendanceReturn {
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
  hasMore: boolean;
  nextPage: () => void;
  prevPage: () => void;

  // Refresh
  refreshSummary: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

const HISTORY_PAGE_SIZE = 15;

export function useAttendance(): UseAttendanceReturn {
  const [initialDate] = useState(() => new Date());
  const [selectedMonth, setSelectedMonth] = useState<number>(() => initialDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(() => initialDate.getFullYear());
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState<boolean>(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [page, setPage] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);

  const isMounted = useRef<boolean>(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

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
      if (isMounted.current) setSummaryLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (pageNum: number) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const skip = pageNum * HISTORY_PAGE_SIZE;
      const res = await attendanceService.getMyHistory(skip, HISTORY_PAGE_SIZE + 1);
      if (!isMounted.current) return;

      if (Array.isArray(res)) {
        if (res.length > HISTORY_PAGE_SIZE) {
          setHasMore(true);
          setHistory(res.slice(0, HISTORY_PAGE_SIZE));
        } else {
          setHasMore(false);
          setHistory(res);
        }
      } else {
        setHistory([]);
        setHasMore(false);
      }
    } catch (err: unknown) {
      if (!isMounted.current) return;
      setHistoryError(extractErrorMessage(err));
    } finally {
      if (isMounted.current) setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadSummary(selectedMonth, selectedYear), 0);
    return () => window.clearTimeout(timer);
  }, [selectedMonth, selectedYear, loadSummary]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadHistory(page), 0);
    return () => window.clearTimeout(timer);
  }, [page, loadHistory]);

  const changeMonthYear = useCallback((month: number, year: number) => {
    setSelectedMonth(month);
    setSelectedYear(year);
  }, []);

  const nextPage = useCallback(() => {
    if (hasMore) setPage((prev) => prev + 1);
  }, [hasMore]);

  const prevPage = useCallback(() => {
    if (page > 0) setPage((prev) => prev - 1);
  }, [page]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadSummary(selectedMonth, selectedYear), loadHistory(page)]);
  }, [loadSummary, selectedMonth, selectedYear, loadHistory, page]);

  return {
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

    refreshSummary: () => loadSummary(selectedMonth, selectedYear),
    refreshHistory: () => loadHistory(page),
    refreshAll,
  };
}
