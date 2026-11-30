// Ocho Capitales: el paquete de datos de la app (/app/v1/, paqueteApp en site/build.mjs) está entero y cuadra con su manifiesto.
// La publicación se para si:
//   - en la raíz del dominio (base «/») falta app/v1/manifest.json, o no se puede leer, o su «esquema» no es 1;
//   - un archivo del manifiesto no existe, o su tamaño («bytes») o su sha256 no coinciden, o JSON.parse falla con él;
//   - la «version» no es la que sale de las huellas (12 primeros hex del sha256 de las líneas «nombre:sha256», por nombre, con «\n»);
//   - hay en app/v1/ un archivo que el manifiesto no lista;
//   - falta alguno de los archivos del plan mínimo (avisos, temporada, capitales, hermandades, agenda, y recorridos/ y sedes/ de las 8).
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
let total = 0;
for (const [nombre, a] of Object.entries(archivos)) {
  const f = path.join(DIR, nombre);
  if (!fs.existsSync(f)) { mal(`${nombre}: está en el manifiesto y no existe`); continue; }
  const buf = fs.readFileSync(f);
  total += buf.length;
  if (buf.length !== a.bytes) mal(`${nombre}: pesa ${buf.length} bytes y el manifiesto dice ${a.bytes}`);
  if (createHash('sha256').update(buf).digest('hex') !== a.sha256) mal(`${nombre}: su sha256 no es el del manifiesto`);
  try { JSON.parse(buf.toString('utf8')); } catch (e) { mal(`${nombre}: JSON.parse falla (${e.message})`); }
}
const version = createHash('sha256').update(Object.keys(archivos).sort().map((k) => k + ':' + archivos[k].sha256).join('\n')).digest('hex').slice(0, 12);
if (m && m.version !== version) mal(`la versión del manifiesto (${m.version}) no es la de sus huellas (${version})`);
for (const n of MINIMO) if (!archivos[n]) mal(`falta ${n} en el manifiesto`);
const anda = (d, pre = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? anda(path.join(d, e.name), pre + e.name + '/') : [pre + e.name]));
for (const f of anda(DIR)) if (f !== 'manifest.json' && !archivos[f]) mal(`app/v1/${f} no está en el manifiesto`);
if (errores) { console.log(`Paquete de la app: ${errores} errores`); process.exit(1); }
console.log(`Paquete de la app: ${Object.keys(archivos).length} archivos y el manifiesto, ${(total / 1024).toFixed(1)} KB, versión ${version}: todo cuadra`);
