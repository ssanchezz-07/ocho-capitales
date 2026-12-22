"""Imágenes de «Enciende la vela»: recorta la vela de cera (apagada y encendida) y dibuja la llama.

Antes: node tools/generar-vela.cjs CARPETA 1100 1730   (deja vela-apagada.png y vela-encendida.png)
Uso:   python3 tools/generar-vela.py CARPETA
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

S, I = sys.argv[1], 'site/assets/img/'
for n, o in (('apagada', 'vela-cera'), ('encendida', 'vela-cera-luz')):
    Image.open(f'{S}/vela-{n}.png').crop((320, 340, 790, 1600)).save(I + o + '.webp', quality=82, alpha_quality=90, method=6)

W, H, bx, by, L = 240, 560, 120, 500, 430  # base de la llama y su alto (assets/vela.js, LLAMA)
y, x = np.mgrid[0:H, 0:W].astype(float)
t = (by - y) / L
X = (x - bx + 5 * np.sin(t * 3.2)) / L


def ss(a, b, v):
    q = np.clip((v - a) / (b - a), 0, 1)
    return q * q * (3 - 2 * q)


tt = np.clip(t + .02, 0, 1)
w = .205 * np.power(tt, .52) * np.power(1 - tt, .86) * (1 + .12 * np.exp(-((tt - .3) / .2) ** 2)) + .012 * (1 - tt)
d = np.abs(X) / np.maximum(w, 1e-4)
borde = (1 - ss(.52, 1.10, d)) * ss(-.03, .04, t) * (1 - ss(.80, 1.0, t))
nucleo = np.exp(-(d / .70) ** 2.4) * ss(.10, .40, t) * (1 - ss(.50, .97, t))
c = (borde * (.35 + .65 * ss(.04, .30, t)))[..., None] * np.array([1., .50, .12])
c += (np.exp(-(d / .85) ** 2) * borde * ss(.08, .4, t))[..., None] * np.array([.1, .30, .16])
c += nucleo[..., None] * np.array([.1, .42, .62])
c *= (1 - .5 * np.exp(-(X / .032) ** 2 - ((t - .06) / .09) ** 2))[..., None]  # zona oscura junto a la mecha
azul = np.exp(-((d - .80) / .30) ** 2) * np.exp(-((t - .03) / .06) ** 2) * (t > -.03)
c += azul[..., None] * np.array([.06, .14, .45]) * .8
al = np.clip(borde * (.40 + .60 * ss(.04, .30, t)) + azul * .4, 0, 1)
rgb = np.clip(np.clip(c, 0, 1) / np.maximum(al[..., None], .03), 0, 1)
im = Image.fromarray((np.dstack([rgb, al]) * 255).astype('uint8'), 'RGBA').filter(ImageFilter.GaussianBlur(1.8))
im.save(I + 'vela-llama.webp', quality=88, method=6)
