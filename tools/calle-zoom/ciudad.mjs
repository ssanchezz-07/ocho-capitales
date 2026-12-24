// Abre site/assets/ciudad3d/<capital>.bin (lo escribe tools/ciudad3d-web.mjs): los edificios como polígonos, en metros (x al este, y al sur)
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
export const RAIZ = new URL('../../', import.meta.url).pathname;
export const lee = (f) => JSON.parse(fs.readFileSync(RAIZ + f, 'utf8'));
export function edificios(cap) {
  const b = gunzipSync(fs.readFileSync(`${RAIZ}site/assets/ciudad3d/${cap}.bin`)), n = b.readUInt32LE(0), J = JSON.parse(b.subarray(4, 4 + n)), K = {}; let o = 4 + n;
  for (const [k, largo] of J.cols) {
    let i = o, v = 0; o += largo;
    const c = K[k] = { n() { let r = 0, m = 1, x; do { x = b[i++]; r += (x & 127) * m; m *= 128; } while (x > 127); return r; }, z() { const r = c.n(); return r % 2 ? -(r + 1) / 2 : r / 2; }, d() { return (v += c.z()); } };
  }
  const L = [];
  for (const q of J.te) for (let a = 0, u = null; a < q[5]; a++) {
    const c = K.n.n(), hueco = c % 2, m = (c - hueco) / 2; let X = K.x0.d(), Y = K.y0.d(); const r = [[X * J.esc, Y * J.esc]];
    if (!hueco) L.push(u = { h: K.h.n() / 10, k: K.k.n(), anillos: [] });
    for (let j = 1; j < m; j++) r.push([(X += K.x.z()) * J.esc, (Y += K.y.z()) * J.esc]);
    u.anillos.push(r);
  }
  return L;
}
export function plano(cap) { const P = lee(`site/data/planos/${cap}.json`); return { ...P, xy: (la, lo) => [(lo - P.origen[1]) * P.kx, (P.origen[0] - la) * P.ky], ll: (x, y) => [P.origen[0] - y / P.ky, P.origen[1] + x / P.kx] }; }
