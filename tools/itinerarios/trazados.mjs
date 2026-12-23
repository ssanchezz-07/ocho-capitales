// Ocho Capitales: medidas sobre el trazado de un recorrido (site/data/recorridos/<ciudad>.json), comunes a revisar-trazados.mjs y a
// conservar-trazados.mjs.
import crypto from 'node:crypto';

export const CIUDADES = ['almeria', 'cadiz', 'cordoba', 'granada', 'huelva', 'jaen', 'malaga', 'sevilla'];

// Metros entre dos puntos [lat,lon]; a esta escala basta con el plano.
export const metros = (a, b) => Math.hypot((a[0] - b[0]) * 110540, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));

// La línea que se dibuja: [lat, lon, índice del punto o null si es un vértice de «via»].
export function linea(puntos) {
  const v = [];
  puntos.forEach((p, i) => {
    if (p.lat == null) return;
    v.push([p.lat, p.lon, i]);
    for (const [la, lo] of p.via || []) v.push([la, lo, null]);
  });
  return v;
}

// Idas y vueltas: el trazado llega hasta un sitio y se desanda por la misma calle. Se mide sobre la línea troceada cada 5 m, porque la ida y
// la vuelta no siempre llevan los mismos vértices; por debajo de «min» son esquinas muy cerradas, no idas y vueltas. Devuelve, por cada una, los metros de la ida y los puntos del itinerario que quedan dentro.
const JUNTOS_M = 6, PASO_M = 5;
export function idasYVueltas(puntos, { min = 22, juntos = JUNTOS_M } = {}) {
  const v = linea(puntos), t = [];
  v.forEach((q, k) => {
    if (k) {
      const a = v[k - 1], n = Math.floor(metros(a, q) / PASO_M);
      for (let m = 1; m <= n; m++) { const f = m / (n + 1); t.push([a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f, null]); }
    }
    t.push(q);
  });
  const r = [];
  for (let i = 1; i < t.length - 1; i++) {
    // la vuelta puede ir unos centímetros más corta o más larga que la ida: se busca el paso más cercano en una ventana pequeña
    let a = i, b = i, largo = 0;
    for (;;) {
      let mejor = null;
      for (let da = 0; da <= 2; da++) for (let db = 0; db <= 2; db++) {
        if (!da && !db) continue;
        const x = a - da, y = b + db;
        if (x < 0 || y >= t.length) continue;
        const d = metros(t[x], t[y]);
        if (d < juntos && da + db >= (mejor ? mejor.s : 2) && (!mejor || da + db > mejor.s || d < mejor.d)) mejor = { x, y, d, s: da + db };
      }
      if (!mejor) break;
      for (let m = mejor.x + 1; m <= a; m++) largo += metros(t[m - 1], t[m]);
      a = mejor.x; b = mejor.y;
    }
    if (largo >= min) {
      r.push({ metros: Math.round(largo), punta: t[i].slice(0, 2), lugares: t.slice(a, b + 1).filter((q) => q[2] !== null).map((q) => puntos[q[2]].lugar) });
      i = b;
    }
  }
  return r;
}

// Las mismas y, además, las que van por un carril y vuelven por el de al lado (en una avenida, a más de 6 m): solo las largas, porque a esa
// distancia cualquier esquina cerrada parece una vuelta.
export function todasLasIdasYVueltas(puntos) {
  const r = idasYVueltas(puntos);
  return r.concat(idasYVueltas(puntos, { min: 75, juntos: 14 }).filter((p) => !r.some((q) => metros(p.punta, q.punta) < 60)));
}

// Lo mismo, pero vértice a vértice, para poder quitarlas: i es el vértice de la punta y j cuántos se desandan.
function puntas(puntos, max) {
  const v = linea(puntos), r = [];
  for (let i = 1; i < v.length - 1; i++) {
    let j = 0;
    while (i - j - 1 >= 0 && i + j + 1 < v.length && metros(v[i - j - 1], v[i + j + 1]) < JUNTOS_M) j++;
    if (!j) continue;
    let largo = 0;
    for (let m = i - j + 1; m <= i; m++) largo += metros(v[m - 1], v[m]);
    if (largo >= 8 && largo <= max) r.push({ i, j });
    i += j;
  }
  return r;
}

