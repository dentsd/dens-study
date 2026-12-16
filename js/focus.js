/* Focus-timer met een boom die groeit terwijl je studeert, en een bos dat groeit met elke sessie.
   Bomen worden procedureel getekend (takken + bladeren), elke boom is uniek dankzij zijn eigen seed.
   Langer focussen = grotere boom; vanaf 2 uur groeit de grootste soort. Tuin per account gesynchroniseerd. */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const KEY='dse-focus',GK='dse:_tuin';

/* ---------- soorten: hoe langer, hoe groter (max vanaf 120 min) ---------- */
const TIERS=[{id:'kiem',name:'Kiemplantje',min:0},{id:'bloem',name:'Bloem',min:15},{id:'jong',name:'Jonge boom',min:30},{id:'boom',name:'Boom',min:60},{id:'eik',name:'Grote eik',min:120}];
const tierOf=m=>TIERS.filter(t=>m>=t.min).pop();
const DURS=[15,25,45,60,90,120,180];
const SPECIES={jong:['loof','berk','kers','den'],boom:['loof','berk','kers','den','loof'],eik:['eik']};
const SPNAME={loof:'loofboom',berk:'berk',kers:'kersenboom',den:'den',eik:'eik'};

/* ---------- willekeur met een vaste seed ---------- */
const hs=s=>{let h=1779033703^String(s).length;for(let i=0;i<String(s).length;i++){h=Math.imul(h^String(s).charCodeAt(i),3432918353);h=h<<13|h>>>19}return h>>>0};
function rng(seed){let a=hs(seed);return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ease=p=>{p=Math.min(1,Math.max(0,p));return 1-Math.pow(1-p,2)};
const f1=n=>Math.round(n*10)/10;

/* ---------- een plant of boom tekenen (200x200, grond op y=176) ---------- */
let uid=0;
const PAL={loof:['#2f7d4a','#3e9b5c','#56b871','#7fd394'],berk:['#6aa84f','#8cc068','#a9d27e','#c9e59a'],kers:['#f4a6c1','#f7bcd0','#fbd3e0','#e98bb0','#ffffff'],eik:['#2a6e3f','#357f4a','#46985a','#63b072'],den:['#1f5e3b','#2a7349','#378a58'],dood:['#a0784a','#b8915a','#8a6a44','#c2a36b']};
function plant(tier,p,wilt,seed){
 const R=rng(seed+'|'+tier),e=ease(p),id='p'+(uid++),G=176;let defs='',back='',body='',front='';
 const sp=tier==='kiem'||tier==='bloem'?tier:(SPECIES[tier]||['loof'])[Math.floor(R()*(SPECIES[tier]||['loof']).length)];
 const pal=wilt?PAL.dood:(PAL[sp]||PAL.loof);
 const leaf=(x,y,len,ang,col,op)=>`<path d="M${f1(x)} ${f1(y)}q${f1(len*.45)} ${f1(-len*.4)} ${f1(len)} 0q${f1(-len*.45)} ${f1(len*.4)} ${f1(-len)} 0Z" fill="${col}"${op?` opacity="${op}"`:''} transform="rotate(${Math.round(ang)} ${f1(x)} ${f1(y)})"/>`;
 if(tier==='kiem'||tier==='bloem'){
  const h=(tier==='kiem'?14+40*e:18+92*e),bend=(R()-.5)*14,top=G-h,stem=wilt?'#8a7a4f':'#3f8f55';
  body+=`<path d="M100 ${G}C${f1(100+bend)} ${f1(G-h*.4)} ${f1(100-bend*.6)} ${f1(G-h*.75)} ${f1(100+bend*.3)} ${f1(top)}" stroke="${stem}" stroke-width="${f1(2+2.4*e)}" fill="none" stroke-linecap="round"/>`;
  const n=tier==='kiem'?2:5;for(let i=0;i<n;i++){const t=.18+.62*i/n,y=G-h*t,x=100+bend*(t<.5?t:1-t)*.8,sd=i%2?1:-1,len=(tier==='kiem'?13+15*e:12+17*e)*(1-i*.07);body+=leaf(x,y,len,sd>0?-30-R()*20:210+R()*20,pal[i%pal.length])}
  if(tier==='kiem'&&e>.55)body+=leaf(100+bend*.3,top,8+9*e,-75,pal[2]);
  if(tier==='bloem'&&e>.4){const o=Math.min(1,(p-.4)/.55),cols=[['#ff8fb3','#e0558b'],['#ffd166','#f4a92b'],['#b79cff','#8a6be0'],['#ff9f6e','#ef6a3a'],['#ffffff','#e6e1f5']][Math.floor(R()*5)],c=wilt?['#c4ad80','#a8915e']:cols,x=100+bend*.3;
   if(o<.4)body+=`<ellipse cx="${f1(x)}" cy="${f1(top-5)}" rx="${f1(4+3*o)}" ry="${f1(6+7*o)}" fill="${c[1]}"/>`;
   else{const r=7+12*o,np=5+Math.floor(R()*3);defs+=`<radialGradient id="${id}f"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></radialGradient>`;
    for(let a=0;a<np;a++){const an=a*360/np+R()*8;body+=`<path d="M${f1(x)} ${f1(top)}q${f1(-r*.42)} ${f1(-r*.55)} 0 ${f1(-r)}q${f1(r*.42)} ${f1(r*.45)} 0 ${f1(r)}Z" fill="url(#${id}f)" transform="rotate(${Math.round(an)} ${f1(x)} ${f1(top)})"/>`}
    body+=`<circle cx="${f1(x)}" cy="${f1(top)}" r="${f1(3+3.5*o)}" fill="#ffcf4d"/><circle cx="${f1(x-1)}" cy="${f1(top-1)}" r="${f1(1+1.2*o)}" fill="#fff4c2"/>`}}
  return {defs,svg:`<g class="sway">${body}</g>`,sp};
 }
 // bomen
 const trunk=wilt?['#7d6a55','#5d4e3e']:sp==='berk'?['#efe9df','#cfc6b8']:['#7a4e2f','#4b2f1c'];
 defs+=`<linearGradient id="${id}t" x1="0" x2="1"><stop offset="0" stop-color="${trunk[0]}"/><stop offset="1" stop-color="${trunk[1]}"/></linearGradient>`;
 const size={jong:.72,boom:1,eik:1.18}[tier];
 if(sp==='den'){
  const h=(26+118*e)*size,w=(3+6*e)*size,top=G-h;body+=`<path d="M${f1(100-w)} ${G}L${f1(100-w*.3)} ${f1(top+6)}L${f1(100+w*.3)} ${f1(top+6)}L${f1(100+w)} ${G}Z" fill="url(#${id}t)"/>`;
  const lv=Math.max(2,Math.round(2+5*e));for(let i=0;i<lv;i++){const t=i/lv,y=G-h*(.22+.78*t),bw=(10+40*e)*size*(1-t*.82)+4,bh=(h*.78)/lv+10;
   let pts=`${f1(100-bw)},${f1(y)}`;const zig=5+Math.floor(R()*3);for(let z=1;z<zig;z++){const xx=100-bw+2*bw*z/zig;pts+=` ${f1(xx)},${f1(y+(z%2?4:-1)+R()*2)}`}
   pts+=` ${f1(100+bw)},${f1(y)} 100,${f1(y-bh)}`;const c=pal[Math.min(pal.length-1,Math.floor(t*pal.length*.99))];
   (i<lv/2?back:body);body+=`<polygon points="${pts}" fill="${c}"/><polygon points="100,${f1(y-bh)} ${f1(100+bw*.25)},${f1(y-bh*.35)} ${f1(100+bw*.55)},${f1(y)}" fill="#fff" opacity=".07"/>`}
  if(wilt)body=body.replace(/fill="#(1f5e3b|2a7349|378a58)"/g,'fill="#9c7f55"');
  return {defs,svg:`<g class="sway">${body}</g>`,sp};
 }
 const D=tier==='jong'?4:tier==='boom'?5:6,vis=Math.max(1,Math.min(D,1+e*(D-1))),full=Math.floor(vis),frac=vis-full;
 const spread=sp==='eik'?34:sp==='berk'?22:28,L0=(tier==='jong'?44:tier==='boom'?50:46)*size*(.35+.65*e),W0=(tier==='jong'?4.5:tier==='boom'?7:10)*(.4+.6*e);
 const tips=[];let br='';
 (function grow(x,y,ang,len,w,d){const lenNow=d===full+1?len*frac:len;if(d>full+1||lenNow<.5)return;
  const rad=ang*Math.PI/180,x2=x+Math.cos(rad)*lenNow,y2=y+Math.sin(rad)*lenNow,cx=(x+x2)/2+(R()-.5)*lenNow*.25,cy=(y+y2)/2+(R()-.5)*lenNow*.15;
  br+=`<path d="M${f1(x)} ${f1(y)}Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}" stroke="url(#${id}t)" stroke-width="${f1(Math.max(.8,w))}" fill="none" stroke-linecap="round"/>`;
  if(sp==='berk'&&w>2&&R()<.7)br+=`<path d="M${f1(x+(x2-x)*.4-1.5)} ${f1(y+(y2-y)*.4)}h3" stroke="#3a332c" stroke-width="1.2" stroke-linecap="round"/>`;
  if(d>=full||d===D){tips.push([x2,y2,d]);if(d>=full+1||d===D)return}
  const n=d<2?2:(R()<.35?3:2);for(let i=0;i<n;i++){const off=n===2?(i?1:-1)*spread*(.55+R()*.5):(i-1)*spread*(.8+R()*.3);let na=ang+off+(R()-.5)*10;na=na+(-90-na)*.18;
   grow(x2,y2,na,len*(.7+R()*.12),w*.66,d+1)}
  if(d>=D-2&&R()<.5)tips.push([(x+x2)/2,(y+y2)/2,d])})(100,G,-90+(R()-.5)*6,L0,W0,1);
 back='';let fr='';const lc=e<.08?0:wilt?4:sp==='kers'?11:sp==='eik'?12:10,rad=(sp==='eik'?15:sp==='kers'?12:13)*size*(.4+.6*e);
 tips.forEach(([x,y])=>{for(let i=0;i<lc;i++){const a=R()*Math.PI*2,r=Math.sqrt(R())*rad,lx=x+Math.cos(a)*r,ly=y+Math.sin(a)*r*.85-rad*.15,shade=Math.floor(R()*pal.length),L=(5+R()*4.5)*size*(.5+.5*e);
   const s=leaf(lx,ly,L,R()*360,pal[shade],wilt?'.85':(shade<2?'.95':null));if(shade<2)back+=s;else fr+=s}});
 if(!wilt&&e<.12)fr+=leaf(100,G-L0,8,-60,pal[2])+leaf(100,G-L0,7,230,pal[1]);
 let fruit='';if(p>=1&&!wilt&&sp==='eik')tips.filter((_,i)=>i%5===0).slice(0,9).forEach(([x,y])=>{fruit+=`<circle cx="${f1(x+R()*6-3)}" cy="${f1(y+R()*6-1)}" r="3.6" fill="#d8392f"/><circle cx="${f1(x-.5)}" cy="${f1(y+1)}" r="1.1" fill="#fff" opacity=".55"/>`});
 return {defs,svg:`<g class="sway">${back}${br}${fr}${fruit}</g>`,sp};
}
function treeSVG(tier,p,wilt,seed){const P=plant(tier,p,wilt,seed||'preview'),id='g'+(uid++);
 return `<svg viewBox="-20 -36 240 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${P.defs}<radialGradient id="${id}"><stop offset="0" stop-color="${wilt?'#8d9370':'#5fbf6e'}"/><stop offset="1" stop-color="${wilt?'#5f6448':'#2f8a45'}" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="178" rx="64" ry="11" fill="url(#${id})"/><ellipse cx="100" cy="178" rx="26" ry="4" fill="#000" opacity=".22"/>${P.svg}</svg>`}

/* ---------- tuin (per account) ---------- */
function garden(){let g=get(GK,null);
 if(!g){g={items:[],_t:0};const old=get('dse-garden',null);if(old)for(const d in old)(old[d]||[]).forEach((x,i)=>g.items.push({id:d+'-'+i,t:new Date(d+'T12:00').getTime(),m:x.m||25,ok:!!x.ok,tier:tierOf(x.m||25).id}))}
 g.items=g.items||[];return g}
function addTree(m,ok,extra){const g=garden();g.items.push(Object.assign({id:F.seed||Date.now().toString(36),t:Date.now(),m:Math.round(m),ok,tier:tierOf(ok?m:F.m).id},extra||{}));g._t=Date.now();put(GK,g);
 if(window.DSE_SYNC)window.DSE_SYNC.changed('_tuin')}
const fmtH=min=>{min=Math.round(min);const h=Math.floor(min/60),m=min%60;return h?h+' u'+(m?' '+m+' min':''):m+' min'};
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ---------- toestand ----------
   kind 'timer' = zelf gestart met een duur; kind 'open' = start vanzelf als je begint te oefenen en telt op.
   Niets gedaan (typen, klikken, scrollen) voor 2 minuten = inactief: de klok pauzeert en zet die 2 minuten terug. */
const IDLE=2*60000,IDLE_END=20*60000;
let F=Object.assign({phase:'idle',kind:'timer',endAt:0,left:0,paused:false,idle:false,m:25,brkM:5,start:0,seed:'',acc:0,seg:0,lastAct:Date.now()},get(KEY,{}));
F.cfg=Object.assign({m:25,brk:true,sound:true,small:false,pos:null,brkSel:null},F.cfg||{});
if(!['idle','focus','break','done'].includes(F.phase))F.phase='idle';
const save=()=>put(KEY,F);
const open=()=>F.kind==='open'&&F.phase==='focus';
const elapsed=()=>F.acc+(F.paused?0:Date.now()-F.seg);
const msLeft=()=>F.paused?F.left:F.endAt-Date.now();
const total=()=>(F.phase==='break'?F.brkM:F.m)*60000;
const nextTier=m=>TIERS.find(t=>t.min>m);
function openProg(){const m=elapsed()/60000,T=tierOf(m),N=nextTier(m);return N?(m-T.min)/(N.min-T.min):1}
const prog=()=>F.phase==='focus'?(open()?openProg():1-msLeft()/total()):F.phase==='idle'?0:1;
const fmt=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const shown=()=>open()?fmt(elapsed()):fmt(msLeft());

function chime(){if(!F.cfg.sound)return;try{const A=new (window.AudioContext||window.webkitAudioContext)();[0,0.2,0.4].forEach((t,i)=>{const o=A.createOscillator(),g=A.createGain();o.type='sine';o.frequency.value=[587,740,880][i];g.gain.setValueAtTime(0.0001,A.currentTime+t);g.gain.exponentialRampToValueAtTime(0.18,A.currentTime+t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,A.currentTime+t+0.6);o.connect(g);g.connect(A.destination);o.start(A.currentTime+t);o.stop(A.currentTime+t+0.65)})}catch(e){}}
function notify(t){try{if('Notification' in window&&Notification.permission==='granted'&&document.hidden)new Notification(t,{icon:'icons/icon-192.png'})}catch(e){}}

/* ---------- jouw ritme: na 10 u zelf gestarte sessies leert hij wat per moment van de dag het best werkt ---------- */
const LEARN_MIN=600;
const PARTS=[['ochtend','s ochtends',5,12],['middag','s middags',12,17],['avond','s avonds',17,22],['nacht','s nachts',22,5]];
const partOf=h=>PARTS.find(p=>p[2]<p[3]?h>=p[2]&&h<p[3]:h>=p[2]||h<p[3]);
const defBrk=m=>m<=30?5:m<=90?10:15;
const r5=n=>Math.max(5,Math.round(n/5)*5);
const median=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:0};
function manual(){return garden().items.filter(x=>!x.auto&&x.p)}
function learned(){return manual().reduce((n,x)=>n+x.m,0)>=LEARN_MIN}
function bestFor(list){
 if(list.length<3)return null;const by={};list.forEach(x=>{(by[x.p]=by[x.p]||[]).push(x)});
 let m=0;Object.keys(by).forEach(p=>{const a=by[p],ok=a.filter(x=>x.ok).length;if(a.length>=2&&ok/a.length>=.75&&+p>m)m=+p});
 if(!m)m=Math.max(10,r5(median(list.map(x=>x.m))));
 const bs=list.filter(x=>x.b!=null).map(x=>x.b);const b=bs.length>=2?r5(median(bs)):defBrk(m);return {m,b,n:list.length}}
