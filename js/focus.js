/* Focus-timer: kies een duur, start, en zie je boom groeien in een klein venster terwijl je studeert.
   Langere sessies laten grotere bomen groeien. Elke afgewerkte sessie komt in je tuin (per account gesynchroniseerd). */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const KEY='dse-focus',GK='dse:_tuin';

/* ---------- soorten: hoe langer je focust, hoe groter wat er groeit ---------- */
const TIERS=[{id:'kiem',name:'Kiemplantje',min:0},{id:'bloem',name:'Bloem',min:15},{id:'jong',name:'Jonge boom',min:25},{id:'boom',name:'Boom',min:45},{id:'eik',name:'Grote eik',min:75}];
const tierOf=m=>TIERS.filter(t=>m>=t.min).pop();
const DURS=[10,15,25,45,60,90];

/* ---------- tekenen ---------- */
let uid=0;
const ease=p=>{p=Math.min(1,Math.max(0,p));return 1-Math.pow(1-p,2.2)};
function treeSVG(tier,p,wilt){
 const id='t'+(uid++),e=ease(p),c=Math.min(1,Math.max(0,(e-0.12)/0.88));
 const L1=wilt?'#c9b27a':'#8be0a4',L2=wilt?'#a8915c':'#45b36b',L3=wilt?'#86734a':'#2c8650',BK=wilt?'#7a6a52':'#6b4429',BK2=wilt?'#5c4f3d':'#4a2e1b';
 let s=`<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
<radialGradient id="${id}c" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${L1}"/><stop offset=".55" stop-color="${L2}"/><stop offset="1" stop-color="${L3}"/></radialGradient>
<linearGradient id="${id}k" x1="0" x2="1"><stop offset="0" stop-color="${BK}"/><stop offset="1" stop-color="${BK2}"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wilt?'#9aa07a':'#6fcf7f'}"/><stop offset="1" stop-color="${wilt?'#6d7356':'#3c9a52'}"/></linearGradient></defs>`;
 // grond
 s+=`<ellipse cx="100" cy="184" rx="70" ry="9" fill="#000" opacity=".18"/><path d="M34 182 Q100 160 166 182 Q100 192 34 182Z" fill="url(#${id}g)"/>`;
 s+=`<path d="M60 176 l3 -7 l2 7 M140 177 l2 -6 l3 6 M84 172 l2 -5 l2 5" stroke="${wilt?'#7d8460':'#4fae62'}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
 const G=174,lean=wilt?(tier==='kiem'||tier==='bloem'?22:8):0;
 if(p<0.03&&!wilt){s+=`<ellipse cx="100" cy="${G-2}" rx="6" ry="4" fill="#8a6a3e"/><path d="M100 ${G-5} q2 -5 6 -6" stroke="#6fcf7f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;return s}
 s+=`<g transform="rotate(${lean} 100 ${G})">`;
 const leaf=(x,y,len,ang,col)=>`<path d="M${x} ${y} q${len*0.45} ${-len*0.38} ${len} 0 q${-len*0.45} ${len*0.38} ${-len} 0Z" fill="${col}" transform="rotate(${ang} ${x} ${y})"/>`;
 if(tier==='kiem'||tier==='bloem'){
  const h=(tier==='kiem'?16+44*e:16+84*e),top=G-h;
  s+=`<path d="M100 ${G} C97 ${G-h*0.45} 103 ${G-h*0.7} 100 ${top}" stroke="${wilt?'#8a7a4f':'#3f9a5a'}" stroke-width="${2.5+2*e}" fill="none" stroke-linecap="round"/>`;
  const n=tier==='kiem'?2:4;for(let i=0;i<n;i++){const y=G-h*(0.25+0.6*i/n),side=i%2?1:-1,len=(tier==='kiem'?14+16*e:16+16*e)*(1-i*0.08);s+=leaf(100,y,len,side>0?-28:208,i%2?L1:L2)}
  if(tier==='kiem'&&e>0.6)s+=leaf(100,top,10+8*e,-70,L1);
  if(tier==='bloem'&&e>0.45){const o=Math.min(1,(p-0.45)/0.5),pc=wilt?'#b9a27c':'#ff8fb3',pc2=wilt?'#9c8762':'#e0558b';
   if(o<0.45)s+=`<ellipse cx="100" cy="${top-4}" rx="${4+3*o}" ry="${6+6*o}" fill="${pc2}"/>`;
   else{const r=6+11*o;for(let a=0;a<6;a++){const an=a*60;s+=`<ellipse cx="100" cy="${top-r*0.55}" rx="${r*0.42}" ry="${r*0.62}" fill="${a%2?pc:pc2}" transform="rotate(${an} 100 ${top})"/>`}
    s+=`<circle cx="100" cy="${top}" r="${3+4*o}" fill="#ffd166"/><circle cx="98.5" cy="${top-1.5}" r="${1+1.2*o}" fill="#fff3c4"/>`}}
 }else{
  const cfg={jong:{h:30+70*e,w:3+5*e,R:12+28*c,blobs:[[-0.55,0.2,0.7],[0.55,0.2,0.7],[0,-0.25,0.85]]},
   boom:{h:30+70*e,w:4+8*e,R:14+34*c,blobs:[[-0.75,0.28,0.62],[0.75,0.28,0.62],[-0.4,-0.3,0.66],[0.4,-0.3,0.66],[0,0,0.8]]},
   eik:{h:30+62*e,w:6+12*e,R:16+42*c,blobs:[[-0.95,0.25,0.55],[0.95,0.25,0.55],[-0.6,-0.25,0.62],[0.6,-0.25,0.62],[0,-0.45,0.66],[-0.3,0.2,0.7],[0.3,0.2,0.7]]}}[tier];
  const top=G-cfg.h,w=cfg.w;
  s+=`<path d="M${100-w} ${G} C${100-w*0.6} ${G-cfg.h*0.5} ${100-w*0.35} ${top+12} 100 ${top} C${100+w*0.35} ${top+12} ${100+w*0.6} ${G-cfg.h*0.5} ${100+w} ${G}Z" fill="url(#${id}k)"/>`;
  if(tier!=='jong'&&c>0.2)s+=`<path d="M100 ${top+cfg.h*0.35} q${-cfg.R*0.35} ${-cfg.R*0.2} ${-cfg.R*0.55} ${-cfg.R*0.5} M100 ${top+cfg.h*0.28} q${cfg.R*0.35} ${-cfg.R*0.2} ${cfg.R*0.55} ${-cfg.R*0.5}" stroke="url(#${id}k)" stroke-width="${2+w*0.35}" fill="none" stroke-linecap="round"/>`;
  if(c<0.08){s+=leaf(100,top,10,-60,L2)+leaf(100,top,9,230,L1)}
  else{const R=cfg.R*(wilt?0.85:1),cy=top-R*0.15;
   s+=`<ellipse cx="100" cy="${cy+R*0.55}" rx="${R*1.05}" ry="${R*0.3}" fill="${L3}" opacity=".45"/>`;
   cfg.blobs.forEach(([dx,dy,r])=>{s+=`<circle cx="${100+dx*R}" cy="${cy+dy*R}" r="${r*R}" fill="${L3}"/>`});
   cfg.blobs.forEach(([dx,dy,r])=>{s+=`<circle cx="${100+dx*R-r*R*0.12}" cy="${cy+dy*R-r*R*0.14}" r="${r*R*0.9}" fill="url(#${id}c)"/>`});
   if(!wilt&&c>0.5)[[-0.35,-0.35],[0.3,-0.05],[-0.05,0.25]].forEach(([dx,dy])=>{s+=`<ellipse cx="${100+dx*R}" cy="${cy+dy*R}" rx="${R*0.13}" ry="${R*0.08}" fill="#c6f5d3" opacity=".55"/>`});
   if(p>=1&&!wilt){const fr=tier==='eik'?'#e2473f':tier==='boom'?'#ff9fb8':null;if(fr)[[-0.6,0.1],[0.5,0.3],[0.1,-0.35],[-0.25,0.45],[0.75,-0.1],[-0.8,-0.2]].slice(0,tier==='eik'?6:5).forEach(([dx,dy])=>{s+=`<circle cx="${100+dx*R}" cy="${cy+dy*R}" r="${tier==='eik'?4.2:3.6}" fill="${fr}"/><circle cx="${100+dx*R-1.2}" cy="${cy+dy*R-1.2}" r="1.2" fill="#fff" opacity=".6"/>`})}}
 }
 s+='</g></svg>';return s}

