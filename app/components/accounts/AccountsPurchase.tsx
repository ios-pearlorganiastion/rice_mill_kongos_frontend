'use client';

import React, { useState } from 'react';
import { AlertTriangle, ArrowLeftRight, FileText, Plus, Wallet } from 'lucide-react';
import accountsService, {
  BANK_STATUSES,
  BILL_CATEGORIES,
  CATEGORY_PARTY_TYPE,
  PAYMENT_MODES,
  type BillCategory,
  type Row,
} from '../../../services/accountsService';
import {
  DataTable,
  FilterSelect,
  FormModal,
  LedgerModal,
  Panel,
  PrimaryButton,
  SmallButton,
  StatCard,
  SubTabs,
  ToastBar,
  bankOptions,
  formatINR,
  num,
  opts,
  partyOptions,
  pick,
  sum,
  useLoad,
  useToast,
  type Col,
  type FieldDef,
  type Values,
} from './AccountsUi';
import type { Masters } from './useMasters';

type Tab = 'bills' | 'payments' | 'rtgs' | 'payables';

const isFarmer = (v: Values) => v.bill_category === 'FARMER';
const catParty = (cat?: string) => (cat ? CATEGORY_PARTY_TYPE[cat as BillCategory] : undefined);

export default function AccountsPurchase({ masters }: { masters: Masters }) {
  const [tab, setTab] = useState<Tab>('payables');
  return (
    <div className="space-y-4">
      <SubTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'payables', label: 'Pending payables', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
          { key: 'bills', label: 'Purchase bills', icon: <FileText className="w-3.5 h-3.5" /> },
          { key: 'payments', label: 'Payments', icon: <Wallet className="w-3.5 h-3.5" /> },
          { key: 'rtgs', label: 'RTGS / NEFT register', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
        ]}
      />
      {tab === 'payables' && <Payables masters={masters} />}
      {tab === 'bills' && <Bills masters={masters} />}
      {tab === 'payments' && <Payments masters={masters} />}
      {tab === 'rtgs' && <RtgsRegister masters={masters} />}
    </div>
  );
}

/* ------------------------------------------------------------------ shared payment form */

