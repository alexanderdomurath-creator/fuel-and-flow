// Network-First Service Worker mit Offline-Fallback für die App-Shell
const SHELL_CACHE = 'ember-shell-v20261230-648';
const SHELL_ASSETS = [
  './',
  './index.html',
  './demo-storage.js',
  './demo-seed.json',
  './auth.js',
  './ai-adapter.js',
  './ui-select.js',
  './unit-weights.js',
  './i18n.js',
  './app.js',
  './dashboard-charts.js',
  './dms.js',
  './media-capture.js',
  './sport.js',
  './inventory.js',
  './lager.js',
  './nonfood.js',
  './pharmacy.js',
  './habit-inventory.js',
  './belege.js',
  './maintenance-ui.js',
  './materials.js',
  './materials-sync.js',
  './article-tiers.js',
  './materials-report.js',
  './materials-prices.js',
  './materials-ean.js',
  './materials-dupes.js',
  './materials-check.js',
  './materials-to-recipe.js',
  './assets.js',
  './finance-export.js',
  './recipe-extras.js',
  './recipe-costing.js',
  './recipe-overhead-report.js',
  './recipe-import.js',
  './shopping-import.js',
  './finance-link.js',
  './co2-ledger.js',
  './timeline-mobility.js',
  './places.js',
  './household.js',
  './waste-ledger.js',
  './inventur.js',
  './bio-qm.js',
  './onboarding.js',
  './assets/anatomy-body.jpg',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];
// Externe Bibliotheken (Tailwind, SheetJS), die offline aus dem Cache kommen sollen
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdn.sheetjs.com', 'cdn.jsdelivr.net'];
const CDN_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js'
];

function isCacheableResponse(res) {
  return !!res && (res.ok || res.type === 'opaque');
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled([
        ...SHELL_ASSETS.map((url) =>
          fetch(url, { cache: 'reload' }).then((res) => {
            if (res && res.ok) return cache.put(url, res);
          })
        ),
        ...CDN_ASSETS.map((url) =>
          fetch(url, { mode: 'no-cors' }).then((res) => {
            if (isCacheableResponse(res)) return cache.put(url, res);
          })
        )
      ])
    )
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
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

// Optionaler Push-Handler (z. B. für zukünftigen Push-Relay oder externe Trigger im Android-Standby)
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = { body: event.data ? String(event.data.text() || '') : '' };
  }
  const title = payload.title || 'Pause beendet';
  const body = payload.body || 'Nächster Satz wartet – weiter geht’s.';
  const isRest = !payload.kind || payload.kind === 'rest';
  const iconUrl = new URL('./icon-192.png', self.location.href).href;
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag: payload.tag || (isRest ? 'rest-timer' : 'ember-reminder'),
      icon: iconUrl,
      badge: iconUrl,
      silent: payload.silent === true ? true : false,
      renotify: true,
      requireInteraction: isRest,
      vibrate: [180, 140, 180],
      actions: isRest ? [{ action: 'dismiss', title: 'Alarm aus' }] : [],
      data: { kind: payload.kind || 'rest' }
    })
  );
});

// Klick auf die Pausen-Benachrichtigung: App öffnen bzw. Aktionen ausführen
self.addEventListener('notificationclick', (event) => {
  const n = event.notification;
  const isRest = n && n.data && n.data.kind === 'rest';
  n.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      if (isRest && event.action === 'skip') {
        if (list.length) {
          list.forEach((c) => c.postMessage({ type: 'ff-rest-skip' }));
          return;
        }
        return self.clients.openWindow('./');
      }
      if (isRest && event.action === 'add30') {
        if (list.length) {
          list.forEach((c) => c.postMessage({ type: 'ff-rest-add30' }));
          return;
        }
        return self.clients.openWindow('./');
      }
      if (isRest && event.action === 'dismiss') {
        if (list.length) {
          list.forEach((c) => c.postMessage({ type: 'ff-rest-dismiss' }));
          return;
        }
        return;
      }
      const c = list.find((x) => 'focus' in x);
      if (c) {
        if (isRest) c.postMessage({ type: 'ff-rest-dismiss' });
        return c.focus();
      }
      return self.clients.openWindow('./');
    })
  );
});
