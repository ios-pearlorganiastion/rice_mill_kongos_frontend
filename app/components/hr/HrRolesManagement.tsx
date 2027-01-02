'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Lock, Pencil, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { extractStaffError } from '../../../services/staffService';
import { hrMasterService, type HrRole } from '../../../services/hrMasterService';
import {
  ConfirmDialog,
  ErrorBanner,
  Field,
  Modal,
  ToastBar,
  cardCls,
  ghostBtnCls,
  iconBtnCls,
  inputCls,
  useToast,
} from './HrUi';

export default function HrRolesManagement({ onRolesChanged }: { onRolesChanged?: () => void }) {
  const { accent } = useTheme();
  const primary = accent?.primary || '#0d9488';
  const { toast, setToast } = useToast();

  const [roles, setRoles] = useState<HrRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState<HrRole | null | 'new'>(null);
  const [removing, setRemoving] = useState<HrRole | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRoles(await hrMasterService.listRoles());
    } catch (err) {
      setError(extractStaffError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const customCount = roles.filter((r) => !r.is_system).length;

  const confirmRemove = async () => {
    if (!removing || removeBusy) return;
    setRemoveBusy(true);
    setRemoveError('');
    try {
      await hrMasterService.deleteRole(removing.id);
      setToast({ type: 'success', text: `Role "${removing.display_name || removing.name}" deleted.` });
      setRemoving(null);
      await load();
      onRolesChanged?.();
    } catch (err) {
      setRemoveError(extractStaffError(err));
    } finally {
      setRemoveBusy(false);
    }
  };

  return (
    <div className={`${cardCls} p-6 space-y-4`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Roles &amp; custom roles
          </h2>
          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            {roles.length} active role(s) · {customCount} custom (11 built-in roles auto-seeded)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Refresh roles"
            className={`${iconBtnCls} p-2 rounded-xl`}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="px-3.5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-transform"
            style={{ backgroundColor: primary }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add role</span>
          </button>
        </div>
      </div>

      <ToastBar toast={toast} />
      <ErrorBanner text={error} />

      <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 font-bold">
              <th className="py-2.5 pl-4 pr-3">Display name</th>
              <th className="py-2.5 px-3">Role key</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 pl-3 pr-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-900 dark:text-slate-200 font-medium">
            {loading && roles.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                  Loading roles...
                </td>
              </tr>
            ) : roles.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-slate-500">
                  No roles found.
                </td>
              </tr>
            ) : (
              roles.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-2.5 pl-4 pr-3 font-bold text-slate-950 dark:text-white">
                    {r.display_name || r.name}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-800 dark:text-slate-300">
                    {r.name}
                  </td>
                  <td className="py-2.5 px-3">
                    {r.is_system ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Lock className="w-3 h-3" /> System
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                        Custom
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pl-3 pr-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        aria-label={`Edit ${r.display_name || r.name}`}
                        title="Edit display name"
                        onClick={() => setEditing(r)}
                        className={iconBtnCls}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {!r.is_system && (
                        <button
                          type="button"
                          aria-label={`Delete ${r.display_name || r.name}`}
                          title="Delete custom role"
                          onClick={() => {
                            setRemoveError('');
                            setRemoving(r);
                          }}
                          className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing !== null && (
        <RoleFormModal
          role={editing === 'new' ? null : editing}
          primary={primary}
          onClose={() => setEditing(null)}
          onSaved={async (msg) => {
            setEditing(null);
            setToast({ type: 'success', text: msg });
            await load();
            onRolesChanged?.();
          }}
        />
      )}

      {removing && (
        <ConfirmDialog
          title="Delete custom role?"
          message={
            <>
              <span className="font-bold">{removing.display_name || removing.name}</span> (
              <span className="font-mono">{removing.name}</span>) will be soft-deleted. Roles currently assigned to active users cannot be deleted.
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

function RoleFormModal({
  role,
  primary,
  onClose,
  onSaved,
}: {
  role: HrRole | null;
  primary: string;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const isEdit = Boolean(role);
  const [name, setName] = useState(role?.name ?? '');
  const [displayName, setDisplayName] = useState(role?.display_name ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!isEdit && name.trim().length < 2) {
      return setError('Role key name must be at least 2 characters.');
    }
    if (isEdit && displayName.trim().length < 2) {
      return setError('Display name must be at least 2 characters.');
    }

    setSaving(true);
    setError('');
    try {
      if (role) {
        const updated = await hrMasterService.updateRole(role.id, {
          display_name: displayName.trim(),
        });
        onSaved(`Role "${updated.display_name || updated.name}" updated.`);
      } else {
        const created = await hrMasterService.createRole({
          name: name.trim(),
          ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
        });
        onSaved(`Role "${created.display_name || created.name}" added and ready for hiring.`);
      }
    } catch (err) {
      setError(extractStaffError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Edit role display name' : 'Add custom role'}
      subtitle={
        isEdit
          ? `Role key: ${role?.name}`
          : 'Creates a role usable immediately in Hire staff.'
      }
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5">
        {!isEdit && (
          <Field
            label="Role key name *"
            hint="Lowercase with underscores recommended (spaces/hyphens auto-normalize on server)."
          >
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. lab_assistant"
              className={`${inputCls} font-mono`}
            />
          </Field>
        )}
        <Field
          label={isEdit ? 'Display name *' : 'Display name'}
          hint={!isEdit ? 'Optional — auto-generated from role key if left blank.' : undefined}
        >
          <input
            required={isEdit}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Lab Assistant"
            className={inputCls}
          />
        </Field>
        <ErrorBanner text={error} />
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className={ghostBtnCls}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer active:scale-95 transition-transform disabled:opacity-60 flex items-center gap-2"
            style={{ backgroundColor: primary }}
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isEdit ? 'Save changes' : 'Create role'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
