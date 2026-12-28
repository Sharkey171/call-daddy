const me = '/' + location.search;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  const [role, key] = [...new URLSearchParams(location.search)][0] || [];
  e.waitUntil(self.registration.showNotification(d.title || 'Incoming call', { body: d.body || 'Tap to answer', icon: '/icon.png', tag: d.tag || 'call', renotify: true, requireInteraction: !d.tag, vibrate: d.tag ? [200, 100, 200] : [600, 250, 600, 250, 600] }).then(() => fetch(`/api/got?k=${key}&r=${role}`, { method: 'POST' })).catch(() => {}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l[0] ? l[0].focus() : clients.openWindow(me)));
});
