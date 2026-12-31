/* ---------- exercises.js: içerikten alıştırma üretimi ve çizimi ---------- */
const PR=['я','ты','он / она́','мы','вы','они́'], CASES=[['Yalın','kim? ne?'],['Tamlayan','-in · нет'],['Yönelme','-e (kime?)'],['Belirtme','-i · nereye?'],['Araç','ile'],['Bulunma','-de · hakkında']];
const PROP_RU=/^(А́нн|Москв|Росси|Ту́рц|Бу́рс|Стамбу́л|Анкар|Каза́н|Ива́н|Че́хов|Ли́н|Кан)/, PROP_TR=/^(Anna|Mosk|Rus|Türk|Bursa|İstanbul|Ankara|Kazan|İvan|Çehov|Lina)/;
const FUNC=new Set('в во на с со к у о об от до из без для по за под над перед между не ни и а но что чтобы если когда потому поэтому который которая которую котором которой которого которому которыми которые которых очень самый самая чем тем из-за вместо'.split(' '));
const FIRST=/^(это|кто|что|где|куда|откуда|как|какой|какая|какие|когда|почему|сколько|чья|чьи|чем|есть|если|хотя|у|о)$/;
/* çeldirici kelimeler: aynı ünite, sonra aynı seviye */
function others(w,n,f=x=>x){const u=UID[w.u],seen=new Set([w.tr,w.ru]),out=[];
  const pool=[...shuffle(u.W.filter(x=>x.g==w.g)),...shuffle(u.W),...shuffle(UNITS.filter(x=>x.i<=u.i||x.lv==u.lv).flatMap(x=>x.W))];
  const key=t=>t.split(/[ ,;(]/)[0];const k0=key(w.tr);
  for(const x of pool){if(out.length>=n)break;if(seen.has(x.tr)||seen.has(x.ru)||key(x.tr)==k0)continue;seen.add(x.tr);seen.add(x.ru);out.push(x)}return out.map(f)}
const opts=(ok,bad)=>shuffle([{h:ok,ok:1},...bad.map(h=>({h}))]);
const E={
 meaning:w=>({t:'choice',k:'w:'+w.ru,ask:'Ne demek?',big:wordHTML(w),say:w.ru,auto:1,o:opts(esc(w.tr),others(w,3,x=>esc(x.tr))),ans:esc(w.tr),w}),
 toRu:w=>({t:'choice',k:'w:'+w.ru,ask:'Rusçası hangisi?',big:esc(w.tr),o:opts(wordHTML(w),others(w,3,wordHTML)),ans:wordHTML(w),w}),
 listen:w=>canHear()?({t:'choice',k:'w:'+w.ru,ask:'Dinle ve duyduğun kelimeyi seç',listen:w.ru,o:opts(wordHTML(w),others(w,3,wordHTML)),ans:wordHTML(w),w}):E.meaning(w),
 listenTr:w=>canHear()?({t:'choice',k:'w:'+w.ru,ask:'Dinle ve anlamını seç',listen:w.ru,o:opts(esc(w.tr),others(w,3,x=>esc(x.tr))),ans:esc(w.tr),w}):E.toRu(w),
 type:w=>({t:'type',k:'w:'+w.ru,ask:'Rusça yaz',big:esc(w.tr),a:w.ru,ans:wordHTML(w),w}),
 dictate:w=>canHear()?({t:'type',k:'w:'+w.ru,ask:'Duyduğunu Kiril harfleriyle yaz',listen:w.ru,a:w.ru,ans:wordHTML(w),w}):E.type(w),
 stress:w=>({t:'stress',k:'w:'+w.ru,ask:'Vurgulu ünlüye dokun',say:w.ru,w,ans:esc(w.ru)}),
 gender:w=>({t:'choice',k:'w:'+w.ru,ask:'Cinsiyeti ne?',big:esc(w.ru),sub:esc(w.tr),say:w.ru,o:['m','f','n',...(w.g=='p'?['p']:[])].map(g=>({h:`<span class="g-${g}">${GN[g]}</span>`,ok:g==w.g})),ans:`<span class="g-${w.g}">${GN[w.g]}</span>`,why:genderWhy(w),w}),
 letter:l=>({t:'choice',k:'l:'+l.u+':'+l.c,ask:'Bu harf hangi sesi verir?',big:`<span class="glyph">${l.c} ${l.c.toLowerCase()}</span>`,o:opts(esc(l.snd),pick([...new Set(LETTERS.filter(x=>x.snd!=l.snd&&x.kind!='işaret').map(x=>x.snd))],3).map(esc)),ans:esc(l.snd),why:l.note}),
 letterEar:l=>canHear()&&l.kind!='işaret'?({t:'choice',k:'l:'+l.u+':'+l.c,ask:'Dinle: hangi harfi duyuyorsun?',listen:l.syl,o:opts(`<span class="glyph s">${l.c}</span>`,pick(LETTERS.filter(x=>x.c!=l.c&&x.kind!='işaret'&&!(l.c=='Е'&&x.c=='Э')&&!(l.c=='Э'&&x.c=='Е')&&!(l.c=='Ш'&&x.c=='Щ')),3).map(x=>`<span class="glyph s">${x.c}</span>`)),ans:l.c,why:`${l.c} = ${l.snd}. ${l.note}`}):E.letter(l),
 read:w=>{const r=phon(w.ru),bad=new Set([trapRead(w.ru)]);others(w,5).forEach(x=>bad.size<3&&bad.add(phon(x.ru)));bad.delete(r);return{t:'choice',k:'w:'+w.ru,ask:'Nasıl okunur?',big:`<span class="glyph s">${esc(w.ru.toUpperCase())}</span>`,o:opts(esc(r),[...bad].map(esc)),ans:esc(r),say2:w.ru,w,why:phonHint(w.ru)[0]}},
 fill:(u,i)=>{const[s,o,tr,why]=u.F[i];const full=plain(fillIn(s,o[0])),blank=s.includes('___');return{t:'choice',k:`g:${u.id}:${i}`,ask:blank?'Boşluğu tamamla':'Soruyu yanıtla',sent:mix2(s),sub:esc(tr),o:opts(mix2(o[0]),o.slice(1).map(mix2)),ans:blank&&/[А-я]/.test(full)?ru(fillIn(s,o[0])):mix2(o[0]),say2:blank&&u.lv!='a0'?full.replace(/\(.*?\)|.*→/g,''):'',why}},
 verb:(u,i,j)=>{const[inf,tr,f]=u.V[i];return{t:'choice',k:`v:${u.id}:${i}:${j}`,ask:'Fiili çek',sent:`<b class="ru">${PR[j]}</b> <span class="gap"></span>`,sub:`${esc(inf)} · ${esc(tr)}`,o:opts(esc(f[j]),pick(f.filter(x=>x!=f[j]),3).map(esc)),ans:`${PR[j]} ${esc(f[j])}`,say2:PR[j].split(' /')[0]+' '+f[j],why:`${inf}: ${f.join(', ')}`}},
 verbType:(u,i,j)=>{const[inf,tr,f]=u.V[i];return{t:'type',k:`v:${u.id}:${i}:${j}`,ask:'Doğru biçimi yaz',big:`${PR[j]} …`,sub:`${esc(inf)} · ${esc(tr)}`,a:f[j],ans:esc(f[j]),say2:f[j],why:`${inf}: ${f.join(', ')}`}},
 noun:(u,i,j)=>{const[n,g,f,tr]=u.N[i];return{t:'choice',k:`n:${u.id}:${i}:${j}`,ask:'İsmi istenen hale sok',big:`<span class="g-${g}">${esc(n)}</span>`,sub:`${esc(tr)} → <b>${CASES[j][0]}</b> hali (${CASES[j][1]})`,o:opts(esc(f[j]),pick([...new Set(f.filter(x=>x!=f[j]))],3).map(esc)),ans:esc(f[j]),say2:f[j],why:CASES.map((c,x)=>`${c[0]}: ${f[x]}`).join(' · ')}},
 pair:(u,i)=>{const[a,b,tr]=u.P[i];const rev=Math.random()<.5;return{t:'choice',k:`p:${u.id}:${i}`,ask:rev?'Bitmiş ikizini (СВ) bul':'Bitmemiş ikizini (НСВ) bul',big:esc(rev?a:b),sub:esc(tr),o:opts(esc(rev?b:a),pick(UNITS.flatMap(x=>x.P).filter(x=>x[0]!=a),3).map(x=>esc(rev?x[1]:x[0]))),ans:`${esc(a)} → ${esc(b)}`,say2:a+', '+b,why:`${a} (НСВ: süreç, tekrar) → ${b} (СВ: tek olay, sonuç)`}},
 buildRu:(u,i)=>{const[s,tr]=u.S[i],k=`s:${u.id}:${i}`;return{t:'build',k,ask:'Rusçaya çevir',big:esc(tr),dir:'ru',tok:toks(s,'ru'),bank:shuffle([...toks(s,'ru'),...distract(u,i,0)]),ans:ru(s),say2:plain(s)}},
 buildTr:(u,i)=>{const[s,tr]=u.S[i],k=`s:${u.id}:${i}`;return{t:'build',k,ask:'Türkçeye çevir',big:ru(s),say:plain(s),auto:1,dir:'tr',tok:toks(tr,'tr'),bank:shuffle([...toks(tr,'tr'),...distract(u,i,1)]),ans:esc(tr)}},
 buildEar:(u,i)=>{if(!canHear())return E.buildRu(u,i);const e=E.buildRu(u,i);return{...e,ask:'Dinle ve duyduğun cümleyi kur',big:'',listen:plain(u.S[i][0]),sub2:esc(u.S[i][1])}},
 speak:(u,i)=>({t:'speak',k:`s:${u.id}:${i}`,ask:'Sesli oku',big:ru(u.S[i][0]),sub:esc(u.S[i][1]),say:plain(u.S[i][0]),a:u.S[i][0],ans:ru(u.S[i][0])}),
 match:(ws,ear)=>({t:'match',ask:'Hızlı eşleştir',ws}),
 chat:u=>u.D.map((d,i)=>Array.isArray(d[1])?{t:'choice',ask:'Diyaloğu tamamla',chat:u.D.slice(0,i),who:d[0],title:u.dt,sub:'Ne dersin?',o:opts(ru(d[1][0]),d[1].slice(1).map(x=>ru(x))),ans:ru(d[1][0]),say2:plain(d[1][0]),why:'“'+d[2]+'”'}:null).filter(Boolean),
 text:u=>u.R.q.map((q,i)=>({t:'choice',ask:'Oku ve yanıtla',read:u.R,sent:esc(q[0]),o:opts(esc(q[1][0]),q[1].slice(1).map(esc)),ans:esc(q[1][0]),last:i==u.R.q.length-1}))
};
const mix2=s=>/[А-Яа-яЁё]/.test(s)?ru(s):esc(s);
function genderWhy(w){const b=bare(w.ru),l=b.slice(-1);return w.g=='p'?'Bu kelime çoğul biçimde kullanılıyor.':l=='ь'?`ь ile bitenler eril ya da dişil olabilir: ${w.ru} ${GN[w.g]}.`:'ая'.includes(l)&&w.g=='m'?'а/я ile bitse de erkek bir kişiyi anlattığı için eril.':b.endsWith('мя')?'-мя ile bitenler nötrdür.':'ая'.includes(l)?'а / я ile bitenler dişildir.':'оеёиую'.includes(l)?'Yabancı kökenli ya da о / е ile biten: '+GN[w.g]+'.':'Ünsüzle biten isim erildir.'}
function toks(s,d){s=d=='ru'?plain(s):s.replace(/\([^)]*\)/g,'');const a=s.replace(/[.,!?;:«»"“”…]/g,' ').split(/\s+/).filter(x=>x&&x!='—');let start=true;
  return a.map((x,i)=>{const p=d=='ru'?PROP_RU:PROP_TR;return p.test(x)?x:d=='ru'?x.toLowerCase():x.toLocaleLowerCase('tr')})}
function distract(u,i,col){const d=col?'tr':'ru',me=toks(u.S[i][col],d),nn=d=='ru'?norm:normTr,mine=me.map(nn);
  const pool=[...new Set(u.S.flatMap((s,j)=>j==i?[]:toks(s[col],d)))].filter(x=>{const n=nn(x);return n.length>2&&!/^(он|она|оно|они|уже|очень|çok|bir|onun)$/.test(n)&&!mine.some(m=>m.slice(0,3)==n.slice(0,3))});return pick(pool,me.length>6?2:3)}
function buildOK(e,got){const N=e.dir=='ru'?norm:normTr,g=got.map(N),a=e.tok.map(N);if(g.join(' ')==a.join(' '))return 1;
  if([...g].sort().join()!=[...a].sort().join())return 0;
  if(e.dir=='tr')return g.at(-1)==a.at(-1)&&g[0]==a[0]||g.length==2?2:g.at(-1)==a.at(-1)&&a.length<=5&&!a.some(x=>/^(ve|ama|ise|de|da|mı|mi|mu|mü)$/.test(x))?2:0;
  if(FIRST.test(a[0])&&g[0]!=a[0])return 0;
  for(let i=0;i<a.length;i++)if(FUNC.has(a[i])){const j=g.indexOf(a[i]);if(g[j+1]!=a[i+1])return 0}
  return a.length<=6?2:0}
/* tekrar kartından alıştırma */
function fromKey(k){const[t,...a]=k.split(':');if(t=='w'){const w=WORDS.get(a.join(':')),c=st.srs[k];const f=(c?.rep||0)<2?[E.meaning,E.toRu,E.listen]:[E.type,E.listenTr,E.toRu,E.dictate];let e=one(f)(w);if(e.t=='type'&&bare(w.ru).length>14)e=E.toRu(w);return e}
  const u=UID[a[0]],i=+a[1],j=+a[2];return t=='g'?E.fill(u,i):t=='v'?E.verb(u,i,j):t=='n'?E.noun(u,i,j):t=='p'?E.pair(u,i):t=='s'?(Math.random()<.5?E.buildRu(u,i):E.buildTr(u,i)):E.letter(LETTERS.find(l=>l.c==a[1]&&l.u==a[0]))}
function keyLabel(k){const[t,...a]=k.split(':');if(t=='w'){const w=WORDS.get(a.join(':'));return{ru:wordHTML(w),tr:esc(w.tr),kind:'Kelime',say:w.ru}}
  const u=UID[a[0]],i=+a[1],j=+a[2];if(t=='g'){const f=u.F[i],s=fillIn(f[0],f[1][0]);return{ru:mix2(s),tr:esc(f[3]),kind:'Dilbilgisi: '+esc(u.t),say:/[А-я]/.test(f[1][0])?plain(s):''}}
  if(t=='v')return{ru:PR[j]+' '+esc(u.V[i][2][j]),tr:esc(u.V[i][1]),kind:'Fiil çekimi',say:u.V[i][2][j]};if(t=='n')return{ru:esc(u.N[i][2][j]),tr:`${esc(u.N[i][3])}, ${CASES[j][0].toLocaleLowerCase('tr')} hali`,kind:'Hal eki',say:u.N[i][2][j]};
  if(t=='p')return{ru:esc(u.P[i][0]+' → '+u.P[i][1]),tr:esc(u.P[i][2]),kind:'Görünüş çifti',say:u.P[i][0]+', '+u.P[i][1]};if(t=='s')return{ru:ru(u.S[i][0]),tr:esc(u.S[i][1]),kind:'Cümle',say:plain(u.S[i][0])};
  const l=LETTERS.find(l=>l.c==a[1]&&l.u==a[0]);return{ru:l.c,tr:esc(l.snd),kind:'Harf',say:l.syl}}

/* ---------- ünite seviyeleri ---------- */
const NODE_T=['Mikro-ders','Kelimeler 1','Kelimeler 2','Dilbilgisi','Dinle, kur, konuş','Boss testi'];
const NODE_S=['Konu özeti','Tanı ve duy','Yaz ve hatırla','Boşluk, çekim, hal','Cümle, diyalog, okuma','15 soru, en az 12 doğru'];
const multi=w=>[...bare(w.ru)].filter(c=>'аеёиоуыэюя'.includes(c.toLowerCase())).length>1&&!/[ ё-]/.test(bare(w.ru))&&w.ru.includes(AC);
const isNoun=w=>'mfn'.includes(w.g), short=w=>bare(w.ru).length<=12;
function drills(u,n){const d=[];u.V.forEach((v,i)=>v[2].forEach((_,j)=>d.push([0,i,j])));u.N.forEach((v,i)=>[1,2,3,4,5].forEach(j=>d.push([1,i,j])));u.P.forEach((_,i)=>d.push([2,i]));
  return pick(d,n).map(([t,i,j])=>t==0?(Math.random()<.35?E.verbType:E.verb)(u,i,j):t==1?E.noun(u,i,j):E.pair(u,i))}
function makeLevel(u,n){const s=[],half=Math.ceil(u.W.length/2),L=LETTERS.filter(l=>l.u==u.id);
  if(n==1||n==2){const ws=n==1?u.W.slice(0,half):u.W.slice(half);
    if(n==1&&L.length){s.push({t:'letters',ls:L});shuffle(L).forEach((l,i)=>s.push(i%2?E.letterEar(l):E.letter(l)))}
    if(n==2&&L.length)pick(L,4).forEach(l=>s.push(E.letterEar(l)));
    const g=ws.length>8?[ws.slice(0,Math.ceil(ws.length/3)),ws.slice(Math.ceil(ws.length/3),Math.ceil(ws.length*2/3)),ws.slice(Math.ceil(ws.length*2/3))]:[ws];
    g.forEach(x=>{s.push({t:'cards',ws:x});const y=shuffle(x);y.forEach((w,i)=>{const r=u.lv=='a0'&&u.no<6?[E.read,E.listen,E.meaning]:n==1?[E.listen,E.meaning,E.toRu]:[E.toRu,E.listenTr,short(w)?E.type:E.meaning,E.listen];s.push(r[i%r.length](w))})});
    s.push(E.match(pick(ws,5)));const m=ws.filter(multi);if(m.length)s.push(...pick(m,2).map(E.stress));if(n==2&&short(ws[0]))s.push(E.dictate(one(ws.filter(short))))}
  if(n==3){u.F.forEach((_,i)=>s.push(E.fill(u,i)));const o=shuffle(s.splice(0));s.push(...o,...drills(u,6));if(u.lv=='a0')s.push(...pick(u.W.filter(multi),4).map(E.stress),...pick(u.W.filter(short),2).map(E.type));if(u.lv=='a1'&&u.no<=6)s.push(...pick(u.W.filter(isNoun),4).map(E.gender))}
  if(n==4){const ix=shuffle(u.S.map((_,i)=>i)),f=[E.buildTr,E.buildRu,E.buildEar,E.buildRu,E.speak,E.buildTr,E.buildEar,E.speak,E.buildRu];ix.forEach((i,j)=>s.push(f[j%f.length](u,i)));if(u.D.length)s.push(...E.chat(u));if(u.R)s.push(...E.text(u))}
  return s}
const finalOf=u=>lvUnits(u.lv).at(-1)==u;
function makeBoss(u){const fin=finalOf(u),us=fin?lvUnits(u.lv):[u],s=[];const W=us.flatMap(x=>x.W),n=fin?20:15;
  pick(W,fin?6:5).forEach((w,i)=>s.push([E.toRu,E.listenTr,short(w)?E.type:E.toRu,E.meaning,E.listen][i%5](w)));
  const F=us.flatMap(x=>x.F.map((_,i)=>[x,i]));pick(F,fin?8:5).forEach(([x,i])=>s.push(E.fill(x,i)));
  s.push(...pick(us,fin?3:1).flatMap(x=>drills(x,fin?1:2)));const B=us.flatMap(x=>x.S.map((_,i)=>[x,i]));
  while(s.length<n){const[x,i]=B.length?B.splice(Math.random()*B.length|0,1)[0]:[u,0];s.push((s.length%2?E.buildRu:E.buildTr)(x,i))}
  return shuffle(s).slice(0,n)}
