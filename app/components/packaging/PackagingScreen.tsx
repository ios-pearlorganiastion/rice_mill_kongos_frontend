'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, BookOpen, History, Package, PackageCheck, Plus, Scale, Warehouse } from 'lucide-react';
import millingService from '../../../services/millingService';
import packagingService, { type PackagingType } from '../../../services/packagingService';
import {
  DataTable,
  ErrorBanner,
  FilterSelect,
  FormModal,
  Panel,
  PrimaryButton,
  StatCard,
  SubTabs,
  ToastBar,
  formatKg,
  godownOptions,
  idOptions,
  kg2,
  n,
  pick,
  sum,
  useGodowns,
  useLoad,
  useToast,
  withGodownName,
  type Col,
  type FieldDef,
  type GodownsState,
  type Option,
  type Row,
  type Values,
} from '../production/ProductionUi';

type Tab = 'stock' | 'skus' | 'masters' | 'movements';
type Modal = 'pack' | 'transfer' | 'adjust' | 'sku' | 'brand' | 'grade' | 'type' | null;

const AVAIL_BAGS = ['available_bags', 'current_bags', 'remaining_bags', 'bags_count'];
const AVAIL_KG = ['available_kg', 'current_kg', 'remaining_kg'];

const skuLabel = (r: Row) => `${pick(r, ['sku_code']) ?? pick(r, ['id'])} · ${pick(r, ['name']) ?? ''}`.replace(/ · $/, '');
const nameMap = (rows: Row[]) => new Map(rows.map((r) => [String(r.id), String(r.name ?? r.id)]));

