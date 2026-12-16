/* Den's study environment: één app voor alle vakken. De vakken zelf staan in /subjects.
   Per vak: lessen kiezen → termenlijst → Studeren (in stappen) of Examen. */
{
const SUBJ=window.DSE_SUBJECTS||[];
const $=id=>document.getElementById(id);
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const btn=(c,t,f)=>{const b=el('button','btn '+c,t);b.type='button';b.onclick=e=>{e.stopPropagation();f()};return b};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33+s.charCodeAt(i))>>>0;return h.toString(36)};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- stappen en instellingen (per toestel) ---------- */
/* stappen van Studeren; per account bewaard (dse:_settings wordt gesynchroniseerd), dus je studeert overal zoals de laatste keer */
const STEPS={flash:'Flashcards',kies:'Kies uit 4',hint:'Typ met hint',typ:'Typ uit je hoofd'};
const DEF_SET={order:['flash','kies','hint','typ'],on:{flash:true,kies:true,hint:true,typ:true},round:8};
function loadSet(){const def=JSON.parse(JSON.stringify(DEF_SET));let s=null;
 try{s=JSON.parse(localStorage.getItem('dse:_settings')||'null')||JSON.parse(localStorage.getItem('dse-settings')||'null')}catch(e){}
 if(!s||!Array.isArray(s.order))return def;const o=Object.assign(def,s);o.on=Object.assign({},s.on||{});
 if(!o.order.includes('flash')){o.order.unshift('flash');o.on.flash=true}o.order=o.order.filter(k=>STEPS[k]);return o}
let SET=loadSet();
const saveSet=()=>{SET._t=Date.now();try{localStorage.setItem('dse:_settings',JSON.stringify(SET))}catch(e){}if(window.DSE_SYNC&&DSE_SYNC.changed)DSE_SYNC.changed('_settings')};
const steps=()=>{const s=SET.order.filter(k=>STEPS[k]&&SET.on[k]);return s.length?s:['typ']};

/* ---------- opslag per vak ---------- */
const keyOf=id=>'dse:'+id;
function loadState(id){
 const d={box:{},st:{},sel:[],sub:[0,0],exam:null};
 try{let r=JSON.parse(localStorage.getItem(keyOf(id))||'null');
  if(!r&&id==='netwerken')r=JSON.parse(localStorage.getItem('netstudy-v2')||'null');
  if(r){const o=Object.assign(d,r);o.st=o.st||{};
   if(o.tmc){for(const k in o.tmc){o.st[k]=Object.assign({kies:1},o.st[k])}delete o.tmc}
   if(!Array.isArray(o.sel))o.sel=[];return o}}catch(e){}
 return d}
const unitsOf=s=>Object.keys(s.terms||{});
const unitName=(s,k)=>(s.units&&s.units[k])||k;
const termsOf=s=>{const T=[];unitsOf(s).forEach(k=>s.terms[k].forEach((sec,si)=>sec[1].forEach(t=>T.push({id:t[2]||('T:'+k+':'+hash(t[0])),k,si,q:t[0],a:t[1]}))));return T};
/* afkortingen: zelfde vorm als termen. q = voluit (wat je typt), a = de afkorting (wat je ziet), d = korte uitleg */
const abbrData=s=>{if(!s.abbr)return null;if(!s._ab){s._ab={};for(const k in s.abbr)s._ab[k]=[['Afkortingen',s.abbr[k].map(x=>[x[1],x[0],x[2]||''])]]}return s._ab};
const abbrOf=s=>{const D=abbrData(s),T=[];if(!D)return T;for(const k in D)D[k].forEach((sec,si)=>sec[1].forEach(t=>T.push({id:'A:'+k+':'+hash(t[1]+'|'+t[0]),k,si,q:t[0],a:t[1],d:t[2]})));return T};

