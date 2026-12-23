'use client';

import React from 'react';
import type { HrDashboard } from '../../../services/attendanceService';
import { Section, Tiles, count, panelCls } from './DashboardKit';

/** KYC / monthly statement counts and shift-wise headcount. */
export default function HrComplianceSummary({ data }: { data: HrDashboard }) {
  const shifts = data.shift_wise_headcount ?? [];
  return (
    <>
      <Tiles items={[
        { label: 'Pending KYC', value: count(data.pending_kyc_count) },
        { label: 'Draft monthly statements', value: count(data.monthly_statements_draft_count) },
        { label: 'Submitted / locked statements', value: count(data.monthly_statements_submitted_count) },
      ]} />
      <Section title="Shift-wise headcount">
        <div className={`${panelCls} overflow-x-auto`}>
          {shifts.length === 0 ? (
            <p className="text-xs text-slate-500">No shift data for this date.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="pb-2">Shift</th>
                  <th className="pb-2 text-right">Present</th>
                  <th className="pb-2 text-right">On duty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
                {shifts.map((s) => (
                  <tr key={s.shift_name}>
                    <td className="py-2 font-semibold">{s.shift_name}</td>
                    <td className="py-2 text-right font-mono">{count(s.present_count)}</td>
                    <td className="py-2 text-right font-mono">{count(s.on_duty_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Section>
    </>
  );
}
