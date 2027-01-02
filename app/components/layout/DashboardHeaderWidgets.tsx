'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { useAttendanceContext } from '../../dashboard/attendance/AttendanceContext';

function formatLiveDate(date: Date, language: string): string {
  if (language === 'pa') {
    const weekdays = ['ਐਤਵਾਰ', 'ਸੋਮਵਾਰ', 'ਮੰਗਲਵਾਰ', 'ਬੁੱਧਵਾਰ', 'ਵੀਰਵਾਰ', 'ਸ਼ੁੱਕਰਵਾਰ', 'ਸ਼ਨੀਵਾਰ'];
    const months = [
      'ਜਨਵਰੀ', 'ਫ਼ਰਵਰੀ', 'ਮਾਰਚ', 'ਅਪ੍ਰੈਲ', 'ਮਈ', 'ਜੂਨ',
      'ਜੁਲਾਈ', 'ਅਗਸਤ', 'ਸਤੰਬਰ', 'ਅਕਤੂਬਰ', 'ਨਵੰਬਰ', 'ਦਸੰਬਰ',
    ];
    return `${weekdays[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  return new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function DashboardLiveClock({ currentLanguage, t }: { currentLanguage: string; t: (k: string) => string }) {
  const [liveDateString, setLiveDateString] = useState('');
  const [liveTimeString, setLiveTimeString] = useState('');
  const [currentShift, setCurrentShift] = useState('shift_1');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateClock = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');

      let shift = 'shift_1';
      if (hours >= 16 && hours < 24) shift = 'shift_2';
      else if (hours >= 0 && hours < 8) shift = 'shift_3';

      setCurrentShift(shift);
      setLiveDateString(formatLiveDate(now, currentLanguage));
      setLiveTimeString(`${hours.toString().padStart(2, '0')}:${minutes}`);
    };

    updateClock();
    const timer = setInterval(updateClock, 10000);
    return () => clearInterval(timer);
  }, [currentLanguage]);

  return (
    <p className="text-[11px] sm:text-xs text-slate-700 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-medium">
      <span className="hidden sm:inline whitespace-nowrap">{liveDateString || 'Live'}</span>
      <span className="hidden sm:inline">·</span>
      <span className="font-bold text-slate-950 dark:text-slate-200 whitespace-nowrap">{t(currentShift)}</span>
      <span>·</span>
      <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-400 whitespace-nowrap">
        <Clock className="w-3 h-3 text-emerald-500 shrink-0" />
        {t('updated')} {liveTimeString}
      </span>
    </p>
  );
}

export function HeaderDutyPill() {
  const { data } = useAttendanceContext();
  const dutyStatus = data?.status || 'NOT_CHECKED_IN';
  const isOnDuty = dutyStatus === 'ON_DUTY';

  return (
    <Link
      href="/dashboard/attendance"
      className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-all shadow-2xs ${
        isOnDuty
          ? 'border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
          : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
      }`}
      title={
        isOnDuty
          ? 'Currently ON DUTY • Tap to manage or Punch Out'
          : 'Currently Punched Out • Tap to Punch In'
      }
    >
      <span className={`w-2 h-2 rounded-full ${isOnDuty ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
      <span>{isOnDuty ? 'On Duty' : 'Punch In'}</span>
    </Link>
  );
}