/* ---------- kleuren en thema ---------- */
const SITE_HUE=179,PAL=[250,35,310,95,210,345,140,280];
function hexHue(h){const f=c=>{c/=255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)};const r=f(parseInt(h.slice(1,3),16)),g=f(parseInt(h.slice(3,5),16)),b=f(parseInt(h.slice(5,7),16));
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),q=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return Math.round((Math.atan2(.0259040371*l+.7827717662*m-.808675766*q,1.9779984951*l-2.428592205*m+.4505937099*q)*180/Math.PI+360)%360)}
const hueOf=s=>s.hue!=null?s.hue:(s.color&&/^#[0-9a-f]{6}$/i.test(s.color)?hexHue(s.color):PAL[SUBJ.indexOf(s)%PAL.length]);
function setHue(h){document.documentElement.style.setProperty('--h',h);requestAnimationFrame(()=>{const t=$('tcolor');if(t)t.content=getComputedStyle(document.querySelector('.top')).backgroundColor})}
function theme(t){const r=document.documentElement;if(t){r.dataset.theme=t;try{localStorage.setItem('dse-theme',t)}catch(e){}}
 const dark=r.dataset.theme!=='light';$('ic-sun').hidden=!dark;$('ic-moon').hidden=dark;$('theme').setAttribute('aria-label',dark?'Lichte modus':'Donkere modus');$('theme').title=dark?'Lichte modus':'Donkere modus'}
$('theme').onclick=()=>theme(document.documentElement.dataset.theme==='light'?'dark':'light');theme();

/* ---------- huidig vak ---------- */
let sub=null,TALL=[],S=null,view='list',thide=false,trev={},tab='termen',mode='termen',D={};
const AB=()=>mode==='abbr';
const nn=(n,one)=>AB()?(one?'afkorting':'afkortingen'):(one?'term':'termen');
const NN=n=>n+' '+nn(n,n===1);
const SY=window.DSE_SYNC;
const save=()=>{S._t=Date.now();try{localStorage.setItem(keyOf(sub.id),JSON.stringify(S))}catch(e){}if(SY)SY.changed(sub.id)};
const stOf=c=>S.st[c.id]||{};
const known=c=>(S.box[c.id]||0)>=2;
const doneStep=(c,k)=>known(c)||!!stOf(c)[k];
function markStep(c,k){S.st[c.id]=Object.assign({},stOf(c),{[k]:1});if(steps().every(x=>S.st[c.id][x]))S.box[c.id]=Math.max(2,S.box[c.id]||0)}
function unmark(c){delete S.st[c.id];S.box[c.id]=0}
const unitsCur=()=>Object.keys(D);
const selKeys=()=>{const all=unitsCur();return S.sel.filter(k=>all.includes(k))};
const selTerms=()=>{const ks=selKeys();return TALL.filter(c=>ks.includes(c.k))};
const strict=c=>(sub.strict||[]).includes(c.k);

/* ---------- router: # = start, #cisco = vak ---------- */
function route(){if(window.DSE_FOCUS)DSE_FOCUS.halt();const id=location.hash.slice(1);$('v-tuin').hidden=true;if(id==='tuin'){gardenView();return}const s=SUBJ.find(x=>x.id===id);if(s)openSubject(s);else home()}
function gardenView(){sub=null;setHue(SITE_HUE);document.title="Mijn bos · Den's study environment";
 $('crumb').hidden=false;$('modes').innerHTML='';$('stat').textContent='';$('brandt').textContent='Mijn bos';$('subjname').textContent='';
 ['pick','stage','home'].forEach(i=>$(i).hidden=true);$('v-tuin').hidden=false;if(window.DSE_FOCUS)DSE_FOCUS.renderGarden($('tuin'))}
window.addEventListener('hashchange',route);

function home(){
 sub=null;setHue(SITE_HUE);document.title="Den's study environment";
 $('crumb').hidden=true;$('modes').innerHTML='';$('stat').textContent='';$('brandt').textContent="Den's study environment";$('subjname').textContent='';
 ['pick','stage'].forEach(i=>$(i).hidden=true);$('home').hidden=false;
 const w=$('subjects');w.innerHTML='';
 if(!SUBJ.length){w.appendChild(el('p','tnote','Nog geen vakken. Voeg een bestand toe in de map subjects (zie README).'));return}
 if(window.DSE_FOCUS){const g=el('a','subj tuinc');g.href='#tuin';g.style.setProperty('--h',140);const art=el('div','tc-forest');art.innerHTML=DSE_FOCUS.forestSVG(DSE_FOCUS.items(),document.documentElement.dataset.theme!=='light').replace('viewBox="0 0 1200 520"','viewBox="240 150 720 340"');
  const tx=el('div','tc-txt');tx.append(el('h2',null,'Mijn bos'),el('span','num tc-tot',fmtMin(DSE_FOCUS.total())+' gestudeerd'));g.append(art,tx);w.appendChild(g)}
 SUBJ.forEach(s=>{const st=loadState(s.id),t=termsOf(s);const n=t.filter(c=>(st.box[c.id]||0)>=2).length;
  const b=el('button','subj');b.type='button';b.style.setProperty('--h',hueOf(s));
  b.append(el('h2',null,s.name));if(s.full)b.appendChild(el('span','num',s.full));
  const u=unitsOf(s).length,ab=abbrOf(s);b.appendChild(el('span','num',t.length+' termen'+(ab.length?' · '+ab.length+' afkortingen':'')+' · '+u+(u===1?' les':' lessen')));
  b.appendChild(barRow('Termen gekend',n,t.length));if(ab.length)b.appendChild(barRow('Afkortingen gekend',ab.filter(c=>(st.box[c.id]||0)>=2).length,ab.length));
  b.onclick=()=>{location.hash=s.id};w.appendChild(b)});

}
const fmtMin=min=>{const h=Math.floor(min/60),m=Math.round(min%60);return h?h+' u '+m+' min':m+' min'};
function openSubject(s){
 sub=s;S=loadState(s.id);setHue(hueOf(s));document.title=s.name+" · Den's study environment";
 $('home').hidden=true;$('v-tuin').hidden=true;$('crumb').hidden=false;$('brandt').textContent=s.title||s.name;$('subjname').textContent='';$('stage').hidden=false;
 const nav=$('modes');nav.innerHTML='';
 mode='termen';D=s.terms;TALL=termsOf(s);stat();
 const tabs=[];if(s.abbr)tabs.push(['abbr','Afkortingen']);tabs.push(['termen','Termen']);if(s.code)tabs.push(['code','Code-oefeningen']);if(s.sql){tabs.push(['sql','SQL-oefeningen']);tabs.push(['db','SQL-venster'])}if(s.linux){tabs.push(['lx','Linux-oefeningen']);tabs.push(['sh','Terminal'])}if(s.ex)tabs.push(['oef',s.ex.label||'Cisco-oefeningen']);if((s.tools||[]).includes('subnet'))tabs.push(['subnet','Extra: subnet-trainer']);
 if(tabs.length>1)tabs.forEach(([m,t])=>{const b=el('button',null,t);b.type='button';b.setAttribute('role','tab');b.dataset.m=m;b.onclick=()=>setTab(m);nav.appendChild(b)});
 setTab(tabs.some(t=>t[0]===S.tab)&&S.tab!=='subnet'?S.tab:'termen');
}
function setTab(m){tab=m;const X=['oef','code','sql','db','lx','sh'].includes(m);if(m!=='code'&&m!=='sql'&&m!=='db'&&m!=='lx')$('stage').classList.remove('codemode');if($('v-lx'))$('v-lx').hidden=m!=='lx'&&m!=='sh';$('v-ex').hidden=m!=='oef';$('v-code').hidden=m!=='code';$('v-sql').hidden=m!=='sql'&&m!=='db';$('stage').classList.toggle('exmode',X);if(X||m==='subnet'){if(S.tab!==m&&m!=='subnet'){S.tab=m;try{localStorage.setItem(keyOf(sub.id),JSON.stringify(S))}catch(e){}}}
 if(m==='abbr'||m==='termen'){mode=m;D=AB()?abbrData(sub):sub.terms;TALL=AB()?abbrOf(sub):termsOf(sub);if(S.tab!==m){S.tab=m;try{localStorage.setItem(keyOf(sub.id),JSON.stringify(S))}catch(e){}}stat();$('t-search').value='';thide=false;trev={}}
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.m===m)));
 $('exacts').hidden=true;$('exacts').style.gridTemplateColumns='';if(X){view=m;if(L&&L.tmr)clearTimeout(L.tmr);L=null;EX=null;W=null;FC=null;$('pick').hidden=true;['v-terms','v-card','v-sub'].forEach(i=>$(i).hidden=true);$('rcol').hidden=false;$('sacts').hidden=true;$('sstop').hidden=true;
  const ctx={sub:()=>sub,S:()=>S,save,barRow,running:v=>{$('sstop').hidden=v!==true;$('exacts').hidden=v!==false;if(v!==true&&window.DSE_FOCUS)DSE_FOCUS.halt()}};if(m==='oef'&&window.DSE_OEF)DSE_OEF.open(ctx);if(m==='code'&&window.DSE_CODE)DSE_CODE.open(ctx);if((m==='sql'||m==='db')&&window.DSE_SQL)DSE_SQL.open(ctx,m);if((m==='lx'||m==='sh')&&window.DSE_LINUX)DSE_LINUX.open(ctx,m)}
 else if(m==='subnet'){$('pick').hidden=true;['v-terms','v-card'].forEach(i=>$(i).hidden=true);$('v-sub').hidden=false;$('rcol').hidden=true;sp=null;snew()}
 else{$('v-sub').hidden=true;$('rcol').hidden=false;showList()}}

