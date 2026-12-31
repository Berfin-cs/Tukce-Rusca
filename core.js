/* ---------- core.js: veri yardımcıları, kayıt, ses, fonetik, SRS ---------- */
const AC='\u0301', $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const UNITS=JSON.parse($('#data').textContent);
const LV=['a0','a1','a2','b1'], LVN={a0:'Alfabe ve ilk sözler',a1:'Temel',a2:'Altı hal ve gündelik hayat',b1:'Görünüş, yan cümle, tartışma'};
const GN={m:'eril',f:'dişil',n:'nötr',p:'çoğul',v:'fiil',adj:'sıfat',x:''};
const UID={};UNITS.forEach((u,i)=>{u.i=i;u.lv=u.id.slice(0,2);u.no=+u.id.slice(3);UID[u.id]=u});
const LETTERS=UNITS.flatMap(u=>u.K.map(k=>({c:k[0],name:k[1],snd:k[2],syl:k[3],ex:k[4],kind:k[5],note:k[6],u:u.id})));
const WORDS=new Map();UNITS.forEach(u=>u.W=u.W.map(w=>{const k=w[0];if(!WORDS.has(k))WORDS.set(k,{ru:w[0],tr:w[1],g:w[2],u:u.id});return WORDS.get(k)}));
const CEFR=[['a0','A0'],['a1','A1'],['a2','A2'],['b1','B1']];

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain=s=>s.replace(/~[mfnp-]/g,'').replace(/[‹›]|\*\*/g,'').replace(/\{i:([^}]*)\}/g,'$1');
const bare=s=>plain(s).replaceAll(AC,'');
const norm=s=>bare(s).toLowerCase().replace(/ё/g,'е').replace(/[.,!?;:«»"“”()…—–]/g,' ').replace(/\s+/g,' ').trim();
const normTr=s=>s.replace(/\([^)]*\)/g,'').toLocaleLowerCase('tr').replace(/[.,!?;:«»"“”…—–]/g,' ').replace(/\s+/g,' ').trim();
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n), one=a=>a[Math.random()*a.length|0];

/* Rusça metni renklendirir ve dinlenebilir yapar */
const TK="[А-Яа-яЁё‹›\u0301]+(?:-[А-Яа-яЁё‹›\u0301]+)*(?:~[mfnp-])?", RUN=new RegExp(TK+"(?:[ ,]+"+TK+")*",'g'), TKR=new RegExp(TK,'g');
function colour(run){return run.replace(TKR,t=>{const m=t.match(/~([mfnp-])$/),w=(m?t.slice(0,-2):t).replace(/‹/g,'<b class="end">').replace(/›/g,'</b>');return m&&m[1]!='-'?`<span class="g-${m[1]}">${w}</span>`:w})}
function ru(s,say){ // tek parça Rusça
  const h=esc(s).replace(/\{i:([^}]*)\}/g,'<i class="cur">$1</i>').replace(RUN,colour).replace(/___/g,'<span class="gap"></span>');
  return say?`<span class="say" role="button" tabindex="0" data-say="${esc(sayT(s))}">${h}</span>`:h}
function mix(s){ // Türkçe metin içindeki Rusça parçalar
  return esc(s).replace(RUN,r=>`<span class="say" role="button" tabindex="0" data-say="${sayT(r)}">${colour(r)}</span>`).replace(/\{i:(.*?)\}/g,'<i class="cur">$1</i>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/___/g,'<span class="gap"></span>')}
const wordHTML=w=>'mfnp'.includes(w.g)?`<span class="g-${w.g}">${esc(w.ru)}</span>`:esc(w.ru);
const sayT=s=>bare(s).replace(/___/g,' ').trim();
const fillIn=(s,a)=>{let p=a.split(' … ');return p.length>1?p.reduce((x,y)=>x.replace('___',y),s):s.replace('___',a)};

/* ---------- Türkçe okunuş (аканье, иканье, ötümsüzleşme) ---------- */
const PH={'что':'şto','чтобы':'ştóbı','конечно':'kanéşna','сегодня':'sivódnya','его':'yivó','солнце':'sóntsı','сердце':'sértsı','здравствуйте':'zdrástvuyte','пожалуйста':'pajálusta','счёт':'şşot','мужчина':'muşşína','счастье':'şşástye','считать':'şşitát’','счастливый':'şşislívıy','потому что':'patamú şta','скучно':'skúşna','дождь':'doşt’','легко':'lihkó','мягкий':'myáhkiy','интернет':'internét','кафе':'kafé','компьютер':'kampyúter'};
const VD={б:'п',в:'ф',г:'к',д:'т',ж:'ш',з:'с'},VL={п:'б',ф:'в',к:'г',т:'д',ш:'ж',с:'з'},CT={б:'b',в:'v',г:'g',д:'d',ж:'j',з:'z',й:'y',к:'k',л:'l',м:'m',н:'n',п:'p',р:'r',с:'s',т:'t',ф:'f',х:'h',ц:'ts',ч:'ç',ш:'ş',щ:'şş'};
const ACU={a:'á',e:'é',i:'í',o:'ó',u:'ú','ı':'ı\u0301'};
function phonW(w0){
  const w=plain(w0).toLowerCase(),b=w.replaceAll(AC,'');if(PH[b])return{t:PH[b],r:['özel']};
  let c=[],st=-1;for(const ch of w){if(ch==AC)st=c.length-1;else c.push(ch)}
  const V='аеёиоуыэюя',vs=c.map((x,i)=>V.includes(x)?i:-1).filter(i=>i>=0);
  if(st<0){const y=c.indexOf('ё');st=y>=0?y:vs.length==1?vs[0]:-1}
  const r=new Set();let s=c.join('');
  if(/[ое]го$/.test(s)&&!/^(много|строго|дорого|немного)$/.test(s)){c[c.length-2]='в';r.add('г→v')}
  if(/(тс|тьс)я$/.test(s)){const n=/ться$/.test(s)?4:3;c.splice(c.length-n,n,'ц','а');r.add('-ся')}
  s=c.join('');for(const[a,x]of[['стн','сн'],['здн','зн']]){const i=s.indexOf(a);if(i>=0){c.splice(i,3,...x);if(st>i)st--;s=c.join('')}}
  let nx='#';for(let i=c.length-1;i>=0;i--){const x=c[i];if(x=='ь'||x=='ъ')continue;
    if(VD[x]&&(nx=='#'||'пфктшсхцчщ'.includes(nx))){c[i]=VD[x];r.add('sert son')}else if(VL[x]&&'бгджз'.includes(nx))c[i]=VL[x];nx=c[i]}
  let o='';c.forEach((x,i)=>{const p=c[i-1],hard='жшц'.includes(p||'_'),iot=!p||V.includes(p)||p=='ь'||p=='ъ',S=i==st,last=i==c.length-1;let v;
    if(CT[x]){o+=CT[x];return}if(x=='ь'){if(last||!V.includes(c[i+1]))o+='’';return}if(x=='ъ')return;
    if(x=='о'){v=S?'o':'a';if(!S)r.add('о→a')}else if(x=='а')v='a';else if(x=='у')v='u';else if(x=='ы')v='ı';else if(x=='э')v='e';
    else if(x=='и')v=hard?'ı':'i';else if(x=='ю')v='u';else if(x=='ё')v='o';
    else if(x=='е'){v=S||last?'e':hard?'ı':'i';if(!S&&!last)r.add('е→i')}else if(x=='я'){v=S||last||i>st&&st>=0?'a':'i';if(v=='i')r.add('я→i')}
    if('еёюя'.includes(x)&&!hard&&(iot||(x!='е'&&v!='i')))o+='y';
    o+=S&&vs.length>1?ACU[v]:v});
  return{t:o,r:[...r]}}
const PRO={'до':'da','по':'pa','со':'sa','о':'a','об':'ab','от':'at','под':'pad','не':'ni','но':'no'};
const phon=s=>PH[bare(s).toLowerCase()]||plain(s).replace(/[.,!?«»—]/g,'').split(/\s+/).map((w,i,a)=>i<a.length-1&&PRO[w.toLowerCase()]||phonW(w).t).join(' ');
const RULE={'о→a':'Vurgusuz о, a gibi okunur (аканье).','е→i':'Vurgusuz е, i’ye kayar.','я→i':'Vurgusuz я, i’ye kayar.','sert son':'Ötümlü ünsüz sonda ya da sert ünsüzden önce sertleşir (kitabı/kitap gibi).','г→v':'-ого / -его içindeki г, v okunur.','-ся':'-тся / -ться "tsa" okunur.','özel':'Bu kelimenin okunuşu kural dışı, dinleyerek ezberle.'};
const phonHint=s=>[...new Set(plain(s).split(/\s+/).flatMap(w=>phonW(w).r))].map(x=>RULE[x]).filter(Boolean);
/* Latin tuzağına düşen okuyuş */
const TRAP={В:'b',Н:'h',Р:'p',С:'c',У:'y',Х:'x',а:'a',в:'b',н:'h',р:'p',с:'c',у:'y',х:'x'};
const trapRead=w=>[...bare(w).toLowerCase()].map(c=>TRAP[c]||({и:'n',й:'n',г:'r',д:'d',л:'l',п:'n',б:'b',з:'3',ф:'f',я:'r',ь:'b',ы:'bi',ч:'y',ц:'u',ш:'w',щ:'w',ж:'k',э:'e',ю:'io',ё:'e'}[c])||({о:'o',е:'e',к:'k',м:'m',т:'t'}[c])||c).join('');

/* ---------- Kayıt ---------- */
const KEY='rusca-yolu-v1', today=(d=new Date)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dayN=s=>{const[a,b,c]=s.split('-').map(Number);return Math.round(Date.UTC(a,b-1,c)/864e5)};
const fresh=()=>({v:1,xp:0,done:{},streak:{n:0,best:0,last:''},goal:40,hist:{},srs:{},badges:{},stat:{ok:0,all:0,rev:0,speak:0,perfect:0},set:{theme:'auto',rate:1,sound:true,open:false,kbd:true}});
const num=(x,d=0)=>Number.isFinite(+x)?+x:d;
function clean(o){ // içe aktarılan veriyi doğrula
  const f=fresh();if(!o||typeof o!='object'||o.v!==1)throw Error('biçim');
  f.xp=Math.max(0,num(o.xp));f.goal=[20,40,60,100].includes(o.goal)?o.goal:40;
  for(const k in o.done||{})if(/^[ab][012]u\d+:\d$/.test(k)&&UID[k.split(':')[0]])f.done[k]=Math.min(3,num(o.done[k],1));
  const D=/^\d{4}-\d\d-\d\d$/;f.streak={n:num(o.streak?.n),best:num(o.streak?.best),last:D.test(o.streak?.last)?o.streak.last:''};
  for(const k in o.hist||{})if(D.test(k))f.hist[k]=num(o.hist[k]);
  for(const k in o.srs||{})if(validKey(k)){const c=o.srs[k]||{};f.srs[k]={ef:Math.max(1.3,num(c.ef,2.5)),iv:num(c.iv),rep:num(c.rep),due:num(c.due),bad:num(c.bad),n:num(c.n),at:num(c.at),...(c.said!=null?{said:String(c.said).slice(0,200)}:{})}}
  for(const k in o.badges||{})if(BADGES.some(b=>b[0]==k))f.badges[k]=num(o.badges[k],1);
  for(const k in f.stat)f.stat[k]=num(o.stat?.[k]);
  const s=o.set||{};f.set={theme:['auto','light','dark'].includes(s.theme)?s.theme:'auto',rate:[1,.7].includes(s.rate)?s.rate:1,sound:s.sound!==false,open:!!s.open,kbd:s.kbd!==false};return f}
let st=fresh(),saveOK=true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){saveOK=false}}
function load(){try{const x=localStorage.getItem(KEY);if(x)st=clean(JSON.parse(x))}catch(e){st=fresh()}}
function addXP(n){const t=today();st.xp+=n;st.hist[t]=(st.hist[t]||0)+n;
  if(st.streak.last!=t){st.streak.n=st.streak.last&&dayN(t)-dayN(st.streak.last)==1?st.streak.n+1:1;st.streak.last=t;st.streak.best=Math.max(st.streak.best,st.streak.n)}save()}
const streakNow=()=>st.streak.last&&dayN(today())-dayN(st.streak.last)<=1?st.streak.n:0;
const RANKS=[[0,'Yolcu'],[80,'Harf avcısı'],[250,'Semaver çırağı'],[600,'Vurgu ustası'],[1100,'Hal kâşifi'],[1800,'Trans-Sibirya yolcusu'],[2700,'Görünüş dedektifi'],[3800,'Çehov okuru'],[5200,'Rusça elçisi']];
const rank=()=>{let i=RANKS.findLastIndex(r=>st.xp>=r[0]);return{i,name:RANKS[i][1],lo:RANKS[i][0],hi:RANKS[i+1]?.[0],next:RANKS[i+1]?.[1]}};
const NODES=6, nk=(u,i)=>u.id+':'+i, isDone=(u,i)=>!!st.done[nk(u,i)];
const unitOpen=u=>st.set.open||u.i==0||isDone(UNITS[u.i-1],5);
const nodeOpen=(u,i)=>unitOpen(u)&&(st.set.open||i==0||isDone(u,i-1));
const lvUnits=l=>UNITS.filter(u=>u.lv==l);
const lvPct=l=>{const us=lvUnits(l);return us.reduce((a,u)=>a+[0,1,2,3,4,5].filter(i=>isDone(u,i)).length,0)/(us.length*NODES)};
const BADGES=[['first','İlk adım','İlk dersi bitir',()=>Object.keys(st.done).length>0],['abc','Kiril çözüldü','İlk 5 üniteyi geç',()=>UNITS.slice(0,5).every(u=>isDone(u,5))],
['s3','Üç gün üst üste','3 günlük seri',()=>st.streak.best>=3],['s7','Tam bir hafta','7 günlük seri',()=>st.streak.best>=7],['s30','Kış uykusuz','30 günlük seri',()=>st.streak.best>=30],
['w100','100 kelime','Bankada 100 kelime',()=>bankN()>=100],['w500','500 kelime','Bankada 500 kelime',()=>bankN()>=500],['perf','Kusursuz','Bir boss testini hatasız geç',()=>st.stat.perfect>0],
['r50','Unutma eğrisine direniş','50 tekrar yap',()=>st.stat.rev>=50],['sp20','Sesini duyur','20 cümle seslendir',()=>st.stat.speak>=20],
['a0','A0 tamam','A0 bitirme sınavını geç',()=>lvEnd('a0')],['a1','A1 tamam','A1 bitirme sınavını geç',()=>lvEnd('a1')],['a2','A2 tamam','A2 bitirme sınavını geç',()=>lvEnd('a2')],['b1','B1 tamam','B1 bitirme sınavını geç',()=>lvEnd('b1')]];
const lvEnd=l=>isDone(lvUnits(l).at(-1),5), bankN=()=>Object.keys(st.srs).filter(k=>k[0]=='w').length;
function newBadges(){const g=BADGES.filter(b=>!st.badges[b[0]]&&b[3]());g.forEach(b=>st.badges[b[0]]=Date.now());if(g.length)save();return g}

/* ---------- SRS: SM-2 ---------- */
const DAY=864e5;
function validKey(k){const[t,...a]=k.split(':');if(t=='w')return WORDS.has(a.join(':'));const u=UID[a[0]];if(!u)return false;const i=+a[1],j=+a[2];
  return t=='g'?!!u.F[i]:t=='s'?!!u.S[i]:t=='v'?!!u.V[i]?.[2][j]:t=='n'?!!u.N[i]?.[2][j]:t=='p'?!!u.P[i]:t=='l'?LETTERS.some(l=>l.c==a[1]&&l.u==a[0]):false}
function srsSeen(k){if(!st.srs[k])st.srs[k]={ef:2.5,iv:1,rep:0,due:Date.now()+DAY*.8,bad:0,n:0,at:Date.now()}}
function srsGrade(k,q,said){srsSeen(k);const c=st.srs[k];c.n++;c.at=Date.now();
  if(q<3){c.rep=0;c.iv=0;c.bad++;c.due=Date.now()+6e5;if(said!=null)c.said=String(said).slice(0,200)}
  else{c.rep++;c.iv=c.rep==1?1:c.rep==2?6:Math.round(c.iv*c.ef);c.due=Date.now()+c.iv*DAY}
  c.ef=Math.max(1.3,c.ef+.1-(5-q)*(.08+(5-q)*.02));save()}
const dueKeys=()=>Object.keys(st.srs).filter(k=>st.srs[k].due<=Date.now()).sort((a,b)=>st.srs[a].due-st.srs[b].due);
const errKeys=()=>Object.keys(st.srs).filter(k=>st.srs[k].bad>0&&st.srs[k].rep<3).sort((a,b)=>st.srs[b].bad-st.srs[a].bad||st.srs[b].at-st.srs[a].at);

/* ---------- Ses ---------- */
const TTS={v:null,known:false,ok:'speechSynthesis' in window};
function voices(){if(!TTS.ok)return;const l=speechSynthesis.getVoices();if(l.length){TTS.known=true;const r=l.filter(v=>/^ru/i.test(v.lang));TTS.v=r.find(v=>/google|natural|milena|yandex|premium/i.test(v.name))||r[0]||null}}
voices();if(TTS.ok)speechSynthesis.addEventListener?.('voiceschanged',voices);
const canHear=()=>TTS.ok&&(!TTS.known||!!TTS.v);
function speak(t,rate){if(!TTS.ok)return;try{voices();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(sayT(t));u.lang='ru-RU';if(TTS.v)u.voice=TTS.v;u.rate=rate||st.set.rate;u.onerror=e=>{if(/language|voice|synthesis/.test(e.error||'')){TTS.known=true;TTS.v=null}};speechSynthesis.speak(u)}catch(e){}}
const IC={vol:'<path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',slow:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l-3 2M9.5 2.5h5"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7"/>',book:'<path d="M12 6c-2-1.6-4.5-2-8-2v14c3.500 0 6 .4 8 2 2-1.600 4.500-2 8-2V4c-3.500 0-6 .4-8 2zM12 6v14"/>',map:'<path d="M9 4L3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20"/>',rep:'<path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/>',me:'<circle cx="12" cy="8" r="4"/><path d="M4 20.500c1-4 4-6 8-6s7 2 8 6"/>',star:'<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z"/>',back:'<path d="M9 6h11v12H9l-6-6zM12 9.500l5 5M17 9.500l-5 5"/>'};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const sayBtns=(t,big)=>`<span class="saybtns ${big?'big':''}"><button type="button" class="sb" data-say="${esc(sayT(t))}" aria-label="Dinle">${ic('vol')}</button><button type="button" class="sb slow" data-say="${esc(sayT(t))}" data-rate="0.7" aria-label="Yavaş dinle (0,7x)">${ic('slow')}<small>0,7x</small></button></span>`;
let actx;function tone(ok){if(!st.set.sound)return;try{actx=actx||new(window.AudioContext||webkitAudioContext)();const t=actx.currentTime;(ok?[523,784]:[220,174]).forEach((f,i)=>{const o=actx.createOscillator(),g=actx.createGain();o.type=ok?'triangle':'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.1);g.gain.exponentialRampToValueAtTime(.12,t+i*.1+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.1+.2);o.connect(g).connect(actx.destination);o.start(t+i*.1);o.stop(t+i*.1+.22)})}catch(e){}}
