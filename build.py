#!/usr/bin/env python3
"""content/*.txt + src/* -> index.html (tek dosya).
Kullanim: pip install pymorphy3 pymorphy3-dicts-ru ; python3 build.py [--review]
Bicim: @id|baslik|altbaslik, bolumler: L ders, K harf, W kelime, V cekim, N hal, P gorunus cifti, S cumle, F bosluk, D diyalog, R okuma"""
import re,json,sys,base64,pathlib,unicodedata
import pymorphy3
M=pymorphy3.MorphAnalyzer(); ROOT=pathlib.Path(__file__).parent
AC='\u0301'; CYR=re.compile(r'[А-Яа-яЁё‹›'+AC+r']+(?:-[А-Яа-яЁё‹›'+AC+r']+)*')
VOW='аеёиоуыэюяАЕЁИОУЫЭЮЯ'; ISS=[]; AMB=[]
SKIP={'это','что','всё','все','его','её','их','сам','то','том','тем','сейчас','вы','как','кто','так','много','мало','раз','хорошо','да','нет','или','по','до','от','за','уже','еще','ещё','один','одна','одно','два','две','три','пять','мой-то','вот','где','там','тут','ли','пора','жаль','правда','вдруг','привет','спасибо','сто','чем','кем','ком','чём','другу','часов','нас','вас','при','про','бы','для','дома','домой','утром','вечером','днём','ночью','летом','зимой','весной','осенью','наконец','несмотря','благодаря','во-первых','во-вторых','нужно','тоже','есть','пока','рядом','один','таким','образом','самое'}
HANDFORCE={'дома':None}
SGPREP={'из','от','до','без','для','у','около','после','с','со','к','ко','в','на','о','об','по','под','над','перед','за','между','во','ми́мо','мимо','вдоль','вместо','из-за','нет','стакан','центр','два','три','четыре','оба','две'}
def strip(w): return re.sub('[‹›'+AC+']','',w).lower()
FIX={'пальто':'n','кофе':'m','меню':'n','кафе':'n','метро':'n','хобби':'n','такси':'n','человек':'m','соль':'f','мёд':'m','права':None,'прав':None,'бурсы':'f','всего':None,'еду':None,'мочь':None,'начала':None,'пила':None,'дениз':None,'учёным':'m','марии':'f','работы':'f','сахара':'m','школы':'f','суббота':'f','брать':None,'дела':'p'}
FACC={'сестры́':'f','го́рода':'m','города́':'p','воды́':'f','окна́':'n','о́кна':'p','мо́ря':'n','моря́':'p','сло́ва':'n','слова́':'p','реки́':'f','стороны́':'f','глаза́':'p','дома́':'p'}
def part(s): # ma'm**e** -> ek vurgusu
    c='А-Яа-яЁё'+AC
    s=re.sub(r'([%s])\*\*([%s]+)\*\*'%(c,c),r'\1‹\2›',s)
    return re.sub(r'\*\*([%s]+)\*\*([%s])'%(c,c),r'‹\1›\2',s)
def codes(w):
    ps=[p for p in M.parse(w) if p.score>=.02]
    if not ps: return None,[]
    top=ps[0]; 
    if top.tag.POS not in('NOUN','ADJF','PRTF') : return None,[]
    out=[]
    for p in ps:
        if p.tag.POS!=top.tag.POS: continue
        if top.tag.POS=='NOUN' and p.normal_form!=top.normal_form: continue
        t=p.tag
        c='p' if t.number=='plur' else {'masc':'m','femn':'f','neut':'n'}.get(t.gender)
        if c and c not in out: out.append(c)
    return top.tag.POS,out
