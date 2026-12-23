'use client';

import React from 'react';
import { dashboardService } from '../../../services/dashboardService';
import { DashboardHeader, ErrorNote, Section, Tiles, count, money, panelCls, useDashboard } from './DashboardKit';

// Field names inside bank_accounts[] are not listed in the guide, so common variants are accepted.
const first = (row: Record<string, unknown>, keys: string[]) =>
  keys.map((k) => row[k]).find((v) => v !== undefined && v !== null && v !== '') as string | number | undefined;

/** GET /accounts/dashboard */
export default function AccountsDashboardCards() {
  const { data: d, loading, error, date, setDate, reload } = useDashboard(dashboardService.getAccounts);

  return (
    <div className="max-w-7xl space-y-6">
      <DashboardHeader title="Accounts and finance" subtitle={d?.target_date} date={date} setDate={setDate} reload={reload} loading={loading} />
      <ErrorNote text={error} retry={reload} />
      {loading && !d && <p className="text-xs text-slate-500">Loading…</p>}
      {d && (
        <>
          <Section title="Payables">
            <Tiles items={[
              { label: 'Pending payables', value: money(d.total_pending_payables_amount), hint: `${count(d.pending_payables_bills_count)} bills`, href: '/dashboard/accounts' },
              { label: 'Paid out today', value: money(d.today_payouts_amount) },
              { label: 'Pending rate entry', value: count(d.pending_rate_entry_inward_count), href: '/dashboard/inward-settlement' },
            ]} />
          </Section>
          <Section title="Receivables">
            <Tiles items={[
              { label: 'Total receivables', value: money(d.total_receivables_amount), href: '/dashboard/accounts' },
              { label: 'Overdue receivables', value: money(d.overdue_receivables_amount), hint: `${count(d.overdue_invoices_count)} invoices` },
              { label: 'Received today', value: money(d.today_receipts_amount) },
            ]} />
          </Section>
          <Section title="Cash and bank">
            <Tiles items={[
              { label: 'Bank balance', value: money(d.total_bank_balance) },
              { label: 'Petty cash', value: money(d.petty_cash_balance) },
              { label: 'Unreconciled transactions', value: count(d.unreconciled_transactions_count) },
            ]} />
            {d.bank_accounts?.length > 0 && (
              <ul className={`${panelCls} divide-y divide-slate-100 text-xs dark:divide-slate-800`}>
                {d.bank_accounts.map((b, i) => (
                  <li key={i} className="flex justify-between gap-3 py-2 text-slate-700 dark:text-slate-200">
                    <span className="font-semibold">
                      {[first(b, ['bank_name']), first(b, ['account_name']), first(b, ['account_number', 'account_no'])].filter(Boolean).join(' · ') || `Account ${i + 1}`}
                    </span>
                    <span className="font-mono font-bold">{money(first(b, ['current_balance', 'balance']))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Today's activity">
            <Tiles items={[
              { label: 'Expenses today', value: money(d.today_expenses_amount) },
              { label: 'Counter sales today', value: money(d.today_counter_sales_amount) },
            ]} />
          </Section>
        </>
      )}
    </div>
  );
}
