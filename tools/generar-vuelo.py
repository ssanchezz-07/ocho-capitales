#!/usr/bin/env python3
"""Ocho Capitales · el suelo de una capital y de Andalucía de noche, para el vuelo de «Enciende la vela» (assets/vela-vuelo.js).
Escribe vuelo-CAPITAL-00..14.webp: 15 mapas cuadrados vistos desde arriba y centrados en la misma calle; cada uno abarca el doble que el
anterior (de 250 m a 4.096 km a cada lado), y vuelo-CAPITAL.bin: dónde acaba la cámara, las casas de alrededor y las farolas más cercanas.
Mismas fuentes y mismas luces que tools/generar-orbita.py: farolas a lo largo de las calles reales (OpenStreetMap, teselas de OpenFreeMap),
que brillan lo que ahí ve la NASA («Black Marble» 2016). Los datos de Andalucía los deja hechos ese programa en la carpeta de trabajo.
Uso: python3 tools/generar-vuelo.py <carpeta de trabajo> <carpeta de salida> CAPITAL    Pide además mapbox_earcut y shapely."""
import glob, importlib.util, math, os, re, struct, sys
import mapbox_earcut as earcut, mapbox_vector_tile, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G, map_coordinates
from shapely.geometry import Polygon
from shapely.ops import unary_union
esp=importlib.util.spec_from_file_location('orbita',os.path.join(os.path.dirname(os.path.abspath(__file__)),'generar-orbita.py')); o=importlib.util.module_from_spec(esp); esp.loader.exec_module(o)
TR,SAL=o.TR,o.SAL
# el centro de cada una: una calle por la que pasan sus cofradías
CENTRO={'almeria':(-2.4640,36.8405),'cadiz':(-6.2955,36.5330),'cordoba':(-4.7775,37.8838),'granada':(-3.5963,37.1727),'huelva':(-6.9490,37.2575),'jaen':(-3.7890,37.7665),'malaga':(-4.4217,36.7190),'sevilla':(-5.9945,37.3905)}
CAP=sys.argv[3]; C0=CENTRO[CAP]
R=6371.; n0=o.ecef(*C0,1.); este=np.array([-math.sin(math.radians(C0[0])),math.cos(math.radians(C0[0])),0]); norte=np.cross(n0,este)
def plano(lo,la): v=o.ecef(lo,la,1.); z=v@n0; return R*(v@este)/z,R*(v@norte)/z,z      # km al este y al norte, proyección gnomónica
def vuelta(x,y): v=n0*R+x[...,None]*este+y[...,None]*norte; v/=np.linalg.norm(v,axis=-1,keepdims=True); return np.degrees(np.arctan2(v[...,1],v[...,0])),np.degrees(np.arcsin(v[...,2]))
N=1024
def cerca():
    caja=(C0[0]-.075,C0[1]-.055,C0[0]+.075,C0[1]+.055); o.baja(14,caja); x0,y1=o.xy(caja[0],caja[1],14); x1,y0=o.xy(caja[2],caja[3],14); L=[];P=[];CA=[]
    for x in range(int(x0),int(x1)+1):
        for y in range(int(y0),int(y1)+1):
            p=f'{TR}/osm/14-{x}-{y}.pbf'; l,po=o.lee(p); L.append(l); P+=po
            for f in mapbox_vector_tile.decode(open(p,'rb').read()).get('building',{}).get('features',[]):
                g=f['geometry']; al=float(f['properties'].get('render_height') or 9)
                for q in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']] if g['type']=='Polygon' else []):
                    a=np.array(q[0],float); lo,la=o.ll((x+a[:,0]/4096)/2**14,(y+1-a[:,1]/4096)/2**14); X,Y,_=plano(lo,la); CA.append((np.c_[X,Y],al))
    A=np.concatenate(L); lo,la=o.ll(A[:,0],A[:,1]); return np.c_[lo,la,A[:,2:4]],P,CA
