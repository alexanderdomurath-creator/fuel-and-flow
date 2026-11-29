// Network-First Service Worker mit Offline-Fallback für die App-Shell
const SHELL_CACHE = 'fuel-flow-shell-v20261129-70';
const SHELL_ASSETS = [
  './',
  './index.html',
  './app.js',
  './sport.js',
  './assets/anatomy-body.jpg',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];
// Externe Bibliotheken (Tailwind, SheetJS), die offline aus dem Cache kommen sollen
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdn.sheetjs.com'];
const CDN_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'
];

function isCacheableResponse(res) {
  return !!res && (res.ok || res.type === 'opaque');
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled([
        ...SHELL_ASSETS.map((url) => cache.add(url)),
        ...CDN_ASSETS.map((url) =>
          fetch(url, { mode: 'no-cors' }).then((res) => {
            if (isCacheableResponse(res)) return cache.put(url, res);
          })
        )
      ])
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // CDN-Bibliotheken: Network-First, offline Fallback auf die gecachte Kopie
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((networkRes) => {
          if (isCacheableResponse(networkRes)) {
            const clone = networkRes.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return networkRes;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then((cached) => cached || Response.error())
        )
    );
    return;
  }

  // Nur Same-Origin-Dateien (App-Shell) im Offline-Fallback cachen – API-Calls (Supabase, Gemini, OFF, USDA) nie cachen
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((networkRes) => {
        if (networkRes && networkRes.ok && networkRes.type === 'basic') {
          const clone = networkRes.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html', { ignoreSearch: true });
          return Response.error();
        })
      )
  );
});
