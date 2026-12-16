/* Spotify-bediening in de timer: zien wat er speelt, pauzeren, volgende, vorige, opnieuw en herhalen.
   Werkt via de officiële Spotify Web API met inloggen (PKCE, geen geheime sleutel nodig).
   Bedienen (pauze, skippen) kan enkel met Spotify Premium; zien wat er speelt kan altijd. */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const IDK='dse-spotify-id',TOK='dse-spotify',VER='dse-spotify-ver';
const REDIRECT=location.origin+location.pathname.replace(/index\.html$/,'');
const SCOPES='user-read-playback-state user-modify-playback-state user-read-currently-playing';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let P=null,poll=null,err='',busy=false;
const clientId=()=>window.DSE_SPOTIFY_ID||get(IDK,'');
const LINK='dse:_spotify';const linked=()=>!!(get(LINK,{})||{}).on;
function setLinked(on){put(LINK,{on,_t:Date.now()});if(window.DSE_SYNC&&DSE_SYNC.changed)DSE_SYNC.changed('_spotify')}
const b64url=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function connect(){const id=clientId();if(!id)return;const v=b64url(crypto.getRandomValues(new Uint8Array(48)));sessionStorage.setItem(VER,v);
 const ch=b64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));sessionStorage.setItem(VER+'-hash',location.hash);
 location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:id,response_type:'code',redirect_uri:REDIRECT,code_challenge_method:'S256',code_challenge:ch,scope:SCOPES})}
async function token(body){const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(Object.assign({client_id:clientId()},body))});
 const j=await r.json();if(!r.ok)throw new Error(j.error_description||j.error||'inloggen mislukt');const old=get(TOK,{});put(TOK,{a:j.access_token,r:j.refresh_token||old.r,x:Date.now()+(j.expires_in-60)*1000});return get(TOK)}
