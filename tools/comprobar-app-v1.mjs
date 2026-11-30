// Ocho Capitales: el paquete de datos de la app (/app/v1/, paqueteApp en site/build.mjs) está entero y cuadra con su manifiesto.
// La publicación se para si:
//   - en la raíz del dominio (base «/») falta app/v1/manifest.json, o no se puede leer, o su «esquema» no es 1;
//   - un archivo del manifiesto no existe, o su tamaño («bytes») o su sha256 no coinciden, o JSON.parse falla con él;
//   - la «version» no es la que sale de las huellas (12 primeros hex del sha256 de las líneas «nombre:sha256», por nombre, con «\n»);
//   - hay en app/v1/ un archivo que el manifiesto no lista;
//   - falta alguno de los archivos del plan mínimo (avisos, temporada, capitales, hermandades, agenda, y recorridos/ y sedes/ de las 8)
//     o de la segunda entrega (bandas, imagineros, marchas, marchas-fuentes, buscar y buscar-marchas);
//   - «perezoso: true» no está justo en marchas, marchas-fuentes y buscar-marchas (la app solo baja esos cuando los necesita);
//   - en marchas.json o marchas-fuentes.json se cita o se enlaza una partitura (Pablo, 13-nov: la partitura no se enseña ni se cita):
//     una fuente o un texto que diga «partitura», la Biblioteca Nacional (sus fichas de marchas son de partituras) o un enlace a datos.bne.es;
//   - en marchas.json, un «vt» que no sea una posición de «grabaciones», o que vaya en una marcha sin vídeo;
//   - buscar.json lleva noticias (la app las tiene en su pestaña) o una fila con un número de campos distinto al de «campos».
// Con otra base (la copia de GitHub Pages) el paquete no se escribe: si no está, no pasa nada.
// Uso: node tools/comprobar-app-v1.mjs <carpeta de la web> <base, «/» o «/ocho-capitales/»>
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const DIST = process.argv[2] || 'site/dist';
const BASE = process.argv[3] || '/';
const DIR = path.join(DIST, 'app', 'v1');
const MAN = path.join(DIR, 'manifest.json');
const CAPITALES = ['sevilla', 'malaga', 'granada', 'cordoba', 'cadiz', 'huelva', 'almeria', 'jaen'];
const MINIMO = ['avisos.json', 'temporada.json', 'capitales.json', 'hermandades.json', 'agenda.json', ...CAPITALES.flatMap((c) => [`recorridos/${c}.json`, `sedes/${c}.json`])];
const SEGUNDA = ['bandas.json', 'imagineros.json', 'marchas.json', 'marchas-fuentes.json', 'buscar.json', 'buscar-marchas.json'];
const PEREZOSOS = new Set(['marchas.json', 'marchas-fuentes.json', 'buscar-marchas.json']);
let errores = 0;
const mal = (m) => { if (errores < 40) console.log('ERROR', m); errores++; };

if (!fs.existsSync(MAN)) {
  if (BASE === '/') { console.log('ERROR falta app/v1/manifest.json (el paquete de la app)'); process.exit(1); }
  console.log(`Paquete de la app: no se escribe con la base ${BASE}`); process.exit(0);
}
let m = null;
try { m = JSON.parse(fs.readFileSync(MAN, 'utf8')); } catch (e) { console.log('ERROR app/v1/manifest.json no es JSON: ' + e.message); process.exit(1); }
if (!m || m.esquema !== 1) mal('el manifiesto no tiene «esquema»: 1');
if (!/^https:\/\//.test((m && m.base) || '')) mal('el manifiesto no tiene «base» con https');
const archivos = (m && m.archivos) || {};
const leidos = {};
let total = 0;
for (const [nombre, a] of Object.entries(archivos)) {
  const f = path.join(DIR, nombre);
  if (!fs.existsSync(f)) { mal(`${nombre}: está en el manifiesto y no existe`); continue; }
  const buf = fs.readFileSync(f);
  total += buf.length;
  if (buf.length !== a.bytes) mal(`${nombre}: pesa ${buf.length} bytes y el manifiesto dice ${a.bytes}`);
  if (createHash('sha256').update(buf).digest('hex') !== a.sha256) mal(`${nombre}: su sha256 no es el del manifiesto`);
  try { leidos[nombre] = JSON.parse(buf.toString('utf8')); } catch (e) { mal(`${nombre}: JSON.parse falla (${e.message})`); }
  if (!!a.perezoso !== PEREZOSOS.has(nombre)) mal(`${nombre}: ${PEREZOSOS.has(nombre) ? 'tiene que llevar «perezoso: true»' : 'no puede ser perezoso (la app lo necesita siempre)'}`);
}
const version = createHash('sha256').update(Object.keys(archivos).sort().map((k) => k + ':' + archivos[k].sha256).join('\n')).digest('hex').slice(0, 12);
if (m && m.version !== version) mal(`la versión del manifiesto (${m.version}) no es la de sus huellas (${version})`);
for (const n of [...MINIMO, ...SEGUNDA]) if (!archivos[n]) mal(`falta ${n} en el manifiesto`);
const anda = (d, pre = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? anda(path.join(d, e.name), pre + e.name + '/') : [pre + e.name]));
for (const f of anda(DIR)) if (f !== 'manifest.json' && !archivos[f]) mal(`app/v1/${f} no está en el manifiesto`);

