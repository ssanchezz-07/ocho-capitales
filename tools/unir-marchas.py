#!/usr/bin/env python3
"""Une en marchas.json las fichas repetidas de una misma obra (tools/sources/marchas-unidas.json) y quita los años sin respaldo.
Se pasa después de unificar-marchas.mjs y norma-marchas.py; se puede repetir: lo ya unido no se toca."""
import json, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sources')
P = os.path.join(D, 'marchas.json')
J = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
def formato(M):
    # el mismo que escribe unificar-marchas.mjs: una línea por campo y una por marcha
    return '{' + ',\n'.join(J(k) + ':' + (J(v) if k != 'marchas' else LISTA[0] + ',\n'.join(J(m) for m in v) + LISTA[1]) for k, v in M.items()) + FIN
txt = open(P, encoding='utf8').read()
M = json.loads(txt)
i = txt.index('"marchas":[') + len('"marchas":')
LISTA = (txt[i:txt.index('{', i)], ']')
FIN = txt[txt.rindex(']') + 1:]
LISTA = (LISTA[0], txt[txt.rindex('}', 0, txt.rindex(']')) + 1:txt.rindex(']') + 1])
if formato(M) != txt: raise SystemExit('marchas.json no tiene el formato esperado: no se toca')
U = json.load(open(os.path.join(D, 'marchas-unidas.json'), encoding='utf8'))
por = {m['slug']: m for m in M['marchas']}
R = M.setdefault('redirecciones', {})
n = 0
for x in U['unidas']:
    a, b = por.get(x['queda']), por.get(x['sobra'])
    if not a:
        print('no está la que queda:', x['queda']); continue
    if not b: continue
    for k, v in b.items():
        if k in ('slug', 'versiones', 'videos', 'fuentes', 'urls', 'dedicatoria', 'detalles', 'alias', 'tipo'): continue
        if not a.get(k) and v:
            a[k] = v
            if (b.get('fuentes') or {}).get(k): a['fuentes'][k] = b['fuentes'][k]
    da, db = a.get('dedicatoria') or {}, b.get('dedicatoria') or {}
    if db and (db.get('hermandad'), len(db.get('texto', ''))) > (da.get('hermandad') or '', len(da.get('texto', ''))) and (not da.get('hermandad') or da.get('hermandad') == db.get('hermandad')):
        a['dedicatoria'] = db; a['fuentes']['dedicatoria'] = (b.get('fuentes') or {}).get('dedicatoria', [])
    for k, v in (b.get('urls') or {}).items(): a.setdefault('urls', {}).setdefault(k, v)
    for k, v in (b.get('fuentes') or {}).items():
        if k in a['fuentes'] and a.get(k) == b.get(k): a['fuentes'][k] += [f for f in v if f not in a['fuentes'][k]]
    vids = [v for v in [b.get('video'), *(b.get('videos') or [])] if v and v != a.get('video')]
    if vids: a['videos'] = [*(a.get('videos') or []), *[v for v in vids if v not in (a.get('videos') or [])]]
    ver = list(b.get('versiones') or [])
    if b.get('formacion') and b['formacion'] != a.get('formacion'):
        ver.insert(0, {'formacion': b['formacion'], 'anio': b.get('anio', ''), 'video': b.get('video', ''), 'fuentes': (b.get('fuentes') or {}).get('formacion', []), 'slug': b['slug']})
    if ver: a['versiones'] = [*(a.get('versiones') or []), *ver]
    for k, v in list(R.items()):
        if v == b['slug']: R[k] = a['slug']
    a['alias'] = [*(a.get('alias') or []), *[z for z in [b['slug'], *(b.get('alias') or [])] if z not in (a.get('alias') or [])]]
    M['marchas'].remove(b); n += 1
for s in U.get('sin_anio', []):
    m = por.get(s['slug'])
    if m and m.get('anio'): m['anio'] = ''; m['fuentes'].pop('anio', None); n += 1
if n:
    M['resumen']['marchas'] = len(M['marchas'])
    open(P, 'w', encoding='utf8').write(formato(M))
print(n, 'cambios')
