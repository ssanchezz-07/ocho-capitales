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
  ['uLej: ', 'uBor: o.borde || 0, uLej: '],
], CAMBIOS_S = [
  // la cabecera de cada capital (uBor): el mapa acaba en un cuadrado y el mar se cortaba a filo; se va perdiendo antes de llegar
  ["const F_S = `in vec3 p;flat in float k;out vec4 o;void main(){", "const F_S = `uniform float uBor;in vec3 p;flat in float k;out vec4 o;void main(){float j=k,ag=0.;mediump vec3 mar=vec3(0.);"],
  ["*(pow(clamp(.5+.5*w,0.,1.),14.)*.18),p),1.);return;}\n a=k<9.5?", "*(pow(clamp(.5+.5*w,0.,1.),14.)*.18),p),1.);ag=uBor>0.?1.-smoothstep(.55,.92,length(p.xy)/(32767.*E)):1.;if(ag>=1.)return;mar=o.rgb;j=0.;}\n a=j<9.5?"],
  ["vec3(.60,.50,.40):k<11.5?vec3(.17,.25,.13):k>13.5?", "vec3(.60,.50,.40):j<11.5?vec3(.17,.25,.13):j>13.5?"],
  [":k<10.5?vec3(.60", ":j<10.5?vec3(.60"],
  [" L*=k<11.?.8:1.;", " L*=j<11.?.8:1.;"],
  ["+vec3(1.,.62,.28)*(C.x*.5);}o=vec4(fin(c,p),1.);}`;", "+vec3(1.,.62,.28)*(C.x*.5);}o=vec4(mix(fin(c,p),mar,ag),1.);}`;"],
];
let motor = trozo('motor');
const cambia = (s, l) => l.reduce((r, [a, b]) => { if (r.split(a).length !== 2) throw new Error('El motor de la app ha cambiado: revisa «' + a + '»'); return r.replace(a, () => b); }, s);
motor = cambia(motor, CAMBIOS); const sombras = cambia(trozo('sombreadores'), CAMBIOS_S);
const js = `/* Ocho Capitales · motor de la ciudad en 3D (WebGL2). Lo genera tools/ciudad3d-motor.mjs desde el código de la app: no se edita aquí. */
(function (raiz) {
'use strict';
${['luz', 'camara', 'cortejo', 'sombreadores', 'motor'].map((f) => `// ---- ${f}\n${f === 'motor' ? motor : f === 'sombreadores' ? sombras : trozo(f)}`).join('\n')}
// ---- Earcut (mapbox/earcut 2.2.4, licencia ISC): Copyright (c) 2016, Mapbox. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies. The software is provided "as is" and the author disclaims all warranties.
${earcut}
raiz.OCCiudad = { Motor, CALIDAD, camara, proyecta, acerca, cielo, sol, hex, cortejo, enS, tramo, Earcut };
})(self);
`;
fs.writeFileSync(new URL('../site/assets/ciudad3d-motor.js', import.meta.url), js); console.log((js.length / 1024).toFixed(1) + ' KB');
