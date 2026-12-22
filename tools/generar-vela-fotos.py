#!/usr/bin/env python3
"""Ocho Capitales · las otras velas y las dos fotos de «Enciende la vela», a la resolución de un móvil de hoy.
vela-cirio.webp: un cirio encendido y entero, para las velas del paso vistas de cerca (assets/vela.js, OTRAS); sale de vela-cera-luz.webp.
vela-paso-molde.webp: el contorno del paso de Almería, para recortarlo de su foto en el navegador (assets/vela.js, MOLDE).
vela-almeria.webp y vela-sevilla(-m).webp: las mismas fotos que c-almeria y c-sevilla, desde su original, sin ruido de color y afiladas
solo donde hay dibujo. Originales (autor y licencia, en site/data/imagenes.json, «capitales»): guardar en CARPETA como almeria.jpg y sevilla.jpg.
Uso: python3 tools/generar-vela-fotos.py CARPETA   (pide numpy, scipy y Pillow)"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G
D = os.path.dirname(os.path.abspath(__file__)) + '/../site/assets/img/'
# un cirio: la parte de arriba es la vela grande; el resto, el mismo cilindro de cera hasta que se pierde abajo
s=np.asarray(Image.open(D+'vela-cera-luz.webp').convert('RGBA'),np.float32)/255
esc=240/395; W=round(470*esc); im=np.asarray(Image.fromarray((s*255).astype(np.uint8)).resize((W,round(1260*esc)),Image.LANCZOS),np.float32)/255
cx=236*esc; r=120.; Hc=1780; top=82*esc
out=np.zeros((Hc,W,4),np.float32); yy,xx=np.mgrid[0:Hc,0:W].astype(np.float32)
u=(xx+.5-cx)/r; al=np.clip((1-np.abs(u))*r+.5,0,1)*(yy>top+80)
h=(yy-top)/r/2                                   # en anchos de vela
bri=.66+.34*np.exp(-h/2.3); lam=np.sqrt(np.clip(1-u*u,0,1)); som=.50+.50*lam**.8+.06*np.exp(-((u+.35)/.22)**2)
rg=np.random.default_rng(5); tex=1+.014*G(rg.normal(size=(Hc,W)),(30,3))/G(rg.normal(size=(Hc,W)),(30,3)).std()*.5
c1=np.array([1.,.70,.36]); c2=np.array([.98,.50,.22]); k=np.clip(h/4,0,1)[...,None]
col=(c1*(1-k)+c2*k)*(bri*som*tex)[...,None]
n=im.shape[0]; T=im.copy(); mez=np.clip((yy[:n]-top-85)/260,0,1); mez=mez*mez*(3-2*mez)
tinte=np.array([1.,.86,.66]); a=T[...,3]*(1-mez); base=np.dstack([col,al]); 
A=al.copy(); C=col.copy(); A[:n]=np.where(yy[:n]<top+81,T[...,3],np.maximum(al[:n],T[...,3]*(1-mez))); C[:n]=col[:n]*mez[...,None]+T[...,:3]*tinte*(1-mez)[...,None]
f=np.clip((Hc-yy)/620,0,1); A*=f*f*(3-2*f)  # abajo se pierde entre las flores y la plata del paso
o=Image.fromarray((np.clip(np.dstack([C,A]),0,1)*255).astype(np.uint8)); o.save(D+'vela-cirio.webp',quality=80,method=6,alpha_quality=85); print(o.size,cx,top,os.path.getsize(D+'vela-cirio.webp'))

def nitida(f,w,quien,k,q):
    im=Image.open(f'{sys.argv[1]}/{f}').convert('RGB'); h=round(im.height*w/im.width); a=np.asarray(im.convert('YCbCr'),np.float32)
    a=np.dstack([a[...,0],G(a[...,1],1.6),G(a[...,2],1.6)])                       # fuera el ruido de color
    b=np.dstack([np.asarray(Image.fromarray(a[...,i]).resize((w,h),Image.LANCZOS)) for i in range(3)]); y=b[...,0]
    d1,d2=y-G(y,.9),y-G(y,2.4); borde=np.clip((np.abs(G(y,.7)-G(y,2.2))-1.2)/5,0,1); borde=G(borde,1)  # se afila donde hay dibujo, no el grano del cielo
    y=y-d1*.75*(1-borde)+(d1*.8+d2*.45)*k*borde; b[...,0]=y
    r=Image.fromarray(np.clip(b,0,255).astype(np.uint8),'YCbCr').convert('RGB'); s=f'{D}{quien}.webp'; r.save(s,quality=q,method=6); print(s,r.size,os.path.getsize(s)//1024,'KB')
nitida('almeria.jpg',1448,'vela-almeria',1.0,64)
nitida('sevilla.jpg',2560,'vela-sevilla',.7,66); nitida('sevilla.jpg',2240,'vela-sevilla-m',.7,64)

# el contorno del paso, a mano, en un recorte de la foto de 1300 px de ancho que empieza en (60, 850); entre los brazos de los candelabros, lo que brilla
P=[(40,890),(60,800),(90,740),(125,700),(105,650),(130,600),(165,570),(160,535),(235,545),(248,490),(205,440),(140,390),(138,345),(155,320),(152,275),(190,255),(188,222),(250,218),(278,178),(338,175),(345,225),(362,235),(368,262),(420,265),(424,290),(470,300),(480,272),(505,272),(512,293),(532,295),(545,325),(562,320),(562,270),(585,270),(588,295),(612,295),(640,210),(622,180),(625,150),(690,122),(745,150),(735,185),(762,265),(785,265),(785,210),(850,208),(866,250),(888,275),(870,145),(932,145),(935,195),(972,195),(978,235),(1048,235),(1048,310),(1062,370),(1030,430),(985,450),(1010,480),(1040,530),(1080,640),(1070,690),(1050,730),(1075,820),(1085,895),(1170,915),(1170,935),(0,935),(0,885)]
HUECOS=[[(130,170),(385,170),(400,300),(385,470),(372,560),(300,560),(300,490),(240,500),(130,400)],[(1062,230),(1062,400),(1000,450),(935,470),(945,330),(985,230)],[(440,270),(560,262),(560,330),(500,300)],[(620,115),(750,115),(752,175),(705,170),(665,180),(630,260),(612,290)]]
MX,MY,MW,MH=40,900,860,610; e=904/1300; f=1448/1024; im=np.asarray(Image.open(D+'vela-almeria.webp').convert('RGB'),np.float32)/255; H,W=im.shape[:2]
def poli(q):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon([((60+x*e)*f,(850+y*e)*f) for x,y in q],fill=255); return np.asarray(m,np.float32)/255
M=G(poli(P),2.2); hue=G(np.max([poli(q) for q in HUECOS],0),3); lz=im.max(2); br=np.clip((G(lz,.8)-np.maximum(G(lz,14),.30)*1.12+.03)/.14,0,1); br=np.maximum(br,np.clip((G(lz,1.2)-.55)/.15,0,1)); M*=1-hue*(1-G(br,.8))
yy=np.arange(H)/f; M*=np.clip((850+935*e-yy)/26,0,1)[:,None]
c=Image.fromarray((np.clip(M,0,1)*255).astype(np.uint8)).crop([round(v*f) for v in (MX,MY,MX+MW,MY+MH)]); o=Image.new('RGBA',c.size,(0,0,0,0)); o.putalpha(c); o.save(D+'vela-paso-molde.webp',quality=40,method=6,alpha_quality=60); print(o.size,os.path.getsize(D+'vela-paso-molde.webp')//1024,'KB')
