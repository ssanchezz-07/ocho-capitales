#!/usr/bin/env python3
"""Ocho Capitales · la Tierra de noche del globo de la entrada (site/assets/img/globo-mundo.webp, globo-europa.webp y globo-zona.webp).
Tres planos lon/lat, cada vez más finos: el mundo, Europa con el norte de África, y la península. Cada imagen es gris y lleva dos mitades:
  arriba, el suelo a la luz de la luna con sus montañas (el mar, a cero: la costa sale de la propia imagen);
  abajo, las luces de las ciudades.
  Suelo y luces: NASA Earth Observatory, «Black Marble» 2016 (Suomi NPP VIIRS), por GIBS: la misma imagen que el mapa de la portada.
  Montañas: Terrain Tiles (Mapzen/AWS): SRTM (NASA), ETOPO1 (NOAA) y EU-DEM (Copernicus, Unión Europea).
Uso: python3 tools/generar-globo-noche.py <carpeta para las teselas> <carpeta de salida> [mundo|europa|zona]   (pide numpy, scipy y Pillow)"""
import importlib.util, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
AQUI = os.path.dirname(os.path.abspath(__file__))
esp = importlib.util.spec_from_file_location('globo', AQUI + '/generar-globo-relieve.py'); gl = importlib.util.module_from_spec(esp); esp.loader.exec_module(gl)
BM = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
#          caja lon/lat (la misma que en globo.js)  ancho alto  teselas  relieve  calidad
PLANOS = {'mundo': ((-180, -90, 180, 90), 2048, 1024, 4, 4, 9.0, 42), 'europa': ((-30, 25, 50, 65), 2048, 1024, 6, 6, 7.0, 34), 'zona': ((-13, 30, 7, 46), 1600, 1280, 8, 8, 4.0, 30)}
for nombre in sys.argv[3:] or PLANOS:
    caja, w, h, za, zb, fuerza, q = PLANOS[nombre]
    alt = gl.plano('alt', gl.ALT, za, caja, w, h, gl.metros) / 1000
    c = np.dstack([gl.plano('bm', BM, zb, caja, w, h, lambda t, i=i: t[..., i]) / 255 for i in range(3)])
    # las luces: lo que tiene de más el rojo sobre el azul de la luna (así el desierto y la nieve no parecen ciudades)
    li = np.clip((c[..., 0] - .17) / .83, 0, 1)
    gy, gx = np.gradient(G(alt, .7) * fuerza); n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    az, el = np.radians(318), np.radians(42); luz = np.clip(n @ np.array([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)]), 0, 1); rel = np.clip(1 + (luz - .669) * 1.1, .35, 1.8)
    tierra = np.clip(G((alt > .001).astype(np.float32), .5) * 1.15, 0, 1)
    # y el suelo, sin ellas: de día no se ven manchas
    ciudad = 1 - np.clip(G(li, .8) * 9, 0, .999); azul = G(c[..., 2] * ciudad, 2.5) / np.maximum(G(ciudad, 2.5), 1e-4); azul = np.where(ciudad > .9, c[..., 2], azul)
    suelo = np.clip(azul * 3.2, .25, 1.15) * rel * tierra / 1.8
    im = Image.fromarray((np.clip(np.vstack([suelo, li]), 0, 1) * 255).astype(np.uint8)); f = f'{gl.SALIDA}/globo-{nombre}.webp'
    im.save(f, quality=q, method=6); print(nombre, os.path.getsize(f))