export default function PackagingScreen() {
  const [tab, setTab] = useState<Tab>('stock');
  const [modal, setModal] = useState<Modal>(null);
  const g = useGodowns();
  const { toast, setToast } = useToast();
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  const done = (text: string) => () => {
    setToast({ type: 'success', text });
    refresh();
  };

  // Masters load first (the guide's order): brands, grades, bag types (auto-seeds 7), SKUs.
  const brands = useLoad(() => packagingService.listBrands(), [version]);
  const grades = useLoad(() => packagingService.listGrades(), [version]);
  const types = useLoad(() => packagingService.listTypes(), [version]);
  const items = useLoad(() => packagingService.listItems(), [version]);
  const m = {
    brands: (brands.data ?? []) as Row[],
    grades: (grades.data ?? []) as Row[],
    types: (types.data ?? []) as PackagingType[],
    items: (items.data ?? []) as Row[],
  };
  const masterError = brands.error || grades.error || types.error || items.error;

  return (
    <div className="space-y-4 max-w-7xl animate-in fade-in duration-200">
      <div>
        <h1 className="text-base font-bold text-slate-900 dark:text-white">Finished Goods &amp; Packaging</h1>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          SKUs, packing entries and finished-rice stock across godowns
        </p>
      </div>

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <SubTabs<Tab>
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'stock', label: 'Finished stock', icon: <PackageCheck className="w-3.5 h-3.5" /> },
            { key: 'skus', label: 'SKUs', icon: <Package className="w-3.5 h-3.5" /> },
            { key: 'masters', label: 'Brands, grades & bags', icon: <BookOpen className="w-3.5 h-3.5" /> },
            { key: 'movements', label: 'Movements', icon: <History className="w-3.5 h-3.5" /> },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal('pack')}>Pack stock</PrimaryButton>
          <PrimaryButton icon={<ArrowLeftRight className="w-4 h-4" />} onClick={() => setModal('transfer')}>Transfer</PrimaryButton>
          <PrimaryButton icon={<Scale className="w-4 h-4" />} onClick={() => setModal('adjust')}>Adjust</PrimaryButton>
        </div>
      </div>

      <ToastBar toast={toast} />
      <ErrorBanner text={masterError || g.error} />

      {tab === 'stock' && <Stock key={`s${version}`} g={g} items={m.items} />}
      {tab === 'skus' && (
        <Panel title="Finished goods SKUs" actions={<PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal('sku')}>New SKU</PrimaryButton>}>
          <DataTable
            columns={[
              { header: 'SKU', keys: ['sku_code'], strong: true },
              { header: 'Name', keys: ['name'] },
              { header: 'Brand', keys: ['_brand', 'brand_name', 'brand.name'] },
              { header: 'Grade', keys: ['_grade', 'grade_name', 'grade.name'] },
              { header: 'Packaging', keys: ['_type', 'packaging_type_name', 'packaging_type.name'] },
              { header: 'Rate / kg', keys: ['default_rate_per_kg'], kind: 'money' },
            ]}
            rows={withNames(m.items, m)}
            loading={items.loading}
            empty="No SKUs yet. Add brands, grades and bag types first, then create a SKU."
            exportName="finished-goods-skus"
          />
        </Panel>
      )}
      {tab === 'masters' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <Panel title="Brands" actions={<PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal('brand')}>Add</PrimaryButton>}>
            <DataTable columns={[{ header: 'Name', keys: ['name'], strong: true }, { header: 'Code', keys: ['code'] }]} rows={m.brands} loading={brands.loading} empty="No brands yet." />
          </Panel>
          <Panel title="Grades" actions={<PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal('grade')}>Add</PrimaryButton>}>
            <DataTable columns={[{ header: 'Name', keys: ['name'], strong: true }, { header: 'Code', keys: ['code'] }]} rows={m.grades} loading={grades.loading} empty="No grades yet." />
          </Panel>
          <Panel title="Packaging types" subtitle="7 defaults are seeded automatically." actions={<PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal('type')}>Add</PrimaryButton>}>
            <DataTable
              columns={[
                { header: 'Name', keys: ['name'], strong: true },
                { header: 'Bag kg', keys: ['bag_weight_kg'], kind: 'kg' },
                { header: 'Loose', keys: ['is_loose'], kind: 'badge' },
              ]}
              rows={m.types as Row[]}
              loading={types.loading}
              empty="No packaging types."
            />
          </Panel>
        </div>
      )}
      {tab === 'movements' && <Movements key={`m${version}`} g={g} />}

      {modal === 'pack' && <PackForm g={g} items={m.items} types={m.types} onClose={() => setModal(null)} onSaved={done('Stock packed and added to finished godown.')} />}
      {modal === 'transfer' && <TransferForm g={g} onClose={() => setModal(null)} onSaved={done('Finished stock transferred.')} />}
      {modal === 'adjust' && <AdjustForm onClose={() => setModal(null)} onSaved={done('Finished stock adjusted.')} />}
      {modal === 'sku' && (
        <FormModal
          title="Create finished goods SKU"
          fields={[
            { name: 'sku_code', label: 'SKU code', required: true, placeholder: 'KR-GA-50PP' },
            { name: 'name', label: 'Name', required: true, placeholder: 'Kongos Royal Grade A 50kg PP' },
            { name: 'brand_id', label: 'Brand', type: 'select', numeric: true, required: true, options: idOptions(m.brands, (b) => String(b.name)) },
            { name: 'grade_id', label: 'Grade', type: 'select', numeric: true, required: true, options: idOptions(m.grades, (b) => String(b.name)) },
            { name: 'packaging_type_id', label: 'Packaging type', type: 'select', numeric: true, required: true, options: idOptions(m.types as Row[], (t) => String(t.name)) },
            { name: 'default_rate_per_kg', label: 'Default rate (₹ / kg)', type: 'money', positive: true },
          ]}
          submitLabel="Create SKU"
          onClose={() => setModal(null)}
          onSubmit={async (p) => {
            await packagingService.createItem(p);
            done('SKU created.')();
          }}
        />
      )}
      {(modal === 'brand' || modal === 'grade') && (
        <FormModal
          title={modal === 'brand' ? 'Create rice brand' : 'Create rice grade'}
          fields={[
            { name: 'name', label: 'Name', required: true, placeholder: modal === 'brand' ? 'Kongos Royal' : 'Premium Grade A' },
            { name: 'code', label: 'Code', required: true, placeholder: modal === 'brand' ? 'KR' : 'GA' },
          ]}
          onClose={() => setModal(null)}
          onSubmit={async (p) => {
            await (modal === 'brand' ? packagingService.createBrand(p) : packagingService.createGrade(p));
            done(modal === 'brand' ? 'Brand created.' : 'Grade created.')();
          }}
        />
      )}
      {modal === 'type' && (
        <FormModal
          title="Create custom packaging type"
          fields={[
            { name: 'name', label: 'Name', required: true, placeholder: '10 kg Retail Pouch' },
            { name: 'code', label: 'Code', required: true, placeholder: 'PACK_10KG' },
            { name: 'is_loose', label: 'Loose (no bags)?', type: 'select', options: [{ value: 'false', label: 'No — bagged' }, { value: 'true', label: 'Yes — loose' }] },
            { name: 'bag_weight_kg', label: 'Bag weight (kg)', type: 'money', positive: true, show: (v) => v.is_loose !== 'true', required: (v) => v.is_loose !== 'true' },
          ]}
          initial={{ is_loose: 'false' }}
          onClose={() => setModal(null)}
          onSubmit={async (p) => {
            await packagingService.createType({ ...p, is_loose: p.is_loose === 'true' });
            done('Packaging type created.')();
          }}
        />
      )}
    </div>
  );
}

