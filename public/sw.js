// Service worker BARA: cangkang aplikasi tersimpan agar relawan tetap bisa membuka aplikasi tanpa sinyal.
const V = 'bara-v1';
const SHELL = ['/', '/css/app.css', '/js/main.js', '/js/ui.js', '/js/map.js', '/js/views-public.js', '/js/views-apps.js',
  '/fonts/inter-latin-wght-normal.woff2', '/fonts/source-serif-4-latin-600-normal.woff2', '/fonts/source-serif-4-latin-400-normal.woff2',
  '/assets/icon-64.png', '/assets/icon-192.png', '/manifest.webmanifest'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/iot/stream')) return;
  if (u.pathname.startsWith('/api/')) {
    // data: jaringan dulu, cadangan dari cache
    e.respondWith(fetch(e.request).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match('/'))));
});