LEX={}
def tag(s):
    s=part(s)
    toks=list(CYR.finditer(s)); res=[]
    for m in toks:
        w=strip(m.group())
        after=s[m.end():m.end()+2]
        if after[:1]=='~': res.append(None); continue
        if m.group().replace('‹','').replace('›','').lower() in FACC: res.append(('NOUN',[FACC[re.sub('[‹›]','',m.group()).lower()]])); continue
        if w in FIX: res.append(('NOUN',[FIX[w]]) if FIX[w] else (None,None)); continue
        if s[m.start()-1:m.start()]=='_' or after[:1]=='_' or len(w)<3 or w in SKIP or '-' in w: res.append((None,None)); continue
        pos,c=codes(w)
        if m.group() in LEX and len(toks)==1: c=[LEX[m.group()]];pos='NOUN'
        res.append((pos,c))
    fin=[None]*len(toks)
    for i,r in enumerate(res):
        if not r or r[0]!='NOUN' or not r[1]: continue
        c=r[1]
        if len(c)==1: fin[i]=c[0]; continue
        prev=[strip(toks[j].group()) for j in range(max(0,i-3),i)]
        near=[x for x in prev[-2:]]
        sg=[x for x in c if x!='p'] or c
        arrow='→' in s[max(0,toks[i].start()-3):toks[i].start()]
        pick='p' if arrow and 'p' in c else sg[0] if any(p in SGPREP for p in near) or (i and res[i-1] and res[i-1][0]=='NOUN') else ('p' if 'p' in c else c[0])
        if i and res[i-1] and res[i-1][0] in('ADJF','PRTF') and len(res[i-1][1])==1: pick=res[i-1][1][0]
        fin[i]=pick; AMB.append((toks[i].group(),pick,s))
    for i,r in enumerate(res):
        if not r or r[0] not in('ADJF','PRTF') or not r[1]: continue
        nb=next((fin[j] for j in range(i+1,min(i+4,len(res))) if fin[j]),None)
        if nb in r[1]: fin[i]=nb
        elif len(r[1])==1: fin[i]=r[1][0]
    o='';last=0
    for m,f in zip(toks,fin):
        o+=s[last:m.end()]+('~'+f if f else ''); last=m.end()
    return o+s[last:]
def lint(s,where):
    for m in CYR.finditer(s):
        for part in m.group().split('-'):
            v=sum(ch in VOW for ch in part)
            if v>1 and AC not in part and 'ё' not in part.lower() and part not in('нибудь',) and not s[:m.start()].lower().endswith('не́ ') and part not in('ия','ии','ая','ое','ую','ого','ите','ями','ете','пере'): ISS.append((where,'vurgusuz',m.group()))
            if part.count(AC)>1: ISS.append((where,'cift vurgu',m.group()))
            for i,ch in enumerate(part):
                if ch==AC and (i==0 or part[i-1] not in VOW): ISS.append((where,'unluye degil',m.group()))
    if re.search(r'[A-Za-z][А-Яа-я]|[А-Яа-я][A-Za-z]',s) and where[1] in 'WSD': ISS.append((where,'karisik alfabe',s))