/** Adds readable brand / grade / packaging names to SKU rows. */
function withNames(rows: Row[], m: { brands: Row[]; grades: Row[]; types: Row[] }): Row[] {
  const b = nameMap(m.brands);
  const gr = nameMap(m.grades);
  const t = nameMap(m.types);
  return rows.map((r) => ({
    ...r,
    _brand: b.get(String(pick(r, ['brand_id']))),
    _grade: gr.get(String(pick(r, ['grade_id']))),
    _type: t.get(String(pick(r, ['packaging_type_id']))),
  }));
}

/* ------------------------------------------------------------------ stock tab */

function Stock({ g, items }: { g: GodownsState; items: Row[] }) {
  const [sku, setSku] = useState('');
  const [availableOnly, setAvailableOnly] = useState(true);
  const { data, loading, error } = useLoad(() => packagingService.listBatches({ finished_goods_id: sku, available_only: availableOnly }), [sku, availableOnly]);
  const names = useMemo(() => new Map(items.map((i) => [String(i.id), skuLabel(i)])), [items]);
  const rows = withGodownName((data ?? []) as Row[], g.godowns).map((r) => ({
    ...r,
    _sku: pick(r, ['sku_code', 'finished_goods_name', 'finished_goods.name']) ?? names.get(String(pick(r, ['finished_goods_id']))),
  }));
  const cols: Col[] = [
    { header: 'Batch', keys: ['batch_number', 'batch_no', 'id'], strong: true },
    { header: 'SKU', keys: ['_sku', 'finished_goods_id'] },
    { header: 'Godown', keys: ['_godown', 'godown_id'] },
    { header: 'Packed', keys: ['created_at', 'packed_date'], kind: 'date' },
    { header: 'Total bags', keys: ['total_bags'], kind: 'int' },
    { header: 'Available bags', keys: AVAIL_BAGS, kind: 'int', strong: true },
    { header: 'Net kg', keys: ['net_weight_kg'], kind: 'kg' },
    { header: 'Available kg', keys: AVAIL_KG, kind: 'kg', strong: true },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Stock batches" value={rows.length} icon={<Package className="w-4 h-4" />} tone="sky" />
        <StatCard label="Bags available" value={sum(rows, AVAIL_BAGS).toLocaleString()} icon={<PackageCheck className="w-4 h-4" />} tone="emerald" />
        <StatCard label="Rice available" value={formatKg(sum(rows, AVAIL_KG))} icon={<Warehouse className="w-4 h-4" />} tone="amber" />
      </div>
      <Panel
        title="Finished stock batches"
        actions={
          <>
            <FilterSelect label="SKU" value={sku} onChange={setSku} options={idOptions(items, skuLabel)} />
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 cursor-pointer">
              <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} /> Available only
            </label>
          </>
        }
      >
        <DataTable columns={cols} rows={rows} loading={loading} error={error} empty="No finished stock batches." exportName="finished-stock" />
      </Panel>
    </div>
  );
}