function rec(h){h=h==null?new Date().getHours():h;const P=partOf(h);
 if(!learned())return {learned:false,part:P,b:defBrk(F.cfg.m)};
 const all=manual(),here=all.filter(x=>partOf(x.h!=null?x.h:new Date(x.t).getHours())===P);
 const r=bestFor(here)||bestFor(all)||{m:F.cfg.m,b:defBrk(F.cfg.m)};return Object.assign({learned:true,part:P,own:here.length>=3},r)}
const brkOf=()=>F.cfg.brkSel!=null?F.cfg.brkSel:rec().learned&&rec().m===F.cfg.m?rec().b:defBrk(F.cfg.m);

function start(){if('Notification' in window&&Notification.permission==='default'){try{Notification.requestPermission()}catch(e){}}
 if(open())finishOpen(true);
 F.kind='timer';F.m=F.cfg.m;F.brkM=brkOf();F.phase='focus';F.paused=false;F.idle=false;F.after=null;F.start=Date.now();F.endAt=Date.now()+F.m*60000;F.seed=newSeed();F.cfg.small=false;F.lastAct=Date.now();stopArm=false;save();closePanel();lastKey='';draw()}
const newSeed=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* vanzelf starten zodra je begint te oefenen */
/* uit de oefening, ander vak of terug naar de lijst: de studeertimer pauzeert; bij verder studeren loopt hij weer */
function halt(){if(!open()||F.held)return;if(!F.paused)F.acc=elapsed();F.paused=true;F.held=true;F.idle=false;save();draw()}
function auto(){act();if(open()&&F.paused&&(F.held||F.idle)){F.paused=false;F.held=false;F.idle=false;F.seg=Date.now();save();draw();return}if(F.phase==='focus'||F.phase==='break')return;
 F.kind='open';F.phase='focus';F.paused=false;F.idle=false;F.after=null;F.start=Date.now();F.seg=Date.now();F.acc=0;F.seed=newSeed();F.lastAct=Date.now();stopArm=false;save();lastKey='';draw()}
