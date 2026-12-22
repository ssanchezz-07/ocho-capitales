#!/usr/bin/env python3
"""Ocho Capitales · el mapa de noche de la portada (site/assets/img/mapa-tierra.webp y mapa-luces.webp, y las de móvil, -m).
Andalucía de noche desde el espacio: imagen real de NASA Earth Observatory (Black Marble 2016, Suomi NPP VIIRS), por GIBS, con el tono
morado de la casa, el relieve suave del globo y lo de fuera de Andalucía apagado. El mar es transparente: se ve el cielo de la portada.
Las imágenes comparten encuadre: el viewBox del mapa con MX y MY alrededor (portada.css las coloca con esos mismos números).
Uso: python3 tools/generar-mapa-noche.py <carpeta para las teselas> <carpeta de salida>   (pide numpy, scipy y Pillow)"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as G
AQUI = os.path.dirname(os.path.abspath(__file__))
esp = importlib.util.spec_from_file_location('globo', AQUI + '/generar-globo-relieve.py'); gl = importlib.util.module_from_spec(esp); esp.loader.exec_module(gl)
M = json.load(open(AQUI + '/../site/data/mapa-andalucia.json')); P = M['proyeccion']
MX, MY, E = 200, 170, 1.6                     # margen (unidades del mapa) y píxeles por unidad
W, H = int((M['ancho'] + 2 * MX) * E), int((M['alto'] + 2 * MY) * E)
caja = (P['lon0'] - (MX + P['pad']) / P['sx'], P['lat1'] - (M['alto'] + MY - P['pad']) / P['sy'], P['lon0'] + (M['ancho'] + MX - P['pad']) / P['sx'], P['lat1'] + (P['pad'] + MY) / P['sy'])
BM = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
alt = gl.plano('alt', gl.ALT, 9, caja, W, H, gl.metros) / 1000
c = np.dstack([gl.plano('bm', BM, 8, caja, W, H, lambda t, i=i: t[..., i]) / 255 for i in range(3)])
def silueta(s=3):
    im = Image.new('L', (W * s, H * s), 0); d = ImageDraw.Draw(im)
    for p in M['provincias']:
        for a in p['d'].replace('Z', '').split('M'):
            if a.strip(): d.polygon([((float(x) + MX) * E * s, (float(y) + MY) * E * s) for x, y in (q.split() for q in a.replace(',', ' ').split('L'))], fill=255)
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
T = silueta(); dent = G(T, 3); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
li = np.clip((c[..., 0] - .17) / .83, 0, 1)    # las luces: lo que no es el azul de la luna sobre la tierra
gy, gx = np.gradient(G(alt, 1.0) * 16 * E); n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
az, el = np.radians(318), np.radians(42); luz = np.clip(n @ np.array([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)]), 0, 1); rel = np.clip(1 + (luz - .669) * 1.1, .35, 1.8)
mar = 1 - np.clip(G((alt > .001).astype(np.float32), 1) * 1.2, 0, 1)
sur = np.clip(((M['alto'] + MY - 25) * E - yy) / (60 * E), 0, 1)   # Marruecos se apaga antes de llegar al texto
bx, by = [np.clip(np.minimum(v, L - v) / (150 * E), 0, 1) for v, L in ((xx, W), (yy, H))]; marco = bx * bx * (3 - 2 * bx) * by * by * (3 - 2 * by)
def guarda(nombre, rgb, a, q, qa):
    im = Image.fromarray((np.clip(np.dstack([rgb, a]), 0, 1) * 255).astype(np.uint8))
    for suf, w in (('', 1680), ('-m', 1180)):
        f = f'{gl.SALIDA}/{nombre}{suf}.webp'; im.resize((w, round(H * w / W)), Image.LANCZOS).save(f, quality=q, method=6, alpha_quality=qa); print(nombre + suf, w, os.path.getsize(f))
suelo = np.array([.205, .135, .315]) * (np.clip(c[..., 2] * 3.2, .25, 1.15) * rel * (.50 + .72 * dent))[..., None]
guarda('mapa-tierra', suelo, (1 - mar) * (.55 + .45 * dent) * np.maximum(sur, dent) * marco, 45, 60)
# las luces: halo de brasa, oro y centro claro
f = (.32 + .68 * dent) * np.maximum(sur, dent) * marco
h1, h2, h3 = G(li, 5 * E) * .85 * f, G(li, 1.3) * .75 * f, li ** 1.3 * 1.15 * f
s = h1[..., None] * np.array([1, .56, .20]) + h2[..., None] * np.array([1, .68, .32]) + h3[..., None] * np.array([1, .88, .66]); a = np.clip(s.max(2), 0, 1)
guarda('mapa-luces', np.where(a[..., None] > .004, np.clip(s, 0, 1) / np.maximum(a, .004)[..., None], np.array([1, .6, .25])), a, 20, 50)
