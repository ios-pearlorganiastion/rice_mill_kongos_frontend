'use client';

import AutoReport from '../GenericReportTable';
import React, { useMemo, useState } from 'react';
import { Cog, Gauge, Layers, Loader2, Play, Plus, Wheat } from 'lucide-react';
import attendanceService from '../../../services/attendanceService';
import { staffService } from '../../../services/staffService';
import millingService, { DEFAULT_DISPOSITION, DISPOSITIONS, OUTPUT_TYPES, type OutputType } from '../../../services/millingService';
import { Field } from '../hr/HrUi';
import {
  DataTable,
  DetailModal,
  ErrorBanner,
  FilterSelect,
  FormModal,
  Modal,
  Panel,
  PrimaryButton,
  SmallButton,
  StatCard,
  SubTabs,
  ToastBar,
  errMsg,
  formatKg,
  godownOptions,
  ghostBtnCls,
  idOptions,
  inputCls,
  kg2,
  n,
  opts,
  pick,
  sum,
  titleCase,
  useGodowns,
  useLoad,
  useToast,
  type Col,
  type GodownsState,
  type Row,
} from '../production/ProductionUi';

type Tab = 'batches' | 'machines' | 'stock' | 'report';

const INPUT_KEYS = ['input_paddy_kg', 'input_kg'];
const isOpen = (r: Row) => !/COMPLETE/i.test(String(pick(r, ['status']) ?? ''));
const batchNo = (r: Row) => String(pick(r, ['batch_number', 'batch_no', 'batch_code']) ?? `Batch #${pick(r, ['id'])}`);

