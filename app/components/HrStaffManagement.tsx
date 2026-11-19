'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Power, RefreshCw, Search, UserPlus, X, CheckCircle2, AlertCircle, Eye, Pencil, Trash2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  HIRE_ROLES,
  extractStaffError,
  staffService,
  type HireRole,
  type StaffDetail,
  type StaffListItem,
  type UpdateStaffPayload,
} from '../../services/staffService';

const PAGE_SIZE = 20;

const EMPTY_FORM = {
  role: 'supervisor' as HireRole,
  name: '',
  mobile: '',
  address: '',
  email: '',
  password: '',
};

const EMPTY_EDIT = { name: '', mobile: '', email: '', address: '', password: '' };

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500/40';

export default function HrStaffManagement() {
  const { accent } = useTheme();
  const primary = accent?.primary || '#0d9488';

  const [items, setItems] = useState<StaffListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [roleFilter, setRoleFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [isHireOpen, setIsHireOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [hiring, setHiring] = useState(false);
  const [hireError, setHireError] = useState('');

  // View / Edit / Delete state
  const [viewId, setViewId] = useState<number | null>(null);
  const [viewData, setViewData] = useState<StaffDetail | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState('');

  const [editId, setEditId] = useState<number | null>(null);
  const [editOriginal, setEditOriginal] = useState<StaffDetail | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<StaffListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const requestSeq = useRef(0);

  // Debounce search box -> backend ?search=
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  const loadStaff = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setListError('');
    try {
      const res = await staffService.listAll({
        skip: page * PAGE_SIZE,
        limit: PAGE_SIZE,
        role: roleFilter || undefined,
        search: search || undefined,
      });
      if (seq !== requestSeq.current) return; // stale response
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setListError(extractStaffError(err));
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [page, roleFilter, search]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const handleHire = async (e: React.FormEvent) => {
    e.preventDefault();
    setHiring(true);
    setHireError('');
    try {
      const hired = await staffService.hire(form);
      setToast({
        type: 'success',
        text: `${hired.name} hired as ${hired.role_display || hired.role}. They can login with mobile OTP.`,
      });
      setIsHireOpen(false);
      setForm(EMPTY_FORM);
      setPage(0);
      await loadStaff();
    } catch (err) {
      setHireError(extractStaffError(err)); // e.g. "This mobile number already exists"
    } finally {
      setHiring(false);
    }
  };

  // PATCH /staff/hr/status/{id} -> works for every role
  const handleToggleStatus = async (row: StaffListItem) => {
    if (busyId !== null) return; // prevent repeated requests
    const next = !row.is_active;
    if (!next && !window.confirm(`Deactivate ${row.full_name}? They will no longer be able to access the app.`)) return;
    setBusyId(row.user_id);
    try {
      const res = await staffService.setStatus(row.user_id, next);
      setItems((prev) =>
        prev.map((r) => (r.user_id === row.user_id ? { ...r, is_active: res.is_active ?? next } : r)),
      );
      setToast({
        type: 'success',
        text: res.detail || `${row.full_name} ${next ? 'activated' : 'deactivated'}.`,
      });
    } catch (err) {
      // UI is only updated after success, so the previous state stays intact on failure
      setToast({ type: 'error', text: extractStaffError(err) });
    } finally {
      setBusyId(null);
    }
  };

  // GET /staff/hr/{id} -> profile modal
  const openView = async (row: StaffListItem) => {
    setViewId(row.user_id);
    setViewData(null);
    setViewError('');
    setViewLoading(true);
    try {
      setViewData(await staffService.getById(row.user_id));
    } catch (err) {
      setViewError(extractStaffError(err));
    } finally {
      setViewLoading(false);
    }
  };

  const closeView = () => {
    setViewId(null);
    setViewData(null);
    setViewError('');
  };

  // GET /staff/hr/{id} -> prefill edit form
  const openEdit = async (row: StaffListItem) => {
    setEditId(row.user_id);
    setEditOriginal(null);
    setEditForm(EMPTY_EDIT);
    setEditError('');
    setEditLoading(true);
    try {
      const d = await staffService.getById(row.user_id);
      setEditOriginal(d);
      setEditForm({
        name: d.name ?? '',
        mobile: d.mobile ?? '',
        email: d.email ?? '',
        address: d.address ?? '',
        password: '',
      });
    } catch (err) {
      setEditError(extractStaffError(err));
    } finally {
      setEditLoading(false);
    }
  };

  const closeEdit = () => {
    setEditId(null);
    setEditOriginal(null);
    setEditError('');
  };

  // PATCH /staff/hr/{id} -> send only the changed fields
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editId === null || !editOriginal || editSaving) return;

    const name = editForm.name.trim();
    const mobile = editForm.mobile.trim();
    const email = editForm.email.trim();
    const address = editForm.address.trim();

    if (name.length < 2) return setEditError('Name cannot be empty.');
    if (!/^[0-9]{10}$/.test(mobile)) return setEditError('Mobile must be exactly 10 digits.');
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return setEditError('Enter a valid email address.');
    if (editForm.password && editForm.password.length < 6) return setEditError('Password must be at least 6 characters.');

    const payload: UpdateStaffPayload = {};
    if (name !== (editOriginal.name ?? '')) payload.name = name;
    if (mobile !== (editOriginal.mobile ?? '')) payload.mobile = mobile;
    if (email && email !== (editOriginal.email ?? '')) payload.email = email;
    if (address && address !== (editOriginal.address ?? '')) payload.address = address;
    if (editForm.password) payload.password = editForm.password;

    if (Object.keys(payload).length === 0) return setEditError('No changes to save.');

    setEditSaving(true);
    setEditError('');
    try {
      const updated = await staffService.update(editId, payload);
      setItems((prev) =>
        prev.map((r) =>
          r.user_id === editId
            ? {
                ...r,
                full_name: updated.name ?? r.full_name,
                mobile: updated.mobile ?? r.mobile,
                email: updated.email ?? r.email,
                address: updated.address ?? r.address,
              }
            : r,
        ),
      );
      setToast({ type: 'success', text: `${updated.name ?? name} updated successfully.` });
      closeEdit();
      await loadStaff();
    } catch (err) {
      setEditError(extractStaffError(err)); // field-level backend errors, form data is preserved
    } finally {
      setEditSaving(false);
    }
  };

  // DELETE /staff/hr/{id} -> soft delete, row removed only after backend confirms
  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await staffService.remove(deleteTarget.user_id);
      setToast({ type: 'success', text: res.detail || `${deleteTarget.full_name} deleted.` });
      const wasLastOnPage = items.length === 1 && page > 0;
      setDeleteTarget(null);
      if (wasLastOnPage) setPage((p) => Math.max(0, p - 1));
      else await loadStaff();
    } catch (err) {
      setDeleteError(extractStaffError(err)); // row stays in the table
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 shadow-xs p-6 space-y-4 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Staff hiring &amp; master list</h2>
          <span className="text-xs text-slate-400 font-medium">
            {total} staff across all departments
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadStaff}
            disabled={loading}
            aria-label="Refresh staff list"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setHireError('');
              setIsHireOpen(true);
            }}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer active:scale-95 transition-transform"
            style={{ backgroundColor: primary }}
          >
            <UserPlus className="w-4 h-4" />
            <span>Hire staff</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, mobile, email or role"
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(0);
          }}
          className={`${inputCls} sm:w-56 font-semibold`}
        >
          <option value="">All departments</option>
          {HIRE_ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
              <th className="pb-3 pl-1">Name</th>
              <th className="pb-3">Role</th>
              <th className="pb-3">Mobile</th>
              <th className="pb-3">Email</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 pr-1 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 font-medium">
            {listError ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-rose-600 dark:text-rose-400">
                  {listError}
                </td>
              </tr>
            ) : loading && items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                  Loading staff...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400">
                  No staff found.
                </td>
              </tr>
            ) : (
              items.map((row) => {
                const toggling = busyId === row.user_id;
                return (
                  <tr
                    key={row.user_id}
                    className="hover:bg-violet-50/30 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pl-1">
                      <div className="font-bold text-slate-900 dark:text-white">{row.full_name}</div>
                      {row.address && <div className="text-[11px] text-slate-400">{row.address}</div>}
                    </td>
                    <td className="py-3">{row.role_display || row.role}</td>
                    <td className="py-3 font-mono">{row.mobile}</td>
                    <td className="py-3">{row.email || '-'}</td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          row.is_active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        }`}
                      >
                        {row.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 pr-1 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openView(row)}
                          aria-label={`View ${row.full_name}`}
                          title="View profile"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          aria-label={`Edit ${row.full_name}`}
                          title="Edit"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleToggleStatus(row)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                            row.is_active
                              ? 'border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40'
                              : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/40'
                          }`}
                        >
                          {toggling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Power className="w-3.5 h-3.5" />}
                          {row.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteTarget(row);
                          }}
                          aria-label={`Delete ${row.full_name}`}
                          title="Delete"
                          className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Page {page + 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 0 || loading}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Hire modal */}
      {isHireOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111726] rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Hire new staff</h3>
                <p className="text-[11px] text-slate-400">
                  Account is created and the staff member logs in with mobile OTP.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsHireOpen(false)}
                aria-label="Close"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleHire} className="space-y-3.5 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Role / department</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as HireRole })}
                  className={`${inputCls} font-semibold`}
                >
                  {HIRE_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Full name</label>
                <input
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Mobile (10 digits)</label>
                <input
                  required
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Email</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Address</label>
                <input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={inputCls}
                />
              </div>

              {hireError && (
                <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-3.5 py-2.5 font-medium">
                  {hireError}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsHireOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={hiring}
                  className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-transform disabled:opacity-60 flex items-center gap-2"
                  style={{ backgroundColor: primary }}
                >
                  {hiring && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Hire
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View profile modal */}
      {viewId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111726] rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Staff profile</h3>
              <button type="button" onClick={closeView} aria-label="Close" className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {viewLoading ? (
              <div className="py-6 text-center text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Loading...
              </div>
            ) : viewError ? (
              <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-3.5 py-2.5 text-xs font-medium">
                {viewError}
              </div>
            ) : viewData ? (
              <dl className="grid grid-cols-3 gap-y-3 text-xs">
                {[
                  ['Staff ID', viewData.user_id],
                  ['Name', viewData.name],
                  ['Username', viewData.username],
                  ['Role', viewData.role_display || viewData.role],
                  ['Mobile', viewData.mobile],
                  ['Email', viewData.email],
                  ['Address', viewData.address],
                  ['Created', viewData.created_at ? new Date(viewData.created_at).toLocaleString() : null],
                  ['Updated', viewData.updated_at ? new Date(viewData.updated_at).toLocaleString() : null],
                ].map(([label, value]) => (
                  <React.Fragment key={String(label)}>
                    <dt className="text-slate-400 font-semibold">{label}</dt>
                    <dd className="col-span-2 text-slate-900 dark:text-white font-medium break-words">{value || '-'}</dd>
                  </React.Fragment>
                ))}
                <dt className="text-slate-400 font-semibold">Status</dt>
                <dd className="col-span-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      viewData.is_active
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    }`}
                  >
                    {viewData.is_active ? 'Active' : 'Inactive'}
                  </span>
                </dd>
              </dl>
            ) : null}
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111726] rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Edit staff</h3>
              <button type="button" onClick={closeEdit} aria-label="Close" className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {editLoading ? (
              <div className="py-6 text-center text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Loading...
              </div>
            ) : (
              <form onSubmit={handleEditSubmit} className="space-y-3.5 text-xs">
                {editOriginal && (
                  <>
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">Full name</label>
                      <input required minLength={2} value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputCls} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">Mobile (10 digits)</label>
                      <input
                        required
                        inputMode="numeric"
                        pattern="[0-9]{10}"
                        maxLength={10}
                        value={editForm.mobile}
                        onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value.replace(/\D/g, '') })}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">Email</label>
                      <input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className={inputCls} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">Address</label>
                      <input value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className={inputCls} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">New password (optional)</label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        placeholder="Leave blank to keep current password"
                        value={editForm.password}
                        onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                  </>
                )}
                {editError && (
                  <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-3.5 py-2.5 font-medium">
                    {editError}
                  </div>
                )}
                <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button type="button" onClick={closeEdit} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    Cancel
                  </button>
                  {editOriginal && (
                    <button
                      type="submit"
                      disabled={editSaving}
                      className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-transform disabled:opacity-60 flex items-center gap-2"
                      style={{ backgroundColor: primary }}
                    >
                      {editSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Save changes
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111726] rounded-3xl max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Delete staff?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold">{deleteTarget.full_name}</span> will be removed from the active staff list. This cannot be undone from this screen.
            </p>
            {deleteError && (
              <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-3.5 py-2.5 text-xs font-medium">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer active:scale-95 transition-transform disabled:opacity-60 flex items-center gap-2"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
