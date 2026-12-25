// Parcours Cubique : jouable hors connexion. Réseau d'abord, copie locale en secours.
const V='pc-2';
const CORE=['./','style.css?v=2','lib/three.min.js',...['moteur','niveaux','decor','heros','son','jeu','atelier'].map(n=>'js/'+n+'.js?v=2'),'manifest.webmanifest','icon.svg','icon-192.png',...Array.from({length:10},(_,i)=>'img/n'+(i+1)+'.jpg')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pc-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(k=>k.put(r,c));}return res;}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('./'):Response.error()))));
});
