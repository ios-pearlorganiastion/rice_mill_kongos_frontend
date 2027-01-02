'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Power,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import {
  ACCOUNT_REGEX,
  HIRE_ROLES,
  IFSC_REGEX,
  extractStaffError,
  staffService,
  type HireRole,
  type StaffDetail,
  type StaffListItem,
  type UpdateStaffPayload,
} from '../../../services/staffService';
import { hrMasterService, type Department, type Designation, type HrRole } from '../../../services/hrMasterService';
import {
  ConfirmDialog,
  DocThumb,
  ErrorBanner,
  Field,
  ImagePicker,
  Modal,
  SectionTitle,
  StatusPill,
  ToastBar,
  cardCls,
  ghostBtnCls,
  iconBtnCls,
  inputCls,
  useToast,
} from './HrUi';

const PAGE_SIZE = 20;

type FormState = {
  role: HireRole;
  name: string;
  mobile: string;
  email: string;
  address: string;
  password: string;
  department_id: number | '';
  designation_id: number | '';
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  profile_pic: string;
  aadhar_image: string;
  pan_card_image: string;
};

const EMPTY_FORM: FormState = {
  role: 'supervisor',
  name: '',
  mobile: '',
  email: '',
  address: '',
  password: '',
  department_id: '',
  designation_id: '',
  bank_name: '',
  account_number: '',
  ifsc_code: '',
  profile_pic: '',
  aadhar_image: '',
  pan_card_image: '',
};

function Avatar({ name, url, size = 'sm' }: { name: string; url?: string | null; size?: 'sm' | 'lg' }) {
  const dim = size === 'lg' ? 'w-14 h-14 text-lg' : 'w-8 h-8 text-[11px]';
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} className={`${dim} rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700`} />;
  }
  return (
    <div className={`${dim} rounded-full shrink-0 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 font-bold flex items-center justify-center`}>
      {(name || '?').trim().charAt(0).toUpperCase()}
    </div>
  );
}