/* ---------- kop, lessen kiezen, zijpaneel ---------- */
function stat(){const w=$('stat');w.innerHTML='';w.append(el('b',null,TALL.filter(known).length+'/'+TALL.length),' '+nn(2)+' gekend')}
function barRow(label,n,tot){const r=el('div','row');r.append(el('span',null,label),el('span','num',n+'/'+tot));const b=el('div','bar'),x=el('span');x.style.width=(tot?100*n/tot:0)+'%';b.appendChild(x);r.appendChild(b);return r}
function chips(){
 const w=$('chips');w.innerHTML='';const all=unitsCur(),sel=selKeys();
 const setSel=ks=>{S.sel=all.filter(k=>ks.includes(k));save();showList()};
 const toggleAll=(keys,label)=>{const on=keys.every(k=>sel.includes(k));const a=el('button','chip all',on?label+' uit':label);a.type='button';a.setAttribute('aria-pressed',String(on));
  a.onclick=()=>setSel(on?sel.filter(k=>!keys.includes(k)):sel.concat(keys));return a};
 const chip=k=>{const tl=TALL.filter(c=>c.k===k),n=tl.filter(known).length;
  const b=el('button','chip');b.type='button';b.setAttribute('aria-pressed',String(sel.includes(k)));
  b.append(el('span','ck',sel.includes(k)?'✓':''),unitName(sub,k),el('span','cn',n+'/'+tl.length));
  b.onclick=()=>setSel(sel.includes(k)?sel.filter(x=>x!==k):sel.concat(k));return b};
 const groups=(sub.groups||[]).map(g=>[g[0],g[1].filter(k=>all.includes(k))]).filter(g=>g[1].length);
 const rest=all.filter(k=>!groups.some(g=>g[1].includes(k)));if(rest.length)groups.push([groups.length?'Overige':'',rest]);
 if(groups.length>1){w.className='chips grouped';
  groups.forEach(([name,keys])=>{const g=el('div','cgroup');const h=el('div','cghead');h.append(el('h3',null,name),toggleAll(keys,'Alle '+name));g.appendChild(h);
   const r=el('div','chips');keys.forEach(k=>r.appendChild(chip(k)));g.appendChild(r);w.appendChild(g)})}
 else{w.className='chips';all.forEach(k=>w.appendChild(chip(k)))}
 $('pickall').innerHTML='';$('pickall').appendChild(toggleAll(all,'Alles'));const n=selTerms().length;$('picknote').textContent=sel.length?(sel.length===1?'1 les':sel.length+' lessen')+' gekozen · '+NN(n):'';
}
function pipe(cur){const p=el('div','pipe');steps().forEach((k,i)=>{const s=el('span','ps'+(k===cur?' on':''));s.append(el('i',null,String(i+1)),STEPS[k]);p.appendChild(s)});return p}
function side(){
 const s=$('side');s.innerHTML='';const tl=selTerms();
 if(view==='exam'&&EX){s.appendChild(el('h2',null,'Examen'));s.appendChild(el('p',null,'Enkel de uitleg, geen hints. Fouten tellen niet mee als gekend en komen terug bij Studeren.'));
  s.appendChild(barRow('Beantwoord',EX.done,EX.total));s.appendChild(barRow('Juist',EX.right,EX.done||0));return}
 if(view==='night'){s.appendChild(el('h2',null,'Nacht'));s.appendChild(el('p',null,'Rustig herhalen met flashcards. Weet je het: → of veeg naar rechts. Weet je het niet: ← of veeg naar links, dan komt de kaart later terug. De timer telt enkel je studeertijd en laat sterren groeien.'));
  if(FC)s.appendChild(barRow('Gekend deze ronde',FC.ok,FC.total));s.appendChild(barRow('Gekend',tl.filter(known).length,tl.length));return}
 s.appendChild(el('h2',null,view==='learn'?'Studeren':'Voortgang'));
 s.appendChild(pipe(view==='learn'&&L?L.step:null));
 if(!tl.length){s.appendChild(el('p',null,'Kies eerst één of meer lessen.'));return}
 steps().forEach(k=>s.appendChild(barRow(STEPS[k],tl.filter(c=>doneStep(c,k)).length,tl.length)));
 s.appendChild(barRow('Gekend',tl.filter(known).length,tl.length));
 if(S.exam){const e=el('p','exs');e.textContent='Laatste examen: '+S.exam[0]+'/'+S.exam[1]+' juist';s.appendChild(e)}
 const rs=btn('small','Voortgang van deze lessen wissen',()=>{if(rs.dataset.c){tl.forEach(unmark);save();stat();showList()}else{rs.dataset.c=1;rs.textContent='Zeker? Klik nog eens'}});s.appendChild(rs);
}

