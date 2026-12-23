'use client';

import React from 'react';
import { dashboardService } from '../../../services/dashboardService';
import { DashboardHeader, ErrorNote, GodownStockSummary, Section, Tiles, count, kg, money, percent, useDashboard } from './DashboardKit';

/** GET /dashboard/overview - home screen for owner and roles without a dedicated dashboard. */
export default function OverviewDashboard() {
  const { data: d, loading, error, date, setDate, reload } = useDashboard(dashboardService.getOverview);
  const showMoney = d?.visibility_scope === 'FULL' || d?.visibility_scope === 'FINANCE';

  // Role-based masking: a financial card needs the right scope AND a non-null value.
  const finance = d && showMoney
    ? ([
        ['Total sales amount', d.total_sales_amount],
        ['Farmer payable', d.farmer_payable_amount],
        ['Outstanding payables', d.outstanding_payables],
        ['Outstanding receivables', d.outstanding_receivables],
        ['Overdue receivables', d.overdue_receivables],
        ['Bank balance', d.total_bank_balance],
        ['Petty cash', d.petty_cash_balance],
        ['Cash and bank position', d.cash_and_bank_position],
      ] as const)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([label, v]) => ({ label, value: money(v) }))
    : [];

  return (
    <div className="max-w-7xl space-y-6">
      <DashboardHeader title="Mill overview" subtitle={d?.target_date} date={date} setDate={setDate} reload={reload} loading={loading} />
      <ErrorNote text={error} retry={reload} />
      {loading && !d && <p className="text-xs text-slate-500">Loading…</p>}
      {d && (
        <>
          <Section title="Paddy">
            <Tiles items={[
              { label: 'Total paddy received', value: kg(d.total_paddy_received_kg) },
              { label: 'Paddy received today', value: kg(d.today_paddy_received_kg) },
              { label: 'Paddy available', value: kg(d.paddy_currently_available_kg), hint: `${count(d.paddy_currently_available_bags)} bags` },
              { label: 'Quality deductions (bata)', value: kg(d.total_quality_deductions_bata_kg), hint: `Avg moisture ${percent(d.avg_moisture_percent)}` },
            ]} />
          </Section>
          <GodownStockSummary rows={d.godown_wise_stock} />
          <Section title="Milling">
            <Tiles items={[
              { label: 'Milling input', value: kg(d.milling_input_quantity_kg) },
              { label: 'Head rice', value: kg(d.head_rice_production_kg), hint: `Recovery ${percent(d.avg_head_rice_recovery_percent)}` },
              { label: 'Broken rice', value: kg(d.broken_rice_production_kg) },
              { label: 'Husk', value: kg(d.husk_production_kg) },
              { label: 'Bran', value: kg(d.bran_production_kg) },
              { label: 'Dust', value: kg(d.dust_production_kg) },
            ]} />
          </Section>
          <Section title="Stock and dispatch">
            <Tiles items={[
              { label: 'Finished rice stock', value: kg(d.finished_rice_stock_kg), hint: `${count(d.finished_rice_stock_bags)} bags` },
              { label: 'Sales orders', value: count(d.total_sales_orders_count) },
              { label: 'Dispatches', value: count(d.total_dispatches_count) },
              { label: 'Dispatched quantity', value: kg(d.total_dispatched_kg) },
            ]} />
          </Section>
          {finance.length > 0 && (
            <Section title="Money">
              <Tiles items={finance} />
            </Section>
          )}
          <Section title="Staff">
            <Tiles items={[
              { label: 'Active staff', value: count(d.total_active_staff) },
              { label: 'On duty now', value: count(d.on_duty_staff_count) },
            ]} />
          </Section>
        </>
      )}
    </div>
  );
}
