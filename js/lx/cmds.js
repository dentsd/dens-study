/* Linux-simulator: shell-builtins en commando's voor bestanden en tekst. */
(function(G){
'use strict';
const LX=G.DSE_LX||(typeof require!=='undefined'?require('./core.js'):null);
const {Err,MSG,collate}=LX;const def=LX.def;const DATA=LX.DATA;
const B=LX.BUILTIN=LX.BUILTIN||{};
const enc=s=>typeof TextEncoder!=='undefined'?new TextEncoder().encode(s).length:Buffer.byteLength(s);
const H=LX.H={};
/* ---------- hulpfuncties ---------- */
/* opties lezen: spec 'n:c:vf' (':' = met waarde); long = {'--all':'a'} */
H.opts=function(args,spec,long){const o={},a=[];let i=0;long=long||{};
 while(i<args.length){const s=args[i];
  if(s==='--'){a.push(...args.slice(i+1));break}
  if(s.startsWith('--')&&s.length>2){const [k,v]=s.split(/=(.*)/s);const m=long[k];if(m!==undefined){if(typeof m==='string'&&spec.includes(m+':')){o[m]=v!=null?v:args[++i]}else o[typeof m==='string'?m:k]=v!=null?v:true}else o[k]=v!=null?v:true;i++;continue}
  if(s.startsWith('-')&&s.length>1){
   if(/^-\d+$/.test(s)&&spec.includes('#')){o['#']=+s.slice(1);i++;continue}
   let j=1;while(j<s.length){const c=s[j];const k=spec.indexOf(c);if(k>=0&&spec[k+1]===':'){const v=s.slice(j+1)||args[++i];o[c]=v;break}o[c]=(o[c]||0)+1;j++}i++;continue}
  a.push(s);i++}
 return {o,a}};
H.size=n=>n.sz!=null?n.sz:n.t==='d'?4096:n.t==='f'?enc(n.d||''):0;
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
H.lsDate=ms=>{const d=new Date(ms),n=new Date();const p=x=>String(x).padStart(2,'0');const day=String(d.getDate()).padStart(2,' ');return MON[d.getMonth()]+' '+day+' '+(n-d>15552000000?' '+d.getFullYear():p(d.getHours())+':'+p(d.getMinutes()))};
H.mstr=n=>{const t=n.t==='d'?'d':n.t==='l'?'l':n.t==='c'?'c':n.t==='b'?'b':'-';const m=n.m;const r=(v,s)=>((v&4)?'r':'-')+((v&2)?'w':'-')+s;
 const ux=(m&0o4000)?((m&0o100)?'s':'S'):((m&0o100)?'x':'-'),gx=(m&0o2000)?((m&0o10)?'s':'S'):((m&0o10)?'x':'-'),ox=(m&0o1000)?((m&0o1)?'t':'T'):((m&0o1)?'x':'-');
 return t+r((m>>6)&7,ux)+r((m>>3)&7,gx)+r(m&7,ox)+(n.acl&&(Object.keys(n.acl.u).length||Object.keys(n.acl.g).length||n.acl.d)?'+':'')};
H.human=b=>{if(b<1024)return String(b);const u=['K','M','G','T'];let i=-1;let v=b;do{v/=1024;i++}while(v>=1024&&i<3);return (v<10?(Math.ceil(v*10)/10).toFixed(1):String(Math.ceil(v)))+u[i]};
H.q=s=>/[\s'"$`\\*?!&;|<>(){}]/.test(s)?(s.includes("'")?'"'+s+'"':"'"+s+"'"):s;
H.err=(io,c,m)=>io.err(c+': '+m+'\n');
H.wk=function(p,X,o){try{return this.walk(p,X,o)}catch(e){return {e:MSG[e.code]||e.message,code:e.code}}};
/* invoer voor filters: bestanden of stdin (interactief tot Ctrl+D) */
H.input=async function(files,X,io,cmd){if(!files.length||files[0]==='-'){if(io.stdin!=null)return [{name:'-',d:io.stdin}];const d=await this.term().readAll();return [{name:'-',d}]}
 const out=[];for(const f of files){const r=this.readFile(f,X);if(r.err){H.err(io,cmd,f+': '+r.err);out.push(null)}else out.push({name:f,d:r.d})}return out};
H.lines=d=>{if(!d)return [];const l=d.split('\n');if(l[l.length-1]==='')l.pop();return l};
H.join=l=>l.length?l.join('\n')+'\n':'';
/* basic/extended regex -> JS RegExp */
H.re=function(pat,ext,flags){let s='';const cls={'[:alpha:]':'a-zA-Z','[:digit:]':'0-9','[:alnum:]':'a-zA-Z0-9','[:upper:]':'A-Z','[:lower:]':'a-z','[:space:]':'\\s','[:punct:]':'!-\\/:-@\\[-`{-~','[:blank:]':' \\t','[:xdigit:]':'0-9A-Fa-f'};
 for(let i=0;i<pat.length;i++){const c=pat[i];
  if(c==='['){let j=i+1,b='[';if(pat[j]==='^'){b+='^';j++}if(pat[j]===']'){b+='\\]';j++}while(j<pat.length&&pat[j]!==']'){if(pat[j]==='['&&pat[j+1]===':'){const e=pat.indexOf(':]',j);const k=pat.slice(j,e+2);b+=cls[k]||'';j=e+2;continue}if(pat[j]==='\\')b+='\\\\';else b+=pat[j];j++}s+=b+']';i=j;continue}
  if(c==='\\'){const n=pat[i+1];i++;if(n==null){s+='\\\\';break}
   if(!ext&&'+?|{}()'.includes(n)){s+=n;continue}
   if(n==='<'||n==='>'){s+='\\b';continue}
   s+='\\'+n;continue}
  if(!ext&&'+?|{}()'.includes(c)){s+='\\'+c;continue}
  if(c==='*'&&(i===0||(!ext&&pat[i-1]==='^'&&i===1))){s+='\\*';continue}
  s+=c}
 return new RegExp(s,flags||'')};
/* ================= builtins ================= */
B.cd=async function(argv,X,io){let p=argv[1];if(argv.length>2){io.err('-bash: cd: too many arguments\n');return 1}
 if(p==null||p==='~')p=X.vars.HOME;let show=false;if(p==='-'){if(!X.old){io.err('-bash: cd: OLDPWD not set\n');return 1}p=X.old;show=true}
 let r;try{r=this.walk(p,X)}catch(e){io.err('-bash: cd: '+argv[1]+': '+(MSG[e.code]||e.message)+'\n');return 1}
 if(r.n.t!=='d'){io.err('-bash: cd: '+argv[1]+': Not a directory\n');return 1}if(!this.can(r.n,'x',X.cred)){io.err('-bash: cd: '+argv[1]+': Permission denied\n');return 1}
 X.old=X.cwd;X.cwd=this.abs(p,X);X.vars.PWD=X.cwd;X.vars.OLDPWD=X.old;if(show)io.out(X.cwd+'\n');return 0};
B.pwd=async function(argv,X,io){io.out(X.cwd+'\n');return 0};
B.echo=async function(argv,X,io){let a=argv.slice(1),n=false,e=false;while(a.length&&/^-[neE]+$/.test(a[0])){if(a[0].includes('n'))n=true;if(a[0].includes('e'))e=true;if(a[0].includes('E'))e=false;a.shift()}
 let s=a.join(' ');if(e){let stop=false;s=s.replace(/\\(n|t|\\|a|b|c|e|r|v|0[0-7]{0,3}|x[0-9a-fA-F]{1,2})/g,(m,k)=>{if(stop)return '';if(k==='n')return '\n';if(k==='t')return '\t';if(k==='\\')return '\\';if(k==='c'){stop=true;return ''}if(k==='r')return '\r';if(k==='v')return '\v';if(k==='a'||k==='b'||k==='e')return '';if(k[0]==='0')return String.fromCharCode(parseInt(k.slice(1)||'0',8));if(k[0]==='x')return String.fromCharCode(parseInt(k.slice(1),16));return m});if(stop)n=true}
 io.out(s+(n?'':'\n'));return 0};
B.printf=async function(argv,X,io){const f=argv[1]||'';let args=argv.slice(2),out='';const one=()=>f.replace(/%(-?\d*)([sdf%])/g,(m,w,t)=>{if(t==='%')return '%';let v=args.length?args.shift():'';if(t==='d')v=String(parseInt(v)||0);if(t==='f')v=(parseFloat(v)||0).toFixed(6);return w?(w[0]==='-'?v.padEnd(+w.slice(1)):v.padStart(+w)):v}).replace(/\\n/g,'\n').replace(/\\t/g,'\t');
 out+=one();while(args.length&&/%[sdf]/.test(f))out+=one();io.out(out);return 0};
B.export=async function(argv,X,io){if(argv.length===1||argv[1]==='-p'){Object.keys(X.exp).sort().forEach(k=>io.out('declare -x '+k+'="'+(X.vars[k]||'')+'"\n'));return 0}
 argv.slice(1).forEach(s=>{const m=/^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/s.exec(s);if(!m){io.err("-bash: export: `"+s+"': not a valid identifier\n");return}if(m[2]!=null)X.vars[m[1]]=m[2];X.exp[m[1]]=1});return 0};
B.unset=async function(argv,X){argv.slice(1).forEach(k=>{delete X.vars[k];delete X.exp[k]});return 0};
B.set=async function(argv,X,io){if(argv.length===1){Object.keys(X.vars).sort().forEach(k=>io.out(k+'='+H.q(X.vars[k]||'')+'\n'))}return 0};
B.shopt=async()=>0;B.true=async()=>0;B.false=async()=>1;B[':']=async()=>0;B.hash=async()=>0;B.newgrp=async function(argv,X,io){io.err('newgrp: in deze oefenomgeving: log opnieuw in (exit) of gebruik su - '+X.cred.user+'\n');return 1};
B.alias=async function(argv,X,io){if(argv.length===1){Object.keys(X.alias).sort().forEach(k=>io.out('alias '+k+"='"+X.alias[k]+"'\n"));return 0}let st=0;
 argv.slice(1).forEach(s=>{const m=/^([^=\s]+)=(.*)$/s.exec(s);if(m)X.alias[m[1]]=m[2];else if(X.alias[s]!=null)io.out('alias '+s+"='"+X.alias[s]+"'\n");else{io.err('-bash: alias: '+s+': not found\n');st=1}});return st};
B.unalias=async function(argv,X,io){let st=0;if(argv[1]==='-a'){X.alias={};return 0}argv.slice(1).forEach(k=>{if(X.alias[k]==null){io.err('-bash: unalias: '+k+': not found\n');st=1}else delete X.alias[k]});return st};
B.type=async function(argv,X,io){let st=0;argv.slice(1).forEach(n=>{if(X.alias[n]!=null)io.out(n+" is aliased to `"+X.alias[n]+"'\n");else if(B[n])io.out(n+' is a shell builtin\n');else{const p=this.which(n,X);if(p)io.out(n+' is '+p+'\n');else{io.err('-bash: type: '+n+': not found\n');st=1}}});return st};
B.source=B['.']=async function(argv,X,io){const f=argv[1];if(!f){io.err('-bash: source: filename argument required\n');return 2}let p=f;if(!f.includes('/')&&!this.exists(f,X)){const w=this.which(f,X);if(w)p=w}const r=this.readFile(p,X);if(r.err){io.err('-bash: '+f+': '+r.err+'\n');return 1}
 return await this.runScript(r.d,argv.slice(1),X,io,true)};
B.exit=B.logout=async function(argv,X,io){if(X.sub){X.status=+argv[1]||0;throw new Err('EXIT','')}throw new Err('EXIT','')};
B.exec=async function(argv,X,io){if(argv[1]==='bash'){X.alias={};const r=this.readFile(X.vars.HOME+'/.bashrc',X);if(!r.err)await this.runScript(r.d,['bash'],X,{out(){},err(){},tty:false,stdin:null},true);return 0}if(argv.length>1)return await this.invoke(argv.slice(1),X,io);return 0};
B.history=async function(argv,X,io){const H2=this.st.hist;if(argv[1]==='-c'){H2.length=0;return 0}const n=argv[1]?parseInt(argv[1]):H2.length;const start=Math.max(0,H2.length-n);
 for(let i=start;i<H2.length;i++)io.out(String(i+1).padStart(5)+'  '+H2[i]+'\n');return 0};
B.umask=async function(argv,X,io){const a=argv.slice(1);let S=false;if(a[0]==='-S'){S=true;a.shift()}
 const sym=m=>{const p=v=>((v&4)?'r':'')+((v&2)?'w':'')+((v&1)?'x':'');const k=~m&0o777;return 'u='+p(k>>6&7)+',g='+p(k>>3&7)+',o='+p(k&7)};
 if(!a.length){io.out((S?sym(X.umask):X.umask.toString(8).padStart(4,'0'))+'\n');return 0}
 const v=a[0];if(/^[0-7]{1,4}$/.test(v)){X.umask=parseInt(v,8)&0o777;return 0}
 /* symbolisch: u=rwx,g=rx,o= */
 let allow=~X.umask&0o777;let ok=true;v.split(',').forEach(part=>{const m=/^([ugoa]*)([=+-])([rwx]*)$/.exec(part);if(!m){ok=false;return}const who=m[1]||'a';const bits=(m[3].includes('r')?4:0)|(m[3].includes('w')?2:0)|(m[3].includes('x')?1:0);[...(who.includes('a')?'ugo':who)].forEach(w=>{const sh=w==='u'?6:w==='g'?3:0;if(m[2]==='=')allow=(allow&~(7<<sh))|(bits<<sh);else if(m[2]==='+')allow|=bits<<sh;else allow&=~(bits<<sh)})});
 if(!ok){io.err('-bash: umask: '+v+': invalid symbolic mode operator\n');return 1}X.umask=~allow&0o777;return 0};
B.read=async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'p:rs');let line;
 if(io.stdin!=null){const l=io.stdin.split('\n');line=l.shift()||'';io.stdin=l.join('\n')}else{line=await this.term().ask(o.p||'',{secret:!!o.s})}
 const names=a.length?a:['REPLY'];const parts=line.trim().split(/\s+/);names.forEach((nm,i)=>{X.vars[nm]=i===names.length-1?parts.slice(i).join(' '):(parts[i]||'')});return 0};
B.test=B['[']=async function(argv,X,io){let a=argv.slice(1);if(argv[0]==='['){if(a[a.length-1]!==']'){io.err('-bash: [: missing `]\'\n');return 2}a=a.slice(0,-1)}
 const T=(a)=>{if(!a.length)return false;if(a[0]==='!')return !T(a.slice(1));
  const ai=a.indexOf('-a'),oi=a.indexOf('-o');if(oi>0)return T(a.slice(0,oi))||T(a.slice(oi+1));if(ai>0&&a.length>3)return T(a.slice(0,ai))&&T(a.slice(ai+1));
  if(a.length===1)return a[0]!=='';
  if(a.length===2){const [f,p]=a;let n=null;try{n=this.walk(p,X).n}catch(e){}
   switch(f){case '-e':return !!n;case '-f':return !!n&&n.t==='f';case '-d':return !!n&&n.t==='d';case '-s':return !!n&&H.size(n)>0;case '-r':return !!n&&this.can(n,'r',X.cred);case '-w':return !!n&&this.can(n,'w',X.cred);case '-x':return !!n&&this.can(n,'x',X.cred);case '-z':return p==='';case '-n':return p!=='';case '-L':case '-h':return !!n&&n.t==='l'}return false}
  if(a.length===3){const [l,op,r]=a;const n1=parseInt(l),n2=parseInt(r);switch(op){case '=':case '==':return l===r;case '!=':return l!==r;case '-eq':return n1===n2;case '-ne':return n1!==n2;case '-gt':return n1>n2;case '-lt':return n1<n2;case '-ge':return n1>=n2;case '-le':return n1<=n2}}
  return false};
 return T(a)?0:1};
B.return=async function(argv,X){X.status=+argv[1]||0;throw new Err('RETURN','')};
B.shift=async function(argv,X){X.args.splice(1,+(argv[1]||1));return 0};
B.wait=async()=>0;B.jobs=async()=>0;
/* ================= bestanden en mappen ================= */
def('ls',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'w:',{'--all':'a','--almost-all':'A','--human-readable':'h','--directory':'d','--recursive':'R','--color':'_c','--classify':'F'});
 const long=o.l||o.g||o.n,all=o.a,almost=o.A,hum=o.h,dirOnly=o.d,one=o['1']||!io.tty,F=o.F;const paths=a.length?a:['.'];let st=0;
 const name=(n,nm)=>{let s=nm;if(!long&&!one&&io.tty)s=H.q(nm);else if(long)s=H.q(nm);if(F)s+=n.t==='d'?'/':(n.t==='f'&&(n.m&0o111))?'*':'';if(long&&n.t==='l')s+=' -> '+n.to;return s};
 const sorter=(x,y)=>{if(o.t){return y[1].mt-x[1].mt}if(o.S)return H.size(y[1])-H.size(x[1]);return collate(x[0],y[0])};
 const longRows=(ents)=>{const rows=ents.map(([nm,n])=>{const sz=H.size(n);return [H.mstr(n),String(n.t==='d'?2+Object.values(n.c||{}).filter(c=>c.t==='d').length:1),o.n?String(n.u):this.uname(n.u),o.n?String(n.g):this.gname(n.g),n.t==='c'||n.t==='b'?'4, 1':(hum?H.human(sz):String(sz)),H.lsDate(n.mt),name(n,nm)]});
  const w=[0,0,0,0,0];rows.forEach(r=>{for(let i=0;i<5;i++)w[i]=Math.max(w[i],r[i].length)});
  return rows.map(r=>[r[0].padEnd(w[0]),r[1].padStart(w[1]),r[2].padEnd(w[2]),...(o.g?[]:[r[3].padEnd(w[3])]),r[4].padStart(w[4]),r[5],r[6]].join(' ')).join('\n')+(rows.length?'\n':'')};
 const cols=(names)=>{if(!names.length)return '';if(one)return names.join('\n')+'\n';const W=100;let best=[names];for(let rowsN=1;rowsN<=names.length;rowsN++){const c=Math.ceil(names.length/rowsN);const colW=[];for(let ci=0;ci<c;ci++){const col=names.slice(ci*rowsN,(ci+1)*rowsN);colW.push(Math.max(...col.map(s=>s.length)))}const tot=colW.reduce((s,v)=>s+v+2,0);if(tot<=W||rowsN===names.length){const out=[];for(let r=0;r<rowsN;r++){let line='';for(let ci=0;ci<c;ci++){const s=names[ci*rowsN+r];if(s==null)continue;line+=ci===c-1||names[(ci+1)*rowsN+r]==null?s:s.padEnd(colW[ci]+2)}out.push(line)}return out.join('\n')+'\n'}}return names.join('  ')+'\n'};
 const files=[],dirs=[];
 for(const p of paths){const r=H.wk.call(this,p,X,{nofollow:long});if(r.e){io.err("ls: cannot access '"+p+"': "+r.e+'\n');st=2;continue}if(r.n.t==='d'&&!dirOnly)dirs.push([p,r.n]);else files.push([p,r.n])}
 if(files.length){files.sort(sorter);io.out(long?longRows(files):cols(files.map(([p,n])=>name(n,p))))}
 const showDir=(p,n,head)=>{if(!this.can(n,'r',X.cred)){io.err("ls: cannot open directory '"+p+"': Permission denied\n");st=2;return}
  let ents=Object.keys(n.c).filter(k=>all||almost||!k.startsWith('.')).map(k=>[k,n.c[k]]);if(all){let par=n;try{par=this.walk(p+'/..',X).n}catch(e){}ents.push(['.',n],['..',par])}ents.sort(sorter);if(o.r)ents.reverse();
  if(head)io.out(p+':\n');
  if(long){const tot=ents.reduce((s,[k,c])=>s+(c.t==='d'?4:Math.ceil(H.size(c)/4096)*4),0);io.out('total '+(hum?H.human(tot*1024):tot)+'\n'+longRows(ents))}else io.out(cols(ents.map(([k,c])=>name(c,k))));
  if(o.R)ents.filter(([k,c])=>c.t==='d'&&k!=='.'&&k!=='..').forEach(([k,c])=>{io.out('\n');showDir((p==='/'?'':p.replace(/\/$/,''))+'/'+k,c,true)})};
 dirs.forEach(([p,n],i)=>{if(files.length||i)io.out('\n');showDir(p,n,dirs.length+files.length>1||o.R)});
 return st},{});
