#!/usr/bin/env python3
"""Ocho Capitales · el mapa en relieve de la portada (site/assets/img/mapa-relieve.webp y mapa-luces.webp, y las de móvil, -m).
Montañas y luces reales de las ocho provincias, cada una en el color de su capital, talladas como una pieza de terciopelo que se
levanta sobre la noche. Mismas fuentes que el globo (generar-globo-relieve.py); la forma de las provincias, la de mapa-andalucia.json.
Las dos imágenes comparten encuadre: el viewBox del mapa con MARGEN alrededor (site.js las coloca con esos mismos números).
Uso: python3 tools/generar-mapa-relieve.py <carpeta para las teselas> <carpeta de salida>"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G, shift, zoom
AQUI = os.path.dirname(os.path.abspath(__file__))
esp = importlib.util.spec_from_file_location('globo', AQUI + '/generar-globo-relieve.py'); gl = importlib.util.module_from_spec(esp); esp.loader.exec_module(gl)
M = json.load(open(AQUI + '/../site/data/mapa-andalucia.json')); P = M['proyeccion']
COLOR = dict(sevilla='#5b2a86', malaga='#1f6b4a', granada='#8a2c2c', cordoba='#9a5a1a', cadiz='#1d5c8a', huelva='#2f7a86', almeria='#b0741c', jaen='#6b4a2b')
MX, MY, E = 60, 60, 1.3                       # margen (unidades del mapa) y píxeles por unidad
AW, AH = M['ancho'] + 2 * MX, M['alto'] + 2 * MY; W, H = int(AW * E), int(AH * E)
caja = (P['lon0'] - (MX + P['pad']) / P['sx'], P['lat1'] - (M['alto'] + MY - P['pad']) / P['sy'], P['lon0'] + (M['ancho'] + MX - P['pad']) / P['sx'], P['lat1'] + (P['pad'] + MY) / P['sy'])
alt = gl.plano('alt', gl.ALT, 9, caja, W, H, gl.metros); luz = np.clip((gl.plano('luz', gl.LUZ, 8, caja, W, H, gl.luz) - 40) / 215, 0, 1)
def lin(c): return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
def mascara(ds, s=3):
    im = Image.new('L', (W * s, H * s), 0); d = ImageDraw.Draw(im)
    for t in ds:
        for a in t.replace('Z', '').split('M'):
            if a.strip(): d.polygon([((float(x) + MX) * E * s, (float(y) + MY) * E * s) for x, y in (q.split() for q in a.replace(',', ' ').split('L'))], fill=255)
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
prov = {p['slug']: mascara([p['d']]) for p in M['provincias']}; T = np.clip(sum(prov.values()), 0, 1)
tierra = (G((alt > 1).astype(np.float32), 1.2)); tierra = np.maximum(np.clip((tierra - .35) / .3, 0, 1), T)
# --- la luz: rasante, del amanecer, desde arriba a la izquierda, con sombras arrojadas y valles oscuros ---
z = G(alt, .7) / 1000 * 1.0; ex = 26.0        # exageración vertical, en píxeles por km
gy, gx = np.gradient(z * ex); n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
def dif(a, e): a, e = np.radians(a), np.radians(e); return np.clip(n @ np.array([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)]), 0, 1)
sol, cielo = dif(312, 34), dif(20, 70)
sombra = np.zeros_like(z); dx, dy = np.sin(np.radians(132)), -np.cos(np.radians(132))
for i in range(1, 46): sombra = np.maximum(sombra, shift(z * ex, (dy * i, dx * i), order=1, mode='nearest') - z * ex - i * np.tan(np.radians(27)))
sombra = 1 - .55 * np.clip(G(sombra, .8) / 3, 0, 1)
hueco = np.clip((z - G(z, 14)) * 1.6, -.5, .6)  # crestas claras, valles hondos
luzT = (.16 + 1.25 * sol * sombra + .22 * cielo) * (1 + .75 * hueco)
grano = 1 + G(np.random.default_rng(8).normal(0, 1, (H, W)), .6) * .06
cima = np.clip((alt - 1200) / 1900, 0, 1)[..., None]
base = sum(prov[s][..., None] * lin(COLOR[s]) for s in prov) / np.maximum(sum(prov.values()), 1e-3)[..., None]
ap = np.array([1.0, .72, .40])
gris = base.mean(2, keepdims=True); base = gris + (base - gris) * .95  # terciopelo de noche: color hondo y luz solo en las crestas
rgb = base * .58 * ((luzT * grano) ** 1.35)[..., None] + ap * (cima ** 1.2) * (sol * sombra)[..., None] * .40 + ap * (np.clip(sol - .66, 0, 1) ** 1.6)[..., None] * .55
# el canto se ilumina por arriba y se apaga por abajo, como una pieza con grosor
borde = T - G(T, 5); rgb *= (1 - .35 * np.clip(borde * 2, 0, 1))[..., None]
# --- alrededor, la tierra vecina y el mar a oscuras, que se pierden en la noche ---
vec = np.array([.030, .012, .055]) * (.35 + 1.9 * luzT * grano)[..., None]; costa = tierra * (1 - tierra) * 4
fuera = vec * tierra[..., None]; aF = tierra * .95
lejos = np.clip(1 - (1 - G(T, 46 * E / 2)) ** 1.0, 0, 1); yy, xx = np.mgrid[0:H, 0:W]
marg = np.clip(np.minimum(np.minimum(xx, W - xx) / (70 * E), np.minimum(yy, H - yy) / (64 * E)), 0, 1); marg = marg * marg * (3 - 2 * marg)
desv = np.clip(G(T, 40 * E) * 2.1, 0, 1) * marg
# --- grosor: la pared de la pieza baja y se oscurece; debajo, resplandor dorado y sombra ---
pared = np.zeros_like(T); prof = np.zeros_like(T); GR = int(13 * E)
for i in range(GR, 0, -1): s = shift(T, (i, 0), order=0); pared = np.maximum(pared, s); prof = np.where(s > .5, i / GR, prof)
cP = np.array([.19, .10, .035])[None, None] * ((1 - prof) ** 1.6)[..., None] + np.array([.018, .006, .03])
halo = np.clip(G(T, 11 * E) * 1.5, 0, 1) * .5 * marg; som = np.clip(G(shift(T, (22 * E, 0), order=1), 9 * E), 0, 1) * .85 * marg
def sobre(c, a, c2, a2): o = a2[..., None] + a[..., None] * (1 - a2[..., None]); return (c2 * a2[..., None] + c * a[..., None] * (1 - a2[..., None])) / np.maximum(o, 1e-4), o[..., 0]
c, a = fuera / np.maximum(tierra, .02)[..., None], aF * desv
c, a = sobre(c, a, np.broadcast_to(np.array([.30, .135, .03]), c.shape), halo * .55)
c, a = sobre(c, a, np.broadcast_to(np.array([.004, .001, .008]), c.shape), som * .6)
c, a = sobre(c, a, cP, pared); c, a = sobre(c, a, rgb, T)
srgb = np.clip(c, 0, 1); srgb = np.where(c > .7, .7 + .3 * np.tanh((c - .7) / .3), srgb) ** (1 / 2.2)
def guarda(n, q, **k):
    im = Image.fromarray((np.clip(np.dstack([srgb if k.get('c') is None else k['c'], k['a']]), 0, 1) * 255).astype(np.uint8))
    for suf, w in (('', W), ('-m', 940)):
        f = f'{gl.SALIDA}/{n}{suf}.webp'; im.resize((w, round(H * w / W)), Image.LANCZOS).save(f, quality=q, method=6, alpha_quality=k.get('qa', 80)); print(n + suf, w, os.path.getsize(f))
guarda('mapa-relieve', 50, a=a)
# --- las luces de las ciudades: brasa ancha, oro y centro claro (transparente donde no hay luz) ---
l = luz * np.where(T > .5, 1, .35 * desv); b = np.clip(G(l, 9) * 1.1, 0, 1); f = np.clip(G(l, .6) * 1.02, 0, 1) ** 2.1
aL = np.clip(b * .34 + f * .9, 0, .92); k = np.clip(f * 1.7 - .15, 0, 1)[..., None]
guarda('mapa-luces', 25, qa=45, c=(np.array([1, .56, .16]) * (1 - k) + np.array([1, .94, .70]) * k), a=aL)
