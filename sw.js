// ── Up & Down the River — Service Worker ──────────────────────────────────────
const CACHE_NAME = 'river-scores-v1';

// Local assets — pre-cached on install (guaranteed offline)
const LOCAL_ASSETS = [
  './river-scores.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// CDN assets — fetched and cached dynamically on first use
const CDN_ORIGINS = [
  'unpkg.com',
  'cdn.tailwindcss.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
];

// ── Install: pre-cache local files ────────────────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(LOCAL_ASSETS))
      .then(() => self.skipWaiting())
      .catch(err => console.error('[SW] Install cache failed:', err))
  );
});

// ── Activate: purge old caches ────────────────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(k => k !== CACHE_NAME)
            .map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// ── Fetch: cache-first for local, network-first for CDN ───────────────────────
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const isCDN = CDN_ORIGINS.some(origin => url.hostname.includes(origin));

  if (isCDN) {
    // Network-first for CDN: stay fresh, fall back to cache when offline
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  } else {
    // Cache-first for local assets
    event.respondWith(
      caches.match(event.request)
        .then(cached => {
          if (cached) return cached;
          return fetch(event.request).then(response => {
            if (response && response.status === 200) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
            }
            return response;
          });
        })
        .catch(() => caches.match('./river-scores.html'))
    );
  }
});
