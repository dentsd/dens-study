/* SQL-oefeningen en SQL-venster: een echte PostgreSQL (PGlite) draait offline in je browser.
   Oefeningen: je resultaat wordt vergeleken met het resultaat van de voorbeeldoplossing op dezelfde databank. */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,t,f)=>{const b=el('button','btn '+c,t);b.type='button';b.onclick=f;return b};
const fmt=t=>{const f=document.createDocumentFragment();String(t).split(/(`[^`]+`)/).forEach(p=>{if(/^`.+`$/.test(p))f.appendChild(el('code','ic',p.slice(1,-1)));else if(p)f.appendChild(document.createTextNode(p))});return f};
let C=null,R=null,mode='sql',timer=null;
const sub=()=>C.sub(),U=()=>sub().sql.units,uname=k=>sub().units[k]||k;
function st(){const S=C.S();S.sqlx=S.sqlx||{};S.sqlx.done=S.sqlx.done||{};if(!Array.isArray(S.sqlx.sel))S.sqlx.sel=[];return S.sqlx}

/* ---------- databank ---------- */
let DB=null,SEED=null,booting=null;
const RAW={},ID=x=>x;for(let o=16;o<5000;o++)RAW[o]=ID;
const OPT={rowMode:'array',parsers:RAW};
async function boot(){if(DB)return DB;if(booting)return booting;
 booting=(async()=>{status('PostgreSQL wordt geladen… (de eerste keer duurt dit even, daarna werkt het offline)');
  const [{PGlite},seed]=await Promise.all([import(new URL('lib/pglite/index.js',location.href).href),fetch(sub().sql.seed).then(r=>r.text())]);
  SEED=seed;const db=new PGlite();await db.waitReady;await db.exec("SET datestyle TO 'ISO, DMY'; SET lc_messages TO 'C';").catch(()=>{});await db.exec(SEED);DB=db;status('');return db})();
 return booting}
async function reset(setup){const db=await boot();try{await db.exec('ROLLBACK')}catch(e){}
 await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');await db.exec(SEED);if(setup)await db.exec(setup)}
function status(t){const s=document.querySelector('.sqlstatus');if(s){s.textContent=t;s.hidden=!t}}
/* psql-commando's: \d, \dt, \d tabel */
async function meta(cmd){const m=cmd.trim().match(/^\\(\w+)\+?\s*(\S*)/);if(!m)return {msg:'Onbekend commando'};const [,c,arg]=m;
 if(c==='dt'||(c==='d'&&!arg)){const r=await DB.exec("SELECT table_name AS \"Naam\", 'tabel' AS \"Type\" FROM information_schema.tables WHERE table_schema='public' ORDER BY 1",OPT);return Object.assign(r[0],{title:'Lijst van tabellen'})}
 if(c==='d'){const t=arg.replace(/;$/,'').toLowerCase();const r=await DB.exec(`SELECT column_name AS "Kolom", CASE WHEN data_type IN ('character varying','character') THEN (CASE data_type WHEN 'character' THEN 'character' ELSE 'character varying' END)||'('||character_maximum_length||')' WHEN data_type='numeric' AND numeric_precision IS NOT NULL THEN 'numeric('||numeric_precision||','||numeric_scale||')' ELSE data_type END AS "Type", CASE WHEN is_nullable='NO' THEN 'not null' ELSE '' END AS "Nullable", COALESCE(column_default, CASE WHEN is_identity='YES' THEN 'generated always as identity' END,'') AS "Default" FROM information_schema.columns WHERE table_schema='public' AND table_name='${t.replace(/'/g,"''")}' ORDER BY ordinal_position`,OPT);
  if(!r[0].rows.length)return {err:'Did not find any relation named "'+arg+'".'};
  const k=await DB.exec(`SELECT conname AS "Constraint", CASE contype WHEN 'p' THEN 'PRIMARY KEY' WHEN 'f' THEN 'FOREIGN KEY' WHEN 'u' THEN 'UNIQUE' WHEN 'c' THEN 'CHECK' ELSE contype::text END AS "Soort", pg_get_constraintdef(oid) AS "Definitie" FROM pg_constraint WHERE conrelid='public.${t}'::regclass AND contype<>'n' ORDER BY 2,1`,OPT);
  return [Object.assign(r[0],{title:'Tabel "public.'+t+'"'}),Object.assign(k[0],{title:'Constraints'})]}
 if(c==='q')return {msg:'Hier hoef je niet af te sluiten 🙂'};
 if(c==='e')return {msg:'\\e opent in psql de editor. Hier typ je gewoon in het venster.'};
 return {msg:'Het commando \\'+c+' wordt hier niet ondersteund. Wel: \\d, \\dt en \\d tabelnaam.'}}
