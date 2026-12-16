/* Zwevende widgets: de plant-timer en de Spotify-speler.
   Eén systeem voor allebei, zodat ze er hetzelfde uitzien en hetzelfde werken.

   - Bovenaan de pagina staan ze naast elkaar in de kopbalk (rechtsonder).
   - Scroll je naar beneden, dan komen ze los en glijden ze naar hun eigen plek.
     Standaard is dat rechtsboven naast elkaar; versleep ze en ze onthouden waar.
   - Loslaten dicht bij een rand: klikt tegen de rand. Dicht bij de andere widget:
     klikt er netjes naast of boven/onder, op 12 px. Ze overlappen nooit.
   - Instelling "Altijd in de kopbalk": dan komen ze nooit los.
   - Plaatsen zijn per toestel (een gsm en een groot scherm zijn anders). */
(()=>{
const $=id=>document.getElementById(id);
const KEY='dse-dock',PIN='dse-pin-head',M=16,TOPM=12,GAP=12,EDGE=44,NEAR=64,MINW=760;
const W=[];let mode='',dragEl=null,raf=0;
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
const store=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
const pinned=()=>{try{return localStorage.getItem(PIN)==='1'}catch(e){return false}};
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5"/></svg>';
const ord=e=>+(e.dataset.order||0);
const wrap=()=>document.querySelector('header.top .wrap');
function hdock(){let d=$('hdock');if(!d){d=document.createElement('div');d.id='hdock';d.className='hdock';wrap().appendChild(d)}return d}
const vis=()=>W.filter(e=>!e.hidden&&getComputedStyle(e).display!=='none');
const inSub=()=>{const n=$('modes');return !!n&&n.children.length>0&&n.getClientRects().length>0};
const hit=(a,b,p)=>a.left<b.right+p&&a.right>b.left-p&&a.top<b.bottom+p&&a.bottom>b.top-p;
const R=(l,t,w,h)=>({left:l,top:t,right:l+w,bottom:t+h,width:w,height:h});

/* In de kopbalk zijn ze altijd klein (200 × 56) en staan ze rechtsonder.
   In een vak: op de hoogte van de tabbladen als dat past, anders net boven de tabbladen (de kopbalk maakt dan plaats).
   Op de startpagina: onderaan de kopbalk, die daarvoor wat hoger wordt. */
const HW=212,HH=56;
const rowW=v=>HW*v.length+GAP*(v.length-1);
function lastTab(){const n=$('modes');return n&&n.lastElementChild?n.lastElementChild.getBoundingClientRect():null}
function variant(v){if(!inSub())return 'home';const t=lastTab(),wr=wrap().getBoundingClientRect();return t&&wr.right-rowW(v)-14>t.right?'tabs':'above'}
function room(v){const w=wrap(),n=$('modes');if(!w)return;const on=innerWidth>=MINW&&v.length,k=on?variant(v):'';
 const pad=k==='home'?(HH+24)+'px':'';if(w.style.paddingBottom!==pad)w.style.paddingBottom=pad;
 if(!n)return;if(k!=='above'){if(n.style.marginTop)n.style.marginTop='';return}
 const cur=parseFloat(n.style.marginTop)||0,tr=document.querySelector('header.top .tr').getBoundingClientRect(),top=n.getBoundingClientRect().top-cur;
 const need=Math.max(0,Math.ceil(HH+24-(top-tr.bottom)));if(cur!==need)n.style.marginTop=need?need+'px':''}
function dockBox(v){if(innerWidth<MINW||!v.length)return null;const wr=wrap().getBoundingClientRect(),k=variant(v);
 const b=k==='above'?wr.bottom-$('modes').getBoundingClientRect().top+12:k==='tabs'?Math.max(8,(wr.bottom-lastTab().bottom)+(lastTab().height-HH)/2):12;
 const w=rowW(v),box=R(wr.right-w,wr.bottom-b-HH,w,HH);box.b=b;
 const obs=document.querySelectorAll('header.top .brand span,header.top #crumb,header.top .stat>span,header.top .tr>*,#modes>*');
 for(const o of obs){if(o.closest('#hdock'))continue;const r=o.getBoundingClientRect();if(r.width&&hit(box,r,6))return null}
 return box}

function flip(e,from){if(!from||!from.width)return;const to=e.getBoundingClientRect(),dx=from.left-to.left,dy=from.top-to.top;if(Math.abs(dx)+Math.abs(dy)<2)return;
 e.style.transition='none';e.style.transform=`translate(${dx}px,${dy}px)`;e.offsetWidth;e.style.transition='transform .42s cubic-bezier(.22,.9,.25,1)';e.style.transform='';
 clearTimeout(e._ft);e._ft=setTimeout(()=>{e.style.transition='';e.style.transform=''},460)}

/* zwevende plekken: de laatst versleepte houdt zijn plek, de andere schuift er netjes naast */
function topBar(){const tr=document.querySelector('header.top .tr');if(!tr)return null;const r=tr.getBoundingClientRect();return r.bottom>0?r:null}
function fromPos(p,w,h){return R(p.h==='l'?p.x:innerWidth-p.x-w,p.v==='t'?p.y:innerHeight-p.y-h,w,h)}
function fit(r){const l=Math.max(8,Math.min(r.left,innerWidth-r.width-8)),t=Math.max(8,Math.min(r.top,innerHeight-r.height-8));return R(l,t,r.width,r.height)}
function beside(r,o){/* plekken naast o, in volgorde van voorkeur */
 const left=R(o.left-GAP-r.width,o.top,r.width,r.height),right=R(o.right+GAP,o.top,r.width,r.height),
  below=R(o.right-r.width,o.bottom+GAP,r.width,r.height),above=R(o.right-r.width,o.top-GAP-r.height,r.width,r.height);
 const lowHalf=o.top+o.height/2>innerHeight/2;
 return o.left+o.width/2>innerWidth/2?[left,lowHalf?above:below,right,lowHalf?below:above]:[right,lowHalf?above:below,left,lowHalf?below:above]}
const onScreen=r=>r.left>=8&&r.top>=8&&r.right<=innerWidth-8&&r.bottom<=innerHeight-8;
/* vastgeklikt naast de andere: blijft ernaast als een van de twee groter/kleiner wordt; versleep je er een, dan is de band weg */
function relOk(p,P,v){const r=p&&p.rel;if(!r)return false;const o=P[r.to];return v.some(e=>e.id===r.to)&&(!o||(o.t||0)<=r.t)}
function relRect(r,o,w,h){if(r.side==='l'||r.side==='r'){const t=r.al==='b'?o.bottom-h:r.al==='c'?o.top+(o.height-h)/2:o.top;return R(r.side==='r'?o.right+GAP:o.left-GAP-w,t,w,h)}
 const l=r.al==='r'?o.right-w:o.left;return R(l,r.side==='b'?o.bottom+GAP:o.top-GAP-h,w,h)}
function placeFloats(v){const P=load(),tb=topBar(),done=[],at={};
 const list=v.slice().sort((a,b)=>{const ra=relOk(P[a.id],P,v),rb=relOk(P[b.id],P,v);if(ra!==rb)return ra?1:-1;const pa=P[a.id],pb=P[b.id];if(pa&&pb)return (pb.t||0)-(pa.t||0);if(pa)return -1;if(pb)return 1;return ord(b)-ord(a)});
 for(const e of list){const w=e.offsetWidth,h=e.offsetHeight,p=P[e.id]||(innerWidth<MINW?{h:'r',v:'b',x:M,y:M}:{h:'r',v:'t',x:M,y:TOPM});let r=fit(fromPos(p,w,h));
  if(relOk(p,P,v)&&at[p.rel.to])r=fit(relRect(p.rel,at[p.rel.to],w,h));
  if(tb&&hit(r,tb,8))r=fit(R(r.left,tb.bottom+10,w,h));
  const clash=()=>done.find(d=>hit(r,d,GAP-1));let c=clash(),guard=0;
  while(c&&guard++<4){const opts=beside(r,c).filter(o=>onScreen(o)&&!done.some(d=>hit(o,d,GAP-1))&&!(tb&&hit(o,tb,8)));if(!opts.length)break;r=opts[0];c=clash()}
  e.style.left=Math.round(r.left)+'px';e.style.top=Math.round(r.top)+'px';done.push(r);at[e.id]=r}
 document.body.classList.toggle('dw-pad',done.some(r=>r.bottom>innerHeight-150))}

function update(){if(dragEl)return;const v=vis();room(v);
 const box=dockBox(v),want=box&&(pinned()||box.top>=TOPM)?'dock':'float',changed=mode&&want!==mode;
 const before=changed?new Map(v.map(e=>[e,e.getBoundingClientRect()])):null;mode=want;
 if(want==='dock'){const d=hdock();d.style.bottom=box.b+'px';const s=W.slice().sort((a,b)=>ord(a)-ord(b));
  if(s.some((e,i)=>d.children[i]!==e))s.forEach(e=>d.appendChild(e));
  W.forEach(e=>{e.classList.add('in-head');e.style.left=e.style.top=''});document.body.classList.remove('dw-pad')}
 else{W.forEach(e=>{if(e.parentNode!==document.body)document.body.appendChild(e);e.classList.remove('in-head')});placeFloats(v)}
 if(before)v.forEach(e=>flip(e,before.get(e)))}
function soon(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;update()})}

