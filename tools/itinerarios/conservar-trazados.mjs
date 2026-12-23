// Ocho Capitales: último paso al regenerar recorridos (unir → geocodificar → enrutar → este; en Jaén, después de afinar-jaen.py).
// El 23-dic-2026 se revisaron los trazados de las ocho capitales con los itinerarios oficiales. enrutar.mjs los rehace con el camino más
// corto entre puntos y perdería esa revisión, así que aquí:
//   1. Si el itinerario que sale de la cadena es el mismo que se revisó (trazados-revisados.json guarda su huella), se recupera el
//      recorrido publicado (el de HEAD en git), con sus puntos y su dibujo.
//   2. Si ha cambiado (los de 2027, por ejemplo), vale el nuevo: se quitan las idas y vueltas cortas y se marca lo que va por dentro del
//      templo. Las largas no se tocan: las señala revisar-trazados.mjs y se miran con el itinerario oficial.
// Uso: node tools/itinerarios/conservar-trazados.mjs [ciudad]
//      node tools/itinerarios/conservar-trazados.mjs --fijar <ciudad>   apunta como revisados los recorridos de esa ciudad tal como están
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CIUDADES, itinerario, quitarIdasYVueltas, tramosPorDentro } from './trazados.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const F_REVISADOS = path.join(RAIZ, 'tools', 'itinerarios', 'trazados-revisados.json');
const CORTA_M = 60;
const args = process.argv.slice(2), fijar = args.includes('--fijar'), solo = args.find((a) => a !== '--fijar');
if ((solo && !CIUDADES.includes(solo)) || (fijar && !solo)) { console.error(`Falta la ciudad o no existe. Son: ${CIUDADES.join(', ')}`); process.exit(1); }

const revisados = fs.existsSync(F_REVISADOS) ? JSON.parse(fs.readFileSync(F_REVISADOS, 'utf8')) : {};
const huella = (puntos) => crypto.createHash('sha256').update(itinerario(puntos)).digest('hex').slice(0, 12);

for (const ciudad of solo ? [solo] : CIUDADES) {
  const rel = `site/data/recorridos/${ciudad}.json`, fichero = path.join(RAIZ, rel);
  const R = JSON.parse(fs.readFileSync(fichero, 'utf8'));
  if (fijar) {
    // Se guardan también las huellas anteriores: en Granada la lista de calles se rehizo a mano con la guía de la Federación, y la que da
    // la cadena (más corta) es otra, pero le corresponde el mismo recorrido revisado.
    const antes = revisados[ciudad] || {}, ahora = {};
    for (const [slug, h] of Object.entries(R.hermandades)) for (const [capa, p] of Object.entries(h.tramos)) {
      const clave = `${slug}|${capa}`;
      ahora[clave] = [...new Set([huella(p), ...(antes[clave] || [])])];
    }
    revisados[ciudad] = ahora;
    fs.writeFileSync(F_REVISADOS, JSON.stringify(revisados) + '\n');
    console.log(`${ciudad}: ${Object.keys(ahora).length} recorridos apuntados como revisados`);
    continue;
  }
  const publicado = JSON.parse(execFileSync('git', ['show', `HEAD:${rel}`], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1 << 28 })).hermandades;
  let iguales = 0, quitadas = 0; const nuevos = [];
  for (const [slug, h] of Object.entries(R.hermandades)) for (const [capa, puntos] of Object.entries(h.tramos)) {
    const clave = `${slug}|${capa}`, antes = publicado[slug]?.tramos[capa];
    if (antes && (revisados[ciudad]?.[clave] || []).includes(huella(puntos))) { h.tramos[capa] = antes; iguales++; continue; }
    nuevos.push(clave);
    // primero lo que va por dentro: la vuelta por fuera del templo no es una ida y vuelta que haya que recortar
    for (const k of tramosPorDentro(ciudad, puntos)) { delete puntos[k].via; puntos[k].interior = true; }
    quitadas += quitarIdasYVueltas(puntos, CORTA_M);
  }
  fs.writeFileSync(fichero, JSON.stringify(R));
  console.log(`${ciudad}: ${iguales} con el trazado revisado · ${nuevos.length} nuevos o cambiados${nuevos.length ? ` (${nuevos.join(', ')})` : ''} · ${quitadas} idas y vueltas cortas quitadas`);
}
if (!fijar) console.log('Ahora: node tools/itinerarios/revisar-trazados.mjs');