/* code uitvoeren: SQL en \-commando's door elkaar */
async function run(code){await boot();const out=[];const parts=[];let buf=[];
 code.split('\n').forEach(l=>{if(/^\s*\\/.test(l)){if(buf.join('').trim())parts.push({sql:buf.join('\n')});buf=[];parts.push({meta:l})}else buf.push(l)});if(buf.join('').trim())parts.push({sql:buf.join('\n')});
 for(const p of parts){try{if(p.meta){const r=await meta(p.meta);[].concat(r).forEach(x=>out.push(x))}else{const r=await DB.exec(p.sql,OPT);r.forEach(x=>out.push(x))}}catch(e){out.push({err:e.message,pos:e.position,sql:p.sql});break}}
 return out}
/* hulp bij foutmeldingen */
function hint(m){const r=[[/column "([^"]+)" does not exist/,(x,c)=>'De kolom '+c+' bestaat niet. Controleer de spelling en de tabel. Tekst zet je tussen enkele quotes (\'tekst\'); dubbele quotes zijn voor namen.'],
 [/relation "([^"]+)" does not exist/,(x,t)=>'De tabel '+t+' bestaat niet. Bekijk de tabellen met \\dt.'],
 [/must appear in the GROUP BY clause/,()=>'Elke kolom in SELECT zonder groepfunctie moet ook in GROUP BY staan.'],
 [/aggregate functions are not allowed in WHERE/,()=>'Een groepfunctie mag niet in WHERE: gebruik HAVING.'],
 [/more than one row returned by a subquery/,()=>'De subquery geeft meerdere rijen terug. Gebruik IN (of ANY/ALL) in plaats van =.'],
 [/column reference "([^"]+)" is ambiguous/,(x,c)=>'De kolom '+c+' komt in meerdere tabellen voor. Zet er een tabelalias voor, bv. e.'+c+'.'],
 [/syntax error at or near "([^"]*)"/,(x,w)=>'Syntaxfout bij "'+w+'". Kijk naar komma\'s, haakjes, quotes en de volgorde van de clausules (SELECT – FROM – WHERE – GROUP BY – HAVING – ORDER BY).'],
 [/syntax error at end of input/,()=>'De query is niet af: ontbreekt er iets op het einde (een haakje, een quote)?'],
 [/function (\w+)\(([^)]*)\) does not exist/,(x,f,a)=>'De functie '+f+' bestaat niet voor deze types ('+a+'). Zet eventueel om met ::text of TO_CHAR.'],
 [/operator does not exist: (.+)/,(x,o)=>'Je vergelijkt verschillende types ('+o+'). Tekst hoort tussen enkele quotes; zet om met TO_DATE, TO_NUMBER of ::.'],
 [/invalid input syntax for type (\w+)/,(x,t)=>'Deze waarde past niet in type '+t+'. Controleer het formaat.'],
 [/division by zero/,()=>'Delen door nul kan niet.'],
 [/violates foreign key constraint "([^"]+)"/,(x,c)=>'Foreign key '+c+': de waarde bestaat niet in de andere tabel, of er verwijzen nog rijen naar deze rij.'],
 [/violates unique constraint "([^"]+)"/,(x,c)=>'Unique/primary key '+c+': deze waarde bestaat al.'],
 [/violates not-null constraint/,()=>'Deze kolom mag niet leeg zijn (NOT NULL).'],
 [/violates check constraint "([^"]+)"/,(x,c)=>'De waarde voldoet niet aan de CHECK-constraint '+c+'.'],
 [/already exists/,()=>'Dit bestaat al. Gebruik eventueel DROP TABLE IF EXISTS eerst.'],
 [/cannot insert a non-DEFAULT value into column/,()=>'Een GENERATED ALWAYS AS IDENTITY-kolom vul je niet zelf in: laat ze weg of gebruik DEFAULT.'],
 [/current transaction is aborted/,()=>'Er ging eerder in de transactie iets fout. Gebruik ROLLBACK.']];
 for(const [re,f] of r){const x=m.match(re);if(x)return f(...x)}return ''}

