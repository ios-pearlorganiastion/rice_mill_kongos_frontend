'use client';

import React, { useCallback, useEffect, useState } from 'react';
import godownService, { type Godown } from '../../../services/godownService';
import type { Row } from '../../../services/moduleApiClient';
import {
  DataTable,
  Modal,
  errMsg,
  ghostBtnCls,
  pick,
  titleCase,
  type Col,
  type Option,
} from '../accounts/AccountsUi';

/**
 * Shared helpers for the Godown / Milling / Packaging / Dispatch screens.
 * Re-uses the Accounts UI kit (tables, form modal, badges) so every module looks and behaves the same.
 */
export * from '../accounts/AccountsUi';
export type { Row };

/* ------------------------------------------------------------------ option builders */

export const idOptions = (rows: Row[], label: (r: Row) => string): Option[] =>
  rows.map((r) => ({ value: String(pick(r, ['id'])), label: label(r) }));

export const godownLabel = (g: Row) => {
  const name = String(pick(g, ['name']) ?? `Godown ${pick(g, ['id'])}`);
  const code = pick(g, ['code']);
  return code ? `${name} (${String(code)})` : name;
};

export const godownOptions = (godowns: Godown[], type?: string): Option[] =>
  idOptions(
    godowns.filter((g) => !type || g.godown_type === type),
    godownLabel,
  );

/** Adds a readable `_godown` field to a row that only has godown_id. */
export function withGodownName<T extends Row>(rows: T[], godowns: Godown[], idKeys = ['godown_id'], out = '_godown'): T[] {
  const byId = new Map(godowns.map((g) => [String(g.id), g]));
  return rows.map((r) => {
    const direct = pick(r, ['godown_name', 'godown.name']);
    if (direct !== undefined) return { ...r, [out]: direct };
    const g = byId.get(String(pick(r, idKeys)));
    return g ? { ...r, [out]: godownLabel(g) } : r;
  });
}

export const distinct = (rows: Row[], keys: string[]): Option[] =>
  Array.from(new Set(rows.map((r) => pick(r, keys)).filter((v) => v !== undefined).map(String)))
    .sort()
    .map((v) => ({ value: v, label: titleCase(v) }));

/** Whole days since a date string (undefined when it can't be parsed). */
export function daysSince(value: unknown): number | undefined {
  if (!value) return undefined;
  const t = new Date(String(value)).getTime();
  if (Number.isNaN(t)) return undefined;
  return Math.max(0, Math.floor((Date.now() - t) / 86_400_000));
}

/** Decimal-safe number parse for form text; '' -> 0 */
export const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};
export const kg2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2);

/* ------------------------------------------------------------------ godown master hook */

/** Loads godowns once - they feed the dropdowns on every production screen. */
export function useGodowns() {
  const [godowns, setGodowns] = useState<Godown[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setError('');
    try {
      setGodowns(await godownService.listGodowns());
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  return { godowns, error, loading, reload };
}
export type GodownsState = ReturnType<typeof useGodowns>;

/* ------------------------------------------------------------------ detail modal */

const isPrimitive = (v: unknown) => v === null || ['string', 'number', 'boolean'].includes(typeof v);

/** Generic read-only viewer for one record: scalar fields as a grid, nested arrays as tables. */
export function DetailModal({
  title,
  subtitle,
  data,
  onClose,
  footer,
}: {
  title: string;
  subtitle?: string;
  data: Row;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  const scalars = Object.entries(data).filter(([, v]) => isPrimitive(v) && v !== null && v !== '');
  const visible = scalars.filter(([k]) => !/^barcode(_image)?$/.test(k));
  const arrays = Object.entries(data).filter(([, v]) => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object');
  const colsFor = (rows: Row[]): Col[] =>
    Object.keys(rows[0])
      .filter((k) => isPrimitive(rows[0][k]))
      .map((k) => ({ header: titleCase(k), keys: [k] }));

  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose} size="lg">
      <div className="space-y-4">
        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 text-xs">
          {visible.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11px] font-semibold text-slate-500">{titleCase(k)}</dt>
              <dd className="font-semibold text-slate-900 dark:text-white break-words">{String(v)}</dd>
            </div>
          ))}
        </dl>
        {arrays.map(([k, v]) => (
          <div key={k} className="space-y-1.5">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">{titleCase(k)}</h4>
            <DataTable columns={colsFor(v as Row[])} rows={v as Row[]} />
          </div>
        ))}
        <div className="flex justify-end gap-2">
          {footer}
          <button type="button" onClick={onClose} className={ghostBtnCls}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
