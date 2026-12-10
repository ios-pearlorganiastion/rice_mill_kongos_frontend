'use client';

import React, { useState } from 'react';
import { CheckCheck, Landmark, Plus, ShoppingBag, Wallet, Zap } from 'lucide-react';
import accountsService, { EXPENSE_CATEGORIES } from '../../../services/accountsService';
import {
  DataTable,
  FilterSelect,
  FormModal,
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
  pick,
  useLoad,
  useToast,
  type Col,
  type FieldDef,
  type Values,
} from './AccountsUi';
import type { Masters } from './useMasters';

type Tab = 'petty' | 'counter' | 'bank' | 'recon' | 'expenses';

export default function AccountsGeneral({ masters }: { masters: Masters }) {
  const [tab, setTab] = useState<Tab>('petty');
  return (
    <div className="space-y-4">
      <SubTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'petty', label: 'Petty cash', icon: <Wallet className="w-3.5 h-3.5" /> },
          { key: 'counter', label: 'Counter sales', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
          { key: 'bank', label: 'Bank deposits & withdrawals', icon: <Landmark className="w-3.5 h-3.5" /> },
          { key: 'recon', label: 'Bank reconciliation', icon: <CheckCheck className="w-3.5 h-3.5" /> },
          { key: 'expenses', label: 'Expenses', icon: <Zap className="w-3.5 h-3.5" /> },
        ]}
      />
      {tab === 'petty' && <PettyCash masters={masters} />}
      {tab === 'counter' && <CounterSales />}
      {tab === 'bank' && <BankTxns masters={masters} />}
      {tab === 'recon' && <Reconciliation masters={masters} />}
      {tab === 'expenses' && <Expenses masters={masters} />}
    </div>
  );
}

/* ------------------------------------------------------------------ Petty cash */