export default function MillingScreen() {
  const [tab, setTab] = useState<Tab>('batches');
  const g = useGodowns();
  const { toast, setToast } = useToast();
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  // Masters load first (machines + shifts) - they feed the filters and the Start Batch form.
  const machines = useLoad(() => millingService.listMachines(), [version]);
  const shifts = useLoad(() => attendanceService.getShifts(), []);

  const [startOpen, setStartOpen] = useState(false);
  const [machineOpen, setMachineOpen] = useState(false);
  const [completing, setCompleting] = useState<Row | null>(null);
  const [viewing, setViewing] = useState<Row | null>(null);

  return (
    <div className="space-y-4 max-w-7xl animate-in fade-in duration-200">
      <div>
        <h1 className="text-base font-bold text-slate-900 dark:text-white">Milling Production</h1>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Start a batch (paddy is issued FIFO automatically), then record head rice, broken rice and side-products
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SubTabs<Tab>
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'stock', label: 'Output stock' },
            { key: 'report', label: 'Production summary' },
            { key: 'batches', label: 'Milling batches', icon: <Layers className="w-3.5 h-3.5" /> },
            { key: 'machines', label: 'Machines', icon: <Cog className="w-3.5 h-3.5" /> },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <PrimaryButton icon={<Play className="w-4 h-4" />} onClick={() => setStartOpen(true)}>
            Start batch
          </PrimaryButton>
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setMachineOpen(true)}>
            New machine
          </PrimaryButton>
        </div>
      </div>

      <ToastBar toast={toast} />
      <ErrorBanner text={g.error} />

      {tab === 'stock' && <AutoReport load={millingService.outputStock} />}
      {tab === 'report' && (
        <div className="space-y-3">
          <button
            type="button"
            className="cursor-pointer text-xs font-bold underline"
            onClick={() =>
              void millingService.downloadProductionSummaryCsv().catch((err) =>
                setToast({ type: 'error', text: errMsg(err) || 'CSV export failed.' }),
              )
            }
          >
            Export CSV
          </button>
          <AutoReport load={millingService.productionSummary} />
        </div>
      )}
      {tab === 'batches' && (
        <Batches
          key={`b${version}`}
          machines={(machines.data ?? []) as Row[]}
          shifts={(shifts.data ?? []) as unknown as Row[]}
          onComplete={setCompleting}
          onView={setViewing}
        />
      )}
      {tab === 'machines' && (
        <Panel title="Machine master">
          <DataTable
            columns={[
              { header: 'Name', keys: ['name'], strong: true },
              { header: 'Code', keys: ['code'] },
              { header: 'Capacity (t/h)', keys: ['capacity_tph'] },
              { header: 'Status', keys: ['status', 'is_active'], kind: 'badge' },
            ]}
            rows={(machines.data ?? []) as Row[]}
            loading={machines.loading}
            error={machines.error}
            empty="No machines yet."
            exportName="milling-machines"
          />
        </Panel>
      )}

      {machineOpen && (
        <FormModal
          title="Create milling machine"
          fields={[
            { name: 'name', label: 'Name', required: true, placeholder: 'Buhler Mill Line 1' },
            { name: 'code', label: 'Code', required: true, placeholder: 'MILL_01' },
            { name: 'capacity_tph', label: 'Capacity (tonnes / hour)', type: 'money', positive: true },
          ]}
          submitLabel="Create machine"
          onClose={() => setMachineOpen(false)}
          onSubmit={async (p) => {
            await millingService.createMachine(p);
            setToast({ type: 'success', text: 'Machine created.' });
            refresh();
          }}
        />
      )}
      {startOpen && (
        <StartBatchModal
          g={g}
          machines={(machines.data ?? []) as Row[]}
          shifts={(shifts.data ?? []) as unknown as Row[]}
          onClose={() => setStartOpen(false)}
          onSaved={(res) => {
            const inputs = pick(res, ['inputs']);
            const lots = Array.isArray(inputs) ? inputs.length : 0;
            setToast({ type: 'success', text: `Batch started${lots ? ` — paddy issued FIFO from ${lots} lot${lots > 1 ? 's' : ''}` : ''}.` });
            refresh();
          }}
        />
      )}
      {completing && (
        <CompleteBatchModal
          batch={completing}
          onClose={() => setCompleting(null)}
          onSaved={() => {
            setToast({ type: 'success', text: 'Batch completed and outputs recorded.' });
            refresh();
          }}
        />
      )}
      {viewing && (
        <DetailModal
          title={batchNo(viewing)}
          subtitle="Milling batch details, paddy inputs and outputs"
          data={viewing}
          onClose={() => setViewing(null)}
          footer={
            isOpen(viewing) ? (
              <PrimaryButton
                onClick={() => {
                  setCompleting(viewing);
                  setViewing(null);
                }}
              >
                Complete batch
              </PrimaryButton>
            ) : undefined
          }
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ batches tab */

function Batches({ machines, shifts, onComplete, onView }: { machines: Row[]; shifts: Row[]; onComplete: (r: Row) => void; onView: (r: Row) => void }) {
  const [machine, setMachine] = useState('');
  const [shift, setShift] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error } = useLoad(() => millingService.listBatches({ machine_id: machine, shift_id: shift, status }), [machine, shift, status]);

  const mName = useMemo(() => new Map(machines.map((m) => [String(m.id), String(m.name ?? m.id)])), [machines]);
  const sName = useMemo(() => new Map(shifts.map((s) => [String(s.id), String(s.name ?? s.id)])), [shifts]);
  const rows = ((data ?? []) as Row[]).map((r) => ({
    ...r,
    _machine: pick(r, ['machine_name', 'machine.name']) ?? mName.get(String(pick(r, ['machine_id']))),
    _shift: pick(r, ['shift_name', 'shift.name']) ?? sName.get(String(pick(r, ['shift_id']))),
  }));

  const running = rows.filter(isOpen).length;
  const recov = rows.map((r) => Number(pick(r, ['head_rice_recovery_percent']))).filter((x) => Number.isFinite(x) && x > 0);
  const avg = recov.length ? recov.reduce((a, b) => a + b, 0) / recov.length : 0;

  const cols: Col[] = [
    { header: 'Batch', keys: ['batch_number', 'batch_no', 'batch_code', 'id'], strong: true },
    { header: 'Machine', keys: ['_machine', 'machine_id'] },
    { header: 'Shift', keys: ['_shift', 'shift_id'] },
    { header: 'Variety', keys: ['variety'] },
    { header: 'Paddy in', keys: INPUT_KEYS, kind: 'kg' },
    { header: 'Head rice %', keys: ['head_rice_recovery_percent'] },
    { header: 'Started', keys: ['started_at', 'start_time', 'created_at'], kind: 'date' },
    { header: 'Status', keys: ['status'], kind: 'badge' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Batches running" value={running} icon={<Cog className="w-4 h-4" />} tone="amber" />
        <StatCard label="Paddy milled (listed)" value={formatKg(sum(rows, INPUT_KEYS))} icon={<Wheat className="w-4 h-4" />} tone="emerald" />
        <StatCard label="Avg head-rice recovery" value={avg ? `${avg.toFixed(1)}%` : '—'} icon={<Gauge className="w-4 h-4" />} tone="sky" />
      </div>
      <Panel
        title="Milling batches"
        actions={
          <>
            <FilterSelect label="Machine" value={machine} onChange={setMachine} options={idOptions(machines, (m) => String(m.name ?? m.id))} />
            <FilterSelect label="Shift" value={shift} onChange={setShift} options={idOptions(shifts, (s) => String(s.name ?? s.id))} />
            <FilterSelect label="Status" value={status} onChange={setStatus} options={opts(['IN_PROGRESS', 'COMPLETED'])} />
          </>
        }
      >
        <DataTable
          columns={cols}
          rows={rows}
          loading={loading}
          error={error}
          empty="No milling batches yet."
          exportName="milling-batches"
          actions={(r) => (
            <>
              <SmallButton onClick={() => onView(r)}>Details</SmallButton>
              {isOpen(r) && <SmallButton onClick={() => onComplete(r)}>Complete</SmallButton>}
            </>
          )}
        />
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ start batch */

function StartBatchModal({
  g,
  machines,
  shifts,
  onClose,
  onSaved,
}: {
  g: GodownsState;
  machines: Row[];
  shifts: Row[];
  onClose: () => void;
  onSaved: (res: Row) => void;
}) {
  const [f, setF] = useState({ machine_id: '', shift_id: '', input_paddy_kg: '', variety: '', godown_id: '', notes: '' });
  const [crew, setCrew] = useState<number[]>([]);
  const [manual, setManual] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));

  // Staff list needs an HR-capable role; when it is not allowed we fall back to typing user ids.
  const staff = useLoad(() => staffService.listAll({ limit: 200 }), []);
  const staffRows = staff.data?.items ?? [];

  const toggle = (id: number) => setCrew((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!f.machine_id || !f.shift_id) return setError('Please select a machine and a shift.');
    if (!(n(f.input_paddy_kg) > 0)) return setError('Paddy input must be greater than zero.');
    let ids = crew;
    if (staff.error || staffRows.length === 0) {
      const parsed = manual.split(/[\s,]+/).filter(Boolean).map(Number);
      if (parsed.some((x) => !Number.isInteger(x) || x <= 0)) return setError('Manpower user IDs must be whole numbers, e.g. 1, 4, 7.');
      ids = parsed;
    }
    setBusy(true);
    try {
      const res = await millingService.startBatch({
        machine_id: Number(f.machine_id),
        shift_id: Number(f.shift_id),
        input_paddy_kg: f.input_paddy_kg.trim(),
        ...(f.variety.trim() ? { variety: f.variety.trim() } : {}),
        ...(f.godown_id ? { godown_id: Number(f.godown_id) } : {}),
        manpower_user_ids: ids,
        ...(f.notes.trim() ? { notes: f.notes.trim() } : {}),
      });
      onSaved(res);
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Start milling batch" subtitle="Paddy is deducted from the oldest lots first (FIFO)." onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Machine *">
            <select className={inputCls} value={f.machine_id} onChange={(e) => set('machine_id', e.target.value)}>
              <option value="">Select…</option>
              {idOptions(machines, (m) => `${m.name}${m.code ? ` (${m.code})` : ''}`).map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Shift *">
            <select className={inputCls} value={f.shift_id} onChange={(e) => set('shift_id', e.target.value)}>
              <option value="">Select…</option>
              {shifts
                .filter((s) => s.is_active !== false)
                .map((s) => (
                  <option key={String(s.id)} value={String(s.id)}>
                    {String(s.name)}{s.start_time ? ` (${String(s.start_time)}–${String(s.end_time)})` : ''}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Paddy input (kg) *">
            <input className={inputCls} inputMode="decimal" placeholder="500.00" value={f.input_paddy_kg} onChange={(e) => set('input_paddy_kg', e.target.value)} />
          </Field>
          <Field label="Variety" hint="Only issue lots of this variety.">
            <input className={inputCls} placeholder="Basmati 1121" value={f.variety} onChange={(e) => set('variety', e.target.value)} />
          </Field>
          <Field label="Source godown" hint="Optional — limit FIFO to one raw paddy godown.">
            <select className={inputCls} value={f.godown_id} onChange={(e) => set('godown_id', e.target.value)}>
              <option value="">Any godown</option>
              {godownOptions(g.godowns, 'RAW_PADDY').map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Notes">
            <input className={inputCls} placeholder="Morning shift milling" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
          </Field>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Manpower on this batch</div>
          {staff.loading ? (
            <div className="text-xs text-slate-400"><Loader2 className="w-3.5 h-3.5 animate-spin inline mr-1.5" />Loading staff…</div>
          ) : staff.error || staffRows.length === 0 ? (
            <Field label="" hint="Staff list isn’t available for your role — enter user IDs separated by commas.">
              <input className={inputCls} placeholder="1, 4, 7" value={manual} onChange={(e) => setManual(e.target.value)} />
            </Field>
          ) : (
            <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
              {staffRows
                .filter((s) => s.is_active)
                .map((s) => (
                  <label key={s.user_id} className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <input type="checkbox" checked={crew.includes(s.user_id)} onChange={() => toggle(s.user_id)} />
                    <span className="font-semibold text-slate-800 dark:text-slate-100">{s.full_name}</span>
                    <span className="text-slate-400">{s.role_display || titleCase(s.role)}</span>
                  </label>
                ))}
            </div>
          )}
        </div>

        <ErrorBanner text={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtnCls} disabled={busy}>Cancel</button>
          <PrimaryButton type="submit" disabled={busy} icon={busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}>
            Start batch
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ complete batch */

interface OutRow {
  qty: string;
  disposition: string;
  grade: string;
  price: string;
}

function CompleteBatchModal({ batch, onClose, onSaved }: { batch: Row; onClose: () => void; onSaved: () => void }) {
  const inputKg = n(pick(batch, INPUT_KEYS));
  const [rows, setRows] = useState<Record<OutputType, OutRow>>(() =>
    Object.fromEntries(OUTPUT_TYPES.map((t) => [t, { qty: '', disposition: DEFAULT_DISPOSITION[t], grade: '', price: '' }])) as Record<OutputType, OutRow>,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const patch = (t: OutputType, k: keyof OutRow, v: string) => setRows((r) => ({ ...r, [t]: { ...r[t], [k]: v } }));

  const total = OUTPUT_TYPES.reduce((s, t) => s + n(rows[t].qty), 0);
  const yieldPct = (q: string) => (inputKg > 0 && n(q) > 0 ? ((n(q) / inputKg) * 100).toFixed(1) + '%' : '—');
  const loss = inputKg - total;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const filled = OUTPUT_TYPES.filter((t) => rows[t].qty.trim() !== '');
    if (filled.length === 0) return setError('Enter the quantity for at least one output.');
    for (const t of filled) {
      if (!Number.isFinite(Number(rows[t].qty)) || n(rows[t].qty) <= 0) return setError(`${titleCase(t)}: quantity must be a number greater than zero.`);
      if (rows[t].price.trim() && !(n(rows[t].price) >= 0)) return setError(`${titleCase(t)}: unit price must be a valid amount.`);
    }
    if (inputKg > 0 && total > inputKg + 0.005) return setError(`Total output (${formatKg(total)}) is more than the paddy input (${formatKg(inputKg)}). Please re-check the quantities.`);

    const outputs = filled.map((t) => {
      const r = rows[t];
      return {
        output_type: t,
        ...(t === 'HEAD_RICE' && r.grade.trim() ? { grade: r.grade.trim() } : {}),
        quantity_kg: r.qty.trim(),
        ...(r.price.trim() ? { unit_price: r.price.trim() } : {}),
        disposition_status: r.disposition,
      };
    });
    setBusy(true);
    try {
      await millingService.completeBatch(String(pick(batch, ['id'])), { outputs });
      onSaved();
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Complete ${batchNo(batch)}`} subtitle={`Paddy input ${formatKg(inputKg)} — record every output and side-product.`} onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left font-bold">Output</th>
                <th className="px-3 py-2 text-left font-bold">Qty (kg)</th>
                <th className="px-3 py-2 text-left font-bold">Yield</th>
                <th className="px-3 py-2 text-left font-bold">Goes to</th>
                <th className="px-3 py-2 text-left font-bold">Grade / ₹ per kg</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {OUTPUT_TYPES.map((t) => (
                <tr key={t}>
                  <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{titleCase(t)}</td>
                  <td className="px-3 py-2">
                    <input className={`${inputCls} !w-28`} inputMode="decimal" placeholder="0.00" value={rows[t].qty} onChange={(e) => patch(t, 'qty', e.target.value)} />
                  </td>
                  <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-300">{yieldPct(rows[t].qty)}</td>
                  <td className="px-3 py-2">
                    <select className={`${inputCls} !w-auto`} value={rows[t].disposition} onChange={(e) => patch(t, 'disposition', e.target.value)}>
                      {DISPOSITIONS.map((d) => (
                        <option key={d} value={d}>{titleCase(d)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    {t === 'HEAD_RICE' ? (
                      <input className={`${inputCls} !w-28`} placeholder="Grade A" value={rows[t].grade} onChange={(e) => patch(t, 'grade', e.target.value)} />
                    ) : rows[t].disposition === 'SALE' ? (
                      <input className={`${inputCls} !w-28`} inputMode="decimal" placeholder="28.00" value={rows[t].price} onChange={(e) => patch(t, 'price', e.target.value)} />
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-6 gap-y-1">
          <span>Total output <b className="font-mono">{formatKg(total)}</b></span>
          <span>Head-rice recovery <b className="font-mono">{yieldPct(rows.HEAD_RICE.qty)}</b></span>
          {inputKg > 0 && <span>Unaccounted loss <b className={`font-mono ${loss < 0 ? 'text-rose-600' : ''}`}>{kg2(loss)} kg</b></span>}
        </div>
        <ErrorBanner text={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtnCls} disabled={busy}>Cancel</button>
          <PrimaryButton type="submit" disabled={busy} icon={busy ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}>
            Complete batch
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
