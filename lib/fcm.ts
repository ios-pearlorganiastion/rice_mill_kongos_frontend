// Firebase Cloud Messaging for the web. The SDK is loaded on demand so it stays out of the first page load.
import api from './axios';
import { firebaseConfig, vapidKey } from './firebaseConfig';

const TOKEN_KEY = 'fcm_token';
const SW_URL = `/firebase-messaging-sw.js?${new URLSearchParams(firebaseConfig)}`;
// Separate scope, so it does not replace the PWA worker (/sw.js) that owns "/".
const SW_SCOPE = '/firebase-cloud-messaging-push-scope';

export type PushState = 'unsupported' | 'default' | 'granted' | 'denied';

export function getPushState(): PushState {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  return Notification.permission;
}

async function loadMessaging() {
  if (getPushState() === 'unsupported') return null;
  const [{ initializeApp, getApps }, sdk] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
  ]);
  if (!(await sdk.isSupported())) return null;
  const app = getApps()[0] || initializeApp(firebaseConfig);
  return { sdk, messaging: sdk.getMessaging(app) };
}

function deactivate(fcmToken: string, authToken: string) {
  // Plain fetch: a 401 here must not trigger the axios session-expiry redirect.
  return fetch(`${api.defaults.baseURL}/notifications/fcm-token?fcm_token=${encodeURIComponent(fcmToken)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${authToken}` },
    keepalive: true,
  }).catch(() => undefined);
}

/** Saves this browser's token for the logged-in user. Call with prompt=true to ask for permission. */
export async function registerPush(prompt = false): Promise<PushState> {
  let state = getPushState();
  if (state === 'default' && prompt) state = await Notification.requestPermission();
  const authToken = localStorage.getItem('access_token');
  if (state !== 'granted' || !authToken) return state;

  const fcm = await loadMessaging();
  if (!fcm) return 'unsupported';

  const registration = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  // getToken needs an active worker, which a first-time registration does not have yet.
  const worker = registration.installing || registration.waiting;
  if (!registration.active && worker) {
    await new Promise<void>((resolve) => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'activated') resolve();
      });
    });
  }

  const fcmToken = await fcm.sdk.getToken(fcm.messaging, { vapidKey, serviceWorkerRegistration: registration });
  if (!fcmToken || localStorage.getItem('access_token') !== authToken) return state;

  await api.post('/notifications/fcm-token', { fcm_token: fcmToken, device_type: 'web' });
  // The user may have signed out while the request was in flight.
  if (localStorage.getItem('access_token') !== authToken) await deactivate(fcmToken, authToken);
  else localStorage.setItem(TOKEN_KEY, fcmToken);
  return state;
}

/** Call BEFORE the access token is removed. */
export function unregisterPush() {
  const fcmToken = localStorage.getItem(TOKEN_KEY);
  const authToken = localStorage.getItem('access_token');
  if (fcmToken && authToken) {
    localStorage.removeItem(TOKEN_KEY);
    void deactivate(fcmToken, authToken);
  }
}

/** After an expired session: drop the browser token so this device stops receiving that user's pushes. */
export async function discardStalePushToken() {
  if (!localStorage.getItem(TOKEN_KEY)) return;
  try {
    const fcm = await loadMessaging();
    if (fcm) await fcm.sdk.deleteToken(fcm.messaging);
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Retried the next time the login page opens.
  }
}

export async function onForegroundPush(handler: (title: string, body: string) => void) {
  const fcm = await loadMessaging();
  if (!fcm) return () => {};
  return fcm.sdk.onMessage(fcm.messaging, (payload) => {
    handler(
      payload.notification?.title || payload.data?.title || 'Kognos CRM',
      payload.notification?.body || payload.data?.body || ''
    );
  });
}
