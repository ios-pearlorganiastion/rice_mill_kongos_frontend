'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, X } from 'lucide-react';
import { getPushState, onForegroundPush, registerPush, type PushState } from '../../../lib/fcm';
import { notificationTarget } from '../../../lib/notificationRoutes';
import { notificationService, type AppNotification } from '../../../services/notificationService';

const PAGE = 50;
const POLL_MS = 60_000;

export default function NotificationBell({ allowedPaths, isOwner }: { allowedPaths: string[]; isOwner: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);
  const [push, setPush] = useState<PushState>(getPushState);
  const view = useRef({ open: false, unreadOnly: false });
  const request = useRef(0);

  const refreshCount = useCallback(() => {
    notificationService.unreadCount().then(setUnread).catch(() => {});
  }, []);

  const load = useCallback(async (onlyUnread: boolean, skip = 0) => {
    const id = ++request.current;
    setLoading(true);
    setError('');
    try {
      const res = await notificationService.list(onlyUnread, skip, PAGE);
      if (id !== request.current) return; // a newer request replaced this one
      setItems((prev) => (skip ? [...prev, ...res.items] : res.items));
      setTotal(res.total);
      setUnread(res.unread_count);
    } catch {
      if (id === request.current) setError('Could not load notifications.');
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    view.current = { open, unreadOnly };
  }, [open, unreadOnly]);

  useEffect(() => {
    let stopped = false;
    let unsubscribe = () => {};

    refreshCount();
    registerPush(true)
      .then((state) => !stopped && setPush(state))
      .catch((err) => console.warn('Push registration failed', err));

    onForegroundPush((title, body) => {
      setToast({ title, body });
      refreshCount();
      if (view.current.open) void load(view.current.unreadOnly);
    })
      .then((off) => {
        if (stopped) off();
        else unsubscribe = off;
      })
      .catch(() => {});

    const timer = setInterval(refreshCount, POLL_MS);
    window.addEventListener('focus', refreshCount);
    return () => {
      stopped = true;
      unsubscribe();
      clearInterval(timer);
      window.removeEventListener('focus', refreshCount);
    };
  }, [load, refreshCount]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const toggle = () => {
    if (!open) void load(unreadOnly);
    setOpen(!open);
    setInfo('');
  };

  const openItem = async (item: AppNotification) => {
    if (!item.is_read) {
      try {
        await notificationService.markRead(item.id);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
        refreshCount();
      } catch {
        setError('Could not mark it as read.');
      }
    }
    const target = notificationTarget(item);
    if (target && allowedPaths.includes(target.path)) {
      setOpen(false);
      router.push(target.href);
    }
  };

  const markAll = async () => {
    try {
      await notificationService.markAllRead();
      await load(unreadOnly);
    } catch {
      setError('Could not mark all as read.');
    }
  };

  const enablePush = async () => {
    try {
      setPush(await registerPush(true));
    } catch {
      setError('Could not enable push alerts.');
    }
  };

  const sendTest = async () => {
    setInfo('');
    setError('');
    try {
      await notificationService.testPush();
      setInfo('Test push sent.');
      await load(unreadOnly);
    } catch {
      setError('Test push failed.');
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        className="relative cursor-pointer rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close notifications" onClick={() => setOpen(false)} />
          <div className="fixed inset-x-2 top-16 z-40 flex max-h-[75vh] flex-col rounded-2xl border border-slate-200 bg-white text-xs shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 p-3 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Notifications</span>
              <button type="button" onClick={markAll} disabled={!unread} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-teal-600 disabled:opacity-40">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all as read
              </button>
            </div>

            <div className="flex gap-2 px-3 pt-2">
              {[false, true].map((only) => (
                <button
                  key={String(only)}
                  type="button"
                  onClick={() => {
                    setUnreadOnly(only);
                    setItems([]);
                    void load(only);
                  }}
                  className={`cursor-pointer rounded-lg px-3 py-1 font-semibold ${unreadOnly === only ? 'bg-teal-600 text-white' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  {only ? 'Unread' : 'All'}
                </button>
              ))}
            </div>

            {push === 'default' && (
              <button type="button" onClick={enablePush} className="mx-3 mt-2 cursor-pointer rounded-xl bg-teal-50 p-2 font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                Enable push alerts on this device
              </button>
            )}
            {push === 'denied' && <p className="px-3 pt-2 text-amber-600">Notifications are blocked. Allow them in your browser’s site settings, then reload.</p>}
            {error && <p className="px-3 pt-2 text-rose-600">{error}</p>}
            {info && <p className="px-3 pt-2 text-emerald-600">{info}</p>}

            <ul className="min-h-0 flex-1 overflow-y-auto p-2">
              {items.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => openItem(item)} className="flex w-full cursor-pointer gap-2 rounded-xl p-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.is_read ? 'bg-transparent' : 'bg-teal-500'}`} />
                    <span className="min-w-0">
                      <span className={`block text-slate-900 dark:text-slate-100 ${item.is_read ? 'font-medium' : 'font-bold'}`}>{item.title || 'Notification'}</span>
                      <span className="block break-words text-slate-500 dark:text-slate-400">{item.body || item.message}</span>
                      {item.created_at && <span className="block text-[10px] text-slate-400">{new Date(item.created_at).toLocaleString()}</span>}
                    </span>
                  </button>
                </li>
              ))}
              {!items.length && <li className="p-4 text-center text-slate-500">{loading ? 'Loading…' : 'No notifications'}</li>}
              {items.length > 0 && items.length < total && (
                <li className="text-center">
                  <button type="button" disabled={loading} onClick={() => load(unreadOnly, items.length)} className="cursor-pointer p-2 font-semibold text-teal-600">
                    {loading ? 'Loading…' : 'Load more'}
                  </button>
                </li>
              )}
            </ul>

            {isOwner && (
              <button type="button" onClick={sendTest} className="cursor-pointer border-t border-slate-100 p-2 font-semibold text-slate-500 dark:border-slate-800">
                Send test push to owners
              </button>
            )}
          </div>
        </>
      )}

      {toast && (
        <div role="status" className="fixed bottom-4 right-4 z-[90] flex w-72 gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-slate-900 dark:text-white">{toast.title}</p>
            <p className="text-slate-500 dark:text-slate-400">{toast.body}</p>
          </div>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="cursor-pointer self-start text-slate-400">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
