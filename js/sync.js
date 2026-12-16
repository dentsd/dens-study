/* Inloggen en voortgang synchroniseren via Supabase (gratis).
   Werkt offline-first: alles wordt eerst lokaal bewaard en gesynchroniseerd zodra er internet is.
   Instellen: vul js/config.js in (zie README). Zonder config blijft alles lokaal. */
{
const C=window.DSE_CONFIG||{};
const URL_=(C.supabaseUrl||'').replace(/\/+$/,''),KEY=C.supabaseKey||'';
const enabled=!!(URL_&&KEY);
const DOMAIN=(C.loginDomain||'dens-study.app').replace(/^@/,'');
const SK='dse-session',DK='dse-dirty';
/* Supabase werkt intern met e-mailadressen; een gebruikersnaam wordt er een (naam@domein) die nooit gemaild wordt. */
const toMail=u=>u.trim().toLowerCase()+'@'+DOMAIN;
const userOf=m=>String(m||'').split('@')[0];
const $=id=>document.getElementById(id);
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let ses=get(SK,null),dirty=new Set(get(DK,[])),status='',timer=null,busy=false;

/* samenvoegen: nooit voortgang verliezen. Per kaart het hoogste vak, gelezen hoofdstukken samen, hoogste scores. */
function merge(a,b){if(!a)return b;if(!b)return a;
 if(a.items||b.items){const m={};(a.items||[]).concat(b.items||[]).forEach(x=>{if(x&&x.id)m[x.id]=Object.assign({},m[x.id],x)});return {items:Object.values(m).sort((x,y)=>x.t-y.t),_t:Math.max(a._t||0,b._t||0)}}
 const n=(a._t||0)>=(b._t||0)?a:b,o=n===a?b:a,out=JSON.parse(JSON.stringify(n));
 out.box=Object.assign({},o.box||{},n.box||{});for(const k in (o.box||{}))out.box[k]=Math.max(o.box[k]||0,(n.box||{})[k]||0);
 out.seen=Object.assign({},o.seen||{},n.seen||{});
 out.st=Object.assign({},o.st||{});for(const k in (n.st||{}))out.st[k]=Object.assign({},out.st[k]||{},n.st[k]);delete out.tmc;
 ['quiz','sub'].forEach(k=>{const x=n[k]||[0,0],y=o[k]||[0,0];out[k]=x[1]>=y[1]?x:y});
 if(n.ex||o.ex){const x=n.ex||{},y=o.ex||{},e={q:{},lab:{},f:[]};['q','lab'].forEach(k=>{const A=x[k]||{},B=y[k]||{};new Set(Object.keys(A).concat(Object.keys(B))).forEach(id=>{const p=A[id],q=B[id];e[k][id]=!p?q:!q?p:Object.assign({},(p.t||0)>=(q.t||0)?p:q,{b:Math.max(p.b||0,q.b||0),n:Math.max(p.n||0,q.n||0)})})});
  const fm={};(y.f||[]).concat(x.f||[]).forEach(r=>{fm[r.t]=r});e.f=Object.values(fm).sort((a,b)=>a.t-b.t).slice(-20);out.ex=e}
 if(n.code||o.code){const x=n.code||{},y=o.code||{},d=Object.assign({},y.done||{});Object.entries(x.done||{}).forEach(([k,v])=>{const w=d[k];d[k]=!w?v:Object.assign({},(v.t||0)>=(w.t||0)?v:w,{ok:!!(v.ok||w.ok),n:Math.max(v.n||0,w.n||0)})});out.code=Object.assign({},y,x,{done:d})}
 if(n.lx||o.lx){const x=n.lx||{},y=o.lx||{},d=Object.assign({},y.done||{});Object.entries(x.done||{}).forEach(([k,v])=>{const w=d[k];d[k]=!w?v:Object.assign({},(v.t||0)>=(w.t||0)?v:w,{ok:!!(v.ok||w.ok),n:Math.max(v.n||0,w.n||0)})});out.lx=Object.assign({},y,x,{done:d})}
 if(n.sqlx||o.sqlx){const x=n.sqlx||{},y=o.sqlx||{},d=Object.assign({},y.done||{});Object.entries(x.done||{}).forEach(([k,v])=>{const w=d[k];d[k]=!w?v:Object.assign({},(v.t||0)>=(w.t||0)?v:w,{ok:!!(v.ok||w.ok),n:Math.max(v.n||0,w.n||0)})});out.sqlx=Object.assign({},y,x,{done:d})}
 out._t=Math.max(a._t||0,b._t||0);return out}

async function api(path,opt={},auth=true){
 const h={apikey:KEY,'Content-Type':'application/json'};if(auth&&ses)h.Authorization='Bearer '+ses.access_token;
 const r=await fetch(URL_+path,Object.assign({},opt,{headers:Object.assign(h,opt.headers||{})}));
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
 if(!r.ok){const m=(j&&(j.msg||j.error_description||j.message||j.error))||('Fout '+r.status);const e=new Error(m);e.status=r.status;throw e}
 return j}
function keep(j){ses={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+(j.expires_in||3600)*1000,id:j.user.id,user:userOf(j.user.email)};put(SK,ses)}
async function fresh(){if(!ses)return false;if(Date.now()<ses.expires_at-60000)return true;
 try{keep(await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:ses.refresh_token})},false));return true}
 catch(e){if(e.status&&e.status<500){ses=null;localStorage.removeItem(SK);ui()}return false}}

