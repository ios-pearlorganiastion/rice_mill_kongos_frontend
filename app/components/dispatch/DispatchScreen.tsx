'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import { ClipboardList, FileText, Loader2, Plus, Send, Trash2, Truck } from 'lucide-react';
import accountsService from '../../../services/accountsService';
import dispatchService from '../../../services/dispatchService';
import packagingService from '../../../services/packagingService';
import godownService from '../../../services/godownService';
import { getStoredRole, subscribeToStorage } from '../../../services/authService';
import type { VerifyStep } from '../../../services/dispatchService';
import GatePassModal from './GatePassModal';
import { OFFICE_ROLES, ROLE_VERIFY, VERIFY_STEPS, dispatchNo, hasExited, isVerified, passNo } from './dispatchFields';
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
  distinct,
  errMsg,
  formatINR,
  formatKg,
  godownOptions,
  ghostBtnCls,
  idOptions,
  inputCls,
  kg2,
  n,
  partyOptions,
  pick,
  sum,
  ymd,
  useLoad,
  useToast,
  type Col,
  type Row,
} from '../production/ProductionUi';

type Tab = 'orders' | 'dispatches';

const CLOSED = /^(DISPATCHED|COMPLETED|CANCELLED|CLOSED|FULFILLED)$/i;
const isOpen = (r: Row) => !CLOSED.test(String(pick(r, ['status']) ?? ''));
const orderNo = (r: Row) => String(pick(r, ['order_number', 'order_no', 'so_number']) ?? `Order #${pick(r, ['id'])}`);
const skuLabel = (r: Row) => `${pick(r, ['sku_code']) ?? pick(r, ['id'])} · ${pick(r, ['name']) ?? ''}`.replace(/ · $/, '');

const PAYMENT_MODES = ['CASH', 'UPI', 'RTGS', 'NEFT', 'IMPS', 'CHEQUE', 'CREDIT'].map((v) => ({ value: v, label: v }));

