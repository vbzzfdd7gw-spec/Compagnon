/* Familiers — jeu jouable hors ligne : réseau d'abord, cache en secours */
const CACHE = 'familiers-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', ...['data', 'monstres', 'monstres2', 'vendor/three', 'moteur3d', 'modeles3d', 'rendu3d', 'atelier', 'decor', 'cartes', 'son', 'etat', 'ui', 'monde', 'combat', 'scenes'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('familiers-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
