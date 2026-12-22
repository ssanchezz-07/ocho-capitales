#!/usr/bin/env python3
"""Ocho Capitales · las fotos de «Enciende la vela», una por capital (la de Granada la hace tools/generar-vela-fotos.py).
De cada una salen vela-CAPITAL.webp (la foto, con más cielo por arriba si le falta alto para el móvil), vela-CAPITAL-tejados.webp (la parte de
arriba con el cielo recortado, para que por el hueco se vea la ciudad) y vela-CAPITAL-m.webp (pequeña, para cuando pasan las ocho seguidas).
Las fotos son de Wikimedia Commons, menos la de Cádiz, de la web de su hermandad (todas, en Créditos), y van guardadas en CARPETA como CAPITAL.jpg, al ancho que pide W o más.
Uso: python3 tools/generar-vela-capitales.py CARPETA SALIDA [CAPITAL…]   (pide numpy, scipy y Pillow)"""
import io, os, sys
import numpy as np
from PIL import Image, ImageCms, ImageDraw
from scipy.ndimage import binary_opening, gaussian_filter as G, label
# Todo en píxeles de la foto a W de ancho. alto: hasta qué fila se usa. mas: filas de cielo añadidas arriba. cielo: contorno del cielo, y umbral de
# claridad por encima del cual ya es fachada o palio. casa: lo que sigue subiendo por encima del borde de la foto. luna: va con el cielo.
K={
 'almeria':dict(W=1920,mas=500,um=.075,cielo=[(0,0),(0,330),(250,200),(420,220),(560,400),(660,480),(660,520),(1320,560),(1335,680),(1370,830),(1660,830),(1700,700),(1920,605),(1920,0)]),
 'cadiz':dict(W=1920,mas=300,um=.062,casa=[(-5,-300),(385,-300),(385,2),(-5,2)],cielo=[(385,0),(338,325),(135,368),(0,1030),(0,1640),(170,1900),(480,1900),(520,1300),(585,660),(1000,580),(1490,480),(1600,1000),(1700,1500),(1790,1790),(1920,1780),(1920,0)],
  velas=[(1020,1385,26),(1370,1155,20),(1525,1200,21),(907,1221,19),(1475,1224,22),(1379,1233,22),(1248,1241,19),(1298,1244,21),(1415,1250,21),(1504,1252,22),(1212,1257,21),(1561,1262,21),(1337,1263,23),(1257,1272,22),(990,1281,25),(1464,1285,20),(1375,1287,24),(835,1291,19),(1286,1291,24),(1513,1295,26),(737,1298,19),(908,1298,20),(756,1308,17),(1177,1309,23),(1206,1311,21),(917,1321,21),(993,1327,24),(1430,1332,26),(702,1337,22),(847,1337,20),(772,1344,21),(1332,1344,26),(932,1349,21),(1248,1349,28),(1123,1355,24),(708,1369,24),(853,1371,22),(781,1372,22),(1157,1373,24),(619,1388,21),(960,1396,23),(637,1397,24),(715,1410,23),(877,1412,19),(791,1430,24)]),
 'cordoba':dict(W=1920,mas=0,um=.30,cielo=[(0,0),(0,128),(640,140),(840,232),(850,300),(1140,300),(1145,236),(1118,128),(1185,0)]),
 'huelva':dict(W=1920,mas=0,um=0,cielo=[]),
 'jaen':dict(W=1920,mas=0,um=.05,cielo=[(1065,0),(1405,435),(1440,415),(1560,430),(1650,640),(1745,735),(1800,1000),(1840,1200),(1920,1480),(1920,0)]),
 'malaga':dict(W=1280,mas=0,um=.10,cielo=[(302,0),(303,940),(258,958),(258,985),(330,1000),(398,1040),(612,900),(780,480),(1060,325),(1280,345),(1280,0)]),
 'sevilla':dict(W=2560,mas=620,um=.115,luna=(1109,120,175),casa=[(-5,-600),(470,2),(-5,2)],cielo=[(467,0),(690,410),(790,350),(900,385),(935,520),(1130,540),(1480,680),(1490,746),(1490,1330),(1500,1573),(1590,1330),(1700,640),(1700,340),(1800,170),(1833,80),(1873,200),(1960,400),(1980,930),(2060,1400),(2466,1400),(2560,1260),(2560,0)]),
}
def limpia(s):   # ni islas de cielo dentro de una torre ni motas sueltas en el cielo
    for v in (True,False):
        e,n=label(s==v); t=np.bincount(e.ravel()); p=t<6000; p[0]=False; s=np.where(p[e],not v,s)
    return s
