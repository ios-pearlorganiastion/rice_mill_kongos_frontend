'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  HardHat,
  Package,
  Banknote,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

// Leaf-level Island Architecture: lazy-load heavy management modules into separate parallel chunks
const HrAttendanceManagement = dynamic(() => import('../../components/hr/HrAttendanceManagement'), {
  loading: () => (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-8 h-96 animate-pulse flex items-center justify-center text-slate-400 text-sm font-medium">
      Loading Attendance Management Module...
    </div>
  ),
  ssr: false,
});

const HrStaffManagement = dynamic(() => import('../../components/hr/HrStaffManagement'), {
  loading: () => (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-8 h-96 animate-pulse flex items-center justify-center text-slate-400 text-sm font-medium">
      Loading Staff Management Module...
    </div>
  ),
  ssr: false,
});

const HrDepartmentsDesignations = dynamic(() => import('../../components/hr/HrDepartmentsDesignations'), {
  loading: () => (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-8 h-64 animate-pulse flex items-center justify-center text-slate-400 text-sm font-medium">
      Loading Departments &amp; Designations...
    </div>
  ),
  ssr: false,
});

const HrRolesManagement = dynamic(() => import('../../components/hr/HrRolesManagement'), {
  loading: () => (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111726] p-8 h-64 animate-pulse flex items-center justify-center text-slate-400 text-sm font-medium">
      Loading Roles Management...
    </div>
  ),
  ssr: false,
});

interface LabourGang {
  name: string;
  leader: string;
  work: string;
  workers: number;
  bags: number;
  rate: number;
  amount: number;
}


// 🟢 Deterministic Number Formatter (Hydration-safe)
function formatNumber(num: number): string {
  if (!num && num !== 0) return '0';
  const str = Math.round(num).toString();
  const lastThree = str.substring(str.length - 3);
  const otherNumbers = str.substring(0, str.length - 3);
  if (otherNumbers !== '') {
    return otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  }
  return lastThree;
}

const INITIAL_GANGS: LabourGang[] = [
  {
    name: 'Gang A',
    leader: 'Ramesh Yadav',
    work: 'Unloading paddy',
    workers: 9,
    bags: 1420,
    rate: 4.5,
    amount: 6390,
  },
  {
    name: 'Gang B',
    leader: 'Sunil Kumar',
    work: 'Godown stacking',
    workers: 8,
    bags: 1180,
    rate: 5.0,
    amount: 5900,
  },
  {
    name: 'Gang C',
    leader: 'Mukesh Pal',
    work: 'Bagging and loading',
    workers: 7,
    bags: 1040,
    rate: 6.0,
    amount: 6240,
  },
];