// Sin partituras en las marchas: ni como fuente ni enlazadas (en cualquier texto, clave o enlace de los dos archivos)
const PARTITURA = [/partitur/i, /biblioteca nacional/i, /\bbne\.es\b/i];
const recorre = (x, ruta, fn) => {
  if (typeof x === 'string') return fn(x, ruta);
  if (Array.isArray(x)) return x.forEach((v, i) => recorre(v, ruta + '[' + i + ']', fn));
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { fn(k, ruta + ' (clave)'); recorre(v, ruta + '.' + k, fn); }
};
for (const n of ['marchas.json', 'marchas-fuentes.json']) {
  if (!leidos[n]) continue;
  let malas = 0;
  recorre(leidos[n], n, (s, ruta) => { const r = PARTITURA.find((re) => re.test(s)); if (r) { malas++; if (malas <= 5) mal(`${ruta}: cita o enlaza una partitura («${s.slice(0, 80)}»)`); } });
  if (malas > 5) mal(`${n}: ${malas} citas o enlaces de partituras en total`);
}
// marchas.json: «vt» (el texto de la grabación) es una posición de «grabaciones», y va justo en las marchas con vídeo
if (leidos['marchas.json']) {
  const { grabaciones: G, marchas: L } = leidos['marchas.json'];
  if (!Array.isArray(G) || !Array.isArray(L)) mal('marchas.json: tiene que ser { grabaciones: [...], marchas: [...] }');
  else { const rotas = L.filter((x) => (x.v ? !(Number.isInteger(x.vt) && x.vt >= 0 && x.vt < G.length) : x.vt !== undefined)).length; if (rotas) mal(`marchas.json: ${rotas} marchas con «vt» fuera de «grabaciones» o sin vídeo`); }
}
// Los índices de Buscar: filas con tantos campos como «campos», y buscar.json sin noticias
for (const n of ['buscar.json', 'buscar-marchas.json']) {
  const b = leidos[n]; if (!b) continue;
  if (!Array.isArray(b.campos) || typeof b.filas !== 'string') { mal(`${n}: tiene que ser { campos: [...], filas: "…" }`); continue; }
  const filas = b.filas ? b.filas.split('\n') : [];
  const rotas = filas.filter((f) => f.split('\t').length !== b.campos.length).length;
  if (rotas) mal(`${n}: ${rotas} filas no tienen ${b.campos.length} campos`);
  if (!filas.length) mal(`${n}: no tiene filas`);
  if (n === 'buscar.json') { const t = b.campos.indexOf('t'), nn = filas.filter((f) => f.split('\t')[t] === 'n').length; if (t < 0) mal('buscar.json: falta el campo «t»'); else if (nn) mal(`buscar.json: lleva ${nn} noticias (no van en el paquete)`); }
}
if (errores) { console.log(`Paquete de la app: ${errores} errores`); process.exit(1); }
console.log(`Paquete de la app: ${Object.keys(archivos).length} archivos y el manifiesto, ${(total / 1024).toFixed(1)} KB, versión ${version}: todo cuadra`);
