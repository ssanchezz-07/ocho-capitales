// Ocho Capitales · Huelva: añade al callejero en caché (cache/osm-huelva.json) vías SIN nombre de OpenStreetMap que faltan para trazar
// los recorridos. La caché (geocodificar.mjs) solo baja las vías con nombre, y en Huelva faltaban las rotondas, que en OSM casi nunca
// llevan nombre: el dibujo no podía pasar por ellas y daba la vuelta por otro sitio o iba en recta (La Fe por la Avenida Federico Molina,
// El Perdón entre el Santuario de la Cinta y Río de la Plata). Entran solo vías que no empeoran el dibujo de ninguna hermandad:
// · todas las rotondas sin nombre de la caja de la ciudad (junction=roundabout o circular, de calles andables): 198 el 1-dic-2026;
// · y, una a una, las vías sin nombre por las que pasa el dibujo de una hermandad que mejora (VIAS, abajo, con el motivo).
// Cada grupo se probó por separado sobre lo anterior (DECISIONS, 1-dic): entra si ningún tramo de ninguna hermandad tiene más metros
// fuera de las calles, un espolón (ida y vuelta) nuevo de 20 m o más o un rodeo nuevo, y alguno mejora. No entraron: todas las vías sin
// nombre (26 espolones nuevos, de aceras y pasos de cebra), todas las que no son aceras (22 espolones nuevos), el resto de calzadas sin
// nombre (no cambian nada), las de La Fe en Pío XII (dos rodeos de más de 1.200 m) ni las aceras de El Prado (no cambian su dibujo).
// Revisión de mapas del 1-dic (ronda 4): hasta entonces no se cumplía en El Perdón. Con las rotondas, el punto «Santuario Cinta» (que caía
// en la Carretera de La Cinta, 95 m al sur del santuario) se dibujaba con una ida y vuelta por la carretera (espolones nuevos de 125 m en
// la cruz y 105 m en el palio), y no era la del itinerario. Con ese punto en Obispo García Lahiguera (LUGARES_HERMANDAD de
// geocodificar.mjs), se volvió a medir con la caché sin estas vías (salvo los TESTIGOS) y con ellas: ningún tramo empeora y 9 mejoran
// (fuera de las calles, de 4.868 a 3.492 m; espolones de 20 m o más, de 7 a 3; rodeos, 1 y 1).
// No toca ningún elemento que ya esté en la caché (manda la caché de la ciudad). Misma caja que geocodificar.mjs (CENTRO.huelva).
// geocodificar.mjs avisa y no escribe Huelva si faltan (TESTIGOS).
// Uso (antes de geocodificar.mjs y enrutar.mjs, cada vez que se vuelva a bajar la caché):
//   node tools/itinerarios/callejero-extra-huelva.mjs
// (datos © colaboradores de OpenStreetMap, ODbL)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const f = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cache', 'osm-huelva.json');
const UA = 'OchoCapitales/1.0 (https://github.com/ssanchezz-07/ocho-capitales; portal cofrade sin animo de lucro)';
// la caja de la ciudad (geocodificar.mjs: CENTRO.huelva = [37.2614, -6.9447, 0.035], 1,25 veces en longitud): si cambia allí, cámbiala aquí
const [la, lo, r] = [37.2614, -6.9447, 0.035];
const CAJA = [la - r, lo - r * 1.25, la + r, lo + r * 1.25].join(',');
const ANDABLE = '^(primary|secondary|tertiary|residential|pedestrian|living_street|unclassified|footway|steps|service|road|path|cycleway|trunk)(_link)?$';
// vías sueltas (OSM way), por la hermandad cuyo dibujo arreglan
const VIAS = {
  // paso peatonal de la Plaza de Isabel la Católica: el paso de La Misericordia ya no va y vuelve 35 m por Alonso Sánchez
  1297379655: 'La Misericordia',
  // calzadas y un acceso junto a la Avenida de las Adoratrices y Fray Junípero Serra: el paso de El Resucitado, 16 m menos fuera de las calles
  64971681: 'El Resucitado', 487031225: 'El Resucitado', 852640580: 'El Resucitado',
  // calzadas de la barriada de Pérez Cubillas (Ángel Serradilla, Mazagón, Plaza Juan XXIII): La Salud, cruz y paso, 88 m menos fuera
  // de las calles y un rodeo menos (de Ángel Serradilla a Mazagón, 635 m, que traían las rotondas)
  43285080: 'La Salud', 55217201: 'La Salud', 99696475: 'La Salud', 99715022: 'La Salud', 380003588: 'La Salud', 398223710: 'La Salud', 443675376: 'La Salud',
  // calzada y paso junto a la Cuesta de las Tres Caídas: el palio de Los Mutilados ya no va y vuelve 45 m
  396621725: 'Los Mutilados', 949032291: 'Los Mutilados',
  // la explanada del templo de El Perdón (Plaza Cristo del Perdón y Plaza de los Estados Unidos): sale y entra por ella, no en recta
  // a través de las manzanas (76 m menos fuera de las calles en la cruz y en el palio)
  487179051: 'El Perdón', 895188833: 'El Perdón', 895188834: 'El Perdón', 1119568945: 'El Perdón', 1119568946: 'El Perdón',
};
const osm = JSON.parse(fs.readFileSync(f, 'utf8'));
const ya = new Set(osm.elements.map((e) => e.type + e.id));
const q = `[out:json][timeout:120];(way["highway"~"${ANDABLE}"]["junction"~"^(roundabout|circular)$"][!"name"](${CAJA});way(id:${Object.keys(VIAS).join(',')}););out geom tags;`;
let nuevo = null;
for (let i = 0; i < 4 && !nuevo; i++) {
  const r2 = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
  const tx = await r2.text();
  if (r2.ok && tx.startsWith('{')) nuevo = JSON.parse(tx);
  else { console.error('Overpass respondió', r2.status); await new Promise((s) => setTimeout(s, 20000 * (i + 1))); }
}
if (!nuevo) { console.error('Overpass sin respuesta; no se toca la caché'); process.exit(1); }
const faltan = Object.keys(VIAS).filter((id) => !nuevo.elements.some((e) => e.type === 'way' && String(e.id) === id));
if (faltan.length) console.error(`Aviso: OSM ya no tiene ${faltan.length} de las vías sueltas (${faltan.join(', ')}); hay que volver a probar sus hermandades`);
const mas = nuevo.elements.filter((e) => !ya.has(e.type + e.id) && e.geometry && e.tags && !e.tags.name);
osm.elements.push(...mas);
fs.writeFileSync(f, JSON.stringify(osm));
const rot = mas.filter((e) => e.tags.junction).length;
console.log(`${mas.length} vías sin nombre añadidas a ${path.relative(process.cwd(), f)}: ${rot} rotondas y ${mas.length - rot} sueltas (Overpass ${nuevo.osm3s && nuevo.osm3s.timestamp_osm_base})`);
