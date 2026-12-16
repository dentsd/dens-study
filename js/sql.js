/* SQL-oefeningen en SQL-venster met een psql-terminal, zoals in PowerShell bij Data Essentials.
   Een echte PostgreSQL (PGlite) draait offline in je browser.
   Enter na een ; voert het commando uit. Ctrl+Enter dient je oplossing in ter controle. */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,t,f)=>{const b=el('button','btn '+c,t);b.type='button';b.onclick=f;return b};
const fmt=t=>{const f=document.createDocumentFragment();String(t).split(/(`[^`]+`)/).forEach(p=>{if(/^`.+`$/.test(p))f.appendChild(el('code','ic',p.slice(1,-1)));else if(p)f.appendChild(document.createTextNode(p))});return f};
let C=null,R=null,mode='sql',T=null;
const sub=()=>C.sub(),U=()=>sub().sql.units,uname=k=>sub().units[k]||k;
function st(){const S=C.S();S.sqlx=S.sqlx||{};S.sqlx.done=S.sqlx.done||{};if(!Array.isArray(S.sqlx.sel))S.sqlx.sel=[];return S.sqlx}
const kind=t=>t.check?(/CREATE|ALTER|DROP/.test(t.sol)?'DDL':'DML'):'SELECT';

/* ---------- databank ---------- */
let DB=null,SEED=null,booting=null;
const RAW={},ID=x=>x;for(let o=16;o<5000;o++)RAW[o]=ID;
const OPT={rowMode:'array',parsers:RAW};
async function boot(){if(DB)return DB;if(booting)return booting;
 booting=(async()=>{if(T)T.sys('PostgreSQL wordt geladen… (de eerste keer duurt dit even, daarna werkt het offline)');
  const [{PGlite},seed]=await Promise.all([import(new URL('lib/pglite/index.js',location.href).href),fetch(sub().sql.seed).then(r=>r.text())]);
  SEED=seed;const db=new PGlite();await db.waitReady;await db.exec("SET datestyle TO 'ISO, DMY'; SET lc_messages TO 'C';").catch(()=>{});await db.exec(SEED);DB=db;return db})();
 return booting}
async function reset(setup){const db=await boot();try{await db.exec('ROLLBACK')}catch(e){}
 await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');await db.exec(SEED);if(setup)await db.exec(setup)}
/* SQL opsplitsen in losse statements (houdt rekening met quotes en commentaar) */
function split(sql){const out=[];let cur='',q=null;for(let i=0;i<sql.length;i++){const c=sql[i],n=sql[i+1];
 if(q){cur+=c;if(c===q){if(n===q&&q==="'"){cur+=n;i++}else q=null}continue}
 if(c==="'"||c==='"'){q=c;cur+=c;continue}
 if(c==='-'&&n==='-'){while(i<sql.length&&sql[i]!=='\n')i++;cur+='\n';continue}
 if(c===';'){if(cur.trim())out.push(cur.trim());cur='';continue}cur+=c}
 if(cur.trim())out.push(cur.trim());return out}
function tag(sql,r){const w=sql.replace(/^\s*\(+/,'').split(/\s+/).slice(0,2).map(x=>x.toUpperCase());const n=r.affectedRows||0;
 if(w[0]==='INSERT')return 'INSERT 0 '+n;if(w[0]==='UPDATE'||w[0]==='DELETE')return w[0]+' '+n;
 if(['CREATE','ALTER','DROP'].includes(w[0])){if(/AS\s+SELECT/i.test(sql)&&w[0]==='CREATE')return 'SELECT '+n;return w[0]+' '+(w[1]||'')}
 return w[0]}
/* één invoer uitvoeren: statements en \-commando's */
async function execInput(text){await boot();const out=[];const lines=text.split('\n');let buf=[];const chunks=[];
 lines.forEach(l=>{if(/^\s*\\/.test(l)){if(buf.join('').trim())chunks.push({sql:buf.join('\n')});buf=[];chunks.push({meta:l.trim()})}else buf.push(l)});if(buf.join('').trim())chunks.push({sql:buf.join('\n')});
 for(const c of chunks){if(c.meta){out.push(...[].concat(await meta(c.meta)));continue}
  for(const s of split(c.sql)){try{const r=await DB.exec(s,OPT);const last=r[r.length-1]||{};
    if(last.fields&&last.fields.length&&!/^\s*(INSERT|UPDATE|DELETE|CREATE)/i.test(s))out.push({sql:s,res:last});else out.push({sql:s,tag:tag(s,last)})}
   catch(e){out.push({sql:s,err:e.message,pos:+e.position||0});return out}}}
 return out}
async function meta(cmd){const m=cmd.match(/^\\(\S+?)\+?(?:\s+(.*))?$/);if(!m)return {msg:'invalid command '+cmd};let [,c,arg]=m;arg=(arg||'').trim().replace(/;$/,'');
 if(c==='dt'||(c==='d'&&!arg)){const r=await DB.exec("SELECT 'public' AS \"Schema\", table_name AS \"Name\", 'table' AS \"Type\", 'postgres' AS \"Owner\" FROM information_schema.tables WHERE table_schema='public' ORDER BY 2",OPT);return {res:r[0],title:'List of relations'}}
 if(c==='d'){const t=arg.toLowerCase();const r=await DB.exec(`SELECT column_name AS "Column", CASE WHEN data_type='character varying' THEN 'character varying('||character_maximum_length||')' WHEN data_type='character' THEN 'character('||character_maximum_length||')' WHEN data_type='numeric' AND numeric_precision IS NOT NULL THEN 'numeric('||numeric_precision||','||numeric_scale||')' ELSE data_type END AS "Type", '' AS "Collation", CASE WHEN is_nullable='NO' THEN 'not null' ELSE '' END AS "Nullable", COALESCE(column_default, CASE WHEN is_identity='YES' THEN 'generated always as identity' END,'') AS "Default" FROM information_schema.columns WHERE table_schema='public' AND table_name='${t.replace(/'/g,"''")}' ORDER BY ordinal_position`,OPT);
  if(!r[0].rows.length)return {err:'Did not find any relation named "'+arg+'".'};
  const k=await DB.exec(`SELECT contype, conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid='public.${t}'::regclass AND contype<>'n' ORDER BY contype DESC, conname`,OPT);
  const ref=await DB.exec(`SELECT conrelid::regclass::text, conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE confrelid='public.${t}'::regclass ORDER BY 1,2`,OPT);
  const ft=[];const g={p:'Indexes:',u:'Indexes:',c:'Check constraints:',f:'Foreign-key constraints:'};let lastH='';
  k[0].rows.forEach(([ty,n,d])=>{const h=g[ty]||'Constraints:';if(h!==lastH){ft.push(h);lastH=h}ft.push(ty==='p'?'    "'+n+'" PRIMARY KEY, btree ('+d.replace(/^PRIMARY KEY \(|\)$/g,'')+')':ty==='u'?'    "'+n+'" UNIQUE CONSTRAINT, btree ('+d.replace(/^UNIQUE \(|\)$/g,'')+')':'    "'+n+'" '+d)});
  if(ref[0].rows.length){ft.push('Referenced by:');ref[0].rows.forEach(([tb,n,d])=>ft.push('    TABLE "'+tb+'" CONSTRAINT "'+n+'" '+d))}
  return {res:r[0],title:'Table "public.'+t+'"',foot:ft,noCount:true}}
 if(c==='!'&&/^(cls|clear)$/i.test(arg))return {clear:true};
 if(c==='q')return {msg:'Hier hoef je niet af te sluiten 🙂'};
 if(c==='e')return {msg:'\\e opent in psql een editor. Hier typ je gewoon in de terminal; meerdere regels mag.'};
 if(c==='?')return {msg:'Ondersteund: \\d  \\dt  \\d tabel  \\! cls  \\q'};
 return {msg:'invalid command \\'+c+'\nTry \\? for help.'}}

