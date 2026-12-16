/* Linux Essentials: terminal in de browser (gesimuleerde Ubuntu-server uit js/lx/*), nano, oefeningen en een vrije terminal.
   De machine bewaart haar toestand op dit toestel (localStorage dse-lx-vm), net als je eigen VM.
   Oefeningen: s.linux.units = { L03:[ {id,t,q,prep?,sol:[...],check:c=>[[ok,'label'],...] , e?} ] } (zie subjects/linuxessentials-lx.js). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,t,f)=>{const b=el('button','btn'+(c?' '+c:''),t);b.type='button';b.onclick=f;return b};
const fmt=s=>{const f=document.createDocumentFragment();String(s).split(/(`[^`]+`|\*\*[^*]+\*\*|\n)/).forEach(p=>{if(!p)return;if(p==='\n')f.appendChild(el('br'));else if(p[0]==='`')f.appendChild(el('code','ic',p.slice(1,-1)));else if(p.startsWith('**'))f.appendChild(el('b',null,p.slice(2,-2)));else f.appendChild(document.createTextNode(p))});return f};
const LX=()=>window.DSE_LX;
const VMKEY='dse-lx-vm';
let M=null,C=null,R=null,T=null,mode='lx';
/* ---------- de machine (één per toestel) ---------- */
function machine(){if(M)return M;let saved=null;try{saved=JSON.parse(localStorage.getItem(VMKEY)||'null')}catch(e){}M=new (LX().Machine)(saved&&saved.v===1?saved:null);return M}
let saveT=0;function persist(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(VMKEY,JSON.stringify(M.save()))}catch(e){}},300)}
/* ---------- terminal ---------- */
function prompt(m){const X=m.X;const home=X.vars.HOME;let p=X.cwd;if(p===home)p='~';else if(home!=='/'&&p.startsWith(home+'/'))p='~'+p.slice(home.length);return {user:X.cred.user+'@'+LX().DATA.HOST,path:p,sign:X.cred.uid===0?'#':'$'}}
function Terminal(box,opt){opt=opt||{};const m=machine();box.innerHTML='';box.classList.add('lxbox');
 const scr=el('div','lxscr');const line=el('div','lxline');const pr=el('span','lxpr');const inp=el('input','lxin');inp.type='text';inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('autocapitalize','off');inp.setAttribute('aria-label','Linux-terminal: typ een commando en druk op Enter');
 line.append(pr,inp);box.append(scr,line);
 let pending='',busy=false,hi=-1,draft='',asking=null,reading=null,search=null;const log=[];
 const scroll=()=>{box.scrollTop=box.scrollHeight};
 const write=(s,k)=>{if(!s)return;const last=scr.lastChild;if(last&&last.dataset.k===(k||'out')&&!last.dataset.closed){last.textContent+=s}else{const p=el('span','lx-'+(k||'out'));p.dataset.k=k||'out';p.textContent=s;scr.appendChild(p)}log.push({k:k||'out',s});if(log.length>4000)log.splice(0,1000);scroll()};
 const echo=(p,text)=>{const d=el('span','lx-echo');d.dataset.closed='1';if(p.user){d.append(el('span','lx-u',p.user),':',el('span','lx-p',p.path),p.sign+' ')}else d.append(p.raw||'');d.appendChild(document.createTextNode(text+'\n'));scr.appendChild(d);scroll()};
 const setPrompt=()=>{pr.innerHTML='';if(asking){pr.textContent=asking.p;inp.type=asking.secret?'password':'text';return}inp.type='text';if(reading){pr.textContent='';return}if(search){pr.textContent="(reverse-i-search)`"+search.q+"': ";return}if(pending){pr.textContent='> ';return}const p=prompt(m);pr.append(el('span','lx-u',p.user),':',el('span','lx-p',p.path),p.sign+' ')};
 const io={write:(s,k)=>write(s,k==='echo'?'out':k),clear(){scr.innerHTML=''},note(s){const d=el('span','lx-note',s);d.dataset.closed='1';scr.appendChild(d);scroll()},
  ask(p,o){return new Promise(res=>{if(!p){const last=scr.lastChild;if(last&&last.dataset.k==='out'&&!last.dataset.closed&&!/\n$/.test(last.textContent)){const t=last.textContent,i=t.lastIndexOf('\n');p=t.slice(i+1);last.textContent=t.slice(0,i+1);if(!last.textContent)last.remove()}}asking={p,secret:o&&o.secret,res};inp.disabled=false;setPrompt();inp.focus()})},
  readAll(){return new Promise(res=>{reading={buf:'',res};inp.disabled=false;write('','out');setPrompt();if(opt.hint!==false)io.note('Typ je tekst. Druk op Enter voor een nieuwe regel en op Ctrl+D om af te sluiten.');inp.focus()})},
  edit(o){return Nano(box,o)}};
 m.io=io;
 async function exec(text){busy=true;inp.disabled=true;try{await m.run(text)}catch(e){if(e&&e.code==='INCOMPLETE'){/* zou niet mogen */}else write(String(e&&e.message||e)+'\n','err')}busy=false;inp.disabled=false;persist();setPrompt();if(opt.after)opt.after(text);inp.focus();scroll()}
 async function enter(raw){
  if(asking){const a=asking;asking=null;echo({raw:a.p},a.secret?'':raw);inp.value='';if(busy)inp.disabled=true;setPrompt();a.res(raw);return}
  if(reading){write(raw+'\n','in');reading.buf+=raw+'\n';return}
  const p=prompt(m);const text=pending?pending+'\n'+raw:raw;
  if(pending)echo({raw:'> '},raw);else echo(p,raw);
  if(!text.trim()){pending='';setPrompt();return}
  if(!m.complete(text)){pending=text;setPrompt();return}
  pending='';hi=-1;draft='';if(opt.before)opt.before(text);await exec(text)}
 /* plakken met meerdere regels: regel per regel invoeren */
 inp.addEventListener('paste',e=>{const t=(e.clipboardData||window.clipboardData).getData('text');if(!t||!/\n/.test(t))return;e.preventDefault();const lines=t.replace(/\r/g,'').split('\n');if(lines[lines.length-1]==='')lines.pop();const first=inp.value+lines.shift();inp.value='';(async()=>{await enter(first);for(const l of lines){while(busy)await new Promise(r=>setTimeout(r,30));await enter(l)}})()});
 inp.addEventListener('keydown',async e=>{
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(opt.submit)opt.submit();return}
  if(busy&&!asking&&!reading){e.preventDefault();return}
  const H=m.st.hist;
  if(search){if(e.key==='Enter'){e.preventDefault();const v=search.hit||'';search=null;inp.value='';setPrompt();await enter(v);return}
   if(e.key==='Escape'||e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();inp.value=search.hit||'';search=null;setPrompt();return}
   if(e.ctrlKey&&e.key.toLowerCase()==='r'){e.preventDefault();search.from=Math.max(-1,(search.idx==null?H.length:search.idx)-1);find();return}
   if(e.ctrlKey&&e.key.toLowerCase()==='c'){e.preventDefault();search=null;inp.value='';setPrompt();return}
   setTimeout(()=>{search.q=inp.value;search.from=H.length-1;find()},0);return}
  function find(){let i=search.from;for(;i>=0;i--)if(H[i].includes(search.q))break;search.idx=i;search.hit=i>=0?H[i]:'';pr.textContent=(i<0&&search.q?'(failed reverse-i-search)`':"(reverse-i-search)`")+search.q+"': "+(search.hit||'')}
  if(e.key==='Enter'){e.preventDefault();const v=inp.value;inp.value='';await enter(v);return}
  if(e.ctrlKey&&!e.altKey){const k=e.key.toLowerCase();
   if(k==='c'){e.preventDefault();if(asking){const a=asking;asking=null;if(busy)inp.disabled=true;echo({raw:a.p},'^C');setPrompt();a.res('');return}if(reading){const r=reading;reading=null;if(busy)inp.disabled=true;write('^C\n','out');setPrompt();r.res(r.buf);return}const p=prompt(m);echo(pending?{raw:'> '}:p,inp.value+'^C');pending='';inp.value='';setPrompt();return}
   if(k==='d'){e.preventDefault();if(reading){const r=reading;reading=null;if(busy)inp.disabled=true;if(inp.value){r.buf+=inp.value;write(inp.value+'\n','in');inp.value=''}setPrompt();r.res(r.buf);return}if(!inp.value&&!pending&&!asking){await enter('exit')}return}
   if(k==='l'){e.preventDefault();scr.innerHTML='';return}
   if(k==='r'&&!asking&&!reading){e.preventDefault();search={q:'',from:H.length-1};inp.value='';setPrompt();return}
   if(k==='u'){e.preventDefault();inp.value=inp.value.slice(inp.selectionStart);inp.setSelectionRange(0,0);return}
   if(k==='a'){e.preventDefault();inp.setSelectionRange(0,0);return}if(k==='e'){e.preventDefault();inp.setSelectionRange(inp.value.length,inp.value.length);return}}
  if(asking||reading)return;
  if(e.key==='ArrowUp'){e.preventDefault();if(!H.length)return;if(hi<0){draft=inp.value;hi=H.length}hi=Math.max(0,hi-1);inp.value=H[hi];setTimeout(()=>inp.setSelectionRange(inp.value.length,inp.value.length),0);return}
  if(e.key==='ArrowDown'){e.preventDefault();if(hi<0)return;hi++;if(hi>=H.length){hi=-1;inp.value=draft}else inp.value=H[hi];return}
  if(e.key==='Tab'){e.preventDefault();const pos=inp.selectionStart;const left=inp.value.slice(0,pos),right=inp.value.slice(pos);const r=m.complete2(left);
   if(r.opts.length>1&&r.line===left){if(tabbed===left){const p=prompt(m);echo(p,inp.value);write(r.opts.join('  ')+'\n','out')}tabbed=left}else tabbed=null;inp.value=r.line+right;inp.setSelectionRange(r.line.length,r.line.length);return}
  tabbed=null});
 let tabbed=null;
 box.addEventListener('mousedown',e=>{if(e.target===box||e.target===scr)setTimeout(()=>{if(!window.getSelection().toString())inp.focus()},0)});
 setPrompt();
 return {focus:()=>inp.focus(),run:async t=>{for(const l of t.split('\n')){while(busy)await new Promise(r=>setTimeout(r,20));await enter(l)}},set:t=>{inp.value=t;inp.focus()},note:s=>io.note(s),log,clear:()=>{scr.innerHTML=''},busy:()=>busy,el:box}}
