/* Spotify-bediening in de timer: zien wat er speelt, pauzeren, volgende, vorige, opnieuw en herhalen.
   Werkt via de officiële Spotify Web API met inloggen (PKCE, geen geheime sleutel nodig).
   Bedienen (pauze, skippen) kan enkel met Spotify Premium; zien wat er speelt kan altijd. */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const IDK='dse-spotify-id',TOK='dse-spotify',VER='dse-spotify-ver';
const REDIRECT=location.origin+location.pathname;
const SCOPES='user-read-playback-state user-modify-playback-state user-read-currently-playing';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let P=null,poll=null,err='',busy=false;
const clientId=()=>get(IDK,'');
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
 history.replaceState(null,'',REDIRECT+h);if(q.get('code')){try{await token({grant_type:'authorization_code',code:q.get('code'),redirect_uri:REDIRECT,code_verifier:sessionStorage.getItem(VER)})}catch(e){err=e.message}}else err='Spotify: '+q.get('error');start()})();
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
function draw(){const box=$('fp-music');if(box&&!$('fpanel').hidden)panel(box);const fw=$('fw-music');if(fw){const on=!!get(TOK,null)&&!!(P&&P.item);fw.hidden=!on;fw.innerHTML='';if(on){fw.append(now(true),controls(true))}}}
function panel(box){box.innerHTML='';box.appendChild(el('div','fp-lab','Muziek'));
 if(!get(TOK,null)){const w=el('div','sp-setup');
  if(!clientId()){w.appendChild(el('p','tnote','Bedien Spotify vanuit je timer. Eenmalig instellen:'));const ol=el('ol','sp-steps');
   ['Ga naar developer.spotify.com/dashboard en log in.','Create app: kies een naam, vink "Web API" aan.','Redirect URI: '+REDIRECT,'Kopieer de Client ID en plak ze hieronder.'].forEach(t=>ol.appendChild(el('li',null,t)));w.appendChild(ol);
   const inp=el('input','sp-id');inp.placeholder='Client ID';inp.spellcheck=false;const ok=el('button','btn small','Bewaren');ok.type='button';ok.onclick=()=>{put(IDK,inp.value.trim());panel(box)};w.append(inp,ok)}
  else{const c=el('button','btn sp-con','Verbinden met Spotify');c.type='button';c.onclick=connect;w.appendChild(c);const ch=el('button','sp-link','Andere Client ID');ch.type='button';ch.onclick=()=>{put(IDK,'');panel(box)};w.appendChild(ch)}
  if(err)w.appendChild(el('p','sp-err',err));box.appendChild(w);return}
 box.append(now(false),controls(false));if(err&&P&&P.item)box.appendChild(el('p','sp-err',err));
 const out=el('button','sp-link','Ontkoppelen');out.type='button';out.onclick=()=>{put(TOK,null);P=null;draw()};box.appendChild(out)}
function start(){clearInterval(poll);if(!get(TOK,null)){draw();return}refresh();poll=setInterval(()=>{if(!document.hidden)refresh()},5000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&get(TOK,null))refresh()});
window.DSE_SPOTIFY={panel:()=>{const b=$('fp-music');if(b)panel(b)},draw};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
}
