#!/usr/bin/env python3
"""Ocho Capitales: dónde puede ir el nombre del mar y de los ríos en cada plano (site/data/planos/<capital>.json, areas.nombres).

  python3 tools/itinerarios/nombres-agua.py

Cada nombre lleva varios sitios posibles, del más céntrico al más lejano: [x, y, ángulo, hueco]. En el mar, «hueco» son los metros
libres hasta la costa; en un río (el rótulo va a lo largo del cauce), en negativo, los metros de cauce casi recto que hay ahí. plano.js y calle.js usan el primero que cabe en la vista.
Los ríos se reconocen por un punto de su cauce, a mano: OpenStreetMap no trae su nombre en los contornos que usamos.
"""
import json, math, pathlib
import numpy as np

RAIZ = pathlib.Path(__file__).resolve().parents[2] / 'site/data/planos'
MAR = {
    'cadiz': [('Océano Atlántico', lambda x, y: (y > -300 and y > -300 + 1.5 * (x + 50)) or (x < -1600 and y > -700)), ('Bahía de Cádiz', lambda x, y: (x > -700 and y < -1100) or (y < 1500 and y < -300 + 1.5 * (x - 350) and x > 500))],
    'malaga': [('Mar Mediterráneo', lambda x, y: y > 1700 or x > 1700)],
    'almeria': [('Mar Mediterráneo', lambda x, y: y > 1450)],
}
# la ría de Huelva: el Odiel, al oeste de la ciudad; el Tinto, al este de la Punta del Sebo
RIA = {'huelva': [('Río Odiel', lambda x, y: -3600 < x < -1200 and -2500 < y < 3500), ('Río Tinto', lambda x, y: 900 < x < 6000 and 1000 < y < 5000)]}
RIOS = {'sevilla': [('Guadalquivir', (-1122, -782))], 'cordoba': [('Guadalquivir', (2789, 2921))], 'malaga': [('Guadalmedina', (175, 45))], 'granada': [('Genil', (73, 39)), ('Darro', (524, -874))]}


def dentro(px, py, anillos):
    r = np.zeros(px.shape, bool)
    for l in anillos:
        a = np.array(l, float).reshape(-1, 2); b = np.roll(a, -1, 0)
        for (x1, y1), (x2, y2) in zip(a, b):
            if y1 != y2:
                r ^= ((y1 > py) != (y2 > py)) & (px < (x2 - x1) * (py - y1) / (y2 - y1) + x1)
    return r


def distancia(px, py, anillos):
    d = np.full(px.shape, 1e9)
    for l in anillos:
        a = np.array(l, float).reshape(-1, 2); b = np.roll(a, -1, 0)
        for (x1, y1), (x2, y2) in zip(a, b):
            vx, vy = x2 - x1, y2 - y1; q = vx * vx + vy * vy
            if not q:
                continue
            t = np.clip(((px - x1) * vx + (py - y1) * vy) / q, 0, 1); d = np.minimum(d, np.hypot(px - x1 - t * vx, py - y1 - t * vy))
    return d


def separa(ps, m, tope):
    out = []
    for p in ps:
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) >= m for q in out):
            out.append(p)
        if len(out) >= tope:
            break
    return out


for f in sorted(RAIZ.glob('*.json')):
    c, P = f.stem, json.loads(f.read_text('utf8')); A = P.get('areas') or {}; nombres = []
    for lista, zonas in ((MAR.get(c, []), [l for z in A.get('mar', []) for l in z]), (RIA.get(c, []), A.get('agua', []))):
        if not lista:
            continue
        gx, gy = (v.ravel().astype(float) for v in np.meshgrid(np.arange(-5000, 6001, 125), np.arange(-4500, 5001, 125)))
        ok = dentro(gx, gy, zonas); gx, gy = gx[ok], gy[ok]; d = distancia(gx, gy, zonas)
        for n, zona in lista:
            ps = sorted(([int(x), int(y), 0, int(h)] for x, y, h in zip(gx, gy, d) if h > (90 if c == 'huelva' else 200) and zona(x, y)), key=lambda p: math.hypot(p[0], p[1]) - .8 * min(p[3], 900))
            nombres.append([n, separa(ps, 330, 40)])
    for n, (qx, qy) in RIOS.get(c, []):
        l = min(P['rios'], key=lambda l: min(math.hypot(l[i] - qx, l[i + 1] - qy) for i in range(0, len(l), 2)))
        pt = [(l[i], l[i + 1]) for i in range(0, len(l), 2)]; largo = [0]
        for a, b in zip(pt, pt[1:]):
            largo.append(largo[-1] + math.dist(a, b))
        en = lambda s: (np.interp(s, largo, [p[0] for p in pt]), np.interp(s, largo, [p[1] for p in pt]))
        ps = []
        for s in np.arange(250, largo[-1] - 250, 60):
            (x1, y1), (x, y), (x2, y2) = en(s - 220), en(s), en(s + 220)
            if math.dist((x1, y1), (x2, y2)) < 415:
                continue  # una curva: el nombre se saldría del cauce
            ang = math.degrees(math.atan2(y2 - y1, x2 - x1)); ang = ang - 180 if ang > 90 else ang + 180 if ang <= -90 else ang
            if math.hypot(x, y) < 4500:
                ux, uy, r = math.cos(math.radians(round(ang))), math.sin(math.radians(round(ang))), 200
                while r < 2500 and s - r > 0 and s + r < largo[-1]:  # hasta dónde sigue recto a los dos lados
                    if max(abs((q[0] - x) * uy - (q[1] - y) * ux) for q in (en(s - r), en(s + r))) > max(45, .1 * r):
                        break
                    r += 40
                ps.append([int(x), int(y), round(ang), -2 * (r - 40)])
        nombres.append([n, separa(sorted(ps, key=lambda p: math.hypot(p[0], p[1])), 240, 30)])
    A.pop('nombres', None)
    if nombres:
        A['nombres'] = nombres
    P['areas'] = A; f.write_text(json.dumps(P, ensure_ascii=False, separators=(',', ':')), 'utf8')
    print(c, [(n, len(p), p[:2]) for n, p in nombres])
