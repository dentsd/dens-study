/* Linux-simulator: gebruikers, groepen, rechten, sudo/su, pakketten, archieven, systeeminfo, cron/at en manpages. */
(function(G){
'use strict';
const LX=G.DSE_LX||(typeof require!=='undefined'?require('./cmds.js'):null);
const {Err,MSG,collate,H}=LX;const def=LX.def;const DATA=LX.DATA;const B=LX.BUILTIN;
const root=X=>X.cred.uid===0;
const deny=(io,c)=>{io.err(c+': Permission denied.\n'+c+': cannot lock /etc/'+(c.startsWith('group')?'group':'passwd')+'; try again later.\n');return 1};
/* ================= sudo, su, passwd ================= */
async function askPw(m,X,user,prompt){for(let t=0;t<3;t++){const pw=await m.term().ask(prompt,{secret:true});if(m.pwOk(user,pw))return true;if(t<2)m.term().write('Sorry, try again.\n','err')}return false}
def('sudo',async function(argv,X,io){const {o,a}=(()=>{const r=argv.slice(1);const o={};let i=0;while(i<r.length&&r[i].startsWith('-')){const s=r[i];if(s==='-u'){o.u=r[++i]}else if(s==='-i'||s==='-s'||s==='-v'||s==='-k'||s==='-l'){o[s[1]]=1}else if(s==='--')break;i++}return {o,a:r.slice(i)}})();
 if(o.k){this._sudo={};return 0}
 if(!root(X)){if(!X.cred.groups.includes(27)){io.err('[sudo] password for '+X.cred.user+': \n');await this.term().ask('',{secret:true});io.err(X.cred.user+' is not in the sudoers file.\n');return 1}
  this._sudo=this._sudo||{};if(Date.now()-(this._sudo[X.cred.user]||0)>15*60000){const ok=await askPw(this,X,X.cred.user,'[sudo] password for '+X.cred.user+': ');if(!ok){io.err('sudo: 3 incorrect password attempts\n');return 1}this._sudo[X.cred.user]=Date.now()}}
 if(o.v)return 0;if(o.l){io.out('User '+X.cred.user+' may run the following commands on '+DATA.HOST+':\n    (ALL : ALL) ALL\n');return 0}
 const target=o.u||'root';const tu=this.user(target);if(!tu){io.err('sudo: unknown user '+target+'\nsudo: error initializing audit plugin sudoers_audit\n');return 1}
 if(o.i||(o.s&&!a.length)){const Y=this.login(target,!!o.i);Y.sudoParent=true;return 0}
 if(!a.length){io.err('usage: sudo -h | -K | -k | -V\nusage: sudo -v [-ABkNnS] [-g group] [-h host] [-p prompt] [-u user]\n');return 1}
 const Y=this.subX(X);Y.cred=this.cred(target);Y.vars=Object.assign({},X.vars,{USER:target,LOGNAME:target,HOME:tu.home,UID:String(tu.uid)});Y.alias={};
 if(a[0]==='su'){const name=a.find((x,i)=>i>0&&!x.startsWith('-'))||'root';const login=a.includes('-')||a.includes('-l');this.login(name,login);if(!login)this.X.cwd=X.cwd;return 0}
 if(a[0]==='!!'){return 1}
 const st=await this.invoke(a,Y,io);return st});
def('su',async function(argv,X,io){const a=argv.slice(1);const login=a.includes('-')||a.includes('-l')||a.includes('--login');let cmd=null;const ci=a.indexOf('-c');if(ci>=0)cmd=a[ci+1];
 const name=a.filter((x,i)=>!x.startsWith('-')&&a[i-1]!=='-c')[0]||'root';const u=this.user(name);if(!u){io.err('su: user '+name+' does not exist or the user entry does not contain all the required fields\n');return 1}
 if(!root(X)){const pw=await this.term().ask('Password: ',{secret:true});if(!this.pwOk(name,pw)){await new Promise(r=>setTimeout(r,200));io.err('su: Authentication failure\n');return 1}}
 if(/nologin|false/.test(u.shell)){io.out(/nologin/.test(u.shell)?'This account is currently not available.\n':'');return 1}
 if(cmd){const Y=this.subX(X);Y.cred=this.cred(name);Y.vars=Object.assign({},X.vars,{USER:name,HOME:u.home});return await this.capture(cmd,Y).then(s=>{io.out(s);return Y.status})}
 const cwd=X.cwd;const Y=this.login(name,login);if(!login){Y.cwd=cwd;Y.vars.PWD=cwd}return 0});
def('passwd',async function(argv,X,io){const a=argv.slice(1).filter(x=>!x.startsWith('-'));const target=a[0]||X.cred.user;const isRoot=root(X);
 if(argv.includes('-S')){const r=this.shadow().find(f=>f[0]===target);io.out(target+' '+(r&&r[1].startsWith('$')?'P':r&&r[1]==='!'?'L':'NP')+' 2025-12-01 0 99999 7 -1\n');return 0}
 if(!this.user(target)){io.err("passwd: user '"+target+"' does not exist\n");return 1}
 if(!isRoot&&target!==X.cred.user){io.err('passwd: You may not view or modify password information for '+target+'.\n');return 1}
 if(!isRoot){io.out('Changing password for '+target+'.\n');const cur=await this.term().ask('Current password: ',{secret:true});if(!this.pwOk(target,cur)){io.err('passwd: Authentication token manipulation error\npasswd: password unchanged\n');return 10}}
 for(let t=0;t<3;t++){const p1=await this.term().ask('New password: ',{secret:true});
  let bad=null;if(p1.length<8)bad='The password is shorter than 8 characters';else if(/^[a-z]+$/i.test(p1))bad='The password fails the dictionary check - it is based on a dictionary word';
  if(bad){io.out('BAD PASSWORD: '+bad+'\n');if(!isRoot){continue}}
  const p2=await this.term().ask('Retype new password: ',{secret:true});if(p1!==p2){io.out('Sorry, passwords do not match.\n');continue}
  this.setPw(target,p1);io.out('passwd: password updated successfully\n');return 0}
 io.err('passwd: Have exhausted maximum number of retries for service\npasswd: password unchanged\n');return 10});
def('chpasswd',async function(argv,X,io){if(!root(X)){io.err('chpasswd: Permission denied.\nchpasswd: cannot lock /etc/passwd; try again later.\n');return 1}const d=io.stdin!=null?io.stdin:await this.term().readAll();let st=0;
 H.lines(d).forEach(l=>{const [u,p]=l.split(/:(.*)/s);if(!this.user(u)){io.err("chpasswd: (user "+u+") pam_chauthtok() failed, error:\nAuthentication token manipulation error\n");st=1;return}this.setPw(u,p||'')});return st});
/* ================= gebruikers ================= */
function homeFromSkel(m,X,u,home){const parts=home.split('/').filter(Boolean);let par=m.fs;for(let i=0;i<parts.length-1;i++){par=par.c[parts[i]]||(par.c[parts[i]]={t:'d',m:0o755,u:0,g:0,mt:Date.now(),c:{}})}
 const name=parts[parts.length-1];if(par.c[name])return false;const skel=m.node('/etc/skel');const c=JSON.parse(JSON.stringify(skel||{t:'d',c:{}}));const fix=n=>{n.u=u.uid;n.g=u.gid;n.mt=Date.now();if(n.c)Object.values(n.c).forEach(fix)};fix(c);c.m=0o750;par.c[name]=c;return true}
function useraddDefaults(m){const t=m.rd('/etc/default/useradd');const g=k=>{const r=new RegExp('^\\s*'+k+'=(.*)$','m').exec(t);return r?r[1].trim():null};return {shell:g('SHELL')||'/bin/sh',group:+(g('GROUP')||100),home:g('HOME')||'/home',skel:g('SKEL')||'/etc/skel'}}
def('useradd',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'d:c:s:u:g:G:e:k:',{'--create-home':'m','--home-dir':'d','--comment':'c','--shell':'s','--uid':'u','--gid':'g','--groups':'G','--defaults':'D','--no-create-home':'M','--system':'r','--user-group':'U','--no-user-group':'N'});
 if(o.D){if(o.s||o['--shell']){if(!root(X))return deny(io,'useradd');const sh=o.s||o['--shell'];let t=this.rd('/etc/default/useradd');if(/^\s*#?\s*SHELL=.*$/m.test(t))t=t.replace(/^\s*#?\s*SHELL=.*$/m,'SHELL='+sh);else t+='SHELL='+sh+'\n';this.wr('/etc/default/useradd',t);return 0}
  const d=useraddDefaults(this);io.out('GROUP='+d.group+'\nHOME='+d.home+'\nINACTIVE=-1\nEXPIRE=\nSHELL='+d.shell+'\nSKEL='+d.skel+'\nCREATE_MAIL_SPOOL=no\nLOG_INIT=yes\n');return 0}
 const name=a[0];if(!name){io.err('Usage: useradd [options] LOGIN\n       useradd -D\n       useradd -D [options]\n');return 2}
 if(!root(X))return deny(io,'useradd');
 if(!/^[a-z_A-Z][-a-zA-Z0-9_.]*\$?$/.test(name)){io.err("useradd: invalid user name '"+name+"': use --badname to ignore\n");return 3}
 const users=this.users(),groups=this.groups();if(users.find(u=>u.name===name)){io.err("useradd: user '"+name+"' already exists\n");return 9}
 const df=useraddDefaults(this);let uid=o.u!=null?+o.u:Math.max(999,...users.filter(u=>u.uid>=1000&&u.uid<60000).map(u=>u.uid))+1;if(o.u!=null&&users.find(u=>u.uid===uid)){io.err('useradd: UID '+uid+' is not unique\n');return 4}
 let gid;if(o.g!=null){const g=this.group(o.g);if(!g){io.err("useradd: group '"+o.g+"' does not exist\n");return 6}gid=g.gid}
 else if(o.N){gid=df.group}else{if(groups.find(g=>g.name===name)){io.err('useradd: group '+name+' exists - if you want to add this user to that group, use -g.\n');return 9}gid=groups.some(g=>g.gid===uid)?Math.max(999,...groups.filter(g=>g.gid>=1000&&g.gid<60000).map(g=>g.gid))+1:uid;groups.push({name,gid,mem:[]})}
 const extra=o.G?String(o.G).split(','):[];for(const gn of extra){const g=groups.find(x=>x.name===gn||String(x.gid)===gn);if(!g){io.err("useradd: group '"+gn+"' does not exist\n");return 6}g.mem.push(name)}
 const home=o.d||(df.home.replace(/\/$/,'')+'/'+name);const u={name,uid,gid,gecos:o.c||'',home,shell:o.s||df.shell};users.push(u);
 this.setGroups(groups);this.setUsers(users);this.setPw(name,null);
 if(o.m&&!o.M){if(!homeFromSkel(this,X,u,home))io.err('useradd: warning: the home directory '+home+' already exists.\nuseradd: Not copying any file from skel directory into it.\n')}
 return 0});
def('adduser',async function(argv,X,io){const a=argv.slice(1).filter(x=>!x.startsWith('-'));if(a.length===2){return await LX.CMD.usermod.call(this,['usermod','-aG',a[1],a[0]],X,io).then(st=>{if(!st)io.out("Adding user `"+a[0]+"' to group `"+a[1]+"' ...\nDone.\n");return st})}
 if(!root(X)){io.err('fatal: Only root may add a user or group to the system.\n');return 1}const name=a[0];if(!name){io.err('adduser: Only one or two names allowed.\n');return 1}
 const st=await LX.CMD.useradd.call(this,['useradd','-m','-s','/bin/bash',name],X,io);if(st)return st;io.out("info: Adding user `"+name+"' ...\ninfo: Creating home directory `/home/"+name+"' ...\ninfo: Copying files from `/etc/skel' ...\n");
 return await LX.CMD.passwd.call(this,['passwd',name],X,io)});
def('usermod',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'c:s:g:G:d:l:u:',{'--append':'a','--comment':'c','--shell':'s','--gid':'g','--groups':'G','--home':'d','--move-home':'m','--login':'l','--remove':'r','--lock':'L','--unlock':'U'});
 const name=a[0];if(!name){io.err('Usage: usermod [options] LOGIN\n');return 2}if(!root(X))return deny(io,'usermod');
 const users=this.users(),groups=this.groups();const u=users.find(x=>x.name===name);if(!u){io.err("usermod: user '"+name+"' does not exist\n");return 6}
 if(o.c!=null)u.gecos=o.c;if(o.s!=null)u.shell=o.s;
 if(o.g!=null){const g=groups.find(x=>x.name===o.g||String(x.gid)===String(o.g));if(!g){io.err("usermod: group '"+o.g+"' does not exist\n");return 6}
  /* bestanden in de homefolder krijgen de nieuwe primaire groep */
  const old=u.gid;u.gid=g.gid;const h=this.node(u.home);const fix=n=>{if(n.u===u.uid&&n.g===old)n.g=g.gid;if(n.c)Object.values(n.c).forEach(fix)};if(h)fix(h)}
 if(o.G!=null){const list=String(o.G).split(',').filter(Boolean);for(const gn of list)if(!groups.find(x=>x.name===gn||String(x.gid)===gn)){io.err("usermod: group '"+gn+"' does not exist\n");return 6}
  const sel=list.map(gn=>groups.find(x=>x.name===gn||String(x.gid)===gn));
  if(o.r){sel.forEach(g=>{g.mem=g.mem.filter(m=>m!==name)})}
  else{if(!o.a)groups.forEach(g=>{g.mem=g.mem.filter(m=>m!==name)});sel.forEach(g=>{if(!g.mem.includes(name))g.mem.push(name)})}}
 if(o.d!=null){const oldH=u.home;u.home=o.d;if(o.m){const r=this.walk(oldH,X,{});if(r.n){const t=this.walk(o.d,X,{parent:true});delete r.par.c[r.name];t.par.c[t.name]=r.n}}}
 if(o.l!=null){u.name=o.l;groups.forEach(g=>{g.mem=g.mem.map(m=>m===name?o.l:m)})}
 if(o.u!=null)u.uid=+o.u;
 if(o.L||o.U){const rows=this.shadow();const r=rows.find(f=>f[0]===name);if(r){if(o.L&&!r[1].startsWith('!'))r[1]='!'+r[1];if(o.U)r[1]=r[1].replace(/^!/,'')}this.setShadow(rows)}
 this.setUsers(users);this.setGroups(groups);return 0});
