'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Truck, UserCheck, Clock, Warehouse, Scale, ChevronRight } from 'lucide-react';
import { gateService, type GateGuardDashboard as DashboardData } from '../../services/gateService';
import { extractErrorMessage, splitDateTime } from '../../lib/inward';
import InwardStatusBadge from './InwardStatusBadge';
import { GodownStockSummary, Tiles, count } from './dashboard/DashboardKit';

export default function GateGuardDashboard() {
  const [date, setDate] = useState('');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await gateService.getDashboard(date || undefined));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const pending = data?.pending_gate_verification_count ?? 0;
  const cards = [
    { label: 'Total truck entries done', value: data?.total_gate_entries_done, sub: `Today: ${data?.today_gate_entries_done ?? '—'}`, icon: Truck, color: 'text-blue-700', iconBg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
    { label: 'My verified entries', value: data?.my_total_gate_entries_done, sub: `My today: ${data?.my_today_gate_entries_done ?? '—'}`, icon: UserCheck, color: 'text-emerald-700', iconBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
    { label: 'Pending gate verification', value: data?.pending_gate_verification_count, sub: 'Registered at weighbridge, waiting outside', icon: Clock, color: pending > 0 ? 'text-amber-700' : 'text-slate-800', iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300', highlight: pending > 0 },
    { label: 'Trucks inside mill', value: data?.trucks_inside_mill_count, sub: 'Gate completed, still processing', icon: Warehouse, color: 'text-violet-700', iconBg: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300' },
    { label: 'Tonnage cleared today', value: data ? `${data.today_total_gross_weight_mt} MT` : undefined, sub: data ? `${data.today_total_gross_weight_kg} kg` : '', icon: Scale, color: 'text-teal-700', iconBg: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300' },
  ];

  return (
    <div className="max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-950 dark:text-white">Gate guard dashboard</h1>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {data ? `${data.guard_name} · ${data.target_date}` : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Dashboard date"
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-950 outline-none focus:border-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            title="Refresh"
            className="rounded-xl border border-slate-300 bg-white p-2 text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ label, value, sub, icon: Icon, color, iconBg, highlight }) => (
          <div
            key={label}
            className={`flex flex-col justify-between space-y-3 rounded-2xl border p-5 shadow-xs dark:bg-slate-900 ${highlight ? 'border-amber-300 bg-amber-50/70' : 'border-slate-200/80 bg-white dark:border-slate-800'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{label}</span>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <div>
              <div className={`text-2xl font-black tabular-nums ${color}`}>{value ?? '—'}</div>
              <div className="mt-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">{sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-emerald-900">
          Government: {data?.government_channel_entries_count ?? '—'}
        </span>
        <span className="rounded-full border border-sky-300 bg-sky-50 px-3 py-1 text-sky-900">
          Private: {data?.private_channel_entries_count ?? '—'}
        </span>
        <span className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-slate-800">
          Exited: {data?.completed_exited_trucks_count ?? '—'}
        </span>
        <span className="rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-rose-800">
          Cancelled: {data?.cancelled_entries_count ?? '—'}
        </span>
      </div>

      <Tiles items={[
        { label: 'Pending godown unloading', value: count(data?.pending_godown_unloading_count) },
        { label: 'Unloaded today', value: count(data?.godown_unloaded_today_count) },
      ]} />

      <GodownStockSummary rows={data?.godown_stock_summary} />

      <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-950 dark:text-white">Live recent activity</h2>
          <Link href="/dashboard/gate" className="group inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline">
            Open gate entry <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-bold text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <th className="px-3 pb-3">Gate token</th>
                <th className="px-3 pb-3">Vehicle</th>
                <th className="px-3 pb-3">Driver</th>
                <th className="px-3 pb-3">Material</th>
                <th className="px-3 pb-3">Godown</th>
                <th className="px-3 pb-3 text-right">Gross (kg)</th>
                <th className="px-3 pb-3">Gate entry</th>
                <th className="px-3 pb-3">Verified by</th>
                <th className="px-3 pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800 dark:divide-slate-800 dark:text-slate-200">
              {!data || data.recent_gate_entries.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center font-medium text-slate-600 dark:text-slate-400">
                    {loading ? 'Loading…' : 'No gate entries for this date.'}
                  </td>
                </tr>
              ) : (
                data.recent_gate_entries.map((row) => (
                  <tr key={row.inward_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-3.5">
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-900 dark:bg-slate-800 dark:text-slate-200">
                        {row.gate_token}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 font-mono font-bold text-slate-950 dark:text-white">{row.vehicle_number}</td>
                    <td className="px-3 py-3.5 text-slate-900 dark:text-slate-200">{row.driver_name || '—'}</td>
                    <td className="px-3 py-3.5">
                      <div className="text-slate-900 dark:text-slate-100">{row.material_type || '—'}</div>
                      <div className="text-[10px] font-medium text-slate-600 dark:text-slate-400">{row.procurement_channel}</div>
                    </td>
                    <td className="px-3 py-3.5">{row.godown_number ?? '-'}</td>
                    <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-950 dark:text-white">
                      {row.gross_weight_kg != null ? Number(row.gross_weight_kg).toLocaleString('en-IN') : '—'}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap" suppressHydrationWarning>
                      {(() => {
                        const parts = splitDateTime(row.gate_entry_date_time);
                        if (!parts) return <span className="text-slate-500 dark:text-slate-400">—</span>;
                        return (
                          <div>
                            <div className="font-semibold text-slate-950 dark:text-white">{parts.date}</div>
                            {parts.time && (
                              <div className="font-mono text-[11px] font-medium text-slate-600 dark:text-slate-400">{parts.time}</div>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-3.5 text-slate-800 dark:text-slate-200">{row.verified_by_name || '—'}</td>
                    <td className="px-3 py-3.5"><InwardStatusBadge status={row.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