function PettyCash({ masters }: { masters: Masters }) {
  const [open, setOpen] = useState<Values | null>(null);
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.pettyCash(), []);
  const cols: Col[] = [
    { header: 'Date', keys: ['entry_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Type', keys: ['entry_type'], kind: 'badge' },
    { header: 'Source', keys: ['source_mode'] },
    { header: 'Paid to', keys: ['paid_to'] },
    { header: 'Description', keys: ['description'] },
    { header: 'Amount', keys: ['amount'], kind: 'money', strong: true },
    { header: 'Balance', keys: ['balance_after', 'running_balance', 'balance'], kind: 'money' },
  ];
  const fields: FieldDef[] = [
    { name: 'entry_type', label: 'Entry type', type: 'select', required: true, options: [{ value: 'TOP_UP', label: 'Top-up (add cash)' }, { value: 'EXPENSE', label: 'Expense (spend cash)' }] },
    { name: 'amount', label: 'Amount (₹)', type: 'money', required: true, positive: true },
    { name: 'source_mode', label: 'Top-up from', type: 'select', required: (v) => v.entry_type === 'TOP_UP', show: (v) => v.entry_type === 'TOP_UP', options: [{ value: 'CASH', label: 'Cash in hand' }, { value: 'BANK', label: 'Bank' }] },
    { name: 'bank_account_id', label: 'Bank account', type: 'select', numeric: true, required: true, show: (v) => v.entry_type === 'TOP_UP' && v.source_mode === 'BANK', options: bankOptions(masters.banks) },
    { name: 'paid_to', label: 'Paid to', show: (v) => v.entry_type === 'EXPENSE', placeholder: 'Local Tea & Stationery' },
    { name: 'description', label: 'Description', type: 'textarea' },
  ];
  const bal = num(data?.current_balance);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Petty cash balance" value={formatINR(bal)} tone={bal < 0 ? 'rose' : 'emerald'} icon={<Wallet className="w-4 h-4" />} hint="Live balance" />
      </div>
      <Panel
        title="Petty cash book"
        actions={
          <>
            <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen({ entry_type: 'TOP_UP', source_mode: 'CASH' })}>
              Top up
            </PrimaryButton>
            <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen({ entry_type: 'EXPENSE' })}>
              Add expense
            </PrimaryButton>
          </>
        }
      >
        <ToastBar toast={toast} />
        <DataTable columns={cols} rows={data?.entries ?? []} loading={loading} error={error} empty="No petty cash entries." exportName="petty-cash" />
      </Panel>
      {open && (
        <FormModal
          title={open.entry_type === 'TOP_UP' ? 'Petty cash top-up' : 'Petty cash expense'}
          fields={fields}
          initial={open}
          submitLabel="Save entry"
          onClose={() => setOpen(null)}
          validate={(v) => (v.entry_type === 'EXPENSE' && num(v.amount) > bal ? `Amount exceeds the petty cash balance of ${formatINR(bal)}.` : null)}
          onSubmit={async (p) => {
            await accountsService.createPettyCash(p);
            setToast({ type: 'success', text: 'Petty cash entry saved.' });
            reload();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Counter sales */

function CounterSales() {
  const [open, setOpen] = useState(false);
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.listCounterSales(), []);
  const cols: Col[] = [
    { header: 'Date', keys: ['sale_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Customer', keys: ['customer_name'], strong: true },
    { header: 'Phone', keys: ['customer_phone'] },
    { header: 'Item', keys: ['item_name'] },
    { header: 'Bags', keys: ['bags_count'], kind: 'int' },
    { header: 'Weight', keys: ['weight_kg'], kind: 'kg' },
    { header: 'Rate', keys: ['rate_per_kg'], kind: 'money' },
    { header: 'Mode', keys: ['payment_mode'], kind: 'badge' },
    { header: 'Total', keys: ['total_amount', 'amount'], kind: 'money', strong: true },
  ];
  return (
    <Panel
      title="Counter sales"
      subtitle="Walk-in retail sales paid by cash, UPI or bank"
      actions={
        <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
          New counter sale
        </PrimaryButton>
      }
    >
      <ToastBar toast={toast} />
      <DataTable columns={cols} rows={data ?? []} loading={loading} error={error} empty="No counter sales yet." exportName="counter-sales" />
      {open && (
        <FormModal
          title="New counter sale"
          fields={[
            { name: 'customer_name', label: 'Customer name', placeholder: 'Walk-in Customer' },
            { name: 'customer_phone', label: 'Phone' },
            { name: 'item_name', label: 'Item', required: true, placeholder: 'Broken Rice' },
            { name: 'bags_count', label: 'Bags', type: 'int' },
            { name: 'weight_kg', label: 'Weight (kg)', type: 'money', required: true, positive: true },
            { name: 'rate_per_kg', label: 'Rate (₹ / kg)', type: 'money', required: true, positive: true },
            { name: 'payment_mode', label: 'Payment mode', type: 'select', required: true, options: opts(['CASH', 'UPI', 'BANK']) },
          ]}
          initial={{ payment_mode: 'CASH', customer_name: 'Walk-in Customer' }}
          submitLabel="Save sale"
          onClose={() => setOpen(false)}
          summary={(v) => (
            <span>
              Bill total <b className="font-mono">{formatINR(num(v.weight_kg) * num(v.rate_per_kg))}</b>
            </span>
          )}
          onSubmit={async (p) => {
            await accountsService.createCounterSale(p);
            setToast({ type: 'success', text: 'Counter sale saved.' });
            reload();
          }}
        />
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Bank deposits / withdrawals */

function BankTxns({ masters }: { masters: Masters }) {
  const [bank, setBank] = useState('');
  const [type, setType] = useState('');
  const [open, setOpen] = useState<Values | null>(null);
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.listBankTxns({ bank_account_id: bank, txn_type: type }), [bank, type]);
  const cols: Col[] = [
    { header: 'Date', keys: ['txn_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Bank', keys: ['bank_name', 'bank_account_name', 'bank_account.account_name'] },
    { header: 'Type', keys: ['txn_type'], kind: 'badge' },
    { header: 'Amount', keys: ['amount'], kind: 'money', strong: true },
    { header: 'Reference', keys: ['reference_no'] },
    { header: 'Description', keys: ['description'] },
    { header: 'Reconciled', keys: ['is_reconciled', 'reconciled'], kind: 'badge' },
  ];
  return (
    <Panel
      title="Bank deposits & withdrawals"
      subtitle="Cash ⇄ bank contra entries"
      actions={
        <>
          <FilterSelect label="Bank" value={bank} onChange={setBank} options={bankOptions(masters.banks)} />
          <FilterSelect label="Type" value={type} onChange={setType} options={opts(['DEPOSIT', 'WITHDRAWAL'])} />
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen({ txn_type: 'DEPOSIT', bank_account_id: bank })}>
            New entry
          </PrimaryButton>
        </>
      }
    >
      <ToastBar toast={toast} />
      <DataTable columns={cols} rows={data ?? []} loading={loading} error={error} empty="No bank transactions." exportName="bank-transactions" />
      {open && (
        <FormModal
          title="Bank deposit / withdrawal"
          fields={[
            { name: 'txn_type', label: 'Type', type: 'select', required: true, options: [{ value: 'DEPOSIT', label: 'Deposit (cash → bank)' }, { value: 'WITHDRAWAL', label: 'Withdrawal (bank → cash)' }] },
            { name: 'bank_account_id', label: 'Bank account', type: 'select', numeric: true, required: true, options: bankOptions(masters.banks) },
            { name: 'amount', label: 'Amount (₹)', type: 'money', required: true, positive: true },
            { name: 'reference_no', label: 'Reference no.', placeholder: 'DEP-001' },
            { name: 'description', label: 'Description', type: 'textarea' },
          ]}
          initial={open}
          submitLabel="Save entry"
          onClose={() => setOpen(null)}
          onSubmit={async (p) => {
            await accountsService.createBankTxn(p);
            setToast({ type: 'success', text: 'Bank transaction saved.' });
            reload();
          }}
        />
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Reconciliation */

function Reconciliation({ masters }: { masters: Masters }) {
  const [bank, setBank] = useState('');
  const [pendingOnly, setPendingOnly] = useState(true);
  const [target, setTarget] = useState<{ type: string; id: string; label: string } | null>(null);
  const { toast, setToast } = useToast();
  // Guide: reconciled_only=false lists everything still open; true lists already reconciled items.
  const { data, loading, error, reload } = useLoad(
    () => accountsService.listReconciliation({ bank_account_id: bank, reconciled_only: !pendingOnly }),
    [bank, pendingOnly],
  );
  const cols: Col[] = [
    { header: 'Date', keys: ['txn_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Type', keys: ['record_type', 'txn_type', 'type'], kind: 'badge' },
    { header: 'Reference', keys: ['reference_no', 'utr_number', 'description'] },
    { header: 'Amount', keys: ['amount'], kind: 'money', strong: true },
    { header: 'Statement ref', keys: ['bank_statement_ref'] },
    { header: 'Reconciled', keys: ['is_reconciled', 'reconciled'], kind: 'badge' },
  ];
  return (
    <Panel
      title="Bank reconciliation"
      subtitle="Match each bank item with your statement and record the statement reference"
      actions={
        <>
          <FilterSelect label="Bank" value={bank} onChange={setBank} options={bankOptions(masters.banks)} />
          <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 cursor-pointer">
            <input type="checkbox" checked={pendingOnly} onChange={(e) => setPendingOnly(e.target.checked)} />
            Show unreconciled only
          </label>
        </>
      }
    >
      <ToastBar toast={toast} />
      <DataTable
        columns={cols}
        rows={data ?? []}
        loading={loading}
        error={error}
        empty={pendingOnly ? 'Everything is reconciled. ✅' : 'No reconciled records.'}
        exportName="reconciliation"
        actions={(r) => {
          const done = pick(r, ['is_reconciled', 'reconciled']) === true;
          if (done) return null;
          return (
            <SmallButton
              onClick={() =>
                setTarget({
                  type: String(pick(r, ['record_type', 'type']) ?? 'BANK_TRANSACTION'),
                  id: String(pick(r, ['record_id', 'id']) ?? ''),
                  label: `${pick(r, ['reference_no', 'description']) ?? 'Item'} · ${formatINR(pick(r, ['amount']) as number)}`,
                })
              }
            >
              Reconcile
            </SmallButton>
          );
        }}
      />
      {target && (
        <FormModal
          title="Mark as reconciled"
          subtitle={target.label}
          fields={[{ name: 'bank_statement_ref', label: 'Bank statement reference', required: true, full: true, placeholder: 'SBI-STMT-DEC-01' }]}
          submitLabel="Mark reconciled"
          onClose={() => setTarget(null)}
          onSubmit={async (p) => {
            await accountsService.reconcile({ record_type: target.type, record_id: Number(target.id), ...p });
            setToast({ type: 'success', text: 'Marked as reconciled.' });
            reload();
          }}
        />
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ Expenses */

function Expenses({ masters }: { masters: Masters }) {
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState(false);
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.listExpenses({ category: cat }), [cat]);
  const bankMode = (v: Values) => !!v.payment_mode && v.payment_mode !== 'CASH';
  const cols: Col[] = [
    { header: 'Date', keys: ['expense_date', 'date', 'created_at'], kind: 'date' },
    { header: 'Category', keys: ['category'], kind: 'badge' },
    { header: 'Vendor', keys: ['vendor_name'], strong: true },
    { header: 'Bill ref', keys: ['bill_reference'] },
    { header: 'Mode', keys: ['payment_mode'], kind: 'badge' },
    { header: 'Amount', keys: ['amount'], kind: 'money', strong: true },
    { header: 'Description', keys: ['description'] },
  ];
  const fields: FieldDef[] = [
    { name: 'category', label: 'Category', type: 'select', required: true, options: opts(EXPENSE_CATEGORIES) },
    { name: 'vendor_name', label: 'Vendor / payee', placeholder: 'State Power Corp' },
    { name: 'bill_reference', label: 'Bill reference', placeholder: 'ELEC-2026-12' },
    { name: 'attendance_statement_id', label: 'Attendance statement ID', type: 'int', show: (v) => v.category === 'LABOUR', hint: 'Optional — link this payout to an HR / Attendance statement.' },
    { name: 'amount', label: 'Amount (₹)', type: 'money', required: true, positive: true },
    { name: 'payment_mode', label: 'Paid by', type: 'select', required: true, options: opts(['CASH', 'BANK', 'UPI']) },
    { name: 'bank_account_id', label: 'Bank account', type: 'select', numeric: true, required: bankMode, show: bankMode, options: bankOptions(masters.banks) },
    { name: 'description', label: 'Description', type: 'textarea' },
  ];
  return (
    <Panel
      title="Operating expenses"
      subtitle="Electricity, labour, maintenance and other mill expenses"
      actions={
        <>
          <FilterSelect label="Category" value={cat} onChange={setCat} options={opts(EXPENSE_CATEGORIES)} />
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
            New expense
          </PrimaryButton>
        </>
      }
    >
      <ToastBar toast={toast} />
      <DataTable columns={cols} rows={data ?? []} loading={loading} error={error} empty="No expenses recorded." exportName="expenses" />
      {open && (
        <FormModal
          title="Record expense"
          fields={fields}
          initial={{ payment_mode: 'CASH' }}
          submitLabel="Save expense"
          onClose={() => setOpen(false)}
          onSubmit={async (p) => {
            await accountsService.createExpense(p);
            setToast({ type: 'success', text: 'Expense saved.' });
            reload();
          }}
        />
      )}
    </Panel>
  );
}

