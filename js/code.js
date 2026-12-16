/* Code-oefeningen: links de opdracht en je code, rechts een klein browservenster met het resultaat.
   Werkt volledig offline: de preview is een iframe met srcdoc, de controle gebeurt in de pagina zelf. */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,t,f)=>{const b=el('button','btn '+c,t);b.type='button';b.onclick=f;return b};
let C=null,R=null,Q=[];
const sub=()=>C.sub(),U=()=>sub().code.units;
function st(){const S=C.S();S.code=S.code||{};S.code.done=S.code.done||{};if(!Array.isArray(S.code.sel))S.code.sel=[];return S.code}
const fmt=t=>{const f=document.createDocumentFragment();String(t).split(/(`[^`]+`)/).forEach(p=>{if(/^`.+`$/.test(p))f.appendChild(el('code',null,p.slice(1,-1)));else f.appendChild(document.createTextNode(p))});return f};
const uname=k=>sub().units[k]||k;

/* ---------- overzicht ---------- */
function overview(){R=null;C.running(false);document.getElementById('stage').classList.remove('codemode');
 const w=$('v-code');w.innerHTML='';const s=st(),cur=s.sel,keys=Object.keys(U());
 const set=v=>{s.sel=v;C.save();overview()};
 const pk=el('section','pick'),ph=el('div','pickhead');ph.appendChild(el('h2',null,'Kies je hoofdstukken'));
 const all=keys.every(k=>cur.includes(k)),a=el('button','chip all',all?'Alles uit':'Alles');a.type='button';a.setAttribute('aria-pressed',String(all));a.onclick=()=>set(all?[]:keys.slice());ph.appendChild(a);
 const tasks=keys.filter(k=>cur.includes(k)).flatMap(k=>U()[k]);ph.appendChild(el('span','tnote',tasks.length?tasks.length+' opdrachten':''));pk.appendChild(ph);
 const ch=el('div','chips');keys.forEach(k=>{const on=cur.includes(k),b=el('button','chip');b.type='button';b.setAttribute('aria-pressed',String(on));
  const d=U()[k].filter(t=>s.done[t.id]&&s.done[t.id].ok).length;b.append(el('span','ck',on?'✓':''),uname(k),el('span','cn',d+'/'+U()[k].length));b.onclick=()=>set(on?cur.filter(x=>x!==k):cur.concat(k));ch.appendChild(b)});
 pk.appendChild(ch);w.appendChild(pk);
 const lp=el('div','tpanel exlist');
 if(!cur.length)lp.appendChild(el('p','tnote','Kies één of meer hoofdstukken. Bij elke opdracht schrijf je HTML of CSS; rechts zie je meteen wat de browser ervan maakt. Klopt het niet, dan zie je wat er nog mist en waarom. Alles werkt ook zonder internet.'));
 keys.filter(k=>cur.includes(k)).forEach(k=>{lp.appendChild(el('h3','unit',uname(k)));U()[k].forEach(t=>{const d=s.done[t.id],r=el('div','exrow'+(d?(d.ok?' ok':' no'):''));
  const tx=el('div');tx.append(el('b',null,t.t),el('span',null,t.mode==='css'?'CSS':'HTML'));const sc=el('div','exsc');sc.textContent=d?(d.ok?'✓ gelukt':'met oplossing'):'nog niet gedaan';
  sc.appendChild(btn('small','Start',()=>{Q=[];start([t])}));r.append(tx,sc);lp.appendChild(r)})});
 w.appendChild(lp);
 const ac=$('exacts');ac.innerHTML='';const todo=tasks.filter(t=>!(s.done[t.id]&&s.done[t.id].ok));
 const b1=btn('pri big','Studeren',()=>start(todo.length?todo:tasks));b1.disabled=!tasks.length;b1.title=todo.length?todo.length+' nog niet gelukt':'alles al gelukt, je doet ze opnieuw';
 const b2=btn('big','Alles opnieuw',()=>start(tasks));b2.disabled=!tasks.length;ac.append(b1,b2);ac.style.gridTemplateColumns='1fr';
 side()}
function side(){const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Voortgang'));const d=st().done;
 Object.keys(U()).forEach(k=>s.appendChild(C.barRow(uname(k),U()[k].filter(t=>d[t.id]&&d[t.id].ok).length,U()[k].length)));
 s.appendChild(el('p','keyhint','Ctrl+Enter controleren · Tab springt in · Esc stoppen'))}

/* ---------- opdracht ---------- */
const WIDTHS=[['Gsm',375],['Tablet',768],['Desktop',0]];
let pw=0,timer=null;
function start(list){if(!list.length)return;R={list,i:0,res:[]};C.running(true);if(window.DSE_FOCUS)DSE_FOCUS.auto();$('exacts').hidden=true;
 document.getElementById('stage').classList.add('codemode');task()}
function cur(){return R.list[R.i]}
function task(){const t=cur(),w=$('v-code');w.innerHTML='';R.tries=0;R.sol=false;R.ok=false;
 const unit=Object.keys(U()).find(k=>U()[k].includes(t));
 const c=el('div','card codecard');const m=el('div','cmeta'),l=el('span');l.append(el('span','step',t.mode==='css'?'CSS':'HTML'),' '+uname(unit)+' · Opdracht '+(R.i+1)+' van '+R.list.length);m.append(l);c.appendChild(m);
 const p=el('div','prog'),ps=el('span');ps.style.width=(100*R.i/R.list.length)+'%';p.appendChild(ps);c.appendChild(p);
 c.appendChild(el('h2','ctitle',t.t));const q=el('p','cq');q.appendChild(fmt(t.q));c.appendChild(q);
 if(t.mode==='css'){const d=el('details','chtml');d.appendChild(el('summary',null,'Bekijk de HTML van de pagina'));d.appendChild(el('pre','code ro',t.html));c.appendChild(d)}
 const lab=el('div','edlab',t.mode==='css'?'Jouw CSS':'Jouw HTML');c.appendChild(lab);
 const ed=el('textarea','editor');ed.id='c-ed';ed.spellcheck=false;ed.setAttribute('autocapitalize','off');ed.setAttribute('autocomplete','off');ed.value=(R.saved&&R.saved[t.id])||t.start||'';
 ed.rows=Math.min(22,Math.max(10,ed.value.split('\n').length+3));c.appendChild(ed);
 const fb=el('div','cfb');fb.id='c-fb';c.appendChild(fb);
 const a=el('div','acts');a.id='c-acts';c.appendChild(a);w.appendChild(c);
 ed.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>render(),250);(R.saved=R.saved||{})[t.id]=ed.value});
 ed.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();const s=ed.selectionStart,en=ed.selectionEnd;ed.setRangeText('  ',s,en,'end');ed.dispatchEvent(new Event('input'))}
  else if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey){const s=ed.selectionStart,line=ed.value.slice(0,s).split('\n').pop(),ind=line.match(/^\s*/)[0]+(/[{>]$/.test(line.trim())&&!/<\//.test(line.split('>').slice(-2)[0]||'')?'  ':'');e.preventDefault();ed.setRangeText('\n'+ind,s,ed.selectionEnd,'end');ed.dispatchEvent(new Event('input'))}
  else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();check()}});
 acts();preview();render();setTimeout(()=>ed.focus({preventScroll:true}),0)}
function acts(){const a=$('c-acts');a.innerHTML='';
 if(R.ok){a.appendChild(btn('pri','Volgende (Ctrl+Enter)',next))}
 else{a.appendChild(btn('pri','Controleer (Ctrl+Enter)',check));a.appendChild(btn(R.tries>=2?'warnb':'','Toon oplossing',showSol));a.appendChild(btn('','Overslaan',()=>{R.res.push({t:cur(),ok:false,skip:true});next()}))}}
/* preview rechts */
function preview(){const s=$('side');s.innerHTML='';const box=el('div','pv');
 const bar=el('div','pvbar');bar.appendChild(el('span','pvdots'));WIDTHS.forEach(([n,v])=>{const b=el('button','dur',n);b.type='button';b.setAttribute('aria-pressed',String(pw===v));b.onclick=()=>{pw=v;bar.querySelectorAll('.dur').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));size()};bar.appendChild(b)});
 const wrap=el('div','pvwrap');const f=document.createElement('iframe');f.id='c-frame';f.title='Voorbeeld';f.setAttribute('sandbox','allow-same-origin');wrap.appendChild(f);box.append(bar,wrap);
 s.appendChild(box);size()}
function size(){const f=$('c-frame');if(!f)return;f.style.width=pw?pw+'px':'100%';f.parentNode.classList.toggle('fixedw',!!pw)}
function docOf(t,code){if(t.mode==='css'){return '<!doctype html><html lang="nl"><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif}</style><style id="user">'+code+'</style></head><body>'+t.html+'</body></html>'}
 return code}
function render(){const t=cur(),f=$('c-frame');if(!f||!t)return Promise.resolve();const code=$('c-ed').value;
 return new Promise(res=>{f.onload=()=>res();f.srcdoc=docOf(t,code)||'<!doctype html><p style="color:#999;font:14px sans-serif">Typ links je code…</p>'})}
/* controleren */
function helpers(doc,code,t){const win=doc.defaultView,frame=$('c-frame');
 const q=s=>doc.querySelector(s),n=s=>doc.querySelectorAll(s).length,has=s=>!!q(s),txt=s=>(q(s)?q(s).textContent.replace(/\s+/g,' ').trim():''),attr=(s,a)=>q(s)?q(s).getAttribute(a):null;
 const css=(s,p)=>{const e=q(s);if(!e)throw new Error('missing '+s);return win.getComputedStyle(e).getPropertyValue(p)};
 const px=(s,p)=>parseFloat(css(s,p));
 const probe=v=>{const e=doc.createElement('span');e.style.color=v;doc.body.appendChild(e);const c=win.getComputedStyle(e).color;e.remove();return c};
 const rgbOf=c=>{const m=String(c).match(/[\d.]+/g)||[];return [+m[0],+m[1],+m[2],m[3]==null?1:+m[3]]};
 const isCol=(s,p,v)=>{const a=rgbOf(css(s,p)),b=rgbOf(probe(v));return a.every((x,i)=>Math.abs(x-b[i])<(i===3?0.02:2))};
 const w=v=>{frame.style.width=v+'px';doc.documentElement.offsetWidth;return true};
 const rules=sh=>{let out=[];try{for(const r of sh.cssRules)out.push(r)}catch(e){}return out};
 const all=()=>[...doc.styleSheets].flatMap(rules);
 const hoverRule=(s,p,v)=>all().some(r=>r.selectorText&&/:hover/.test(r.selectorText)&&r.selectorText.split(',').some(x=>{try{return x.includes(':hover')&&q(s).matches(x.replace(/:hover/g,''))}catch(e){return false}})&&r.style.getPropertyValue(p)&&rgbOf(probe(r.style.getPropertyValue(p))).every((x,i)=>Math.abs(x-rgbOf(probe(v))[i])<2));
 const printHides=s=>all().some(r=>r.media&&/print/.test(r.media.mediaText)&&rules(r).some(x=>{try{return q(s).matches(x.selectorText)&&x.style.display==='none'}catch(e){return false}}));
 const src=code.replace(/<!--[^]*?-->|\/\*[^]*?\*\//g,'').toLowerCase();
 return {doc,q,n,has,txt,attr,css,px,isCol,rgbOf,w,hoverRule,printHides,src,code,CSS:window.CSS}}
async function check(){if(R.ok){next();return}const t=cur(),code=$('c-ed').value;await render();const f=$('c-frame'),doc=f.contentDocument;
 const H=helpers(doc,code,t),names=Object.keys(H),vals=names.map(k=>H[k]);const res=[];
 for(const [test,msg] of t.checks){let ok=false;try{ok=!!new Function(...names,'return ('+test+')')(...vals)}catch(e){ok=false}res.push({ok,msg});size();doc.documentElement.offsetWidth}
 size();R.tries++;const good=res.every(r=>r.ok);const fb=$('c-fb');fb.innerHTML='';
 const box=el('div','fb '+(good?'ok':'no'));
 if(good){R.ok=true;box.appendChild(el('p',null,R.sol?'Klopt nu, maar je hebt de oplossing bekeken.':'Juist! Alles klopt.'));if(t.e)box.appendChild(el('p',null,t.e));R.res.push({t,ok:!R.sol,tries:R.tries,sol:R.sol});save(t,!R.sol)}
 else{const first=res.find(r=>!r.ok);box.appendChild(el('p',null,'Nog niet: '+res.filter(r=>r.ok).length+' van '+res.length+' in orde.'));const p=el('p','fmsg');p.appendChild(fmt(first.msg.replace(/"/g,'"')));box.appendChild(p);
  if(R.tries>=2)box.appendChild(el('p','tnote','Lukt het niet? Bekijk de oplossing.'))}
 const ul=el('ul','checks');res.forEach(r=>{const li=el('li',r.ok?'ok':'no');li.append(el('span','ci',r.ok?'✓':'✗'));li.appendChild(fmt(r.msg));ul.appendChild(li)});box.appendChild(ul);
 fb.appendChild(box);acts();if(good)setTimeout(()=>{const b=$('c-acts').querySelector('.pri');b&&b.focus({preventScroll:true})},0)}
function save(t,ok){const d=st().done,o=d[t.id];d[t.id]={ok:ok||!!(o&&o.ok),t:Date.now(),n:((o&&o.n)||0)+1};C.save()}
function showSol(){const t=cur();R.sol=true;const fb=$('c-fb');const box=el('div','fb sol');box.appendChild(el('p',null,'Een mogelijke oplossing:'));box.appendChild(el('pre','code',t.sol));
 if(t.e)box.appendChild(el('p','tnote',t.e));box.appendChild(btn('','Neem over in de editor',()=>{const ed=$('c-ed');ed.value=t.sol;ed.dispatchEvent(new Event('input'));ed.focus()}));fb.innerHTML='';fb.appendChild(box)}
function next(){R.i++;if(R.i>=R.list.length)result();else task()}
function result(){C.running('done');document.getElementById('stage').classList.remove('codemode');const w=$('v-code');w.innerHTML='';const n=R.list.length,ok=R.res.filter(r=>r.ok).length;
 const c=el('div','card exres');const top=el('div','done');top.append(el('div','tick '+(ok===n?'':'bad'),ok===n?'✓':'…'),el('div','big',ok+'/'+n),el('p',null,'opdrachten zelf opgelost'));c.appendChild(top);
 const l=el('div','exwrong');l.appendChild(el('h3',null,'Overzicht'));R.list.forEach(t=>{const r=R.res.find(x=>x.t===t),d=el('div','exw'+(r&&r.ok?' good':''));d.append(el('div','exwq',t.t),el('div',r&&r.ok?'rt':'yt',!r?'niet gedaan':r.skip?'overgeslagen':r.ok?'✓ gelukt'+(r.tries>1?' na '+r.tries+' pogingen':''):'met de oplossing'));l.appendChild(d)});c.appendChild(l);
 const a=el('div','acts');const bad=R.list.filter(t=>!(R.res.find(x=>x.t===t)||{}).ok);if(bad.length)a.appendChild(btn('pri','Niet gelukte opnieuw',()=>start(bad)));a.appendChild(btn(bad.length?'':'pri','Terug naar het overzicht',overview));c.appendChild(a);w.appendChild(c);
 R=Object.assign({},R,{over:true});const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Resultaat'));s.appendChild(C.barRow('Zelf opgelost',ok,n))}
function stop(){clearTimeout(timer);overview()}
document.addEventListener('keydown',e=>{if(!R||R.over||$('v-code').hidden)return;if(e.key==='Escape'&&$('fpanel').hidden){e.preventDefault();stop()}
 else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.id!=='c-ed'){e.preventDefault();check()}});
window.DSE_CODE={open(ctx){C=ctx;overview()},stop,refresh(){if(!R||R.over)overview()}};
}
