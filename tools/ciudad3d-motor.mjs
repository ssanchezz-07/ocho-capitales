// El motor de la ciudad en 3D es el de la app (src/calle3d/*.ts, sin librerías): aquí solo se le quitan los tipos y se junta en un archivo.
//   node tools/ciudad3d-motor.mjs <carpeta de la app>/src/calle3d
// Escribe site/assets/ciudad3d-motor.js, que carga assets/ciudad3d.js. No se edita a mano: se cambia en la app y se vuelve a pasar.
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const DE = process.argv[2]; if (!DE) throw new Error('Falta la carpeta src/calle3d de la app');
const trozo = (f) => stripTypeScriptTypes(fs.readFileSync(path.join(DE, f + '.ts'), 'utf8').replace(/^import .*$/gm, ''), { mode: 'transform' }).replace(/^export (?=const|function|class)/gm, '').trim();
const earcut = fs.readFileSync(path.join(DE, '../../scripts/ciudad3d/Earcut.mjs'), 'utf8').replace(/^export .*$/gm, '').trim();
const EJE = 'const R = [\n            X,', CAMBIOS = [
  // el centro de la vista puede no estar en medio del lienzo (la papeleta tapa un lado)
  [EJE, 'const ex = K.ox * 2 / W - 1, R = [\n            X.map((v, i)=>v + ex * q[i]),'],
  // el suelo llega a 20 km: con ±30.000 unidades, en las ciudades de más detalle acababa a 3 km y de lejos asomaba el borde
  ['const S = 30000;', 'const S = 20000 / this.J.esc;'],
  ['this.vb.base = this.buffer(g.ARRAY_BUFFER, new Int16Array([', 'this.vb.base = this.buffer(g.ARRAY_BUFFER, new Float32Array(['],
  ["this.at('base', 0, 4, g.SHORT, 8, 0)", "this.at('base', 0, 4, g.FLOAT, 16, 0)"],
];
let motor = trozo('motor');
for (const [a, b] of CAMBIOS) { if (motor.split(a).length !== 2) throw new Error('El motor de la app ha cambiado: revisa «' + a + '»'); motor = motor.replace(a, b); }
const js = `/* Ocho Capitales · motor de la ciudad en 3D (WebGL2). Lo genera tools/ciudad3d-motor.mjs desde el código de la app: no se edita aquí. */
(function (raiz) {
'use strict';
${['luz', 'camara', 'cortejo', 'sombreadores', 'motor'].map((f) => `// ---- ${f}\n${f === 'motor' ? motor : trozo(f)}`).join('\n')}
// ---- Earcut (mapbox/earcut 2.2.4, licencia ISC): Copyright (c) 2016, Mapbox. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies. The software is provided "as is" and the author disclaims all warranties.
${earcut}
raiz.OCCiudad = { Motor, CALIDAD, camara, proyecta, acerca, cielo, sol, hex, cortejo, enS, tramo, Earcut };
})(self);
`;
fs.writeFileSync(new URL('../site/assets/ciudad3d-motor.js', import.meta.url), js); console.log((js.length / 1024).toFixed(1) + ' KB');
