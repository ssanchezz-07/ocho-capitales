#!/usr/bin/env python3
"""Prepara lo que usa la página de descarga (web-app/public): datos, fotos, cartas, pantallas y QR.
Uso: python3 web-app/preparar.py <carpeta de ocho-capitales-app> <carpeta con capturas de la app>
Hace falta Pillow y segno. Se vuelve a pasar solo cuando cambian los recorridos, las cartas o las pantallas de la app."""
import json, math, os, shutil, sys
from PIL import Image
import segno

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP, CAPT = sys.argv[1], sys.argv[2]
PUB = os.path.join(RAIZ, 'web-app', 'public')
IMG = os.path.join(PUB, 'img')
lee = lambda *p: json.load(open(os.path.join(*p), encoding='utf-8'))
DIA, CIUDAD = 'Domingo de Ramos', 'sevilla'
T0, T1, PASO = 13 * 60, 26 * 60 + 30, 5          # de las 13:00 a las 2:30, cada 5 minutos

fichas = lee(APP, 'assets', 'datos', 'app-v1', 'hermandades.json')['hermandades']
porSlug = {h['s']: h for h in fichas}

# ── 1. El plano: calles del centro y las cofradías del día, con dónde va cada una cada 5 minutos ──
plano = lee(RAIZ, 'site', 'data', 'planos', CIUDAD + '.json')
rec = lee(RAIZ, 'site', 'data', 'recorridos', CIUDAD + '.json')['hermandades']
lat0, lon0 = plano['origen']
xy = lambda p: ((p[1] - lon0) * plano['kx'], -(p[0] - lat0) * plano['ky'])

def minutos(s):
    h, m = map(int, s.split(':')); t = h * 60 + m
    return t + 1440 if h < 9 else t

def tramo(L):
    """Lista de puntos y de (minuto, distancia recorrida) de un tramo; la hora exacta manda sobre la de la rejilla."""
    pts, hitos, d, ult = [], [], 0, -1
    for s in L:
        if s.get('lat') is None: continue
        for i, p in enumerate([[s['lat'], s['lon']]] + s.get('via', [])):
            q = xy(p)
            if pts: d += math.dist(pts[-1], q)
            pts.append(q)
            if i == 0:
                t = minutos(s.get('hora') or s['fila'])
                if t > ult: hitos.append((t, d)); ult = t
    return pts, hitos

def en(hitos, t):
    if t <= hitos[0][0]: return 0
    for (a, x), (b, y) in zip(hitos, hitos[1:]):
        if t <= b: return x + (y - x) * (t - a) / (b - a)
    return hitos[-1][1]

def punto(pts, d):
    for a, b in zip(pts, pts[1:]):
        l = math.dist(a, b)
        if d <= l and l: return (a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l)
        d -= l
    return pts[-1]

def cerca(pts, q, tope, desde):
    """Distancia recorrida del punto de la ruta más próximo a q, sin pasar de «tope» ni volver antes de «desde»."""
    mejor, dm, d = desde, 1e9, 0
    for a, b in zip(pts, pts[1:]):
        l = math.dist(a, b)
        if l:
            u = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l / l))
            s = d + u * l
            if desde - 1 <= s <= min(tope, desde + 900):
                e = math.dist(q, (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u))
                if e < dm - 1: mejor, dm = s, e
        d += l
    return mejor

cofradias, creditos = [], []
for slug, h in rec.items():
    if h['dia'] != DIA: continue
    ts = list(h['tramos'].values())
    guia, gh = tramo(ts[0]); fin, fh = tramo(ts[-1])
    cab, cola, ant = [], [], 0
    for t in range(T0, T1 + 1, PASO):
        a = en(gh, t); c = cerca(guia, punto(fin, en(fh, t)), a, ant) if t > fh[0][0] else 0
        if t >= fh[-1][0]: c = a = gh[-1][1]
        ant = c; cab.append(round(a)); cola.append(round(c))
    f = porSlug[slug]
    mini = f['mini']['ruta'].replace('{w}', str(min(f['mini']['anchos'])))
    im = Image.open(RAIZ + '/site' + mini).convert('RGB'); w, hh = im.size
    fx, fy = [float(v.strip('%')) / 100 for v in f['mini'].get('foco', '50% 20%').split()]
    m = min(w, hh); x, y = (w - m) * fx, (hh - m) * fy
    im.crop((int(x), int(y), int(x + m), int(y + m))).resize((112, 112), Image.LANCZOS).save(f'{IMG}/c-{slug}.webp', quality=80)
    for c in f['foto'].get('creditos', []):
        creditos.append({'n': f['n'], 'autor': c.get('autor'), 'licencia': c.get('licencia'), 'url': c.get('licenciaUrl'), 'pagina': c.get('pagina')})
    cofradias.append({'s': slug, 'n': f['n'], 'sale': gh[0][0], 'entra': fh[-1][0], 'ruta': [round(v) for p in guia for v in p], 'cab': cab, 'cola': cola})