def noche(a):   # Huelva: la foto es de última hora de la tarde; se baja a la luz de sus propias velas y se tapa el día que asoma por los huecos
    H,W=a.shape[:2]; m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    for p in ([(1700,600),(1920,560),(1920,1500),(1840,1240),(1800,1120),(1730,960)],[(1105,700),(1150,700),(1165,1000),(1120,1000)],[(970,1140),(1050,1140),(1050,1190),(970,1200)],[(1050,1400),(1135,1530),(1110,1610),(1060,1480)],[(-5,1070),(60,1090),(30,1180),(-5,1190)]): d.polygon(p,fill=255)
    m=G(np.asarray(m,np.float32)/255,5); l=a.mean(2); m=m*np.clip((l-.45)/.2,0,1); m=G(m,1.5)[...,None]
    y=np.linspace(0,1,H)[:,None,None]; b=np.clip(a,0,1)**1.45; l=G(b.mean(2),1)[...,None]; vela=np.clip((l-.45)/.35,0,1)
    b=b*(np.array([1.,.80,.60])*(.62+.30*y)*(1-vela)+np.array([.99,.80,.56])*vela*(.80+.12*y)); return b*(1-m)+np.array([.035,.038,.060])*m
def enciende(a,velas):   # Cádiz: el viento las había apagado; se encienden todas, y la cera deja de verse amarilla de farola
    H,W=a.shape[:2]; y=a[...,1]-a[...,2]; a=a.copy(); u=np.clip((a[...,0]-.35)/.3,0,1)*np.clip(y/.2,0,1); a[...,2]+=y*.38*u; a[...,1]-=y*.10*u
    Y,X=np.mgrid[:H,:W].astype(np.float32); luz=np.zeros((H,W),np.float32); fu=np.zeros((H,W,3),np.float32)
    for x,v,w in velas:
        s=slice(max(0,v-160),v+200); t=slice(max(0,x-160),x+160); dx=X[s,t]-x; dy=v-Y[s,t]; luz[s,t]+=np.exp(-(dx**2+(dy-w*.8)**2)/(2*(w*2.2)**2))
        cera=(np.abs(dx)<w*.5)*(dy<1)*np.exp(np.minimum(dy,0)/(w*1.6)); luz[s,t]+=cera*.9
        h=w*1.75; k=np.clip((dy-w*.06)/h,0,1); an=w*.21*np.sin(np.pi*k**.62)+.01; f=np.clip((an-np.abs(dx))/1.6+.5,0,1)*(dy>w*.06)*(dy<h); f=f*(1-.35*k)
        fu[s,t]=np.maximum(fu[s,t],f[...,None]*np.array([1.,.93,.70]))
    luz=np.clip(luz,0,2.2)[...,None]; b=a*(1+luz*np.array([.34,.25,.14]))+luz*np.array([.055,.030,.008]); b=b/(1+np.maximum(b-.8,0)*.6)
    return 1-(1-np.clip(b,0,1))*(1-fu)*(1-G(fu,(4,4,0))*.5)
