#!/usr/bin/env python3
"""Ocho Capitales · las otras velas y las dos fotos de «Enciende la vela», a la resolución de un móvil de hoy.
vela-cirio.webp: un cirio encendido y entero, para las velas del paso vistas de cerca (assets/vela.js, OTRAS); sale de vela-cera-luz.webp.
vela-almeria.webp y vela-sevilla(-m).webp: las mismas fotos que c-almeria y c-sevilla, desde su original, sin ruido de color y afiladas
solo donde hay dibujo. Originales (autor y licencia, en site/data/imagenes.json, «capitales»): guardar en CARPETA como almeria.jpg y sevilla.jpg.
Uso: python3 tools/generar-vela-fotos.py CARPETA   (pide numpy, scipy y Pillow)"""
import os, sys
import numpy as np
from PIL import Image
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