/* ---------- weergave van resultaten ---------- */
function table(res,max){const wrap=el('div','rtable');const t=el('table');const th=el('tr');(res.fields||[]).forEach(f=>th.appendChild(el('th',null,f.name)));const thead=el('thead');thead.appendChild(th);t.appendChild(thead);
 const tb=el('tbody');(res.rows||[]).slice(0,max||300).forEach(r=>{const tr=el('tr');r.forEach(v=>{const td=el('td',v==null?'nul':'',v==null?'NULL':String(v));if(v!=null&&/^-?[\d.]+$/.test(String(v)))td.className='num';tr.appendChild(td)});tb.appendChild(tr)});t.appendChild(tb);wrap.appendChild(t);return wrap}
function showResults(box,out,extra){box.innerHTML='';if(!out.length){box.appendChild(el('p','tnote','Geen resultaat.'));return}
 out.forEach(r=>{if(r.err){const e=el('div','sqlerr');e.appendChild(el('b',null,'ERROR: '));e.appendChild(document.createTextNode(r.err));const h=hint(r.err);if(h)e.appendChild(el('p',null,h));box.appendChild(e);return}
  if(r.msg){box.appendChild(el('p','tnote',r.msg));return}
  if(r.title)box.appendChild(el('h4','rtitle',r.title));
  if(r.fields&&r.fields.length){box.appendChild(table(r));box.appendChild(el('p','rcount','('+r.rows.length+(r.rows.length===1?' rij)':' rijen)')+(r.rows.length>300?' · eerste 300 getoond':'')))}
  else if(r.affectedRows!=null)box.appendChild(el('p','rmsg','OK'+(r.affectedRows?' · '+r.affectedRows+(r.affectedRows===1?' rij':' rijen')+' aangepast':'')))});
 if(extra)box.appendChild(extra)}

/* ---------- overzicht oefeningen ---------- */
function overview(){R=null;C.running(false);$('stage').classList.remove('codemode');const w=$('v-sql');w.innerHTML='';const s=st(),cur=s.sel,keys=Object.keys(U());
 const set=v=>{s.sel=v;C.save();overview()};
 const pk=el('section','pick'),ph=el('div','pickhead');ph.appendChild(el('h2',null,'Kies je hoofdstukken'));
 const all=keys.every(k=>cur.includes(k)),a=el('button','chip all',all?'Alles uit':'Alles');a.type='button';a.setAttribute('aria-pressed',String(all));a.onclick=()=>set(all?[]:keys.slice());ph.appendChild(a);
 const tasks=keys.filter(k=>cur.includes(k)).flatMap(k=>U()[k]);ph.appendChild(el('span','tnote',tasks.length?tasks.length+' opdrachten':''));pk.appendChild(ph);
 const ch=el('div','chips');keys.forEach(k=>{const on=cur.includes(k),b=el('button','chip');b.type='button';b.setAttribute('aria-pressed',String(on));const d=U()[k].filter(t=>s.done[t.id]&&s.done[t.id].ok).length;
  b.append(el('span','ck',on?'✓':''),uname(k),el('span','cn',d+'/'+U()[k].length));b.onclick=()=>set(on?cur.filter(x=>x!==k):cur.concat(k));ch.appendChild(b)});pk.appendChild(ch);w.appendChild(pk);
 const lp=el('div','tpanel exlist');
 if(!cur.length)lp.appendChild(el('p','tnote','Kies één of meer hoofdstukken. Je schrijft telkens een query die echt uitgevoerd wordt in PostgreSQL op de HR-databank (employees, departments, jobs, locations …). Je resultaat wordt vergeleken met het verwachte resultaat, en bij een fout krijg je uitleg. Alles werkt offline.'));
 keys.filter(k=>cur.includes(k)).forEach(k=>{lp.appendChild(el('h3','unit',uname(k)));U()[k].forEach(t=>{const d=s.done[t.id],r=el('div','exrow'+(d?(d.ok?' ok':' no'):''));const tx=el('div');tx.append(el('b',null,t.t),el('span',null,t.check?(/CREATE|ALTER|DROP/.test(t.sol)?'DDL':'DML'):'SELECT'));
  const sc=el('div','exsc');sc.textContent=d?(d.ok?'✓ gelukt':'met oplossing'):'nog niet gedaan';sc.appendChild(btn('small','Start',()=>start([t])));r.append(tx,sc);lp.appendChild(r)})});
 w.appendChild(lp);
 const ac=$('exacts');ac.innerHTML='';const todo=tasks.filter(t=>!(s.done[t.id]&&s.done[t.id].ok));const b1=btn('pri big','Studeren',()=>start(todo.length?todo:tasks));b1.disabled=!tasks.length;const b2=btn('big','Alles opnieuw',()=>start(tasks));b2.disabled=!tasks.length;ac.append(b1,b2);ac.style.gridTemplateColumns='1fr';
 const sd=$('side');sd.innerHTML='';sd.appendChild(el('h2',null,'Voortgang'));keys.forEach(k=>sd.appendChild(C.barRow(uname(k),U()[k].filter(t=>s.done[t.id]&&s.done[t.id].ok).length,U()[k].length)));
 sd.appendChild(el('p','keyhint','Ctrl+Enter uitvoeren · Ctrl+Shift+Enter controleren · Esc stoppen'));boot().catch(()=>{})}