/* ---------- termenlijst ---------- */
function hl(txt,q){const e=esc(txt);if(!q)return e;const i=txt.toLowerCase().indexOf(q);if(i<0)return e;return esc(txt.slice(0,i))+'<mark>'+esc(txt.slice(i,i+q.length))+'</mark>'+esc(txt.slice(i+q.length))}
function showList(){if(window.DSE_FOCUS)DSE_FOCUS.halt();
 view='list';if(L&&L.tmr)clearTimeout(L.tmr);L=null;EX=null;W=null;FC=null;$('pick').hidden=false;$('v-terms').hidden=false;$('v-card').hidden=true;$('sacts').hidden=false;$('sstop').hidden=true;chips();side();
 const q=$('t-search').value.trim().toLowerCase(),w=$('t-list');w.innerHTML='';const ks=selKeys();
 const w2=AB()?'Voluit':'Uitleg';$('t-hide').textContent=thide?w2+' tonen':w2+' verbergen';$('t-search').placeholder=AB()?'Zoek een afkorting':'Zoek een term';$('t-hide').setAttribute('aria-pressed',String(thide));
 $('t-learn').disabled=$('t-exam').disabled=$('t-night').disabled=!ks.length;
 if(!ks.length){$('t-note').textContent='';w.appendChild(el('p','empty','Kies hierboven welke lessen je wilt studeren: één, een paar of allemaal. Hun '+nn(2)+' verschijnen dan hier onder elkaar.'));return}
 const tl=selTerms();
 $('t-note').textContent=NN(tl.length)+'. '+(thide?(AB()?'Bedenk waar ze voor staan en tik dan om het te tonen.':'Bedenk de uitleg zelf en tik dan om ze te tonen.'):(AB()?'Leer waar elke afkorting voor staat en klik dan op Studeren.':'Lees ze eerst door en klik dan op Studeren.'));
 let shown=0;
 ks.forEach(k=>{const u=el('div','tunit');const gn=(sub.groups||[]).find(g=>g[1].includes(k));u.appendChild(el('h2',null,(gn&&gn[0]==='Cisco'?'Cisco · ':'')+unitName(sub,k)));let any=false;
  const G=(sub.goals||{})[k];if(G&&!q){const d=el('details','goals');const sm=el('summary');sm.append(el('span','gl','Doelstellingen'),el('span','gn',(G.l||[]).length+' punten'));d.appendChild(sm);if(G.i)d.appendChild(el('p','gi',G.i));const ul=el('ul');(G.l||[]).forEach(x=>ul.appendChild(el('li',null,x)));d.appendChild(ul);if(G.s)d.appendChild(el('p','gs','Bron: '+G.s));u.appendChild(d)}
  D[k].forEach((sec,si)=>{const rows=tl.filter(c=>c.k===k&&c.si===si&&(!q||c.q.toLowerCase().includes(q)||c.a.toLowerCase().includes(q)||(c.d||'').toLowerCase().includes(q)));if(!rows.length)return;any=true;
   const d=el('div','tsec'+(AB()?' abl':''));if(!AB())d.appendChild(el('h3',null,sec[0]));
   rows.forEach(c=>{shown++;const r=el('div','trow'),tt=el('div','tt');tt.innerHTML=hl(AB()?c.a:c.q,q);if(known(c))tt.appendChild(el('span','k','✓'));
    const hid=thide&&!trev[c.id]&&!q;const td=el('div','td'+(hid?' hid':''));
    if(hid){td.textContent=AB()?'Tik om voluit te tonen':'Tik om de uitleg te tonen';td.tabIndex=0;td.onclick=td.onkeydown=e=>{if(e.type==='keydown'&&e.key!=='Enter')return;trev[c.id]=1;showList()}}else td.innerHTML=AB()?'<b>'+hl(c.q,q)+'</b>'+(c.d?'<span class="ad">'+hl(c.d,q)+'</span>':''):hl(c.a,q);
    r.append(tt,td);d.appendChild(r)});u.appendChild(d)});
  if(any)w.appendChild(u)});
 if(!shown)w.appendChild(el('p','empty','Niets gevonden voor deze zoekopdracht.'));
}
$('t-search').oninput=showList;
$('t-hide').onclick=()=>{thide=!thide;trev={};showList()};

/* ---------- typfouten herkennen ---------- */
const norm=x=>x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'');
const dist=(a,b)=>{const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?0:j}
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]};
function variants(t){const v=new Set([t]);t.split(/\s\/\s/).forEach(p=>v.add(p.trim()));
 [...v].forEach(p=>{const no=p.replace(/\s*\([^)]*\)/g,'').trim();if(no)v.add(no);(p.match(/\(([^)]*)\)/g)||[]).forEach(m=>{const inner=m.slice(1,-1);if(inner.length>1&&!/^\d+$/.test(inner))v.add(inner)})});
 return [...v].filter(x=>norm(x)).map(x=>({raw:x,n:norm(x),abbr:/^[A-Z0-9][A-Z0-9.\-\/]{1,6}$/.test(x.trim())}))}
const allowed=n=>n.length<4?0:n.length<8?1:n.length<14?2:3;
/* 2 = juist, 1 = juist met een typfout, 0 = fout. Afkortingen moeten exact; een andere bestaande term is fout. */
function judge(inp,t,others,exact){const n=norm(inp);if(!n)return {ok:0};const vs=variants(t);
 if(vs.some(v=>v.n===n))return {ok:2};
 const other=(others||[]).find(o=>o.q!==t&&variants(o.q).some(v=>v.n===n));if(other)return {ok:0,other};
 if(exact)return {ok:0,near:vs.some(v=>dist(n,v.n)<=1)};
 if(vs.find(v=>!v.abbr&&dist(n,v.n)<=allowed(v.n)))return {ok:1};
 const words=x=>x.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join('');
 if(vs.some(v=>!v.abbr&&v.raw.split(/\s+/).length>1&&words(v.raw)===words(inp)))return {ok:1};
 return {ok:0,near:vs.some(v=>v.abbr&&dist(n,v.n)<=1)}}
function maskDef(d,t){let out=d;new Set([t,...t.split(/\s\/\s/),t.replace(/\s*\([^)]*\)/g,'').trim(),...(t.match(/\(([^)]*)\)/g)||[]).map(m=>m.slice(1,-1))]).forEach(p=>{if(p.length>2)out=out.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),'___')});return out}
/* hint: eerste letter van elk woord, de rest als streepjes */
function hintOf(t,keep){keep=keep||1;const w=el('div','hintw');t.split(/(\s+)/).forEach(p=>{if(!p.trim()){w.append(' ');return}
 const s=el('span','hw');[...p].forEach((ch,i)=>{if(i<keep||!/[\p{L}\p{N}]/u.test(ch))s.append(el('b',null,ch));else s.append(el('i',null,'_'))});w.appendChild(s)});return w}

/* ---------- vraag tonen en fouten uitleggen ---------- */
function prompt(x){return AB()?el('div','q abq',x.a):el('div','q def',maskDef(x.a,x.q))}
/* wat betekent een (fout) gekozen of getypt antwoord? */
function explainOther(o){return AB()?'dat is de voluit van '+o.a+(o.d?' ('+o.d.replace(/\.$/,'')+')':'')+'.':'dat is de term voor: '+o.a}
const fbLine=(...parts)=>{const p=el('p','fl');parts.forEach(x=>p.append(x));return p};
/* letters vergelijken: wat had je fout of te veel, wat ontbrak */
function diffEl(t,a){const x=t.toLowerCase(),y=a.toLowerCase(),n=x.length,m=y.length;if(n>90||m>90)return null;if(dist(norm(t),norm(a))>Math.max(2,Math.round(norm(a).length*0.45)))return null;const d=[];for(let i=0;i<=n;i++){d[i]=[i];for(let j=1;j<=m;j++)d[i][j]=i?0:j}
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(x[i-1]===y[j-1]?0:1));
 const A=[],B=[];let i=n,j=m;while(i>0||j>0){if(i&&j&&x[i-1]===y[j-1]&&d[i][j]===d[i-1][j-1]){A.unshift(['',t[i-1]]);B.unshift(['',a[j-1]]);i--;j--}
  else if(i&&j&&d[i][j]===d[i-1][j-1]+1){A.unshift(['dx',t[i-1]]);B.unshift(['dm',a[j-1]]);i--;j--}
  else if(i&&d[i][j]===d[i-1][j]+1){A.unshift(['dx',t[i-1]]);i--}else{B.unshift(['dm',a[j-1]]);j--}}
 /* opeenvolgende letters met dezelfde markering samen in één stuk, zodat het leest als gewone tekst */
 const row=(lab,arr,cls)=>{const r=el('div','drow '+cls);r.appendChild(el('span','dl',lab));const s=el('span','dtx');let cur=null,buf='';
  const flush=()=>{if(!buf)return;if(cur){s.appendChild(el('span',cur,buf.trim()?buf:buf.replace(/ /g,'␣')))}else s.append(buf);buf=''};
  arr.forEach(([c,ch])=>{if(c!==cur){flush();cur=c}buf+=ch});flush();r.appendChild(s);return r};
 const w=el('div','diff');w.append(row('Jij typte',A,'mine'),row('Juist',B,'good'));return w}
