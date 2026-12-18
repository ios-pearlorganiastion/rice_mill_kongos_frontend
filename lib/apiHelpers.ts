import axios from 'axios';

export interface ExtractApiErrorOptions {
  fallback?: string;
  networkMessage?: string;
  statusMessages?: Record<number, string>;
  arraySep?: string;
  /** 'tail' joins loc.slice(1), 'last' uses loc[loc.length - 1], false omits field path. */
  includeLoc?: 'tail' | 'last' | false;
}

/** Drops undefined, null, and empty-string fields so optional params/payloads are omitted cleanly. */
export function cleanObject<T extends object>(obj?: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj ?? {})) {
    if (v !== undefined && v !== null && v !== '') {
      out[k] = v;
    }
  }
  return out as Partial<T>;
}

function formatDetailItem(item: unknown, includeLoc: ExtractApiErrorOptions['includeLoc']): string {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object') {
    const { loc, msg } = item as { loc?: unknown[]; msg?: unknown };
    if (msg !== undefined) {
      let prefix = '';
      if (includeLoc === 'tail' && Array.isArray(loc)) {
        prefix = loc.slice(1).join('.');
      } else if (includeLoc === 'last' && Array.isArray(loc) && loc.length > 0) {
        prefix = String(loc[loc.length - 1]);
      }
      return prefix ? `${prefix}: ${String(msg)}` : String(msg);
    }
  }
  return includeLoc === false ? '' : JSON.stringify(item);
}

/** Normalizes Axios / FastAPI `{ detail }` errors into a single user-facing message. */
export function extractApiError(err: unknown, opts: ExtractApiErrorOptions = {}): string {
  const {
    fallback = 'An unexpected error occurred',
    networkMessage = 'Cannot reach the server. Check your connection and try again.',
    statusMessages,
    arraySep = ' | ',
    includeLoc = 'tail',
  } = opts;

  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return networkMessage;
    }
    const detail = err.response.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail)) {
      const joined = detail
        .map((item) => formatDetailItem(item, includeLoc))
        .filter(Boolean)
        .join(arraySep);
      if (joined) return joined;
    }
    if (detail && typeof detail === 'object') {
      return JSON.stringify(detail);
    }
    const statusMsg = err.response.status ? statusMessages?.[err.response.status] : undefined;
    if (statusMsg) return statusMsg;
    return err.response.data?.message || err.message || fallback;
  }

  if (err && typeof err === 'object' && 'response' in err) {
    const resErr = err as { response?: { status?: number; data?: { detail?: unknown; message?: string } }; message?: string };
    const detail = resErr.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail)) {
      const joined = detail
        .map((item) => formatDetailItem(item, includeLoc))
        .filter(Boolean)
        .join(arraySep);
      if (joined) return joined;
    }
    const statusMsg = resErr.response?.status ? statusMessages?.[resErr.response.status] : undefined;
    if (statusMsg) return statusMsg;
    return resErr.response?.data?.message || resErr.message || fallback;
  }

  if (err instanceof Error) return err.message || fallback;
  return fallback;
}
