'use client';

import React, { Suspense, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Banknote,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  X,
  Scale,
  Warehouse,
  FlaskConical,
  Receipt,
  ListChecks,
  Wheat,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import godownService from '../../../services/godownService';
import AutoReport from '../../components/GenericReportTable';
import InwardTokenSelect from '../../components/InwardTokenSelect';
import { getStoredRole, subscribeToStorage } from '../../../services/authService';
import {
  inwardSettlementService,
  PAYMENT_MODES,
  type GodownUnloadingResponse,
  type InvoiceDetail,
  type InvoiceListRow,
  type InwardInvoices,
  type Invoice,
  type LaborRate,
  type PaymentMode,
  type QcSummary,
  type ShortageCheck,
  type TareWeighmentResponse,
} from '../../../services/inwardSettlementService';
import {
  extractErrorMessage,
  formatDateTime,
  formatINR,
  formatKg,
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_STYLES,
  INVOICE_TYPE_LABELS,
  SHORTAGE_STYLES,
} from '../../../lib/inward';

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */
const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-950 placeholder:text-slate-600 placeholder:font-normal outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/25 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-400';
const cardClass =
  'rounded-2xl border border-violet-100/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111726]';
const labelClass = 'mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200';

type TabId = 'rates' | 'unloading' | 'qc' | 'tare' | 'settlement' | 'all';

const TABS: { id: TabId; label: string; icon: React.ElementType; needsToken: boolean }[] = [
  { id: 'rates', label: 'Labor rates', icon: Banknote, needsToken: false },
  { id: 'unloading', label: 'Godown unloading', icon: Warehouse, needsToken: true },
  { id: 'qc', label: 'Quality & Bata', icon: FlaskConical, needsToken: true },
  { id: 'tare', label: 'Tare weighment', icon: Scale, needsToken: true },
  { id: 'settlement', label: 'Settlement', icon: Receipt, needsToken: true },
  { id: 'all', label: 'All invoices', icon: ListChecks, needsToken: false },
];

// Mirrors the "Role-Based Access Matrix" in the spec. Backend still enforces it (403).
const FULL_ACCESS = ['owner', 'admin'];
const ROLE_TABS: Record<string, TabId[]> = {
  supervisor: ['rates', 'unloading', 'tare', 'settlement'],
  checker: ['qc'],
  weighbridge: ['tare'],
  accounts: ['rates', 'unloading', 'settlement', 'all'],
};

// Storage helpers imported from authService

function Banner({ kind, children }: { kind: 'error' | 'success'; children: React.ReactNode }) {
  const err = kind === 'error';
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
        err
          ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
      }`}
    >
      {err ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

function PrimaryButton({
  children,
  busy,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  const { accent } = useTheme();
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-transform hover:opacity-95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
      style={{ backgroundColor: accent?.primary || '#0d9488' }}
    >
      {busy && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

function StatBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-mono text-lg font-black text-slate-900 dark:text-white">{value}</p>
      {sub && <p className="text-[11px] text-slate-500 dark:text-slate-400">{sub}</p>}
    </div>
  );
}

function InvoiceStatusBadge({ status }: { status?: string | null }) {
  const key = status || '';
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
        INVOICE_STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {key === 'SETTLED_LOCKED' && <Lock className="h-3 w-3" />}
      {INVOICE_STATUS_LABELS[key] || key || '—'}
    </span>
  );
}

function ShortageBadge({ level }: { level?: string | null }) {
  const key = level || 'NONE';
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
        SHORTAGE_STYLES[key] || SHORTAGE_STYLES.NONE
      }`}
    >
      {key === 'NONE' ? '—' : key.replace('_', ' ')}
    </span>
  );
}

function num(v: string): number {
  return v.trim() === '' ? NaN : Number(v);
}

