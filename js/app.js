/* Den's study environment: één app voor alle vakken. De vakken zelf staan in /subjects. */
{
const SUBJ=window.DSE_SUBJECTS||[];
const $=id=>document.getElementById(id);
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const btn=(c,t,f)=>{const b=el('button','btn '+c,t);b.onclick=e=>{e.stopPropagation();f()};return b};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33+s.charCodeAt(i))>>>0;return h.toString(36)};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MODES={termen:'Termen',leren:'Leren',kaart:'Herhalen',quiz:'Quiz',subnet:'Subnet-trainer'};

/* opslag per vak, in deze browser */
const keyOf=id=>'dse:'+id;
function loadState(id){
 const d={box:{},sel:[],quiz:[0,0],sub:[0,0],les:null,chap:{},seen:{},tles:null,tmc:{}};
 try{const r=JSON.parse(localStorage.getItem(keyOf(id))||'null');if(r){const o=Object.assign(d,r);o.tmc=o.tmc||{};return o}
  if(id==='netwerken'){const o=JSON.parse(localStorage.getItem('netstudy-v2')||'null');if(o)return Object.assign(d,o)}}catch(e){}
 return d}
const unitsOf=s=>{const ks=Object.keys(s.lessons||{});Object.keys(s.terms||{}).forEach(k=>{if(!ks.includes(k))ks.push(k)});return ks};
const unitName=(s,k)=>(s.lessons&&s.lessons[k]&&s.lessons[k][0])||(s.units&&s.units[k])||k;
function buildCards(s){const ALL=[],TALL=[];
 unitsOf(s).forEach(k=>{((s.lessons||{})[k]||[null,[]])[1].forEach((ch,ci)=>ch[2].forEach(c=>ALL.push({id:k+':'+hash(c[0]),k,ci,q:c[0],a:c[1]})));
  ((s.terms||{})[k]||[]).forEach((sec,si)=>sec[1].forEach(t=>TALL.push({id:'T:'+k+':'+hash(t[0]),k,si,q:t[0],a:t[1]})))});
 return {ALL,TALL}}

/* huidige vak */
let sub=null,KEYS=[],ALL=[],TALL=[],S=null,mode='',tprac=false,thide=false,trev={};
const SY=window.DSE_SYNC;
const save=()=>{S._t=Date.now();try{localStorage.setItem(keyOf(sub.id),JSON.stringify(S))}catch(e){}if(SY)SY.changed(sub.id)};
const bx=id=>S.box[id]||0;
const isSeen=c=>!!S.seen[c.k+':'+c.ci];
const pool=()=>ALL.filter(c=>isSeen(c)&&(!S.sel.length||S.sel.includes(c.k)));
const lessonKeys=()=>KEYS.filter(k=>sub.lessons&&sub.lessons[k]);
const termKeys=()=>KEYS.filter(k=>sub.terms&&sub.terms[k]);
const chapters=k=>sub.lessons[k][1];
const chCards=(k,ci)=>ALL.filter(c=>c.k===k&&c.ci===ci);

/* router: # = start, #netwerken = vak */
function route(){const id=location.hash.slice(1);const s=SUBJ.find(x=>x.id===id);if(s)openSubject(s);else home()}
window.addEventListener('hashchange',route);

/* kleuren: de site is groen (tint 179), elk vak krijgt een eigen tint met dezelfde diepte.
   In een vakbestand kun je hue: 250 zetten; zonder hue kiest de site er zelf een. */