/* ophalen en versturen */
async function pull(){
 if(!enabled||!ses||!navigator.onLine)return;if(!await fresh())return;
 setStatus('Synchroniseren…');
 try{const rows=await api('/rest/v1/progress?select=subject,data&user_id=eq.'+ses.id);let changed=false;
  (rows||[]).forEach(r=>{const k='dse:'+r.subject,local=get(k,null),m=merge(local,r.data);
   if(JSON.stringify(m)!==JSON.stringify(local)){put(k,m);changed=true}
   if(JSON.stringify(m)!==JSON.stringify(r.data))dirty.add(r.subject)});
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('dse:')&&!(rows||[]).some(r=>'dse:'+r.subject===k))dirty.add(k.slice(4))}
  put(DK,[...dirty]);if(changed&&window.DSE_REFRESH)window.DSE_REFRESH();
  await push()}
 catch(e){setStatus('Sync mislukt: '+e.message)}}
async function push(){
 if(!enabled||!ses||busy)return;if(!dirty.size){synced();return}
 if(!navigator.onLine){setStatus('Offline, sync later');return}
 if(!await fresh())return;busy=true;
 try{const ids=[...dirty],body=ids.map(id=>({user_id:ses.id,subject:id,data:get('dse:'+id,{}),updated_at:new Date().toISOString()}));
  await api('/rest/v1/progress?on_conflict=user_id,subject',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(body)});
  ids.forEach(i=>dirty.delete(i));put(DK,[...dirty]);synced()}
 catch(e){setStatus('Sync mislukt: '+e.message)}
 finally{busy=false}}
function changed(id){dirty.add(id);put(DK,[...dirty]);if(!enabled||!ses)return;setStatus('Nog niet gesynchroniseerd');clearTimeout(timer);timer=setTimeout(push,3000)}
window.addEventListener('online',pull);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')push();else pull()});

/* inloggen */
async function login(user,pw,newAcc){const email=toMail(user);
 if(newAcc){const j=await api('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password:pw})},false);
  if(!j||!j.access_token)return 'Account gemaakt, maar inloggen lukte nog niet. Zet in Supabase "Confirm email" uit (zie README) en log dan in.';keep(j)}
 else keep(await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password:pw})},false));
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('dse:'))dirty.add(k.slice(4))}
 put(DK,[...dirty]);ui();await pull();return ''}
function logout(){if(ses&&navigator.onLine)api('/auth/v1/logout',{method:'POST'}).catch(()=>{});ses=null;localStorage.removeItem(SK);setStatus('');ui()}

/* knoppen en venster */
function synced(){put('dse-lastsync',Date.now());setStatus('Gesynchroniseerd')}
function lastTxt(){const t=get('dse-lastsync',0);if(!t)return 'nog nooit';const d=new Date(t),now=new Date(),hm=d.toLocaleTimeString('nl-BE',{hour:'2-digit',minute:'2-digit'});
 if(d.toDateString()===now.toDateString())return hm;const y=new Date(now);y.setDate(y.getDate()-1);if(d.toDateString()===y.toDateString())return 'gisteren '+hm;return d.toLocaleDateString('nl-BE',{day:'numeric',month:'short'})+' '+hm}