def('mkdir',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'m:',{'--parents':'p','--verbose':'v'});if(!a.length){io.err("mkdir: missing operand\nTry 'mkdir --help' for more information.\n");return 1}let st=0;
 for(const p of a){const parts=this.abs(p,X).split('/').filter(Boolean);let cur='';
  for(let i=0;i<parts.length;i++){cur+='/'+parts[i];const last=i===parts.length-1;let r;try{r=this.walk(cur,X,{parent:true})}catch(e){io.err('mkdir: cannot create directory ‘'+p+'’: '+(MSG[e.code]||e.message)+'\n');st=1;break}
   if(r.n){if(last&&!o.p){io.err('mkdir: cannot create directory ‘'+p+'’: File exists\n');st=1}if(r.n.t!=='d'&&!last){io.err('mkdir: cannot create directory ‘'+p+'’: Not a directory\n');st=1;break}continue}
   if(!last&&!o.p){io.err('mkdir: cannot create directory ‘'+p+'’: No such file or directory\n');st=1;break}
   if(!this.can(r.par,'w',X.cred)||!this.can(r.par,'x',X.cred)){io.err('mkdir: cannot create directory ‘'+p+'’: Permission denied\n');st=1;break}
   const n=this.mk(r.par,r.name,'d',X);if(o.m)n.m=(n.m&0o7000)|parseInt(o.m,8);if(o.v)io.out("mkdir: created directory '"+cur+"'\n")}}
 return st});