/* ---------- psql-tekstuitvoer ---------- */
const NUM=/^-?\d+(\.\d+)?$/;
function asTable(res,title,noCount){const H=res.fields.map(f=>f.name),rows=res.rows.map(r=>r.map(v=>v==null?'':String(v)));
 const W=H.map((h,i)=>Math.max(h.length,...rows.map(r=>r[i].length)));
 const numCol=H.map((h,i)=>rows.length&&rows.every(r=>r[i]===''||NUM.test(r[i])));
 const cen=(s,w)=>{const l=Math.floor((w-s.length)/2);return ' '.repeat(Math.max(0,l))+s+' '.repeat(Math.max(0,w-s.length-l))};
 const L=[];const total=W.reduce((a,b)=>a+b+3,-1);if(title)L.push(cen(title,Math.max(total,title.length)));
 L.push(H.map((h,i)=>' '+cen(h,W[i])+' ').join('|'));L.push(W.map(w=>'-'.repeat(w+2)).join('+'));
 rows.slice(0,500).forEach(r=>L.push(r.map((v,i)=>' '+(numCol[i]?v.padStart(W[i]):v.padEnd(W[i]))+' ').join('|').replace(/\s+$/,'')));
 if(rows.length>500)L.push('… ('+(rows.length-500)+' rijen niet getoond)');
 if(!noCount)L.push('('+rows.length+(rows.length===1?' row)':' rows)'));return L.join('\n')}
