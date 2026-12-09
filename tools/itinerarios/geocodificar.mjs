// Ocho Capitales: sitúa en el mapa cada punto de los itinerarios oficiales (tools/sources/itinerarios-2026.json).
// Descarga de OpenStreetMap (Overpass, gratis, © colaboradores de OpenStreetMap, ODbL) las calles con nombre y los
// templos del centro de cada capital, casa cada «lugar» del itinerario con su calle (expandiendo abreviaturas) y elige,
// de los tramos de esa calle, el más cercano al punto anterior para que el recorrido sea continuo.
// Salida: site/data/recorridos/<ciudad>.json (puntos con lat/lon) y un informe de lo que no se pudo situar.
// Uso: node tools/itinerarios/geocodificar.mjs [ciudad]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENLACES, uniones } from './enlaces.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(DIR, '..', '..');
const ITI = JSON.parse(fs.readFileSync(path.join(RAIZ, 'tools', 'sources', 'itinerarios-2026.json'), 'utf8'));
// Salidas extraordinarias y magnas: mismo formato de puntos, con tramos «ida» y «regreso» (van a «extraordinarias» en la salida)
const fExt = path.join(RAIZ, 'tools', 'sources', 'itinerarios-extraordinarios.json');
const EXT = fs.existsSync(fExt) ? JSON.parse(fs.readFileSync(fExt, 'utf8')).salidas : {};
const D = JSON.parse(fs.readFileSync(path.join(RAIZ, 'portal-cofrade', 'data', 'portal.json'), 'utf8'));
const CACHE = path.join(DIR, 'cache'); fs.mkdirSync(CACHE, { recursive: true });
const OUT = path.join(RAIZ, 'site', 'data', 'recorridos'); fs.mkdirSync(OUT, { recursive: true });
const UA = 'OchoCapitales/1.0 (https://github.com/ssanchezz-07/ocho-capitales; portal cofrade sin animo de lucro)';
// Centro histórico de cada capital (lat, lon) y radio del recuadro en grados
const CENTRO = { sevilla: [37.3891, -5.9945, 0.045], malaga: [36.7213, -4.4214, 0.04], granada: [37.1773, -3.5986, 0.035], cordoba: [37.8847, -4.7792, 0.04], cadiz: [36.5297, -6.2925, 0.03], huelva: [37.2614, -6.9447, 0.035], almeria: [36.8381, -2.4597, 0.035], jaen: [37.7796, -3.7849, 0.03] };
const H = Object.fromEntries(D.hermandades.map((h) => [h.slug, h]));

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\bc\s*\/\s*/g, 'calle ').replace(/\bcª\s*/g, 'calle ').replace(/\bca\.?\s/g, 'calle ')
  .replace(/\bpza\.?\s|\bpl\.\s|\bplza\.?\s/g, 'plaza ').replace(/\bavda?\.?\s|\bav\.\s/g, 'avenida ').replace(/\bpte\.?\s/g, 'puente ').replace(/\bpº\s|\bpso\.?\s|\bp\.\s/g, 'paseo ')
  .replace(/\bsto\.?\s/g, 'santo ').replace(/\bsta\.?\s/g, 'santa ').replace(/\bs\.\s/g, 'san ').replace(/\bntra\.?\s/g, 'nuestra ').replace(/\bsra\.?\s/g, 'senora ').replace(/\bntro\.?\s/g, 'nuestro ')
  .replace(/\bdr\.?\s/g, 'doctor ').replace(/\bmª\s|\bma\.\s/g, 'maria ').replace(/\bcta\.?\s/g, 'cuesta ').replace(/\bglta\.?\s/g, 'glorieta ').replace(/\bcllon\.?\s/g, 'callejon ')
  .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const TIPO = /^(calle|plaza|avenida|paseo|puente|cuesta|glorieta|callejon|ronda|carrera|camino|pasaje|travesia|alameda|costanilla|plazuela|patio|muelle|explanada|carretera)\s+/;
// (primero «de la», «de los», «de las»: con «de» delante, «Plaza de la Encarnación» se quedaba en «la encarnacion» y el itinerario
// «Encarnación» casaba con la calle Virgen de la Encarnación, a 1 km)
const nucleo = (s) => norm(s).replace(TIPO, '').replace(/^(de las|de los|de la|del|de)\s+/, '').trim();
// el nombre con lo que va entre paréntesis («Pl. España (Torre Norte)» → «plaza espana torre norte»), solo para FIJOS_PARENTESIS
const lugarConParentesis = (s) => norm(String(s || '').replace(/[()]/g, ' '));

