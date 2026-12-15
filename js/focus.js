/* Focus-timer (pomodoro) met een plant die groeit terwijl je studeert.
   Blijft lopen als je van pagina wisselt of herlaadt (eindtijd staat in localStorage). */
{
const $=id=>document.getElementById(id);
const KEY='dse-focus',GKEY='dse-garden';
const PRESETS=[{id:'kort',name:'Kort',f:15,b:3},{id:'pomo',name:'Pomodoro',f:25,b:5},{id:'lang',name:'Lang',f:50,b:10}];
const KINDS={boom:'Boom',plant:'Plant',bloem:'Bloem'};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let F=Object.assign({phase:'idle',endAt:0,left:0,paused:false,sess:1,cfg:{f:25,b:5,n:4,lb:15,kind:'boom',sound:true,preset:'pomo'}},get(KEY,{}));
F.cfg=Object.assign({f:25,b:5,n:4,lb:15,kind:'boom',sound:true,preset:'pomo'},F.cfg||{});
const save=()=>put(KEY,F);
const today=()=>new Date().toISOString().slice(0,10);
function garden(){const g=get(GKEY,{});return g}
function addPlant(ok){const g=garden(),d=today();(g[d]=g[d]||[]).push({k:F.cfg.kind,ok,m:F.cfg.f});
 Object.keys(g).sort().slice(0,-30).forEach(k=>delete g[k]);put(GKEY,g)}

/* ---------- de plant tekenen ---------- */
const ease=p=>1-Math.pow(1-Math.min(1,Math.max(0,p)),2);
function plantSVG(kind,p,wilt){
 const e=ease(p),G=wilt?'#8b7d5a':'#3fae6a',G2=wilt?'#a08f63':'#62c98a',T=wilt?'#7a6a55':'#7b5232';
 let s='<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
 // pot en aarde
 s+='<path d="M58 178 L142 178 L132 214 L68 214 Z" fill="#b8643f"/><rect x="52" y="170" width="96" height="12" rx="3" fill="#cf7a52"/><ellipse cx="100" cy="171" rx="44" ry="5" fill="#5a3b28"/>';
 if(p<0.04&&!wilt){s+='<ellipse cx="100" cy="168" rx="7" ry="4.5" fill="#8a6a3e"/></svg>';return s}
 const base=168,h=wilt?70:14+(kind==='boom'?100:128)*e,top=base-h,lean=wilt?18:0;
 const g=`transform="rotate(${lean} 100 ${base})"`;
 s+=`<g ${g}>`;
 if(kind==='boom'){
  const w=2+7*e;s+=`<path d="M${100-w} ${base} Q100 ${base-h*0.5} ${100-w*0.4} ${top+8} L${100+w*0.4} ${top+8} Q100 ${base-h*0.5} ${100+w} ${base} Z" fill="${T}"/>`;
  if(e>0.25){const r=(e-0.25)/0.75,R=10+34*r,cy=top+10-R*0.15;
   s+=`<circle cx="${100-R*0.55}" cy="${cy+R*0.25}" r="${R*0.62}" fill="${G}"/><circle cx="${100+R*0.55}" cy="${cy+R*0.25}" r="${R*0.62}" fill="${G}"/><circle cx="100" cy="${cy-R*0.15}" r="${R*0.72}" fill="${G2}"/>`;
   if(p>=1&&!wilt)[[-24,-4],[18,6],[2,-26],[-8,14],[28,-14]].forEach(([dx,dy])=>{s+=`<circle cx="${100+dx}" cy="${cy+dy}" r="4.5" fill="#ff7a8a"/>`})}
  else s+=`<ellipse cx="${100+6}" cy="${top+6}" rx="7" ry="3.5" fill="${G}" transform="rotate(-30 ${106} ${top+6})"/>`;
 }else{
  s+=`<path d="M100 ${base} C${96} ${base-h*0.4} ${104} ${base-h*0.7} 100 ${top}" stroke="${G}" stroke-width="${3+2*e}" fill="none" stroke-linecap="round"/>`;
  const n=kind==='plant'?Math.floor(1+e*6):Math.floor(1+e*3);
  for(let i=0;i<n;i++){const y=base-12-i*(h-16)/Math.max(n,1),side=i%2?1:-1,L=14+12*e*(1-i/(n+2));
   s+=`<path d="M100 ${y} q${side*L*0.6} ${-L*0.7} ${side*L} ${-L*0.2} q${-side*L*0.5} ${L*0.45} ${-side*L} ${L*0.2}Z" fill="${i%2?G2:G}"/>`}
  if(kind==='bloem'&&e>0.55){const o=Math.min(1,(p-0.55)/0.45),pr=4+9*o,col=wilt?'#a89a7a':'#ff8fb1';
   if(o<0.5)s+=`<ellipse cx="100" cy="${top}" rx="5" ry="${6+4*o}" fill="${col}"/>`;
   else{for(let a=0;a<6;a++){const an=a*60*Math.PI/180;s+=`<ellipse cx="${100+Math.cos(an)*pr}" cy="${top+Math.sin(an)*pr}" rx="${pr*0.75}" ry="${pr*0.45}" fill="${col}" transform="rotate(${a*60} ${100+Math.cos(an)*pr} ${top+Math.sin(an)*pr})"/>`}
    s+=`<circle cx="100" cy="${top}" r="${3+3*o}" fill="#ffd166"/>`}}
  if(kind==='plant'&&p>=1&&!wilt)s+=`<circle cx="${100}" cy="${top-3}" r="5" fill="#ffd166"/>`;
 }
 s+='</g></svg>';return s}

/* ---------- tijd ---------- */
const fmt=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(t/60),x=t%60;return m+':'+String(x).padStart(2,'0')};
const dur=()=>F.phase==='focus'?F.cfg.f*60000:(F.sess%4===0&&F.cfg.n>4?F.cfg.lb:F.cfg.b)*60000;
const leftMs=()=>F.phase==='idle'?F.cfg.f*60000:F.paused?F.left:F.endAt-Date.now();
const prog=()=>F.phase==='idle'?0:1-leftMs()/dur();