def('userdel',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--remove':'r','--force':'f'});const name=a[0];if(!name){io.err('Usage: userdel [options] LOGIN\n');return 2}if(!root(X))return deny(io,'userdel');
 const users=this.users();const u=users.find(x=>x.name===name);if(!u){io.err("userdel: user '"+name+"' does not exist\n");return 6}
 if(this.sess.some(s=>s.cred.user===name)){io.err('userdel: user '+name+' is currently used by process 4242\n');return 8}
 this.setUsers(users.filter(x=>x!==u));let groups=this.groups();groups.forEach(g=>{g.mem=g.mem.filter(m=>m!==name)});const pg=groups.find(g=>g.gid===u.gid&&g.name===name);if(pg&&!pg.mem.length)groups=groups.filter(g=>g!==pg);this.setGroups(groups);
 this.setShadow(this.shadow().filter(f=>f[0]!==name));
 if(o.r){const r=H.wk.call(this,u.home,X,{nofollow:true});if(!r.e&&r.par){delete r.par.c[r.name]}else io.err('userdel: '+u.home+' not found\n')}
 return 0});
def('deluser',async function(argv,X,io){const a=argv.slice(1).filter(x=>!x.startsWith('-'));if(!root(X)){io.err('fatal: Only root may remove a user or group from the system.\n');return 1}
 if(a.length===2){const groups=this.groups();const g=groups.find(x=>x.name===a[1]);if(!g){io.err("fatal: The group `"+a[1]+"' does not exist.\n");return 6}if(!g.mem.includes(a[0])){io.err("fatal: The user `"+a[0]+"' is not a member of group `"+a[1]+"'.\n");return 6}g.mem=g.mem.filter(m=>m!==a[0]);this.setGroups(groups);io.out("info: Removing user `"+a[0]+"' from group `"+a[1]+"' ...\n");return 0}
 const st=await LX.CMD.userdel.call(this,['userdel'].concat(argv.includes('--remove-home')?['-r']:[],a),X,io);if(!st)io.out("info: Removing crontab ...\ninfo: Removing user `"+a[0]+"' ...\n");return st});
def('groupadd',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'g:',{'--gid':'g'});const name=a[0];if(!name){io.err('Usage: groupadd [options] GROUP\n');return 2}if(!root(X))return deny(io,'groupadd');
 const groups=this.groups();if(groups.find(g=>g.name===name)){io.err("groupadd: group '"+name+"' already exists\n");return 9}let gid=o.g!=null?+o.g:Math.max(999,...groups.filter(g=>g.gid>=1000&&g.gid<60000).map(g=>g.gid))+1;
 if(groups.find(g=>g.gid===gid)){io.err("groupadd: GID '"+gid+"' already exists\n");return 4}groups.push({name,gid,mem:[]});this.setGroups(groups);return 0});
def('groupmod',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'n:g:',{'--new-name':'n','--gid':'g'});const name=a[0];if(!name){io.err('Usage: groupmod [options] GROUP\n');return 2}if(!root(X))return deny(io,'groupmod');
 const groups=this.groups();const g=groups.find(x=>x.name===name);if(!g){io.err("groupmod: group '"+name+"' does not exist\n");return 6}if(o.n){if(groups.find(x=>x.name===o.n)){io.err("groupmod: group '"+o.n+"' already exists\n");return 9}g.name=o.n}if(o.g!=null)g.gid=+o.g;this.setGroups(groups);return 0});
def('groupdel',async function(argv,X,io){const name=argv[1];if(!name){io.err('Usage: groupdel [options] GROUP\n');return 2}if(!root(X))return deny(io,'groupdel');const groups=this.groups();const g=groups.find(x=>x.name===name);if(!g){io.err("groupdel: group '"+name+"' does not exist\n");return 6}
 const pu=this.users().find(u=>u.gid===g.gid);if(pu){io.err("groupdel: cannot remove the primary group of user '"+pu.name+"'\n");return 8}this.setGroups(groups.filter(x=>x!==g));return 0});
def('id',async function(argv,X,io){const {o,a}=H.opts(argv.slice(1),'',{'--group':'g','--groups':'G','--user':'u','--name':'n'});let uid,gid,gids,name;
 if(a[0]){const u=this.user(a[0]);if(!u){io.err("id: '"+a[0]+"': no such user\n");return 1}name=u.name;uid=u.uid;gid=u.gid;gids=this.gidsOf(u.name)}else{name=X.cred.user;uid=X.cred.uid;gid=X.cred.gid;gids=X.cred.groups}
 if(o.u){io.out((o.n?name:uid)+'\n');return 0}if(o.g){io.out((o.n?this.gname(gid):gid)+'\n');return 0}if(o.G){io.out(gids.map(g=>o.n?this.gname(g):g).join(' ')+'\n');return 0}
 io.out('uid='+uid+'('+name+') gid='+gid+'('+this.gname(gid)+') groups='+gids.map(g=>g+'('+this.gname(g)+')').join(',')+'\n');return 0});
def('groups',async function(argv,X,io){const a=argv.slice(1);if(!a.length){io.out(X.cred.groups.map(g=>this.gname(g)).join(' ')+'\n');return 0}let st=0;a.forEach(n=>{const u=this.user(n);if(!u){io.err("groups: '"+n+"': no such user\n");st=1;return}io.out(n+' : '+this.gidsOf(n).map(g=>this.gname(g)).join(' ')+'\n')});return st});
def('whoami',async function(argv,X,io){io.out(X.cred.user+'\n');return 0});
def('getent',async function(argv,X,io){const db=argv[1],k=argv[2];const src=db==='passwd'?this.rd('/etc/passwd'):db==='group'?this.rd('/etc/group'):db==='shadow'&&root(X)?this.rd('/etc/shadow'):'';const L=H.lines(src).filter(l=>!k||l.split(':')[0]===k||l.split(':')[2]===k);io.out(H.join(L));return L.length?0:2});
/* ================= rechten ================= */
function modeOf(spec,cur,isDir,umask){if(/^[0-7]{1,5}$/.test(spec)){const v=parseInt(spec,8);if(spec.length<=3&&isDir)return (cur&0o6000)|(v&0o777);return v&0o7777}
 let m=cur;for(const part of spec.split(',')){const r=/^([ugoa]*)([-+=])([rwxXst]*|[ugo])$/.exec(part);if(!r)return null;const who=r[1]||'a';const op=r[2];let bits=0;const p=r[3];
  if(/^[ugo]$/.test(p)){const sh=p==='u'?6:p==='g'?3:0;const v=(cur>>sh)&7;[...(who.includes('a')?'ugo':who)].forEach(w=>{const s2=w==='u'?6:w==='g'?3:0;bits|=v<<s2})}
  else [...(who.includes('a')?'ugo':who)].forEach(w=>{const sh=w==='u'?6:w==='g'?3:0;if(p.includes('r'))bits|=4<<sh;if(p.includes('w'))bits|=2<<sh;if(p.includes('x')||(p.includes('X')&&(isDir||(cur&0o111))))bits|=1<<sh;if(p.includes('s')){if(w==='u')bits|=0o4000;if(w==='g')bits|=0o2000}if(p.includes('t')&&(w==='o'||who.includes('a')||!r[1]))bits|=0o1000});
  if(!r[1]&&op!=='=')bits&=~(umask&0o777)|0o7000;
  const whoMask=[...(who.includes('a')?'ugo':who)].reduce((s,w)=>s|(7<<(w==='u'?6:w==='g'?3:0))|(w==='u'?0o4000:w==='g'?0o2000:0o1000),0);
  if(op==='+')m|=bits;else if(op==='-')m&=~bits;else m=(m&~(whoMask&(isDir?0o5777:0o7777)))|bits}
 return m}