cofradias.sort(key=lambda c: c['sale'])

X = [v for c in cofradias for v in c['ruta'][0::2]]; Y = [v for c in cofradias for v in c['ruta'][1::2]]
caja = [min(X) - 900, min(Y) - 900, max(X) + 900, max(Y) + 900]
dentro = lambda L: any(caja[0] < L[i] < caja[2] and caja[1] < L[i + 1] < caja[3] for i in range(0, len(L), 2))
json.dump({'dia': DIA, 'anio': 2026, 't0': T0, 't1': T1, 'paso': PASO, 'caja': caja,
           'calles': [l for l in plano['calles'] if dentro(l)], 'principales': [l for l in plano['principales'] if dentro(l)],
           'rios': [l for l in plano['rios'] if dentro(l)], 'agua': [l for l in plano['areas']['agua'] if dentro(l) and len(l) > 6],
           'parques': [l for l in plano['areas']['parques'] if dentro(l) and len(l) > 6],
           'cofradias': cofradias, 'creditos': creditos}, open(PUB + '/datos/plano.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ── 2. Todas las hermandades, para «¿De qué hermandad eres?» ──
json.dump([[h['n'], h['c'], h['d'], h.get('hora') or ''] for h in fichas if h.get('d')], open(PUB + '/datos/hermandades.json', 'w'), ensure_ascii=False, separators=(',', ':'))

# ── 3. Cartas leyenda: el arte de la app dentro de su marco, y el reverso, de la captura de la app ──
marco = Image.open(APP + '/assets/juego/marcos/leyenda-manto.webp').convert('RGBA')
CARTAS = [  # (nombre, arte, captura del reverso, arriba o abajo)
    ('cachorro', 'cachorro-magna', '3-cachorro-2024-y-pasion-2026', 0), ('esperanza', 'esperanza-roma', '4-rocio-1988-y-esperanza-roma-2025', 1),
    ('macarena', 'macarena-medallas', '2-macarena-medallas-y-triana-magna-2024', 0), ('rocio', 'rocio-1988', '4-rocio-1988-y-esperanza-roma-2025', 0),
    ('pasion', 'pasion-leyenda', '3-cachorro-2024-y-pasion-2026', 1)]
for n, arte, cap, fila in CARTAS:
    a = Image.open(f'{APP}/assets/juego/arte/{arte}.webp').convert('RGB'); W, H = 646, 1082
    k = max(W / a.width, H / a.height); a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS)
    x, y = (a.width - W) // 2, (a.height - H) // 2; carta = Image.new('RGBA', marco.size, (0, 0, 0, 0))
    carta.paste(a.crop((x, y, x + W, y + H)), (127, 141)); carta.alpha_composite(marco)
    carta.resize((560, 840), Image.LANCZOS).save(f'{IMG}/carta-{n}.webp', quality=82)
    y = 1250 if fila else 420
    r = Image.open(f'{CAPT}/app-cartas-leyendas/las-12/{cap}.png').convert('RGB').crop((562, y, 1026, y + 702)).resize((560, 840), Image.LANCZOS).convert('RGBA')
    r.putalpha(marco.split()[3].resize((560, 840)).point(lambda v: 255 if v > 90 else 0)); m = Image.new('L', (560, 840), 0); m.paste(255, (60, 60, 500, 780))
    r.putalpha(Image.composite(m, r.split()[3], m)); r.save(f'{IMG}/reverso-{n}.webp', quality=84)

# ── erCuñao: la cara de la app (src/lib/cunao/cara.json), en SVG ──
def pieza(p):
    a = {'fill': p.get('fill', 'none'), 'stroke': p.get('stroke'), 'stroke-width': p.get('w'), 'stroke-linecap': p.get('cap'), 'stroke-linejoin': p.get('join'), 'opacity': p.get('o')}
    if p.get('rot'): a['transform'] = f"rotate({p['rot']} {p['cx']} {p['cy']})"
    et = {'c': 'circle', 'e': 'ellipse', 'r': 'rect', 'p': 'path'}[p['k']]
    a |= {'cx': p.get('cx'), 'cy': p.get('cy'), 'r': p.get('r'), 'rx': p.get('rx'), 'ry': p.get('ry'), 'x': p.get('x'), 'y': p.get('y'), 'width': p.get('wd'), 'height': p.get('h'), 'd': p.get('d')}
    return f'<{et} ' + ' '.join(f'{k}="{v}"' for k, v in a.items() if v is not None) + '/>'
cara = lee(APP, 'src', 'lib', 'cunao', 'cara.json')['piezas']
open(IMG + '/cunao.svg', 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' + ''.join(map(pieza, [p for p in cara if p.get('g') != 'mano'])) + '</svg>')

# ── 4. Pantallas de la app ──
for n, f in [('calle', 'repaso-noche-plano-ss'), ('capital', 'g-dia-capital'), ('explorar', 'b-noche-explorar'), ('ficha', 'h-dia-ficha-cartas'), ('noche', 'h-noche-es-tuya'), ('album', 'h-noche-mi-album')]:
    Image.open(f'{CAPT}/app-rediseno-15dic/app/{f}.jpg').convert('RGB').resize((720, 1600), Image.LANCZOS).save(f'{IMG}/pantalla-{n}.webp', quality=82)
Image.open(APP + '/assets/images/icono-app.png').convert('RGB').resize((256, 256), Image.LANCZOS).save(f'{IMG}/icono.png')
Image.open(APP + '/assets/images/icono-app.png').convert('RGB').resize((720, 720), Image.LANCZOS).save(f'{IMG}/icono-grande.webp', quality=92, method=6)

# ── 5. Colgaduras y letra, las de la web; y el QR ──
for c in 'sevilla malaga granada cordoba cadiz huelva almeria jaen'.split(): shutil.copy(f'{RAIZ}/site/assets/plates/colgadura-{c}.webp', IMG)
for f in ('karantina-latin.woff2', 'heebo-latin.woff2'): shutil.copy(f'{RAIZ}/site/assets/fonts/{f}', PUB + '/fuentes')


# ── 6. Las ocho capitales: una foto a toda pantalla de cada una, con su crédito ──
CAPITALES = [('sevilla', None, .31), ('malaga', None, .62), ('granada', 'el-resucitado-granada', .5), ('cordoba', None, .45), ('cadiz', None, .46), ('huelva', None, .5), ('almeria', None, .5), ('jaen', None, .47)]
caps = {c['s']: c for c in lee(APP, 'assets', 'datos', 'app-v1', 'capitales.json')['capitales']}; sal = []
for s, otra, fx in CAPITALES:
    c = caps[s]; foto, cred = (porSlug[otra]['foto']['imagenes'][0], porSlug[otra]['foto']['creditos'][0]) if otra else (c['foto'], c['credito'])
    im = Image.open(RAIZ + '/site' + foto['ruta'].replace('{w}', str(max(foto['anchos'])))).convert('RGB'); w, h = im.size
    cw = min(w, round(h * .78)); x = min(max(0, round(w * fx - cw / 2)), w - cw); im = im.crop((x, 0, x + cw, h)); im.thumbnail((1080, 1500), Image.LANCZOS)
    im.save(f'{IMG}/ciudad-{s}.webp', quality=78); sal.append([s, c['n'], c['cifra']['n'], c['cifra']['nombre'], {k: cred.get(k) for k in ('autor', 'licencia', 'pagina')}])
json.dump(sal, open(PUB + '/datos/capitales.json', 'w'), ensure_ascii=False, separators=(',', ':'))
segno.make('https://app.ochocapitales.com/descargar', error='m').save(PUB + '/img/qr.svg', border=0, dark='#14081d', light=None, xmldecl=False, svgns=True, omitsize=True)
print(len(cofradias), 'cofradías ·', len(fichas), 'hermandades')
