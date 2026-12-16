/* Linux-simulator, kern: machine, bestandssysteem met rechten (ook ACL, setgid, sticky), bash-parser en uitvoering.
   Commando's staan in js/lx/cmds.js en js/lx/sys.js (die registreren zich via LX.def). */
(function(G){
'use strict';
const DATA=G.DSE_LXDATA||(typeof require!=='undefined'?require('./data.js'):null);
const LX=G.DSE_LX=G.DSE_LX||{};
const CMD=LX.CMD=LX.CMD||{};
LX.def=(names,fn,o)=>{[].concat(names).forEach(n=>{CMD[n]=fn;if(o)fn.o=o})};
const now=()=>Date.now();
class Err extends Error{constructor(code,msg){super(msg||code);this.code=code}}
LX.Err=Err;
const MSG={ENOENT:'No such file or directory',EACCES:'Permission denied',ENOTDIR:'Not a directory',EEXIST:'File exists',EISDIR:'Is a directory',ENOTEMPTY:'Directory not empty',EPERM:'Operation not permitted',EINVAL:'Invalid argument'};
LX.MSG=MSG;

/* ---------------- tekstbestanden lezen: passwd, group, shadow ---------------- */
function parseDB(txt,n){return (txt||'').split('\n').filter(l=>l.trim()&&!l.startsWith('#')).map(l=>{const f=l.split(':');while(f.length<n)f.push('');return f})}

class Machine{
 constructor(saved){this.io=null;this.load(saved)}
 /* ---------- toestand ---------- */
 load(saved){
  if(saved&&saved.fs){this.st=saved}else this.st=this.fresh();
  this.sess=[];this.login('student',true,true);
 }
 fresh(){return {v:1,fs:DATA.freshFS(),pk:Object.keys(DATA.PKGS).filter(k=>DATA.PKGS[k].pre),sn:Object.keys(DATA.SNAPS).filter(k=>DATA.SNAPS[k].pre).map(k=>({n:k,v:DATA.SNAPS[k].v,rev:1})),snch:[],aptUp:false,locdb:null,at:[],atn:0,hist:[],tz:'Etc/UTC',conn:{},boot:now(),pw:{student:'pxl'}}}
 save(){return this.st}
 reset(){this.st=this.fresh();this.sess=[];this.login('student',true,true)}
 get fs(){return this.st.fs}
 /* ---------- gebruikers en groepen (uit /etc/passwd, /etc/group, /etc/shadow) ---------- */
 rd(p){const n=this.node(p);return n&&n.t==='f'?n.d:''}
 wr(p,d){const n=this.node(p);if(n){n.d=d;n.mt=now()}}
 users(){return parseDB(this.rd('/etc/passwd'),7).map(f=>({name:f[0],uid:+f[2],gid:+f[3],gecos:f[4],home:f[5],shell:f[6]}))}
 groups(){return parseDB(this.rd('/etc/group'),4).map(f=>({name:f[0],gid:+f[2],mem:f[3]?f[3].split(',').filter(Boolean):[]}))}
 user(x){const u=this.users();return u.find(v=>v.name===x)||(/^\d+$/.test(String(x))?u.find(v=>v.uid===+x):null)}
 group(x){const g=this.groups();return g.find(v=>v.name===x)||(/^\d+$/.test(String(x))?g.find(v=>v.gid===+x):null)}
 uname(uid){const u=this.users().find(v=>v.uid===uid);return u?u.name:String(uid)}
 gname(gid){const g=this.groups().find(v=>v.gid===gid);return g?g.name:String(gid)}
 gidsOf(name){const u=this.user(name);if(!u)return [];const s=[u.gid];this.groups().forEach(g=>{if(g.mem.includes(name)&&!s.includes(g.gid))s.push(g.gid)});return s}
 setUsers(list){this.wr('/etc/passwd',list.map(u=>[u.name,'x',u.uid,u.gid,u.gecos||'',u.home,u.shell].join(':')).join('\n')+'\n')}
 setGroups(list){this.wr('/etc/group',list.map(g=>[g.name,'x',g.gid,g.mem.join(',')].join(':')).join('\n')+'\n')}
 shadow(){return parseDB(this.rd('/etc/shadow'),9)}
 setShadow(rows){this.wr('/etc/shadow',rows.map(r=>r.join(':')).join('\n')+'\n')}
 pwOk(name,pw){const r=this.shadow().find(f=>f[0]===name);return !!r&&r[1].startsWith('$6$')&&r[1]===('$6$pxl$'+DATA.hash(pw))}
 setPw(name,pw){const rows=this.shadow();const r=rows.find(f=>f[0]===name);const h=pw==null?'!':'$6$pxl$'+DATA.hash(pw);if(r)r[1]=h;else rows.push([name,h,'20000','0','99999','7','','','']);this.setShadow(rows);this.st.pw[name]=pw}
 /* ---------- sessies (inloggen, su, uitloggen) ---------- */
 cred(name){const u=this.user(name);return {uid:u.uid,gid:u.gid,groups:this.gidsOf(name),user:name}}
 login(name,login,first){
  const u=this.user(name)||this.user('student');const home=u.home;
  const X={cred:this.cred(u.name),cwd:'/',old:'',umask:u.uid===0?0o022:0o002,vars:{},exp:{},alias:{},args:[],status:0,sudoAt:0,tty:this.sess.length?'pts/1':'pts/0'};
  X.vars={HOME:home,USER:u.name,LOGNAME:u.name,SHELL:u.shell||'/bin/bash',PATH:DATA.PATHDEF,PWD:home,LANG:'en_US.UTF-8',HOSTNAME:DATA.HOST,UID:String(u.uid),TERM:'xterm-256color',SHLVL:String(this.sess.length+1),BASH_VERSION:'5.2.21(1)-release','-':'himBHs',HISTCONTROL:'ignoreboth'};
  ['HOME','USER','LOGNAME','SHELL','PATH','PWD','LANG','TERM','SHLVL'].forEach(k=>X.exp[k]=1);
  const hn=this.node(home);X.cwd=hn&&hn.t==='d'?home:'/';
  this.sess.push(X);
  if(login)this.runRc(X,first);
  return X}
 get X(){return this.sess[this.sess.length-1]}
 /* login-scripts: /etc/profile, ~/.profile (dat ~/.bashrc en ~/.bash_aliases inleest) */
 runRc(X,first){const io={out(){},err(){},tty:false,stdin:null};const files=['/etc/profile',X.vars.HOME+'/.profile'].concat(X.cred.uid===0?['/root/.bashrc']:[]);
  const prev=this._rc;this._rc=(async()=>{if(prev)await prev;for(const p of files){const n=this.node(p);if(!n||n.t!=='f')continue;try{await this.runScript(n.d,['-bash'],X,io,true)}catch(e){}}})()}
 /* ---------- paden ---------- */
 abs(p,X){X=X||this.X;if(p==null||p==='')return X.cwd;if(p[0]!=='/')p=(X.cwd==='/'?'':X.cwd)+'/'+p;const out=[];p.split('/').forEach(s=>{if(!s||s==='.')return;if(s==='..')out.pop();else out.push(s)});return '/'+out.join('/')}
 /* zoekt een knoop; controleert x-recht op elke map onderweg */
 walk(p,X,o){o=o||{};X=X||this.X;const cr=o.cred||X.cred;const parts=this.abs(p,X).split('/').filter(Boolean);let n=this.fs,par=null,path='',name='';const seen=o.seen||0;
  for(let i=0;i<parts.length;i++){
   if(n.t==='l'){const r=this.walk(n.to[0]==='/'?n.to:(path.replace(/\/[^/]*$/,'')||'/')+'/'+n.to,X,{cred:cr,seen:seen+1});n=r.n}
   if(n.t!=='d')throw new Err('ENOTDIR');
   if(!this.can(n,'x',cr))throw new Err('EACCES');
   par=n;name=parts[i];path+='/'+name;n=n.c[name];
   if(!n){if(o.parent&&i===parts.length-1)return {n:null,par,name,path};throw new Err('ENOENT')}
   if(n.t==='l'&&(i<parts.length-1||!o.nofollow)){if(seen>8)throw new Err('ELOOP','Too many levels of symbolic links');const tgt=n.to[0]==='/'?n.to:(path.replace(/\/[^/]*$/,'')||'/')+'/'+n.to;if(i===parts.length-1){const r=this.walk(tgt,X,Object.assign({},o,{seen:seen+1}));return {n:r.n,par:r.par,name:r.name,path:r.path}}}
  }
  return {n,par,name,path:path||'/'}}
 node(p){try{return this.walk(p,null,{cred:{uid:0,gid:0,groups:[0]}}).n}catch(e){return null}}
 /* ---------- rechten ---------- */
 can(n,w,cr){if(!n)return false;const b=w==='r'?4:w==='w'?2:1;
  if(cr.uid===0){if(b!==1)return true;return n.t==='d'||!!(n.m&0o111)}
  if(n.u===cr.uid)return !!((n.m>>6)&b);
  const a=n.acl;
  if(a&&(Object.keys(a.u).length||Object.keys(a.g).length)){const mask=(n.m>>3)&7;
   if(a.u[cr.uid]!=null)return !!(a.u[cr.uid]&mask&b);
   let hit=false,ok=false;if(cr.groups.includes(n.g)){hit=true;if(a.go&mask&b)ok=true}
   Object.keys(a.g).forEach(g=>{if(cr.groups.includes(+g)){hit=true;if(a.g[g]&mask&b)ok=true}});
   if(hit)return ok;return !!(n.m&b)}
  if(cr.groups.includes(n.g))return !!((n.m>>3)&b);
  return !!(n.m&b)}
 /* mag de gebruiker iets in map par verwijderen/hernoemen? (w+x op de map, sticky bit) */
 canUnlink(par,child,cr){if(!this.can(par,'w',cr)||!this.can(par,'x',cr))return false;if(cr.uid!==0&&(par.m&0o1000)&&child.u!==cr.uid&&par.u!==cr.uid)return false;return true}
 /* nieuwe knoop maken in par (umask, setgid en default-ACL toepassen) */
 mk(par,name,t,X,o){o=o||{};const cr=(o.cred||X.cred);const base=t==='d'?0o777:0o666;let m=o.mode!=null?o.mode:(base&~X.umask);
  const n=t==='d'?{t:'d',m,u:cr.uid,g:cr.gid,mt:now(),c:{}}:{t:'f',m,u:cr.uid,g:cr.gid,mt:now(),d:o.data||''};
  if(par.m&0o2000){n.g=par.g;if(t==='d')n.m|=0o2000}
  if(par.acl&&par.acl.d){const d=par.acl.d;n.acl={u:Object.assign({},d.u),g:Object.assign({},d.g),go:d.go};
   const own=d.uo!=null?d.uo:7,oth=d.o!=null?d.o:7,mask=d.mask!=null?d.mask:7;const lim=t==='d'?7:6;
   n.m=(n.m&0o7000)|((own&((m>>6)&7)&lim)<<6)|((mask&lim&((m>>3)|7))<<3)|(oth&(m&7)&lim);if(!Object.keys(n.acl.u).length&&!Object.keys(n.acl.g).length)n.m=(n.m&~0o70)|((d.go&lim)<<3);
   if(t==='d')n.acl.d=JSON.parse(JSON.stringify(d))}
  par.c[name]=n;par.mt=now();return n}
 /* ---------- uitvoer en invoer naar het scherm ---------- */
 term(){return this.io||{write(){},ask:async()=>'',clear(){},edit:async()=>null,readAll:async()=>'',note(){}}}
 /* ================= bash ================= */
 /* geschiedenis-expansie: !!, !n, !-n, !tekst */
 histExpand(line){const H=this.st.hist;let changed=false;
  const sq=[];let q=false;for(let i=0;i<line.length;i++){if(line[i]==="'")q=!q;sq[i]=q}
  const out=line.replace(/!(!|-?\d+|[A-Za-z][^\s;|&\]]*)/g,(m,k,off)=>{if(line[off-1]==='\\'||line[off-1]==='['||line[off-1]==='^'||sq[off])return m;let r=null;if(k==='!')r=H[H.length-1];else if(/^-?\d+$/.test(k)){const i=+k;r=i<0?H[H.length+i]:H[i-1]}else{for(let i=H.length-1;i>=0;i--)if(H[i].startsWith(k)){r=H[i];break}}if(r==null)throw new Err('HIST','-bash: '+m+': event not found');changed=true;return r});
  return {line:out,changed}}
 addHist(line){if(!line.trim()||/^\s/.test(line))return;const H=this.st.hist;if(H[H.length-1]===line)return;H.push(line);if(H.length>1000)H.shift();
  const X=this.X;const hf=this.node(X.vars.HOME+'/.bash_history');if(hf&&hf.t==='f')hf.d=H.slice(0,-1).join('\n')+(H.length>1?'\n':'')}
 /* één invoer uitvoeren (een of meer regels) */
 async run(text){if(this._rc)await this._rc;const io=this.term();let line=text;
  try{const h=this.histExpand(text);if(h.changed){line=h.line;io.write(line+'\n','echo')}}catch(e){io.write(e.message+'\n','err');this.X.status=1;return 1}
  this.addHist(line);
  this.atTick();
  let ast;try{ast=this.parse(line,this.X)}catch(e){if(e.code==='INCOMPLETE')throw e;io.write((e.message||String(e))+'\n','err');this.X.status=2;return 2}
  try{await this.execList(ast,this.X,{out:s=>io.write(s,'out'),err:s=>io.write(s,'err'),tty:true,stdin:null})}
  catch(e){if(e&&e.code==='EXIT'){this.logout();return 0}if(e&&e.code==='REBOOT'){return 0}io.write((e&&e.message||String(e))+'\n','err')}
  return this.X.status}
 /* is de invoer volledig (aanhalingstekens dicht, heredoc klaar, for/if afgesloten)? */
 complete(text){try{this.parse(text,this.X);return true}catch(e){return e.code!=='INCOMPLETE'}}
 logout(){const io=this.term();if(this.sess.length>1){this.sess.pop();io.write('logout\n','dim');return}
  io.write('logout\n\nUbuntu 24.04.1 LTS '+DATA.HOST+' tty1\n\n'+DATA.HOST+' login: student\nPassword:\nWelcome back!\n\n','dim');this.sess=[];this.login('student',true)}
 /* ---------- tokenizer ---------- */
 /* een woord = lijst tekens {c,q} met q: 0 zonder quotes, 1 enkele, 2 dubbele; of {sub} / {v} voor $(...) en $VAR */
 lex(src,X){const T=[];let i=0;const n=src.length;const pendHere=[];
  const inc=()=>{throw new Err('INCOMPLETE','incomplete')};
  const readSub=(start)=>{let d=1,j=start,q=0;while(j<n){const c=src[j];if(q===1){if(c==="'")q=0}else if(q===2){if(c==='\\'){j++}else if(c==='"')q=0}else{if(c==='\\')j++;else if(c==="'")q=1;else if(c==='"')q=2;else if(c==='(')d++;else if(c===')'){d--;if(!d)return j}}j++}inc()};
  const dollar=(w,q)=>{const c=src[i+1];
   if(c==='('){if(src[i+2]==='('){const e=src.indexOf('))',i);if(e<0)inc();w.push({ar:src.slice(i+3,e),q});i=e+2;return true}const e=readSub(i+2);w.push({sub:src.slice(i+2,e),q});i=e+1;return true}
   if(c==='{'){const e=src.indexOf('}',i);if(e<0)inc();w.push({v:src.slice(i+2,e),q});i=e+1;return true}
   const m=/^([A-Za-z_][A-Za-z0-9_]*|[0-9?#@*$!-])/.exec(src.slice(i+1));if(m){w.push({v:m[1],q});i+=1+m[1].length;return true}
   return false};
  while(i<n){const c=src[i];
   if(c===' '||c==='\t'){i++;continue}
   if(c==='\\'&&src[i+1]==='\n'){i+=2;continue}
   if(c==='\n'){T.push({op:'nl'});i++;
    if(pendHere.length){for(const h of pendHere){let body='';while(true){if(i>=n)inc();let e=src.indexOf('\n',i);const lineEnd=e<0?n:e;let ln=src.slice(i,lineEnd);if(h.strip)ln=ln.replace(/^\t+/,'');if(ln===h.delim){i=e<0?n:e+1;break}if(e<0)inc();body+=ln+'\n';i=e+1}h.r.body=h.quoted?body:body;h.r.expand=!h.quoted}pendHere.length=0}
    continue}
   if(c==='#'){while(i<n&&src[i]!=='\n')i++;continue}
   /* operatoren en omleidingen */
   const rest=src.slice(i,i+4);let m;
   if((m=/^(&>>|&>|\|&|&&|\|\||;;|\d?>>|\d?>&\d|\d?>\||\d?>|<<-|<<<|<<|<|\||;|&|\(|\))/.exec(src.slice(i,i+5)))){
    const op=m[1];
    if(/^[<>]|^\d[<>]|^&>/.test(op)){
     if(op.includes('>&')){const a=op.match(/^(\d?)>&(\d)$/);T.push({op:'redir',fd:a[1]?+a[1]:1,kind:'dup',to:+a[2]});i+=op.length;continue}
     const fd=/^\d/.test(op)?+op[0]:(op[0]==='<'?0:(op.startsWith('&')?'&':1));const kind=op.replace(/^\d|^&/,'');i+=op.length;
     while(src[i]===' '||src[i]==='\t')i++;
     if(kind==='<<'||kind==='<<-'){let j=i;let quoted=false,delim='';while(j<n&&!/\s|;|\||&/.test(src[j])){if(src[j]==="'"||src[j]==='"'){quoted=true;j++;continue}delim+=src[j];j++}if(!delim)throw new Err('SYNTAX',"-bash: syntax error near unexpected token `newline'");const r={op:'redir',fd:0,kind:'here',body:'',expand:!quoted};T.push(r);pendHere.push({delim,quoted,strip:kind==='<<-',r});i=j;continue}
     const w=this.lexWord(src,i,dollar,inc);i=w.i;if(!w.w.length)throw new Err('SYNTAX',"-bash: syntax error near unexpected token `newline'");T.push({op:'redir',fd,kind:kind==='<<<'?'herestr':kind,w:w.w});continue}
    T.push({op});i+=op.length;continue}
   const w=this.lexWord(src,i,dollar,inc);i=w.i;T.push({w:w.w})}
  if(pendHere.length)inc();
  return T}
 lexWord(src,i,dollar,inc){const n=src.length;const w=[];let q=0;
  const proxy={get i(){return i},set i(v){i=v}};
  const dl=(qq)=>{const save=i;const r=dollarAt(qq);return r};
  const self=this;
  function dollarAt(qq){const c=src[i+1];
   if(c==='('){if(src[i+2]==='('){const e=src.indexOf('))',i);if(e<0)inc();w.push({ar:src.slice(i+3,e),q:qq});i=e+2;return true}let d=1,j=i+2,qs=0;while(j<n){const ch=src[j];if(qs===1){if(ch==="'")qs=0}else if(qs===2){if(ch==='\\')j++;else if(ch==='"')qs=0}else{if(ch==='\\')j++;else if(ch==="'")qs=1;else if(ch==='"')qs=2;else if(ch==='(')d++;else if(ch===')'){d--;if(!d)break}}j++}if(j>=n)inc();w.push({sub:src.slice(i+2,j),q:qq});i=j+1;return true}
   if(c==='{'){const e=src.indexOf('}',i);if(e<0)inc();w.push({v:src.slice(i+2,e),q:qq});i=e+1;return true}
   const m=/^([A-Za-z_][A-Za-z0-9_]*|[0-9?#@*$!-])/.exec(src.slice(i+1,i+64));if(m){w.push({v:m[1],q:qq});i+=1+m[1].length;return true}
   return false}
  while(i<n){const c=src[i];
   if(q===0){
    if(/[\s|&;<>()]/.test(c))break;
    if(c==='\\'){if(i+1>=n)inc();if(src[i+1]==='\n'){i+=2;continue}w.push({c:src[i+1],q:1});i+=2;continue}
    if(c==="'"){q=1;i++;w.push({c:'',q:1});continue}
    if(c==='"'){q=2;i++;w.push({c:'',q:2});continue}
    if(c==='`'){const e=src.indexOf('`',i+1);if(e<0)inc();w.push({sub:src.slice(i+1,e),q:0});i=e+1;continue}
    if(c==='$'&&dollarAt(0))continue;
    w.push({c,q:0});i++;continue}
   if(q===1){if(c==="'"){q=0;i++;continue}w.push({c,q:1});i++;continue}
   /* q===2 */
   if(c==='"'){q=0;i++;continue}
   if(c==='\\'&&/[$`"\\\n]/.test(src[i+1]||'')){if(src[i+1]!=='\n')w.push({c:src[i+1],q:2});i+=2;continue}
   if(c==='`'){const e=src.indexOf('`',i+1);if(e<0)inc();w.push({sub:src.slice(i+1,e),q:2});i=e+1;continue}
   if(c==='$'&&dollarAt(2))continue;
   w.push({c,q:2});i++}
  if(q!==0)inc();
  return {w,i}}
 /* ---------- parser ---------- */
 parse(src,X){const T=this.lex(src,X);let p=0;const self=this;const inc=()=>{throw new Err('INCOMPLETE','incomplete')};
  const word=t=>t&&t.w&&t.w.every(x=>x.c!=null&&x.q===0)?t.w.map(x=>x.c).join(''):null;
  const kw=(t,k)=>word(t)===k;
  const skipNl=()=>{while(T[p]&&(T[p].op==='nl'||T[p].op===';'))p++};
  const syntax=t=>{throw new Err('SYNTAX',"-bash: syntax error near unexpected token `"+(t?(t.op||word(t)||'?'):'newline')+"'")};
  function list(stop){const items=[];skipNl();
   while(p<T.length){const t=T[p];if(stop&&word(t)!=null&&stop.includes(word(t)))break;if(t.op===')'&&stop&&stop.includes(')'))break;if(t.op===';;'&&stop&&stop.includes(';;'))break;
    const ao=andor(stop);items.push(ao);
    const s=T[p];if(!s)break;if(s.op===';'||s.op==='nl'||s.op==='&'){p++;skipNl();continue}
    if(stop&&(word(s)!=null&&stop.includes(word(s))||s.op===')'&&stop.includes(')')||s.op===';;'&&stop.includes(';;')))break;
    syntax(s)}
   return items}
  function andor(stop){const parts=[pipeline(stop)];const ops=[];while(T[p]&&(T[p].op==='&&'||T[p].op==='||')){ops.push(T[p].op);p++;while(T[p]&&T[p].op==='nl')p++;if(!T[p])inc();parts.push(pipeline(stop))}return {t:'andor',parts,ops}}
  function pipeline(stop){let neg=false;if(kw(T[p],'!')){neg=true;p++}const cmds=[command(stop)];const amp=[];while(T[p]&&(T[p].op==='|'||T[p].op==='|&')){amp.push(T[p].op==='|&');p++;while(T[p]&&T[p].op==='nl')p++;if(!T[p])inc();cmds.push(command(stop))}return {t:'pipe',cmds,amp,neg}}
  function command(stop){const t=T[p];if(!t)inc();
   const w=word(t);
   if(w==='for'){p++;const v=word(T[p]);if(!v)syntax(T[p]);p++;let items=null;if(kw(T[p],'in')){p++;items=[];while(T[p]&&T[p].w){items.push(T[p].w);p++}}if(!T[p])inc();if(T[p].op===';'||T[p].op==='nl')p++;skipNl();if(!T[p])inc();if(!kw(T[p],'do'))syntax(T[p]);p++;const body=list(['done']);if(!T[p])inc();p++;return redirs({t:'for',v,items,body})}
   if(w==='while'||w==='until'){p++;const cond=list(['do']);if(!T[p])inc();p++;const body=list(['done']);if(!T[p])inc();p++;return redirs({t:'while',until:w==='until',cond,body})}
   if(w==='if'){p++;const arms=[];let cond=list(['then']);if(!T[p])inc();p++;let body=list(['elif','else','fi']);arms.push([cond,body]);let els=null;
    while(true){if(!T[p])inc();const k=word(T[p]);if(k==='elif'){p++;cond=list(['then']);if(!T[p])inc();p++;body=list(['elif','else','fi']);arms.push([cond,body]);continue}if(k==='else'){p++;els=list(['fi']);if(!T[p])inc();p++;break}if(k==='fi'){p++;break}syntax(T[p])}
    return redirs({t:'if',arms,els})}
   if(w==='case'){p++;const sw=T[p].w;p++;skipNl();if(!kw(T[p],'in'))(T[p]?syntax(T[p]):inc());p++;const arms=[];skipNl();
    while(true){if(!T[p])inc();if(kw(T[p],'esac')){p++;break}if(T[p].op==='(')p++;const pats=[];while(T[p]&&T[p].w){pats.push(T[p].w);p++;if(T[p]&&T[p].op==='|'){p++;continue}break}if(!T[p])inc();if(T[p].op!==')')syntax(T[p]);p++;const body=list([';;','esac']);if(!T[p])inc();if(T[p].op===';;')p++;skipNl();arms.push([pats,body])}
    return redirs({t:'case',sw,arms})}
   if(w==='{'){p++;const body=list(['}']);if(!T[p])inc();p++;return redirs({t:'group',body})}
   if(t.op==='('){p++;const body=list([')']);if(!T[p])inc();p++;return redirs({t:'sub',body})}
   if(w&&['then','do','done','fi','else','elif','esac','}'].includes(w)&&!(stop&&stop.includes(w)))syntax(t);
   /* gewoon commando */
   const c={t:'simple',assign:[],argv:[],redir:[]};let first=true;
   while(p<T.length){const k=T[p];
    if(k.op==='redir'){c.redir.push(k);p++;continue}
    if(!k.w)break;
    if(first&&c.argv.length===0){const raw=k.w.map(x=>x.c!=null?x.c:'\u0000').join('');const m=/^([A-Za-z_][A-Za-z0-9_]*)=/.exec(raw);if(m&&k.w.slice(0,m[0].length).every(x=>x.c!=null&&x.q===0)){c.assign.push([m[1],k.w.slice(m[0].length)]);p++;continue}}
    if(c.argv.length===0&&first){const wd=word(k);
     /* aliassen (enkel zonder quotes en niet recursief) */
     if(wd&&X&&X.alias[wd]!=null&&!(c._al||[]).includes(wd)){const sub=self.lex(X.alias[wd]+' ',X).filter(z=>z.w||z.op==='redir');c._al=(c._al||[]).concat(wd);T.splice(p,1,...sub);continue}}
    c.argv.push(k.w);p++;first=false}
   if(!c.argv.length&&!c.assign.length&&!c.redir.length)syntax(T[p]);
   return c}
  function redirs(node){node.redir=[];while(T[p]&&T[p].op==='redir'){node.redir.push(T[p]);p++}return node}
  const items=list(null);if(p<T.length)syntax(T[p]);return items}
 /* ---------- expansie ---------- */
 getVar(name,X){if(name==='?')return String(X.status);if(name==='#')return String(Math.max(0,X.args.length-1));if(name==='@'||name==='*')return X.args.slice(1).join(' ');if(name==='$')return '4242';if(name==='!')return '';if(/^\d$/.test(name))return X.args[+name]||'';if(name==='RANDOM')return String(Math.floor(Math.random()*32768));if(name==='PWD')return X.cwd;if(name==='OLDPWD')return X.old;
  const v=X.vars[name];return v==null?'':v}
 async expandWord(w,X,o){o=o||{};
  /* 1. brace-expansie op ongequote {a,b} */
  let variants=[w];if(!o.noBrace)variants=this.brace(w);
  const res=[];
  for(const v of variants){
   /* 2. tilde */
   let chars=v.slice();
   if(chars.length&&chars[0].c==='~'&&chars[0].q===0){let j=1,nm='';while(j<chars.length&&chars[j].c!=null&&chars[j].c!=='/'&&chars[j].q===0){nm+=chars[j].c;j++}const home=nm?(this.user(nm)||{}).home:X.vars.HOME;if(home!=null)chars=[...home].map(c=>({c,q:2})).concat(chars.slice(j))}
   /* 3. variabelen en command substitution */
   const out=[];
   for(const ch of chars){
    if(ch.v!=null){let val;const m=/^([A-Za-z_][A-Za-z0-9_]*|[0-9?#@*$!-])(?::?-(.*))?$/.exec(ch.v);if(m){val=this.getVar(m[1],X);if(!val&&m[2]!=null)val=m[2]}else val='';
     if(ch.v.startsWith('#')){val=String(this.getVar(ch.v.slice(1),X).length)}
     [...val].forEach(c=>out.push({c,q:ch.q===2?2:'x'}));continue}
    if(ch.sub!=null){const s=await this.capture(ch.sub,X);const val=s.replace(/\n+$/,'');[...val].forEach(c=>out.push({c,q:ch.q===2?2:'x'}));continue}
    if(ch.ar!=null){let val='0';try{const ex=ch.ar.replace(/\$?([A-Za-z_][A-Za-z0-9_]*)/g,(m0,nm)=>String(parseInt(this.getVar(nm,X))||0));if(/^[\d\s+\-*/%()]+$/.test(ex))val=String(Math.trunc(Function('return ('+ex+')')()))}catch(e){}[...val].forEach(c=>out.push({c,q:ch.q===2?2:'x'}));continue}
    out.push(ch)}
   if(o.noSplit){res.push(out.map(x=>x.c).join(''));continue}
   /* 4. woordsplitsing van ongequote expansies */
   const words=[];let cur=[],any=false;
   for(const ch of out){if(ch.q==='x'&&/[ \t\n]/.test(ch.c)){if(cur.length)words.push(cur);cur=[];continue}cur.push(ch);if(ch.q!=='x'||true)any=true}
   if(cur.length)words.push(cur);
   if(!words.length){if(out.some(x=>x.q===1||x.q===2))res.push('');continue}
   /* 5. globbing */
   for(const wd of words){const hasGlob=wd.some(x=>(x.q===0||x.q==='x')&&/[*?[]/.test(x.c));
    if(hasGlob&&!o.noGlob){const m=this.glob(wd,X);if(m.length){res.push(...m);continue}}
    res.push(wd.map(x=>x.c).join(''))}}
  return res}
 brace(w){/* zoek eerste ongequote { met , op diepte 1 */
  for(let i=0;i<w.length;i++){if(w[i].c==='{'&&w[i].q===0){let d=0,commas=[],j=i;for(;j<w.length;j++){const x=w[j];if(x.q!==0||x.c==null)continue;if(x.c==='{')d++;else if(x.c==='}'){d--;if(!d)break}else if(x.c===','&&d===1)commas.push(j)}
    if(j<w.length){if(commas.length){const pre=w.slice(0,i),post=w.slice(j+1);const parts=[];let s=i+1;commas.concat([j]).forEach(e=>{parts.push(w.slice(s,e));s=e+1});return parts.flatMap(pt=>this.brace(pre.concat(pt,post)))}
     const inner=w.slice(i+1,j).map(x=>x.c).join('');const r=/^(-?\d+)\.\.(-?\d+)$/.exec(inner)||/^([a-zA-Z])\.\.([a-zA-Z])$/.exec(inner);
     if(r){const num=/\d/.test(r[1]);let a=num?+r[1]:r[1].charCodeAt(0),b=num?+r[2]:r[2].charCodeAt(0);const st=a<=b?1:-1;const pre=w.slice(0,i),post=w.slice(j+1);const out=[];for(let k=a;st>0?k<=b:k>=b;k+=st){const s=num?String(k):String.fromCharCode(k);out.push(...this.brace(pre.concat([...s].map(c=>({c,q:0})),post)))}return out}}}}
  return [w]}
 /* globpatroon -> regex; gequote tekens zijn letterlijk */
 globRe(chars){let re='';for(let i=0;i<chars.length;i++){const x=chars[i];const c=x.c;if(x.q===1||x.q===2){re+=c.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');continue}
   if(c==='*')re+='[^/]*';else if(c==='?')re+='[^/]';else if(c==='['){let j=i+1,cls='';if(chars[j]&&(chars[j].c==='!'||chars[j].c==='^')){cls+='^';j++}if(chars[j]&&chars[j].c===']'){cls+='\\]';j++}while(j<chars.length&&chars[j].c!==']'){const cc=chars[j].c;cls+=(cc==='\\'?'\\\\':cc);j++}if(j>=chars.length){re+='\\[';continue}re+='['+cls+']';i=j}
   else re+=c.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&')}
  return re}
 glob(chars,X){/* splits op / */
  const segs=[[]];chars.forEach(x=>{if(x.c==='/'&&(x.q===0||x.q==='x'||x.q===1||x.q===2))segs.push([]);else segs[segs.length-1].push(x)});
  const absP=chars.length&&chars[0].c==='/';let bases=[absP?'/':''];
  const start=absP?1:0;
  for(let s=start;s<segs.length;s++){const seg=segs[s];const isLast=s===segs.length-1;
   const hasG=seg.some(x=>(x.q===0||x.q==='x')&&/[*?[]/.test(x.c));const lit=seg.map(x=>x.c).join('');const next=[];
   for(const b of bases){
    if(!hasG){const p=b+(b&&!b.endsWith('/')?'/':'')+lit;if(isLast||this.exists(p,X))next.push(p);continue}
    let d;try{d=this.walk(b||'.',X).n}catch(e){continue}if(!d||d.t!=='d'||!this.can(d,'r',X.cred))continue;
    const re=new RegExp('^'+this.globRe(seg)+'$');const dot=seg[0]&&seg[0].c==='.';
    Object.keys(d.c).filter(n=>(dot||!n.startsWith('.'))&&re.test(n)).sort(collate).forEach(n=>next.push(b+(b&&!b.endsWith('/')?'/':'')+n))}
   bases=next;if(!bases.length)return []}
  if(!segs[segs.length-1].length)bases=bases.map(b=>b+'/');
  return bases}
 exists(p,X){try{this.walk(p,X);return true}catch(e){return false}}
 /* ---------- uitvoeren ---------- */
 async capture(src,X){let out='';const Y=this.subX(X);try{const ast=this.parse(src,Y);await this.execList(ast,Y,{out:s=>{out+=s},err:s=>this.term().write(s,'err'),tty:false,stdin:null})}catch(e){if(e.code!=='EXIT')this.term().write((e.message||e)+'\n','err')}X.status=Y.status;return out}
 subX(X){return Object.assign({},X,{vars:Object.assign({},X.vars),exp:Object.assign({},X.exp),alias:Object.assign({},X.alias),args:X.args.slice(),sub:true})}
 async execList(items,X,io){for(const ao of items){await this.execAndOr(ao,X,io)}return X.status}
 async execAndOr(ao,X,io){let st=await this.execPipe(ao.parts[0],X,io);for(let i=0;i<ao.ops.length;i++){if(ao.ops[i]==='&&'&&st!==0)continue;if(ao.ops[i]==='||'&&st===0)continue;st=await this.execPipe(ao.parts[i+1],X,io)}return st}
 async execPipe(pl,X,io){
  if(pl.cmds.length===1){const st=await this.execCmd(pl.cmds[0],X,io);if(pl.neg)X.status=st?0:1;return X.status}
  let input=io.stdin;let st=0;
  for(let i=0;i<pl.cmds.length;i++){const last=i===pl.cmds.length-1;let buf='';
   const sink=last?io:{out:s=>{buf+=s},err:pl.amp[i]?(s=>{buf+=s}):io.err,tty:false,stdin:input,piped:true};
   if(!last)sink.stdin=input;else sink.stdin=input;
   const sub=pl.cmds.length>1?this.subX(X):X;
   st=await this.execCmd(pl.cmds[i],sub,Object.assign({},sink,{stdin:input}));
   if(last&&sub!==X)X.status=st;input=buf}
  if(pl.neg)st=st?0:1;X.status=st;return st}
 /* omleidingen toepassen: geeft nieuwe io terug + een afsluitfunctie die bestanden schrijft */
 async redirect(rs,X,io){if(!rs||!rs.length)return {io,done:async()=>{}};
  const files=[];let nio=Object.assign({},io);
  for(const r of rs){
   if(r.kind==='dup'){if(r.fd===2&&r.to===1)nio.err=nio.out;else if(r.fd===1&&r.to===2)nio.out=nio.err;continue}
   if(r.kind==='here'){let body=r.body;if(r.expand){body=await this.expandHere(body,X)}nio.stdin=body;continue}
   if(r.kind==='herestr'){const v=(await this.expandWord(r.w,X,{noGlob:true,noSplit:true})).join(' ');nio.stdin=v+'\n';continue}
   const tgt=(await this.expandWord(r.w,X,{noSplit:true}))[0];
   if(r.kind==='<'){const t=this.readFile(tgt,X);if(t.err){throw new Err('REDIR','-bash: '+tgt+': '+t.err)}nio.stdin=t.d;nio.tty=false;continue}
   /* > >> */
   const f=this.openW(tgt,X,r.kind==='>>');if(f.err)throw new Err('REDIR','-bash: '+tgt+': '+f.err);
   const rec={f,buf:''};files.push(rec);const w=s=>{rec.buf+=s};
   if(r.fd===1){nio.out=w;nio.tty=false}else if(r.fd===2)nio.err=w;else if(r.fd==='&'){nio.out=w;nio.err=w;nio.tty=false}}
  return {io:nio,done:async()=>{for(const r of files)r.f.write(r.buf)}}}
 async expandHere(body,X){/* $VAR en $(..) in heredoc */
  let out='';const re=/\$\(([^()]*)\)|\$\{([^}]+)\}|\$([A-Za-z_][A-Za-z0-9_]*|[0-9?#@*])|\\([$`\\])/g;let last=0,m;
  while((m=re.exec(body))){out+=body.slice(last,m.index);if(m[1]!=null)out+=(await this.capture(m[1],X)).replace(/\n+$/,'');else if(m[2]!=null)out+=this.getVar(m[2],X);else if(m[3]!=null)out+=this.getVar(m[3],X);else out+=m[4];last=re.lastIndex}
  return out+body.slice(last)}
 /* schrijven naar een pad (bestand, /dev/null, terminal) */
 openW(p,X,append){const io=this.term();const a=this.abs(p,X);
  if(a==='/dev/null')return {write(){}};
  if(/^\/dev\/(tty\d*|pts\/\d+)$/.test(a)){const mine=a==='/dev/pts/'+(X.tty||'pts/0').split('/')[1]||a==='/dev/tty';return {write:s=>{if(mine)io.write(s,'out');else if(s)io.note('Verschijnt op het scherm '+a.replace('/dev/','')+': '+s.trim())}}}
  let r;try{r=this.walk(a,X,{parent:true})}catch(e){return {err:MSG[e.code]||e.message}}
  if(r.n){if(r.n.t==='d')return {err:'Is a directory'};if(!this.can(r.n,'w',X.cred))return {err:'Permission denied'};const n=r.n;if(!append){n.d='';n.mt=now();delete n.sz}return {write:s=>{n.d=(n.d||'')+s;n.mt=now()}}}
  if(!this.can(r.par,'w',X.cred)||!this.can(r.par,'x',X.cred))return {err:'Permission denied'};
  const n=this.mk(r.par,r.name,'f',X);return {write:s=>{n.d+=s;n.mt=now()}}}
 readFile(p,X){let r;try{r=this.walk(p,X)}catch(e){return {err:MSG[e.code]||e.message}}if(r.n.t==='d')return {err:'Is a directory'};if(!this.can(r.n,'r',X.cred))return {err:'Permission denied'};return {d:r.n.d||'',n:r.n}}
 async execCmd(c,X,io){
  if(c.t!=='simple')return this.execCompound(c,X,io);
  /* argumenten expanderen */
  let argv=[];for(const w of c.argv)argv.push(...await this.expandWord(w,X));
  const assigns=[];for(const [k,w] of c.assign)assigns.push([k,(await this.expandWord(w,X,{noSplit:true,noGlob:true,noBrace:true})).join('')]);
  let R;try{R=await this.redirect(c.redir,X,io)}catch(e){io.err((e.message||e)+'\n');X.status=1;return 1}
  if(!argv.length){assigns.forEach(([k,v])=>{X.vars[k]=v;if(k==='PATH')X.exp[k]=1});await R.done();X.status=0;return 0}
  let Y=X;if(assigns.length){Y=this.subX(X);assigns.forEach(([k,v])=>{Y.vars[k]=v;Y.exp[k]=1})}
  let st;try{st=await this.invoke(argv,Y,R.io)}catch(e){if(['EXIT','REBOOT','INCOMPLETE'].includes(e.code)){await R.done();throw e}R.io.err((e.message||String(e))+'\n');st=1}
  await R.done();if(Y!==X)X.status=st;X.status=st;return st}
 async execCompound(c,X,io){let R;try{R=await this.redirect(c.redir,X,io)}catch(e){io.err(e.message+'\n');return X.status=1}const I=R.io;let st=0;
  if(c.t==='for'){const items=c.items?[].concat(...await Promise.all(c.items.map(w=>this.expandWord(w,X)))):X.args.slice(1);for(const it of items){X.vars[c.v]=it;st=await this.execList(c.body,X,I)}}
  else if(c.t==='while'){let n=0;while(n++<1000){const s=await this.execList(c.cond,X,I);if(c.until?s===0:s!==0)break;st=await this.execList(c.body,X,I)}}
  else if(c.t==='if'){let done=false;for(const [cond,body] of c.arms){if((await this.execList(cond,X,I))===0){st=await this.execList(body,X,I);done=true;break}}if(!done){st=c.els?await this.execList(c.els,X,I):0}}
  else if(c.t==='case'){const v=(await this.expandWord(c.sw,X,{noSplit:true,noGlob:true})).join('');for(const [pats,body] of c.arms){let hit=false;for(const p of pats){const re=new RegExp('^'+this.globRe(p)+'$');if(re.test(v)){hit=true;break}}if(hit){st=await this.execList(body,X,I);break}}}
  else if(c.t==='group')st=await this.execList(c.body,X,I);
  else if(c.t==='sub')st=await this.execList(c.body,this.subX(X),I);
  await R.done();X.status=st;return st}
 /* commando zoeken: builtin -> pad met / -> PATH */
 which(name,X){if(name.includes('/'))return this.abs(name,X);const dirs=(X.vars.PATH||'').split(':').filter(Boolean);for(const d of dirs){const p=(d.endsWith('/')?d:d+'/')+name;const n=this.node(p);if(n&&n.t==='f')return p}return null}
 async invoke(argv,X,io){const name=argv[0];this.lastCmd=name;
  const B=LX.BUILTIN||{};
  if(B[name])return X.status=await B[name].call(this,argv,X,io);
  let path=this.which(name,X);
  if(!path){const hint=Object.keys(DATA.PKGS).find(k=>DATA.PKGS[k].bin.includes(name));
   if(hint&&CMD[name])io.err("Command '"+name+"' not found, but can be installed with:\n\nsudo apt install "+hint+"\n");else if(DATA.SNAPS[name]&&!CMD[name])io.err("Command '"+name+"' not found, but can be installed with:\n\nsudo snap install "+name+"\n");else io.err(name+': command not found\n');
   return X.status=127}
  let r;try{r=this.walk(path,X)}catch(e){io.err('-bash: '+name+': '+(MSG[e.code]||e.message)+'\n');return X.status=126}
  const n=r.n;if(n.t==='d'){io.err('-bash: '+name+': Is a directory\n');return X.status=126}
  if(!this.can(n,'x',X.cred)){io.err('-bash: '+name+': Permission denied\n');return X.status=126}
  if((n.d||'').startsWith('#!ELF binary ')){const bin=n.d.slice(13).trim();const f=CMD[bin];if(!f){io.err(name+': command not found\n');return X.status=127}
   let cr=X;if(n.m&0o4000){cr=Object.assign({},X,{cred:Object.assign({},X.cred,{euid:n.u})})}
   return X.status=(await f.call(this,argv,cr,io))|0}
  /* script */
  if(!this.can(n,'r',X.cred)){io.err('/bin/bash: '+name+': Permission denied\n');return X.status=126}
  return X.status=await this.runScript(n.d||'',argv,X,io)}
 async runScript(text,argv,X,io,source){
  /* source: in de huidige shell (variabelen, aliassen en cd blijven); anders in een subshell met $0..$9 */
  const Y=source?X:this.subX(X);const saved=X.args;
  if(source)X.args=[X.args[0]||'-bash'].concat(argv.slice(1));else{Y.args=argv.slice();Y.exp=Object.assign({},X.exp);Y.vars={};Object.keys(X.vars).forEach(k=>{if(X.exp[k]||/^(HOME|USER|PATH|LOGNAME|SHELL|PWD|LANG|UID|HOSTNAME)$/.test(k))Y.vars[k]=X.vars[k]});Y.alias={}}
  let ast;try{ast=this.parse(text.replace(/^#!.*\n/,'')+'\n',Y)}catch(e){if(source)X.args=saved;io.err((argv[0]||'bash')+': '+(e.code==='INCOMPLETE'?'line '+(text.split('\n').length)+': syntax error: unexpected end of file':e.message.replace(/^-bash: /,''))+'\n');return 2}
  try{await this.execList(ast,Y,io)}catch(e){if(source)X.args=saved;if(e.code==='RETURN')return Y.status;if(e.code==='EXIT'&&!source)return Y.status;throw e}
  if(source)X.args=saved;return Y.status}
 /* synchrone variant voor login-scripts (enkel eenvoudige commando's, geen invoer nodig) */
 runTextSync(text,X){const io={out(){},err(){},tty:false,stdin:null};const p=this.runScript(text,['-bash'],X,io,true);/* async, maar zonder wachten in rc-bestanden */p&&p.catch&&p.catch(()=>{})}
 /* ---------- at-jobs uitvoeren als hun tijd voorbij is ---------- */
 atTick(){const due=this.st.at.filter(j=>j.t<=now()&&!j.done);due.forEach(j=>{j.done=true;const X=this.subX(this.X);X.cred=this.cred(j.user)||X.cred;const io={out(){},err(){},tty:false,stdin:null};this.parse&&this.execList(this.parse(j.cmd,X),X,io).catch(()=>{})});this.st.at=this.st.at.filter(j=>!j.done)}
 /* ---------- tab-aanvulling ---------- */
 complete2(line){const X=this.X;const m=/(^|[\s|;&<>])((?:\\ |[^\s|;&<>])*)$/.exec(line);const word=(m?m[2]:'').replace(/\\ /g,' ').replace(/^["']/,'');const before=line.slice(0,line.length-(m?m[2].length:0));
  const isCmd=!before.trim()||/[|;&]\s*$/.test(before)||/^\s*sudo\s+$/.test(before);
  let opts=[];
  if(isCmd&&!word.includes('/')){const names=new Set(Object.keys(LX.BUILTIN||{}).concat(Object.keys(X.alias)));(X.vars.PATH||'').split(':').forEach(d=>{const n=this.node(d);if(n&&n.t==='d')Object.keys(n.c).forEach(k=>names.add(k))});opts=[...names].filter(n=>n.startsWith(word)).sort().map(n=>({v:n,d:false}))}
  else{const exp=word.startsWith('~')?word.replace(/^~/,X.vars.HOME):word;const dirPart=exp.includes('/')?exp.slice(0,exp.lastIndexOf('/')+1):'';const base=exp.slice(dirPart.length);let d;try{d=this.walk(dirPart||'.',X).n}catch(e){d=null}
   if(d&&d.t==='d'&&this.can(d,'r',X.cred))opts=Object.keys(d.c).filter(k=>k.startsWith(base)&&(base.startsWith('.')||!k.startsWith('.'))).sort().map(k=>{let isD=false;try{isD=this.walk((dirPart||'')+k,X).n.t==='d'}catch(e){}return {v:(word.startsWith('~')?word.slice(0,word.lastIndexOf('/')+1):dirPart)+k,d:isD,name:k}})}
  if(!opts.length)return {line,opts:[]};
  const esc=s=>s.replace(/([ '"()&;|<>\\])/g,'\\$1');
  if(opts.length===1){const o=opts[0];return {line:before+esc(o.v)+(o.d?'/':' '),opts:[]}}
  let pre=opts[0].v;opts.forEach(o=>{while(!o.v.startsWith(pre))pre=pre.slice(0,-1)});
  return {line:before+esc(pre),opts:opts.map(o=>(o.name||o.v)+(o.d?'/':''))}}
}
/* sorteren zoals ls in en_US.UTF-8: leestekens en hoofdletters tellen eerst niet mee; bij gelijkspel kleine letter eerst */
function collate(a,b){const k=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');const A=k(a),B=k(b);if(A!==B)return A<B?-1:1;const la=a.replace(/^\.+/,''),lb=b.replace(/^\.+/,'');for(let i=0;i<Math.min(la.length,lb.length);i++){const x=la[i],y=lb[i];if(x===y)continue;const xl=x.toLowerCase(),yl=y.toLowerCase();if(xl===yl)return x===xl?-1:1;return x<y?-1:1}return la.length-lb.length||(a<b?-1:a>b?1:0)}
LX.collate=collate;
LX.Machine=Machine;
LX.DATA=DATA;
if(typeof module!=='undefined')module.exports=LX;
})(typeof window!=='undefined'?window:globalThis);