/* ---------- tuin (per account) ---------- */
function garden(){let g=get(GK,null);
 if(!g){g={items:[],_t:0};const old=get('dse-garden',null);if(old)for(const d in old)(old[d]||[]).forEach((x,i)=>g.items.push({id:d+'-'+i,t:new Date(d+'T12:00').getTime(),m:x.m||25,ok:!!x.ok,tier:tierOf(x.m||25).id}))}
 g.items=g.items||[];return g}
function addTree(m,ok){const g=garden();g.items.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:Date.now(),m:Math.round(m),ok,tier:tierOf(F.m).id});g._t=Date.now();put(GK,g);
 if(window.DSE_SYNC)window.DSE_SYNC.changed('_tuin')}
const fmtH=min=>{min=Math.round(min);const h=Math.floor(min/60),m=min%60;return h?h+' u'+(m?' '+m+' min':''):m+' min'};
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ---------- toestand ---------- */
let F=Object.assign({phase:'idle',endAt:0,left:0,paused:false,m:25,brkM:5,start:0},get(KEY,{}));
F.cfg=Object.assign({m:25,brk:true,sound:true,small:false},F.cfg||{});
if(!['idle','focus','break','done'].includes(F.phase))F.phase='idle';
const save=()=>put(KEY,F);
const msLeft=()=>F.paused?F.left:F.endAt-Date.now();
const total=()=>(F.phase==='break'?F.brkM:F.m)*60000;
const prog=()=>F.phase==='focus'?1-msLeft()/total():F.phase==='idle'?0:1;
const fmt=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(t/60),x=t%60;return m+':'+String(x).padStart(2,'0')};

