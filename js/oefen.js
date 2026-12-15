/* Cisco-oefeningen: module-quizzen (meteen feedback), eindexamen (feedback op het einde) en Packet Tracer-labs (commando's typen).
   Resultaten in de voortgang van het vak (S.ex), dus per account gesynchroniseerd. */
{
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(c,t,f)=>{const b=el('button','btn '+c,t);b.type='button';b.onclick=f;return b};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const pct=(a,b)=>b?Math.round(100*a/b):0;
let C=null,R=null; // context van app.js, lopende oefening

/* ---------- vragen ---------- */
function mods(){const s=C.sub();return Object.keys(s.ex.quiz).concat(GEN_ONLY.filter(k=>!s.ex.quiz[k]))}
const GEN_ONLY=[];
const mname=k=>{const u=C.sub().units[k]||k;return u};
const mnum=k=>k.replace(/^M/,'Module ');
function fromData(k){return (C.sub().ex.quiz[k]||[]).map(([q,n,o,e],i)=>({id:k+':'+i,m:k,type:'mc',q,multi:n>1,n,opts:shuf(o.map((t,j)=>({t,ok:j<n}))),e}))}

/* gegenereerde rekenvragen: telkens nieuw */
const ip2n=a=>a.split('.').reduce((n,o)=>n*256+ +o,0),n2ip=n=>[24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.');
const maskOf=p=>n2ip(p?(2**32-2**(32-p)):0);
const GEN={
 M5:[()=>{const n=Math.floor(Math.random()*254)+1;return {q:'Zet '+n+' om naar binair (8 bits).',a:n.toString(2).padStart(8,'0'),e:'Bitwaarden 128 64 32 16 8 4 2 1: '+bits(n)+'.',norm:x=>x.replace(/\s/g,'')}},
  ()=>{const n=Math.floor(Math.random()*254)+1,b=n.toString(2).padStart(8,'0');return {q:'Zet '+b.slice(0,4)+' '+b.slice(4)+' om naar decimaal.',a:String(n),e:'Tel de bitwaarden met een 1 op: '+bits(n)+'.'}},
  ()=>{const n=Math.floor(Math.random()*254)+1,h=n.toString(16).toUpperCase().padStart(2,'0');return {q:'Zet hexadecimaal '+h+' om naar decimaal.',a:String(n),e:h[0]+' × 16 + '+h[1]+' = '+parseInt(h[0],16)*16+' + '+parseInt(h[1],16)+' = '+n+'.'}},
  ()=>{const n=Math.floor(Math.random()*254)+1,h=n.toString(16).toUpperCase().padStart(2,'0');return {q:'Zet '+n+' om naar hexadecimaal (2 tekens).',a:h,e:n+' = '+Math.floor(n/16)+' × 16 + '+n%16+' → '+h+'.',norm:x=>x.toUpperCase().replace(/^0X/,'')}}],
 M11:[()=>{const {ip,p,net}=rnd();return {q:'Wat is het netwerkadres van '+ip+'/'+p+'?',a:n2ip(net),e:'Masker '+maskOf(p)+': '+expl(p,net)}},
  ()=>{const {ip,p,net}=rnd();return {q:'Wat is het broadcastadres van '+ip+'/'+p+'?',a:n2ip(net+2**(32-p)-1),e:'Netwerk '+n2ip(net)+' + blokgrootte '+2**(32-p)+' − 1.'}},
  ()=>{const p=17+Math.floor(Math.random()*14);return {q:'Hoeveel bruikbare hosts heeft een /'+p+'-netwerk?',a:String(2**(32-p)-2),e:'2^'+(32-p)+' − 2 (netwerk- en broadcastadres).'}},
  ()=>{const p=8+Math.floor(Math.random()*23);return {q:'Welk subnetmasker hoort bij /'+p+'?',a:maskOf(p),e:p+' enen, de rest nullen: '+maskOf(p)+'.'}},
  ()=>{const {ip,p,net}=rnd();return {q:'Wat is het eerste bruikbare hostadres in '+ip+'/'+p+'?',a:n2ip(net+1),e:'Netwerkadres '+n2ip(net)+' + 1.'}}],
 M12:[()=>{const f=v6();return {q:'Schrijf dit IPv6-adres zo kort mogelijk: '+f.full,a:f.short,e:'Laat voorloopnullen weg en vervang de langste reeks nul-hextetten één keer door ::.',norm:x=>x.toLowerCase().replace(/\s/g,'')}},
  ()=>{const f=v6();return {q:'Schrijf dit IPv6-adres volledig uit (8 hextetten van 4 tekens): '+f.short,a:f.full,e:':: staat voor zoveel nul-hextetten als nodig om 8 te krijgen; vul elk hextet aan tot 4 tekens.',norm:x=>x.toLowerCase().replace(/\s/g,'')}}]};
function bits(n){return [128,64,32,16,8,4,2,1].filter(b=>n&b).join(' + ')+' = '+n}
function rnd(){const p=20+Math.floor(Math.random()*11),o=[pick([10,172,192]),0,0,0];if(o[0]===172)o[1]=16+Math.floor(Math.random()*16);else if(o[0]===192)o[1]=168;else o[1]=Math.floor(Math.random()*256);
 o[2]=Math.floor(Math.random()*256);o[3]=1+Math.floor(Math.random()*254);const ip=o.join('.'),n=ip2n(ip),blk=2**(32-p),net=Math.floor(n/blk)*blk;return {ip,p,net}}
function expl(p,net){const blk=2**(32-p);return 'blokgrootte '+blk+(blk>=256?' (= '+blk/256+' in het 3e octet)':' in het 4e octet')+'; zoek het veelvoud net onder je adres → '+n2ip(net)+'.'}
function v6(){const h=[0x2001,0xdb8,Math.floor(Math.random()*0xffff),0,0,0,0,0];const z=1+Math.floor(Math.random()*3),st=3+Math.floor(Math.random()*(5-z));
 for(let i=3;i<8;i++)h[i]=(i>=st&&i<st+z+1)?0:pick([0,1,0x10,0xa,0xab,0x1,0xff,Math.floor(Math.random()*0xffff)]);
 const full=h.map(x=>x.toString(16).padStart(4,'0')).join(':');
 let bs=-1,bl=0;for(let i=0;i<8;){if(h[i]===0){let j=i;while(j<8&&h[j]===0)j++;if(j-i>bl&&j-i>1){bs=i;bl=j-i}i=j}else i++}
 const parts=h.map(x=>x.toString(16));let short=bs<0?parts.join(':'):(parts.slice(0,bs).join(':')+'::'+parts.slice(bs+bl).join(':'));return {full,short}}
function gen(k){const f=pick(GEN[k]),g=f();return {id:k+':g'+Math.random().toString(36).slice(2,7),m:k,type:'typ',q:g.q,a:g.a,e:g.e,norm:g.norm||(x=>x.trim())}}

/* ---------- opslag ---------- */
function ex(){const S=C.S();S.ex=S.ex||{};S.ex.q=S.ex.q||{};S.ex.f=S.ex.f||[];S.ex.lab=S.ex.lab||{};return S.ex}
function record(kind,key,p,extra){const E=ex(),t=Date.now();
 if(kind==='f'){E.f.push(Object.assign({t,p},extra));E.f=E.f.slice(-20)}
 else{const o=(kind==='q'?E.q:E.lab)[key]||{b:0,n:0};o.b=Math.max(o.b||0,p);o.l=p;o.n=(o.n||0)+1;o.t=t;(kind==='q'?E.q:E.lab)[key]=o}
 C.save()}

/* ---------- overzicht ---------- */
function overview(){R=null;C.running(false);const w=$('v-ex');w.innerHTML='';const s=C.sub(),E=ex(),pass=s.ex.pass;
 const head=el('div','exhead');head.append(el('h2',null,'Cisco-oefeningen'),el('p','tnote','Zelf geschreven examenvragen in de stijl van NetAcad, per module en als eindexamen, plus labs waarin je de commando\'s typt zoals in Packet Tracer. Geslaagd vanaf '+pass+'%.'));w.appendChild(head);
 // eindexamen
 const fx=el('section','exsec exfinal');fx.appendChild(el('h3',null,'Eindexamen'));
 fx.appendChild(el('p','tnote','Vragen uit alle modules door elkaar, met rekenvragen die elke keer anders zijn. Je ziet pas op het einde wat juist was.'));
 const opts=el('div','exopts'),sizes=[20,40,60];let size=+(localStorage.getItem('dse-exsize')||40),timed=localStorage.getItem('dse-extime')==='1';
 const sz=el('div','seg');sizes.forEach(n=>{const b=el('button','dur',n+' vragen');b.type='button';b.setAttribute('aria-pressed',String(n===size));b.onclick=()=>{size=n;localStorage.setItem('dse-exsize',n);sz.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};sz.appendChild(b)});
 const tl=el('label','fchk');const cb=el('input');cb.type='checkbox';cb.checked=timed;cb.onchange=()=>{timed=cb.checked;localStorage.setItem('dse-extime',timed?'1':'0')};tl.append(cb,' Met tijdslimiet (1 min per vraag)');
 opts.append(sz,tl);fx.appendChild(opts);
 fx.appendChild(btn('pri big','Start eindexamen',()=>startFinal(size,timed)));
 if(E.f.length){const h=el('div','exhist');E.f.slice(-5).reverse().forEach(r=>{const d=el('div','exh '+(r.p>=pass?'ok':'no'));d.append(el('b',null,r.p+'%'),el('span',null,r.r+'/'+r.n+' · '+new Date(r.t).toLocaleDateString('nl-BE',{day:'numeric',month:'short'})));h.appendChild(d)});fx.appendChild(h)}
 w.appendChild(fx);
 // modules
 const mq=el('section','exsec');mq.appendChild(el('h3',null,'Quiz per module'));mq.appendChild(el('p','tnote','Na elke vraag zie je meteen of het juist was en waarom.'));
 const g=el('div','exgrid');Object.keys(s.ex.quiz).forEach(k=>{const o=E.q[k],n=s.ex.quiz[k].length+(GEN[k]?5:0);const t=el('button','extile'+(o?(o.b>=pass?' ok':' no'):''));t.type='button';
  t.append(el('span','exk',mnum(k)),el('b',null,mname(k)),el('span','exs',n+' vragen'+(o?' · beste '+o.b+'%':'')));if(o){const bar=el('div','prog'),x=el('span');x.style.width=o.b+'%';bar.appendChild(x);t.appendChild(bar)}
  t.onclick=()=>startQuiz(k);g.appendChild(t)});mq.appendChild(g);w.appendChild(mq);
 // labs
 const lb=el('section','exsec');lb.appendChild(el('h3',null,'Packet Tracer-labs'));lb.appendChild(el('p','tnote','Typ de commando\'s op de juiste prompt. Afkortingen zoals conf t en sh ip int br mogen.'));
 const lg=el('div','exgrid');s.ex.labs.forEach(L=>{const o=E.lab[L.id];const t=el('button','extile lab'+(o?(o.b>=pass?' ok':' no'):''));t.type='button';
  t.append(el('span','exk',L.d==='PC'?'PC':'IOS'),el('b',null,L.t),el('span','exs',L.s.length+' stappen'+(o?' · beste '+o.b+'%':'')));t.onclick=()=>startLab(L);lg.appendChild(t)});lb.appendChild(lg);w.appendChild(lb);
 sideOverview()}
function sideOverview(){const s=$('side');s.innerHTML='';const E=ex(),sub=C.sub(),pass=sub.ex.pass;s.appendChild(el('h2',null,'Jouw resultaten'));
 const ks=Object.keys(sub.ex.quiz),done=ks.filter(k=>E.q[k]),ok=ks.filter(k=>E.q[k]&&E.q[k].b>=pass);
 s.appendChild(C.barRow('Modules geslaagd',ok.length,ks.length));
 const ls=sub.ex.labs,lok=ls.filter(L=>E.lab[L.id]&&E.lab[L.id].b>=pass);s.appendChild(C.barRow('Labs geslaagd',lok.length,ls.length));
 if(E.f.length){const l=E.f[E.f.length-1];s.appendChild(el('p',null,'Laatste eindexamen: '+l.p+'% ('+(l.p>=pass?'geslaagd':'niet geslaagd')+').'))}
 const weak=done.filter(k=>E.q[k].b<pass);if(weak.length)s.appendChild(el('p',null,'Nog oefenen: '+weak.map(mnum).join(', ')+'.'));
 else if(!done.length)s.appendChild(el('p',null,'Begin met een module of meteen met het eindexamen.'))}

/* ---------- quiz en examen ---------- */
function startQuiz(k,only){let qs=only?only.map(q=>Object.assign({},q,q.type==='mc'?{opts:shuf(q.opts)}:{})):fromData(k);
 if(!only&&GEN[k])for(let i=0;i<5;i++)qs.push(gen(k));
 run({kind:'q',key:k,title:mnum(k)+' · '+mname(k),qs:shuf(qs),fb:true})}
function startFinal(n,timed){const s=C.sub(),pool=[];Object.keys(s.ex.quiz).forEach(k=>pool.push(...fromData(k)));
 const gn=Math.round(n*.15),base=shuf(pool).slice(0,n-gn);const gk=Object.keys(GEN);for(let i=0;i<gn;i++)base.push(gen(gk[i%gk.length]));
 run({kind:'f',key:'final',title:'Eindexamen',qs:shuf(base),fb:false,end:timed?Date.now()+n*60000:0})}
function run(o){R=Object.assign(o,{i:0,ans:[],st:null,sel:new Set()});C.running(true);if(window.DSE_FOCUS)DSE_FOCUS.auto();draw()}
function cur(){return R.qs[R.i]}
function draw(){const w=$('v-ex');w.innerHTML='';const c=el('div','card exq');const x=cur();
 const m=el('div','cmeta'),l=el('span');l.append(el('span','step'+(R.kind==='f'?' exam':''),R.kind==='f'?'Eindexamen':mnum(x.m)),' '+(R.kind==='f'?mnum(x.m)+' · ':'')+'Vraag '+(R.i+1)+' van '+R.qs.length);
 m.append(l,el('span','num',R.fb?R.ans.filter(a=>a.ok).length+' juist':''));c.appendChild(m);
 const p=el('div','prog'),ps=el('span');ps.style.width=(100*R.i/R.qs.length)+'%';p.appendChild(ps);c.appendChild(p);
 c.appendChild(el('div','q exqq',x.q));
 if(x.type==='mc'){if(x.multi)c.appendChild(el('p','tnote','Kies '+x.n+' antwoorden.'));
  const o=el('div','opts');x.opts.forEach((t,i)=>{const b=el('button','opt'+(x.multi?' multi':''));b.type='button';b.append(el('span','k',String(i+1)),t.t);
   if(R.st){if(t.ok)b.classList.add('right');else if(R.st.pick.has(i))b.classList.add('wrong')}else if(R.sel.has(i))b.classList.add('sel');
   b.onclick=()=>choose(i);o.appendChild(b)});c.appendChild(o)}
 else{const wrap=el('div','win'),inp=el('input');inp.id='ex-in';inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('autocapitalize','off');wrap.appendChild(inp);c.appendChild(wrap);
  if(R.st){inp.value=R.st.v;inp.disabled=true}else setTimeout(()=>inp.focus({preventScroll:true}),0);
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();R.st?next():submit(inp.value)}})}
 const a=el('div','acts');
 if(R.st&&R.fb){const fb=el('div','fb '+(R.st.ok?'ok':'no'));fb.appendChild(el('p',null,(R.st.ok?'Juist! ':R.st.skip?'Geen probleem. ':'Niet juist. ')+(x.type==='typ'&&!R.st.ok?'Het antwoord is '+x.a+'. ':'')));
  if(x.e)fb.appendChild(el('p',null,x.e));c.appendChild(fb);a.appendChild(btn('pri','Volgende (Enter)',next))}
 else if(!R.st){if(x.type==='typ'||x.multi)a.appendChild(btn('pri','Controleer (Enter)',()=>x.type==='typ'?submit($('ex-in').value):submit()));a.appendChild(btn('','Weet ik niet (Tab)',skip))}
 c.appendChild(a);w.appendChild(c);
 if(R.st&&R.fb)setTimeout(()=>{const n=a.querySelector('.pri');n&&n.focus({preventScroll:true})},0);
 sideRun()}
