'use client';

import React, { useEffect, useState } from 'react';
import { Building2, ListTree, Plus, Users } from 'lucide-react';
import accountsService, { COA_TYPES, PARTY_TYPES, type Party } from '../../../services/accountsService';
import {
  DataTable,
  FilterSelect,
  FormModal,
  LedgerModal,
  Panel,
  PrimaryButton,
  SmallButton,
  SubTabs,
  ToastBar,
  opts,
  strVals,
  useLoad,
  useToast,
  type Col,
  type FieldDef,
  type Values,
} from './AccountsUi';
import type { Masters } from './useMasters';

type Tab = 'parties' | 'banks' | 'coa';

const isBuyer = (v: Values) => v.party_type === 'BUYER';

const partyFields = (editing: boolean): FieldDef[] => [
  { name: 'name', label: 'Party name', required: true, full: true },
  { name: 'party_type', label: 'Party type', type: 'select', options: opts(PARTY_TYPES), required: true, disabled: editing },
  { name: 'phone', label: 'Phone' },
  { name: 'address', label: 'Address', type: 'textarea' },
  // Bank details power the RTGS/NEFT auto-fill for payments.
  { name: 'bank_name', label: 'Bank name', show: (v) => !!v.party_type && !isBuyer(v) },
  { name: 'account_number', label: 'Account number', show: (v) => !!v.party_type && !isBuyer(v) },
  { name: 'ifsc_code', label: 'IFSC code', show: (v) => !!v.party_type && !isBuyer(v), hint: 'Used to auto-fill RTGS / NEFT payment forms.' },
  { name: 'gstin', label: 'GSTIN', show: isBuyer },
  { name: 'credit_days', label: 'Credit days', type: 'int', show: isBuyer, hint: 'Drives overdue tracking.' },
  { name: 'credit_limit', label: 'Credit limit (₹)', type: 'money', show: isBuyer },
];

const PARTY_COLS: Col[] = [
  { header: 'Name', keys: ['name'], strong: true },
  { header: 'Type', keys: ['party_type'], kind: 'badge' },
  { header: 'Phone', keys: ['phone'] },
  { header: 'Bank', keys: ['bank_name'] },
  { header: 'IFSC', keys: ['ifsc_code'] },
  { header: 'GSTIN', keys: ['gstin'] },
  { header: 'Credit days', keys: ['credit_days'], kind: 'int' },
  { header: 'Credit limit', keys: ['credit_limit'], kind: 'money' },
];

export default function AccountsMasters({ masters }: { masters: Masters }) {
  const [tab, setTab] = useState<Tab>('parties');
  return (
    <div className="space-y-4">
      <SubTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'parties', label: 'Parties', icon: <Users className="w-3.5 h-3.5" /> },
          { key: 'banks', label: 'Bank accounts', icon: <Building2 className="w-3.5 h-3.5" /> },
          { key: 'coa', label: 'Chart of accounts', icon: <ListTree className="w-3.5 h-3.5" /> },
        ]}
      />
      {tab === 'parties' && <Parties masters={masters} />}
      {tab === 'banks' && <Banks masters={masters} />}
      {tab === 'coa' && <Coa />}
    </div>
  );
}

function Parties({ masters }: { masters: Masters }) {
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState<{ edit?: Party } | null>(null);
  const [ledger, setLedger] = useState<Party | null>(null);
  const { toast, setToast } = useToast();

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);

  const { data, loading, error, reload } = useLoad(() => accountsService.listParties({ party_type: type, search: q }), [type, q]);

  const save = async (payload: Record<string, unknown>) => {
    const edit = modal?.edit;
    if (edit) {
      // PATCH only what changed
      const changed: Record<string, unknown> = {};
      Object.entries(payload).forEach(([k, v]) => {
        if (String(edit[k] ?? '') !== String(v)) changed[k] = v;
      });
      if (Object.keys(changed).length === 0) return;
      await accountsService.updateParty(edit.id, changed);
      setToast({ type: 'success', text: 'Party updated.' });
    } else {
      await accountsService.createParty(payload);
      setToast({ type: 'success', text: 'Party created.' });
    }
    reload();
    void masters.reload();
  };

  return (
    <Panel
      title="Party directory"
      subtitle="Farmers, vendors, transporters, commission agents and buyers"
      actions={
        <>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name / phone…"
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs outline-none focus:ring-2 focus:ring-teal-500/40"
          />
          <FilterSelect label="Type" value={type} onChange={setType} options={opts(PARTY_TYPES)} />
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setModal({})}>
            New party
          </PrimaryButton>
        </>
      }
    >
      <ToastBar toast={toast} />
      <DataTable
        columns={PARTY_COLS}
        rows={(data ?? []) as never}
        loading={loading}
        error={error}
        empty="No parties yet. Add your first farmer, transporter or buyer."
        exportName="parties"
        actions={(r) => {
          const p = r as unknown as Party;
          return (
            <>
              <SmallButton onClick={() => setLedger(p)}>Ledger</SmallButton>
              <SmallButton onClick={() => setModal({ edit: p })}>Edit</SmallButton>
            </>
          );
        }}
      />
      {modal && (
        <FormModal
          title={modal.edit ? `Edit ${modal.edit.name}` : 'New party'}
          fields={partyFields(!!modal.edit)}
          initial={modal.edit ? strVals(modal.edit, ['name', 'party_type', 'phone', 'address', 'bank_name', 'account_number', 'ifsc_code', 'gstin', 'credit_days', 'credit_limit']) : undefined}
          submitLabel={modal.edit ? 'Save changes' : 'Create party'}
          onClose={() => setModal(null)}
          onSubmit={save}
        />
      )}
      {ledger && (
        <LedgerModal
          title={ledger.party_type === 'BUYER' ? 'Buyer ledger' : 'Payable ledger'}
          load={() => (ledger.party_type === 'BUYER' ? accountsService.salesLedger(ledger.id) : accountsService.purchaseLedger(ledger.id))}
          onClose={() => setLedger(null)}
        />
      )}
    </Panel>
  );
}

