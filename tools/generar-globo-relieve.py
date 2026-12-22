#!/usr/bin/env python3
"""Ocho Capitales · relieve y luces del globo de la entrada (site/assets/img/globo-mundo.webp y globo-zona.webp).
Cada imagen es gris y lleva dos mapas planos (lon/lat): arriba, la altura del terreno; abajo, las luces de noche.
  Relieve: Terrain Tiles (Mapzen/AWS): SRTM (NASA), ETOPO1 (NOAA) y EU-DEM (Copernicus, Unión Europea).
  Luces: NASA Earth Observatory, «City Lights 2012» (Suomi NPP VIIRS), dominio público, por GIBS.
Uso: python3 tools/generar-globo-relieve.py <carpeta para las teselas> <carpeta de salida>"""
import math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
CACHE, SALIDA = sys.argv[1], sys.argv[2]  # también los usa generar-mapa-relieve.py, que importa este fichero
os.makedirs(CACHE, exist_ok=True)
ALT = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
LUZ = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg'
def tesela(a):
    n, plantilla, z, x, y = a; f = f'{CACHE}/{n}-{z}-{x}-{y}'
    if not os.path.exists(f):
        for i in range(4):
            try: d = urllib.request.urlopen(plantilla.format(z=z, x=x, y=y), timeout=30).read(); break
            except Exception:
                if i == 3: raise
        with open(f, 'wb') as s: s.write(d)
    return x, y, np.asarray(Image.open(f).convert('RGB'), dtype=np.float32)
def yt(lat, z): r = math.radians(lat); return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z
def plano(n, plantilla, z, caja, w, h, valor):
    lon0, lat0, lon1, lat1 = caja; top = 2 ** z; tope = 85.0
    x0, x1 = int((lon0 + 180) / 360 * top), min(top - 1, int((lon1 + 180) / 360 * top)); y0, y1 = int(yt(min(lat1, tope), z)), min(top - 1, int(yt(max(lat0, -tope), z)))
    M = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    with ThreadPoolExecutor(16) as e:
        for x, y, t in e.map(tesela, [(n, plantilla, z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]): M[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = valor(t)
    # de Mercator a lon/lat, con 3×3 muestras por píxel
    s = 3; lon = lon0 + (np.arange(w * s) + .5) / (w * s) * (lon1 - lon0); lat = np.clip(lat1 - (np.arange(h * s) + .5) / (h * s) * (lat1 - lat0), -tope, tope)
    X = np.clip(((lon + 180) / 360 * top - x0) * 256, 0, M.shape[1] - 1).astype(int); Y = np.clip((np.array([yt(a, z) for a in lat]) - y0) * 256, 0, M.shape[0] - 1).astype(int)
    return M[np.ix_(Y, X)].reshape(h, s, w, s).mean((1, 3))
metros = lambda t: np.maximum(0, t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768)
luz = lambda t: np.clip(t.max(-1) - np.minimum(t[..., 2], 60), 0, 255)  # sin el azul de la luna sobre el mar y la nieve
altura = lambda m, tope: np.clip((m / tope) ** .7 * 255, 0, 255)
if __name__ == '__main__':
    for nombre, caja, w, h, zh, zl, tope, q in [('globo-mundo', (-180, -90, 180, 90), 2048, 1024, 4, 4, 6000, 52), ('globo-zona', (-12, 33, 6, 46), 1024, 1024, 7, 7, 3400, 58)]:
        a, l = altura(plano('alt', ALT, zh, caja, w, h, metros), tope), np.clip((plano('luz', LUZ, zl, caja, w, h, luz) - 30) * 1.25, 0, 255)  # 30: el suelo claro de los desiertos
        Image.fromarray(np.vstack([a, l]).astype(np.uint8)).save(f'{SALIDA}/{nombre}.webp', quality=q, method=6); print(nombre, os.path.getsize(f'{SALIDA}/{nombre}.webp'))
