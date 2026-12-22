#!/usr/bin/env python3
"""Ocho Capitales · de la avenida de la Constitución a Andalucía de noche vista desde la órbita (final de «Enciende la vela»).
Escribe orbita-m/-pc.webp (la vista final) y ciudad-m-1..8 / ciudad-pc-1..8.webp: la misma vista, con la misma cámara, ampliada de 700 a
2,8 veces sobre Sevilla, para que el alejamiento nunca enseñe una imagen agrandada. Móvil (m) y ordenador (pc) tienen cámaras distintas.
Las luces son farolas puestas a lo largo de las calles reales (OpenStreetMap, teselas de OpenFreeMap) y cada una brilla lo que ahí brilla la
imagen de la NASA («Black Marble» 2016, Suomi NPP VIIRS, por GIBS). Fuera del recuadro CAJA, la luz es la de la NASA tal cual.
Uso: python3 tools/generar-orbita.py <carpeta de trabajo> <carpeta de salida> [m pc]
Pide numpy, scipy, Pillow y mapbox-vector-tile; baja unos 130 MB de teselas la primera vez y las guarda. Escribe dónde cae cada capital."""
import concurrent.futures as cf, glob, importlib.util, json, math, multiprocessing as mp, os, pickle, re, sys, urllib.request
import mapbox_vector_tile, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G, map_coordinates
AQUI = os.path.dirname(os.path.abspath(__file__))
TR, SAL = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
BM = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
OSM = json.load(urllib.request.urlopen(urllib.request.Request('https://tiles.openfreemap.org/planet', headers={'User-Agent': 'generic-client/1.0'})))['tiles'][0].replace('{z}/{x}/{y}', '%d/%d/%d')
def xy(lo,la,z): n=2**z; r=math.radians(la); return (lo+180)/360*n,(1-math.asinh(math.tan(r))/math.pi)/2*n
def baja(z,caja,vale=lambda x,y:True):
    x0,y1=xy(caja[0],caja[1],z); x1,y0=xy(caja[2],caja[3],z); L=[(x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1) if vale(x,y)]
    print(z,len(L))
    def f(t):
        p=f'{TR}/osm/{z}-{t[0]}-{t[1]}.pbf'
        if os.path.exists(p): return 0
        for _ in range(3):
            try:
                d=urllib.request.urlopen(urllib.request.Request(OSM % (z, *t),headers={'User-Agent':'generic-client/1.0'}),timeout=30).read(); open(p,'wb').write(d); return len(d)
            except Exception as e: u=e
        print(t,u); return 0
    with cf.ThreadPoolExecutor(6) as ex: print(sum(ex.map(f,L))//1024,'KB')
R=6371.
VI={'m':(1100,2000,-4.75,32.5,450,74,-20.5,0),'pc':(2200,1240,-7.3,32.7,450,54,-25.5,4)}
TAM={'m':(1100,1760),'pc':(2100,1240)}
SV=(-5.9930,37.3862)  # centro: la avenida de la Constitución
PLA=(-13,32,5,46)
def ecef(lo,la,r=R): lo,la=np.radians(lo),np.radians(la); return np.stack([r*np.cos(la)*np.cos(lo),r*np.cos(la)*np.sin(lo),r*np.sin(la)],-1)
def ss(a,b,x): q=np.clip((x-a)/(b-a),0,1); return q*q*(3-2*q)
class Cam:
    def __init__(s,v):
        s.W,s.H,lo,la,alt,campo,cab,giro=VI[v]; s.O=ecef(lo,la,R+alt); up=s.O/np.linalg.norm(s.O); est=np.array([-np.sin(np.radians(lo)),np.cos(np.radians(lo)),0]); nor=np.cross(up,est)
        g=np.radians(giro); fr=nor*np.cos(g)+est*np.sin(g); s.de=est*np.cos(g)-nor*np.sin(g); p=np.radians(cab); s.F=fr*np.cos(p)+up*np.sin(p); s.U=up*np.cos(p)-fr*np.sin(p); s.T=np.tan(np.radians(campo/2))
    def pon(s,lo,la): # px de la vista entera
        V=ecef(lo,la)-s.O; z=V@s.F; return V@s.de/z/s.T*s.H/2+s.W/2, s.H/2-V@s.U/z/s.T*s.H/2
    def suelo(s,x,y):
        u=(x-s.W/2)/(s.H/2)*s.T; v=(s.H/2-y)/(s.H/2)*s.T; D=s.F+u[...,None]*s.de+v[...,None]*s.U; D/=np.linalg.norm(D,axis=-1,keepdims=True)
        b=D@s.O; t=-b-np.sqrt(np.maximum(b*b-(s.O@s.O-R*R),0)); n=(s.O+D*t[...,None])/R
        return np.degrees(np.arctan2(n[...,1],n[...,0])),np.degrees(np.arcsin(np.clip(n[...,2],-1,1)))
CAJA=(-9.55,35.05,-.65,40.85)
def caja(lo,la,f=.5): return ss(CAJA[0],CAJA[0]+f,lo)*ss(-CAJA[2],-CAJA[2]+f,-lo)*ss(CAJA[1],CAJA[1]+f,la)*ss(-CAJA[3],-CAJA[3]+f*1.6,-la)
def fondo():
    if os.path.exists(f'{TR}/fondo.npy'): return np.load(f'{TR}/fondo.npy')
    c=np.load(f'{TR}/orbita-0.npy'); li=np.clip((c[...,0]-.17)/.83,0,1); az=np.clip(c[...,2]-.8*li,0,1); w=(li<.02).astype(np.float32); w=(G(w,1.5)>.97).astype(np.float32); r=az*w; peso=w.copy()
    for s in (3,9,27): # bajo las luces no se ve el suelo: se rellena con el de alrededor
        k=np.clip(1-peso,0,1); a,b=G(az*w,s),G(w,s); m=np.clip(b*3,0,1)*k; r+=a/np.maximum(b,1e-4)*m; peso+=m
    o=np.stack([li,G(r,.8)]); np.save(f'{TR}/fondo.npy',o); return o
def ll(mx,my): return mx*360-180,np.degrees(np.arctan(np.sinh(np.pi*(1-2*my))))
def lamparas():
    if os.path.exists(f'{TR}/lam2.npy'): return np.load(f'{TR}/lam2.npy')
    A=np.load(f'{TR}/lamparas.npy'); lo,la=ll(A[:,0],A[:,1]); k=.0011
    i=((lo+8)/k).astype(int); j=((la-35.5)/k*1.26).astype(int); g=np.zeros((i.max()+20,j.max()+20),np.float32); np.add.at(g,(i,j),A[:,4]*1.0+.25); d=G(g,2.2)[i,j]   # lo urbano: donde hay muchas calles juntas
    rg=np.random.default_rng(3); vive=rg.random(len(lo))<ss(.25,1.5,d)
    out=np.c_[lo,la,A[:,2]*(.55+.45*ss(.6,3,d)),A[:,3]][vive]
    LI,_=fondo(); h,w=LI.shape; v=map_coordinates(G(LI,1.2),[(PLA[3]-out[:,1])/(PLA[3]-PLA[1])*h-.5,(out[:,0]-PLA[0])/(PLA[2]-PLA[0])*w-.5],order=1); out[:,2]*=.10+1.15*np.clip(v,0,1)**1.15  # cada farola, lo que ahí ve la NASA
    out=out.astype(np.float32); np.save(f'{TR}/lam2.npy',out); return out
def riega(X,Y,f,W,H):
    im=np.zeros((H+2)*(W+2),np.float32); o=(X>0)&(Y>0)&(X<W)&(Y<H); X,Y,f=X[o]-.5,Y[o]-.5,f[o]; x0=np.floor(X).astype(int); y0=np.floor(Y).astype(int); fx,fy=X-x0,Y-y0
    for dx,dy,w in ((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)): im+=np.bincount((y0+dy+1)*(W+2)+x0+dx+1,weights=w*f,minlength=len(im)).astype(np.float32)
    return im.reshape(H+2,W+2)[1:-1,1:-1]
def pinta(v,Z,expo,sal,q=80,suelo=1.0,s2=1):
    cam=Cam(v); W,H=TAM[v]; W=round(W*s2);H=round(H*s2); e=Z*W/cam.W; cx,cy=cam.pon(*SV)
    A=lamparas(); X,Y=cam.pon(A[:,0],A[:,1]); X=(X-cx)*e+W/2; Y=(Y-cy)*e+H/2
    amb=np.array([1.,.52,.16]); cla=np.array([1.,.80,.52]); col=np.zeros((H,W,3),np.float32); f=A[:,2]*expo
    a=riega(X,Y,f*(1-A[:,3]),W,H); b=riega(X,Y,f*A[:,3],W,H); L=a[...,None]*amb+b[...,None]*cla
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); lo,la=cam.suelo((xx+.5-W/2)/e+cx,(yy+.5-H/2)/e+cy)
    LI,AZ=fondo(); h,w=LI.shape; px=(lo-PLA[0])/(PLA[2]-PLA[0])*w-.5; py=(PLA[3]-la)/(PLA[3]-PLA[1])*h-.5
    li,az=[map_coordinates(k,[py,px],order=1) for k in (LI,AZ)]
    return cam,W,H,e,cx,cy,L,li,az
