'use client';

import React from 'react';
import Link from 'next/link';
import attendanceService from '../../../services/attendanceService';
import HrComplianceSummary from './HrComplianceSummary';
import { DashboardHeader, ErrorNote, Tiles, count, useDashboard } from './DashboardKit';

/** GET /attendance/hr/dashboard - home screen for the HR role. */
export default function HrLiveDashboard() {
  const { data: d, loading, error, date, setDate, reload } = useDashboard(attendanceService.getHrDashboard);

  return (
    <div className="max-w-7xl space-y-6">
      <DashboardHeader title="HR live dashboard" subtitle={d?.date ?? d?.target_date} date={date} setDate={setDate} reload={reload} loading={loading} />
      <ErrorNote text={error} retry={reload} />
      {loading && !d && <p className="text-xs text-slate-500">Loading…</p>}
      {d && (
        <>
          <Tiles items={[
            { label: 'Total active staff', value: count(d.total_active_staff) },
            { label: 'Currently on duty', value: count(d.on_duty_count) },
            { label: 'Not checked in', value: count(d.not_checked_in_count) },
            { label: 'Late arrivals', value: count(d.late_arrivals_count) },
          ]} />
          <HrComplianceSummary data={d} />
        </>
      )}
      <Link href="/dashboard/hr" className="inline-block text-xs font-bold text-teal-700 hover:underline">
        Open HR and labour
      </Link>
    </div>
  );
}
