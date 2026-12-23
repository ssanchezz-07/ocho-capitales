// Las calles en las que acaba el vuelo de la portada (site/assets/vuelo.js): una de verdad por capital, por la que pasa una cofradía. Edificios y
// calles de OpenStreetMap (ODbL), de lo que ya tiene la web (ciudad3d/*.bin, planos y recorridos).
//   node tools/calle-zoom/hornea.mjs [capital…]   → site/assets/vuelo/<capital>.bin (comprimido con gzip)
// a → b: el tramo recto elegido con busca.mjs, en metros del plano; la cámara va de a hacia b. id: la hermandad cuyo recorrido se ve desde arriba.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { edificios, plano, lee, RAIZ } from './ciudad.mjs';
import vm from 'node:vm';
const CALLES = {
  almeria: { a: [-245, 12], b: [-135, -143], id: 'la-estrella-almeria' }, cadiz: { a: [-531, -891], b: [-652, -1037], id: 'el-caminito-cadiz' },
  cordoba: { a: [-2790, 1940], b: [-2801, 1751], id: 'los-dolores-cordoba' }, granada: { a: [439, -908], b: [362, -1081], id: 'los-salesianos-granada' },
  huelva: { a: [-692, 1403], b: [-872, 1344], id: 'la-sagrada-cena-huelva' }, jaen: { a: [870, 802], b: [1030, 699], id: 'la-vera-cruz-los-civiles-jaen' },
  malaga: { a: [291, 381], b: [471, 321], id: 'misericordia-malaga' }, sevilla: { a: [-209, -77], b: [-345, -210], id: 'san-buenaventura-sevilla' },
};
const caja = { self: {} }; vm.runInNewContext(fs.readFileSync(RAIZ + 'site/assets/ciudad3d-motor.js', 'utf8'), caja); const { Earcut } = caja.self.OCCiudad;
// por columnas y en diferencias: comprimido ocupa la mitad
const columnas = (x, w) => { const s = [], n = x.length / w; for (let k = 0; k < w; k++) for (let i = 0, a = 0; i < n; i++) { const v = x[i * w + k]; s.push((v - a) & 65535); a = v; } return s; };
const ANTES = 125, LEJOS = 300, pide = process.argv.slice(2); fs.mkdirSync(RAIZ + 'site/assets/vuelo', { recursive: true });
for (const cap of pide.length ? pide : Object.keys(CALLES)) {
  const { a, b, id } = CALLES[cap], P = plano(cap), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], O = [a[0] + d[0] * ANTES, a[1] + d[1] * ANTES];
  // el eje: u, a lo largo de la calle (0 en el último nazareno, positivo hacia el fondo); v, hacia la derecha. En decímetros
  const uv = (x, y) => [(x - O[0]) * d[0] + (y - O[1]) * d[1], -(x - O[0]) * d[1] + (y - O[1]) * d[0]], dm = (n) => Math.max(-32000, Math.min(32000, Math.round(n * 10)));
  const T = lee(`site/data/recorridos/${cap}.json`).hermandades[id].tramos, ruta = [];
  (Object.values(T).sort((x, y) => y.length - x.length)[0]).forEach((z) => { if (z.lat != null) ruta.push(uv(...P.xy(z.lat, z.lon))); (z.via || []).forEach((v) => ruta.push(uv(...P.xy(v[0], v[1])))); });
  // el centro de la calle, según las fachadas de verdad: el eje se corrige con la media
  const E = edificios(cap).map((e) => ({ ...e, an: e.anillos.map((r) => r.map((p) => uv(...p))) })), cerca = E.filter((e) => e.an[0].some(([u, v]) => u > -LEJOS && u < LEJOS * .75 && Math.abs(v) < LEJOS * .8));
  const muros = []; cerca.forEach((e) => e.an.forEach((r) => r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > .25) muros.push([p[0], p[1], q[0], q[1], e]); })));
  const lado = (u, s) => { let m = 9; for (const [x, y, x2, y2] of muros) { if ((x - u) * (x2 - u) > 0 || x === x2) continue; const v = y + (y2 - y) * (u - x) / (x2 - x); if (v * s > .8 && Math.abs(v) < m) m = Math.abs(v); } return m; };
  const bordes = []; for (let u = -ANTES; u <= 66; u += 3) bordes.push([lado(u, -1), lado(u, 1)]);
  const med = (k) => { const x = bordes.slice(28, 58).map((z) => z[k]).sort((p, q) => p - q); return x[x.length >> 1]; }, cen = (med(1) - med(0)) / 2;
  const mv = (p) => [p[0], p[1] - cen]; ruta.forEach((p) => { p[1] -= cen; }); bordes.forEach((z) => { z[0] = Math.max(1.6, z[0] + cen); z[1] = Math.max(1.6, z[1] - cen); });
  const M = [], TV = [], TI = []; let n = 0;
  cerca.forEach((e) => { const az = Math.floor(n++ * .61803 % 1 * 255), pl = [], hu = [], h = dm(Math.max(2.8, e.h)), base = TV.length / 4; e.an.forEach((r, k) => { if (k) hu.push(pl.length / 2); r.forEach((p, i) => { const q = r[(i + 1) % r.length], [x, y] = mv(p), [x2, y2] = mv(q); pl.push(x, y); TV.push(dm(x), dm(y), h, az); if (Math.hypot(x2 - x, y2 - y) > .25) M.push(dm(x), dm(y), dm(x2), dm(y2), h, az); }); }); for (const i of Earcut.triangulate(pl, hu, 2)) TI.push(base + i); });
  if (TV.length / 4 > 65535) throw new Error('demasiados vértices');
  // todas las calles, para las luces de la ciudad vista de lejos: puntos cada 34 m, cada vez menos hacia las afueras (en unidades de 20 cm)
  // y junto al límite del plano se van perdiendo, para que la ciudad no acabe en una línea recta
  const PT = [], visto = new Set(), B = [1e9, 1e9, -1e9, -1e9]; [...P.principales, ...P.calles].forEach((t) => { for (let i = 0; i < t.length; i += 2) { B[0] = Math.min(B[0], t[i]); B[1] = Math.min(B[1], t[i + 1]); B[2] = Math.max(B[2], t[i]); B[3] = Math.max(B[3], t[i + 1]); } });
  [...P.principales, ...P.calles].forEach((t) => { let r = 8; for (let i = 2; i < t.length; i += 2) { const x0 = t[i - 2], y0 = t[i - 1], x = t[i], y = t[i + 1], l = Math.hypot(x - x0, y - y0); for (; r < l; r += 34) { const [u, v] = mv(uv(x0 + (x - x0) * r / l, y0 + (y - y0) * r / l)), X = x0 + (x - x0) * r / l, Y = y0 + (y - y0) * r / l, on = 260 * Math.sin(X / 310) * Math.sin(Y / 270), orilla = Math.min(1, ...[X - B[0], Y - B[1], B[2] - X, B[3] - Y].map((z, i) => (z + on) / Math.max(300, Math.min(1300, .6 * [O[0] - B[0], O[1] - B[1], B[2] - O[0], B[3] - O[1]][i])))), k = Math.round(u / 30) + ',' + Math.round(v / 30); if (!visto.has(k)) { visto.add(k); const r = Math.hypot(u, v), az = Math.abs(Math.sin(u * 12.99 + v * 78.23) * 43758.55) % 1; if (r < 6400 && az < Math.min(1, (1500 / r) ** 1.5) * (1 - (1 - Math.max(0, orilla) ** 1.6) * Math.max(0, Math.min(1, (r - 1000) / 900)))) PT.push([dm(u / 2), dm(v / 2)]); } } r -= l; } });
  PT.sort((p, q) => (Math.floor(p[0] / 1500) - Math.floor(q[0] / 1500)) || p[1] - q[1]);
  const rt = []; ruta.forEach((p) => { const q = [dm(p[0]), dm(p[1])]; if (!rt.length || Math.hypot(q[0] - rt[rt.length - 2], q[1] - rt[rt.length - 1]) > 40) rt.push(...q); });
  const [la, lo] = P.ll(O[0] - d[1] * cen * 1, O[1] + d[0] * cen * 1), par = [['muros', M, 6], ['techos', TV, 4], ['caras', TI, 3], ['luces', PT.flat(), 2], ['ruta', rt, 2], ['bordes', bordes.flat().map(dm), 2]];
  const cab = Buffer.from(JSON.stringify({ v: 1, la: +la.toFixed(6), lo: +lo.toFixed(6), rumbo: +Math.atan2(d[0], -d[1]).toFixed(5), antes: ANTES, sec: par.map(([k, x, w]) => [k, x.length, w]) })), rel = Buffer.alloc((4 - (4 + cab.length) % 4) % 4, 32), z = Buffer.alloc(4); z.writeUInt32LE(cab.length + rel.length);
  const F = gzipSync(Buffer.concat([z, cab, rel, ...par.map(([k, x, w]) => Buffer.from(Uint16Array.from(columnas(x, w)).buffer))]), { level: 9 });
  fs.writeFileSync(`${RAIZ}site/assets/vuelo/${cap}.bin`, F); console.log(cap, 'KB', (F.length / 1024).toFixed(0), 'casas', cerca.length, 'muros', M.length / 6, 'luces', PT.length, 'ancho', med(0).toFixed(1), med(1).toFixed(1), 'centro', cen.toFixed(2), 'rumbo', Math.round(Math.atan2(d[0], -d[1]) * 57.3));
}
