#!/usr/bin/env python3
"""Levanta la Sevilla de la página de descarga: huellas y alturas de los edificios de OpenStreetMap (ODbL) → public/datos/ciudad.json
Uso: python3 web-app/edificios.py [respuesta-overpass.json]   (sin archivo, la pide al servidor). Hace falta shapely.
Cada edificio: [tipo (1 templo, 2 Catedral, Giralda y Torre del Oro), altura y arranque en metros, anillo, hueco…]; anillo = [x0, y0, dx, dy…] en medios metros desde el origen del plano."""
import json, os, sys, urllib.parse, urllib.request
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAJA = '(37.3720,-6.0110,37.4020,-5.9790)'
CONSULTA = f'[out:json][timeout:50];(way["building"]{CAJA};relation["building"]{CAJA};way["building:part"]{CAJA};);out geom qt;'
if len(sys.argv) > 1: E = json.load(open(sys.argv[1]))['elements']
else: E = json.load(urllib.request.urlopen(urllib.request.Request('https://maps.mail.ru/osm/tools/overpass/api/interpreter', urllib.parse.urlencode({'data': CONSULTA}).encode(), {'User-Agent': 'plano/1.0'})))['elements']
plano = json.load(open(RAIZ + '/site/data/planos/sevilla.json')); lat0, lon0 = plano['origen']
xy = lambda g: [((p['lon'] - lon0) * plano['kx'], -(p['lat'] - lat0) * plano['ky']) for p in g]
num = lambda v: float(''.join(c for c in str(v).split(';')[0].replace(',', '.') if c in '0123456789.') or 0)

def formas(e):
    if e['type'] == 'way': return [Polygon(xy(e['geometry']))] if len(e['geometry']) > 3 else []
    fuera, dentro = [], []
    for m in e.get('members', []):
        if m['type'] == 'way' and len(m.get('geometry') or []) > 1: (dentro if m['role'] == 'inner' else fuera).append(LineString(xy(m['geometry'])))
    P = list(polygonize(unary_union(fuera))) if fuera else []; Q = list(polygonize(unary_union(dentro))) if dentro else []
    return [p.difference(unary_union(Q)) if Q else p for p in P]

L = []
for e in E:
    g = e.get('tags', {}); parte = 'building:part' in g
    if g.get('location') == 'underground' or g.get('building') in ('no', 'roof', 'construction'): continue
    h, n = num(g.get('height', 0)), num(g.get('building:levels', 0))
    templo = g.get('building') in ('church', 'cathedral', 'chapel', 'basilica') or g.get('amenity') == 'place_of_worship' or g.get('building:part') == 'cathedral'
    if g.get('name') == 'La Giralda': continue      # va por cuerpos: la torre, las campanas, el reloj, las estrellas…
    h = h or (n * 3.3 + 1 if n else 14 if templo else 0)      # 0 = sin dato: se le pone altura de casa del centro más abajo
    for p in formas(e):
        p = p.buffer(0)
        for q in getattr(p, 'geoms', [p]):
            if q.area >= (12 if parte else 45): L.append([q, h, 2 if g.get('building:part') == 'cathedral' or 'Torre del Oro' in g.get('name', '') or g.get('building') == 'cathedral' else 1 if templo else 0, parte, e['id'], num(g.get('min_height', 0))])
# donde OSM tiene el edificio por partes, mandan las partes
partes = [l for l in L if l[3]]; ar = STRtree([l[0] for l in partes]); R = []
for l in L:
    if not l[3]:
        c = [partes[i][0] for i in ar.query(l[0], predicate='intersects')]
        if c and unary_union(c).intersection(l[0]).area > .55 * l[0].area: continue
    if not l[1]: l[1] = 7.5 + (l[4] * 2654435761 % 997) / 997 * 6.5     # entre dos y cuatro plantas
    R.append(l)
# la Catedral entera, con la Giralda, va de monumento (de noche se ilumina)
cat = unary_union([l[0] for l in L if l[2] == 2 and not l[3] and l[0].area > 5000]).buffer(3)
for l in R:
    if l[0].representative_point().within(cat): l[2] = 2
def anillo(r):
    P = [(round(x * 2), round(y * 2)) for x, y in r.coords[:-1]]; P = [p for i, p in enumerate(P) if p != P[i - 1]]
    if len(P) < 3: return None
    o = [*P[0]]
    for a, b in zip(P, P[1:]): o += [b[0] - a[0], b[1] - a[1]]
    return o
S = []
for q, h, tipo, parte, i, base in R:
    q = q.simplify(.7)
    if q.is_empty or q.geom_type != 'Polygon': continue
    a = [anillo(q.exterior)] + [anillo(r) for r in q.interiors if Polygon(r).area > 25]
    if a[0]: S.append([tipo, round(h), round(base)] + [r for r in a if r])
# el río: la lámina de agua de OSM y, donde solo hay eje, su anchura
C = box(-3200, -3400, 2800, 3000); agua = [Polygon(list(zip(l[0::2], l[1::2]))).buffer(0) for l in plano['areas']['agua'] if len(l) > 6]
rio = unary_union([a for a in agua if a.area > 3000]); print('agua', rio.area, 'ríos', [(len(l), LineString(list(zip(l[0::2], l[1::2]))).length) for l in plano['rios']][:8])
ejes = unary_union([LineString(list(zip(l[0::2], l[1::2]))) for l in plano['rios'] if len(l) > 2]); print('eje dentro del agua', ejes.intersection(rio).length / max(1, ejes.length))
if ejes.intersection(rio).length < .8 * ejes.length: rio = unary_union([rio, ejes.difference(rio.buffer(30)).buffer(52)])
rio = rio.buffer(2).intersection(C).simplify(2)
A = [[[round(v * 2) for p in r.coords[:-1] for v in p] for r in [g.exterior, *g.interiors]] for g in getattr(rio, 'geoms', [rio]) if g.area > 90000]
# los puentes: las calles anchas que cruzan el agua
vias = unary_union([LineString(list(zip(l[0::2], l[1::2]))) for l in plano['principales'] if len(l) > 3]).intersection(rio.buffer(14))
vias = unary_union([v for v in getattr(vias, 'geoms', [vias]) if v.length > 60]).buffer(8, cap_style='flat').buffer(3).buffer(-3).simplify(1)
PU = [[round(v * 2) for p in g.exterior.coords[:-1] for v in p] for g in getattr(vias, 'geoms', [vias]) if g.area > 900]
json.dump({'edificios': S, 'agua': A, 'puentes': PU}, open(RAIZ + '/web-app/public/datos/ciudad.json', 'w'), separators=(',', ':'))
print(len(S), 'edificios,', sum(len(r) // 2 for s in S for r in s[3:]), 'vértices,', len(A), 'láminas de agua,', len(PU), 'puentes,', max(s[1] for s in S), 'm el más alto')