function finishOpen(quiet){F.acc=elapsed();F.paused=true;const min=F.acc/60000;F.m=Math.round(min);
 if(min>=1){addTree(min,true,{auto:true});if(!quiet)chime()}
 F.phase=min>=1&&!quiet?'done':'idle';F.kind='timer';F.after='open';save();draw()}
function pause(){if(F.phase==='idle'||F.phase==='done')return;
 if(open()){if(F.paused){F.paused=false;F.idle=false;F.held=false;F.seg=Date.now()}else{F.acc=elapsed();F.paused=true}save();draw();return}
 if(F.paused){F.paused=false;F.idle=false;F.endAt=Date.now()+F.left}else{F.paused=true;F.left=F.endAt-Date.now()}save();draw()}
let stopArm=false,armT=null;
function stop(){if(open()){finishOpen(false);return}
 if(F.phase==='focus'&&!stopArm&&prog()>0.03){stopArm=true;draw();clearTimeout(armT);armT=setTimeout(()=>{stopArm=false;draw()},4000);return}
 if(F.phase==='focus'&&prog()>0.03)addTree(F.m*prog(),false,{p:F.m,h:new Date(F.start).getHours()});F.phase='idle';F.paused=false;stopArm=false;save();draw()}
function setBreak(b){const g=garden(),it=g.items.find(x=>x.id===F.seed);if(it){it.b=Math.round(b);g._t=Date.now();put(GK,g);if(window.DSE_SYNC)window.DSE_SYNC.changed('_tuin')}}
function finish(){
 if(F.phase==='focus'){addTree(F.m,true,{p:F.m,h:new Date(F.start).getHours()});chime();notify(tierOf(F.m).name+' volgroeid! '+fmtH(F.m)+' gefocust.');
  if(F.brkM>0){F.phase='break';F.endAt=Date.now()+F.brkM*60000;F.paused=false}else{setBreak(0);F.phase='done'}}
 else if(F.phase==='break'){setBreak(F.brkM);chime();notify('Pauze voorbij');F.phase='done';F.after='brk'}
 save();draw()}