def acaba(L,W,H,base,sal,q,halos=((.55,.9),(1.6,.55),(5,.30),(18,.26),(60,.22)),expo=1.3):
    im=base.copy()
    for s,k in halos: im+=G(L,(s,s,0))*k
    im=1-np.exp(-im*expo); im=im**(1/1.12); rg=np.random.default_rng(1); im+=(rg.random((H,W,1))-.5)*.012
    I=Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)); I.save(sal+'.webp',quality=q,method=6); print(sal,os.path.getsize(sal+'.webp')//1024,'KB'); return I
def ciudad(v,Z,expo,sal,q=78,edif=True,s2=1):
    cam,W,H,e,cx,cy,L,li,az=pinta(v,Z,expo*s2*s2,sal,s2=s2)
    cerca=float(ss(36,300,Z)); agua=np.zeros((H,W),np.float32); ed=np.zeros((H,W),np.float32)
    if edif:
        s=2; ia=Image.new('L',(W*s,H*s),0); ie=Image.new('L',(W*s,H*s),0); da,de=ImageDraw.Draw(ia),ImageDraw.Draw(ie)
        for k,(ag,anillos) in enumerate(pickle.load(open(f'{TR}/poli.pkl','rb'))):
            for n,r in enumerate(anillos):
                X,Y=cam.pon(*ll(r[:,0],r[:,1])); X=((X-cx)*e+W/2)*s; Y=((Y-cy)*e+H/2)*s
                if X.max()<0 or Y.max()<0 or X.min()>W*s or Y.min()>H*s: continue
                (da if ag else de).polygon(list(zip(X,Y)),fill=0 if n else 255)
        agua=np.asarray(ia.resize((W,H),Image.BOX),np.float32)/255; ed=np.asarray(ie.resize((W,H),Image.BOX),np.float32)/255
    luzsuelo=G(L,(7,7,0))*2.2
    base=(az*.55)[...,None]*np.array([.62,.50,1.05])*(1-.75*agua)[...,None]+np.array([.012,.008,.028])
    base+=luzsuelo*(.10+.30*ed)[...,None]*(1-.85*agua)[...,None]*(1-cerca)
    if cerca: # de cerca se ve el suelo de las calles, encendido por sus farolas, entre tejados casi a oscuras
        q=(Z/36)**.62; calle=G(1-ed,(.8*q,.8*q)); sl=G(L,(4.5*q,4.5*q,0))*1.5+G(L,(12*q,12*q,0))*2.2; sl=1-np.exp(-sl*.9); rg=np.random.default_rng(5); te=G(rg.random((H,W)).astype(np.float32),1.2); te=(te-te.mean())/te.std()
        base+=cerca*sl*(.52*calle+.075*(1+.25*te)*ed)[...,None]*(1-.9*agua)[...,None]
    L=L*(1-.9*agua)[...,None]*(1-.45*ed)[...,None]
    return acaba(L,W,H,base,sal,q,tuple((s*s2*max(1,Z/36)**.62,k) for s,k in ((.55 if s2==1 else .42,.9),(1.6,.55),(5,.30),(18,.26),(60,.22))))  # muy de cerca, cada farola es una luz redonda

def baja13():  # el resto, solo donde la NASA ve luz
    c=np.load(f'{TR}/orbita-0.npy',mmap_mode='r'); h,w=c.shape[:2]
    def lonlat(x,y): n=2**13; return x/n*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n))))
    def hay(x,y):
        a,b=lonlat(x,y),lonlat(x+1,y+1); i0,i1=[int((v-PLA[0])/(PLA[2]-PLA[0])*w) for v in (a[0],b[0])]; j0,j1=[int((PLA[3]-v)/(PLA[3]-PLA[1])*h) for v in (a[1],b[1])]; return c[j0:j1+1,i0:i1+1,0].max()>.5
    baja(13,(-9.6,35.0,-.6,40.9),hay)