function Banks({ masters }: { masters: Masters }) {
  const [open, setOpen] = useState(false);
  const { toast, setToast } = useToast();
  const fields: FieldDef[] = [
    { name: 'account_name', label: 'Account name', required: true, placeholder: 'Kongos SBI Current' },
    { name: 'bank_name', label: 'Bank name', required: true },
    { name: 'account_number', label: 'Account number', required: true },
    { name: 'ifsc_code', label: 'IFSC code', required: true },
    { name: 'branch_name', label: 'Branch' },
    { name: 'opening_balance', label: 'Opening balance (₹)', type: 'money' },
  ];
  const cols: Col[] = [
    { header: 'Account', keys: ['account_name'], strong: true },
    { header: 'Bank', keys: ['bank_name'] },
    { header: 'A/c no.', keys: ['account_number'] },
    { header: 'IFSC', keys: ['ifsc_code'] },
    { header: 'Branch', keys: ['branch_name'] },
    { header: 'Opening', keys: ['opening_balance'], kind: 'money' },
    { header: 'Current', keys: ['current_balance', 'balance'], kind: 'money' },
  ];
  return (
    <Panel
      title="Mill bank accounts"
      subtitle="Used for RTGS / NEFT / UPI payments, receipts, deposits and withdrawals"
      actions={
        <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
          Add bank account
        </PrimaryButton>
      }
    >
      <ToastBar toast={toast} />
      <DataTable columns={cols} rows={masters.banks as never} loading={masters.loading} error={masters.error} empty="No bank accounts registered." />
      {open && (
        <FormModal
          title="Add bank account"
          fields={fields}
          submitLabel="Add account"
          onClose={() => setOpen(false)}
          onSubmit={async (p) => {
            await accountsService.createBank(p);
            setToast({ type: 'success', text: 'Bank account added.' });
            await masters.reload();
          }}
        />
      )}
    </Panel>
  );
}

function Coa() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('');
  const { toast, setToast } = useToast();
  const { data, loading, error, reload } = useLoad(() => accountsService.listCoa(), []);
  const rows = (data ?? []).filter((r) => !type || String(r.account_type) === type);
  const fields: FieldDef[] = [
    { name: 'code', label: 'Account code', required: true, placeholder: '6010' },
    { name: 'name', label: 'Account name', required: true },
    { name: 'account_type', label: 'Account type', type: 'select', options: opts(COA_TYPES), required: true },
    { name: 'sub_type', label: 'Sub type', placeholder: 'OPEX, COGS …' },
    { name: 'opening_balance', label: 'Opening balance (₹)', type: 'money' },
  ];
  const cols: Col[] = [
    { header: 'Code', keys: ['code'], strong: true },
    { header: 'Name', keys: ['name'] },
    { header: 'Type', keys: ['account_type'], kind: 'badge' },
    { header: 'Sub type', keys: ['sub_type'] },
    { header: 'Opening', keys: ['opening_balance'], kind: 'money' },
  ];
  return (
    <Panel
      title="Chart of accounts"
      subtitle="Default Rice Mill heads are seeded automatically on first load"
      actions={
        <>
          <FilterSelect label="Type" value={type} onChange={setType} options={opts(COA_TYPES)} />
          <PrimaryButton icon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
            New head
          </PrimaryButton>
        </>
      }
    >
      <ToastBar toast={toast} />
      <DataTable columns={cols} rows={rows} loading={loading} error={error} exportName="chart-of-accounts" />
      {open && (
        <FormModal
          title="New account head"
          fields={fields}
          submitLabel="Create head"
          onClose={() => setOpen(false)}
          onSubmit={async (p) => {
            await accountsService.createCoa(p);
            setToast({ type: 'success', text: 'Account head created.' });
            reload();
          }}
        />
      )}
    </Panel>
  );
}