/* ---------- inactief? ---------- */
let saveT=0;
function act(){F.lastAct=Date.now();if(F.idle&&!F.held&&F.phase==='focus'){F.idle=false;F.paused=false;if(open())F.seg=Date.now();else F.endAt=Date.now()+F.left;save();draw()}
 else if(Date.now()-saveT>10000){saveT=Date.now();save()}}
function idleCheck(){if(F.phase!=='focus')return;const now=Date.now();
 if((F.idle||F.held)&&open()&&now-F.lastAct>IDLE_END){finishOpen(true);return}
 if(F.paused||now-F.lastAct<IDLE)return;
 // terugzetten naar het moment van je laatste actie
 if(open()){F.acc+=Math.max(0,F.lastAct-F.seg);F.paused=true}else{F.left=Math.min(F.m*60000,F.endAt-F.lastAct);F.paused=true}
 F.idle=true;save();draw()}

/* ---------- scherm ---------- */
let lastKey='';
function head(){const b=$('fbtn');if(!b)return;const run=F.phase==='focus'||F.phase==='break';
 b.classList.toggle('run',run);b.classList.toggle('brk',F.phase==='break');$('ftime').hidden=!run;$('ftime').textContent=run?shown():'';
 const base=document.title.replace(/^[\d:]+ · (Focus|Pauze|Studeren) · /,'');document.title=run&&!F.paused?shown()+' · '+(F.phase==='break'?'Pauze':open()?'Studeren':'Focus')+' · '+base:base}
function draw(){head();widget();if(!$('fpanel').hidden)panel()}
/* de widget staat waar je hem neerzet; dicht bij een hoek klikt hij in die hoek. Hij onthoudt de afstand tot de dichtste rand, dus groter/kleiner maken of het venster schalen houdt hem op zijn plek en altijd volledig in beeld. */
const M=18,SNAP=70;
function corner(){const p=F.cfg.pos;return p&&p.h?Object.assign({x:M,y:M},p):{h:'r',v:'b',x:M,y:M}}
let fwDrag=false;
/* niet over de knoppen rechtsboven in de kopbalk: zakt er netjes onder zolang ze in beeld zijn */
function clearTop(x,y,r,p){const tr=document.querySelector('header.top .tr');if(!tr)return y;const b=tr.getBoundingClientRect();if(b.bottom<=0)return y;
 const L=p.h==='l'?x:innerWidth-x-r.width,T=p.v==='t'?y:innerHeight-y-r.height;
 if(L<b.right+10&&L+r.width>b.left-10&&T<b.bottom+10){const nt=b.bottom+10;return p.v==='t'?nt:innerHeight-nt-r.height}return y}
window.DSE_CLEARTOP=clearTop;
/* Loslaten dicht bij de andere zwevende widget: netjes ernaast (links/rechts, verticaal gecentreerd)
   of erboven/eronder (zelfde kant uitgelijnd), met 10 px ruimte. Daarna staan ze elk op hun eigen plek. */
