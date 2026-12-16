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
/* De speler staat in de kopbalk (rechtsonder). Scroll je naar beneden, dan glijdt hij mee en zweeft hij rechtsboven.
   Je kan hem ook vrij verslepen zoals de timer; dan blijft hij daar staan (dichtbij een hoek klikt hij in de hoek).
   Botst hij met de timer, dan schuift de speler netjes boven of onder de timer. */
const SPOS='dse-spmini-pos',SSM='dse-spmini-small',GAP=10,EDGE=12;let dragging=false,mode='';
function mini(){let m=$('spmini');if(!m){m=el('div','spmini');m.id='spmini';m.setAttribute('aria-label','Spotify');document.querySelector('header.top .wrap').appendChild(m);
  addEventListener('scroll',spot,{passive:true});addEventListener('resize',spot);addEventListener('hashchange',()=>setTimeout(spot,0));addEventListener('dse-fw',()=>{if(mode==='float')spot()});drag(m)}return m}
function homeRoom(){if(window.DSE_ROOM)DSE_ROOM()}
function freePos(){return get(SPOS,null)}
function setMode(m,next,anim){if(mode===next&&!anim){return}setTimeout(()=>dispatchEvent(new Event('dse-sp')),0);const from=m.getBoundingClientRect();mode=next;
 m.classList.toggle('float',next==='float');m.classList.toggle('docked',next==='dock');
 if(next==='dock'){m.style.left=m.style.top=m.style.right=m.style.bottom=''}
 if(anim&&from.width){if(next==='float')floatPlace(m);const to=m.getBoundingClientRect(),dx=from.left-to.left,dy=from.top-to.top;
  if(Math.abs(dx)+Math.abs(dy)>2){m.style.transition='none';m.style.transform='translate('+dx+'px,'+dy+'px)';m.offsetWidth;m.style.transition='transform .38s cubic-bezier(.2,.8,.2,1)';m.style.transform='';setTimeout(()=>{m.style.transition=''},420)}}}
/* Zwevende plek. Komt de speler dicht bij de zwevende timer, dan klikt hij eraan vast:
   zelfde breedte, uitgelijnd op dezelfde kant, 10 px erboven (of eronder als er boven geen plaats is). */
const MAG=60;
function floatPlace(m){m.style.width='';const p=freePos()||{h:'r',v:'t',x:18,y:EDGE};let r=m.getBoundingClientRect();
 let x=Math.max(8,Math.min(p.x,innerWidth-r.width-8)),y=Math.max(8,Math.min(p.y,innerHeight-r.height-8));
 if(window.DSE_CLEARTOP)y=DSE_CLEARTOP(x,y,r,p);
 let L=p.h==='l'?x:innerWidth-x-r.width,T=p.v==='t'?y:innerHeight-y-r.height;
 const fw=$('fwid');m.classList.remove('stuck');
 if(fw&&!fw.hidden&&!fw.classList.contains('docked')){const t=fw.getBoundingClientRect();
  if(L<t.right+MAG&&L+r.width>t.left-MAG&&T<t.bottom+MAG&&T+r.height>t.top-MAG){
   if(t.width>=r.width){m.style.width=t.width+'px';r=m.getBoundingClientRect()}
   L=t.left+t.width/2>innerWidth/2?t.right-r.width:t.left;
   const above=t.top-GAP-r.height,below=t.bottom+GAP;T=(T+r.height/2<t.top+t.height/2&&above>=8)||below+r.height>innerHeight-8?above:below;m.classList.add('stuck')}}
 m.style.right=m.style.bottom='auto';m.style.left=Math.round(L)+'px';m.style.top=Math.round(T)+'px'}
function spot(){const m=$('spmini');if(!m||m.hidden||dragging)return;
 const nav=$('modes'),inSub=!!nav&&nav.offsetParent!==null&&nav.children.length>0;homeRoom(!inSub);
 /* bovenaan: altijd in de kopbalk. Zodra hij uit beeld zou schuiven, komt hij los en zweeft hij (op de plek waar jij hem het laatst neerzette). */
 const w=document.querySelector('header.top .wrap').getBoundingClientRect(),dockTop=w.bottom-10-m.offsetHeight;
 if(dockTop<EDGE&&!(window.DSE_PINNED&&DSE_PINNED())){if(mode!=='float')setMode(m,'float',mode==='dock');else floatPlace(m)}else if(mode!=='dock')setMode(m,'dock',mode==='float')}