/* loslaten: tegen de rand of netjes naast de andere widget */
function drop(e){const r0=e.getBoundingClientRect(),w=r0.width,h=r0.height;let r=fit(R(r0.left,r0.top,w,h));
 const other=vis().find(o=>o!==e);let snapped=false,rel=null;
 if(other){const o=other.getBoundingClientRect();if(hit(r,o,NEAR)){
  const dx=(r.left+w/2)-(o.left+o.width/2),dy=(r.top+h/2)-(o.top+o.height/2);
  if(Math.abs(dx)/(w+o.width)>=Math.abs(dy)/(h+o.height)){
   const t=Math.abs(h-o.height)<2?o.top:(o.top+o.height/2>innerHeight/2?o.bottom-h:o.top);
   r=R(dx>0?o.right+GAP:o.left-GAP-w,t,w,h);if(!onScreen(r))r=R(dx>0?o.left-GAP-w:o.right+GAP,t,w,h)}
  else{const l=o.left+o.width/2>innerWidth/2?o.right-w:o.left;r=R(l,dy>0?o.bottom+GAP:o.top-GAP-h,w,h);if(!onScreen(r))r=R(l,dy>0?o.top-GAP-h:o.bottom+GAP,w,h)}
  r=fit(r);snapped=true;
  const side=Math.abs(r.top-o.top)<1&&Math.abs(r.left-(o.right+GAP))<1?'r':Math.abs(r.left-(o.left-GAP-w))<1&&r.top<o.bottom&&r.bottom>o.top?'l':r.top>=o.bottom?'b':'t';
  rel={to:other.id,side,al:side==='l'||side==='r'?(Math.abs(h-o.height)<2?'t':Math.abs(r.bottom-o.bottom)<1?'b':'t'):(Math.abs(r.right-o.right)<1?'r':'l'),t:Date.now()}}}
 if(!snapped){let l=r.left,t=r.top;if(l<EDGE)l=M;if(innerWidth-(l+w)<EDGE)l=innerWidth-M-w;if(t<EDGE)t=TOPM;if(innerHeight-(t+h)<EDGE)t=innerHeight-M-h;r=R(l,t,w,h)}
 const H=r.left+w/2<innerWidth/2?'l':'r',V=r.top+h/2<innerHeight/2?'t':'b',P=load();
 P[e.id]={h:H,v:V,x:Math.round(H==='l'?r.left:innerWidth-r.right),y:Math.round(V==='t'?r.top:innerHeight-r.bottom),t:Date.now()};if(rel)P[e.id].rel=rel;store(P);
 e.classList.add('settle');update();clearTimeout(e._st);e._st=setTimeout(()=>e.classList.remove('settle'),260)}