function chime(){if(!F.cfg.sound)return;try{const A=new (window.AudioContext||window.webkitAudioContext)();[0,0.22,0.44].forEach((t,i)=>{const o=A.createOscillator(),g=A.createGain();o.type='sine';o.frequency.value=[660,880,990][i];g.gain.setValueAtTime(0.0001,A.currentTime+t);g.gain.exponentialRampToValueAtTime(0.2,A.currentTime+t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,A.currentTime+t+0.5);o.connect(g);g.connect(A.destination);o.start(A.currentTime+t);o.stop(A.currentTime+t+0.55)})}catch(e){}}
function notify(t){try{if('Notification' in window&&Notification.permission==='granted'&&document.hidden)new Notification(t,{icon:'icons/icon-192.png'})}catch(e){}}

function start(){if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission()}catch(e){}}
 F.phase='focus';F.sess=1;F.paused=false;F.endAt=Date.now()+dur();save();draw()}
function pause(){if(F.phase==='idle')return;if(F.paused){F.paused=false;F.endAt=Date.now()+F.left}else{F.paused=true;F.left=F.endAt-Date.now()}save();draw()}
function stop(){if(F.phase==='focus'&&prog()>0.05)addPlant(false);F.phase='idle';F.paused=false;save();draw()}
function finishPhase(){
 if(F.phase==='focus'){addPlant(true);chime();
  if(F.sess>=F.cfg.n){F.phase='idle';save();notify('Focus klaar! Je plant is volgroeid.');celebrate=Date.now();draw();return}
  F.phase='break';notify('Tijd voor een pauze')}
 else{chime();F.sess++;F.phase='focus';notify('Pauze voorbij, verder met focus')}
 F.paused=false;F.endAt=Date.now()+dur();save();draw()}
function skip(){if(F.phase==='idle')return;if(F.phase==='focus'){F.phase='break';F.endAt=Date.now()+dur();F.paused=false;if(F.sess>=F.cfg.n){F.phase='idle'}save();draw();return}F.endAt=Date.now();finishPhase()}
let celebrate=0;

/* ---------- scherm ---------- */
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function headBtn(){const b=$('fbtn');if(!b)return;const run=F.phase!=='idle';
 b.classList.toggle('run',run);b.classList.toggle('brk',F.phase==='break');$('ftime').textContent=run?fmt(leftMs()):'';$('ftime').hidden=!run;
 b.title=run?(F.phase==='focus'?'Focus':'Pauze')+' · '+fmt(leftMs()):'Focus-timer';
 const base=document.title.replace(/^\d+:\d\d · (Focus|Pauze) · /,'');document.title=run&&!F.paused?fmt(leftMs())+' · '+(F.phase==='focus'?'Focus':'Pauze')+' · '+base:base}