/* ---------- editor ---------- */
function editor(val,onRun,onCheck){const ed=el('textarea','editor sqled');ed.spellcheck=false;ed.setAttribute('autocapitalize','off');ed.setAttribute('autocomplete','off');ed.value=val||'';
 ed.rows=Math.min(18,Math.max(8,ed.value.split('\n').length+3));
 ed.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();ed.setRangeText('  ',ed.selectionStart,ed.selectionEnd,'end')}
  else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();(e.shiftKey&&onCheck?onCheck:onRun)()}
  else if(e.key==='Enter'){const s=ed.selectionStart,ind=ed.value.slice(0,s).split('\n').pop().match(/^\s*/)[0];e.preventDefault();ed.setRangeText('\n'+ind,s,ed.selectionEnd,'end')}});return ed}

/* ---------- oefening ---------- */
function start(list){if(!list.length)return;R={list,i:0,res:[],saved:{}};C.running(true);if(window.DSE_FOCUS)DSE_FOCUS.auto();$('exacts').hidden=true;$('stage').classList.add('codemode');task()}
const cur=()=>R.list[R.i];
function task(){const t=cur(),w=$('v-sql');w.innerHTML='';R.tries=0;R.sol=false;R.ok=false;const unit=Object.keys(U()).find(k=>U()[k].includes(t));
 const c=el('div','card codecard');const m=el('div','cmeta'),l=el('span');l.append(el('span','step',t.check?(/CREATE|ALTER|DROP/.test(t.sol)?'DDL':'DML'):'SELECT'),' '+uname(unit)+' · Opdracht '+(R.i+1)+' van '+R.list.length);m.appendChild(l);c.appendChild(m);
 const p=el('div','prog'),ps=el('span');ps.style.width=(100*R.i/R.list.length)+'%';p.appendChild(ps);c.appendChild(p);
 c.appendChild(el('h2','ctitle',t.t));const q=el('p','cq');q.appendChild(fmt(t.q));c.appendChild(q);
 if(t.check)c.appendChild(el('p','tnote','De databank wordt voor elke uitvoering teruggezet, je kan dus niets kapotmaken.'));
 c.appendChild(el('div','edlab','Jouw SQL'));const ed=editor(R.saved[t.id]||'',()=>exec(),()=>check());ed.id='q-ed';ed.placeholder='SELECT …';ed.addEventListener('input',()=>{R.saved[t.id]=ed.value});c.appendChild(ed);
 const fb=el('div','cfb');fb.id='q-fb';c.appendChild(fb);const a=el('div','acts');a.id='q-acts';c.appendChild(a);w.appendChild(c);acts();
 const sd=$('side');sd.innerHTML='';const head=el('div','pvbar');head.append(el('span','pvdots'),el('span','pvtitle','Resultaat'));const box=el('div','rbox');box.id='q-res';box.appendChild(el('p','tnote','Druk op Uitvoeren (Ctrl+Enter) om je query te testen.'));const stt=el('p','sqlstatus');stt.hidden=true;sd.append(head,stt,box);
 boot().catch(e=>status('PostgreSQL kon niet laden: '+e.message));setTimeout(()=>ed.focus({preventScroll:true}),0)}
