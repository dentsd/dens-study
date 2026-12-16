/* Offline-cache voor Den's study environment.
   Elke pagina en elk bestand dat je één keer online opent, wordt bewaard en werkt daarna offline.
   Met internet haalt de site altijd eerst de nieuwste versie; zonder internet gebruikt ze de bewaarde kopie. */
const CACHE='dse-v50';
const LIB='dse-lib-pglite-0.6.3'; // grote bestanden (PostgreSQL): blijven bewaard tussen versies
const LIBFILES=['lib/pglite/chunk-5PTOP5DE.js','lib/pglite/chunk-7O2IVZZB.js','lib/pglite/chunk-AU4IILKL.js','lib/pglite/chunk-HBCPSGEM.js','lib/pglite/chunk-NCFQC66Q.js','lib/pglite/chunk-OANWZUZO.js','lib/pglite/chunk-PURHYGXJ.js','lib/pglite/chunk-PWZJGQNL.js','lib/pglite/chunk-TJQEADO5.js','lib/pglite/index.js','lib/pglite/initdb.js','lib/pglite/initdb.wasm','lib/pglite/pglite.data','lib/pglite/pglite.js','lib/pglite/pglite.wasm'];
const CORE=['./','index.html','css/style.css','js/config.js','js/sync.js','js/dock.js','js/focus.js','js/app.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png',
 'fonts/inter-latin-400-normal.woff2','fonts/inter-latin-500-normal.woff2','fonts/inter-latin-600-normal.woff2',
 'fonts/inter-tight-latin-600-normal.woff2','fonts/inter-tight-latin-700-normal.woff2','subjects/netwerken.js','subjects/netwerken-oefeningen.js','subjects/itessentials.js','js/oefen.js','js/code.js','subjects/webessentials.js','subjects/webessentials-oefeningen.js','subjects/webessentials-code.js','subjects/web/album.svg','js/sql.js','js/spotify.js','js/spotify-id.js','subjects/dataessentials.js','subjects/dataessentials-sql.js','subjects/data/hr.sql','subjects/linuxessentials.js','subjects/linuxessentials-lx.js','subjects/linuxessentials-toets.js','js/lx/data.js','js/lx/core.js','js/lx/cmds.js','js/lx/sys.js','js/lx/man.js','js/linux.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
 caches.open(LIB).then(async c=>{for(const f of LIBFILES){if(!(await c.match(f)))try{await c.add(f)}catch(err){}}})});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==LIB).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 if(new URL(e.request.url).pathname.includes('/lib/')){e.respondWith(caches.open(LIB).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true});if(hit)return hit;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
 e.respondWith(caches.open(CACHE).then(async c=>{
  try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)c.put(e.request,r.clone());return r}
  catch(err){const hit=await c.match(e.request,{ignoreSearch:true});if(hit)return hit;throw err}}));
});
