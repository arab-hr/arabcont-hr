const CACHE_NAME = 'arabcont-hr-v2.44';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-First with silent background refresh (Stale-While-Revalidate)
// Opens INSTANTLY (<0.2s) offline or on weak mobile signal, never hangs on splash screen.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(e.request).then((cached) => {
        const networkFetch = fetch(e.request, { cache: 'no-cache' })
          .then((res) => {
            if (res && res.status === 200) {
              cache.put(e.request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);

        if (cached) {
          e.waitUntil(networkFetch);
          return cached;
        }
        return networkFetch.then((res) => res || cache.match('./index.html'));
      })
    )
  );
});
