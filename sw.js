// Wrapt service worker: makes the app installable and opens instantly.
// App files: network first (so updates arrive), cache as fallback.
// Map tiles, search and routing are never cached here.
const CACHE = 'vimap-v62';
const SHELL = ['./', 'index.html', 'style.css', 'mapstyle.js', 'app.js', 'gta.js', 'places.js', 'voice.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'fonts/AG-Transport-Heavy.ttf', 'fonts/Jersey10-Regular.ttf'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