def parse(txt):
    U=[];u=None;sec=None;ln=0
    for line in txt.split('\n'):
        ln+=1; l=line.rstrip()
        if not l: continue
        if l[0]=='@':
            i,t,s=l[1:].split('|'); u=dict(id=i,t=t,s=s,L=[],K=[],W=[],V=[],N=[],P=[],S=[],F=[],D=[],R=None); U.append(u); sec=None; continue
        if re.fullmatch('[LKWVNPSF]',l): sec=l; continue
        if l.startswith('D ') and sec!='L': sec='D';u['dt']=l[2:];continue
        if l.startswith('R ') and sec!='L': sec='R';u['R']=dict(t=l[2:],p=[],tr='',q=[]);continue
        w=(u['id'],sec,ln); p=l.split('|')
        if sec!='L': lint(l,w)
        if sec=='L':
            if l[0]=='#': u['L'].append(['h',l[2:]])
            elif l[0]=='!': u['L'].append(['!',l[2:]])
            elif l[0]=='|':
                cells=[c.strip() for c in l.strip('|').split('|')]
                if u['L'] and u['L'][-1][0]=='t': u['L'][-1][1].append(cells)
                else: u['L'].append(['t',[cells]])
            else: u['L'].append(['p',l])
        elif sec=='K': assert len(p)==7,l; u['K'].append(p)
        elif sec=='W':
            assert len(p)==3,l; 
            assert p[2] in('m','f','n','p','x','v','adj'),l
            u['W'].append(p); 
            if p[2] in 'mfnp': LEX[p[0]]=p[2]
        elif sec=='V': f=p[2].split(); assert len(f)==6,l; u['V'].append([p[0],p[1],f])
        elif sec=='N': f=p[2].split(';'); assert len(f)==6,l; u['N'].append([p[0],p[1],f,p[3]])
        elif sec=='P': assert len(p)==3,l; u['P'].append(p)
        elif sec=='S': assert len(p)==2,l; u['S'].append(p)
        elif sec=='F':
            assert len(p)==4,l; o=[x.strip() for x in p[1].split(' / ')]; assert o[0][0]=='*' and len(set(o))==len(o)>=3,l
            o[0]=o[0][1:]; u['F'].append([p[0],o,p[2],p[3]])
        elif sec=='D':
            who,rest=l.split(': ',1); a=rest.rsplit('|',1)
            if a[0][0]=='?':
                o=[x.strip() for x in a[0][1:].split(' // ')]; assert len(o)==3,l; u['D'].append([who,o,a[1]])
            else: u['D'].append([who,a[0],a[1]])
        elif sec=='R':
            if l[0]=='>': u['R']['tr']=l[2:]
            elif l.startswith('Q '): q=l[2:].split('|'); assert len(q)>=3,l; u['R']['q'].append([q[0],q[1:]])
            else: u['R']['p'].append(l)
        else: raise SystemExit(('?',w,l))
    return U
data=[]
for f in('a0','a1','a2','b1'): data+=parse((ROOT/'content'/f'{f}.txt').read_text())
RAW=json.loads(json.dumps(data))
def tagall():
    for u in data:
        for b in u['L']:
            if b[0]=='t': b[1]=[[tag(c) for c in r] for r in b[1]]
            else: b[1]=tag(b[1])
        for x in u['S']: x[0]=tag(x[0])
        for x in u['F']: x[0]=tag(x[0]); x[3]=tag(x[3])
        for x in u['D']: x[1]=[tag(o) for o in x[1]] if isinstance(x[1],list) else tag(x[1])
        if u['R']: u['R']['p']=[tag(p) for p in u['R']['p']]; u['R']['t']=tag(u['R']['t'])
tagall()
words={w[0] for u in data for w in u['W']}
print('unite',len(data),'| kelime',len(words),'| cumle',sum(len(u['S']) for u in data),'| bosluk',sum(len(u['F']) for u in data),'| cekim/hal/cift',sum(len(u['V'])*6+len(u['N'])*5+len(u['P']) for u in data),'| diyalog',sum(bool(u['D']) for u in data),'| okuma',sum(bool(u['R']) for u in data))
for i in ISS: print('SORUN',i)
if '--review' in sys.argv:
    for a in AMB: print(a[1],a[0],'|',a[2][:110])
(ROOT/'raw.json').write_text(json.dumps(RAW,ensure_ascii=False)) if '--raw' in sys.argv else None
if (ROOT/'src/app.js').exists():
    css=(ROOT/'src/style.css').read_text(); faces=''
    for f in sorted((ROOT/'fonts').glob('*.woff2')):
        fam,sub,wt,st=re.match(r'(pt-s\w+)-(cyrillic|latin-ext|latin)-(\d+)-(\w+)\.woff2',f.name).groups()
        rng={'cyrillic':'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116','latin':'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+FEFF','latin-ext':'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF,U+20A0-20AB,U+20AD-20C0'}[sub]
        faces+="@font-face{font-family:'%s';font-weight:%s;font-style:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n"%({'pt-sans':'PT Sans','pt-serif':'PT Serif'}[fam],wt,st,base64.b64encode(f.read_bytes()).decode(),rng)
    js='\n'.join((ROOT/'src'/n).read_text() for n in('core.js','exercises.js','app.js'))
    h=(ROOT/'src/shell.html').read_text()
    h=h.replace('/*CSS*/',faces+css).replace('/*DATA*/',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')).replace('/*JS*/',js)
    (ROOT/'index.html').write_text(h); print('index.html',len(h.encode())//1024,'KB')
