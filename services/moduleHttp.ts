import axios from 'axios';
import api from '../lib/axios';
import { clean, rowsOf, type Row } from './accountsService';

export { clean, rowsOf };
export type { Row };

/**
 * Small HTTP helper shared by the Godown / Milling / Packaging / Dispatch services.
 *
 * - Query params: empty values are dropped (Postman sends `?godown_id=` blank, the backend wants it omitted).
 * - 403 responses are rewritten to a readable, module-specific message (allowed roles come from the Frontend Guide).
 * - Lists accept [] or { items | data | ... } via rowsOf(), same as the Accounts module.
 */
export function createHttp(moduleLabel: string, allowedRoles: string) {
  const wrap = async <T>(call: () => Promise<T>): Promise<T> => {
    try {
      return await call();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 403) {
        throw new Error(`You do not have permission for ${moduleLabel}. Allowed roles: ${allowedRoles}.`);
      }
      throw err;
    }
  };

  return {
    list: <T = Row>(url: string, params?: Record<string, unknown>): Promise<T[]> =>
      wrap(async () => rowsOf<T>((await api.get(url, { params: clean(params) })).data)),
    one: <T = Row>(url: string, params?: Record<string, unknown>): Promise<T> =>
      wrap(async () => (await api.get<T>(url, { params: clean(params) })).data),
    post: <T = Row>(url: string, body: Record<string, unknown> = {}): Promise<T> =>
      wrap(async () => (await api.post<T>(url, body)).data),
    patch: <T = Row>(url: string, body: Record<string, unknown> = {}): Promise<T> =>
      wrap(async () => (await api.patch<T>(url, body)).data),
  };
}