function Movements({ g }: { g: GodownsState }) {
  const [batch, setBatch] = useState('');
  const { data: batches } = useLoad(() => packagingService.listBatches(), []);
  const { data, loading, error } = useLoad(() => packagingService.movements({ batch_id: batch }), [batch]);
  const rows = withGodownName((data ?? []) as Row[], g.godowns);
  return (
    <Panel title="Finished stock movement ledger" actions={<FilterSelect label="Batch" value={batch} onChange={setBatch} options={idOptions((batches ?? []) as Row[], (b) => `Batch #${b.id}`)} />}>
      <DataTable
        columns={[
          { header: 'When', keys: ['created_at', 'movement_date', 'date'], kind: 'date' },
          { header: 'Type', keys: ['movement_type', 'type'], kind: 'badge' },
          { header: 'Batch', keys: ['batch_id'] },
          { header: 'Godown', keys: ['_godown', 'godown_name', 'godown_id'] },
          { header: 'Bags', keys: ['bags_count', 'bags', 'change_bags'], kind: 'int' },
          { header: 'Weight', keys: ['weight_kg', 'quantity_kg', 'change_kg'], kind: 'kg', strong: true },
          { header: 'Remarks', keys: ['remarks', 'notes'] },
        ]}
        rows={rows}
        loading={loading}
        error={error}
        empty="No movements recorded."
        exportName="finished-movements"
      />
    </Panel>
  );
}

/* ------------------------------------------------------------------ forms */

function PackForm({ g, items, types, onClose, onSaved }: { g: GodownsState; items: Row[]; types: PackagingType[]; onClose: () => void; onSaved: () => void }) {
  const { data: mbatches } = useLoad(() => millingService.listBatches(), []);
  const typeOf = (v: Values): Row | undefined => {
    const it = items.find((i) => String(i.id) === v.finished_goods_id);
    if (!it) return undefined;
    const nested = pick(it, ['packaging_type']);
    if (nested && typeof nested === 'object') return nested as Row;
    return types.find((t) => String(t.id) === String(pick(it, ['packaging_type_id']))) as Row | undefined;
  };
  const loose = (v: Values) => pick(typeOf(v), ['is_loose']) === true;
  const fields: FieldDef[] = [
    { name: 'finished_goods_id', label: 'Finished goods SKU', type: 'select', numeric: true, required: true, full: true, options: idOptions(items, skuLabel) },
    { name: 'godown_id', label: 'Finished godown', type: 'select', numeric: true, required: true, options: godownOptions(g.godowns, 'FINISHED_RICE') },
    {
      name: 'milling_batch_id',
      label: 'Milling batch (optional)',
      type: 'select',
      numeric: true,
      options: idOptions((mbatches ?? []) as Row[], (b) => String(pick(b, ['batch_number', 'batch_no']) ?? `Batch #${b.id}`)),
    },
    { name: 'total_bags', label: 'Total bags', type: 'int', positive: true, required: (v) => !loose(v), hint: 'For loose rice, leave blank and enter the net weight.' },
    {
      name: 'net_weight_kg',
      label: 'Net weight (kg)',
      type: 'money',
      positive: true,
      required: loose,
      hint: 'Auto-calculated for bagged SKUs when left blank. Required for loose rice.',
    },
    { name: 'notes', label: 'Notes', type: 'textarea', full: true, placeholder: 'Packed from morning batch' },
  ];
  return (
    <FormModal
      title="Pack finished stock"
      fields={fields}
      submitLabel="Pack stock"
      onClose={onClose}
      summary={(v) => {
        const bag = n(pick(typeOf(v), ['bag_weight_kg']));
        if (loose(v)) return <span>Loose rice — enter the exact net weight.</span>;
        if (bag > 0 && n(v.total_bags) > 0 && !v.net_weight_kg) return <span>Expected net weight: <b className="font-mono">{kg2(bag * n(v.total_bags))} kg</b> ({v.total_bags} × {bag} kg)</span>;
        return <span>Net weight is calculated from the bag size when left blank.</span>;
      }}
      onSubmit={async (p) => {
        await packagingService.createBatch(p);
        onSaved();
      }}
    />
  );
}