/* ---------- nano ---------- */
function Nano(box,o){return new Promise(res=>{const wrap=el('div','nano');const head=el('div','nano-h');head.append(el('span',null,'  GNU nano 7.2'),el('span','nano-f',o.cron?o.path:(o.path||'New Buffer')),el('span',null,''));
 const ta=el('textarea','nano-t');ta.value=o.text||'';ta.spellcheck=false;ta.setAttribute('aria-label','nano-editor');
 const st=el('div','nano-s');const keys=el('div','nano-k');const K=[['^S','Opslaan'],['^O','Wegschrijven'],['^X','Afsluiten'],['^K','Knippen'],['^U','Plakken'],['^F','Zoeken'],['^\\','Vervangen'],['^/','Ga naar regel'],['M-U','Ongedaan']];K.forEach(([a,b])=>{const s=el('span');s.append(el('b',null,a),' '+b);keys.appendChild(s)});
 const ask=el('div','nano-ask');ask.hidden=true;const askL=el('span');const askI=el('input');askI.type='text';ask.append(askL,askI);
 wrap.append(head,ta,ask,st,keys);box.appendChild(wrap);box.classList.add('innano');setTimeout(()=>{ta.focus();ta.setSelectionRange(0,0);ta.scrollTop=0},0);
 let dirty=false,clip='',name=o.path||'';const status=t=>{st.textContent=t?'[ '+t+' ]':''};
 if(o.readonly)status((o.exists?'Read ':'New File; ')+'Bestand is alleen-lezen voor jou. Opslaan lukt niet zonder rechten (sudo nano …).');else if(!o.exists&&o.path)status('New File');
 ta.addEventListener('input',()=>{dirty=true});
 const finish=v=>{box.classList.remove('innano');wrap.remove();res(v)};
 const prompt=(q,def)=>new Promise(r=>{ask.hidden=false;askL.textContent=q;askI.value=def||'';askI.focus();const kd=e=>{if(e.key==='Enter'){e.preventDefault();cleanup();r(askI.value)}else if(e.key==='Escape'||(e.ctrlKey&&e.key.toLowerCase()==='c')){e.preventDefault();cleanup();r(null)}};const cleanup=()=>{askI.removeEventListener('keydown',kd);ask.hidden=true;ta.focus()};askI.addEventListener('keydown',kd)});
 const save=async(askName)=>{let n=name;if(askName||!n){n=await prompt('File Name to Write: ',n);if(n==null){status('Cancelled');return false}}name=n;const r={text:ta.value,name:n};saved=r;dirty=false;status('Wrote '+ta.value.split('\n').length+' lines');return true};
 let saved=null;
 ta.addEventListener('keydown',async e=>{const k=e.key.toLowerCase();
  if(e.altKey&&k==='u'){e.preventDefault();document.execCommand('undo');return}
  if(e.altKey&&k==='d'){e.preventDefault();const t=ta.value;status((t.split('\n').length)+' lines, '+((t.match(/\S+/g)||[]).length)+' words, '+t.length+' characters');return}
  if(!e.ctrlKey&&!e.metaKey)return;
  if(k==='s'){e.preventDefault();await save(false);if(saved)res2();return}
  if(k==='o'){e.preventDefault();await save(true);return}
  if(k==='x'){e.preventDefault();if(dirty){const a=await prompt('Save modified buffer? (Y = ja, N = nee, Esc = annuleren) ','');if(a==null){status('Cancelled');return}if(/^y/i.test(a)){if(!(await save(!name)))return}else if(!/^n/i.test(a))return}finish(saved);return}
  if(k==='k'){e.preventDefault();const v=ta.value,s=ta.selectionStart,en=ta.selectionEnd;if(s!==en){clip=v.slice(s,en);ta.value=v.slice(0,s)+v.slice(en);ta.setSelectionRange(s,s)}else{const ls=v.lastIndexOf('\n',s-1)+1;let le=v.indexOf('\n',s);le=le<0?v.length:le+1;clip=v.slice(ls,le);ta.value=v.slice(0,ls)+v.slice(le);ta.setSelectionRange(ls,ls)}dirty=true;return}
  if(k==='u'){e.preventDefault();const s=ta.selectionStart;ta.setRangeText(clip,s,ta.selectionEnd,'end');dirty=true;return}
  if(k==='f'||k==='w'){e.preventDefault();const q=await prompt('Search: ','');if(!q)return;const i=ta.value.indexOf(q,ta.selectionEnd);const j=i<0?ta.value.indexOf(q):i;if(j<0)status('"'+q+'" not found');else{ta.setSelectionRange(j,j+q.length);status(i<0?'Search Wrapped':'')}return}
  if(k==='\\'){e.preventDefault();const q=await prompt('Search (to replace): ','');if(!q)return;const r=await prompt('Replace with: ','');if(r==null)return;const n=ta.value.split(q).length-1;ta.value=ta.value.split(q).join(r);dirty=true;status('Replaced '+n+' occurrence'+(n===1?'':'s'));return}
  if(k==='/'||k==='_'||k==='-'){e.preventDefault();const q=await prompt('Enter line number, column number: ','');if(!q)return;const [l,c]=q.split(/[ ,]/).map(Number);const L=ta.value.split('\n');let pos=0;for(let i=0;i<Math.min(L.length,(l||1)-1);i++)pos+=L[i].length+1;pos+=Math.max(0,(c||1)-1);ta.setSelectionRange(pos,pos);return}});
 function res2(){/* Ctrl+S: opslaan zonder af te sluiten; schrijf meteen naar de machine via een tussentijdse callback */ if(o.onSave)o.onSave(saved)}
})}
/* ---------- controle-API voor oefeningen ---------- */
function api(m,log){const root={uid:0,gid:0,groups:[0]};const H=LX().H;
 const n=p=>m.node(p.replace(/^~/,'/home/student'));
 const ps=v=>((v&4)?'r':'-')+((v&2)?'w':'-')+((v&1)?'x':'-');
 const c={m,home:'/home/student',cmds:log.cmds,out:log.out.join(''),
  exists:p=>!!n(p),isDir:p=>{const x=n(p);return !!x&&x.t==='d'},isFile:p=>{const x=n(p);return !!x&&x.t==='f'},read:p=>{const x=n(p);return x&&x.t==='f'?x.d||'':null},
  lines:p=>{const t=c.read(p);return t==null?[]:H.lines(t)},
  mode:p=>{const x=n(p);return x?x.m&0o7777:null},perm:p=>{const x=n(p);return x?H.mstr(x).slice(1,10):null},owner:p=>{const x=n(p);return x?m.uname(x.u):null},group:p=>{const x=n(p);return x?m.gname(x.g):null},
  acl:p=>{const x=n(p);return x&&x.acl?x.acl:null},ls:p=>{const x=n(p);return x&&x.t==='d'?Object.keys(x.c):[]},
  user:u=>m.user(u),grp:g=>m.group(g),inGroup:(u,g)=>{const G=m.group(g);return !!G&&G.mem.includes(u)},primary:u=>{const U=m.user(u);return U?m.gname(U.gid):null},
  pw:u=>{const r=m.shadow().find(f=>f[0]===u);return r?r[1]:null},pwIs:(u,p)=>m.pwOk(u,p),
  used:re=>log.cmds.some(l=>re.test(l)),ran:name=>log.cmds.some(l=>l.split(/[;&|]+/).some(p=>p.trim().replace(/^sudo\s+/,'').split(/\s+/)[0]===name)),
  outHas:s=>log.out.join('').includes(s),tryRun:(l,a)=>tryRun(m,l,a),
  canAs:(u,p,op)=>{const U=m.user(u),x=n(p);if(!U||!x)return false;const cr={uid:U.uid,gid:U.gid,groups:[U.gid].concat(m.groups().filter(g=>g.mem.includes(u)).map(g=>g.gid)),user:u};return m.can(x,op,cr)},path:()=>m.X.vars.PATH||'',cwd:()=>m.X.cwd,who:()=>m.X.cred.user,alias:k=>m.X.alias[k],umask:()=>m.X.umask,
  pkg:p=>m.st.pk.includes(p),snap:s=>m.st.sn.some(x=>x.n===s),cron:u=>{const d=n('/var/spool/cron/crontabs/'+(u||'student'));return d?d.d:''},at:()=>m.st.at.slice(),
  gidOf:g=>{const G=m.group(g);return G?G.gid:null},sessGroups:()=>m.X.cred.groups.map(g=>m.gname(g)),
  mkReset:()=>{},attempt:log.cmds.length>0};
 return c}