LX.modeOf=modeOf;
def('chmod',async function(argv,X,io){const raw=argv.slice(1);const rec=raw.includes('-R')||raw.includes('--recursive');const verbose=raw.includes('-v');const a=raw.filter(x=>!/^-(R|v|c|f|-recursive)$/.test(x));const spec=a[0];const files=a.slice(1);
 if(!spec||!files.length){io.err(spec?"chmod: missing operand after '"+spec+"'\n":'chmod: missing operand\n');return 1}let st=0;
 const apply=(p,n)=>{if(!root(X)&&n.u!==X.cred.uid){io.err("chmod: changing permissions of '"+p+"': Operation not permitted\n");st=1;return}const nm=modeOf(spec,n.m,n.t==='d',X.umask);if(nm==null){io.err("chmod: invalid mode: '"+spec+"'\nTry 'chmod --help' for more information.\n");st=1;return}
  let m2=nm;if(!root(X)&&(m2&0o2000)&&!X.cred.groups.includes(n.g)&&n.t!=='d')m2&=~0o2000;if(verbose)io.out("mode of '"+p+"' changed from "+(n.m&0o7777).toString(8).padStart(4,'0')+' to '+(m2&0o7777).toString(8).padStart(4,'0')+'\n');n.m=m2;if(n.acl&&!Object.keys(n.acl.u).length&&!Object.keys(n.acl.g).length)n.acl.go=(m2>>3)&7;
  if(rec&&n.t==='d')Object.keys(n.c).forEach(k=>apply(p.replace(/\/$/,'')+'/'+k,n.c[k]))};
 for(const f of files){const r=H.wk.call(this,f,X);if(r.e){io.err("chmod: cannot access '"+f+"': "+r.e+'\n');st=1;continue}apply(f,r.n)}return st});
function ownSpec(m,spec,io,cmd){let user=null,group=null;if(cmd==='chgrp')group=spec;else{const i=spec.search(/[:.]/);if(i<0)user=spec;else{user=spec.slice(0,i)||null;group=spec.slice(i+1)||null}}
 let uid=null,gid=null;if(user){const u=m.user(user);if(!u){io.err(cmd+": invalid user: '"+spec+"'\n");return null}uid=u.uid;if(cmd==='chown'&&/[:.]$/.test(spec)&&!group)gid=u.gid}if(group){const g=m.group(group);if(!g){io.err(cmd+": invalid group: '"+(cmd==='chgrp'?spec:spec)+"'\n");return null}gid=g.gid}return {uid,gid}}
const chownImpl=cmd=>async function(argv,X,io){const raw=argv.slice(1);const rec=raw.includes('-R');const a=raw.filter(x=>!/^-(R|v|c|f|h)$/.test(x));const spec=a[0],files=a.slice(1);
 if(!spec||!files.length){io.err(spec?cmd+": missing operand after '"+spec+"'\n":cmd+': missing operand\n');return 1}const s=ownSpec(this,spec,io,cmd);if(!s)return 1;let st=0;
 const apply=(p,n)=>{if(!root(X)){if(s.uid!=null&&s.uid!==n.u||n.u!==X.cred.uid||(s.gid!=null&&!X.cred.groups.includes(s.gid))){io.err(cmd+": changing "+(s.uid!=null&&cmd==='chown'?'ownership':'group')+" of '"+p+"': Operation not permitted\n");st=1;return}}
  if(s.uid!=null)n.u=s.uid;if(s.gid!=null)n.g=s.gid;if(rec&&n.t==='d')Object.keys(n.c).forEach(k=>apply(p.replace(/\/$/,'')+'/'+k,n.c[k]))};
 for(const f of files){const r=H.wk.call(this,f,X);if(r.e){io.err(cmd+": cannot access '"+f+"': "+r.e+'\n');st=1;continue}apply(f,r.n)}return st};
def('chown',chownImpl('chown'));def('chgrp',chownImpl('chgrp'));
/* ACL's */
const permS=v=>((v&4)?'r':'-')+((v&2)?'w':'-')+((v&1)?'x':'-');
const permV=s=>{if(/^[0-7]$/.test(s))return +s;let v=0;if(s.includes('r'))v|=4;if(s.includes('w'))v|=2;if(/[xX]/.test(s))v|=1;return v};
function aclOf(n){if(!n.acl)n.acl={u:{},g:{},go:(n.m>>3)&7};if(n.acl.go==null)n.acl.go=(n.m>>3)&7;return n.acl}
function recalcMask(n){const a=n.acl;if(!a)return;let m=a.go;Object.values(a.u).forEach(v=>m|=v);Object.values(a.g).forEach(v=>m|=v);if(Object.keys(a.u).length||Object.keys(a.g).length)n.m=(n.m&~0o70)|(m<<3);else{n.m=(n.m&~0o70)|(a.go<<3)}}
def('getfacl',async function(argv,X,io){const raw=argv.slice(1);const rec=raw.includes('-R');const files=raw.filter(x=>!x.startsWith('-'));if(!files.length){io.err('Usage: getfacl [-aceEsRLPtpndvh] file ...\n');return 1}let st=0;let warned=false;
 const show=(p,n)=>{const shown=p.replace(/^\/+/,'');if(p.startsWith('/')&&!warned){io.err("getfacl: Removing leading '/' from absolute path names\n");warned=true}
  let o='# file: '+shown+'\n# owner: '+this.uname(n.u)+'\n# group: '+this.gname(n.g)+'\n';const fl=[(n.m&0o4000)?'s':'-',(n.m&0o2000)?'s':'-',(n.m&0o1000)?'t':'-'].join('');if(fl!=='---')o+='# flags: '+fl+'\n';
  const a=n.acl;const ext=a&&(Object.keys(a.u).length||Object.keys(a.g).length);const mask=(n.m>>3)&7;o+='user::'+permS((n.m>>6)&7)+'\n';
  if(ext)Object.keys(a.u).forEach(uid=>{const v=a.u[uid];o+='user:'+this.uname(+uid)+':'+permS(v)+((v&~mask)?'\t\t\t#effective:'+permS(v&mask):'')+'\n'});
  const go=ext?a.go:(n.m>>3)&7;o+='group::'+permS(go)+(ext&&(go&~mask)?'\t\t\t#effective:'+permS(go&mask):'')+'\n';
  if(ext)Object.keys(a.g).forEach(gid=>{const v=a.g[gid];o+='group:'+this.gname(+gid)+':'+permS(v)+((v&~mask)?'\t\t\t#effective:'+permS(v&mask):'')+'\n'});
  if(ext)o+='mask::'+permS(mask)+'\n';o+='other::'+permS(n.m&7)+'\n';
  if(a&&a.d){const d=a.d;o+='default:user::'+permS(d.uo!=null?d.uo:(n.m>>6)&7)+'\n';Object.keys(d.u).forEach(uid=>o+='default:user:'+this.uname(+uid)+':'+permS(d.u[uid])+'\n');o+='default:group::'+permS(d.go!=null?d.go:(n.m>>3)&7)+'\n';Object.keys(d.g).forEach(gid=>o+='default:group:'+this.gname(+gid)+':'+permS(d.g[gid])+'\n');if(Object.keys(d.u).length||Object.keys(d.g).length)o+='default:mask::'+permS(d.mask!=null?d.mask:7)+'\n';o+='default:other::'+permS(d.o!=null?d.o:n.m&7)+'\n'}
  io.out(o+'\n');if(rec&&n.t==='d')Object.keys(n.c).sort().forEach(k=>show(p.replace(/\/$/,'')+'/'+k,n.c[k]))};
 for(const f of files){const r=H.wk.call(this,f,X);if(r.e){io.err('getfacl: '+f+': '+r.e+'\n');st=1;continue}show(f,r.n)}return st},{pkg:'acl'});
