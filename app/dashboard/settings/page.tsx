'use client';

import React, { useMemo, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { ACCENT_PRESETS, AccentColorKey } from '../../themeConfig';
import { Check } from 'lucide-react';
import { authService, subscribeToStorage } from '../../../services/authService';

const LanguageSelector = dynamic(() => import('../../components/LanguageSelector'), {
  ssr: false,
});

function getStoredAccountSnapshot(): string {
  if (typeof window === 'undefined') return '';

  const profileStr = localStorage.getItem('user_profile');
  const storedUser = localStorage.getItem('kognos_user');
  const storedRole = localStorage.getItem('user_role');

  let detectedName = '';
  let detectedRole = '';
  let detectedMobile = '+91 98765 43210';

  if (profileStr) {
    try {
      const parsed = JSON.parse(profileStr) as {
        name?: string;
        full_name?: string;
        role?: string;
        mobile?: string;
      };
      detectedName = parsed.name || parsed.full_name || '';
      detectedRole = parsed.role || '';
      if (parsed.mobile) detectedMobile = parsed.mobile.startsWith('+') ? parsed.mobile : `+91 ${parsed.mobile}`;
    } catch {}
  }

  if (!detectedName && storedUser) detectedName = storedUser;
  if (!detectedRole && storedRole) detectedRole = storedRole;

  return JSON.stringify({
    name: detectedName || 'Mill Owner',
    role: detectedRole ? detectedRole.replace(/_/g, ' ') : 'Owner',
    mobile: detectedMobile,
  });
}

export default function SettingsPage() {
  const router = useRouter();
  const { accent, setAccentColor, mode, setThemeMode } = useTheme();
  const { t } = useLanguage();

  const accountSnapshot = useSyncExternalStore(subscribeToStorage, getStoredAccountSnapshot, () => '');
  const { name: userName, role: userRole, mobile: userMobile } = useMemo(() => {
    if (!accountSnapshot) return { name: 'Mill Owner', role: 'Owner', mobile: '+91 98765 43210' };
    try {
      return JSON.parse(accountSnapshot) as { name: string; role: string; mobile: string };
    } catch {
      return { name: 'Mill Owner', role: 'Owner', mobile: '+91 98765 43210' };
    }
  }, [accountSnapshot]);

  const accentKeys: AccentColorKey[] = ['blueprint', 'lavender', 'blue', 'teal', 'ochre', 'graphite', 'green'];

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-300">
      {/* ========================================================
          CARD 1: APPEARANCE (EXACT ALIGNMENT FROM IMAGE 2)
         ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs p-7 space-y-6 transition-colors">
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('language')}</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('language_description')}
            </p>
          </div>
          <LanguageSelector />
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800" />

        {/* Card Title */}
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('appearance')}</h2>

        {/* 1. Accent colour Section */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">{t('ui_8ba7c3fbd3a3')}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('ui_3af515623a32')}</p>
          </div>

          {/* 3-Column Grid Matching Image 2 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {accentKeys.map((key) => {
              const item = ACCENT_PRESETS[key];
              const isSelected = accent.key === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAccentColor(key)}
                  className={`h-11 px-4 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'border-2 border-slate-900 dark:border-white bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-white shadow-2xs"
                    style={{ backgroundColor: item.dotColor }}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3.5]" />}
                  </span>
                  <span>{t(item.label)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-slate-100 dark:border-slate-800" />

        {/* 2. Theme Segmented Control */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">{t('theme')}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('ui_84abd6f8bdb5')}</p>
          </div>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-medium">
            <button
              type="button"
              onClick={() => setThemeMode('light')}
              className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'light'
                  ? 'bg-white dark:bg-slate-700 shadow-2xs font-bold text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('light')}
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('dark')}
              className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'dark'
                  ? 'bg-white dark:bg-slate-700 shadow-2xs font-bold text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('dark')}
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('system')}
              className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer ${
                mode === 'system'
                  ? 'bg-white dark:bg-slate-700 shadow-2xs font-bold text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('system_theme')}
            </button>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-slate-100 dark:border-slate-800" />

        {/* 3. Preview Box */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">{t('ui_f1fbb2b43dca')}</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('ui_93de3b04f81c')}</p>
          </div>

          <div className="p-5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              className="px-4 py-2 rounded-lg text-white text-xs font-bold shadow-xs transition-colors"
              style={{ backgroundColor: accent.primary }}
            >
              {t('ui_e8ee6d3dd585')}</button>

            <button
              type="button"
              className="px-4 py-2 rounded-lg text-xs font-bold transition-colors"
              style={{ backgroundColor: accent.lightBg, color: accent.text }}
            >
              {t('ui_a53b571bd339')}</button>

            <span
              className="text-xs font-semibold underline underline-offset-2 cursor-pointer transition-colors"
              style={{ color: accent.primary }}
            >
              View lot L-0849
            </span>

            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
              style={{ backgroundColor: accent.lightBg, color: accent.text }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent.primary }} />
              {t('ui_b0dd9a8036a7')}</span>
          </div>
        </div>
      </div>

      {/* ========================================================
          CARD 2: YOUR ACCOUNT (EXACT ALIGNMENT FROM IMAGE 2)
         ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs p-7 space-y-5 transition-colors">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('ui_4ab291020939')}</h2>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-4 sm:grid-cols-6 py-0.5">
            <span className="text-slate-400 dark:text-slate-500 font-medium">{t('ui_709a23220f2c')}</span>
            <span className="font-semibold text-slate-900 dark:text-white col-span-3 sm:col-span-5 capitalize">
              {userName}
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 py-0.5">
            <span className="text-slate-400 dark:text-slate-500 font-medium">{t('ui_c3f104d13657')}</span>
            <span className="font-semibold text-slate-900 dark:text-white col-span-3 sm:col-span-5 capitalize">
              {userRole}
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 py-0.5">
            <span className="text-slate-400 dark:text-slate-500 font-medium">{t('ui_b1d702459399')}</span>
            <span className="font-semibold text-slate-900 dark:text-white col-span-3 sm:col-span-5 font-mono">
              {userMobile}
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={() => {
              authService.logout();
              router.replace('/login');
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs cursor-pointer"
          >
            {t('ui_8d421fb01232')}</button>
        </div>
      </div>
    </div>
  );
}