function chime(){if(!F.cfg.sound)return;try{const A=new (window.AudioContext||window.webkitAudioContext)();[0,0.2,0.4].forEach((t,i)=>{const o=A.createOscillator(),g=A.createGain();o.type='sine';o.frequency.value=[587,740,880][i];g.gain.setValueAtTime(0.0001,A.currentTime+t);g.gain.exponentialRampToValueAtTime(0.18,A.currentTime+t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,A.currentTime+t+0.6);o.connect(g);g.connect(A.destination);o.start(A.currentTime+t);o.stop(A.currentTime+t+0.65)})}catch(e){}}
function notify(t){try{if('Notification' in window&&Notification.permission==='granted'&&document.hidden)new Notification(t,{icon:'icons/icon-192.png'})}catch(e){}}

function start(){if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission()}catch(e){}}
 F.m=F.cfg.m;F.brkM=F.m<=30?5:10;F.phase='focus';F.paused=false;F.after=null;F.start=Date.now();F.endAt=Date.now()+F.m*60000;F.cfg.small=false;stopArm=false;save();$('fpanel').hidden=true;draw()}
function pause(){if(F.phase==='idle'||F.phase==='done')return;if(F.paused){F.paused=false;F.endAt=Date.now()+F.left}else{F.paused=true;F.left=F.endAt-Date.now()}save();draw()}
let stopArm=false,armT=null;
function stop(){if(F.phase==='focus'&&!stopArm&&prog()>0.03){stopArm=true;draw();clearTimeout(armT);armT=setTimeout(()=>{stopArm=false;draw()},4000);return}
 if(F.phase==='focus'&&prog()>0.03)addTree(F.m*prog(),false);F.phase='idle';F.paused=false;stopArm=false;save();draw()}
function finish(){
 if(F.phase==='focus'){addTree(F.m,true);chime();notify(tierOf(F.m).name+' volgroeid! '+F.m+' minuten gefocust.');
  if(F.cfg.brk){F.phase='break';F.endAt=Date.now()+F.brkM*60000;F.paused=false}else F.phase='done'}
 else if(F.phase==='break'){chime();notify('Pauze voorbij');F.phase='done';F.after='brk'}
 save();draw()}

/* ---------- scherm ---------- */
let lastKey='';
function head(){const b=$('fbtn');if(!b)return;const run=F.phase==='focus'||F.phase==='break';
 b.classList.toggle('run',run);b.classList.toggle('brk',F.phase==='break');$('ftime').hidden=!run;$('ftime').textContent=run?fmt(msLeft()):'';
 const base=document.title.replace(/^\d+:\d\d · (Focus|Pauze) · /,'');document.title=run&&!F.paused?fmt(msLeft())+' · '+(F.phase==='focus'?'Focus':'Pauze')+' · '+base:base}