def hace(c,ent,sal):
    k=K[c]; im=Image.open(f'{ent}/{c}.jpg'); pf=im.info.get('icc_profile')
    if pf:
        try: im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(pf)),ImageCms.createProfile('sRGB'),outputMode='RGB')
        except ImageCms.PyCMSError: pass
    im=im.convert('RGB'); W=k['W']; im=im.resize((W,round(im.height*W/im.width)),Image.LANCZOS) if im.width!=W else im
    a=np.asarray(im,np.float32)[:k.get('alto')]/255; H=a.shape[0]; rg=np.random.default_rng(3)
    if c=='huelva': a=1-(1-np.clip(noche(a),0,1))**1.3
    if 'velas' in k: a=enciende(a,k['velas'])
    m=np.zeros((H,W),np.float32)
    if k['cielo']:
        q=Image.new('L',(W,H),0); ImageDraw.Draw(q).polygon(k['cielo'],fill=255); q=np.asarray(q)>0; l=G(a.mean(2),2.); s=q&(l<k['um'])
        s=limpia(binary_opening(s,iterations=2))
        if 'luna' in k: x,y,r=k['luna']; Y,X=np.mgrid[:H,:W]; s=limpia(s|((X-x)**2+(Y-y)**2<r*r))
        m=np.clip(G(s.astype(np.float32),1.3)*1.05,0,1)
    n=k['mas']
    if n:   # más cielo: el de la última fila, cada vez más liso y más oscuro
        t=G(a[:40].mean(0),(60,0)); y=np.arange(-n,0,dtype=np.float32)[:,None,None]; w=np.exp(y/160.); md=t[m[0]>.5].mean(0) if 'velas' in k else t.mean(0); f=t[None]*w+md*.82*(1-w); f+=G(rg.normal(size=(n,W,1)),(1,1,0))*.006
        f[-60:]+=(a[:60][::-1]-f[-60:])*(np.linspace(0,1,60)**2)[:,None,None]; mf=np.ones((n,W),np.float32)
        if 'casa' in k:
            q=Image.new('L',(W*2,n*2),0); ImageDraw.Draw(q).polygon([(x*2,(v+n)*2) for x,v in k['casa']],fill=255); q=G(np.asarray(q.resize((W,n),Image.BOX),np.float32)/255,1.2); e=G(a[:n][::-1],(2,2,0)); w=np.exp(y/240.); f=f*(1-q[...,None])+q[...,None]*(e*w*.9+np.array([.035,.033,.045])*(1-w)); mf=1-q
        a=np.concatenate([f,a]); m=np.concatenate([mf,m]); H+=n
    # sin el ruido de los fondos lisos, pesa menos
    sm=G(a,(1.2,1.2,0)); dt=G(np.abs(a-sm).mean(2),2.5)[...,None]; u=np.clip((dt-.008)/.012,0,1); a=np.clip(sm*(1-u)+a*u,0,1)
    A=360; corte=int(np.where((m>.02).any(1))[0].max()+3) if k['cielo'] else 2; corte=min(H,corte)
    y=np.arange(-A,0,dtype=np.float32)[:,None]; w=np.clip(1+y/A,0,1); w=w*w*(3-2*w); arr=G(a[:A][::-1],(9,9,0))*(.25+.75*np.exp(y/70.))[...,None]
    if c=='huelva': corte=400
    t=np.concatenate([np.dstack([arr,(1-m[:1])*w]),np.dstack([a[:corte],1-m[:corte]])])
    G8=lambda x:Image.fromarray((np.clip(x,0,1)*255+.5).astype(np.uint8)); p=G8(a); r=[]
    for img,nom,q in ((p,f'vela-{c}.webp',52),(G8(t),f'vela-{c}-tejados.webp',62),(p.resize((960,round(H*960/W)),Image.LANCZOS),f'vela-{c}-m.webp',46)):
        img.save(f'{sal}/{nom}',quality=q,method=6,alpha_quality=75); r.append(os.path.getsize(f'{sal}/{nom}')//1024)
    v=a.copy(); v[:corte]=v[:corte]*(1-m[:corte,:,None])+np.array([0,.8,.3])*m[:corte,:,None]; G8(np.clip(v,0,1)**.6).resize((500,round(H*500/W))).save(f'{ent}/{c}-molde.png') if os.access(ent,os.W_OK) else 0
    print(c,f'w: {W}, h: {H}, arriba: {-A}, corte: {corte}',r,'KB',flush=True)
if __name__=='__main__':
    for c in sys.argv[3:] or K: hace(c,sys.argv[1],sys.argv[2])
