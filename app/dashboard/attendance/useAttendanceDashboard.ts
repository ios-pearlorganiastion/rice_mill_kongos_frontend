import { useEffect, useRef } from 'react';
import { formatHMS, useAttendanceContext } from './AttendanceContext';

export { formatHMS };

/**
 * Reads shared daily attendance state from AttendanceProvider (single GET /attendance/dashboard call)
 * and registers an optional `onChanged` callback for after punch-in / punch-out.
 */
export function useAttendanceDashboard(onChanged?: () => void) {
  const ctx = useAttendanceContext();
  const onChangedRef = useRef(onChanged);

  useEffect(() => {
    onChangedRef.current = onChanged;
  }, [onChanged]);

  useEffect(() => {
    return ctx.subscribeOnChanged(() => {
      onChangedRef.current?.();
    });
  }, [ctx]);

  return {
    data: ctx.data,
    loading: ctx.loading,
    error: ctx.error,
    liveText: ctx.liveText,
    punchInLoading: ctx.punchInLoading,
    punchOutLoading: ctx.punchOutLoading,
    actionError: ctx.actionError,
    actionSuccess: ctx.actionSuccess,
    selfiePunch: ctx.selfiePunch,
    punchIn: ctx.punchIn,
    punchOut: ctx.punchOut,
    clearActionError: ctx.clearActionError,
    clearActionSuccess: ctx.clearActionSuccess,
    refresh: ctx.refresh,
  };
}
