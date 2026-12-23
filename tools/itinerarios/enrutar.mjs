// Ocho Capitales: hace que los recorridos sigan las CALLES en el plano.
// Los itinerarios oficiales solo dan puntos sueltos (calles por las que pasa a cada hora); unirlos con rectas cruza
// manzanas. Aquí se construye el grafo de calles de OpenStreetMap (los nodos compartidos tienen coordenadas idénticas)
// y, entre cada par de puntos seguidos, se busca el camino más corto por calles transitables a pie.
// Si el camino es demasiado largo para ser verosímil (más de 2,6 veces la recta y 500 m de más), se deja la recta:
// mejor una recta honesta que un rodeo inventado.
// Escribe en cada punto de site/data/recorridos/<ciudad>.json el campo «via»: [[lat,lon],…] hasta el punto siguiente.
// Si un punto trae «por» ([[lat,lon],…], lo pone geocodificar.mjs cuando el itinerario oficial va por calles que no están entre los
// puntos), el camino hasta el siguiente pasa por esos nodos, en orden, aunque no sea el más corto. Tienen que ser nodos de la caché;
// si no lo son o no hay camino, se avisa, no se escribe la ciudad y el script sale con error.
// Uso: node tools/itinerarios/enrutar.mjs [ciudad]      (después de geocodificar.mjs; antes de conservar-trazados.mjs)
// Después hay que pasar SIEMPRE conservar-trazados.mjs, que recupera los trazados revisados el 23-dic-2026, y revisar-trazados.mjs.
// En Huelva mueve algunos puntos (ESPOLON_FUERA_ITINERARIO: al nodo donde el dibujo da la vuelta; RODEO_EN_SU_CALLE: a donde el camino
// entra en su calle o sale de ella; EN_LA_ARISTA: un estimado, al nodo del dibujo): hay que pasarlo siempre justo después de
// geocodificar.mjs, nunca dos veces seguidas sobre su propia salida (la segunda vez partiría de los puntos ya movidos).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENLACES, uniones } from './enlaces.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(DIR, '..', '..');
const ANDABLE = /^(primary|secondary|tertiary|residential|pedestrian|living_street|unclassified|footway|steps|service|road|path|cycleway|trunk)(_link)?$/;
// Vías que OSM tiene «en obras» (highway=construction) por las que se sabe que pasaron las cofradías de 2026, y que entran en el grafo como
// cualquier calle. Solo estas, por su id: las demás vías en obras siguen fuera. Huelva (6-dic): Calle Carmen (ways 487138335 y 83016268) y el
// trozo de Tendaleras que llega a ella (way 1547658905), en obras en OSM por la urbanización del antiguo Mercado del Carmen. El Calvario pasó
// por ellas el Lunes Santo de 2026: el itinerario oficial del Consejo («Templo, Jesús del Calvario, Tendaleras, Carmen, Avenida Portugal,
// Béjar, Gravina, Placeta, Carrera Oficial…», https://consejohermandadeshuelva.es/horarios-e-itinerarios-del-lunes-santo-2026/) y la crónica
// de Huelva Buenas Noticias del 30-mar-2026 («transita por calles como Tendaleras, Carmen o Béjar»,
// https://huelvabuenasnoticias.com/2026/03/30/el-calvario-que-exhala-esperanza-silencia-las-calles-de-huelva/). Sin ellas, su salida daba
// la vuelta por Luca de Tena, Rascón y Las Bocas (un rodeo de 497 m para una recta de 199). El trozo sin nombre que une Tendaleras con
// esa esquina (way 1547660991, también en obras) va en uniones-osm-huelva.json.
const OBRAS_ANDABLES = { huelva: new Set([487138335, 83016268, 1547658905]) };
const solo = process.argv[2];
// Ciudades donde un rodeo (camino de más de 300 m y más del doble de la recta) que sale de un punto «estimado» o llega a él se deja
// en recta: el punto no es de una calle conocida, y el camino por calles hasta él sería inventado. Huelva (1-dic): los siete rodeos
// de «Barrio Obrero» (un barrio, no una calle) en La Sagrada Cena, La Salud y La Victoria. En las demás capitales no se ha medido. El
// largo es el del dibujo, con los trozos del punto a la red (ronda 2: «Parque A. Sánchez», estimado a 65 m de la red, daba 236 m de
// camino y 301 m de dibujo, por Guillermo Poole de Arco, en el palio de Los Mutilados).
const RECTA_SI_ESTIMADO = new Set(['huelva']);
// Ciudades con el itinerario oficial de cada hermandad, calle a calle (Huelva: el del Consejo, huelva-2026-consejo.json). Ahí, el camino
// entre dos puntos prefiere las calles que nombra el itinerario oficial de esa hermandad: sus metros cuentan PREFERIR_F veces (un
// camino por ellas gana si no es más de 1/0,7 = 1,43 veces más largo). El programa de «El Llamador» solo da una calle cada media hora,
// y el camino más corto entre dos de ellas se iba a veces por otras: de «Puerto» a la carrera oficial (La Placeta), por Méndez Núñez y
// Plus Ultra, cuando el itinerario oficial va por Isabel II y José Nogales, y el cortejo volvía luego por Plus Ultra (revisión del
// 1-dic, ronda 2). Las uniones (ENLACES y plazas sueltas) no tienen nombre y cuentan enteras. En las demás capitales no se usa.
const ITINERARIO_OFICIAL = { huelva: 'huelva-2026-consejo.json' };
const PREFERIR_F = 0.7;
// Nombres del itinerario oficial que OpenStreetMap escribe de otra manera (por su núcleo, nucleoN), comprobados en la caché el 1-dic:
// «Obispo Garcia La Higuera» es la Calle Obispo García Lahiguera (way 130276999, la que sube del Santuario de la Cinta a San Bartolomé
// de la Torre; El Perdón); «Camarada Juan Cerrejón», la Calle Camarada Cerrejón Limón (El Prado; el mismo alias que alias-calles-huelva.json
// da a «El Llamador»); «Plaza XII de Octubre», la Plaza del 12 de Octubre (El Nazareno); «Escacena de Campo», errata del Consejo por
// Escacena del Campo, que el mismo itinerario escribe bien dos veces (El Prado), y «Rio Guadaira», la Calle Río Guadaría (La Salud;
// también en alias-calles-huelva.json). Sin ellos, esas calles no contaban como del itinerario
// (ni para preferirlas en el camino ni para la ida y vuelta que el itinerario dice).
const ALIAS_OFICIAL = { huelva: { 'obispo garcia la higuera': 'Obispo García Lahiguera', 'camarada juan cerrejon': 'Camarada Cerrejón Limón', 'xii de octubre': '12 de Octubre', 'escacena de campo': 'Escacena del Campo', 'rio guadaira': 'Río Guadaría' } };
// Y, desde el 1-dic, en su orden: cada punto del programa se empareja con su calle del itinerario oficial (el emparejamiento en orden que
// casa más puntos, como una subsecuencia común más larga; «Plaza Niña» casa con «Plaza Isabel la Católica» por su alt_name de OSM), y el
// camino entre dos puntos prefiere (PREFERIR_F) solo las calles que el itinerario pone ENTRE esos dos puntos; las demás cuentan enteras.
// Antes valía cualquier calle del itinerario, también las de la vuelta: El Prendimiento (cruz) iba de Cristóbal Colón a Cristóbal Colón
// por Navarra, Pérez Galdós y Menéndez Pelayo, y El Prado volvía 90 m por Federico Molina. Si un punto no casa, valen las calles entre
// los puntos que sí casan antes y después.
// En el tramo que sale de la carrera oficial («C. OFICIAL», La Placeta), también las calles de la carrera, que el itinerario oficial no
// nombra («La Placeta, CARRERA OFICIAL, San Salvador…»): las que «El Llamador» pone en la celda que sigue a «C. OFICIAL» (Plaza de las
// Monjas en 31 tramos, Espronceda y Concepción en 4, Plus Ultra en 2) y Plus Ultra, la calle que sale de La Placeta hacia ellas. Sin
// esto, el camino de La Placeta a las Monjas volvía por Bocas o José Nogales, las calles por las que se llega. Solo en ese tramo: en los
// demás, un atajo por la carrera (Méndez Núñez y Plus Ultra) le ganaba al itinerario oficial (Isabel II y José Nogales).
// Y en los que siguen, mientras el punto de salida sea una calle de la carrera: «Plus Ultra», la celda que sigue a «C. OFICIAL» en la cruz
// de Los Estudiantes y el palio de La Esperanza, cae en La Placeta, el mismo nodo (cercano() la pone en su vértice más cercano al punto
// anterior), y su par hasta «Plaza Constitución» volvía por Bocas, Rascón, Hernán Cortés, Gobernador Alonso y Vázquez López, el camino
// de llegada (330 y 185 m de ida y vuelta que los medidores no veían, porque el par de 0 m del medio cortaba la comparación; revisión
// de mapas del 1-dic, ronda 3). Ahora va por Plus Ultra, Concepción y las Monjas, como el palio de Los Estudiantes.
const CARRERA_CALLES = { huelva: ['Plus Ultra', 'Concepción', 'Espronceda', 'Plaza de las Monjas'] };
// Ciudades (con ITINERARIO_OFICIAL) donde, si el dibujo llega a un punto y vuelve por el mismo sitio 20 m o más (un espolón) por alguna
// calle que el itinerario oficial de la hermandad no nombra (ni es de la carrera oficial, CARRERA_CALLES), los dos pares de ese punto se
// dejan en recta: ese camino es inventado (revisión del 1-dic, ronda 2: 405 m de ida y vuelta por Cerro del Andévalo, Milanos, Zufre,
// Beas y Galaroza en el paso del Prado, porque la Avenida Federico Molina de OSM no se une con los soportales de Juan Cerrejón en la
// caché, que solo tiene vías con nombre). Solo si la ida y vuelta va 50 m o más por esas calles: con menos, dos rectas de varios cientos
// de metros a través de las manzanas dibujarían peor el recorrido que el espolón (el de 25 m de María Auxiliadora en El Resucitado se
// cambiaba por 644 m en recta). Las uniones sin nombre (ENLACES y plazas sueltas) no cuentan como calle fuera del itinerario.
const ESPOLON_FUERA_ITINERARIO = new Set(['huelva']), ESPOLON_FUERA_M = 50;
const RODEO_EN_SU_CALLE = new Set(['huelva']); // (abajo: el punto de un rodeo, a donde el camino entra en su calle o sale de ella)
const EN_LA_ARISTA = new Set(['huelva']); // (abajo: el dibujo que va y vuelve de un nodo a un punto que está en la arista)
// Y antes de eso, si la ida y vuelta va solo por la calle del propio punto (un punto de franja, «calle»), el punto pasa al nodo de esa
// calle donde el dibujo da la vuelta: el punto se había puesto en el vértice de su calle más cercano al anterior (geocodificar.mjs), a
// veces al final de la calle, y el cortejo no llega hasta allí. Así, «Av. Santa Marta» en El Cautivo (225 m de ida y vuelta en la cruz y
// 130 m en el palio por la avenida, que el auditor de mapas vio el 1-dic) queda en la esquina por la que sigue hacia Adoratrices.
// La llegada a la carrera oficial: si el itinerario oficial pone esta calle justo antes de «La Placeta», el par que llega a «C. OFICIAL»
// pasa por este nodo (si el punto de antes no es ya de esa calle). José Nogales: su extremo norte, donde se le juntan Isabel II y Cardenal
// Albornoz (nodo compartido por las vías 99818882, 99818890 y 137822211). Sin él, de «Puerto», «Rafael López» o «Mora Claros» se llegaba
// a La Placeta por Méndez Núñez y Plus Ultra, y se volvía por Plus Ultra hacia las Monjas (100 a 110 m de ida y vuelta en La Redención,
// El Nazareno y La Santa Cruz), cuando el itinerario oficial dice «Puerto, Isabel II, José Nogales, La Placeta» o «Mora Claros, Cardenal
// Albornoz, José Nogales, La Placeta».
const LLEGADA_CARRERA = { huelva: { 'jose nogales': [37.2583893, -6.9548648] } };
const normN = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const TIPO_N = /^(calle|plaza|avenida|avda|avd|av|paseo|puente|cuesta|glorieta|callejon|ronda|carrera|camino|pasaje|travesia|alameda|plazuela|explanada|carretera)\s+/;
const nucleoN = (s) => normN(s).replace(TIPO_N, '').replace(/^(de las|de los|de la|del|de)\s+/, '').trim();
// ¿es este punto del programa («Santuario Cinta») la calle del itinerario x («Santuario de la Cinta»)? Como nombraCalle, o con todas sus
// palabras (de 3 letras o más, sin artículos) en el nombre del itinerario
const VACIAS_N = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y']);
const palabrasN = (s) => s.split(' ').filter((w) => w.length >= 3 && !VACIAS_N.has(w));
const esLugar = (x, n) => nombraCalle([x], n) || (() => { const p = palabrasN(n), q = new Set(palabrasN(x)); return p.length >= 2 && p.every((w) => q.has(w)); })();
// ¿nombra el itinerario oficial (lista de núcleos) la calle de OSM con este núcleo? Igual, al final de su nombre, o contenido (5 letras o más)
const nombraCalle = (lista, n) => !!n && lista.some((x) => x === n || n.endsWith(' ' + x) || x.endsWith(' ' + n) || (x.length >= 5 && n.includes(x)) || (n.length >= 5 && x.includes(n)));
// Uniones que faltan en el grafo entre calles que se tocan: ENLACES y las uniones de plazas sueltas (uniones-osm-<ciudad>.json), en
// enlaces.mjs; las usa también geocodificar.mjs.