/** Dropdown options for a finished stock batch, shared by transfer & adjust. */
function useBatchOptions() {
  const { data } = useLoad(() => packagingService.listBatches(), []);
  const rows = (data ?? []) as Row[];
  const { data: items } = useLoad(() => packagingService.listItems(), []);
  const names = new Map(((items ?? []) as Row[]).map((i) => [String(i.id), skuLabel(i)]));
  const options: Option[] = rows.map((b) => {
    const sku = pick(b, ['sku_code']) ?? names.get(String(pick(b, ['finished_goods_id'])));
    const bags = pick(b, AVAIL_BAGS);
    const kg = pick(b, AVAIL_KG);
    return {
      value: String(b.id),
      label: [`Batch #${b.id}`, sku, bags !== undefined ? `${bags} bags` : undefined, kg !== undefined ? formatKg(kg as number) : undefined].filter(Boolean).join(' · '),
    };
  });
  return { rows, options };
}

function TransferForm({ g, onClose, onSaved }: { g: GodownsState; onClose: () => void; onSaved: () => void }) {
  const { rows, options } = useBatchOptions();
  const batchOf = (id: string) => rows.find((b) => String(b.id) === id);
  return (
    <FormModal
      title="Transfer finished stock"
      fields={[
        { name: 'batch_id', label: 'Stock batch', type: 'select', numeric: true, required: true, full: true, options },
        {
          name: 'target_godown_id',
          label: 'Move to godown',
          type: 'select',
          numeric: true,
          required: true,
          options: (v) => godownOptions(g.godowns, 'FINISHED_RICE').filter((o) => o.value !== String(pick(batchOf(v.batch_id), ['godown_id']) ?? '')),
        },
        { name: 'bags_count', label: 'Bags', type: 'int', required: true, positive: true },
        { name: 'weight_kg', label: 'Weight (kg)', type: 'money', required: true, positive: true, hint: 'Auto-filled from the batch bag weight; edit if needed.' },
        { name: 'remarks', label: 'Remarks', type: 'textarea', full: true, placeholder: 'Moved to loading bay' },
      ]}
      derive={(next, changed) => {
        if (changed !== 'bags_count' && changed !== 'batch_id') return next;
        const b = batchOf(next.batch_id);
        const bags = n(pick(b, ['total_bags']));
        const kg = n(pick(b, ['net_weight_kg']));
        return bags > 0 && kg > 0 && n(next.bags_count) > 0 ? { ...next, weight_kg: kg2((kg / bags) * n(next.bags_count)) } : next;
      }}
      submitLabel="Transfer"
      onClose={onClose}
      onSubmit={async (p) => {
        await packagingService.transfer(p);
        onSaved();
      }}
    />
  );
}

function AdjustForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { options } = useBatchOptions();
  return (
    <FormModal
      title="Adjust finished stock"
      subtitle="Use negative numbers to reduce stock (sample drawn, damage, shortage)."
      initial={{ adjustment_bags: '0', adjustment_kg: '0' }}
      fields={[
        { name: 'batch_id', label: 'Stock batch', type: 'select', numeric: true, required: true, full: true, options },
        { name: 'adjustment_bags', label: 'Adjustment (± bags)', type: 'int', required: true },
        // 'text' (not 'money') so negative values are allowed.
        { name: 'adjustment_kg', label: 'Adjustment (± kg)', required: true, placeholder: '-2.00' },
        { name: 'remarks', label: 'Remarks', required: true, full: true, placeholder: 'Sample drawn' },
      ]}
      validate={(v) => {
        const kg = Number(v.adjustment_kg);
        const bags = Number(v.adjustment_bags);
        if (!Number.isFinite(kg)) return 'Adjustment kg must be a number, e.g. -2.00.';
        if (!Number.isInteger(bags)) return 'Adjustment bags must be a whole number.';
        if (kg === 0 && bags === 0) return 'Enter a non-zero adjustment in bags or kg.';
        return null;
      }}
      submitLabel="Apply adjustment"
      onClose={onClose}
      onSubmit={async (p) => {
        await packagingService.adjust(p);
        onSaved();
      }}
    />
  );
}