def('rmdir',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'');if(!a.length){io.err('rmdir: missing operand\n');return 1}let st=0;
 for(const p of a){const r=H.wk.call(this,p,X,{nofollow:true});if(r.e){io.err("rmdir: failed to remove '"+p+"': "+r.e+'\n');st=1;continue}
  if(r.n.t!=='d'){io.err("rmdir: failed to remove '"+p+"': Not a directory\n");st=1;continue}if(Object.keys(r.n.c).length){io.err("rmdir: failed to remove '"+p+"': Directory not empty\n");st=1;continue}
  if(!this.canUnlink(r.par,r.n,X.cred)){io.err("rmdir: failed to remove '"+p+"': Permission denied\n");st=1;continue}delete r.par.c[r.name];r.par.mt=Date.now()}
 return st});
def('touch',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'d:t:');if(!a.length){io.err("touch: missing file operand\nTry 'touch --help' for more information.\n");return 1}let st=0;
 for(const p of a){let r;try{r=this.walk(p,X,{parent:true})}catch(e){io.err("touch: cannot touch '"+p+"': "+(MSG[e.code]||e.message)+'\n');st=1;continue}
  if(r.n){if(r.n.u!==X.cred.uid&&!this.can(r.n,'w',X.cred)){io.err("touch: cannot touch '"+p+"': Permission denied\n");st=1;continue}r.n.mt=Date.now();continue}
  if(o.c)continue;if(!this.can(r.par,'w',X.cred)){io.err("touch: cannot touch '"+p+"': Permission denied\n");st=1;continue}this.mk(r.par,r.name,'f',X)}
 return st});
def('ln',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--symbolic':'s','--force':'f'});if(a.length<1){io.err("ln: missing file operand\n");return 1}
 const tgt=a[0];let dst=a[1]||tgt.replace(/\/+$/,'').split('/').pop();let r;
 try{const d=this.walk(dst,X);if(d.n&&d.n.t==='d')dst=dst.replace(/\/$/,'')+'/'+tgt.replace(/\/+$/,'').split('/').pop()}catch(e){}
 try{r=this.walk(dst,X,{parent:true,nofollow:true})}catch(e){io.err("ln: failed to create "+(o.s?'symbolic ':'hard ')+"link '"+dst+"': "+(MSG[e.code]||e.message)+'\n');return 1}
 if(r.n){if(!o.f){io.err("ln: failed to create "+(o.s?'symbolic ':'hard ')+"link '"+dst+"': File exists\n");return 1}delete r.par.c[r.name]}
 if(!this.can(r.par,'w',X.cred)){io.err("ln: failed to create "+(o.s?'symbolic ':'hard ')+"link '"+dst+"': Permission denied\n");return 1}
 if(o.s){const n=this.mk(r.par,r.name,'f',X);const nn=r.par.c[r.name];nn.t='l';nn.to=tgt;nn.m=0o777;delete nn.d;return 0}
 let s;try{s=this.walk(tgt,X)}catch(e){io.err("ln: failed to access '"+tgt+"': "+(MSG[e.code]||e.message)+'\n');return 1}if(s.n.t==='d'){io.err("ln: "+tgt+": hard link not allowed for directory\n");return 1}
 r.par.c[r.name]=s.n;return 0});
