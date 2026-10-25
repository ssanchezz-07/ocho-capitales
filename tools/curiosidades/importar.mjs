// Integra un lote de curiosidades investigadas (array JSON con evidencia y nota) en tools/sources/curiosidades/<capital>.json.
// La cita de prueba y las notas internas van a _evidencias.json (local, en .gitignore): solo sirven para revisar.
// Uso: node tools/curiosidades/importar.mjs <lote.json> [<lote2.json>…]   (reemplaza las entradas con el mismo id)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = path.join(RAIZ, 'tools', 'sources', 'curiosidades');
const D = JSON.parse(fs.readFileSync(path.join(RAIZ, 'portal-cofrade', 'data', 'portal.json'), 'utf8'));
const HERM = Object.fromEntries(D.hermandades.map((h) => [h.slug, h]));
const CAMPOS = ['id', 'hermandad', 'tipo', 'titulo', 'texto', 'resumen', 'fecha', 'simbolos', 'destacada', 'fuentes', 'pendiente'];
fs.mkdirSync(DIR, { recursive: true });
const fEv = path.join(DIR, '_evidencias.json');
const EVID = fs.existsSync(fEv) ? JSON.parse(fs.readFileSync(fEv, 'utf8')) : {};
const porCapital = {};
const cap = (c) => (porCapital[c] ||= fs.existsSync(path.join(DIR, c + '.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, c + '.json'), 'utf8')) : []);
let n = 0;
for (const f of process.argv.slice(2)) {
  for (const e of JSON.parse(fs.readFileSync(f, 'utf8'))) {
    const h = HERM[e.hermandad]; if (!h) { console.warn(`${e.id}: hermandad desconocida ${e.hermandad}`); continue; }
    const limpio = Object.fromEntries(CAMPOS.filter((k) => e[k] !== undefined && e[k] !== '' && !(Array.isArray(e[k]) && !e[k].length)).map((k) => [k, k === 'fuentes' ? e[k].map(({ url, medio, nivel }) => ({ url, medio, nivel })) : e[k]]));
    if (!limpio.destacada) delete limpio.destacada;
    const L = cap(h.ciudad); const i = L.findIndex((x) => x.id === e.id);
    if (i >= 0) L[i] = limpio; else L.push(limpio);
    EVID[e.id] = { evidencia: e.evidencia || '', nota: e.nota || '' }; n++;
  }
}
for (const [c, L] of Object.entries(porCapital)) fs.writeFileSync(path.join(DIR, c + '.json'), JSON.stringify(L, null, 1) + '\n');
fs.writeFileSync(fEv, JSON.stringify(EVID, null, 1) + '\n');
console.log(`${n} curiosidades integradas en ${Object.keys(porCapital).join(', ')}.`);
