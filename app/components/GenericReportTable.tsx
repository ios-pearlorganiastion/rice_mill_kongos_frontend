'use client';
import React, { useEffect, useState } from 'react';
import { DataTable, ErrorBanner, errMsg, titleCase, type Row } from './production/ProductionUi';

function View({ data }: { data: unknown }) {
  if (Array.isArray(data)) {
    if (!data.length) return <p className="text-xs text-slate-500">No records.</p>;
    const rows = data as Row[];
    const keys = Object.keys(rows[0]);
    const flat = keys.filter((k) => typeof rows[0][k] !== 'object' || rows[0][k] === null);
    return (
      <div className="space-y-3">
        <DataTable columns={flat.map((k) => ({ header: titleCase(k), keys: [k] }))} rows={rows} />
        {rows.map((r, i) => keys.filter((k) => !flat.includes(k)).map((k) => (
          <div key={`${i}${k}`}>
            <p className="text-xs font-bold">{String(r.godown_name ?? r.name ?? i + 1)} · {titleCase(k)}</p>
            <View data={r[k]} />
          </div>
        )))}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {Object.entries((data ?? {}) as Row).map(([k, v]) => (
        <div key={k} className="text-xs">
          <b>{titleCase(k)}: </b>
          {v !== null && typeof v === 'object' ? <View data={v} /> : String(v ?? '—')}
        </div>
      ))}
    </div>
  );
}

export default function AutoReport({ load }: { load: () => Promise<unknown> }) {
  const [data, setData] = useState<unknown>();
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    load().then((d) => { if (live) { setData(d); setError(''); } }, (e) => { if (live) setError(errMsg(e)); });
    return () => { live = false; };
  }, [load]);
  if (error) return <ErrorBanner text={error} />;
  return data === undefined ? <p className="text-xs text-slate-500">Loading…</p> : <View data={data} />;
}
