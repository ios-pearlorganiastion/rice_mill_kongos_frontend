'use client';

import React, { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import {
  Users,
  HardHat,
  Package,
  Banknote,
  CheckCircle2,
  Clock,
  Plus,
  CalendarCheck,
  X,
  Truck,
  Scale,
  Warehouse,
  Cog,
  Building,
  AlertCircle,
  Coins,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import HrStaffManagement from '../../components/HrStaffManagement';

interface AttendanceSection {
  section: string;
  present: number;
  total: number;
  absentNames: string;
}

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

const INITIAL_ATTENDANCE: AttendanceSection[] = [
  { section: 'Gate', present: 4, total: 4, absentNames: 'None' },
  { section: 'Weighbridge', present: 3, total: 3, absentNames: 'None' },
  { section: 'Godown', present: 9, total: 10, absentNames: 'Ravi Kumar' },
  { section: 'Milling', present: 14, total: 16, absentNames: 'Sonu, Deepak Saini' },
  { section: 'Packaging', present: 8, total: 10, absentNames: 'Ajay, Monu' },
  { section: 'Office', present: 4, total: 5, absentNames: 'Neha Arora (leave)' },
];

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
  const { accent } = useTheme();

  const [attendance, setAttendance] = useState<AttendanceSection[]>(INITIAL_ATTENDANCE);
  const [gangs] = useState<LabourGang[]>(INITIAL_GANGS);

  // Modals
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState('Milling');
  const [presentInput, setPresentInput] = useState('14');

  // Totals calculations matching exact numbers
  const totalPresent = attendance.reduce((sum, item) => sum + item.present, 0);
  const totalStaff = attendance.reduce((sum, item) => sum + item.total, 0);
  const totalAbsent = totalStaff - totalPresent;

  const totalWorkers = gangs.reduce((sum, g) => sum + g.workers, 0);
  const totalBags = gangs.reduce((sum, g) => sum + g.bags, 0);
  const totalLabourCost = gangs.reduce((sum, g) => sum + g.amount, 0);

  // Handle Attendance Update
  const handleUpdateAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const pVal = Number(presentInput) || 0;

    setAttendance(
      attendance.map((sec) => {
        if (sec.section === selectedSection) {
          const clamped = Math.min(sec.total, Math.max(0, pVal));
          return {
            ...sec,
            present: clamped,
            absentNames: clamped === sec.total ? 'None' : `${sec.total - clamped} staff marked absent`,
          };
        }
        return sec;
      })
    );

    setIsAttendanceModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-7xl animate-in fade-in duration-200">
      {/* ========================================================
          0. TOP ACTION STRIP (MATCHING SCREENSHOT BUTTONS)
         ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {t('ui_3cc9a93a52cb')}</span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Mark Attendance Button (Teal / Accent Solid) */}
          <button
            type="button"
            onClick={() => setIsAttendanceModalOpen(true)}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-transform active:scale-95 hover:opacity-95"
            style={{ backgroundColor: accent?.primary || '#0d9488' }}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{t('ui_3632c7913379')}</span>
          </button>
        </div>
      </div>

      {/* ========================================================
          1. TOP 4-CARD METRIC STRIP (WITH COLORFUL ACCENTS)
         ======================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 - Staff on duty (Blue) */}
        <div className="bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 p-5 space-y-2 shadow-xs hover:border-blue-300 dark:hover:border-blue-800 transition-all group">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">{t('ui_7c10ba316f1e')}</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-2xs transition-transform group-hover:scale-110">
              <Users className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              {totalPresent}
            </span>
            <span className="text-base font-semibold text-slate-500 dark:text-slate-400">
              {t('ui_de04fa0e29f9')}{' '}{totalStaff}
            </span>
          </div>
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
            {totalAbsent} {' '}{t('ui_16ca7689b5f9')}</p>
        </div>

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
        {/* Left Column: Attendance by section */}
        <div className="lg:col-span-5 bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 shadow-xs p-6 space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('ui_97c2dcc159f0')}</h2>
            <span className="text-xs text-slate-400 font-medium">{t('ui_207500b7cce9')}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                  <th className="pb-3 pl-1">{t('ui_f2c6b564bd81')}</th>
                  <th className="pb-3 text-center sm:text-left">{t('ui_4e9f7a31eef4')}</th>
                  <th className="pb-3 pr-1">{t('ui_e92452c8d3e2')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                {attendance.map((row) => (
                  <tr
                    key={row.section}
                    className="hover:bg-violet-50/30 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pl-1 font-semibold text-slate-900 dark:text-white">
                      {row.section}
                    </td>
                    <td className="py-3 font-mono text-center sm:text-left">
                      <span
                        className={
                          row.present === row.total
                            ? 'text-slate-900 dark:text-white font-bold'
                            : 'text-amber-700 dark:text-amber-400 font-bold'
                        }
                      >
                        {row.present} {' '}{t('ui_de04fa0e29f9')}{' '}{row.total}
                      </span>
                    </td>
                    <td className="py-3 pr-1">
                      {row.absentNames === 'None' ? (
                        <span className="text-slate-400 font-normal">{t('ui_6eef6648406c')}</span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          {row.absentNames}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}

                {/* Total Attendance Row */}
                <tr className="border-t-2 border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                  <td className="py-3.5 pl-1 font-bold">{t('ui_b25928c69902')}</td>
                  <td className="py-3.5 font-mono text-center sm:text-left">
                    {totalPresent} {' '}{t('ui_de04fa0e29f9')}{' '}{totalStaff}
                  </td>
                  <td className="py-3.5 pr-1 font-bold text-rose-600 dark:text-rose-400">
                    {totalAbsent} {' '}{t('ui_16ca7689b5f9')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Labour gangs today */}
        <div className="lg:col-span-7 bg-white dark:bg-[#111726] rounded-2xl border border-violet-100/90 dark:border-slate-800 shadow-xs p-6 space-y-4 transition-colors">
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

      {/* STAFF HIRING & MASTER LIST (live API: /staff/hr/hire-json, /staff/hr/all) */}
      <HrStaffManagement />


      {/* ========================================================
          4. MODAL: MARK ATTENDANCE
         ======================================================== */}
      {isAttendanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#111726] rounded-3xl max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {t('ui_9a0ec524a95f')}</h3>
                <p className="text-[11px] text-slate-400">{t('ui_9f308657724c')}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAttendanceModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateAttendance} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  {t('ui_69b10cc9911d')}</label>
                <select
                  value={selectedSection}
                  onChange={(e) => {
                    setSelectedSection(e.target.value);
                    const found = attendance.find((s) => s.section === e.target.value);
                    if (found) setPresentInput(String(found.present));
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white outline-none"
                >
                  {attendance.map((sec) => (
                    <option key={sec.section} value={sec.section}>
                      {sec.section} {' '}{t('ui_4182685ee49d')}{' '}{sec.total} {' '}{t('ui_460af448fc35')}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  {t('ui_f3c3a76d054a')}</label>
                <input
                  type="number"
                  min="0"
                  max={attendance.find((s) => s.section === selectedSection)?.total || 20}
                  required
                  value={presentInput}
                  onChange={(e) => setPresentInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAttendanceModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t('ui_77dfd2135f4d')}</button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition-transform"
                  style={{ backgroundColor: accent?.primary || '#0d9488' }}
                >
                  {t('ui_7872df7d85c0')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}