'use client';

import React, { useState } from 'react';
import { AlertTriangle, FileText, HandCoins, Inbox, Link2, Plus, Receipt } from 'lucide-react';
import accountsService, { PAYMENT_MODES } from '../../../services/accountsService';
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

type Tab = 'receivables' | 'overdue' | 'invoices' | 'receipts';

const PENDING = ['pending_amount', 'balance_amount', 'pending'];
const UNALLOC = ['unallocated_amount', 'unallocated'];

export default function AccountsSales({ masters }: { masters: Masters }) {
  const [tab, setTab] = useState<Tab>('receivables');
  const [buyer, setBuyer] = useState('');
  const [settleOpen, setSettleOpen] = useState(false);
  const [receipt, setReceipt] = useState<Values | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [ledger, setLedger] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const { toast, setToast } = useToast();
  const refresh = () => setVersion((v) => v + 1);
  const buyers = partyOptions(masters.parties, 'BUYER');

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SubTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: 'receivables', label: 'Receivables', icon: <Inbox className="w-3.5 h-3.5" /> },
            { key: 'overdue', label: 'Overdue', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
            { key: 'invoices', label: 'Sales invoices', icon: <FileText className="w-3.5 h-3.5" /> },
            { key: 'receipts', label: 'Receipts', icon: <Receipt className="w-3.5 h-3.5" /> },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect label="Buyer" value={buyer} onChange={setBuyer} options={buyers} />
          {buyer && <SmallButton onClick={() => setLedger(Number(buyer))}>Buyer ledger</SmallButton>}
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setInvoiceOpen(true)}>
            New invoice
          </PrimaryButton>
          <PrimaryButton icon={<HandCoins className="w-4 h-4" />} onClick={() => setReceipt({ buyer_id: buyer })}>
            Record receipt
          </PrimaryButton>
          <PrimaryButton icon={<Link2 className="w-4 h-4" />} onClick={() => setSettleOpen(true)}>
            Settle
          </PrimaryButton>
        </div>
      </div>
      <ToastBar toast={toast} />

      {tab === 'receivables' && <Receivables key={`r${version}${buyer}`} buyer={buyer} onReceive={setReceipt} />}
      {tab === 'overdue' && <Overdue key={`o${version}${buyer}`} buyer={buyer} onReceive={setReceipt} />}
      {tab === 'invoices' && <Invoices key={`i${version}${buyer}`} buyer={buyer} />}
      {tab === 'receipts' && <Receipts key={`c${version}${buyer}`} buyer={buyer} />}

      {invoiceOpen && (
        <FormModal
          title="Create sales invoice"
          fields={[
            { name: 'buyer_id', label: 'Buyer', type: 'select', numeric: true, required: true, options: buyers },
            { name: 'item_name', label: 'Item', required: true, placeholder: 'Basmati Steam Rice' },
            { name: 'bags_count', label: 'Bags', type: 'int', positive: true },
            { name: 'weight_kg', label: 'Weight (kg)', type: 'money', required: true, positive: true },
            { name: 'rate_per_kg', label: 'Rate (₹ / kg)', type: 'money', required: true, positive: true },
            { name: 'gst_amount', label: 'GST amount (₹)', type: 'money' },
            { name: 'due_date', label: 'Due date', type: 'date', hint: 'Defaults from the buyer’s credit days if left blank.' },
            { name: 'notes', label: 'Notes', type: 'textarea' },
          ]}
          initial={{ buyer_id: buyer }}
          submitLabel="Create invoice"
          onClose={() => setInvoiceOpen(false)}
          summary={(v) => {
            const base = num(v.weight_kg) * num(v.rate_per_kg);
            return (
              <span>
                Taxable <b className="font-mono">{formatINR(base)}</b> + GST <b className="font-mono">{formatINR(num(v.gst_amount))}</b> = Invoice total{' '}
                <b className="font-mono">{formatINR(base + num(v.gst_amount))}</b>
              </span>
            );
          }}
          onSubmit={async (p) => {
            await accountsService.createInvoice(p);
            setToast({ type: 'success', text: 'Sales invoice created.' });
            refresh();
          }}
        />
      )}
      {receipt && <ReceiptForm masters={masters} initial={receipt} onClose={() => setReceipt(null)} onSaved={() => { setToast({ type: 'success', text: 'Receipt recorded.' }); refresh(); }} />}
      {settleOpen && <SettleForm onClose={() => setSettleOpen(false)} onSaved={() => { setToast({ type: 'success', text: 'Receipt settled against invoice.' }); refresh(); }} />}
      {ledger && <LedgerModal title="Buyer ledger" load={() => accountsService.salesLedger(ledger)} onClose={() => setLedger(null)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ forms */

function ReceiptForm({ masters, initial, onClose, onSaved }: { masters: Masters; initial: Values; onClose: () => void; onSaved: () => void }) {
  const { data: open } = useLoad(() => accountsService.receivables(), []);
  const bankMode = (v: Values) => !!v.payment_mode && v.payment_mode !== 'CASH';
  const fields: FieldDef[] = [
    { name: 'buyer_id', label: 'Buyer', type: 'select', numeric: true, required: true, options: partyOptions(masters.parties, 'BUYER') },
    {
      name: 'sales_invoice_id',
      label: 'Against invoice (optional)',
      type: 'select',
      numeric: true,
      full: true,
      hint: 'Pick an invoice to auto-settle, or leave blank to book an advance receipt.',
      options: (v) =>
        (open ?? [])
          .filter((r) => !v.buyer_id || String(pick(r, ['buyer_id', 'buyer.id'])) === v.buyer_id)
          .map((r) => ({
            value: String(pick(r, ['id', 'sales_invoice_id'])),
            label: `#${pick(r, ['invoice_number', 'invoice_no', 'id'])} · pending ${formatINR(pick(r, PENDING) as number)}`,
          })),
    },
    { name: 'payment_mode', label: 'Payment mode', type: 'select', options: opts(PAYMENT_MODES), required: true },
    { name: 'amount', label: 'Amount (₹)', type: 'money', required: true, positive: true },
    { name: 'bank_account_id', label: 'Received in bank account', type: 'select', numeric: true, required: bankMode, show: bankMode, options: bankOptions(masters.banks) },
    { name: 'utr_number', label: 'UTR / reference', show: bankMode },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ];
  return (
    <FormModal
      title="Record buyer receipt"
      fields={fields}
      initial={initial}
      submitLabel="Save receipt"
      onClose={onClose}
      derive={(next, changed): Values => {
        const out: Values = {};
        if (changed === 'buyer_id') out.sales_invoice_id = '';
        if (changed === 'sales_invoice_id' && next.sales_invoice_id && !next.amount) {
          const r = (open ?? []).find((x) => String(pick(x, ['id', 'sales_invoice_id'])) === next.sales_invoice_id);
          const p = r ? pick(r, PENDING) : undefined;
          if (p !== undefined) out.amount = String(p);
        }
        return out;
      }}
      onSubmit={async (p) => {
        await accountsService.createReceipt(p);
        onSaved();
      }}
    />
  );
}

function SettleForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { data: receipts } = useLoad(() => accountsService.listReceipts(), []);
  const { data: invoices } = useLoad(() => accountsService.receivables(), []);
  const unallocated = (receipts ?? []).filter((r) => num(pick(r, UNALLOC)) > 0);
  return (
    <FormModal
      title="Settle receipt against invoice"
      subtitle="Allocate an unallocated receipt to an open sales invoice"
      fields={[
        {
          name: 'receipt_voucher_id',
          label: 'Receipt voucher',
          type: 'select',
          numeric: true,
          required: true,
          full: true,
          options: unallocated.map((r) => ({
            value: String(pick(r, ['id', 'receipt_voucher_id'])),
            label: `#${pick(r, ['voucher_number', 'voucher_no', 'id'])} · ${pick(r, ['buyer_name', 'buyer.name']) ?? 'Buyer'} · unallocated ${formatINR(pick(r, UNALLOC) as number)}`,
          })),
          hint: unallocated.length ? undefined : 'No receipts with an unallocated balance.',
        },
        {
          name: 'sales_invoice_id',
          label: 'Sales invoice',
          type: 'select',
          numeric: true,
          required: true,
          full: true,
          options: (invoices ?? []).map((r) => ({
            value: String(pick(r, ['id', 'sales_invoice_id'])),
            label: `#${pick(r, ['invoice_number', 'invoice_no', 'id'])} · ${pick(r, ['buyer_name', 'buyer.name']) ?? ''} · pending ${formatINR(pick(r, PENDING) as number)}`,
          })),
        },
        { name: 'settled_amount', label: 'Amount to settle (₹)', type: 'money', required: true, positive: true },
      ]}
      derive={(next, changed): Values => {
        if ((changed === 'receipt_voucher_id' || changed === 'sales_invoice_id') && next.receipt_voucher_id && next.sales_invoice_id) {
          const r = unallocated.find((x) => String(pick(x, ['id', 'receipt_voucher_id'])) === next.receipt_voucher_id);
          const i = (invoices ?? []).find((x) => String(pick(x, ['id', 'sales_invoice_id'])) === next.sales_invoice_id);
          if (r && i) return { settled_amount: String(Math.min(num(pick(r, UNALLOC)), num(pick(i, PENDING)))) };
        }
        return {};
      }}
      submitLabel="Settle"
      onClose={onClose}
      onSubmit={async (p) => {
        await accountsService.settle(p);
        onSaved();
      }}
    />
  );
}

/* ------------------------------------------------------------------ lists */

function Receivables({ buyer, onReceive }: { buyer: string; onReceive: (v: Values) => void }) {
  const { data, loading, error } = useLoad(() => accountsService.receivables({ buyer_id: buyer }), []);
  const rows = data ?? [];
  const cols: Col[] = [
    { header: 'Invoice', keys: ['invoice_number', 'invoice_no', 'id'], strong: true },
    { header: 'Buyer', keys: ['buyer_name', 'buyer.name'] },
    { header: 'Date', keys: ['invoice_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Due', keys: ['due_date'], kind: 'date' },
    { header: 'Total', keys: ['total_amount', 'net_amount'], kind: 'money' },
    { header: 'Received', keys: ['received_amount', 'paid_amount', 'settled_amount'], kind: 'money' },
    { header: 'Pending', keys: PENDING, kind: 'money', strong: true },
    { header: 'Status', keys: ['status', 'payment_status'], kind: 'badge' },
    { header: 'Overdue', keys: ['days_overdue'], kind: 'days' },
  ];
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total to receive" value={formatINR(sum(rows, PENDING))} tone="amber" icon={<Inbox className="w-4 h-4" />} />
        <StatCard label="Open invoices" value={rows.length} tone="sky" icon={<FileText className="w-4 h-4" />} />
        <StatCard label="Overdue invoices" value={rows.filter((r) => num(pick(r, ['days_overdue'])) > 0).length} tone="rose" icon={<AlertTriangle className="w-4 h-4" />} />
      </div>
      <Panel title="Open receivables" subtitle="Unpaid and partly paid buyer invoices">
        <DataTable
          columns={cols}
          rows={rows}
          loading={loading}
          error={error}
          empty="No open receivables."
          exportName="receivables"
          actions={(r) => (
            <SmallButton
              onClick={() =>
                onReceive({
                  buyer_id: String(pick(r, ['buyer_id', 'buyer.id']) ?? ''),
                  sales_invoice_id: String(pick(r, ['id', 'sales_invoice_id']) ?? ''),
                  amount: String(pick(r, PENDING) ?? ''),
                })
              }
            >
              Receive
            </SmallButton>
          )}
        />
      </Panel>
    </>
  );
}

function Overdue({ buyer, onReceive }: { buyer: string; onReceive: (v: Values) => void }) {
  const { data, loading, error } = useLoad(() => accountsService.overdue({ buyer_id: buyer }), []);
  const rows = data ?? [];
  const cols: Col[] = [
    { header: 'Invoice', keys: ['invoice_number', 'invoice_no', 'id'], strong: true },
    { header: 'Buyer', keys: ['buyer_name', 'buyer.name'] },
    { header: 'Due date', keys: ['due_date'], kind: 'date' },
    { header: 'Pending', keys: PENDING, kind: 'money', strong: true },
    { header: 'Days overdue', keys: ['days_overdue'], kind: 'days' },
  ];
  return (
    <Panel title="Overdue invoices" subtitle={`Total overdue: ${formatINR(sum(rows, PENDING))}`}>
      <DataTable
        columns={cols}
        rows={rows}
        loading={loading}
        error={error}
        empty="No overdue invoices. 👍"
        exportName="overdue"
        actions={(r) => (
          <SmallButton onClick={() => onReceive({ buyer_id: String(pick(r, ['buyer_id', 'buyer.id']) ?? ''), sales_invoice_id: String(pick(r, ['id', 'sales_invoice_id']) ?? ''), amount: String(pick(r, PENDING) ?? '') })}>
            Receive
          </SmallButton>
        )}
      />
    </Panel>
  );
}

function Invoices({ buyer }: { buyer: string }) {
  const { data, loading, error } = useLoad(() => accountsService.listInvoices({ buyer_id: buyer }), []);
  const cols: Col[] = [
    { header: 'Invoice', keys: ['invoice_number', 'invoice_no', 'id'], strong: true },
    { header: 'Date', keys: ['invoice_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Buyer', keys: ['buyer_name', 'buyer.name'] },
    { header: 'Item', keys: ['item_name'] },
    { header: 'Bags', keys: ['bags_count'], kind: 'int' },
    { header: 'Weight', keys: ['weight_kg'], kind: 'kg' },
    { header: 'Rate', keys: ['rate_per_kg'], kind: 'money' },
    { header: 'GST', keys: ['gst_amount'], kind: 'money' },
    { header: 'Total', keys: ['total_amount'], kind: 'money', strong: true },
    { header: 'Pending', keys: PENDING, kind: 'money' },
    { header: 'Due', keys: ['due_date'], kind: 'date' },
    { header: 'Status', keys: ['status', 'payment_status'], kind: 'badge' },
  ];
  return (
    <Panel title="Sales invoices" subtitle="Credit invoices raised to buyers">
      <DataTable columns={cols} rows={data ?? []} loading={loading} error={error} empty="No sales invoices yet." exportName="sales-invoices" />
    </Panel>
  );
}

function Receipts({ buyer }: { buyer: string }) {
  const { data, loading, error } = useLoad(() => accountsService.listReceipts({ buyer_id: buyer }), []);
  const cols: Col[] = [
    { header: 'Voucher', keys: ['voucher_number', 'voucher_no', 'id'], strong: true },
    { header: 'Date', keys: ['receipt_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Buyer', keys: ['buyer_name', 'buyer.name'] },
    { header: 'Mode', keys: ['payment_mode'], kind: 'badge' },
    { header: 'Amount', keys: ['amount'], kind: 'money', strong: true },
    { header: 'Unallocated', keys: UNALLOC, kind: 'money' },
    { header: 'UTR', keys: ['utr_number'] },
  ];
  return (
    <Panel title="Buyer receipts" subtitle="Cash and bank receipts. Unallocated balance can be settled against invoices.">
      <DataTable columns={cols} rows={data ?? []} loading={loading} error={error} empty="No receipts recorded." exportName="receipts" />
    </Panel>
  );
}
