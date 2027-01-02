'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gauge,
  RefreshCw,
  Scale,
  Truck,
} from 'lucide-react';
import {
  weighbridgeService,
  type InwardTruck,
  type WeighbridgeDashboard,
} from '../../services/weighbridgeService';
import { extractErrorMessage, formatKg } from '../../lib/inward';
import { useTheme } from '../context/ThemeContext';
import InwardStatusBadge from './InwardStatusBadge';
import { GodownStockSummary, Tiles, count } from './dashboard/DashboardKit';

function formatWeightNum(val?: number | string | null): string {
  if (val === null || val === undefined || val === '') return '—';
  const n = Number(val);
  return Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : String(val);
}

export default function WeighbridgeOverview() {
  const { accent } = useTheme();
  const [dashboard, setDashboard] = useState<WeighbridgeDashboard | null>(null);
  const [trucks, setTrucks] = useState<InwardTruck[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [dashRes, listRes] = await Promise.allSettled([
      weighbridgeService.getDashboard(),
      weighbridgeService.listInward({ skip: 0, limit: 8 }),
    ]);

    const errors: string[] = [];
    if (dashRes.status === 'fulfilled') {
      setDashboard(dashRes.value);
    } else {
      errors.push(extractErrorMessage(dashRes.reason));
    }

    if (listRes.status === 'fulfilled') {
      setTrucks(listRes.value.items);
      setTotal(listRes.value.total);
    } else {
      errors.push(extractErrorMessage(listRes.reason));
    }

    if (errors.length > 0) setError(errors[0]);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const latestTruck = trucks[0] ?? null;
  const latestGrossKg = latestTruck?.gross_weight_kg != null ? Number(latestTruck.gross_weight_kg) : null;
  const latestGrossMt =
    latestGrossKg !== null && Number.isFinite(latestGrossKg) ? (latestGrossKg / 1000).toFixed(2) : null;

  const pendingGross =
    dashboard?.pending_gross_count ??
    trucks.filter((t) => t.status === 'WEIGHBRIDGE_REGISTERED').length;
  const pendingTare =
    dashboard?.pending_tare_count ??
    trucks.filter((t) => t.status === 'GATE_ENTRY_COMPLETED' || t.status === 'SUPERVISOR_UPDATED').length;

  return (
    <div className="space-y-6">
      {error && !dashboard && trucks.length === 0 && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void load()}
            className="font-bold underline cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Hero Row: Dark Scale Card + 3 Balanced KPI Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Scale #01 Digital Card (Preserving dark slate theme) */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900 text-white p-6 shadow-md border border-slate-800 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-2 text-emerald-400 font-semibold tracking-wide">
              <Gauge className="w-4 h-4 animate-pulse" />
              SCALE #01 DIGITAL
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Stable 60MT
            </span>
          </div>

          <div className="py-6 text-center space-y-1.5">
            <div className="font-mono text-4xl sm:text-5xl font-black tracking-tight tabular-nums text-white">
              {latestGrossKg !== null && Number.isFinite(latestGrossKg)
                ? latestGrossKg.toLocaleString('en-IN')
                : loading
                  ? '—'
                  : '0'}{' '}
              <span className="text-lg sm:text-xl font-bold text-slate-400">KG</span>
            </div>
            <div className="text-xs font-mono text-slate-400">
              {latestGrossMt ? `${latestGrossMt} Metric Tonnes` : 'Latest gross weighment'}
            </div>
            {latestTruck && (
              <div className="pt-1.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80 text-[11px] font-mono text-slate-300">
                <span className="font-bold text-white">{latestTruck.vehicle_number}</span>
                <span className="text-slate-500">·</span>
                <span>{latestTruck.gate_token}</span>
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 pt-3 flex items-center justify-between text-xs text-slate-400">
            <span>Platform: Pitless Heavy</span>
            <span className="text-emerald-400 font-semibold">Moisture Base: 14.0%</span>
          </div>
        </div>

        {/* 3 Balanced KPI Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Pending Gross / Registered */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between transition-colors hover:border-amber-300">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Pending Gross Wt</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-black text-amber-600 tabular-nums tracking-tight">
                  {loading && !dashboard && trucks.length === 0 ? '—' : pendingGross}
                </div>
                <p className="text-[11px] font-medium text-slate-600 mt-1">
                  {dashboard ? `${dashboard.today_gross_weighments} weighed today` : 'Loaded arrivals'}
                </p>
              </div>
            </div>
            <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">Total gross: {dashboard?.total_gross_weighments ?? '—'}</span>
              <Link
                href="/dashboard/weighment"
                className="font-bold inline-flex items-center gap-0.5 hover:underline"
                style={{ color: accent.primary }}
              >
                Register <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Card 2: Pending Tare Wt */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between transition-colors hover:border-blue-300">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Waiting Tare Wt</span>
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-black text-blue-600 tabular-nums tracking-tight">
                  {loading && !dashboard && trucks.length === 0 ? '—' : pendingTare}
                </div>
                <p className="text-[11px] font-medium text-slate-600 mt-1">
                  {dashboard ? `${dashboard.today_tare_weighments} tare done today` : 'Empty / unloaded queue'}
                </p>
              </div>
            </div>
            <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">Total tare: {dashboard?.total_tare_weighments ?? '—'}</span>
              <Link
                href="/dashboard/inward-settlement"
                className="font-bold inline-flex items-center gap-0.5 hover:underline"
                style={{ color: accent.primary }}
              >
                Tare desk <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Card 3: Today Net Paddy */}
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between transition-colors hover:border-emerald-300">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Today Net Paddy</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-black text-slate-950 tabular-nums tracking-tight">
                  {dashboard ? `${dashboard.today_net_weight_mt}` : loading ? '—' : '0'}{' '}
                  <span className="text-sm font-bold text-slate-600">MT</span>
                </div>
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                  {dashboard
                    ? `${dashboard.today_completed_weighments} completed today`
                    : 'Auto-calculated net weight'}
                </p>
              </div>
            </div>
            <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="font-medium text-slate-600">
                All-time: {dashboard ? `${dashboard.total_net_weight_mt} MT` : '—'}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                <Truck className="w-3 h-3" /> {dashboard?.my_today_completed_weighments ?? 0} mine
              </span>
            </div>
          </div>
        </div>
      </div>

      <Tiles items={[
        { label: 'Pending godown unloading', value: count(dashboard?.pending_godown_unloading_count) },
        { label: 'Godown unloaded today', value: count(dashboard?.godown_unloaded_today_count) },
        { label: 'Ready for tare (unloaded)', value: count(dashboard?.ready_for_tare_after_unloading_count), href: '/dashboard/inward-settlement' },
      ]} />

      <GodownStockSummary rows={dashboard?.godown_stock_summary} />

      {/* Recent Weighments Register */}
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900">Recent Weighment Register</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
              {total} total
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              title="Refresh register"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <Link
              href="/dashboard/weighment"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-transform active:scale-95"
              style={{ backgroundColor: accent.primary }}
            >
              <span>Open Weighbridge</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-700 font-bold">
                <th className="pb-3">Gate Token</th>
                <th className="pb-3">Vehicle &amp; Driver</th>
                <th className="pb-3">Material</th>
                <th className="pb-3 text-right">Gross (kg)</th>
                <th className="pb-3 text-right">Tare (kg)</th>
                <th className="pb-3 text-right">Net (kg)</th>
                <th className="pb-3">Mandi</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {trucks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    {loading ? 'Loading recent weighments…' : 'No trucks registered at the weighbridge yet.'}
                  </td>
                </tr>
              ) : (
                trucks.map((row) => (
                  <tr key={row.gate_token} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 font-mono font-bold text-slate-800 text-[11px]">
                        {row.gate_token}
                      </span>
                    </td>
                    <td className="py-3.5">
                      <div className="font-mono font-bold text-slate-950">{row.vehicle_number}</div>
                      <div className="text-[11px] font-medium text-slate-600">{row.driver_name || '—'}</div>
                    </td>
                    <td className="py-3.5">
                      <div className="text-slate-900 font-semibold">{row.material_type || '—'}</div>
                      <div className="text-[10px] font-medium text-slate-600">{row.procurement_channel || ''}</div>
                    </td>
                    <td className="py-3.5 text-right font-mono font-semibold text-slate-950 tabular-nums">
                      {formatWeightNum(row.gross_weight_kg)}
                    </td>
                    <td className="py-3.5 text-right font-mono font-medium tabular-nums text-slate-700">
                      {formatWeightNum(row.tare_weight_kg)}
                    </td>
                    <td className="py-3.5 text-right font-mono font-bold tabular-nums text-emerald-700">
                      {row.net_weight_kg != null ? formatKg(row.net_weight_kg) : '—'}
                    </td>
                    <td className="py-3.5 text-slate-600">{row.mandi_name || '—'}</td>
                    <td className="py-3.5 text-right">
                      <InwardStatusBadge status={row.status} />
                    </td>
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