function draw(){head();widget();if(!$('fpanel').hidden)panel()}
function widget(){const w=$('fwid');if(!w)return;const show=F.phase!=='idle';w.hidden=!show;document.body.classList.toggle('has-fw',show);document.body.classList.toggle('fw-small',show&&!!F.cfg.small);if(!show)return;
 const small=!!F.cfg.small;w.classList.toggle('small',small);w.classList.toggle('brk',F.phase==='break');
 const T=tierOf(F.m),p=F.phase==='focus'?prog():1,key=[F.phase,T.id,Math.round(p*150),small].join();
 if(key!==lastKey){$('fw-tree').innerHTML=treeSVG(T.id,p,false);lastKey=key}
 $('fw-time').textContent=F.phase==='done'?'✓':fmt(msLeft());
 $('fw-lab').textContent=F.phase==='focus'?(F.paused?'Gepauzeerd · ':'')+T.name+' groeit':F.phase==='break'?'Pauze · je '+T.name.toLowerCase()+' rust':F.after==='brk'?'Pauze voorbij':T.name+' volgroeid! +'+F.m+' min';
 $('fw-pause').hidden=!(F.phase==='focus'||F.phase==='break');$('fw-pause').textContent=F.paused?'Hervat':'Pauze';
 $('fw-stop').hidden=F.phase==='done';$('fw-stop').textContent=F.phase==='break'?'Pauze overslaan':stopArm?'Zeker? Hij verwelkt':'Stop';$('fw-stop').classList.toggle('warn',stopArm);
 $('fw-again').hidden=F.phase!=='done';$('fw-close').hidden=F.phase!=='done';
 const ring=$('fw-ring');if(ring){const C=2*Math.PI*46;ring.style.strokeDasharray=C;ring.style.strokeDashoffset=C*(1-(F.phase==='focus'?prog():F.phase==='break'?1-msLeft()/total():1))}}
function panel(){
 const T=tierOf(F.cfg.m);$('fp-prev').innerHTML=treeSVG(T.id,1,false);$('fp-tier').textContent=T.name;$('fp-min').textContent=F.cfg.m+' minuten';
 const ch=$('fp-durs');ch.innerHTML='';DURS.forEach(m=>{const b=el('button','dur');b.type='button';b.setAttribute('aria-pressed',String(F.cfg.m===m));b.append(el('b',null,String(m)),el('span',null,'min'));b.onclick=()=>{F.cfg.m=m;save();panel()};ch.appendChild(b)});
 $('fp-range').value=F.cfg.m;$('fp-brk').checked=!!F.cfg.brk;$('fp-brkl').textContent='Pauze erna ('+(F.cfg.m<=30?5:10)+' min)';$('fp-snd').checked=!!F.cfg.sound;
 const tl=$('fp-tiers');tl.innerHTML='';TIERS.forEach((t,i)=>{const nx=TIERS[i+1],d=el('div','tier'+(t.id===T.id?' on':''));d.innerHTML=treeSVG(t.id,1,false);d.appendChild(el('span',null,t.name));d.appendChild(el('small',null,nx?(t.min||1)+'–'+(nx.min-1)+' min':t.min+'+ min'));tl.appendChild(d)});
 const g=garden(),today=dayKey(Date.now()),tm=g.items.filter(x=>x.ok&&dayKey(x.t)===today).reduce((n,x)=>n+x.m,0);
 $('fp-today').textContent=tm?'Vandaag al '+fmtH(tm)+' gefocust.':'Vandaag nog niet gefocust.'}