const SITE_HUE=179,PAL=[250,310,35,95,210,345,140,280];
function hexHue(h){const f=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)};const r=f(parseInt(h.slice(1,3),16)),g=f(parseInt(h.slice(3,5),16)),b=f(parseInt(h.slice(5,7),16));
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),q=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return Math.round((Math.atan2(.0259040371*l+.7827717662*m-.808675766*q,1.9779984951*l-2.428592205*m+.4505937099*q)*180/Math.PI+360)%360)}
const hueOf=s=>s.hue!=null?s.hue:(s.color&&/^#[0-9a-f]{6}$/i.test(s.color)?hexHue(s.color):PAL[SUBJ.indexOf(s)%PAL.length]);
function setHue(h){document.documentElement.style.setProperty('--h',h);requestAnimationFrame(()=>{const t=$('tcolor');if(t)t.content=getComputedStyle(document.querySelector('.top')).backgroundColor})}
/* donker (standaard) of licht */
function theme(t){const r=document.documentElement;if(t){r.dataset.theme=t;try{localStorage.setItem('dse-theme',t)}catch(e){}}
 const dark=r.dataset.theme!=='light';$('ic-sun').hidden=!dark;$('ic-moon').hidden=dark;$('theme').setAttribute('aria-label',dark?'Lichte modus':'Donkere modus');$('theme').title=dark?'Lichte modus':'Donkere modus'}
$('theme').onclick=()=>theme(document.documentElement.dataset.theme==='light'?'dark':'light');theme();
function home(){
 sub=null;setHue(SITE_HUE);document.title="Den's study environment";
 $('crumb').hidden=true;$('modes').innerHTML='';$('stat').textContent='';
 ['chips','stage'].forEach(i=>$(i).hidden=true);$('home').hidden=false;
 const w=$('subjects');w.innerHTML='';
 if(!SUBJ.length){w.appendChild(el('p','homenote','Nog geen vakken. Voeg een bestand toe in de map subjects (zie README).'));return}
 SUBJ.forEach(s=>{const st=loadState(s.id),{ALL:a,TALL:t}=buildCards(s);const n=[...a,...t].filter(c=>(st.box[c.id]||0)>=2).length,tot=a.length+t.length;
  const b=el('button','subj');b.style.setProperty('--h',hueOf(s));
  b.append(el('h2',null,s.name));if(s.full)b.appendChild(el('span','num',s.full));
  const parts=[];if(t.length)parts.push(t.length+' termen');if(a.length)parts.push(a.length+' kaarten');{const u=unitsOf(s).length;parts.push(u+(u===1?' deel':' delen'))};
  b.appendChild(el('span','num',parts.join(' · ')));
  const r=el('div','row');r.append(el('span',null,'Gekend'),el('span','num',n+'/'+tot));const bar=el('div','bar'),x=el('span');x.style.width=(tot?100*n/tot:0)+'%';bar.appendChild(x);r.appendChild(bar);b.appendChild(r);
  b.onclick=()=>{location.hash=s.id};w.appendChild(b)});
}
function openSubject(s){
 sub=s;({ALL,TALL}=buildCards(s));KEYS=unitsOf(s);S=loadState(s.id);setHue(hueOf(s));document.title=s.name+" · Den's study environment";
 if(!S.les||!lessonKeys().includes(S.les))S.les=lessonKeys()[0]||null;
 if(!S.tles||!termKeys().includes(S.tles))S.tles=termKeys()[0]||null;
 ALL.forEach(c=>{if(bx(c.id)>0)S.seen[c.k+':'+c.ci]=1});
 $('home').hidden=true;$('crumb').hidden=false;$('subjname').textContent=s.name;$('stage').hidden=false;
 const ms=[];if(TALL.length)ms.push('termen');if(ALL.length)ms.push('leren','kaart','quiz');(s.tools||[]).forEach(t=>{if(MODES[t])ms.push(t)});
 const nav=$('modes');nav.innerHTML='';ms.forEach(m=>{const b=el('button',null,MODES[m]);b.setAttribute('role','tab');b.dataset.m=m;b.onclick=()=>setMode(m);nav.appendChild(b)});
 stat();setMode(ms[0]);
}

/* kop, chips, zijpaneel */
function stat(){const w=$('stat');w.innerHTML='';const n=ALL.filter(c=>bx(c.id)>=2).length,t=TALL.filter(c=>bx(c.id)>=2).length;
 if(TALL.length)w.append(el('b',null,t+'/'+TALL.length),' termen');if(TALL.length&&ALL.length)w.append(' · ');if(ALL.length)w.append(el('b',null,n+'/'+ALL.length),' kaarten');w.append(' gekend')}
function chips(){
 const w=$('chips');w.innerHTML='';w.hidden=mode==='subnet';
 const single=(keys,cur,set)=>keys.forEach(k=>{const b=el('button','chip',unitName(sub,k));b.setAttribute('aria-pressed',String(cur===k));b.onclick=()=>{set(k);save();chips()};w.appendChild(b)});
 if(mode==='termen'){single(termKeys(),S.tles,k=>{S.tles=k;tprac=false;showTerms()});return}
 if(mode==='leren'){single(lessonKeys(),S.les,k=>{S.les=k;openChap(S.chap[k]||0,'lees')});return}
 const all=el('button','chip','Alles');all.setAttribute('aria-pressed',String(!S.sel.length));all.onclick=()=>{S.sel=[];save();chips();restart()};w.appendChild(all);
 lessonKeys().forEach(k=>{const b=el('button','chip',unitName(sub,k));b.setAttribute('aria-pressed',String(S.sel.includes(k)));b.onclick=()=>{S.sel=S.sel.includes(k)?S.sel.filter(x=>x!==k):S.sel.concat(k);save();chips();restart()};w.appendChild(b)});
}
function barRow(label,n,tot){const r=el('div','row');r.append(el('span',null,label),el('span','num',n+'/'+tot));const b=el('div','bar'),x=el('span');x.style.width=(tot?100*n/tot:0)+'%';b.appendChild(x);r.appendChild(b);return r}
function side(){
 const s=$('side');s.innerHTML='';s.hidden=mode==='subnet';
 if(mode==='termen'){const k=S.tles,tl=TALL.filter(c=>c.k===k);
  s.appendChild(el('h2',null,'Termen: '+unitName(sub,k).split(' · ')[0]));s.appendChild(el('p',null,'Een term telt als gekend als je hem juist typt. Kiezen uit 4 is de eerste stap.'));
  s.appendChild(barRow('Gekozen (stap 1)',tl.filter(c=>S.tmc[c.id]||bx(c.id)>=2).length,tl.length));s.appendChild(barRow('Getypt en gekend',tl.filter(c=>bx(c.id)>=2).length,tl.length));s.appendChild(el('p',null,'Per onderdeel'));
  sub.terms[k].forEach((sec,si)=>{const cs=tl.filter(c=>c.si===si);s.appendChild(barRow(sec[0],cs.filter(c=>bx(c.id)>=2).length,cs.length))});return}
 if(mode==='leren'){const k=S.les;s.appendChild(el('h2',null,unitName(sub,k)));s.appendChild(el('p',null,'Werk de hoofdstukken in volgorde af. Elk hoofdstuk begint met een korte uitleg, dan lees je de kaarten en oefen je ze.'));
  chapters(k).forEach((ch,ci)=>{const cs=chCards(k,ci),n=cs.filter(c=>bx(c.id)>=2).length;
   const b=el('button','ch'+(n===cs.length?' done':''));b.setAttribute('aria-current',String(ci===lc));
   b.append(el('span','n',n===cs.length?'✓':String(ci+1)),el('span',null,ch[0]),el('span','num',n+'/'+cs.length));b.onclick=()=>openChap(ci,'lees');s.appendChild(b)});return}
 s.appendChild(el('h2',null,'Gekend per deel'));s.appendChild(el('p',null,'Hier komen enkel hoofdstukken die je al gelezen hebt. Een kaart telt als gekend na twee keer Gekend.'));
 lessonKeys().forEach(k=>{const cs=ALL.filter(c=>c.k===k);s.appendChild(barRow(unitName(sub,k),cs.filter(c=>bx(c.id)>=2).length,cs.length))});
 const rs=btn('','Voortgang van dit vak wissen',()=>{if(rs.dataset.c){S.box={};S.seen={};S.tmc={};S.quiz=[0,0];S.sub=[0,0];save();stat();side();restart()}else{rs.dataset.c=1;rs.textContent='Zeker? Klik nog eens'}});
 rs.style.cssText='font-size:14px;padding:8px 12px;min-height:40px;margin-top:6px';s.appendChild(rs);
}

/* termen: lijst, zoeken, verbergen */
function hl(txt,q){const e=esc(txt);if(!q)return e;const i=txt.toLowerCase().indexOf(q);if(i<0)return e;return esc(txt.slice(0,i))+'<mark>'+esc(txt.slice(i,i+q.length))+'</mark>'+esc(txt.slice(i+q.length))}
function showTerms(){
 tprac=false;L=null;wdone=null;$('v-terms').hidden=false;$('v-card').hidden=true;side();
 const k=S.tles,q=$('t-search').value.trim().toLowerCase(),w=$('t-list');w.innerHTML='';const tl=TALL.filter(c=>c.k===k);
 $('t-note').textContent=tl.length+' termen in '+unitName(sub,k)+'. '+(thide?'Bedenk de uitleg zelf en tik dan om ze te tonen.':'Lees ze eerst door. Klik dan op Start met leren: per ronde van '+RONDE+' termen kies je eerst de juiste term uit 4, daarna typ je ze zelf.');
 $('t-hide').textContent=thide?'Uitleg tonen':'Uitleg verbergen';$('t-hide').setAttribute('aria-pressed',String(thide));
 let shown=0;
 sub.terms[k].forEach((sec,si)=>{const rows=tl.filter(c=>c.si===si&&(!q||c.q.toLowerCase().includes(q)||c.a.toLowerCase().includes(q)));if(!rows.length)return;
  const d=el('div','tsec');d.appendChild(el('h3',null,sec[0]));
  rows.forEach(c=>{shown++;const r=el('div','trow'),tt=el('div','tt');tt.innerHTML=hl(c.q,q);if(bx(c.id)>=2)tt.appendChild(el('span','k','✓'));
   const hid=thide&&!trev[c.id]&&!q;const td=el('div','td'+(hid?' hid':''));
   if(hid){td.textContent='Tik om de uitleg te tonen';td.tabIndex=0;td.onclick=td.onkeydown=e=>{if(e.type==='keydown'&&e.key!=='Enter')return;trev[c.id]=1;showTerms()}}else td.innerHTML=hl(c.a,q);
   r.append(tt,td);d.appendChild(r)});w.appendChild(d)});
 if(!shown)w.appendChild(el('p','tnote','Geen term gevonden voor deze zoekopdracht.'));
}
$('t-search').oninput=showTerms;
$('t-hide').onclick=()=>{thide=!thide;trev={};showTerms()};

/* typfouten herkennen */
const norm=x=>x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'');
// afstand met verwisselde letters als één fout (Damerau)
const dist=(a,b)=>{const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?0:j}
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]};
function variants(t){const v=new Set([t]);t.split(/\s\/\s|,\s/).forEach(p=>v.add(p.trim()));
 [...v].forEach(p=>{const no=p.replace(/\s*\([^)]*\)/g,'').trim();if(no)v.add(no);(p.match(/\(([^)]*)\)/g)||[]).forEach(m=>{const inner=m.slice(1,-1);if(inner.length>1&&!/^\d+$/.test(inner))v.add(inner)})});
 return [...v].filter(x=>norm(x)).map(x=>({raw:x,n:norm(x),abbr:/^[A-Z0-9][A-Z0-9.\-\/]{1,6}$/.test(x.trim())}))}