async function access(){const t=get(TOK,null);if(!t)return null;if(Date.now()<t.x)return t.a;try{return (await token({grant_type:'refresh_token',refresh_token:t.r})).a}catch(e){put(TOK,null);return null}}
async function api(path,method,body){const a=await access();if(!a)throw new Error('niet verbonden');
 const r=await fetch('https://api.spotify.com/v1'+path,{method:method||'GET',headers:Object.assign({Authorization:'Bearer '+a},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined});
 if(r.status===204)return null;const j=await r.json().catch(()=>null);
 if(!r.ok){const m=(j&&j.error&&(j.error.message||j.error.reason))||('fout '+r.status);throw new Error(r.status===403?'Bedienen kan enkel met Spotify Premium.':r.status===404?'Geen actief Spotify-toestel. Start eerst iets in Spotify.':m)}return j}
/* terugkomen van het inloggen */
(async()=>{const q=new URLSearchParams(location.search);if(!q.get('code')&&!q.get('error'))return;const h=sessionStorage.getItem(VER+'-hash')||'';
 history.replaceState(null,'',REDIRECT+h);if(q.get('code')){try{await token({grant_type:'authorization_code',code:q.get('code'),redirect_uri:REDIRECT,code_verifier:sessionStorage.getItem(VER)});setLinked(true)}catch(e){err=e.message}}else err='Spotify: '+q.get('error');start()})();
async function refresh(){if(!get(TOK,null)){P=null;draw();return}try{P=await api('/me/player?additional_types=episode');err=''}catch(e){P=null;err=e.message}draw()}
async function act(fn){if(busy)return;busy=true;try{await fn();err=''}catch(e){err=e.message}busy=false;setTimeout(refresh,350)}
const C={
 toggle:()=>act(()=>api(P&&P.is_playing?'/me/player/pause':'/me/player/play','PUT')),
 next:()=>act(()=>api('/me/player/next','POST')),
 /* zoals in Spotify: na 3 s terug naar het begin van het nummer, anders het vorige nummer */
 prev:()=>act(()=>P&&P.progress_ms>3000?api('/me/player/seek?position_ms=0','PUT'):api('/me/player/previous','POST')),
 restart:()=>act(()=>api('/me/player/seek?position_ms=0','PUT')),
 shuffle:()=>act(()=>api('/me/player/shuffle?state='+!(P&&P.shuffle_state),'PUT')),
 repeat:()=>act(()=>api('/me/player/repeat?state='+({off:'context',context:'track',track:'off'}[(P&&P.repeat_state)||'off']),'PUT'))};
const ICON={
 shuffle:'<path d="M3 7h3.2c1.6 0 3 .8 3.9 2.1l3.8 5.8c.9 1.3 2.3 2.1 3.9 2.1H21M3 17h3.2c1.6 0 3-.8 3.9-2.1M13.9 9.1c.9-1.3 2.3-2.1 3.9-2.1H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
 prev:'<rect x="5" y="5" width="2.4" height="14" rx="1"/><path d="M19 5.8v12.4a.8.8 0 0 1-1.2.7L8.6 12.7a.8.8 0 0 1 0-1.4l9.2-6.2a.8.8 0 0 1 1.2.7z"/>',
 next:'<rect x="16.6" y="5" width="2.4" height="14" rx="1"/><path d="M5 5.8v12.4a.8.8 0 0 0 1.2.7l9.2-6.2a.8.8 0 0 0 0-1.4L6.2 5.1A.8.8 0 0 0 5 5.8z"/>',
 play:'<path d="M8 5.6v12.8a.8.8 0 0 0 1.2.7l10-6.4a.8.8 0 0 0 0-1.4l-10-6.4A.8.8 0 0 0 8 5.6z"/>',
 pause:'<rect x="6.5" y="5" width="3.6" height="14" rx="1"/><rect x="13.9" y="5" width="3.6" height="14" rx="1"/>',
 repeat:'<path d="M5 11V9.5A3.5 3.5 0 0 1 8.5 6H18M15.5 3.5 18 6l-2.5 2.5M19 13v1.5a3.5 3.5 0 0 1-3.5 3.5H6M8.5 20.5 6 18l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'};
const svg=n=>'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+ICON[n]+'</svg>';
function controls(small){const row=el('div','sp-ctl'+(small?' small':''));const b=(ic,l,f,cls)=>{const x=el('button','sp-b'+(cls?' '+cls:''));x.innerHTML=svg(ic);x.type='button';x.title=l;x.setAttribute('aria-label',l);x.onclick=e=>{e.stopPropagation();f()};return x};
 const rs=(P&&P.repeat_state)||'off',play=!!(P&&P.is_playing);
 const rep=b('repeat',rs==='track'?'Dit nummer herhalen (aan)':rs==='context'?'Herhalen (aan)':'Herhalen',C.repeat,rs!=='off'?'on':'');if(rs==='track')rep.appendChild(el('i','sp-one','1'));
 row.append(b('shuffle',P&&P.shuffle_state?'Shuffle (aan)':'Shuffle',C.shuffle,P&&P.shuffle_state?'on':''),b('prev','Vorige (of terug naar het begin)',C.prev),b(play?'pause':'play',play?'Pauze':'Afspelen',C.toggle,'sp-play'),b('next','Volgende',C.next),rep);return row}
function now(small){const it=P&&P.item;const w=el('div','sp-now');if(!it){w.appendChild(el('span','sp-none',err||'Er speelt niets. Start muziek in Spotify.'));return w}
 const img=(it.album&&it.album.images||it.images||[]).slice(-1)[0];if(img){const i=el('img','sp-art');i.src=img.url;i.alt='';w.appendChild(i)}
 const tx=el('div','sp-tx');tx.append(el('b',null,it.name),el('span',null,(it.artists||[]).map(a=>a.name).join(', ')||(it.show&&it.show.name)||''));w.appendChild(tx);return w}
/* losse speler rechtsboven, onder de kopbalk; blijft bovenaan als je scrolt */
/* De speler-widget. Waar hij staat (kopbalk / zwevend / slepen) regelt js/dock.js, net als bij de timer.
   Klein: vorige · hoes · volgende (tik op de hoes = pauze/afspelen).
   Groot: pauze · vorige · HOES · volgende · herhalen, met titel en artiest eronder. */
const SSM='dse-spmini-small';
function mini(){let m=$('spmini');if(!m){m=el('div','dw spmini');m.id='spmini';m.dataset.order='2';m.hidden=true;m.setAttribute('role','group');m.setAttribute('aria-label','Spotify');document.body.appendChild(m);if(window.DSE_DOCK)DSE_DOCK.register(m)}return m}
function draw(){const box=$('fp-music');if(box&&!$('fpanel').hidden)panel(box);
 const on=!!get(TOK,null)&&!!(P&&P.item),m=mini();
 if(!on){if(!m.hidden){m.hidden=true;m.dataset.sig='';if(window.DSE_DOCK)DSE_DOCK.update()}return}
 const sm=!!get(SSM,false),it=P.item,img=cover(it),sig=JSON.stringify([sm,it.id||it.name,img,!!P.is_playing,P.repeat_state]);
 if(m.dataset.sig===sig&&!m.hidden)return;if(m.classList.contains('dragging'))return;
 m.dataset.sig=sig;m.hidden=false;m.classList.toggle('small',sm);m.innerHTML='';m.append(...build(sm));if(window.DSE_DOCK)DSE_DOCK.update()}
function cover(it){const im=(it.album&&it.album.images)||it.images||[];return (im[1]||im[0]||{}).url||''}
function build(sm){const it=P.item,play=!!P.is_playing,rs=P.repeat_state||'off',url=cover(it);
 const btn=(ic,label,fn,cls)=>{const x=el('button','sp-b'+(cls?' '+cls:''));x.type='button';x.innerHTML=svg(ic);x.title=label;x.setAttribute('aria-label',label);x.onclick=e=>{e.stopPropagation();fn()};return x};
 const cv=el('div','sp-cover'+(play?'':' paused'));cv.setAttribute('role','button');cv.tabIndex=0;cv.title=(play?'Pauze':'Afspelen')+' · '+it.name;cv.setAttribute('aria-label',play?'Pauze':'Afspelen');
 if(url){const i=el('img');i.src=url;i.alt='';i.draggable=false;cv.appendChild(i)}else cv.appendChild(el('span','sp-note','♪'));
 if(!play){const o=el('span','sp-ov');o.innerHTML=svg('play');cv.appendChild(o)}
 cv.onclick=()=>C.toggle();cv.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();C.toggle()}};
 const row=el('div','sp-row'),size=el('button','dw-size');size.type='button';size.innerHTML=window.DSE_DOCK?DSE_DOCK.icon:'⤡';size.title=sm?'Groter':'Kleiner';size.setAttribute('aria-label',size.title);size.onclick=e=>{e.stopPropagation();put(SSM,!sm);draw()};
 if(sm){row.append(btn('prev','Vorige',C.prev),cv,btn('next','Volgende',C.next));return [row,size]}
 const rep=btn('repeat',rs==='track'?'Dit nummer herhalen (aan)':rs==='context'?'Herhalen (aan)':'Herhalen',C.repeat,rs!=='off'?'on':'');if(rs==='track')rep.appendChild(el('i','sp-one','1'));
 row.append(btn(play?'pause':'play',play?'Pauze':'Afspelen',C.toggle,'sp-play'),btn('prev','Vorige (of terug naar het begin)',C.prev),cv,btn('next','Volgende',C.next),rep);
 const tx=el('div','sp-tx');tx.append(el('b',null,it.name),el('span',null,(it.artists||[]).map(a=>a.name).join(', ')||(it.show&&it.show.name)||''));
 return [row,tx,size]}
