'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { extractErrorMessage, formatDateTime, formatINR, formatKg } from '../../../lib/inward';
import { clean, type BankAccount, type Party, type Row } from '../../../services/accountsService';
import {
  ErrorBanner,
  Field,
  Modal,
  cardCls,
  ghostBtnCls,
  inputCls,
} from '../hr/HrUi';

export { ErrorBanner, ToastBar, useToast, Modal, cardCls, ghostBtnCls, inputCls, labelCls } from '../hr/HrUi';
export { formatINR, formatKg };

/* ------------------------------------------------------------------ helpers */

export function errMsg(err: unknown): string {
  const m = extractErrorMessage(err);
  const status = (err as { response?: { status?: number } })?.response?.status;
  if (status === 403) return 'You do not have permission for Accounts. Allowed roles: accounts, admin, owner.';
  return m;
}

/** Local (not UTC) YYYY-MM-DD so India dates never shift by a day. */
export function ymd(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function monthStart(): string {
  const d = new Date();
  return ymd(new Date(d.getFullYear(), d.getMonth(), 1));
}
/** Indian financial year starts 1 April. */
export function fyStart(): string {
  const d = new Date();
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-04-01`;
}

/** Reads the first non-empty value among candidate keys; supports "a.b" paths. */
export function pick(row: Row | null | undefined, keys: string[]): unknown {
  if (!row) return undefined;
  for (const key of keys) {
    let cur: unknown = row;
    for (const part of key.split('.')) {
      cur = cur && typeof cur === 'object' ? (cur as Row)[part] : undefined;
    }
    if (cur !== undefined && cur !== null && cur !== '') return cur;
  }
  return undefined;
}
export const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
export const sum = (rows: Row[], keys: string[]) => rows.reduce((t, r) => t + num(pick(r, keys)), 0);
export const titleCase = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w|\s\w/g, (c) => c.toUpperCase());

export interface Option {
  value: string;
  label: string;
}
export const opts = (values: readonly string[]): Option[] => values.map((v) => ({ value: v, label: titleCase(v) }));

/* ------------------------------------------------------------------ data hook */

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string }>({
    data: null,
    loading: true,
    error: '',
  });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      if (!alive) return;
      setState((s) => ({ ...s, loading: true, error: '' }));
      fn()
        .then((data) => alive && setState({ data, loading: false, error: '' }))
        .catch((e) => alive && setState((s) => ({ ...s, loading: false, error: errMsg(e) })));
    }, 0);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

/* ------------------------------------------------------------------ small UI */

export function PrimaryButton({
  onClick,
  children,
  icon,
  disabled,
  type = 'button',
  tone,
}: {
  onClick?: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit';
  tone?: 'danger';
}) {
  const { accent } = useTheme();
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="px-4 py-2.5 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-transform active:scale-95 hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed"
      style={{ backgroundColor: tone === 'danger' ? '#e11d48' : accent?.primary || '#0d9488' }}
    >
      {icon}
      {children}
    </button>
  );
}

export function SmallButton({ onClick, children, disabled }: { onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function SubTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: T; label: string; icon?: React.ReactNode }[];
  active: T;
  onChange: (k: T) => void;
}) {
  const { accent } = useTheme();
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={on}
            type="button"
            onClick={() => onChange(t.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              on
                ? 'text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 bg-white dark:bg-[#111726] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
            style={on ? { backgroundColor: accent?.primary || '#0d9488' } : undefined}
          >
            {t.icon}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

const TONES: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
  amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900',
  slate: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};
export function Badge({ value, tone }: { value: unknown; tone?: keyof typeof TONES }) {
  const raw = String(value ?? '');
  if (!raw) return <span className="text-slate-400">—</span>;
  const up = raw.toUpperCase();
  const auto = /^(PAID|CLEARED|RECONCILED|SETTLED|TRUE|COMPLETED|DEPOSIT|TOP_UP|INCOME)$/.test(up)
    ? 'emerald'
    : /^(PARTIAL|PARTIALLY_PAID|PENDING|PROCESSING|OPEN)$/.test(up)
      ? 'amber'
      : /^(UNPAID|FAILED|BOUNCED|OVERDUE|FALSE|EXPENSE|WITHDRAWAL)$/.test(up)
        ? 'rose'
        : 'slate';
  return (
    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${TONES[tone ?? auto]}`}>
      {titleCase(raw)}
    </span>
  );
}