const allowed=n=>n.length<4?0:n.length<8?1:n.length<14?2:3;
/* 2 = juist, 1 = juist met een typfout, 0 = fout. Afkortingen (DHCP, ARP) moeten exact,
   en wie een andere bestaande term typt (RARP i.p.v. ARP) krijgt geen typfout-bonus. */
function judge(inp,t,others){const n=norm(inp);if(!n)return {ok:0};const vs=variants(t);
 if(vs.some(v=>v.n===n))return {ok:2};
 const other=(others||[]).find(o=>o.q!==t&&variants(o.q).some(v=>v.n===n));if(other)return {ok:0,other};
 const hit=vs.find(v=>!v.abbr&&dist(n,v.n)<=allowed(v.n));if(hit)return {ok:1};
 // woorden in een andere volgorde of één woord vergeten bij lange termen
 const words=x=>x.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join('');
 if(vs.some(v=>!v.abbr&&v.raw.split(/\s+/).length>1&&words(v.raw)===words(inp)))return {ok:1};
 return {ok:0,near:vs.some(v=>v.abbr&&dist(n,v.n)<=1)}}
function maskDef(d,t){let out=d;new Set([t,...t.split(/\s\/\s/),t.replace(/\s*\([^)]*\)/g,'').trim(),...(t.match(/\(([^)]*)\)/g)||[]).map(m=>m.slice(1,-1))]).forEach(p=>{if(p.length>2)out=out.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),'___')});return out}