export default function DispatchScreen() {
  const role = useSyncExternalStore(subscribeToStorage, getStoredRole, () => '');
  const office = OFFICE_ROLES.includes(role);
  const steps = ROLE_VERIFY[role] ?? [];
  const wantsDispatches = useSearchParams().get('tab') === 'dispatches';
  const [chosenTab, setTab] = useState<Tab>(wantsDispatches ? 'dispatches' : 'orders');
  // Godown / weighbridge / supervisor users only verify dispatches.
  const tab: Tab = office ? chosenTab : 'dispatches';
  const [verifying, setVerifying] = useState<{ row: Row; step: VerifyStep } | null>(null);
  const [passFor, setPassFor] = useState<string | null>(null);
  const [issuing, setIssuing] = useState<Row | null>(null);
  const { toast, setToast } = useToast();
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const buyers = useLoad(async () => (office ? accountsService.listParties({ party_type: 'BUYER' }) : []), [office]);
  const orders = useLoad(async () => (office ? dispatchService.listOrders() : []), [version, office]);
  // Optional field: if this role cannot list godowns, the backend picks the godown from the FIFO batch.
  const godowns = useLoad(async () => (office ? godownService.listGodowns().catch(() => []) : []), [office]);

  const [orderOpen, setOrderOpen] = useState(false);
  const [dispatchFor, setDispatchFor] = useState<string | null>(null);
  const [weigh, setWeigh] = useState<Row | null>(null);
  const [finalizing, setFinalizing] = useState<Row | null>(null);
  const [viewing, setViewing] = useState<{ title: string; subtitle?: string; data: Row } | null>(null);

  const buyerOpts = partyOptions(buyers.data ?? [], 'BUYER');
  const orderRows = (orders.data ?? []) as Row[];

  return (
    <div className="space-y-4 max-w-7xl animate-in fade-in duration-200">
      <div>
        <h1 className="text-base font-bold text-slate-900 dark:text-white">Sales Orders &amp; Dispatch</h1>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Order → loading slip → weighment &amp; LR → 3 checks → gate pass → truck exit → sales invoice
        </p>
      </div>

      {office && <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SubTabs<Tab>
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'orders', label: 'Sales orders', icon: <ClipboardList className="w-3.5 h-3.5" /> },
            { key: 'dispatches', label: 'Dispatches', icon: <Truck className="w-3.5 h-3.5" /> },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOrderOpen(true)}>New sales order</PrimaryButton>
          <PrimaryButton icon={<Truck className="w-4 h-4" />} onClick={() => setDispatchFor('')}>New dispatch</PrimaryButton>
        </div>
      </div>}

      <ToastBar toast={toast} />

      {tab === 'orders' && (
        <Orders
          key={`o${version}`}
          rows={orderRows}
          loading={orders.loading}
          error={orders.error}
          buyerOpts={buyerOpts}
          onDispatch={(id) => setDispatchFor(id)}
          onView={(r) => setViewing({ title: orderNo(r), subtitle: 'Sales order details', data: r })}
        />
      )}
      {tab === 'dispatches' && (
        <Dispatches
          key={`d${version}`}
          office={office}
          steps={steps}
          onVerify={(row, step) => setVerifying({ row, step })}
          onIssuePass={setIssuing}
          onViewPass={setPassFor}
          onWeigh={setWeigh}
          onFinalize={setFinalizing}
          onView={(r) => setViewing({ title: dispatchNo(r), subtitle: 'Dispatch & loading slip', data: r })}
        />
      )}

      {orderOpen && (
        <OrderModal
          buyerOpts={buyerOpts}
          buyerError={buyers.error}
          onClose={() => setOrderOpen(false)}
          onSaved={() => {
            setToast({ type: 'success', text: 'Sales order created.' });
            refresh();
          }}
        />
      )}
      {dispatchFor !== null && (
        <FormModal
          title="Create dispatch"
          subtitle="Reserves finished stock FIFO and generates the loading slip."
          initial={{ sales_order_id: dispatchFor }}
          fields={[
            { name: 'sales_order_id', label: 'Sales order', type: 'select', numeric: true, required: true, full: true, options: idOptions(orderRows.filter(isOpen), orderLabel) },
            { name: 'vehicle_number', label: 'Vehicle number', required: true, placeholder: 'UP32AB1234' },
            { name: 'transporter_name', label: 'Transporter', placeholder: 'Fast Freight' },
            { name: 'driver_name', label: 'Driver name', placeholder: 'Mohan' },
            { name: 'driver_phone', label: 'Driver phone', placeholder: '9876543210' },
            { name: 'source_godown_id', label: 'Source godown', type: 'select', numeric: true, options: godownOptions(godowns.data ?? [], 'FINISHED_RICE'), hint: 'Leave blank to use the FIFO batch godown' },
            { name: 'payment_mode', label: 'Payment mode', type: 'select', options: PAYMENT_MODES },
            { name: 'advance_paid_amount', label: 'Advance paid (₹)', type: 'money' },
            { name: 'notes', label: 'Notes', type: 'textarea' },
          ]}
          validate={(v) => (v.driver_phone && !/^\+?\d[\d\s-]{8,14}$/.test(v.driver_phone.trim()) ? 'Enter a valid driver phone number.' : null)}
          submitLabel="Create dispatch"
          onClose={() => setDispatchFor(null)}
          onSubmit={async (p) => {
            if (p.advance_paid_amount !== undefined) p.advance_paid_amount = Number(p.advance_paid_amount);
            const res = await dispatchService.createDispatch({ ...p, vehicle_number: String(p.vehicle_number).toUpperCase().replace(/\s+/g, '') });
            const slip = pick(res, ['loading_slip_number']);
            setToast({ type: 'success', text: slip ? `Dispatch created. Loading slip: ${String(slip)}` : 'Dispatch created.' });
            setViewing({ title: slip ? `Loading slip ${String(slip)}` : dispatchNo(res), subtitle: 'Stock reserved FIFO for this order', data: res });
            setTab('dispatches');
            refresh();
          }}
        />
      )}
      {weigh && (
        <FormModal
          title={`Weighment & LR — ${dispatchNo(weigh)}`}
          subtitle="Net weight = gross − tare."
          initial={{
            tare_weight_kg: String(pick(weigh, ['tare_weight_kg']) ?? ''),
            gross_weight_kg: String(pick(weigh, ['gross_weight_kg']) ?? ''),
            lr_number: String(pick(weigh, ['lr_number']) ?? ''),
            lr_date: String(pick(weigh, ['lr_date']) ?? ymd()),
          }}
          fields={[
            { name: 'tare_weight_kg', label: 'Tare weight (kg)', type: 'money', required: true, positive: true },
            { name: 'gross_weight_kg', label: 'Gross weight (kg)', type: 'money', required: true, positive: true },
            { name: 'lr_number', label: 'LR number', placeholder: 'LR-2026-009' },
            { name: 'lr_date', label: 'LR date', type: 'date' },
          ]}
          validate={(v) => (n(v.gross_weight_kg) <= n(v.tare_weight_kg) ? 'Gross weight must be greater than tare weight.' : null)}
          summary={(v) => (
            <span>Net weight: <b className="font-mono">{n(v.gross_weight_kg) > n(v.tare_weight_kg) ? kg2(n(v.gross_weight_kg) - n(v.tare_weight_kg)) : '—'} kg</b></span>
          )}
          submitLabel="Save weighment"
          onClose={() => setWeigh(null)}
          onSubmit={async (p) => {
            await dispatchService.recordWeighmentLr(String(pick(weigh, ['id'])), p);
            setToast({ type: 'success', text: 'Weighment and LR recorded.' });
            refresh();
          }}
        />
      )}
      {verifying && verifying.step !== 'accounts' && (
        <FormModal
          title={`${VERIFY_STEPS.find((s) => s.step === verifying.step)?.label} check: ${dispatchNo(verifying.row)}`}
          subtitle={verifying.step === 'godown' ? 'Confirm the bags and godown loaded onto the truck.' : 'Confirm the outbound tare and gross weighment.'}
          fields={[{ name: 'notes', label: 'Notes', type: 'textarea' }]}
          submitLabel="Verify"
          onClose={() => setVerifying(null)}
          onSubmit={async (p) => {
            await dispatchService.verify(String(pick(verifying.row, ['id'])), verifying.step, p);
            setToast({ type: 'success', text: 'Verification saved.' });
            refresh();
          }}
        />
      )}
      {verifying && verifying.step === 'accounts' && (
        <FormModal
          title={`Payment check: ${dispatchNo(verifying.row)}`}
          subtitle="Enter the total received so far, or approve the dispatch on credit."
          initial={{
            payment_mode: String(pick(verifying.row, ['payment_mode']) ?? ''),
            advance_paid_amount: String(pick(verifying.row, ['advance_paid_amount']) ?? ''),
            credit_approved: 'false',
          }}
          fields={[
            { name: 'payment_mode', label: 'Payment mode', type: 'select', required: true, options: PAYMENT_MODES },
            { name: 'advance_paid_amount', label: 'Amount received (₹)', type: 'money', required: true },
            { name: 'credit_approved', label: 'Credit approved', type: 'select', required: true, options: [{ value: 'false', label: 'No' }, { value: 'true', label: 'Yes' }] },
            { name: 'notes', label: 'Notes', type: 'textarea' },
          ]}
          submitLabel="Verify payment"
          onClose={() => setVerifying(null)}
          onSubmit={async (p) => {
            await dispatchService.verify(String(pick(verifying.row, ['id'])), 'accounts', {
              ...p,
              advance_paid_amount: Number(p.advance_paid_amount),
              credit_approved: p.credit_approved === 'true',
            });
            setToast({ type: 'success', text: 'Payment verified.' });
            refresh();
          }}
        />
      )}
      {issuing && (
        <FormModal
          title={`Issue gate pass: ${dispatchNo(issuing)}`}
          subtitle="Needs godown, weighbridge and accounts verification. The gate guard is notified."
          fields={[]}
          submitLabel="Issue gate pass"
          onClose={() => setIssuing(null)}
          onSubmit={async () => {
            const id = String(pick(issuing, ['id']));
            await dispatchService.issueGatePass(id);
            setPassFor(id);
            refresh();
          }}
        />
      )}
      {passFor && <GatePassModal dispatchId={passFor} onClose={() => setPassFor(null)} />}
      {finalizing && (
        <FinalizeModal
          dispatch={finalizing}
          onClose={() => setFinalizing(null)}
          onDone={(res) => {
            const inv = pick(res, ['sales_invoice_id', 'invoice_id']);
            setToast({ type: 'success', text: `Dispatched.${inv ? ` Sales invoice #${String(inv)} created in Accounts.` : ''}` });
            refresh();
          }}
        />
      )}
      {viewing && <DetailModal title={viewing.title} subtitle={viewing.subtitle} data={viewing.data} onClose={() => setViewing(null)} />}
    </div>
  );
}

