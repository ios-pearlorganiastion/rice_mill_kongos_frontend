'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Truck, Scale, Clock, CheckCircle2, Search, Printer, RefreshCw, X, Pencil, Trash2, Activity, Package } from 'lucide-react';
import {
  weighbridgeService,
  canModifyInward,
  type InwardTruck,
  type InwardUpdatePayload,
  type PrintableSlip,
  type ProcurementChannel,
  type WeighbridgeDashboard,
  type WeighbridgeRegisterPayload,
} from '../../../services/weighbridgeService';
import { extractErrorMessage, formatDateTime, formatKg } from '../../../lib/inward';
import InwardStatusBadge from '../../components/InwardStatusBadge';

const QUANTITY_UNITS = ['Quintals', 'Metric Tons', 'Bags'];
const MATERIAL_SUGGESTIONS = ['Basmati 1121 Paddy', 'Sugandha Paddy', 'PR-126 Paddy', 'Sharbati Paddy'];
const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'WEIGHBRIDGE_REGISTERED', label: 'Weighbridge registered' },
  { value: 'GATE_ENTRY_COMPLETED', label: 'Gate entry completed' },
  { value: 'SUPERVISOR_UPDATED', label: 'Supervisor updated' },
];

const INITIAL_FORM = {
  vehicle_number: '',
  driver_name: '',
  material_type: '',
  expected_quantity_unit: 'Quintals',
  transporter_name: '',
  procurement_channel: 'Government' as ProcurementChannel,
  gross_weight: '',
  remarks: '',
  challan_number: '',
  private_procurement_details: '',
};

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