/* een oefening voorbereiden: prep-commando's stil uitvoeren (als student, of als root met root:true) */
const quietIO=()=>({write(){},clear(){},note(){},ask:async p=>/pass|Pass|wachtw/.test(p)?'pxl':'y',readAll:async()=>'',edit:async()=>null});
async function silent(m,cmds,root){if(!cmds)return;const io0=m.io;m.io=quietIO();if(m._rc)await m._rc;
 const base=m.X;const X=m.subX(base);X.sub=false;if(root)Object.assign(X,{cred:{uid:0,gid:0,groups:[0],user:'root'},cwd:'/root',vars:Object.assign({},X.vars,{HOME:'/root',USER:'root',LOGNAME:'root'})});else X.cwd=X.vars.HOME;
 try{for(const c of [].concat(cmds)){try{await m.execList(m.parse(c,X),X,{out(){},err(){},tty:false,stdin:null})}catch(e){}}}finally{m.io=io0}}
async function prep(t,m){m=m||machine();await silent(m,t.prepRoot,true);await silent(m,t.prep,false);if(m===M)persist()}
/* een commando uitvoeren op een kopie van de machine en de uitvoer teruggeven (voor controles) */
async function tryRun(m,lines,answers){const m2=new (LX().Machine)(JSON.parse(JSON.stringify(m.save())));const ans=(answers||[]).slice();let buf='';
 m2.io={write:(s,k)=>{if(k!=='echo'&&k!=='dim')buf+=s},clear(){},note(){},ask:async p=>{buf+=p;return ans.length?ans.shift():(/pass|Pass/.test(p)?'pxl':'')},readAll:async()=>ans.length?ans.shift():'',edit:async()=>null};
 if(m2._rc)await m2._rc;for(const l of [].concat(lines)){try{await m2.run(l)}catch(e){}}return buf}
