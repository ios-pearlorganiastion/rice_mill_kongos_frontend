'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useLanguage } from '../context/LanguageContext';
import { getStoredRole, subscribeToStorage } from '../../services/authService';
import GateGuardDashboard from '../components/dashboard/GateGuardDashboard';
import SupervisorDashboardCards from '../components/dashboard/SupervisorDashboardCards';
import WeighbridgeOverview from '../components/dashboard/WeighbridgeOverview';
import OverviewDashboard from '../components/dashboard/OverviewDashboard';
import AccountsDashboardCards from '../components/dashboard/AccountsDashboardCards';
import HrLiveDashboard from '../components/dashboard/HrLiveDashboard';
import CheckerDashboard from '../components/dashboard/CheckerDashboard';
import AttendanceDashboardCard from './attendance/components/AttendanceDashboardCard';
import { Truck, Scale, CheckCircle2, ChevronRight } from 'lucide-react';

/** One home screen per role, each backed by its own dashboard API. */
function RoleDashboard() {
  const { t } = useLanguage();
  const role = useSyncExternalStore(subscribeToStorage, getStoredRole, () => '');

  if (!role) {
    return <div className="p-6 text-sm text-slate-500">{t('loading')}</div>;
  }

  if (role === 'accounts') return <AccountsDashboardCards />;
  if (role === 'hr') return <HrLiveDashboard />;
  if (role === 'checker') return <CheckerDashboard />;
  if (role === 'gate_guard') return <GateGuardDashboard />;
  if (role === 'weighbridge') return <WeighbridgeOverview />;

  if (role === 'supervisor') {
    const steps = [
      { href: '/dashboard/weighment', title: 'Step 1 · Weighbridge', desc: 'Register truck & record gross weight', icon: Scale },
      { href: '/dashboard/gate', title: 'Step 2 · Gate entry', desc: 'Verify vehicle number & allow entry', icon: Truck },
      { href: '/dashboard/supervisor', title: 'Step 3 · Mandi update', desc: 'Record mandi name against the token', icon: CheckCircle2 },
    ];
    return (
      <div className="space-y-6">
      <SupervisorDashboardCards />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {steps.map(({ href, title, desc, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{title}</div>
                <div className="text-xs text-slate-500">{desc}</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
      </div>
    );
  }

  // Owner, godown, milling, finished stock, sales and dispatch.
  return <OverviewDashboard />;
}

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Daily 12:00 AM IST attendance card - available to every logged-in role */}
      <AttendanceDashboardCard />
      <RoleDashboard />
    </div>
  );
}