/* kopiëren */
H.copyNode=function(src,X,o,mode){const c=JSON.parse(JSON.stringify(src));const fix=(n,top)=>{if(!o.keep){n.u=X.cred.uid;n.g=X.cred.gid;n.m=n.t==='d'?(n.m&~X.umask&0o777)|(n.m&0o2000):(n.m&~X.umask&0o777);delete n.acl}else if(X.cred.uid!==0){n.u=X.cred.uid;n.g=X.cred.groups.includes(n.g)?n.g:X.cred.gid}if(!o.keep)n.mt=Date.now();if(n.t==='d')Object.values(n.c).forEach(ch=>fix(ch))};fix(c,true);return c};
def('cp',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'t:',{'--recursive':'r','--archive':'a','--interactive':'i','--target-directory':'t','--preserve':'p','--verbose':'v','--no-clobber':'n'});
 const rec=o.r||o.R||o.a;const keep=o.a||o.p;let srcs=a.slice(),dst;if(o.t)dst=o.t;else dst=srcs.pop();
 if(!srcs.length){io.err(dst?"cp: missing destination file operand after '"+dst+"'\n":'cp: missing file operand\n');return 1}
 let dr=H.wk.call(this,dst,X,{parent:true});if(dr.e){io.err("cp: cannot create regular file '"+dst+"': "+dr.e+'\n');return 1}
 const dstIsDir=dr.n&&dr.n.t==='d';if(srcs.length>1&&!dstIsDir){io.err("cp: target '"+dst+"' is not a directory\n");return 1}let st=0;
 for(const s of srcs){const sr=H.wk.call(this,s,X);if(sr.e){io.err("cp: cannot stat '"+s+"': "+sr.e+'\n');st=1;continue}const sn=sr.n;
  if(sn.t==='d'&&!rec){io.err("cp: -r not specified; omitting directory '"+s+"'\n");st=1;continue}
  const base=s.replace(/\/+$/,'').split('/').pop();let par,name;
  if(dstIsDir){par=dr.n;name=base}else{par=dr.par;name=dr.name;if(dr.n&&sn.t==='d'){io.err("cp: cannot overwrite non-directory '"+dst+"' with directory '"+s+"'\n");st=1;continue}}
  const target=par.c[name];
  if(target&&target===sn){io.err("cp: '"+s+"' and '"+dst+"' are the same file\n");st=1;continue}
  if(!this.can(par,'w',X.cred)||!this.can(par,'x',X.cred)){io.err("cp: cannot create "+(sn.t==='d'?'directory':'regular file')+" '"+(dstIsDir?dst.replace(/\/$/,'')+'/'+name:dst)+"': Permission denied\n");st=1;continue}
  if(target&&target.t!=='d'&&sn.t!=='d'){if(o.n)continue;if(o.i){const ans=await this.term().ask("cp: overwrite '"+(dstIsDir?dst.replace(/\/$/,'')+'/'+name:dst)+"'? ");if(!/^y/i.test(ans))continue}
   if(!this.can(sn,'r',X.cred)){io.err("cp: cannot open '"+s+"' for reading: Permission denied\n");st=1;continue}if(!this.can(target,'w',X.cred)){io.err("cp: cannot create regular file '"+dst+"': Permission denied\n");st=1;continue}target.d=sn.d;target.mt=Date.now();if(keep){target.m=sn.m;target.mt=sn.mt}if(o.v)io.out("'"+s+"' -> '"+dst+"'\n");continue}
  /* boom kopiëren met leesrechten */
  const copy=(src,path,isTop)=>{if(src.t==='f'||src.t==='c'||src.t==='b'){if(!this.can(src,'r',X.cred)){io.err("cp: cannot open '"+path+"' for reading: Permission denied\n");st=1;return null}const c=H.copyNode.call(this,src,X,{keep});return c}
   if(src.t==='l')return JSON.parse(JSON.stringify(src));
   if(!this.can(src,'r',X.cred)||!this.can(src,'x',X.cred)){io.err("cp: cannot access '"+path+"': Permission denied\n");st=1;const c=H.copyNode.call(this,Object.assign({},src,{c:{}}),X,{keep});c.c={};return c}
   const c=H.copyNode.call(this,Object.assign({},src,{c:{}}),X,{keep});c.c={};Object.keys(src.c).forEach(k=>{const r=copy(src.c[k],path.replace(/\/$/,'')+'/'+k);if(r)c.c[k]=r});return c};
  const res=copy(sn,s,true);if(!res)continue;
  if(target&&target.t==='d'&&sn.t==='d'){Object.assign(target.c,res.c)}else par.c[name]=res;par.mt=Date.now();if(o.v)io.out("'"+s+"' -> '"+(dstIsDir?dst.replace(/\/$/,'')+'/'+name:dst)+"'\n")}
 return st});
def('mv',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'t:',{'--interactive':'i','--verbose':'v','--no-clobber':'n'});let srcs=a.slice(),dst=o.t||srcs.pop();
 if(!srcs.length){io.err(dst?"mv: missing destination file operand after '"+dst+"'\n":'mv: missing file operand\n');return 1}
 const dr=H.wk.call(this,dst,X,{parent:true});if(dr.e){io.err("mv: cannot move '"+srcs[0]+"' to '"+dst+"': "+dr.e+'\n');return 1}
 const dstIsDir=dr.n&&dr.n.t==='d';if(srcs.length>1&&!dstIsDir){io.err("mv: target '"+dst+"' is not a directory\n");return 1}let st=0;
 for(const s of srcs){const sr=H.wk.call(this,s,X,{nofollow:true});if(sr.e){io.err("mv: cannot stat '"+s+"': "+sr.e+'\n');st=1;continue}
  let par,name;if(dstIsDir&&dr.n!==sr.n){par=dr.n;name=sr.name}else{par=dr.par;name=dr.name}
  if(par.c[name]===sr.n){continue}
  /* map in zichzelf? */
  let cur=par;const chk=this.abs(dstIsDir?dst:dst+'/..',X);if(sr.n.t==='d'&&(chk+'/').startsWith(this.abs(s,X)+'/')){io.err("mv: cannot move '"+s+"' to a subdirectory of itself, '"+dst+"/"+name+"'\n");st=1;continue}
  if(!this.canUnlink(sr.par,sr.n,X.cred)||!this.can(par,'w',X.cred)||!this.can(par,'x',X.cred)){io.err("mv: cannot move '"+s+"' to '"+(dstIsDir?dst.replace(/\/$/,'')+'/'+name:dst)+"': Permission denied\n");st=1;continue}
  const ex=par.c[name];if(ex){if(ex.t==='d'&&sr.n.t!=='d'){io.err("mv: cannot overwrite directory '"+dst+"/"+name+"' with non-directory\n");st=1;continue}if(ex.t==='d'&&Object.keys(ex.c).length){io.err("mv: cannot move '"+s+"' to '"+dst+"/"+name+"': Directory not empty\n");st=1;continue}if(o.n)continue;if(o.i){const ans=await this.term().ask("mv: overwrite '"+(dstIsDir?dst.replace(/\/$/,'')+'/'+name:dst)+"'? ");if(!/^y/i.test(ans))continue}}
  delete sr.par.c[sr.name];par.c[name]=sr.n;sr.par.mt=par.mt=Date.now();if(o.v)io.out("renamed '"+s+"' -> '"+dst+"'\n")}
 return st});
def('rm',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--recursive':'r','--force':'f','--interactive':'i','--dir':'d','--verbose':'v'});const rec=o.r||o.R;
 if(!a.length){if(!o.f){io.err("rm: missing operand\nTry 'rm --help' for more information.\n");return 1}return 0}let st=0;
 for(const p of a){if(/^\/+$/.test(p)||p==='.'||p==='..'){io.err("rm: refusing to remove '.' or '..' directory: skipping '"+p+"'\n");st=1;continue}
  const r=H.wk.call(this,p,X,{nofollow:true});if(r.e){if(!o.f){io.err("rm: cannot remove '"+p+"': "+r.e+'\n');st=1}continue}
  if(r.n.t==='d'&&!rec&&!o.d){io.err("rm: cannot remove '"+p+"': Is a directory\n");st=1;continue}
  if(r.n.t==='d'&&o.d&&!rec&&Object.keys(r.n.c).length){io.err("rm: cannot remove '"+p+"': Directory not empty\n");st=1;continue}
  if(o.i){const kind=r.n.t==='d'?'directory':(r.n.d?'regular file':'regular empty file');const ans=await this.term().ask("rm: remove "+kind+" '"+p+"'? ");if(!/^y/i.test(ans))continue}
  else if(!o.f&&r.n.t!=='d'&&!this.can(r.n,'w',X.cred)&&io.tty){const ans=await this.term().ask("rm: remove write-protected regular "+(r.n.d?'':'empty ')+"file '"+p+"'? ");if(!/^y/i.test(ans))continue}
  if(!this.canUnlink(r.par,r.n,X.cred)){io.err("rm: cannot remove '"+p+"': "+((r.par.m&0o1000)&&this.can(r.par,'w',X.cred)?'Operation not permitted':'Permission denied')+'\n');st=1;continue}
  /* inhoud recursief: controleer rechten in submappen */
  let blocked=false;const chk=(n,path)=>{if(n.t!=='d')return true;if(!Object.keys(n.c).length)return true;if(!this.can(n,'w',X.cred)||!this.can(n,'x',X.cred)||!this.can(n,'r',X.cred)){io.err("rm: cannot remove '"+path+"': Permission denied\n");return false}let ok=true;Object.keys(n.c).forEach(k=>{if(!chk(n.c[k],path+'/'+k))ok=false;else delete n.c[k]});return ok};
  if(r.n.t==='d'&&!chk(r.n,p.replace(/\/$/,''))){st=1;continue}
  delete r.par.c[r.name];r.par.mt=Date.now();if(o.v)io.out("removed '"+p+"'\n")}
 return st});
