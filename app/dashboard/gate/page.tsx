'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Search, RefreshCw, Truck, Clock, CheckCircle2, AlertCircle, Pencil, Trash2 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { gateService, canModifyGateEntry, type GateEntryResponse } from '../../../services/gateService';
import { EditGateEntryModal, DeleteGateEntryModal } from '../../components/GateEntryEditDeleteModals';
import type { InwardTruck } from '../../../services/weighbridgeService';
import { extractErrorMessage, formatDateTime, formatKg } from '../../../lib/inward';
import InwardStatusBadge from '../../components/InwardStatusBadge';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

export default function GateEntryPage() {
  const { currentTheme } = useTheme();

  const [vehicleNumber, setVehicleNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [verified, setVerified] = useState<GateEntryResponse | null>(null);

  const [entries, setEntries] = useState<InwardTruck[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<InwardTruck | null>(null);
  const [deleting, setDeleting] = useState<InwardTruck | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const res = await gateService.listInward();
      setEntries(res.items);
    } catch (err) {
      setListError(extractErrorMessage(err));
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadEntries(), 0);
    return () => window.clearTimeout(timer);
  }, [loadEntries]);

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const vehicle = vehicleNumber.trim().toUpperCase();
    if (!vehicle) {
      setSubmitError('Enter or scan the vehicle number.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setVerified(null);
    try {
      const res = await gateService.verifyEntry({ vehicle_number: vehicle, remarks });
      setVerified(res);
      setVehicleNumber('');
      setRemarks('');
      void loadEntries();
    } catch (err) {
      // 404 -> not registered at weighbridge, 400 -> already entered. Backend message is user-ready.
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const stats = useMemo(
    () => ({
      waiting: entries.filter((e) => e.status === 'WEIGHBRIDGE_REGISTERED').length,
      inside: entries.filter((e) => e.status !== 'WEIGHBRIDGE_REGISTERED' && e.status !== 'CANCELLED').length,
    }),
    [entries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) =>
      [e.gate_token, e.vehicle_number, e.driver_name, e.transporter_name, e.mandi_name].some((v) =>
        v?.toLowerCase().includes(q),
      ),
    );
  }, [entries, search]);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: currentTheme.buttonBg }}
          >
            Step 2 · Gate entry
          </span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Vehicle verification</h1>
        </div>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Trucks are registered at the weighbridge first. Enter or scan the vehicle number to verify it and allow it inside the mill.
        </p>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Awaiting gate entry', value: stats.waiting, icon: Clock, color: 'text-amber-600' },
          { label: 'Entered / processed', value: stats.inside, icon: CheckCircle2, color: 'text-emerald-600' },
          { label: 'Total on register', value: entries.length, icon: Truck, color: 'text-blue-700' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <Icon className={`h-5 w-5 ${color}`} />
            <div>
              <div className="text-xs font-semibold text-slate-400">{label}</div>
              <div className={`text-2xl font-black ${color}`}>{value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Verify form */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Verify &amp; allow entry</h2>
        <form onSubmit={handleVerify} className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
          <label className="space-y-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            Vehicle number *
            <input
              required
              maxLength={20}
              autoComplete="off"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. UP32AB1234"
              className={`${inputClass} font-mono font-bold uppercase`}
            />
          </label>
          <label className="space-y-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            Remarks
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              disabled={isSubmitting}
              placeholder="Seals, tarp, documents checked… (optional)"
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={isSubmitting || !vehicleNumber.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: currentTheme.buttonBg }}
          >
            {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {isSubmitting ? 'Verifying…' : 'Verify & allow entry'}
          </button>
        </form>

        {submitError && (
          <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span className="leading-relaxed">{submitError}</span>
          </div>
        )}

        {verified && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Entry verified — vehicle allowed inside</span>
              <InwardStatusBadge status={verified.status} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <Info label="Gate token" value={verified.gate_token} mono />
              <Info label="Vehicle" value={verified.vehicle_number} mono />
              <Info label="Driver" value={verified.driver_name} />
              <Info label="Material" value={verified.material_type} />
              <Info label="Gross weight" value={formatKg(verified.gross_weight_kg)} mono />
              <Info label="Entry time" value={formatDateTime(verified.gate_entry_date_time)} />
              <Info label="Verified by" value={verified.gate_verified_by_name} />
              <Info label="Remarks" value={verified.remarks} />
            </div>
            <p className="mt-3 text-[11px] text-slate-500">Next step: the Supervisor records the mandi name against this token.</p>
          </div>
        )}
      </section>

      {/* Register */}
      <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Live inward register</h2>
            <p className="text-xs text-slate-400">Trucks registered at the weighbridge and their gate status</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadEntries()}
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
                placeholder="Search token, vehicle, driver…"
                aria-label="Search register"
                className="w-56 rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-64"
              />
            </div>
          </div>
        </div>

        {notice && (
          <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>
        )}

        {listError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {listError}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 font-semibold text-slate-400 dark:border-slate-800">
                <th className="pb-3">Gate token</th>
                <th className="pb-3">Vehicle</th>
                <th className="pb-3">Driver / transporter</th>
                <th className="pb-3">Material</th>
                <th className="pb-3 text-right">Gross (kg)</th>
                <th className="pb-3">Arrival</th>
                <th className="pb-3">Gate entry</th>
                <th className="pb-3">Status</th>
                <th className="pb-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700 dark:divide-slate-800 dark:text-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    {isLoadingList ? 'Loading…' : 'No trucks on the register yet. Trucks appear here after weighbridge registration.'}
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.gate_token} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-mono font-bold">{row.gate_token}</td>
                    <td className="py-3 font-mono font-bold">{row.vehicle_number}</td>
                    <td className="py-3">
                      <div className="font-semibold">{row.driver_name || '—'}</div>
                      <div className="text-[10px] text-slate-400">{row.transporter_name || ''}</div>
                    </td>
                    <td className="py-3">{row.material_type || '—'}</td>
                    <td className="py-3 text-right font-mono">
                      {row.gross_weight_kg !== null && row.gross_weight_kg !== undefined ? Number(row.gross_weight_kg).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 font-mono text-slate-500" suppressHydrationWarning>
                      {formatDateTime(row.arrival_date_time)}
                    </td>
                    <td className="py-3 font-mono text-slate-500" suppressHydrationWarning>
                      {formatDateTime(row.gate_entry_date_time)}
                    </td>
                    <td className="py-3">
                      <InwardStatusBadge status={row.status} />
                    </td>
                    <td className="py-3 text-right">
                      {row.status === 'WEIGHBRIDGE_REGISTERED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setVehicleNumber(row.vehicle_number);
                            setSubmitError(null);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Use number
                        </button>
                      )}
                      {canModifyGateEntry(row.status) && (
                        <div className="flex justify-end gap-1">
                          <button type="button" title="Edit" onClick={() => setEditing(row)} className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" title="Delete / revert" onClick={() => setDeleting(row)} className="rounded-md border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <EditGateEntryModal
          truck={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setNotice(`Gate entry ${editing.gate_token} updated.`); void loadEntries(); }}
        />
      )}
      {deleting && (
        <DeleteGateEntryModal
          truck={deleting}
          onClose={() => setDeleting(null)}
          onDone={(msg) => { setNotice(msg); void loadEntries(); }}
        />
      )}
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