function acts(){const a=$('q-acts');a.innerHTML='';if(R.ok){a.appendChild(btn('pri','Volgende',next));return}
 a.append(btn('','Uitvoeren (Ctrl+Enter)',exec),btn('pri','Controleer',check),btn(R.tries>=2?'warnb':'','Toon oplossing',showSol),btn('','Verwacht resultaat',showExp),btn('','Overslaan',()=>{R.res.push({t:cur(),ok:false,skip:true});next()}))}
async function exec(){const t=cur(),code=$('q-ed').value;if(!code.trim())return;const box=$('q-res');box.innerHTML='';box.appendChild(el('p','tnote','Bezig…'));
 await reset(t.setup);const out=await run(code);let extra=null;
 if(t.check&&!out.some(r=>r.err)){const chk=await run(t.check);extra=el('div','afterchk');extra.appendChild(el('h4','rtitle','De databank na jouw code'));showResults(extra,chk);}
 showResults(box,out,extra)}
const norm=v=>v==null?'∅':String(v).replace(/^(-?\d+)\.0+$/,'$1').replace(/^(-?\d+\.\d*?)0+$/,'$1');
async function results(code,t){await reset(t.setup);const out=await run(code);const err=out.find(r=>r.err);if(err)return {err:err.err};
 if(t.check){const chk=await run(t.check);const e2=chk.find(r=>r.err);if(e2)return {err:e2.err,inCheck:1};return {sets:chk.filter(r=>r.fields&&r.fields.length)}}
 const last=[...out].reverse().find(r=>r.fields&&r.fields.length);return {sets:last?[last]:[]}}
function compare(exp,got,t){
 if(!got.sets.length)return {ok:false,msg:'Je code geeft geen tabel terug. Schrijf een SELECT-query.'};
 for(let i=0;i<exp.sets.length;i++){const E=exp.sets[i],G=got.sets[i];if(!G)return {ok:false,msg:'Er ontbreekt nog iets.'};
  const en=E.fields.map(f=>f.name),gn=G.fields.map(f=>f.name);
  if(en.length!==gn.length)return {ok:false,msg:t.check?'De structuur klopt nog niet: '+(G.rows.length?'':'')+'vergelijk de databank na jouw code met het verwachte resultaat.':'Je toont '+gn.length+' kolom'+(gn.length===1?'':'men')+', verwacht: '+en.length+' ('+en.join(', ')+').'};
  const er=E.rows.map(r=>r.map(norm).join('␟')),gr=G.rows.map(r=>r.map(norm).join('␟'));
  if(t.cols&&!t.check&&en.join()!==gn.join())return {ok:false,msg:'De kolomnamen kloppen niet. Verwacht: '+en.join(', ')+'. Jij: '+gn.join(', ')+'. Gebruik een alias (AS).'};
  if(er.length!==gr.length)return {ok:false,msg:t.check?'De databank na jouw code klopt nog niet: '+gr.length+' rijen in plaats van '+er.length+'.':'Je krijgt '+gr.length+' rij'+(gr.length===1?'':'en')+', verwacht: '+er.length+'. '+(gr.length>er.length?'Filter je genoeg (WHERE, DISTINCT, JOIN)?':'Filter je niet te streng?')};
  const se=[...er].sort(),sg=[...gr].sort();
  if(se.join('\n')!==sg.join('\n')){
   const perm=E.rows.length&&[...E.rows.map(r=>r.map(norm).sort().join('␟'))].sort().join('\n')===[...G.rows.map(r=>r.map(norm).sort().join('␟'))].sort().join('\n');
   if(perm)return {ok:false,msg:'De juiste gegevens, maar de kolommen staan in een andere volgorde. Verwacht: '+en.join(', ')+'.'};
   const miss=se.find(x=>!sg.includes(x));return {ok:false,msg:(t.check?'De databank na jouw code klopt nog niet. ':'Het aantal rijen klopt, maar de inhoud niet. ')+(miss?'Bijvoorbeeld deze verwachte rij ontbreekt: '+miss.split('␟').map(v=>v==='∅'?'NULL':v).join(' | '):'')}}
  if((t.ord||t.check)&&er.join('\n')!==gr.join('\n'))return {ok:false,msg:'De juiste rijen, maar in de verkeerde volgorde. Kijk naar ORDER BY.'}}
 return {ok:true}}
