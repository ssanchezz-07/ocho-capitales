#!/usr/bin/env python3
"""Ortografía de títulos, autores y dedicatorias de las marchas (tildes, palabras repetidas y espacios). No toca las direcciones.
Uso: python3 tools/norma-marchas.py   (tras importar marchas nuevas)"""
import json, os, re
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sources')
FIJOS = {'A Mí Cristo de las Penas': 'A Mi Cristo de las Penas', 'En Mí Caminar, Tús Sones': 'En Mi Caminar, Tus Sones',
         'En tu Humildad, Mí Madre Victoria': 'En tu Humildad, Mi Madre Victoria', 'Al Señor de Cordoba': 'Al Señor de Córdoba',
         'Estrella y Rocio': 'Estrella y Rocío', 'Reina de San Joaquin': 'Reina de San Joaquín', 'Angel del Cielo': 'Ángel del Cielo',
         'Maria Santísima de las Penas': 'María Santísima de las Penas', 'Siempre, Trás de Tí': 'Siempre, Tras de Ti'}
NOMBRES = [('Luís', 'Luis'), ('Ruíz', 'Ruiz'), ('Juán', 'Juan'), ('Maria', 'María'), ('Joaquin', 'Joaquín'), ('Garcia', 'García'),
           ('Martinez', 'Martínez'), ('Rodriguez', 'Rodríguez')]
def espacios(s):
    s = re.sub(r'\b(de|del|los|la|el) \1\b', r'\1', s)
    s = re.sub(r' +([,;)])', r'\1', s); s = re.sub(r'\( +', '(', s); s = re.sub(r'…\.+|\.{4,}', '…', s)
    s = re.sub(r'…(?=\w)', '… ', s)
    return re.sub(r'  +', ' ', s).strip()
def titulo(s):
    s = FIJOS.get(s, s)
    s = re.sub(r'\b([Tt])í\b', r'\1i', s); s = re.sub(r'\bFé\b', 'Fe', s); s = re.sub(r'\bVírgen\b', 'Virgen', s)
    return espacios(s)
def autor(s):
    if 'Rodrigues' not in s:
        s = re.sub(r'\bJose\b', 'José', s)
    for a, b in NOMBRES: s = re.sub(r'\b%s\b' % a, b, s)
    return espacios(s)
def main():
    n = 0
    for f in ('marchas.json', 'marchas-espana.json'):
        p = os.path.join(DIR, f); t = open(p, encoding='utf8').read()
        for m in json.loads(t)['marchas']:
            for k, fn in (('titulo', titulo), ('autor', autor), ('estreno', espacios), ('dedicatoria', espacios), ('texto', espacios)):
                v = m.get(k)
                if k == 'texto' and isinstance(m.get('dedicatoria'), dict): v = m['dedicatoria'].get('texto')
                if not isinstance(v, str) or not v: continue
                w = fn(v)
                if w != v:
                    a, b = json.dumps(v, ensure_ascii=False), json.dumps(w, ensure_ascii=False)
                    t, c = re.subn(r'("%s": ?)%s' % (k, re.escape(a)), lambda x: x.group(1) + b, t); n += c
        json.loads(t); open(p, 'w', encoding='utf8').write(t)
    print('cambios:', n)
if __name__ == '__main__': main()