function choose(i){if(R.st)return;const x=cur();if(x.multi){R.sel.has(i)?R.sel.delete(i):R.sel.add(i);if(R.sel.size>x.n){const f=R.sel.values().next().value;R.sel.delete(f)}draw()}else{R.sel=new Set([i]);submit()}}
function submit(v){if(R.st)return;const x=cur();let ok,st;
 if(x.type==='mc'){if(x.multi&&R.sel.size!==x.n&&v!=='skip'){flash('Kies '+x.n+' antwoorden.');return}ok=x.opts.every((t,i)=>t.ok===R.sel.has(i));st={pick:new Set(R.sel),ok}}
 else{const vv=(v||'').trim();ok=!!vv&&x.norm(vv)===x.norm(x.a);st={v:vv,ok}}
 if(v==='skip')st.skip=true;R.st=st;R.ans.push({x,ok,pick:st.pick,v:st.v,skip:st.skip});
 if(R.fb)draw();else next()}
function skip(){if(R.st)return;const x=cur();if(x.type==='mc')R.sel=new Set();submit('skip')}
function next(){R.i++;R.st=null;R.sel=new Set();if(R.i>=R.qs.length)result();else draw()}
function flash(t){const n=document.querySelector('.exq .tnote')||el('p','tnote');n.textContent=t;n.classList.add('warn')}
function result(why){if(!R)return;C.running('done');const ok=R.ans.filter(a=>a.ok).length,n=R.qs.length,p=pct(ok,n),pass=C.sub().ex.pass;
 const by={};R.ans.forEach(a=>{const b=by[a.x.m]=by[a.x.m]||[0,0];b[1]++;if(a.ok)b[0]++});
 R.qs.slice(R.ans.length).forEach(x=>{const b=by[x.m]=by[x.m]||[0,0];b[1]++});
 if(R.kind==='f')record('f','final',p,{r:ok,n,by});else if(R.kind==='q')record('q',R.key,p);
 const w=$('v-ex');w.innerHTML='';const c=el('div','card exres');
 const top=el('div','done');top.append(el('div','tick '+(p>=pass?'':'bad'),p>=pass?'✓':'✗'),el('div','big',p+'%'),el('p',null,(why==='time'?'De tijd is om. ':'')+ok+' van '+n+' juist · '+(p>=pass?'Geslaagd!':'Niet geslaagd, je hebt '+pass+'% nodig.')));c.appendChild(top);
 if(R.kind==='f'){const bm=el('div','exby');bm.appendChild(el('h3',null,'Per module'));Object.keys(by).sort((a,b)=>+a.slice(1)-+b.slice(1)).forEach(k=>{const r=C.barRow(mnum(k)+' · '+mname(k),by[k][0],by[k][1]);if(pct(...by[k])<pass)r.classList.add('weak');bm.appendChild(r)});c.appendChild(bm)}
 const wrong=R.ans.filter(a=>!a.ok);
 if(wrong.length){const wl=el('div','exwrong');wl.appendChild(el('h3',null,'Fout of overgeslagen ('+wrong.length+')'));wrong.forEach(a=>{const r=el('div','exw');r.appendChild(el('div','exwq',a.x.q));
  const yours=a.skip?'(overgeslagen)':a.x.type==='mc'?[...a.pick].map(i=>a.x.opts[i].t).join(' + ')||'(niets)':a.v||'(niets)';
  const right=a.x.type==='mc'?a.x.opts.filter(t=>t.ok).map(t=>t.t).join(' + '):a.x.a;
  r.append(el('div','yt','Jij: '+yours),el('div','rt','Juist: '+right));if(a.x.e)r.appendChild(el('div','exwe',a.x.e));wl.appendChild(r)});c.appendChild(wl)}
 const a=el('div','acts');const kind=R.kind,key=R.key,qs=R.qs;
 if(wrong.length)a.appendChild(btn('pri','Fouten opnieuw oefenen',()=>{run({kind:'x',key,title:'Fouten',qs:shuf(wrong.map(w=>w.x.type==='mc'?Object.assign({},w.x,{opts:shuf(w.x.opts)}):(w.x.id.includes(':g')?gen(w.x.m):w.x))),fb:true})}));
 const wasEnd=!!R.end;a.appendChild(btn(wrong.length?'':'pri','Opnieuw',()=>kind==='f'?startFinal(qs.length,wasEnd):kind==='q'?startQuiz(key):run({kind:'x',key,title:'Fouten',qs:shuf(qs),fb:true})));a.appendChild(btn('','Terug naar het overzicht',overview));
 c.appendChild(a);w.appendChild(c);w.scrollIntoView({behavior:'smooth',block:'start'});
 const keep=R;R=Object.assign({},keep,{over:true});sideResult(p,ok,n)}
