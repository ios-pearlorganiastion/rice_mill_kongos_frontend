'use client';

import React, { useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { gateService, type GateEntryUpdatePayload } from '../../services/gateService';
import type { InwardTruck } from '../../services/weighbridgeService';
import { extractErrorMessage } from '../../lib/inward';
import { ModalPortal } from './ModalPortal';

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-950 placeholder:text-slate-600 placeholder:font-normal outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/25 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400';

function Shell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <ModalPortal onClose={onClose}>
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
        <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </ModalPortal>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
      <span className="leading-relaxed">{message}</span>
    </div>
  );
}

export function EditGateEntryModal({ truck, onClose, onSaved }: { truck: InwardTruck; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<GateEntryUpdatePayload>({
    driver_name: truck.driver_name ?? '',
    driver_mobile: '',
    transporter_name: truck.transporter_name ?? '',
    challan_number: truck.challan_number ?? '',
    remarks: truck.remarks ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof GateEntryUpdatePayload) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await gateService.editEntry(truck.gate_token, form);
      onSaved();
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const fields: { key: keyof GateEntryUpdatePayload; label: string }[] = [
    { key: 'driver_name', label: 'Driver name' },
    { key: 'driver_mobile', label: 'Driver mobile' },
    { key: 'transporter_name', label: 'Transporter' },
    { key: 'challan_number', label: 'Challan number' },
    { key: 'remarks', label: 'Remarks' },
  ];

  return (
    <Shell title={`Edit gate entry · ${truck.gate_token}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {fields.map(({ key, label }) => (
          <label key={key} className="block space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
            {label}
            <input value={form[key] ?? ''} onChange={set(key)} disabled={saving} className={inputClass} />
          </label>
        ))}
        {error && <ErrorBox message={error} />}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Cancel</button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
            {saving && <RefreshCw className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
      </form>
    </Shell>
  );
}

export function DeleteGateEntryModal({ truck, onClose, onDone }: { truck: InwardTruck; onClose: () => void; onDone: (message: string) => void }) {
  const [permanent, setPermanent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await gateService.deleteEntry(truck.gate_token, permanent);
      onDone(res.detail);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell title={`Delete / revert · ${truck.gate_token}`} onClose={onClose}>
      <p className="text-xs text-slate-600 dark:text-slate-300">
        Vehicle <strong className="font-mono">{truck.vehicle_number}</strong>. Choose what to do:
      </p>
      <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs ${!permanent ? 'border-teal-500 bg-teal-50/50' : 'border-slate-200 dark:border-slate-700'}`}>
        <input type="radio" checked={!permanent} onChange={() => setPermanent(false)} className="mt-0.5" />
        <span>
          <strong className="block text-slate-900 dark:text-white">Undo gate verification (recommended)</strong>
          Truck goes back to the weighbridge-registered queue. Weighbridge data is kept so you can re-verify.
        </span>
      </label>
      <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs ${permanent ? 'border-rose-500 bg-rose-50/50' : 'border-slate-200 dark:border-slate-700'}`}>
        <input type="radio" checked={permanent} onChange={() => setPermanent(true)} className="mt-0.5" />
        <span>
          <strong className="block text-rose-700">Delete permanently</strong>
          Removes this entry and its weighment record from all lists and dashboards.
        </span>
      </label>
      {error && <ErrorBox message={error} />}
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Cancel</button>
        <button type="button" onClick={() => void confirm()} disabled={busy} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-50 ${permanent ? 'bg-rose-600' : 'bg-teal-700'}`}>
          {busy && <RefreshCw className="h-4 w-4 animate-spin" />} {permanent ? 'Delete permanently' : 'Undo verification'}
        </button>
      </div>
    </Shell>
  );
}