/* ---------- Studeren: eerst alle kies-kaarten, dan alle hints, dan alles uit je hoofd ---------- */
let L=null; // {all, step, si, q, cur, ans, opts, tmr}
function learnStart(){const tl=selTerms();if(!tl.length)return;view='learn';FC=null;$('sacts').hidden=true;$('sstop').hidden=false;if(window.DSE_FOCUS)DSE_FOCUS.auto();$('pick').hidden=true;$('v-terms').hidden=true;$('v-card').hidden=false;
 if(!tl.some(c=>!known(c))){L=null;learnDone(true);return}
 L={all:tl,si:-1};nextStep(false)}
/* volgende stap die nog werk heeft; tussen twee stappen een korte overgang die vanzelf doorgaat */
function nextStep(trans){if(!L)return;const ss=steps(),prev=L.step;
 do{L.si++}while(L.si<ss.length&&!L.all.some(c=>!doneStep(c,ss[L.si])));
 if(L.si>=ss.length){learnDone(false);return}
 L.step=ss[L.si];L.q=shuf(L.all.filter(c=>!doneStep(c,L.step)));side();
 if(trans&&prev){transition(prev,()=>runStep());return}
 runStep()}
function runStep(){if(!L)return;if(L.step==='flash'){fbegin(L.q,'learn',()=>nextStep(true));return}if(L.step==='kies')knext();else wbegin(L.q,L.step==='hint',()=>nextStep(true))}
function transition(prev,go){const c=$('card');c.className='card';c.innerHTML='';const d=el('div','done trans'),a=el('div','acts');
 d.appendChild(el('div','tick','✓'));d.appendChild(el('div','big',STEPS[prev]+' klaar'));
 d.appendChild(el('p',null,'Alle '+NN(L.all.length)+' zijn door deze stap. Nu: '+STEPS[L.step]+' ('+L.q.length+' te gaan).'));
 const bar=el('div','prog tbar2'),x=el('span');bar.appendChild(x);d.appendChild(bar);
 let done=false;const fire=()=>{if(done)return;done=true;clearTimeout(L&&L.tmr);go()};
 a.appendChild(btn('pri','Verder (Enter)',fire));a.appendChild(btn('','Pauze, terug naar de lijst',()=>{done=true;clearTimeout(L.tmr);showList()}));d.appendChild(a);c.appendChild(d);
 requestAnimationFrame(()=>{x.style.width='100%'});L.tmr=setTimeout(fire,3200);a.querySelector('.pri').focus({preventScroll:true})}
function lmeta(c,x,label,left){const m=el('div','cmeta'),l=el('span');l.append(el('span','step',label),' '+unitName(sub,x.k).split(' · ')[0]+(AB()?'':' · '+D[x.k][x.si][0]));m.append(l,el('span','num',left));c.appendChild(m);
 if(L){const p=el('div','prog'),s=el('span');const tot=L.all.length,dn=L.all.filter(y=>doneStep(y,L.step)).length;s.style.width=(100*dn/tot)+'%';p.appendChild(s);p.title=dn+' van '+NN(tot)+' door deze stap';c.appendChild(p)}}
const stepLabel=()=>'Stap '+(steps().indexOf(L.step)+1)+' van '+steps().length+' · '+STEPS[L.step];
function knext(){L.cur=L.q.shift()||null;L.ans=null;if(!L.cur){nextStep(true);return}
 const pool=selTerms().filter(x=>x.id!==L.cur.id&&x.q!==L.cur.q),same=shuf(pool.filter(x=>x.k===L.cur.k&&x.si===L.cur.si));
 let o=same.slice(0,3);if(o.length<3)o=o.concat(shuf(pool.filter(x=>x.k===L.cur.k&&!o.includes(x))).slice(0,3-o.length));
 if(o.length<3)o=o.concat(shuf(pool.filter(x=>!o.includes(x))).slice(0,3-o.length));
 L.opts=shuf([L.cur,...o]);kdraw()}
function kdraw(){const c=$('card');c.className='card';c.innerHTML='';const x=L.cur;
 lmeta(c,x,stepLabel(),'nog '+(L.q.length+1));c.appendChild(prompt(x));
 const o=el('div','opts');L.opts.forEach((t,i)=>{const b=el('button','opt term');b.type='button';b.append(el('span','k',String(i+1)),t.q);
  if(L.ans){if(t.id===x.id)b.classList.add('right');else if(t.id===L.ans)b.classList.add('wrong')}
  b.onclick=()=>kpick(t.id);o.appendChild(b)});c.appendChild(o);
 const a=el('div','acts');
 if(L.ans&&L.ans!==x.id){const fb=el('div','fb no'),pk=TALL.find(t=>t.id===L.ans);fb.appendChild(fbLine(el('b',null,L.ans==='?'?'Geen probleem. ':'Niet juist. '),'Het juiste antwoord is ',el('b',null,x.q),'.'));
  if(pk)fb.appendChild(fbLine('Jij koos ',el('b',null,pk.q),': ',explainOther(pk)));
  if(AB()&&x.d)fb.appendChild(fbLine(el('b',null,x.a+': '),x.d));
  fb.appendChild(fbLine(el('span','soft','Deze komt straks terug.')));c.appendChild(fb);a.appendChild(btn('pri','Volgende (Enter)',knext))}
 else if(!L.ans)a.appendChild(btn('','Weet ik niet (Tab)',()=>kpick('?')));
 c.appendChild(a);
 if(L.ans&&L.ans!==x.id)a.querySelector('.pri').focus({preventScroll:true})}
function kpick(id){if(!L||!L.cur||L.ans)return;L.ans=id;const x=L.cur;
 if(id===x.id){markStep(x,'kies');save();stat();side();kdraw();setTimeout(()=>{if(L&&L.cur===x)knext()},650)}
 else{L.q.splice(Math.min(2,L.q.length),0,x);kdraw()}}
