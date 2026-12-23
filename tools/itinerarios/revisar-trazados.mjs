// Ocho Capitales: que ningún recorrido publicado se dibuje mal en lo que se veía mal en el plano (23-dic-2026):
//   1. Idas y vueltas falsas: el trazado se salía hasta un punto mal situado y volvía sobre sus pasos. Solo se admiten las del itinerario
//      oficial, apuntadas con su motivo en trazados-admitidos.json.
//   2. El paso por dentro del templo (en Sevilla, de la puerta de San Miguel a la de Palos) dibujado por fuera, dando la vuelta al edificio.
//   3. Rectas largas sin calle: el plano las pinta a trazos y sin cortejo.
//   4. Trazados, lugares u horas cambiados sin revisar: tienen que ser los que se dieron por buenos (trazados-revisados.json). Si se cambia a propósito, se
//      mira en el plano y se apunta con conservar-trazados.mjs --fijar <ciudad>.
// Sale con error si encuentra algo. Uso: node tools/itinerarios/revisar-trazados.mjs [ciudad]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CIUDADES, dibujo, huella, itinerario, rectasSinCalle, todasLasIdasYVueltas, tramosPorDentro } from './trazados.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const { admitidas } = JSON.parse(fs.readFileSync(path.join(DIR, 'trazados-admitidos.json'), 'utf8'));
const revisados = JSON.parse(fs.readFileSync(path.join(DIR, 'trazados-revisados.json'), 'utf8'));
const errores = [], vistas = new Map(), claves = new Set();
const solo = process.argv[2];
if (solo && !CIUDADES.includes(solo)) { console.error(`No hay recorridos de «${solo}»`); process.exit(1); }
let total = 0;

for (const ciudad of solo ? [solo] : CIUDADES) {
  const { hermandades } = JSON.parse(fs.readFileSync(path.join(DIR, '..', '..', 'site', 'data', 'recorridos', `${ciudad}.json`), 'utf8'));
  for (const [slug, h] of Object.entries(hermandades)) for (const [capa, puntos] of Object.entries(h.tramos)) {
    total++;
    const clave = `${slug}|${capa}`;
    claves.add(clave);
    for (const p of todasLasIdasYVueltas(puntos)) {
      const a = admitidas[clave], n = vistas.get(clave) || 0;
      if (a && p.metros <= a.metros && n < (a.veces || 1)) vistas.set(clave, n + 1);
      else errores.push(`${clave}: va y vuelve ${p.metros} m por el mismo sitio (${p.lugares.join(', ') || 'sin punto'})`);
    }
    for (const lugar of rectasSinCalle(puntos)) errores.push(`${clave}: desde «${lugar}» hay más de 150 m en línea recta sin calle`);
    const visto = revisados[ciudad]?.[clave];
    if (!visto) errores.push(`${clave}: trazado sin revisar`);
    else if (visto.dibujo !== huella(dibujo(puntos))) errores.push(`${clave}: el trazado ha cambiado desde que se revisó`);
    else if (visto.itinerarios[0] !== huella(itinerario(puntos))) errores.push(`${clave}: ha cambiado algún lugar u hora desde que se revisó`);
    const dentro = new Set(tramosPorDentro(ciudad, puntos));
    puntos.forEach((p, k) => {
      if (dentro.has(k) && !p.interior) errores.push(`${clave}: de «${p.lugar}» a «${puntos[k + 1].lugar}» va por dentro del templo y no está marcado`);
      if (p.interior && p.via) errores.push(`${clave}: «${p.lugar}» está marcado por dentro del templo y lleva calles`);
      if (p.interior && k === puntos.length - 1) errores.push(`${clave}: el último punto no puede empezar un trozo por dentro`);
    });
  }
}
for (const ciudad of solo ? [solo] : CIUDADES) for (const c of Object.keys(revisados[ciudad] || {})) if (!claves.has(c)) errores.push(`${c}: estaba revisado y ya no está en los datos`);
if (!solo) for (const c of Object.keys(admitidas)) if (!vistas.has(c)) errores.push(`trazados-admitidos.json: «${c}» ya no tiene ida y vuelta; quítala`);

errores.forEach((e) => console.error('✗', e));
console.log(`Trazados: ${total} recorridos, ${[...vistas.values()].reduce((a, b) => a + b, 0)} idas y vueltas admitidas, ${errores.length} errores`);
process.exit(errores.length ? 1 : 0);