/* termen leren, zoals Quizlet Leren: per ronde eerst kiezen uit 4, dan typen */
const RONDE=8;
let L=null; // {round:[], mq:[], wq:[], phase:'kies'|'typ', cur, ans, n, rnr, rtot}
const unitTerms=()=>TALL.filter(c=>c.k===S.tles);
const known=c=>bx(c.id)>=2;
function learnStart(again){tprac='learn';$('v-terms').hidden=true;$('v-card').hidden=false;$('rate').hidden=true;
 const tl=unitTerms();if(again){tl.forEach(c=>{delete S.tmc[c.id];S.box[c.id]=Math.min(bx(c.id),1)});save();stat()}
 const todo=tl.filter(c=>!known(c));
 if(!todo.length){L=null;learnDone(true);return}
 const round=todo.slice(0,RONDE);
 L={round,mq:shuf(round.filter(c=>!S.tmc[c.id])),wq:[],phase:'kies',cur:null,ans:null,
  rnr:Math.floor((tl.length-todo.length)/RONDE)+1,rtot:Math.ceil(tl.length/RONDE)};
 if(!L.mq.length)toWrite();else lnext()}
function toWrite(){L.phase='typ';L.wq=shuf(L.round.filter(c=>!known(c)));if(!L.wq.length){learnDone(false);return}wbegin(L.wq,()=>learnDone(false),'Ronde '+L.rnr+' van '+L.rtot+' · Stap 2 · typen')}
function lnext(){L.cur=L.mq.shift()||null;L.ans=null;if(!L.cur){toWrite();return}
 const same=unitTerms().filter(x=>x.id!==L.cur.id),sec=shuf(same.filter(x=>x.si===L.cur.si));
 let o=sec.slice(0,3);if(o.length<3)o=o.concat(shuf(same.filter(x=>!o.includes(x))).slice(0,3-o.length));
 L.opts=shuf([L.cur,...o]);ldraw()}
function ldraw(){const c=$('card');c.className='card';c.innerHTML='';const x=L.cur;
 const m=el('div','cmeta'),left=el('span');left.append(el('span','step','Ronde '+L.rnr+' van '+L.rtot+' · Stap 1 · kies'),' '+sub.terms[x.k][x.si][0]);
 m.append(left,el('span','num','nog '+(L.mq.length+1)));c.appendChild(m);c.appendChild(lprog());
 c.appendChild(el('div','q def',maskDef(x.a,x.q)));
 const o=el('div','opts');L.opts.forEach((t,i)=>{const b=el('button','opt term');b.append(el('span','k',String(i+1)),t.q);
  if(L.ans){if(t.id===x.id)b.classList.add('right');else if(t.id===L.ans)b.classList.add('wrong')}
  b.onclick=()=>lpick(t.id);o.appendChild(b)});c.appendChild(o);
 const a=el('div','acts');
 if(L.ans&&L.ans!==x.id){const fb=el('div','fb no');fb.append(el('b',null,'Niet juist. '),'Het juiste antwoord is ',el('b',null,x.q),'. Deze komt straks terug.');c.appendChild(fb);a.appendChild(btn('pri','Volgende (Enter)',lnext))}
 else if(!L.ans)a.appendChild(btn('','Weet ik niet',()=>lpick('?')));
 a.appendChild(btn('','Terug naar de lijst',showTerms));c.appendChild(a);
 if(L.ans&&L.ans!==x.id)a.querySelector('.pri').focus({preventScroll:true})}
