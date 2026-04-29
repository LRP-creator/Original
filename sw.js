const CACHE = 'cinelog-v3';
const ASSETS = ['/CineLog_Original/', '/CineLog_Original/index.html', '/CineLog_Original/manifest.json'];

// These domains always go straight to network - NEVER cache API calls
const NETWORK_ONLY = [
  'api.themoviedb.org',
  'image.tmdb.org',
  'omdbapi.com',
  'api.github.com',
  'generativelanguage.googleapis.com',
  'openrouter.ai',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(c => {
      // Try to cache app shell, ignore failures
      return Promise.allSettled(ASSETS.map(a => c.add(a)));
    })
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  
  // Always network for APIs and external resources
  if (NETWORK_ONLY.some(domain => url.hostname.includes(domain))) {
    e.respondWith(
      fetch(e.request).catch(() => new Response('', {status: 503}))
    );
    return;
  }
  
  // For same-origin requests: try network first, fall back to cache
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(e.request, clone));
          }
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }
  
  // For everything else: network with cache fallback
  e.respondWith(
    fetch(e.request).catch(() => caches.match(e.request))
  );
});