function snapNext(r,self){const other=[$('fwid'),$('spmini')].find(o=>o&&o!==self&&!o.hidden&&o.getClientRects().length&&!o.classList.contains('docked'));if(!other)return null;
 const o=other.getBoundingClientRect(),N=60,G=10;if(!(r.left<o.right+N&&r.right>o.left-N&&r.top<o.bottom+N&&r.bottom>o.top-N))return null;
 const dx=(r.left+r.width/2)-(o.left+o.width/2),dy=(r.top+r.height/2)-(o.top+o.height/2);let L,T;
 if(Math.abs(dx)/(r.width+o.width)>Math.abs(dy)/(r.height+o.height)){L=dx>0?o.right+G:o.left-G-r.width;T=o.top+(o.height-r.height)/2;
  if(L<8||L+r.width>innerWidth-8){L=dx>0?o.left-G-r.width:o.right+G}}
 else{T=dy>0?o.bottom+G:o.top-G-r.height;L=o.left+o.width/2>innerWidth/2?o.right-r.width:o.left;
  if(T<8||T+r.height>innerHeight-8){T=dy>0?o.top-G-r.height:o.bottom+G}}
 L=Math.max(8,Math.min(L,innerWidth-r.width-8));T=Math.max(8,Math.min(T,innerHeight-r.height-8));
 const h=L+r.width/2<innerWidth/2?'l':'r',v=T+r.height/2<innerHeight/2?'t':'b';
 return {h,v,x:Math.round(h==='l'?L:innerWidth-L-r.width),y:Math.round(v==='t'?T:innerHeight-T-r.height)}}
window.DSE_SNAPNEXT=snapNext;
/* één en hetzelfde vergroot/verklein-icoon voor timer en speler */
const SIZEICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5"/></svg>';
window.DSE_SIZEICON=SIZEICON;setTimeout(()=>{const b=$('fw-size');if(b){b.innerHTML=SIZEICON;b.classList.add('wsize')}},0);
/* Net als de Spotify-speler: bovenaan de pagina staat de timer in de kopbalk (links van de speler).
   Scroll je naar beneden, dan komt hij los en glijdt hij naar jouw plek; scroll je terug omhoog, dan schuift hij terug in de kopbalk. */
let fwMode='';const EDGE=12;
/* instelling: timer en Spotify altijd in de kopbalk (per toestel) */
function pinned(){try{return localStorage.getItem('dse-pin-head')==='1'}catch(e){return false}}
window.DSE_PINNED=pinned;
function pinUI(){const c=$('s-pin');if(!c||c.dataset.on)return;c.dataset.on=1;c.checked=pinned();
 c.onchange=()=>{try{localStorage.setItem('dse-pin-head',c.checked?'1':'0')}catch(e){}dispatchEvent(new Event('scroll'))}}
setTimeout(pinUI,0);
function inSub(){const nav=$('modes');return !!nav&&nav.offsetParent!==null&&nav.children.length>0}
/* op de startpagina maakt de kopbalk plaats voor de widgets die erin staan */
function room(){const wrap=document.querySelector('header.top .wrap');if(!wrap)return;let pad=0;
 if(!inSub()&&innerWidth>=700){const fw=$('fwid'),sp=$('spmini');if(fw&&!fw.hidden)pad=Math.max(pad,fw.offsetHeight);if(sp&&!sp.hidden&&sp.offsetHeight)pad=Math.max(pad,sp.offsetHeight)}
 wrap.style.paddingBottom=pad?(pad+20)+'px':''}
window.DSE_ROOM=room;
function dockSpot(w){if(innerWidth<700)return null;const wrap=document.querySelector('header.top .wrap');if(!wrap)return null;
 const sp=$('spmini'),spIn=sp&&!sp.hidden&&sp.offsetHeight&&sp.classList.contains('docked'),right=spIn?sp.offsetWidth+12:0;
 const wr=wrap.getBoundingClientRect(),h=w.offsetHeight,top=wr.bottom-10-h;if(top<EDGE&&!pinned())return null;
 const left=wr.right-right-w.offsetWidth;if(inSub()){const last=$('modes').lastElementChild.getBoundingClientRect();if(last.right+14>left)return null}
 const tr=document.querySelector('header.top .tr');if(tr&&tr.getBoundingClientRect().bottom-wr.top+8>wr.height-10-h)return null;
 return {right}}
function flip(w,from){const to=w.getBoundingClientRect(),dx=from.left-to.left,dy=from.top-to.top;if(!from.width||Math.abs(dx)+Math.abs(dy)<3)return;
 w.style.transition='none';w.style.transform='translate('+dx+'px,'+dy+'px)';w.offsetWidth;w.style.transition='transform .38s cubic-bezier(.2,.8,.2,1)';w.style.transform='';setTimeout(()=>{w.style.transition=''},420)}
function floatPos(w){const p=corner(),r=w.getBoundingClientRect();
 const x=Math.max(8,Math.min(p.x,innerWidth-r.width-8));let y=Math.max(8,Math.min(p.y,innerHeight-r.height-8));y=clearTop(x,y,r,p);
 w.style.left=p.h==='l'?x+'px':'auto';w.style.right=p.h==='r'?x+'px':'auto';w.style.top=p.v==='t'?y+'px':'auto';w.style.bottom=p.v==='b'?y+'px':'auto'}
function place(){const w=$('fwid');if(!w)return;room();if(w.hidden||fwDrag)return;const d=dockSpot(w),prev=fwMode;
 if(d){if(prev!=='dock'){const from=w.getBoundingClientRect();document.querySelector('header.top .wrap').appendChild(w);w.classList.add('docked');w.style.left=w.style.top='auto';w.style.bottom='10px';w.style.right=d.right+'px';fwMode='dock';if(prev)flip(w,from)}
  else w.style.right=d.right+'px'}
 else{if(prev==='dock'){const from=w.getBoundingClientRect();document.body.appendChild(w);w.classList.remove('docked');fwMode='float';floatPos(w);flip(w,from)}else{fwMode='float';floatPos(w)}}
 document.body.classList.toggle('has-fw',fwMode==='float'&&corner().v==='b'&&corner().y<120);
 dispatchEvent(new Event('dse-fw'))}