async function check(){if(R.ok){next();return}const t=cur(),code=$('q-ed').value;if(!code.trim())return;const fb=$('q-fb');fb.innerHTML='';fb.appendChild(el('p','tnote','Controleren…'));
 R.exp=R.exp||{};const exp=R.exp[t.id]||(R.exp[t.id]=await results(t.sol,t));const got=await results(code,t);R.tries++;
 let res;if(got.err)res={ok:false,msg:got.inCheck?'Na jouw code klopt de databank nog niet ('+got.err+'). Bestaat de tabel al, met de juiste naam?':'Je code geeft een fout: '+got.err+'. '+hint(got.err)};else if(exp.err)res={ok:false,msg:'(Fout in de voorbeeldoplossing: '+exp.err+')'};else res=compare(exp,got,t);
 fb.innerHTML='';const box=el('div','fb '+(res.ok?'ok':'no'));
 if(res.ok){R.ok=true;box.appendChild(el('p',null,R.sol?'Klopt, maar je hebt de oplossing bekeken.':'Juist! Je resultaat is exact wat verwacht werd.'));if(t.e)box.appendChild(el('p',null,t.e));R.res.push({t,ok:!R.sol,tries:R.tries});save(t,!R.sol)}
 else{box.appendChild(el('p','fmsg',res.msg));if(t.e&&R.tries>=2)box.appendChild(el('p','tnote','Tip: '+t.e));if(R.tries>=2)box.appendChild(el('p','tnote','Lukt het niet? Bekijk het verwachte resultaat of de oplossing.'))}
 fb.appendChild(box);acts();exec()}
function save(t,ok){const d=st().done,o=d[t.id];d[t.id]={ok:ok||!!(o&&o.ok),t:Date.now(),n:((o&&o.n)||0)+1};C.save()}
function showSol(){const t=cur();R.sol=true;const fb=$('q-fb');fb.innerHTML='';const box=el('div','fb sol');box.appendChild(el('p',null,'Een mogelijke oplossing:'));box.appendChild(el('pre','code',t.sol));if(t.e)box.appendChild(el('p','tnote',t.e));
 box.appendChild(btn('','Neem over in de editor',()=>{const ed=$('q-ed');ed.value=t.sol;R.saved[t.id]=t.sol;ed.focus()}));fb.appendChild(box)}
async function showExp(){const t=cur();const box=$('q-res');box.innerHTML='';box.appendChild(el('p','tnote','Bezig…'));await reset(t.setup);const out=await run(t.sol);let extra=null;
 if(t.check){extra=el('div','afterchk');extra.appendChild(el('h4','rtitle','Zo moet de databank eruitzien'));showResults(extra,await run(t.check));showResults(box,[],extra);box.firstChild&&box.firstChild.remove()}
 else{showResults(box,out.filter(r=>r.fields&&r.fields.length).slice(-1));box.insertBefore(el('h4','rtitle','Verwacht resultaat'),box.firstChild)}}
