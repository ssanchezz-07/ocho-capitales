// Calles por las que pasan de verdad las cofradías y que se ven bien de cerca: rectas, de 5 a 10 m, con casas a los dos lados.
//   node tools/calle-zoom/busca.mjs [capital…]
import { edificios, plano, lee } from './ciudad.mjs';
const TODAS = ['almeria', 'cadiz', 'cordoba', 'granada', 'huelva', 'jaen', 'malaga', 'sevilla'], pide = process.argv.slice(2);
for (const cap of pide.length ? pide : TODAS) {
  const P = plano(cap), E = edificios(cap), R = lee(`site/data/recorridos/${cap}.json`), G = new Map(), cl = (x, y) => Math.floor(x / 25) + ',' + Math.floor(y / 25);
  E.forEach((e) => e.anillos[0].forEach((p, i, r) => { const q = r[(i + 1) % r.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d / 20) || 1, v = new Set(); for (let j = 0; j <= n; j++) v.add(cl(p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n)); for (const c of v) (G.get(c) || G.set(c, []).get(c)).push([p, q, e.h]); }));
  const rayo = (x, y, dx, dy) => { let m = 30, h = 0; const v = new Set(); for (let t = 0; t <= 30; t += 10) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) v.add((Math.floor((x + dx * t) / 25) + a) + ',' + (Math.floor((y + dy * t) / 25) + b)); for (const c of v) for (const [p, q, hh] of G.get(c) || []) { const ex = q[0] - p[0], ey = q[1] - p[1], D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) continue; const t = ((p[0] - x) * ey - (p[1] - y) * ex) / D, s = ((p[0] - x) * dy - (p[1] - y) * dx) / D; if (t > 0 && t < m && s >= 0 && s <= 1) { m = t; h = hh; } } return [m, h]; };
  const C = [];
  for (const [id, H] of Object.entries(R.hermandades)) for (const t of Object.values(H.tramos)) {
    const p = []; t.forEach((z) => { if (z.lat != null) p.push(P.xy(z.lat, z.lon)); (z.via || []).forEach((v) => p.push(P.xy(v[0], v[1]))); });
    const S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const en = (s) => { let i = 1; while (i < p.length - 1 && S[i] < s) i++; const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; };
    for (let s = 0; s + 190 < S[S.length - 1]; s += 15) {
      const a = en(s), b = en(s + 190), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 184) continue;
      const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L; let bien = 0, W = [], al = 0, n = 0;
      for (let u = 4; u < 190; u += 6) { const q = [a[0] + dx * u, a[1] + dy * u], i = rayo(q[0], q[1], -dy, dx), j = rayo(q[0], q[1], dy, -dx), w = i[0] + j[0]; n++; if (i[0] < 14 && j[0] < 14 && w > 4.5 && w < 14) { bien++; W.push(w); al += Math.min(i[1], j[1]); } }
      if (bien / n > .8) { const m = W.reduce((x, y) => x + y, 0) / W.length, d = Math.sqrt(W.reduce((x, y) => x + (y - m) ** 2, 0) / W.length); C.push({ p: bien / n - d * .06 - Math.abs(m - 7.5) * .05 + Math.min(12, al / W.length) * .02, a: a.map(Math.round), b: b.map(Math.round), ancho: +m.toFixed(1), var: +d.toFixed(1), alto: +(al / W.length).toFixed(1), id }); }
    }
  }
  C.sort((x, y) => y.p - x.p); const V = []; for (const c of C) if (V.length < 6 && !V.some((v) => Math.hypot((v.a[0] + v.b[0] - c.a[0] - c.b[0]) / 2, (v.a[1] + v.b[1] - c.a[1] - c.b[1]) / 2) < 120)) V.push(c);
  console.log(cap, E.length, C.length); V.forEach((v) => { const g = P.ll((v.a[0] + v.b[0]) / 2, (v.a[1] + v.b[1]) / 2); console.log('  ', v.p.toFixed(2), v.a.join(), v.b.join(), 'ancho', v.ancho, '±' + v.var, 'alto', v.alto, g.map((x) => x.toFixed(5)).join(), v.id); });
}
