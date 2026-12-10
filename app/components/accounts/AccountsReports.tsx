'use client';

import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Package, Printer, Scale, TrendingUp, XCircle } from 'lucide-react';
import accountsService, { rowsOf, type Row } from '../../../services/accountsService';
import {
  DataTable,
  ErrorBanner,
  Panel,
  PrimaryButton,
  StatCard,
  SubTabs,
  formatINR,
  formatKg,
  fyStart,
  inputCls,
  monthStart,
  num,
  pick,
  useLoad,
  ymd,
  type Col,
} from './AccountsUi';

type Tab = 'stock' | 'daybook' | 'trial' | 'pnl';

export default function AccountsReports() {
  const [tab, setTab] = useState<Tab>('pnl');
  return (
    <div className="space-y-4">
      <SubTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'pnl', label: 'Profit & loss', icon: <TrendingUp className="w-3.5 h-3.5" /> },
          { key: 'trial', label: 'Trial balance', icon: <Scale className="w-3.5 h-3.5" /> },
          { key: 'daybook', label: 'Day book', icon: <BookOpen className="w-3.5 h-3.5" /> },
          { key: 'stock', label: 'Stock summary', icon: <Package className="w-3.5 h-3.5" /> },
        ]}
      />
      {tab === 'pnl' && <ProfitLoss />}
      {tab === 'trial' && <TrialBalance />}
      {tab === 'daybook' && <DayBook />}
      {tab === 'stock' && <Stock />}
    </div>
  );
}

function DateInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
      {label}
      <input type="date" value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} !w-auto !py-1.5`} />
    </label>
  );
}

const PrintBtn = () => (
  <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer">
    <Printer className="w-3.5 h-3.5" /> Print
  </button>
);

/* ------------------------------------------------------------------ Stock */

function Stock() {
  const { data, loading, error } = useLoad(() => accountsService.stockSummary(), []);
  const d = (data ?? {}) as Row;
  return (
    <Panel title="Stock summary" subtitle="Inward paddy vs credit sales and counter sales">
      <ErrorBanner text={error} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Inward paddy" value={loading ? '…' : formatKg(pick(d, ['inward_paddy_kg']) as number)} tone="emerald" icon={<Package className="w-4 h-4" />} />
        <StatCard label="Credit sales" value={loading ? '…' : formatKg(pick(d, ['credit_sales_kg']) as number)} tone="sky" />
        <StatCard label="Counter sales" value={loading ? '…' : formatKg(pick(d, ['counter_sales_kg']) as number)} tone="amber" />
        <StatCard label="Net stock" value={loading ? '…' : formatKg(pick(d, ['net_stock_kg']) as number)} tone={num(pick(d, ['net_stock_kg'])) < 0 ? 'rose' : 'slate'} />
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ Day book */

function DayBook() {
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(ymd());
  const [applied, setApplied] = useState({ from: monthStart(), to: ymd() });
  const { data, loading, error } = useLoad(() => accountsService.dayBook(applied.from, applied.to), [applied.from, applied.to]);
  const rows = rowsOf<Row>(data);
  const cols: Col[] = [
    { header: 'Date', keys: ['date', 'entry_date', 'voucher_date', 'created_at'], kind: 'date' },
    { header: 'Voucher', keys: ['voucher_no', 'voucher_number', 'reference', 'id'] },
    { header: 'Type', keys: ['voucher_type', 'type', 'source'], kind: 'badge' },
    { header: 'Account', keys: ['account_name', 'account', 'account.name'] },
    { header: 'Narration', keys: ['description', 'narration'] },
    { header: 'Debit', keys: ['debit', 'debit_amount'], kind: 'money' },
    { header: 'Credit', keys: ['credit', 'credit_amount'], kind: 'money' },
  ];
  return (
    <Panel
      title="Day book"
      subtitle="Chronological journal register"
      actions={
        <>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
          <PrimaryButton onClick={() => setApplied({ from, to })} disabled={!from || !to || from > to}>
            Load
          </PrimaryButton>
          <PrintBtn />
        </>
      }
    >
      {from > to && <ErrorBanner text="'From' date cannot be after 'To' date." />}
      <DataTable columns={cols} rows={rows} loading={loading} error={error} empty="No entries in this period." exportName="day-book" />
    </Panel>
  );
}

/* ------------------------------------------------------------------ Trial balance */

function TrialBalance() {
  const [asOf, setAsOf] = useState(ymd());
  const [applied, setApplied] = useState(ymd());
  const { data, loading, error } = useLoad(() => accountsService.trialBalance(applied), [applied]);
  const d = (data ?? {}) as Row;
  const rows = rowsOf<Row>(data);
  const balanced = pick(d, ['is_balanced']);
  const cols: Col[] = [
    { header: 'Code', keys: ['code', 'account_code'] },
    { header: 'Account', keys: ['name', 'account_name', 'account'], strong: true },
    { header: 'Type', keys: ['account_type'], kind: 'badge' },
    { header: 'Debit', keys: ['debit', 'total_debit', 'debit_total'], kind: 'money' },
    { header: 'Credit', keys: ['credit', 'total_credit', 'credit_total'], kind: 'money' },
  ];
  return (
    <Panel
      title="Trial balance"
      subtitle="Account-wise debit and credit totals"
      actions={
        <>
          <DateInput label="As of" value={asOf} onChange={setAsOf} />
          <PrimaryButton onClick={() => setApplied(asOf)} disabled={!asOf}>
            Load
          </PrimaryButton>
          <PrintBtn />
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total debit" value={formatINR(pick(d, ['total_debit', 'debit_total']) as number)} />
        <StatCard label="Total credit" value={formatINR(pick(d, ['total_credit', 'credit_total']) as number)} />
        <StatCard
          label="Books status"
          value={
            balanced === undefined ? '—' : balanced ? (
              <span className="inline-flex items-center gap-2 text-emerald-600"><CheckCircle2 className="w-5 h-5" /> Balanced</span>
            ) : (
              <span className="inline-flex items-center gap-2 text-rose-600"><XCircle className="w-5 h-5" /> Not balanced</span>
            )
          }
          tone={balanced === false ? 'rose' : 'emerald'}
        />
      </div>
      <DataTable columns={cols} rows={rows} loading={loading} error={error} empty="No account balances." exportName="trial-balance" />
    </Panel>
  );
}

/* ------------------------------------------------------------------ P&L */

function ProfitLoss() {
  const [from, setFrom] = useState(fyStart());
  const [to, setTo] = useState(ymd());
  const [applied, setApplied] = useState({ from: fyStart(), to: ymd() });
  const { data, loading, error } = useLoad(() => accountsService.profitAndLoss(applied.from, applied.to), [applied.from, applied.to]);
  const d = (data ?? {}) as Row;
  const net = num(pick(d, ['net_profit']));
  const lines: { label: string; keys: string[]; bold?: boolean; sign?: string }[] = [
    { label: 'Total income', keys: ['total_income'] },
    { label: 'Direct cost (COGS)', keys: ['total_direct_cost'], sign: '−' },
    { label: 'Gross profit', keys: ['gross_profit'], bold: true },
    { label: 'Operating expenses', keys: ['total_operating_expense'], sign: '−' },
    { label: 'Net profit', keys: ['net_profit'], bold: true },
  ];
  return (
    <Panel
      title="Profit & loss statement"
      subtitle="Income, direct cost, gross profit, operating expenses and net profit (financial year starts 1 April)"
      actions={
        <>
          <DateInput label="From" value={from} onChange={setFrom} />
          <DateInput label="To" value={to} onChange={setTo} />
          <PrimaryButton onClick={() => setApplied({ from, to })} disabled={!from || !to || from > to}>
            Load
          </PrimaryButton>
          <PrintBtn />
        </>
      }
    >
      <ErrorBanner text={error} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total income" value={loading ? '…' : formatINR(pick(d, ['total_income']) as number)} tone="emerald" icon={<TrendingUp className="w-4 h-4" />} />
        <StatCard label="Gross profit" value={loading ? '…' : formatINR(pick(d, ['gross_profit']) as number)} tone="sky" />
        <StatCard label={net < 0 ? 'Net loss' : 'Net profit'} value={loading ? '…' : formatINR(net)} tone={net < 0 ? 'rose' : 'emerald'} />
      </div>
      <div className="rounded-xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {lines.map((l) => (
          <div key={l.label} className={`flex items-center justify-between px-4 py-3 ${l.bold ? 'bg-slate-50 dark:bg-slate-900/60 font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
            <span>{l.sign ? `${l.sign} ${l.label}` : l.label}</span>
            <span className="font-mono">{formatINR(pick(d, l.keys) as number)}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