function sideRun(){const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,R.title));
 s.appendChild(C.barRow('Beantwoord',R.ans.length,R.qs.length));if(R.fb)s.appendChild(C.barRow('Juist',R.ans.filter(a=>a.ok).length,R.ans.length||0));
 if(R.end){const t=el('div','extimer');t.id='extimer';s.appendChild(t);tick()}
 s.appendChild(el('p','keyhint','1–5 kies · Enter volgende · Tab weet ik niet · Esc stoppen'))}
function sideResult(p,ok,n){const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Resultaat'));s.appendChild(C.barRow('Juist',ok,n));sideHistory()}
function sideHistory(){}
let tmr=null;function tick(){const t=$('extimer');if(!R||!R.end||R.over){clearInterval(tmr);tmr=null;return}const left=R.end-Date.now();
 if(left<=0){clearInterval(tmr);tmr=null;result('time');return}if(t){const m=Math.floor(left/60000),s2=Math.floor(left%60000/1000);t.textContent='Nog '+m+':'+String(s2).padStart(2,'0');t.classList.toggle('low',left<120000)}
 if(!tmr)tmr=setInterval(tick,1000)}

/* ---------- labs ---------- */
const PR={u:'>',p:'#',c:'(config)#',ci:'(config-if)#',cl:'(config-line)#'};
const IFT=['gigabitethernet','fastethernet','ethernet','serial','vlan','loopback'];
function prompt(L){const st=L.s[R.i];return st[0]==='pc'?'C:\\>':R.dev+PR[st[0]]}
function norm(v){return v.trim().replace(/\s+/g,' ').replace(/\b([a-zA-Z]+)\s+(\d+(\/\d+)+)/g,(m,a,b)=>IFT.some(t=>t.startsWith(a.toLowerCase()))?a+b:m)}
function match(v,pat,pc){const ut=norm(v).split(' '),pt=pat.match(/\{[^}]+\}|\S+/g);if(ut.length!==pt.length)return false;
 return pt.every((p,i)=>{const u=ut[i],ul=u.toLowerCase();
  if(p.startsWith('{if:')){const want=p.slice(4,-1).toLowerCase(),m=ul.match(/^([a-z]+)([\d/.]+)$/),wm=want.match(/^([a-z]+)([\d/.]+)$/);return !!m&&wm[1].startsWith(m[1])&&m[2]===wm[2]}
  if(p.startsWith('{')){const a=p.slice(1,-1),prev=(pt[i-1]||'').toLowerCase();return /password|secret/.test(prev)?u===a:ul===a.toLowerCase()}
  const k=p.toLowerCase();if(pc)return ul===k;if(ul==='ip'&&k!=='ip')return false;return ul.length>=(i===0?Math.min(2,k.length):1)&&k.startsWith(ul)})}
