'use client';

import React, { useState } from 'react';
import { ArrowLeftRight, Gauge, History, Layers, ListChecks, Plus, Scale, Warehouse } from 'lucide-react';
import AutoReport from '../AutoReport';
import { dec22 } from '../../../services/dec22Service';
import godownService, { GODOWN_TYPES } from '../../../services/godownService';
import {
  DataTable,
  ErrorBanner,
  FilterSelect,
  FormModal,
  Panel,
  PrimaryButton,
  SmallButton,
  StatCard,
  SubTabs,
  ToastBar,
  daysSince,
  distinct,
  formatKg,
  godownOptions,
  idOptions,
  n,
  opts,
  pick,
  sum,
  useGodowns,
  useLoad,
  useToast,
  withGodownName,
  type Col,
  type FieldDef,
  type GodownsState,
  type Row,
  type Values,
} from '../production/ProdKit';
import inwardSettlementService from '../../../services/inwardSettlementService';

type Tab = 'queue' | 'lots' | 'summary' | 'godowns' | 'movements' | 'analytics';

const AVAILABLE = ['available_kg', 'current_kg', 'remaining_kg', 'balance_kg', 'quantity_kg'];

const lotCode = (r: Row) => String(pick(r, ['lot_number', 'lot_no', 'lot_code', 'code']) ?? `Lot #${pick(r, ['id'])}`);
const lotLabel = (r: Row) => {
  const bits = [lotCode(r), pick(r, ['variety']), pick(r, AVAILABLE) !== undefined ? formatKg(pick(r, AVAILABLE) as number) : undefined];
  return bits.filter((b) => b !== undefined && b !== '').join(' · ');
};

const LOT_COLS: Col[] = [
  { header: 'Lot', keys: ['lot_number', 'lot_no', 'lot_code', 'id'], strong: true },
  { header: 'Godown', keys: ['_godown', 'godown_name', 'godown_id'] },
  { header: 'Variety', keys: ['variety'] },
  { header: 'Moisture %', keys: ['moisture_percent'] },
  { header: 'Received', keys: ['received_date', 'created_at'], kind: 'date' },
  { header: 'Came in', keys: ['initial_kg'], kind: 'kg' },
  { header: 'Available', keys: AVAILABLE, kind: 'kg', strong: true },
  { header: 'Status', keys: ['status'], kind: 'badge' },
];