# clase: (separación entre farolas en m, fuerza, tono 0 ámbar .. 1 claro)
C={'motorway':(42,1.5,.55),'trunk':(38,1.6,.6),'primary':(30,2.0,.62),'secondary':(30,1.5,.5),'tertiary':(30,1.15,.35),'minor':(29,.8,.16),'service':(48,.4,.3),'path':(40,.32,.12)}
def lee(p):
    z,x,y=map(int,re.findall(r'(\d+)-(\d+)-(\d+)\.pbf',p)[0]); t=mapbox_vector_tile.decode(open(p,'rb').read()); n=2**z; out=[]; poli=[]
    rg=np.random.default_rng(x*7919+y); mpp=40075017/n/4096*.795
    for f in t.get('transportation',{}).get('features',[]):
        k=f['properties'].get('class'); 
        if k not in C or f['properties'].get('brunnel')=='tunnel': continue
        s,b,tono=C[k]; g=f['geometry']; L=g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']] if g['type']=='LineString' else []
        for l in L:
            a=np.array(l,float); d=np.hypot(*np.diff(a,axis=0).T)*mpp; q=np.r_[0,np.cumsum(d)]
            if q[-1]<4: continue
            u=np.arange(rg.random()*s,q[-1],s); u=u+rg.normal(0,s*.09,len(u)); px=np.interp(u,q,a[:,0]); py=np.interp(u,q,a[:,1]); o=(px>=0)&(px<4096)&(py>=0)&(py<4096)
            px,py=px[o],py[o]; m=len(px); out.append(np.c_[(x+px/4096)/n,(y+1-py/4096)/n,b*np.exp(rg.normal(0,.35,m)),np.clip(tono+rg.normal(0,.16,m),0,1),np.full(m,k in('minor','path','service'))])
    if z==14:
        for f in t.get('building',{}).get('features',[])+[dict(g,agua=1) for g in t.get('water',{}).get('features',[])]:
            g=f['geometry']
            for P in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']] if g['type']=='Polygon' else []):
                poli.append(('agua' in f,[np.c_[(x+np.array(r)[:,0]/4096)/n,(y+1-np.array(r)[:,1]/4096)/n] for r in P]))
    return (np.concatenate(out) if out else np.zeros((0,5))),poli
