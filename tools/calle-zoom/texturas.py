# python3 texturas.py CARPETA: de fl.png y fm.png (fachada.py) y de tex/cobblestone_floor_08_*.jpg a site/assets/img/fachada.webp y adoquin.webp.
# En los dos, el alfa va de .5 a 1 (en vuelo.js, a*2-1): qué es pared, y cuánto brilla cada adoquín. Con alfas más bajos, WebP estropea el color.
import os, sys
import numpy as np
from PIL import Image
S, A = sys.argv[1] + '/', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site', 'assets', 'img', '')
a = Image.open(S + 'fl.png').convert('RGB'); m = np.asarray(Image.open(S + 'fm.png').convert('L'), float) / 255
a.putalpha(Image.fromarray((127 + 128 * m).astype('uint8'))); a.save(A + 'fachada.webp', quality=80, method=6, exact=True)
n = 512; g = lambda k, c: np.asarray(Image.open(S + 'tex/cobblestone_floor_08_' + k + '.jpg').convert(c).resize((n, n), Image.LANCZOS), float) / 255
d, h, r = g('Diffuse', 'RGB'), g('Displacement', 'L'), g('Rough', 'L')
D = d / d.mean() * .5; G = D.mean(2, keepdims=True); D = G + (D - G) * .35; h = (h - h.min()) / (h.max() - h.min()); D *= .35 + .95 * h[..., None]
s = np.clip((h - .35) / .45, 0, 1) * np.clip(1.5 - r, 0, 1)
Image.fromarray((np.dstack([np.clip(D, 0, 1), .5 + .5 * np.clip(s * 1.2, 0, 1)]) * 255).astype('uint8')).save(A + 'adoquin.webp', quality=62, method=6, exact=True)