/* resultaat als tabel (rechts) */
function htable(res,title,noCount,foot){const f=document.createDocumentFragment();if(title)f.appendChild(el('div','rtitle',title));
 const wrap=el('div','rtable');const t=el('table');const tr=el('tr');res.fields.forEach(x=>tr.appendChild(el('th',null,x.name)));const th=el('thead');th.appendChild(tr);t.appendChild(th);
 const tb=el('tbody');res.rows.slice(0,500).forEach(r=>{const row=el('tr');r.forEach(v=>{const td=el('td',v==null?'nul':NUM.test(String(v))?'num':'',v==null?'NULL':String(v));row.appendChild(td)});tb.appendChild(row)});t.appendChild(tb);wrap.appendChild(t);f.appendChild(wrap);
 if(!noCount)f.appendChild(el('div','rcount','('+res.rows.length+(res.rows.length===1?' rij)':' rijen)')+(res.rows.length>500?' · eerste 500 getoond':'')));
 if(foot&&foot.length)f.appendChild(el('pre','rfoot',foot.join('\n')));return f}
/* foutuitleg in het Nederlands */
function hint(m){const r=[[/column "([^"]+)" does not exist/,(x,c)=>'De kolom '+c+' bestaat niet. Controleer de spelling en de tabel. Tekst zet je tussen enkele quotes (\'tekst\'); dubbele quotes zijn voor namen.'],
 [/relation "([^"]+)" does not exist/,(x,t)=>'De tabel '+t+' bestaat niet. Bekijk de tabellen met \\dt.'],
 [/must appear in the GROUP BY clause/,()=>'Elke kolom in SELECT zonder groepfunctie moet ook in GROUP BY staan.'],
 [/aggregate functions are not allowed in WHERE/,()=>'Een groepfunctie mag niet in WHERE: gebruik HAVING.'],
 [/more than one row returned by a subquery/,()=>'De subquery geeft meerdere rijen terug. Gebruik IN (of ANY/ALL) in plaats van =.'],
 [/column reference "([^"]+)" is ambiguous/,(x,c)=>'De kolom '+c+' komt in meerdere tabellen voor. Zet er een tabelalias voor, bv. e.'+c+'.'],
 [/syntax error at or near "([^"]*)"/,(x,w)=>'Syntaxfout bij "'+w+'". Kijk naar komma\'s, haakjes, quotes en de volgorde: SELECT – FROM – WHERE – GROUP BY – HAVING – ORDER BY.'],
 [/syntax error at end of input/,()=>'De query is niet af: ontbreekt er iets op het einde (een haakje, een quote)?'],
 [/function (\w+)\(([^)]*)\) does not exist/,(x,f,a)=>'De functie '+f+' bestaat niet voor deze types ('+a+'). Zet eventueel om met ::text of TO_CHAR.'],
 [/operator does not exist: (.+)/,(x,o)=>'Je vergelijkt verschillende types ('+o+'). Tekst hoort tussen enkele quotes; zet om met TO_DATE, TO_NUMBER of ::.'],
 [/invalid input syntax for type (\w+)/,(x,t)=>'Deze waarde past niet in type '+t+'. Controleer het formaat.'],
 [/division by zero/,()=>'Delen door nul kan niet.'],
 [/violates foreign key constraint "([^"]+)"/,(x,c)=>'Foreign key '+c+': de waarde bestaat niet in de andere tabel, of er verwijzen nog rijen naar deze rij.'],
 [/violates unique constraint "([^"]+)"/,(x,c)=>'Unique/primary key '+c+': deze waarde bestaat al.'],
 [/violates not-null constraint/,()=>'Deze kolom mag niet leeg zijn (NOT NULL).'],
 [/violates check constraint "([^"]+)"/,(x,c)=>'De waarde voldoet niet aan de CHECK-constraint '+c+'.'],
 [/already exists/,()=>'Dit bestaat al. Gebruik eventueel eerst DROP TABLE IF EXISTS.'],
 [/cannot insert a non-DEFAULT value into column/,()=>'Een GENERATED ALWAYS AS IDENTITY-kolom vul je niet zelf in: laat ze weg of gebruik DEFAULT.'],
 [/current transaction is aborted/,()=>'Er ging eerder in de transactie iets fout. Typ ROLLBACK;']];
 for(const [re,f] of r){const x=m.match(re);if(x)return f(...x)}return ''}

