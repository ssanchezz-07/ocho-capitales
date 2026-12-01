# Ocho Capitales: comprueba, con la geometría del PDF, que ningún nombre de una rejilla de horarios e itinerarios se ha quedado
# partido en dos renglones en tools/sources/itinerarios-2026.json.
# Una celda es una franja (la fila de su hora, entre los centros de las horas vecinas del margen izquierdo) de una columna (entre
# los bordes de los rectángulos de las celdas, en Canal Sur, o los filetes verticales, en la rejilla del Consejo). Si una celda
# tiene dos o más renglones (sin contar los que son solo una hora), su texto es un solo lugar. Para cada celda así:
#   unido      algún tramo de esa jornada tiene en esa franja el texto entero;
#   PARTIDO    solo tiene un trozo (un renglón): es un nombre partido;
#   sin casar  ningún tramo de esa jornada sale de ese PDF con ese texto en esa franja (columna que no se usa: la hermandad va
#              copiada a mano o de otra lectura).
# Sale con 1 si hay alguna PARTIDO. Con pdfplumber 0.11.10 (el de uvx); con la 0.11.5, algunas celdas de la rejilla del Consejo
# salen con dos renglones superpuestos letra a letra y se quedan sin casar.
# Uso: uvx --from pdfplumber python comprobar-renglones.py <pdf> [páginas «a-b»] [x máxima] [jornada]
#   p. ej. «SEVILLA 26.pdf» (Canal Sur) entero, o «Itinerario SS Sevilla 2026 2.pdf» 2-2 323 "Viernes de Dolores" (la mitad
#   izquierda de la p. 2 del Consejo: la derecha, el Sábado de Pasión, lleva otra escala de horas y va copiada a mano en unir.mjs).
import sys, os, re, json, unicodedata, pdfplumber

HORA = re.compile(r'^\d{1,2}[:.]\d{2}$')
DIAS = {'VIERNES DE DOLORES': 'Viernes de Dolores', 'SÁBADO DE PASIÓN': 'Sábado de Pasión', 'DOMINGO DE RAMOS': 'Domingo de Ramos',
        'LUNES SANTO': 'Lunes Santo', 'MARTES SANTO': 'Martes Santo', 'MIÉRCOLES SANTO': 'Miércoles Santo', 'JUEVES SANTO': 'Jueves Santo',
        'MADRUGADA': 'Madrugá', 'MADRUGÁ': 'Madrugá', 'VIERNES SANTO': 'Viernes Santo', 'SÁBADO SANTO': 'Sábado Santo',
        'DOMINGO DE RESURRECCIÓN': 'Domingo de Resurrección'}
ITI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sources', 'itinerarios-2026.json')

def n(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]', '', re.sub(r'\(?\b\d{1,2}[:.,]\d{2}\b\)?', '', s))

# (también espaciada letra a letra: «1 7: 2 0», en la rejilla del Consejo)
def es_hora(t): return re.fullmatch(r'[(]*\d{1,2}[:.,]\d{2}[)]*', re.sub(r'\s+', '', t)) is not None

def lineas(ws, tol=2.0):
    out = []
    for w in sorted(ws, key=lambda w: (round(w['top'], 1), w['x0'])):
        if out and abs(out[-1][0]['top'] - w['top']) <= tol: out[-1].append(w)
        else: out.append([w])
    return [' '.join(x['text'] for x in sorted(l, key=lambda x: x['x0'])) for l in out]