function showLast(){const e=$('slast');if(e)e.textContent=lastTxt();const f=$('a-last');if(f)f.textContent='Laatst: '+lastTxt()}
function setStatus(s){status=s;dot();showLast();const e=$('a-stat');if(e)e.textContent=s}
function dot(){const d=$('sdot');if(!d)return;d.className='dot'+(/mislukt/i.test(status)?' err':/^synchron|niet|bezig|offline/i.test(status)?' wait':'');d.parentNode.title=(status?status+' · ':'')+'laatst gesynchroniseerd: '+lastTxt()}
function ui(){const a=$('acct');if(!a)return;a.innerHTML='';
 if(!enabled)return;
 if(ses){const b=el('button','pill');b.type='button';const d=el('span','dot');d.id='sdot';const sl=el('span','slast');sl.id='slast';b.append(d,el('span','u',ses.user||userOf(ses.email)),sl);b.setAttribute('aria-label','Account: '+(ses.user||userOf(ses.email)));b.onclick=openAcc;a.appendChild(b);dot();showLast()}
 else{const b=el('button','pill','Inloggen');b.type='button';b.onclick=openDlg;a.appendChild(b)}}
function openDlg(){$('dlg').hidden=false;$('l-msg').textContent='';$('l-user').focus()}
function closeDlg(){$('dlg').hidden=true;$('adlg')&&($('adlg').hidden=true)}
function openAcc(){const n=ses?(ses.user||userOf(ses.email)):'';$('a-user').textContent=n;$('a-av').textContent=(n[0]||'?').toUpperCase();$('a-stat').textContent=status||'Gesynchroniseerd';showLast();if(window.DSE_SPOTIFY&&DSE_SPOTIFY.account)DSE_SPOTIFY.account($('a-apps'));$('adlg').hidden=false;$('a-close').focus()}
function wire(){
 if(!$('dlg'))return;
 $('l-close').onclick=closeDlg;['dlg','adlg'].forEach(i=>$(i).addEventListener('click',e=>{if(e.target.id===i)closeDlg()}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDlg()});
 $('a-close').onclick=closeDlg;$('a-out').onclick=()=>{logout();closeDlg()};
 $('a-sync').onclick=async()=>{setStatus('Bezig…');dirty=new Set([...dirty,...Object.keys(localStorage).filter(k=>k.startsWith('dse:')).map(k=>k.slice(4))]);await push();await pull()};
 const go=async newAcc=>{const em=$('l-user').value.trim(),pw=$('l-pw').value;
  if(!/^[a-zA-Z0-9._-]{3,30}$/.test(em)){$('l-msg').textContent='Gebruikersnaam: 3 tot 30 tekens, enkel letters, cijfers, punt, - of _.';return}
  if(pw.length<6){$('l-msg').textContent='Je wachtwoord moet minstens 6 tekens hebben.';return}
  if(!navigator.onLine){$('l-msg').textContent='Om in te loggen heb je één keer internet nodig.';return}
  $('l-msg').textContent=newAcc?'Account maken…':'Inloggen…';
  try{const m=await login(em,pw,newAcc);if(m)$('l-msg').textContent=m;else{$('l-pw').value='';closeDlg()}}
  catch(e){const m=e.message;$('l-msg').textContent=/already|registered|exists/i.test(m)?'Deze gebruikersnaam bestaat al. Kies een andere, of log in.':/invalid login|credentials/i.test(m)?'Gebruikersnaam of wachtwoord klopt niet.':/email.*invalid|invalid.*email/i.test(m)?'Supabase weigert het domein '+DOMAIN+'. Pas loginDomain aan in js/config.js (zie README).':/not confirmed/i.test(m)?'Zet in Supabase "Confirm email" uit (zie README).':m}};
 $('l-form').addEventListener('submit',e=>{e.preventDefault();go(false)});
 $('l-new').onclick=()=>go(true);
 ui();pull();setInterval(showLast,30000)}

/* voortgangscode: alles kopiëren of plakken, zonder account */
function exportCode(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('dse:'))o[k.slice(4)]=get(k,{})}
 return 'DSE1:'+btoa(unescape(encodeURIComponent(JSON.stringify(o))))}
function importCode(code){const m=String(code).trim().match(/^DSE1:(.+)$/s);if(!m)throw new Error('Dit is geen geldige voortgangscode.');
 const o=JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s+/g,'')))));let n=0;
 for(const id in o){put('dse:'+id,merge(get('dse:'+id,null),o[id]));changed(id);n++}return n}

window.DSE_SYNC={enabled,changed,merge,exportCode,importCode,wire,get loggedIn(){return !!ses}};
}