/* ---------- terminal ---------- */
function Terminal(box,opts){opts=opts||{};const t={hist:[],hi:-1,tx:false,busy:false};const OB=opts.out||null;
 const log=el('div','pslog'),line=el('div','psline'),gut=el('div','psgut'),inp=el('textarea','psin');inp.spellcheck=false;inp.rows=1;inp.setAttribute('autocapitalize','off');inp.setAttribute('autocomplete','off');inp.setAttribute('aria-label','psql-invoer');
 line.append(gut,inp);box.append(log,line);box.classList.add('psql');box.onclick=()=>{if(!String(window.getSelection()))inp.focus()};
 const P=()=>'postgres='+(t.tx?'*':'')+'#',P2=()=>'postgres-'+(t.tx?'*':'')+'#';
 const fit=()=>{const n=inp.value.split('\n').length;inp.rows=n;gut.textContent=[P()].concat(Array(n-1).fill(P2())).join('\n');box.scrollTop=box.scrollHeight};
 const add=(cls,txt)=>{const d=el('pre',cls,txt);log.appendChild(d);box.scrollTop=box.scrollHeight;return d};
 const put=(cls,txt)=>{if(!OB)return add(cls,txt);const d=el('pre',cls,txt);OB.appendChild(d);OB.scrollTop=OB.scrollHeight;return d};
 t.sys=m=>put('pssys',m);t.note=m=>add('pssys',m);t.focus=()=>inp.focus({preventScroll:true});t.clear=()=>{log.innerHTML=''};t.value=()=>inp.value;t.set=v=>{inp.value=v;fit()};
 t.show=(out)=>{out.forEach(o=>{if(o.clear){log.innerHTML='';if(OB)OB.innerHTML='';return}if(o.msg){put('psmsg',o.msg);return}
  if(o.err){const lines=['ERROR:  '+o.err];if(o.pos&&o.sql){const before=o.sql.slice(0,o.pos-1),ln=before.split('\n').length,cur=o.sql.split('\n')[ln-1],col=before.length-before.lastIndexOf('\n')-1;lines.push('LINE '+ln+': '+cur);lines.push(' '.repeat(7+String(ln).length+col)+'^')}
   put('pserr',lines.join('\n'));const h=hint(o.err);if(h)put('pshint','💡 '+h);return}
  if(o.res){if(OB){const d=el('div','rres');d.appendChild(htable(o.res,o.title,o.noCount,o.foot));OB.appendChild(d);OB.scrollTop=OB.scrollHeight}else put('psout',asTable(o.res,o.title,o.noCount)+(o.foot&&o.foot.length?'\n'+o.foot.join('\n'):''));return}
  if(o.tag){put('pstag',o.tag);if(/^(BEGIN|START)/.test(o.tag))t.tx=true;if(/^(COMMIT|END)/.test(o.tag)||(o.tag==='ROLLBACK'&&!/\bTO\b/i.test(o.sql)))t.tx=false}})};
 t.run=async(text)=>{if(t.busy)return;t.busy=true;const echo=text.split('\n').map((l,i)=>(i?P2():P())+' '+l).join('\n');add('psecho',echo);if(OB&&text.trim()){const h=el('pre','pscmd',echo);OB.appendChild(h)}
  if(text.trim()){t.hist.push(text);t.hi=t.hist.length}inp.value='';fit();
  try{const out=await execInput(text);t.show(out);if(opts&&opts.after)opts.after(text,out)}catch(e){add('pserr','ERROR:  '+e.message)}t.busy=false;fit()};
 inp.addEventListener('input',fit);
 inp.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(opts&&opts.submit)opts.submit();return}
  if(e.key==='Enter'&&!e.shiftKey){const v=inp.value,atEnd=inp.selectionStart===v.length;const done=/;\s*$/.test(v)||/^\s*\\/.test(v.split('\n').pop())||!v.trim();
   if(atEnd&&done){e.preventDefault();t.run(v)}return}
  if(e.key==='ArrowUp'&&!inp.value.slice(0,inp.selectionStart).includes('\n')&&t.hist.length){e.preventDefault();t.hi=Math.max(0,t.hi-1);inp.value=t.hist[t.hi];fit()}
  if(e.key==='ArrowDown'&&!inp.value.slice(inp.selectionEnd).includes('\n')&&t.hist.length){e.preventDefault();t.hi=Math.min(t.hist.length,t.hi+1);inp.value=t.hist[t.hi]||'';fit()}
  if(e.key==='Tab'){e.preventDefault();inp.setRangeText('  ',inp.selectionStart,inp.selectionEnd,'end')}
  if(e.key==='l'&&e.ctrlKey){e.preventDefault();log.innerHTML='';if(OB)OB.innerHTML=''}});
 fit();return t}