function widget(){const w=$('fwid');if(!w)return;const show=F.phase!=='idle';w.hidden=!show;if(!show)document.body.classList.remove('has-fw');document.body.classList.toggle('fw-small',show&&!!F.cfg.small);if(!show)return;
 const small=!!F.cfg.small;w.classList.toggle('small',small);w.classList.toggle('brk',F.phase==='break');w.classList.toggle('idle',!!F.idle);
 const om=open()?elapsed()/60000:F.m,T=tierOf(om),p=F.phase==='focus'?prog():1,key=[F.phase,T.id,Math.round(p*200),small,F.seed].join();
 if(key!==lastKey){$('fw-tree').innerHTML=treeSVG(T.id,F.phase==='focus'?(open()?(nextTier(om)?.25+.75*p:1):p):1,false,F.seed);lastKey=key}
 $('fw-time').textContent=F.phase==='done'?'✓':shown();
 $('fw-lab').hidden=!(F.idle||F.phase!=='focus');w.title=F.idle?'Inactief: 2 min teruggezet':'';$('fw-lab').hidden=!(F.idle||F.phase!=='focus')||!!(F.held&&F.paused);$('fw-lab').textContent=F.phase==='focus'?(F.idle?'Inactief':(F.paused?'Gepauzeerd · ':'')+(open()?'Studeertijd · ':'')+T.name+' groeit'):F.phase==='break'?'Pauze · even rusten':F.after==='brk'?'Pauze voorbij':T.name+' geplant! +'+fmtH(F.m);
 $('fw-pause').hidden=!(F.phase==='focus'||F.phase==='break')||F.idle;$('fw-pause').textContent=F.paused?'Hervat':'Pauze';
 $('fw-stop').hidden=F.phase==='done';$('fw-stop').textContent=F.phase==='break'?'Overslaan':open()?'Stop en plant':stopArm?'Zeker? Hij sterft uit':'Stop';$('fw-stop').classList.toggle('warn',stopArm);
 $('fw-again').hidden=F.phase!=='done';$('fw-close').hidden=F.phase!=='done';
 const ring=$('fw-ring');if(ring){const C=2*Math.PI*46;ring.style.strokeDasharray=C;ring.style.strokeDashoffset=C*(1-(F.phase==='focus'?prog():F.phase==='break'?1-msLeft()/total():1))}
 place()}
const durLab=m=>m>=60&&m%60===0?(m/60)+' u':m>=60?fmtH(m).replace(' min','m'):m+' min';
function panel(){const R=rec();
 const T=tierOf(F.cfg.m);$('fp-prev').innerHTML=treeSVG(T.id,1,false,'voorbeeld-'+T.id);$('fp-tier').textContent=T.name;$('fp-min').textContent=fmtH(F.cfg.m)+(F.cfg.m>=120?' · grootste boom':'');
 const ch=$('fp-durs');ch.innerHTML='';const ds=DURS.slice();if(R.learned&&!ds.includes(R.m))ds.push(R.m);ds.sort((a,b)=>a-b);
 ds.forEach(m=>{const b=el('button','dur'+(R.learned&&R.m===m?' rec':''));b.type='button';b.setAttribute('aria-pressed',String(F.cfg.m===m));b.textContent=durLab(m);if(R.learned&&R.m===m)b.title='Aanbevolen voor jou';b.onclick=()=>{F.cfg.m=m;F.cfg.brkSel=null;save();panel()};ch.appendChild(b)});
 $('fp-range').value=F.cfg.m;
 const bs=$('fp-brks');bs.innerHTML='';const cur=brkOf(),rb=R.learned&&R.m===F.cfg.m?R.b:defBrk(F.cfg.m);
 [0,5,10,15,20,30].forEach(v=>{const b=el('button','dur'+(v===rb?' rec':''));b.type='button';b.setAttribute('aria-pressed',String(cur===v));b.textContent=v?v+' min':'Geen';if(v===rb)b.title='Aanbevolen';b.onclick=()=>{F.cfg.brkSel=v;save();panel()};bs.appendChild(b)});
 $('fp-snd').checked=!!F.cfg.sound;
 const n=$('fp-rec');if(R.learned)n.innerHTML='<b>Voor jou '+R.part[1].replace(/^s /,"'s ")+':</b> '+durLab(R.m)+' focus, '+(R.b?R.b+' min':'geen')+' pauze'+(R.own?'':' (nog weinig sessies op dit moment van de dag)');
 else{const left=Math.max(0,LEARN_MIN-manual().reduce((a,x)=>a+x.m,0));n.innerHTML='Nog <b>'+fmtH(left)+'</b> zelf gestarte focus, dan leert hij welke duur en pauze '+R.part[1].replace(/^s /,"'s ")+' het best werken voor jou.'}
 const g=garden(),today=dayKey(Date.now()),tm=g.items.filter(x=>x.ok&&dayKey(x.t)===today).reduce((n,x)=>n+x.m,0);
 if(window.DSE_SPOTIFY)DSE_SPOTIFY.panel();
 const st=$('fp-start');st.textContent=F.phase==='idle'?'Start focus':'Klaar · geldt vanaf je volgende sessie';
 $('fp-today').textContent=tm?'Vandaag al '+fmtH(tm)+' gestudeerd.':'Vandaag nog niet gestudeerd.'}
function openPanel(){const P=$('fpanel'),b=$('fbtn').getBoundingClientRect();const R=rec();if(R.learned&&F.cfg.recPart!==R.part[0]+dayKey(Date.now())){F.cfg.m=R.m;F.cfg.brkSel=null;F.cfg.recPart=R.part[0]+dayKey(Date.now());save()}P.hidden=false;panel();
 if(innerWidth>600){P.style.top=(b.bottom+10)+'px';P.style.right=Math.max(12,innerWidth-b.right-12)+'px'}else{P.style.top='';P.style.right=''}}
function closePanel(){$('fpanel').hidden=true}

