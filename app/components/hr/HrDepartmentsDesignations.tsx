'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Briefcase, Loader2, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { extractStaffError } from '../../../services/staffService';
import {
  hrMasterService,
  type Department,
  type Designation,
} from '../../../services/hrMasterService';
import {
  ConfirmDialog,
  ErrorBanner,
  Field,
  Modal,
  StatusPill,
  ToastBar,
  cardCls,
  ghostBtnCls,
  iconBtnCls,
  inputCls,
  useToast,
} from './HrUi';

type Editing =
  | { kind: 'department'; item: Department | null }
  | { kind: 'designation'; item: Designation | null }
  | null;

type Removing = { kind: 'department'; item: Department } | { kind: 'designation'; item: Designation } | null;

export default function HrDepartmentsDesignations() {
  const { accent } = useTheme();
  const primary = accent?.primary || '#0d9488';
  const { toast, setToast } = useToast();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [selectedDept, setSelectedDept] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Editing>(null);
  const [removing, setRemoving] = useState<Removing>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // GET /staff/hr/departments auto-seeds the 8 defaults on first call
      const [d, g] = await Promise.all([hrMasterService.listDepartments(), hrMasterService.listDesignations()]);
      setDepartments(d);
      setDesignations(g);
    } catch (err) {
      setError(extractStaffError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const countByDept = useMemo(() => {
    const m = new Map<number, number>();
    designations.forEach((g) => g.department_id && m.set(g.department_id, (m.get(g.department_id) ?? 0) + 1));
    return m;
  }, [designations]);

  const visibleDesignations = selectedDept ? designations.filter((g) => g.department_id === selectedDept) : designations;
  const deptName = (id?: number | null) => departments.find((d) => d.id === id)?.name ?? '—';
  const selectedDeptObj = departments.find((d) => d.id === selectedDept) || null;

  const confirmRemove = async () => {
    if (!removing || removeBusy) return;
    setRemoveBusy(true);
    setRemoveError('');
    try {
      if (removing.kind === 'department') {
        await hrMasterService.deleteDepartment(removing.item.id);
        if (selectedDept === removing.item.id) setSelectedDept(null);
      } else {
        await hrMasterService.deleteDesignation(removing.item.id);
      }
      setToast({ type: 'success', text: `"${removing.item.name}" deleted.` });
      setRemoving(null);
      await load();
    } catch (err) {
      setRemoveError(extractStaffError(err));
    } finally {
      setRemoveBusy(false);
    }
  };

  const toggleActive = async (kind: 'department' | 'designation', item: Department | Designation) => {
    try {
      if (kind === 'department') await hrMasterService.updateDepartment(item.id, { is_active: !item.is_active });
      else await hrMasterService.updateDesignation(item.id, { is_active: !item.is_active });
      setToast({ type: 'success', text: `"${item.name}" ${item.is_active ? 'deactivated' : 'activated'}.` });
      await load();
    } catch (err) {
      setToast({ type: 'error', text: extractStaffError(err) });
    }
  };

  return (
    <div className={`${cardCls} p-6 space-y-4`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Departments &amp; designations</h2>
          <span className="text-xs text-slate-400 font-medium">
            {departments.length} departments · {designations.length} designations
          </span>
        </div>
        <button type="button" onClick={load} disabled={loading} aria-label="Refresh" className={`${iconBtnCls} self-start sm:self-auto p-2 rounded-xl`}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <ToastBar toast={toast} />
      <ErrorBanner text={error} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Departments */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-slate-400" /> Departments
            </h3>
            <button
              type="button"
              onClick={() => setEditing({ kind: 'department', item: null })}
              className="px-3 py-1.5 rounded-lg text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
              style={{ backgroundColor: primary }}
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
            {loading && departments.length === 0 ? (
              <li className="py-6 text-center text-xs text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading...</li>
            ) : departments.length === 0 ? (
              <li className="py-6 text-center text-xs text-slate-400">No departments yet.</li>
            ) : (
              departments.map((d) => {
                const on = selectedDept === d.id;
                return (
                  <li key={d.id} className={`flex items-center gap-2 px-3 py-2.5 transition-colors ${on ? 'bg-teal-50/60 dark:bg-teal-950/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}>
                    <button type="button" onClick={() => setSelectedDept(on ? null : d.id)} className="flex-1 min-w-0 text-left cursor-pointer">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{d.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {d.code ? <span className="font-mono">{d.code} · </span> : null}
                        {countByDept.get(d.id) ?? 0} designation(s)
                      </div>
                    </button>
                    <button type="button" onClick={() => toggleActive('department', d)} title="Click to toggle" className="cursor-pointer">
                      <StatusPill active={d.is_active} />
                    </button>
                    <button type="button" aria-label={`Edit ${d.name}`} onClick={() => setEditing({ kind: 'department', item: d })} className={iconBtnCls}>
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${d.name}`}
                      onClick={() => { setRemoveError(''); setRemoving({ kind: 'department', item: d }); }}
                      className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        {/* Designations */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 min-w-0">
              <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">Designations{selectedDeptObj ? ` · ${selectedDeptObj.name}` : ' · all'}</span>
            </h3>
            <button
              type="button"
              disabled={departments.length === 0}
              onClick={() => setEditing({ kind: 'designation', item: null })}
              className="px-3 py-1.5 rounded-lg text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-50"
              style={{ backgroundColor: primary }}
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800 overflow-hidden">
            {visibleDesignations.length === 0 ? (
              <li className="py-6 text-center text-xs text-slate-400">
                {selectedDeptObj ? 'No designations in this department.' : 'No designations yet.'}
              </li>
            ) : (
              visibleDesignations.map((g) => (
                <li key={g.id} className="flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{g.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{g.department_name || deptName(g.department_id)}</div>
                  </div>
                  <button type="button" onClick={() => toggleActive('designation', g)} title="Click to toggle" className="cursor-pointer">
                    <StatusPill active={g.is_active} />
                  </button>
                  <button type="button" aria-label={`Edit ${g.name}`} onClick={() => setEditing({ kind: 'designation', item: g })} className={iconBtnCls}>
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${g.name}`}
                    onClick={() => { setRemoveError(''); setRemoving({ kind: 'designation', item: g }); }}
                    className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      {editing && (
        <MasterFormModal
          editing={editing}
          departments={departments}
          defaultDeptId={selectedDept}
          primary={primary}
          onClose={() => setEditing(null)}
          onSaved={async (msg) => {
            setEditing(null);
            setToast({ type: 'success', text: msg });
            await load();
          }}
        />
      )}

      {removing && (
        <ConfirmDialog
          title={`Delete ${removing.kind}?`}
          message={
            <>
              <span className="font-bold">{removing.item.name}</span> will be soft-deleted
              {removing.kind === 'department' ? ' along with its availability in dropdowns' : ''}. Existing staff keep their history.
            </>
          }
          confirmText="Delete"
          busy={removeBusy}
          error={removeError}
          onCancel={() => setRemoving(null)}
          onConfirm={confirmRemove}
        />
      )}
    </div>
  );
}

/* ---------------- create / edit form (department or designation) ---------------- */

function MasterFormModal({
  editing,
  departments,
  defaultDeptId,
  primary,
  onClose,
  onSaved,
}: {
  editing: NonNullable<Editing>;
  departments: Department[];
  defaultDeptId: number | null;
  primary: string;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const isDept = editing.kind === 'department';
  const item = editing.item;
  const [name, setName] = useState(item?.name ?? '');
  const [code, setCode] = useState(item?.code ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [deptId, setDeptId] = useState<number | ''>(
    editing.kind === 'designation' ? editing.item?.department_id ?? defaultDeptId ?? '' : '',
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError('Name must be at least 2 characters.');
    if (!isDept && deptId === '') return setError('Please select a department.');
    if (code && !/^[A-Za-z0-9_]+$/.test(code)) return setError('Code can only contain letters, numbers and underscores.');
    setSaving(true);
    setError('');
    try {
      const base = {
        name: name.trim(),
        description: description.trim() || undefined,
        ...(code.trim() ? { code: code.trim().toUpperCase() } : {}),
      };
      if (editing.kind === 'department') {
        if (item) await hrMasterService.updateDepartment(item.id, { ...base, is_active: isActive });
        else await hrMasterService.createDepartment(base);
      } else {
        const payload = { ...base, department_id: Number(deptId) };
        if (item) await hrMasterService.updateDesignation(item.id, { ...payload, is_active: isActive });
        else await hrMasterService.createDesignation(payload);
      }
      onSaved(`${isDept ? 'Department' : 'Designation'} "${name.trim()}" ${item ? 'updated' : 'created'}.`);
    } catch (err) {
      setError(extractStaffError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`${item ? 'Edit' : 'New'} ${isDept ? 'department' : 'designation'}`}
      subtitle={isDept ? 'Shown in the hire / edit staff dropdowns' : 'Linked to one department'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5">
        {!isDept && (
          <Field label="Department *">
            <select value={deptId} onChange={(e) => setDeptId(e.target.value ? Number(e.target.value) : '')} className={inputCls}>
              <option value="">Select department</option>
              {departments.filter((d) => d.is_active || d.id === deptId).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Name *">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={isDept ? 'Lab & Moisture' : 'Senior Lab Analyst'} className={inputCls} />
        </Field>
        <Field label="Code" hint="Optional. Letters, numbers, underscores — auto-uppercased.">
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))} placeholder={isDept ? 'DEPT_LAB' : 'DESG_SR_LAB'} className={`${inputCls} font-mono`} />
        </Field>
        <Field label="Description">
          <input value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
        </Field>
        {item && (
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Active
          </label>
        )}
        <ErrorBanner text={error} />
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className={ghostBtnCls}>Cancel</button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer active:scale-95 transition-transform disabled:opacity-60 flex items-center gap-2"
            style={{ backgroundColor: primary }}
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {item ? 'Save changes' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