class Monticulo { // cola de prioridad binaria para Dijkstra
  constructor() { this.a = []; }
  push(n, p) { const a = this.a; a.push([p, n]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; [a[i], a[j]] = [a[j], a[i]]; i = j; } }
  pop() { const a = this.a, top = a[0], u = a.pop(); if (a.length) { a[0] = u; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; }
  get size() { return this.a.length; }
}

function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1]; let idx = 0, md = 0;
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / (Math.hypot(dx, dy) || 1); if (d > md) { md = d; idx = i; } }
  if (md <= tol) return [a, b];
  return [...dp(pts.slice(0, idx + 1), tol).slice(0, -1), ...dp(pts.slice(idx), tol)];
}

for (const f of fs.readdirSync(path.join(RAIZ, 'site', 'data', 'recorridos'))) {
  const ciudad = f.replace('.json', ''); if (solo && solo !== ciudad) continue;
  const fOsm = path.join(DIR, 'cache', `osm-${ciudad}.json`); if (!fs.existsSync(fOsm)) continue;
  const fRec = path.join(RAIZ, 'site', 'data', 'recorridos', f);
  const R = JSON.parse(fs.readFileSync(fRec, 'utf8'));
  const osm = JSON.parse(fs.readFileSync(fOsm, 'utf8'));
  // proyección local en metros
  const todos = Object.values(R.hermandades).flatMap((h) => Object.values(h.tramos).flat()).filter((p) => p.lat != null);
  const o = [todos.reduce((s, p) => s + p.lat, 0) / todos.length, todos.reduce((s, p) => s + p.lon, 0) / todos.length];
  const kx = 111320 * Math.cos(o[0] * Math.PI / 180), ky = 110540;
  const X = (la, lo) => [(lo - o[1]) * kx, (o[0] - la) * ky];
  // grafo: nodo por coordenada exacta
  const id = new Map(), nodos = [], ady = [];
  const nombres = [], idNombre = new Map(); // nombre de la vía de cada arista (para preferir las del itinerario oficial)
  const nid = (nm) => { if (!nm) return -1; let k = idNombre.get(nm); if (k === undefined) { k = nombres.length; idNombre.set(nm, k); nombres.push(nm); } return k; };
  const nodo = (la, lo) => { const k = la.toFixed(7) + ',' + lo.toFixed(7); let i = id.get(k); if (i === undefined) { i = nodos.length; id.set(k, i); nodos.push([la, lo, ...X(la, lo)]); ady.push([]); } return i; };
  const otrosNombres = new Map(); // núcleo de un nombre de una vía → núcleos de sus otros nombres (alt_name…): «Plaza Niña» es la Plaza de Isabel la Católica (way 140828225)
  for (const e of osm.elements) {
    const t = e.tags || {};
    const nms = [t.name, t.alt_name, t.old_name, t.official_name].filter(Boolean).flatMap((x) => String(x).split(';')).map(nucleoN).filter(Boolean);
    if (nms.length > 1) for (const n of nms) { if (!otrosNombres.has(n)) otrosNombres.set(n, new Set()); for (const m of nms) if (m !== n) otrosNombres.get(n).add(m); }
    const obraAndable = t.highway === 'construction' && OBRAS_ANDABLES[ciudad] && OBRAS_ANDABLES[ciudad].has(e.id);
    if (!e.geometry || !(ANDABLE.test(t.highway || '') || t.place === 'square' || obraAndable)) continue;
    if (t.access === 'private' || t.foot === 'no') continue;
    let prev = -1; const nm = nid(t.name);
    for (const g of e.geometry) {
      if (!g) { prev = -1; continue; }
      const i = nodo(g.lat, g.lon);
      if (prev >= 0 && prev !== i) { const d = Math.hypot(nodos[i][2] - nodos[prev][2], nodos[i][3] - nodos[prev][3]); ady[prev].push([i, d, nm]); ady[i].push([prev, d, nm]); }
      prev = i;
    }
  }
  // uniones que faltan en OSM entre espacios peatonales contiguos (ENLACES, arriba). Si la caché se vuelve a bajar y OSM ha movido
  // un vértice, la unión se perdería sin ruido: se avisa, esa ciudad no se escribe y el script sale con error.
  const faltan = (ENLACES[ciudad] || []).filter(([a, b]) => !id.has(a[0].toFixed(7) + ',' + a[1].toFixed(7)) || !id.has(b[0].toFixed(7) + ',' + b[1].toFixed(7)));
  if (faltan.length) { console.error(`ENLACES: no están en la caché los nodos de ${faltan.length} uniones de ${ciudad}; no se escribe su recorrido`, JSON.stringify(faltan)); process.exitCode = 1; continue; }
  for (const [a, b] of ENLACES[ciudad] || []) {
    const i = id.get(a[0].toFixed(7) + ',' + a[1].toFixed(7)), j = id.get(b[0].toFixed(7) + ',' + b[1].toFixed(7));
    const d = Math.hypot(nodos[i][2] - nodos[j][2], nodos[i][3] - nodos[j][3]); ady[i].push([j, d]); ady[j].push([i, d]);
  }
  // y las uniones de las plazas sueltas (uniones-osm-<ciudad>.json, ver enlaces.mjs). Si la caché se vuelve a bajar y OSM ha cambiado
  // sus nodos, una unión podría quedarse suelta sin ruido, o colgada de la red por un solo lado; por eso, antes de usarlas: (1) sus
  // anclajes (los puntos de cada unión que eran nodos de la caché) tienen que
  // seguir en la caché; y (2) todas tienen que quedar en la red principal (la componente mayor del grafo). Si no, se dice cuáles, no
  // se escribe la ciudad y el script sale con error.
  const lineas = uniones(ciudad);
  const sinAncla = lineas.filter((l) => l.anclas.some((q) => !id.has(q[0].toFixed(7) + ',' + q[1].toFixed(7))));
  if (sinAncla.length) { console.error(`UNIONES: ${sinAncla.length} ${sinAncla.length === 1 ? 'unión' : 'uniones'} de ${ciudad} con anclas que ya no están en la caché; no se escribe su recorrido:`, sinAncla.map((l) => l.quien).join(' · ')); process.exitCode = 1; continue; }
  const nodosU = lineas.map((l) => l.map((q) => nodo(q[0], q[1])));
  for (const ns of nodosU) for (let t = 1; t < ns.length; t++) { const p = ns[t - 1], i = ns[t]; if (p === i) continue; const d = Math.hypot(nodos[i][2] - nodos[p][2], nodos[i][3] - nodos[p][3]); ady[p].push([i, d]); ady[i].push([p, d]); }
  if (lineas.length) {
    const comp = new Int32Array(nodos.length).fill(-1); let nc = 0, mayor = -1, tmax = 0;
    for (let s = 0; s < nodos.length; s++) { if (comp[s] >= 0 || !ady[s].length) continue; const st = [s]; comp[s] = nc; let n = 0; while (st.length) { const u = st.pop(); n++; for (const [v] of ady[u]) if (comp[v] < 0) { comp[v] = nc; st.push(v); } } if (n > tmax) { tmax = n; mayor = nc; } nc++; }
    const sueltas = lineas.filter((l, k) => nodosU[k].some((i) => comp[i] !== mayor));
    if (sueltas.length) { console.error(`UNIONES: ${sueltas.length} ${sueltas.length === 1 ? 'unión' : 'uniones'} de ${ciudad} que no quedan unidas a la red principal; no se escribe su recorrido:`, sueltas.map((l) => l.quien).join(' · ')); process.exitCode = 1; continue; }
  }
  // rejilla de 60 m para encontrar el nodo más cercano
  const rej = new Map(), C = 60;
  nodos.forEach((n, i) => { if (!ady[i].length) return; const k = Math.floor(n[2] / C) + ':' + Math.floor(n[3] / C); (rej.get(k) || rej.set(k, []).get(k)).push(i); });
  const cercano = (x, y) => { let best = -1, bd = Infinity; const cx = Math.floor(x / C), cy = Math.floor(y / C); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const i of rej.get((cx + a) + ':' + (cy + b)) || []) { const d = Math.hypot(nodos[i][2] - x, nodos[i][3] - y); if (d < bd) { bd = d; best = i; } } return bd <= 90 ? best : -1; };
  // camino más corto de s a t; con «pref» (nombres de vía del itinerario oficial), sus metros cuentan PREFERIR_F veces; si hay «entre» (las
  // calles que el itinerario pone entre los dos puntos), solo esas. «largo»: metros reales
  function camino(s, t, limite, pref, entre) {
    const dist = new Map([[s, 0]]), real = new Map([[s, 0]]), de = new Map(), h = new Monticulo(); h.push(s, 0);
    const prefiere = entre || pref;
    while (h.size) {
      const [d, u] = h.pop(); if (u === t) break; if (d > dist.get(u) || d > limite) continue;
      for (const [v, w, nm] of ady[u]) { const nd = d + (prefiere && prefiere.has(nm) ? w * PREFERIR_F : w); if (nd < (dist.has(v) ? dist.get(v) : Infinity)) { dist.set(v, nd); real.set(v, real.get(u) + w); de.set(v, u); h.push(v, nd); } }
    }
    if (!dist.has(t)) return null;
    const ruta = [t]; let u = t; while (u !== s) { u = de.get(u); ruta.push(u); }
    return { largo: real.get(t), nodos: ruta.reverse() };
  }
  // las vías que nombra el itinerario oficial de cada hermandad (ITINERARIO_OFICIAL)
  const fOf = ITINERARIO_OFICIAL[ciudad] ? path.join(DIR, ITINERARIO_OFICIAL[ciudad]) : null;
  const OF = fOf && fs.existsSync(fOf) ? JSON.parse(fs.readFileSync(fOf, 'utf8')).hermandades : {};
  const nucleos = nombres.map(nucleoN);
  const preferidas = (slug) => {
    const it = OF[slug] && OF[slug].itinerario; if (!it) return null;
    const alias = ALIAS_OFICIAL[ciudad] || {};
    const lista = it.split(/,|\.(?:\s|$)/).flatMap((x) => x.split(/\s+y\s+/)).map(nucleoN).map((x) => (alias[x] ? nucleoN(alias[x]) : x)).filter((x) => x.length >= 3 && x !== 'templo');
    const carrera = [...lista, ...(CARRERA_CALLES[ciudad] || []).map(nucleoN)];
    const conjunto = (l) => new Set(nucleos.map((n, k) => (nombraCalle(l, n) ? k : -1)).filter((k) => k >= 0));
    const iP = lista.findIndex((x) => /placeta$/.test(x)), antes = iP > 0 ? lista[iP - 1] : null;
    const llega = antes && LLEGADA_CARRERA[ciudad] && LLEGADA_CARRERA[ciudad][antes];
    const nLlega = llega ? id.get(llega[0].toFixed(7) + ',' + llega[1].toFixed(7)) : undefined;
    if (llega && nLlega === undefined) { console.error(`LLEGADA_CARRERA: ${slug}: el nodo de «${antes}» no está en la caché`); process.exitCode = 1; }
    const nCarrera = (CARRERA_CALLES[ciudad] || []).map(nucleoN);
    return { tramo: conjunto(lista), carrera: conjunto(carrera), deCarrera: (n) => nombraCalle(nCarrera, n), llega: nLlega, calleLlega: antes, lista, conjunto };
  };
  let tramos = 0, porCalle = 0, rectas = 0, mismos = 0, espolonRecta = 0, recortados = 0, enArista = 0, enSuCalle = 0; const malPor = [];
  for (const [slug, h] of [...Object.entries(R.hermandades), ...Object.entries(R.extraordinarias || {})]) { const pref = preferidas(slug); for (const pts of Object.values(h.tramos)) {
    const v = pts.map((p, i) => [p, i]).filter(([p]) => p.lat != null);
    for (const [p] of v) delete p.via;
    const caminos = []; // nodos del camino de cada par seguido que va por calles (para ESPOLON_FUERA_ITINERARIO, abajo)
    let enCarrera = false; // desde «C. OFICIAL» y mientras los puntos siguientes sean calles de la carrera (CARRERA_CALLES)
    // índice de cada punto en el itinerario oficial: el emparejamiento en orden con más puntos (como una subsecuencia común más larga)
    const idx = v.map(() => -1);
    if (pref) {
      const L = pref.lista, n = L.length, m = v.length;
      const casa = (k, j) => { const P = v[k][0]; if (P.como === 'carrera oficial') return /placeta$/.test(L[j]); const partes = String(P.lugar).split('/').map(nucleoN).filter((x) => x.length >= 3); return partes.some((x) => esLugar(L[j], x) || [...(otrosNombres.get(x) || [])].some((y) => esLugar(L[j], y))); };
      const ini = v[0][0].como === 'sede' || v[0][0].como === 'estimado' ? 1 : 0, fin = m > 1 && (v[m - 1][0].como === 'sede' || v[m - 1][0].como === 'estimado') ? m - 1 : m;
      const dp = Array.from({ length: m + 1 }, () => new Int16Array(n + 1));
      for (let k = fin - 1; k >= ini; k--) for (let j = n - 1; j >= 0; j--) dp[k][j] = Math.max(dp[k + 1][j], dp[k][j + 1], casa(k, j) ? 1 + dp[k + 1][j + 1] : 0);
      // (el punto repetido en franjas seguidas, «Av. Cristóbal Colón» a las 18:00 y a las 18:30, puede casar con la misma calle: se mira también j sin avanzar)
      let k = ini, j = 0;
      while (k < fin && j < n) { if (casa(k, j) && dp[k][j] === 1 + dp[k + 1][j + 1]) { idx[k] = j; k++; j++; } else if (dp[k + 1][j] >= dp[k][j + 1]) { if (k > ini && idx[k - 1] >= 0 && casa(k, idx[k - 1])) idx[k] = idx[k - 1]; k++; } else j++; }
      if (ini) idx[0] = 0; if (fin < m) idx[m - 1] = n - 1;
    }
    // las calles del itinerario entre el punto del par k y el siguiente (o, si no casan, entre los que casan antes y después)
    const entreDe = (k) => { if (!pref) return null; let a = k; while (a >= 0 && idx[a] < 0) a--; let b = k + 1; while (b < v.length && idx[b] < 0) b++; const ia = a >= 0 ? idx[a] : 0, ib = b < v.length ? idx[b] : pref.lista.length - 1; return ib < ia ? null : pref.conjunto(pref.lista.slice(ia, ib + 1)); };
    for (let k = 0; k < v.length - 1; k++) {
      const A = v[k][0], B = v[k + 1][0]; tramos++;
      if (A.como === 'carrera oficial') enCarrera = true; else if (enCarrera && !(pref && pref.deCarrera(nucleoN(A.lugar)))) enCarrera = false;
      const [ax, ay] = X(A.lat, A.lon), [bx, by] = X(B.lat, B.lon), recta = Math.hypot(bx - ax, by - ay);
      const sinPor = () => { if (Array.isArray(A.por) && A.por.length) console.warn(`POR: ${A.lugar} → ${B.lugar}: el tramo es de menos de 25 m o cae en un solo nodo, y su «por» no se usa`); };
      if (recta < 25) { sinPor(); mismos++; continue; }
      const s = cercano(ax, ay), t = cercano(bx, by);
      if (s < 0 || t < 0 || s === t) { sinPor(); rectas++; continue; }
      let c = null;
      if (Array.isArray(A.por) && A.por.length) { // pasa por los nodos de «por», en orden; cada trozo, con el mismo límite que un tramo
        const ws = A.por.map((q) => id.get((+q[0]).toFixed(7) + ',' + (+q[1]).toFixed(7)));
        if (ws.some((w) => w === undefined || !ady[w].length)) { malPor.push(`${A.lugar}: «por» con nodos que no están en la red`); continue; }
        const seq = [s, ...ws, t], ns = [s]; let largo = 0;
        for (let j = 1; j < seq.length && ns; j++) {
          if (seq[j] === seq[j - 1]) continue;
          const rj = Math.hypot(nodos[seq[j]][2] - nodos[seq[j - 1]][2], nodos[seq[j]][3] - nodos[seq[j - 1]][3]), cj = camino(seq[j - 1], seq[j], rj * 2.6 + 500);
          if (!cj || cj.largo > rj * 2.6 + 500) { malPor.push(`${A.lugar}: sin camino por «por»`); ns.length = 0; break; }
          ns.push(...cj.nodos.slice(1)); largo += cj.largo;
        }
        if (!ns.length) continue;
        c = { largo, nodos: ns };
      } else if (pref && pref.llega !== undefined && B.como === 'carrera oficial' && nucleoN(A.lugar) !== pref.calleLlega && s !== pref.llega && t !== pref.llega) {
        const c1 = camino(s, pref.llega, recta * 2.6 + 500, pref.tramo), c2 = c1 && camino(pref.llega, t, recta * 2.6 + 500, pref.tramo);
        if (c1 && c2 && c1.largo + c2.largo <= recta * 2.6 + 500) c = { largo: c1.largo + c2.largo, nodos: [...c1.nodos, ...c2.nodos.slice(1)] };
        else c = camino(s, t, recta * 2.6 + 500, pref.tramo);
        if (!c || c.largo > recta * 2.6 + 500) { rectas++; continue; }
      } else {
        c = camino(s, t, recta * 2.6 + 500, pref && (enCarrera ? pref.carrera : pref.tramo), enCarrera ? null : entreDe(k));
        if (!c || c.largo > recta * 2.6 + 500) { rectas++; continue; }
        // (el largo del dibujo: el camino y, a cada lado, del punto a su nodo; un punto estimado puede quedar a decenas de metros de la red)
        const dibujo = c.largo + Math.hypot(nodos[s][2] - ax, nodos[s][3] - ay) + Math.hypot(nodos[t][2] - bx, nodos[t][3] - by);
        if (RECTA_SI_ESTIMADO.has(ciudad) && (A.como === 'estimado' || B.como === 'estimado') && dibujo > 300 && dibujo > 2 * recta) { rectas++; continue; }
      }
      const linea = dp(c.nodos.map((i) => [nodos[i][2], nodos[i][3], nodos[i][0], nodos[i][1]]), 3);
      A.via = linea.slice(1, -1).map((q) => [+q[2].toFixed(6), +q[3].toFixed(6)]);
      porCalle++; caminos[k] = c.nodos;
    }
    // ida y vuelta por calles que el itinerario oficial no nombra (ESPOLON_FUERA_ITINERARIO): los dos pares, en recta
    if (pref && ESPOLON_FUERA_ITINERARIO.has(ciudad)) {
      const viaDe = (ns) => dp(ns.map((i) => [nodos[i][2], nodos[i][3], nodos[i][0], nodos[i][1]]), 3).slice(1, -1).map((q) => [+q[2].toFixed(6), +q[3].toFixed(6)]);
      // el punto de franja cuya ida y vuelta va solo por su propia calle, al nodo donde el dibujo da la vuelta. Desde el 1-dic:
      // · varios puntos de franja en el mismo sitio (pares de menos de 2 m, sin camino) cuentan como uno y se mueven juntos: «Av. Federico
      //   Molina» a las 17:30 y a las 18:00 en la cruz de La Fe (40 m de ida y vuelta), «Hernán Cortés» y «Rascón» en el paso de El Silencio;
      // · un punto «estimado» (no es de una calle conocida) va también al nodo donde da la vuelta, sea cual sea la calle y desde 5 m:
      //   «Cristo Redención» en La Redención (25 m en la cruz y en el paso) y «Madreana» en el palio de Pasión (25 m);
      // · las vías sin nombre (rotondas de callejero-extra-huelva.mjs, uniones) no cuentan como otra calle;
      // · y no se recorta si el itinerario oficial va y vuelve por la misma calle a ese sitio: «Obispo García La Higuera, Santuario de la
      //   Cinta, Obispo García La Higuera» (El Perdón): esa ida y vuelta es la del itinerario (desde el 1-dic, ronda 4, el punto está en la
      //   punta de Obispo García Lahiguera junto al santuario, LUGARES_HERMANDAD de geocodificar.mjs, y el dibujo ya no va y vuelve).
      const mismoSitio = (q) => { const P = v[q][0], Q = v[q + 1][0], p = X(P.lat, P.lon), r = X(Q.lat, Q.lon); return Math.hypot(p[0] - r[0], p[1] - r[1]) < 2; };
      for (let k = 1; k < v.length - 1; k++) {
        let ka = k - 1; while (ka >= 0 && !caminos[ka] && mismoSitio(ka)) ka--;
        const cadena = v.slice(ka + 1, k + 1).map(([Q]) => Q), P = v[k][0], a = ka >= 0 ? caminos[ka] : null, b = caminos[k];
        const est = cadena.every((Q) => Q.como === 'estimado');
        if (!a || !b || a[a.length - 1] !== b[0] || !cadena.every((Q) => (Q.como === 'calle' || Q.como === 'estimado') && !Q.hora && Q.fila)) continue;
        const ns = cadena.map((Q) => nucleoN(Q.lugar)); let j = 0, largo = 0, suya = true;
        while (j + 1 < a.length && j + 1 < b.length && a[a.length - 2 - j] === b[j + 1]) {
          const e = ady[b[j]].find(([x]) => x === b[j + 1]); largo += e[1]; if (e[2] >= 0 && !nombraCalle(ns, nucleos[e[2]])) suya = false; j++;
        }
        const iyv = pref.lista.some((x, i) => i > 0 && i < pref.lista.length - 1 && pref.lista[i - 1] === pref.lista[i + 1] && ns.some((n) => esLugar(x, n)));
        if (!j || largo < (est ? 5 : 20) || !(suya || est) || iyv || j >= a.length - 1 || j >= b.length - 1) continue;
        const D = b[j]; for (const Q of cadena) { Q.lat = +nodos[D][0].toFixed(6); Q.lon = +nodos[D][1].toFixed(6); } recortados++;
        caminos[ka] = a.slice(0, a.length - j); caminos[k] = b.slice(j);
        v[ka][0].via = viaDe(caminos[ka]); P.via = viaDe(caminos[k]);
      }
      // Un rodeo (más de 300 m de dibujo y más del doble de la recta) por calles del itinerario, porque un punto de franja está en el
      // vértice de su calle más cercano al punto anterior (geocodificar.mjs) y no donde el camino entra en ella o sale de ella: el punto
      // pasa, por su propia calle, a ese nodo, si así el par deja de ser un rodeo y el de al lado no pasa a serlo. Huelva (1-dic): «Mora
      // Claros» (Vera Cruz y Oración y La Santa Cruz), al final de la calle, donde sigue hacia Puerto o Cardenal Albornoz camino de La Placeta
      // (de 373 y 340 m a 258 y 225); «Cuesta Tres Caídas», al principio de la cuesta, donde se entra desde la Plaza de Quintero Báez (de 316
      // a 210 m), y «Palos» o «Palos/Palmera» (Los Mutilados y La Fe), al final de Palos de la Frontera, junto a la Plaza de Quintero Báez.
      // El cortejo pasa por la misma calle a la misma hora; solo cambia en qué parte de ella se pone el punto («Calle/Calle»: cualquiera de
      // las dos).
      if (RODEO_EN_SU_CALLE.has(ciudad)) {
        const lN = (ns) => { let L = 0; for (let j = 1; j < ns.length; j++) L += ady[ns[j - 1]].find(([x]) => x === ns[j])[1]; return L; };
        const aN = (Q, i) => { const q = X(Q.lat, Q.lon); return Math.hypot(nodos[i][2] - q[0], nodos[i][3] - q[1]); };
        // ¿es rodeo el camino ns de P a Q? (pN, qN: el nodo al que se movería P o Q, si se mueve; la recta y el dibujo, desde ahí)
        const sitio = (Q, i) => (i != null ? [nodos[i][2], nodos[i][3]] : X(Q.lat, Q.lon));
        const rodeo = (ns, P, Q, pN, qN) => { const p = sitio(P, pN), q = sitio(Q, qN), r = Math.hypot(p[0] - q[0], p[1] - q[1]); const L = lN(ns) + (pN != null ? 0 : aN(P, ns[0])) + (qN != null ? 0 : aN(Q, ns[ns.length - 1])); return L > 300 && L > 2 * r; };
        const franja = (Q) => Q.como === 'calle' && !Q.hora && Q.fila;
        const deSuCalle = (Q, i, j) => { const e = ady[i].find(([x]) => x === j); return e && e[2] >= 0 && nombraCalle(String(Q.lugar).split('/').map(nucleoN).filter((x) => x.length >= 3), nucleos[e[2]]); };
        const poner = (Q, i) => { Q.lat = +nodos[i][0].toFixed(6); Q.lon = +nodos[i][1].toFixed(6); };
        for (let k = 0; k < v.length - 1; k++) {
          const c = caminos[k], A = v[k][0], B = v[k + 1][0]; if (!c || !rodeo(c, A, B)) continue;
          // A, hacia delante: hasta donde el camino deja su calle
          const a = k > 0 ? caminos[k - 1] : null;
          if (a && a[a.length - 1] === c[0] && franja(A)) {
            let i = 0; while (i + 1 < c.length && deSuCalle(A, c[i], c[i + 1])) i++;
            if (i > 0 && i < c.length - 1) {
              const a2 = [...a, ...c.slice(1, i + 1)], c2 = c.slice(i);
              if (!rodeo(c2, A, B, c[i], null) && !rodeo(a2, v[k - 1][0], A, null, c[i])) {
                poner(A, c[i]); caminos[k - 1] = a2; caminos[k] = c2; v[k - 1][0].via = viaDe(a2); A.via = viaDe(c2); enSuCalle++; continue;
              }
            }
          }
          // B, hacia atrás: desde donde el camino entra en su calle (el par siguiente sale de su nodo, o va al mismo sitio, a menos de 25 m)
          const b = caminos[k + 1], C = k + 2 < v.length ? v[k + 2][0] : null;
          if (C && franja(B) && (b ? b[0] === c[c.length - 1] && b[1] !== c[c.length - 2] : aN(C, c[c.length - 1]) < 2)) {
            let i = c.length - 1; while (i > 0 && deSuCalle(B, c[i - 1], c[i])) i--;
            if (i < c.length - 1 && i > 0) {
              const c2 = c.slice(0, i + 1), b2 = b ? [...c.slice(i), ...b.slice(1)] : c.slice(i);
              if (!rodeo(c2, A, B, null, c[i]) && !rodeo(b2, B, C, c[i], null)) {
                poner(B, c[i]); caminos[k] = c2; caminos[k + 1] = b2; A.via = viaDe(c2); B.via = viaDe(b2); enSuCalle++;
              }
            }
          }
        }
      }
      const recta2 = new Set();
      for (let k = 1; k < v.length - 1; k++) {
        const a = caminos[k - 1], b = caminos[k]; if (!a || !b || a[a.length - 1] !== b[0]) continue;
        let fuera = 0;
        for (let j = 1; j < a.length && j < b.length && a[a.length - 1 - j] === b[j]; j++) {
          const u = b[j - 1], w = b[j], e = ady[u].find(([x]) => x === w);
          if (e[2] >= 0 && !pref.carrera.has(e[2])) fuera += e[1];
        }
        if (fuera >= ESPOLON_FUERA_M) { recta2.add(k - 1); recta2.add(k); }
      }
      for (const k of recta2) { delete v[k][0].via; porCalle--; rectas++; espolonRecta++; }
    }
    // El dibujo que llega a un punto por el nodo n y sale otra vez por n (n → punto → n) cuando el punto está en la arista siguiente o en la
    // anterior: el punto (un «estimado», casi siempre) no cae en un nodo de la red, su nodo más cercano es un extremo suelto junto a n, y el
    // dibujo iba y volvía de n al punto. Se quita la vuelta: n → punto → siguiente nodo. Huelva (1-dic): «Sta. Angela», en la cruz de La
    // Esperanza, a 19 m de n en la calle San Francisco, camino de Miguel Redondo (un espolón de 20 m). Solo cambia el dibujo, no el punto.
    // Y si el punto es «estimado» y no está en la arista (una interpolación en recta entre sus vecinos, dentro de una manzana), pasa a n:
    // «Virgen del Amor» (Las Tres Caídas, cruz), que no está en OSM, caía a 20 m de la Avenida de Pío XII y el dibujo entraba y salía por
    // el Pasaje B de Pío XII (un espolón de 25 m).
    if (EN_LA_ARISTA.has(ciudad)) for (let k = 1; k < v.length - 1; k++) {
      const A = v[k - 1][0], P = v[k][0], B = v[k + 1][0];
      if (!Array.isArray(A.via) || !A.via.length || !Array.isArray(P.via) || !P.via.length) continue;
      const n = A.via[A.via.length - 1]; if (n[0] !== P.via[0][0] || n[1] !== P.via[0][1]) continue;
      const p = X(P.lat, P.lon), q = X(n[0], n[1]);
      const enSeg = (r) => { const dx = r[0] - q[0], dy = r[1] - q[1], l2 = dx * dx + dy * dy; if (!l2) return false; const u = ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / l2; return u > 0 && u < 1 && Math.hypot(q[0] + u * dx - p[0], q[1] + u * dy - p[1]) < 3; };
      const w = P.via.length > 1 ? P.via[1] : [B.lat, B.lon], u = A.via.length > 1 ? A.via[A.via.length - 2] : [A.lat, A.lon];
      if (enSeg(X(w[0], w[1]))) { P.via = P.via.slice(1); enArista++; } else if (enSeg(X(u[0], u[1]))) { A.via = A.via.slice(0, -1); enArista++; }
      // un punto «estimado» que no está en la arista (cae dentro de una manzana: es una interpolación en recta entre sus vecinos) pasa a n
      else if (P.como === 'estimado' && Math.hypot(p[0] - q[0], p[1] - q[1]) < 60) { P.lat = n[0]; P.lon = n[1]; A.via = A.via.slice(0, -1); P.via = P.via.slice(1); enArista++; }
    }
  } }
  if (malPor.length) { console.error(`POR: ${malPor.length} ${malPor.length === 1 ? 'tramo' : 'tramos'} de ${ciudad} sin camino por sus nodos «por»; no se escribe su recorrido:`, malPor.join(' · ')); process.exitCode = 1; continue; }
  fs.writeFileSync(fRec, JSON.stringify(R));
  console.log(`${ciudad}: ${tramos} tramos · ${porCalle} por calles · ${rectas} en recta${espolonRecta ? ` (${espolonRecta} por ida y vuelta fuera del itinerario oficial)` : ''}${recortados ? ` · ${recortados} puntos llevados a donde el dibujo da la vuelta en su calle` : ''}${enSuCalle ? ` · ${enSuCalle} puntos de un rodeo llevados a donde el camino entra en su calle o sale de ella` : ''}${enArista ? ` · ${enArista} vueltas quitadas a un punto en la arista` : ''} · ${mismos} en el mismo punto · grafo ${nodos.length} nodos`);
}