function next(){R.i++;if(R.i>=R.list.length)result();else task()}
function result(){C.running('done');$('stage').classList.remove('codemode');const w=$('v-sql');w.innerHTML='';const n=R.list.length,ok=R.res.filter(r=>r.ok).length;
 const c=el('div','card exres');const top=el('div','done');top.append(el('div','tick '+(ok===n?'':'bad'),ok===n?'✓':'…'),el('div','big',ok+'/'+n),el('p',null,'queries zelf opgelost'));c.appendChild(top);
 const l=el('div','exwrong');l.appendChild(el('h3',null,'Overzicht'));R.list.forEach(t=>{const r=R.res.find(x=>x.t===t),d=el('div','exw'+(r&&r.ok?' good':''));d.append(el('div','exwq',t.t),el('div',r&&r.ok?'rt':'yt',!r?'niet gedaan':r.skip?'overgeslagen':r.ok?'✓ gelukt'+(r.tries>1?' na '+r.tries+' pogingen':''):'met de oplossing'));if(!(r&&r.ok))d.appendChild(el('pre','code',t.sol));l.appendChild(d)});c.appendChild(l);
 const a=el('div','acts');const bad=R.list.filter(t=>!(R.res.find(x=>x.t===t)||{}).ok);if(bad.length)a.appendChild(btn('pri','Niet gelukte opnieuw',()=>start(bad)));a.appendChild(btn(bad.length?'':'pri','Terug naar het overzicht',overview));c.appendChild(a);w.appendChild(c);
 R=Object.assign({},R,{over:true});const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Resultaat'));s.appendChild(C.barRow('Zelf opgelost',ok,n))}

/* ---------- SQL-venster ---------- */
const PKEY='dse-sqlpad';
async function pad(){R=null;C.running(false);$('exacts').hidden=true;$('stage').classList.add('codemode');const w=$('v-sql');w.innerHTML='';
 const c=el('div','card codecard');c.appendChild(el('h2','ctitle','SQL-venster'));
 const q=el('p','cq');q.appendChild(fmt('Een echte PostgreSQL met de HR-databank, ook zonder internet. Probeer alles uit: `SELECT`, `INSERT`, `CREATE TABLE`, `\\d employees`, `\\dt` … Met Database resetten zet je alles terug.'));c.appendChild(q);
 let val='';try{val=localStorage.getItem(PKEY)||''}catch(e){}if(!val)val='SELECT last_name, salary, department_id\nFROM employees\nWHERE salary > 10000\nORDER BY salary DESC;';
 const ed=editor(val,()=>go(),null);ed.id='p-ed';ed.rows=14;ed.addEventListener('input',()=>{try{localStorage.setItem(PKEY,ed.value)}catch(e){}});c.appendChild(ed);
 const a=el('div','acts');a.append(btn('pri','Uitvoeren (Ctrl+Enter)',go),btn('','Database resetten',async()=>{await reset();$('p-res').innerHTML='';$('p-res').appendChild(el('p','tnote','De databank is teruggezet naar de begintoestand.'));tables()}));c.appendChild(a);
 const tb=el('div','tablelist');tb.id='p-tables';c.appendChild(tb);w.appendChild(c);
 const sd=$('side');sd.innerHTML='';const head=el('div','pvbar');head.append(el('span','pvdots'),el('span','pvtitle','Resultaat'));const box=el('div','rbox');box.id='p-res';const stt=el('p','sqlstatus');stt.hidden=true;sd.append(head,stt,box);
 try{await boot();tables();box.appendChild(el('p','tnote','Klaar. Druk op Uitvoeren.'))}catch(e){status('PostgreSQL kon niet laden: '+e.message)}
 async function go(){const code=ed.value;const sel=ed.selectionStart!==ed.selectionEnd?ed.value.slice(ed.selectionStart,ed.selectionEnd):code;box.innerHTML='';box.appendChild(el('p','tnote','Bezig…'));
  const t0=performance.now();const out=await run(sel);showResults(box,out);box.appendChild(el('p','rcount',Math.round(performance.now()-t0)+' ms'+(sel!==code?' · enkel de selectie uitgevoerd':'')));tables()}}
async function tables(){const tb=$('p-tables');if(!tb||!DB)return;const r=await DB.exec("SELECT table_name, string_agg(column_name, ', ' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema='public' GROUP BY table_name ORDER BY 1",OPT);
 tb.innerHTML='';tb.appendChild(el('h3','unit','Tabellen'));r[0].rows.forEach(([t,cols])=>{const d=el('details','tbl');const s=el('summary');s.append(el('b',null,t));d.appendChild(s);d.appendChild(el('p','cols',cols));
  const ins=btn('small','SELECT * FROM '+t,()=>{const ed=$('p-ed');ed.value='SELECT *\nFROM '+t+';';ed.dispatchEvent(new Event('input'));ed.focus()});d.appendChild(ins);tb.appendChild(d)})}

function stop(){clearTimeout(timer);if(mode==='db')pad();else overview()}
document.addEventListener('keydown',e=>{if(!R||R.over||$('v-sql').hidden)return;if(e.key==='Escape'&&$('fpanel').hidden){e.preventDefault();stop()}});
window.DSE_SQL={open(ctx,m){C=ctx;mode=m||'sql';if(mode==='db')pad();else overview()},stop,refresh(){if(mode==='sql'&&(!R||R.over))overview()},_test:{reset,run,results,compare,boot}};
}