function learnDone(all){const c=$('card');c.className='card';c.innerHTML='';side();const d=el('div','done'),a=el('div','acts');
 const tl=selTerms(),left=tl.filter(x=>!known(x)).length;
 if(all||!left){d.appendChild(el('div','big','Alles gekend'));d.appendChild(el('p',null,'Je kent alle '+NN(tl.length)+' van deze lessen. Test jezelf nu met Examen.'));
  a.appendChild(btn('pri','Naar het examen',examStart));a.appendChild(btn('','Terug naar de lijst',showList))}
 else{d.appendChild(el('div','big','Alle stappen doorlopen'));d.appendChild(el('p',null,'Nog '+NN(left)+' niet helemaal gekend. Studeer verder of test jezelf met Examen.'));
  a.appendChild(btn('pri','Verder studeren (Enter)',learnStart));a.appendChild(btn('','Examen',()=>examStart()));a.appendChild(btn('','Terug naar de lijst',showList))}
 d.appendChild(a);c.appendChild(d);L=null;W=null;a.querySelector('.btn').focus({preventScroll:true})}

/* ---------- typen (met of zonder hint) ---------- */
let W=null; // {q, cur, st, hint, done}
function wbegin(list,hint,done){W={q:list.slice(),hint,done,cur:null,st:null};wnext()}
function wnext(){W.cur=W.q.shift()||null;W.st=null;if(!W.cur){const f=W.done;W=null;f();return}wdraw()}
function wdraw(){const c=$('card');c.className='card';c.innerHTML='';const x=W.cur;
 lmeta(c,x,stepLabel(),'nog '+(W.q.length+1));c.appendChild(prompt(x));
 if(W.hint&&!W.st){const h=el('div','hint');h.append(el('span','hl','Hint'),hintOf(x.q,AB()?2:1));c.appendChild(h)}
 typeBox(c,W.st,x,wcheck,wnext,()=>{W.q=W.q.filter(y=>y!==x);markStep(x,L.step);save();stat();side();wnext()},
  ()=>{const s=Object.assign({},stOf(x));delete s[L.step];S.st[x.id]=s;S.box[x.id]=Math.min(S.box[x.id]||0,1);W.q.splice(Math.min(3,W.q.length),0,x);save();stat();side();wnext()});
}
function wcheck(v){const x=W.cur,r=judge(v,x.q,selTerms(),strict(x));W.st={inp:v,ok:r.ok,other:r.other,near:r.near};
 if(r.ok)markStep(x,L.step);else{const s=Object.assign({},stOf(x));delete s[L.step];S.st[x.id]=s;S.box[x.id]=Math.min(S.box[x.id]||0,1);W.q.splice(Math.min(3,W.q.length),0,x)}
 save();stat();side();wdraw()}
/* invoerveld + feedback, gedeeld door typen en examen */
function typeBox(c,st,x,check,next,override,wrongIt){
 const wrap=el('div','win'),lab=el('label',null,AB()?'Waar staat deze afkorting voor?':'Welke term is dit?'),inp=el('input');lab.htmlFor='w-in';inp.id='w-in';inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('autocapitalize','off');inp.setAttribute('autocorrect','off');wrap.append(lab,inp);c.appendChild(wrap);
 const a=el('div','acts');
 if(!st){a.appendChild(btn('pri','Controleer (Enter)',()=>check(inp.value.trim())));a.appendChild(btn('','Weet ik niet (Tab)',()=>check('')))}
 else{inp.value=st.inp;inp.disabled=true;const fb=el('div','fb '+(st.ok?'ok':'no'));
  if(st.ok===2)fb.appendChild(fbLine(el('b',null,'Juist! '),x.q));
  else if(st.ok===1){fb.appendChild(fbLine(el('b',null,'Bijna, telt als juist. '),'Let op de schrijfwijze:'));const df=diffEl(st.inp,x.q);if(df)fb.appendChild(df)}
  else if(!st.inp)fb.appendChild(fbLine(el('b',null,'Het antwoord is: '),el('b',null,x.q)));
  else{fb.appendChild(fbLine(el('b',null,'Niet juist. '),'Het antwoord is ',el('b',null,x.q),'.'));
   if(st.other)fb.appendChild(fbLine('Jij typte ',el('b',null,st.other.q),': ',explainOther(st.other)));
   else{if(st.near)fb.appendChild(fbLine(strict(x)?'Bijna, maar een commando moet exact kloppen.':'Bijna, maar bij een afkorting telt elke letter.'));const df=diffEl(st.inp,x.q);if(df)fb.appendChild(df)}}
  if(AB()&&x.d)fb.appendChild(fbLine(el('b',null,x.a+': '),x.d));
  c.appendChild(fb);a.appendChild(btn('pri','Volgende (Enter)',next));
  if(!st.ok&&st.inp&&override)a.appendChild(btn('','Ik had het juist',override));
  /* bijna-juist toch als fout tellen, bv. als je zelf vindt dat het niet goed genoeg was */
  if(st.ok===1&&wrongIt)a.appendChild(btn('','Toch fout rekenen',wrongIt))}
 c.appendChild(a);
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();st?next():check(inp.value.trim())}});
 if(st){const n=a.querySelector('.pri');n&&n.focus({preventScroll:true})}else inp.focus({preventScroll:true});
}

/* ---------- Flashcards: omdraaien, rechts = weet ik, links = weet ik niet ----------
   Gebruikt als stap in Studeren en als eigen modus 'Nacht' (rustig herhalen, timer met sterren). */
let FC=null; // {q, cur, flip, ctx, total, ok, miss:Set, done}
function fbegin(list,ctx,done){FC={q:list.slice(),cur:null,flip:false,ctx,total:list.length,ok:0,miss:new Set(),done};fnext()}
function fnext(){if(!FC)return;FC.cur=FC.q.shift()||null;FC.flip=false;if(!FC.cur){const f=FC.done;f&&f();return}fdraw()}
function fdraw(){const c=$('card');c.className='card fcwrap'+(FC.ctx==='night'?' nightc':'');c.innerHTML='';const x=FC.cur;
 if(FC.ctx==='learn')lmeta(c,x,stepLabel(),'nog '+(FC.q.length+1));
 else{const m=el('div','cmeta'),l=el('span');l.append(el('span','step night','Nacht'),' '+unitName(sub,x.k).split(' · ')[0]);m.append(l,el('span','num',FC.ok+' / '+FC.total+' gekend'));c.appendChild(m);
  const p=el('div','prog'),sp=el('span');sp.style.width=(100*FC.ok/FC.total)+'%';p.appendChild(sp);c.appendChild(p)}
 const card=el('div','flash'+(FC.flip?' flipped':''));card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',FC.flip?'Antwoord, tik om terug te draaien':'Vraag, tik om om te draaien');
 const inner=el('div','fl-in'),front=el('div','fl-face fl-front'),back=el('div','fl-face fl-back');
 front.append(el('span','fl-k',AB()?'Afkorting':'Uitleg'),prompt(x),el('span','fl-hint','Tik of spatie om om te draaien'));
 back.append(el('span','fl-k',AB()?'Voluit':'Term'),el('div','fl-a',x.q));if(AB()&&x.d)back.appendChild(el('p','fl-d',x.d));else if(!AB())back.appendChild(el('p','fl-d',x.a));
 inner.append(front,back);card.append(el('span','fl-tag no','Weet ik niet'),el('span','fl-tag yes','Weet ik'),inner);c.appendChild(card);
 const a=el('div','acts fl-acts');
 a.append(btn('fl-no','← Weet ik niet',()=>fanswer(false)),btn('fl-turn',FC.flip?'Terugdraaien':'Omdraaien',()=>fflip()),btn('pri fl-yes','Weet ik →',()=>fanswer(true)));
 c.appendChild(a);c.appendChild(el('p','fl-keys','← / → of veeg naar links of rechts · spatie draait om'));
 swipe(card)}
