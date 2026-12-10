'use client';

import React from 'react';
import { AlertTriangle, Building, CreditCard, FileSpreadsheet, Package, Wallet } from 'lucide-react';
import accountsService, { type Row } from '../../../services/accountsService';
import { DataTable, Panel, SmallButton, StatCard, formatINR, formatKg, num, pick, sum, useLoad, type Col } from './AccountsUi';
import type { Masters } from './useMasters';

export type AccountsTabKey = 'overview' | 'masters' | 'purchase' | 'sales' | 'general' | 'reports';

/** Live dashboard built from the real endpoints (replaces the old hard-coded demo numbers). */
export default function AccountsOverview({ masters, go }: { masters: Masters; go: (t: AccountsTabKey) => void }) {
  const { data, loading, error, reload } = useLoad(async () => {
    const [petty, recv, pay, over, stock] = await Promise.allSettled([
      accountsService.pettyCash(),
      accountsService.receivables(),
      accountsService.pendingPayables(),
      accountsService.overdue(),
      accountsService.stockSummary(),
    ]);
    const ok = <T,>(r: PromiseSettledResult<T>, fallback: T): T => (r.status === 'fulfilled' ? r.value : fallback);
    const failed = [petty, recv, pay, over, stock].filter((r) => r.status === 'rejected').length;
    return {
      cash: ok(petty, { current_balance: null, entries: [] as Row[] }),
      receivables: ok(recv, [] as Row[]),
      payables: ok(pay, [] as Row[]),
      overdue: ok(over, [] as Row[]),
      stock: ok(stock, {} as Row),
      failed,
    };
  }, []);

  const PENDING = ['pending_amount', 'balance_amount', 'pending'];
  const bankTotal = sum(masters.banks as unknown as Row[], ['current_balance', 'balance']);
  const hasBankBalance = masters.banks.some((b) => b.current_balance !== undefined && b.current_balance !== null);
  const recv = data?.receivables ?? [];
  const pay = data?.payables ?? [];
  const over = data?.overdue ?? [];

  const overdueCols: Col[] = [
    { header: 'Invoice', keys: ['invoice_number', 'invoice_no', 'id'], strong: true },
    { header: 'Buyer', keys: ['buyer_name', 'buyer.name'] },
    { header: 'Pending', keys: PENDING, kind: 'money' },
    { header: 'Overdue', keys: ['days_overdue'], kind: 'days' },
  ];
  const payCols: Col[] = [
    { header: 'Bill', keys: ['bill_number', 'bill_no', 'id'], strong: true },
    { header: 'Party', keys: ['party_name', 'party.name'] },
    { header: 'Pending', keys: PENDING, kind: 'money' },
    { header: 'Age', keys: ['age_days'], kind: 'age' },
  ];
  const oldestPayables = [...pay].sort((a, b) => num(pick(b, ['age_days'])) - num(pick(a, ['age_days']))).slice(0, 5);

  return (
    <div className="space-y-5">
      {data && data.failed > 0 && (
        <div role="alert" className="rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-3">
          <span>Some figures could not be loaded. Check your connection or role and retry.</span>
          <SmallButton onClick={reload}>Retry</SmallButton>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Cash in hand (petty)" value={loading ? '…' : formatINR(data?.cash.current_balance ?? 0)} tone="emerald" icon={<Wallet className="w-4 h-4" />} hint="Live petty cash balance" />
        <StatCard label="In bank" value={hasBankBalance ? formatINR(bankTotal) : '—'} tone="sky" icon={<Building className="w-4 h-4" />} hint={`${masters.banks.length} bank account${masters.banks.length === 1 ? '' : 's'}`} />
        <StatCard label="To receive" value={loading ? '…' : formatINR(sum(recv, PENDING))} tone="amber" icon={<CreditCard className="w-4 h-4" />} hint={`${recv.length} open invoice${recv.length === 1 ? '' : 's'} · ${over.length} overdue`} />
        <StatCard label="To pay" value={loading ? '…' : formatINR(sum(pay, PENDING))} tone="rose" icon={<FileSpreadsheet className="w-4 h-4" />} hint={`${pay.length} unpaid bill${pay.length === 1 ? '' : 's'}`} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Net stock" value={loading ? '…' : formatKg(pick(data?.stock ?? {}, ['net_stock_kg']) as number)} tone="slate" icon={<Package className="w-4 h-4" />} />
        <StatCard label="Overdue amount" value={loading ? '…' : formatINR(sum(over, PENDING))} tone={over.length ? 'rose' : 'emerald'} icon={<AlertTriangle className="w-4 h-4" />} />
        <StatCard label="Parties on record" value={masters.loading ? '…' : masters.parties.length} tone="slate" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Panel title="Overdue buyer invoices" actions={<SmallButton onClick={() => go('sales')}>Open Sales</SmallButton>}>
          <DataTable columns={overdueCols} rows={over.slice(0, 5)} loading={loading} error={error} empty="No overdue invoices. 👍" />
        </Panel>
        <Panel title="Oldest unpaid bills" actions={<SmallButton onClick={() => go('purchase')}>Open Purchase</SmallButton>}>
          <DataTable columns={payCols} rows={oldestPayables} loading={loading} empty="No unpaid bills. 🎉" />
        </Panel>
      </div>
    </div>
  );
}
