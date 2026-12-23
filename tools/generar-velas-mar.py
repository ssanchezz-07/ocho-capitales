#!/usr/bin/env python3
"""Ocho Capitales · dónde va cada vela de «Enciende la vela» (site/assets/img/velas.bin). Al final de la escena las velas son las luces de la vista
desde la órbita, así que se ponen donde esas luces: se leen de orbita-m/-pc.webp (tools/generar-orbita.py) y se llevan al suelo con la misma cámara.
Alrededor de la que se enciende, en el centro de Andalucía, hay más, para que de cerca parezca una candelería.
Salida: int16 este y norte (en 1/20 km) y dos bytes: luz (0 = solo se ve de cerca) y azar. De la más lejana a la más cercana a la cámara.
También escribe las cámaras finales, vistas desde esa vela, para assets/vela-mar.js. Uso: python3 tools/generar-velas-mar.py   (numpy, scipy, Pillow)"""
import os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates, binary_fill_holes, distance_transform_edt as DT
IMG=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/assets/img/'); R=6371.; LO,LA=-4.62,37.36
VI={'m':(1100,2000,-4.75,32.5,450,74,-20.5,0),'pc':(2200,1240,-7.3,32.7,450,54,-25.5,4)}   # las de generar-orbita.py
def ecef(lo,la,r=R): lo,la=np.radians(lo),np.radians(la); return np.stack([r*np.cos(la)*np.cos(lo),r*np.cos(la)*np.sin(lo),r*np.sin(la)],-1)
def ejes(lo,la): u=ecef(lo,la,1.); e=np.array([-np.sin(np.radians(lo)),np.cos(np.radians(lo)),0]); return np.stack([e,np.cross(u,e),u])
M=ejes(LO,LA); P0=ecef(LO,LA)
def cam(v):
    W,H,lo,la,alt,campo,cab,giro=VI[v]; O=ecef(lo,la,R+alt); e,n,u=ejes(lo,la); g,p=np.radians(giro),np.radians(cab); fr=n*np.cos(g)+e*np.sin(g); D=e*np.cos(g)-n*np.sin(g); F=fr*np.cos(p)+u*np.sin(p); U=u*np.cos(p)-fr*np.sin(p)
    return M@(O-P0),M@F,M@U,M@D,np.tan(np.radians(campo/2)),W/H
def tierra(e,n): return np.stack([e,n,np.sqrt(np.maximum(R*R-e*e-n*n,0))-R],-1)
S=1.; x=np.arange(-900,1000,S); y=np.arange(-650,1000,S); E,N=np.meshgrid(x,y); B=np.zeros(E.shape,np.float32)
for v in VI:
    O,F,U,D,T,a=cam(v); print(v,'O:',np.round(O,4).tolist(),'F:',np.round(F,6).tolist(),'U:',np.round(U,6).tolist(),'D:',np.round(D,6).tolist(),'T:',round(float(T),6))
    im=np.asarray(Image.open(IMG+f'orbita-{v}.webp').convert('RGB'),np.float32)/255; h,w=im.shape[:2]; l=G(np.clip(im[...,0]-.75*im[...,2]-.03,0,1),.7)
    d=tierra(E,N)-O; z=d@F; X=(d@D/z/T/a+1)/2*w-.5; Y=(1-d@U/z/T)/2*h-.5; ve=(z>0)&(X>2)&(Y>2)&(X<w-3)&(Y<h-3)&((d*(tierra(E,N)+[0,0,R])).sum(-1)<0); b=np.zeros_like(B); b[ve]=map_coordinates(l,[Y[ve],X[ve]],order=1); B=np.maximum(B,b)
rg=np.random.default_rng(8); luz=np.pad(B>.07,60); suelo=binary_fill_holes(DT(DT(~luz)<42)>41)[60:-60,60:-60]; q=np.hypot(E,N); L=[]
def pon(peso,sep,luz,n):   # al azar según peso, sin acercarse a menos de sep
    global L
    p=(peso/peso.sum()).ravel(); i=rg.choice(len(p),n,p=p); X=E.ravel()[i]+rg.uniform(-.5,.5,n)*S; Y=N.ravel()[i]+rg.uniform(-.5,.5,n)*S; s=sep.ravel()[i] if np.ndim(sep) else np.full(n,sep)
    A=np.array([a[:2] for a in L]) if L else np.zeros((0,2)); celda={}
    def k(a,b): return int(a//8),int(b//8)
    for a in A: celda.setdefault(k(*a),[]).append(a)
    for a,b,r,j in zip(X,Y,s,i):
        c=k(a,b)
        if any((a-t[0])**2+(b-t[1])**2<r*r for g in (-1,0,1) for f in (-1,0,1) for t in celda.get((c[0]+g,c[1]+f),())): continue
        celda.setdefault(c,[]).append((a,b)); L.append((a,b,luz(j)))
L=[(0.,0.,1.)]; Bf=B.ravel()
pon(np.where(B>.05,B,0)**1.0+1e-12,np.where(B>.45,2.6,3.6),lambda j:max(.02,min(1,Bf[j]*1.5)),60000); a=len(L)
pon(suelo*np.exp(-(q/70.)**2)+1e-15,2.7,lambda j:0.,9000); b=len(L)
pon(suelo*np.exp(-(q/330.)**2)+1e-15,5.2,lambda j:0.,30000); print(a,b,len(L))
L=np.array(L); L=L[np.argsort(-L[:,1],kind='stable')]; o=np.zeros(len(L),[('x','<i2'),('y','<i2'),('l','u1'),('a','u1')]); o['x']=np.round(L[:,0]*20); o['y']=np.round(L[:,1]*20); o['l']=np.round(L[:,2]*255); o['a']=rg.integers(0,256,len(L)); o.tofile(IMG+'velas.bin'); print(os.path.getsize(IMG+'velas.bin')//1024,'KB; la que se enciende:',int(np.where((L[:,0]==0)&(L[:,1]==0))[0][0]))
