// La cabecera de cada capital: su ciudad en 3D, de noche. Se vuela de templo en templo con el dedo y las jornadas son cirios (la misma escena que la
// app, src/components/capital/ciudad-viva.tsx). Aquí se preparan sus datos y su HTML; la mueve assets/capital.js, con estilos en assets/capital.css.
// Sin JavaScript o sin WebGL2 quedan la imagen fija de la ciudad, el titular y los cirios, que llevan a la lista de cada jornada.
// Fuera de temporada no se enseñan recorridos (Pablo, 13-nov): solo salen los templos.
const RADIO = 74;

/** Los cirios de un templo: los que esperan en las calles de alrededor. Van por calles de verdad: en corro atravesaban los edificios */
export function enLasCalles(q, calles) {
  const trozos = [];
  for (const c of calles) {
    let t = [], m = 0;
    const corta = () => { if (t.length > 1 && m > 16) trozos.push({ p: t, m }); t = []; m = 0; };
    for (let i = 0; i + 3 < c.length; i += 2) {
      const L = Math.hypot(c[i + 2] - c[i], c[i + 3] - c[i + 1]);
      if (!L || Math.min(Math.hypot(c[i] - q[0], c[i + 1] - q[1]), Math.hypot(c[i + 2] - q[0], c[i + 3] - q[1])) > RADIO + L) { corta(); continue; }
      const n = Math.max(1, Math.ceil(L / 5));
      for (let k = 0; k <= n; k++) {
        const x = c[i] + (c[i + 2] - c[i]) * k / n, y = c[i + 1] + (c[i + 3] - c[i + 1]) * k / n;
        if (Math.hypot(x - q[0], y - q[1]) > RADIO) { corta(); continue; }
        const u = t[t.length - 1], d = u ? Math.hypot(x - u[0], y - u[1]) : 1;
        if (d > 0.5) { if (u) m += d; t.push([x, y]); }
      }
    }
    corta();
  }
  // las más largas, y ninguna repetida: el plano trae dos veces las calles principales
  const sale = [];
  for (const { p } of trozos.sort((a, b) => b.m - a.m)) {
    if (sale.length >= 5) break;
    const lejos = p.filter((a) => sale.every((o) => o.every((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 7))).length;
    if (lejos > p.length * 0.6) sale.push(p);
  }
  return sale.map((p) => p.flatMap(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));
}

/** Lo que pide assets/capital.js: { dias: [{ d, id, h: [{ s, n, h, se, u, x, y, l, f }] }], t: todos los sitios }.
 *  grupos: [[día, hermandades]]; sitio(h): [x, y] en metros o null si no se sabe de dónde sale; fotos(h): [{ src, foco, ar, w, h }] (Cristo y Virgen) */
export function datosCiudad({ grupos, calles, sitio, fotos, hora, url, titulares, slugify }) {
  const luz = new Map(), luces = (q) => { const k = q.join(); if (!luz.has(k)) luz.set(k, enLasCalles(q, calles)); return luz.get(k); };
  return { dias: grupos.map(([d, hs]) => ({ d, id: slugify(d), h: hs.map((h) => {
    const q = sitio(h);
    return { n: h.nombre, h: hora(h), se: h.sede || '', ti: titulares(h), u: url(h), f: fotos(h), ...(q ? { x: q[0], y: q[1], l: luces(q) } : {}) };
  }) })) };
}

/** En la escena se va de templo en templo por la hora de salida; lo de pasada la medianoche, detrás, salvo si la jornada empieza de madrugada (la
 *  Madrugá; el Sábado Santo de Cádiz, a la 01:00). La lista de abajo sigue en su orden de paso. */
export function porHora(hs) {
  const min = (h) => { const m = /(\d+)\D(\d+)/.exec(h.h); return m ? +m[1] * 60 + +m[2] : null; }, noche = (m) => m !== null && m < 420, suma = hs[0] && noche(min(hs[0])) ? 0 : 1440;
  return hs.map((h, i) => { const m = min(h); return [m === null ? 1e4 : m + (noche(m) ? suma : 0), i, h]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}

/** La primera jornada que se ve: el Domingo de Ramos; si no sale nadie, la primera */
export const diaPrimero = (grupos) => Math.max(0, grupos.findIndex(([d]) => d === 'Domingo de Ramos'));
export const cuantasSalen = (n) => (n === 1 ? 'Sale una hermandad. Desliza y ve a su templo.' : `Salen ${n}. Desliza y ve de templo en templo.`);

export function cabeceraCiudad({ c, grupos, esc, slugify, favorito, attrs, img }) {
  const max = Math.max(...grupos.map(([, l]) => l.length), 1), i0 = diaPrimero(grupos), [d0, l0] = grupos[i0];
  const cirio = ([d, l], i) => `<li><a class="cv-cirio" href="#${slugify(d)}"${i === i0 ? ' aria-current="true"' : ''} style="--n:${(l.length / max).toFixed(3)}"><span class="cv-cera" aria-hidden="true"><i class="cv-halo"></i><span><i></i><i></i><i></i></span></span><span class="cv-dia">${esc(d)}</span><span class="oc-sr">, ${l.length === 1 ? 'una hermandad' : l.length + ' hermandades'}</span></a></li>`;
  return `<header class="cv" ${attrs} style="--c:${c.color}">
<div class="cv-fondo" aria-hidden="true"><picture><source media="(min-width: 760px)" srcset="${img('pc')}" width="1920" height="1080"><img class="cv-cartel" src="${img('m')}" alt="" width="900" height="1600" fetchpriority="high" decoding="async"></picture><div class="cv-lona"></div><div class="cv-marcas"></div><div class="cv-velo"></div></div>
<h1 class="cv-tit"><span>Semana Santa de</span> ${esc(c.nombre)}</h1>
<p class="cv-donde" aria-hidden="true"></p>
<div class="cv-fav">${favorito}</div>
<div class="cv-pags" data-pags><div class="cv-pag cv-todas"><div aria-live="polite"><p class="cv-dia-t" data-dia>${esc(d0)}</p><p class="cv-dia-s" data-salen>${cuantasSalen(l0.length)}</p></div><div class="cv-tira es-dentro" role="group" aria-label="Hermandades de la jornada"></div></div></div>
<div class="cv-tira es-fuera" role="group" aria-label="Hermandades de la jornada"></div>
<div class="cv-mandos" hidden><button type="button" data-paso="-1" aria-label="Anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-paso="1" aria-label="Siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
<div class="cv-cinta" aria-hidden="true"><i></i></div>
<nav class="cv-cirios" aria-label="Elige una jornada"><ul>${grupos.map(cirio).join('')}</ul></nav>
<div class="cv-umbral" aria-hidden="true"></div>
</header>`;
}

/** Las fotos de una hermandad en su estampa y su medallón: las mismas que abren su ficha, a un ancho que aguante una pantalla de móvil */
export function fotosCiudad(h, salida, url) {
  const d = h.diptico || {}, im = h.imagen, dip = d.juntos ? [d.juntos] : [d.cristo, d.virgen].filter(Boolean);
  const l = salida ? [salida.im] : dip.length ? dip : im && im !== d.sede ? [im] : [];
  return l.filter((x) => x && x.local && !x.escudo).map((x) => { const pide = 480 * Math.max(1, x.w / x.h / 0.75); return { src: url(x, x.sizes.find((w) => w >= pide) || x.sizes.at(-1)), w: x.w, h: x.h, ...(x.foco ? { foco: x.foco } : {}) }; });
}
