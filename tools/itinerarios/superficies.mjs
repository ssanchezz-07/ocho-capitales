// Ocho Capitales: rehace SOLO las superficies de un plano ya publicado (plazas, agua, parques, playas, templos y casas hermandad),
// sin tocar calles, etiquetas, origen ni recorridos. Sirve cuando no está el extracto completo de OSM con el que se hizo el plano.
// Entrada: una respuesta de Overpass («out geom») por capital. © colaboradores de OpenStreetMap (ODbL). Mismas reglas que plano.mjs.
// Uso: node tools/itinerarios/superficies.mjs <ciudad> <respuesta.json>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const TEMPLOS = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'sources', 'templos.json'), 'utf8'));
const [ciudad, archivo] = process.argv.slice(2); if (!ciudad || !archivo) { console.error('Uso: superficies.mjs <ciudad> <respuesta.json>'); process.exit(1); }
const dest = path.join(DIR, '..', '..', 'site', 'data', 'planos', ciudad + '.json'), P = JSON.parse(fs.readFileSync(dest, 'utf8'));
const canon = (n) => (TEMPLOS[ciudad] || {})[n] || n;
const xy = (p) => [Math.round((p.lon - P.origen[1]) * P.kx), Math.round((P.origen[0] - p.lat) * P.ky)];
const dentro = (g) => g.some(([x, y]) => Math.abs(x) <= P.ancho / 2 && Math.abs(y) <= P.alto / 2);
function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1], cerrado = a[0] === b[0] && a[1] === b[1]; let idx = 0, md = -1;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const d = cerrado ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / Math.hypot(dx, dy);
    if (d > md) { md = d; idx = i; }
  }
  if (!cerrado && md <= tol) return [a, b];
  return [...dp(pts.slice(0, idx + 1), tol).slice(0, -1), ...dp(pts.slice(idx), tol)];
}
// los trozos de contorno de una relación se cosen por sus extremos hasta cerrar el anillo
function anillos(e) {
  const k = (p) => p.lat.toFixed(7) + ',' + p.lon.toFixed(7);
  let l = (e.type === 'way' ? [e.geometry] : (e.members || []).filter((m) => m.type === 'way' && m.role !== 'inner').map((m) => m.geometry)).filter(Boolean).map((g) => g.filter(Boolean)).filter((g) => g.length > 1);
  const out = [];
  while (l.length) {
    let g = l.shift(), sigue = true;
    while (sigue && k(g[0]) !== k(g[g.length - 1])) {
      sigue = false; const f = k(g[g.length - 1]);
      for (let i = 0; i < l.length; i++) { const h = l[i]; if (k(h[0]) === f) g = [...g, ...h.slice(1)]; else if (k(h[h.length - 1]) === f) g = [...g, ...h.slice(0, -1).reverse()]; else continue; l.splice(i, 1); sigue = true; break; }
    }
    if (g.length > 3 && k(g[0]) === k(g[g.length - 1])) out.push(g.map(xy));
  }
  return out.filter(dentro);
}
const sup = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1]; return Math.abs(s / 2); };
const areas = { plazas: [], agua: [], parques: [], playas: [], edificios: [] }, vistos = new Set();
for (const e of JSON.parse(fs.readFileSync(archivo, 'utf8')).elements) {
  if (vistos.has(e.type + e.id)) continue; vistos.add(e.type + e.id);
  const t = e.tags || {};
  const zona = t.place === 'square' || t['area:highway'] || ((t.highway === 'pedestrian' || t.highway === 'footway') && t.area === 'yes') ? 'plazas'
    : t.natural === 'water' || t.waterway === 'riverbank' ? 'agua' : t.leisure === 'park' || t.leisure === 'garden' ? 'parques' : t.natural === 'beach' || t.natural === 'sand' ? 'playas' : null;
  const templo = t.amenity === 'place_of_worship', casa = t.building && /hermandad|cofrad/i.test(t.name || '');
  if (!zona && !templo && !casa) continue;
  for (const g of anillos(e)) {
    if (zona && sup(g) < (zona === 'parques' ? 1500 : zona === 'plazas' ? 250 : 400)) continue;
    const s = dp(g, 1.2); if (s.length < 4) continue;
    if (zona) areas[zona].push(s.flat()); else areas.edificios.push({ n: canon(t.name || ''), c: templo ? 'templo' : 'casa', p: s.flat() });
  }
}
const cuenta = (a) => Object.entries(a || {}).map(([k, v]) => k + ' ' + v.length).join(', ');
console.log(ciudad, '· antes:', cuenta(P.areas), '· ahora:', cuenta(areas));
for (const k of ['mar', 'nombres']) if (P.areas[k]) areas[k] = P.areas[k]; // el mar viene hecho con la línea de costa y los nombres del agua, de nombres-agua.py
P.areas = areas; fs.writeFileSync(dest, JSON.stringify(P));