/** Department -> Designation cascading dropdowns (designations load per selected department). */
function DeptDesgSelect({
  departments,
  deptId,
  desgId,
  onChange,
}: {
  departments: Department[];
  deptId: number | '';
  desgId: number | '';
  onChange: (dept: number | '', desg: number | '') => void;
}) {
  const [options, setOptions] = useState<Designation[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (deptId === '') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOptions([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    hrMasterService
      .listDesignations({ departmentId: Number(deptId), activeOnly: true })
      .then((d) => !cancelled && setOptions(d))
      .catch(() => !cancelled && setOptions([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [deptId]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Field label="Department">
        <select
          value={deptId}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : '', '')}
          className={inputCls}
        >
          <option value="">Select department</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Designation">
        <select
          value={desgId}
          disabled={deptId === '' || loading}
          onChange={(e) => onChange(deptId, e.target.value ? Number(e.target.value) : '')}
          className={inputCls}
        >
          <option value="">
            {deptId === '' ? 'Select department first' : loading ? 'Loading...' : options.length ? 'Select designation' : 'No designations'}
          </option>
          {options.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
      </Field>
    </div>
  );
}

export default function HrStaffManagement({ rolesRefreshKey = 0 }: { rolesRefreshKey?: number }) {
  const { accent } = useTheme();
  const primary = accent?.primary || '#0d9488';
  const { toast, setToast } = useToast();

  const [items, setItems] = useState<StaffListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [roleFilter, setRoleFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState<number | ''>('');
  const [desgFilter, setDesgFilter] = useState<number | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [roles, setRoles] = useState<HrRole[]>([]);

  const [formMode, setFormMode] = useState<'hire' | 'edit' | null>(null);
  const [editId, setEditId] = useState<number | null>(null);

  const [viewId, setViewId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deactivateTarget, setDeactivateTarget] = useState<StaffListItem | null>(null);
  const [deactivateError, setDeactivateError] = useState('');

  const requestSeq = useRef(0);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  // Active departments & roles feed the filters and hire/edit forms (auto-seeded by backend)
  const loadDepartments = useCallback(async () => {
    try {
      setDepartments(await hrMasterService.listDepartments(true));
    } catch {
      setDepartments([]);
    }
  }, []);

  const loadRoles = useCallback(async () => {
    try {
      // GET /staff/hr/roles auto-seeds the 11 built-in roles (including supervisor)
      setRoles(await hrMasterService.listRoles());
    } catch {
      setRoles([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadRoles();
  }, [loadRoles, rolesRefreshKey]);

  // Designation filter options follow the selected department filter
  const [filterDesgs, setFilterDesgs] = useState<Designation[]>([]);
  useEffect(() => {
    if (deptFilter === '') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFilterDesgs([]);
      return;
    }
    let cancelled = false;
    hrMasterService
      .listDesignations({ departmentId: Number(deptFilter), activeOnly: true })
      .then((d) => !cancelled && setFilterDesgs(d))
      .catch(() => !cancelled && setFilterDesgs([]));
    return () => {
      cancelled = true;
    };
  }, [deptFilter]);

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
        department_id: deptFilter === '' ? undefined : deptFilter,
        designation_id: desgFilter === '' ? undefined : desgFilter,
      });
      if (seq !== requestSeq.current) return;
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setListError(extractStaffError(err));
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [page, roleFilter, search, deptFilter, desgFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadStaff();
  }, [loadStaff]);

  const applyStatus = async (row: StaffListItem, next: boolean) => {
    setBusyId(row.user_id);
    setDeactivateError('');
    try {
      const res = await staffService.setStatus(row.user_id, next);
      setItems((prev) => prev.map((r) => (r.user_id === row.user_id ? { ...r, is_active: res.is_active ?? next } : r)));
      setToast({ type: 'success', text: res.detail || `${row.full_name} ${next ? 'activated' : 'deactivated'}.` });
      setDeactivateTarget(null);
    } catch (err) {
      const msg = extractStaffError(err);
      setToast({ type: 'error', text: msg });
      setDeactivateError(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (row: StaffListItem) => {
    if (busyId !== null) return;
    const next = !row.is_active;
    if (!next) {
      setDeactivateError('');
      setDeactivateTarget(row);
      return;
    }
    await applyStatus(row, next);
  };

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
      setDeleteError(extractStaffError(err));
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = !!(roleFilter || deptFilter !== '' || desgFilter !== '' || searchInput);
  const hireRoleOptions = React.useMemo(() => {
    const dynamic = roles
      .filter((r) => r.name !== 'owner' && r.name !== 'admin')
      .map((r) => ({ value: r.name, label: r.display_name || r.name }));
    return dynamic.length > 0 ? dynamic : HIRE_ROLES;
  }, [roles]);

  return (
    <div className={`${cardCls} p-6 space-y-4 transition-colors`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Staff hiring &amp; master list</h2>
          <span className="text-xs text-slate-400 font-medium">{total} staff members</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadStaff} disabled={loading} aria-label="Refresh staff list" className={`${iconBtnCls} p-2 rounded-xl`}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditId(null);
              setFormMode('hire');
              void loadRoles();
            }}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer active:scale-95 transition-transform"
            style={{ backgroundColor: primary }}
          >
            <UserPlus className="w-4 h-4" />
            <span>Hire staff</span>
          </button>
        </div>
      </div>

      <ToastBar toast={toast} />

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative lg:col-span-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, mobile, email"
            className={`${inputCls} pl-9`}
          />
        </div>
        <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(0); }} className={`${inputCls} font-semibold`}>
          <option value="">All roles</option>
          {hireRoleOptions.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value ? Number(e.target.value) : '');
            setDesgFilter('');
            setPage(0);
          }}
          className={`${inputCls} font-semibold`}
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select
          value={desgFilter}
          disabled={deptFilter === ''}
          onChange={(e) => { setDesgFilter(e.target.value ? Number(e.target.value) : ''); setPage(0); }}
          className={`${inputCls} font-semibold`}
        >
          <option value="">{deptFilter === '' ? 'All designations' : 'All in department'}</option>
          {filterDesgs.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
      </div>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setSearchInput('');
            setRoleFilter('');
            setDeptFilter('');
            setDesgFilter('');
            setPage(0);
          }}
          className="text-[11px] font-semibold text-teal-600 hover:underline cursor-pointer"
        >
          Clear filters
        </button>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
              <th className="pb-3 pl-1">Staff</th>
              <th className="pb-3">Role</th>
              <th className="pb-3">Department / Designation</th>
              <th className="pb-3">Mobile</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 pr-1 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 font-medium">
            {listError ? (
              <tr><td colSpan={6} className="py-6 text-center text-rose-600 dark:text-rose-400">{listError}</td></tr>
            ) : loading && items.length === 0 ? (
              <tr><td colSpan={6} className="py-6 text-center text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading staff...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="py-6 text-center text-slate-400">No staff found.</td></tr>
            ) : (
              items.map((row) => {
                const toggling = busyId === row.user_id;
                return (
                  <tr key={row.user_id} className="hover:bg-violet-50/30 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 pl-1">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={row.full_name} url={row.profile_pic_url} />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white">{row.full_name}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[180px]">{row.email || row.address || '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">{row.role_display || row.role}</td>
                    <td className="py-3">
                      {row.department_name || row.designation_name ? (
                        <>
                          <div className="text-slate-900 dark:text-white">{row.department_name || '—'}</div>
                          <div className="text-[11px] text-slate-400">{row.designation_name || 'No designation'}</div>
                        </>
                      ) : (
                        <span className="text-slate-400">Not assigned</span>
                      )}
                    </td>
                    <td className="py-3 font-mono">{row.mobile}</td>
                    <td className="py-3"><StatusPill active={row.is_active} /></td>
                    <td className="py-3 pr-1 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => setViewId(row.user_id)} aria-label={`View ${row.full_name}`} title="View profile" className={iconBtnCls}>
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditId(row.user_id);
                            setFormMode('edit');
                          }}
                          aria-label={`Edit ${row.full_name}`}
                          title="Edit"
                          className={iconBtnCls}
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

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Page {page + 1} of {totalPages}</span>
          <div className="flex gap-2">
            <button type="button" disabled={page === 0 || loading} onClick={() => setPage((p) => Math.max(0, p - 1))} className={`${ghostBtnCls} !px-3 !py-1.5`}>Previous</button>
            <button type="button" disabled={page + 1 >= totalPages || loading} onClick={() => setPage((p) => p + 1)} className={`${ghostBtnCls} !px-3 !py-1.5`}>Next</button>
          </div>
        </div>
      )}

      {formMode && (
        <StaffFormModal
          mode={formMode}
          staffId={editId}
          departments={departments}
          roleOptions={hireRoleOptions}
          primary={primary}
          onClose={() => setFormMode(null)}
          onSaved={async (msg) => {
            setFormMode(null);
            setToast({ type: 'success', text: msg });
            if (formMode === 'hire') setPage(0);
            await loadStaff();
          }}
        />
      )}

      {viewId !== null && <StaffViewModal id={viewId} onClose={() => setViewId(null)} />}

      {deactivateTarget && (
        <ConfirmDialog
          title="Deactivate staff?"
          message={<><span className="font-bold">{deactivateTarget.full_name}</span> will no longer be able to access the app until reactivated.</>}
          confirmText="Deactivate"
          busy={busyId === deactivateTarget.user_id}
          error={deactivateError}
          onCancel={() => setDeactivateTarget(null)}
          onConfirm={() => void applyStatus(deactivateTarget, false)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete staff?"
          message={<><span className="font-bold">{deleteTarget.full_name}</span> will be removed from the active staff list. This cannot be undone from this screen.</>}
          confirmText="Delete"
          busy={deleting}
          error={deleteError}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

/* ----------------------------- View profile ----------------------------- */

function StaffViewModal({ id, onClose }: { id: number; onClose: () => void }) {
  const [data, setData] = useState<StaffDetail | null>(null);
  const [error, setError] = useState('');
  const [showAcct, setShowAcct] = useState(false);

  useEffect(() => {
    let cancelled = false;
    staffService
      .getById(id)
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(extractStaffError(err)));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const acct = data?.account_number || '';
  const maskedAcct = acct ? `${'•'.repeat(Math.max(0, acct.length - 4))}${acct.slice(-4)}` : '';

  return (
    <Modal title="Staff profile" onClose={onClose} size="lg">
      {error ? (
        <ErrorBanner text={error} />
      ) : !data ? (
        <div className="py-8 text-center text-xs text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading...</div>
      ) : (
        <div className="space-y-5 text-xs">
          <div className="flex items-center gap-3">
            <Avatar name={data.name} url={data.profile_pic_url} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white">{data.name}</div>
              <div className="text-slate-400">{data.role_display || data.role} · ID {data.user_id}</div>
            </div>
            <StatusPill active={data.is_active} />
          </div>

          <div>
            <SectionTitle>Work</SectionTitle>
            <dl className="grid grid-cols-3 gap-y-2.5 pt-3">
              <Row label="Department" value={data.department_name} />
              <Row label="Designation" value={data.designation_name} />
              <Row label="Mobile" value={data.mobile} />
              <Row label="Email" value={data.email} />
              <Row label="Address" value={data.address} />
            </dl>
          </div>

          <div>
            <SectionTitle>Bank details</SectionTitle>
            <dl className="grid grid-cols-3 gap-y-2.5 pt-3">
              <Row label="Bank" value={data.bank_name} />
              <dt className="text-slate-400 font-semibold">Account no.</dt>
              <dd className="col-span-2 flex items-center gap-2 font-mono text-slate-900 dark:text-white">
                {acct ? (showAcct ? acct : maskedAcct) : '-'}
                {acct && (
                  <button type="button" onClick={() => setShowAcct((v) => !v)} aria-label={showAcct ? 'Hide account number' : 'Show account number'} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    {showAcct ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                )}
              </dd>
              <Row label="IFSC" value={data.ifsc_code} mono />
            </dl>
          </div>

          <div>
            <SectionTitle>KYC documents</SectionTitle>
            <div className="grid grid-cols-3 gap-3 pt-3">
              <DocThumb label="Profile photo" url={data.profile_pic_url} />
              <DocThumb label="Aadhar" url={data.aadhar_image_url} />
              <DocThumb label="PAN card" url={data.pan_card_image_url} />
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Row({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return (
    <>
      <dt className="text-slate-400 font-semibold">{label}</dt>
      <dd className={`col-span-2 text-slate-900 dark:text-white font-medium break-words ${mono ? 'font-mono' : ''}`}>{value || '-'}</dd>
    </>
  );
}

/* ----------------------------- Hire / Edit form ----------------------------- */

function StaffFormModal({
  mode,
  staffId,
  departments,
  roleOptions,
  primary,
  onClose,
  onSaved,
}: {
  mode: 'hire' | 'edit';
  staffId: number | null;
  departments: Department[];
  roleOptions: { value: HireRole; label: string }[];
  primary: string;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState<FormState>(() => ({
    ...EMPTY_FORM,
    role: roleOptions.find((r) => r.value === 'supervisor')?.value || roleOptions[0]?.value || 'supervisor',
  }));
  const [original, setOriginal] = useState<StaffDetail | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!isEdit || staffId === null) return;
    let cancelled = false;
    staffService
      .getById(staffId)
      .then((d) => {
        if (cancelled) return;
        setOriginal(d);
        setForm({
          ...EMPTY_FORM,
          name: d.name ?? '',
          mobile: d.mobile ?? '',
          email: d.email ?? '',
          address: d.address ?? '',
          department_id: d.department_id ?? '',
          designation_id: d.designation_id ?? '',
          bank_name: d.bank_name ?? '',
          account_number: d.account_number ?? '',
          ifsc_code: d.ifsc_code ?? '',
        });
      })
      .catch((err) => !cancelled && setError(extractStaffError(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isEdit, staffId]);

  const validate = (): string | null => {
    const name = form.name.trim();
    const mobile = form.mobile.trim();
    const email = form.email.trim();
    if (name.length < 2) return 'Name must be at least 2 characters.';
    if (!/^[0-9]{10}$/.test(mobile)) return 'Mobile must be exactly 10 digits.';
    if (!isEdit && !email) return 'Email is required.';
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return 'Enter a valid email address.';
    if (!isEdit && !form.address.trim()) return 'Address is required.';
    if (form.password && form.password.length < 6) return 'Password must be at least 6 characters.';
    if (form.designation_id !== '' && form.department_id === '') return 'Select a department for the designation.';

    const anyBank = form.bank_name.trim() || form.account_number.trim() || form.ifsc_code.trim();
    if (anyBank) {
      if (!form.bank_name.trim() || !form.account_number.trim() || !form.ifsc_code.trim())
        return 'Fill bank name, account number and IFSC together.';
      const acctChanged = !original || form.account_number.trim() !== (original.account_number ?? '');
      if (acctChanged && !ACCOUNT_REGEX.test(form.account_number.trim()))
        return 'Account number must be 6–30 letters/digits.';
      const ifscChanged = !original || form.ifsc_code.trim() !== (original.ifsc_code ?? '');
      if (ifscChanged && !IFSC_REGEX.test(form.ifsc_code.trim().toUpperCase()))
        return 'IFSC must look like SBIN0001234 (4 letters, 0, then 6 letters/digits).';
    }
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const problem = validate();
    if (problem) return setError(problem);

    const num = (v: number | '') => (v === '' ? null : v);
    setSaving(true);
    setError('');
    try {
      if (!isEdit) {
        const hired = await staffService.hire({
          role: form.role,
          name: form.name,
          mobile: form.mobile,
          address: form.address,
          email: form.email,
          password: form.password || undefined,
          profile_pic: form.profile_pic,
          aadhar_image: form.aadhar_image,
          pan_card_image: form.pan_card_image,
          bank_name: form.bank_name.trim(),
          account_number: form.account_number.trim(),
          ifsc_code: form.ifsc_code.trim().toUpperCase(),
          department_id: num(form.department_id),
          designation_id: num(form.designation_id),
        });
        onSaved(`${hired.name} hired as ${hired.role_display || hired.role}.`);
        return;
      }

      if (!original || staffId === null) return;
      const p: UpdateStaffPayload = {};
      const text = (k: 'name' | 'mobile' | 'email' | 'address' | 'bank_name' | 'account_number', v: string) => {
        if (v !== (original[k] ?? '')) p[k] = v;
      };
      text('name', form.name.trim());
      text('mobile', form.mobile.trim());
      if (form.email.trim()) text('email', form.email.trim());
      if (form.address.trim()) text('address', form.address.trim());
      if (form.bank_name.trim()) text('bank_name', form.bank_name.trim());
      if (form.account_number.trim()) text('account_number', form.account_number.trim());
      const ifsc = form.ifsc_code.trim().toUpperCase();
      if (ifsc && ifsc !== (original.ifsc_code ?? '')) p.ifsc_code = ifsc;
      if (form.password) p.password = form.password;
      if (form.profile_pic) p.profile_pic = form.profile_pic;
      if (form.aadhar_image) p.aadhar_image = form.aadhar_image;
      if (form.pan_card_image) p.pan_card_image = form.pan_card_image;

      const mappingChanged =
        num(form.department_id) !== (original.department_id ?? null) ||
        num(form.designation_id) !== (original.designation_id ?? null);

      const onlyMapping = Object.keys(p).length === 0;
      if (onlyMapping && !mappingChanged) return setError('No changes to save.');

      if (onlyMapping) {
        // Quick-assign endpoint when only department / designation changed
        await staffService.updateMapping(staffId, {
          department_id: num(form.department_id),
          designation_id: num(form.designation_id),
        });
      } else {
        if (mappingChanged) {
          p.department_id = num(form.department_id);
          p.designation_id = num(form.designation_id);
        }
        await staffService.update(staffId, p);
      }
      onSaved(`${form.name.trim()} updated successfully.`);
    } catch (err) {
      setError(extractStaffError(err)); // form data is preserved
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit staff' : 'Hire new staff'}
      subtitle={isEdit ? 'Only changed fields are sent. Replacing an image removes the old one.' : 'Fill in basic details, optional bank details, and KYC documents.'}
      onClose={onClose}
      size="lg"
    >
      {loading ? (
        <div className="py-8 text-center text-xs text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading...</div>
      ) : isEdit && !original ? (
        <ErrorBanner text={error || 'Could not load staff details.'} />
      ) : (
        <form onSubmit={submit} className="space-y-4 text-xs">
          <SectionTitle>Basic details</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isEdit && (
              <Field label="Role *">
                <select value={form.role} onChange={(e) => set('role', e.target.value as HireRole)} className={`${inputCls} font-semibold`}>
                  {roleOptions.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Full name *">
              <input required minLength={2} value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Mobile (10 digits) *">
              <input
                required
                inputMode="numeric"
                pattern="[0-9]{10}"
                maxLength={10}
                value={form.mobile}
                onChange={(e) => set('mobile', e.target.value.replace(/\D/g, ''))}
                className={`${inputCls} font-mono`}
              />
            </Field>
            <Field label={`Email${isEdit ? '' : ' *'}`}>
              <input required={!isEdit} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={`Address${isEdit ? '' : ' *'}`}>
                <input required={!isEdit} value={form.address} onChange={(e) => set('address', e.target.value)} className={inputCls} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label={isEdit ? 'New password (optional)' : 'Password (optional)'} hint={isEdit ? 'Leave blank to keep the current password.' : 'Leave blank if not setting an initial password now.'}>
                <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} className={inputCls} />
              </Field>
            </div>
          </div>

          <SectionTitle>Department &amp; designation</SectionTitle>
          <DeptDesgSelect
            departments={departments}
            deptId={form.department_id}
            desgId={form.designation_id}
            onChange={(d, g) => setForm((f) => ({ ...f, department_id: d, designation_id: g }))}
          />

          <SectionTitle>Bank details</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Bank name">
              <input value={form.bank_name} onChange={(e) => set('bank_name', e.target.value)} placeholder="State Bank of India" className={inputCls} />
            </Field>
            <Field label="Account number">
              <input
                value={form.account_number}
                maxLength={30}
                onChange={(e) => set('account_number', e.target.value.replace(/[^A-Za-z0-9•]/g, ''))}
                className={`${inputCls} font-mono`}
              />
            </Field>
            <Field label="IFSC code">
              <input
                value={form.ifsc_code}
                maxLength={11}
                onChange={(e) => set('ifsc_code', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="SBIN0001234"
                className={`${inputCls} font-mono`}
              />
            </Field>
          </div>

          <SectionTitle>KYC documents</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ImagePicker label="Profile photo" existingUrl={original?.profile_pic_url} value={form.profile_pic} onChange={(v) => set('profile_pic', v)} onError={setError} />
            <ImagePicker label="Aadhar card" existingUrl={original?.aadhar_image_url} value={form.aadhar_image} onChange={(v) => set('aadhar_image', v)} onError={setError} />
            <ImagePicker label="PAN card" existingUrl={original?.pan_card_image_url} value={form.pan_card_image} onChange={(v) => set('pan_card_image', v)} onError={setError} />
          </div>

          <ErrorBanner text={error} />

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className={ghostBtnCls}>Cancel</button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-transform disabled:opacity-60 flex items-center gap-2"
              style={{ backgroundColor: primary }}
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isEdit ? 'Save changes' : 'Hire'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