let lastP=-1;
function draw(){headBtn();const P=$('fpanel');if(!P||P.hidden)return;
 const run=F.phase!=='idle',p=F.phase==='focus'?prog():run?1:(Date.now()-celebrate<6000?1:0);
 const k=Math.round(p*200);if(k!==lastP||!run){$('fplant').innerHTML=plantSVG(F.cfg.kind,p,false);lastP=k}
 $('fclock').textContent=fmt(run?leftMs():F.cfg.f*60000);
 $('fstate').textContent=!run?(Date.now()-celebrate<6000?'Volgroeid! Goed gedaan.':'Klaar om te starten'):(F.phase==='focus'?'Focus '+F.sess+' van '+F.cfg.n:'Pauze')+(F.paused?' · gepauzeerd':'');
 $('fpanel').classList.toggle('brk',F.phase==='break');
 $('fopts').hidden=run;$('fstart').hidden=run;$('fpause').hidden=!run;$('fstop').hidden=!run;$('fskip').hidden=!run;
 $('fpause').textContent=F.paused?'Hervat':'Pauze';$('fskip').textContent=F.phase==='break'?'Pauze overslaan':'Sessie overslaan';
 const ring=$('fring');if(ring){const C=2*Math.PI*54;ring.style.strokeDasharray=C;ring.style.strokeDashoffset=C*(1-(run?prog():0))}
 drawGarden()}
function drawGarden(){const w=$('fgarden');if(!w)return;const g=garden()[today()]||[];w.innerHTML='';
 if(!g.length){w.appendChild(el('p','tnote','Nog niets gegroeid vandaag. Elke afgewerkte focussessie zet een plant in je tuin; stop je te vroeg, dan verwelkt hij.'));return}
 const r=el('div','grow');g.forEach(x=>{const d=el('div','gp'+(x.ok?'':' dead'));d.innerHTML=plantSVG(x.k,1,!x.ok);d.title=(x.ok?'Gegroeid':'Verwelkt')+' · '+x.m+' min';r.appendChild(d)});w.appendChild(r);
 const ok=g.filter(x=>x.ok),dead=g.length-ok.length;w.appendChild(el('p','tnote',ok.length+(ok.length===1?' plant':' planten')+' gegroeid'+(dead?', '+dead+' verwelkt':'')+' · '+ok.reduce((n,x)=>n+x.m,0)+' minuten gefocust'))}
function drawOpts(){const pr=$('fpresets');pr.innerHTML='';
 PRESETS.concat([{id:'eigen',name:'Eigen'}]).forEach(x=>{const b=el('button','chip');b.type='button';b.setAttribute('aria-pressed',String(F.cfg.preset===x.id));b.append(x.name);if(x.f)b.append(el('span','cn',x.f+'/'+x.b));
  b.onclick=()=>{F.cfg.preset=x.id;if(x.f){F.cfg.f=x.f;F.cfg.b=x.b}save();drawOpts();draw()};pr.appendChild(b)});
 $('fcustom').hidden=F.cfg.preset!=='eigen';$('ff').value=F.cfg.f;$('fb').value=F.cfg.b;$('fn').value=F.cfg.n;$('fsound').checked=!!F.cfg.sound;
 const kd=$('fkinds');kd.innerHTML='';Object.entries(KINDS).forEach(([k,n])=>{const b=el('button','kind');b.type='button';b.setAttribute('aria-pressed',String(F.cfg.kind===k));b.innerHTML=plantSVG(k,1,false);b.appendChild(el('span',null,n));b.onclick=()=>{F.cfg.kind=k;save();drawOpts();lastP=-1;draw()};kd.appendChild(b)})}
function wire(){
 $('fbtn').onclick=()=>{const P=$('fpanel');P.hidden=!P.hidden;if(!P.hidden){drawOpts();lastP=-1;draw()}};
 $('fclose').onclick=()=>{$('fpanel').hidden=true};
 $('fstart').onclick=start;$('fpause').onclick=pause;$('fstop').onclick=stop;$('fskip').onclick=skip;
 const num=(id,k,min,max)=>{$(id).onchange=()=>{F.cfg[k]=Math.min(max,Math.max(min,Math.round(+$(id).value||min)));$(id).value=F.cfg[k];save();draw()}};
 num('ff','f',1,180);num('fb','b',1,60);num('fn','n',1,12);
 $('fsound').onchange=()=>{F.cfg.sound=$('fsound').checked;save()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('fpanel').hidden)$('fpanel').hidden=true});
 setInterval(()=>{if(F.phase!=='idle'&&!F.paused&&Date.now()>=F.endAt)finishPhase();else if(F.phase!=='idle'||!$('fpanel').hidden)draw()},500);
 // timer liep af terwijl de pagina dicht was
 if(F.phase!=='idle'&&!F.paused&&Date.now()>=F.endAt){if(F.phase==='focus'){addPlant(true)}F.phase='idle';save()}
 draw()}
window.DSE_FOCUS={plantSVG};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
}