def('rename',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'e:E:',{'--verbose':'v','--nono':'n','--force':'f'});const exprs=[];const raw=argv.slice(1);
 for(let i=0;i<raw.length;i++){if(raw[i]==='-e'||raw[i]==='-E'){exprs.push(raw[++i])}}let files=a.slice();if(!exprs.length){exprs.push(files.shift())}
 if(!exprs[0]){io.err('Usage: rename [ -h|-m|-V ] [ -v ] [ -0 ] [ -n ] [ -f ] [ -d ]\n   [ -e|-E perlexpr]*|perlexpr [ files ]\n');return 2}
 const fns=exprs.map(e=>{let m=/^s(.)(.*?)\1(.*?)\1([gimsx]*)$/s.exec(e);if(m){const re=new RegExp(m[2],m[4].includes('g')?'g'+(m[4].includes('i')?'i':''):(m[4].includes('i')?'i':''));const rep=m[3].replace(/\$(\d)/g,'$$$1');return s=>s.replace(re,rep)}
  m=/^(?:y|tr)(.)(.*?)\1(.*?)\1$/.exec(e);if(m){const ex=s=>s.replace(/(.)-(.)/g,(q,x,y)=>{let r='';for(let c=x.charCodeAt(0);c<=y.charCodeAt(0);c++)r+=String.fromCharCode(c);return r});const f=ex(m[2]),t=ex(m[3]);return s=>[...s].map(c=>{const k=f.indexOf(c);return k<0?c:(t[k]!=null?t[k]:t[t.length-1])}).join('')}
  return null});
 if(fns.includes(null)){io.err('syntax error at (user-supplied code), near "'+exprs[0]+'"\n');return 255}
 let st=0;for(const f of files){const r=H.wk.call(this,f,X,{nofollow:true});if(r.e){io.err("Can't rename "+f+': '+r.e+'\n');st=1;continue}
  const dirp=f.includes('/')?f.slice(0,f.lastIndexOf('/')+1):'';let nm=r.name;fns.forEach(fn=>{nm=fn(nm)});if(nm===r.name)continue;
  if(r.par.c[nm]&&!o.f){io.err(f+" not renamed: "+dirp+nm+' already exists\n');st=1;continue}
  if(!this.canUnlink(r.par,r.n,X.cred)){io.err("Can't rename "+f+' '+dirp+nm+': Permission denied\n');st=1;continue}
  if(o.v||o.n)io.out((o.n?'rename(':'')+f+(o.n?', ':' renamed as ')+dirp+nm+(o.n?')':'')+'\n');if(o.n)continue;delete r.par.c[r.name];r.par.c[nm]=r.n}
 return st});
def('tree',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'L:');const paths=a.length?a:['.'];let nd=0,nf=0;
 for(const p of paths){const r=H.wk.call(this,p,X);if(r.e||r.n.t!=='d'){io.out(p+'  [error opening dir]\n');continue}io.out(p+'\n');
  const walk=(n,pre,depth,path)=>{if(o.L&&depth>+o.L)return;if(!this.can(n,'r',X.cred)){return}let ks=Object.keys(n.c).filter(k=>o.a||!k.startsWith('.'));if(o.d)ks=ks.filter(k=>n.c[k].t==='d');ks.sort(collate);
   ks.forEach((k,i)=>{const c=n.c[k],last=i===ks.length-1;io.out(pre+(last?'└── ':'├── ')+(o.f?path+'/'+k:k)+(c.t==='l'?' -> '+c.to:'')+(c.t==='d'&&!this.can(c,'r',X.cred)?'  [error opening dir]':'')+'\n');if(c.t==='d'){nd++;walk(c,pre+(last?'    ':'│   '),depth+1,path+'/'+k)}else nf++})};
  walk(r.n,'',1,p)}
 io.out('\n'+nd+' director'+(nd===1?'y':'ies')+(o.d?'':', '+nf+' file'+(nf===1?'':'s'))+'\n');return 0},{pkg:'tree'});
def('file',async function(argv,X,io){const a=argv.slice(1);if(!a.length){io.err('Usage: file [-bcCdEhikLlNnprsSvzZ0] [--apple] [--extension] [--mime-encoding]\n');return 1}
 for(const p of a){const r=H.wk.call(this,p,X);if(r.e){io.out(p+': cannot open `'+p+"' ("+r.e+')\n');continue}const n=r.n,d=n.d||'';let t;
  if(n.t==='d')t='directory';else if(n.t==='c')t='character special ('+(p.includes('tty')?'4/1':'1/3')+')';else if(n.t==='b')t='block special (8/0)';
  else if(!this.can(n,'r',X.cred))t='regular file, no read permission';
  else if(!d)t='empty';else if(d.startsWith('#!ELF'))t='ELF 64-bit LSB pie executable, x86-64, version 1 (SYSV), dynamically linked, interpreter /lib64/ld-linux-x86-64.so.2, stripped';
  else if(d.startsWith('\u001fGZ'))t='gzip compressed data, from Unix';else if(d.startsWith('PK\u0003ZIP'))t='Zip archive data, at least v1.0 to extract, compression method=store';else if(d.startsWith('\u0000TAR'))t='POSIX tar archive (GNU)';else if(d.startsWith('\u0089PNG'))t='PNG image data, 1167 x 1168, 8-bit/color RGBA, non-interlaced';
  else if(/^#!\s*\/bin\/(ba)?sh/.test(d))t=(d.includes('bash')?'Bourne-Again shell script':'POSIX shell script')+', ASCII text executable';else t=/[^\x00-\x7f]/.test(d)?'Unicode text, UTF-8 text':'ASCII text';
  io.out(p+': '+t+'\n')}return 0});
/* ================= inhoud van bestanden ================= */
def('cat',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--number':'n'});const ins=await H.input.call(this,a,X,io,'cat');let st=0,ln=0;
 for(const f of ins){if(!f){st=1;continue}let d=f.d;if(o.n){d=H.lines(d).map(l=>String(++ln).padStart(6)+'\t'+l).join('\n')+(d?'\n':'')}if(o.A||o.E)d=d.replace(/\n/g,'$\n');io.out(d)}return st});
def('tac',async function(argv,X,io){const ins=await H.input.call(this,argv.slice(1),X,io,'tac');let st=0;for(const f of ins){if(!f){st=1;continue}io.out(H.join(H.lines(f.d).reverse()))}return st});
const headTail=tail=>async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'n:c:#',{'--lines':'n','--bytes':'c','--verbose':'v','--quiet':'q','--follow':'f'});const cmd=tail?'tail':'head';
 let n=o['#']!=null?o['#']:10,plus=false,neg=false;if(o.n!=null){let v=String(o.n);if(v[0]==='+'){plus=true;v=v.slice(1)}else if(v[0]==='-'){neg=true;v=v.slice(1)}n=parseInt(v);if(isNaN(n)){io.err(cmd+": invalid number of lines: '"+o.n+"'\n");return 1}}
 const ins=await H.input.call(this,a,X,io,cmd);let st=0;const many=a.length>1;
 ins.forEach((f,i)=>{if(!f){st=1;return}if((many&&!o.q)||o.v)io.out((i?'\n':'')+'==> '+(f.name==='-'?'standard input':f.name)+' <==\n');
  if(o.c!=null){const c=+o.c;io.out(tail?f.d.slice(-c):f.d.slice(0,c));return}
  const L=H.lines(f.d);let r;if(tail)r=plus?L.slice(Math.max(0,n-1)):L.slice(Math.max(0,L.length-n));else r=neg?L.slice(0,Math.max(0,L.length-n)):L.slice(0,n);io.out(H.join(r))});
 if(tail&&o.f)this.term().note('tail -f volgt het bestand: op een echte server blijft dit openstaan en zie je nieuwe regels verschijnen. Stoppen doe je met Ctrl+C.');
 return st};
