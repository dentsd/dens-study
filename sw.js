/* Offline-cache voor Den's study environment.
   Elke pagina en elk bestand dat je één keer online opent, wordt bewaard en werkt daarna offline.
   Met internet haalt de site altijd eerst de nieuwste versie; zonder internet gebruikt ze de bewaarde kopie. */
const CACHE='dse-v19';
const CORE=['./','index.html','css/style.css','js/config.js','js/sync.js','js/focus.js','js/app.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png',
 'fonts/inter-latin-400-normal.woff2','fonts/inter-latin-500-normal.woff2','fonts/inter-latin-600-normal.woff2',
 'fonts/inter-tight-latin-600-normal.woff2','fonts/inter-tight-latin-700-normal.woff2','subjects/netwerken.js','subjects/netwerken-oefeningen.js','subjects/itessentials.js','js/oefen.js','js/code.js','subjects/webessentials.js','subjects/webessentials-oefeningen.js','subjects/webessentials-code.js','subjects/web/album.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.open(CACHE).then(async c=>{
  try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)c.put(e.request,r.clone());return r}
  catch(err){const hit=await c.match(e.request,{ignoreSearch:true});if(hit)return hit;throw err}}));
});
