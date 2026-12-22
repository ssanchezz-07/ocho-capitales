# Segundo paso del plano de Jaén, después de geocodificar.mjs y enrutar.mjs jaen (necesita la misma caché de OSM):
#   python3 tools/itinerarios/afinar-jaen.py [copia-anterior-de-jaen.json]
# La guía da un punto cada media hora y geocodificar elige el nudo de la calle más próximo al anterior, que a veces es el extremo contrario.
# Recoloca los puntos «calle» dentro de su propia calle para que el camino total sea el más corto sin saltarse ninguna, y rehace las vías
import json,math,heapq,unicodedata,re,sys
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','')
no=lambda s:''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c))
AND=re.compile(r'^(primary|secondary|tertiary|residential|pedestrian|living_street|unclassified|footway|steps|service|road|path|cycleway|trunk)(_link)?$')
def D(a,b):return math.hypot((a[0]-b[0])*110540,(a[1]-b[1])*88000)
def load(c):
  N={};G={};S={}
  for w in json.load(open(R+f'tools/itinerarios/cache/osm-{c}.json'))['elements']:
    t=w.get('tags') or {}
    if w['type']!='way' or not AND.match(t.get('highway','')):continue
    nd=w['nodes'];nm=no(t.get('name',''))
    for i,p in zip(nd,w['geometry']):N[i]=(p['lat'],p['lon'])
    for a,b in zip(nd,nd[1:]):G.setdefault(a,[]).append((b,nm));G.setdefault(b,[]).append((a,nm))
    if nm:S.setdefault(nm,set()).update(nd)
  # componente mayor
  seen=set();best=set()
  for s in G:
    if s in seen:continue
    st=[s];c_={s}
    while st:
      for m,_ in G[st.pop()]:
        if m not in c_:c_.add(m);st.append(m)
    seen|=c_
    if len(c_)>len(best):best=c_
  return N,{k:v for k,v in G.items() if k in best},{k:v&best for k,v in S.items()}
def opt(T,N,G,S,alias={}):
  near=lambda p:min(G,key=lambda n:D(N[n],p))
  STOP={'calle','de','del','la','el','los','las','plaza','san','c/','pza.','y','virgen','avenida'}
  sets=[];nms=[]
  for p in T:
    x=(p['lat'],p['lon']);n0=near(x);s={n0};nmb=''
    if p.get('como')=='calle':
      ns={m for _,m in G[n0] if m};l=no(alias.get(p['lugar'],p['lugar']))
      sc=[(sum(1 for t in re.findall(r'\w+',m) if t not in STOP and t[:5] in l),m) for m in ns]
      if sc and max(sc)[0]>0:
        nmb=max(sc)[1];s={n for n in S[nmb] if D(N[n],x)<900}
      elif re.match(r'(pz|pza|plz|plaza)',l):
        c=[m for m in S if m.startswith('plaza') and S[m] and (tk:=[t for t in re.findall(r'\w+',m) if t not in STOP]) and all(t in l for t in tk) and min(D(N[n],x) for n in S[m])<900]
        if c:nmb=max(c,key=len);s=S[nmb]
    if p.get('_set'):s=p.pop('_set');nmb=''
    if p.get('_mark'):s=p.pop('_mark')
    sets.append(s);nms.append(nmb)
  # DP por etapas con Dijkstra multiorigen
  cost={n:0 for n in sets[0]};prevs=[]
  for k in range(1,len(T)):
    dist=dict(cost);prv={};q=[(d,n) for n,d in dist.items()];heapq.heapify(q)
    while q:
      d,n=heapq.heappop(q)
      if d>dist[n]:continue
      for m,nm in G[n]:
        c=d+D(N[n],N[m])*(1 if nm and nm in(nms[k-1],nms[k]) else 1.5)
        if c<dist.get(m,1e18):dist[m]=c;prv[m]=n;heapq.heappush(q,(c,m))
    prevs.append(prv);cost={n:dist[n] for n in sets[k] if n in dist}
  end=min(cost,key=cost.get);paths=[];cur=end
  for prv in prevs[::-1]:
    P=[cur]
    while P[-1] in prv:P.append(prv[P[-1]])
    paths.append(P[::-1]);cur=P[-1]
  paths=paths[::-1];r=lambda n:[round(N[n][0],6),round(N[n][1],6)]
  tot=0
  F=[paths[0][0]];idx=[0]
  for P in paths:F+=P[1:];idx.append(len(F)-1)
  cum=[0]
  for x,y in zip(F,F[1:]):cum.append(cum[-1]+D(N[x],N[y]))
  tot=cum[-1];k=0
  while k<len(T):
    if not nms[k]:k+=1;continue
    j=k
    while j+1<len(T) and nms[j+1]==nms[k]:j+=1
    st=S[nms[k]];lo,hi=idx[k],idx[j]
    mn=idx[k-1] if k else 0;mx=len(F)-1
    if j+1<len(T):mx=idx[j+1]
    while lo>mn and F[lo-1] in st:lo-=1
    while hi<mx and F[hi+1] in st:hi+=1
    m=j-k+1
    for i in range(m):
      c=cum[lo]+(cum[hi]-cum[lo])*(i+.5)/m
      if m>1 or not nms[k].endswith('berges'):idx[k+i]=min(range(lo,hi+1),key=lambda q:abs(cum[q]-c))
    k=j+1
  for k,p in enumerate(T):
    if nms[k] or p.get('como')=='hito':p['lat'],p['lon']=r(F[idx[k]])
    p.pop('via',None)
    if k+1<len(T):
      v=[r(n) for n in F[idx[k]:idx[k+1]+1]]
      v=v[1:] if v and v[0]==[p['lat'],p['lon']] else v
      if nms[k+1] or T[k+1].get('como')=='hito':v=v[:-1]
      p['via']=v
  return round(tot),nms


