'use client';

import React, { useState, useEffect, useMemo, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import {
  authService,
  getStoredRole,
  subscribeToStorage,
  type UserProfile,
} from '../../services/authService';
import NotificationBell from '../components/notifications/NotificationBell';
import { AttendanceProvider } from './attendance/AttendanceContext';
import { NAV_GROUPS, ROLE_LABELS, ROLE_NAV_KEYS } from '../components/layout/navConfig';
import { DashboardLiveClock, HeaderDutyPill } from '../components/layout/DashboardHeaderWidgets';
import { LogoutConfirmModal } from '../components/layout/LogoutConfirmModal';
import {
  Settings,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  UserRound,
} from 'lucide-react';

// Storage helpers imported from authService

function getStoredProfileSnapshot() {
  if (typeof window === 'undefined') return '';

  let profile: UserProfile = {};
  const profileStr = localStorage.getItem('user_profile');
  if (profileStr) {
    try {
      profile = JSON.parse(profileStr) as UserProfile;
    } catch { }
  }

  const token = localStorage.getItem('access_token') || '';
  const name =
    profile.name ||
    profile.full_name ||
    localStorage.getItem('kognos_user') ||
    decodeNameFromToken(token) ||
    'User';

  return JSON.stringify({
    ...profile,
    name,
    role: profile.role || getStoredRole(),
    mobile: profile.mobile || localStorage.getItem('user_mobile') || '',
  });
}

function getInitials(name: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function decodeNameFromToken(token: string): string {
  try {
    if (!token || !token.includes('.')) return '';
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const decoded = JSON.parse(jsonPayload);
    return decoded.name || decoded.full_name || decoded.user_name || decoded.username || '';
  } catch {
    return '';
  }
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { accent, resolvedMode, setThemeMode } = useTheme();
  const { t, currentLanguage } = useLanguage();
  const normalizedRole = useSyncExternalStore(subscribeToStorage, getStoredRole, () => '');
  const profileSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getStoredProfileSnapshot,
    () => ''
  );
  const userProfile = useMemo<UserProfile>(() => {
    if (!profileSnapshot) return {};
    try {
      return JSON.parse(profileSnapshot) as UserProfile;
    } catch {
      return {};
    }
  }, [profileSnapshot]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showProfilePopup, setShowProfilePopup] = useState(false);
  const hasToken = useSyncExternalStore<boolean | null>(
    subscribeToStorage,
    () => Boolean(localStorage.getItem('access_token')?.trim()),
    () => null
  );
  const isAuthChecking = hasToken !== true;

  const userName = userProfile.name || userProfile.full_name || 'User';

  useEffect(() => {
    if (hasToken === false) {
      router.replace('/login');
    }
  }, [hasToken, router]);

  const handleConfirmLogout = () => {
    authService.logout();
    setShowLogoutModal(false);
    router.replace('/login');
  };

  const allItems = useMemo(() => NAV_GROUPS.flatMap((g) => g.items), []);
  const visibleNavGroups = useMemo(() => {
    if (normalizedRole === 'owner') return NAV_GROUPS;
    const roleKeys = ROLE_NAV_KEYS[normalizedRole] || ['overview', 'appointments'];
    const visibleNavKeys = Array.from(new Set([...roleKeys, 'attendance']));
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => visibleNavKeys.includes(item.key)),
    })).filter((group) => group.items.length > 0);
  }, [normalizedRole]);

  const isRouteAllowed = useMemo(() => {
    if (normalizedRole === 'owner') return true;
    if (pathname === '/dashboard' || pathname === '/dashboard/settings' || pathname.startsWith('/dashboard/attendance')) {
      return true;
    }
    if (!normalizedRole) return false;
    return visibleNavGroups.some((group) =>
      group.items.some((item) =>
        item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href)
      )
    );
  }, [normalizedRole, pathname, visibleNavGroups]);

  useEffect(() => {
    if (hasToken === true && !isRouteAllowed) {
      router.replace('/dashboard');
    }
  }, [hasToken, isRouteAllowed, router]);
  const activeItem =
    allItems.find((item) =>
      item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href)
    ) ||
    (pathname === '/dashboard/settings'
      ? { name: 'Settings', key: 'settings', subtitleKey: 'settings_subtitle' }
      : { name: 'Overview', key: 'overview', subtitleKey: 'overview_subtitle' });

  const activeTranslationKey = activeItem.key;
  const exactPageTitle =
    t(activeTranslationKey) !== activeTranslationKey ? t(activeTranslationKey) : activeItem.name;
  const userInitials = getInitials(userName);
  const userRole =
    ROLE_LABELS[normalizedRole] ||
    (normalizedRole
      ? normalizedRole.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : 'User');

  if (isAuthChecking || !isRouteAllowed) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#fffaf0] dark:bg-[#0b1729]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#112b50] dark:border-[#ffbd3b] border-t-transparent" />
      </div>
    );
  }

  return (
    <AttendanceProvider>
    <div
      className={`h-screen w-screen flex overflow-hidden font-sans transition-colors duration-200 ${resolvedMode === 'dark' ? 'dark bg-[#0b1729] text-slate-100' : 'bg-[#fffaf0] text-[#11213a]'
        }`}
    >
      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* 1. SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-[#fffaf0] dark:bg-[#11213a] border-r border-[#11213a]/15 dark:border-slate-800/80 flex flex-col justify-between shrink-0 transform transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Top Logo */}
          <div className="h-16 px-5 border-b border-[#11213a]/15 dark:border-slate-800/80 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-xs"
                style={{ backgroundColor: accent.primary }}
              >
                {t('ui_a7ee38bb7be4')}</div>
              <div className="flex flex-col leading-tight">
                <span className="font-bold text-sm text-slate-900 dark:text-white">{t('ui_66e83e42f8e1')}</span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  {t('ui_7618e15de46d')}</span>
              </div>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links with Planning / Schedule Included */}
          <nav className="p-3 space-y-3 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
            {visibleNavGroups.map((grp, idx) => (
              <div key={idx} className="space-y-1">
                {grp.group && (
                  <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 px-3 py-0.5 uppercase tracking-wider">
                    {grp.groupKey &&
                      t(`group_${grp.groupKey}`) !== `group_${grp.groupKey}`
                      ? t(`group_${grp.groupKey}`)
                      : grp.group}
                  </div>
                )}
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === '/dashboard'
                      ? pathname === '/dashboard'
                      : pathname.startsWith(item.href);

                  const translationKey = item.key;
                  const displayName =
                    t(translationKey) !== translationKey ? t(translationKey) : item.name;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`group flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${isActive
                        ? 'font-bold shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-[#efe8db]/70 dark:hover:bg-slate-800/60 hover:text-[#11213a] dark:hover:text-white'
                        }`}
                      style={{
                        backgroundColor: isActive
                          ? resolvedMode === 'dark'
                            ? 'rgba(255, 189, 59, 0.16)'
                            : accent.lightBg
                          : undefined,
                        color: isActive ? (resolvedMode === 'dark' ? '#ffbd3b' : accent.text) : undefined,
                      }}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs ${item.iconBg} ${item.iconColor}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="truncate">{displayName}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Profile & Settings */}
        <div className="p-3 border-t border-[#11213a]/15 dark:border-slate-800/80 space-y-2 shrink-0 bg-[#fffaf0] dark:bg-[#11213a]">
          <Link
            href="/dashboard/settings"
            onClick={() => setSidebarOpen(false)}
            className={`group flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${pathname === '/dashboard/settings'
              ? 'font-bold shadow-2xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-[#efe8db]/70 dark:hover:bg-slate-800'
              }`}
            style={{
              backgroundColor:
                pathname === '/dashboard/settings'
                  ? resolvedMode === 'dark'
                    ? 'rgba(255, 189, 59, 0.16)'
                    : accent.lightBg
                  : undefined,
              color:
                pathname === '/dashboard/settings'
                  ? resolvedMode === 'dark'
                    ? '#ffbd3b'
                    : accent.text
                  : undefined,
            }}
          >
            <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-2xs">
              <Settings className="w-4 h-4" />
            </div>
            <span>{t('settings')}</span>
          </Link>

          <div className="flex items-center justify-between p-2 rounded-xl bg-[#efe8db]/60 dark:bg-slate-800/60 border border-[#11213a]/10 dark:border-slate-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 uppercase shadow-xs"
                style={{ backgroundColor: accent.primary }}
              >
                {userInitials}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-950 dark:text-slate-200 truncate capitalize">
                  {userName || 'Mill Owner'}
                </div>
                <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 capitalize truncate">
                  {userRole || 'Owner'}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowLogoutModal(true)}
              className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg cursor-pointer transition-colors"
              title={t('sign_out')}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* 2. STICKY NAVBAR */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto overflow-x-hidden">
        <header className="sticky top-0 z-30 w-full backdrop-blur-md bg-[#fffaf0]/95 dark:bg-[#11213a]/95 border-b border-[#11213a]/15 dark:border-slate-800/80 px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 transition-colors shadow-2xs">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label={t('ui_24d219905fb8')}
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white capitalize truncate">
                {exactPageTitle}
              </h1>

              <DashboardLiveClock currentLanguage={currentLanguage} t={t} />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Quick Header Punch In / Punch Out Button */}
            <HeaderDutyPill />

            <NotificationBell
              isOwner={normalizedRole === 'owner'}
              allowedPaths={visibleNavGroups.flatMap((g) => g.items.map((i) => i.href))}
            />

            <button
              type="button"
              onClick={() => setThemeMode(resolvedMode === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shadow-2xs"
              title={resolvedMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {resolvedMode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProfilePopup((open) => !open)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white shadow-sm ring-2 ring-white dark:ring-slate-800 hover:opacity-90 transition-opacity cursor-pointer"
                style={{ backgroundColor: accent.primary }}
                aria-label={t('ui_3146b0083dd0')}
                aria-expanded={showProfilePopup}
              >
                <UserRound className="w-4 h-4" />
              </button>

              {showProfilePopup && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-30 cursor-default"
                    aria-label={t('ui_fa388a7d025f')}
                    onClick={() => setShowProfilePopup(false)}
                  />
                  <div className="absolute right-0 top-full z-40 mt-2 w-[calc(100vw-2rem)] max-w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-xl">
                    <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold"
                        style={{ backgroundColor: accent.primary }}
                      >
                        {userInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {userProfile.name || userProfile.full_name || userName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                          {userRole}
                        </div>
                      </div>
                    </div>

                    <dl className="space-y-2.5 pt-3 text-xs">
                      <div className="flex justify-between gap-3">
                        <dt className="text-slate-500 dark:text-slate-400">{t('ui_b1d702459399')}</dt>
                        <dd className="text-slate-800 dark:text-slate-200 font-medium text-right">
                          {userProfile.mobile || '—'}
                        </dd>
                      </div>
                      {userProfile.id && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-slate-500 dark:text-slate-400">{t('ui_23bf49dab136')}</dt>
                          <dd className="text-slate-800 dark:text-slate-200 font-medium text-right">
                            {userProfile.id}
                          </dd>
                        </div>
                      )}
                      {userProfile.email && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-slate-500 dark:text-slate-400">{t('ui_84add5b29527')}</dt>
                          <dd className="text-slate-800 dark:text-slate-200 font-medium text-right break-all">
                            {userProfile.email}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <Link
                      href="/dashboard/settings"
                      onClick={() => setShowProfilePopup(false)}
                      className="mt-4 block w-full rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 text-center text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {t('ui_b58f23e301b6')}</Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className={`flex-1 p-3 sm:p-6 lg:p-8 min-w-0 ${pathname === '/dashboard' ? 'dashboard-overview' : ''}`}>
          {children}
        </main>
      </div>

      {/* Confirmation Modal */}
      {showLogoutModal && (
        <LogoutConfirmModal
          onCancel={() => setShowLogoutModal(false)}
          onConfirm={handleConfirmLogout}
          t={t}
        />
      )}
    </div>
    </AttendanceProvider>
  );
}