/* ---------- het bos ---------- */
function forestSVG(items,dark){
 const W=1200,H=520,hz=250;const ord=items.slice().sort((a,b)=>a.t-b.t);
 // plekken: van voor-midden naar achter en opzij, zodat het bos naar buiten groeit
 const R=rng('bos'),slots=[];for(let row=0;row<8;row++){const y=hz+28+row*31,sc=.4+row*.12,n=5+row,gap=W/(n+1),sh=row%2?gap/2:0;for(let i=0;i<n;i++){const x=gap*(i+1)-sh+(R()-.5)*gap*.7;slots.push({x,y:y+(R()-.5)*14,sc,score:Math.abs(x-W/2)/W*.9+Math.abs(row-5)*.05+R()*.55})}}
 slots.sort((a,b)=>a.score-b.score);
 const placed=ord.map((it,i)=>Object.assign({it},slots[i%slots.length])).sort((a,b)=>a.y-b.y);
 const sky=dark?['#0e1f2a','#1d3b3a']:['#bfe3f0','#eef6e6'],hills=dark?['#173a2c','#1f4a35','#285b3f']:['#9fd0a3','#7fbf86','#63ab6c'],ground=dark?['#2b6a3f','#1f5232']:['#79c27d','#4f9e58'];
 let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Je bos met ${items.length} planten en bomen" preserveAspectRatio="xMidYMax slice"><defs>
<linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
<linearGradient id="fgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ground[0]}"/><stop offset="1" stop-color="${ground[1]}"/></linearGradient>
<radialGradient id="fsun"><stop offset="0" stop-color="${dark?'#f4f1dc':'#fff6c9'}"/><stop offset="1" stop-color="${dark?'#f4f1dc':'#ffe48a'}" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#fsky)"/><circle cx="${W*.82}" cy="80" r="90" fill="url(#fsun)" opacity=".7"/><circle cx="${W*.82}" cy="80" r="${dark?22:30}" fill="${dark?'#f1eed8':'#fff1a8'}"/>`;
 if(dark)for(let i=0;i<40;i++)s+=`<circle cx="${f1(R()*W)}" cy="${f1(R()*hz*.8)}" r="${f1(.6+R()*1.2)}" fill="#fff" opacity="${f1(.3+R()*.6)}"/>`;
 else for(let i=0;i<4;i++){const x=R()*W,y=40+R()*90;s+=`<g opacity=".8" fill="#fff"><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="46" ry="14"/><ellipse cx="${f1(x+26)}" cy="${f1(y-8)}" rx="30" ry="13"/></g>`}
 hills.forEach((c,i)=>{let d=`M0 ${hz+20+i*22}`;for(let x=0;x<=W;x+=100)d+=` Q${x+50} ${f1(hz-30+i*22+R()*40)} ${x+100} ${f1(hz+10+i*22+R()*20)}`;s+=`<path d="${d} V${H} H0Z" fill="${c}"/>`});
 s+=`<path d="M0 ${hz+40} Q${W/2} ${hz+10} ${W} ${hz+40} V${H} H0Z" fill="url(#fgr)"/>`;
 for(let i=0;i<70;i++){const x=R()*W,y=hz+60+R()*(H-hz-60),h=4+R()*6;s+=`<path d="M${f1(x)} ${f1(y)}l2 ${f1(-h)}l2 ${f1(h)}" stroke="${dark?'#3f8a55':'#3c8f4a'}" stroke-width="1.4" fill="none" opacity=".7"/>`}
 const sz={kiem:.45,bloem:.55,jong:.8,boom:1,eik:1.25};
 placed.forEach(({it,x,y,sc})=>{const P=plant(it.tier,1,!it.ok,it.id),k=sc*(sz[it.tier]||1)*0.85;
  s+=`<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(k*100)/100}) translate(-100 -176)"><title>${it.ok?TIERS.find(t=>t.id===it.tier).name+(P.sp&&SPNAME[P.sp]?' ('+SPNAME[P.sp]+')':''):'Uitgestorven'} · ${fmtH(it.m)} · ${new Date(it.t).toLocaleDateString('nl-BE',{day:'numeric',month:'short'})}</title><defs>${P.defs}</defs><ellipse cx="100" cy="178" rx="28" ry="5" fill="#000" opacity=".2"/>${P.svg}</g>`});
 return s+'</svg>'}
function renderGarden(w){w.innerHTML='';const g=garden(),ok=g.items.filter(x=>x.ok),all=g.items.slice().sort((a,b)=>b.t-a.t);
 const today=dayKey(Date.now()),wk=Date.now()-7*864e5;
 const days=new Set(ok.map(x=>dayKey(x.t)));let streak=0;for(let d=new Date(),i=0;i<3650;i++,d.setDate(d.getDate()-1)){if(days.has(dayKey(d)))streak++;else if(dayKey(d)!==today)break}
 const tiles=el('div','gstats');[['Totaal gestudeerd',fmtH(ok.reduce((n,x)=>n+x.m,0))],['Vandaag',fmtH(ok.filter(x=>dayKey(x.t)===today).reduce((n,x)=>n+x.m,0))],['Laatste 7 dagen',fmtH(ok.filter(x=>x.t>=wk).reduce((n,x)=>n+x.m,0))],['Bomen en planten',String(ok.length)],['Dagen op rij',String(streak)]]
  .forEach(([l,v],i)=>{const t=el('div','gtile'+(i===0?' main':''));t.append(el('b',null,v),el('span',null,l));tiles.appendChild(t)});w.appendChild(tiles);
 const sc=el('div','forest');sc.innerHTML=forestSVG(all,document.documentElement.dataset.theme!=='light');
 if(!all.length){const e=el('div','fempty');e.append(el('b',null,'Je bos is nog leeg'),el('span',null,'Start een focus-sessie. Na 15 minuten groeit er een bloem, na een uur een boom, na 2 uur een grote eik.'));sc.appendChild(e)}
 w.appendChild(sc);
 const act=el('div','acts');const sb=el('button','btn pri','Start een focus-sessie');sb.type='button';sb.onclick=()=>{scrollTo({top:0,behavior:'smooth'});openPanel()};act.appendChild(sb);w.appendChild(act);
 rhythm(w);
 if(all.length){const h=el('h3','grh','Recente sessies');w.appendChild(h);const ul=el('div','glist');all.slice(0,12).forEach(x=>{const r=el('div','gitem'+(x.ok?'':' dead')),ic=el('div','gic');ic.innerHTML=treeSVG(x.tier,1,!x.ok,x.id);
  const tx=el('div');tx.append(el('b',null,x.ok?TIERS.find(t=>t.id===x.tier).name:'Uitgestorven'),el('span',null,fmtH(x.m)+' · '+new Date(x.t).toLocaleDateString('nl-BE',{weekday:'short',day:'numeric',month:'short'})+' '+new Date(x.t).toLocaleTimeString('nl-BE',{hour:'2-digit',minute:'2-digit'})));r.append(ic,tx);ul.appendChild(r)});w.appendChild(ul)}}

