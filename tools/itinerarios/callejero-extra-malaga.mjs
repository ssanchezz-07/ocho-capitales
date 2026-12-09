// Ocho Capitales · Málaga: añade al callejero en caché (cache/osm-malaga.json) el barrio del Puerto de la Torre, que queda fuera de la
// caja de la ciudad (geocodificar.mjs: CENTRO.malaga ± radio). Ahí sale Dolores del Puerto de la Torre (Viernes de Dolores; itinerario
// del comunicado de Movilidad del Ayuntamiento del 27-mar-2026). Sin sus calles, todos los puntos caían encima de la parroquia y no se
// dibujaba (DECISIONS, 7-dic). El recuadro se solapa con la caja de la ciudad unos 600 m, para que la red quede unida. Misma consulta de
// Overpass que geocodificar.mjs, como callejero-extra-sevilla.mjs; no repite elementos que ya estén (manda la caché de la ciudad).
// Las vías SIN nombre del barrio entran solo si quedan enteras fuera de la caja de la ciudad (red de enrutar.mjs, no índice de calles).
// Además, VIAS: vías sueltas SIN nombre de la barriada de Santa María Goretti (Desamparados, Sábado de Pasión), que unen calles que
// en la caché quedaban cortadas: tres rotondas sin nombre (una al norte de Corregidor Antonio de Bobadilla, donde llega a Corregidor
// Francisco de Molina), once calzadas sin nombre y el paso de peatones que une los dos trozos de Alozaina. Sin ellas, el dibujo daba
// dos rodeos (681 m para 144 en recta al salir y 543 m para 181 en Alozaina; DECISIONS, 7-dic). Probado el 9-dic sobre la caché con el
// Puerto de la Torre: Desamparados queda sin rodeos y no cambia ninguna otra hermandad de Málaga. No entraron todas las aceras y pasos
// de la barriada (abrían un rodeo nuevo de 548 m entre Ortega y Gasset y Juan Gris) ni solo las rotondas (otro de 1.007 m en Molina).
// Churriana no se añade: Dolores de Churriana no tiene itinerario con fuente aceptada (decisión de Pablo del 7-dic).
// geocodificar.mjs avisa y no escribe Málaga si falta el testigo (TESTIGOS.malaga: la parroquia, way 703306764).
// Uso (antes de geocodificar.mjs y enrutar.mjs, cada vez que se vuelva a bajar la caché):
//   node tools/itinerarios/callejero-extra-malaga.mjs
// (datos © colaboradores de OpenStreetMap, ODbL)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const f = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cache', 'osm-malaga.json');
const UA = 'OchoCapitales/1.0 (https://github.com/ssanchezz-07/ocho-capitales; portal cofrade sin animo de lucro)';
const CAJAS = { 'puerto-de-la-torre': '36.733,-4.522,36.768,-4.465' };
// la caja de la ciudad (geocodificar.mjs: CENTRO.malaga = [36.7213, -4.4214, 0.04], 1,25 veces en longitud): si cambia allí, cámbiala aquí
const CIUDAD = [36.7213 - 0.04, -4.4214 - 0.04 * 1.25, 36.7213 + 0.04, -4.4214 + 0.04 * 1.25];
const dentroCiudad = (g) => g.lat >= CIUDAD[0] && g.lat <= CIUDAD[2] && g.lon >= CIUDAD[1] && g.lon <= CIUDAD[3];
const SIN_NOMBRE = '^(footway|pedestrian|path|residential|living_street|unclassified)$';
const VIAS = [98704322, 98704331, 98704334, 98885173, 98885188, 99014161, 99014770, 344999458, 559410526, 634232399, 634418638, 665434964, 665434965, 1204042119, 1204042120];
const SERVIDORES = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const osm = JSON.parse(fs.readFileSync(f, 'utf8'));
const ya = new Set(osm.elements.map((e) => e.type + e.id));
let total = 0;
const CONSULTAS = Object.entries(CAJAS).map(([nom, bb]) => [nom, `[out:json][timeout:120];(way["highway"]["name"](${bb});way["place"="square"]["name"](${bb});way["highway"]["alt_name"](${bb});nwr["amenity"="place_of_worship"]["name"](${bb});way["highway"~"${SIN_NOMBRE}"][!"name"](${bb}););out geom tags;`]);
CONSULTAS.push(['desamparados', `[out:json][timeout:120];way(id:${VIAS.join(',')});out geom tags;`]);
for (const [nom, q] of CONSULTAS) {
  let nuevo = null;
  for (let i = 0; i < 8 && !nuevo; i++) {
    const url = SERVIDORES[i % SERVIDORES.length];
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
      const tx = await r.text();
      if (r.ok && tx.startsWith('{')) nuevo = JSON.parse(tx);
      else console.error('Overpass respondió', r.status, 'en', url);
    } catch (err) { console.error('Overpass falló en', url, err.message); }
    if (!nuevo) await new Promise((s) => setTimeout(s, 10000 * 2 ** Math.min(i, 4)));
  }
  if (!nuevo) { console.error('Overpass sin respuesta para', nom, '; no se toca la caché'); process.exit(1); }
  if (nom === 'desamparados') { const f2 = VIAS.filter((id) => !nuevo.elements.some((e) => e.id === id)); if (f2.length) console.error(`Aviso: OSM ya no tiene ${f2.length} de las vías sueltas (${f2.join(', ')}); hay que volver a probar Desamparados`); }
  // (las vías sin nombre de las cajas, solo si no tienen ningún vértice dentro de la caja de la ciudad; las VIAS, todas)
  const mas = nuevo.elements.filter((e) => !ya.has(e.type + e.id) && (nom === 'desamparados' || !(e.tags && e.tags.highway && !e.tags.name && !e.tags.alt_name && (e.geometry || []).some((g) => g && dentroCiudad(g)))));
  for (const e of mas) ya.add(e.type + e.id);
  osm.elements.push(...mas); total += mas.length;
  console.log(`${nom}: ${mas.length} elementos nuevos de ${nuevo.elements.length} (Overpass ${nuevo.osm3s && nuevo.osm3s.timestamp_osm_base})`);
}
fs.writeFileSync(f, JSON.stringify(osm));
console.log(`${total} elementos añadidos a ${path.relative(process.cwd(), f)} (Puerto de la Torre; con las vías sin nombre de fuera de la caja)`);
