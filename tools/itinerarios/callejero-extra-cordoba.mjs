// Ocho Capitales · Córdoba: añade al callejero en caché (cache/osm-cordoba.json) lo que le falta para trazar los recorridos:
// - las calles de Alcolea, que quedan fuera de su caja (Dolores de Alcolea);
// - los puentes sin nombre de calle pero con «bridge:name» (el Puente Romano: comun.mjs lo lee como nombre);
// - la Carretera Palma del Río, que no venía en la descarga original;
// - las calles de El Higuerón, también fuera de la caja (la víspera de la Compasión, antes Sangre de El Higuerón; 9-dic-2026).
// Misma consulta de Overpass que geocodificar.mjs. Uso: node --dns-result-order=ipv4first tools/itinerarios/callejero-extra-cordoba.mjs
// (datos © colaboradores de OpenStreetMap, ODbL)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const f = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cache', 'osm-cordoba.json');
const al = '37.922,-4.695,37.948,-4.655', hi = '37.855,-4.870,37.880,-4.835', co = '37.841,-4.852,37.971,-4.700';
const q = `[out:json][timeout:120];(way["highway"]["name"](${al});way["place"="square"]["name"](${al});way["highway"]["alt_name"](${al});nwr["amenity"="place_of_worship"]["name"](${al});`
  + `way["highway"]["name"](${hi});way["place"="square"]["name"](${hi});way["highway"]["alt_name"](${hi});nwr["amenity"="place_of_worship"](${hi});`
  + `way["highway"]["bridge:name"](${co});way["highway"]["name"~"Palma del R"](${co}););out geom tags;`;
// overpass-api.de puede rechazar esta IP: se prueban también dos réplicas
const SERVIDORES = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
let nuevo = null;
for (let i = 0; i < 6 && !nuevo; i++) {
  const url = SERVIDORES[i % SERVIDORES.length];
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'OchoCapitales-rutas/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
    const tx = await r.text();
    if (r.ok && tx.startsWith('{')) nuevo = JSON.parse(tx); else console.error('Overpass respondió', r.status, 'en', url);
  } catch (err) { console.error('Overpass falló en', url, err.message); }
  if (!nuevo) await new Promise((s) => setTimeout(s, 10000 * 2 ** Math.min(i, 3)));
}
if (!nuevo) { console.error('Overpass sin respuesta; no se toca la caché'); process.exit(1); }
const osm = JSON.parse(fs.readFileSync(f, 'utf8'));
const ya = new Set(osm.elements.map((e) => e.type + e.id));
const mas = nuevo.elements.filter((e) => !ya.has(e.type + e.id));
osm.elements.push(...mas);
fs.writeFileSync(f, JSON.stringify(osm));
console.log(`${mas.length} elementos añadidos a ${path.relative(process.cwd(), f)} (Alcolea, El Higuerón, puentes con bridge:name, Carretera Palma del Río)`);