def('head',headTail(false));def('tail',headTail(true));
def(['less','more'],async function(argv,X,io){const a=argv.slice(1).filter(x=>!x.startsWith('-'));const ins=await H.input.call(this,a,X,io,argv[0]);let st=0;for(const f of ins){if(!f){st=1;continue}io.out(f.d)}if(io.tty)this.term().note(argv[0]+': in een echte terminal blader je met spatie/pijltjes, zoek je met /woord (n = volgende, N = vorige) en sluit je af met q.');return st});
def('wc',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--lines':'l','--words':'w','--bytes':'c','--chars':'m'});const all=!o.l&&!o.w&&!o.c&&!o.m;const ins=await H.input.call(this,a,X,io,'wc');let st=0;const rows=[];const tot=[0,0,0];
 ins.forEach(f=>{if(!f){st=1;return}const d=f.d;const c=[(d.match(/\n/g)||[]).length,(d.match(/\S+/g)||[]).length,o.m?[...d].length:enc(d)];tot[0]+=c[0];tot[1]+=c[1];tot[2]+=c[2];rows.push([c,f.name])});
 if(rows.length>1)rows.push([tot,'total']);const pick=c=>all?c:[o.l?c[0]:null,o.w?c[1]:null,(o.c||o.m)?c[2]:null].filter(v=>v!=null);
 const one=pick([0,0,0]).length===1&&rows.length===1;const w=one?0:Math.max(rows.some(r=>r[1]==='-')?7:1,...rows.map(r=>String(Math.max(...pick(r[0]))).length));
 rows.forEach(([c,nm])=>io.out(pick(c).map(v=>String(v).padStart(w)).join(' ')+(nm==='-'?'':' '+nm)+'\n'));return st});
/* ================= filters ================= */
def(['grep','egrep','fgrep'],async function(argv,X,io){const pats=[];const raw=argv.slice(1);const rest=[];
 for(let i=0;i<raw.length;i++){if(raw[i]==='-e'){pats.push(raw[++i]);continue}if(/^-e./.test(raw[i])){pats.push(raw[i].slice(2));continue}rest.push(raw[i])}
 const {o,a}=H.opts(rest,'A:B:C:m:',{'--ignore-case':'i','--invert-match':'v','--line-number':'n','--count':'c','--only-matching':'o','--word-regexp':'w','--extended-regexp':'E','--fixed-strings':'F','--recursive':'r','--files-with-matches':'l','--quiet':'q','--color':'_','--colour':'_','--no-filename':'h','--with-filename':'H','--line-regexp':'x'});
 let files=a.slice();if(!pats.length){if(!files.length){io.err('Usage: grep [OPTION]... PATTERNS [FILE]...\nTry \'grep --help\' for more information.\n');return 2}pats.push(files.shift())}
 const ext=o.E||argv[0]==='egrep';const fix=o.F||argv[0]==='fgrep';
 let res;try{res=pats.flatMap(p=>p.split('\n')).map(p=>{let s=fix?p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'):p;let r=fix?new RegExp(s,o.i?'i':''):H.re(s,ext,o.i?'i':'');let src=r.source;if(o.w)src='(?<![A-Za-z0-9_])(?:'+src+')(?![A-Za-z0-9_])';if(o.x)src='^(?:'+src+')$';return new RegExp(src,(o.i?'i':'')+'g')})}catch(e){io.err('grep: Unmatched ( or \\(\n');return 2}
 const test=l=>res.some(r=>{r.lastIndex=0;return r.test(l)});
 /* recursief: mappen uitklappen */
 if(o.r||o.R){if(!files.length)files=['.'];const exp=[];const walk=(p,n)=>{if(n.t==='d'){if(!this.can(n,'r',X.cred)||!this.can(n,'x',X.cred)){io.err('grep: '+p+': Permission denied\n');return}Object.keys(n.c).sort().forEach(k=>walk(p.replace(/\/$/,'')+'/'+k,n.c[k]))}else if(n.t==='f')exp.push(p)};files.forEach(f=>{const r=H.wk.call(this,f,X);if(!r.e)walk(f,r.n);else io.err('grep: '+f+': '+r.e+'\n')});files=exp}
 const ins=files.length?files.map(f=>{const r=this.readFile(f,X);if(r.err){if(!o.s)io.err('grep: '+f+': '+r.err+'\n');return null}return {name:f,d:r.d}}):[{name:'(standard input)',d:io.stdin!=null?io.stdin:await this.term().readAll()}];
 const showName=(files.length>1||o.r||o.R||o.H)&&!o.h;let found=false;let out='';
 const B=o.C!=null?+o.C:(o.B!=null?+o.B:0),A=o.C!=null?+o.C:(o.A!=null?+o.A:0);
 for(const f of ins){if(!f)continue;const L=H.lines(f.d);let cnt=0;const hit=L.map(l=>test(l)!==!!o.v);
  if(o.l){if(hit.some(Boolean)){out+=f.name+'\n';found=true}continue}
  if(o.c){cnt=hit.filter(Boolean).length;if(cnt)found=true;out+=(showName?f.name+':':'')+cnt+'\n';continue}
  let lastShown=-2;const show=new Set();hit.forEach((h,i)=>{if(h){for(let k=Math.max(0,i-B);k<=Math.min(L.length-1,i+A);k++)show.add(k)}});
  for(let i=0;i<L.length;i++){if(!show.has(i))continue;if((A||B)&&lastShown>=0&&i>lastShown+1)out+='--\n';lastShown=i;const pre=(showName?f.name+(hit[i]?':':'-'):'')+(o.n?(i+1)+(hit[i]?':':'-'):'');
   if(hit[i])found=true;
   if(o.o&&hit[i]&&!o.v){res.forEach(r=>{r.lastIndex=0;let m;while((m=r.exec(L[i]))){if(m[0]==='')break;out+=pre+m[0]+'\n'}})}else out+=pre+L[i]+'\n'}}
 if(!o.q)io.out(out);return found?0:1});
def('cut',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'d:f:c:b:',{'--delimiter':'d','--fields':'f','--characters':'c'});
 if(o.f==null&&o.c==null&&o.b==null){io.err('cut: you must specify a list of bytes, characters, or fields\nTry \'cut --help\' for more information.\n');return 1}
 const d=o.d!=null?o.d:'\t';if(d.length!==1){io.err('cut: the delimiter must be a single character\n');return 1}
 const spec=String(o.f!=null?o.f:(o.c!=null?o.c:o.b));const want=i=>spec.split(',').some(r=>{const m=/^(\d*)-?(\d*)$/.exec(r);if(!m)return false;if(!r.includes('-'))return i===+r;const lo=m[1]?+m[1]:1,hi=m[2]?+m[2]:Infinity;return i>=lo&&i<=hi});
 const ins=await H.input.call(this,a,X,io,'cut');let st=0;
 for(const f of ins){if(!f){st=1;continue}io.out(H.join(H.lines(f.d).map(l=>{if(o.f!=null){if(!l.includes(d))return o.s?null:l;return l.split(d).filter((x,i)=>want(i+1)).join(d)}return [...l].filter((x,i)=>want(i+1)).join('')}).filter(x=>x!=null)))}return st});
def('sort',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'t:k:o:',{'--numeric-sort':'n','--reverse':'r','--unique':'u','--ignore-case':'f','--field-separator':'t','--key':'k','--human-numeric-sort':'h'});
 const ins=await H.input.call(this,a,X,io,'sort');let L=[];let st=0;ins.forEach(f=>{if(!f){st=2;return}L.push(...H.lines(f.d))});
 const key=l=>{if(!o.k)return l;const m=/^(\d+)(?:\.\d+)?[a-z]*(?:,(\d+))?/.exec(String(o.k));const s=+m[1],e=m[2]?+m[2]:null;const parts=o.t!=null?l.split(o.t):l.trim().split(/\s+/);return parts.slice(s-1,e?e:undefined).join(o.t!=null?o.t:' ')};
 const kn=String(o.k||'').includes('n')||o.n;const hum=v=>{const m=/^([\d.]+)([KMGT]?)/i.exec(v.trim());return m?parseFloat(m[1])*Math.pow(1024,'KMGT'.indexOf(m[2].toUpperCase())+1):0};
 const col=typeof Intl!=='undefined'?new Intl.Collator('en',{sensitivity:'base',ignorePunctuation:true}):null;
 L.sort((x,y)=>{const A=key(x),B=key(y);let r;if(kn)r=(parseFloat(A)||0)-(parseFloat(B)||0);else if(o.h)r=hum(A)-hum(B);else r=col?col.compare(A,B):A.localeCompare(B);if(!r)r=x<y?-1:x>y?1:0;return r});
 if(o.r)L.reverse();if(o.u)L=L.filter((l,i)=>!i||(o.f?l.toLowerCase()!==L[i-1].toLowerCase():key(l)!==key(L[i-1])));
 const out=H.join(L);if(o.o){const f=this.openW(o.o,X,false);if(f.err){io.err('sort: open failed: '+o.o+': '+f.err+'\n');return 2}f.write(out)}else io.out(out);return st});
def('uniq',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--count':'c','--repeated':'d','--unique':'u','--ignore-case':'i'});const ins=await H.input.call(this,a.slice(0,1),X,io,'uniq');const f=ins[0];if(!f)return 1;
 const L=H.lines(f.d);const groups=[];L.forEach(l=>{const g=groups[groups.length-1];if(g&&(o.i?g[0].toLowerCase()===l.toLowerCase():g[0]===l))g[1]++;else groups.push([l,1])});
 const out=groups.filter(g=>o.d?g[1]>1:o.u?g[1]===1:true).map(g=>o.c?String(g[1]).padStart(7)+' '+g[0]:g[0]);const txt=H.join(out);
 if(a[1]){const w=this.openW(a[1],X,false);if(w.err){io.err('uniq: '+a[1]+': '+w.err+'\n');return 1}w.write(txt)}else io.out(txt);return 0});
