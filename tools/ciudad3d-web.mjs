// La ciudad en 3D de la app, encogida para la web (la abre assets/ciudad3d.js en /quedamos/).
//   node tools/ciudad3d-web.mjs <carpeta de la app>/assets/datos [capital…]
// Lee ciudad3d/<capital>.bin (formato v 2, lo hace scripts/ciudad3d/hornear.mjs de la app con OpenStreetMap, ODbL) y calles/<capital>.json,
// y escribe site/assets/ciudad3d/<capital>.bin y <capital>-calles.json. Pesa entre 4 y 5 veces menos porque solo guarda el contorno de cada
// edificio (los muros y los tejados salen de él) en diferencias y por columnas; se comprime con gzip y se abre en el navegador sin librerías.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const [, , DATOS, ...PIDE] = process.argv, SALE = new URL('../site/assets/ciudad3d/', import.meta.url).pathname;
if (!DATOS) throw new Error('Falta la carpeta assets/datos de la app');
const TODAS = ['almeria', 'cadiz', 'cordoba', 'granada', 'huelva', 'jaen', 'malaga', 'sevilla'];

class Columna {
  constructor() { this.b = []; this.a = 0; }
  n(v) { if (v < 0 || !Number.isInteger(v)) throw new Error('número ' + v); while (v > 127) { this.b.push((v & 127) | 128); v = Math.floor(v / 128); } this.b.push(v); } // entero sin signo
  z(v) { this.n(v < 0 ? -2 * v - 1 : 2 * v); } // con signo
  d(v) { this.z(v - this.a); this.a = v; } // diferencia con el anterior
}
function encoge(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x3143434f) throw new Error('no es un archivo de ciudad');
  const jl = dv.getUint32(4, true), J = JSON.parse(buf.subarray(8, 8 + jl));
  if (J.v !== 2 || J.i32) throw new Error('formato que no se conoce');
  const sec = (k, T) => { const [o, n] = J.sec[k], u = new Uint8Array(n); u.set(buf.subarray(8 + jl + o, 8 + jl + o + n)); return new T(u.buffer); };
  const M = sec('muros', Int16Array), MB = new Uint8Array(M.buffer), V = sec('tejV', Int16Array), VB = new Uint8Array(V.buffer), A = sec('arb', Int16Array), SV = sec('sueV', Int16Array), SI = sec('sueI', Uint16Array), F = sec('far', Int16Array);
  const C = {}, col = (k) => C[k] || (C[k] = new Columna()), te = [];
  let edificios = 0;
  for (const [x0, y0, x1, y1, h, mo, mn, ml, vo, , , ao, an] of J.te) {
    const nv = mn ? (() => { let m = 0; for (let i = vo; i < V.length / 4; i++, m++) if (m === vertices(J, vo)) break; return m; })() : 0;
    // el primer muro de cada contorno lleva la distancia 0: ahí empieza
    const cero = new Set(); for (let i = mo; i < mo + mn; i++) if (!M[i * 8 + 5]) cero.add([M[i * 8], M[i * 8 + 1], M[i * 8 + 4], MB[i * 16 + 12], MB[i * 16 + 13]].join());
    const clave = (i) => [V[i * 4], V[i * 4 + 1], V[i * 4 + 2], VB[i * 8 + 6], VB[i * 8 + 7]].join(), anillos = [];
    for (let i = vo; i < vo + nv; i++) { if (cero.has(clave(i)) || i === vo) anillos.push([]); anillos.at(-1).push(i); }
    let ne = 0, antes = '';
    for (const r of anillos) {
      let ar = 0; r.forEach((i, j) => { const q = r[(j + 1) % r.length]; ar += V[i * 4] * V[q * 4 + 1] - V[i * 4 + 1] * V[q * 4]; });
      const suyo = clave(r[0]).split(',').slice(2).join(), hueco = suyo === antes && ar < 0; antes = suyo;
      col('n').n(r.length * 2 + (hueco ? 1 : 0));
      if (!hueco) { ne++; col('h').n(V[r[0] * 4 + 2]); col('k').n(VB[r[0] * 8 + 7]); }
      r.forEach((i, j) => { const X = col('x'), Y = col('y'), p = j ? r[j - 1] : -1; if (j) { X.z(V[i * 4] - V[p * 4]); Y.z(V[i * 4 + 1] - V[p * 4 + 1]); } else { col('x0').d(V[i * 4]); col('y0').d(V[i * 4 + 1]); } });
    }
    edificios += ne; te.push([x0, y0, x1, y1, h, anillos.length, ml, an]);
    for (let i = ao; i < ao + an; i++) { col('ax').d(A[i * 4]); col('ay').d(A[i * 4 + 1]); col('ar').n(A[i * 4 + 2]); }
  }
  for (let i = 0; i < SV.length; i += 4) { col('sx').d(SV[i]); col('sy').d(SV[i + 1]); col('sz').d(SV[i + 2]); col('sk').d(SV[i + 3]); }
  for (let i = 0; i < J.sec.sueI[2]; i++) col('si').d(SI[i]);
  for (let i = 0; i < J.sec.far[2] * 2; i += 2) { col('fx').d(F[i]); col('fy').d(F[i + 1]); }
  const cols = Object.entries(C).map(([k, c]) => [k, c.b.length]), cab = Buffer.from(JSON.stringify({ v: 1, esc: J.esc, sue: J.sec.sueV[2], sui: J.sec.sueI[2], far: J.sec.far[2], cols, te })), l = Buffer.alloc(4);
  l.writeUInt32LE(cab.length);
  return { datos: gzipSync(Buffer.concat([l, cab, ...Object.values(C).map((c) => Buffer.from(c.b))]), { level: 9 }), edificios, teselas: te.length };
}
// cuántos vértices lleva la tesela que empieza en «vo»: hasta donde empieza la siguiente
const vertices = (J, vo) => { let m = J.sec.tejV[2]; for (const t of J.te) if (t[8] > vo && t[8] < m) m = t[8]; return m - vo; };

fs.mkdirSync(SALE, { recursive: true });
for (const c of PIDE.length ? PIDE : TODAS) {
  const r = encoge(fs.readFileSync(path.join(DATOS, 'ciudad3d', c + '.bin'))), K = JSON.parse(fs.readFileSync(path.join(DATOS, 'calles', c + '.json')));
  fs.writeFileSync(SALE + c + '.bin', r.datos);
  // las muestras del nombre de cada calle, en diferencias: [x, y, nombre, dx, dy, dnombre…]
  const d = []; let a = [0, 0, 0]; for (let i = 0; i < K.c.length; i += 3) { const q = K.c.slice(i, i + 3); d.push(...q.map((v, j) => v - a[j])); a = q; }
  const calles = JSON.stringify({ n: K.n, c: d }); fs.writeFileSync(SALE + c + '-calles.json', calles);
  console.log(c, r.teselas, 'teselas', r.edificios, 'edificios', (r.datos.length / 1024).toFixed(0) + ' KB', 'calles', (gzipSync(calles).length / 1024).toFixed(0) + ' KB');
}
