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
 prev:()=>act(()=>api('/me/player/previous','POST')),
 restart:()=>act(()=>api('/me/player/seek?position_ms=0','PUT')),
 repeat:()=>act(()=>api('/me/player/repeat?state='+(P&&P.repeat_state==='track'?'off':'track'),'PUT'))};
function controls(small){const row=el('div','sp-ctl'+(small?' small':''));const b=(t,l,f,on)=>{const x=el('button','sp-b'+(on?' on':''),t);x.type='button';x.title=l;x.setAttribute('aria-label',l);x.onclick=e=>{e.stopPropagation();f()};return x};
 row.append(b('⏮','Vorige',C.prev),b('↺','Opnieuw vanaf het begin',C.restart),b(P&&P.is_playing?'⏸':'▶',P&&P.is_playing?'Pauze':'Afspelen',C.toggle),b('⏭','Volgende',C.next),b('🔂','Dit nummer herhalen',C.repeat,P&&P.repeat_state==='track'));return row}
function now(small){const it=P&&P.item;const w=el('div','sp-now');if(!it){w.appendChild(el('span','sp-none',err||'Er speelt niets. Start muziek in Spotify.'));return w}
 const img=(it.album&&it.album.images||it.images||[]).slice(-1)[0];if(img){const i=el('img','sp-art');i.src=img.url;i.alt='';w.appendChild(i)}
 const tx=el('div','sp-tx');tx.append(el('b',null,it.name),el('span',null,(it.artists||[]).map(a=>a.name).join(', ')||(it.show&&it.show.name)||''));w.appendChild(tx);return w}
/* losse speler rechtsboven, onder de kopbalk; blijft bovenaan als je scrolt */
function mini(){let m=$('spmini');if(!m){m=el('div','spmini');m.id='spmini';m.setAttribute('aria-label','Spotify');const tr=document.querySelector('header.top .tr');if(tr)tr.prepend(m);else document.body.appendChild(m);addEventListener('scroll',spot,{passive:true});addEventListener('resize',spot)}return m}
function spot(){const m=$('spmini');if(!m||m.hidden)return;const h=document.querySelector('header.top .bar1');m.classList.toggle('float',!!h&&h.getBoundingClientRect().bottom<0)}
function draw(){const box=$('fp-music');if(box&&!$('fpanel').hidden)panel(box);const fw=$('fw-music');if(fw){fw.hidden=true;fw.innerHTML=''}
 const on=!!get(TOK,null)&&!!(P&&P.item),m=mini();m.hidden=!on;m.innerHTML='';if(on){m.append(now(true),controls(true));spot()}}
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