const orderLabel = (r: Row) =>
  [orderNo(r), pick(r, ['buyer_name', 'buyer.name']), pick(r, ['total_amount']) !== undefined ? formatINR(pick(r, ['total_amount']) as number) : undefined].filter(Boolean).join(' · ');

/* ------------------------------------------------------------------ orders tab */

function Orders({
  rows,
  loading,
  error,
  buyerOpts,
  onDispatch,
  onView,
}: {
  rows: Row[];
  loading: boolean;
  error: string;
  buyerOpts: { value: string; label: string }[];
  onDispatch: (orderId: string) => void;
  onView: (r: Row) => void;
}) {
  const [buyer, setBuyer] = useState('');
  const [status, setStatus] = useState('');
  const buyerName = useMemo(() => new Map(buyerOpts.map((b) => [b.value, b.label])), [buyerOpts]);
  const shown = rows
    .filter((r) => !buyer || String(pick(r, ['buyer_id', 'buyer.id'])) === buyer)
    .filter((r) => !status || String(pick(r, ['status'])) === status)
    .map((r) => ({ ...r, _buyer: pick(r, ['buyer_name', 'buyer.name']) ?? buyerName.get(String(pick(r, ['buyer_id']))) }));

  const cols: Col[] = [
    { header: 'Order', keys: ['order_number', 'order_no', 'so_number', 'id'], strong: true },
    { header: 'Buyer', keys: ['_buyer', 'buyer_id'] },
    { header: 'Created', keys: ['order_date', 'created_at'], kind: 'date' },
    { header: 'Expected dispatch', keys: ['expected_dispatch_date'] },
    { header: 'Total', keys: ['total_amount'], kind: 'money', strong: true },
    { header: 'Status', keys: ['status'], kind: 'badge' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Orders" value={shown.length} icon={<ClipboardList className="w-4 h-4" />} tone="sky" />
        <StatCard label="Open orders" value={shown.filter(isOpen).length} icon={<Truck className="w-4 h-4" />} tone="amber" />
        <StatCard label="Order value" value={formatINR(sum(shown, ['total_amount']))} icon={<FileText className="w-4 h-4" />} tone="emerald" />
      </div>
      <Panel
        title="Sales orders"
        actions={
          <>
            <FilterSelect label="Buyer" value={buyer} onChange={setBuyer} options={buyerOpts} />
            <FilterSelect label="Status" value={status} onChange={setStatus} options={distinct(rows, ['status'])} />
          </>
        }
      >
        <DataTable
          columns={cols}
          rows={shown}
          loading={loading}
          error={error}
          empty="No sales orders yet."
          exportName="sales-orders"
          actions={(r) => (
            <>
              <SmallButton onClick={() => onView(r)}>Details</SmallButton>
              {isOpen(r) && <SmallButton onClick={() => onDispatch(String(pick(r, ['id'])))}>Dispatch</SmallButton>}
            </>
          )}
        />
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ dispatches tab */

function Dispatches({
  office,
  steps,
  onVerify,
  onIssuePass,
  onViewPass,
  onWeigh,
  onFinalize,
  onView,
}: {
  office: boolean;
  steps: VerifyStep[];
  onVerify: (r: Row, step: VerifyStep) => void;
  onIssuePass: (r: Row) => void;
  onViewPass: (id: string) => void;
  onWeigh: (r: Row) => void;
  onFinalize: (r: Row) => void;
  onView: (r: Row) => void;
}) {
  const [status, setStatus] = useState('');
  const [manualId, setManualId] = useState('');
  const { data, loading, error } = useLoad(() => dispatchService.listDispatches(), []);
  const all = (data ?? []) as Row[];
  const rows = status ? all.filter((r) => String(pick(r, ['status'])) === status) : all;
  const cols: Col[] = [
    {
      header: 'Dispatch',
      keys: ['dispatch_number', 'dispatch_no', 'id'],
      strong: true,
      render: (r) => (
        <div className="whitespace-nowrap">
          <div>{String(pick(r, ['dispatch_number', 'dispatch_no', 'id']) ?? '—')}</div>
          <div className="text-[10px] font-medium text-slate-500">{String(pick(r, ['loading_slip_number']) ?? '')}</div>
        </div>
      ),
    },
    { header: 'Order', keys: ['order_number', 'sales_order_id'] },
    {
      header: 'Vehicle',
      keys: ['vehicle_number'],
      strong: true,
      render: (r) => (
        <div className="whitespace-nowrap">
          <div>{String(pick(r, ['vehicle_number']) ?? '—')}</div>
          <div className="text-[10px] font-medium text-slate-500">{String(pick(r, ['driver_name']) ?? '')}</div>
        </div>
      ),
    },
    { header: 'Loading slip', keys: ['loading_slip_number'], csvOnly: true },
    { header: 'Driver', keys: ['driver_name'], csvOnly: true },
    { header: 'Transporter', keys: ['transporter_name'], csvOnly: true },
    { header: 'LR', keys: ['lr_number'], csvOnly: true },
    { header: 'Net weight', keys: ['net_weight_kg'], kind: 'kg' },
    { header: 'Payment', keys: ['payment_status'], kind: 'badge' },
    {
      header: 'Checks',
      keys: ['_checks'],
      render: (r) => (
        <span className="flex gap-1">
          {VERIFY_STEPS.map(({ step, short }) => (
            <span
              key={step}
              title={`${short}: ${isVerified(r, step) ? 'verified' : 'pending'}`}
              className={`rounded-full border px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                isVerified(r, step)
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-200 text-slate-400 dark:border-slate-700'
              }`}
            >
              {isVerified(r, step) ? '✓ ' : ''}{short}
            </span>
          ))}
        </span>
      ),
    },
    { header: 'Gate pass', keys: ['gate_pass_number'], csvOnly: true },
    { header: 'Status', keys: ['status'], kind: 'badge' },
  ];
  return (
    <Panel
      title="Dispatches"
      actions={<FilterSelect label="Status" value={status} onChange={setStatus} options={distinct(all, ['status'])} />}
    >
      {!office && error && (
        // Fallback when this role may verify but may not list dispatches.
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input className={`${inputCls} !w-40`} inputMode="numeric" aria-label="Dispatch ID" placeholder="Dispatch ID" value={manualId} onChange={(e) => setManualId(e.target.value.replace(/\D/g, ''))} />
          {steps.map((step) => (
            <SmallButton key={step} disabled={!manualId} onClick={() => onVerify({ id: Number(manualId) }, step)}>
              Verify: {VERIFY_STEPS.find((s) => s.step === step)?.label}
            </SmallButton>
          ))}
          <SmallButton disabled={!manualId} onClick={() => onViewPass(manualId)}>Gate pass</SmallButton>
        </div>
      )}
      <DataTable
        columns={cols}
        rows={rows}
        loading={loading}
        error={error}
        empty="No dispatches yet. Create one from a sales order."
        exportName="dispatches"
        actions={(r) => (
          <div className="flex min-w-[200px] flex-wrap justify-end gap-1.5">
            <SmallButton onClick={() => onView(r)}>Slip</SmallButton>
            {isOpen(r) && !hasExited(r) && !passNo(r) && (
              <>
                {office && <SmallButton onClick={() => onWeigh(r)}>Weighment &amp; LR</SmallButton>}
                {VERIFY_STEPS.filter((s) => steps.includes(s.step) && !isVerified(r, s.step)).map((s) => (
                  <SmallButton key={s.step} onClick={() => onVerify(r, s.step)}>Verify {s.short.toLowerCase()}</SmallButton>
                ))}
                {office && <SmallButton onClick={() => onIssuePass(r)}>Issue gate pass</SmallButton>}
              </>
            )}
            {(passNo(r) || !('gate_pass_number' in r || 'gate_pass' in r)) && <SmallButton onClick={() => onViewPass(String(pick(r, ['id'])))}>Gate pass</SmallButton>}
            {office && isOpen(r) && <SmallButton onClick={() => onFinalize(r)}>Finalize</SmallButton>}
          </div>
        )}
      />
    </Panel>
  );
}

function FinalizeModal({ dispatch, onClose, onDone }: { dispatch: Row; onClose: () => void; onDone: (res: Row) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hasWeight = pick(dispatch, ['net_weight_kg']) !== undefined;
  const go = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await dispatchService.finalize(String(pick(dispatch, ['id']))));
      onClose();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={`Finalize ${dispatchNo(dispatch)}`} subtitle="Gate-out" onClose={onClose} size="sm">
      <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
        <p>This marks the dispatch as <b>DISPATCHED</b>, deducts the reserved finished stock, and automatically creates the sales invoice in Accounts. It cannot be undone.</p>
        {!hasExited(dispatch) && (
          <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3 py-2 text-amber-800 dark:text-amber-300 font-semibold">
            The gate guard has not verified this truck&apos;s exit yet.
          </p>
        )}
        {!hasWeight && (
          <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3 py-2 text-amber-800 dark:text-amber-300 font-semibold">
            No weighment recorded yet. Record tare / gross weight and the LR first unless you are sure.
          </p>
        )}
        <ErrorBanner text={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtnCls} disabled={busy}>Cancel</button>
          <PrimaryButton onClick={go} disabled={busy} icon={busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}>
            Finalize &amp; dispatch
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ create order */

interface Line {
  sku: string;
  bags: string;
  kg: string;
  rate: string;
  gst: string;
}
const blankLine = (): Line => ({ sku: '', bags: '', kg: '', rate: '', gst: '5.00' });

function OrderModal({ buyerOpts, buyerError, onClose, onSaved }: { buyerOpts: { value: string; label: string }[]; buyerError: string; onClose: () => void; onSaved: () => void }) {
  const [buyer, setBuyer] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<Line[]>([blankLine()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const items = useLoad(() => packagingService.listItems(), []);
  const types = useLoad(() => packagingService.listTypes(), []);
  const skuRows = (items.data ?? []) as Row[];
  const skuOf = (id: string) => skuRows.find((s) => String(s.id) === id);
  const bagWeight = (id: string) => {
    const it = skuOf(id);
    const nested = pick(it, ['packaging_type.bag_weight_kg', 'bag_weight_kg']);
    if (nested !== undefined) return n(nested);
    const t = (types.data ?? []).find((x) => String(x.id) === String(pick(it, ['packaging_type_id'])));
    return n(t?.bag_weight_kg);
  };

  const setLine = (i: number, patch: Partial<Line>) =>
    setLines((ls) =>
      ls.map((l, idx) => {
        if (idx !== i) return l;
        const next = { ...l, ...patch };
        // Picking a SKU fills the default rate; typing bags fills kg from the bag size (both stay editable).
        if (patch.sku !== undefined) {
          const r = pick(skuOf(patch.sku), ['default_rate_per_kg']);
          if (r !== undefined && !l.rate) next.rate = String(r);
        }
        if ((patch.bags !== undefined || patch.sku !== undefined) && n(next.bags) > 0 && bagWeight(next.sku) > 0) {
          next.kg = kg2(n(next.bags) * bagWeight(next.sku));
        }
        return next;
      }),
    );

  const lineTotal = (l: Line) => n(l.kg) * n(l.rate) * (1 + n(l.gst) / 100);
  const total = lines.reduce((s, l) => s + lineTotal(l), 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!buyer) return setError('Please select a buyer.');
    const used = lines.filter((l) => l.sku || l.bags || l.kg || l.rate);
    if (used.length === 0) return setError('Add at least one item.');
    for (const [i, l] of used.entries()) {
      const tag = `Item ${i + 1}`;
      if (!l.sku) return setError(`${tag}: choose a SKU.`);
      if (!Number.isInteger(Number(l.bags)) || n(l.bags) <= 0) return setError(`${tag}: bags must be a whole number greater than zero.`);
      if (!(n(l.kg) > 0)) return setError(`${tag}: weight (kg) must be greater than zero.`);
      if (!(n(l.rate) > 0)) return setError(`${tag}: rate must be greater than zero.`);
      if (!(n(l.gst) >= 0) || !Number.isFinite(Number(l.gst || '0'))) return setError(`${tag}: GST % must be zero or more.`);
    }
    setBusy(true);
    try {
      await dispatchService.createOrder({
        buyer_id: Number(buyer),
        ...(date ? { expected_dispatch_date: date } : {}),
        items: used.map((l) => ({
          finished_goods_id: Number(l.sku),
          ordered_bags: Number(l.bags),
          ordered_kg: l.kg.trim(),
          rate_per_kg: l.rate.trim(),
          gst_percent: (l.gst || '0').trim(),
        })),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Create sales order" subtitle="Line totals include GST." onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorBanner text={buyerError ? `Could not load buyers: ${buyerError}` : ''} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Buyer *">
            <select className={inputCls} value={buyer} onChange={(e) => setBuyer(e.target.value)}>
              <option value="">Select…</option>
              {buyerOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Expected dispatch date">
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Items</div>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end rounded-xl border border-slate-100 dark:border-slate-800 p-2.5">
              <div className="col-span-2 sm:col-span-4">
                <Field label={i === 0 ? 'SKU' : ''}>
                  <select className={inputCls} value={l.sku} onChange={(e) => setLine(i, { sku: e.target.value })}>
                    <option value="">Select SKU…</option>
                    {skuRows.map((s) => <option key={String(s.id)} value={String(s.id)}>{skuLabel(s)}</option>)}
                  </select>
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label={i === 0 ? 'Bags' : ''}>
                  <input className={inputCls} inputMode="numeric" value={l.bags} onChange={(e) => setLine(i, { bags: e.target.value })} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label={i === 0 ? 'Kg' : ''}>
                  <input className={inputCls} inputMode="decimal" value={l.kg} onChange={(e) => setLine(i, { kg: e.target.value })} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label={i === 0 ? '₹ / kg' : ''}>
                  <input className={inputCls} inputMode="decimal" value={l.rate} onChange={(e) => setLine(i, { rate: e.target.value })} />
                </Field>
              </div>
              <div className="sm:col-span-1">
                <Field label={i === 0 ? 'GST %' : ''}>
                  <input className={inputCls} inputMode="decimal" value={l.gst} onChange={(e) => setLine(i, { gst: e.target.value })} />
                </Field>
              </div>
              <div className="sm:col-span-1 flex sm:justify-end pb-1">
                <button
                  type="button"
                  aria-label="Remove item"
                  disabled={lines.length === 1}
                  onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="col-span-2 sm:col-span-12 text-[11px] text-slate-500 text-right">
                Line total (incl. GST): <b className="font-mono">{formatINR(lineTotal(l))}</b>
              </div>
            </div>
          ))}
          <button type="button" onClick={() => setLines((ls) => [...ls, blankLine()])} className="text-xs font-bold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Add item
          </button>
        </div>

        <Field label="Notes">
          <input className={inputCls} placeholder="Urgent dispatch" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-6 gap-y-1">
          <span>Total weight <b className="font-mono">{formatKg(lines.reduce((s, l) => s + n(l.kg), 0))}</b></span>
          <span>Order total <b className="font-mono">{formatINR(total)}</b></span>
        </div>
        <ErrorBanner text={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtnCls} disabled={busy}>Cancel</button>
          <PrimaryButton type="submit" disabled={busy} icon={busy ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}>Create order</PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
