'use client';

import React, { useState } from 'react';
import { CheckCircle2, LogOut, RefreshCw, ScanLine, Truck } from 'lucide-react';
import dispatchService from '../../../services/dispatchService';
import { DataTable, FormModal, Panel, PrimaryButton, SmallButton, StatCard, ToastBar, inputCls, pick, useLoad, useToast, type Col, type Row } from '../production/ProductionUi';
import { dispatchId, hasExited, passNo } from './dispatchFields';
import GatePassModal from './GatePassModal';

/** Gate guard screen: loaded trucks with a gate pass, and exit verification. */
export default function OutboundExit() {
  const [includeExited, setIncludeExited] = useState(false);
  const { data, loading, error, reload } = useLoad(() => dispatchService.exitQueue(includeExited), [includeExited]);
  const { toast, setToast } = useToast();
  const [code, setCode] = useState('');
  const [exiting, setExiting] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const rows = data ?? [];

  const cols: Col[] = [
    { header: 'Gate pass', keys: ['gate_pass_number'], strong: true },
    { header: 'Vehicle', keys: ['vehicle_number'], strong: true },
    { header: 'Driver', keys: ['driver_name'] },
    { header: 'Buyer', keys: ['buyer_name', 'buyer.name'] },
    { header: 'Godown', keys: ['godown_name', 'source_godown_name'] },
    { header: 'Bags', keys: ['total_bags', 'bags'], kind: 'int' },
    { header: 'Net weight', keys: ['net_weight_kg', 'total_weight_kg'], kind: 'kg' },
    { header: 'Exit time', keys: ['gate_exit_at'], kind: 'date' },
    { header: 'Status', keys: ['status'], kind: 'badge' },
  ];

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const value = code.trim().toUpperCase().replace(/\s+/g, '');
    if (value) setExiting(value);
  };

  return (
    <div className="space-y-4">
      <ToastBar toast={toast} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatCard label="Waiting to exit" value={rows.filter((r) => !hasExited(r)).length} icon={<Truck className="w-4 h-4" />} tone="amber" />
        <StatCard label="Exited (shown)" value={rows.filter(hasExited).length} icon={<CheckCircle2 className="w-4 h-4" />} tone="emerald" />
      </div>

      <Panel title="Verify truck exit" subtitle="Scan the gate pass barcode, or type the gate pass, dispatch or vehicle number.">
        <form onSubmit={submitCode} className="flex flex-col sm:flex-row gap-2">
          <input
            autoFocus
            aria-label="Gate pass, dispatch or vehicle number"
            className={`${inputCls} font-mono uppercase`}
            placeholder="GP-OUT-… / vehicle number"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <PrimaryButton type="submit" disabled={!code.trim()} icon={<ScanLine className="w-4 h-4" />}>Verify exit</PrimaryButton>
        </form>
      </Panel>

      <Panel
        title="Outbound exit queue"
        actions={
          <>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 cursor-pointer">
              <input type="checkbox" checked={includeExited} onChange={(e) => setIncludeExited(e.target.checked)} /> Show exited
            </label>
            <SmallButton onClick={reload} disabled={loading}><RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /></SmallButton>
          </>
        }
      >
        <DataTable
          columns={cols}
          rows={rows}
          loading={loading}
          error={error}
          empty="No trucks are waiting to exit."
          exportName="outbound-exit-queue"
          actions={(r: Row) => (
            <>
              {pick(r, ['dispatch_id', 'id']) !== undefined && <SmallButton onClick={() => setViewing(dispatchId(r))}>Gate pass</SmallButton>}
              {!hasExited(r) && (
                <SmallButton onClick={() => setExiting(passNo(r) ?? dispatchId(r))}>
                  <span className="inline-flex items-center gap-1"><LogOut className="w-3 h-3" /> Mark exit</span>
                </SmallButton>
              )}
            </>
          )}
        />
      </Panel>

      {exiting && (
        <FormModal
          title={`Confirm truck exit: ${exiting}`}
          subtitle="Check the seal and the gate pass before confirming. A truck can exit only once."
          fields={[{ name: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Seal and gate pass verified at main exit gate' }]}
          submitLabel="Confirm exit"
          onClose={() => setExiting(null)}
          onSubmit={async (p) => {
            const res = await dispatchService.verifyExit(exiting, p);
            setToast({ type: 'success', text: `Exit verified for ${String(pick(res, ['vehicle_number']) ?? exiting)}.` });
            setCode('');
            reload();
          }}
        />
      )}
      {viewing && <GatePassModal dispatchId={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