export function AgeBadge({ days }: { days: number }) {
  const tone = days > 30 ? 'rose' : days > 15 ? 'amber' : 'emerald';
  return <Badge value={`${days} days`} tone={tone} />;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'slate',
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';
}) {
  const iconTone: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    sky: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  };
  return (
    <div className={`${cardCls} p-5 space-y-2`}>
      <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
        <span className="text-xs font-semibold">{label}</span>
        {icon && <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${iconTone[tone]}`}>{icon}</div>}
      </div>
      <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight font-mono">{value}</div>
      {hint && <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{hint}</p>}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  actions,
  children,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className={`${cardCls} p-4 sm:p-5 space-y-4`}>
      {(title || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            {title && <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>}
            {subtitle && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Compact filter control (select) used above tables. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel = 'All',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  allLabel?: string;
}) {
  return (
    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} !w-auto !py-1.5`}>
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ------------------------------------------------------------------ table */

export interface Col {
  header: string;
  keys: string[];
  kind?: 'text' | 'money' | 'date' | 'kg' | 'badge' | 'int' | 'age' | 'days';
  strong?: boolean;
  /** Custom cell content. `keys` is still used for CSV export. */
  render?: (row: Row) => React.ReactNode;
  /** Left out of the table, still included in the CSV export. */
  csvOnly?: boolean;
}

function cellValue(row: Row, c: Col): React.ReactNode {
  if (c.render) return c.render(row);
  const v = pick(row, c.keys);
  if (v === undefined) return <span className="text-slate-400">—</span>;
  switch (c.kind) {
    case 'money':
      return <span className="font-mono">{formatINR(v as number)}</span>;
    case 'kg':
      return <span className="font-mono">{formatKg(v as number)}</span>;
    case 'date':
      return formatDateTime(String(v));
    case 'badge':
      return <Badge value={v} />;
    case 'age':
      return <AgeBadge days={num(v)} />;
    case 'days':
      return num(v) > 0 ? <span className="font-bold text-rose-600 dark:text-rose-400">{num(v)} days</span> : <span>On time</span>;
    default:
      return String(v);
  }
}

function plain(row: Row, c: Col): string {
  const v = pick(row, c.keys);
  return v === undefined ? '' : String(v);
}

export function exportCsv(name: string, cols: Col[], rows: Row[]) {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lines = [cols.map((c) => esc(c.header)).join(','), ...rows.map((r) => cols.map((c) => esc(plain(r, c))).join(','))];
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}-${ymd()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataTable({
  columns,
  rows,
  loading,
  error,
  empty = 'No records found.',
  actions,
  exportName,
}: {
  columns: Col[];
  rows: Row[];
  loading?: boolean;
  error?: string;
  empty?: string;
  actions?: (row: Row) => React.ReactNode;
  exportName?: string;
}) {
  const right = (c: Col) => c.kind === 'money' || c.kind === 'kg' || c.kind === 'int';
  const shownCols = columns.filter((c) => !c.csvOnly);
  return (
    <div className="space-y-2">
      <ErrorBanner text={error} />
      {exportName && rows.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => exportCsv(exportName, columns, rows)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400">
            <tr>
              {shownCols.map((c) => (
                <th key={c.header} className={`px-3 py-2.5 font-bold whitespace-nowrap ${right(c) ? 'text-right' : 'text-left'}`}>
                  {c.header}
                </th>
              ))}
              {actions && <th className="px-3 py-2.5 text-right font-bold">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
            {loading && rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="px-3 py-10 text-center text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="px-3 py-10 text-center text-slate-400">
                  {empty}
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={String(pick(r, ['id', 'record_id']) ?? i) + i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  {shownCols.map((c) => (
                    <td
                      key={c.header}
                      className={`px-3 py-2.5 ${right(c) ? 'text-right' : ''} ${c.strong ? 'font-semibold text-slate-900 dark:text-white' : ''}`}
                    >
                      {cellValue(r, c)}
                    </td>
                  ))}
                  {actions && (
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1.5">{actions(r)}</div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ form modal */

export type Values = Record<string, string>;

export interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'money' | 'int' | 'date' | 'select' | 'textarea';
  options?: Option[] | ((v: Values) => Option[]);
  /** select whose value is a numeric id (sent as number) */
  numeric?: boolean;
  required?: boolean | ((v: Values) => boolean);
  show?: (v: Values) => boolean;
  hint?: string;
  placeholder?: string;
  full?: boolean;
  positive?: boolean;
  disabled?: boolean;
}

export function FormModal({
  title,
  subtitle,
  fields,
  initial,
  submitLabel = 'Save',
  onClose,
  onSubmit,
  derive,
  validate,
  summary,
}: {
  title: string;
  subtitle?: string;
  fields: FieldDef[];
  initial?: Values;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>, values: Values) => Promise<void>;
  /** Recompute dependent values when one field changes (e.g. auto-fill bank details). */
  derive?: (next: Values, changed: string) => Values;
  validate?: (v: Values) => string | null;
  summary?: (v: Values) => React.ReactNode;
}) {
  const [values, setValues] = useState<Values>(() => {
    const base: Values = {};
    fields.forEach((f) => (base[f.name] = ''));
    return { ...base, ...(initial ?? {}) };
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const visible = (f: FieldDef) => (f.show ? f.show(values) : true);
  const isReq = (f: FieldDef) => (typeof f.required === 'function' ? f.required(values) : !!f.required);

  const set = (name: string, val: string) =>
    setValues((v) => {
      const next = { ...v, [name]: val };
      return derive ? { ...next, ...derive(next, name) } : next;
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const shown = fields.filter(visible);
    const missing = shown.filter((f) => isReq(f) && !values[f.name]?.trim());
    if (missing.length) return setError(`Please fill: ${missing.map((f) => f.label).join(', ')}`);
    for (const f of shown) {
      const v = values[f.name]?.trim();
      if (!v) continue;
      if ((f.type === 'money' || f.type === 'int') && !Number.isFinite(Number(v))) return setError(`${f.label} must be a number.`);
      if (f.type === 'money' && Number(v) < 0) return setError(`${f.label} cannot be negative.`);
      if (f.positive && Number(v) <= 0) return setError(`${f.label} must be greater than zero.`);
    }
    const custom = validate?.(values);
    if (custom) return setError(custom);

    const payload: Record<string, unknown> = {};
    shown.forEach((f) => {
      const v = values[f.name]?.trim();
      if (!v) return;
      payload[f.name] = f.type === 'int' || f.numeric ? Number(v) : v;
    });
    setBusy(true);
    try {
      await onSubmit(clean(payload), values);
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {fields.filter(visible).map((f) => {
            const required = isReq(f);
            const label = required ? `${f.label} *` : f.label;
            const wide = f.full || f.type === 'textarea';
            const options = typeof f.options === 'function' ? f.options(values) : f.options ?? [];
            return (
              <div key={f.name} className={wide ? 'sm:col-span-2' : ''}>
                <Field label={label} hint={f.hint}>
                  {f.type === 'select' ? (
                    <select
                      className={inputCls}
                      value={values[f.name]}
                      disabled={f.disabled}
                      onChange={(e) => set(f.name, e.target.value)}
                    >
                      <option value="">Select…</option>
                      {options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      className={inputCls}
                      rows={2}
                      value={values[f.name]}
                      placeholder={f.placeholder}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  ) : (
                    <input
                      className={inputCls}
                      type={f.type === 'date' ? 'date' : 'text'}
                      inputMode={f.type === 'money' ? 'decimal' : f.type === 'int' ? 'numeric' : undefined}
                      value={values[f.name]}
                      disabled={f.disabled}
                      placeholder={f.placeholder ?? (f.type === 'money' ? '0.00' : undefined)}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  )}
                </Field>
              </div>
            );
          })}
        </div>
        {summary && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
            {summary(values)}
          </div>
        )}
        <ErrorBanner text={error} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={ghostBtnCls} disabled={busy}>
            Cancel
          </button>
          <PrimaryButton type="submit" disabled={busy} icon={busy ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}>
            {submitLabel}
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ ledger drawer */

export function LedgerModal({
  title,
  load,
  onClose,
}: {
  title: string;
  load: () => Promise<Row>;
  onClose: () => void;
}) {
  const { data, loading, error } = useLoad(load, []);
  const entries = (Array.isArray(data?.entries) ? data?.entries : Object.values(data ?? {}).find(Array.isArray) ?? []) as Row[];
  const cols: Col[] = [
    { header: 'Date', keys: ['date', 'entry_date', 'voucher_date', 'created_at'], kind: 'date' },
    { header: 'Particulars', keys: ['description', 'particulars', 'narration', 'reference', 'voucher_no', 'type'] },
    { header: 'Debit', keys: ['debit', 'debit_amount'], kind: 'money' },
    { header: 'Credit', keys: ['credit', 'credit_amount'], kind: 'money' },
    { header: 'Balance', keys: ['balance', 'running_balance'], kind: 'money', strong: true },
  ];
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-2xl h-full bg-white dark:bg-[#111726] border-l border-slate-200 dark:border-slate-800 shadow-2xl p-5 overflow-y-auto space-y-4">
        <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">{title}</h3>
            {data && pick(data, ['party_name', 'buyer_name', 'name']) !== undefined && (
              <p className="text-xs text-slate-500 mt-0.5">{String(pick(data, ['party_name', 'buyer_name', 'name']))}</p>
            )}
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-500 font-semibold">Opening balance</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white">{formatINR((data?.opening_balance ?? 0) as number)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3">
            <div className="text-[11px] text-slate-500 font-semibold">Closing balance</div>
            <div className="font-mono font-bold text-slate-900 dark:text-white">{formatINR((data?.closing_balance ?? 0) as number)}</div>
          </div>
        </div>
        <DataTable columns={cols} rows={entries} loading={loading} error={error} empty="No ledger entries yet." exportName="ledger" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ option builders */

export const partyOptions = (parties: Party[], type?: string): Option[] =>
  parties
    .filter((p) => !type || p.party_type === type)
    .map((p) => ({ value: String(p.id), label: `${p.name} · ${titleCase(p.party_type)}` }));

export const bankOptions = (banks: BankAccount[]): Option[] =>
  banks.map((b) => ({ value: String(b.id), label: `${b.account_name}${b.bank_name ? ` — ${b.bank_name}` : ''}` }));

export const strVals = (row: Row, names: string[]): Values => {
  const out: Values = {};
  names.forEach((n) => {
    const v = row[n];
    out[n] = v === null || v === undefined ? '' : String(v);
  });
  return out;
};
