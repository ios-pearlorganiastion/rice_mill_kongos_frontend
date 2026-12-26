/* Background push for Kognos CRM. Config arrives in the registration URL (see lib/fcm.ts). */

// Must be added before the Firebase scripts so this click handler runs first.
self.addEventListener('notificationclick', (event) => {
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      // An open tab is focused as it is, so unsaved form input is not lost.
      return open ? open.focus() : self.clients.openWindow('/dashboard');
    })
  );
});

// Keep the version equal to the "firebase" package in package.json.
importScripts('https://www.gstatic.com/firebasejs/13.5.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/13.5.0/firebase-messaging-compat.js');

firebase.initializeApp(Object.fromEntries(new URL(self.location.href).searchParams));

firebase.messaging().onBackgroundMessage((payload) => {
  // Messages with a "notification" block are already displayed by Firebase; showing again would duplicate.
  if (payload.notification) return undefined;
  const data = payload.data || {};
  return self.registration.showNotification(data.title || 'Kognos CRM', {
    body: data.body || '',
    icon: '/icon.svg',
  });
});
