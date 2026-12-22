#!/usr/bin/env python3
"""Ocho Capitales · Andalucía de noche vista desde la órbita (final de «Enciende la vela»: site/assets/img/orbita-m.webp y orbita-pc.webp).
Se proyecta en perspectiva, desde unos 450 km de altura sobre el mar de Alborán, la misma imagen de la NASA que el globo y el mapa
(«Black Marble» 2016, Suomi NPP VIIRS, por GIBS). El cielo, el filo del aire y el brillo de las luces se calculan aquí.
Uso: python3 tools/generar-orbita.py <carpeta para las teselas> <carpeta de salida>   (pide numpy, scipy y Pillow)
Escribe por pantalla dónde cae cada capital, en tanto por uno: lo usa site/assets/vela.js."""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates
AQUI = os.path.dirname(os.path.abspath(__file__))
esp = importlib.util.spec_from_file_location('globo', AQUI + '/generar-globo-relieve.py'); gl = importlib.util.module_from_spec(esp); esp.loader.exec_module(gl)
BM = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
CAP = {'sevilla': (-5.99, 37.39), 'malaga': (-4.42, 36.72), 'granada': (-3.60, 37.18), 'cordoba': (-4.78, 37.89), 'cadiz': (-6.29, 36.53), 'huelva': (-6.95, 37.26), 'almeria': (-2.46, 36.84), 'jaen': (-3.79, 37.77)}
# planos lon/lat: cerca, fino; lejos, hasta el horizonte
PL = [((-13, 32, 5, 46), 4600, 4500, 8), ((-32, 28, 26, 62), 3000, 2200, 6)]
#        ancho  alto  lon    lat  altura campo cabeceo  giro  calidad
VI = {'m': (1100, 2000, -4.75, 32.5, 450, 74, -20.5, 0, 74), 'pc': (2200, 1240, -7.3, 32.7, 450, 54, -25.5, 4, 74)}
R = 6371.
planos = []
for i, (caja, w, h, z) in enumerate(PL):
    f = f'{sys.argv[1]}/orbita-{i}.npy'
    if os.path.exists(f): c = np.load(f)
    else:
        c = np.dstack([gl.plano('bm', BM, z, caja, w, h, lambda t, i=i: t[..., i]) / 255 for i in range(3)]).astype(np.float32); np.save(f, c)
    planos.append((caja, c))
def ecef(lo, la, r): lo, la = np.radians(lo), np.radians(la); return np.stack([r * np.cos(la) * np.cos(lo), r * np.cos(la) * np.sin(lo), r * np.sin(la)], -1)
def ss(a, b, x): q = np.clip((x - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
for nombre in sys.argv[3:] or VI:
    W, H, lo, la, alt, campo, cab, giro, q = VI[nombre]
    O = ecef(lo, la, R + alt); up = O / np.linalg.norm(O); est = np.array([-np.sin(np.radians(lo)), np.cos(np.radians(lo)), 0]); nor = np.cross(up, est)
    g = np.radians(giro); fr = nor * np.cos(g) + est * np.sin(g); de = est * np.cos(g) - nor * np.sin(g); p = np.radians(cab)
    F = fr * np.cos(p) + up * np.sin(p); U = up * np.cos(p) - fr * np.sin(p); T = np.tan(np.radians(campo / 2))
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); u = (x + .5 - W / 2) / (H / 2) * T; v = (H / 2 - y - .5) / (H / 2) * T
    D = F + u[..., None] * de + v[..., None] * U; D /= np.linalg.norm(D, axis=-1, keepdims=True)
    b = D @ O; disc = b * b - (O @ O - R * R); toca = disc > 0; t = np.where(toca, -b - np.sqrt(np.maximum(disc, 0)), 0)
    P = O + D * t[..., None]; n = P / R; lat = np.degrees(np.arcsin(np.clip(n[..., 2], -1, 1))); lon = np.degrees(np.arctan2(n[..., 1], n[..., 0]))
    col = np.zeros((H, W, 3), np.float32); falta = toca.copy()
    for caja, c in planos:
        h, w = c.shape[:2]; px = (lon - caja[0]) / (caja[2] - caja[0]) * w - .5; py = (caja[3] - lat) / (caja[3] - caja[1]) * h - .5
        d = falta & (px > 1) & (py > 1) & (px < w - 2) & (py < h - 2)
        for i in range(3): col[..., i][d] = map_coordinates(c[..., i], [py[d], px[d]], order=1)
        falta &= ~d
    li = np.clip((col[..., 0] - .17) / .83, 0, 1); azul = np.clip(col[..., 2] - .8 * li, 0, 1)
    mira = np.clip(-(D * n).sum(-1), 0, 1); aire = np.exp(-mira / .16) * toca  # más aire cuanto más de lado
    lejos = np.exp(-np.maximum(t - 500, 0) / 1500)
    im = azul[..., None] * np.array([.62, .50, 1.05]) * .75 * (lejos * .8 + .2)[..., None] * toca[..., None] + np.array([.012, .008, .028])
    # las luces: el núcleo casi blanco y el resplandor en oro
    L = li ** 1.25 * (.45 + .55 * lejos) * toca
    im += L[..., None] * np.array([1.0, .70, .33]) * 1.5 + (L ** 2)[..., None] * np.array([.5, .55, .45])
    for s, k in ((3, .55), (10, .40), (34, .34)): im += G(L, s)[..., None] * np.array([1., .58, .25]) * k
    # el filo del aire: distancia del rayo a la superficie
    dm = np.sqrt(np.maximum(O @ O - b * b, 0)) - R; dm = np.where(toca, 0, dm)
    im += (aire * .30)[..., None] * np.array([.30, .27, .72])
    cielo = ~toca
    im += (np.exp(-dm / 26) * cielo)[..., None] * np.array([.26, .24, .66]) * .62 + (np.exp(-((dm - 86) / 17) ** 2) * cielo)[..., None] * np.array([.62, .44, .26]) * .13 + (np.exp(-dm / 95) * cielo)[..., None] * np.array([.12, .08, .26]) * .5
    rg = np.random.default_rng(8); es = np.zeros((H, W), np.float32); N = int(W * H / 2600)
    ey, ex = rg.integers(0, H, N), rg.integers(0, W, N); es[ey, ex] = rg.random(N) ** 7 * 1.0 + .05; es = es * (cielo & (dm > 60)) * (1 - np.exp(-np.maximum(dm - 60, 0) / 160))
    im += (G(es, .75) * 3.2)[..., None] * np.array([.95, .92, 1.])
    im = 1 - np.exp(-im * 1.35); im = im ** (1 / 1.12); im += (rg.random((H, W, 1)) - .5) * .008
    f = f'{sys.argv[2]}/orbita-{nombre}.webp'; Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(f, quality=q, method=6)
    r = {}
    for k, (a, b2) in CAP.items(): V = ecef(a, b2, R) - O; z = V @ F; r[k] = [round(float((V @ de / z / T * H / 2 + W / 2) / W), 4), round(float((H / 2 - V @ U / z / T * H / 2) / H), 4)]
    print(nombre, os.path.getsize(f), json.dumps(r))
