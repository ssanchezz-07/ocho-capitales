// Ocho Capitales: que ningún recorrido publicado se dibuje mal en dos cosas que se veían en el plano (23-dic-2026):
//   1. Idas y vueltas falsas: el trazado se salía hasta un punto mal situado y volvía sobre sus pasos. Solo se admiten las del itinerario
//      oficial, apuntadas con su motivo en trazados-admitidos.json.
//   2. El paso por dentro del templo (en Sevilla, de la puerta de San Miguel a la de Palos) dibujado por fuera, dando la vuelta al edificio.
// Sale con error si encuentra algo. Uso: node tools/itinerarios/revisar-trazados.mjs [ciudad]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CIUDADES, idasYVueltas, tramosPorDentro } from './trazados.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const { admitidas } = JSON.parse(fs.readFileSync(path.join(DIR, 'trazados-admitidos.json'), 'utf8'));
const errores = [], vistas = new Set();
const solo = process.argv[2];
if (solo && !CIUDADES.includes(solo)) { console.error(`No hay recorridos de «${solo}»`); process.exit(1); }
let total = 0;

for (const ciudad of solo ? [solo] : CIUDADES) {
  const { hermandades } = JSON.parse(fs.readFileSync(path.join(DIR, '..', '..', 'site', 'data', 'recorridos', `${ciudad}.json`), 'utf8'));
  for (const [slug, h] of Object.entries(hermandades)) for (const [capa, puntos] of Object.entries(h.tramos)) {
    total++;
    const clave = `${slug}|${capa}`;
    for (const p of idasYVueltas(puntos)) {
      if (admitidas[clave] && p.metros <= admitidas[clave].metros && !vistas.has(clave)) vistas.add(clave);
      else errores.push(`${clave}: va y vuelve ${p.metros} m por el mismo sitio (${p.lugares.join(', ') || 'sin punto'})`);
    }
    const dentro = new Set(tramosPorDentro(ciudad, puntos));
    puntos.forEach((p, k) => {
      if (dentro.has(k) && !p.interior) errores.push(`${clave}: de «${p.lugar}» a «${puntos[k + 1].lugar}» va por dentro del templo y no está marcado`);
      if (p.interior && p.via) errores.push(`${clave}: «${p.lugar}» está marcado por dentro del templo y lleva calles`);
      if (p.interior && k === puntos.length - 1) errores.push(`${clave}: el último punto no puede empezar un trozo por dentro`);
    });
  }
}
if (!solo) for (const c of Object.keys(admitidas)) if (!vistas.has(c)) errores.push(`trazados-admitidos.json: «${c}» ya no tiene ida y vuelta; quítala`);

errores.forEach((e) => console.error('✗', e));
console.log(`Trazados: ${total} recorridos, ${vistas.size} idas y vueltas admitidas, ${errores.length} errores`);
process.exit(errores.length ? 1 : 0);
