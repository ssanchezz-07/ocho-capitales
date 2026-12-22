#!/usr/bin/env python3
"""Ocho Capitales · las otras velas y la foto de «Enciende la vela».
vela-cirio.webp: un cirio encendido y entero, para las velas del paso vistas de cerca (assets/vela.js, OTRAS); sale de vela-cera-luz.webp.
vela-granada.webp: Nuestra Señora de la Victoria por una calle de Granada, de noche (Wikimedia Commons; autor y licencia, en Créditos).
vela-granada-tejados.webp: la parte de arriba de la misma foto con el cielo recortado, y las fachadas continuadas hasta su alero. Por ese hueco se
ve la ciudad (assets/vela-vuelo.js) cuando la cámara sube. Bajar la foto a 1920 px de ancho y guardarla en CARPETA como palio.jpg.
Las de las otras siete capitales, tools/generar-vela-capitales.py. Uso: python3 tools/generar-vela-fotos.py CARPETA   (pide numpy, scipy y Pillow)"""
import io, os, sys
import numpy as np
from PIL import Image, ImageCms, ImageDraw
from scipy.ndimage import binary_dilation, binary_fill_holes, binary_opening, gaussian_filter as G, label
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
c1=np.array([1.,.86,.67]); c2=np.array([.90,.68,.52]); k=np.clip(h/4,0,1)[...,None]
col=(c1*(1-k)+c2*k)*(bri*som*tex)[...,None]
n=im.shape[0]; T=im.copy(); T[...,:3]=T[...,:3]*.35+(T[...,:3].max(2)**.8)[...,None]*np.array([1.,.89,.70])*.65; mez=np.clip((yy[:n]-top-85)/260,0,1); mez=mez*mez*(3-2*mez)
tinte=np.array([1.,.93,.82]); a=T[...,3]*(1-mez); base=np.dstack([col,al]); 
A=al.copy(); C=col.copy(); A[:n]=np.where(yy[:n]<top+81,T[...,3],np.maximum(al[:n],T[...,3]*(1-mez))); C[:n]=col[:n]*mez[...,None]+T[...,:3]*tinte*(1-mez)[...,None]
f=np.clip((Hc-yy)/620,0,1); A*=f*f*(3-2*f)  # abajo se pierde entre las flores y la plata del paso
o=Image.fromarray((np.clip(np.dstack([C,A]),0,1)*255).astype(np.uint8)); o.save(D+'vela-cirio.webp',quality=80,method=6,alpha_quality=85); print(o.size,cx,top,os.path.getsize(D+'vela-cirio.webp'))

# el palio, del original de 1920 px de ancho: a sRGB, y en claro solo lo justo
im=Image.open(sys.argv[1]+'/palio.jpg'); pf=im.info.get('icc_profile')
if pf: im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(pf)),ImageCms.createProfile('sRGB'),outputMode='RGB')
a=np.asarray(im.convert('RGB'),np.float32)/255; H,W=a.shape[:2]; guarda=lambda x,n,q,**k:(Image.fromarray((np.clip(x,0,1)*255).astype(np.uint8)).save(D+n,quality=q,method=6,**k),print(n,x.shape,os.path.getsize(D+n)//1024,'KB'))
# el cielo: lo azul y liso, unido, entre los dos aleros y el palio
B,EX=640,1000; t=a[:B]; s=G(t.mean(2),1.5); md=Image.new('L',(W,B),0); ImageDraw.Draw(md).polygon([(429,-2),(430,92),(404,97),(446,440),(384,447),(378,640),(1130,640),(1100,480),(1040,440),(1092,240),(1078,60),(1062,-2)],fill=255); md=np.asarray(md)>0
lo=.094-.040*np.clip((np.arange(W)-640)/400,0,1); m=binary_opening(md&(s>lo)&(s<lo+.085),iterations=3); e,_=label(m); m=e==np.argmax(np.bincount(e[md&m]))
m=binary_dilation(binary_fill_holes(m),iterations=1)
cielo=np.clip(G(m.astype(np.float32),1.1)*1.05,0,1)
# por encima de la foto, las dos fachadas siguen subiendo hasta su alero y se pierden en la noche: es lo que asoma cuando la cámara empieza a subir
arr=a[:EX][::-1]*.22+G(a[:14].mean(0),(1.2,0))[None]*.78; arr[-20:]+=(a[:20][::-1]-arr[-20:])*np.linspace(0,1,20)[:,None,None]; y=np.arange(-EX,0,dtype=np.float32)[:,None]; ap=np.exp(y/190.)[...,None]; arr=arr*ap+np.array([.030,.034,.050])*(1-ap)
r=Image.new('L',(W*2,EX*2),0); dr=ImageDraw.Draw(r); q=lambda L:[(x*2,(v+EX)*2) for x,v in L]
dr.polygon(q([(-9,9),(428,9),(428,-22),(404,-60),(300,-322),(296,-322),(-9,-940)]),fill=255); dr.polygon(q([(1062,9),(1060,-30),(1090,-96),(1386,-430),(1386,-520),(1929,-1000),(1929,9)]),fill=255)
al=np.asarray(r.resize((W,EX),Image.BOX),np.float32)/255; al=G(al,.9); mz=np.clip((y+26)/26,0,1); al=al*(1-mz)+(1-cielo[:1])*mz
o=np.concatenate([np.dstack([arr,al]),np.dstack([a[:B],1-cielo])]); Image.fromarray((np.dstack([1-cielo]*3)*255).astype(np.uint8)).save(sys.argv[1]+'/molde.png')
sm=G(a,(1.1,1.1,0)); dt=G(np.abs(a-sm).mean(2),2.5)[...,None]; k=np.clip((dt-.008)/.012,0,1); guarda(sm*(1-k)+a*k,'vela-granada.webp',50)   # sin el ruido de los fondos lisos, pesa menos
guarda(o,'vela-granada-tejados.webp',66,alpha_quality=80)
m=Image.open(D+'vela-granada.webp').convert('RGB'); m.resize((1600,round(m.height*1600/m.width)),Image.LANCZOS).save(D+'vela-granada-m.webp',quality=46,method=6)   # a 1600 px, para cuando pasan las ocho
