/* Gesimuleerde Ubuntu-server voor Linux Essentials: bestandssysteem, gebruikers, rechten, bash en ~100 commando's.
   Volledig offline. Geen schermcode: js/linux.js tekent de terminal. In Node testbaar (module.exports).
   De bestanden /etc/passwd, /etc/group en /etc/shadow zijn de bron van waarheid voor gebruikers en groepen. */
(function(G){
'use strict';
const HOST='linux-ess';
const now=()=>Date.now();
const D=0o40000; // map-bit enkel intern
/* ---------------- bestandssysteem ---------------- */
function dir(m,u,g,c){return {t:'d',m:m==null?0o755:m,u:u||0,g:g||0,mt:now(),c:c||{}}}
function file(d,m,u,g){return {t:'f',m:m==null?0o644:m,u:u||0,g:g||0,mt:now(),d:d||''}}
function dev(t,m,g){return {t,m:m||0o660,u:0,g:g||0,mt:now(),d:''}}
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------------- inhoud van een verse installatie ---------------- */
const BASHRC=`# ~/.bashrc: executed by bash(1) for non-login shells.
# see /usr/share/doc/bash/examples/startup-files (in the package bash-doc)
# for examples

# If not running interactively, don't do anything
case $- in
    *i*) ;;
      *) return;;
esac

# don't put duplicate lines or lines starting with space in the history.
HISTCONTROL=ignoreboth

# append to the history file, don't overwrite it
shopt -s histappend

# for setting history length see HISTSIZE and HISTFILESIZE in bash(1)
HISTSIZE=1000
HISTFILESIZE=2000

# enable color support of ls and also add handy aliases
alias ls='ls --color=auto'
alias grep='grep --color=auto'

# some more ls aliases
alias ll='ls -alF'
alias la='ls -A'
alias l='ls -CF'

# Alias definitions.
# You may want to put all your additions into a separate file like
# ~/.bash_aliases, instead of adding them here directly.
if [ -f ~/.bash_aliases ]; then
    . ~/.bash_aliases
fi
`;
const PROFILE=`# ~/.profile: executed by the command interpreter for login shells.
# This file is not read by bash(1), if ~/.bash_profile or ~/.bash_login
# exists.

# if running bash
if [ -n "$BASH_VERSION" ]; then
    # include .bashrc if it exists
    if [ -f "$HOME/.bashrc" ]; then
	. "$HOME/.bashrc"
    fi
fi

# set PATH so it includes user's private bin if it exists
if [ -d "$HOME/bin" ] ; then
    PATH="$HOME/bin:$PATH"
fi

# set PATH so it includes user's private bin if it exists
if [ -d "$HOME/.local/bin" ] ; then
    PATH="$HOME/.local/bin:$PATH"
fi
`;
const LOGOUT=`# ~/.bash_logout: executed by bash(1) when login shell exits.

# when leaving the console clear the screen to increase privacy

if [ "$SHLVL" = 1 ]; then
    [ -x /usr/bin/clear_console ] && /usr/bin/clear_console -q
fi
`;
const PASSWD=`root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
bin:x:2:2:bin:/bin:/usr/sbin/nologin
sys:x:3:3:sys:/dev:/usr/sbin/nologin
sync:x:4:65534:sync:/bin:/bin/sync
games:x:5:60:games:/usr/games:/usr/sbin/nologin
man:x:6:12:man:/var/cache/man:/usr/sbin/nologin
lp:x:7:7:lp:/var/spool/lpd:/usr/sbin/nologin
mail:x:8:8:mail:/var/mail:/usr/sbin/nologin
news:x:9:9:news:/var/spool/news:/usr/sbin/nologin
uucp:x:10:10:uucp:/var/spool/uucp:/usr/sbin/nologin
proxy:x:13:13:proxy:/bin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
backup:x:34:34:backup:/var/backups:/usr/sbin/nologin
list:x:38:38:Mailing List Manager:/var/list:/usr/sbin/nologin
irc:x:39:39:ircd:/run/ircd:/usr/sbin/nologin
_apt:x:42:65534::/nonexistent:/usr/sbin/nologin
nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin
systemd-network:x:998:998:systemd Network Management:/:/usr/sbin/nologin
systemd-timesync:x:996:996:systemd Time Synchronization:/:/usr/sbin/nologin
messagebus:x:101:102::/nonexistent:/usr/sbin/nologin
systemd-resolve:x:992:992:systemd Resolver:/:/usr/sbin/nologin
pollinate:x:102:1::/var/cache/pollinate:/bin/false
polkitd:x:991:991:User for polkitd:/:/usr/sbin/nologin
syslog:x:103:104::/nonexistent:/usr/sbin/nologin
uuidd:x:104:105::/run/uuidd:/usr/sbin/nologin
tcpdump:x:105:107::/nonexistent:/usr/sbin/nologin
tss:x:106:108:TPM software stack,,,:/var/lib/tpm:/bin/false
landscape:x:107:109::/var/lib/landscape:/usr/sbin/nologin
fwupd-refresh:x:989:989:Firmware update daemon:/var/lib/fwupd:/usr/sbin/nologin
usbmux:x:108:46:usbmux daemon,,,:/var/lib/usbmux:/usr/sbin/nologin
sshd:x:109:65534::/run/sshd:/usr/sbin/nologin
student:x:1000:1000:student:/home/student:/bin/bash
`;
const GROUP=`root:x:0:
daemon:x:1:
bin:x:2:
sys:x:3:
adm:x:4:syslog,student
tty:x:5:
disk:x:6:
lp:x:7:
mail:x:8:
news:x:9:
uucp:x:10:
man:x:12:
proxy:x:13:
kmem:x:15:
dialout:x:20:
fax:x:21:
voice:x:22:
cdrom:x:24:student
floppy:x:25:
tape:x:26:
sudo:x:27:student
audio:x:29:
dip:x:30:student
www-data:x:33:
backup:x:34:
operator:x:37:
list:x:38:
irc:x:39:
src:x:40:
shadow:x:42:
utmp:x:43:
video:x:44:
sasl:x:45:
plugdev:x:46:student
staff:x:50:
games:x:60:
users:x:100:
nogroup:x:65534:
systemd-journal:x:999:
systemd-network:x:998:
systemd-timesync:x:996:
messagebus:x:102:
systemd-resolve:x:992:
syslog:x:104:
uuidd:x:105:
tcpdump:x:107:
tss:x:108:
landscape:x:109:
lxd:x:110:student
student:x:1000:
`;
function shadowFrom(passwd){return passwd.trim().split('\n').map(l=>{const n=l.split(':')[0];return n+':'+(n==='student'?'$6$pxl$'+hash('pxl'):'*')+':20000:0:99999:7:::'}).join('\n')+'\n'}
function hash(p){let h=2166136261;for(const c of String(p))h=Math.imul(h^c.charCodeAt(0),16777619);let s='';for(let i=0;i<40;i++){h=Math.imul(h^i,2654435761)>>>0;s+='./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[h%64]}return s}
const AUTHLOG=`Jun 09 11:11:11 linux-ess: Server listening on 0.0.0.0 port 22.
Jun 09 11:11:11 linux-ess: Server listening on :: port 22.
Jun 09 12:32:24 linux-ess: Accepted publickey for: johndoe from 85.245.107.42 port 54259 ssh2: RSA SHA256:K18kPGZrTiz7g
Jun 10 21:38:01 linux-ess: Failed password for: student from 192.168.0.1 port 37362 ssh2
Jun 10 21:39:01 linux-ess: Failed password for: johndoe from 192.168.0.2 port 37849 ssh2
Jun 10 21:39:12 linux-ess: Accepted password for: student from 192.168.0.1 port 37388 ssh2
Jun 12 08:01:45 linux-ess: Accepted publickey for: johndoe from 85.245.107.42 port 50812 ssh2: RSA SHA256:K18kPGZrTiz7g
Jun 13 14:22:10 linux-ess: Failed password for: root from 45.12.66.201 port 40122 ssh2
Jun 13 14:22:13 linux-ess: Failed password for: root from 45.12.66.201 port 40130 ssh2
Jun 15 17:42:18 linux-ess: Failed password for: janedoe from 192.168.0.10 port 48239 ssh2
Jun 17 18:22:22 linux-ess: Accepted password for: janedoe from 192.168.0.10 port 43448 ssh2
Jun 20 09:12:55 linux-ess: Accepted password for: student from 192.168.0.1 port 51022 ssh2
Jun 22 21:11:11 linux-ess: Failed password for: doeg from 192.168.0.10 port 44293 ssh2
Jun 22 21:11:12 linux-ess: Failed password for: doeg from 192.168.0.10 port 34598 ssh2
Jun 22 21:11:12 linux-ess: Failed password for: doeg from 192.168.0.10 port 87568 ssh2
Jun 22 21:11:12 linux-ess: Failed password for: doeg from 192.168.0.10 port 45001 ssh2
Jun 22 21:11:12 linux-ess: Accepted password for: doeg from 192.168.0.10 port 44293 ssh2
`;
const REGEXLIST=`Charlotte
Lawrence
Max
Stan
Emma
Tim
Tom
Taylor
pl
pxl
pxxl
pxxxl
john.doe@pxl.b
john.doe@pxl.be
128
32
64
192.168.1.19
192.168.5.117
10.0.0.1
http://www.pxl.be
https://www.pxl.be
pxe
pxe boot
This is a test.
This has been tested
testing 1 2 3
`;
const SYSLOG=`Dec  1 09:00:01 linux-ess systemd[1]: Started cron.service - Regular background program processing daemon.
Dec  1 09:00:02 linux-ess systemd[1]: Started ssh.service - OpenBSD Secure Shell server.
Dec  1 09:17:01 linux-ess CRON[1123]: (root) CMD (cd / && run-parts --report /etc/cron.hourly)
`;
const DPKGLOG=`2024-10-06 13:17:28 startup archives unpack
2024-10-06 13:17:28 install unzip:amd64 <none> 6.0-28ubuntu4.1
2024-10-06 13:17:28 status half-installed unzip:amd64 6.0-28ubuntu4.1
2024-10-06 13:17:29 status installed unzip:amd64 6.0-28ubuntu4.1
`;
const SSHD=`# This is the sshd server system-wide configuration file.  See
# sshd_config(5) for more information.

Include /etc/ssh/sshd_config.d/*.conf

#Port 22
#AddressFamily any
#ListenAddress 0.0.0.0

#LoginGraceTime 2m
#PermitRootLogin prohibit-password
#StrictModes yes
#MaxAuthTries 6
#MaxSessions 10

#PubkeyAuthentication yes

# To disable tunneled clear text passwords, change to no here!
#PasswordAuthentication yes
#PermitEmptyPasswords no

KbdInteractiveAuthentication no
UsePAM yes
X11Forwarding yes
PrintMotd no
AcceptEnv LANG LC_*
Subsystem	sftp	/usr/lib/openssh/sftp-server
`;
const OSREL=`PRETTY_NAME="Ubuntu 24.04.1 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
VERSION="24.04.1 LTS (Noble Numbat)"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
SUPPORT_URL="https://help.ubuntu.com/"
BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"
PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"
UBUNTU_CODENAME=noble
LOGO=ubuntu-logo
`;
const MEMINFO=`MemTotal:        4005568 kB
MemFree:         3054120 kB
MemAvailable:    3412852 kB
Buffers:           42112 kB
Cached:           512044 kB
SwapCached:            0 kB
SwapTotal:             0 kB
SwapFree:              0 kB
`;
const CRONTAB=`# /etc/crontab: system-wide crontab
# Unlike any other crontab you don't have to run the \`crontab'
# command to install the new version when you edit this file
# and files in /etc/cron.d. These files also have username fields,
# that none of the other crontabs do.

SHELL=/bin/sh
# You can also override PATH, but by default, newer versions inherit it from the environment
#PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin

# Example of job definition:
# .---------------- minute (0 - 59)
# |  .------------- hour (0 - 23)
# |  |  .---------- day of month (1 - 31)
# |  |  |  .------- month (1 - 12) OR jan,feb,mar,apr ...
# |  |  |  |  .---- day of week (0 - 6) (Sunday=0 or 7) OR sun,mon,tue,wed,thu,fri,sat
# |  |  |  |  |
# *  *  *  *  * user-name command to be executed
17 *	* * *	root	cd / && run-parts --report /etc/cron.hourly
25 6	* * *	root	test -x /usr/sbin/anacron || { cd / && run-parts --report /etc/cron.daily; }
47 6	* * 7	root	test -x /usr/sbin/anacron || { cd / && run-parts --report /etc/cron.weekly; }
52 6	1 * *	root	test -x /usr/sbin/anacron || { cd / && run-parts --report /etc/cron.monthly; }
#
`;
const PATHDEF='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin';
const LOGINDEFS=`#
# /etc/login.defs - Configuration control definitions for the login package.
#
MAIL_DIR        /var/mail
PASS_MAX_DAYS	99999
PASS_MIN_DAYS	0
PASS_WARN_AGE	7
UID_MIN			 1000
UID_MAX			60000
GID_MIN			 1000
GID_MAX			60000
#
# Login configuration initializations:
#
ERASECHAR	0177
KILLCHAR	025
UMASK		022
HOME_MODE	0750
USERGROUPS_ENAB yes
ENCRYPT_METHOD SHA512
`;

function freshFS(){
 const S=1000,F=(d,m,u,g)=>file(d,m,u,g),Dr=(c,m,u,g)=>dir(m,u,g,c);
 const etcConf={};['adduser.conf','ca-certificates.conf','debconf.conf','deluser.conf','e2scrub.conf','fuse.conf','gai.conf','host.conf','ld.so.conf','libaudit.conf','logrotate.conf','mke2fs.conf','nsswitch.conf','overlayroot.conf','pam.conf','resolv.conf','rsyslog.conf','sudo.conf','sudo_logsrvd.conf','sysctl.conf','ucf.conf','usb_modeswitch.conf','xattr.conf'].forEach(n=>etcConf[n]=F('# '+n+'\n'));
 const dDirs={};['apparmor.d','binfmt.d','cron.d','depmod.d','init.d','ld.so.conf.d','logrotate.d','modprobe.d','modules-load.d','pam.d','profile.d','rc0.d','rc1.d','rc2.d','rc3.d','rc4.d','rc5.d','rc6.d','rcS.d','rsyslog.d','sudoers.d','sysctl.d','tmpfiles.d','update-motd.d','xdg'].forEach(n=>dDirs[n]=Dr({}));
 const comp={};['apt','bash-builtins','cp','git','ls','mkdir','resolvconf','ssh','systemctl','tar','useradd'].forEach(n=>comp[n]=F('# completion for '+n+'\n'));
 const binNames=['bash','cat','chgrp','chmod','chown','cp','date','dd','df','echo','false','grep','gunzip','gzip','hostname','kill','ln','ls','mkdir','mktemp','more','mv','nano','ps','pwd','rm','rmdir','sed','sh','sleep','su','tar','touch','true','uname'];
 const ubin=['apropos','apt','apt-get','at','atq','atrm','awk','basename','bc','clear','cmp','crontab','cut','diff','dirname','dpkg','du','env','file','find','free','getfacl','groups','head','history','id','less','locate','man','passwd','printf','setfacl','snap','sort','sudo','tac','tail','tee','test','tr','uniq','unzip','updatedb','uptime','w','wc','wget','whatis','whereis','which','who','whoami','xargs','timedatectl','locale','chpasswd'];
 const exe=n=>F('#!ELF binary '+n+'\n',0o755);
 const usrbin={};binNames.concat(ubin).forEach(n=>usrbin[n]=exe(n));usrbin.passwd.m=0o4755;usrbin.sudo.m=0o4755;
 const usbin={};['useradd','usermod','userdel','groupadd','groupmod','groupdel','deluser','adduser','reboot','shutdown','dpkg-reconfigure','chpasswd','visudo'].forEach(n=>usbin[n]=exe(n));
 const man1={};binNames.concat(ubin).forEach(n=>man1[n+'.1.gz']=F('',0o644));
 const man8={};['useradd','usermod','userdel','groupadd','groupmod','groupdel','reboot','shutdown','route','apt'].forEach(n=>man8[n+'.8.gz']=F(''));
 const root=Dr({
  bin:{t:'l',to:'usr/bin',m:0o777,u:0,g:0,mt:now()},
  sbin:{t:'l',to:'usr/sbin',m:0o777,u:0,g:0,mt:now()},
  lib:{t:'l',to:'usr/lib',m:0o777,u:0,g:0,mt:now()},
  lib64:{t:'l',to:'usr/lib64',m:0o777,u:0,g:0,mt:now()},
  boot:Dr({grub:Dr({'grub.cfg':F('# grub config\n',0o444)}),'vmlinuz':F('',0o600)}),
  dev:Dr({null:dev('c',0o666),zero:dev('c',0o666),random:dev('c',0o666),tty:dev('c',0o666,5),tty1:dev('c',0o620,5),tty2:dev('c',0o620,5),sda:dev('b',0o660,6),sda1:dev('b',0o660,6),sda2:dev('b',0o660,6),nvme0:dev('c',0o660),nvme0n1:dev('b',0o660,6),pts:Dr({'0':{t:'c',m:0o620,u:S,g:5,mt:now(),d:''},'1':{t:'c',m:0o620,u:S,g:5,mt:now(),d:''}})}),
  etc:Dr(Object.assign({
   passwd:F(PASSWD),group:F(GROUP),shadow:F(shadowFrom(PASSWD),0o640,0,42),gshadow:F('',0o640,0,42),
   hostname:F(HOST+'\n'),hosts:F('127.0.0.1 localhost\n127.0.1.1 '+HOST+'\n\n# The following lines are desirable for IPv6 capable hosts\n::1     ip6-localhost ip6-loopback\nfe00::0 ip6-localnet\nff00::0 ip6-mcastprefix\nff02::1 ip6-allnodes\nff02::2 ip6-allrouters\n'),
   'os-release':F(OSREL),'lsb-release':F('DISTRIB_ID=Ubuntu\nDISTRIB_RELEASE=24.04\nDISTRIB_CODENAME=noble\nDISTRIB_DESCRIPTION="Ubuntu 24.04.1 LTS"\n'),
   environment:F('PATH="'+PATHDEF+'"\n'),shells:F('# /etc/shells: valid login shells\n/bin/sh\n/usr/bin/sh\n/bin/bash\n/usr/bin/bash\n/bin/rbash\n/usr/bin/rbash\n/usr/bin/dash\n'),
   'login.defs':F(LOGINDEFS),crontab:F(CRONTAB),timezone:F('Etc/UTC\n'),'bash.bashrc':F('# System-wide .bashrc file for interactive bash(1) shells.\n'),profile:F('# /etc/profile: system-wide .profile file for the Bourne shell (sh(1))\n'),
   sudoers:F('# This file MUST be edited with the \'visudo\' command as root.\nDefaults\tenv_reset\nroot\tALL=(ALL:ALL) ALL\n%admin ALL=(ALL) ALL\n%sudo\tALL=(ALL:ALL) ALL\n@includedir /etc/sudoers.d\n',0o440),
   skel:Dr({'.bashrc':F(BASHRC),'.profile':F(PROFILE),'.bash_logout':F(LOGOUT)}),
   default:Dr({useradd:F('# Default values for useradd(8)\n# SHELL=/bin/sh\n# GROUP=100\n# HOME=/home\n# INACTIVE=-1\n# EXPIRE=\n# SKEL=/etc/skel\n# CREATE_MAIL_SPOOL=no\n')}),
   ssh:Dr({sshd_config:F(SSHD),'sshd_config.d':Dr({}),ssh_config:F('Host *\n    SendEnv LANG LC_*\n    HashKnownHosts yes\n')}),
   apt:Dr({'sources.list':F('# Ubuntu sources have moved to /etc/apt/sources.list.d/ubuntu.sources\n'),'sources.list.d':Dr({'ubuntu.sources':F('Types: deb\nURIs: http://be.archive.ubuntu.com/ubuntu/\nSuites: noble noble-updates noble-backports\nComponents: main restricted universe multiverse\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n\nTypes: deb\nURIs: http://security.ubuntu.com/ubuntu/\nSuites: noble-security\nComponents: main restricted universe multiverse\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n')})}),
   netplan:Dr({'50-cloud-init.yaml':F('network:\n    ethernets:\n        ens33:\n            dhcp4: true\n    version: 2\n',0o600)}),
   dhcp:Dr({'dhclient.conf':F('# Configuration file for /sbin/dhclient.\n'),'dhclient-enter-hooks.d':Dr({}),'dhclient-exit-hooks.d':Dr({}),debug:F('')}),
   ssl:Dr({certs:Dr({'ca-certificates.crt':F('-----BEGIN CERTIFICATE-----\n')}),'openssl.cnf':F('# OpenSSL configuration\n'),private:Dr({},0o700)}),
   'grub.d':Dr({'00_header':F('#! /bin/sh\n',0o755),'05_debian_theme':F('#! /bin/sh\n',0o755),'10_linux':F('#! /bin/sh\n',0o755),'10_linux_zfs':F('#! /bin/sh\n',0o755),'20_linux_xen':F('#! /bin/sh\n',0o755),'30_os-prober':F('#! /bin/sh\n',0o755),'30_uefi-firmware':F('#! /bin/sh\n',0o755),'35_fwupd':F('#! /bin/sh\n',0o755),'40_custom':F('#!/bin/sh\nexec tail -n +3 $0\n',0o755),'41_custom':F('#!/bin/sh\n',0o755),README:F('All executable files in this directory are processed in shell expansion order.\n')}),
   'cron.daily':Dr({apport:F('',0o755),'apt-compat':F('',0o755),dpkg:F('',0o755),logrotate:F('',0o755),'man-db':F('',0o755)}),'cron.weekly':Dr({'man-db':F('',0o755)}),'cron.monthly':Dr({}),'cron.hourly':Dr({}),
   'locale.conf':F('LANG=en_US.UTF-8\n'),
   ModemManager:Dr({'connection.d':Dr({}),'fcc-unlock.d':Dr({})})
  },etcConf,dDirs)),
  home:Dr({student:Dr({'.bashrc':F(BASHRC,0o644,S,S),'.profile':F(PROFILE,0o644,S,S),'.bash_logout':F(LOGOUT,0o644,S,S),'.bash_history':F('',0o600,S,S),'.ssh':Dr({authorized_keys:F('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPxl student@laptop\n',0o600,S,S)},0o700,S,S),'.cache':Dr({},0o700,S,S),'.local':Dr({share:Dr({},0o700,S,S)},0o755,S,S)},0o750,S,S)}),
  root:Dr({'.bashrc':F(BASHRC),'.profile':F('# ~/.profile: executed by Bourne-compatible login shells.\n'),'.ssh':Dr({},0o700),snap:Dr({})},0o700),
  tmp:Dr({},0o1777),
  var:Dr({log:Dr({'auth.log':F(AUTHLOG.replace(/: (Accepted|Failed|Server)/g,' sshd[1145]: $1'),0o640,104,4),syslog:F(SYSLOG,0o640,104,4),'dpkg.log':F(DPKGLOG),apt:Dr({})}),lib:Dr({apt:Dr({lists:Dr({auxfiles:Dr({}),lock:F('',0o640)})}),dpkg:Dr({info:Dr({'modemmanager.conffiles':F(''),'modemmanager.md5sums':F(''),'modemmanager.postinst':F('',0o755)})})}),cache:Dr({}),spool:Dr({cron:Dr({crontabs:Dr({},0o1730,0,0)})}),tmp:Dr({},0o1777),www:Dr({html:Dr({'index.html':F('<h1>It works!</h1>\n')})}),backups:Dr({})}),
  usr:Dr({bin:Dr(usrbin),sbin:Dr(usbin),lib:Dr({'sysctl.d':Dr({'99-protect-links.conf':F('fs.protected_regular = 2\n')})}),lib64:Dr({}),local:Dr({bin:Dr({}),sbin:Dr({}),share:Dr({})}),share:Dr({man:Dr({man1:Dr(man1),man5:Dr({'passwd.5.gz':F(''),'crontab.5.gz':F(''),'sudo.conf.5.gz':F('')}),man8:Dr(man8)}),'bash-completion':Dr({completions:Dr(comp)}),doc:Dr({}),keyrings:Dr({'ubuntu-archive-keyring.gpg':F('')})}),games:Dr({})}),
  proc:Dr({meminfo:F(MEMINFO,0o444),cpuinfo:F('processor\t: 0\nvendor_id\t: GenuineIntel\nmodel name\t: Intel(R) Core(TM) i7 CPU\ncpu cores\t: 2\n',0o444),version:F('Linux version 6.8.0-49-generic (buildd@lcy02-amd64) #49-Ubuntu SMP\n',0o444)},0o555),
  sys:Dr({kernel:Dr({debug:Dr({},0o700),tracing:Dr({},0o700)}),fs:Dr({cgroup:Dr({'system.slice':Dr({'ModemManager.service':Dr({})}),'sys-kernel-debug.mount':Dr({})})})},0o555),
  run:Dr({sshd:Dr({})}),srv:Dr({}),opt:Dr({}),mnt:Dr({}),media:Dr({}),snap:Dr({bin:Dr({})}),'lost+found':Dr({},0o700)
 });
 return root}

/* ---------------- databases (pakketten) ---------------- */
const PKGS={
 tree:{v:'2.1.1-2ubuntu3',d:'displays an indented directory tree, in color',bin:['tree'],pre:false},
 zip:{v:'3.0-13ubuntu0.1',d:'Archiver for .zip files',bin:['zip'],pre:false},
 unzip:{v:'6.0-28ubuntu4.1',d:'De-archiver for .zip files',bin:['unzip'],pre:true},
 rename:{v:'2.02-1',d:'Perl extension for renaming multiple files',bin:['rename'],pre:false},
 btop:{v:'1.3.0-1',d:'Modern and colorful command line resource monitor that shows usage and stats',bin:['btop'],pre:false},
 htop:{v:'3.3.0-4build1',d:'interactive processes viewer',bin:['htop'],pre:false},
 lolcat:{v:'100.0.1-3',d:'colorful `cat`',bin:['lolcat'],pre:false},
 neofetch:{v:'7.1.0-4',d:'Shows Linux System Information with Distribution Logo',bin:['neofetch'],pre:false},
 fastfetch:{v:'2.8.10-1',d:'Fast neofetch-like system information tool',bin:['fastfetch'],pre:false},
 cmatrix:{v:'2.0-6',d:'simulates the display from "The Matrix"',bin:['cmatrix'],pre:false},
 'caca-utils':{v:'0.99.beta20-4',d:'text mode graphics utilities',bin:['cacademo','cacafire','cacaview'],pre:false},
 sl:{v:'5.02-1',d:'Correct you if you type `sl\' by mistake',bin:['sl'],pre:false},
 cowsay:{v:'3.03+dfsg2-8',d:'configurable talking cow',bin:['cowsay'],pre:false},
 acl:{v:'2.3.2-1build1',d:'access control list - utilities',bin:['getfacl','setfacl'],pre:true},
 nginx:{v:'1.24.0-2ubuntu7',d:'small, powerful, scalable web/proxy server',bin:['nginx'],pre:false},
 at:{v:'3.2.5-2.1ubuntu3',d:'Delayed job execution and batch processing',bin:['at','atq','atrm'],pre:true},
 'plocate':{v:'1.1.19-2ubuntu2',d:'much faster locate',bin:['locate','updatedb'],pre:true},
 nano:{v:'7.2-2build1',d:'small, friendly text editor inspired by Pico',bin:['nano'],pre:true},
 'openssh-server':{v:'1:9.6p1-3ubuntu13',d:'secure shell (SSH) server, for secure access from remote machines',bin:['sshd'],pre:true},
 curl:{v:'8.5.0-2ubuntu10',d:'command line tool for transferring data with URL syntax',bin:['curl'],pre:true},
 wget:{v:'1.21.4-1ubuntu4',d:'retrieves files from the web',bin:['wget'],pre:true},
 'google-chrome-stable':{v:'131.0.6778.85-1',d:'The web browser from Google',bin:['google-chrome'],pre:false,deb:true}
};
const SNAPS={
 bashtop:{v:'0.9.25',pub:'kz6fittycent',d:'Linux resource monitor',plugs:['mount-observe']},
 btop:{v:'1.3.2',pub:'kz6fittycent',d:'Resource monitor that shows usage and stats',plugs:[]},
 mapscii:{v:'0.3.1',pub:'nhaines',d:'The whole world in your console.',plugs:[]},
 asciiquarium:{v:'1.1',pub:'popey',d:'Enjoy the mysteries of the sea from the safety of your own terminal!',plugs:[]},
 htop:{v:'3.3.0',pub:'maxiberta',d:'Interactive processes viewer',plugs:[]},
 lxd:{v:'5.21.2',pub:'canonical✓',d:'LXD - container and VM manager',plugs:[],pre:true},
 core22:{v:'20241001',pub:'canonical✓',d:'Runtime environment based on Ubuntu 22.04',plugs:[],pre:true},
 snapd:{v:'2.66.1',pub:'canonical✓',d:'Daemon and tooling that enable snap packages',plugs:[],pre:true}
};
const WEB={
 'https://vwgert.github.io/data/auth.log':AUTHLOG,
 'https://vwgert.github.io/data/regexlist.txt':REGEXLIST
};
/* korte beschrijvingen (whatis/apropos) */
const WHATIS={
 ls:[1,'list directory contents'],cd:[1,'change the working directory (shell builtin)'],pwd:[1,'print name of current/working directory'],mkdir:[1,'make directories'],rmdir:[1,'remove empty directories'],
 touch:[1,'change file timestamps'],cp:[1,'copy files and directories'],mv:[1,'move (rename) files'],rm:[1,'remove files or directories'],rename:[1,'renames multiple files'],tree:[1,'list contents of directories in a tree-like format'],
 cat:[1,'concatenate files and print on the standard output'],tac:[1,'concatenate and print files in reverse'],head:[1,'output the first part of files'],tail:[1,'output the last part of files'],less:[1,'opposite of more'],more:[1,'file perusal filter for crt viewing'],
 echo:[1,'display a line of text'],man:[1,'an interface to the system reference manuals'],whatis:[1,'display one-line manual page descriptions'],whereis:[1,'locate the binary, source, and manual page files for a command'],apropos:[1,'search the manual page names and descriptions'],
 history:[3,'GNU History Library'],sudo:[8,'execute a command as another user'],shutdown:[8,'Halt, power-off or reboot the machine'],reboot:[8,'Reboot the machine'],passwd:[1,'change user password'],clear:[1,'clear the terminal screen'],
 w:[1,'Show who is logged on and what they are doing.'],who:[1,'show who is logged on'],users:[1,'print the user names of users currently logged in to the current host'],free:[1,'Display amount of free and used memory in the system'],df:[1,'report file system space usage'],
 find:[1,'search for files in a directory hierarchy'],locate:[1,'find files by name, quickly'],updatedb:[8,'update a database for plocate'],file:[1,'determine file type'],grep:[1,'print lines that match patterns'],
 apt:[8,'command-line interface'],dpkg:[1,'package manager for Debian'],snap:[8,'Tool to interact with snaps'],zip:[1,'package and compress (archive) files'],unzip:[1,'list, test and extract compressed files in a ZIP archive'],tar:[1,'an archiving utility'],gzip:[1,'compress or expand files'],gunzip:[1,'compress or expand files'],
 nano:[1,'Nano\'s ANOther text editor, inspired by Pico'],alias:[1,'define or display aliases'],unalias:[1,'remove alias definitions'],cut:[1,'remove sections from each line of files'],sort:[1,'sort lines of text files'],uniq:[1,'report or omit repeated lines'],wc:[1,'print newline, word, and byte counts for each file'],tr:[1,'translate or delete characters'],sed:[1,'stream editor for filtering and transforming text'],tee:[1,'read from standard input and write to standard output and files'],wget:[1,'The non-interactive network downloader.'],
 useradd:[8,'create a new user or update default new user information'],usermod:[8,'modify a user account'],userdel:[8,'delete a user account and related files'],groupadd:[8,'create a new group'],groupmod:[8,'modify a group definition on the system'],groupdel:[8,'delete a group'],deluser:[8,'remove a user from the system'],
 id:[1,'print real and effective user and group IDs'],groups:[1,'print the groups a user is in'],su:[1,'run a command with substitute user and group ID'],whoami:[1,'print effective user name'],
 chmod:[1,'change file mode bits'],chown:[1,'change file owner and group'],chgrp:[1,'change group ownership'],umask:[2,'set file mode creation mask'],getfacl:[1,'get file access control lists'],setfacl:[1,'set file access control lists'],
 crontab:[1,'maintain crontab files for individual users'],at:[1,'queue, examine, or delete jobs for later execution'],date:[1,'print or set the system date and time'],which:[1,'locate a command'],env:[1,'run a program in a modified environment'],read:[2,'read from a file descriptor'],
 route:[8,'show / manipulate the IP routing table'],uptime:[1,'Tell how long the system has been running.'],hostname:[1,'show or set the system\'s host name'],uname:[1,'print system information'],last:[1,'show a listing of last logged in users'],lastb:[1,'show a listing of last logged in users'],
 'passwd ':[5,'the password file'],'sudo.conf':[5,'configuration for sudo front-end plugin'],'crontab ':[5,'tables for driving cron'],hier:[7,'description of the filesystem hierarchy'],bash:[1,'GNU Bourne-Again SHell'],
 sl:[6,'display animations aimed to correct users who accidentally enter sl instead of ls.'],lolcat:[6,'rainbow coloring for text'],tty:[1,'print the file name of the terminal connected to standard input'],xargs:[1,'build and execute command lines from standard input']
};

if(typeof module!=='undefined')module.exports={freshFS,PKGS,SNAPS,WEB,WHATIS,AUTHLOG,REGEXLIST,PATHDEF,HOST,hash,clone,dir,file};
G.DSE_LXDATA={freshFS,PKGS,SNAPS,WEB,WHATIS,AUTHLOG,REGEXLIST,PATHDEF,HOST,hash,clone,dir,file};
})(typeof window!=='undefined'?window:globalThis);