function lpick(id){if(!L||!L.cur||L.ans)return;L.ans=id;const x=L.cur;
 if(id===x.id){S.tmc[x.id]=1;save();ldraw();setTimeout(()=>{if(L&&L.cur===x)lnext()},650)}
 else{L.mq.splice(Math.min(2,L.mq.length),0,x);ldraw()}}
function lprog(){const p=el('div','prog'),x=el('span');const r=L?L.round:[];
 const pts=r.reduce((n,c)=>n+(S.tmc[c.id]?1:0)+(known(c)?1:0),0);x.style.width=(r.length?50*pts/r.length:0)+'%';p.appendChild(x);return p}
function learnDone(all){const c=$('card');c.className='card';c.innerHTML='';side();const d=el('div','done'),a=el('div','acts');
 const tl=unitTerms(),left=tl.filter(x=>!known(x)).length;
 if(all||!left){d.appendChild(el('div','big','Alle termen gekend'));d.appendChild(el('p',null,'Je kent alle '+tl.length+' termen van '+unitName(sub,S.tles)+'. Je kunt ze nog eens doorlopen of naar het volgende deel gaan.'));
  const ks=termKeys(),i=ks.indexOf(S.tles);if(i<ks.length-1)a.appendChild(btn('pri','Volgende: '+unitName(sub,ks[i+1]).split(' · ')[0],()=>{S.tles=ks[i+1];save();chips();showTerms()}));
  a.appendChild(btn('','Alles opnieuw leren',()=>learnStart(true)))}
 else{d.appendChild(el('div','big','Ronde '+(L?L.rnr:'')+' klaar'));d.appendChild(el('p',null,'Goed bezig. Nog '+left+(left===1?' term':' termen')+' te gaan in dit deel.'));a.appendChild(btn('pri','Volgende ronde (Enter)',()=>learnStart()))}
 a.appendChild(btn('','Terug naar de lijst',showTerms));d.appendChild(a);c.appendChild(d);L=null;tprac='done';a.querySelector('.btn').focus({preventScroll:true})}

/* typen, zoals Quizlet Schrijven (ook als los oefenmiddel) */
let WQ=[],wc=null,wst=null,wn=0,wdone=null,wlabel='';
function wbegin(list,done,label){tprac='write';$('v-terms').hidden=true;$('v-card').hidden=false;$('rate').hidden=true;WQ=list.slice();wn=0;wdone=done;wlabel=label||'Typ de term';wnext()}
function wstart(){wbegin(shuf(unitTerms()).sort((a,b)=>Math.min(bx(a.id),2)-Math.min(bx(b.id),2)),null,'Typ de term')}
function wnext(){wc=WQ.shift()||null;wst=null;if(!wc&&wdone){const f=wdone;wdone=null;f();return}wdraw()}
function wdraw(){const c=$('card');c.className='card';c.innerHTML='';
 if(!wc){const d=el('div','done'),a=el('div','acts');d.appendChild(el('div','big','Alles juist getypt'));d.appendChild(el('p',null,'Je typte alle '+wn+' termen van '+unitName(sub,S.tles)+' juist. Termen die je fout had, kwamen terug tot je ze kende.'));
  a.appendChild(btn('pri','Terug naar de lijst',showTerms));a.appendChild(btn('','Nog eens',wstart));d.appendChild(a);c.appendChild(d);side();return}
 const m=el('div','cmeta'),left=el('span');left.append(el('span','step',wlabel),' '+sub.terms[wc.k][wc.si][0]);m.append(left,el('span','num','nog '+(WQ.length+1)));c.appendChild(m);
 if(L)c.appendChild(lprog());
 c.appendChild(el('div','q def',maskDef(wc.a,wc.q)));
 const wrap=el('div','win'),lab=el('label',null,'Welke term is dit?'),inp=el('input');lab.htmlFor='w-in';inp.id='w-in';inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('autocapitalize','off');inp.setAttribute('autocorrect','off');wrap.append(lab,inp);c.appendChild(wrap);
 const a=el('div','acts');
 if(!wst){a.appendChild(btn('pri','Controleer (Enter)',wcheck));a.appendChild(btn('','Weet ik niet',()=>{inp.value='';wcheck()}))}
 else{inp.value=wst.inp;inp.disabled=true;const fb=el('div','fb '+(wst.ok?'ok':'no'));
  if(wst.ok===2)fb.append(el('b',null,'Juist! '),wc.q);
  else if(wst.ok===1){fb.append(el('b',null,'Bijna, telt als juist. '),'Je typte ',el('span','typed',wst.inp),', de juiste schrijfwijze is ',el('b',null,wc.q),'.')}
  else if(!wst.inp)fb.append(el('b',null,'Het antwoord is: '),el('b',null,wc.q));
  else{fb.append(el('b',null,'Niet juist. '),'Het antwoord is ',el('b',null,wc.q),'.');if(wst.other)fb.append(' Jij typte '+wst.other.q+', dat is een andere term.');else if(wst.near)fb.append(' Bijna, maar bij een afkorting telt elke letter.')}
  c.appendChild(fb);a.appendChild(btn('pri','Volgende (Enter)',wnext));
  if(!wst.ok&&wst.inp)a.appendChild(btn('','Ik had het juist',()=>{WQ=WQ.filter(x=>x!==wc);S.box[wc.id]=Math.max(2,bx(wc.id)+1);wn++;save();stat();side();wnext()}))}
 a.appendChild(btn('','Terug naar de lijst',showTerms));c.appendChild(a);
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();wst?wnext():wcheck()}});
 if(wst){const n=a.querySelector('.pri');n&&n.focus({preventScroll:true})}else inp.focus({preventScroll:true});
}
function wcheck(){if(!wc||wst)return;const v=$('w-in').value.trim(),r=judge(v,wc.q,unitTerms());wst={inp:v,ok:r.ok,other:r.other,near:r.near};
 const b=bx(wc.id);if(r.ok){S.box[wc.id]=Math.max(2,b+1);wn++}else{S.box[wc.id]=0;WQ.splice(Math.min(3,WQ.length),0,wc)}
 save();stat();side();wdraw()}