f=R+'site/data/recorridos/jaen.json';J=json.load(open(f));H=J['hermandades']
g=load('jaen');N,G,S=g
al=json.load(open(R+'tools/itinerarios/alias-calles-jaen.json'))
# la cruz de guía de la Sentencia sale de San Eufrasio y recoge el paso en el Colegio Jesús y María
c=H['la-sentencia-jaen']['tramos']['cruz de guía'][0];c['lat'],c['lon']=37.763905,-3.787422
con=next(iter(S['plaza de la constitucion']));con=N[con]
il={min(S['calle reja de la capilla'],key=lambda n:D(N[n],(37.766519,-3.786508)))}  # la plaza de San Ildefonso no está en OSM
ber=S['calle arquitecto berges'];nw={min(ber,key=lambda n:N[n][1])}
for h,x in H.items():
  for n,t in x['tramos'].items():
    for p in t:
      l=no(p['lugar'])
      if p['como']=='sede':continue
      if 'ildefonso' in l:p['lat'],p['lon'],p['como']=37.766519,-3.786508,'hito';p['_set']=il
      elif re.match(r'(pz\.|pza\.|plaza)? ?constitucion',l):p['lat'],p['lon']=con;p['como']='calle'
al.update({k:'Plaza de la Constitución' for k in ['Pza. Constitución','Pz. Constitución','Plaza Constitución','Constitución','Pz. Constitución / Virgen de la Capilla']})
al['Tribuna Oficial']='Calle Campanas'
for h,n,l in [('el-perdon-jaen','cruz de guía','Arquitecto Berges (Instituto Juventud)'),('el-perdon-jaen','palio','Arquitecto Berges (inicio)'),('el-silencio-jaen','cruz de guía','Arquitecto Berges (inicio)')]:
  next(p for p in H[h]['tramos'][n] if p['lugar']==l)['_mark']=nw
next(p for p in H['el-silencio-jaen']['tramos']['palio'] if 'Cruz Roja' in p['lugar'])['_mark']=ber&S['calle de la cruz roja espanola']
al['Ramón y Cajal / Mesa']='Calle Mesa'
al.update({k:'Calle Cuatro Torres' for k in ['Cuatro Torres / Constitución','Cuatro Torres']})
g0=H['el-gran-poder-jaen']['tramos']
for t in g0.values():
  i=[p['lugar'] for p in t].index('Eduardo Arroyo (inicio)');t.insert(i,{'lugar':'Álamos','lat':37.76688,'lon':-3.79064,'como':'calle'})
for h,x in H.items():
  for n,t in x['tramos'].items():
    a,nms=opt(t,*g,al)
    print(h,n,a,'m')
for t in g0.values():
  i=[p['lugar'] for p in t].index('Álamos');q=t.pop(i);t[i-1]['via']+=[[q['lat'],q['lon']]]+q['via']
ANT=sys.argv[1] if len(sys.argv)>1 else None
if ANT:
  for h in ['el-cautivo-jaen','la-clemencia-jaen','la-buena-muerte-jaen','la-soledad-jaen']:H[h]=json.load(open(ANT))['hermandades'][h]
open(f,'w').write(json.dumps(J,ensure_ascii=False,separators=(',',':')))
