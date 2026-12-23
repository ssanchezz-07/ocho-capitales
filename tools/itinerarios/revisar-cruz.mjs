#!/usr/bin/env node
// Ocho Capitales · el paso nunca puede ir por delante de su propia cruz de guía.
// Con las horas de site/data/recorridos/<capital>.json se sitúa cada parte del cortejo cada cinco minutos, repartiendo el camino
// entre dos horas conocidas, como hace «En la calle». Si una parte está en un sitio por el que la que lleva delante aún no ha
// pasado y le saca más de MARGEN metros, es un error: alguna hora está mal. La hora mala se comprueba con la fuente y, si la fuente
// la trae así, se quita (`fila` vacía): nunca se inventa otra.
// También es un error que la hora de un punto sea anterior a la del punto de antes, que entre dos horas haya que ir a más de RITMO
// metros por minuto, que dos sitios separados tengan la misma hora o que falte la hora de salida o la de entrada.
// Con --web se mira además lo que sale publicado (data/calle, lo mismo que lleva /app/v1/recorridos): las horas de los puntos que no la traen se reparten al
// compilar la web, y si se reparten mal el paso adelanta a su cruz aunque los datos estén bien.
// Uso: node tools/itinerarios/revisar-cruz.mjs [--todo] [--web site/dist]     (--todo lista también lo que queda por debajo del margen)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'site', 'data', 'recorridos');
export const MARGEN = 60; // metros: menos que eso cabe en el ancho de una plaza y en el redondeo de la rejilla a medias horas
// cortejos que se separan de verdad: hasta esa hora cada paso va por su calle y no se comparan
const SEPARADOS = {
  'el-encuentro-jesus-nazareno-almeria': '21:00', // la Virgen llega por Reina Regente y el Nazareno por Rafael Alberti al Encuentro de las 20:45 (guía del Ayuntamiento, 2026)
};
const RITMO = 60; // metros por minuto: más deprisa que eso no anda ninguna cofradía
const CERCA = 25, IGUAL = 3, PASO_MIN = 5;
const min = (t) => { if (typeof t === 'number') return t; const m = /^(\d{1,2})[:.](\d\d)$/.exec(t || ''); return m ? (+m[1] * 60 + +m[2]) : null; };
const hhmm = (m) => { const x = (Math.round(m) + 2880) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
const dist = (a, b) => { const k = Math.cos(a[0] * Math.PI / 180) * 111320; return Math.hypot((a[0] - b[0]) * 110540, (a[1] - b[1]) * k); };

// línea con distancia acumulada y las horas conocidas a lo largo de ella
function linea(p, base = null) {
  const l = [], s = [], h = [], atras = [], prisa = []; let d = 0, u = base;
  const mete = (q) => { if (l.length) d += dist(l[l.length - 1], q); l.push(q); s.push(d); };
  for (const x of p) {
    mete([x.lat, x.lon]);
    let t = min(x.hora) ?? min(x.fila);
    if (t !== null) {
      if (u !== null) t += Math.round((u - t) / 1440) * 1440; // pasada la medianoche se sigue contando
      const a = h[h.length - 1];
      if (a && t >= a.t && (t === a.t ? d - a.d > MARGEN : d - a.d > 150 && (d - a.d) / (t - a.t) > RITMO)) prisa.push(`${a.lugar} (${hhmm(a.t)}) y ${x.lugar} (${hhmm(t)}): ${Math.round(d - a.d)} m`);
      if (h.length && t < u) atras.push(x.lugar); else { if (!h.length || t > u) h.push({ t, d, lugar: x.lugar }); u = t; }
    }
    for (const v of x.via || []) mete(v);
  }
  return { l, s, h, atras, prisa, largo: d };
}
const enHora = (L, t) => {
  const { h } = L; if (t <= h[0].t) return h[0].d; if (t >= h[h.length - 1].t) return L.largo;
  const i = h.findIndex((x) => x.t > t), a = h[i - 1], b = h[i];
  return a.d + (b.d - a.d) * (t - a.t) / (b.t - a.t);
};
const punto = (L, d) => {
  let i = L.s.findIndex((x) => x >= d); if (i <= 0) return L.l[0];
  const f = (d - L.s[i - 1]) / ((L.s[i] - L.s[i - 1]) || 1), a = L.l[i - 1], b = L.l[i];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
};
// distancias de la línea a las que se pasa a menos de CERCA metros de q. Una vuelta corta (rodear una plaza) no llega a alejarse:
// ahí cuentan todos los tramos que pasan igual de cerca (IGUAL metros), no solo el mejor por centímetros
function pasadas(L, q) {
  const o = []; let racha = [];
  const cierra = () => { const m = Math.min(...racha.map((x) => x.e)); o.push(...racha.filter((x) => x.e <= m + IGUAL).map((x) => x.s)); racha = []; };
  const kx = Math.cos(q[0] * Math.PI / 180) * 111320, ky = 110540;
  for (let i = 1; i < L.l.length; i++) {
    const ax = (L.l[i - 1][1] - q[1]) * kx, ay = (L.l[i - 1][0] - q[0]) * ky, bx = (L.l[i][1] - q[1]) * kx, by = (L.l[i][0] - q[0]) * ky;
    const dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy, f = n ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / n)) : 0;
    const e = Math.hypot(ax + dx * f, ay + dy * f), s = L.s[i - 1] + (L.s[i] - L.s[i - 1]) * f;
    if (e <= CERCA) racha.push({ e, s }); else if (racha.length) cierra();
  }
  if (racha.length) cierra();
  return o;
}
const ORDEN = ['cruz de guía', 'paso', 'palio'];
// cada parte del cortejo se compara con la que lleva delante
export function revisa(tramos, slug = '') {
  const partes = ORDEN.filter((k) => tramos[k]), out = [];
  for (let i = 1; i < partes.length; i++) {
    const c = linea(tramos[partes[i - 1]]), m = linea(tramos[partes[i]], c.h.length ? c.h[0].t : null); let max = 0, cuando = 0, ini = null, fin = null;
    if (c.h.length < 2 || m.h.length < 2) continue;
    for (let t = Math.ceil(Math.max(m.h[0].t, min(SEPARADOS[slug]) ?? -Infinity) / PASO_MIN) * PASO_MIN; t < c.h[c.h.length - 1].t; t += PASO_MIN) {
      const dm = enHora(m, t), dc = enHora(c, t), ps = pasadas(c, punto(m, dm)); if (!ps.length) continue;
      // en una calle que se pisa dos veces vale la pasada que toca por lo andado; si solo la pisa en la otra mitad del recorrido, no se comparan
      const r = dm / m.largo * c.largo, s = ps.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)); if (Math.abs(s - r) > c.largo / 4) continue;
      const v = s - dc; if (v > MARGEN) { ini ??= t; fin = t; }
      if (v > max) { max = v; cuando = t; }
    }
    if (max > 0) out.push({ capa: partes[i], delante: partes[i - 1], max: Math.round(max), cuando: hhmm(cuando), ini: ini === null ? '' : hhmm(ini), fin: fin === null ? '' : hhmm(fin) });
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const todo = process.argv.includes('--todo'); let n = 0, e = 0;
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
    const H = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).hermandades || {};
    for (const [slug, h] of Object.entries(H)) {
      for (const [k, p] of Object.entries(h.tramos)) {
        for (const x of [p[0], p[p.length - 1]]) if (!x.hora && !x.fila) { e++; console.log(`✗ ${slug} · ${k}: «${x.lugar}» no tiene hora`); }
        for (const l of linea(p).prisa) { e++; console.log(`✗ ${slug} · ${k}: no da tiempo entre ${l}`); }
        for (const l of linea(p).atras) { e++; console.log(`✗ ${slug} · ${k}: la hora de «${l}» es anterior a la del punto de antes`); }
      }
      if (Object.keys(h.tramos).length < 2) continue; n++;
      for (const r of revisa(h.tramos, slug)) {
        const mal = r.max > MARGEN; if (mal) e++;
        if (mal || todo) console.log(`${mal ? '✗' : '·'} ${slug} · ${r.capa}: ${r.max} m por delante de «${r.delante}» a las ${r.cuando}${mal ? ` (${r.ini}-${r.fin})` : ''}`);
      }
    }
  }
  const w = process.argv.indexOf('--web');
  if (w > 0) {
    const V = path.join(process.argv[w + 1] || 'site/dist', 'data', 'calle'); let g = 0;
    for (const f of fs.readdirSync(V).filter((x) => x.endsWith('.json')).sort()) {
      const J = JSON.parse(fs.readFileSync(path.join(V, f), 'utf8')), [la0, lo0] = J.origen;
      // metros desde el origen del plano y minutos con decimales; «mist» es el misterio cuando además hay cruz y palio
      const pts = (l) => l.map(([x, y, t, lugar]) => ({ lat: la0 - y / J.ky, lon: lo0 + x / J.kx, hora: t, lugar }));
      for (const h of J.hermandades) {
        if (h.x) continue; // salidas extraordinarias: un solo cortejo
        for (const [k, l] of Object.entries(h.t)) for (let i = 1; i < l.length; i++) if (l[i][2] < l[i - 1][2]) { e++; console.log(`✗ publicado · ${h.s} · ${k}: la hora retrocede en «${l[i][3]}»`); break; }
        const t = Object.fromEntries(Object.entries({ 'cruz de guía': h.t.cruz, paso: h.t.mist || h.t.paso, ...(h.t.mist ? { palio: h.t.paso } : {}) }).filter(([, l]) => l).map(([k, l]) => [k, pts(l)]));
        if (Object.keys(t).length < 2) continue; g++;
        for (const r of revisa(t, h.s)) {
          const mal = r.max > MARGEN; if (mal) e++;
          if (mal || todo) console.log(`${mal ? '✗' : '·'} publicado · ${h.s} · ${r.capa}: ${r.max} m por delante de «${r.delante}» a las ${r.cuando}${mal ? ` (${r.ini}-${r.fin})` : ''}`);
        }
      }
    }
    console.log(`Lo publicado en ${V}: ${g} cofradías con cruz y paso`);
    if (!g) { e++; console.log('✗ no hay ninguna cofradía que comprobar'); }
  }
  console.log(`Orden del cortejo: ${n} cofradías, ${e} errores`);
  if (e) process.exit(1);
}