// Quita las idas y vueltas de hasta «tope» metros: los puntos que había en la punta pasan al sitio de donde salía la vuelta, que es el
// lugar de su calle por el que de verdad pasa el cortejo. No toca el primer punto ni el último (los templos). Devuelve cuántas quita.
export function quitarIdasYVueltas(puntos, tope) {
  let n = 0;
  for (;;) {
    const pico = puntas(puntos, tope).find(({ i, j }) => !linea(puntos).slice(i - j, i + j + 1).some((q) => q[2] === 0 || q[2] === puntos.length - 1));
    if (!pico) return n;
    const v = linea(puntos), base = v[pico.i - pico.j];
    const nueva = [];
    v.forEach((q, m) => {
      if (m < pico.i - pico.j || m > pico.i + pico.j) nueva.push(q);
      else if (q[2] !== null) nueva.push([base[0], base[1], q[2]]);
      else if (m === pico.i - pico.j) nueva.push(q);
    });
    ponerLinea(puntos, nueva);
    n++;
  }
}

function ponerLinea(puntos, v) {
  for (const p of puntos) delete p.via;
  let actual = null;
  for (const [la, lo, i] of v) {
    if (i !== null) { actual = puntos[i]; actual.lat = la; actual.lon = lo; } else (actual.via ||= []).push([la, lo]);
  }
}

// Trozos que van por dentro del templo: entre el punto donde se entra y el siguiente, una recta («interior: true» en el punto donde
// empieza, sin «via»). Por fuera, el camino más corto entre las dos puertas da la vuelta al edificio, y no es lo que hace la cofradía.
const POR_DENTRO = {
  cadiz: [[/^estaci[oó]n de penitencia/i, /^arquitecto acero/i]],
  sevilla: [[/san miguel$/i, /palos$/i]],
  granada: [[/pasiegas/i, /^s\.? ?i\.? catedral/i], [/^s\.? ?i\.? catedral/i, /./]],
  cordoba: [[/^puerta (de )?las cofrad/i, /^interior/i], [/^interior/i, /^(patio|salida)/i], [/^patio/i, /^puerta (de )?las cofrad/i]],
  malaga: [[/estaci[oó]n de penitencia/i, /patio de los naranjos/i], [/^s\.i\.c\.b\.?$/i, /^c[ií]ster/i]],
};
export function tramosPorDentro(ciudad, puntos) {
  const r = [];
  for (let k = 0; k < puntos.length - 1; k++) {
    if ((POR_DENTRO[ciudad] || []).some(([a, b]) => a.test(puntos[k].lugar) && b.test(puntos[k + 1].lugar))) r.push(k);
  }
  return r;
}

// Lo que dice el itinerario (lugar, hora exacta y franja de la rejilla), sin el dibujo: si no cambia, el trazado revisado sigue valiendo.
export const itinerario = (puntos) => puntos.map((p) => [p.lugar, p.hora || '', p.fila || ''].join('@')).join('|');

// Rectas de más de 150 m sin ninguna calle: «En la calle» las da por no enrutadas (las dibuja a trazos y no pinta el cortejo). Si la calle
// es de verdad recta, basta un vértice en medio. Devuelve los puntos donde empiezan.
export const RECTA_M = 150;
export function rectasSinCalle(puntos) {
  const p = puntos.filter((x) => x.lat != null);
  return p.slice(0, -1).filter((x, k) => !x.via && !x.interior && metros([x.lat, x.lon], [p[k + 1].lat, p[k + 1].lon]) > RECTA_M).map((x) => x.lugar);
}

// El dibujo sin el itinerario: si cambia, alguien ha movido el trazado y hay que volver a mirarlo.
export const dibujo = (puntos) => puntos.map((p) => [p.lat, p.lon, p.interior ? 'i' : '', ...(p.via || []).flat()].join(',')).join('|');
export const huella = (texto) => crypto.createHash('sha256').update(texto).digest('hex').slice(0, 12);
