'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorMessage, formatINR, formatKg } from '../../../lib/inward';
import type { Decimal, GodownStock } from '../../../services/dashboardService';

type Value = Decimal | null | undefined;

const missing = (v: Value) => v === null || v === undefined || v === '';
export const count = (v: Value) => (missing(v) ? '—' : Number(v).toLocaleString('en-IN'));
export const kg = (v: Value) => (missing(v) ? '—' : formatKg(v));
export const money = (v: Value) => (missing(v) ? '—' : formatINR(v));
export const percent = (v: Value) => (missing(v) ? '—' : `${Number(v)}%`);

/** Loads a dashboard for the chosen date ('' = server's today). Older responses are ignored. */
export function useDashboard<T>(fetcher: (date?: string) => Promise<T>) {
  const [date, setDate] = useState('');
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string }>({
    data: null,
    loading: true,
    error: '',
  });

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      setState((s) => ({ ...s, loading: true, error: '' }));
      fetcher(date || undefined)
        .then((data) => alive && setState({ data, loading: false, error: '' }))
        // Drop old figures so they are never shown under a newly picked date.
        .catch((e) => alive && setState({ data: null, loading: false, error: extractErrorMessage(e) }));
    }, 0);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [fetcher, date, tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { ...state, date, setDate, reload };
}

export function DashboardHeader({
  title,
  subtitle,
  date,
  setDate,
  reload,
  loading,
}: {
  title: string;
  subtitle?: string;
  date: string;
  setDate: (v: string) => void;
  reload: () => void;
  loading: boolean;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{t(title)}</h2>
        {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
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
          onClick={reload}
          disabled={loading}
          title="Refresh"
          className="cursor-pointer rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );
}

export function ErrorNote({ text, retry }: { text: string; retry: () => void }) {
  if (!text) return null;
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
      <span>{text}</span>
      <button type="button" onClick={retry} className="cursor-pointer font-bold underline">Retry</button>
    </div>
  );
}

export const panelCls =
  'rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900';

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t(title)}</h3>
      {children}
    </section>
  );
}

export function Tiles({ items }: { items: { label: string; value: string; hint?: string; href?: string }[] }) {
  const { t } = useLanguage();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ label, value, hint, href }) => {
        const body = (
          <>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{t(label)}</p>
            <p className="mt-1 text-2xl font-black tabular-nums text-slate-900 dark:text-white">{value}</p>
            {hint && <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">{hint}</p>}
          </>
        );
        return href ? (
          <Link key={label} href={href} className={`${panelCls} block hover:border-teal-400`}>{body}</Link>
        ) : (
          <div key={label} className={panelCls}>{body}</div>
        );
      })}
    </div>
  );
}

/** Per-godown stock; shows a fill bar when the API sends capacity_kg. */
export function GodownStockSummary({ rows }: { rows?: GodownStock[] | null }) {
  const { t } = useLanguage();
  if (!rows) return null;
  return (
    <Section title="Godown stock summary">
      {rows.length === 0 ? (
        <div className={`${panelCls} text-xs text-slate-500`}>No godown stock yet.</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((g) => {
            const capacity = Number(g.capacity_kg);
            const fill = capacity > 0 ? (Number(g.available_kg) / capacity) * 100 : null;
            return (
              <div key={g.godown_id ?? g.godown_name} className={`${panelCls} space-y-2`}>
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <span>{g.godown_name}</span>
                  {fill !== null && <span className="font-mono">{fill.toFixed(1)}%</span>}
                </div>
                {fill !== null && (
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-teal-600" style={{ width: `${Math.min(100, Math.max(0, fill))}%` }} />
                  </div>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {kg(g.available_kg)} · {count(g.available_bags)} {t('bags')}
                  {fill !== null && ` · capacity ${kg(g.capacity_kg)}`}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}
