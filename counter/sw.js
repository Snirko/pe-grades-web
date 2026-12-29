// עובד גם בלי קליטה: קודם מהרשת (כדי לקבל עדכונים), ואם אין – מהעותק השמור
const CACHE = 'pe-counter-v1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    net.catch(() => {});
    // קליטה חלשה: לא מחכים יותר משתי שניות
    return Promise.race([net.catch(() => hit), new Promise((ok) => setTimeout(() => ok(hit), 2000))]);
  })());
});
