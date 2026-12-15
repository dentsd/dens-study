/* Offline-cache voor Den's study environment.
   Elke pagina en elk bestand dat je één keer online opent, wordt bewaard en werkt daarna offline.
   Na een update laadt de site bij het volgende bezoek met internet automatisch de nieuwe versie. */
const CACHE='dse-v4';
const CORE=['./','index.html','css/style.css','js/config.js','js/sync.js','js/app.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png',
 'fonts/inter-latin-400-normal.woff2','fonts/inter-latin-500-normal.woff2','fonts/inter-latin-600-normal.woff2',
 'fonts/inter-tight-latin-600-normal.woff2','fonts/inter-tight-latin-700-normal.woff2','subjects/netwerken.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.open(CACHE).then(async c=>{
  const hit=await c.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
  return hit||net}));
});
