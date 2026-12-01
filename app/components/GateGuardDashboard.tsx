'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Truck, UserCheck, Clock, Warehouse, Scale, ChevronRight } from 'lucide-react';
import { gateService, type GateGuardDashboard as DashboardData } from '../../services/gateService';
import { extractErrorMessage, formatDateTime } from '../../lib/inward';
import InwardStatusBadge from './InwardStatusBadge';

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
    { label: 'Total truck entries done', value: data?.total_gate_entries_done, sub: `Today: ${data?.today_gate_entries_done ?? '—'}`, icon: Truck, color: 'text-blue-700' },
    { label: 'My verified entries', value: data?.my_total_gate_entries_done, sub: `My today: ${data?.my_today_gate_entries_done ?? '—'}`, icon: UserCheck, color: 'text-emerald-600' },
    { label: 'Pending gate verification', value: data?.pending_gate_verification_count, sub: 'Registered at weighbridge, waiting outside', icon: Clock, color: pending > 0 ? 'text-amber-600' : 'text-slate-700', highlight: pending > 0 },
    { label: 'Trucks inside mill', value: data?.trucks_inside_mill_count, sub: 'Gate completed, still processing', icon: Warehouse, color: 'text-violet-600' },
    { label: 'Tonnage cleared today', value: data ? `${data.today_total_gross_weight_mt} MT` : undefined, sub: data ? `${data.today_total_gross_weight_kg} kg` : '', icon: Scale, color: 'text-teal-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Gate guard dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data ? `${data.guard_name} · ${data.target_date}` : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Dashboard date"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            title="Refresh"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ label, value, sub, icon: Icon, color, highlight }) => (
          <div
            key={label}
            className={`space-y-1 rounded-2xl border p-5 shadow-xs dark:bg-slate-900 ${highlight ? 'border-amber-300 bg-amber-50' : 'border-slate-200/80 bg-white dark:border-slate-800'}`}
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Icon className={`h-4 w-4 ${color}`} /> {label}
            </div>
            <div className={`text-2xl font-black ${color}`}>{value ?? '—'}</div>
            <div className="text-[11px] text-slate-400">{sub}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700">
          Government: {data?.government_channel_entries_count ?? '—'}
        </span>
        <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-700">
          Private: {data?.private_channel_entries_count ?? '—'}
        </span>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-slate-600">
          Exited: {data?.completed_exited_trucks_count ?? '—'}
        </span>
        <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-rose-700">
          Cancelled: {data?.cancelled_entries_count ?? '—'}
        </span>
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Live recent activity</h2>
          <Link href="/dashboard/gate" className="group inline-flex items-center gap-1 text-xs font-bold text-teal-700">
            Open gate entry <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 font-semibold text-slate-400 dark:border-slate-800">
                <th className="pb-3">Gate token</th>
                <th className="pb-3">Vehicle</th>
                <th className="pb-3">Driver</th>
                <th className="pb-3">Material</th>
                <th className="pb-3 text-right">Gross (kg)</th>
                <th className="pb-3">Gate entry</th>
                <th className="pb-3">Verified by</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700 dark:divide-slate-800 dark:text-slate-200">
              {!data || data.recent_gate_entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    {loading ? 'Loading…' : 'No gate entries for this date.'}
                  </td>
                </tr>
              ) : (
                data.recent_gate_entries.map((row) => (
                  <tr key={row.inward_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-mono font-bold">{row.gate_token}</td>
                    <td className="py-3 font-mono font-bold">{row.vehicle_number}</td>
                    <td className="py-3">{row.driver_name || '—'}</td>
                    <td className="py-3">
                      {row.material_type || '—'}
                      <div className="text-[10px] text-slate-400">{row.procurement_channel}</div>
                    </td>
                    <td className="py-3 text-right font-mono">
                      {row.gross_weight_kg != null ? Number(row.gross_weight_kg).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 font-mono text-slate-500" suppressHydrationWarning>{formatDateTime(row.gate_entry_date_time)}</td>
                    <td className="py-3">{row.verified_by_name || '—'}</td>
                    <td className="py-3"><InwardStatusBadge status={row.status} /></td>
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
