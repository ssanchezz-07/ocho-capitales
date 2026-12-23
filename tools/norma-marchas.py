#!/usr/bin/env python3
"""Ortografía de títulos, autores y dedicatorias de las marchas (tildes, palabras repetidas y espacios). No toca las direcciones.
Uso: python3 tools/norma-marchas.py   (tras importar marchas nuevas)"""
import json, os, re
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sources')
FIJOS = {'A Mí Cristo de las Penas': 'A Mi Cristo de las Penas', 'En Mí Caminar, Tús Sones': 'En Mi Caminar, Tus Sones',
         'En tu Humildad, Mí Madre Victoria': 'En tu Humildad, Mi Madre Victoria', 'Al Señor de Cordoba': 'Al Señor de Córdoba',
         'Estrella y Rocio': 'Estrella y Rocío', 'Reina de San Joaquin': 'Reina de San Joaquín', 'Angel del Cielo': 'Ángel del Cielo',
         'Maria Santísima de las Penas': 'María Santísima de las Penas', 'Siempre, Trás de Tí': 'Siempre, Tras de Ti',
         'Expiracion y Victoria': 'Expiración y Victoria', 'Señor de los Agligidos': 'Señor de los Afligidos', 'Flagelum': 'Flagellum',
         'Al compás de tus rosario': 'Al compás de tus rosarios', 'Rosario Es tu Realejo y al Cielos Tres Caídas': 'Rosario es tu realejo y al cielo Tres Caídas'}
# El mismo compositor con el apellido mal escrito en alguna base: manda el de su ficha en Patrimonio Musical (23-dic-2026)
AUTORES = [('Ricardo Dorado Jaineiro', 'Ricardo Dorado Janeiro'), ('Moisés Viretti Fernández', 'Moisés Viretti Hernández'), ('Manuel Vilches Martínez', 'Manuel Vílchez Martínez'),
           ('Manuel Jesús Guerrero Martín', 'Manuel Jesús Guerrero Marín'), ('Andrés Martos Calle', 'Andrés Martos Calles')]
def romanos(s):
    # «Iii Aniversario», «(Ii)»: en mayúsculas. «Vi» solo si numera algo («Cuando te vi» no se toca)
    s = re.sub(r'\b(Ii|Iii|Iv|Vii|Viii|Ix|Xi|Xii|Xiii|Xiv|Xv|Xvi|Xx|Xxv)\b', lambda m: m.group(1).upper(), s)
    s = re.sub(r'\b([IVX]+-)([ivx]+)\b', lambda m: m.group(1) + m.group(2).upper(), s)  # «(I-iii)»
    return re.sub(r'\bVi (?=Estación|Aniversario)', 'VI ', s)
NOMBRES = [('Luís', 'Luis'), ('Ruíz', 'Ruiz'), ('Juán', 'Juan'), ('Maria', 'María'), ('Joaquin', 'Joaquín'), ('Garcia', 'García'),
           ('Martinez', 'Martínez'), ('Rodriguez', 'Rodríguez')]
def espacios(s):
    s = s.replace('Cristo de la Sancre', 'Cristo de la Sangre')
    s = re.sub(r'\b(de|del|los|la|el) \1\b', r'\1', s)
    s = re.sub(r' +([,;)])', r'\1', s); s = re.sub(r'\( +', '(', s); s = re.sub(r'…\.+|\.{4,}', '…', s)
    s = re.sub(r'…(?=\w)', '… ', s)
    return re.sub(r'  +', ' ', s).strip()
def titulo(s):
    s = FIJOS.get(s, s)
    s = re.sub(r'\b([Tt])í\b', r'\1i', s); s = re.sub(r'\bFé\b', 'Fe', s); s = re.sub(r'\bVírgen\b', 'Virgen', s)
    s = s.replace('Misericorida', 'Misericordia'); s = re.sub(r'\bDiós\b', 'Dios', s)
    return espacios(romanos(s))
def autor(s):
    if 'Rodrigues' not in s:
        s = re.sub(r'\bJose\b', 'José', s)
    for a, b in AUTORES: s = re.sub(r'\b%s\b' % a, b, s)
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
