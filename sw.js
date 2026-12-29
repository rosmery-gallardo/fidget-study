const CACHE = 'fidget-study';

const leer = (ruta) => fetch(ruta).then((r) => r.json());

self.addEventListener('install', (e) => {
  e.waitUntil(
    Promise.all([leer('archivos-offline.json'), leer('preguntas/indice.json')])
      .then(([archivos, indice]) => [...archivos, ...indice.unidades.map((u) => `preguntas/${u}`)])
      .then((todo) => caches.open(CACHE).then((c) => c.addAll(todo)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((k) => k.startsWith('fidget-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
