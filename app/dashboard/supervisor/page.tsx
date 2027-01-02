'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MapPin, Search, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { weighbridgeService, type InwardTruck } from '../../../services/weighbridgeService';
import { supervisorService } from '../../../services/supervisorService';
import { extractErrorMessage, formatDateTime, formatKg } from '../../../lib/inward';
import InwardStatusBadge from '../../components/InwardStatusBadge';
import SupervisorDashboardCards from '../../components/dashboard/SupervisorDashboardCards';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-950 placeholder:text-slate-600 placeholder:font-normal outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/25 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400';

export default function SupervisorMandiPage() {
  const { accent } = useTheme();

  const [token, setToken] = useState('');
  const [mandiName, setMandiName] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState<InwardTruck | null>(null);

  const [trucks, setTrucks] = useState<InwardTruck[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [kpiRefresh, setKpiRefresh] = useState(0);

  // Supervisor works on trucks that already passed the gate.
  const loadTrucks = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const [atGate, done] = await Promise.all([
        weighbridgeService.listInward({ status: 'GATE_ENTRY_COMPLETED', limit: 50 }),
        weighbridgeService.listInward({ status: 'SUPERVISOR_UPDATED', limit: 50 }),
      ]);
      setTrucks([...atGate.items, ...done.items]);
    } catch (err) {
      setListError(extractErrorMessage(err));
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadTrucks(), 0);
    return () => window.clearTimeout(timer);
  }, [loadTrucks]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ref = token.trim();
    const mandi = mandiName.trim();

    if (!ref) {
      setError('Enter the gate token or vehicle number.');
      return;
    }
    if (mandi.length < 2 || mandi.length > 150) {
      setError('Mandi name must be between 2 and 150 characters.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setUpdated(null);
    try {
      const res = await supervisorService.updateMandi(ref, { mandi_name: mandi, remarks });
      setUpdated(res);
      setToken('');
      setMandiName('');
      setRemarks('');
      setKpiRefresh((k) => k + 1);
      void loadTrucks();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return trucks;
    return trucks.filter((e) =>
      [e.gate_token, e.vehicle_number, e.driver_name, e.mandi_name].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [trucks, search]);

  return (
    <div className="space-y-6">
      <SupervisorDashboardCards refreshKey={kpiRefresh} />

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: accent.primary }}
          >
            Step 3 · Supervisor
          </span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Mandi name update</h1>
        </div>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          After gate entry, record the mandi name against the same inward token. No new record is created — the existing one is updated.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            Gate token or vehicle number *
            <input
              required
              autoComplete="off"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. GIN-20261117-0001 or UP32AB1234"
              className={`${inputClass} font-mono uppercase`}
            />
          </label>
          <label className="space-y-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            Mandi name *
            <input
              required
              minLength={2}
              maxLength={150}
              value={mandiName}
              onChange={(e) => setMandiName(e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. Karnal Grain Mandi Yard No. 4"
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 sm:col-span-2">
            Remarks
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              disabled={isSubmitting}
              placeholder="Supervisor inspection remarks (optional)"
              className={inputClass}
            />
          </label>

          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 sm:col-span-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting || !token.trim() || !mandiName.trim()}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: accent.primary }}
            >
              {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
              {isSubmitting ? 'Saving…' : 'Save mandi name'}
            </button>
          </div>
        </form>

        {updated && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Mandi name saved</span>
              <InwardStatusBadge status={updated.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <Info label="Gate token" value={updated.gate_token} mono />
              <Info label="Vehicle" value={updated.vehicle_number} mono />
              <Info label="Mandi" value={updated.mandi_name} />
              <Info label="Updated at" value={formatDateTime(updated.mandi_updated_at)} />
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Trucks inside the mill</h2>
            <p className="text-xs text-slate-400">Gate entry completed · click “Use” to fill the form</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadTrucks()}
              disabled={isLoadingList}
              title="Refresh"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingList ? 'animate-spin' : ''}`} />
            </button>
            <div className="relative">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search token, vehicle, mandi…"
                aria-label="Search trucks"
                className="w-56 rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-64"
              />
            </div>
          </div>
        </div>

        {listError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {listError}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 font-semibold text-slate-400 dark:border-slate-800">
                <th className="pb-3">Gate token</th>
                <th className="pb-3">Vehicle</th>
                <th className="pb-3">Driver</th>
                <th className="pb-3 text-right">Gross</th>
                <th className="pb-3">Mandi</th>
                <th className="pb-3">Status</th>
                <th className="pb-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700 dark:divide-slate-800 dark:text-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {isLoadingList ? 'Loading…' : 'No trucks have completed gate entry yet.'}
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.gate_token} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-mono font-bold">{row.gate_token}</td>
                    <td className="py-3 font-mono font-bold">{row.vehicle_number}</td>
                    <td className="py-3">{row.driver_name || '—'}</td>
                    <td className="py-3 text-right font-mono">{formatKg(row.gross_weight_kg)}</td>
                    <td className="py-3">{row.mandi_name || '—'}</td>
                    <td className="py-3">
                      <InwardStatusBadge status={row.status} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setToken(row.gate_token);
                          setMandiName(row.mandi_name || '');
                          setError(null);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {row.status === 'SUPERVISOR_UPDATED' ? 'Edit' : 'Use'}
                      </button>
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

function Info({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return (
    <div>
      <span className="block text-[11px] text-slate-400">{label}</span>
      <strong className={`break-words text-slate-800 dark:text-slate-100 ${mono ? 'font-mono' : ''}`}>{value || '—'}</strong>
    </div>
  );
}