function fflip(){if(!FC||!FC.cur)return;FC.flip=!FC.flip;const f=document.querySelector('#card .flash');if(f){f.classList.toggle('flipped',FC.flip);const t=document.querySelector('#card .fl-turn');if(t)t.textContent=FC.flip?'Terugdraaien':'Omdraaien'}}
function fanswer(ok){if(!FC||!FC.cur||FC.busy)return;const x=FC.cur;
 if(ok){FC.ok++;markStep(x,'flash')}
 else{FC.miss.add(x.id);const st=Object.assign({},stOf(x));delete st.flash;S.st[x.id]=st;S.box[x.id]=Math.min(S.box[x.id]||0,1);FC.q.splice(Math.min(3,FC.q.length),0,x)}
 save();stat();side();
 const f=document.querySelector('#card .flash');if(!f){fnext();return}
 FC.busy=true;f.style.transition='transform .28s ease-in, opacity .28s ease-in';f.style.transform=`translateX(${ok?'':'-'}120%) rotate(${ok?14:-14}deg)`;f.style.opacity='0';
 setTimeout(()=>{if(FC){FC.busy=false;fnext()}},260)}
/* vegen met muis of vinger; kort tikken = omdraaien */
function swipe(card){let s=null;
 card.addEventListener('pointerdown',e=>{if(e.button>0)return;s={x:e.clientX,y:e.clientY,dx:0,id:e.pointerId,moved:false};card.setPointerCapture(e.pointerId)});
 card.addEventListener('pointermove',e=>{if(!s||e.pointerId!==s.id)return;s.dx=e.clientX-s.x;if(!s.moved&&Math.abs(s.dx)<6)return;s.moved=true;
  card.style.transition='none';card.style.transform=`translateX(${s.dx}px) rotate(${s.dx/18}deg)`;card.classList.toggle('lean-yes',s.dx>40);card.classList.toggle('lean-no',s.dx<-40)});
 const end=e=>{if(!s||e.pointerId!==s.id)return;const {dx,moved}=s;s=null;card.classList.remove('lean-yes','lean-no');
  if(!moved){fflip();return}if(Math.abs(dx)>90){fanswer(dx>0);return}
  card.style.transition='transform .2s ease';card.style.transform=''};
 card.addEventListener('pointerup',end);card.addEventListener('pointercancel',end);
 card.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fflip()}})}
/* Nacht: alleen flashcards, rustig; de timer telt enkel je studeertijd en laat sterren groeien (geen pauzes) */
function nightStart(only){const tl=only||selTerms();if(!tl.length)return;view='night';L=null;W=null;EX=null;$('sacts').hidden=true;$('sstop').hidden=false;
 if(window.DSE_FOCUS)DSE_FOCUS.auto(true);$('pick').hidden=true;$('v-terms').hidden=true;$('v-card').hidden=false;
 fbegin(shuf(tl),'night',nightDone);side()}
function nightDone(){const r=FC;const c=$('card');c.className='card nightc';c.innerHTML='';const d=el('div','done'),a=el('div','acts');
 const first=r.total-r.miss.size;d.appendChild(el('div','big',first===r.total?'Alles meteen gekend':first+' van '+r.total+' meteen gekend'));
 d.appendChild(el('p',null,r.miss.size?NN(r.miss.size)+' kwam'+(r.miss.size===1?'':'en')+' terug tot je ze wist. Goed bezig, slaap zacht.':'Sterk. Tijd om te rusten.'));
 const miss=selTerms().filter(x=>r.miss.has(x.id));
 if(miss.length)a.appendChild(btn('pri','Moeilijke nog eens ('+miss.length+')',()=>nightStart(miss)));
 a.appendChild(btn(miss.length?'':'pri','Nieuwe ronde',()=>nightStart()));a.appendChild(btn('','Terug naar de lijst',showList));
 d.appendChild(a);c.appendChild(d);FC=null;side();a.querySelector('.btn').focus({preventScroll:true})}

/* ---------- Examen: enkel de uitleg, alles uit je hoofd ---------- */
let EX=null; // {q, cur, st, done, right, total, wrong:[]}
function examStart(only){const tl=only||selTerms();if(!tl.length)return;view='exam';FC=null;$('sacts').hidden=true;$('sstop').hidden=false;if(window.DSE_FOCUS)DSE_FOCUS.auto();L=null;W=null;$('pick').hidden=true;$('v-terms').hidden=true;$('v-card').hidden=false;
 EX={q:shuf(tl),cur:null,st:null,done:0,right:0,total:tl.length,wrong:[],typed:{}};enext()}
function enext(){EX.cur=EX.q.shift()||null;EX.st=null;if(!EX.cur){eresult();return}edraw()}
function edraw(){const c=$('card');c.className='card';c.innerHTML='';const x=EX.cur;
 const m=el('div','cmeta'),l=el('span');l.append(el('span','step exam','Examen'),' Vraag '+(EX.done+(EX.st?0:1))+' van '+EX.total);m.append(l,el('span','num',EX.right+' juist'));c.appendChild(m);
 const p=el('div','prog'),s=el('span');s.style.width=(100*EX.done/EX.total)+'%';p.appendChild(s);c.appendChild(p);
 c.appendChild(prompt(x));
 typeBox(c,EX.st,x,echeck,enext,()=>{EX.right++;EX.wrong=EX.wrong.filter(y=>y!==x);S.box[x.id]=Math.max(2,S.box[x.id]||0);save();stat();side();enext()},
  ()=>{EX.right--;EX.wrong.push(x);EX.typed[x.id]=EX.st.inp;unmark(x);save();stat();side();enext()});side()}
