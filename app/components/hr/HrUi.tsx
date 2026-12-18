'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react';
import { fileToDataUrl, validateImageFile } from '../../../services/staffService';
import { ModalPortal } from '../ModalPortal';

/* Shared building blocks for the HR screens (staff, departments, shifts). */

export const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-950 dark:text-white placeholder:text-slate-600 placeholder:font-normal dark:placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/30 disabled:opacity-60 disabled:cursor-not-allowed';
export const labelCls = 'block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5';
export const cardCls =
  'bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 shadow-xs';
export const ghostBtnCls =
  'px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60';
export const iconBtnCls =
  'p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50';

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  size = 'md',
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const width = size === 'sm' ? 'max-w-sm' : size === 'lg' ? 'max-w-2xl' : 'max-w-md';
  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[80] flex items-start sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto"
      >
        <div
          className={`bg-white dark:bg-[#111726] rounded-3xl w-full ${width} border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 my-auto`}
        >
          <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{title}</h3>
              {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </ModalPortal>
  );
}

export function ErrorBanner({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div
      role="alert"
      className="rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-3.5 py-2.5 text-xs font-medium flex items-start gap-2"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
      <span>{text}</span>
    </div>
  );
}

export type ToastState = { type: 'success' | 'error'; text: string } | null;

export function useToast() {
  const [toast, setToast] = useState<ToastState>(null);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  return { toast, setToast };
}

export function ToastBar({ toast }: { toast: ToastState }) {
  if (!toast) return null;
  const ok = toast.type === 'success';
  return (
    <div
      role="status"
      className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
        ok
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
      }`}
    >
      {ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
      <span>{toast.text}</span>
    </div>
  );
}

export function StatusPill({ active, activeText = 'Active', inactiveText = 'Inactive' }: { active: boolean; activeText?: string; inactiveText?: string }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
        active
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      }`}
    >
      {active ? activeText : inactiveText}
    </span>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
      {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-1 text-[11px] font-bold uppercase tracking-wide text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-1.5">
      {children}
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmText,
  busy,
  error,
  danger = true,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: React.ReactNode;
  confirmText: string;
  busy: boolean;
  error?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel} size="sm">
      <p className="text-xs text-slate-600 dark:text-slate-300">{message}</p>
      <ErrorBanner text={error} />
      <div className="flex justify-end gap-2">
        <button type="button" disabled={busy} onClick={onCancel} className={ghostBtnCls}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={`px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer active:scale-95 transition-transform disabled:opacity-60 flex items-center gap-2 ${
            danger ? 'bg-rose-600' : 'bg-teal-600'
          }`}
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}

/**
 * Image picker with preview. `existingUrl` is the Cloudinary URL already saved;
 * `value` is a freshly chosen Base64 data URI (sent to the backend on save).
 */
export function ImagePicker({
  label,
  existingUrl,
  value,
  onChange,
  onError,
}: {
  label: string;
  existingUrl?: string | null;
  value: string;
  onChange: (dataUrl: string) => void;
  onError: (msg: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const preview = value || existingUrl || '';

  const pick = async (file?: File) => {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return onError(`${label}: ${problem}`);
    try {
      onError('');
      onChange(await fileToDataUrl(file));
    } catch {
      onError(`${label}: could not read the image.`);
    }
  };

  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="w-16 h-16 shrink-0 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden text-slate-400 hover:border-teal-500 hover:text-teal-600 cursor-pointer transition-colors bg-slate-50 dark:bg-slate-800/50"
          aria-label={`Choose ${label}`}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={label} className="w-full h-full object-cover" />
          ) : (
            <ImagePlus className="w-5 h-5" />
          )}
        </button>
        <div className="text-[11px] space-y-1">
          <button type="button" onClick={() => ref.current?.click()} className="font-semibold text-teal-600 hover:underline cursor-pointer">
            {preview ? 'Replace image' : 'Upload image'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange('')} className="block text-slate-400 hover:text-rose-500 cursor-pointer">
              Undo selection
            </button>
          )}
          <p className="text-slate-400">JPG, PNG or WEBP · max 2 MB</p>
        </div>
        <input
          ref={ref}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}

/** Opens a KYC document in a new tab; shows a thumbnail. */
export function DocThumb({ label, url }: { label: string; url?: string | null }) {
  return (
    <div className="space-y-1.5">
      <span className="block text-[11px] font-semibold text-slate-400">{label}</span>
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="block w-full h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-teal-500/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="w-full h-full object-cover" />
        </a>
      ) : (
        <div className="h-24 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[11px] text-slate-400">
          Not uploaded
        </div>
      )}
    </div>
  );
}
