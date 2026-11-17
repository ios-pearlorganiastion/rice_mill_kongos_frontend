import React from 'react';
import { INWARD_STATUS_LABELS, INWARD_STATUS_STYLES } from '../../lib/inward';

export default function InwardStatusBadge({ status }: { status?: string | null }) {
  const key = status || '';
  const style = INWARD_STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${style}`}>
      {INWARD_STATUS_LABELS[key] || key || '—'}
    </span>
  );
}