function echeck(v){const x=EX.cur,r=judge(v,x.q,selTerms(),strict(x));EX.st={inp:v,ok:r.ok,other:r.other,near:r.near};EX.done++;
 if(r.ok){EX.right++;S.box[x.id]=Math.max(2,S.box[x.id]||0)}else{EX.wrong.push(x);EX.typed[x.id]=v;unmark(x)}
 save();stat();edraw()}
function eresult(){S.exam=[EX.right,EX.total];save();side();const c=$('card');c.className='card';c.innerHTML='';const d=el('div','done'),a=el('div','acts');
 const pct=Math.round(100*EX.right/EX.total);d.appendChild(el('div','big',EX.right+'/'+EX.total+' juist'));
 d.appendChild(el('p',null,pct>=80?'Sterk! ('+pct+'%)':pct>=50?'Op weg ('+pct+'%). Oefen je fouten nog eens.':'Nog even studeren ('+pct+'%).'));
 c.appendChild(d);
 if(EX.wrong.length){const wl=el('div','wrong');wl.appendChild(el('h3',null,'Fout ('+EX.wrong.length+')'));EX.wrong.forEach(x=>{const r=el('div','trow'),td=el('div','td');const ty=EX.typed[x.id];if(ty)td.appendChild(el('span','yt','Jij: '+ty));td.append(AB()?x.d||'':x.a);r.append(el('div','tt',AB()?x.a+' = '+x.q:x.q),td);wl.appendChild(r)});c.appendChild(wl);
  const wr=EX.wrong.slice();a.appendChild(btn('pri','Fouten opnieuw examen',()=>examStart(wr)))}
 a.appendChild(btn(EX.wrong.length?'':'pri','Nieuw examen',()=>examStart()));a.appendChild(btn('','Terug naar de lijst',showList));c.appendChild(a);
 a.querySelector('.btn').focus({preventScroll:true})}

$('t-learn').onclick=learnStart;$('t-exam').onclick=()=>examStart();$('t-night').onclick=()=>nightStart();

/* ---------- instellingen ---------- */
function drawSet(){const w=$('s-steps');w.innerHTML='';
 SET.order.forEach((k,i)=>{const r=el('div','srow'),cb=el('input');cb.type='checkbox';cb.id='s-'+k;cb.checked=!!SET.on[k];
  cb.onchange=()=>{SET.on[k]=cb.checked;if(!steps().length||!SET.order.some(x=>SET.on[x])){SET.on[k]=true;cb.checked=true}saveSet();drawSet()};
  const lb=el('label',null,(i+1)+'. '+STEPS[k]);lb.htmlFor=cb.id;
  const up=btn('ico2','↑',()=>{if(i>0){[SET.order[i-1],SET.order[i]]=[SET.order[i],SET.order[i-1]];saveSet();drawSet()}});up.disabled=i===0;up.setAttribute('aria-label',STEPS[k]+' omhoog');
  const dn=btn('ico2','↓',()=>{if(i<SET.order.length-1){[SET.order[i+1],SET.order[i]]=[SET.order[i],SET.order[i+1]];saveSet();drawSet()}});dn.disabled=i===SET.order.length-1;dn.setAttribute('aria-label',STEPS[k]+' omlaag');
  r.append(cb,lb,up,dn);w.appendChild(r)});
 }
$('t-set').onclick=()=>{drawSet();$('sdlg').hidden=false;$('s-close').focus()};
$('s-reset').onclick=()=>{SET=JSON.parse(JSON.stringify(DEF_SET));saveSet();drawSet()};
const closeSet=()=>{$('sdlg').hidden=true;if(sub&&view==='list')side()};
$('s-close').onclick=closeSet;$('sdlg').addEventListener('click',e=>{if(e.target.id==='sdlg')closeSet()});

/* ---------- extra: subnet-trainer ---------- */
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

/* ---------- toetsen ---------- */
document.addEventListener('keydown',e=>{if(!sub||!$('sdlg').hidden)return;
 if(FC&&FC.cur&&!$('v-card').hidden&&(view==='learn'||view==='night')&&$('fpanel').hidden){
  const k=e.key;if(k==='ArrowRight'){e.preventDefault();fanswer(true);return}if(k==='ArrowLeft'||(k==='Tab'&&!e.shiftKey)){e.preventDefault();fanswer(false);return}
  if(k===' '||k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();fflip();return}}
 if(view!=='list'&&!$('v-card').hidden){
  if(e.key==='Tab'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey){let did=true;
   if(view==='learn'&&L&&L.step==='kies'&&L.cur&&!L.ans)kpick('?');else if(W&&W.cur&&!W.st)wcheck('');else if(EX&&EX.cur&&!EX.st)echeck('');else did=false;
   if(did){e.preventDefault();return}}
  if(e.key==='Escape'&&$('fpanel').hidden&&$('sdlg').hidden){e.preventDefault();showList();return}}
 const tg=e.target.tagName;if(tg==='INPUT'||tg==='SELECT'||(tg==='BUTTON'&&e.key==='Enter'))return;
 if(view==='learn'&&L&&L.step==='kies'&&L.cur){if(!L.ans&&['1','2','3','4'].includes(e.key)&&L.opts[+e.key-1])kpick(L.opts[+e.key-1].id);else if(L.ans&&L.ans!==L.cur.id&&e.key==='Enter'){e.preventDefault();knext()}}
 else if(e.key==='Enter'&&W&&W.st){e.preventDefault();wnext()}
 else if(e.key==='Enter'&&EX&&EX.st){e.preventDefault();enext()}});

/* ---------- offline, sync ---------- */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
const on=()=>{$('offline').hidden=navigator.onLine};window.addEventListener('online',on);window.addEventListener('offline',on);on();
/* na synchronisatie: scherm bijwerken zonder je oefening te onderbreken */
window.DSE_REFRESH=()=>{SET=loadSet();if(!sub||location.hash==='#tuin'){route();return}const n=loadState(sub.id);['box','st','sub','exam','ex','code','sqlx','lx'].forEach(k=>{S[k]=n[k]});if(view==='oef'){if(window.DSE_OEF)DSE_OEF.refresh();return}if(view==='code'){if(window.DSE_CODE)DSE_CODE.refresh();return}if(view==='sql'||view==='db'){if(window.DSE_SQL)DSE_SQL.refresh();return}if(view==='lx'||view==='sh'){if(window.DSE_LINUX)DSE_LINUX.refresh();return}stat();if(view==='list')showList();else side()};
if(SY)SY.wire();
route();
$('sstop').onclick=()=>{if(view==='oef'&&window.DSE_OEF)DSE_OEF.stop();else if(view==='code'&&window.DSE_CODE)DSE_CODE.stop();else if((view==='sql'||view==='db')&&window.DSE_SQL)DSE_SQL.stop();else if((view==='lx'||view==='sh')&&window.DSE_LINUX)DSE_LINUX.stop();else showList()};
}