const clean=p=>p.replace(/\{if:([^}]+)\}/g,(m,a)=>a.replace(/^[a-z]/,c=>c.toUpperCase()).replace('ethernet','Ethernet')).replace(/[{}]/g,'');
function startLab(L){R={kind:'lab',key:L.id,L,title:L.t,i:0,ans:[],tries:0,dev:L.d==='Switch'?'Switch':L.d,log:[],qs:L.s};C.running(true);if(window.DSE_FOCUS)DSE_FOCUS.auto();ldraw()}
function ldraw(msg){const w=$('v-ex');w.innerHTML='';const L=R.L,c=el('div','card exlab');
 const m=el('div','cmeta'),l=el('span');l.append(el('span','step','Lab'),' '+L.t);m.append(l,el('span','num','Stap '+Math.min(R.i+1,L.s.length)+' van '+L.s.length));c.appendChild(m);
 const p=el('div','prog'),ps=el('span');ps.style.width=(100*R.i/L.s.length)+'%';p.appendChild(ps);c.appendChild(p);
 if(R.i===0&&!R.log.length)c.appendChild(el('p','exintro',L.i));
 const st=L.s[R.i];c.appendChild(el('div','extask',st[1]));
 const term=el('div','term');R.log.forEach(r=>{const d=el('div','tl'+(r.bad?' bad':''));d.append(el('span','tp',r.p),r.v);term.appendChild(d);if(r.out)term.appendChild(el('div','to',r.out))});
 const line=el('div','tl in'),pp=el('span','tp',prompt(L)),inp=el('input');inp.id='lab-in';inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('autocapitalize','off');inp.setAttribute('aria-label','Commando');
 line.append(pp,inp);term.appendChild(line);c.appendChild(term);
 if(msg)c.appendChild(msg);
 const a=el('div','acts');a.appendChild(btn('','Weet ik niet (Tab)',()=>lskip()));c.appendChild(a);w.appendChild(c);
 term.onclick=()=>inp.focus();setTimeout(()=>{inp.focus({preventScroll:true});term.scrollTop=term.scrollHeight},0);
 inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();lcheck(inp.value)}});
 sideLab()}