function drag(e){let s=null;
 const move=ev=>{if(!s||ev.pointerId!==s.id)return;const dx=ev.clientX-s.x,dy=ev.clientY-s.y;
  if(!s.moved){if(Math.hypot(dx,dy)<6)return;s.moved=true;dragEl=e;e.classList.add('dragging')}
  ev.preventDefault();const w=e.offsetWidth,h=e.offsetHeight;e.style.left=Math.round(Math.max(8,Math.min(s.l+dx,innerWidth-w-8)))+'px';e.style.top=Math.round(Math.max(8,Math.min(s.t+dy,innerHeight-h-8)))+'px'};
 const end=ev=>{if(!s||ev.pointerId!==s.id)return;const moved=s.moved;s=null;removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);
  if(!moved)return;e.classList.remove('dragging');dragEl=null;e._nc=true;setTimeout(()=>{e._nc=false},60);drop(e)};
 e.addEventListener('pointerdown',ev=>{if(mode!=='float'||ev.button>0||ev.target.closest('button,a,input,select'))return;const r=e.getBoundingClientRect();
  s={x:ev.clientX,y:ev.clientY,l:r.left,t:r.top,id:ev.pointerId,moved:false};addEventListener('pointermove',move);addEventListener('pointerup',end);addEventListener('pointercancel',end)});
 /* na slepen geen per-ongeluk-klik (bv. op de hoes) */
 e.addEventListener('click',ev=>{if(e._nc){ev.stopPropagation();ev.preventDefault()}},true)}
function register(e){if(W.includes(e))return;W.push(e);drag(e);soon()}
function pinUI(){const c=$('s-pin');if(!c||c.dataset.on)return;c.dataset.on=1;c.checked=pinned();
 c.onchange=()=>{try{localStorage.setItem(PIN,c.checked?'1':'0')}catch(_){}update()}}
addEventListener('scroll',soon,{passive:true});addEventListener('resize',soon);addEventListener('hashchange',()=>setTimeout(update,30));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pinUI);else pinUI();
window.DSE_DOCK={register,update:soon,now:update,icon:ICON,pinned};
})();