/* ---------- overzicht oefeningen ---------- */
function overview(){R=null;T=null;C.running(false);$('stage').classList.remove('codemode');const w=$('v-sql');w.innerHTML='';const s=st(),cur=s.sel,keys=Object.keys(U());
 const set=v=>{s.sel=v;C.save();overview()};
 const pk=el('section','pick'),ph=el('div','pickhead');ph.appendChild(el('h2',null,'Kies je hoofdstukken'));
 const all=keys.every(k=>cur.includes(k)),a=el('button','chip all',all?'Alles uit':'Alles');a.type='button';a.setAttribute('aria-pressed',String(all));a.onclick=()=>set(all?[]:keys.slice());ph.appendChild(a);
 const tasks=keys.filter(k=>cur.includes(k)).flatMap(k=>U()[k]);ph.appendChild(el('span','tnote',tasks.length?tasks.length+' opdrachten':''));pk.appendChild(ph);
 const ch=el('div','chips');keys.forEach(k=>{const on=cur.includes(k),b=el('button','chip');b.type='button';b.setAttribute('aria-pressed',String(on));const d=U()[k].filter(t=>s.done[t.id]&&s.done[t.id].ok).length;
  b.append(el('span','ck',on?'✓':''),uname(k),el('span','cn',d+'/'+U()[k].length));b.onclick=()=>set(on?cur.filter(x=>x!==k):cur.concat(k));ch.appendChild(b)});pk.appendChild(ch);w.appendChild(pk);
 const lp=el('div','tpanel exlist');
 if(!cur.length)lp.appendChild(el('p','tnote','Kies één of meer hoofdstukken. Je werkt in een psql-terminal zoals in de les: typ je query, sluit af met ; en druk op Enter om ze uit te voeren. Ben je klaar, dan dien je in met Ctrl+Enter. Je krijgt te zien wat klopt en wat niet. Alles werkt offline.'));
 keys.filter(k=>cur.includes(k)).forEach(k=>{lp.appendChild(el('h3','unit',uname(k)));U()[k].forEach(t=>{const d=s.done[t.id],r=el('div','exrow'+(d?(d.ok?' ok':' no'):''));const tx=el('div');tx.append(el('b',null,t.t),el('span',null,kind(t)));
  const sc=el('div','exsc');sc.textContent=d?(d.ok?'✓ gelukt':'met oplossing'):'nog niet gedaan';sc.appendChild(btn('small','Start',()=>start([t])));r.append(tx,sc);lp.appendChild(r)})});
 w.appendChild(lp);
 const ac=$('exacts');ac.innerHTML='';const todo=tasks.filter(t=>!(s.done[t.id]&&s.done[t.id].ok));const b1=btn('pri big','Studeren',()=>start(todo.length?todo:tasks));b1.disabled=!tasks.length;const b2=btn('big','Alles opnieuw',()=>start(tasks));b2.disabled=!tasks.length;ac.append(b1,b2);ac.style.gridTemplateColumns='1fr';
 const sd=$('side');sd.innerHTML='';sd.appendChild(el('h2',null,'Voortgang'));keys.forEach(k=>sd.appendChild(C.barRow(uname(k),U()[k].filter(t=>s.done[t.id]&&s.done[t.id].ok).length,U()[k].length)));
 sd.appendChild(el('p','keyhint','Enter na ; = uitvoeren · Ctrl+Enter = indienen · ↑ vorige commando · Esc stoppen'));boot().catch(()=>{})}