def('setfacl',async function(argv,X,io){const raw=argv.slice(1);let rec=false,dflt=false,ops=[],files=[];
 for(let i=0;i<raw.length;i++){const s=raw[i];if(s==='-R'){rec=true;continue}if(s==='-d'){dflt=true;continue}if(s==='-b'){ops.push(['b']);continue}if(s==='-k'){ops.push(['k']);continue}if(s==='-m'||s==='-x'){ops.push([s[1],raw[++i]]);continue}if(/^-[Rdm]+$/.test(s)){if(s.includes('R'))rec=true;if(s.includes('d'))dflt=true;if(s.includes('m'))ops.push(['m',raw[++i]]);continue}if(s.startsWith('--restore=')){ops.push(['restore',s.slice(10)]);continue}if(s==='--restore'){ops.push(['restore',raw[++i]]);continue}files.push(s)}
 if(ops.some(o=>o[0]==='restore')){const fn=ops.find(o=>o[0]==='restore')[1];const r=this.readFile(fn,X);if(r.err){io.err('setfacl: '+fn+': '+r.err+'\n');return 1}
  const blocks=r.d.split(/\n\s*\n/);for(const b of blocks){const m=/# file: (.*)/.exec(b);if(!m)continue;const p='/'+m[1];const t=H.wk.call(this,p,X);if(t.e){io.err('setfacl: '+p+': '+t.e+'\n');continue}const entries=H.lines(b).filter(l=>!l.startsWith('#')).map(l=>l.split('\t')[0]).join(',');await LX.CMD.setfacl.call(this,['setfacl','-b',p],X,io);await LX.CMD.setfacl.call(this,['setfacl','-m',entries,p],X,io)}return 0}
 if(!ops.length||!files.length){io.err('Usage: setfacl [-bkndRLP] { -m|-M|-x|-X ... } file ...\n');return 2}let st=0;
 const apply=(p,n)=>{if(!root(X)&&n.u!==X.cred.uid){io.err('setfacl: '+p+': Operation not permitted\n');st=1;return}
  for(const op of ops){if(op[0]==='b'){if(n.acl){const go=n.acl.go;delete n.acl;n.m=(n.m&~0o70)|((go!=null?go:(n.m>>3)&7)<<3)}continue}if(op[0]==='k'){if(n.acl)delete n.acl.d;continue}
   let maskSet=false;
   for(let ent of String(op[1]).split(',')){ent=ent.trim();if(!ent)continue;let d=dflt;if(/^d(efault)?:/.test(ent)){d=true;ent=ent.replace(/^d(efault)?:/,'')}
    const m=/^(u|user|g|group|m|mask|o|other):([^:]*):?([rwxX0-7-]*)$/.exec(ent);if(!m){io.err('setfacl: Option -'+op[0]+': Invalid argument near character 1\n');st=1;return}
    const typ=m[1][0];let q=m[2];let perm=m[3];if((typ==='m'||typ==='o')&&!perm&&/^[rwx-]+$/.test(q)){perm=q;q=''}
    if(op[0]==='m'&&!perm&&typ!=='o'&&typ!=='m'){io.err('setfacl: Option -m: Invalid argument near character '+(ent.length+1)+'\n');st=1;return}
    let id=null;if(q){if(typ==='u'){const u=this.user(q);if(!u){io.err('setfacl: Option -'+op[0]+": Invalid argument near character 3\n");st=1;return}id=u.uid}else if(typ==='g'){const g=this.group(q);if(!g){io.err('setfacl: Option -'+op[0]+': Invalid argument near character 3\n');st=1;return}id=g.gid}}
    const v=permV(perm||'');
    if(d){if(n.t!=='d'){continue}const a=aclOf(n);if(!a.d)a.d={u:{},g:{},uo:(n.m>>6)&7,go:a.go,o:n.m&7,mask:null};const dd=a.d;
     if(op[0]==='m'){if(typ==='u'){if(id==null)dd.uo=v;else dd.u[id]=v}else if(typ==='g'){if(id==null)dd.go=v;else dd.g[id]=v}else if(typ==='m')dd.mask=v;else dd.o=v;if(typ!=='m'){let mm=dd.go;Object.values(dd.u).forEach(x=>mm|=x);Object.values(dd.g).forEach(x=>mm|=x);dd.mask=mm}}
     else{if(typ==='u'&&id!=null)delete dd.u[id];if(typ==='g'&&id!=null)delete dd.g[id]}continue}
    const a=aclOf(n);
    if(op[0]==='m'){if(typ==='u'){if(id==null)n.m=(n.m&~0o700)|(v<<6);else a.u[id]=v}else if(typ==='g'){if(id==null)a.go=v;else a.g[id]=v}else if(typ==='m'){n.m=(n.m&~0o70)|(v<<3);maskSet=true}else n.m=(n.m&~7)|v}
    else{if(typ==='u'&&id!=null)delete a.u[id];if(typ==='g'&&id!=null)delete a.g[id]}}
   if(!maskSet&&n.acl)recalcMask(n);if(n.acl&&!Object.keys(n.acl.u).length&&!Object.keys(n.acl.g).length&&!n.acl.d){const go=n.acl.go;delete n.acl;n.m=(n.m&~0o70)|(go<<3)}}
  if(rec&&n.t==='d')Object.keys(n.c).forEach(k=>apply(p.replace(/\/$/,'')+'/'+k,n.c[k]))};
 for(const f of files){const r=H.wk.call(this,f,X);if(r.e){io.err('setfacl: '+f+': '+r.e+'\n');st=1;continue}apply(f,r.n)}return st},{pkg:'acl'});
/* ================= pakketten ================= */
const installBins=(m,name)=>{const p=DATA.PKGS[name];const ub=m.node('/usr/bin');(p.bin||[]).forEach(b=>{ub.c[b]={t:'f',m:0o755,u:0,g:0,mt:Date.now(),d:'#!ELF binary '+b+'\n'}});if(!m.st.pk.includes(name))m.st.pk.push(name);m.node('/var/log/dpkg.log').d+=new Date().toISOString().slice(0,19).replace('T',' ')+' install '+name+':amd64 <none> '+p.v+'\n'};
const removeBins=(m,name)=>{const p=DATA.PKGS[name];const ub=m.node('/usr/bin');(p.bin||[]).forEach(b=>{delete ub.c[b]});m.st.pk=m.st.pk.filter(x=>x!==name)};
def(['apt','apt-get'],async function(argv,X,io){const raw=argv.slice(1);const yes=raw.some(x=>/^-(y|-yes|-assume-yes)$/.test(x)||/^-[a-z]*y[a-z]*$/.test(x));const a=raw.filter(x=>!x.startsWith('-'));const sub=a[0];const pk=a.slice(1);
 const needRoot=['update','upgrade','install','remove','purge','autoremove','full-upgrade','dist-upgrade'].includes(sub);
 if(needRoot&&!root(X)){io.err('E: Could not open lock file /var/lib/'+(sub==='update'?'apt/lists':'dpkg')+'/lock'+(sub==='update'?'':'-frontend')+' - open (13: Permission denied)\nE: Unable to acquire the '+(sub==='update'?'dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?':'dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?')+'\n');return 100}
 const rd='Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n';
 switch(sub){
  case 'update':io.out('Hit:1 http://be.archive.ubuntu.com/ubuntu noble InRelease\nGet:2 http://be.archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]\nGet:3 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]\nGet:4 http://be.archive.ubuntu.com/ubuntu noble-backports InRelease [126 kB]\nFetched 378 kB in 1s (412 kB/s)\n'+rd+'All packages are up to date.\n');this.st.aptUp=true;
   const L=this.node('/var/lib/apt/lists');['be.archive.ubuntu.com_ubuntu_dists_noble_InRelease','be.archive.ubuntu.com_ubuntu_dists_noble_universe_binary-amd64_Packages','be.archive.ubuntu.com_ubuntu_dists_noble-updates_InRelease','security.ubuntu.com_ubuntu_dists_noble-security_InRelease'].forEach(f=>{if(!L.c[f])L.c[f]={t:'f',m:0o644,u:0,g:0,mt:Date.now(),d:f.includes('Packages')?Object.keys(DATA.PKGS).map(k=>'Package: '+k+'\nVersion: '+DATA.PKGS[k].v+'\nDescription: '+DATA.PKGS[k].d+'\n').join('\n').repeat(40):'Origin: Ubuntu\n'}});return 0;
  case 'upgrade':case 'full-upgrade':case 'dist-upgrade':io.out(rd+'Calculating upgrade... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n');return 0;
  case 'search':{if(!pk.length){io.err('E: You must give at least one search pattern\n');return 100}io.out('Sorting... Done\nFull Text Search... Done\n');let re;try{re=pk.map(p=>new RegExp(p,'i'))}catch(e){re=pk.map(p=>new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'))}
   Object.keys(DATA.PKGS).sort().forEach(k=>{const p=DATA.PKGS[k];if(re.every(r=>r.test(k+' '+p.d)))io.out(k+'/noble '+p.v+' amd64'+(this.st.pk.includes(k)?' [installed]':'')+'\n  '+p.d+'\n\n')});
   if(/matrix/i.test(pk.join(' ')))io.out('ncurses-term/noble 6.4+20240113-1ubuntu2 all\n  additional terminal type definitions\n\n');return 0}
  case 'show':{const p=DATA.PKGS[pk[0]];if(!p){io.err('N: Unable to locate package '+pk[0]+'\nE: No packages found\n');return 100}io.out('Package: '+pk[0]+'\nVersion: '+p.v+'\nPriority: optional\nSection: universe/utils\nOrigin: Ubuntu\nMaintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>\nInstalled-Size: 112 kB\nDepends: libc6 (>= 2.34)\nDownload-Size: 47.8 kB\nAPT-Sources: http://be.archive.ubuntu.com/ubuntu noble/universe amd64 Packages\nDescription: '+p.d+'\n\n');return 0}
  case 'list':{io.err('\nWARNING: apt does not have a stable CLI interface. Use with caution in scripts.\n\n');io.out('Listing... Done\n');const inst=raw.includes('--installed');const names=(inst?this.st.pk.concat(['bash','coreutils','sudo','systemd','openssl','vim-tiny','grep','sed','tar','gzip']):Object.keys(DATA.PKGS)).sort();
   names.forEach(k=>{const p=DATA.PKGS[k]||{v:'1.0-1ubuntu1'};if(pk.length&&!pk.some(x=>new RegExp('^'+x.replace(/\*/g,'.*')+'$').test(k)))return;io.out(k+'/noble,now '+p.v+' amd64 ['+(this.st.pk.includes(k)||!DATA.PKGS[k]?'installed':'')+']\n')});return 0}
  case 'install':case 'reinstall':{if(!pk.length&&!raw.includes('-f')){io.out(rd+'0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n');return 0}
   if(raw.includes('-f')||raw.includes('--fix-broken')){io.out(rd+'Correcting dependencies... Done\nThe following additional packages will be installed:\n  fonts-liberation libvulkan1\n0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.\nSetting up google-chrome-stable ('+DATA.PKGS['google-chrome-stable'].v+') ...\n');if(this.st.debPending){installBins(this,'google-chrome-stable');this.st.debPending=null}return 0}
   io.out(rd);for(const n of pk){if(n.endsWith('.deb')){io.out('Note, selecting \'google-chrome-stable\' instead of \''+n+'\'\n');installBins(this,'google-chrome-stable');continue}const p=DATA.PKGS[n];if(!p||p.deb){io.err('E: Unable to locate package '+n+'\n');return 100}
    if(this.st.pk.includes(n)&&sub==='install'){io.out(n+' is already the newest version ('+p.v+').\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n');continue}
    io.out('The following NEW packages will be installed:\n  '+n+'\n0 upgraded, 1 newly installed, 0 to remove and 0 not upgraded.\nNeed to get 47.8 kB of archives.\nAfter this operation, 112 kB of additional disk space will be used.\nGet:1 http://be.archive.ubuntu.com/ubuntu noble/universe amd64 '+n+' amd64 '+p.v+' [47.8 kB]\nFetched 47.8 kB in 0s (321 kB/s)\nSelecting previously unselected package '+n+'.\nPreparing to unpack .../'+n+'_'+p.v+'_amd64.deb ...\nUnpacking '+n+' ('+p.v+') ...\nSetting up '+n+' ('+p.v+') ...\nProcessing triggers for man-db (2.12.0-4build2) ...\n');installBins(this,n)}return 0}
  case 'remove':case 'purge':{io.out(rd);for(const n of pk){const p=DATA.PKGS[n];if(!p||!this.st.pk.includes(n)){io.out('Package \''+n+'\' is not installed, so not removed\n');continue}io.out('The following packages will be REMOVED:\n  '+n+(sub==='purge'?'*':'')+'\n0 upgraded, 0 newly installed, 1 to remove and 0 not upgraded.\nAfter this operation, 112 kB disk space will be freed.\nRemoving '+n+' ('+p.v+') ...\n'+(sub==='purge'?'Purging configuration files for '+n+' ('+p.v+') ...\n':'')+'Processing triggers for man-db (2.12.0-4build2) ...\n');removeBins(this,n)}return 0}
  case 'autoremove':io.out(rd+'0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n');return 0;
  default:io.out('apt 2.7.14 (amd64)\nUsage: apt [options] command\n\nMost used commands:\n  list - list packages based on package names\n  search - search in package descriptions\n  show - show package details\n  install - install packages\n  reinstall - reinstall packages\n  remove - remove packages\n  autoremove - automatically remove all unused packages\n  update - update list of available packages\n  upgrade - upgrade the system by installing/upgrading packages\n  full-upgrade - upgrade the system by removing/installing/upgrading packages\n  edit-sources - edit the source information file\n  satisfy - satisfy dependency strings\n');return sub?1:0}});
def('dpkg',async function(argv,X,io){const a=argv.slice(1);if(a[0]==='-i'||a[0]==='--install'){if(!root(X)){io.err('dpkg: error: requested operation requires superuser privilege\n');return 2}const f=a[1];const r=this.readFile(f,X);if(r.err){io.err("dpkg: error: cannot access archive '"+f+"': "+r.err+'\n');return 2}
  io.out('Selecting previously unselected package google-chrome-stable.\nPreparing to unpack '+f+' ...\nUnpacking google-chrome-stable ('+DATA.PKGS['google-chrome-stable'].v+') ...\n');io.err('dpkg: dependency problems prevent configuration of google-chrome-stable:\n google-chrome-stable depends on fonts-liberation; however:\n  Package fonts-liberation is not installed.\n\ndpkg: error processing package google-chrome-stable (--install):\n dependency problems - leaving unconfigured\nErrors were encountered while processing:\n google-chrome-stable\n');this.st.debPending=true;return 1}
 if(a[0]==='-l'){io.out('Desired=Unknown/Install/Remove/Purge/Hold\n||/ Name           Version        Architecture Description\n+++-==============-==============-============-=================================\n');this.st.pk.sort().forEach(k=>io.out('ii  '+k.padEnd(14)+' '+DATA.PKGS[k].v.padEnd(14)+' amd64        '+DATA.PKGS[k].d+'\n'));return 0}
 io.err('dpkg: need an action option\n');return 2});
def('dpkg-reconfigure',async function(argv,X,io){if(!root(X)){io.err("/usr/sbin/dpkg-reconfigure must be run as root\n");return 1}this.term().note('dpkg-reconfigure '+(argv[1]||'')+': op een echte server opent nu een blauw instelscherm.');return 0});
def('snap',async function(argv,X,io){const a=argv.slice(1).filter(x=>!x.startsWith('--')||x==='--all');const sub=a[0];const n=a[1];const S=this.st.sn;
 const needRoot=['install','remove','refresh','connect','revert','disconnect'];if(needRoot.includes(sub)&&!root(X)){io.err('error: access denied (try with sudo)\n');return 1}
 switch(sub){
  case 'search':{const q=a.slice(1).join(' ');const re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');const hits=Object.keys(DATA.SNAPS).filter(k=>re.test(k)||re.test(DATA.SNAPS[k].d));if(!hits.length){io.out('No matching snaps for "'+q+'"\n');return 1}io.out('Name           Version   Publisher      Notes  Summary\n');hits.forEach(k=>{const s=DATA.SNAPS[k];io.out(k.padEnd(14)+' '+s.v.padEnd(9)+' '+s.pub.padEnd(14)+' -      '+s.d+'\n')});return 0}
  case 'info':{const s=DATA.SNAPS[n];if(!s){io.err('error: no snap found for "'+n+'"\n');return 1}io.out('name:      '+n+'\nsummary:   '+s.d+'\npublisher: '+s.pub+'\nstore-url: https://snapcraft.io/'+n+'\nlicense:   unset\ndescription: |\n  '+s.d+(s.plugs.length?'\n  To show disk information, connect the interface:\n    sudo snap connect '+n+':'+s.plugs[0]:'')+'\nsnap-id: x'+n.length+'k2n'+'\nchannels:\n  latest/stable:    '+s.v+' 2024-11-10 (12) 1MB -\n  latest/candidate: ↑\n  latest/beta:      ↑\n  latest/edge:      '+s.v+'+git 2024-12-01 (15) 1MB -\n');return 0}
  case 'install':{const s=DATA.SNAPS[n];if(!s){io.err('error: snap "'+n+'" not found\n');return 1}if(S.find(x=>x.n===n)){io.out('snap "'+n+'" is already installed, see \'snap help refresh\'\n');return 0}S.push({n,v:s.v,rev:12});this.st.snch.push({id:this.st.snch.length+1,s:'Done',sum:'Install "'+n+'" snap'});this.node('/snap/bin').c[n]={t:'f',m:0o755,u:0,g:0,mt:Date.now(),d:'#!ELF binary '+n+'\n'};io.out(n+' '+s.v+' from '+s.pub+' installed\n');return 0}
  case 'remove':{if(!S.find(x=>x.n===n)){io.err('snap "'+n+'" is not installed\n');return 1}this.st.sn=S.filter(x=>x.n!==n);delete this.node('/snap/bin').c[n];this.st.snch.push({id:this.st.snch.length+1,s:'Done',sum:'Remove "'+n+'" snap'});io.out(n+' removed\n');return 0}
  case 'list':io.out('Name    Version   Rev    Tracking       Publisher   Notes\n');S.forEach(x=>io.out(x.n.padEnd(7)+' '+x.v.padEnd(9)+' '+String(x.rev).padEnd(6)+' latest/stable  '+((DATA.SNAPS[x.n]||{}).pub||'canonical✓').padEnd(11)+' '+(['core22','snapd'].includes(x.n)?(x.n==='snapd'?'snapd':'base'):'-')+'\n'));return 0;
  case 'changes':io.out('ID   Status  Spawn                Ready                Summary\n');this.st.snch.forEach(c=>io.out(String(c.id).padEnd(4)+' '+c.s.padEnd(7)+' today at 10:00 UTC   today at 10:00 UTC   '+c.sum+'\n'));if(!this.st.snch.length)io.out('');return 0;
  case 'connect':{const [sn,plug]=(n||'').split(':');if(!S.find(x=>x.n===sn)){io.err('error: snap "'+sn+'" not found\n');return 1}this.st.conn[n]=true;this.st.snch.push({id:this.st.snch.length+1,s:'Done',sum:'Connect '+sn+':'+plug+' to snapd:'+plug});return 0}
  case 'refresh':io.out('All snaps up to date.\n');return 0;
  case 'version':io.out('snap    2.66.1\nsnapd   2.66.1\nseries  16\nubuntu  24.04\nkernel  6.8.0-49-generic\n');return 0;
  case 'revert':io.out(n+' reverted to '+((DATA.SNAPS[n]||{}).v||'')+'\n');return 0;
  default:io.out('The snap command lets you install, configure, refresh and remove snaps.\nSnaps are packages that work across many different Linux distributions,\nenabling secure delivery and operation of the latest apps and utilities.\n\nUsage: snap <command> [<options>...]\n');return 0}});
/* ================= archieven ================= */
const TARM='\u0000TAR\n',GZM='\u001fGZ\n',ZIPM='PK\u0003ZIP\n';
function packTree(m,X,io,paths,cmd){const out=[];let st=0;for(const p of paths){const r=H.wk.call(m,p,X);if(r.e){io.err(cmd+': '+p+': Cannot stat: '+r.e+'\n');st=2;continue}
  const rel=p.replace(/^\/+/,'').replace(/\/$/,'');if(p.startsWith('/')&&!packTree.warned){io.err(cmd+": Removing leading `/' from member names\n");packTree.warned=true}
  const walk=(path,n)=>{if(n.t==='d'){out.push({p:path+'/',t:'d',m:n.m,u:n.u,g:n.g});if(!m.can(n,'r',X.cred)||!m.can(n,'x',X.cred)){io.err(cmd+': '+path+': Cannot open: Permission denied\n');st=2;return}Object.keys(n.c).sort().forEach(k=>walk(path+'/'+k,n.c[k]))}else if(n.t==='f'){if(!m.can(n,'r',X.cred)){io.err(cmd+': '+path+': Cannot open: Permission denied\n');st=2;return}out.push({p:path,t:'f',m:n.m,u:n.u,g:n.g,d:n.d})}};walk(rel,r.n)}
 packTree.warned=false;return {ents:out,st}}
function unpack(m,X,io,ents,dest,keepOwner,verbose){let st=0;for(const e of ents){const path=(dest.replace(/\/$/,'')||'.')+'/'+e.p.replace(/\/$/,'');const parts=m.abs(path,X).split('/').filter(Boolean);let par=m.fs;
  for(let i=0;i<parts.length-1;i++){let c=par.c[parts[i]];if(!c){if(!m.can(par,'w',X.cred)){io.err('tar: '+path+': Cannot open: Permission denied\n');st=2;par=null;break}c=m.mk(par,parts[i],'d',X)}par=c}if(!par)continue;
  const nm=parts[parts.length-1];if(!m.can(par,'w',X.cred)){io.err('tar: '+e.p+': Cannot open: Permission denied\n');st=2;continue}
  if(e.t==='d'){if(!par.c[nm])par.c[nm]={t:'d',m:e.m,u:keepOwner?e.u:X.cred.uid,g:keepOwner?e.g:X.cred.gid,mt:Date.now(),c:{}}}else par.c[nm]={t:'f',m:e.m,u:keepOwner?e.u:X.cred.uid,g:keepOwner?e.g:X.cred.gid,mt:Date.now(),d:e.d||''};if(verbose)io.out(e.p+'\n')}return st}
const readArchive=(d)=>{let gz=false;if(d.startsWith(GZM)){gz=true;d=d.slice(GZM.length)}if(d.startsWith(TARM))return {gz,ents:JSON.parse(d.slice(TARM.length))};return null};
def('tar',async function(argv,X,io){let raw=argv.slice(1);if(raw[0]&&!raw[0].startsWith('-')&&/^[cxtzvfC]+$/.test(raw[0]))raw[0]='-'+raw[0];
 const o={};const files=[];for(let i=0;i<raw.length;i++){const s=raw[i];if(s==='--delete'){o.del=true;continue}if(s.startsWith('--file=')){o.f=s.slice(7);continue}if(s==='--gzip'){o.z=true;continue}if(s.startsWith('--directory=')){o.C=s.slice(12);continue}
  if(/^-[a-zA-Z]+$/.test(s)){for(let j=1;j<s.length;j++){const c=s[j];if(c==='f'){o.f=s.slice(j+1)||raw[++i];break}if(c==='C'){o.C=s.slice(j+1)||raw[++i];break}o[c]=true}continue}files.push(s)}
 const mode=o.c?'c':o.x?'x':o.t?'t':o.del?'del':null;if(!mode){io.err("tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options\nTry 'tar --help' or 'tar --usage' for more information.\n");return 2}
 if(!o.f){io.err('tar: Refusing to read archive contents from terminal (missing -f option?)\n');return 2}
 if(mode==='c'){if(!files.length){io.err('tar: Cowardly refusing to create an empty archive\n');return 2}const r=packTree(this,X,io,files,'tar');if(o.v)r.ents.forEach(e=>io.out(e.p+'\n'));let data=TARM+JSON.stringify(r.ents);let size=r.ents.reduce((s,e)=>s+512+Math.ceil((e.d||'').length/512)*512,1024);if(o.z){data=GZM+data;size=Math.ceil(size*0.28)}
  const w=this.openW(o.f,X,false);if(w.err){io.err('tar: '+o.f+': Cannot open: '+w.err+'\ntar: Error is not recoverable: exiting now\n');return 2}w.write(data);const n=this.walk(o.f,X).n;n.sz=size;return r.st?2:0}
 const ar=this.readFile(o.f,X);if(ar.err){io.err('tar: '+o.f+': Cannot open: '+ar.err+'\ntar: Error is not recoverable: exiting now\n');return 2}const A=readArchive(ar.d);if(!A){io.err('tar: This does not look like a tar archive\ntar: Exiting with failure status due to previous errors\n');return 2}
 if(mode==='t'){A.ents.forEach(e=>io.out((o.v?(e.t==='d'?'d':'-')+'rw-r--r-- '+this.uname(e.u)+'/'+this.gname(e.g)+' '+String((e.d||'').length).padStart(6)+' 2025-12-01 10:00 ':'')+e.p+'\n'));return 0}
 if(mode==='del'){if(A.gz){io.err('tar: Cannot update compressed archives\ntar: Error is not recoverable: exiting now\n');return 2}const keep=A.ents.filter(e=>!files.some(f=>e.p===f||e.p===f+'/'||e.p.startsWith(f.replace(/\/$/,'')+'/')));if(keep.length===A.ents.length){files.forEach(f=>io.err('tar: '+f+': Not found in archive\n'));return 2}ar.n.d=TARM+JSON.stringify(keep);return 0}
 if(mode==='x'){const sel=files.length?A.ents.filter(e=>files.some(f=>e.p===f||e.p.startsWith(f.replace(/\/$/,'')+'/'))):A.ents;return unpack(this,X,io,sel,o.C||'.',root(X),o.v)}
 return 0});
def(['gzip','gunzip'],async function(argv,X,io){const un=argv[0]==='gunzip'||argv.includes('-d');const keep=argv.includes('-k');const files=argv.slice(1).filter(x=>!x.startsWith('-'));let st=0;
 for(const f of files){const r=H.wk.call(this,f,X);if(r.e){io.err(argv[0]+': '+f+': '+r.e+'\n');st=1;continue}const n=r.n;if(n.t==='d'){io.err(argv[0]+': '+f+' is a directory -- ignored\n');st=2;continue}if(!this.can(n,'r',X.cred)){io.err(argv[0]+': '+f+': Permission denied\n');st=1;continue}
  if(!this.can(r.par,'w',X.cred)){io.err(argv[0]+': '+f+(un?'':'.gz')+': Permission denied\n');st=1;continue}
  if(un){if(!f.endsWith('.gz')){io.err('gzip: '+f+': unknown suffix -- ignored\n');st=2;continue}if(!(n.d||'').startsWith(GZM)){io.err('gzip: '+f+': not in gzip format\n');st=1;continue}const nn=JSON.parse(JSON.stringify(n));nn.d=n.d.slice(GZM.length);delete nn.sz;if(nn.d.startsWith(TARM))nn.sz=Math.ceil((n.sz||1000)/0.28);r.par.c[r.name.replace(/\.gz$/,'')]=nn;if(!keep)delete r.par.c[r.name]}
  else{if(f.endsWith('.gz')){io.err('gzip: '+f+' already has .gz suffix -- unchanged\n');st=2;continue}const nn=JSON.parse(JSON.stringify(n));nn.d=GZM+(n.d||'');nn.sz=Math.max(20,Math.ceil(H.size(n)*0.28));r.par.c[r.name+'.gz']=nn;if(!keep)delete r.par.c[r.name]}}
 return st});
def('zip',async function(argv,X,io){const raw=argv.slice(1);const rec=raw.some(x=>/^-[a-z]*r/.test(x));const del=raw.includes('-d');const a=raw.filter(x=>!x.startsWith('-'));const zf=a[0];if(!zf){io.out('Copyright (c) 1990-2008 Info-ZIP - Type \'zip "-L"\' for software license.\nZip 3.0 (July 5th 2008). Usage:\nzip [-options] [-b path] [-t mmddyyyy] [-n suffixes] [zipfile list] [-xi list]\n  The default action is to add or replace zipfile entries from list, which\n  can include the special name - to compress standard input.\n  -f   freshen: only changed files  -u   update: only changed or new files\n  -d   delete entries in zipfile    -m   move into zipfile (delete OS files)\n  -r   recurse into directories     -j   junk (don\'t record) directory names\n');return 0}
 const name=zf.endsWith('.zip')?zf:zf+'.zip';let ents=[];const ex=this.readFile(name,X);if(!ex.err&&ex.d.startsWith(ZIPM))ents=JSON.parse(ex.d.slice(ZIPM.length));
 if(del){const pats=a.slice(1);const before=ents.length;ents=ents.filter(e=>{const hit=pats.some(p=>{const re=new RegExp('^'+this.globRe([...p].map(c=>({c,q:0})))+'$');return re.test(e.p)});if(hit)io.out('deleting: '+e.p+'\n');return !hit});if(before===ents.length){io.err('\nzip warning: name not matched: '+pats[0]+'\n\nzip error: Nothing to do! ('+name+')\n');return 12}}
 else{const files=a.slice(1);if(!files.length){io.err('\nzip error: Nothing to do! ('+name+')\n');return 12}for(const f of files){const r=H.wk.call(this,f,X);if(r.e){io.err('\tzip warning: name not matched: '+f+'\n');continue}const rel=f.replace(/^\/+/,'').replace(/\/$/,'');
   const walk=(p,n)=>{if(n.t==='d'){ents.push({p:p+'/',t:'d'});io.out('  adding: '+p+'/ (stored 0%)\n');if(rec&&this.can(n,'r',X.cred))Object.keys(n.c).sort().forEach(k=>walk(p+'/'+k,n.c[k]))}else if(n.t==='f'){if(!this.can(n,'r',X.cred)){io.err('\tzip warning: could not open for reading: '+p+'\n');return}ents=ents.filter(e=>e.p!==p);ents.push({p,t:'f',d:n.d,m:n.m});io.out('  adding: '+p+' (deflated 52%)\n')}};walk(rel,r.n)}}
 const w=this.openW(name,X,false);if(w.err){io.err('zip I/O error: '+w.err+'\nzip error: Could not create output file ('+name+')\n');return 15}w.write(ZIPM+JSON.stringify(ents));this.walk(name,X).n.sz=Math.ceil(ents.reduce((s,e)=>s+(e.d||'').length,200)*0.5);return 0},{pkg:'zip'});
def('unzip',async function(argv,X,io){const raw=argv.slice(1);let dest='.';const di=raw.indexOf('-d');if(di>=0){dest=raw[di+1];raw.splice(di,2)}const list=raw.includes('-l');const a=raw.filter(x=>!x.startsWith('-'));const zf=a[0];
 if(!zf){io.out('UnZip 6.00 of 20 April 2009, by Debian. Original by Info-ZIP.\n\nUsage: unzip [-Z] [-opts[modifiers]] file[.zip] [list] [-x xlist] [-d exdir]\n');return 0}const r=this.readFile(zf,X);if(r.err||!r.d.startsWith(ZIPM)){io.err('unzip:  cannot find or open '+zf+', '+zf+'.zip or '+zf+'.ZIP.\n');return 9}
 const ents=JSON.parse(r.d.slice(ZIPM.length));io.out('Archive:  '+zf+'\n');
 if(list){io.out('  Length      Date    Time    Name\n---------  ---------- -----   ----\n');let tot=0;ents.forEach(e=>{const l=(e.d||'').length;tot+=l;io.out(String(l).padStart(9)+'  2025-12-01 10:00   '+e.p+'\n')});io.out('---------                     -------\n'+String(tot).padStart(9)+'                     '+ents.length+' files\n');return 0}
 if(dest!=='.'&&!this.exists(dest,X)){const pr=H.wk.call(this,dest,X,{parent:true});if(!pr.e&&pr.par)this.mk(pr.par,pr.name,'d',X)}
 ents.forEach(e=>io.out((e.t==='d'?'   creating: ':'  inflating: ')+(dest==='.'?'':dest.replace(/\/$/,'')+'/')+e.p+'\n'));return unpack(this,X,io,ents.map(e=>Object.assign({m:e.t==='d'?0o775:0o664},e)),dest,false,false)},{pkg:'unzip'});
/* ================= netwerk / downloads ================= */
def('wget',async function(argv,X,io){const raw=argv.slice(1);let out=null;const oi=raw.indexOf('-O');if(oi>=0){out=raw[oi+1];raw.splice(oi,2)}const ci=raw.indexOf('--cipher');if(ci>=0)raw.splice(ci,2);const url=raw.filter(x=>!x.startsWith('-'))[0];
 if(!url){io.err('wget: missing URL\nUsage: wget [OPTION]... [URL]...\n');return 1}const name=out||url.split('/').pop()||'index.html';let data=DATA.WEB[url];
 if(data==null){if(/\.png$/i.test(url))data='\u0089PNG\r\n';else if(/\.deb$/i.test(url))data='!<arch>\ndebian-binary\n';else if(/pxl|github|google|ubuntu/.test(url))data='<html><body>gedownload (offline voorbeeld)</body></html>\n';
  else{io.err('--'+new Date().toISOString().slice(0,19).replace('T',' ')+'--  '+url+'\nResolving '+url.replace(/^https?:\/\//,'').split('/')[0]+'... failed: Name or service not known.\nwget: unable to resolve host address\n');return 4}}
 const host=url.replace(/^https?:\/\//,'').split('/')[0];io.err('--'+new Date().toISOString().slice(0,19).replace('T',' ')+'--  '+url+'\nResolving '+host+' ('+host+')... 185.199.110.153\nConnecting to '+host+' ('+host+')|185.199.110.153|:443... connected.\nHTTP request sent, awaiting response... 200 OK\nLength: '+data.length+' ('+(data.length/1024).toFixed(1)+'K)\nSaving to: ‘'+name+'’\n\n'+name+'          100%[===================>]   '+(data.length/1024).toFixed(2)+'K  --.-KB/s    in 0s\n\n‘'+name+'’ saved ['+data.length+'/'+data.length+']\n\n');
 const w=this.openW(name,X,false);if(w.err){io.err(name+': '+w.err+'\n');return 3}w.write(data);if(/\.png$/i.test(url))this.walk(name,X).n.sz=48211;return 0});
def(['curl'],async function(argv,X,io){const url=argv.slice(1).filter(x=>!x.startsWith('-'))[0];const d=DATA.WEB[url];if(d==null){io.err('curl: (6) Could not resolve host: '+(url||'')+'\n');return 6}io.out(d);return 0});
def(['ssh','scp'],async function(argv,X,io){this.term().note(argv[0]+': in deze oefenomgeving ben je al met de server verbonden (je zit nu op '+DATA.HOST+'). Op je eigen laptop typ je bv. ssh student@<ip-adres>.');return 0});
def(['ip','ifconfig'],async function(argv,X,io){io.out('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n    inet 127.0.0.1/8 scope host lo\n2: ens33: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000\n    link/ether 00:0c:29:4b:7e:1a brd ff:ff:ff:ff:ff:ff\n    inet 192.168.109.128/24 metric 100 brd 192.168.109.255 scope global dynamic ens33\n');return 0});
/* ================= systeeminfo ================= */
const tzName=m=>m.st.tz||'Etc/UTC';
function dateParts(ms,tz){const d=new Date(ms);let p;try{p=new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'long',year:'numeric',month:'long',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZoneName:'short'}).formatToParts(d)}catch(e){p=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',year:'numeric',month:'long',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZoneName:'short'}).formatToParts(d)}const o={};p.forEach(x=>o[x.type]=x.value);if(o.hour==='24')o.hour='00';o.tzs=tz==='Etc/UTC'?'UTC':tz==='Europe/Brussels'?(/GMT\+2/.test(o.timeZoneName)?'CEST':'CET'):o.timeZoneName;return o}
LX.fmtDate=function(fmt,ms,tz){const o=dateParts(ms,tz);const mi=['January','February','March','April','May','June','July','August','September','October','November','December'].indexOf(o.month)+1;
 return fmt.replace(/%([a-zA-Z%])/g,(m,k)=>({a:o.weekday.slice(0,3),A:o.weekday,b:o.month.slice(0,3),B:o.month,d:o.day,e:String(+o.day).padStart(2,' '),Y:o.year,y:o.year.slice(2),m:String(mi).padStart(2,'0'),H:o.hour,M:o.minute,S:o.second,F:o.year+'-'+String(mi).padStart(2,'0')+'-'+o.day,T:o.hour+':'+o.minute+':'+o.second,Z:o.tzs,s:String(Math.floor(ms/1000)),D:String(mi).padStart(2,'0')+'/'+o.day+'/'+o.year.slice(2),R:o.hour+':'+o.minute,'%':'%',u:String(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].indexOf(o.weekday)+1),j:'001',p:+o.hour<12?'AM':'PM'})[k]??m)};
def('date',async function(argv,X,io){const f=argv.slice(1).find(x=>x.startsWith('+'));io.out(LX.fmtDate(f?f.slice(1):'%a %b %e %H:%M:%S %Z %Y',Date.now(),tzName(this))+'\n');return 0});
def('timedatectl',async function(argv,X,io){if(argv[1]==='set-timezone'){if(!root(X)){io.err('Failed to set time zone: Access denied\n');return 1}this.st.tz=argv[2];return 0}if(argv[1]==='list-timezones'){io.out('Europe/Amsterdam\nEurope/Brussels\nEurope/London\nEurope/Paris\nUTC\n');return 0}
 const t=tzName(this);io.out('               Local time: '+LX.fmtDate('%a %Y-%m-%d %H:%M:%S %Z',Date.now(),t)+'\n           Universal time: '+LX.fmtDate('%a %Y-%m-%d %H:%M:%S UTC',Date.now(),'Etc/UTC')+'\n                 RTC time: '+LX.fmtDate('%a %Y-%m-%d %H:%M:%S',Date.now(),'Etc/UTC')+'\n                Time zone: '+t+' ('+(t==='Etc/UTC'?'UTC, +0000':'CET, +0100')+')\nSystem clock synchronized: yes\n              NTP service: active\n          RTC in local TZ: no\n');return 0});
def('locale',async function(argv,X,io){if(argv[1]==='-a'){io.out('C\nC.utf8\nen_US.utf8\nnl_BE.utf8\nPOSIX\n');return 0}io.out('LANG=en_US.UTF-8\nLC_TIME="en_US.UTF-8"\nLC_ALL=\n');return 0});
def('hostname',async function(argv,X,io){if(argv[1]==='-I'){io.out('192.168.109.128\n');return 0}io.out(this.rd('/etc/hostname'));return 0});
def('uname',async function(argv,X,io){const a=argv.slice(1).join('');if(a.includes('a')){io.out('Linux '+DATA.HOST+' 6.8.0-49-generic #49-Ubuntu SMP PREEMPT_DYNAMIC Mon Nov  4 02:06:24 UTC 2024 x86_64 x86_64 x86_64 GNU/Linux\n');return 0}io.out(a.includes('r')?'6.8.0-49-generic\n':a.includes('n')?DATA.HOST+'\n':'Linux\n');return 0});
def('uptime',async function(argv,X,io){const m=Math.max(1,Math.floor((Date.now()-this.st.boot)/60000));io.out(' '+LX.fmtDate('%H:%M:%S',Date.now(),tzName(this))+' up '+(m<60?m+' min':Math.floor(m/60)+':'+String(m%60).padStart(2,'0'))+',  2 users,  load average: 0.04, 0.03, 0.00\n');return 0});
def(['w','who','users'],async function(argv,X,io){const u=this.sess.map(s=>s.cred.user);const t=LX.fmtDate('%H:%M',Date.now(),tzName(this));
 if(argv[0]==='users'){io.out(['student','student'].join(' ')+'\n');return 0}
 if(argv[0]==='who'){io.out('student  tty1         '+LX.fmtDate('%Y-%m-%d',Date.now(),tzName(this))+' 08:12\nstudent  pts/0        '+LX.fmtDate('%Y-%m-%d',Date.now(),tzName(this))+' '+t+' (192.168.109.1)\n');return 0}
 await LX.CMD.uptime.call(this,['uptime'],X,io);io.out('USER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU  WHAT\nstudent  tty1     -                08:12    2:13   0.11s  0.05s -bash\nstudent  pts/0    192.168.109.1    '+t+'    0.00s  0.04s  0.00s w\n');return 0});
def('tty',async function(argv,X,io){io.out('/dev/'+(X.tty||'pts/0')+'\n');return 0});
def('free',async function(argv,X,io){const h=argv.some(a=>/h|--human/.test(a)),g=argv.some(a=>a==='--giga'||a==='-g');const row=(n,a)=>n.padEnd(8)+a.map(v=>v.padStart(11)).join(' ');const v=h?['3.8Gi','315Mi','2.9Gi','1.0Mi','575Mi','3.3Gi']:g?['4','0','3','0','0','3']:['4005568','322560','3054120','1024','588800','3412852'];
 io.out('               total        used        free      shared  buff/cache   available\n'+row('Mem:',v)+'\n'+row('Swap:',h?['0B','0B','0B']:['0','0','0'])+'\n');return 0});
def('df',async function(argv,X,io){const h=argv.some(a=>a.includes('h'));io.out('Filesystem                         '+(h?'Size  Used Avail':'1K-blocks    Used Available')+' Use% Mounted on\ntmpfs                              '+(h?'392M  1.1M  391M':'  401000    1100    399900')+'   1% /run\n/dev/mapper/ubuntu--vg-ubuntu--lv  '+(h?' 19G  6.1G   12G':'19475088 6352340  12112680')+'  35% /\ntmpfs                              '+(h?'2.0G     0  2.0G':' 2002784       0   2002784')+'   0% /dev/shm\n/dev/sda2                          '+(h?'2.0G  183M  1.7G':' 1992552  187040   1684272')+'  10% /boot\n');return 0});
def(['env','printenv'],async function(argv,X,io){if(argv[1]&&argv[0]==='printenv'){const v=X.vars[argv[1]];if(v==null)return 1;io.out(v+'\n');return 0}Object.keys(X.exp).sort().forEach(k=>{if(X.vars[k]!=null)io.out(k+'='+X.vars[k]+'\n')});io.out('UID='+X.cred.uid+'\n');return 0});
def('which',async function(argv,X,io){let st=0;argv.slice(1).filter(x=>!x.startsWith('-')).forEach(n=>{const p=this.which(n,X);if(p)io.out(p.replace(/^\/bin\//,'/usr/bin/')+'\n');else st=1});return st});
def('sleep',async function(argv,X,io){const s=parseFloat(argv[1]||'0');await new Promise(r=>setTimeout(r,Math.min(s,3)*1000));return 0});
def('ps',async function(argv,X,io){io.out('    PID TTY          TIME CMD\n   1201 pts/0    00:00:00 bash\n   1342 pts/0    00:00:00 ps\n');return 0});
def(['kill','killall','pkill'],async function(argv,X,io){return 0});
def('clear',async function(argv,X,io){this.term().clear();return 0});
def(['reboot','shutdown','poweroff','halt'],async function(argv,X,io){const a=argv.slice(1);const reboot=argv[0]==='reboot'||a.some(x=>/^-[a-z]*r|--reboot/.test(x));
 if(argv[0]==='shutdown'&&a.includes('-c')){io.out('');return 0}
 if(!root(X)){io.err(argv[0]==='shutdown'?'Call to PowerOff failed: Interactive authentication required.\nFailed to set wall message, ignoring: Interactive authentication required.\n':'Call to '+(reboot?'Reboot':'PowerOff')+' failed: Interactive authentication required.\n');return 1}
 if(argv[0]==='shutdown'&&a.length&&!a.some(x=>/^(now|\+0|-[rhPH]+|--reboot|--poweroff)$/.test(x))&&!a.includes('now')){io.out('Shutdown scheduled for '+LX.fmtDate('%a %Y-%m-%d %H:%M:%S %Z',Date.now()+60000,tzName(this))+', use \'shutdown -c\' to cancel.\n');return 0}
 await this.boot(reboot);throw new Err('REBOOT','')});
/* herstarten: /tmp leeg, @reboot-cronjobs, opnieuw inloggen */
LX.Machine.prototype.boot=async function(reboot){const io=this.term();io.write((reboot?'\nBroadcast message from root@'+DATA.HOST+' (pts/0):\n\nThe system will reboot now!\n\nConnection to '+DATA.HOST+' closed by remote host.\n':'\nConnection to '+DATA.HOST+' closed by remote host.\n\n(De VM is uitgeschakeld. In deze oefenomgeving starten we hem meteen opnieuw op, zoals je in VMware Workstation zou doen.)\n')+'\n','dim');
 this.st.boot=Date.now();this.node('/tmp').c={};
 const tabs=this.node('/var/spool/cron/crontabs');this.sess=[];
 if(tabs)for(const u of Object.keys(tabs.c)){const lines=H.lines(tabs.c[u].d).filter(l=>/^\s*@reboot\s+/.test(l));if(!lines.length||!this.user(u))continue;const X=this.login(u,false);X.cwd=this.user(u).home;for(const l of lines){const cmd=l.replace(/^\s*@reboot\s+/,'').replace(/\\%/g,'%');try{await this.execList(this.parse(cmd,X),X,{out(){},err(){},tty:false,stdin:null})}catch(e){}}this.sess=[]}
 io.write('Ubuntu 24.04.1 LTS '+DATA.HOST+' tty1\n\n'+DATA.HOST+' login: student\nPassword:\nWelcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-49-generic x86_64)\n\n','dim');this.login('student',true)};
/* ================= plannen: at en cron ================= */
function parseAt(spec){const n=new Date();let m;spec=spec.trim().toLowerCase();
 if((m=/^now\s*\+\s*(\d+)\s*(minute|minutes|min|hour|hours|day|days)$/.exec(spec)))return Date.now()+(+m[1])*({minute:60000,minutes:60000,min:60000,hour:3600000,hours:3600000,day:86400000,days:86400000})[m[2]];
 if(spec==='now')return Date.now();
 if((m=/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?(?:\s+(tomorrow))?$/.exec(spec))){let h=+m[1];if(m[3]==='pm'&&h<12)h+=12;if(m[3]==='am'&&h===12)h=0;const d=new Date(n);d.setHours(h,+m[2],0,0);if(d<=n||m[4])d.setDate(d.getDate()+1);return d.getTime()}
 if((m=/^(noon|midnight|teatime)(\s+tomorrow)?$/.exec(spec))){const d=new Date(n);d.setHours(m[1]==='noon'?12:m[1]==='teatime'?16:0,0,0,0);if(d<=n||m[2])d.setDate(d.getDate()+1);return d.getTime()}
 return null}
def('at',async function(argv,X,io){const a=argv.slice(1);
 if(a[0]==='-l'){return LX.CMD.atq.call(this,['atq'],X,io)}if(a[0]==='-d'||a[0]==='-r'){return LX.CMD.atrm.call(this,['atrm'].concat(a.slice(1)),X,io)}
 if(a[0]==='-c'){const j=this.st.at.find(x=>x.id===+a[1]);if(!j){io.err('Cannot find jobid '+a[1]+'\n');return 1}io.out('#!/bin/sh\n# atrun uid='+this.user(j.user).uid+' gid='+this.user(j.user).gid+'\n# mail '+j.user+' 0\numask 2\nHOME='+this.user(j.user).home+'; export HOME\nUSER='+j.user+'; export USER\ncd '+j.cwd+' || {\n\t echo \'Execution directory inaccessible\' >&2\n\t exit 1\n}\n'+j.cmd+'\n');return 0}
 const t=parseAt(a.join(' '));if(t==null){io.err('syntax error. Last token seen: '+(a[a.length-1]||'')+'\nGarbled time\n');return 1}
 const cmd=(io.stdin!=null?io.stdin:await this.term().readAll()).trim();if(!cmd){io.err('at: no commands specified\n');return 1}
 const id=++this.st.atn;this.st.at.push({id,t,cmd,user:X.cred.user,cwd:X.cwd});io.err('warning: commands will be executed using /bin/sh\njob '+id+' at '+LX.fmtDate('%a %b %e %H:%M:%S %Y',t,tzName(this))+'\n');return 0},{pkg:'at'});
def('atq',async function(argv,X,io){this.st.at.filter(j=>X.cred.uid===0||j.user===X.cred.user).forEach(j=>io.out(j.id+'\t'+LX.fmtDate('%a %b %e %H:%M:%S %Y',j.t,tzName(this))+' a '+j.user+'\n'));return 0});
def('atrm',async function(argv,X,io){let st=0;argv.slice(1).forEach(id=>{const before=this.st.at.length;this.st.at=this.st.at.filter(j=>j.id!==+id);if(this.st.at.length===before){io.err('Cannot find jobid '+id+'\n');st=1}});return st});
const CRONTPL=`# Edit this file to introduce tasks to be run by cron.
#
# Each task to run has to be defined through a single line
# indicating with different fields when the task will be run
# and what command to run for the task
#
# To define the time you can provide concrete values for
# minute (m), hour (h), day of month (dom), month (mon),
# and day of week (dow) or use '*' in these fields (for 'any').
#
# Notice that tasks will be started based on the cron's system
# daemon's notion of time and timezones.
#
# For example, you can run a backup of all your user accounts
# at 5 a.m every week with:
# 0 5 * * 1 tar -zcf /var/backups/home.tgz /home/
#
# For more information see the manual pages of crontab(5) and cron(8)
#
# m h  dom mon dow   command
`;
def('crontab',async function(argv,X,io){const a=argv.slice(1);let user=X.cred.user;const ui=a.indexOf('-u');if(ui>=0){if(!root(X)){io.err('must be privileged to use -u\n');return 1}user=a[ui+1]}
 const dir=this.node('/var/spool/cron/crontabs');const f=dir.c[user];
 if(a.includes('-l')){if(!f){io.err('no crontab for '+user+'\n');return 1}io.out(f.d);return 0}
 if(a.includes('-r')){if(!f){io.err('no crontab for '+user+'\n');return 1}delete dir.c[user];return 0}
 if(a.includes('-e')){let text=f?f.d:null;if(!f){io.out('no crontab for '+user+' - using an empty one\n');if(!this.st.editorChosen){io.out("\nSelect an editor.  To change later, run 'select-editor'.\n  1. /bin/nano        <---- easiest\n  2. /usr/bin/vim.basic\n  3. /usr/bin/vim.tiny\n  4. /bin/ed\n\n");await this.term().ask('Choose 1-4 [1]: ');this.st.editorChosen=true}text=CRONTPL}
  const res=await this.term().edit({path:'/tmp/crontab.Xd2kq1/crontab',abs:'/tmp/crontab.Xd2kq1/crontab',text,cron:true});if(res==null||res.text===text){io.out('No modification made\n');return 0}
  /* syntax controleren */
  const bad=H.lines(res.text).find(l=>l.trim()&&!l.trim().startsWith('#')&&!/^\s*([A-Za-z_]+=|@(reboot|hourly|daily|weekly|monthly|yearly|annually)\s+\S|(\S+\s+){5}\S)/.test(l));
  if(bad){io.err('"/tmp/crontab.Xd2kq1/crontab":'+(H.lines(res.text).indexOf(bad)+1)+': bad minute\nerrors in crontab file, can\'t install.\n');return 1}
  const u=this.user(user);dir.c[user]={t:'f',m:0o600,u:u.uid,g:u.gid,mt:Date.now(),d:res.text};io.out('crontab: installing new crontab\n');return 0}
 if(a[0]==='-'){const d=io.stdin!=null?io.stdin:await this.term().readAll();const u=this.user(user);dir.c[user]={t:'f',m:0o600,u:u.uid,g:u.gid,mt:Date.now(),d:d};return 0}
 if(a[0]&&!a[0].startsWith('-')){const r=this.readFile(a[0],X);if(r.err){io.err(a[0]+': '+r.err+'\n');return 1}const u=this.user(user);dir.c[user]={t:'f',m:0o600,u:u.uid,g:u.gid,mt:Date.now(),d:r.d};return 0}
 io.err('crontab: usage error: file name or - (for stdin) must be specified\nUsage:\n crontab [options] file\n crontab [options]\n crontab -n [hostname]\n');return 1});
def('systemctl',async function(argv,X,io){const sub=argv[1],svc=(argv[2]||'').replace(/\.service$/,'');if(sub==='status'){io.out('● '+svc+'.service - '+({atd:'Deferred execution scheduler',cron:'Regular background program processing daemon',ssh:'OpenBSD Secure Shell server',nginx:'A high performance web server and a reverse proxy server'}[svc]||svc)+'\n     Loaded: loaded (/usr/lib/systemd/system/'+svc+'.service; enabled; preset: enabled)\n     Active: active (running) since '+LX.fmtDate('%a %Y-%m-%d %H:%M:%S %Z',this.st.boot,tzName(this))+'\n');return 0}
 if(!root(X)){io.err('Failed to '+sub+' '+svc+'.service: Interactive authentication required.\n');return 1}return 0});
/* ================= plezier ================= */
def('sl',async function(argv,X,io){io.out(String.raw`
                        (@@) (  ) (@)  ( )  @@    ()    @     O     @
                   (   )
               (@@@@)
            (    )
          (@@@)
        ====        ________                ___________
    _D _|  |_______/        \__I_I_____===__|_________|
     |(_)---  |   H\________/ |   |        =|___ ___|
     /     |  |   H  |  |     |   |         ||_| |_||
    |      |  |   H  |__--------------------| [___] |
    | ________|___H__/__|_____/[][]~\_______|       |
    |/ |   |-----------I_____I [][] []  D   |=======|__
  __/ =| o |=-~~\  /~~\  /~~\  /~~\ ____Y___________|__
   |/-=|___|=    ||    ||    ||    |_____/~\___/
    \_/      \O=====O=====O=====O_/      \_/
`+'\n');this.term().note('sl ("steam locomotive") rijdt in een echte terminal over je scherm, als straf voor een tikfout in ls.');return 0},{pkg:'sl'});
def('cmatrix',async function(argv,X,io){let s='';const ch='ｱｲｳｴｵｶｷｸｹｺ01234567890abcdef';for(let r=0;r<8;r++){let l='';for(let c=0;c<60;c++)l+=Math.random()<0.35?ch[Math.floor(Math.random()*ch.length)]:' ';s+=l+'\n'}io.out(s);this.term().note('cmatrix laat in een echte terminal groene tekens naar beneden regenen. Stoppen met q of Ctrl+C.');return 0},{pkg:'cmatrix'});
def(['btop','htop','bashtop'],async function(argv,X,io){const disk=argv[0]!=='bashtop'||this.st.conn['bashtop:mount-observe'];io.out('┌ cpu ───────────────────────────────┐┌ mem ──────────────────────┐\n│ CPU  ▂▃▂▁▁▂▅▃▂▁   4%               ││ Total: 3.82 GiB           │\n│ C0 ▁▁▂▁ 3%   C1 ▁▂▁▁ 5%            ││ Used:  315 MiB  ▂▂▂▂      │\n└────────────────────────────────────┘└───────────────────────────┘\n┌ disks ─────────────────────────────┐┌ proc ─────────────────────┐\n'+(disk?'│ root  19.0 GiB  used 33%  ▃▃▃      │':'│ (no disks: mount-observe not connected) │')+'│ 1201 bash        0.0%     │\n└────────────────────────────────────┘└───────────────────────────┘\n');this.term().note(argv[0]+' toont in een echte terminal een live overzicht van CPU, geheugen, schijven en processen. Afsluiten met q.');return 0});
def('lolcat',async function(argv,X,io){const ins=await H.input.call(this,argv.slice(1).filter(x=>!x.startsWith('-')),X,io,'lolcat');let st=0;for(const f of ins){if(!f){st=1;continue}io.out(f.d,'rainbow')}return st},{pkg:'lolcat'});
def(['neofetch','fastfetch'],async function(argv,X,io){io.out(String.raw`            .-/+oossssoo+/-.               student@linux-ess
        ':+ssssssssssssssssss+:'           -----------------
      -+ssssssssssssssssssyyssss+-         OS: Ubuntu 24.04.1 LTS x86_64
    .ossssssssssssssssssdMMMNysssso.       Host: VMware Virtual Platform
   /ssssssssssshdmmNNmmyNMMMMhssssss/      Kernel: 6.8.0-49-generic
  +ssssssssshmydMMMMMMMNddddyssssssss+     Uptime: 42 mins
 /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/    Packages: 742 (dpkg), 4 (snap)
.ssssssssdMMMNhsssssssssshNMMMdssssssss.   Shell: bash 5.2.21
+sssshhhyNMMNyssssssssssssyNMMMysssssss+   CPU: Intel i7 (2) @ 2.592GHz
ossyNMMMNyMMhsssssssssssssshmmmhssssssso   Memory: 315MiB / 3912MiB
`+'\n');return 0});
def(['cacademo','cacafire','cacaview'],async function(argv,X,io){io.out('   (  )    (   )  )\n    ) (   )  (  (\n   ( )  (    ) )\n  _____________\n <_____________> ___\n |             |/ _ \\\n |   libcaca   | | | |\n |             |_| |_|\n')
;this.term().note(argv[0]+' toont in een echte terminal een animatie met tekstkarakters.');return 0},{pkg:'caca-utils'});
def(['asciiquarium','mapscii'],async function(argv,X,io){io.out(argv[0]==='mapscii'?'   .-~~-.        _.._\n  (  EU  )  .-~~    ~-.\n   `-..-\'  (   Asia     )\n             `-.____.-\'\n':' ~~~ ~~~~ ~~~ ~~~~ ~~~\n   ><(((\'>      <\')))><\n        ><>   ~\n');this.term().note(argv[0]+(argv[0]==='mapscii'?': navigeren met de pijltjes, in- en uitzoomen met a en z.':': een aquarium in je terminal. Afsluiten met q of Ctrl+C.'));return 0});
def('cowsay',async function(argv,X,io){const t=argv.slice(1).join(' ')||'moo';io.out(' '+'_'.repeat(t.length+2)+'\n< '+t+' >\n '+'-'.repeat(t.length+2)+'\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n');return 0},{pkg:'cowsay'});
def(['visudo'],async function(argv,X,io){if(!root(X)){io.err('visudo: /etc/sudoers: Permission denied\n');return 1}return LX.CMD.nano.call(this,['nano','/etc/sudoers'],X,io)});
def(['vimtutor'],async function(argv,X,io){this.term().note('vimtutor start een interactieve les over vim. In deze oefenomgeving is vim niet beschikbaar; probeer het op je eigen server.');return 0});
def(['bash','sh'],async function(argv,X,io){const a=argv.slice(1);if(!a.length){this.term().note('Een nieuwe bash-shell starten is hier niet nodig; je zit al in bash.');return 0}if(a[0]==='-c')return this.capture(a[1]||'',X).then(s=>{io.out(s);return X.status});
 const f=a[0];const r=this.readFile(f,X);if(r.err){io.err(argv[0]+': '+f+': '+r.err+'\n');return 127}return this.runScript(r.d,a,X,io)});
LX.SYS_LOADED=true;
if(typeof module!=='undefined')module.exports=LX;
})(typeof window!=='undefined'?window:globalThis);