$('t-write').onclick=wstart;
$('t-learn').onclick=()=>learnStart();

/* leren: per hoofdstuk uitleg, lezen, dan oefenen */
let lc=0,step='lees',li=-1;
function openChap(ci,st){lc=ci;S.chap[S.les]=ci;step=st;li=-1;
 if(st==='oefen'){S.seen[S.les+':'+lc]=1;save();side();Q=chCards(S.les,lc);doneN=0;next()}else{save();side();drawLees()}}
function drawLees(){
 const c=$('card');c.className='card';c.innerHTML='';$('rate').hidden=true;
 const cs=chCards(S.les,lc),chs=chapters(S.les),ch=chs[lc];
 const m=el('div','cmeta'),left=el('span');left.append(el('span','step','Stap 1 · lezen'),' Hoofdstuk '+(lc+1)+' van '+chs.length);
 m.append(left,el('span','num',li<0?'Uitleg':(li+1)+' / '+cs.length));c.appendChild(m);
 if(li<0){c.appendChild(el('div','q',ch[0]));c.appendChild(el('div','a',ch[1]))}else{c.appendChild(el('div','q',cs[li].q));c.appendChild(el('div','a',cs[li].a))}
 const a=el('div','acts'),p=btn('','Vorige',()=>{li--;drawLees()});p.disabled=li<0;a.appendChild(p);
 if(li<cs.length-1){a.appendChild(btn('pri',li<0?'Begin met de kaarten':'Volgende',()=>{li++;drawLees()}));a.appendChild(btn('','Meteen oefenen',()=>openChap(lc,'oefen')))}
 else a.appendChild(btn('pri','Nu oefenen',()=>openChap(lc,'oefen')));
 c.appendChild(a);
}

/* flitskaarten (oefenen en herhalen) */
let Q=[],cur=null,shown=false,doneN=0;
function restart(){if(mode==='termen'){showTerms();return}if(mode==='kaart'){Q=shuf(pool()).sort((a,b)=>bx(a.id)-bx(b.id));doneN=0;next()}else if(mode==='quiz')qnext();else if(mode==='leren')openChap(S.chap[S.les]||0,'lees')}
function next(){cur=Q.shift()||null;shown=false;draw()}
function draw(){
 const c=$('card');c.className='card tap';c.innerHTML='';$('rate').hidden=true;const learn=mode==='leren';
 if(!cur){c.className='card';const d=el('div','done'),a=el('div','acts');
  if(learn){const chs=chapters(S.les),lk=lessonKeys();d.appendChild(el('div','big','Hoofdstuk klaar'));
   d.appendChild(el('p',null,chs[lc][0]+' is gekend.'+(lc<chs.length-1?' Op naar het volgende hoofdstuk.':' Dit was het laatste hoofdstuk van dit deel.')));
   if(lc<chs.length-1)a.appendChild(btn('pri','Volgend hoofdstuk: '+chs[lc+1][0],()=>openChap(lc+1,'lees')));
   else{const i=lk.indexOf(S.les);if(i<lk.length-1)a.appendChild(btn('pri','Volgende: '+unitName(sub,lk[i+1]),()=>{S.les=lk[i+1];save();chips();openChap(S.chap[S.les]||0,'lees')}))}
   a.appendChild(btn('','Nog eens oefenen',()=>openChap(lc,'oefen')))}
  else{d.appendChild(el('div','big',doneN?'Klaar!':'Nog niets om te herhalen'));d.appendChild(el('p',null,doneN?'Alle kaarten doorlopen. Gekende kaarten komen minder snel terug.':'Herhalen gebruikt enkel hoofdstukken die je al gelezen hebt. Lees eerst een hoofdstuk bij Leren.'));a.appendChild(btn('pri',doneN?'Opnieuw beginnen':'Naar Leren',doneN?restart:()=>setMode('leren')))}
  d.appendChild(a);c.appendChild(d);side();return}
 const m=el('div','cmeta'),left=el('span');
 if(learn)left.append(el('span','step','Stap 2 · oefenen'),' '+chapters(S.les)[lc][0]+' · nog '+(Q.length+1));else left.textContent=unitName(sub,cur.k)+' · nog '+(Q.length+1);
 const box=el('span','box');box.title='Vak '+bx(cur.id)+' van 4';for(let i=0;i<4;i++){const x=el('i');if(i<bx(cur.id))x.className='on';box.appendChild(x)}
 m.append(left,box);c.appendChild(m);c.appendChild(el('div','q',cur.q));
 if(shown){c.appendChild(el('div','a',cur.a));$('rate').hidden=false}else c.appendChild(el('div','hint','Bedenk eerst je antwoord. Tik dan op de kaart of druk op spatie.'));
}
function flip(){if(!cur||shown)return;shown=true;const c=$('card');draw();c.classList.remove('flip');void c.offsetWidth;c.classList.add('flip')}
function rate(r){if(!cur||!shown)return;const b=bx(cur.id);
 if(r===0){S.box[cur.id]=0;Q.splice(Math.min(3,Q.length),0,cur)}
 else if(r===1){S.box[cur.id]=Math.max(1,b);Q.splice(Math.min(6,Q.length),0,cur)}
 else{S.box[cur.id]=mode==='leren'?Math.max(2,b+1):Math.min(4,b+1);doneN++}
 save();stat();if(mode==='leren')side();next()}