/* ---------- tuinpagina ---------- */
function renderGarden(w){w.innerHTML='';const g=garden(),ok=g.items.filter(x=>x.ok),all=g.items.slice().sort((a,b)=>b.t-a.t);
 const today=dayKey(Date.now()),wk=Date.now()-7*864e5;
 const days=new Set(ok.map(x=>dayKey(x.t)));let streak=0;for(let d=new Date(),i=0;i<3650;i++,d.setDate(d.getDate()-1)){if(days.has(dayKey(d)))streak++;else if(dayKey(d)!==today)break}
 const tiles=el('div','gstats');[['Totaal gestudeerd',fmtH(ok.reduce((n,x)=>n+x.m,0))],['Vandaag',fmtH(ok.filter(x=>dayKey(x.t)===today).reduce((n,x)=>n+x.m,0))],['Laatste 7 dagen',fmtH(ok.filter(x=>x.t>=wk).reduce((n,x)=>n+x.m,0))],['Planten en bomen',String(ok.length)],['Dagen op rij',String(streak)]]
  .forEach(([l,v],i)=>{const t=el('div','gtile'+(i===0?' main':''));t.append(el('b',null,v),el('span',null,l));tiles.appendChild(t)});w.appendChild(tiles);
 const act=el('div','acts');const sb=el('button','btn pri','Start een focus-sessie');sb.type='button';sb.onclick=()=>{$('fpanel').hidden=false;panel()};act.appendChild(sb);w.appendChild(act);
 if(!all.length){const e=el('div','gempty');e.innerHTML=treeSVG('kiem',0.02,false);e.appendChild(el('p',null,'Je tuin is nog leeg. Start een focus-sessie: bij een korte sessie groeit er een kiemplantje, na 45 minuten een boom, na 75 minuten een grote eik.'));w.appendChild(e);return}
 const by={};all.forEach(x=>{(by[dayKey(x.t)]=by[dayKey(x.t)]||[]).push(x)});
 Object.keys(by).sort().reverse().forEach(d=>{const items=by[d],sec=el('section','gday'),mins=items.filter(x=>x.ok).reduce((n,x)=>n+x.m,0);
  const dt=new Date(d+'T12:00');const h=el('h3',null,d===today?'Vandaag':dt.toLocaleDateString('nl-BE',{weekday:'long',day:'numeric',month:'long'}));h.appendChild(el('span',null,fmtH(mins)));sec.appendChild(h);
  const land=el('div','gland');items.slice().sort((a,b)=>a.t-b.t).forEach(x=>{const tr=el('div','gt '+x.tier+(x.ok?'':' dead'));tr.innerHTML=treeSVG(x.tier,1,!x.ok);
   tr.title=(x.ok?TIERS.find(t=>t.id===x.tier).name:'Verwelkt')+' · '+x.m+' min · '+new Date(x.t).toLocaleTimeString('nl-BE',{hour:'2-digit',minute:'2-digit'});land.appendChild(tr)});
  sec.appendChild(land);w.appendChild(sec)})}

/* ---------- koppelen ---------- */
function wire(){
 $('fbtn').onclick=()=>{if(F.phase==='idle'){const P=$('fpanel');P.hidden=!P.hidden;if(!P.hidden)panel()}else{F.cfg.small=!F.cfg.small;save();draw()}};
 $('fp-close').onclick=()=>{$('fpanel').hidden=true};
 $('fp-start').onclick=start;
 $('fp-range').oninput=()=>{F.cfg.m=+$('fp-range').value;save();panel()};
 $('fp-brk').onchange=()=>{F.cfg.brk=$('fp-brk').checked;save()};$('fp-snd').onchange=()=>{F.cfg.sound=$('fp-snd').checked;save()};
 $('fp-garden').onclick=()=>{$('fpanel').hidden=true};
 $('fw-pause').onclick=pause;$('fw-stop').onclick=()=>{if(F.phase==='break'){F.phase='done';F.after='brk';save();draw()}else stop()};
 $('fw-size').onclick=()=>{F.cfg.small=!F.cfg.small;save();draw()};
 $('fw-tree').onclick=()=>{if(F.cfg.small){F.cfg.small=false;save();draw()}};
 $('fw-again').onclick=()=>{F.phase='idle';F.after=null;save();draw();$('fpanel').hidden=false;panel()};
 $('fw-close').onclick=()=>{F.phase='idle';F.after=null;save();draw()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('fpanel').hidden)$('fpanel').hidden=true});
 setInterval(()=>{if((F.phase==='focus'||F.phase==='break')&&!F.paused&&Date.now()>=F.endAt)finish();else if(F.phase==='focus'||F.phase==='break')draw()},500);
 if((F.phase==='focus'||F.phase==='break')&&!F.paused&&Date.now()>=F.endAt){if(F.phase==='focus')addTree(F.m,true);F.phase='done';save()}
 draw()}
window.DSE_FOCUS={treeSVG,renderGarden,TIERS,total:()=>garden().items.filter(x=>x.ok).reduce((n,x)=>n+x.m,0)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
}
