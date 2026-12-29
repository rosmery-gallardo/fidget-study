// El service worker guarda la app en el móvil para que funcione sin internet.
// Qué guarda: los archivos de archivos-offline.json (se genera solo con
// `npm run preparar`) y los temas que diga preguntas/indice.json. No hay
// ninguna lista que escribir a mano.
const CACHE = 'fidget-study';

const leer = (ruta) => fetch(ruta).then((r) => r.json());

// INSTALL: la primera vez guarda la app y todos los temas.
// skipWaiting() activa la versión nueva sin esperar a cerrar la app.
self.addEventListener('install', (e) => {
  e.waitUntil(
    Promise.all([leer('archivos-offline.json'), leer('preguntas/indice.json')])
      .then(([archivos, indice]) => [...archivos, ...indice.unidades.map((u) => `preguntas/${u}`)])
      .then((todo) => caches.open(CACHE).then((c) => c.addAll(todo)))
      .then(() => self.skipWaiting()),
  );
});

// ACTIVATE: borra las cachés de versiones antiguas de la app.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(claves.filter((k) => k.startsWith('fidget-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// FETCH: "primero la red". Con internet siempre tienes lo último y la copia
// se actualiza sola, así que tus cambios en GitHub se ven sin hacer nada más.
// Sin internet (el túnel del bus) se usa la copia guardada.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Solo guardamos archivos de la propia app, nunca de otras webs
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    // no-cache: pregunta siempre al servidor si el archivo ha cambiado, para
    // que una versión nueva se vea al momento y no a los 10 minutos.
    fetch(e.request, { cache: 'no-cache' })
      .then((resp) => {
        const copia = resp.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
