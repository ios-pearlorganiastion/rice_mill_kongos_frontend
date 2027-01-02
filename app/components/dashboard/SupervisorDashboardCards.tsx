'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ClipboardList, MapPinned, RefreshCw, Scale, ShieldCheck } from 'lucide-react';
import { supervisorService, type SupervisorDashboard } from '../../../services/supervisorService';
import { extractErrorMessage } from '../../../lib/inward';
import { GodownStockSummary, Section, Tiles, count, kg } from './DashboardUi';

/**
 * Supervisor KPI cards - GET /staff/supervisor/dashboard?target_date=YYYY-MM-DD
 * (alias GET /supervisor/inward/dashboard). Roles: supervisor, admin, owner.
 */
export default function SupervisorDashboardCards({ refreshKey = 0 }: { refreshKey?: number }) {
  const [date, setDate] = useState(''); // '' = server default (today)
  const [data, setData] = useState<SupervisorDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (d: string) => {
    setLoading(true);
    setError(null);
    try {
      setData(await supervisorService.getDashboard(d || undefined));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(date), 0);
    return () => window.clearTimeout(timer);
  }, [date, load, refreshKey]);

  const n = (v?: number) => (v ?? 0).toLocaleString('en-IN');
  const pendingMandi = data?.pending_mandi_update_count ?? 0;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Supervisor overview</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data ? `${data.supervisor_name} · ${data.target_date}` : 'Weighbridge, gate guard and mandi queue at a glance'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Dashboard date"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="button"
            onClick={() => void load(date)}
            disabled={loading}
            title="Refresh"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /> {error}</span>
          <button type="button" onClick={() => void load(date)} className="font-bold underline cursor-pointer">Retry</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Kpi
          icon={Scale}
          title="Weighbridge records"
          value={loading && !data ? '…' : n(data?.total_weighbridge_records)}
          sub={`Today ${n(data?.today_weighbridge_records)} · Pending tare ${n(data?.pending_tare_weighbridge_records)}`}
          foot={`Completed ${n(data?.completed_weighbridge_records)}`}
        />
        <Kpi
          icon={ShieldCheck}
          title="Gate guard entries"
          value={loading && !data ? '…' : n(data?.total_gate_guard_entries)}
          sub={`Pending gate verification ${n(data?.pending_gate_verification_count)}`}
          foot={`Today ${n(data?.today_gate_guard_entries)}`}
        />
        <Kpi
          icon={MapPinned}
          title="Mandi queue"
          value={loading && !data ? '…' : n(pendingMandi)}
          badge={pendingMandi > 0 ? 'Pending' : undefined}
          sub={`My updates today ${n(data?.my_today_mandi_updates)}`}
          foot={`My total ${n(data?.my_total_mandi_updates)} · All ${n(data?.total_mandi_updates)}`}
          accent
        />
      </div>

      {data && (
        <div className="space-y-5 pt-2">
          <Tiles items={[
            { label: 'Pending rate entry', value: count(data.pending_rate_entry_count), hint: 'Open inward settlement', href: '/dashboard/inward-settlement' },
          ]} />
          <Section title="Godown">
            <Tiles items={[
              { label: 'Pending unloading', value: count(data.pending_godown_unloading_count) },
              { label: 'Unloaded today', value: count(data.today_godown_unloading_count) },
              { label: 'Raw paddy available', value: kg(data.total_raw_paddy_available_kg), hint: `${count(data.total_raw_paddy_available_bags)} bags` },
            ]} />
          </Section>
          <GodownStockSummary rows={data.godown_stock_summary} />
          <Section title="Milling">
            <Tiles items={[
              { label: 'Running batches', value: count(data.running_milling_batches_count) },
              { label: 'Completed today', value: count(data.today_completed_milling_batches_count) },
              { label: 'Unpacked head rice', value: kg(data.unpacked_head_rice_kg) },
              { label: 'Unpacked broken rice', value: kg(data.unpacked_broken_rice_kg) },
            ]} />
          </Section>
        </div>
      )}
    </section>
  );
}

function Kpi({
  icon: Icon,
  title,
  value,
  sub,
  foot,
  badge,
  accent,
}: {
  icon: React.ElementType;
  title: string;
  value: string;
  sub: string;
  foot?: string;
  badge?: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40' : 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300'}`}>
          <Icon className="h-4 w-4" />
        </span>
        {badge && (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">{badge}</span>
        )}
      </div>
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
      <p className="mt-1 text-3xl font-black tracking-tight text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">{sub}</p>
      {foot && (
        <p className="mt-2 flex items-center gap-1 border-t border-slate-100 pt-2 text-[11px] text-slate-400 dark:border-slate-800">
          <ClipboardList className="h-3 w-3" /> {foot}
        </p>
      )}
    </div>
  );
}