async function overpass(ciudad) {
  const f = path.join(CACHE, `osm-${ciudad}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const [la, lo, r] = CENTRO[ciudad]; const bb = [la - r, lo - r * 1.25, la + r, lo + r * 1.25].join(',');
  const q = `[out:json][timeout:120];(way["highway"]["name"](${bb});way["place"="square"]["name"](${bb});way["highway"]["alt_name"](${bb});nwr["amenity"="place_of_worship"]["name"](${bb}););out geom tags;`;
  for (let i = 0; i < 3; i++) {
    const r2 = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
    if (r2.ok) { const j = await r2.json(); fs.writeFileSync(f, JSON.stringify(j)); return j; }
    console.log('overpass', ciudad, r2.status); await new Promise((s) => setTimeout(s, 20000));
  }
  throw new Error('Overpass sin respuesta para ' + ciudad);
}

// red de calles andables con las mismas vías, filtros, ENLACES y uniones de plazas sueltas que enrutar.mjs, para que repartir() siga el camino que se dibuja.
// Las distancias se miden con dist(), y enrutar.mjs usa su proyección (kx, ky): difieren en un 0,3 %, y con dos caminos casi
// empatados podrían elegir distinto.
const ANDABLE = /^(primary|secondary|tertiary|residential|pedestrian|living_street|unclassified|footway|steps|service|road|path|cycleway|trunk)(_link)?$/;
const CELDA = 0.0012; // rejilla de la red, en grados (unos 130 m por 105 m en Sevilla), para nodoCercano()
// Calles en obras (o solo proyectadas, abandonadas…): no se sitúa un punto en ellas si la calle tiene otro trozo andable con el mismo
// nombre. Huelva (1-dic): parte de la calle Tendaleras está «en obras» en OSM (way 1547658905, highway=construction), y el punto de las
// 07:30 de El Nazareno caía en su extremo, a 35 m de la red: la cruz iba y volvía en recta (un espolón de 20 m). Solo si no hay otro
// trozo se usa el de obras. En las otras siete capitales no cambia ningún punto (ninguno caía en una calle en obras).
const EN_OBRAS = /^(construction|proposed|abandoned|disused|razed)$/;
function indice(osm, ciudad) {
  const calles = new Map(), obras = new Map(), templos = [], red = { ids: new Map(), nod: [], ady: [] };
  const nodo = (q) => { const c = clave(q); let i = red.ids.get(c); if (i === undefined) { i = red.nod.length; red.ids.set(c, i); red.nod.push(q); red.ady.push([]); } return i; };
  for (const e of osm.elements) {
    const t = e.tags || {};
    if (e.geometry && (ANDABLE.test(t.highway || '') || t.place === 'square') && t.access !== 'private' && t.foot !== 'no') {
      let ant = -1;
      for (const g of e.geometry) {
        if (!g) { ant = -1; continue; }
        const i = nodo([g.lat, g.lon]);
        if (ant >= 0 && ant !== i) { const d = dist(red.nod[ant], red.nod[i]) * 111000; red.ady[ant].push([i, d]); red.ady[i].push([ant, d]); }
        ant = i;
      }
    }
    const geo = e.geometry ? e.geometry.map((p) => [p.lat, p.lon]) : e.lat ? [[e.lat, e.lon]] : e.center ? [[e.center.lat, e.center.lon]] : null;
    if (!geo || !geo.length) continue;
    if (t.amenity === 'place_of_worship') { templos.push({ nombre: norm(t.name), geo }); continue; }
    const M = EN_OBRAS.test(t.highway || '') ? obras : calles;
    for (const nm of [t.name, t.alt_name, t.old_name, t.official_name].filter(Boolean)) {
      for (const k of new Set([norm(nm), nucleo(nm)])) { if (!k) continue; if (!M.has(k)) M.set(k, []); M.get(k).push(geo); }
    }
  }
  for (const [k, g] of obras) if (!calles.has(k)) calles.set(k, g);
  for (const [a, b] of (ciudad && ENLACES[ciudad]) || []) {
    const i = red.ids.get(clave(a)), j = red.ids.get(clave(b)); if (i === undefined || j === undefined) continue; // enrutar.mjs avisa si falta
    const d = dist(a, b) * 111000; red.ady[i].push([j, d]); red.ady[j].push([i, d]);
  }
  for (const l of (ciudad && uniones(ciudad)) || []) { let p = -1; for (const q of l) { const i = nodo(q); if (p >= 0 && p !== i) { const d = dist(red.nod[p], red.nod[i]) * 111000; red.ady[p].push([i, d]); red.ady[i].push([p, d]); } p = i; } } // y las uniones de las plazas sueltas
  red.rej = new Map();
  red.nod.forEach((q, i) => { if (!red.ady[i].length) return; const k = Math.floor(q[0] / CELDA) + ':' + Math.floor(q[1] / CELDA); (red.rej.get(k) || red.rej.set(k, []).get(k)).push(i); });
  return { calles, templos, red };
}
const centro = (geo) => { const n = geo.length; return [geo.reduce((a, p) => a + p[0], 0) / n, geo.reduce((a, p) => a + p[1], 0) / n]; };
const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180));
// el punto de una calle más cercano a una referencia (para seguir el recorrido de forma continua)
function cercano(geos, ref) {
  let best = null, bd = Infinity;
  for (const g of geos) for (const p of g) { const d = ref ? dist(p, ref) : 0; if (d < bd) { bd = d; best = p; } }
  return best || centro(geos[0]);
}
const ESPECIAL = /^(salida|entrada|entra|encierro|recogida|templo|a su templo|a su capilla|sale|se recoge|salida r)$/;
// «Carrera oficial» de cada capital: la calle de OSM donde empieza (se busca por nombre, no por coordenadas fijas)
const CARRERA = { sevilla: 'campana', malaga: 'alameda principal', granada: 'carrera de la virgen', cordoba: 'puerta del puente', cadiz: 'plaza de san juan de dios', huelva: 'plaza de las monjas', almeria: 'paseo de almeria', jaen: 'plaza de santa maria' };

// Puntos fijos que OSM no da como calle. Córdoba: la carrera oficial entra por el Triunfo, atraviesa la Mezquita-Catedral (patio de los
// Naranjos, interior, puertas) y sale a Cardenal Herrero. Coordenadas aproximadas (a escala de plano) de la Mezquita y de esas calles.
const FIJOS = {
  cordoba: {
    'entrada c o': [37.87798, -4.77928],
    'salida c o': [37.87982, -4.77989],
    'patio naranjos': [37.87975, -4.77955],
    'puerta del perdon': [37.87978, -4.78005],
    'interior s i c': [37.87915, -4.77945],
    'puerta de las cofradias': [37.87905, -4.77985],
    // Puente romano (OSM man_made=bridge, vía Nominatim 2026-10-24); la caché solo tenía la «Calle Puente Romano», a 1 km
    'puente romano': [37.87665, -4.77796],
  },
  // Sevilla: en las rejillas «P. SAN MIGUEL» y «P. PALOS» son las puertas de la Catedral (norm() las convierte en «paseo»)
  // y «PLAZA» es la Plaza de San Francisco. Coordenadas de OpenStreetMap (nodos entrance de la Catedral, Overpass 2026-10-24).
  sevilla: {
    'paseo san miguel': [37.385514, -5.993809], 'p san miguel': [37.385514, -5.993809], 'puerta de san miguel': [37.385514, -5.993809],
    'paseo palos': [37.386053, -5.992541], 'p palos': [37.386053, -5.992541], 'palos': [37.386053, -5.992541], 'puerta de palos': [37.386053, -5.992541],
    'plaza': [37.38914, -5.99406],
  },
  // Málaga: la Tribuna Principal está en la Plaza de la Constitución (orden oficial: «Plaza de la Constitución, Tribuna Principal,
  // Marqués de Larios»); coordenada de la plaza en OSM. (La «Tribuna de los Pobres» es otro punto y no se toca.)
  malaga: {
    'tribuna': [36.72088, -4.42172], 'tribuna principal': [36.72088, -4.42172],
  },
  // Huelva: la carrera oficial empieza en La Placeta, y la hora de la celda «C. OFICIAL» es la de entrada en ella (Consejo de
  // Hermandades de Huelva, Horario e Itinerario Oficial 2026: «José Nogales, Placeta, Plus Ultra», «Rascón, Las Bocas, La Placeta,
  // CARRERA OFICIAL», «Gravina, La Placeta, CARRERA OFICIAL»; portal.json, «lugar_carrera»). OSM no tiene ningún sitio con ese nombre:
  // es el cruce donde se juntan Plus Ultra, Bocas y Gravina (nodo compartido por las vías 82921165, 83016259 y 83016266), a 11 m de
  // donde acaba José Nogales: las cuatro calles que el Consejo pone junto a «La Placeta». Hasta el 1-dic, «C. OFICIAL» caía en
  // la Plaza de las Monjas (CARRERA, arriba), unos 220 m al este, y el cortejo iba de Bocas o Plus Ultra a las Monjas y volvía.
  huelva: {
    'c oficial': [37.2573537, -6.9545543], 'carrera oficial': [37.2573537, -6.9545543],
  },
};
// Puntos fijos que se buscan con lo que va entre paréntesis (norm() lo quita), y que no son de la carrera oficial.
// Sevilla: torres de la Plaza de España («Pl. España (Torre Norte)», «(Torre Sur)», palio de La Paz, Canal Sur p. 23); sin esto,
// las dos caían en el mismo punto de la plaza. Centro de los edificios «Torre Norte» (way 442264001) y «Torre Sur» (way 873304735)
// de OpenStreetMap, Overpass 2026-11-26.
const FIJOS_PARENTESIS = {
  sevilla: { 'plaza espana torre norte': [37.377867, -5.988045], 'plaza espana torre sur': [37.375878, -5.986844] },
};
// Lugares del itinerario que OSM no da como calle y que no son de la carrera oficial: van a un vértice de la calle por la que se pasa
// junto a ellos, como «calle» (no en rojo).
// Sevilla, «Jardines de Murillo» (Las Cigarreras, cruz y palio, entre Puerta de Jerez o San Fernando y Cano y Cueto o San José):
// en OSM es un parque (way 22747191), no una calle, y casaba con la calle Murillo, a 1 km. Por su borde este va el Paseo de Catalina
// de Ribera, el que La Candelaria nombra en ese mismo tramo («San Fernando, Paseo Catalina de Ribera, Cano y Cueto»). Punto: el
// vértice del paseo (way 28113943) más cercano al centro del jardín (media de los vértices del parque), a 23 m. OpenStreetMap, Overpass 2026-11-26.
// Sevilla, «Lonja de la Universidad» (Los Estudiantes, palio; Santa Genoveva, cruz y palio): la lonja de la antigua Fábrica de Tabacos,
// delante de su fachada de la calle San Fernando, no está en la red de calles (es parte del recinto). Se estimaba a medio camino y se
// dibujaba en recta a través del recinto. Punto: el vértice de la calle San Fernando (way 56767111) frente a la Capilla de la Universidad
// (way 120225599, a 15 m), el mismo por el que sale y entra Los Estudiantes. La lonja ocupa todo el frente de la fachada: se elige
// ese vértice por la capilla, no porque una fuente sitúe ahí la lonja. OpenStreetMap, caché de 2026-11-25.
// Lugares que solo valen para una hermandad, deducidos (no dados por una fuente): van como «estimado», y el plano los enseña
// como aproximados.
// · Sevilla, Divino Perdón, palio: «Parroquia» (21:00). Su lista es la de la cruz con una hora de retraso (Pintor Alfonso Grosso,
//   18:30 y 19:30; Ontur, 21:00 y 22:00…), y a las 20:00 la cruz va por Ciudad de Alfafar, donde, en la esquina con Ciudad de
//   Paterna, está la Parroquia Ntra. Sra. de los Desamparados (OSM way 1388320250). Punto: el vértice de Ciudad de Alfafar (way
//   638713840) a 21 m de ella. Sin esto se estimaba a medio camino, dentro de una manzana, a 357 m (revisión del 27-nov). «llega_por»:
//   el tramo que llega a ella pasa por el cruce de la Avda. Ciudad de Chiva con Ciudad de Alfafar (el punto de la cruz a las 20:00);
//   sin él, el camino más corto (un metro más corto) se metía por Ciudad de Algemesí y Ciudad de Buñol.
// · Sevilla, Los Negritos: «San Esteban» (cruz y palio, a la salida y a la entrada). La calle tiene en OSM un trozo suelto de 20 m
//   (way 37588748) junto a Puerta de Carmona, y el punto caía en su extremo: el dibujo entraba y volvía (un espolón de 20 m). Va a un
//   vértice de la calle en el camino (way 31283635), a un tercio de ella (unos 58 m desde Puerta de Carmona), como «calle»: es una calle por la que pasa, no una deducción.
// · Sevilla, La Milagrosa (30-nov): calles de la Nómina de vísperas del Consejo («…Almotamid, Arzobispo Salcedo, Alfonso XI, Gran
//   Plaza…» y «…Villegas Marmolejo, parque Federico García Lorca, Marqués de Nervión, Fernández de Ribera…»), cada una en un vértice
//   de la calle en el camino, como «calle». El parque (OSM way 45110558) lo cierran Villegas Marmolejo, Federico García Lorca,
//   Marqués de Nervión y Fernández de Ribera; la calle Federico García Lorca (way 30184173) es su lado que une Villegas Marmolejo con
//   Marqués de Nervión (alias «Parque García Lorca» en alias-calles-sevilla.json).
//   · «Parque García Lorca» (cruz, 21:30): en el extremo de Federico García Lorca en Marqués de Nervión, llegando por el de Villegas
//     Marmolejo. Con el alias solo, caía en este último y el dibujo seguía por Villegas Marmolejo hasta Fernández de Ribera, por el
//     otro lado del parque y sin Marqués de Nervión.
//   · «Marqués de Nervión» (palio, 23:00): el vértice entre Federico García Lorca y Fernández de Ribera (way 335221291). Caía 30 m al
//     norte de Federico García Lorca, y el dibujo iba y volvía.
//   · «Alfonso XI» (palio, 19:30): el vértice siguiente al cruce con Arzobispo Salcedo, camino de Gran Plaza (way 245694437), llegando
//     por los cruces de Arzobispo Salcedo con Almotamid y con Alfonso XI (sin ellos iba por Manuel Machado). Caía en el más cercano a
//     Almotamid, 40 m al sureste del cruce, y el dibujo iba y volvía.
// · Sevilla, 30-nov (paso 2), con los itinerarios de la Nómina oficial de 2026 y la de vísperas del Consejo, cada uno en un vértice de su
//   calle en el camino, como «calle». Al anclar las sedes (rutas/sedes-sevilla-correcciones.json) cambia el punto anterior de la primera
//   calle, y cercano() la llevaba a otro extremo: el dibujo iba y volvía.
//   · El Carmen Doloroso, «Belén» (palio, 16:00): el extremo de la calle Belén en la Alameda (way 19909782), donde estaba en lo publicado.
//     La salida va por Peris Mencheta, Mata y Belén hasta la Alameda («salida_por»); con la sede en Feria, Belén caía en su extremo de
//     Mata y el dibujo volvía 30 m. Y «Alameda de Hércules» (palio, 16:30): el cruce con Niño Perdido, donde estaba en lo publicado (repartir()
//     la llevaba ahí desde el extremo de Belén, pegado; con Belén fijo, se quedaba encima de él: una parada de media hora).
//   · Pasión y Muerte (vísperas: «Condes de Bustillo, Evangelista, Prosperidad, Trabajo, Febo, Evangelista, Pagés del Corro, Victoria,
//     Rodrigo de Triana, Plazuela de Señora Santa Ana, Párroco Don Eugenio, Pureza, Fabié, Rodrigo de Triana, San Jacinto y Condes de
//     Bustillo»):
//     · «Trabajo» (paso, 21:00): el vértice de Trabajo (way 185429129) a mitad de camino entre Prosperidad y Febo (a 129 de 244 m),
//       llegando por Prosperidad. Caía en el extremo de Trabajo junto a Condes Bustillo, al otro lado de Prosperidad: ida y vuelta de 180 m.
//     · «Pagés del Corro» (paso, 21:30): el vértice de la esquina de Victoria (way 28604425), llegando por Febo y Evangelista. Caía unos
//       90 m al oeste de Evangelista, y el dibujo volvía hacia Victoria; en el cruce con Luca de Tena, el dibujo iba por esta (4 m más
//       corta) y no por Victoria.
//     · «Pl. Santa Ana» (paso, 22:00) y «Parroquia de Santa Ana» (cruz, 22:00): en la plazuela, donde estaban, llegando por el cruce de
//       Victoria con Rodrigo de Triana, para que los dos tramos vayan por Victoria y Rodrigo de Triana, como la Nómina.
//     · «Rodrigo de Triana» (cruz, 23:00): el cruce con Fabié (way 197717492), llegando por Pureza y Fabié. Caía en el otro extremo, en la
//       plazuela de Santa Ana, y el dibujo volvía de Pureza a la plazuela (espolones de 30 y 50 m, ya en lo publicado).
//     · «San Jacinto» (cruz, 23:30): el cruce con Rodrigo de Triana. Caía 45 m más allá, camino del Altozano, y el dibujo volvía hacia
//       Condes de Bustillo. El paso no cambia: sus dos puntos de San Jacinto (23:30 y 0:00) se reparten por la calle.
//     · «Febo» (cruz, 21:00; 6-dic): en su sitio (el cruce con Evangelista), llegando por el cruce de Prosperidad con Trabajo y el de
//       Trabajo con Febo. La Nómina no da un itinerario aparte para la cruz: toda la cofradía va «Evangelista, Prosperidad, Trabajo,
//       Febo, Evangelista». Sin eso, la cruz iba de Prosperidad a Febo por Evangelista (232 m) y se saltaba la vuelta, que sí da el paso.
//       Es un rodeo por el criterio del plano (589 m entre dos puntos a 232 m en recta), pero es el recorrido oficial (Pablo, 6-dic).
//   · La Esperanza de Triana, «Párroco Don Eugenio» (palio, 13:00): su extremo de la plazuela de Santa Ana (way 31290994), donde estaba en
//     lo publicado. Con la plazuela unida a la red (uniones-osm-sevilla.json), repartir() lo llevaba al de Pureza, encima del punto
//     siguiente (Pureza, 13:30): una parada de media hora.
//   · Montesión (Nómina: «Feria, Correduría, Alameda de Hércules, Trajano, Conde Barajas, Jesús del Gran Poder…»): «Alameda de
//     Hércules» (cruz, 18:30), en el cruce con Niño Perdido (caía 40 m al norte: ida y vuelta de 30 m,
//     ya en lo publicado); y «Jesús del Gran Poder» (cruz, 19:00; palio, 19:30), en el cruce con Conde Barajas, llegando por Trajano y
//     Conde Barajas. Caía en el cruce con Arias Montano, 260 m al norte, y el dibujo daba la vuelta por el otro lado de la Alameda (o,
//     con su bulevar unido a la red, la cruzaba por Vulcano). Y «CAMPANA» (cruz, 19:30; palio, 20:00), en su punto de lo publicado,
//     llegando por dos nodos de Jesús del Gran Poder: sin ellos, el dibujo daba la vuelta a la manzana por Santa Bárbara y llegaba por
//     Javier Lasso de la Vega y Tarifa.
// · Jaén, El Resucitado, palio (programa «Nazareno» de Canal Sur, JAEN 26.pdf, p. 43; 1-dic):
//   · «Cuatro Torres / Constitución» (11:30): dos calles en una celda. Por el nombre parcial («constitucion») caía en la esquina
//     sureste de la plaza de la Constitución, y el dibujo hacía idas y vueltas de 30 y 50 m y un rodeo de 389 m desde Melchor
//     Cobo (que se estima a medio camino de la salida). Va al vértice de Calle Cuatro Torres (way 182706713) donde estaba en lo publicado,
//     cuando la celda se leía «Cuatro Torres»: el más cercano a la salida.
//   · «Pza. S. Francisco» (14:30): por el nombre parcial («san francisco») caía en el extremo del Callejón de San Francisco, que no
//     tiene salida, y el dibujo entraba y volvía. Va al vértice de la plaza (way 182711415, unida a la red en uniones-osm-jaen.json)
//     más cercano a Colón, el punto anterior: la esquina por la que se llega desde Colón y Los Álamos. (La cruz de guía, «Pz. S.
//     Francisco», 14:00, ya cae en la plaza, en su vértice sur.)
// Cada lugar es [lat, lon] o { punto: [lat, lon], llega_por: [[lat, lon], …], como: 'calle', tramos: […] } (llega_por: nodos de la caché por los
// que pasa el tramo que llega; como: si no es una deducción, 'calle' en vez de 'estimado'; tramos: si solo vale en esos tramos, por su nombre;
// celdas: [[tramo, fila], …], si solo vale en esas celdas, cuando el mismo lugar sale dos veces en un tramo, a la ida y a la vuelta).
const LUGARES_HERMANDAD = {
  // Granada, La Concha: su sede, el Monasterio de la Concepción, no tiene edificio en OSM (sedes-granada-correcciones.json no la sitúa);
  // la guía de la Federación (GUIA-HORARIOS-2026_FEDERACION.pdf, p. 40) empieza su itinerario en «Pl. de la Concepción, Portería de la
  // Concepción, Concepción de Zafra» y lo acaba por «Carrera del Darro, Concepción de Zafra…». Salida y entrada, en la Placeta de la
  // Concepción (vía 92528649, su vértice junto a Portería de la Concepción), no en el edificio.
  // Almería, programa «Pasión» de Canal Sur (ALMERIA 26.pdf), lugares de la rejilla que no son calles de la caché (7-dic):
  // · «Espíritu Santo» (La Borriquita, p. 11, 15:00, el último punto de la columna «BORRIQUITA»): su sede, la Parroquia del Espíritu
  //   Santo (OSM way 592746024); el punto, el vértice de Tirso de Molina más cercano a ella (21 m), la calle por la que entra el palio.
  // · «La Salle» (La Coronación, p. 22, 18:00, la primera de «HUMILDAD Y PACIENCIA»): el colegio La Salle Virgen del Mar (OSM way
  //   592745553, Avenida Federico García Lorca 60; Nominatim, 7-dic); el punto, el vértice de la avenida más cercano a él (63 m).
  // · «UNED» (El Prendimiento, p. 28, columna «MERCED», 19:30; La Soledad, p. 41, columna «SOLEDAD», 00:00): la UNED de la Plaza de
  //   la Administración Vieja (OSM node 7905552937; Nominatim, 7-dic); el punto, el vértice de la red más cercano (Calle Juez, 12 m).
  'la-borriquita-almeria': { 'espiritu santo': { punto: [36.8399726, -2.4564972], como: 'sede' } },
  'la-coronacion-almeria': { 'la salle': { punto: [36.8397513, -2.4591514], como: 'calle' } },
  'el-prendimiento-almeria': { uned: { punto: [36.8396571, -2.4675181], como: 'calle' } },
  'la-soledad-almeria': { uned: { punto: [36.8396571, -2.4675181], como: 'calle' } },
  'la-concha-granada': { salida: { punto: [37.1788396, -3.5931205], como: 'calle' }, entra: { punto: [37.1788396, -3.5931205], como: 'calle' } },
  'divino-perdon-sevilla': { parroquia: { punto: [37.4130882, -5.9288796], llega_por: [[37.4115328, -5.9297337]] } },
  'los-negritos-sevilla': { 'san esteban': { punto: [37.3896701, -5.9855884], como: 'calle' } },
  'la-milagrosa-sevilla': {
    'parque garcia lorca': { punto: [37.3771227, -5.9696408], llega_por: [[37.3778228, -5.9709085]], como: 'calle' },
    'marques de nervion': { punto: [37.3768283, -5.9697777], como: 'calle' },
    'alfonso xi': { punto: [37.3800719, -5.9642798], llega_por: [[37.3803137, -5.962987], [37.3795961, -5.9637921]], como: 'calle' },
  },
  'el-carmen-doloroso-sevilla': {
    belen: { punto: [37.3995214, -5.993284], como: 'calle' },
    'alameda de hercules': { punto: [37.3979464, -5.9935892], como: 'calle', tramos: ['palio'] },
  },
  'pasion-y-muerte-sevilla': {
    trabajo: { punto: [37.3796249, -6.0040891], llega_por: [[37.3800299, -6.0063189], [37.3789196, -6.0052558]], como: 'calle' },
    'pages del corro': { punto: [37.3827161, -6.0027032], llega_por: [[37.3802323, -6.003043], [37.3815151, -6.0044737], [37.3828745, -6.003192]], como: 'calle' },
    'plaza santa ana': { punto: [37.3825369, -6.0010828], llega_por: [[37.3832593, -6.0023391]], como: 'calle', tramos: ['paso'] },
    'parroquia de santa ana': { punto: [37.3825369, -6.0010828], llega_por: [[37.3832593, -6.0023391]], como: 'calle', tramos: ['cruz de guía'] },
    'rodrigo de triana': { punto: [37.3835815, -6.0031519], llega_por: [[37.3848663, -6.0027588]], como: 'calle', tramos: ['cruz de guía'] },
    'san jacinto': { punto: [37.3841511, -6.0043631], como: 'calle', tramos: ['cruz de guía'] },
    febo: { punto: [37.3815151, -6.0044737], llega_por: [[37.3789196, -6.0052558], [37.3802323, -6.003043]], como: 'calle', tramos: ['cruz de guía'] },
  },
  'la-esperanza-de-triana-sevilla': { 'parroco don eugenio': { punto: [37.3827984, -6.0009063], como: 'calle', tramos: ['palio'] } },
  'montesion-sevilla': {
    'alameda de hercules': { punto: [37.3979377, -5.9934869], como: 'calle', tramos: ['cruz de guía'] },
    'jesus del gran poder': { punto: [37.3966905, -5.9954026], llega_por: [[37.3968957, -5.9943637], [37.3964974, -5.9945718]], como: 'calle' },
    campana: { punto: [37.392756, -5.994832], llega_por: [[37.3944802, -5.995904], [37.3936085, -5.9959193]], como: 'calle' },
  },
  // · Huelva, La Esperanza, palio (1-dic): el Consejo dice «Templo, Esperanza Coronada, Plaza Isabel la Católica, San Cristóbal, Alfonso
  //   XII, La Paz, Rábida…». «Plaza Niña» (21:00) es la Plaza de Isabel la Católica (OSM way 140828225, alt_name «Plaza Niña»), y el
  //   camino más corto hasta «Rascón» (21:30) volvía por Esperanza Coronada (125 m de ida y vuelta). «Rascón», en su punto de siempre
  //   (el vértice de la calle Rascón, way 83016264), llegando por el cruce de San Cristóbal con Alfonso XII (nodo de las vías 140828206
  //   y 99708098): así el dibujo va por San Cristóbal y Alfonso XII, como el itinerario oficial.
  // · Huelva, La Esperanza, palio, a la vuelta (revisión de mapas del 1-dic, ronda 4): «Plaza Niña» (01:30, la Plaza de Isabel la
  //   Católica), en su punto de siempre, llegando por la esquina de Alfonso XII con Esperanza Coronada (nodo de las vías 99708098 y
  //   140828204): el Consejo dice, a la vuelta, «Avenida Italia, Alfonso XII, Esperanza Coronada y Templo». El camino más corto desde
  //   «Alfonso XII» (01:00) bajaba por San Cristóbal, la calle por la que el palio había salido a las 21:00 (130 m por la misma calle,
  //   que el itinerario solo nombra a la ida). Solo en esa celda: a las 21:00 la plaza es la de la ida, y de ahí sigue por San Cristóbal.
  'la-esperanza-huelva': {
    rascon: { punto: [37.2548622, -6.9535007], llega_por: [[37.2550614, -6.9501644]], como: 'calle', tramos: ['palio'] },
    'plaza nina': { punto: [37.2544665, -6.9489063], llega_por: [[37.2546539, -6.9503969]], como: 'calle', celdas: [['palio', '01:30']] },
  },
  // · Huelva, La Buena Muerte (1-dic): «Palos/Tres Agosto» (22:30 la cruz, 23:30 el paso) es la esquina de las dos calles, donde el
  //   cortejo deja Palos y entra en Tres de Agosto camino del templo (el Consejo: «… Fernando el Católico, Palos, Tres de Agosto y
  //   Templo»): el nodo que comparten las vías 65372784 (Palos de la Frontera) y 83016260 (Tres de Agosto). Sin alias iba «estimado», en
  //   la recta entre la Plaza de la Constitución y el templo, y el dibujo volvía 50 m por Martín Alonso Pinzón (un espolón de 30 m en la
  //   cruz); con el alias a Tres de Agosto (quitado el 30-nov) caía en su otro extremo, junto al templo (espolones de 100 y 90 m).
  'la-buena-muerte-huelva': { 'palos tres agosto': { punto: [37.2582302, -6.9501784], como: 'calle' } },
  // · Huelva, El Resucitado, paso (1-dic): «María Auxiliadora» (09:30), en su punto de siempre (el vértice de la calle donde se junta con
  //   Canarias, way 100002204), llegando por la calle desde la otra punta, donde sale de Baleares (nodo compartido con la vía 63623970), y
  //   por su esquina sureste (el vértice donde gira al norte): el Consejo dice «Baleares, Plaza de Toledo, Baleares, Maria Auxiliadora,
  //   Avenida de Adoratrices». Sin eso, el camino más corto llegaba por Canarias, sin pisar María Auxiliadora, y volvía por Canarias hacia
  //   Adoratrices (un espolón de 25 m); con solo la primera punta, de Baleares a la esquina con Canarias seguía siendo más corto por Canarias.
  //   Y «San Sebastián» (10:30), donde el cortejo entra en la calle, desde Fray Juan Pérez (nodo compartido por las vías 43164434 y
  //   100002202), llegando por la esquina de Fray Junípero Serra con Fray Juan Pérez (vías 100002202 y 1476878003): el Consejo dice
  //   «Avenida de Adoratrices, Fray Junípero Serra, Fray Juan Perez, San Sebastian, Plaza de los Litris». Caía en la otra punta de San
  //   Sebastián (el vértice más cercano a Adoratrices), y el camino hacia la Plaza de la Merced volvía 138 m por calles que el itinerario
  //   no nombra: los dos pares iban en recta (265 y 744 m a través de las manzanas, con un espolón oculto de 20 m en Menéndez Pidal).
  'el-resucitado-huelva': {
    'maria auxiliadora': { punto: [37.2646934, -6.9415216], llega_por: [[37.2643246, -6.9427201], [37.2643902, -6.9415153]], como: 'calle' },
    'san sebastian': { punto: [37.2607368, -6.9462086], llega_por: [[37.2624617, -6.9468195]], como: 'calle' },
    'plaza merced': { punto: [37.2620878, -6.9521927], llega_por: [[37.2608148, -6.9524373]], como: 'calle', tramos: ['paso'] },
  },
  // · Huelva, salida por la Plaza de San Pedro (revisión de mapas del 1-dic, ronda 4). El Consejo dice, a la ida, «Plaza de San Pedro,
  //   Daoiz, Paseo de Santa Fe, Puerto» (El Cautivo, La Redención) y «Plaza de San Pedro (Lateral Porche), Daoiz, Paseo Santa Fe, Plaza
  //   Quintero Báez» (La Borriquita); La Fuente solo la nombra a la vuelta. «Puerto» caía en el vértice de la calle más cercano al punto
  //   anterior, que es su punta de la Plaza de Quintero Báez (el nodo de las vías 65372768, 65372774 y 852640549), y el camino más corto
  //   desde San Pedro bajaba por La Fuente (185 m en la cruz de La Redención y en la de El Cautivo) y volvía por ella a las 21:30. En el
  //   palio de El Cautivo y en el paso de La Redención «Puerto» ya caía en su otra punta, donde entra el Paseo de Santa Fe (nodo de las
  //   vías 64044447 y 487137305), 36 m al oeste, y el dibujo iba por Daoiz y Santa Fe. La cruz, ahí también: la misma calle, a la misma
  //   media hora en las dos columnas («Puerto», 19:00 y 19:30), y el punto donde el cortejo entra en ella según el itinerario oficial.
  //   «Pl. Quintero Báez» de La Borriquita (16:30 la cruz, 17:00 el palio), en la punta de Puerto en la plaza (la misma de la vuelta, por
  //   La Fuente), llegando por la esquina de Puerto con el Paseo de Santa Fe: el camino más corto, también con la preferencia por las
  //   calles del itinerario, iba por La Fuente (120 m en la cruz y en el palio). Solo en esas dos celdas («celdas»): la cruz pasa otra
  //   vez por la plaza a las 20:30, de vuelta, desde Palos.
  'el-cautivo-huelva': { puerto: { punto: [37.2584911, -6.9508718], como: 'calle', tramos: ['cruz de guía'] } },
  'la-redencion-huelva': { puerto: { punto: [37.2584911, -6.9508718], como: 'calle', tramos: ['cruz de guía'] } },
  //   Y de la Plaza de las Monjas a Rascón, a la ida: el Consejo dice «Plaza de las Monjas, Vázquez López, Palacio, Rico, Hernán Cortés,
  //   Rascón, Las Bocas». «Plaza Monjas» (17:00 la cruz, 17:30 el palio) caía en el vértice de la plaza más cercano a Quintero Báez, en
  //   su punta norte, y el camino más corto seguía por Espronceda (35 m que el itinerario no nombra y por los que la cruz y el palio
  //   vuelven a pasar en la carrera oficial, de Concepción a las Monjas); la cruz, además, por Concepción (95 m), y volvía por ella a las
  //   18:30. Ahora la plaza va a su esquina sur, donde sale Vázquez López (nodo de las vías 83016251 y 996889198), y lo que sigue
  //   («Rascón/Bocas» de la cruz, 17:30; «Hernán Cortés» del palio, 18:00, en la esquina de Rico con Hernán Cortés, nodo de las vías
  //   83016257 y 83016265, donde ya estaba) llega por la esquina de Vázquez López con Palacios, la de Palacios con Rico y, la cruz, la de
  //   Rico con Hernán Cortés. Solo a la ida: las Monjas de la vuelta (19:00 y 19:30) son las de la carrera oficial.
  'la-borriquita-huelva': {
    'plaza quintero baez': { punto: [37.2585801, -6.9504658], llega_por: [[37.2584911, -6.9508718]], como: 'calle', celdas: [['cruz de guía', '16:30'], ['palio', '17:00']] },
    'plaza monjas': { punto: [37.2567561, -6.9511424], como: 'calle', celdas: [['cruz de guía', '17:00'], ['palio', '17:30']] },
    'rascon bocas': { punto: [37.2564212, -6.9532651], llega_por: [[37.2564251, -6.9513587], [37.2569254, -6.9522739], [37.2560192, -6.9526028]], como: 'calle', celdas: [['cruz de guía', '17:30']] },
    'hernan cortes': { punto: [37.2560192, -6.9526028], llega_por: [[37.2564251, -6.9513587], [37.2569254, -6.9522739]], como: 'calle', celdas: [['palio', '18:00']] },
  },
  // · Huelva, El Perdón (revisión de mapas del 1-dic, ronda 4): «Santuario Cinta» (23:30 la cruz, 00:00 el palio). El Consejo dice «Avd.
  //   Manuel Siurot, Obispo Garcia La Higuera, Santuario de la Cinta, Obispo Garcia La Higuera, San Bartolomé de la Torre». El punto caía
  //   en la Carretera de La Cinta (37.276926, -6.944128), unos 95 m al sur del santuario (OSM way 715694993), y el dibujo subía por la
  //   carretera y volvía por ella (espolones de 125 y 105 m). Va a la punta sur de la calle Obispo García Lahiguera (way 130276999), en su
  //   cruce con la Avenida de la Cinta, a unos 50 m del edificio: la calle que nombra el Consejo, pegada al santuario.
  // · Y la vuelta del santuario (revisión con Google Maps del 6-dic; Pablo: «Por San Bartolomé y Diego Morón»): el Consejo dice
  //   «Santuario de la Cinta, Obispo Garcia La Higuera, San Bartolomé de la Torre, Avenida Virgen de los Dolores del Perdón, Plaza Cristo
  //   del Perdón y Templo». «El Llamador» ponía después de San Bartolomé «Nicaragua» (la cruz, 00:30) y «Rio de la Plata» y «Nicaragua»
  //   (el palio, 00:30 y 01:00), que el Consejo no nombra: quitadas en huelva-2026-consejo.json («quitar»). Google Maps no tiene ninguna
  //   «Avenida Virgen de los Dolores»; San Bartolomé de la Torre llega a la Avenida de Diego Morón, que sube a la plaza del templo, y
  //   Pablo eligió ese camino (unos 500 m desde el santuario). «Av. Virgen Dolores» de la vuelta (01:00 la cruz, 01:30 el palio), en la
  //   esquina de San Bartolomé de la Torre con Diego Morón (nodo de las vías 975667604 y 975778735), estimado (OSM no da ese nombre),
  //   llegando por la punta oeste de San Bartolomé de la Torre (vía 975667605), donde ya caía «San Bartolomé» de la cruz (00:00): el
  //   palio no tiene esa celda, y sin ella el camino más corto desde el santuario subía por la rotonda de Manuel Siurot y Diego Morón.
  //   Antes iba por Río de la Plata y Nicaragua hasta la plaza (y la recta de Nicaragua a la avenida, 104 m fuera de las calles).
  'el-perdon-huelva': {
    'santuario cinta': { punto: [37.278444, -6.9439332], como: 'calle' },
    'avenida virgen dolores': { punto: [37.2786016, -6.9420172], llega_por: [[37.2791528, -6.9435574]], celdas: [['cruz de guía', '01:00'], ['palio', '01:30']] },
  },
  // · Huelva, El Prado, paso, a la vuelta (revisión con Google Maps del 6-dic): el Consejo dice «Cabezas Rubias, Escacena de Campo, Plaza
  //   de Fuentepiña y Templo», y la capilla está en la calle Costa Rica (sedes-huelva-correcciones.json, Catastro). «Escacena del Campo»
  //   (23:30) caía en la punta oeste de la calle, 135 m más allá de donde llega Cabezas Rubias, y como no había templo situado la
  //   entrada se estimaba ahí también (a 177 m de la capilla). Va a la punta este (nodo de las vías 99696433 y 65234839), la esquina con
  //   Cabezas Rubias, junto a la Plaza de Fuentepiña.
  'nuestra-senora-del-prado-huelva': { 'escacena del campo': { punto: [37.2654386, -6.9271513], como: 'calle', celdas: [['paso', '23:30']] } },
  // · Huelva, La Salud, cruz (revisión con Google Maps del 6-dic): con el templo en la calle Río Guadalquivir (sedes-huelva-correcciones.json,
  //   Catastro), «Río Ebro» (15:30, de «El Llamador»; el Consejo no la nombra) caía en la esquina de Río Ebro con Río Guadalquivir, y el
  //   dibujo bajaba 35 m por Río Guadalquivir y volvía por ella (un espolón de 30 m); en la esquina de Río Ebro con el lado este de la
  //   Plaza de Juan XXIII (donde se estimaba antes la salida), el camino a Ángel Serradilla volvía 35 m por la plaza. Va a la esquina de
  //   Río Ebro con el lado oeste de la plaza (nodo de las vías 99715006 y 99715013), llegando por la esquina de Río Turia con la plaza y
  //   por la del lado este con Río Ebro: el Consejo dice «Templo, Río Guadalquivir, Rio Turia, Plaza Juan XXIII, Río Júcar, Río Salado»,
  //   y Río Júcar sale del lado oeste de la plaza. Así va por Río Turia, la plaza, 15 m de Río Ebro, la plaza y Río Júcar, sin volver.
  //   Y «Río Salado» del paso (16:00): no está en OSM; se estimaba a mitad de camino entre la salida y Mazagón, dentro de las manzanas.
  //   En el Catastro, los números 1, 2 y 3 de la calle Río Salado (parcelas 3856410PB8235N, 3956501PB8235N y 3956712PB8235N) están a
  //   menos de 35 m del final de Río Júcar, la calle anterior del itinerario oficial, donde la calle sigue sin ese nombre en OSM hacia
  //   Río Guadaría, la siguiente («Río Júcar, Río Salado, Rio Guadaira»). Va ahí, estimado: el nodo de las vías 99714995 y 190914308.
  'la-salud-huelva': {
    'rio ebro': { punto: [37.2570278, -6.926814], llega_por: [[37.2574094, -6.9268445], [37.2571617, -6.926605]], como: 'calle', tramos: ['cruz de guía'] },
    'rio salado': { punto: [37.2569043, -6.9276487], tramos: ['paso'] },
  },
  // · Huelva, El Descendimiento, cruz (revisión de mapas del 1-dic, ronda 4): el Consejo dice «Paseo de Santa Fe, Puerto, Plaza Quintero
  //   Báez, Tres de Agosto, Plaza de las Monjas, Vázquez López, Plaza Coto Mora, Gobernador Alonso, Hernán Cortés», como su palio. La cruz
  //   iba de «Paseo Santa Fe» (18:00) a «Plaza Monjas» (18:30) por Puerto y Méndez Núñez hasta la punta norte de la plaza, y de ahí a
  //   «Hernán Cortés» (19:00) por Espronceda y Rico, calles que el itinerario no nombra (y Espronceda, otra vez a las 20:30, en la carrera
  //   oficial). La plaza, en su esquina sur, donde sale Vázquez López (como La Borriquita, arriba), llegando por la punta de Puerto en la
  //   Plaza de Quintero Báez: así va por Quintero Báez, Tres de Agosto, Vázquez López, Coto Mora y Gobernador Alonso, como el palio.
  'el-descendimiento-huelva': { 'plaza monjas': { punto: [37.2567561, -6.9511424], llega_por: [[37.2585801, -6.9504658]], como: 'calle', celdas: [['cruz de guía', '18:30']] } },
  // · Huelva, Los Judíos (La Merced), palio, a la vuelta (revisión de mapas del 1-dic, ronda 4): el Consejo dice «Puerto, San Jose, Amado
  //   de Lázaro, Vázquez Limón, Plaza de la Merced, Porche de la S.I. Catedral». De «Amado de Lázaro» (02:00) a la «Plaza Merced» (02:30)
  //   el dibujo iba en recta por el Paseo de la Independencia, la calle de la salida (480 m por donde había bajado a las 21:30). La plaza,
  //   donde llega Vázquez Limón (el mismo punto que el paso de El Resucitado, arriba), llegando por la esquina de Amado de Lázaro con
  //   Vázquez Limón (nodo de las vías 64044455 y 487137312).
  'los-judios-la-merced-huelva': { 'plaza merced': { punto: [37.2620878, -6.9521927], llega_por: [[37.2608148, -6.9524373]], como: 'calle', tramos: ['palio'] } },
  'el-resucitado-jaen': {
    'cuatro torres constitucion': { punto: [37.7670344, -3.7865837], como: 'calle', tramos: ['palio'] },
    'plaza san francisco': { punto: [37.7660376, -3.7901971], como: 'calle', tramos: ['palio'] },
  },
};
const LUGARES = {
  sevilla: { 'jardines de murillo': [37.3844506, -5.9876507], 'lonja de la universidad': [37.3812818, -5.9894343] },
  // Huelva, «Placeta»: el mismo cruce que la carrera oficial (FIJOS.huelva, arriba), como calle. Antes iba como «estimado».
  huelva: { 'placeta': [37.2573537, -6.9545543], 'la placeta': [37.2573537, -6.9545543] },
};
// Nombres cortados o abreviados en los PDF que sí existen en OSM con su nombre completo (comprobado en tools/itinerarios/cache/osm-*.json)
const ALIAS = {
  sevilla: { 'jesus del gran': 'Jesús del Gran Poder', 'dona maria': 'Doña María Coronel', 'avenida isabel la c': 'Isabel la Católica', 'isabel la c': 'Isabel la Católica', 'ramon y caj': 'Ramón y Cajal', 'avenida ramon y cajal': 'Ramón y Cajal' },
  granada: { 'gran via': 'Gran Vía de Colón' },
  huelva: { 'federico molina': 'Avenida del Alcalde Federico Molina Orta', 'avenida federico molina': 'Avenida del Alcalde Federico Molina Orta', 'baez': 'Plaza de Quintero Báez' },
  malaga: { 'alameda': 'Alameda Principal', 'plaza de los santos martires': 'Plaza de los Mártires Ciriaco y Paula', 'puerta buenaventura': 'Calle Puerta de Buenaventura', 'plaza spinola': 'Plaza de Spínola', 'puente esperanza': 'Puente de la Esperanza' },
  cordoba: { 'conde cardenas': 'Conde de Cárdenas', 'doctor maranon': 'Doctor Gregorio Marañón', 'diario cordoba': 'Calle Diario de Córdoba' },
};
// y los de tools/itinerarios/alias-calles-<ciudad>.json, cada uno comprobado con su fuente (los mismos que usa el método nuevo de
// rutas): Almería, «General Castaños» es la calle Bailén; sin el alias se trazaba por una calle homónima a 2,7 km. Las sedes
// fijadas ahí («@templo») las usa solo ese método.
for (const ciudad of Object.keys(CENTRO)) {
  const f = path.join(DIR, `alias-calles-${ciudad}.json`); if (!fs.existsSync(f)) continue;
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) {
    if (k.startsWith('_') || k.startsWith('@') || typeof v !== 'string') continue;
    const a = (ALIAS[ciudad] = ALIAS[ciudad] || {}); if (!a[norm(k)]) a[norm(k)] = v;
  }
}
// Sedes con coordenadas y fuente (site/data/sedes/<ciudad>.json, las mismas del plano fuera de temporada)
const SEDES = {};
for (const ciudad of Object.keys(CENTRO)) {
  const f = path.join(RAIZ, 'site', 'data', 'sedes', ciudad + '.json');
  if (fs.existsSync(f)) SEDES[ciudad] = JSON.parse(fs.readFileSync(f, 'utf8')).hermandades || {};
}
// Cofradías de barrios que se salen del callejero descargado (CENTRO): sus calles no están o casan con otras homónimas de otro
// sitio, y el recorrido se dibujaba lejos de su barrio. Se guarda el itinerario, sin situar, hasta tener el callejero de su barrio.
// Hasta el 27-nov, Sevilla tenía aquí Bellavista, el Divino Perdón (Parque Alcosa) y Dolores de Torreblanca: sus barrios quedaban fuera
// del callejero en caché, y sus calles casaban con homónimas de San Juan de Aznalfarache o del centro. Desde entonces,
// callejero-extra-sevilla.mjs añade esos barrios a la caché, y ya se sitúan.
const FUERA = {};
// Testigos de los barrios añadidos a la caché (un elemento de cada recuadro de callejero-extra-<ciudad>.mjs): la parroquia de
// Bellavista, al sur, y la calle Alberchigo de Torreblanca, al este. Huelva (1-dic): de las vías sin nombre de callejero-extra-huelva.mjs,
// la rotonda de la Avenida de la Cinta con la Carretera de La Cinta y un paseo de la explanada del templo de El Perdón.
const TESTIGOS = { sevilla: ['way/339700035', 'way/43796957'], huelva: ['way/336130419', 'way/895188833'], malaga: ['way/703306764'] };
// La Sed (Sevilla): su primera calle, «Hospital San Juan de Dios», salía partida en dos renglones y casaba con una calle de San Juan
// del centro. Desde el 25-nov, unir.mjs une los dos renglones y casa con la calle San Juan de Dios de Nervión, junto al hospital. Desde
// el 26-nov tiene sede con fuente (rutas/sedes-sevilla-correcciones.json: Parroquia de la Concepción, way 72800137), como Los
// Panaderos y Cristo de Burgos, y su salida ya no se estima.
function situar(ix, ciudad, h, pts, tramo) {
  if (h && FUERA[ciudad] && FUERA[ciudad][h.slug]) return { res: pts.map((p) => ({ ...p, lat: null, lon: null, como: '' })), sin: [], sede: null };
  const sede = h && h.sede ? norm(h.sede) : '';
  // ancla: el primer punto del itinerario que es una calle reconocible (para elegir la sede y la catedral cercanas)
  let ancla = null;
  for (const p of pts) { const k = [norm(p.lugar), nucleo(p.lugar)].find((x) => x && ix.calles.has(x)); if (k) { ancla = centro(ix.calles.get(k)[0]); break; } }
  const cerca = (g) => !ancla || dist(centro(g), ancla) * 111000 < 1500;
  // la sede fijada con su fuente en site/data/sedes/<ciudad>.json manda; si ahí consta que no se ha podido situar, no se adivina
  const fijada = h && SEDES[ciudad] && SEDES[ciudad][h.slug];
  // sin ninguna calle del itinerario en el callejero no hay con qué comprobar la sede, y cualquier templo de la ciudad con una
  // palabra en común servía: todo el recorrido se amontonaba en una iglesia de otro barrio. Así no se sitúa.
  const cand = !fijada && sede && ancla ? ix.templos.filter((t) => cerca(t.geo)).map((t) => [t, nucleo(t.nombre).split(' ').filter((w) => w.length > 3 && sede.includes(w)).length]).sort((a, b) => b[1] - a[1])[0] : null;
  // si ese año la cofradía no salió de su sede («salida» del año de los itinerarios: Las Cigarreras en 2026, de Los Terceros, por las
  // obras de su capilla), sale y entra ahí; la sede sigue siendo la otra (sedes.mjs) y es la que enseña el plano fuera de temporada.
  const tieneSitio = (o) => o && ((Array.isArray(o.punto) && o.punto.length >= 2) || o.lat != null);
  const sa = fijada && fijada.salida && fijada.salida.anio === ITI.anio && tieneSitio(fijada.salida) ? fijada.salida : null;
  // El edificio del que sale y entra (esa salida o su templo). Su «punto» (y «punto_entrada», si entra por otra calle) es el nodo de
  // la calle por la que sale (y entra) según su itinerario oficial; se usa en vez del centro del edificio, que se pegaría al nodo más
  // cercano de la red aunque sea de otra calle (Las Cigarreras, al Pasaje Virgen de los Gitanos) o, en un edificio grande, a uno a
  // más de 100 m a través de él.
  const ed = sa || (fijada && tieneSitio(fijada.templo) ? fijada.templo : null);
  const nodoDe = (q) => (Array.isArray(q) && q.length >= 2 ? q.slice(0, 2) : null);
  const pSede = ed ? nodoDe(ed.punto) || [ed.lat, ed.lon] : fijada ? null : cand && cand[1] > 0 ? centro(cand[0].geo) : null;
  const pEntrada = ed ? nodoDe(ed.punto_entrada) || pSede : pSede;
  const cats = ix.templos.filter((t) => /catedral/.test(t.nombre)).sort((a, b) => (ancla ? dist(centro(a.geo), ancla) - dist(centro(b.geo), ancla) : 0));
  const pCat = cats[0] ? centro(cats[0].geo) : null;
  let prev = pSede || ancla, sin = [];
  const res = pts.map((p, iP) => {
    const l = norm(p.lugar);
    let pos = null, como = '';
    // Sevilla: «S. Miguel» / «San Miguel» con su hora en la celda es la Puerta de San Miguel de la Catedral (carrera oficial, en rojo,
    // tras la Plaza); sin hora es la calle San Miguel, junto a la Campana (La Borriquita, Cristo de Burgos, El Valle… pasan por ella
    // antes de la Campana). Hasta el 26-nov, las 29 con hora caían en la calle y el cortejo volvía de la Plaza a la Campana.
    const puertaSM = ciudad === 'sevilla' && l === 'san miguel' && p.hora ? FIJOS.sevilla['puerta de san miguel'] : null;
    const fijoPar = FIJOS_PARENTESIS[ciudad] && /\(/.test(p.lugar) ? FIJOS_PARENTESIS[ciudad][lugarConParentesis(p.lugar)] : null;
    const lugarFijo = LUGARES[ciudad] && LUGARES[ciudad][l];
    const lh = h && LUGARES_HERMANDAD[h.slug] && LUGARES_HERMANDAD[h.slug][l];
    const lugarH = lh && (Array.isArray(lh) || ((!lh.tramos || lh.tramos.includes(tramo)) && (!lh.celdas || lh.celdas.some(([t, f]) => t === tramo && f === p.fila)))) ? lh : null; // («tramos», «celdas»: solo en esos)
    const fijo = fijoPar || lugarFijo || (FIJOS[ciudad] && (FIJOS[ciudad][l.replace(/ puerta perdon$/, '')] || puertaSM));
    let geosCalle = null; // la calle de OSM donde cae el punto (para repartir(), abajo)
    // «Salida/Entrada <lugar>»: es ese lugar (una calle, la carrera oficial…), no la sede; solo «salida», «entrada templo/palio/casa hdad…» son la sede
    const mm = /^(salida|entrada|encierro|sale)\s+(.+)$/.exec(l);
    const lugarSede = mm && /^(triunfal|palio|templo|casa|capilla|acto|hdad|hermandad|iglesia|parroquia|colegio|llamada|se recoge)/.test(mm[2]);
    // «templo»: pista con el nombre del templo en OSM (salidas extraordinarias que no salen ni entran en la sede de la hermandad)
    const tpl = p.templo && ix.templos.filter((t) => t.nombre.includes(norm(p.templo)));
    if (lugarH) { pos = Array.isArray(lugarH) ? lugarH : lugarH.punto; como = (!Array.isArray(lugarH) && lugarH.como) || 'estimado'; }
    else if (tpl && tpl.length) { pos = cercano(tpl.map((t) => [centro(t.geo)]), prev); como = 'templo'; }
    else if (fijo) { pos = fijo; como = fijoPar || lugarFijo ? 'calle' : 'carrera oficial'; }
    else if (mm && !lugarSede && !/\b(c o|carrera oficial)\b/.test(mm[2]) && [mm[2], nucleo(mm[2])].some((k) => k && ix.calles.has(k))) {
      const k = [mm[2], nucleo(mm[2])].find((x) => x && ix.calles.has(x)); geosCalle = ix.calles.get(k); pos = cercano(geosCalle, prev); como = 'calle';
    }
    else if (ESPECIAL.test(l) || /^(salida|entrada|encierro)\b/.test(l)) { // la sede: por su punto de entrada si es la entrada (o el último)
      const esEntrada = /^(entrada|entra|encierro|recogida|se recoge|a su templo|a su capilla)\b/.test(l) || (iP > 0 && iP === pts.length - 1);
      pos = esEntrada ? pEntrada : pSede; como = 'sede';
    }
    else if (/catedral|s i c|estacion de penitencia/.test(l) && pCat) { pos = pCat; como = 'catedral'; }
    else if (/carrera oficial|^c oficial|^carrera$/.test(l)) { const g = ix.calles.get(norm(CARRERA[ciudad])) || ix.calles.get(nucleo(CARRERA[ciudad])); if (g) { pos = cercano(g, prev); como = 'carrera oficial'; } }
    else {
      const al = [l, nucleo(p.lugar)].map((k) => ALIAS[ciudad] && ALIAS[ciudad][k]).find(Boolean);
      // el alias va primero: si no, el núcleo recortado («Pte. Esperanza» → «esperanza») casa con otra calle homónima
      const cands = [...(al ? [norm(al), nucleo(al)] : []), l, nucleo(p.lugar)].filter(Boolean);
      let geos = null;
      for (const k of cands) if (ix.calles.has(k)) { geos = ix.calles.get(k); break; }
      if (!geos) { // nombre parcial: la calle cuyo núcleo contiene el del itinerario (o al revés), de al menos 5 letras
        const n = nucleo(p.lugar);
        if (n.length >= 5) for (const [k, g] of ix.calles) if (k.length >= 5 && (k === n || k.endsWith(' ' + n) || n.endsWith(' ' + k))) { geos = g; break; }
      }
      if (geos) { geosCalle = geos; pos = cercano(geos, prev); como = 'calle'; }
    }
    if (pos) prev = pos; else sin.push(p.lugar);
    return { ...p, lat: pos ? +pos[0].toFixed(6) : null, lon: pos ? +pos[1].toFixed(6) : null, como, _f: !!(fijo || lugarH), _g: geosCalle, _p: pos, _llega: lugarH && !Array.isArray(lugarH) ? lugarH.llega_por : null };
  });
  // saltos imposibles (una calle homónima en otro barrio): un punto a más de 900 m de sus vecinos, que están cerca entre sí, se descarta
  const m = (a, b) => dist([a.lat, a.lon], [b.lat, b.lon]) * 111000;
  for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < res.length; i++) {
    if (res[i].lat == null || res[i]._f || res[i].como === 'sede' || res[i].como === 'catedral' || res[i].como === 'templo') continue;
    let a = i - 1; while (a >= 0 && res[a].lat == null) a--;
    let b = i + 1; while (b < res.length && res[b].lat == null) b++;
    const da = a >= 0 ? m(res[i], res[a]) : 0, db = b < res.length ? m(res[i], res[b]) : 0;
    const vecinosCerca = a >= 0 && b < res.length ? m(res[a], res[b]) < 1200 : true;
    if ((da > 900 && (b >= res.length || db > 900) && vecinosCerca) || da > 2500) { res[i].lat = res[i].lon = null; res[i].como = ''; }
  }
  // y lo que queda a más de 2,5 km del centro del propio recorrido (mediana) tampoco es de este itinerario
  const sit = res.filter((p) => p.lat != null);
  if (sit.length > 4) {
    const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
    const c = { lat: med(sit.map((p) => p.lat)), lon: med(sit.map((p) => p.lon)) };
    for (const p of res) if (p.lat != null && !p._f && p.como !== 'sede' && m(p, c) > 2500) { p.lat = p.lon = null; p.como = ''; }
  }
  repartir(res, ix.red);
  // el tramo que llega a un lugar de LUGARES_HERMANDAD con «llega_por» pasa por esos nodos (enrutar.mjs, «por»)
  for (let i = 1; i < res.length; i++) if (res[i]._llega) res[i - 1].por = [...(res[i - 1].por || []), ...res[i]._llega.map((q) => q.slice(0, 2))];
  // y si el edificio trae «salida_por» o «entrada_por» (su itinerario oficial va por calles que no están entre los puntos del
  // programa: Las Cigarreras en 2026 entra por Doña María Coronel y Bustos Tavera), el primer tramo (desde la salida) o el último (el
  // que llega a la entrada) lleva «por»: los nodos por los que enrutar.mjs tiene que hacer pasar el camino. Sin eso, el camino más
  // corto metía a Las Cigarreras por Almirante Apodaca, la calle de la salida.
  const porNodos = (a) => (Array.isArray(a) && a.length ? a.map((q) => q.slice(0, 2)) : null);
  if (ed && porNodos(ed.salida_por)) {
    if (res.length > 1 && res[0].como === 'sede') res[0].por = [...porNodos(ed.salida_por), ...(res[0].por || [])]; // (y, después, los de un «llega_por» del punto siguiente)
    else console.error(`SALIDA_POR: ${h.slug}: el primer punto no es la salida de su sede; no se usa`);
  }
  if (ed && porNodos(ed.entrada_por)) {
    let iE = res.length - 1; while (iE > 0 && res[iE - 1].como === 'sede') iE--; // si la entrada va repetida, la primera
    // (si el tramo solo tiene salida y entrada, el mismo punto lleva los dos: primero los de la salida)
    if (iE > 0 && res[res.length - 1].como === 'sede') res[iE - 1].por = [...(iE - 1 === 0 && res[0].por ? res[0].por : []), ...porNodos(ed.entrada_por)];
    else console.error(`ENTRADA_POR: ${h.slug}: el último punto no es la entrada en su sede; no se usa`);
  }
  // (la salida y la entrada sin sede se estiman después, con todos los tramos de la hermandad: sedeEstimada; y lo que queda sin
  // situar entre dos puntos, en interpolar)
  return { res, sin, sede: pSede };
}
// Calles que caían en un mismo punto. cercano() pone cada calle en su vértice más cercano al punto anterior, y en el plano el
// cortejo se quedaba parado media hora y luego corría:
// · una calle repetida en franjas seguidas cae siempre en el mismo vértice («Avda. Ramón y Cajal» a las 22:30, 23:00 y 23:30 en el
//   palio de El Cerro), y dos calles que se cruzan, en el que comparten («Argote de Molina» y «Álvarez Quintero», palio de
//   Redención): el primero se queda y los demás van a 1/k, 2/k… del tramo;
// · una calle que cae pegada (a menos de 40 m) a la anterior, las dos de franja («San Fernando», a 35 m de Puerta de Jerez en La
//   Candelaria y Las Cigarreras, y luego el cortejo andaba toda la calle de golpe): va a la mitad del tramo (varias: 1/(k+1)…).
// El tramo va por la red de calles de enrutar.mjs (las mismas vías, ENLACES y uniones de plazas sueltas), desde ese vértice hasta el de la última calle del
// grupo más cercano al punto siguiente. Cada punto va al nodo del tramo, en su propia calle, más cercano a su fracción, siempre que:
// · desde él quede menos camino hasta el punto siguiente que desde el vértice, y no más que desde el punto repartido anterior (por
//   la red; si por ella no se llega, en recta, como lo dibuja enrutar.mjs); y más camino andado desde el punto anterior que hasta el
//   vértice, y no menos que hasta el punto repartido anterior;
// · ningún nodo del tramo, hasta el último punto repartido, quede más cerca del punto anterior que el vértice, ni más cerca del
//   siguiente que ese último punto (si no, el dibujo volvería por él: ida y vuelta);
// · el dibujo, como lo hace enrutar.mjs (punto, nodos del camino, punto), no tenga un espolón nuevo en el vértice, en el punto
//   anterior ni en el siguiente.
// Y además: el punto siguiente tiene que estar situado y justo detrás del grupo (uno sin situar se estima luego en recta entre sus
// vecinos y se salía de la calle), y una calle pegada solo se mueve si el dibujo desde el punto anterior llega a su nuevo sitio.
// Así cada punto queda en un nodo de la red y sobre el trazado. Es lo que pidió la primera revisión (NO APTO), cuando el punto iba a
// mitad de un lado del tramo: Pl. San Leandro en Redención (se enganchaba a un área suelta de la red y el trazado salía en recta),
// Feria en La Macarena (zigzag), y Castelar en Jesús Despojado y Manuel Siurot en La Misión (avanzaban y el trazado volvía atrás).
// Solo se mueven puntos con hora de franja («fila»), nunca los de hora oficial exacta («hora»: Campana, Plaza…), que son de un sitio
// concreto: la carrera oficial no cambia. Si algo de lo anterior falla, el grupo entero se queda como estaba. «En su calle»: a menos
// de 5 m de una vía de OSM con su nombre; no se inventa ninguna calle.
const PEGADO_M = 40, EN_CALLE_M = 5;
const deFranja = (p) => !p.hora && !!p.fila;
const clave = (q) => q[0].toFixed(7) + ',' + q[1].toFixed(7);
class Monticulo { // cola de prioridad binaria para Dijkstra (la de enrutar.mjs)
  constructor() { this.a = []; }
  push(n, p) { const a = this.a; a.push([p, n]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; [a[i], a[j]] = [a[j], a[i]]; i = j; } }
  pop() { const a = this.a, top = a[0], u = a.pop(); if (a.length) { a[0] = u; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; }
  get size() { return this.a.length; }
}
function caminoRed(red, s, t, limite) {
  const dd = new Map([[s, 0]]), de = new Map(), h = new Monticulo(); h.push(s, 0);
  while (h.size) {
    const [d, u] = h.pop(); if (u === t) break; if (d > dd.get(u) || d > limite) continue;
    for (const [v, w] of red.ady[u]) { const nd = d + w; if (nd < (dd.has(v) ? dd.get(v) : Infinity)) { dd.set(v, nd); de.set(v, u); h.push(v, nd); } }
  }
  if (!dd.has(t) || dd.get(t) > limite) return null;
  const cam = [t]; while (cam[cam.length - 1] !== s) cam.push(de.get(cam[cam.length - 1]));
  return { largo: dd.get(t), ids: cam.reverse() };
}
// distancia por la red desde un nodo a todos los que están a menos de «limite» metros
function distanciasDesde(red, s, limite) {
  const dd = new Map([[s, 0]]), h = new Monticulo(); h.push(s, 0);
  while (h.size) {
    const [d, u] = h.pop(); if (d > dd.get(u) || d > limite) continue;
    for (const [v, w] of red.ady[u]) { const nd = d + w; if (nd <= limite && nd < (dd.has(v) ? dd.get(v) : Infinity)) { dd.set(v, nd); h.push(v, nd); } }
  }
  return dd;
}
// el nodo de la red (con alguna arista) más cercano a un punto, a menos de 90 m (como cercano() de enrutar.mjs, con dist())
function nodoCercano(red, q) {
  const cx = Math.floor(q[0] / CELDA), cy = Math.floor(q[1] / CELDA); let best = -1, bd = Infinity;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of red.rej.get((cx + a) + ':' + (cy + b)) || []) { const d = dist(red.nod[i], q) * 111000; if (d < bd) { bd = d; best = i; } }
  return bd <= 90 ? best : -1;
}
// distancia (m) de un punto a la vía más cercana de una calle
function aCalle(q, geos) {
  const kx = Math.cos(q[0] * Math.PI / 180); let b = Infinity;
  for (const w of geos) for (let t = 0; t < w.length; t++) {
    const p1 = w[t], p0 = t ? w[t - 1] : null; if (!p1) continue;
    if (!p0) { b = Math.min(b, dist(q, p1) * 111000); continue; }
    const ax = (p0[1] - q[1]) * kx, ay = p0[0] - q[0], dx = (p1[1] - p0[1]) * kx, dy = p1[0] - p0[0], l2 = dx * dx + dy * dy;
    const u = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
    b = Math.min(b, Math.hypot(ax + u * dx, ay + u * dy) * 111000);
  }
  return b;
}
// el dibujo entre dos puntos, aproximado al de enrutar.mjs: el punto, los nodos intermedios del camino entre sus nodos y el otro
// punto (enrutar.mjs, además, deja en recta los pares a menos de 25 m y simplifica a 3 m)
function trazo(red, pa, pb) {
  const a = nodoCercano(red, pa), b = nodoCercano(red, pb); if (a < 0 || b < 0 || a === b) return [pa, pb];
  const r = caminoRed(red, a, b, dist(pa, pb) * 111000 * 2.6 + 500); return r ? [pa, ...r.ids.slice(1, -1).map((i) => red.nod[i]), pb] : [pa, pb];
}
// ida y vuelta en el punto donde se juntan dos dibujos: los metros (10, 20, 30, 50) en que el que llega y el que sale van juntos
// (a menos de 5 m), como mide la revisión
function espolon(llega, sale) {
  const largo = (c) => c.reduce((s, q, i) => s + (i ? dist(c[i - 1], q) * 111000 : 0), 0);
  const a = (c, d) => { let s = 0; for (let i = 1; i < c.length; i++) { const l = dist(c[i - 1], c[i]) * 111000; if (s + l >= d) { const f = l ? (d - s) / l : 0; return [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * f]; } s += l; } return null; };
  const vuelta = llega.slice().reverse(); let r = 0;
  for (const d of [10, 20, 30, 50]) { if (largo(llega) < d || largo(sale) < d) break; const x = a(vuelta, d), y = a(sale, d); if (x && y && dist(x, y) * 111000 < 5) r = d; else break; }
  return r;
}
function repartir(res, red) {
  const orig = res.map((p) => (p.lat != null && p._p ? p._p : null)); // posiciones de antes de repartir (los vecinos no se mueven en cadena)
  const enCalle = (i) => orig[i] && res[i].como === 'calle' && res[i]._g && deFranja(res[i]);
  for (let i = 0; i < res.length; i++) {
    if (!enCalle(i)) continue;
    let j = i; while (j + 1 < res.length && enCalle(j + 1) && dist(orig[j + 1], orig[i]) * 111000 < 1) j++;
    const k = j - i + 1, pegado = i > 0 && enCalle(i - 1) && dist(orig[i - 1], orig[i]) * 111000 < PEGADO_M;
    let n = j + 1; while (n < res.length && res[n].lat == null) n++;
    const grupo = i; i = j;
    // el punto siguiente, situado y justo detrás: si entre medias hay uno sin situar, se estima luego en línea recta entre sus
    // vecinos, y mover el grupo lo sacaba de la calle (Madre María Purísima en el palio de La Macarena)
    if ((k < 2 && !pegado) || n >= res.length || n !== j + 1) continue; // (n >= res.length: el grupo acaba el tramo)
    // tramo: del vértice del grupo al de su última calle más cercano al punto siguiente, por la red
    const E = orig[grupo], sig = [res[n].lat, res[n].lon], X = cercano(res[j]._g, sig);
    const s = red.ids.get(clave(E)), x = red.ids.get(clave(X)), t = nodoCercano(red, sig);
    if (s === undefined || x === undefined || s === x || t < 0 || !red.ady[s].length) continue;
    const c = caminoRed(red, s, x, 1500); if (!c || c.largo < 20) continue;
    const acum = [0]; for (let y = 1; y < c.ids.length; y++) acum.push(acum[y - 1] + dist(red.nod[c.ids[y - 1]], red.nod[c.ids[y]]) * 111000);
    const L = c.largo;
    // cuánto falta hasta el punto siguiente: por la red; si por ella no se llega (el Altozano, para San Jacinto: un área suelta de la
    // red), en línea recta, como lo dibuja enrutar.mjs
    const aSig = distanciasDesde(red, t, c.largo + dist(E, sig) * 111000 * 2.6 + 500), porRed = aSig.has(s);
    const falta = (y) => (porRed ? aSig.get(c.ids[y]) : dist(red.nod[c.ids[y]], sig) * 111000), dE = falta(0);
    // y lo andado desde el punto anterior: el trazado hasta el vértice no puede pasar por donde va un punto repartido (Alfareros, en la
    // cruz de Pino Montano, se llega desde Esparteros por el lado del siguiente, y repartir hacia allí dibujaba una ida y vuelta)
    let a0 = grupo - 1; while (a0 >= 0 && res[a0].lat == null) a0--;
    const ant = a0 >= 0 ? [res[a0].lat, res[a0].lon] : null, nAnt = ant ? nodoCercano(red, ant) : -1;
    const aAnt = nAnt >= 0 ? distanciasDesde(red, nAnt, c.largo + dist(ant, E) * 111000 * 2.6 + 500) : new Map(), antPorRed = aAnt.has(s);
    const andado = (y) => (!ant ? acum[y] : antPorRed ? aAnt.get(c.ids[y]) : dist(red.nod[c.ids[y]], ant) * 111000), dA = andado(0);
    // cada punto, al nodo de su calle más cercano a su fracción, en orden y acercándose al siguiente; si alguno no tiene, nada
    const pos = []; let desde = 1, tope = dE, suelo = dA, ok = true;
    for (let m = 0; m < k && ok; m++) {
      const f = pegado ? (m + 1) / (k + 1) : m / k; if (!f) continue;
      const p = res[grupo + m]; let mejor = -1;
      for (let y = desde; y < c.ids.length; y++) {
        const nd = red.nod[c.ids[y]], dS = falta(y);
        const dN = andado(y);
        if (dS === undefined || dS >= dE || dS > tope || dN === undefined || dN <= dA || dN < suelo || aCalle(nd, p._g) > EN_CALLE_M) continue;
        if (mejor < 0 || Math.abs(acum[y] - L * f) < Math.abs(acum[mejor] - L * f)) mejor = y;
      }
      if (mejor < 0) ok = false; else { pos.push([p, red.nod[c.ids[mejor]], c.ids[mejor], mejor]); desde = mejor; tope = falta(mejor); suelo = andado(mejor); }
    }
    // sin ida y vuelta: ningún nodo del tramo hasta el último punto repartido puede estar más cerca del anterior que el vértice de
    // partida, ni más cerca del siguiente que ese último punto (si no, el trazado del anterior al vértice, o el del último punto al
    // siguiente, volvería por él)
    if (ok && pos.length) {
      const u = pos[pos.length - 1][3], dU = falta(u);
      for (let y = 1; y <= u && ok; y++) if ((andado(y) ?? Infinity) <= dA) ok = false;
      for (let y = 0; y < u && ok; y++) if ((falta(y) ?? Infinity) <= dU) ok = false;
    }
    // pegada: el trazado desde el punto anterior tiene que llegar a su nuevo sitio (si el anterior está en un área suelta de la red,
    // como la plaza Diputado Ramón Rueda de Pino Montano, se dibuja en recta, y moverla solo alargaría la recta)
    if (ok && pegado && pos.length) ok = nAnt >= 0 && !!caminoRed(red, nAnt, pos[0][2], dist(ant, pos[0][1]) * 111000 * 2.6 + 500);
    // ni espolón nuevo en el dibujo (como lo hace enrutar.mjs: punto, nodos del camino, punto): en el vértice, en el punto anterior
    // (si la calle iba pegada) y en el siguiente. Rioja, pegada a San Pablo en Las Aguas, llegaba a la Campana por donde se sale
    // hacia la Plaza: el punto de la Campana queda a 12 m de su nodo y el dibujo hacía una ida y vuelta de 10 m.
    if (ok && pos.length) {
      let n2 = n + 1; while (n2 < res.length && res[n2].lat == null) n2++;
      let a1 = a0 - 1; while (a1 >= 0 && res[a1].lat == null) a1--;
      const P = (q) => [q.lat, q.lon], nuevos = pos.map((z) => z[1]), sig2 = n2 < res.length ? P(res[n2]) : null, ant2 = a1 >= 0 ? P(res[a1]) : null;
      const peor = (a, b, c, a2, b2, c2) => a && c && espolon(trazo(red, a2, b2), trazo(red, b2, c2)) > espolon(trazo(red, a, b), trazo(red, b, c));
      // ahora: …, anterior, [E], repartidos…, siguiente; antes: …, anterior, E, siguiente
      const primero = pegado ? nuevos[0] : E, tras = pegado ? (nuevos[1] || sig) : nuevos[0];
      if (peor(ant, E, sig, ant, primero, tras)) ok = false; // en el vértice (o donde queda el primero, si iba pegada)
      else if (pegado && peor(ant2, ant, E, ant2, ant, nuevos[0])) ok = false; // en el anterior
      else if (peor(E, sig, sig2, nuevos[nuevos.length - 1], sig, sig2)) ok = false; // en el siguiente
    }
    if (ok) for (const [p, nd] of pos) { p.lat = +nd[0].toFixed(6); p.lon = +nd[1].toFixed(6); p._p = nd; }
  }
}
// Sin sede situada (en site/data/sedes no consta con fuente), la salida y la entrada de TODOS los tramos de una hermandad se
// estiman en un mismo punto, marcado como «estimado»: se conserva su hora oficial sin inventar dónde está el templo.
// · La salida, en la primera calle situada del tramo que sale antes (la cruz de guía); la entrada, en la última calle del tramo que
//   entra después (el paso o el palio). Comprobado con las 51 hermandades con sede y dos tramos de Sevilla, Huelva y Almería: la
//   primera calle de la cruz queda igual o más cerca del templo que la del paso en 40 de 51; para la entrada, la última del paso
//   queda a 166 m del templo (mediana) y la de la cruz, a 241 m.
// · Antes se estimaba tramo a tramo, y la cruz y el paso de una misma hermandad salían de sitios distintos (Santa Genoveva, a 353 m;
//   El Museo, a 301 m; El Cerro recogía a 402 m).
// · Una primera (o última) calle lejos de la siguiente (o de la anterior) es dudosa, porque no tiene otro vecino con el que comprobar
//   un salto: ni ella ni la salida (o la entrada) se sitúan. «Lejos»: más de 600 m y a más de 20 m/min; ese ritmo solo lo supera el
//   5 % de los pasos entre dos calles seguidas de Sevilla, Huelva y Almería (la mediana es 6,6 m/min). La Sed: «Hospital San Juan»
//   casaba con una calle de San Juan del centro, a 872 m de Eduardo Dato en media hora, y su salida se iba a 2 km de su entrada.
const LEJOS_M = 600, LEJOS_RITMO = 20;
const minFranja = (p) => { const x = /^(\d{1,2})[:.](\d{2})/.exec(p.hora || p.fila || ''); if (!x) return null; const v = +x[1] * 60 + +x[2]; return v < 360 ? v + 1440 : v; };
const metros = (a, b) => dist([a.lat, a.lon], [b.lat, b.lon]) * 111000;
// Ciudades con el itinerario oficial de cada hermandad, calle a calle (Huelva: el del Consejo, huelva-2026-consejo.json; lo usa también
// enrutar.mjs). Sin templo situado, la salida se estima en la calle de un tramo junto a la salida (sedeEstimada): con el itinerario
// oficial, se elige la que el itinerario pone antes (y, para la entrada, la que pone más tarde); si no está o empatan, la regla de
// siempre (el tramo que sale antes). La Misericordia (sin templo en OSM) sale con la cruz, que está en Hernán Cortés a las 20:30, y su
// paso está en Rábida a las 20:30; su itinerario oficial empieza «Templo, Pasaje Cristo de la Misericordia, Rábida, Murillo…» y
// Hernán Cortés va seis calles después. Con la cruz, la salida se estimaba en Hernán Cortés, y el paso iba de allí a Rábida y volvía
// (315 m de ida y vuelta; revisión del 1-dic, ronda 2). En las demás capitales no se usa.
const ITINERARIO_OFICIAL = { huelva: 'huelva-2026-consejo.json' };
const OFICIAL = {};
for (const [c, fo] of Object.entries(ITINERARIO_OFICIAL)) { const f = path.join(DIR, fo); if (fs.existsSync(f)) OFICIAL[c] = JSON.parse(fs.readFileSync(f, 'utf8')).hermandades; }
// lugar de un itinerario de calles (núcleos): primera (o última) calle del itinerario oficial que casa con él, o -1
function enOficial(lista, lugar, ultima) {
  const n = nucleo(lugar); if (!n) return -1;
  const casa = (x) => x === n || n.endsWith(' ' + x) || x.endsWith(' ' + n) || (x.length >= 5 && n.includes(x)) || (n.length >= 5 && x.includes(n));
  if (ultima) { for (let i = lista.length - 1; i >= 0; i--) if (casa(lista[i])) return i; return -1; }
  return lista.findIndex(casa);
}
function sedeEstimada(tramos, oficial) { // tramos: [[nombre, res], …] de una hermandad, ya situados y sin sede; oficial: su itinerario oficial (texto) o null
  const lista = oficial ? oficial.split(/,|\.(?:\s|$)/).flatMap((x) => x.split(/\s+y\s+/)).map(nucleo).filter((x) => x.length >= 3 && x !== 'templo') : null;
  const fin = (r, lado) => (lado === 'salida' ? r[0] : r[r.length - 1]);
  for (const lado of ['salida', 'entrada']) {
    const d = lado === 'salida' ? 1 : -1;
    const tr = tramos.filter(([, r]) => r.length && fin(r, lado).como === 'sede' && fin(r, lado).lat == null);
    if (!tr.length) continue;
    // la calle de cada tramo junto a la salida (o la entrada), si no es dudosa
    const cand = new Map();
    for (const [nom, r] of tr) {
      const sit = []; for (let j = d === 1 ? 1 : r.length - 2; j >= 0 && j < r.length && sit.length < 2; j += d) if (r[j].lat != null) sit.push(r[j]);
      if (!sit.length) continue;
      const [a, b] = sit;
      if (b) {
        const m = metros(a, b), ta = minFranja(a), tb = minFranja(b), dt = ta != null && tb != null ? Math.max(Math.abs(tb - ta), 30) : 30;
        if (m > LEJOS_M && m / dt > LEJOS_RITMO) { console.log('   dudosa:', nom, lado, `«${a.lugar}»`, Math.round(m), 'm hasta', `«${b.lugar}»`); a.lat = a.lon = null; a.como = ''; continue; }
      }
      // (con el itinerario oficial: la carrera oficial no es una calle junto al templo. El Calvario de Huelva salía «estimado» en La
      // Placeta, el mismo punto que «C. OFICIAL», y entraba en Luca de Tena, a 290 m: la misma capilla en dos sitios. Sin candidata,
      // la salida toma la entrada, abajo; revisión de mapas del 1-dic, ronda 3)
      if (lista && a.como === 'carrera oficial') continue;
      cand.set(nom, a);
    }
    // el tramo que sale antes (o entra después); a igualdad de hora, la cruz de guía para la salida y el paso para la entrada
    const orden = [...cand.keys()].map((nom, i) => [nom, i]).sort(([na, i], [nb, j]) => {
      const ra = tramos.find(([n]) => n === na)[1], rb = tramos.find(([n]) => n === nb)[1], ha = minFranja(fin(ra, lado)), hb = minFranja(fin(rb, lado));
      if (lista) {
        const ia = enOficial(lista, cand.get(na).lugar, d === -1), ib = enOficial(lista, cand.get(nb).lugar, d === -1);
        if (ia >= 0 && ib >= 0 && ia !== ib) return d * (ia - ib);
      }
      if (ha != null && hb != null && ha !== hb) return d * (ha - hb);
      const ca = /cruz/.test(na), cb = /cruz/.test(nb);
      if (ca !== cb) return (lado === 'salida') === ca ? -1 : 1;
      return i - j;
    });
    if (!orden.length) continue; // ninguna calle fiable: la salida (o la entrada) se queda sin situar
    const p = cand.get(orden[0][0]);
    for (const [, r] of tr) { const q = fin(r, lado); q.lat = p.lat; q.lon = p.lon; q.como = 'estimado'; }
  }
  // con el itinerario oficial, un lado sin estimar toma el otro (es el mismo templo)
  if (lista) for (const lado of ['salida', 'entrada']) {
    const otro = lado === 'salida' ? 'entrada' : 'salida';
    const ref = tramos.map(([, r]) => r.length && fin(r, otro)).find((q) => q && q.como === 'estimado' && q.lat != null);
    if (!ref) continue;
    for (const [, r] of tramos) { const q = r.length && fin(r, lado); if (q && q.como === 'sede' && q.lat == null) { q.lat = ref.lat; q.lon = ref.lon; q.como = 'estimado'; } }
  }
}
// lo que no se pudo situar se estima entre el punto situado anterior y el siguiente (marcado como «estimado»)
function interpolar(res) {
  for (let i = 0; i < res.length; i++) {
    if (res[i].lat != null) continue;
    let a = i - 1; while (a >= 0 && res[a].lat == null) a--;
    let b = i + 1; while (b < res.length && res[b].lat == null) b++;
    if (a >= 0 && b < res.length) { const t = (i - a) / (b - a); res[i].lat = +(res[a].lat + (res[b].lat - res[a].lat) * t).toFixed(6); res[i].lon = +(res[a].lon + (res[b].lon - res[a].lon) * t).toFixed(6); res[i].como = 'estimado'; }
  }
  for (const p of res) { delete p._f; delete p._g; delete p._p; delete p._llega; }
  return res;
}
// sitúa todos los tramos de una hermandad (o de una salida extraordinaria): cada tramo por su cuenta y la sede estimada, en común
function situarTramos(ix, ciudad, h, src, oficial) {
  const r = Object.entries(src).map(([tramo, pts]) => [tramo, situar(ix, ciudad, h, pts, tramo)]);
  if (r.length && !r[0][1].sede) sedeEstimada(r.map(([t, x]) => [t, x.res]), oficial || null);
  return r.map(([tramo, x]) => [tramo, { ...x, res: interpolar(x.res) }]);
}

const solo = process.argv[2];
const informe = {};
for (const ciudad of Object.keys(CENTRO)) {
  if (solo && ciudad !== solo) continue;
  const osm = await overpass(ciudad);
  // los barrios que añade callejero-extra-<ciudad>.mjs: si la caché se ha vuelto a bajar y no se ha pasado, sus hermandades se
  // quedarían con todos sus puntos estimados encima de la sede, sin ningún aviso. Se comprueba con un elemento de cada recuadro.
  const faltanTestigos = (TESTIGOS[ciudad] || []).filter((t) => !osm.elements.some((e) => e.type + '/' + e.id === t));
  if (faltanTestigos.length) { console.error(`${ciudad}: a la caché le faltan los elementos de callejero-extra-${ciudad}.mjs (${faltanTestigos.join(', ')}); pásalo antes. No se escribe ${ciudad}.`); process.exitCode = 1; continue; }
  const ix = indice(osm, ciudad);
  const out = { ciudad, anio: ITI.anio, licencia_mapa: '© colaboradores de OpenStreetMap (ODbL)', hermandades: {} };
  let tot = 0, ok = 0; const fallos = {};
  for (const [slug, e] of Object.entries(ITI.hermandades)) {
    if (e.ciudad !== ciudad) continue;
    const h = H[slug]; const tramos = {};
    for (const [tramo, { res, sin }] of situarTramos(ix, ciudad, h, e.tramos, OFICIAL[ciudad] && OFICIAL[ciudad][slug] && OFICIAL[ciudad][slug].itinerario)) {
      tramos[tramo] = res; tot += res.length; ok += res.filter((p) => p.lat).length;
      for (const s of sin) fallos[s] = (fallos[s] || 0) + 1;
    }
    out.hermandades[slug] = { dia: e.dia, fuente: e.fuente, tramos };
  }
  for (const [id, e] of Object.entries(EXT)) {
    if (e.ciudad !== ciudad) continue;
    const { tramos: src, ...meta } = e; const tramos = {};
    for (const [tramo, { res, sin }] of situarTramos(ix, ciudad, H[e.hermandad], src)) {
      for (const p of res) delete p.templo;
      tramos[tramo] = res; tot += res.length; ok += res.filter((p) => p.lat).length;
      for (const s of sin) fallos[s] = (fallos[s] || 0) + 1;
      console.log(' ', id, tramo, res.map((p) => p.lugar + ':' + (p.como || '¿?')).join(' · '));
    }
    (out.extraordinarias || (out.extraordinarias = {}))[id] = { ...meta, tramos };
  }
  fs.writeFileSync(path.join(OUT, ciudad + '.json'), JSON.stringify(out));
  informe[ciudad] = { puntos: tot, situados: ok, pct: tot ? Math.round(100 * ok / tot) : 0, calles_osm: ix.calles.size, templos: ix.templos.length, no_situados: Object.entries(fallos).sort((a, b) => b[1] - a[1]).slice(0, 25) };
  console.log(ciudad, `${ok}/${tot} (${informe[ciudad].pct} %)`, '· sin situar:', Object.keys(fallos).length);
  await new Promise((s) => setTimeout(s, 3000));
}
// se mezcla con el informe que ya hay: las ciudades que no se han pasado (o que no se han escrito, por TESTIGOS) se quedan como estaban
const fInf = path.join(DIR, 'informe-geocodificacion.json');
const infPrevio = fs.existsSync(fInf) ? JSON.parse(fs.readFileSync(fInf, 'utf8')) : {};
fs.writeFileSync(fInf, JSON.stringify({ ...infPrevio, ...informe }, null, 1) + '\n');