/* ---------- oefening ---------- */
function start(list){if(!list.length)return;R={list,i:0,res:[]};C.running(true);if(window.DSE_FOCUS)DSE_FOCUS.auto();$('exacts').hidden=true;$('stage').classList.add('codemode');task()}
const cur=()=>R.list[R.i];
async function task(){const t=cur(),w=$('v-sql');w.innerHTML='';Object.assign(R,{tries:0,ok:false,gaveUp:false,lastSel:'',ran:[]});const unit=Object.keys(U()).find(k=>U()[k].includes(t));
 const c=el('div','card codecard');const m=el('div','cmeta'),l=el('span');l.append(el('span','step',kind(t)),' '+uname(unit)+' · Opdracht '+(R.i+1)+' van '+R.list.length);m.appendChild(l);c.appendChild(m);
 const p=el('div','prog'),ps=el('span');ps.style.width=(100*R.i/R.list.length)+'%';p.appendChild(ps);c.appendChild(p);
 c.appendChild(el('h2','ctitle',t.t));const q=el('p','cq');q.appendChild(fmt(t.q));c.appendChild(q);
 const how=el('p','tnote');how.appendChild(fmt(t.check?'Voer je commando\'s uit in de terminal (eindig met `;` en Enter). Dien daarna in met `Ctrl+Enter`: alles wat je uitvoerde, wordt gecontroleerd.':'Test je query in de terminal (eindig met `;` en Enter). Dien in met `Ctrl+Enter`: je laatst uitgevoerde query wordt gecontroleerd.'));c.appendChild(how);
 const tw=el('div','pswin');const th=el('div','pvbar');th.append(el('span','pvdots'),el('span','pvtitle','psql · Data Essentials'));const tb=el('div','psbox');tw.append(th,tb);c.appendChild(tw);
 const fb=el('div','cfb');fb.id='q-fb';c.appendChild(fb);const a=el('div','acts');a.id='q-acts';c.appendChild(a);w.appendChild(c);acts();
 const sd=$('side');sd.innerHTML='';const head=el('div','pvbar');head.append(el('span','pvdots'),el('span','pvtitle','Resultaat'));const ob=el('div','psout-box');sd.append(head,ob);
 T=Terminal(tb,{out:ob,submit:()=>submit(),after:(text,out)=>{out.forEach(o=>{if(!o.sql)return;if(/^\s*(SELECT|WITH|\()/i.test(o.sql))R.lastSel=o.sql;if(!o.err)R.ran.push(o.sql)})}});
 T.note('psql (16) – HR-databank. \\dt = tabellen, \\d employees = een tabel, \\! cls = scherm leegmaken.');T.sys('Hier verschijnt het resultaat van je commando\'s.');
 try{await reset(t.setup)}catch(e){T.sys('PostgreSQL kon niet laden: '+e.message)}setTimeout(()=>T.focus(),0)}
function acts(){const a=$('q-acts');a.innerHTML='';if(R.ok||R.gaveUp){a.appendChild(btn('pri','Volgende',next));if(R.gaveUp)a.appendChild(btn('','Toch zelf nog proberen',()=>{R.gaveUp=false;acts();$('q-fb').innerHTML='';T.focus()}));return}
 a.appendChild(btn('pri','Indienen (Ctrl+Enter)',submit));
 if(R.tries>=1){a.appendChild(btn('','Verwacht resultaat',showExp));a.appendChild(btn(R.tries>=2?'warnb':'','Ik weet het niet: toon oplossing',giveUp))}
 if(cur().check)a.appendChild(btn('','Database resetten',async()=>{await reset(cur().setup);R.ran=[];R.lastSel='';T.sys('De databank is teruggezet: alles wat je in deze opdracht uitvoerde, is ongedaan gemaakt.');T.focus()}));
 a.appendChild(btn('','Overslaan',()=>{R.res.push({t:cur(),ok:false,skip:true});next()}))}
/* resultaten berekenen voor controle */
async function results(stmts,t){await reset(t.setup);for(const s of stmts){try{await DB.exec(s,OPT)}catch(e){return {err:e.message}}}
 if(t.check){try{const chk=await DB.exec(t.check,OPT);return {sets:chk.filter(r=>r.fields&&r.fields.length)}}catch(e){return {err:e.message,inCheck:1}}}
 const last=stmts.length?await DB.exec(stmts[stmts.length-1],OPT).catch(()=>[]):[];const r=[...last].reverse().find(x=>x.fields&&x.fields.length);return {sets:r?[r]:[]}}
const norm=v=>v==null?'∅':String(v).replace(/^(-?\d+)\.0+$/,'$1').replace(/^(-?\d+\.\d*?)0+$/,'$1');
/* vergelijken: per onderdeel juist of fout */
function compare(exp,got,t){const L=[];const add=(ok,txt)=>L.push({ok,txt});
 if(!got.sets.length){add(false,'Je query geeft geen tabel terug.');return L}
 exp.sets.forEach((E,i)=>{const G=got.sets[i];const pre=exp.sets.length>1?'Controle '+(i+1)+': ':'';if(!G){add(false,pre+'ontbreekt');return}
  const en=E.fields.map(f=>f.name),gn=G.fields.map(f=>f.name);
  const okc=en.length===gn.length;add(okc,pre+'Aantal kolommen: '+gn.length+(okc?'':' (verwacht '+en.length+': '+en.join(', ')+')'));
  if(t.cols&&!t.check)add(okc&&en.join()===gn.join(),pre+'Kolomnamen: '+gn.join(', ')+(en.join()===gn.join()?'':' (verwacht: '+en.join(', ')+'; gebruik AS)'));
  const okr=E.rows.length===G.rows.length;add(okr,pre+(t.check?'Rijen na jouw code: ':'Aantal rijen: ')+G.rows.length+(okr?'':' (verwacht '+E.rows.length+')'));
  const er=E.rows.map(r=>r.map(norm).join('\u241f')),gr=G.rows.map(r=>r.map(norm).join('\u241f'));const se=[...er].sort(),sg=[...gr].sort();
  const okv=okc&&se.join('\n')===sg.join('\n');let extra='';
  if(!okv&&okc){const perm=[...E.rows.map(r=>r.map(norm).sort().join('\u241f'))].sort().join('\n')===[...G.rows.map(r=>r.map(norm).sort().join('\u241f'))].sort().join('\n');
   if(perm)extra=' (juiste gegevens, maar de kolommen staan in een andere volgorde)';else{const miss=se.find(x=>!sg.includes(x));if(miss)extra=' (bv. deze rij ontbreekt: '+miss.split('\u241f').map(v=>v==='∅'?'NULL':v).join(' | ')+')'}}
  add(okv,pre+'Inhoud van de rijen'+(okv?'':extra));
  if(t.ord||t.check)add(okv&&er.join('\n')===gr.join('\n'),pre+'Volgorde van de rijen'+(okv&&er.join('\n')!==gr.join('\n')?' (kijk naar ORDER BY)':''))});
 return L}
async function submit(){if(R.ok||R.gaveUp){next();return}const t=cur();
 const v=T.value();if(v.trim()&&/;\s*$/.test(v))await T.run(v);
 const stmts=t.check?R.ran.slice():(R.lastSel?[R.lastSel]:[]);const fb=$('q-fb');
 if(!stmts.length){fb.innerHTML='';const b=el('div','fb no');b.appendChild(el('p',null,t.check?'Voer eerst je commando\'s uit in de terminal (eindig met ; en druk op Enter).':'Voer eerst je query uit in de terminal: eindig met ; en druk op Enter.'));fb.appendChild(b);T.focus();return}
 fb.innerHTML='';fb.appendChild(el('p','tnote','Controleren…'));
 R.exp=R.exp||{};const exp=R.exp[t.id]||(R.exp[t.id]=await results(split(t.sol),t));const got=await results(stmts,t);R.tries++;
 await reset(t.setup);for(const s of R.ran){try{await DB.exec(s,OPT)}catch(e){}}
 fb.innerHTML='';let list,ok;
 if(got.err){list=[{ok:false,txt:(got.inCheck?'Na jouw code klopt de databank nog niet: ':'Fout: ')+got.err+'. '+hint(got.err)}];ok=false}else{list=compare(exp,got,t);ok=list.every(x=>x.ok)}
 const box=el('div','fb '+(ok?'ok':'no'));box.appendChild(el('p','fmsg',ok?'Juist! Je resultaat is exact wat verwacht werd.':'Nog niet juist. Dit klopt al wel en dit nog niet:'));
 const ul=el('ul','checks');list.forEach(x=>{const li=el('li',x.ok?'ok':'no');li.append(el('span','ci',x.ok?'✓':'✗'),document.createTextNode(x.txt));ul.appendChild(li)});box.appendChild(ul);
 if(!t.check&&!ok)box.appendChild(el('p','tnote','Gecontroleerd: '+stmts[0].replace(/\s+/g,' ').slice(0,140)));
 if(ok){R.ok=true;if(t.e)box.appendChild(el('p',null,t.e));R.res.push({t,ok:true,tries:R.tries});save(t,true)}
 else if(R.tries>=2&&t.e)box.appendChild(el('p','tnote','Tip: '+t.e));
 fb.appendChild(box);acts();if(!ok)T.focus()}
function save(t,ok){const d=st().done,o=d[t.id];d[t.id]={ok:ok||!!(o&&o.ok),t:Date.now(),n:((o&&o.n)||0)+1};C.save()}
async function expOut(t){await reset(t.setup);let out;if(t.check){for(const s of split(t.sol)){try{await DB.exec(s,OPT)}catch(e){}}out=await execInput(t.check)}else out=(await execInput(t.sol)).filter(o=>o.res).slice(-1);
 await reset(t.setup);for(const s of R.ran){try{await DB.exec(s,OPT)}catch(e){}}return out}
async function showExp(){const t=cur();const out=await expOut(t);T.sys(t.check?'— Zo moet de databank eruitzien —':'— Verwacht resultaat —');T.show(out);T.focus()}
async function giveUp(){const t=cur();R.gaveUp=true;R.res.push({t,ok:false,tries:R.tries,sol:true});save(t,false);const fb=$('q-fb');fb.innerHTML='';
 const box=el('div','fb sol');box.appendChild(el('p',null,'De oplossing:'));box.appendChild(el('pre','code',t.sol));if(t.e)box.appendChild(el('p','tnote',t.e));
 box.appendChild(btn('','Zet in de terminal',()=>{T.set(t.sol);T.focus()}));fb.appendChild(box);acts();T.sys('— Resultaat van de oplossing —');T.show(await expOut(t))}
function next(){R.i++;if(R.i>=R.list.length)result();else task()}
function result(){C.running('done');T=null;$('stage').classList.remove('codemode');const w=$('v-sql');w.innerHTML='';const n=R.list.length;
 const last=t=>[...R.res].reverse().find(x=>x.t===t);const ok=R.list.filter(t=>(last(t)||{}).ok).length;
 const c=el('div','card exres');const top=el('div','done');top.append(el('div','tick '+(ok===n?'':'bad'),ok===n?'✓':'…'),el('div','big',ok+'/'+n),el('p',null,'queries zelf opgelost'));c.appendChild(top);
 const l=el('div','exwrong');l.appendChild(el('h3',null,'Overzicht'));R.list.forEach(t=>{const r=last(t),d=el('div','exw'+(r&&r.ok?' good':''));d.append(el('div','exwq',t.t),el('div',r&&r.ok?'rt':'yt',!r?'niet gedaan':r.skip?'overgeslagen':r.ok?'✓ gelukt'+(r.tries>1?' na '+r.tries+' pogingen':''):'opgegeven, oplossing bekeken'));if(!(r&&r.ok))d.appendChild(el('pre','code',t.sol));l.appendChild(d)});c.appendChild(l);
 const a=el('div','acts');const bad=R.list.filter(t=>!(last(t)||{}).ok);if(bad.length)a.appendChild(btn('pri','Niet gelukte opnieuw proberen',()=>start(bad)));a.appendChild(btn(bad.length?'':'pri','Terug naar het overzicht',overview));c.appendChild(a);w.appendChild(c);
 R=Object.assign({},R,{over:true});const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Resultaat'));s.appendChild(C.barRow('Zelf opgelost',ok,n))}

/* ---------- SQL-venster ---------- */
async function pad(){R=null;C.running(false);$('exacts').hidden=true;$('stage').classList.add('codemode');const w=$('v-sql');w.innerHTML='';
 const c=el('div','card codecard');c.appendChild(el('h2','ctitle','SQL-venster'));
 const q=el('p','cq');q.appendChild(fmt('Een psql-terminal met de HR-databank, ook zonder internet. Typ je query, eindig met `;` en druk op Enter. Enter zonder `;` = nieuwe regel, ↑ = vorig commando, `\\dt` = tabellen, `\\d employees` = structuur, `\\! cls` of Ctrl+L = scherm leegmaken.'));c.appendChild(q);
 const tw=el('div','pswin');const th=el('div','pvbar');th.append(el('span','pvdots'),el('span','pvtitle','psql · Data Essentials'));const box=el('div','psbox');tw.append(th,box);c.appendChild(tw);
 const a=el('div','acts');a.append(btn('','Database resetten',async()=>{await reset();T.sys('De databank is teruggezet naar de begintoestand.');tables();T.focus()}));c.appendChild(a);
 const tb=el('div','tablelist');tb.id='p-tables';c.appendChild(tb);w.appendChild(c);
 const sd=$('side');sd.innerHTML='';const head=el('div','pvbar');head.append(el('span','pvdots'),el('span','pvtitle','Resultaat'));const ob=el('div','psout-box tall');sd.append(head,ob);
 T=Terminal(box,{out:ob,after:()=>tables()});T.note('psql (16) – \\dt = tabellen, \\d employees = een tabel, \\! cls = scherm leegmaken.');T.sys('Hier verschijnt het resultaat van je commando\'s.');
 try{await boot();tables()}catch(e){T.sys('PostgreSQL kon niet laden: '+e.message)}setTimeout(()=>T.focus(),0)}
async function tables(){const tb=$('p-tables');if(!tb||!DB)return;const r=await DB.exec("SELECT table_name, string_agg(column_name, ', ' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema='public' GROUP BY table_name ORDER BY 1",OPT);
 tb.innerHTML='';tb.appendChild(el('h3','unit','Tabellen'));r[0].rows.forEach(([t,cols])=>{const d=el('details','tbl');const s=el('summary');s.append(el('b',null,t));d.appendChild(s);d.appendChild(el('p','cols',cols));
  d.appendChild(btn('small','SELECT * FROM '+t+';',()=>{T.set('SELECT *\nFROM '+t+';');T.focus()}));tb.appendChild(d)})}

function stop(){if(mode==='db')pad();else overview()}
document.addEventListener('keydown',e=>{if(!R||R.over||$('v-sql').hidden)return;if(e.key==='Escape'&&$('fpanel').hidden){e.preventDefault();stop()}});
window.DSE_SQL={open(ctx,m){C=ctx;mode=m||'sql';if(mode==='db')pad();else overview()},stop,refresh(){if(mode==='sql'&&(!R||R.over))overview()},_test:{reset,results,compare,boot,split,execInput}};
}