def celdas(pg, num, dia, xmax):
    W = pg.width
    # (solo lo que cae dentro de la página: en las páginas de un pliego, la de al lado trae texto con x negativa)
    ws = [w for w in pg.extract_words(x_tolerance=1.5, y_tolerance=2) if w['x0'] >= 0 and w['x1'] <= W]
    cab = ' '.join(w['text'] for w in ws[:40]).upper()
    for d in DIAS:
        if d in cab: dia = DIAS[d]
    izq = [w for w in ws if HORA.match(w['text']) and w['x1'] < 0.13 * W]
    # solo la escala del margen (las horas de las celdas de la primera columna también caen a la izquierda)
    cx = lambda w: (w['x0'] + w['x1']) / 2
    izq = sorted([w for w in izq if cx(w) <= min(cx(x) for x in izq) + 8], key=lambda w: w['top']) if izq else []
    if len(izq) < 4: return [], dia
    cen = [(w['top'] + w['bottom']) / 2 for w in izq]
    lim = [cen[0] - (cen[1] - cen[0]) / 2] + [(cen[i] + cen[i + 1]) / 2 for i in range(len(cen) - 1)] + [cen[-1] + (cen[-1] - cen[-2]) / 2]
    margen = max(w['x1'] for w in izq) + 2
    cuerpo = [w for w in ws if lim[0] <= (w['top'] + w['bottom']) / 2 <= lim[-1] and w['x0'] >= margen and w['x1'] <= xmax
              and not (HORA.match(w['text']) and (w['x1'] < 0.13 * W or w['x0'] > 0.87 * W))]
    bordes = sorted(set(round(v, 1) for r in pg.rects if r['bottom'] - r['top'] > 5 for v in (r['x0'], r['x1']))
                    | set(round(l['x0'], 1) for l in pg.lines if abs(l['x0'] - l['x1']) < 1 and abs(l['top'] - l['bottom']) > 5))
    bordes = [b for b in bordes if b >= margen - 4]
    res = []
    for b in range(len(izq)):
        porcol = {}
        for w in cuerpo:
            if lim[b] <= (w['top'] + w['bottom']) / 2 < lim[b + 1]:
                porcol.setdefault(sum(1 for x in bordes if (w['x0'] + w['x1']) / 2 > x), []).append(w)
        for k, cw in sorted(porcol.items()):
            ls = lineas(cw)
            if len([l for l in ls if not es_hora(l)]) >= 2:
                res.append({'pagina': num, 'dia': dia, 'franja': izq[b]['text'].replace('.', ':'), 'lineas': ls})
    return res, dia

def main(pdf, rango=None, xmax=None, jornada=None):
    I = json.load(open(ITI, encoding='utf-8'))['hermandades']
    nombre = os.path.basename(pdf)
    tramos = [(slug, t, h['dia'], ps) for slug, h in I.items() for t, ps in h['tramos'].items()
              if ((h.get('fuentes') or {}).get(t) or {}).get('pdf', h.get('pdf')) == nombre]
    todas, dia = [], None
    with pdfplumber.open(pdf) as P:
        a, b = (1, len(P.pages)) if not rango else (int(rango.split('-')[0]), int(rango.split('-')[-1]))
        for i, pg in enumerate(P.pages):
            r, dia = celdas(pg, i + 1, dia, float(xmax) if xmax else pg.width)
            if a <= i + 1 <= b: todas += r
    cuenta, partidos = {}, []
    for c in todas:
        nom = [l for l in c['lineas'] if not es_hora(l)]
        T, frag, dia = n(' '.join(nom)), [n(l) for l in nom], jornada or c['dia']
        cand = [(s, t, p) for s, t, d, ps in tramos if d == dia for p in ps if p.get('fila') == c['franja']]
        uno = [x for x in cand if n(x[2]['lugar']) == T or (len(T) > 6 and T in n(x[2]['lugar']))]
        trozo = [x for x in cand if n(x[2]['lugar']) in frag and n(x[2]['lugar']) != T]
        e = 'PARTIDO' if trozo and not uno else 'unido' if uno else 'sin casar'
        cuenta[e] = cuenta.get(e, 0) + 1
        if e != 'unido':
            print(f"{e:9} p. {c['pagina']} {dia} {c['franja']} | {' / '.join(c['lineas'])} | " + '; '.join(f"{s} {t}: «{p['lugar']}»" for s, t, p in trozo))
        if e == 'PARTIDO': partidos.append(c)
    print(nombre, len(todas), 'celdas de varios renglones:', json.dumps(cuenta, ensure_ascii=False))
    sys.exit(1 if partidos else 0)

if __name__ == '__main__':
    main(*sys.argv[1:])
