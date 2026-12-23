'use client';

import React from 'react';
import Link from 'next/link';
import { dashboardService } from '../../../services/dashboardService';
import { DashboardHeader, ErrorNote, Section, Tiles, panelCls, useDashboard } from './DashboardKit';

const label = (key: string) => key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const show = (v: unknown) =>
  v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
const HEADER_KEYS = ['target_date', 'role', 'checker_id', 'checker_name'];

/**
 * GET /staff/checker/dashboard
 * The response shape is not documented: plain values become tiles and lists become tables.
 */
export default function CheckerDashboard() {
  const { data, loading, error, date, setDate, reload } = useDashboard(dashboardService.getChecker);
  const entries = Object.entries(data ?? {}).filter(([k]) => !HEADER_KEYS.includes(k));
  const tiles = entries
    .filter(([, v]) => v === null || typeof v !== 'object')
    .map(([k, v]) => ({ label: label(k), value: show(v) }));
  const lists = entries.filter((e): e is [string, Record<string, unknown>[]] => Array.isArray(e[1]));
  const subtitle = [data?.checker_name, data?.target_date].filter(Boolean).join(' · ');

  return (
    <div className="max-w-7xl space-y-6">
      <DashboardHeader title="Quality checker dashboard" subtitle={subtitle} date={date} setDate={setDate} reload={reload} loading={loading} />
      <ErrorNote text={error} retry={reload} />
      {loading && !data && <p className="text-xs text-slate-500">Loading…</p>}
      {data && <Tiles items={tiles} />}
      {lists.map(([key, rows]) => {
        const columns = Object.keys(rows[0] ?? {});
        return (
          <Section key={key} title={label(key)}>
            <div className={`${panelCls} overflow-x-auto`}>
              {rows.length === 0 ? (
                <p className="text-xs text-slate-500">No records.</p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                      {columns.map((c) => <th key={c} className="whitespace-nowrap px-3 pb-2">{label(c)}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
                    {rows.map((row, i) => (
                      <tr key={i}>
                        {columns.map((c) => <td key={c} className="whitespace-nowrap px-3 py-2">{show(row[c])}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Section>
        );
      })}
      <Link href="/dashboard/inward-settlement" className="inline-block text-xs font-bold text-teal-700 hover:underline">
        Open quality check
      </Link>
    </div>
  );
}