def('tr',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--delete':'d','--squeeze-repeats':'s','--complement':'c'});
 const exp=s=>{if(s==null)return '';s=s.replace(/\[:upper:\]/g,'A-Z').replace(/\[:lower:\]/g,'a-z').replace(/\[:digit:\]/g,'0-9').replace(/\[:alpha:\]/g,'a-zA-Z').replace(/\[:alnum:\]/g,'a-zA-Z0-9').replace(/\[:space:\]/g,' \t\n\r\v\f').replace(/\[:blank:\]/g,' \t').replace(/\[:punct:\]/g,'!-/:-@[-`{-~');
  s=s.replace(/\\(n|t|\\|r)/g,(m,k)=>({n:'\n',t:'\t','\\':'\\',r:'\r'})[k]);let r='';for(let i=0;i<s.length;i++){if(s[i+1]==='-'&&s[i+2]!=null){for(let c=s.charCodeAt(i);c<=s.charCodeAt(i+2);c++)r+=String.fromCharCode(c);i+=2}else r+=s[i]}return r};
 if(!a.length){io.err("tr: missing operand\nTry 'tr --help' for more information.\n");return 1}
 if(!o.d&&!o.s&&a.length<2){io.err("tr: missing operand after '"+a[0]+"'\nTwo strings must be given when translating.\n");return 1}
 if(io.stdin==null&&io.tty){/* interactief: lezen tot Ctrl+D */}
 const d=io.stdin!=null?io.stdin:await this.term().readAll();const S1=exp(a[0]),S2=exp(a[1]);let out='';
 const inS1=c=>o.c?!S1.includes(c):S1.includes(c);
 if(o.d){out=[...d].filter(c=>!inS1(c)).join('');if(o.s&&S2){let r='';for(const c of out){if(S2.includes(c)&&r[r.length-1]===c)continue;r+=c}out=r}}
 else{out=[...d].map(c=>{if(!a[1])return c;if(o.c)return inS1(c)?S2[S2.length-1]:c;const k=S1.indexOf(c);return k<0?c:(S2[k]!=null?S2[k]:S2[S2.length-1])}).join('');
  if(o.s){const sq=a[1]?S2:S1;let r='';for(const c of out){if(sq.includes(c)&&r[r.length-1]===c)continue;r+=c}out=r}}
 io.out(out);return 0});
def('tee',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--append':'a'});const d=io.stdin!=null?io.stdin:await this.term().readAll();let st=0;
 for(const f of a){const w=this.openW(f,X,!!o.a);if(w.err){io.err('tee: '+f+': '+w.err+'\n');st=1;continue}w.write(d)}io.out(d);return st});
def('sed',async function(argv,X,io){const raw=argv.slice(1);const scripts=[];const rest=[];let inplace=false,ext=false,quiet=false;
 for(let i=0;i<raw.length;i++){const s=raw[i];if(s==='-e'){scripts.push(raw[++i]);continue}if(s==='-i'||s==='--in-place'){inplace=true;continue}if(s==='-E'||s==='-r'||s==='--regexp-extended'){ext=true;continue}if(s==='-n'||s==='--quiet'){quiet=true;continue}if(/^-[inEr]+$/.test(s)){if(s.includes('i'))inplace=true;if(s.includes('E')||s.includes('r'))ext=true;if(s.includes('n'))quiet=true;continue}rest.push(s)}
 if(!scripts.length){if(!rest.length){io.err('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n');return 1}scripts.push(rest.shift())}
 /* script ontleden */
 const cmds=[];let err=null;
 const parseAddr=s=>{let m;if((m=/^(\d+)/.exec(s)))return {a:{n:+m[1]},r:s.slice(m[0].length)};if(s[0]==='$')return {a:{last:true},r:s.slice(1)};if(s[0]==='/'){let j=1,re='';while(j<s.length&&s[j]!=='/'){if(s[j]==='\\'&&s[j+1]==='/'){re+='/';j+=2;continue}re+=s[j];j++}return {a:{re:H.re(re,ext)},r:s.slice(j+1)}}return {a:null,r:s}};
 for(const sc of scripts){let s=sc;while(s.length){s=s.replace(/^[\s;]+/,'');if(!s)break;let ad=parseAddr(s);let a1=ad.a,a2=null;s=ad.r;if(a1&&s[0]===','){const b=parseAddr(s.slice(1));a2=b.a;s=b.r}s=s.replace(/^\s+/,'');const neg=s[0]==='!';if(neg)s=s.slice(1);const c=s[0];
   if(c==='s'){const dl=s[1];let i=2,parts=['',''],k=0;while(i<s.length&&k<2){if(s[i]==='\\'&&s[i+1]===dl){parts[k]+=dl;i+=2;continue}if(s[i]===dl){k++;i++;continue}parts[k]+=s[i];i++}if(k<2){err="sed: -e expression #1, char "+s.length+": unterminated `s' command";break}let fl='';while(i<s.length&&/[gipI0-9]/.test(s[i])){fl+=s[i];i++}s=s.slice(i);
    let re;try{re=H.re(parts[0],ext,(fl.includes('g')?'g':'')+(/[iI]/.test(fl)?'i':''))}catch(e){err='sed: -e expression #1: invalid regex';break}
    const rep=parts[1].replace(/\\n/g,'\n').replace(/\\(\d)/g,'$$$1').replace(/(^|[^\\])&/g,'$1$$&').replace(/\\&/g,'&');cmds.push({a1,a2,neg,c:'s',re,rep,p:fl.includes('p'),nth:+(fl.match(/\d+/)||[0])[0]});continue}
   if(c==='d'||c==='p'||c==='q'){cmds.push({a1,a2,neg,c});s=s.slice(1);continue}
   if(c==='y'){const dl=s[1];const p=s.slice(2).split(dl);cmds.push({a1,a2,neg,c:'y',f:p[0],t:p[1]});s=p.slice(2).join(dl);continue}
   err='sed: -e expression #1, char 1: unknown command: `'+c+"'";break}}
 if(err){io.err(err+'\n');return 1}
 const run=(d)=>{const L=H.lines(d);const out=[];const range=new Map();
  for(let i=0;i<L.length;i++){let l=L[i];let del=false;let printed=[];
   for(let ci=0;ci<cmds.length;ci++){const k=cmds[ci];const m1=a=>a.n!=null?i+1===a.n:a.last?i===L.length-1:(a.re.lastIndex=0,a.re.test(l));
    let hit;if(!k.a1)hit=true;else if(!k.a2)hit=m1(k.a1);else{if(range.get(ci)){hit=true;if(m1(k.a2))range.set(ci,false)}else if(m1(k.a1)){hit=true;range.set(ci,!(k.a2.n!=null&&k.a2.n<=i+1))}else hit=false}
    if(k.neg)hit=!hit;if(!hit)continue;
    if(k.c==='d'){del=true;break}if(k.c==='p'){printed.push(l);continue}if(k.c==='q'){out.push(...printed);if(!quiet)out.push(l);return H.join(out)}
    if(k.c==='y'){l=[...l].map(ch=>{const j=k.f.indexOf(ch);return j<0?ch:k.t[j]}).join('');continue}
    if(k.c==='s'){const before=l;if(k.nth){let c=0;l=l.replace(new RegExp(k.re.source,'g'+(k.re.flags.includes('i')?'i':'')),(...mm)=>{c++;return c===k.nth?mm[0].replace(new RegExp(k.re.source,k.re.flags.replace('g','')),k.rep):mm[0]})}else{k.re.lastIndex=0;l=l.replace(k.re,k.rep)}if(k.p&&l!==before)printed.push(l)}}
   out.push(...printed);if(!del&&!quiet)out.push(l)}
  return H.join(out)};
 if(!rest.length){io.out(run(io.stdin!=null?io.stdin:await this.term().readAll()));return 0}
 let st=0;for(const f of rest){const r=this.readFile(f,X);if(r.err){io.err("sed: can't read "+f+': '+r.err+'\n');st=2;continue}const res=run(r.d);
  if(inplace){if(!this.can(r.n,'w',X.cred)){const pr=H.wk.call(this,f,X);if(!this.can(pr.par,'w',X.cred)){io.err('sed: couldn\'t open temporary file '+f.replace(/[^/]*$/,'')+'sedXXXXXX: Permission denied\n');st=4;continue}}r.n.d=res;r.n.mt=Date.now()}else io.out(res)}
 return st});