const norm=s=>String(s).replace(/\r/g,'').replace(/[ \t]+\n/g,'\n').replace(/\n+$/,'').trim();
async function checks(t,m,log,exp){const c=api(m,log);let list=[];
 if(t.out){if(exp==null)exp=await tryRun(m,t.sol);const want=norm(exp),got=norm(log.out.join(''));list.push([want!==''&&got.includes(want),'De uitvoer van je commando is wat gevraagd werd'])}
 if(t.check)list=list.concat(await t.check(c));return list}
/* ---------- oefeningen: overzicht ---------- */
const S=()=>{const s=C.S();s.lx=s.lx||{sel:[],done:{}};return s.lx};
const U=()=>(C.sub().linux||{}).units||{};
const uname=k=>(C.sub().units||{})[k]||k;
function overview(){R=null;T=null;C.running(false);$('stage').classList.remove('codemode');const w=$('v-lx');w.innerHTML='';const s=S(),cur=s.sel,keys=Object.keys(U());
 const set=v=>{s.sel=v;C.save();overview()};
 const pk=el('section','pick'),ph=el('div','pickhead');ph.appendChild(el('h2',null,'Kies je lessen'));
 const all=keys.length&&keys.every(k=>cur.includes(k)),a=el('button','chip all',all?'Alles uit':'Alles');a.type='button';a.setAttribute('aria-pressed',String(all));a.onclick=()=>set(all?[]:keys.slice());ph.appendChild(a);
 const tasks=keys.filter(k=>cur.includes(k)).flatMap(k=>U()[k]);ph.appendChild(el('span','tnote',tasks.length?tasks.length+' opdrachten':''));pk.appendChild(ph);
 const ch=el('div','chips');keys.forEach(k=>{const on=cur.includes(k),b=el('button','chip');b.type='button';b.setAttribute('aria-pressed',String(on));const d=U()[k].filter(t=>s.done[t.id]&&s.done[t.id].ok).length;
  b.append(el('span','ck',on?'✓':''),uname(k),el('span','cn',d+'/'+U()[k].length));b.onclick=()=>set(on?cur.filter(x=>x!==k):cur.concat(k));ch.appendChild(b)});pk.appendChild(ch);w.appendChild(pk);
 const lp=el('div','tpanel exlist');
 if(!cur.length)lp.appendChild(el('p','tnote','Kies één of meer lessen. Je werkt op een gesimuleerde Ubuntu-server in je browser, ook zonder internet: typ je commando\'s en druk op Enter, zoals via ssh op je eigen VM. Ben je klaar met een opdracht, klik dan op Controleren (of Ctrl+Enter): er wordt gekeken naar wat er echt op de machine staat.'));
 keys.filter(k=>cur.includes(k)).forEach(k=>{lp.appendChild(el('h3','unit',uname(k)));U()[k].forEach(t=>{const d=s.done[t.id],r=el('div','exrow'+(d?(d.ok?' ok':' no'):''));const tx=el('div');tx.append(el('b',null,t.t),el('span',null,t.q.replace(/`/g,'').replace(/\*\*/g,'').slice(0,110)+(t.q.length>110?'…':'')));
  const sc=el('div','exsc');sc.textContent=d?(d.ok?'✓ gelukt':'met oplossing'):'nog niet gedaan';sc.appendChild(btn('small','Start',()=>start([t])));r.append(tx,sc);lp.appendChild(r)})});
 w.appendChild(lp);
 const ac=$('exacts');ac.innerHTML='';const todo=tasks.filter(t=>!(s.done[t.id]&&s.done[t.id].ok));const b1=btn('pri big','Studeren',()=>start(todo.length?todo:tasks));b1.disabled=!tasks.length;const b2=btn('big','Alles opnieuw',()=>start(tasks));b2.disabled=!tasks.length;ac.append(b1,b2);ac.style.gridTemplateColumns='1fr';
 const sd=$('side');sd.innerHTML='';sd.appendChild(el('h2',null,'Voortgang'));keys.forEach(k=>sd.appendChild(C.barRow(uname(k),U()[k].filter(t=>s.done[t.id]&&s.done[t.id].ok).length,U()[k].length)));
 sd.appendChild(el('p','tnote','Je server onthoudt alles wat je doet, ook tussen opdrachten. Loopt er iets vast, zet hem dan terug via de Terminal.'))}
/* ---------- een opdracht ---------- */
function start(list){if(!list.length)return;R={list,i:0,res:[]};C.running(true);if(window.DSE_FOCUS)DSE_FOCUS.auto();$('exacts').hidden=true;$('stage').classList.add('codemode');task()}
const cur=()=>R.list[R.i];
async function task(){const t=cur(),w=$('v-lx');w.innerHTML='';Object.assign(R,{tries:0,ok:false,gaveUp:false,log:{cmds:[],out:[]}});const unit=Object.keys(U()).find(k=>U()[k].includes(t));
 const c=el('div','card codecard lxcard');const mt=el('div','cmeta'),l=el('span');l.append(el('span','step','Linux'),' '+uname(unit)+' · Opdracht '+(R.i+1)+' van '+R.list.length);mt.appendChild(l);c.appendChild(mt);
 const p=el('div','prog'),ps=el('span');ps.style.width=(100*R.i/R.list.length)+'%';p.appendChild(ps);c.appendChild(p);
 c.appendChild(el('h2','ctitle',t.t));const q=el('div','cq');t.q.split('\n\n').forEach(par=>{const pp=el('p');pp.appendChild(fmt(par));q.appendChild(pp)});c.appendChild(q);
 c.appendChild(el('p','tnote','Typ je commando\'s rechts in de terminal en druk op Enter. Klaar? Klik op Controleren of druk Ctrl+Enter.'));
 const fb=el('div','cfb');fb.id='x-fb';c.appendChild(fb);const a=el('div','acts');a.id='x-acts';c.appendChild(a);w.appendChild(c);
 const sd=$('side');sd.innerHTML='';const tw=el('div','lxwin');const th=el('div','pvbar');const ttl=el('span','pvtitle','student@linux-ess: ssh');th.append(el('span','pvdots'),ttl);const tb=el('div');tw.append(th,tb);sd.appendChild(tw);
 await prep(t);R.exp=null;if(t.out){const tt=t;tryRun(machine(),t.sol).then(o=>{if(R&&cur()===tt)R.exp=o})}
 T=Terminal(tb,{submit:()=>submit(),before:x=>{R.log.cmds.push(x)},after:()=>{}});const lg0=T.log.length;R.logStart=lg0;
 acts();setTimeout(()=>T.focus(),0)}
function acts(){const a=$('x-acts');if(!a)return;a.innerHTML='';if(R.ok||R.gaveUp){a.appendChild(btn('pri','Volgende',next));if(R.gaveUp)a.appendChild(btn('','Toch zelf nog proberen',()=>{R.gaveUp=false;acts();$('x-fb').innerHTML='';T.focus()}));return}
 a.appendChild(btn('pri','Controleren (Ctrl+Enter)',submit));
 if(R.tries>=1)a.appendChild(btn(R.tries>=2?'warnb':'','Ik weet het niet: toon oplossing',giveUp));
 a.appendChild(btn('','Overslaan',()=>{R.res.push({t:cur(),ok:false,skip:true});next()}))}
async function submit(){if(!R||R.over||R.busy)return;if(R.ok||R.gaveUp){next();return}const t=cur();const fb=$('x-fb');
 R.log.out=T.log.slice(R.logStart).filter(x=>x.k==='out'||x.k==='err').map(x=>x.s);
 if(!R.log.cmds.length&&!t.noCmd){fb.innerHTML='';const b=el('div','fb no');b.appendChild(el('p',null,'Typ eerst je commando\'s in de terminal en druk op Enter.'));fb.appendChild(b);T.focus();return}
 R.busy=true;let list;try{list=await checks(t,machine(),R.log,R.exp)}catch(e){list=[[false,'Controle mislukt: '+e.message]]}R.busy=false;
 R.tries++;const ok=list.every(x=>x[0]);fb.innerHTML='';
 const box=el('div','fb '+(ok?'ok':'no'));box.appendChild(el('p','fmsg',ok?'Juist! Alles staat zoals gevraagd.':'Nog niet juist. Dit klopt al wel en dit nog niet:'));
 const ul=el('ul','checks');list.forEach(([v,txt])=>{const li=el('li',v?'ok':'no');li.append(el('span','ci',v?'✓':'✗'));li.appendChild(fmt(txt));ul.appendChild(li)});box.appendChild(ul);
 if(ok){R.ok=true;if(t.e){const p=el('p');p.appendChild(fmt(t.e));box.appendChild(p)}R.res.push({t,ok:true,tries:R.tries});save(t,true)}else if(R.tries>=2&&t.hint){const p=el('p','tnote');p.appendChild(fmt('Tip: '+t.hint));box.appendChild(p)}
 fb.appendChild(box);acts();if(!ok)T.focus()}
function save(t,ok){const d=S().done,o=d[t.id];d[t.id]={ok:ok||!!(o&&o.ok),t:Date.now(),n:((o&&o.n)||0)+1};C.save()}
function giveUp(){const t=cur();R.gaveUp=true;R.res.push({t,ok:false,tries:R.tries,sol:true});save(t,false);const fb=$('x-fb');fb.innerHTML='';
 const box=el('div','fb sol');box.appendChild(el('p',null,'Een mogelijke oplossing:'));box.appendChild(el('pre','code',t.sol.join('\n')));if(t.e){const p=el('p','tnote');p.appendChild(fmt(t.e));box.appendChild(p)}
 box.appendChild(btn('','Typ ze in de terminal',async()=>{await T.run(t.sol.join('\n'));T.focus()}));fb.appendChild(box);acts()}
function next(){R.i++;if(R.i>=R.list.length)result();else task()}
function result(){C.running('done');T=null;$('stage').classList.remove('codemode');const w=$('v-lx');w.innerHTML='';const n=R.list.length;
 const last=t=>[...R.res].reverse().find(x=>x.t===t);const ok=R.list.filter(t=>(last(t)||{}).ok).length;
 const c=el('div','card exres');const top=el('div','done');top.append(el('div','tick '+(ok===n?'':'bad'),ok===n?'✓':'…'),el('div','big',ok+'/'+n),el('p',null,'opdrachten zelf opgelost'));c.appendChild(top);
 const l=el('div','exwrong');l.appendChild(el('h3',null,'Overzicht'));R.list.forEach(t=>{const r=last(t),d=el('div','exw'+(r&&r.ok?' good':''));d.append(el('div','exwq',t.t),el('div',r&&r.ok?'rt':'yt',!r?'niet gedaan':r.skip?'overgeslagen':r.ok?'✓ gelukt'+(r.tries>1?' na '+r.tries+' pogingen':''):'opgegeven, oplossing bekeken'));if(!(r&&r.ok))d.appendChild(el('pre','code',t.sol.join('\n')));l.appendChild(d)});c.appendChild(l);
 const a=el('div','acts');const bad=R.list.filter(t=>!(last(t)||{}).ok);if(bad.length)a.appendChild(btn('pri','Niet gelukte opnieuw proberen',()=>start(bad)));a.appendChild(btn(bad.length?'':'pri','Terug naar het overzicht',overview));c.appendChild(a);w.appendChild(c);
 R=Object.assign({},R,{over:true});const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Resultaat'));s.appendChild(C.barRow('Zelf opgelost',ok,n))}
/* ---------- vrije terminal ---------- */
function shell(){R=null;C.running(false);$('exacts').hidden=true;$('stage').classList.remove('codemode');const w=$('v-lx');w.innerHTML='';
 const c=el('div','card lxshell');c.appendChild(el('h2','ctitle','Terminal'));const q=el('p','cq');q.appendChild(fmt('Een Ubuntu-server in je browser, ook zonder internet. Probeer gerust alles: `ls -la`, `sudo apt install tree`, `nano script.sh`, `sudo useradd -m jan`, … Het wachtwoord van student is `pxl`. Tab vult aan, ↑ haalt vorige commando\'s terug, Ctrl+R zoekt in je geschiedenis, Ctrl+L maakt het scherm leeg.'));c.appendChild(q);
 const tw=el('div','lxwin tall');const th=el('div','pvbar');th.append(el('span','pvdots'),el('span','pvtitle','student@linux-ess: ssh'));const tb=el('div');tw.append(th,tb);c.appendChild(tw);
 const a=el('div','acts');let armed=false;const rb=btn('','Server terugzetten naar een verse installatie',()=>{if(!armed){armed=true;rb.textContent='Zeker? Alles op de server wordt gewist';rb.classList.add('warnb');setTimeout(()=>{armed=false;rb.textContent='Server terugzetten naar een verse installatie';rb.classList.remove('warnb')},4000);return}machine().reset();persist();T=Terminal(tb,{});T.note('De server is teruggezet naar een verse installatie van Ubuntu 24.04.');T.focus();armed=false;rb.textContent='Server terugzetten naar een verse installatie';rb.classList.remove('warnb')});a.appendChild(rb);c.appendChild(a);
 w.appendChild(c);
 const sd=$('side');sd.innerHTML='';sd.appendChild(el('h2',null,'Handig'));[['pwd','waar ben ik?'],['ls -la','alles tonen, ook verborgen'],['cd ~','naar je homefolder'],['man ls','handleiding van ls (q = stoppen)'],['sudo !!','vorig commando als root'],['history','eerdere commando\'s'],['nano bestand','teksteditor (Ctrl+S, Ctrl+X)'],['cat /etc/passwd','gebruikers'],['id','jouw groepen'],['exit','uitloggen en opnieuw inloggen']].forEach(([k,v])=>{const p=el('p','lxtip');p.append(el('code','ic',k),' '+v);p.onclick=()=>{if(T){T.set(k);}};sd.appendChild(p)});
 T=Terminal(tb,{});T.note('Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-49-generic x86_64) · offline oefenserver');setTimeout(()=>T.focus(),0)}
function stop(){if(mode==='sh')shell();else overview()}
window.DSE_LINUX={checks,tryRun,silent,open(ctx,m){C=ctx;mode=m||'lx';if(mode==='sh')shell();else overview()},stop,refresh(){if(mode==='lx'&&(!R||R.over))overview()},api,prep,machine:()=>machine(),reset:()=>{machine().reset();persist()},api};
document.addEventListener('keydown',e=>{if(!R||R.over||!$('v-lx')||$('v-lx').hidden)return;if(e.key==='Escape'&&$('fpanel').hidden&&!document.querySelector('.nano')){e.preventDefault();stop()}});
})();