export function PaymentForm({
  masters,
  initial,
  onClose,
  onSaved,
}: {
  masters: Masters;
  initial?: Values;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { data: bills } = useLoad(() => accountsService.listBills(), []);
  const open = (bills ?? []).filter((b) => num(pick(b, ['pending_amount', 'balance_amount', 'pending'])) > 0 || pick(b, ['pending_amount', 'balance_amount', 'pending']) === undefined);

  const bankMode = (v: Values) => !!v.payment_mode && v.payment_mode !== 'CASH';
  const fields: FieldDef[] = [
    { name: 'payment_category', label: 'Paying for', type: 'select', options: opts(BILL_CATEGORIES), required: true },
    {
      name: 'party_id',
      label: 'Party',
      type: 'select',
      numeric: true,
      required: true,
      options: (v) => partyOptions(masters.parties, catParty(v.payment_category)),
    },
    {
      name: 'purchase_bill_id',
      label: 'Against bill (optional)',
      type: 'select',
      numeric: true,
      full: true,
      hint: 'Leave blank for an advance / on-account payment.',
      options: (v) =>
        open
          .filter((b) => !v.party_id || String(pick(b, ['party_id', 'party.id'])) === v.party_id)
          .map((b) => ({
            value: String(pick(b, ['id'])),
            label: `#${pick(b, ['bill_number', 'bill_no', 'id'])} · pending ${formatINR(pick(b, ['pending_amount', 'balance_amount', 'net_amount', 'total_amount']) as number)}`,
          })),
    },
    { name: 'payment_mode', label: 'Payment mode', type: 'select', options: opts(PAYMENT_MODES), required: true },
    { name: 'amount', label: 'Amount (₹)', type: 'money', required: true, positive: true },
    {
      name: 'bank_account_id',
      label: 'Pay from bank account',
      type: 'select',
      numeric: true,
      required: bankMode,
      show: bankMode,
      options: bankOptions(masters.banks),
    },
    { name: 'bank_status', label: 'Bank status', type: 'select', options: opts(BANK_STATUSES), show: (v) => v.payment_mode === 'RTGS' || v.payment_mode === 'NEFT' || v.payment_mode === 'IMPS' },
    { name: 'utr_number', label: 'UTR number', show: (v) => ['RTGS', 'NEFT', 'IMPS', 'UPI'].includes(v.payment_mode), hint: 'Bank reference after the transfer.' },
    { name: 'beneficiary_account_no', label: 'Beneficiary account no.', show: (v) => ['RTGS', 'NEFT', 'IMPS'].includes(v.payment_mode) },
    { name: 'beneficiary_ifsc', label: 'Beneficiary IFSC', show: (v) => ['RTGS', 'NEFT', 'IMPS'].includes(v.payment_mode) },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ];

  const derive = (next: Values, changed: string): Values => {
    const out: Values = {};
    if (changed === 'payment_category' && next.party_id) {
      const p = masters.parties.find((x) => String(x.id) === next.party_id);
      if (p && p.party_type !== catParty(next.payment_category)) {
        out.party_id = '';
        out.purchase_bill_id = '';
      }
    }
    if (changed === 'party_id') out.purchase_bill_id = '';
    // Auto-fill beneficiary bank details for transfer modes (as per guide).
    if ((changed === 'party_id' || changed === 'payment_mode') && ['RTGS', 'NEFT', 'IMPS'].includes(next.payment_mode)) {
      const p = masters.parties.find((x) => String(x.id) === next.party_id);
      if (p) {
        out.beneficiary_account_no = String(p.account_number ?? '');
        out.beneficiary_ifsc = String(p.ifsc_code ?? '');
      }
    }
    if (changed === 'purchase_bill_id' && next.purchase_bill_id && !next.amount) {
      const b = open.find((x) => String(pick(x, ['id'])) === next.purchase_bill_id);
      const pending = b ? pick(b, ['pending_amount', 'balance_amount']) : undefined;
      if (pending !== undefined) out.amount = String(pending);
    }
    return out;
  };

  return (
    <FormModal
      title="Record payment"
      subtitle="Cash, RTGS, NEFT, IMPS, UPI or cheque"
      fields={fields}
      initial={initial}
      derive={derive}
      submitLabel="Save payment"
      onClose={onClose}
      onSubmit={async (p) => {
        await accountsService.createPayment(p);
        onSaved();
      }}
    />
  );
}

/* ------------------------------------------------------------------ Pending payables */

function Payables({ masters }: { masters: Masters }) {
  const [cat, setCat] = useState('');
  const [pay, setPay] = useState<Values | null>(null);
  const [ledger, setLedger] = useState<{ id: number } | null>(null);
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.pendingPayables({ category: cat }), [cat]);
  const rows = data ?? [];
  const total = sum(rows, ['pending_amount', 'balance_amount', 'pending']);
  const old = rows.filter((r) => num(pick(r, ['age_days'])) > 30).length;

  const cols: Col[] = [
    { header: 'Bill', keys: ['bill_number', 'bill_no', 'id'], strong: true },
    { header: 'Party', keys: ['party_name', 'party.name'] },
    { header: 'Category', keys: ['bill_category', 'category'], kind: 'badge' },
    { header: 'Bill date', keys: ['bill_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Net amount', keys: ['net_amount', 'total_amount'], kind: 'money' },
    { header: 'Paid', keys: ['paid_amount'], kind: 'money' },
    { header: 'Pending', keys: ['pending_amount', 'balance_amount'], kind: 'money', strong: true },
    { header: 'Status', keys: ['status', 'payment_status'], kind: 'badge' },
    { header: 'Age', keys: ['age_days'], kind: 'age' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total payable" value={formatINR(total)} tone="rose" icon={<Wallet className="w-4 h-4" />} />
        <StatCard label="Open bills" value={rows.length} tone="amber" icon={<FileText className="w-4 h-4" />} />
        <StatCard label="Older than 30 days" value={old} tone={old ? 'rose' : 'emerald'} icon={<AlertTriangle className="w-4 h-4" />} />
      </div>
      <Panel
        title="Pending payables"
        subtitle="Unpaid and partly paid bills. Age: green 0–15 days, amber 16–30, red 30+"
        actions={<FilterSelect label="Category" value={cat} onChange={setCat} options={opts(BILL_CATEGORIES)} />}
      >
        <ToastBar toast={toast} />
        <DataTable
          columns={cols}
          rows={rows}
          loading={loading}
          error={error}
          empty="Nothing pending — all bills are paid. 🎉"
          exportName="pending-payables"
          actions={(r) => {
            const partyId = String(pick(r, ['party_id', 'party.id']) ?? '');
            return (
              <>
                {partyId && <SmallButton onClick={() => setLedger({ id: Number(partyId) })}>Ledger</SmallButton>}
                <SmallButton
                  onClick={() =>
                    setPay({
                      payment_category: String(pick(r, ['bill_category', 'category']) ?? ''),
                      party_id: partyId,
                      purchase_bill_id: String(pick(r, ['id', 'bill_id']) ?? ''),
                      amount: String(pick(r, ['pending_amount', 'balance_amount']) ?? ''),
                    })
                  }
                >
                  Pay
                </SmallButton>
              </>
            );
          }}
        />
      </Panel>
      {pay && (
        <PaymentForm
          masters={masters}
          initial={pay}
          onClose={() => setPay(null)}
          onSaved={() => {
            setToast({ type: 'success', text: 'Payment recorded.' });
            reload();
          }}
        />
      )}
      {ledger && <LedgerModal title="Payable ledger" load={() => accountsService.purchaseLedger(ledger.id)} onClose={() => setLedger(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Bills */

function Bills({ masters }: { masters: Masters }) {
  const [party, setParty] = useState('');
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState(false);
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.listBills({ party_id: party, category: cat }), [party, cat]);

  const fields: FieldDef[] = [
    { name: 'bill_category', label: 'Bill type', type: 'select', options: opts(BILL_CATEGORIES), required: true },
    {
      name: 'party_id',
      label: 'Party',
      type: 'select',
      numeric: true,
      required: true,
      options: (v) => partyOptions(masters.parties, catParty(v.bill_category)),
    },
    {
      name: 'inward_invoice_id',
      label: 'Inward invoice ID',
      type: 'int',
      show: isFarmer,
      hint: 'Optional. If given, weight, rate and total are pulled from the gate settlement automatically.',
    },
    { name: 'quantity_kg', label: 'Quantity (kg)', type: 'money', show: (v) => isFarmer(v) && !v.inward_invoice_id, hint: 'Manual bill: quantity × rate.' },
    { name: 'rate_per_kg', label: 'Rate (₹ / kg)', type: 'money', show: (v) => isFarmer(v) && !v.inward_invoice_id },
    { name: 'gross_amount', label: 'Gross amount (₹)', type: 'money', positive: true, required: (v) => !!v.bill_category && !isFarmer(v), show: (v) => !!v.bill_category && !isFarmer(v) },
    { name: 'tds_amount', label: 'TDS (₹)', type: 'money' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ];

  const cols: Col[] = [
    { header: 'Bill', keys: ['bill_number', 'bill_no', 'id'], strong: true },
    { header: 'Date', keys: ['bill_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Party', keys: ['party_name', 'party.name'] },
    { header: 'Category', keys: ['bill_category', 'category'], kind: 'badge' },
    { header: 'Qty', keys: ['quantity_kg', 'net_weight_kg'], kind: 'kg' },
    { header: 'Rate', keys: ['rate_per_kg'], kind: 'money' },
    { header: 'Gross', keys: ['gross_amount', 'total_amount'], kind: 'money' },
    { header: 'TDS', keys: ['tds_amount'], kind: 'money' },
    { header: 'Net', keys: ['net_amount'], kind: 'money', strong: true },
    { header: 'Pending', keys: ['pending_amount', 'balance_amount'], kind: 'money' },
    { header: 'Status', keys: ['status', 'payment_status'], kind: 'badge' },
  ];

  return (
    <Panel
      title="Purchase bills"
      subtitle="Farmer, transport, commission and vendor bills"
      actions={
        <>
          <FilterSelect label="Party" value={party} onChange={setParty} options={partyOptions(masters.parties).filter((o) => !!o.value)} />
          <FilterSelect label="Category" value={cat} onChange={setCat} options={opts(BILL_CATEGORIES)} />
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
            New bill
          </PrimaryButton>
        </>
      }
    >
      <ToastBar toast={toast} />
      <DataTable columns={cols} rows={data ?? []} loading={loading} error={error} empty="No purchase bills yet." exportName="purchase-bills" />
      {open && (
        <FormModal
          title="Create purchase bill"
          fields={fields}
          submitLabel="Create bill"
          onClose={() => setOpen(false)}
          validate={(v) => {
            if (isFarmer(v) && !v.inward_invoice_id && !(v.quantity_kg && v.rate_per_kg))
              return 'For a farmer bill, enter an Inward invoice ID or both Quantity and Rate.';
            return null;
          }}
          summary={(v) => {
            const gross = isFarmer(v) && !v.inward_invoice_id ? num(v.quantity_kg) * num(v.rate_per_kg) : num(v.gross_amount);
            if (isFarmer(v) && v.inward_invoice_id) return 'Amount will be taken from the inward settlement.';
            return (
              <span>
                Gross <b className="font-mono">{formatINR(gross)}</b> − TDS <b className="font-mono">{formatINR(num(v.tds_amount))}</b> = Net payable{' '}
                <b className="font-mono">{formatINR(gross - num(v.tds_amount))}</b>
              </span>
            );
          }}
          onSubmit={async (p) => {
            await accountsService.createBill(p);
            setToast({ type: 'success', text: 'Purchase bill created.' });
            reload();
          }}
        />
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Payments */

function Payments({ masters }: { masters: Masters }) {
  const [cat, setCat] = useState('');
  const [party, setParty] = useState('');
  const [open, setOpen] = useState(false);
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.listPayments({ category: cat, party_id: party }), [cat, party]);
  const cols: Col[] = [
    { header: 'Voucher', keys: ['voucher_number', 'voucher_no', 'id'], strong: true },
    { header: 'Date', keys: ['payment_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Party', keys: ['party_name', 'party.name'] },
    { header: 'Category', keys: ['payment_category', 'category'], kind: 'badge' },
    { header: 'Mode', keys: ['payment_mode'], kind: 'badge' },
    { header: 'Amount', keys: ['amount'], kind: 'money', strong: true },
    { header: 'UTR', keys: ['utr_number'] },
    { header: 'Bank status', keys: ['bank_status'], kind: 'badge' },
  ];
  return (
    <Panel
      title="Payment vouchers"
      subtitle="All payments made to farmers, transporters, agents and vendors"
      actions={
        <>
          <FilterSelect label="Party" value={party} onChange={setParty} options={partyOptions(masters.parties)} />
          <FilterSelect label="Category" value={cat} onChange={setCat} options={opts(BILL_CATEGORIES)} />
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
            Record payment
          </PrimaryButton>
        </>
      }
    >
      <ToastBar toast={toast} />
      <DataTable columns={cols} rows={(data ?? []) as Row[]} loading={loading} error={error} empty="No payments recorded." exportName="payments" />
      {open && (
        <PaymentForm
          masters={masters}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setToast({ type: 'success', text: 'Payment recorded.' });
            reload();
          }}
        />
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ RTGS / NEFT */

function RtgsRegister({ masters }: { masters: Masters }) {
  const [party, setParty] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error } = useLoad(() => accountsService.listRtgsNeft({ party_id: party, bank_status: status }), [party, status]);
  const cols: Col[] = [
    { header: 'Date', keys: ['payment_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Farmer / party', keys: ['party_name', 'party.name'], strong: true },
    { header: 'Mode', keys: ['payment_mode'], kind: 'badge' },
    { header: 'Amount', keys: ['amount'], kind: 'money', strong: true },
    { header: 'UTR', keys: ['utr_number'] },
    { header: 'Beneficiary A/c', keys: ['beneficiary_account_no'] },
    { header: 'IFSC', keys: ['beneficiary_ifsc'] },
    { header: 'Status', keys: ['bank_status'], kind: 'badge' },
  ];
  return (
    <Panel
      title="RTGS / NEFT register"
      subtitle="Bank transfers with UTR, IFSC and clearing status"
      actions={
        <>
          <FilterSelect label="Party" value={party} onChange={setParty} options={partyOptions(masters.parties)} />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={opts(BANK_STATUSES)} />
        </>
      }
    >
      <DataTable columns={cols} rows={data ?? []} loading={loading} error={error} empty="No RTGS / NEFT transfers yet." exportName="rtgs-neft" />
    </Panel>
  );
}