function lcheck(v){if(!v.trim())return;const L=R.L,st=L.s[R.i],pc=st[0]==='pc';const ok=st[2].some(p=>match(v,p,pc));
 if(ok){R.log.push({p:prompt(L),v:v.trim()});R.ans.push({x:{q:st[1],a:clean(st[2][0]),e:st[3]},ok:R.tries===0,v:v.trim(),tries:R.tries});
  const hn=st[2][0].match(/^hostname \{(.+)\}$/);if(hn)R.dev=norm(v).split(' ')[1];
  R.tries=0;R.i++;if(R.i>=L.s.length){lresult();return}ldraw()}
 else{R.tries++;R.log.push({p:prompt(L),v:v.trim(),bad:1,out:'% Invalid input or wrong command for this step'});
  if(R.tries>=3){lskip(true);return}
  const h=el('div','fb no');h.appendChild(el('p',null,R.tries===1?'Niet juist. Tip: het begint met "'+clean(st[2][0]).split(' ')[0]+'".':'Nog niet. Tip: '+clean(st[2][0]).split(' ').map((w,i)=>i<2?w:w.replace(/./g,'·')).join(' ')));ldraw(h)}}
function lskip(auto){const L=R.L,st=L.s[R.i],a=clean(st[2][0]);R.log.push({p:prompt(L),v:a,out:'(antwoord getoond)'});R.ans.push({x:{q:st[1],a,e:st[3]},ok:false,skip:!auto,v:''});
 if(/^hostname /.test(a))R.dev=a.split(' ')[1];R.tries=0;R.i++;
 const h=el('div','fb no');h.append(el('p',null,'Het juiste commando: '+a+(st[3]?'. '+st[3]:'')));if(R.i>=L.s.length){lresult();return}ldraw(h)}