/* ------------------------------------------------------------------ */
/* 1 & 2. Labor rates                                                  */
/* ------------------------------------------------------------------ */
function LaborRatesTab() {
  const [rates, setRates] = useState<LaborRate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [high, setHigh] = useState('');
  const [low, setLow] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRates(await inwardSettlementService.getLaborRates());
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const openModal = () => {
    setHigh(rates ? String(rates.high_let_rate) : '');
    setLow(rates ? String(rates.low_let_rate) : '');
    setRemarks('');
    setFormError(null);
    setOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = num(high);
    const l = num(low);
    if (!(h > 0) || !(l > 0)) {
      setFormError('High-Let and Low-Let rates must be greater than 0.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const updated = await inwardSettlementService.updateLaborRates({ high_let_rate: h, low_let_rate: l, remarks });
      setRates(updated);
      setOpen(false);
      setSuccess('Labor rates updated successfully');
      window.setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <Banner kind="error">{error}</Banner>}
      {success && <Banner kind="success">{success}</Banner>}
      <div className={cardClass}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Handling labor rates</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Per-bag rates used to calculate Invoice 1 (Labor).</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void load()}
              className="cursor-pointer rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              aria-label="Refresh rates"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <PrimaryButton type="button" onClick={openModal} disabled={!rates}>
              <Pencil className="h-3.5 w-3.5" /> Edit rates
            </PrimaryButton>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <StatBox label="High-Let rate" value={rates ? `₹${Number(rates.high_let_rate).toFixed(2)}` : '—'} sub="per bag" />
          <StatBox label="Low-Let rate" value={rates ? `₹${Number(rates.low_let_rate).toFixed(2)}` : '—'} sub="per bag" />
        </div>
        {rates && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Updated by <b>{rates.last_updated_by || '—'}</b> on {formatDateTime(rates.last_updated_at)}
            {rates.remarks ? ` · ${rates.remarks}` : ''}
          </p>
        )}
      </div>

      {open && (
        <Modal title="Update Labor Handling Rates" onClose={() => setOpen(false)}>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="High-Let rate (₹/bag)">
                <input className={inputClass} type="number" step="0.5" min="0" value={high} onChange={(e) => setHigh(e.target.value)} />
              </Field>
              <Field label="Low-Let rate (₹/bag)">
                <input className={inputClass} type="number" step="0.5" min="0" value={low} onChange={(e) => setLow(e.target.value)} />
              </Field>
            </div>
            <Field label="Reason / remarks">
              <textarea className={inputClass} rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </Field>
            {formError && <Banner kind="error">{formError}</Banner>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                Cancel
              </button>
              <PrimaryButton type="submit" busy={saving}>Save rates</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-[#111726] ${wide ? 'max-w-2xl' : 'max-w-md'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
          <button type="button" onClick={onClose} className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3 & 4. Godown unloading                                             */
/* ------------------------------------------------------------------ */
function UnloadingTab({ token }: { token: string }) {
  const [high, setHigh] = useState('');
  const [low, setLow] = useState('');
  const [godown, setGodown] = useState('');
  const [godownId, setGodownId] = useState('');
  const [godownList, setGodownList] = useState<Record<string, unknown>[]>([]);
  useEffect(() => { godownService.listGodowns({ godown_type: 'RAW_PADDY' }).then(setGodownList, () => setGodownList([])); }, []);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GodownUnloadingResponse | null>(null);
  const [existing, setExisting] = useState<GodownUnloadingResponse['unloading'] | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [existingMsg, setExistingMsg] = useState<string | null>(null);

  const total = (Number(high) || 0) + (Number(low) || 0);

  const loadExisting = useCallback(async () => {
    setLoadingExisting(true);
    setExistingMsg(null);
    setExisting(null);
    try {
      setExisting(await inwardSettlementService.getGodownUnloading(token));
    } catch (e) {
      setExistingMsg(extractErrorMessage(e));
    } finally {
      setLoadingExisting(false);
    }
  }, [token]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadExisting(), 0);
    return () => window.clearTimeout(t);
  }, [loadExisting]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = num(high);
    const l = num(low);
    if (!Number.isInteger(h) || !Number.isInteger(l) || h < 0 || l < 0) {
      setError('Enter whole-number bag counts (0 or more) for High-Let and Low-Let.');
      return;
    }
    if (h + l === 0) {
      setError('Total bags must be greater than 0.');
      return;
    }
    if (!godown.trim()) {
      setError('Enter the godown number.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await inwardSettlementService.submitGodownUnloading(token, {
        high_let_bags: h,
        low_let_bags: l,
        godown_number: godown,
        godown_id: Number(godownId) || undefined,
        supervisor_notes: notes,
      });
      setResult(res);
      setExisting(res.unloading);
      setExistingMsg(null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <form onSubmit={submit} className={`${cardClass} space-y-4`}>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Record unloaded bags</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Submitting generates Invoice 1 (Labor) automatically.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="High-Let bags">
            <input className={inputClass} type="number" min="0" step="1" value={high} onChange={(e) => setHigh(e.target.value)} />
          </Field>
          <Field label="Low-Let bags">
            <input className={inputClass} type="number" min="0" step="1" value={low} onChange={(e) => setLow(e.target.value)} />
          </Field>
        </div>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Total bags: <span className="font-mono text-sm font-black">{total}</span>
        </p>
        <Field label="Godown number">
          <select className={inputClass} value={godownId} onChange={(e) => { setGodownId(e.target.value); setGodown(e.target.value ? e.target.selectedOptions[0].text : ''); }}>
              <option value="">Select godown</option>
              {godownList.map((g) => <option key={String(g.id)} value={String(g.id)}>{String(g.name)}</option>)}
            </select>
        </Field>
        <Field label="Supervisor notes">
          <textarea className={inputClass} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {error && <Banner kind="error">{error}</Banner>}
        <PrimaryButton type="submit" busy={busy}>Submit &amp; generate Invoice 1</PrimaryButton>
      </form>

      <div className="space-y-4">
        {result && (
          <div className={`${cardClass} space-y-2`}>
            <Banner kind="success">{result.message}</Banner>
            <div className="grid grid-cols-2 gap-3">
              <StatBox label="Invoice" value={<span className="text-sm">{result.invoice_1.invoice_number}</span>} />
              <StatBox label="Labor amount" value={formatINR(result.invoice_1.total_amount)} sub={`${result.invoice_1.high_let_bags}×${result.invoice_1.high_let_rate} + ${result.invoice_1.low_let_bags}×${result.invoice_1.low_let_rate}`} />
            </div>
            <button type="button" onClick={() => window.print()} className="cursor-pointer text-xs font-bold text-teal-700 underline dark:text-teal-400">
              Print labor receipt
            </button>
          </div>
        )}
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Unloading details</h3>
            <button type="button" onClick={() => void loadExisting()} className="cursor-pointer text-slate-400 hover:text-slate-700" aria-label="Refresh">
              <RefreshCw className={`h-4 w-4 ${loadingExisting ? 'animate-spin' : ''}`} />
            </button>
          </div>
          {existing ? (
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <StatBox label="High-Let" value={existing.high_let_bags} />
              <StatBox label="Low-Let" value={existing.low_let_bags} />
              <StatBox label="Total bags" value={existing.total_bags} />
              <StatBox label="Godown" value={<span className="text-sm">{existing.godown_number || '—'}</span>} />
              <div className="col-span-2 text-slate-500 dark:text-slate-400">
                Verified by <b>{existing.supervisor_name || '—'}</b> · {formatDateTime(existing.unloaded_at)}
                {existing.supervisor_notes ? <p className="mt-1">{existing.supervisor_notes}</p> : null}
              </div>
            </dl>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">{existingMsg || 'No unloading recorded yet.'}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 5, 6, 7. Quality check (Private vendor)                             */
/* ------------------------------------------------------------------ */
function QcForm({ stage, token, onDone }: { stage: 'initial' | 'final'; token: string; onDone: () => void }) {
  const [moisture, setMoisture] = useState('');
  const [ratio, setRatio] = useState('');
  const [bata, setBata] = useState('');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = num(moisture);
    const r = num(ratio);
    const b = num(bata);
    if (!(m >= 0 && m <= 100) || !(r >= 0 && r <= 100)) {
      setError('Moisture % and Product ratio % must be between 0 and 100.');
      return;
    }
    if (!(b >= 0)) {
      setError('Bata (kg) must be 0 or more.');
      return;
    }
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const payload = {
        moisture_percent: Math.round(m * 100) / 100,
        product_ratio_percent: Math.round(r * 100) / 100,
        bata_kg: b,
        remarks,
      };
      if (stage === 'initial') await inwardSettlementService.submitInitialQc(token, payload);
      else await inwardSettlementService.submitFinalQc(token, payload);
      setOk(stage === 'initial' ? 'Initial QC (Bata 1) saved' : 'Final QC (Bata 2) saved');
      onDone();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${cardClass} space-y-3`}>
      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {stage === 'initial' ? 'Stage 1 · Initial QC & Bata 1 (loaded truck)' : 'Stage 2 · Final QC & Bata 2 (post-unloading)'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">Standard moisture is 17%. Enter manual Bata in kg if excess moisture or foreign matter is found.</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Moisture %">
          <input className={inputClass} type="number" step="0.01" min="0" max="100" value={moisture} onChange={(e) => setMoisture(e.target.value)} />
        </Field>
        <Field label="Product ratio %">
          <input className={inputClass} type="number" step="0.01" min="0" max="100" value={ratio} onChange={(e) => setRatio(e.target.value)} />
        </Field>
        <Field label="Bata (kg)">
          <input className={inputClass} type="number" step="0.01" min="0" value={bata} onChange={(e) => setBata(e.target.value)} />
        </Field>
      </div>
      <Field label="Remarks">
        <input className={inputClass} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
      </Field>
      {error && <Banner kind="error">{error}</Banner>}
      {ok && <Banner kind="success">{ok}</Banner>}
      <PrimaryButton type="submit" busy={busy}>{stage === 'initial' ? 'Submit initial QC' : 'Submit final QC'}</PrimaryButton>
    </form>
  );
}

function QcTab({ token }: { token: string }) {
  const [summary, setSummary] = useState<QcSummary | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setMsg(null);
    try {
      setSummary(await inwardSettlementService.getQcSummary(token));
    } catch (e) {
      setSummary(null);
      setMsg(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const col = (title: string, qc?: QcSummary['initial_qc']) => (
    <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <p className="mb-2 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">{title}</p>
      {qc ? (
        <div className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
          <p>Moisture: <b>{Number(qc.moisture_percent).toFixed(2)}%</b></p>
          <p>Product ratio: <b>{Number(qc.product_ratio_percent).toFixed(2)}%</b></p>
          <p>Bata: <b>{formatKg(qc.bata_kg)}</b></p>
          <p className="text-slate-500 dark:text-slate-400">{qc.inspector_name || '—'} · {formatDateTime(qc.inspected_at)}</p>
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">Not recorded</p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Info className="h-4 w-4" /> Quality inspection &amp; Bata deduction apply to the <b>Private Vendor</b> channel only.
      </p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <QcForm stage="initial" token={token} onDone={() => void load()} />
        <QcForm stage="final" token={token} onDone={() => void load()} />
      </div>
      <div className={cardClass}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">QC summary</h3>
          <button type="button" onClick={() => void load()} className="cursor-pointer text-slate-400 hover:text-slate-700" aria-label="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        {summary ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {col('Stage 1 · Initial (loaded)', summary.initial_qc)}
              {col('Stage 2 · Final (unloaded)', summary.final_qc)}
            </div>
            <div className="mt-3 rounded-xl bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-800 dark:bg-teal-950/40 dark:text-teal-300">
              Average moisture: {summary.display_avg_moisture != null ? `${Number(summary.display_avg_moisture).toFixed(2)}%` : '—'}
              {' | '}Average ratio: {summary.display_avg_ratio != null ? `${Number(summary.display_avg_ratio).toFixed(2)}%` : '—'}
              {' | '}Combined Bata deduction: {formatKg(summary.total_bata_kg)}
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">{msg || 'No QC summary yet.'}</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Tare weighment                                                   */
/* ------------------------------------------------------------------ */
function TareTab({ token }: { token: string }) {
  const [tare, setTare] = useState('');
  const [manual, setManual] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TareWeighmentResponse | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = num(tare);
    if (!(v > 0)) {
      setError('Enter the empty truck tare weight in kg (greater than 0).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setResult(
        await inwardSettlementService.recordTareWeighment(token, {
          tare_weight_kg: v,
          manual_override: manual,
          operator_remarks: remarks,
        }),
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <form onSubmit={submit} className={`${cardClass} space-y-4`}>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Record empty truck tare weight</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Net = Gross − Tare. Invoice 2 (Material) is generated automatically.</p>
        </div>
        <Field label="Tare weight (kg)">
          <input className={inputClass} type="number" step="0.01" min="0" value={tare} onChange={(e) => setTare(e.target.value)} />
        </Field>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} />
          Manual entry (weighbridge scale hardware failed)
        </label>
        <Field label="Operator remarks">
          <textarea className={inputClass} rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </Field>
        {error && <Banner kind="error">{error}</Banner>}
        <PrimaryButton type="submit" busy={busy}>Record tare &amp; generate Invoice 2</PrimaryButton>
      </form>

      {result && (
        <div className={`${cardClass} space-y-3`}>
          <Banner kind="success">{result.message}</Banner>
          <div className="grid grid-cols-3 gap-3">
            <StatBox label="Gross" value={formatKg(result.weighment.gross_weight_kg)} />
            <StatBox label="Tare" value={formatKg(result.weighment.tare_weight_kg)} />
            <StatBox label="Net" value={formatKg(result.weighment.net_weight_kg)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <StatBox label="Tare slip" value={<span className="text-sm">{result.weighment.tare_slip_number || '—'}</span>} />
            <StatBox label="Invoice 2 total" value={formatINR(result.invoice_2.total_amount)} sub={`${result.invoice_2.invoice_number} @ ₹${result.invoice_2.rate_per_kg}/kg`} />
          </div>
          <button type="button" onClick={() => window.print()} className="cursor-pointer text-xs font-bold text-teal-700 underline dark:text-teal-400">
            Print official tare weighment slip
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 9-13. Settlement hub                                                */
/* ------------------------------------------------------------------ */
function ShortageBanner({ data }: { data: ShortageCheck }) {
  const level = data.alert_level;
  const diff = Math.abs(Number(data.difference_kg ?? 0));
  const styles =
    level === 'RED_SHORTAGE'
      ? 'border-rose-300 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
      : level === 'YELLOW_EXCESS'
        ? 'border-yellow-300 bg-yellow-50 text-yellow-900 dark:bg-yellow-950/30 dark:text-yellow-200'
        : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
  const Icon = level === 'RED_SHORTAGE' ? AlertTriangle : level === 'YELLOW_EXCESS' ? Info : CheckCircle2;
  const title =
    level === 'RED_SHORTAGE'
      ? `SHORTAGE DETECTED: ${diff.toLocaleString()} kg Shortage`
      : level === 'YELLOW_EXCESS'
        ? `Excess weight detected (+${diff.toLocaleString()} kg)`
        : 'Weight Perfectly Matched';
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-3 ${styles}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="text-xs">
        <p className="font-black">{title}</p>
        <p className="mt-0.5 font-medium">
          Challan {formatKg(data.challan_quantity_kg)} · Actual {formatKg(data.actual_net_weight_kg)}
          {data.difference_percentage != null ? ` · ${Number(data.difference_percentage).toFixed(2)}%` : ''}
          {data.tender_number ? ` · ${data.tender_number}` : ''}
        </p>
        {data.alert_message && <p className="mt-0.5 opacity-80">{data.alert_message}</p>}
      </div>
    </div>
  );
}

function PaymentInfo({ id }: { id: number }) {
  const [inv, setInv] = useState<InvoiceDetail | null>(null);
  const [history, setHistory] = useState(false);
  useEffect(() => { inwardSettlementService.getInvoiceById(id).then(setInv, () => setInv(null)); }, [id]);
  const party = inv?.party_id;
  const load = useCallback(() => (party ? inwardSettlementService.getFarmerHistory(party) : Promise.resolve(null)), [party]);
  if (!inv) return null;
  return (
    <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
      {inv.payment_status && <p><b>{inv.payment_status}</b> · Paid {formatINR(inv.paid_amount)} · Pending {formatINR(inv.pending_amount)}</p>}
      {party ? <button type="button" onClick={() => setHistory(true)} className="cursor-pointer font-bold underline">Farmer history</button> : null}
      {history && <Modal title="Farmer history" onClose={() => setHistory(false)} wide><AutoReport load={load} /></Modal>}
    </div>
  );
}

function InvoiceCard({ title, invoice, onOpen }: { title: string; invoice?: Invoice | null; onOpen: (id: number) => void }) {
  return (
    <div className={cardClass}>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">{title}</p>
        {invoice && <InvoiceStatusBadge status={invoice.status} />}
      </div>
      {invoice ? (
        <>
          <p className="font-mono text-2xl font-black text-slate-900 dark:text-white">{formatINR(invoice.total_amount)}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{invoice.invoice_number} · {invoice.payee_name || '—'}</p>
          <button type="button" onClick={() => onOpen(invoice.id)} className="mt-3 cursor-pointer text-xs font-bold text-teal-700 underline dark:text-teal-400">
            View details &amp; audit trail
          </button>
        </>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">Not generated yet.</p>
      )}
    </div>
  );
}

function InvoiceDrawer({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const [inv, setInv] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [overriding, setOverriding] = useState(false);
  const [w, setW] = useState('');
  const [rate, setRate] = useState('');
  const [amount, setAmount] = useState('');
  const [bata, setBata] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setInv(await inwardSettlementService.getInvoiceById(id));
    } catch (e) {
      setError(extractErrorMessage(e));
    }
  }, [id]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const locked = inv?.status === 'SETTLED_LOCKED' || inv?.status === 'FINALIZED';

  const submitOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setFormError('Adjustment reason is mandatory (minimum 3 characters).');
      return;
    }
    const payload: Parameters<typeof inwardSettlementService.manualOverride>[1] = { adjustment_reason: reason };
    if (w.trim() !== '') payload.override_net_weight_kg = Number(w);
    if (rate.trim() !== '') payload.override_rate_per_kg = Number(rate);
    if (amount.trim() !== '') payload.override_total_amount = Number(amount);
    if (bata.trim() !== '') payload.override_bata_kg = Number(bata);
    if (Object.keys(payload).length === 1) {
      setFormError('Change at least one value (net weight, rate, total amount or bata).');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      setInv(await inwardSettlementService.manualOverride(id, payload));
      setOverriding(false);
      setW(''); setRate(''); setAmount(''); setBata(''); setReason('');
      onChanged();
      void load(); // re-fetch so audit_logs are fresh
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Invoice details" onClose={onClose} wide>
      {error && <Banner kind="error">{error}</Banner>}
      {!inv && !error && <p className="text-xs text-slate-500">Loading…</p>}
      {inv && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-sm font-black text-slate-900 dark:text-white">{inv.invoice_number}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{INVOICE_TYPE_LABELS[inv.invoice_type] || inv.invoice_type} · {inv.payee_name || '—'}</p>
            </div>
            <InvoiceStatusBadge status={inv.status} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {inv.invoice_type === 'INVOICE_1_LABOR' ? (
              <>
                <StatBox label="High-Let" value={`${inv.high_let_bags ?? 0} × ₹${inv.high_let_rate ?? 0}`} />
                <StatBox label="Low-Let" value={`${inv.low_let_bags ?? 0} × ₹${inv.low_let_rate ?? 0}`} />
              </>
            ) : (
              <>
                <StatBox label="Net weight" value={formatKg(inv.net_weight_kg)} />
                <StatBox label="Rate" value={inv.rate_per_kg != null ? `₹${inv.rate_per_kg}/kg` : '—'} />
              </>
            )}
            <StatBox label="Total" value={formatINR(inv.total_amount)} />
          </div>
          {inv.is_overridden && inv.override_reason && (
            <p className="text-xs text-amber-700 dark:text-amber-400">Overridden: {inv.override_reason}</p>
          )}

          <div>
            <p className="mb-2 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">Audit history</p>
            {inv.audit_logs && inv.audit_logs.length > 0 ? (
              <ol className="space-y-2 border-l-2 border-slate-200 pl-3 dark:border-slate-700">
                {inv.audit_logs.map((log) => (
                  <li key={log.id} className="text-xs text-slate-700 dark:text-slate-200">
                    <p><b>{log.field_name}</b>: {log.old_value ?? '—'} → <b>{log.new_value ?? '—'}</b></p>
                    <p className="text-slate-500 dark:text-slate-400">{log.reason} · {log.modified_by_name || '—'} · {formatDateTime(log.created_at)}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">No manual edits.</p>
            )}
          </div>

          {locked ? (
            <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Lock className="h-4 w-4" /> Settled invoices are locked and cannot be modified.
            </p>
          ) : overriding ? (
            <form onSubmit={submitOverride} className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="text-xs font-bold text-slate-900 dark:text-white">Manual Invoice Adjustment (Accounts)</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Net weight (kg)"><input className={inputClass} type="number" step="0.01" value={w} onChange={(e) => setW(e.target.value)} /></Field>
                <Field label="Rate (₹/kg)"><input className={inputClass} type="number" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
                <Field label="Total amount (₹)"><input className={inputClass} type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
                <Field label="Bata (kg)"><input className={inputClass} type="number" step="0.01" value={bata} onChange={(e) => setBata(e.target.value)} /></Field>
              </div>
              <Field label="Mandatory justification / adjustment reason *">
                <textarea className={inputClass} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              {formError && <Banner kind="error">{formError}</Banner>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOverriding(false)} className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Cancel</button>
                <PrimaryButton type="submit" busy={busy} disabled={reason.trim().length < 3}>Apply override</PrimaryButton>
              </div>
            </form>
          ) : (
            <PrimaryButton type="button" onClick={() => setOverriding(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit / Override invoice
            </PrimaryButton>
          )}
        </div>
      )}
    </Modal>
  );
}

function SettlementTab({ token }: { token: string }) {
  const [data, setData] = useState<InwardInvoices | null>(null);
  const [shortage, setShortage] = useState<ShortageCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [drawerId, setDrawerId] = useState<number | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [mode, setMode] = useState<PaymentMode>('NEFT');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [finError, setFinError] = useState<string | null>(null);
  const [finOk, setFinOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setShortage(null);
    try {
      const inv = await inwardSettlementService.getInwardInvoices(token);
      setData(inv);
      if (inv.procurement_channel === 'GOVT_TENDER') {
        try {
          setShortage(await inwardSettlementService.getShortageCheck(token));
        } catch {
          /* shortage check not available yet (tare not recorded) */
        }
      }
    } catch (e) {
      setData(null);
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setFinOk(null);
      void load();
    }, 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const bothLocked =
    data?.invoice_1_labor?.status === 'SETTLED_LOCKED' && data?.invoice_2_material?.status === 'SETTLED_LOCKED';
  const role = useSyncExternalStore(subscribeToStorage, getStoredRole, () => '');
  const isAccounts = ['accounts', 'admin', 'owner'].includes(role);
  const material = data?.invoice_2_material;
  const hasRate = Number(material?.rate_per_kg) > 0;
  const canFinalize = isAccounts && !!data?.invoice_1_labor && !!material && hasRate && !bothLocked;
  const [newRate, setNewRate] = useState('');
  const saveRate = async () => {
    if (!material || !(Number(newRate) > 0)) return;
    setBusy(true);
    setError(null);
    try {
      await inwardSettlementService.manualOverride(material.id, { override_rate_per_kg: Number(newRate), adjustment_reason: 'Paddy rate set' });
      setNewRate('');
      await load();
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const finalize = async () => {
    setBusy(true);
    setFinError(null);
    try {
      const res = await inwardSettlementService.finalizeSettlement(token, { payment_mode: mode, approval_notes: notes });
      setFinalizing(false);
      const extra = res as unknown as { purchase_bills_created?: unknown[]; paddy_lots_created?: unknown[] };
      setFinOk(`${res.message} · Farmer bills: ${extra.purchase_bills_created?.length ?? 0} · Paddy lots: ${extra.paddy_lots_created?.length ?? 0}`);
      void load();
    } catch (e) {
      setFinError(extractErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <Banner kind="error">{error}</Banner>}
      {finOk && <Banner kind="success">{finOk}</Banner>}
      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <p>
              <b className="font-mono">{data.token}</b> · {data.vehicle_number || '—'} · {data.procurement_channel || '—'} · Stage: {data.current_stage || '—'}
            </p>
            <button type="button" onClick={() => void load()} className="cursor-pointer text-slate-400 hover:text-slate-700" aria-label="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          {shortage && <ShortageBanner data={shortage} />}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <InvoiceCard title="Invoice 1 · Labor" invoice={data.invoice_1_labor} onOpen={setDrawerId} />
            <InvoiceCard title="Invoice 2 · Material" invoice={data.invoice_2_material} onOpen={setDrawerId} />
          </div>
          {material && !bothLocked && material.status !== 'FINALIZED' && (isAccounts || role === 'supervisor') && (
            <div className="flex flex-wrap items-end gap-2">
              <Field label={hasRate ? `Paddy rate (now ₹${material.rate_per_kg}/kg)` : 'Set paddy rate (₹/kg) - not set yet'}>
                <input className={inputClass} type="number" min="0" step="0.01" value={newRate} onChange={(e) => setNewRate(e.target.value)} />
              </Field>
              <PrimaryButton type="button" busy={busy} disabled={!(Number(newRate) > 0)} onClick={() => void saveRate()}>Save rate</PrimaryButton>
            </div>
          )}
          {material && isAccounts && <PaymentInfo key={`${material.id}-${material.total_amount}-${material.status}`} id={material.id} />}
          <div className="flex items-center gap-3">
            {bothLocked ? (
              <p className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <Lock className="h-4 w-4" /> Settlement finalized — both invoices are locked.
              </p>
            ) : (
              <PrimaryButton type="button" disabled={!canFinalize} onClick={() => { setFinError(null); setFinalizing(true); }}>
                Approve &amp; finalize
              </PrimaryButton>
            )}
            {!canFinalize && !bothLocked && (
              <span className="text-xs text-slate-500 dark:text-slate-400">Finalizing needs both invoices, a paddy rate above 0, and an accounts/admin/owner login.</span>
            )}
          </div>
        </>
      )}

      {drawerId !== null && <InvoiceDrawer id={drawerId} onClose={() => setDrawerId(null)} onChanged={() => void load()} />}

      {finalizing && (
        <Modal title="Finalize settlement" onClose={() => setFinalizing(false)}>
          <div className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Are you sure you want to finalize settlement for <b>{token}</b>? This will permanently <b>LOCK</b> both invoices against further edits.
            </p>
            <Field label="Payment mode">
              <select className={inputClass} value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
                {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}
              </select>
            </Field>
            <Field label="Approval notes">
              <textarea className={inputClass} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            {finError && <Banner kind="error">{finError}</Banner>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFinalizing(false)} className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Cancel</button>
              <PrimaryButton type="button" busy={busy} onClick={() => void finalize()}>Confirm &amp; lock</PrimaryButton>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 14. All invoices                                                    */
/* ------------------------------------------------------------------ */
function AllInvoicesTab() {
  const [rows, setRows] = useState<InvoiceListRow[]>([]);
  const [status, setStatus] = useState<'' | 'DRAFT_EDITABLE' | 'SETTLED_LOCKED'>('');
  const [type, setType] = useState<'' | 'INVOICE_1_LABOR' | 'INVOICE_2_MATERIAL'>('');
  const [channel, setChannel] = useState<'' | 'GOVT_TENDER' | 'PRIVATE_VENDOR'>('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<number | null>(null);
  const LIMIT = 50;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await inwardSettlementService.listAllInvoices({ status, invoice_type: type, channel, skip: page * LIMIT, limit: LIMIT }));
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [status, type, channel, page]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const select = (value: string, set: (v: never) => void, opts: [string, string][]) => (
    <select
      className={`${inputClass} !w-auto`}
      value={value}
      onChange={(e) => { setPage(0); set(e.target.value as never); }}
    >
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {select(status, setStatus as (v: never) => void, [['', 'All status'], ['DRAFT_EDITABLE', 'Draft editable'], ['SETTLED_LOCKED', 'Settled / paid']])}
        {select(type, setType as (v: never) => void, [['', 'All types'], ['INVOICE_1_LABOR', 'Labor (Invoice 1)'], ['INVOICE_2_MATERIAL', 'Material (Invoice 2)']])}
        {select(channel, setChannel as (v: never) => void, [['', 'All channels'], ['GOVT_TENDER', 'Govt tender'], ['PRIVATE_VENDOR', 'Private vendor']])}
        <button type="button" onClick={() => void load()} className="cursor-pointer rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" aria-label="Refresh">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
      {error && <Banner kind="error">{error}</Banner>}
      <div className={`${cardClass} overflow-x-auto !p-0`}>
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="border-b border-slate-200 text-[10px] uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr>
              {['Invoice #', 'Token', 'Vehicle', 'Type', 'Payee', 'Net wt (kg)', 'Amount (₹)', 'Shortage', 'Status', ''].map((h) => (
                <th key={h} className="px-3 py-2.5 font-bold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700 dark:divide-slate-800 dark:text-slate-200">
            {rows.length === 0 && (
              <tr><td colSpan={10} className="px-3 py-6 text-center text-slate-500">{loading ? 'Loading…' : 'No invoices found.'}</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2.5 font-mono font-bold">{r.invoice_number}{r.is_overridden ? ' *' : ''}</td>
                <td className="px-3 py-2.5 font-mono">{r.token}</td>
                <td className="px-3 py-2.5">{r.vehicle_number || '—'}</td>
                <td className="px-3 py-2.5">{INVOICE_TYPE_LABELS[r.invoice_type] || r.invoice_type}</td>
                <td className="px-3 py-2.5">{r.payee_name || '—'}</td>
                <td className="px-3 py-2.5 font-mono">{r.net_weight_kg != null ? Number(r.net_weight_kg).toLocaleString() : '—'}</td>
                <td className="px-3 py-2.5 font-mono font-bold">{formatINR(r.total_amount)}</td>
                <td className="px-3 py-2.5"><ShortageBadge level={r.shortage_alert_level} /></td>
                <td className="px-3 py-2.5"><InvoiceStatusBadge status={r.status} /></td>
                <td className="px-3 py-2.5">
                  <button type="button" onClick={() => setDrawerId(r.id)} className="cursor-pointer font-bold text-teal-700 underline dark:text-teal-400">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Page {page + 1} · * = manually overridden</span>
        <div className="flex gap-2">
          <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40 dark:border-slate-700">Prev</button>
          <button type="button" disabled={rows.length < LIMIT} onClick={() => setPage((p) => p + 1)} className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40 dark:border-slate-700">Next</button>
        </div>
      </div>
      {drawerId !== null && <InvoiceDrawer id={drawerId} onClose={() => setDrawerId(null)} onChanged={() => void load()} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function InwardSettlementPage() {
  return (
    <Suspense fallback={null}>
      <LinkedInwardSettlement />
    </Suspense>
  );
}

/** Notification links pass ?tab=&token=. A new link remounts the page with those values. */
function LinkedInwardSettlement() {
  const params = useSearchParams();
  return <InwardSettlement key={params.toString()} linkedTab={params.get('tab') as TabId | null} linkedToken={params.get('token') || ''} />;
}

function InwardSettlement({ linkedTab, linkedToken }: { linkedTab: TabId | null; linkedToken: string }) {
  const role = useSyncExternalStore(subscribeToStorage, getStoredRole, () => '');
  const allowed: TabId[] = FULL_ACCESS.includes(role) || !role ? TABS.map((t) => t.id) : ROLE_TABS[role] || [];
  const visibleTabs = TABS.filter((t) => allowed.includes(t.id));

  const [selected, setSelected] = useState<TabId | null>(linkedTab);
  const [tokenInput, setTokenInput] = useState(linkedToken);
  const [token, setToken] = useState(linkedToken);

  const active = visibleTabs.find((t) => t.id === selected) || visibleTabs[0];

  if (!active) {
    return <Banner kind="error">Your role does not have access to the inward settlement module.</Banner>;
  }

  const applyToken = (e: React.FormEvent) => {
    e.preventDefault();
    setToken(tokenInput.trim());
  };

  return (
    <div className="max-w-7xl animate-in space-y-5 fade-in duration-200">
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Wheat className="h-4 w-4" />
        Unloading → Quality &amp; Bata → Tare weighment → Settlement. Government tenders get a shortage check; private vendors get Bata deduction.
      </div>

      <div className="flex flex-wrap gap-2">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          const on = t.id === active.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelected(t.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                on
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {active.needsToken && (
        <form onSubmit={applyToken} className={`${cardClass} flex flex-col gap-3 sm:flex-row sm:items-end`}>
          <div className="flex-1">
            <Field label={active.id === 'unloading' ? 'Gate token (pending godown unloading)' : 'Gate token'}>
              <InwardTokenSelect
                key={active.id === 'unloading' ? 'godown' : 'all'}
                source={active.id === 'unloading' ? 'godown' : 'all'}
                value={tokenInput}
                placeholder="Search & select token, vehicle…"
                onChange={(gateToken) => {
                  setTokenInput(gateToken);
                  setToken(gateToken.trim()); // selecting a token loads it immediately
                }}
              />
            </Field>
          </div>
          <PrimaryButton type="submit" disabled={!tokenInput.trim()}>
            <Search className="h-3.5 w-3.5" /> Load token
          </PrimaryButton>
        </form>
      )}

      {active.id === 'rates' && <LaborRatesTab />}
      {active.id === 'all' && <AllInvoicesTab />}
      {active.needsToken && !token && (
        <p className="text-xs text-slate-500 dark:text-slate-400">Enter an inward token above to continue.</p>
      )}
      {active.needsToken && token && (
        <>
          {active.id === 'unloading' && <UnloadingTab key={token} token={token} />}
          {active.id === 'qc' && <QcTab key={token} token={token} />}
          {active.id === 'tare' && <TareTab key={token} token={token} />}
          {active.id === 'settlement' && <SettlementTab key={token} token={token} />}
        </>
      )}
    </div>
  );
}
