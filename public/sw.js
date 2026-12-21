const CACHE_NAME = 'hotdeals-static-v1';
const STATIC_SHELL = ['/', '/manifest.json', '/icon.svg', '/icon-192.png', '/icon-512.png'];

const BYPASS_HOST_PATTERNS = [
  /youtube\.com$/i,
  /youtube-nocookie\.com$/i,
  /youtu\.be$/i,
  /googlevideo\.com$/i,
  /ytimg\.com$/i,
  /ggpht\.com$/i,
];

function shouldBypassRequest(request) {
  if (request.method !== 'GET') return true;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return true;
  }

  // Only handle http(s) requests
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;

  // Never cache YouTube embeds, streams, or thumbnails
  if (BYPASS_HOST_PATTERNS.some((pattern) => pattern.test(url.hostname))) {
    return true;
  }

  // Skip cross-origin requests so live APIs and media always hit the network cleanly
  if (url.origin !== self.location.origin) return true;

  // Never interfere with API routes, dev server modules, or HMR endpoints
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.includes('hot-update') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return true;
  }

  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(STATIC_SHELL.map((asset) => cache.add(asset)))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (shouldBypassRequest(request)) return;

  // Network-first strategy keeps live data fresh while supporting basic offline shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  const isStaticAsset =
    STATIC_SHELL.includes(new URL(request.url).pathname) ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(new URL(request.url).pathname);

  if (!isStaticAsset) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
