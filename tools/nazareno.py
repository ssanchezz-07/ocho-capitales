#!/usr/bin/env python3
"""Las dos imágenes donde acaba el descenso de la portada: el nazareno en la calle con que empieza «Próxima Semana Santa».
Foto: «Holy Week In Cordoba Spain Ii», Edmundo Sáez, CC BY-SA 3.0, Wikimedia Commons (la derivada lleva la misma licencia).
https://commons.wikimedia.org/wiki/File:Holy_Week_In_Cordoba_Spain_Ii_(154781345).jpeg
La persona no se toca: la noche se alarga por arriba (móvil) y por la izquierda (ordenador), para los textos, y la fachada se apaga
lejos del cirio. Imprime dónde queda la llama y lo ancho del cirio (en tanto por uno): son ABAJO en assets/vela-mar.js.
Uso: python3 tools/nazareno.py FOTO CARPETA (necesita opencv-python), y después: pasarlas a WebP (calidad 82) en site/assets/img/"""
import sys, os, numpy as np, cv2
foto, sal = sys.argv[1:3]
a = cv2.imread(foto).astype(np.float32) / 255; h, w = a.shape[:2]
NOCHE = np.array([.052, .013, .016], np.float32)  # azul, verde, rojo
LLAMA, CIRIO = (.228, .4425), .094
ss = lambda x, p, q: (lambda t: t * t * (3 - 2 * t))(np.clip((x - p) / (q - p), 0, 1))
luz = lambda u, v, x, y: np.exp(-(((u - .36) / x) ** 2 + ((v - .62) / y) ** 2) ** 2)  # la del cirio
def compone(nombre, W, H, ancho, x0, y0, vel):
    alto = ancho * h / w; im = cv2.resize(a, (round(ancho), round(alto)), interpolation=cv2.INTER_CUBIC if ancho > w else cv2.INTER_AREA)
    if ancho > w: im = np.clip(im + .35 * (im - cv2.GaussianBlur(im, (0, 0), 1.2)), 0, 1)
    C = np.tile(NOCHE, (H, W, 1)); A = np.zeros((H, W, 1), np.float32)
    X, Y, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + im.shape[1]), min(H, y0 + im.shape[0])
    C[Y:Y1, X:X1] = im[Y - y0:Y1 - y0, X - x0:X1 - x0]; A[Y:Y1, X:X1] = 1
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u, v = (xx - x0) / ancho, (yy - y0) / alto
    m = vel(u, v, xx / W, yy / H)[..., None] * A; r = C * m + NOCHE * .75 * (1 - m)
    r += (np.random.default_rng(5).random((H, W, 1), np.float32) - .5) / 255 * 1.6  # sin escalones en lo oscuro
    cv2.imwrite(os.path.join(sal, nombre), (np.clip(r, 0, 1) * 255).round().astype(np.uint8))
    print(nombre, 'llama', round((x0 + LLAMA[0] * ancho) / W, 4), round((y0 + LLAMA[1] * alto) / H, 4), 'cirio', round(CIRIO * ancho / W, 4))
compone('abajo-m.png', 1170, 2127, 1300, -26, 296, lambda u, v, x, y: ss(v, -.01, .12) * (.13 + .87 * ss(y, .33, .57)) * (.55 + .45 * luz(u, v, .44, .30)))
compone('abajo-pc.png', 2400, 1353, 1330, 1120, -215, lambda u, v, x, y: ss(u, 0, .12) * ss(u + .05 * np.sin(v * 5), .0, .30) * ss(v, .02, .20) * (.36 + .64 * luz(u, v, .42, .34)) * (1 - .55 * ss(u, .70, .96)))
