# Ocho Capitales · calles de los barrios por los que pasa un recorrido y que el fondo del plano no trae.
# tools/plano/afueras.mjs rellena alrededor de cada SEDE; aquí se mira cada RECORRIDO: donde no hay calles dibujadas cerca, se bajan
# las teselas vectoriales de OpenStreetMap de esa zona (OpenFreeMap, zoom 14, precisión de medio metro) y se añaden sus calles.
# Escribe la clave «barrios» de site/data/planos-afueras/<capital>.json (afueras.mjs la respeta; el generador la suma a las demás).
# © colaboradores de OpenStreetMap (ODbL). Solo usa la biblioteca estándar.
# Uso: python3 tools/plano/barrios.py [capital…]      (repetir cuando cambien los recorridos o el fondo)
import json, math, os, sys, gzip, urllib.request
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site', 'data')
TODAS = 'almeria cadiz cordoba granada huelva jaen malaga sevilla'.split()
CERCA, G = 350, 40  # metros alrededor de cada punto sin calles; lado de la rejilla
CLASES = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service'}
PEATON = {'pedestrian', 'living_street'}
baja = lambda u: (lambda d: gzip.decompress(d) if d[:2] == b'\x1f\x8b' else d)(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'generic-client/1.0'}), timeout=30).read())

def campos(b):
    i = 0
    def v():
        nonlocal i
        r = s = 0
        while True:
            c = b[i]; i += 1; r |= (c & 127) << s; s += 7
            if c < 128: return r
    while i < len(b):
        k = v(); t = k & 7
        if t == 0: yield k >> 3, v()
        elif t == 2: n = v(); yield k >> 3, b[i:i + n]; i += n
        elif t == 5: yield k >> 3, b[i:i + 4]; i += 4
        else: yield k >> 3, b[i:i + 8]; i += 8
def enteros(b):
    o = []; r = s = 0
    for c in b:
        r |= (c & 127) << s; s += 7
        if c < 128: o.append(r); r = s = 0
    return o
def vias(tes):
    for n, capa in campos(tes):
        if n != 3: continue
        C = list(campos(capa))
        if next(v for k, v in C if k == 1) != b'transportation': continue
        ks = [v.decode() for k, v in C if k == 3]; vs = [next((x.decode() for j, x in campos(v) if j == 1), None) for k, v in C if k == 4]; ext = next((v for k, v in C if k == 5), 4096)
        for k, f in C:
            if k != 2: continue
            F = list(campos(f)); tg = enteros(next((v for j, v in F if j == 2), b'')); p = {ks[tg[i]]: vs[tg[i + 1]] for i in range(0, len(tg), 2)}
            if next((v for j, v in F if j == 3), 0) != 2 or not (p.get('class') in CLASES or p.get('subclass') in PEATON): continue
            g = enteros(next(v for j, v in F if j == 4)); i = x = y = 0; l = []; zz = lambda q: (q >> 1) ^ -(q & 1)
            while i < len(g):
                c, m = g[i] & 7, g[i] >> 3; i += 1
                if c == 1 and len(l) > 1: yield l
                if c == 1: l = []
                for _ in range(m): x += zz(g[i]); y += zz(g[i + 1]); i += 2; l.append((x / ext, y / ext))
            if len(l) > 1: yield l
def dp(p, tol):
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; L = math.hypot(bx - ax, by - ay)
    d = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L if L > 1e-6 else math.hypot(x - ax, y - ay) for x, y in p[1:-1]]; m = max(range(len(d)), key=d.__getitem__)
    return dp(p[:m + 2], tol)[:-1] + dp(p[m + 1:], tol) if d[m] > tol else [p[0], p[-1]]
def pasos(a, b, d):
    n = max(1, int(math.dist(a, b) / d)); return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]

URL = None
for c in sys.argv[1:] or TODAS:
    P = json.load(open(f'{RAIZ}/planos/{c}.json', encoding='utf8')); fA = f'{RAIZ}/planos-afueras/{c}.json'; A = json.load(open(fA, encoding='utf8')) if os.path.exists(fA) else None
    R = json.load(open(f'{RAIZ}/recorridos/{c}.json', encoding='utf8')); O, kx, ky = P['origen'], P['kx'], P['ky']
    xy = lambda la, lo: ((lo - O[1]) * kx, (O[0] - la) * ky); hay = set(); casilla = lambda p: (int(p[0] // G), int(p[1] // G))
    for l in P['calles'] + P['principales'] + ((A or {}).get('calles') or []):
        for i in range(2, len(l), 2): hay.update(map(casilla, pasos(l[i - 2:i], l[i:i + 2], 25)))
    solo = lambda p: sum((casilla(p)[0] + u, casilla(p)[1] + v) in hay for u in range(-3, 4) for v in range(-3, 4)) < 6
    vacios, quien = [], set()
    for grupo in (R['hermandades'], R.get('extraordinarias') or {}):
        for s, h in grupo.items():
            for tr in h['tramos'].values():
                l = [q for p in tr if p.get('lat') is not None for q in [xy(p['lat'], p['lon'])] + [xy(*v) for v in p.get('via') or []]]
                for a, b in zip(l, l[1:]):
                    for q in pasos(a, b, 50):
                        if solo(q): vacios.append(q); quien.add(s)
    if A is None:
        if vacios: print(c, 'tiene recorridos sin calles y no hay planos-afueras: ejecuta antes afueras.mjs')
        continue
    A.pop('barrios', None); sale = []
    if vacios:
        URL = URL or json.loads(baja('https://tiles.openfreemap.org/planet'))['tiles'][0]; n = 2 ** 14
        tile = lambda x, y: ((O[1] + x / kx + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(O[0] - y / ky))) / math.pi) / 2 * n)
        zona = {casilla((x + u, y + v)) for x, y in vacios for u in range(-CERCA, CERCA + 1, G) for v in range(-CERCA, CERCA + 1, G) if u * u + v * v <= CERCA ** 2}
        for tx, ty in sorted({(int(a), int(b)) for x, y in vacios for u in (-CERCA, CERCA) for v in (-CERCA, CERCA) for a, b in [tile(x + u, y + v)]}):
            for l in vias(baja(URL.replace('{z}', '14').replace('{x}', str(tx)).replace('{y}', str(ty)))):
                q = [xy(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (ty + v) / n)))), (tx + u) / n * 360 - 180) for u, v in l if -0.001 <= u <= 1.001 and -0.001 <= v <= 1.001]
                if len(q) < 2 or not any(casilla(p) in zona for p in q): continue
                m = [p for a, b in zip(q, q[1:]) for p in pasos(a, b, 20)]
                if sum(casilla(p) in hay for p in m) > len(m) * 0.6: continue  # ya está en el fondo
                sale.append([round(k) for p in dp(q, 2.5) for k in p])
        A['barrios'] = sale
    json.dump(A, open(fA, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(c, len(vacios), 'puntos sin calles', sorted(quien), '→', len(sale), 'calles')