export default function WeighbridgePage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [registered, setRegistered] = useState<InwardTruck | null>(null);

  const [trucks, setTrucks] = useState<InwardTruck[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<InwardTruck | null>(null);
  const [editing, setEditing] = useState<InwardTruck | null>(null);
  const [deleting, setDeleting] = useState<InwardTruck | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<WeighbridgeDashboard | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setDashboard(await weighbridgeService.getDashboard());
      setDashboardError(null);
    } catch (err) {
      setDashboardError(extractErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const loadTrucks = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const res = await weighbridgeService.listInward({ status: statusFilter, search, skip: 0, limit: 50 });
      setTrucks(res.items);
      setTotal(res.total);
    } catch (err) {
      setListError(extractErrorMessage(err));
    } finally {
      setIsLoadingList(false);
    }
  }, [search, statusFilter]);

  // Debounced (re)load whenever the search text / status filter changes.
  useEffect(() => {
    const timer = window.setTimeout(() => void loadTrucks(), 300);
    return () => window.clearTimeout(timer);
  }, [loadTrucks]);

  const setField = <K extends keyof typeof INITIAL_FORM>(key: K, value: (typeof INITIAL_FORM)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const grossWeight = Number(form.gross_weight);
    const driverName = form.driver_name.trim();

    if (driverName.length < 2) {
      setSubmitError('Driver name must be at least 2 characters.');
      return;
    }
    if (!Number.isFinite(grossWeight) || grossWeight <= 0) {
      setSubmitError('Enter a valid gross weight in kg (greater than 0).');
      return;
    }

    const isGovernment = form.procurement_channel === 'Government';
    const payload: WeighbridgeRegisterPayload = {
      vehicle_number: form.vehicle_number.trim().toUpperCase(),
      driver_name: driverName,
      material_type: form.material_type.trim(),
      expected_quantity_unit: form.expected_quantity_unit,
      procurement_channel: form.procurement_channel,
      gross_weight: grossWeight,
      transporter_name: form.transporter_name.trim() || null,
      remarks: form.remarks.trim() || null,
      challan_number: isGovernment ? form.challan_number.trim() || null : null,
      private_procurement_details: isGovernment ? null : form.private_procurement_details.trim() || null,
    };

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const created = await weighbridgeService.registerTruck(payload);
      setRegistered(created);
      setForm(INITIAL_FORM);
      void loadTrucks();
      void loadDashboard();
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaved = (updated: InwardTruck) => {
    setTrucks((prev) => prev.map((t) => (t.gate_token === updated.gate_token ? { ...t, ...updated } : t)));
    setSelected((prev) => (prev && prev.gate_token === updated.gate_token ? { ...prev, ...updated } : prev));
    setEditing(null);
    setNotice(`Inward record ${updated.gate_token} updated successfully.`);
    void loadTrucks();
    void loadDashboard();
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await weighbridgeService.deleteInward(deleting.gate_token);
      setTrucks((prev) => prev.filter((t) => t.gate_token !== deleting.gate_token));
      setTotal((prev) => Math.max(0, prev - 1));
      setSelected((prev) => (prev && prev.gate_token === deleting.gate_token ? null : prev));
      setRegistered((prev) => (prev && prev.gate_token === deleting.gate_token ? null : prev));
      setDeleting(null);
      setNotice(res.detail || `Inward record ${deleting.gate_token} deleted successfully.`);
      void loadDashboard();
    } catch (err) {
      setDeleteError(extractErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  const counts = useMemo(
    () => ({
      registered: trucks.filter((t) => t.status === 'WEIGHBRIDGE_REGISTERED').length,
      gate: trucks.filter((t) => t.status === 'GATE_ENTRY_COMPLETED').length,
      supervisor: trucks.filter((t) => t.status === 'SUPERVISOR_UPDATED').length,
    }),
    [trucks],
  );

  const isGovernment = form.procurement_channel === 'Government';

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* Weighbridge operator dashboard (GET /staff/weighbridge/dashboard) */}
      {dashboard && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: 'Total completed weighments',
              value: dashboard.total_completed_weighments,
              sub: `Today: ${dashboard.today_completed_weighments}`,
              icon: Activity,
              color: 'bg-teal-50 text-teal-600 dark:bg-teal-950/50',
            },
            {
              label: 'My completed',
              value: dashboard.my_completed_weighments,
              sub: `My today: ${dashboard.my_today_completed_weighments}`,
              icon: CheckCircle2,
              color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50',
            },
            {
              label: 'Pending tare queue',
              value: dashboard.pending_tare_count,
              sub: 'Trucks awaiting empty weighment',
              icon: Clock,
              color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50',
            },
            {
              label: 'Net material weighed',
              value: `${dashboard.total_net_weight_mt} MT`,
              sub: `Today: ${dashboard.today_net_weight_mt} MT`,
              icon: Package,
              color: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50',
            },
          ].map(({ label, value, sub, icon: Icon, color }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
                <p className="text-xl font-black text-slate-900 dark:text-white">{value}</p>
                <p className="truncate text-[10px] text-slate-400">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      {!dashboard && dashboardError && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Dashboard stats unavailable: {dashboardError}
        </p>
      )}

      {notice && (
        <div role="status" className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 print:hidden">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="rounded p-1 hover:bg-emerald-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-4 lg:divide-y-0">
        {[
          { label: 'Total trucks', value: total, icon: Truck, color: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50' },
          { label: 'Awaiting gate entry', value: counts.registered, icon: Clock, color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50' },
          { label: 'Inside mill', value: counts.gate, icon: Scale, color: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50' },
          { label: 'Mandi updated', value: counts.supervisor, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="flex items-center gap-3 p-4">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Step 1: registration + gross weight */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Step 1 · Truck registration &amp; gross weight</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Register the arriving truck and record its loaded (gross) weight. The gate token and gross slip are generated automatically.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Vehicle number *
            <input
              required
              maxLength={20}
              value={form.vehicle_number}
              onChange={(e) => setField('vehicle_number', e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. UP32AB1234"
              className={`${inputClass} font-mono uppercase`}
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Driver name *
            <input
              required
              minLength={2}
              maxLength={100}
              value={form.driver_name}
              onChange={(e) => setField('driver_name', e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. Rajesh Kumar"
              className={inputClass}
            />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Transporter
            <input
              value={form.transporter_name}
              onChange={(e) => setField('transporter_name', e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. Jai Hind Logistics"
              className={inputClass}
            />
          </label>

          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Material type *
            <input
              required
              list="material-suggestions"
              value={form.material_type}
              onChange={(e) => setField('material_type', e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. Basmati 1121 Paddy"
              className={inputClass}
            />
            <datalist id="material-suggestions">
              {MATERIAL_SUGGESTIONS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Expected quantity unit *
            <select
              required
              value={form.expected_quantity_unit}
              onChange={(e) => setField('expected_quantity_unit', e.target.value)}
              disabled={isSubmitting}
              className={inputClass}
            >
              {QUANTITY_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Gross weight (kg) *
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={form.gross_weight}
              onChange={(e) => setField('gross_weight', e.target.value)}
              disabled={isSubmitting}
              placeholder="e.g. 35450"
              className={`${inputClass} font-mono`}
            />
          </label>

          <fieldset className="space-y-1.5 sm:col-span-2 lg:col-span-1">
            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">Procurement channel *</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['Government', 'Private'] as ProcurementChannel[]).map((channel) => (
                <label
                  key={channel}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                    form.procurement_channel === channel
                      ? 'border-teal-500 bg-teal-50 text-teal-900 dark:bg-teal-950/40 dark:text-teal-100'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="procurement_channel"
                    value={channel}
                    checked={form.procurement_channel === channel}
                    onChange={() => setField('procurement_channel', channel)}
                    disabled={isSubmitting}
                    className="size-4 accent-teal-600"
                  />
                  {channel}
                </label>
              ))}
            </div>
          </fieldset>

          {isGovernment ? (
            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 lg:col-span-2">
              Challan number
              <input
                value={form.challan_number}
                onChange={(e) => setField('challan_number', e.target.value)}
                disabled={isSubmitting}
                placeholder="e.g. GOV-CH-887711"
                className={`${inputClass} font-mono`}
              />
            </label>
          ) : (
            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 lg:col-span-2">
              Private procurement details
              <input
                value={form.private_procurement_details}
                onChange={(e) => setField('private_procurement_details', e.target.value)}
                disabled={isSubmitting}
                placeholder="e.g. Direct purchase from Ram Lal, Rate Rs 2350/qtl"
                className={inputClass}
              />
            </label>
          )}

          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-3">
            Remarks
            <textarea
              rows={2}
              value={form.remarks}
              onChange={(e) => setField('remarks', e.target.value)}
              disabled={isSubmitting}
              placeholder="Initial inspection or load remarks (optional)"
              className={`${inputClass} resize-y`}
            />
          </label>

          {submitError && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2 lg:col-span-3">
              {submitError}
            </p>
          )}

          <div className="flex justify-end sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Scale className="h-4 w-4" />}
              {isSubmitting ? 'Registering…' : 'Register truck & save gross weight'}
            </button>
          </div>
        </form>
      </section>

      {/* Success slip */}
      {registered && (
        <section id="gross-weighment-slip" className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900 dark:bg-slate-900 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Truck registered · Gross slip</h3>
              <p className="mt-1 font-mono text-xs font-semibold text-teal-700 dark:text-teal-300">
                {registered.gate_token}
                {registered.gross_slip_number ? ` · ${registered.gross_slip_number}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <InwardStatusBadge status={registered.status} />
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Printer className="h-4 w-4" /> Print slip
              </button>
              <button
                type="button"
                onClick={() => setRegistered(null)}
                aria-label="Close slip"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_170px]">
            <div className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
              <Field label="Vehicle number" value={registered.vehicle_number} mono />
              <Field label="Driver" value={registered.driver_name} />
              <Field label="Transporter" value={registered.transporter_name} />
              <Field label="Material" value={registered.material_type} />
              <Field label="Procurement" value={registered.procurement_channel} />
              <Field label="Quantity unit" value={registered.expected_quantity_unit} />
              <Field label="Gross weight" value={formatKg(registered.gross_weight_kg)} mono bold />
              <Field label="Arrival" value={formatDateTime(registered.arrival_date_time)} />
              <Field label="Challan no." value={registered.challan_number} />
              <Field label="Private details" value={registered.private_procurement_details} />
              <Field label="Remarks" value={registered.remarks} />
            </div>
            {registered.barcode_image && (
              <div className="flex flex-col items-center pt-2">
                <Image
                  src={registered.barcode_image}
                  alt={`Barcode for ${registered.gate_token}`}
                  width={144}
                  height={144}
                  unoptimized
                  className="h-36 w-36 object-contain"
                />
                <p className="mt-2 break-all text-center font-mono text-[10px] text-slate-500">
                  {registered.barcode_data || registered.gate_token}
                </p>
              </div>
            )}
          </div>
          <p className="mt-4 border-l-2 border-amber-400 pl-3 text-xs text-slate-600 dark:text-slate-300">
            Next step: send the truck to the Gate Guard for physical verification. The gate guard only needs the vehicle number.
          </p>
        </section>
      )}

      {/* Inward list */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Inward trucks</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{total} trucks · showing latest {trucks.length}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Token, vehicle, driver, mandi…"
                aria-label="Search inward trucks"
                className="w-56 rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-64"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadTrucks()}
              disabled={isLoadingList}
              title="Refresh"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingList ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {listError && (
          <p role="alert" className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {listError}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-3 py-3">Gate token</th>
                <th className="px-3 py-3">Vehicle</th>
                <th className="px-3 py-3">Driver / transporter</th>
                <th className="px-3 py-3">Material</th>
                <th className="px-3 py-3">Channel</th>
                <th className="px-3 py-3">Mandi</th>
                <th className="px-3 py-3 text-right">Gross (kg)</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800 dark:divide-slate-800 dark:text-slate-200">
              {!isLoadingList && trucks.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No inward trucks found.
                  </td>
                </tr>
              ) : (
                trucks.map((truck) => (
                  <tr key={truck.gate_token} className="hover:bg-teal-50/50 dark:hover:bg-teal-950/20">
                    <td className="px-3 py-3 font-mono font-bold">{truck.gate_token}</td>
                    <td className="px-3 py-3 font-mono font-bold">{truck.vehicle_number}</td>
                    <td className="px-3 py-3">
                      <div>{truck.driver_name || '—'}</div>
                      <div className="text-[10px] text-slate-400">{truck.transporter_name || ''}</div>
                    </td>
                    <td className="px-3 py-3">{truck.material_type || '—'}</td>
                    <td className="px-3 py-3">{truck.procurement_channel || '—'}</td>
                    <td className="px-3 py-3">{truck.mandi_name || '—'}</td>
                    <td className="px-3 py-3 text-right font-mono">
                      {truck.gross_weight_kg !== null && truck.gross_weight_kg !== undefined
                        ? Number(truck.gross_weight_kg).toLocaleString()
                        : '—'}
                    </td>
                    <td className="px-3 py-3">
                      <InwardStatusBadge status={truck.status} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelected(truck)}
                          className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          View / Print
                        </button>
                        {canModifyInward(truck.status) && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditing(truck)}
                              title="Edit"
                              className="inline-flex items-center gap-1 rounded-md border border-sky-200 px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-900 dark:text-sky-300 dark:hover:bg-sky-950/40"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleting(truck);
                              }}
                              title="Delete"
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Details modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 print:hidden" onClick={() => setSelected(null)}>
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-mono text-sm font-bold text-slate-900 dark:text-white">{selected.gate_token}</h3>
                <div className="mt-1">
                  <InwardStatusBadge status={selected.status} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Printer className="h-4 w-4" /> Print slip
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-5 sm:grid-cols-3">
              <Field label="Vehicle number" value={selected.vehicle_number} mono />
              <Field label="Driver" value={selected.driver_name} />
              <Field label="Transporter" value={selected.transporter_name} />
              <Field label="Material" value={selected.material_type} />
              <Field label="Procurement" value={selected.procurement_channel} />
              <Field label="Quantity unit" value={selected.expected_quantity_unit} />
              <Field label="Gross weight" value={formatKg(selected.gross_weight_kg)} mono bold />
              <Field label="Gross slip" value={selected.gross_slip_number} mono />
              <Field label="Mandi" value={selected.mandi_name} />
              <Field label="Arrival" value={formatDateTime(selected.arrival_date_time)} />
              <Field label="Gate entry" value={formatDateTime(selected.gate_entry_date_time)} />
              <Field label="Mandi updated" value={formatDateTime(selected.mandi_updated_at)} />
              <Field label="Challan no." value={selected.challan_number} mono />
              <Field label="Private details" value={selected.private_procurement_details} />
              <Field label="Remarks" value={selected.remarks} />
            </div>
            {selected.barcode_image && (
              <div className="mt-4 flex flex-col items-center border-t border-slate-100 pt-4 dark:border-slate-800">
                <Image
                  src={selected.barcode_image}
                  alt={`Barcode for ${selected.gate_token}`}
                  width={144}
                  height={144}
                  unoptimized
                  className="h-36 w-36 object-contain"
                />
                <p className="mt-2 break-all text-center font-mono text-[10px] text-slate-500">
                  {selected.barcode_data || selected.gate_token}
                </p>
              </div>
            )}
            {canModifyInward(selected.status) && (
              <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(selected);
                    setSelected(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-50"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleting(selected);
                    setSelected(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Print-only slip for the View modal (uses row.slip from the list API) */}
      {selected && <PrintableSlipSheet truck={selected} />}

      {/* Edit modal */}
      {editing && <EditInwardModal truck={editing} onClose={() => setEditing(null)} onSaved={handleSaved} />}

      {/* Delete confirmation */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 print:hidden" onClick={() => !isDeleting && setDeleting(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete truck registration?</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to delete this truck registration?{' '}
              <span className="font-mono font-semibold">{deleting.gate_token}</span> ({deleting.vehicle_number}) will be removed along with its gross weighment record.
            </p>
            {deleteError && (
              <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {deleteError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                disabled={isDeleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeleting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                {isDeleting ? 'Deleting…' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @media print {
          @page { margin: 14mm; }
          html, body { height: auto !important; background: #fff !important; }
          body * { visibility: hidden !important; }
          #gross-weighment-slip, #gross-weighment-slip * { visibility: visible !important; }
          #gross-weighment-slip {
            position: absolute !important; top: 0 !important; left: 0 !important; width: 100% !important;
            margin: 0 !important; padding: 0 !important; border: 0 !important;
            background: #fff !important; box-shadow: none !important;
          }
          #gross-weighment-slip * { color: #111827 !important; border-color: #d1d5db !important; }
          #gross-weighment-slip button { display: none !important; }
          #inward-print-slip, #inward-print-slip * { visibility: visible !important; }
          #inward-print-slip {
            display: block !important; position: absolute !important; top: 0 !important; left: 0 !important;
            width: 100% !important; margin: 0 !important; padding: 0 !important; background: #fff !important;
          }
          #inward-print-slip * { color: #111827 !important; border-color: #d1d5db !important; }
        }
      `}</style>
    </div>
  );
}

function Field({ label, value, mono, bold }: { label: string; value?: string | number | null; mono?: boolean; bold?: boolean }) {
  const display = value === null || value === undefined || value === '' ? '—' : String(value);
  return (
    <div className="min-w-0 border-b border-slate-100 py-3 dark:border-slate-800">
      <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p
        className={`mt-1 break-words text-xs text-slate-900 dark:text-white ${mono ? 'font-mono' : ''} ${bold ? 'font-bold' : 'font-semibold'}`}
      >
        {display}
      </p>
    </div>
  );
}

function PrintableSlipSheet({ truck }: { truck: InwardTruck }) {
  const slip: Partial<PrintableSlip> = truck.slip ?? {};
  const pick = <K extends keyof PrintableSlip>(key: K, fallback: unknown): PrintableSlip[K] | string | number | null | undefined =>
    (slip[key] as PrintableSlip[K] | undefined) ?? (fallback as string | number | null | undefined);
  const barcodeImage = (slip.barcode_image ?? truck.barcode_image) || null;
  const barcodeData = slip.barcode_data ?? truck.barcode_data ?? truck.gate_token;
  const rows: [string, string | number | null | undefined][] = [
    ['Gate token', slip.gate_token ?? truck.gate_token],
    ['Vehicle number', slip.vehicle_number ?? truck.vehicle_number],
    ['Driver', pick('driver_name', truck.driver_name)],
    ['Transporter', pick('transporter_name', truck.transporter_name)],
    ['Material', pick('material_type', truck.material_type)],
    ['Quantity unit', pick('expected_quantity_unit', truck.expected_quantity_unit)],
    ['Procurement', pick('procurement_channel', truck.procurement_channel)],
    ['Challan no.', pick('challan_number', truck.challan_number)],
    ['Private details', pick('private_procurement_details', truck.private_procurement_details)],
    ['Mandi', pick('mandi_name', truck.mandi_name)],
    ['Gross weight', formatKg(pick('gross_weight_kg', truck.gross_weight_kg) as number | string | null)],
    ['Gross time', formatDateTime((pick('gross_date_time', truck.gross_date_time) as string | null) ?? null)],
    ['Gross operator', pick('gross_operator_name', truck.gross_operator_name)],
    ['Tare weight', formatKg(pick('tare_weight_kg', truck.tare_weight_kg) as number | string | null)],
    ['Net weight', formatKg(pick('net_weight_kg', truck.net_weight_kg) as number | string | null)],
    ['Arrival', formatDateTime((pick('arrival_date_time', truck.arrival_date_time) as string | null) ?? null)],
    ['Status', slip.status ?? truck.status],
    ['Remarks', pick('remarks', truck.remarks)],
  ];
  return (
    <div id="inward-print-slip" className="hidden">
      <div style={{ fontFamily: 'sans-serif', padding: 8 }}>
        <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{slip.mill_name || 'Kongos Rice Mill'}</h1>
        <h2 style={{ fontSize: 14, fontWeight: 700, margin: '4px 0 2px' }}>{slip.slip_title || 'Weighbridge Gross Weighment Slip'}</h2>
        <p style={{ fontSize: 12, margin: '0 0 12px', fontFamily: 'monospace' }}>
          {slip.slip_number || slip.gross_slip_number || truck.gross_slip_number || ''}
        </p>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <td style={{ border: '1px solid #d1d5db', padding: '4px 8px', width: '35%', fontWeight: 600 }}>{label}</td>
                <td style={{ border: '1px solid #d1d5db', padding: '4px 8px' }}>
                  {value === null || value === undefined || value === '' ? '—' : String(value)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {barcodeImage && (
          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <Image src={barcodeImage} alt={`Barcode for ${truck.gate_token}`} width={144} height={144} unoptimized style={{ margin: '0 auto' }} />
            <p style={{ fontSize: 10, fontFamily: 'monospace' }}>{barcodeData}</p>
          </div>
        )}
        {slip.next_step && <p style={{ marginTop: 12, fontSize: 11 }}>Next step: {slip.next_step}</p>}
      </div>
    </div>
  );
}

function EditInwardModal({
  truck,
  onClose,
  onSaved,
}: {
  truck: InwardTruck;
  onClose: () => void;
  onSaved: (updated: InwardTruck) => void;
}) {
  const initial = {
    vehicle_number: truck.vehicle_number ?? '',
    driver_name: truck.driver_name ?? '',
    transporter_name: truck.transporter_name ?? '',
    material_type: truck.material_type ?? '',
    expected_quantity_unit: truck.expected_quantity_unit ?? 'Quintals',
    procurement_channel: (truck.procurement_channel === 'Private' ? 'Private' : 'Government') as ProcurementChannel,
    gross_weight: truck.gross_weight_kg !== null && truck.gross_weight_kg !== undefined ? String(truck.gross_weight_kg) : '',
    challan_number: truck.challan_number ?? '',
    private_procurement_details: truck.private_procurement_details ?? '',
    remarks: truck.remarks ?? '',
  };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) => setForm((p) => ({ ...p, [key]: value }));
  const isGovernment = form.procurement_channel === 'Government';

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: InwardUpdatePayload = {};
    const vehicle = form.vehicle_number.trim().toUpperCase();
    if (vehicle !== initial.vehicle_number) payload.vehicle_number = vehicle;
    if (form.driver_name.trim() !== initial.driver_name) payload.driver_name = form.driver_name.trim();
    if (form.transporter_name.trim() !== initial.transporter_name) payload.transporter_name = form.transporter_name.trim() || null;
    if (form.material_type.trim() !== initial.material_type) payload.material_type = form.material_type.trim();
    if (form.expected_quantity_unit !== initial.expected_quantity_unit) payload.expected_quantity_unit = form.expected_quantity_unit;
    if (form.procurement_channel !== initial.procurement_channel) payload.procurement_channel = form.procurement_channel;
    if (form.challan_number.trim() !== initial.challan_number) payload.challan_number = form.challan_number.trim() || null;
    if (form.private_procurement_details.trim() !== initial.private_procurement_details)
      payload.private_procurement_details = form.private_procurement_details.trim() || null;
    if (form.remarks.trim() !== initial.remarks) payload.remarks = form.remarks.trim() || null;

    if (form.gross_weight !== initial.gross_weight) {
      const gw = Number(form.gross_weight);
      if (!Number.isFinite(gw) || gw <= 0) {
        setError('Enter a valid gross weight in kg (greater than 0).');
        return;
      }
      payload.gross_weight = gw;
    }
    if (payload.driver_name !== undefined && payload.driver_name.length < 2) {
      setError('Driver name must be at least 2 characters.');
      return;
    }
    if (Object.keys(payload).length === 0) {
      setError('No changes to save.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await weighbridgeService.updateInward(truck.gate_token, payload);
      onSaved({ ...truck, ...updated });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 print:hidden" onClick={() => !saving && onClose()}>
      <form
        onSubmit={handleSave}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Edit inward record</h3>
            <p className="mt-1 font-mono text-xs text-teal-700 dark:text-teal-300">{truck.gate_token}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Vehicle number
            <input required maxLength={20} value={form.vehicle_number} onChange={(e) => set('vehicle_number', e.target.value)} disabled={saving} className={`${inputClass} font-mono uppercase`} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Driver name
            <input required minLength={2} maxLength={100} value={form.driver_name} onChange={(e) => set('driver_name', e.target.value)} disabled={saving} className={inputClass} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Transporter
            <input value={form.transporter_name} onChange={(e) => set('transporter_name', e.target.value)} disabled={saving} className={inputClass} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Material type
            <input required list="material-suggestions-edit" value={form.material_type} onChange={(e) => set('material_type', e.target.value)} disabled={saving} className={inputClass} />
            <datalist id="material-suggestions-edit">
              {MATERIAL_SUGGESTIONS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Expected quantity unit
            <select value={form.expected_quantity_unit} onChange={(e) => set('expected_quantity_unit', e.target.value)} disabled={saving} className={inputClass}>
              {Array.from(new Set([...QUANTITY_UNITS, initial.expected_quantity_unit])).map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Gross weight (kg)
            <input type="number" required min="0.01" step="0.01" value={form.gross_weight} onChange={(e) => set('gross_weight', e.target.value)} disabled={saving} className={`${inputClass} font-mono`} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Procurement channel
            <select value={form.procurement_channel} onChange={(e) => set('procurement_channel', e.target.value as ProcurementChannel)} disabled={saving} className={inputClass}>
              <option value="Government">Government</option>
              <option value="Private">Private</option>
            </select>
          </label>
          {isGovernment ? (
            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Challan number
              <input value={form.challan_number} onChange={(e) => set('challan_number', e.target.value)} disabled={saving} className={`${inputClass} font-mono`} />
            </label>
          ) : (
            <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Private procurement details
              <input value={form.private_procurement_details} onChange={(e) => set('private_procurement_details', e.target.value)} disabled={saving} className={inputClass} />
            </label>
          )}
          <label className="space-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 sm:col-span-2">
            Remarks
            <textarea rows={2} value={form.remarks} onChange={(e) => set('remarks', e.target.value)} disabled={saving} className={`${inputClass} resize-y`} />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
            {saving && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