def reparte():
    F14=sorted(glob.glob(f'{TR}/osm/14-*')); F13=sorted(glob.glob(f'{TR}/osm/13-*')); S={tuple(map(int,re.findall(r'14-(\d+)-(\d+)',p)[0])) for p in F14}
    def dentro(p): a=tuple(map(int,re.findall(r'13-(\d+)-(\d+)\.',p)[0])); return all((a[0]*2+i,a[1]*2+j) in S for i in (0,1) for j in (0,1))
    with mp.Pool() as P: r=P.map(lee,F14+[p for p in F13 if not dentro(p)],chunksize=8)
    np.save(f'{TR}/lamparas.npy',np.concatenate([a for a,_ in r])); pickle.dump([p for _,q in r for p in q],open(f'{TR}/poli.pkl','wb'))
def orbita(v,f=1.2,q=74,expo=.05):
    cam=Cam(v); W0,H0=cam.W,cam.H; W,H=round(W0*f),round(H0*f); O=cam.O
    y,x=np.mgrid[0:H,0:W].astype(np.float32); u=(x+.5-W/2)/(H/2)*cam.T; w=(H/2-y-.5)/(H/2)*cam.T
    D=cam.F+u[...,None]*cam.de+w[...,None]*cam.U; D/=np.linalg.norm(D,axis=-1,keepdims=True); b=D@O; disc=b*b-(O@O-R*R); toca=disc>0; t=np.where(toca,-b-np.sqrt(np.maximum(disc,0)),0)
    n=(O+D*t[...,None])/R; lat=np.degrees(np.arcsin(np.clip(n[...,2],-1,1))); lon=np.degrees(np.arctan2(n[...,1],n[...,0]))
    LI,AZ=fondo(); c1=np.load(f'{TR}/orbita-1.npy'); li1=np.clip((c1[...,0]-.17)/.83,0,1); az1=np.clip(c1[...,2]-.8*li1,0,1); li=np.zeros((H,W),np.float32); az=li.copy(); falta=toca.copy()
    for (a,b0,c0,d0),I,A in ((PLA,LI,AZ),((-32,28,26,62),li1,az1)):
        h,w2=I.shape; px=(lon-a)/(c0-a)*w2-.5; py=(d0-lat)/(d0-b0)*h-.5; d=falta&(px>1)&(py>1)&(px<w2-2)&(py<h-2)
        for o,i in ((li,I),(az,A)): o[d]=map_coordinates(i,[py[d],px[d]],order=1)
        falta&=~d
    lejos=np.exp(-np.maximum(t-500,0)/1500); mira=np.clip(-(D*n).sum(-1),0,1); aire=np.exp(-mira/.16)*toca
    amb=np.array([1.,.55,.19]); cla=np.array([1.,.82,.55]); L=lamparas(); X,Y=cam.pon(L[:,0],L[:,1]); g=L[:,2]*caja(L[:,0],L[:,1])*expo/f**2*1.2
    a,b2=riega(X*f,Y*f,g*(1-L[:,3]),W,H),riega(X*f,Y*f,g*L[:,3],W,H); lz=np.minimum(a+b2,3.)/np.maximum(a+b2,1e-6); col=(a*lz)[...,None]*amb+(b2*lz)[...,None]*cla
    fu=1-caja(lon,lat)*toca; col+=(np.clip(li-.12,0,1)**1.6*fu*toca*1.0)[...,None]*(amb*.55+cla*.45)
    col*=(.40+.60*lejos)[...,None]
    im=az[...,None]*np.array([.62,.50,1.05])*.70*(lejos*.8+.2)[...,None]*toca[...,None]+np.array([.012,.008,.028])
    for s,k in ((.5,.95),(1.5,.42),(5,.22),(16,.20),(46,.20)): im+=G(col,(s*f/1.2,s*f/1.2,0))*k
    dm=np.sqrt(np.maximum(O@O-b*b,0))-R; dm=np.where(toca,0,dm); cielo=~toca
    im+=(aire*.30)[...,None]*np.array([.30,.27,.72])+(np.exp(-dm/26)*cielo)[...,None]*np.array([.26,.24,.66])*.62+(np.exp(-((dm-86)/17)**2)*cielo)[...,None]*np.array([.62,.44,.26])*.13+(np.exp(-dm/95)*cielo)[...,None]*np.array([.12,.08,.26])*.5
    rg=np.random.default_rng(8); es=np.zeros((H,W),np.float32); N=int(W0*H0/2600); es[(rg.integers(0,H0,N)*f).astype(int),(rg.integers(0,W0,N)*f).astype(int)]=rg.random(N)**7+.05; es=es*(cielo&(dm>60))*(1-np.exp(-np.maximum(dm-60,0)/160)); im+=(G(es,.75)*3.2)[...,None]*np.array([.95,.92,1.])
    im=1-np.exp(-im*1.35); im=im**(1/1.12); im+=(rg.random((H,W,1))-.5)*.008
    I=Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)); p=f'{SAL}/orbita-{v}.webp'; I.save(p,quality=q,method=6); print(p,I.size,os.path.getsize(p)//1024,'KB')
CAP={'sevilla':(-5.99,37.39),'malaga':(-4.42,36.72),'granada':(-3.60,37.18),'cordoba':(-4.78,37.89),'cadiz':(-6.29,36.53),'huelva':(-6.95,37.26),'almeria':(-2.46,36.84),'jaen':(-3.79,37.77)}
if __name__=='__main__':
    os.makedirs(f'{TR}/osm',exist_ok=True)
    if not os.path.exists(f'{TR}/orbita-1.npy'):
        esp=importlib.util.spec_from_file_location('globo',AQUI+'/generar-globo-relieve.py'); gl=importlib.util.module_from_spec(esp); esp.loader.exec_module(gl)
        for i,(caj,w,h,z) in enumerate([(PLA,4600,4500,8),((-32,28,26,62),3000,2200,6)]):
            np.save(f'{TR}/orbita-{i}.npy',np.dstack([gl.plano('bm',BM,z,caj,w,h,lambda t,k=k:t[...,k])/255 for k in range(3)]).astype(np.float32))
    if not os.path.exists(f'{TR}/lamparas.npy'): baja(14,(-6.13,37.28,-5.82,37.50)); baja13(); reparte()
    for v in sys.argv[3:] or VI:
        cam=Cam(v); print(v,json.dumps({k:[round(float(a/b),4) for a,b in zip(cam.pon(*p),(cam.W,cam.H))] for k,p in {**CAP,'centro':SV}.items()}))
        for n,Z in enumerate((700,300,120,36,19,10,5.3,2.8),1): ciudad(v,Z,1.25*(Z/36)**(1.42 if Z>36 else 1.1),f'{SAL}/ciudad-{v}-{n}',edif=Z>9,q=52 if Z>100 else 78 if Z>20 else 74)  # VISTAS en assets/vela.js
        orbita(v,1.5 if v=='m' else 1.2)