export default function GodownScreen() {
  const [tab, setTab] = useState<Tab>('queue');
  const g = useGodowns();
  const { toast, setToast } = useToast();
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  const [modal, setModal] = useState<
    | { kind: 'godown' }
    | { kind: 'lot' }
    | { kind: 'transfer'; lot?: string }
    | { kind: 'adjust'; lot?: string }
    | { kind: 'issue' }
    | null
  >(null);

  return (
    <div className="space-y-4 max-w-7xl animate-in fade-in duration-200">
      <div>
        <h1 className="text-base font-bold text-slate-900 dark:text-white">Paddy Stock &amp; Godown</h1>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Godowns, paddy lots and the FIFO milling queue — oldest stock is milled first
        </p>
      </div>

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <SubTabs<Tab>
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'queue', label: 'FIFO milling queue', icon: <ListChecks className="w-3.5 h-3.5" /> },
            { key: 'lots', label: 'Paddy lots', icon: <Layers className="w-3.5 h-3.5" /> },
            { key: 'summary', label: 'Godown summary', icon: <Gauge className="w-3.5 h-3.5" /> },
            { key: 'godowns', label: 'Godowns', icon: <Warehouse className="w-3.5 h-3.5" /> },
            { key: 'movements', label: 'Stock movements', icon: <History className="w-3.5 h-3.5" /> },
            { key: 'analytics', label: 'Analytics', icon: <Gauge className="w-3.5 h-3.5" /> },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal({ kind: 'lot' })}>
            New lot
          </PrimaryButton>
          <PrimaryButton icon={<ArrowLeftRight className="w-4 h-4" />} onClick={() => setModal({ kind: 'transfer' })}>
            Transfer
          </PrimaryButton>
          <PrimaryButton icon={<Scale className="w-4 h-4" />} onClick={() => setModal({ kind: 'adjust' })}>
            Adjust
          </PrimaryButton>
          <PrimaryButton onClick={() => setModal({ kind: 'issue' })}>Issue FIFO</PrimaryButton>
        </div>
      </div>

      <ToastBar toast={toast} />
      <ErrorBanner text={g.error} />

      {tab === 'queue' && <Queue key={`q${version}`} g={g} onAct={(k, lot) => setModal({ kind: k, lot })} />}
      {tab === 'lots' && <Lots key={`l${version}`} g={g} onAct={(k, lot) => setModal({ kind: k, lot })} />}
      {tab === 'summary' && <Summary key={`s${version}`} />}
      {tab === 'godowns' && <Godowns g={g} onNew={() => setModal({ kind: 'godown' })} />}
      {tab === 'analytics' && <Analytics key={`a${version}`} />}
      {tab === 'movements' && <Movements key={`m${version}`} g={g} />}

      {modal?.kind === 'godown' && (
        <FormModal
          title="Create godown"
          fields={[
            { name: 'name', label: 'Name', required: true, placeholder: 'Raw Paddy Godown 1' },
            { name: 'code', label: 'Code', required: true, placeholder: 'G_RAW_1' },
            { name: 'godown_type', label: 'Type', type: 'select', options: opts(GODOWN_TYPES), required: true },
            { name: 'capacity_kg', label: 'Capacity (kg)', type: 'money', positive: true },
            { name: 'location', label: 'Location', full: true, placeholder: 'North Shed' },
          ]}
          submitLabel="Create godown"
          onClose={() => setModal(null)}
          onSubmit={async (p) => {
            await godownService.createGodown(p);
            setToast({ type: 'success', text: 'Godown created.' });
            await g.reload();
          }}
        />
      )}
      {modal?.kind === 'lot' && <LotForm g={g} onClose={() => setModal(null)} onSaved={() => { setToast({ type: 'success', text: 'Paddy lot created.' }); refresh(); }} />}
      {modal?.kind === 'transfer' && <TransferForm g={g} lot={modal.lot} onClose={() => setModal(null)} onSaved={() => { setToast({ type: 'success', text: 'Stock transferred. FIFO date is preserved.' }); refresh(); }} />}
      {modal?.kind === 'adjust' && <AdjustForm lot={modal.lot} onClose={() => setModal(null)} onSaved={() => { setToast({ type: 'success', text: 'Stock adjusted.' }); refresh(); }} />}
      {modal?.kind === 'issue' && (
        <FormModal
          title="Issue paddy (manual FIFO)"
          subtitle="Deducts from the oldest available lots first."
          fields={[
            { name: 'quantity_kg', label: 'Quantity (kg)', type: 'money', required: true, positive: true },
            { name: 'variety', label: 'Variety (optional)', placeholder: 'Basmati 1121' },
            { name: 'bags_count', label: 'Bags', type: 'money' },
        { name: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'Manual mill issue' },
          ]}
          submitLabel="Issue stock"
          onClose={() => setModal(null)}
          onSubmit={async (p) => {
            await godownService.issueFifo(p);
            setToast({ type: 'success', text: `Issued ${formatKg(n(p.quantity_kg))} using FIFO.` });
            refresh();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ tabs */

function Queue({ g, onAct }: { g: GodownsState; onAct: (k: 'transfer' | 'adjust', lot: string) => void }) {
  const [godown, setGodown] = useState('');
  const { data, loading, error } = useLoad(() => godownService.millingQueue({ godown_id: godown }), [godown]);
  const rows = withGodownName(data ?? [], g.godowns).map((r, i) => ({
    ...r,
    _pos: i + 1,
    _age: daysSince(pick(r, ['received_date', 'created_at'])) ?? undefined,
  })) as Row[];
  const cols: Col[] = [
    { header: '#', keys: ['_pos'], strong: true },
    ...LOT_COLS.slice(0, 5),
    { header: 'Age', keys: ['_age'], kind: 'age' },
    LOT_COLS[6],
  ];
  return (
    <Panel
      title="FIFO milling queue"
      subtitle="Available lots sorted oldest received date first — this is the order the mill should draw paddy."
      actions={<FilterSelect label="Godown" value={godown} onChange={setGodown} options={godownOptions(g.godowns, 'RAW_PADDY')} />}
    >
      <DataTable
        columns={cols}
        rows={rows}
        loading={loading}
        error={error}
        empty="No available paddy lots in the queue."
        exportName="milling-queue"
        actions={(r) => (
          <>
            <SmallButton onClick={() => onAct('transfer', String(pick(r, ['id'])))}>Transfer</SmallButton>
            <SmallButton onClick={() => onAct('adjust', String(pick(r, ['id'])))}>Adjust</SmallButton>
          </>
        )}
      />
    </Panel>
  );
}

function Lots({ g, onAct }: { g: GodownsState; onAct: (k: 'transfer' | 'adjust', lot: string) => void }) {
  const [godown, setGodown] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error } = useLoad(() => godownService.listLots({ godown_id: godown }), [godown]);
  const all = withGodownName(data ?? [], g.godowns) as Row[];
  const rows = status ? all.filter((r) => String(pick(r, ['status'])) === status) : all;
  return (
    <Panel
      title="Paddy lots"
      actions={
        <>
          <FilterSelect label="Godown" value={godown} onChange={setGodown} options={godownOptions(g.godowns)} />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={distinct(all, ['status'])} />
        </>
      }
    >
      <DataTable
        columns={LOT_COLS}
        rows={rows}
        loading={loading}
        error={error}
        empty="No paddy lots yet."
        exportName="paddy-lots"
        actions={(r) => (
          <>
            <SmallButton onClick={() => onAct('transfer', String(pick(r, ['id'])))}>Transfer</SmallButton>
            <SmallButton onClick={() => onAct('adjust', String(pick(r, ['id'])))}>Adjust</SmallButton>
          </>
        )}
      />
    </Panel>
  );
}

const PERIODS = { daily: () => dec22.analytics('daily'), weekly: () => dec22.analytics('weekly'), monthly: () => dec22.analytics('monthly') };
function Analytics() {
  const [p, setP] = useState<keyof typeof PERIODS>('daily');
  return (
    <div className="space-y-3">
      <select className="rounded-lg border px-3 py-2 text-xs dark:bg-slate-900" value={p} onChange={(e) => setP(e.target.value as keyof typeof PERIODS)}>
        {Object.keys(PERIODS).map((k) => <option key={k}>{k}</option>)}
      </select>
      <AutoReport key={p} load={PERIODS[p]} />
    </div>
  );
}

function Summary() {
  const { data, loading, error } = useLoad(() => godownService.summary(), []);
  const rows = (data ?? []) as Row[];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Godowns" value={rows.length} icon={<Warehouse className="w-4 h-4" />} tone="sky" />
        <StatCard label="Available paddy" value={formatKg(sum(rows, AVAILABLE))} icon={<Gauge className="w-4 h-4" />} tone="emerald" />
        <StatCard label="Active lots" value={sum(rows, ['active_lots', 'active_lots_count', 'lots_count', 'lot_count'])} icon={<Layers className="w-4 h-4" />} tone="amber" />
      </div>
      <Panel title="Godown-wise stock">
        <DataTable
          columns={[
            { header: 'Bags', keys: ['available_bags'], kind: 'int' },
            { header: 'Godown', keys: ['godown_name', 'name', 'godown.name', 'godown_id'], strong: true },
            { header: 'Type', keys: ['godown_type'], kind: 'badge' },
            { header: 'Capacity', keys: ['capacity_kg'], kind: 'kg' },
            { header: 'Available', keys: [...AVAILABLE, 'total_available_kg'], kind: 'kg', strong: true },
            { header: 'Bags', keys: ['available_bags', 'total_available_bags'], kind: 'int' },
            { header: 'Active lots', keys: ['active_lots', 'active_lots_count', 'lots_count', 'lot_count'], kind: 'int' },
          ]}
          rows={rows}
          loading={loading}
          error={error}
          empty="No godown stock to summarise yet."
          exportName="godown-summary"
        />
      </Panel>
    </div>
  );
}

function Godowns({ g, onNew }: { g: GodownsState; onNew: () => void }) {
  const [type, setType] = useState('');
  const rows = (type ? g.godowns.filter((x) => x.godown_type === type) : g.godowns) as Row[];
  return (
    <Panel
      title="Godowns"
      actions={
        <>
          <FilterSelect label="Type" value={type} onChange={setType} options={opts(GODOWN_TYPES)} />
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={onNew}>
            New godown
          </PrimaryButton>
        </>
      }
    >
      <DataTable
        columns={[
          { header: 'Name', keys: ['name'], strong: true },
          { header: 'Code', keys: ['code'] },
          { header: 'Type', keys: ['godown_type'], kind: 'badge' },
          { header: 'Capacity', keys: ['capacity_kg'], kind: 'kg' },
          { header: 'Location', keys: ['location'] },
        ]}
        rows={rows}
        loading={g.loading}
        empty="No godowns yet. Create a Raw Paddy and a Finished Rice godown to begin."
        exportName="godowns"
      />
    </Panel>
  );
}

function Movements({ g }: { g: GodownsState }) {
  const [godown, setGodown] = useState('');
  const [lot, setLot] = useState('');
  const { data: lots } = useLoad(() => godownService.listLots(), []);
  const { data, loading, error } = useLoad(() => godownService.movements({ godown_id: godown, paddy_lot_id: lot }), [godown, lot]);
  const rows = withGodownName(data ?? [], g.godowns) as Row[];
  return (
    <Panel
      title="Stock movement ledger"
      actions={
        <>
          <FilterSelect label="Godown" value={godown} onChange={setGodown} options={godownOptions(g.godowns)} />
          <FilterSelect label="Lot" value={lot} onChange={setLot} options={idOptions((lots ?? []) as Row[], lotCode)} />
        </>
      }
    >
      <DataTable
        columns={[
          { header: 'When', keys: ['created_at', 'movement_date', 'date'], kind: 'date' },
          { header: 'Type', keys: ['movement_type', 'type'], kind: 'badge' },
          { header: 'Lot', keys: ['lot_number', 'paddy_lot_id'] },
          { header: 'Godown', keys: ['_godown', 'godown_name', 'godown_id'] },
          { header: 'Quantity', keys: ['quantity_kg', 'change_kg'], kind: 'kg', strong: true },
          { header: 'Balance', keys: ['balance_kg', 'balance_after_kg'], kind: 'kg' },
          { header: 'Remarks', keys: ['remarks', 'notes'] },
        ]}
        rows={rows}
        loading={loading}
        error={error}
        empty="No stock movements recorded."
        exportName="godown-movements"
      />
    </Panel>
  );
}

/* ------------------------------------------------------------------ forms */

function LotForm({ g, onClose, onSaved }: { g: GodownsState; onClose: () => void; onSaved: () => void }) {
  // Optional link to an inward settlement invoice - the backend then fills initial_kg & moisture_percent.
  const { data: invoices } = useLoad(() => inwardSettlementService.listAllInvoices({ limit: 100 }), []);
  const linked = (v: Values) => !!v.inward_invoice_id;
  const fields: FieldDef[] = [
    { name: 'godown_id', label: 'Godown', type: 'select', numeric: true, required: true, options: godownOptions(g.godowns, 'RAW_PADDY') },
    {
      name: 'inward_invoice_id',
      label: 'Inward invoice (optional)',
      type: 'select',
      numeric: true,
      options: (invoices ?? []).map((i) => ({
        value: String(i.id),
        label: `${i.invoice_number}${i.vehicle_number ? ' · ' + i.vehicle_number : ''}${i.net_weight_kg ? ' · ' + formatKg(i.net_weight_kg) : ''}`,
      })),
      hint: 'Linking an invoice auto-fills quantity and moisture from the inward settlement.',
    },
    { name: 'variety', label: 'Variety', placeholder: 'Basmati 1121' },
    { name: 'moisture_percent', label: 'Moisture %', type: 'money', show: (v) => !linked(v), placeholder: '14.50' },
    { name: 'initial_kg', label: 'Quantity (kg)', type: 'money', positive: true, show: (v) => !linked(v), required: (v) => !linked(v) },
    { name: 'initial_bags', label: 'Bags', type: 'money', show: (v) => !linked(v) },
    { name: 'notes', label: 'Notes', type: 'textarea', full: true },
  ];
  return (
    <FormModal
      title="Create paddy lot"
      fields={fields}
      submitLabel="Create lot"
      onClose={onClose}
      onSubmit={async (p) => {
        await godownService.createLot(p);
        onSaved();
      }}
    />
  );
}

function TransferForm({ g, lot, onClose, onSaved }: { g: GodownsState; lot?: string; onClose: () => void; onSaved: () => void }) {
  const { data: lots } = useLoad(() => godownService.listLots(), []);
  return (
    <FormModal
      title="Transfer paddy between godowns"
      subtitle="The lot keeps its original received date, so FIFO order is preserved."
      initial={{ paddy_lot_id: lot ?? '' }}
      fields={[
        { name: 'paddy_lot_id', label: 'Paddy lot', type: 'select', numeric: true, required: true, full: true, options: idOptions((lots ?? []) as Row[], lotLabel) },
        {
          name: 'target_godown_id',
          label: 'Move to godown',
          type: 'select',
          numeric: true,
          required: true,
          options: (v) => {
            const cur = String(pick((lots ?? []).find((l) => String(l.id) === v.paddy_lot_id) as Row, ['godown_id']) ?? '');
            return godownOptions(g.godowns).filter((o) => o.value !== cur);
          },
        },
        { name: 'quantity_kg', label: 'Quantity (kg)', type: 'money', required: true, positive: true },
        { name: 'remarks', label: 'Remarks', type: 'textarea', full: true, placeholder: 'Shifting to alternate shed' },
      ]}
      submitLabel="Transfer"
      onClose={onClose}
      onSubmit={async (p) => {
        await godownService.transfer(p);
        onSaved();
      }}
    />
  );
}

function AdjustForm({ lot, onClose, onSaved }: { lot?: string; onClose: () => void; onSaved: () => void }) {
  const { data: lots } = useLoad(() => godownService.listLots(), []);
  return (
    <FormModal
      title="Adjust paddy stock"
      subtitle="Use a negative number for loss / driage and a positive number to add stock."
      initial={{ paddy_lot_id: lot ?? '' }}
      fields={[
        { name: 'paddy_lot_id', label: 'Paddy lot', type: 'select', numeric: true, required: true, full: true, options: idOptions((lots ?? []) as Row[], lotLabel) },
        // 'text' (not 'money') so negative adjustments are allowed.
        { name: 'adjustment_kg', label: 'Adjustment (± kg)', required: true, placeholder: '-10.00' },
        { name: 'remarks', label: 'Remarks', required: true, placeholder: 'Moisture driage loss' },
      ]}
      validate={(v) => {
        const x = Number(v.adjustment_kg);
        if (!Number.isFinite(x)) return 'Adjustment must be a number, e.g. -10.00 or 5.50.';
        if (x === 0) return 'Adjustment cannot be zero.';
        return null;
      }}
      submitLabel="Apply adjustment"
      onClose={onClose}
      onSubmit={async (p) => {
        await godownService.adjust(p);
        onSaved();
      }}
    />
  );
}