const flipping=()=>mode==='kaart'||(mode==='leren'&&step==='oefen');
$('card').onclick=()=>{if(flipping())flip()};
$('r0').onclick=()=>rate(0);$('r1').onclick=()=>rate(1);$('r2').onclick=()=>rate(2);

/* quiz */
let qq=null,qa=false;
function qnext(){const p=pool();if(!p.length){qq=null;qdraw();return}
 const c=p[Math.floor(Math.random()*p.length)];
 let others=shuf(ALL.filter(x=>x.k===c.k&&x.id!==c.id&&isSeen(x))).slice(0,3);
 if(others.length<3)others=others.concat(shuf(ALL.filter(x=>x.k===c.k&&x.id!==c.id&&!others.includes(x))).slice(0,3-others.length));
 qq={c,opts:shuf([c,...others])};qa=false;qdraw()}
function qdraw(){const w=$('qcard');w.innerHTML='';
 if(!qq){const d=el('div','done');d.appendChild(el('div','big','Nog geen vragen'));d.appendChild(el('p',null,'De quiz vraagt enkel naar hoofdstukken die je al gelezen hebt. Lees eerst een hoofdstuk bij Leren.'));const a=el('div','acts');a.appendChild(btn('pri','Naar Leren',()=>setMode('leren')));d.appendChild(a);w.appendChild(d);return}
 const m=el('div','cmeta');m.append(el('span',null,unitName(sub,qq.c.k)),el('span','num','Score '+S.quiz[0]+'/'+S.quiz[1]));w.appendChild(m);
 w.appendChild(el('div','q',qq.c.q));const o=el('div','opts');
 qq.opts.forEach((x,i)=>{const b=el('button','opt',(i+1)+'. '+x.a);if(qa){if(x.id===qq.c.id)b.classList.add('right');else if(x.id===qa)b.classList.add('wrong')}b.onclick=()=>qpick(x.id);o.appendChild(b)});
 w.appendChild(o);if(qa){const a=el('div','acts');a.appendChild(btn('pri','Volgende vraag (Enter)',qnext));w.appendChild(a)}
}
function qpick(id){if(qa)return;qa=id;S.quiz[1]++;const ok=id===qq.c.id;if(ok)S.quiz[0]++;const b=bx(qq.c.id);S.box[qq.c.id]=ok?Math.min(4,b+1):0;save();stat();side();qdraw()}

