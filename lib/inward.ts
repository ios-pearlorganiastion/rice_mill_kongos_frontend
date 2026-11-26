import axios from 'axios';

/** Turns FastAPI / axios errors (string or validation array detail) into one readable message. */
export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Cannot reach the server. Check your connection and try again.';
    const detail = err.response.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item: unknown) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object') {
            const { loc, msg } = item as { loc?: unknown[]; msg?: unknown };
            if (msg !== undefined) {
              const path = Array.isArray(loc) ? loc.slice(1).join('.') : '';
              return path ? `${path}: ${String(msg)}` : String(msg);
            }
          }
          return JSON.stringify(item);
        })
        .join(' | ');
    }
    if (detail && typeof detail === 'object') return JSON.stringify(detail);
    return err.response.data?.message || err.message || 'Server request failed';
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred';
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export function formatKg(value?: number | string | null): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })} kg` : String(value);
}

export const INWARD_STATUS_LABELS: Record<string, string> = {
  WEIGHBRIDGE_REGISTERED: 'Weighbridge registered',
  GATE_ENTRY_COMPLETED: 'Gate entry completed',
  SUPERVISOR_UPDATED: 'Supervisor updated',
  WEIGHMENT_TARE_DONE: 'Tare done',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const INWARD_STATUS_STYLES: Record<string, string> = {
  WEIGHBRIDGE_REGISTERED: 'bg-amber-50 text-amber-700 border-amber-200',
  GATE_ENTRY_COMPLETED: 'bg-sky-50 text-sky-700 border-sky-200',
  SUPERVISOR_UPDATED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  WEIGHMENT_TARE_DONE: 'bg-violet-50 text-violet-700 border-violet-200',
  COMPLETED: 'bg-slate-100 text-slate-700 border-slate-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
};

/** ₹ prefix, 2 decimals (e.g. ₹654,500.00) - per the Inward Module cheat sheet. */
export function formatINR(value?: number | string | null): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  return Number.isFinite(n)
    ? `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : String(value);
}

export const INVOICE_STATUS_STYLES: Record<string, string> = {
  DRAFT_EDITABLE: 'bg-amber-50 text-amber-700 border-amber-200',
  SETTLED_LOCKED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
};

export const INVOICE_STATUS_LABELS: Record<string, string> = {
  DRAFT_EDITABLE: 'Draft · editable',
  SETTLED_LOCKED: 'Settled · locked',
};

export const SHORTAGE_STYLES: Record<string, string> = {
  RED_SHORTAGE: 'bg-rose-50 text-rose-700 border-rose-200',
  YELLOW_EXCESS: 'bg-yellow-50 text-yellow-800 border-yellow-300',
  GREEN_MATCH: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  NONE: 'bg-slate-100 text-slate-500 border-slate-200',
};

export const INVOICE_TYPE_LABELS: Record<string, string> = {
  INVOICE_1_LABOR: 'Invoice 1 · Labor',
  INVOICE_2_MATERIAL: 'Invoice 2 · Material',
};
