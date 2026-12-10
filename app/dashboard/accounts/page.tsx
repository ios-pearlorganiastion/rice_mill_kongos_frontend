'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { BarChart3, BookUser, Landmark, LayoutDashboard, ShoppingCart, TrendingUp } from 'lucide-react';
import { ErrorBanner, SubTabs } from '../../components/accounts/AccountsUi';
import AccountsOverview, { type AccountsTabKey } from '../../components/accounts/AccountsOverview';
import { useMasters } from '../../components/accounts/useMasters';

// Each module is its own lazy chunk so the page opens fast.
const Loading = ({ label }: { label: string }) => (
  <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-8 h-64 animate-pulse flex items-center justify-center text-slate-400 text-sm font-medium">
    Loading {label}…
  </div>
);
const AccountsMasters = dynamic(() => import('../../components/accounts/AccountsMasters'), { loading: () => <Loading label="Masters" />, ssr: false });
const AccountsPurchase = dynamic(() => import('../../components/accounts/AccountsPurchase'), { loading: () => <Loading label="Purchase" />, ssr: false });
const AccountsSales = dynamic(() => import('../../components/accounts/AccountsSales'), { loading: () => <Loading label="Sales" />, ssr: false });
const AccountsGeneral = dynamic(() => import('../../components/accounts/AccountsGeneral'), { loading: () => <Loading label="General accounts" />, ssr: false });
const AccountsReports = dynamic(() => import('../../components/accounts/AccountsReports'), { loading: () => <Loading label="Reports" />, ssr: false });

export default function AccountsPage() {
  const [tab, setTab] = useState<AccountsTabKey>('overview');
  // Masters (parties + banks) are fetched first, as the integration guide requires, and shared with every tab.
  const masters = useMasters();

  return (
    <div className="space-y-5 max-w-7xl animate-in fade-in duration-200">
      <div>
        <h1 className="text-base font-bold text-slate-900 dark:text-white">Accounts &amp; Finance</h1>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Purchases, sales, cash &amp; bank, and financial reports in one place
        </p>
      </div>

      <SubTabs<AccountsTabKey>
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
          { key: 'purchase', label: 'Purchase (Payables)', icon: <ShoppingCart className="w-3.5 h-3.5" /> },
          { key: 'sales', label: 'Sales (Receivables)', icon: <TrendingUp className="w-3.5 h-3.5" /> },
          { key: 'general', label: 'Cash, Bank & Expenses', icon: <Landmark className="w-3.5 h-3.5" /> },
          { key: 'reports', label: 'Reports', icon: <BarChart3 className="w-3.5 h-3.5" /> },
          { key: 'masters', label: 'Masters', icon: <BookUser className="w-3.5 h-3.5" /> },
        ]}
      />

      <ErrorBanner text={masters.error} />

      {tab === 'overview' && <AccountsOverview masters={masters} go={setTab} />}
      {tab === 'purchase' && <AccountsPurchase masters={masters} />}
      {tab === 'sales' && <AccountsSales masters={masters} />}
      {tab === 'general' && <AccountsGeneral masters={masters} />}
      {tab === 'reports' && <AccountsReports />}
      {tab === 'masters' && <AccountsMasters masters={masters} />}
    </div>
  );
}