/* tool: subnet-trainer */
const toI=s=>{const p=String(s).trim().split('.');if(p.length!==4)return null;let n=0;for(const x of p){if(!/^\d{1,3}$/.test(x)||+x>255)return null;n=n*256+(+x)}return n};
const toS=n=>[n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join('.');
let sp=null;
function snew(){const pre=[16,20,21,22,23,24,25,26,27,27,28,28,29,30][Math.floor(Math.random()*14)],r=x=>Math.floor(Math.random()*x),f=[10,172,192][r(3)];
 const ip=f===10?[10,r(256),r(256),1+r(254)]:f===172?[172,16+r(16),r(256),1+r(254)]:[192,168,r(256),1+r(254)];
 const n=toI(ip.join('.')),mask=(0xFFFFFFFF<<(32-pre))>>>0,net=(n&mask)>>>0,bc=(net|(~mask>>>0))>>>0;
 sp={ip:ip.join('.'),pre,mask,net,bc,first:net+1,last:bc-1,hosts:2**(32-pre)-2};
 $('sip').textContent=sp.ip+'/'+pre;$('sexpl').hidden=true;
 ['net','first','last','bc','hosts','mask'].forEach(k=>{const i=$('f-'+k);i.value='';i.className='';$('s-'+k).textContent=''});$('sscore').textContent='Score '+S.sub[0]+'/'+S.sub[1]}
function scheck(){if(!sp)return;const want={net:toS(sp.net),first:toS(sp.first),last:toS(sp.last),bc:toS(sp.bc),hosts:String(sp.hosts),mask:toS(sp.mask)};let all=true;
 for(const k in want){const i=$('f-'+k),v=i.value.trim();const ok=k==='hosts'?v.replace(/\D/g,'')===want[k]:toI(v)!==null&&toS(toI(v))===want[k];i.className=ok?'ok':'no';$('s-'+k).textContent=ok?'Juist':'Juist: '+want[k];if(!ok)all=false}
 S.sub[1]++;if(all)S.sub[0]++;save();$('sscore').textContent='Score '+S.sub[0]+'/'+S.sub[1];
 const oi=Math.floor((sp.pre-1)/8),mo=(sp.mask>>>(24-8*oi))&255,mn=256-mo,ipo=(toI(sp.ip)>>>(24-8*oi))&255,st=Math.floor(ipo/mn)*mn,nm=['eerste','tweede','derde','vierde'][oi];
 $('sexpl').textContent='/'+sp.pre+' → masker '+toS(sp.mask)+'. Het '+nm+' octet van het masker is '+mo+', dus de Magic Number is 256 - '+mo+' = '+mn+'.\nIn het '+nm+' octet staat '+ipo+'. Dat ligt tussen '+st+' en '+(st+mn)+', dus het subnet begint bij '+st+' en het volgende bij '+(st+mn)+'.\nNetwerk '+toS(sp.net)+', broadcast '+toS(sp.bc)+', hosts '+toS(sp.first)+' tot '+toS(sp.last)+'.\nHostbits: 32 - '+sp.pre+' = '+(32-sp.pre)+', dus 2^'+(32-sp.pre)+' - 2 = '+sp.hosts+' hosts.';
 $('sexpl').hidden=false}
$('scheck').onclick=scheck;$('snext').onclick=snew;
document.querySelectorAll('#v-sub input').forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('sexpl').hidden?scheck():snew()}}));

/* modi en toetsen */
function setMode(m){mode=m;tprac=false;document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.m===m)));
 $('v-terms').hidden=m!=='termen';$('v-card').hidden=!(m==='kaart'||m==='leren');$('v-quiz').hidden=m!=='quiz';$('v-sub').hidden=m!=='subnet';
 chips();side();if(m==='subnet'){sp=null;snew()}else restart()}
document.addEventListener('keydown',e=>{if(!sub)return;const tg=e.target.tagName;if(tg==='INPUT'||tg==='BUTTON'&&e.key==='Enter')return;
 if(mode==='termen'&&tprac==='write'&&wst&&e.key==='Enter'){e.preventDefault();wnext();return}
 if(mode==='termen'&&tprac==='learn'&&L&&L.cur){if(!L.ans&&['1','2','3','4'].includes(e.key))lpick(L.opts[+e.key-1].id);else if(L.ans&&L.ans!==L.cur.id&&e.key==='Enter'){e.preventDefault();lnext()}return}
 if(mode==='leren'&&step==='lees'){const n=chCards(S.les,lc).length;if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();if(li<n-1){li++;drawLees()}else openChap(lc,'oefen')}else if(e.key==='ArrowLeft'&&li>-1){li--;drawLees()}}
 else if(flipping()){if(e.key===' '||e.key==='Enter'){if(!shown&&cur){e.preventDefault();flip()}}else if(['1','2','3'].includes(e.key))rate(+e.key-1)}
 else if(mode==='quiz'){if(!qa&&['1','2','3','4'].includes(e.key)&&qq&&qq.opts[+e.key-1])qpick(qq.opts[+e.key-1].id);else if(qa&&e.key==='Enter')qnext()}});

/* offline: service worker (werkt op een https-site, niet als los bestand) */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
const on=()=>{$('offline').hidden=navigator.onLine};window.addEventListener('online',on);window.addEventListener('offline',on);on();
/* na synchronisatie: scherm bijwerken zonder je oefening te onderbreken */
window.DSE_REFRESH=()=>{if(!sub){home();return}const n=loadState(sub.id);Object.keys(n).forEach(k=>{if(k!=='les'&&k!=='tles'&&k!=='sel')S[k]=n[k]});stat();side()};

/* voortgang overzetten met een code */
if(SY){
 $('x-copy').onclick=async()=>{const code=SY.exportCode();$('x-code').value=code;
  try{await navigator.clipboard.writeText(code);$('x-msg').textContent='Code gekopieerd. Plak hem op je andere toestel of website.'}
  catch(e){$('x-code').select();$('x-msg').textContent='Kopiëren lukte niet automatisch. Selecteer de code hieronder en kopieer ze zelf.'}};
 $('x-load').onclick=()=>{try{const n=SY.importCode($('x-code').value);$('x-msg').textContent='Voortgang van '+n+(n===1?' vak':' vakken')+' samengevoegd. Er gaat niets verloren: per kaart blijft het beste resultaat.';$('x-code').value='';home()}
  catch(e){$('x-msg').textContent=e.message}};
 SY.wire();
}else $('xfer').hidden=true;
route();
}