function drag(m){let sx,sy,ox,oy,moved=false,on=false;
 m.addEventListener('pointerdown',e=>{if(e.target.closest('button')||mode!=='float')return;const r=m.getBoundingClientRect();on=true;moved=false;sx=e.clientX;sy=e.clientY;ox=r.left;oy=r.top;m.setPointerCapture(e.pointerId)});
 m.addEventListener('pointermove',e=>{if(!on)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(!moved&&Math.hypot(dx,dy)<5)return;
  if(!moved){moved=true;dragging=true;m.classList.add('drag');m.style.right=m.style.bottom='auto'}
  const r=m.getBoundingClientRect();m.style.left=Math.min(Math.max(8,ox+dx),innerWidth-r.width-8)+'px';m.style.top=Math.min(Math.max(8,oy+dy),innerHeight-r.height-8)+'px'});
 m.addEventListener('pointercancel',()=>{if(!on)return;on=false;dragging=false;m.classList.remove('drag');spot()});
 m.addEventListener('pointerup',()=>{if(!on)return;on=false;m.classList.remove('drag');if(!moved)return;dragging=false;
  const r=m.getBoundingClientRect(),h=r.left+r.width/2<innerWidth/2?'l':'r',v=r.top+r.height/2<innerHeight/2?'t':'b';let x=h==='l'?r.left:innerWidth-r.right,y=v==='t'?r.top:innerHeight-r.bottom;
  if(x<50)x=18;if(y<50)y=EDGE;put(SPOS,{h,v,x:Math.round(x),y:Math.round(y)});m.classList.add('snap');spot();setTimeout(()=>m.classList.remove('snap'),280);draw()})}
function dock(){put(SPOS,null);const m=$('spmini');if(m){mode='';m.style.left=m.style.top=m.style.right=m.style.bottom=''}draw()}
function draw(){const box=$('fp-music');if(box&&!$('fpanel').hidden)panel(box);const fw=$('fw-music');if(fw){fw.hidden=true;fw.innerHTML=''}
 const on=!!get(TOK,null)&&!!(P&&P.item),m=mini();m.hidden=!on;if(!on){homeRoom(false);return}if(dragging)return;m.innerHTML='';const sm=!!get(SSM,false);m.classList.toggle('small',sm);m.append(bar(sm));
 const z=el('button','sp-size',sm?'⤢':'⤡');z.type='button';z.title=sm?'Groter':'Kleiner (alleen vorige, hoes en volgende)';z.setAttribute('aria-label',z.title);z.onclick=e=>{e.stopPropagation();put(SSM,!sm);draw()};m.appendChild(z);
 spot()}
/* kaartje: [pauze] [vorige] [HOES] [volgende] [herhalen], met titel en artiest gecentreerd eronder */
function bar(sm){const it=P.item,f=document.createDocumentFragment(),tx=el('div','sp-tx');tx.append(el('b',null,it.name),el('span',null,(it.artists||[]).map(a=>a.name).join(', ')||(it.show&&it.show.name)||''));
 const c=controls(true),bs=[...c.children],play=bs[2],img=(it.album&&it.album.images||it.images||[]).slice(-2)[0]||(it.album&&it.album.images||[])[0],art=el('div','sp-mid');
 if(img){const i=el('img');i.src=img.url;i.alt='';i.draggable=false;art.appendChild(i)}else art.textContent='♪';art.title=it.name;
 c.innerHTML='';if(sm){art.title=(P.is_playing?'Pauze':'Afspelen')+' · '+it.name;art.classList.add('tap');art.onclick=e=>{e.stopPropagation();C.toggle()};if(!P.is_playing)art.classList.add('paused');c.append(bs[1],art,bs[3]);f.append(c);return f}
 c.append(play,bs[1],art,bs[3],bs[4]);f.append(c,tx);return f}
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