export default function HrLabourPage() {
  const { t } = useLanguage();

  const [gangs] = useState<LabourGang[]>(INITIAL_GANGS);
  const [rolesRefreshKey, setRolesRefreshKey] = useState(0);

  const totalWorkers = gangs.reduce((sum, g) => sum + g.workers, 0);
  const totalBags = gangs.reduce((sum, g) => sum + g.bags, 0);
  const totalLabourCost = gangs.reduce((sum, g) => sum + g.amount, 0);

  return (
    <div className="space-y-6 max-w-7xl animate-in fade-in duration-200">
      {/* LIVE ATTENDANCE: dashboard, records, manual entry, shifts, monthly statement */}
      <HrAttendanceManagement />

      {/* ========================================================
          1. TOP 4-CARD METRIC STRIP (WITH COLORFUL ACCENTS)
         ======================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Metric 2 - Labour gangs working (Amber) */}
        <div className="bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 p-5 space-y-2 shadow-xs hover:border-amber-300 dark:hover:border-amber-800 transition-all group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">{t('ui_739e1ae09fe0')}</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-2xs transition-transform group-hover:scale-110">
              <HardHat className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              3
            </span>
          </div>
          <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
            {totalWorkers} {' '}{t('ui_f74e09031a1e')}</p>
        </div>

        {/* Metric 3 - Bags handled today (Purple) */}
        <div className="bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 p-5 space-y-2 shadow-xs hover:border-purple-300 dark:hover:border-purple-800 transition-all group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">{t('ui_5f1183fdd8a4')}</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-2xs transition-transform group-hover:scale-110">
              <Package className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {formatNumber(totalBags)}
            </span>
          </div>
          <p className="text-xs text-purple-700 dark:text-purple-400 font-medium">
            {t('ui_1e3d0d7a3c4e')}</p>
        </div>

        {/* Metric 4 - Labour cost today (Emerald) */}
        <div className="bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 p-5 space-y-2 shadow-xs hover:border-emerald-300 dark:hover:border-emerald-800 transition-all group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">{t('ui_0af8f845e8af')}</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-2xs transition-transform group-hover:scale-110">
              <Banknote className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">
              ₹{formatNumber(totalLabourCost)}
            </span>
          </div>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            {t('ui_7509ee85ceb7')}</p>
        </div>
      </div>

      {/* ========================================================
          2. TWO COLUMNS: ATTENDANCE (LEFT) + LABOUR GANGS (RIGHT)
         ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Right Column: Labour gangs today */}
        <div className="lg:col-span-12 bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 shadow-xs p-6 space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('ui_5822f040dcd9')}</h2>
            <span className="text-xs text-slate-400 font-medium">{t('ui_f7d67462a410')}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                  <th className="pb-3 pl-1">{t('ui_f64da04564d5')}</th>
                  <th className="pb-3">{t('ui_00040bab8a78')}</th>
                  <th className="pb-3 text-center sm:text-left">{t('ui_b6ef3acd0f91')}</th>
                  <th className="pb-3 text-right sm:text-left">{t('ui_81cf1fc845ed')}</th>
                  <th className="pb-3 text-right sm:text-left">{t('ui_3a9c736b3175')}</th>
                  <th className="pb-3 text-right pr-1">{t('ui_43dc8532f7e5')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                {gangs.map((row) => (
                  <tr
                    key={row.name}
                    className="hover:bg-violet-50/30 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Gang Name & Leader */}
                    <td className="py-3 pl-1">
                      <div className="font-bold text-slate-900 dark:text-white">{row.name}</div>
                      <div className="text-[11px] text-slate-400">{row.leader}</div>
                    </td>

                    {/* Work Type */}
                    <td className="py-3 text-slate-700 dark:text-slate-300">{row.work}</td>

                    {/* Workers Count */}
                    <td className="py-3 font-mono text-center sm:text-left font-semibold text-slate-900 dark:text-white">
                      {row.workers}
                    </td>

                    {/* Bags Handled */}
                    <td className="py-3 font-mono text-right sm:text-left text-slate-900 dark:text-white">
                      {formatNumber(row.bags)}
                    </td>

                    {/* Rate Per Bag */}
                    <td className="py-3 font-mono text-slate-600 dark:text-slate-400 text-right sm:text-left">
                      ₹{row.rate.toFixed(2)}
                    </td>

                    {/* Total Earned Amount */}
                    <td className="py-3 font-mono font-bold text-slate-900 dark:text-white text-right pr-1">
                      ₹{formatNumber(row.amount)}
                    </td>
                  </tr>
                ))}

                {/* Total Labour Row */}
                <tr className="border-t-2 border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                  <td className="py-3.5 pl-1 font-bold" colSpan={2}>
                    {t('ui_b25928c69902')}</td>
                  <td className="py-3.5 font-mono text-center sm:text-left">{totalWorkers}</td>
                  <td className="py-3.5 font-mono text-right sm:text-left">{formatNumber(totalBags)}</td>
                  <td className="py-3.5 text-right sm:text-left"></td>
                  <td className="py-3.5 font-mono text-right pr-1 text-sm font-black">
                    ₹{formatNumber(totalLabourCost)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* STAFF HIRING & MASTER LIST (live API: /staff/hr/hire-json, /staff/hr/all, /staff/hr/roles) */}
      <HrStaffManagement rolesRefreshKey={rolesRefreshKey} />

      {/* ROLES MANAGEMENT (live API: /staff/hr/roles) */}
      <HrRolesManagement onRolesChanged={() => setRolesRefreshKey((k) => k + 1)} />

      {/* DEPARTMENT & DESIGNATION MASTER (live API: /staff/hr/departments, /staff/hr/designations) */}
      <HrDepartmentsDesignations />


    </div>
  );
}