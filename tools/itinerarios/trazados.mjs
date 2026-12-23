// Ocho Capitales: medidas sobre el trazado de un recorrido (site/data/recorridos/<ciudad>.json), comunes a revisar-trazados.mjs y a
// conservar-trazados.mjs.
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

// Idas y vueltas: el trazado llega hasta un vértice y se desanda por el mismo sitio. Devuelve, por cada una, el vértice de la punta (i),
// cuántos vértices se desandan (j), los metros de la ida y los puntos del itinerario que quedan dentro. «max» deja fuera las que son
// un trayecto entero de ida y vuelta por la misma calle.
const JUNTOS_M = 6;
export function idasYVueltas(puntos, { min = 8, max = 400 } = {}) {
  const v = linea(puntos), r = [];
  for (let i = 1; i < v.length - 1; i++) {
    let j = 0;
    while (i - j - 1 >= 0 && i + j + 1 < v.length && metros(v[i - j - 1], v[i + j + 1]) < JUNTOS_M) j++;
    if (!j) continue;
    let largo = 0;
    for (let m = i - j + 1; m <= i; m++) largo += metros(v[m - 1], v[m]);
    if (largo >= min && largo <= max) {
      const dentro = v.slice(i - j, i + j + 1).filter((q) => q[2] !== null).map((q) => puntos[q[2]].lugar);
      r.push({ i, j, metros: Math.round(largo), lugares: dentro });
      i += j;
    }
  }
  return r;
}

// Quita las idas y vueltas de hasta «tope» metros: los puntos que había en la punta pasan al sitio de donde salía la vuelta, que es el
// lugar de su calle por el que de verdad pasa el cortejo. No toca el primer punto ni el último (los templos). Devuelve cuántas quita.
export function quitarIdasYVueltas(puntos, tope) {
  let n = 0;
  for (;;) {
    const pico = idasYVueltas(puntos, { max: tope }).find(({ i, j }) => !linea(puntos).slice(i - j, i + j + 1).some((q) => q[2] === 0 || q[2] === puntos.length - 1));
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
  sevilla: [[/san miguel$/i, /palos$/i]],
  granada: [[/pasiegas/i, /^s\.? ?i\.? catedral/i], [/^s\.? ?i\.? catedral/i, /./]],
  cordoba: [[/^puerta (de )?las cofrad/i, /^interior/i], [/^interior/i, /^(patio|salida)/i]],
  malaga: [[/estaci[oó]n de penitencia/i, /patio de los naranjos/i]],
};
export function tramosPorDentro(ciudad, puntos) {
  const r = [];
  for (let k = 0; k < puntos.length - 1; k++) {
    if ((POR_DENTRO[ciudad] || []).some(([a, b]) => a.test(puntos[k].lugar) && b.test(puntos[k + 1].lugar))) r.push(k);
  }
  return r;
}

// Lo que dice el itinerario, sin el dibujo: si no cambia, el trazado revisado sigue valiendo.
export const itinerario = (puntos) => puntos.map((p) => [p.lugar, p.hora || ''].join('@')).join('|');