function panel(box){box.innerHTML='';box.appendChild(el('div','fp-lab','Muziek'));
 if(!get(TOK,null)){const w=el('div','sp-setup');
  if(clientId()){const c=el('button','btn sp-con',linked()?'Verbinden op dit toestel':'Verbinden met Spotify');c.type='button';c.onclick=connect;w.appendChild(c);
   w.appendChild(el('p','tnote',linked()?'Je account is al gekoppeld. Op dit toestel nog één klik, Spotify vraagt niets meer.':'Je logt één keer in bij Spotify. Daarna zie je hier wat er speelt en kan je pauzeren of skippen.'))}
  else w.appendChild(el('p','tnote','Spotify is nog niet ingesteld voor deze site.'));
  if(err)w.appendChild(el('p','sp-err',err));box.appendChild(w);return}
 box.append(now(false),controls(false));if(err&&P&&P.item)box.appendChild(el('p','sp-err',err));
 const out=el('button','sp-link','Ontkoppelen');out.type='button';out.onclick=()=>{put(TOK,null);setLinked(false);P=null;draw()};box.appendChild(out)}
function start(){clearInterval(poll);if(!get(TOK,null)){draw();return}refresh();poll=setInterval(()=>{if(!document.hidden)refresh()},5000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&get(TOK,null))refresh()});
function account(box){if(!box)return;box.innerHTML='';const row=el('div','accrow app');const logo=el('div','sp-logo');logo.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1db954"/><path d="M6.5 9.2c3.6-1.1 8-.8 11 1M7.2 12.3c3-.9 6.6-.6 9.1.9M7.8 15.2c2.4-.6 5.1-.4 7.1.8" stroke="#000" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
 const tx=el('div','grow');const on=!!get(TOK,null);tx.append(el('b',null,'Spotify'),el('span','tnote',on?(P&&P.item?'Verbonden · nu: '+P.item.name:'Verbonden op dit toestel'):linked()?'Gekoppeld aan je account, nog niet op dit toestel':'Zie wat er speelt en bedien het vanuit je timer'));
 const b=el('button','btn small'+(on?'':' sp-con2'),on?'Ontkoppelen':linked()?'Verbinden op dit toestel':'Verbinden');b.type='button';b.onclick=()=>{if(on){put(TOK,null);setLinked(false);P=null;draw();account(box)}else connect()};
 row.append(logo,tx,b);box.appendChild(row);if(err&&!on)box.appendChild(el('p','sp-err',err))}
window.DSE_SPOTIFY={panel:()=>{const b=$('fp-music');if(b)panel(b)},draw,account};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
}