function rhythm(w){const h=el('h3','grh','Jouw ritme');w.appendChild(h);
 if(!learned()){const left=Math.max(0,LEARN_MIN-manual().reduce((a,x)=>a+x.m,0));w.appendChild(el('p','tnote','Start en stop je focus-sessies zelf. Na 10 u (nog '+fmtH(left)+') zie je hier per moment van de dag welke focusduur en pauze het best werken voor jou.'));return}
 const g=el('div','gstats rhy');PARTS.forEach(P=>{const r=rec(P[2]),t=el('div','gtile'+(partOf(new Date().getHours())===P?' now':''));t.append(el('span',null,P[0][0].toUpperCase()+P[0].slice(1)+' ('+P[2]+'u–'+P[3]+'u)'),el('b',null,durLab(r.m)+' focus'),el('span',null,(r.b?r.b+' min':'geen')+' pauze'+(r.own?'':' · nog te weinig data')));g.appendChild(t)});w.appendChild(g)}

/* ---------- slepen ---------- */
function drag(){const w=$('fwid');let sx,sy,ox,oy,moved=false,on=false;
 w.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=w.getBoundingClientRect();on=true;moved=false;sx=e.clientX;sy=e.clientY;ox=r.left;oy=r.top;w.setPointerCapture(e.pointerId)});
 w.addEventListener('pointermove',e=>{if(!on)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(fwMode==='dock'||(!moved&&Math.hypot(dx,dy)<5))return;moved=true;fwDrag=true;w.classList.add('drag');
  const r=w.getBoundingClientRect(),x=Math.min(Math.max(8,ox+dx),innerWidth-r.width-8),y=Math.min(Math.max(8,oy+dy),innerHeight-r.height-8);
  w.style.left=x+'px';w.style.top=y+'px';w.style.right='auto';w.style.bottom='auto'});
 w.addEventListener('pointerup',e=>{if(!on)return;on=false;fwDrag=false;w.classList.remove('drag');
  if(moved){const r=w.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;const h=cx<innerWidth/2?'l':'r',v=cy<innerHeight/2?'t':'b';let x=h==='l'?r.left:innerWidth-r.right,y=v==='t'?r.top:innerHeight-r.bottom;if(x<50)x=M;if(y<50)y=M;F.cfg.pos=snapNext(r,w)||{h,v,x:Math.round(x),y:Math.round(y)};save();w.classList.add('snap');place();setTimeout(()=>w.classList.remove('snap'),260)}
  else if(F.cfg.small&&e.target.closest('.fw-art')){F.cfg.small=false;save();draw()}});
 addEventListener('resize',place);addEventListener('scroll',place,{passive:true});addEventListener('dse-sp',place);addEventListener('hashchange',()=>setTimeout(place,0));w.addEventListener('pointercancel',()=>{on=false;fwDrag=false;w.classList.remove('drag');place()})}

/* ---------- koppelen ---------- */
function wire(){
 $('fbtn').onclick=e=>{e.stopPropagation();$('fpanel').hidden?openPanel():closePanel()};
 $('fp-close').onclick=closePanel;$('fp-start').onclick=()=>{if(F.phase==='idle')start();else closePanel()};
 $('fp-range').oninput=()=>{F.cfg.m=+$('fp-range').value;F.cfg.brkSel=null;save();panel()};
 $('fp-snd').onchange=()=>{F.cfg.sound=$('fp-snd').checked;save()};
 $('fp-garden').onclick=closePanel;
 $('fw-pause').onclick=pause;$('fw-stop').onclick=()=>{if(F.phase==='break'){setBreak((Date.now()-(F.endAt-F.brkM*60000))/60000);F.phase='done';F.after='brk';save();draw()}else stop()};
 $('fw-size').onclick=()=>{F.cfg.small=!F.cfg.small;save();draw()};
 $('fw-again').onclick=()=>{F.phase='idle';F.after=null;save();draw();openPanel()};
 $('fw-close').onclick=()=>{F.phase='idle';F.after=null;save();draw()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('fpanel').hidden)closePanel()});
 document.addEventListener('pointerdown',e=>{const P=$('fpanel');if(!P.hidden&&!P.contains(e.target)&&!$('fbtn').contains(e.target))closePanel()});
 ['keydown','pointerdown','pointermove','wheel','touchstart','input'].forEach(t=>addEventListener(t,act,{passive:true,capture:true}));
 drag();addEventListener('hashchange',closePanel);
 setInterval(()=>{idleCheck();if(F.phase==='focus'&&!open()&&!F.paused&&Date.now()>=F.endAt)finish();else if(F.phase==='break'&&!F.paused&&Date.now()>=F.endAt)finish();else if(F.phase==='focus'||F.phase==='break')draw()},500);
 // bij het openen: was je weg? dan telt alles na je laatste actie niet mee
 if(F.phase==='focus'&&!F.paused&&Date.now()-F.lastAct>IDLE){idleCheck()}
 if(F.phase==='focus'&&!open()&&!F.paused&&Date.now()>=F.endAt){addTree(F.m,true,{p:F.m,h:new Date(F.start).getHours()});F.phase='done';save()}
 if(F.phase==='break'&&Date.now()>=F.endAt){F.phase='done';save()}
 draw()}
window.DSE_FOCUS={halt,items:()=>garden().items,treeSVG,renderGarden,TIERS,forestSVG,openPanel,auto,rec,total:()=>garden().items.filter(x=>x.ok).reduce((n,x)=>n+x.m,0)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
}