function lresult(){C.running('done');const ok=R.ans.filter(a=>a.ok).length,n=R.ans.length,p=pct(ok,n),pass=C.sub().ex.pass;record('lab',R.key,p);
 const w=$('v-ex');w.innerHTML='';const c=el('div','card exres');const top=el('div','done');
 top.append(el('div','tick '+(p>=pass?'':'bad'),p>=pass?'✓':'✗'),el('div','big',p+'%'),el('p',null,ok+' van '+n+' stappen in één keer juist · '+(p>=pass?'Geslaagd!':'Nog eens proberen.')));c.appendChild(top);
 const sum=el('div','exwrong');sum.appendChild(el('h3',null,'Alle commando\'s'));R.ans.forEach(a=>{const r=el('div','exw '+(a.ok?'good':''));r.append(el('div','exwq',a.x.q),el('div','rt mono',a.x.a));if(!a.ok&&a.v)r.appendChild(el('div','yt','Jij (na '+(a.tries+1)+' pogingen): '+a.v));sum.appendChild(r)});c.appendChild(sum);
 const L=R.L,acts=el('div','acts');acts.append(btn('pri','Opnieuw',()=>startLab(L)),btn('','Terug naar het overzicht',overview));c.appendChild(acts);w.appendChild(c);R=Object.assign({},R,{over:true});
 const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Resultaat'));s.appendChild(C.barRow('In één keer juist',ok,n))}
function sideLab(){const s=$('side');s.innerHTML='';s.appendChild(el('h2',null,'Lab'));s.appendChild(C.barRow('Stappen',R.i,R.L.s.length));s.appendChild(C.barRow('In één keer juist',R.ans.filter(a=>a.ok).length,R.ans.length||0));
 s.appendChild(el('p','keyhint','Enter uitvoeren · Tab weet ik niet · Esc stoppen'));s.appendChild(el('p','keyhint','Na 1 fout krijg je een tip, na 3 fouten het antwoord.'))}

/* ---------- toetsen ---------- */
document.addEventListener('keydown',e=>{if(!R||R.over||$('v-ex').hidden||!$('sdlg').hidden||!$('fpanel').hidden)return;
 if(e.key==='Escape'){e.preventDefault();stop();return}
 if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();if(R.kind==='lab')lskip();else if(!R.st)skip();return}
 const tg=e.target.tagName;if(tg==='INPUT')return;
 if(R.kind!=='lab'){const x=cur();if(!R.st&&x.type==='mc'&&/^[1-9]$/.test(e.key)&&x.opts[+e.key-1]){e.preventDefault();choose(+e.key-1)}
  else if(e.key==='Enter'&&(tg!=='BUTTON')){e.preventDefault();if(R.st)next();else if(x.multi)submit()}}});
function stop(){clearInterval(tmr);tmr=null;overview()}

window.DSE_OEF={open(ctx){C=ctx;overview()},stop,refresh(){if(!R||R.over)overview()},busy:()=>!!R&&!R.over};
}