def nasa(lo,la):
    LI,AZ=o.fondo(); h,w=LI.shape; PL=o.PLA; px=(lo-PL[0])/(PL[2]-PL[0])*w-.5; py=(PL[3]-la)/(PL[3]-PL[1])*h-.5; c1=np.load(f'{TR}/orbita-1.npy'); li1=np.clip((c1[...,0]-.17)/.83,0,1); az1=np.clip(c1[...,2]-.8*li1,0,1); h1,w1=li1.shape
    qx=(lo+32)/60*w1-.5; qy=(62-la)/36*h1-.5; d=o.ss(0,60,px)*o.ss(0,60,w-px)*o.ss(0,60,py)*o.ss(0,60,h-py)
    return [map_coordinates(a,[py,px],order=1,mode='nearest')*d+map_coordinates(b,[qy,qx],order=1,mode='constant')*(1-d) for a,b in ((LI,li1),(AZ,az1))]
def ec(v): return [float(q) for q in (v@este,v@norte,v@n0)]
def main():
    os.makedirs(SAL,exist_ok=True); B,POLI,CASAS=cerca(); LI,_=o.fondo(); PL=o.PLA; h,w=LI.shape
    b=map_coordinates(G(LI,1.2),[(PL[3]-B[:,1])/(PL[3]-PL[1])*h-.5,(B[:,0]-PL[0])/(PL[2]-PL[0])*w-.5],order=1); B[:,2]*=.10+1.15*np.clip(b,0,1)**1.15
    A=o.lamparas(); ax,ay,az_=plano(A[:,0],A[:,1]); bx,by,_=plano(B[:,0],B[:,1]); enB=np.maximum(abs(ax),abs(ay))<4.6; sB=np.maximum(abs(bx),abs(by))<4.6   # cerca, las teselas finas; el resto, las de siempre
    X=np.r_[bx[sB],ax[~enB]]; Y=np.r_[by[sB],ay[~enB]]; F=np.r_[B[sB,2],A[~enB,2]]; T=np.r_[B[sB,3],A[~enB,3]]; LO=np.r_[B[sB,0],A[~enB,0]]; LA=np.r_[B[sB,1],A[~enB,1]]
    amb=np.array([1.,.52,.16]); cla=np.array([1.,.80,.52]); caja=o.caja(LO,LA); kB=sum(sB)
    polis=[(ag,[np.c_[plano(*o.ll(r[:,0],r[:,1]))[:2]] for r in an]) for ag,an in POLI]
    for k in range(15):
        S=.25*2**k; f=N/2/S; Z=270/S; px=(X+S)*f; py=(S-Y)*f; dn=o.ss(.6,6,S); expo=1.25*(Z/36)**(1.42 if Z>36 else 1.1)*(1 if Z>1 else Z**.12)
        g=F*expo*(caja if S>64 else 1); L=o.riega(px,py,g*(1-T),N,N)[...,None]*amb+o.riega(px,py,g*T,N,N)[...,None]*cla
        yy,xx=np.mgrid[0:N,0:N].astype(np.float32); lo,la=vuelta((xx+.5)/f-S,S-(yy+.5)/f); li,az=nasa(lo,la); ed=np.zeros((N,N),np.float32); ag=ed.copy()
        if S<=8:
            s=3; ia=Image.new('L',(N*s,N*s),0); ie=Image.new('L',(N*s,N*s),0); da,de=ImageDraw.Draw(ia),ImageDraw.Draw(ie)
            for agua,an in polis:
                for n,r in enumerate(an):
                    U=(r[:,0]+S)*f*s; V=(S-r[:,1])*f*s
                    if U.max()<0 or V.max()<0 or U.min()>N*s or V.min()>N*s: continue
                    (da if agua else de).polygon(list(zip(U,V)),fill=0 if n else 255)
            ag=np.asarray(ia.resize((N,N),Image.BOX),np.float32)/255; ed=np.asarray(ie.resize((N,N),Image.BOX),np.float32)/255
        im=(az*.55)[...,None]*np.array([.62,.50,1.05])*(1-.75*ag)[...,None]+np.array([.012,.008,.028]); ce=float(o.ss(36,300,Z))
        if S>64: im+=(np.clip(li-.12,0,1)**1.6*(1-o.caja(lo,la)))[...,None]*(amb*.55+cla*.45)
        im+=G(L,(7,7,0))*2.2*(.10+.30*ed)[...,None]*(1-.85*ag)[...,None]*(1-ce)
        if ce:
            q=(Z/36)**.62; calle=1-ed; sl=G(L,(2.6*q,2.6*q,0))*1.5+G(L,(7*q,7*q,0))*2.0; sl=1-np.exp(-sl*.8); rg=np.random.default_rng(5); te=G(rg.random((N,N)).astype(np.float32),1.2); te=(te-te.mean())/te.std()
            im+=ce*sl*(.46*calle+.05*(1+.25*te)*ed)[...,None]*np.array([1.05,.97,.86])*(1-.9*ag)[...,None]
        L=L*(1-.9*ag)[...,None]*(1-.45*ed)[...,None]; q=max(1,Z/36)**.62; cer=1-.8*float(o.ss(100,500,Z))   # las farolas de al lado van aparte (vuelo-CAPITAL.bin): son luces de verdad, no manchas en el suelo
        for s,p in ((.55,.9),(1.6,.55),(5,.30),(18,.26),(60,.22)): im+=G(L,(s*q,s*q,0))*p*cer
        im=(1-np.exp(-im*1.3))**(1/1.12); p=f'{SAL}/vuelo-{CAP}-{k:02d}.webp'; Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(p,quality=66,method=6); print(k,S,round(Z,2),os.path.getsize(p)//1024,'KB')
    # casas a menos de 1 km, en decímetros: puntos, altura y triángulos del tejado. Las de al lado, una a una; las demás, por manzanas de igual altura
    ca=[]; lejos={}
    def mete(q,al):
        q=q.simplify(8).buffer(0)
        for q in ([q] if q.geom_type=='Polygon' else getattr(q,'geoms',[])):
            if q.geom_type!='Polygon' or q.area<3000: continue
            r=np.round(np.array(q.exterior.coords)[:-1]).astype(np.int32); r=r[::-1] if not Polygon(r).exterior.is_ccw else r
            if not 2<len(r)<250 or abs(r).max()>32000: continue
            t=earcut.triangulate_float32(r.astype(np.float32),np.array([len(r)],np.uint32)); ca.append((r.astype(np.int16),int(np.clip(al*10+(abs(int(r[0,0])*7+int(r[0,1])*13)%24),30,600)),t))
    for P,al in CASAS:
        d=np.hypot(*P.mean(0))
        if d>1: continue
        q=Polygon(P*1e4).buffer(0)
        if d<.22: mete(q,al)
        else: lejos.setdefault(round(al/5)*5,[]).append(q.buffer(6))
    for al,L in lejos.items():
        u=unary_union(L).simplify(14)
        for q in getattr(u,'geoms',[u]): mete(q,al)
    ca.sort(key=lambda c:float(np.hypot(*c[0].mean(0))))
    d=np.hypot(X,Y); i=np.where(d<4.5)[0]; i=i[np.argsort(d[i])][:26000]
    with open(f'{SAL}/vuelo-{CAP}.bin','wb') as s:
        for v in ('m','pc'):   # la cámara de la vista final: sitio (km al este, norte y arriba), hacia dónde mira, su arriba, su derecha y media altura
            c=o.Cam(v); s.write(np.array([*ec(c.O-n0*R),*ec(c.F),*ec(c.U),*ec(c.de),float(c.T)],'<f4').tobytes())
        s.write(struct.pack('<HH',len(ca),len(i)))
        s.write(np.array([[len(r),a,len(t)//3] for r,a,t in ca],'<u2').tobytes()); s.write(np.concatenate([r for r,_,_ in ca]).astype('<i2').tobytes())
        s.write(np.c_[np.round(X[i]*6000),np.round(Y[i]*6000)].astype('<i2').tobytes()); s.write(np.c_[np.clip(F[i]*90,8,255),np.clip(T[i]*255,0,255)].astype(np.uint8).tobytes()); s.write(np.concatenate([t for _,_,t in ca]).astype(np.uint8).tobytes())
    print(len(ca),'casas',len(i),'farolas',os.path.getsize(f'{SAL}/vuelo-{CAP}.bin')//1024,'KB')
main()
