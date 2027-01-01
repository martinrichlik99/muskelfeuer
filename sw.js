// VERSION bei jeder Veröffentlichung hochzählen, sonst erscheint kein Update-Banner
const VERSION = 'muskelfeuer-v0.9.11', BILDER = 'muskelfeuer-bilder', BILDER_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/';
const DATEIEN = ['./', 'app.css', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/Archivo-normal-100-900-latin.woff2', 'fonts/Archivo-normal-100-900-latin-ext.woff2',
  'daten/uebungen.js', 'daten/foods_bls.js', 'daten/foods_ch.js', 'daten/foods_de.js', 'daten/zxing.min.js',
  'js/kern.js', 'js/speicher.js', 'js/figur.js', 'js/app.js', 'js/training.js', 'js/plaene.js', 'js/essen.js', 'js/ich.js', 'js/sync.js', 'js/videos.js', 'js/start.js'];
// Alles aus einem Guss: Seite und Skripte kommen immer aus derselben Version
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// Nur eigene Caches löschen, alle GitHub-Pages-Apps teilen sich die Adresse
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('muskelfeuer-v') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.url.startsWith(BILDER_URL)) e.respondWith(caches.open(BILDER).then(async c => { const da = await c.match(r); if (da) return da; const n = await fetch(r); if (n.ok) c.put(r, n.clone()); return n; }));
  else if (new URL(r.url).origin === location.origin) e.respondWith(caches.open(VERSION).then(async c => await c.match(r.mode === 'navigate' ? './' : r) || fetch(r)));
});
