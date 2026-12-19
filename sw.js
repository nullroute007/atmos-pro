const CACHE_NAME = 'atmos-pro-shell-v1';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/404.html',
  '/manifest.json',
  '/styles/variables.css',
  '/styles/base.css',
  '/styles/layout.css',
  '/styles/components.css',
  '/styles/intro.css',
  '/styles/wave-graph.css',
  '/styles/modals.css',
  '/js/app.js',
  '/js/config.js',
  '/js/state.js',
  '/js/engines/audioEngine.js',
  '/js/engines/voiceEngine.js',
  '/js/engines/backgroundEngine.js',
  '/js/engines/introEngine.js',
  '/js/ui/topBar.js',
  '/js/ui/sidebarNav.js',
  '/js/ui/heroView.js',
  '/js/ui/waveGraph.js',
  '/js/ui/cityStack.js',
  '/js/ui/radarTab.js',
  '/js/ui/aqiLabTab.js',
  '/js/ui/extendedTab.js',
  '/js/ui/settingsTab.js',
  '/js/ui/modals.js',
  '/assets/icons/brand-globe.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Bypass cache for live Open-Meteo, AQI, geocoding, and radar requests
  if (
    url.hostname.includes('open-meteo.com') ||
    url.hostname.includes('rainviewer.com') ||
    url.hostname.includes('tile.openstreetmap.org')
  ) {
    return;
  }

  // Same-origin static assets: cache-first with network fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => caches.match('/404.html'));
      })
    );
  }
});