def('xargs',async function(argv,X,io){const words=(io.stdin||'').trim().split(/\s+/).filter(Boolean);const cmd=argv.length>1?argv.slice(1):['echo'];return await this.invoke(cmd.concat(words),X,Object.assign({},io,{stdin:null}))});
def('basename',async function(argv,X,io){const p=(argv[1]||'').replace(/\/+$/,'');let b=p.split('/').pop();if(argv[2]&&b.endsWith(argv[2]))b=b.slice(0,-argv[2].length);io.out(b+'\n');return 0});
def('dirname',async function(argv,X,io){const p=(argv[1]||'.').replace(/\/+$/,'');const i=p.lastIndexOf('/');io.out((i<0?'.':i===0?'/':p.slice(0,i))+'\n');return 0});
def('seq',async function(argv,X,io){const n=argv.slice(1).map(Number);let a=1,s=1,b=n[0];if(n.length===2){a=n[0];b=n[1]}if(n.length===3){a=n[0];s=n[1];b=n[2]}const out=[];for(let i=a;s>0?i<=b:i>=b;i+=s)out.push(i);io.out(H.join(out.map(String)));return 0});
/* ================= zoeken ================= */
def('find',async function(argv,X,io){const a=argv.slice(1);const paths=[];let i=0;while(i<a.length&&!/^[-!(]/.test(a[i])){paths.push(a[i]);i++}if(!paths.length)paths.push('.');
 const expr=a.slice(i);const tests=[];let maxd=Infinity,mind=0;const acts=[];let neg=false;
 for(let k=0;k<expr.length;k++){const t=expr[k];
  if(t==='!'||t==='-not'){neg=true;continue}
  const push=f=>{const n=neg;tests.push(n?(x=>!f(x)):f);neg=false};
  if(t==='-name'||t==='-iname'){const pat=expr[++k];if(pat==null){io.err("find: missing argument to `"+t+"'\n");return 1}const re=new RegExp('^'+this.globRe([...pat].map(c=>({c,q:0})))+'$',t==='-iname'?'i':'');push(x=>re.test(x.name));continue}
  if(t==='-type'){const ty=expr[++k];push(x=>(ty==='d'&&x.n.t==='d')||(ty==='f'&&x.n.t==='f')||(ty==='l'&&x.n.t==='l')||(ty==='c'&&x.n.t==='c')||(ty==='b'&&x.n.t==='b'));continue}
  if(t==='-maxdepth'){maxd=+expr[++k];continue}if(t==='-mindepth'){mind=+expr[++k];continue}
  if(t==='-user'){const u=this.user(expr[++k]);push(x=>!!u&&x.n.u===u.uid);continue}
  if(t==='-group'){const g=this.group(expr[++k]);push(x=>!!g&&x.n.g===g.gid);continue}
  if(t==='-empty'){push(x=>x.n.t==='d'?!Object.keys(x.n.c).length:!x.n.d);continue}
  if(t==='-perm'){const pm=parseInt(expr[++k].replace(/^[-/]/,''),8);push(x=>(x.n.m&0o7777)===pm);continue}
  if(t==='-newer'){k++;continue}
  if(t==='-print'){acts.push({t:'print'});continue}if(t==='-delete'){acts.push({t:'delete'});continue}
  if(t==='-exec'||t==='-ok'){const cmd=[];k++;while(k<expr.length&&expr[k]!==';'&&expr[k]!=='+'){cmd.push(expr[k]);k++}if(k>=expr.length){io.err("find: missing argument to `-exec'\n");return 1}acts.push({t:'exec',cmd,plus:expr[k]==='+'});continue}
  if(t==='-o'||t==='-a'||t==='('||t===')')continue;
  io.err("find: unknown predicate `"+t+"'\n");return 1}
 const hits=[];let st=0;
 for(const p of paths){const r=H.wk.call(this,p,X);if(r.e){io.err("find: '"+p+"': "+r.e+'\n');st=1;continue}
  const walk=(path,n,name,depth)=>{const x={path,n,name};if(depth>=mind&&tests.every(f=>f(x)))hits.push(x);
   if(n.t==='d'&&depth<maxd){if(!this.can(n,'r',X.cred)||!this.can(n,'x',X.cred)){io.err("find: '"+path+"': Permission denied\n");st=1;return}Object.keys(n.c).sort().forEach(k=>walk(path.replace(/\/$/,'')+'/'+k,n.c[k],k,depth+1))}};
  walk(p,r.n,p.split('/').filter(Boolean).pop()||p,0)}
 if(!acts.length)acts.push({t:'print'});
 for(const ac of acts){if(ac.t==='print')hits.forEach(h=>io.out(h.path+'\n'));
  if(ac.t==='delete')hits.slice().reverse().forEach(h=>{const r=H.wk.call(this,h.path,X);if(!r.e&&r.par&&this.canUnlink(r.par,r.n,X.cred)&&(r.n.t!=='d'||!Object.keys(r.n.c).length))delete r.par.c[r.name]});
  if(ac.t==='exec'){if(ac.plus){const argv2=[];ac.cmd.forEach(w=>{if(w==='{}')argv2.push(...hits.map(h=>h.path));else argv2.push(w)});if(hits.length)await this.invoke(argv2,X,io)}else for(const h of hits){await this.invoke(ac.cmd.map(w=>w.replace(/\{\}/g,h.path)),X,io)}}}
 return st});
def('locate',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'l:n:',{'--ignore-case':'i','--basename':'b','--count':'c'});if(!a.length){io.err('plocate: no pattern to search for specified\n');return 1}
 const db=this.st.locdb;if(!db){io.err('/var/lib/plocate/plocate.db: No such file or directory\n');return 1}let n=0;
 const res=db.filter(e=>{if(X.cred.uid!==0&&!e.pub)return false;const hay=o.b?e.p.split('/').pop():e.p;return a.every(pat=>{if(/[*?[]/.test(pat)){const re=new RegExp((o.b?'^':'')+this.globRe([...pat].map(c=>({c,q:0})))+(o.b?'$':''),o.i?'i':'');return re.test(hay)}return o.i?hay.toLowerCase().includes(pat.toLowerCase()):hay.includes(pat)})});
 if(o.c){io.out(res.length+'\n');return res.length?0:1}res.forEach(e=>io.out(e.p+'\n'));return res.length?0:1});
def('updatedb',async function(argv,X,io){if(X.cred.uid!==0){io.err('/usr/bin/updatedb: can not open a temporary file for `/var/lib/plocate/plocate.db\'\n');return 1}const db=[];const stu={uid:1000,gid:1000,groups:[1000]};
 const walk=(p,n,pub)=>{db.push({p,pub});if(n.t==='d'&&!/^\/(proc|sys|dev|run|tmp)$/.test(p)){const ok=pub&&this.can(n,'r',stu)&&this.can(n,'x',stu);Object.keys(n.c).sort().forEach(k=>walk((p==='/'?'':p)+'/'+k,n.c[k],ok))}};walk('/',this.fs,true);this.st.locdb=db;return 0});
/* ================= editor ================= */
def(['nano','vi','vim','pico'],async function(argv,X,io){const a=argv.slice(1).filter(x=>!x.startsWith('-')&&!x.startsWith('+'));const p=a[0];
 if(argv[0]!=='nano'&&argv[0]!=='pico')this.term().note(argv[0]+' wordt in deze oefenomgeving geopend als nano.');
 let text='',exists=false,n=null,r=null;if(p){r=H.wk.call(this,p,X,{parent:true});if(r.e){io.err('nano: '+p+': '+r.e+'\n');return 1}if(r.n){if(r.n.t==='d'){io.err('nano: '+p+' is a directory\n');return 1}if(!this.can(r.n,'r',X.cred)){this.term().note('[ Error reading '+p+': Permission denied ]');}else text=r.n.d||'';exists=true;n=r.n}}
 const ro=exists?!this.can(n,'w',X.cred):(r&&!(this.can(r.par,'w',X.cred)&&this.can(r.par,'x',X.cred)));
 const res=await this.term().edit({path:p||'',abs:p?this.abs(p,X):'',text,readonly:ro,exists});
 if(res==null)return 0;
 const save=res.name||p;if(!save)return 0;
 const w=this.openW(save,X,false);if(w.err){io.err('[ Error writing '+save+': '+w.err+' ]\n');return 1}w.write(res.text);return 0},{});
LX.CMDS_LOADED=true;
if(typeof module!=='undefined')module.exports=LX;
})(typeof window!=='undefined'?window:globalThis);
