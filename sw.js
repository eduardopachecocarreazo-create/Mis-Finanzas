const CACHE_NAME = 'mis-finanzas-2026-12-15-cfc6b55b';

// Archivos propios de la app (app shell)
const APP_SHELL = [
  './',
  './index.html',
  './bundle.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  // cache: 'reload' pide cada archivo a la red, saltándose la caché HTTP del navegador.
  // GitHub Pages permite guardar los archivos hasta 10 min (max-age=600): sin esto, si
  // salen dos versiones seguidas, la nueva podía guardarse con el bundle.js anterior.
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .catch(() => {})
  );
  self.skipWaiting();
});

// Solo borra las cachés viejas de ESTA app (prefijo 'mis-finanzas-'). Otras apps
// publicadas en el mismo dominio de GitHub Pages (p. ej. App Fitness) tienen sus
// propias cachés; si se borraran, esas apps dejarían de abrir sin internet.
const CACHE_PREFIX = 'mis-finanzas-';

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names
        .filter((n) => n.startsWith(CACHE_PREFIX) && n !== CACHE_NAME)
        .map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// Estrategia:
// - Archivos propios (mismo origen): cache-first, para que abra instantáneo y funcione offline.
// - Recursos externos (CDN de React/Recharts/íconos/fuentes): network-first con respaldo en caché,
//   así la primera vez que hay internet se guardan y luego funcionan sin conexión.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        return res;
      }))
    );
  } else {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
