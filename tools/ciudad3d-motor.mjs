// El motor de la ciudad en 3D es el de la app (src/calle3d/*.ts, sin librerías): aquí solo se le quitan los tipos y se junta en un archivo.
//   node tools/ciudad3d-motor.mjs <carpeta de la app>/src/calle3d
// Escribe site/assets/ciudad3d-motor.js, que carga assets/ciudad3d.js. No se edita a mano: se cambia en la app y se vuelve a pasar.
import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const DE = process.argv[2]; if (!DE) throw new Error('Falta la carpeta src/calle3d de la app');
const trozo = (f) => stripTypeScriptTypes(fs.readFileSync(path.join(DE, f + '.ts'), 'utf8').replace(/^import .*$/gm, ''), { mode: 'transform' }).replace(/^export (?=const|function|class)/gm, '').trim();
const earcut = fs.readFileSync(path.join(DE, '../../scripts/ciudad3d/Earcut.mjs'), 'utf8').replace(/^export .*$/gm, '').trim();
// en un lienzo ancho se ve más lejos que en el móvil: sin esto, entre el final del suelo y el cielo queda una franja negra
const CIELO = 'if (yh < 1)', EJE = 'const R = [\n            X,', motor = trozo('motor'); if (!motor.includes(CIELO) || !motor.includes(EJE)) throw new Error('El motor de la app ha cambiado: revisa el cielo y el centro de la vista');
// y el centro de la vista puede no estar en medio del lienzo (la papeleta tapa un lado)
const js = `/* Ocho Capitales · motor de la ciudad en 3D (WebGL2). Lo genera tools/ciudad3d-motor.mjs desde el código de la app: no se edita aquí. */
(function (raiz) {
'use strict';
${['luz', 'camara', 'cortejo', 'sombreadores', 'motor'].map((f) => `// ---- ${f}\n${f === 'motor' ? motor.replace(CIELO, 'if (yh < 2)').replace(EJE, 'const ex = K.ox * 2 / W - 1, R = [\n            X.map((v, i)=>v + ex * q[i]),') : trozo(f)}`).join('\n')}
// ---- Earcut (mapbox/earcut 2.2.4, licencia ISC): Copyright (c) 2016, Mapbox. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies. The software is provided "as is" and the author disclaims all warranties.
${earcut}
raiz.OCCiudad = { Motor, CALIDAD, camara, proyecta, acerca, cielo, sol, hex, cortejo, enS, tramo, Earcut };
})(self);
`;
fs.writeFileSync(new URL('../site/assets/ciudad3d-motor.js', import.meta.url), js); console.log((js.length / 1024).toFixed(1) + ' KB');
