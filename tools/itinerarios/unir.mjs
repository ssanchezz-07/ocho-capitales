// Ocho Capitales: empareja las columnas leídas de los PDF de itinerarios (<ciudad>-2026.json) con las hermandades
// del portal (misma ciudad y jornada, nombre parecido) y genera tools/sources/itinerarios-2026.json.
// Cada hermandad: fuente, jornada, y una o dos secuencias (cruz de guía / paso o palio) de puntos {fila, lugar, hora?}.
// Lo que no se empareja con seguridad se lista en «sin_emparejar» para revisarlo a mano.
// Uso: node tools/itinerarios/unir.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const D = JSON.parse(fs.readFileSync(path.join(DIR, '..', '..', 'portal-cofrade', 'data', 'portal.json'), 'utf8'));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['la', 'el', 'los', 'las', 'de', 'del', 'y', 'e', 'en', 'parr', 'parroquia', 'iglesia', 'ig', 'cap', 'capilla', 'san', 's', 'sta', 'santa', 'santo', 'hermandad', 'hdad', 'nuestra', 'senora', 'nuestro', 'padre', 'maria', 'santisima', 'santisimo', 'cristo', 'jesus', 'basilica', 'conv', 'convento', 'casa', 'colegial', 'real', 'menor', 'mayor', 'cofradia']);
const toks = (s) => new Set(norm(s).split(' ').filter((t) => t.length > 1 && !STOP.has(t)));
const DIA = { 'VIERNES DE DOLORES': 'Viernes de Dolores', 'SÁBADO DE PASIÓN': 'Sábado de Pasión', 'DOMINGO DE RAMOS': 'Domingo de Ramos', 'LUNES SANTO': 'Lunes Santo', 'MARTES SANTO': 'Martes Santo', 'MIÉRCOLES SANTO': 'Miércoles Santo', 'JUEVES SANTO': 'Jueves Santo', 'MADRUGADA': 'Madrugá', 'MADRUGÁ': 'Madrugá', 'VIERNES SANTO': 'Viernes Santo', 'SÁBADO SANTO': 'Sábado Santo', 'DOMINGO DE RESURRECCIÓN': 'Domingo de Resurrección' };
const FUENTES = [
  ['granada', 'granada-2026.json', 'Programa «El Llamador» de Canal Sur Radio, Semana Santa de Granada 2026'],
  ['almeria', 'almeria-2026.json', 'Programa «Pasión» de Canal Sur Radio, Semana Santa de Almería 2026 (horarios de la Agrupación)'],
  ['huelva', 'huelva-2026.json', 'Programa «El Llamador» de Canal Sur Radio, Semana Santa de Huelva 2026'],
  ['jaen', 'jaen-2026.json', 'Programa «Nazareno» de Canal Sur Radio, Semana Santa de Jaén 2026'],
  ['malaga', 'malaga-acc-2026.json', 'Itinerarios oficiales de la Agrupación de Cofradías de Málaga 2026'],
  ['sevilla', 'sevilla-2026.json', 'Programa de Canal Sur Radio, Semana Santa de Sevilla 2026'],
  ['sevilla', 'sevilla-cgh-2026.json', 'Horarios e itinerarios de Sevilla 2026 (vísperas y jornadas)'],
  ['cordoba', 'cordoba-2026.json', 'Itinerario oficial de la Agrupación de Hermandades y Cofradías de Córdoba 2026'],
  ['cadiz', 'cadiz-2026.json', 'Programa de Canal Sur Radio, Semana Santa de Cádiz 2026 (itinerarios del Consejo)'],
];
// Cádiz: el itinerario es una lista de calles sin horas; las horas de salida, catedral y entrada vienen en la ficha
function horasCadiz(J, c) {
  if (!J.horas) return c;
  const t = toks(c.cabecera);
  const h = J.horas.map((x) => [x, [...t].filter((k) => toks(x.cerca).has(k)).length]).sort((a, b) => b[1] - a[1])[0];
  if (!h || !h[1]) return c;
  const v = h[0].horas, pts = c.puntos.map((p) => ({ ...p }));
  if (v.salida && v.salida[0] && pts[0]) pts[0].hora = v.salida[0];
  const cat = pts.find((p) => p.catedral); if (cat && v.catedral && v.catedral[0]) cat.hora = v.catedral[0];
  const fin = pts[pts.length - 1]; if (fin && v.entrada && v.entrada.length) fin.hora = v.entrada[v.entrada.length - 1];
  return { ...c, puntos: pts };
}

const JORNADAS = ['Viernes de Dolores', 'Sábado de Pasión', 'Domingo de Ramos', 'Lunes Santo', 'Martes Santo', 'Miércoles Santo', 'Jueves Santo', 'Viernes Santo', 'Sábado Santo', 'Domingo de Resurrección'];
const ORDEN = (d) => { const i = JORNADAS.indexOf(d); return i >= 0 ? i : /Madrug/.test(d) ? 6.5 : /Jueves/.test(d) ? 6 : 99; };
// palabras de los nombres populares de cada ciudad (para penalizar cabeceras que nombran a otra hermandad)
const OTRAS = new Map();
for (const h of D.hermandades) { const s = OTRAS.get(h.ciudad) || new Set(); for (const t of toks(h.nombre)) s.add(t); OTRAS.set(h.ciudad, s); }
function puntuar(h, cab) {
  const a = toks(cab.replace(/CRUZ DE GU[IÍ]+A|FINAL DEL CORTEJO|MISTERIO|PALIO|PASO/gi, ' ')), b = new Set([...toks(h.sede)]);
  const tit = new Set((h.titulares || []).flatMap((t) => [...toks(t.nombre.split(',')[0])]));
  // el identificador corto (mena-malaga, columna…) recoge el nombre popular que usan las guías
  const n = new Set([...toks(h.nombre), ...toks(h.slug.replace(/-/g, ' ').replace(new RegExp(' ' + h.ciudad + '$'), ''))]);
  // nombre o alias: 3 · advocación de un titular (la guía rotula «PAZ», «PRIMER DOLOR»…): 2 · sede: 1
  let s = 0; for (const t of a) { if (n.has(t)) s += 3; else if (tit.has(t)) s += 2; else if (b.has(t)) s += 1; }
  // una palabra distintiva que solo encaja en el nombre de OTRA hermandad («DOLORES (Alcolea)» no es «Los Dolores»)
  const otra = OTRAS.get(h.ciudad);
  for (const t of a) if (!n.has(t) && !tit.has(t) && !b.has(t) && otra && otra.has(t)) s -= 2;
  // nombre completo contenido en la cabecera, como palabras enteras («MISERICORDIA» no contiene a «Rico»)
  if ((' ' + norm(cab) + ' ').includes(' ' + norm(h.nombre).replace(/^(la|el|los|las) /, '') + ' ')) s += 4;
  return s;
}

// ---------- Málaga: horas oficiales de la Agrupación (Horarios_ACC) ----------
// Cada ficha trae el nombre oficial completo, las horas de SALIDA, TRIBUNA, TORRE SUR, CATEDRAL y ENCIERRO y el
// itinerario completo. Se empareja con la hermandad de la misma jornada por nombre, titulares y sede (asignación única).
const ETIQ = { salida: 'Salida', tribuna: 'Tribuna', torre_sur: 'Torre Sur', catedral: 'Catedral', encierro: 'Encierro' };
const minutos = (h) => { const [a, b] = String(h).split(':').map(Number); return (a < 6 ? a + 24 : a) * 60 + b; };
function puntuarFicha(h, cab) {
  const a = toks(cab), nom = toks(h.nombre), ali = toks(h.slug.replace(/-/g, ' ').replace(/ malaga$/, ''));
  const tit = new Set((h.titulares || []).flatMap((t) => [...toks(t.nombre)])), sede = toks(h.sede);
  let s = 0; for (const t of a) { if (nom.has(t) || ali.has(t)) s += 3; if (tit.has(t)) s += 1; if (sede.has(t)) s += 1; }
  // apodo entre paréntesis en la ficha: (Pollinica), (Servitas), (RR.CC. Fusionadas)…
  const ap = (cab.match(/\(([^)]+)\)/g) || []).map((x) => norm(x));
  if (ap.some((x) => x.includes(norm(h.nombre)) || norm(h.nombre).includes(x))) s += 6;
  return s;
}
function emparejarFichas(fichas, hs) {
  const pares = [];
  for (const f of fichas) {
    const dia = DIA[f.dia];
    for (const h of hs.filter((h) => h.dia === dia)) pares.push([f, h, puntuarFicha(h, f.cabecera)]);
  }
  pares.sort((x, y) => y[2] - x[2]);
  const usadaF = new Set(), usadaH = new Set(), res = [];
  for (const [f, h, s] of pares) {
    if (s < 3 || usadaF.has(f) || usadaH.has(h.slug)) continue;
    usadaF.add(f); usadaH.add(h.slug); res.push([f, h, s]);
  }
  return { res, sueltas: fichas.filter((f) => !usadaF.has(f)) };
}
// Pone las horas oficiales en los puntos de la rejilla (Salida, Tribuna, Torre Sur, Catedral, Encierro); si la rejilla no
// tiene ese punto, lo añade en su sitio por orden horario. Devuelve cuántas horas puso o corrigió.
function horasEnRejilla(pts, horas) {
  let n = 0;
  for (const [k, et] of Object.entries(ETIQ)) {
    const v = horas[k]; if (!v || !v.length) continue;
    const hora = k === 'encierro' ? v[v.length - 1] : v[0];
    const re = new RegExp('^' + et + '$', 'i');
    const idx = k === 'encierro' ? pts.map((p) => re.test(p.lugar)).lastIndexOf(true) : pts.findIndex((p) => re.test(p.lugar));
    if (idx >= 0) { if (pts[idx].hora !== hora) { pts[idx].hora = hora; n++; } continue; }
    const m = minutos(hora);
    let pos = pts.findIndex((p) => minutos(p.hora || p.fila) > m);
    if (pos < 0) pos = pts.length;
    pts.splice(pos, 0, { fila: hora, lugar: et, hora }); n++;
  }
  return n;
}
// Itinerario completo de la ficha (sin rejilla): horas de salida y encierro en el primer y último punto, catedral en la
// estación de penitencia y tribuna / torre sur en «Tribuna Principal» / «Torre Sur» si aparecen en la lista.
function horasEnLista(pts0, horas) {
  const pts = pts0.map((p) => ({ ...p }));
  const sal = horas.salida && horas.salida[0];
  if (sal) { const s = pts.find((p) => p.salida && p.hora === sal) || pts[0]; s.hora = sal; }
  for (const p of pts) delete p.salida;
  const pon = (re, h) => { const p = pts.find((p) => re.test(p.lugar)); if (p && h) p.hora = h; };
  pon(/Tribuna Principal/i, horas.tribuna && horas.tribuna[0]);
  pon(/Torre Sur/i, horas.torre_sur && horas.torre_sur[0]);
  const cat = pts.find((p) => p.catedral); if (cat && horas.catedral && horas.catedral[0]) cat.hora = horas.catedral[0];
  const e = horas.encierro; if (e && e.length && pts.length) pts[pts.length - 1].hora = e[e.length - 1];
  return pts;
}

// ---------- Limpieza de etiquetas basura (celdas combinadas, rótulos, horas pegadas) ----------
const SUELTAS = /^(de|del|la|las|los|el|y|e|san|santa|sta\.?|s\.|pl\.?|pza\.?|p\.|c\.|c\/|calle|plaza|avda\.?|av\.?|avd|cruz|gu[ií]a|-|·)$/i;
const ROTULOS = /^(cruz de gu[ií]a|fin(al)? del?( cortejo)?|fin(al)? de cortejo|gu[ií]a|cortejo)$/i;
const CONECTOR = /\s(de|del|de la|de los|de las|y|san|santa)$/i;
const HORA_RE = /\(?(?<!\d)([01]?\d|2[0-4])[:.]([0-5]\d)(?!\d)\s*(?:h\b|horas\b)?\)?|\((\d{1,2}),(\d{2})\)/g;
function limpiarLugar(ciudad, l0, plazaConHora) {
  let l = String(l0 || '');
  l = l.replace(/\s*ITINERARIOS\s*\d*\s*/g, '').replace(/([a-záéíóúñ])\d{1,3}\s+([a-záéíóúñ])/g, '$1$2').replace(/^\d{1,3}\s+(?=[A-ZÁÉÍÓÚÑ])/, '');
  // texto espaciado letra a letra con la hora dentro («. S a l id a o 1 7: 2 0»): se junta antes de buscar horas
  const tk0 = l.trim().split(/\s+/);
  if (tk0.filter((t) => /^\p{L}$/u.test(t)).length >= 3 && tk0.filter((t) => t.length <= 2).length / tk0.length >= 0.6 && /\d/.test(l))
    l = tk0.join('').replace(/^[.·]+/, '').replace(/^(Salida|Entrada)o(?=\d)/i, '$1 ').replace(/(\d)(?=\d{1,2}:)/, '$1');
  const horas = new Set();
  l = l.replace(HORA_RE, (m, a, b, c, d) => { horas.add(a != null ? `${a}:${b}` : `${c}:${d}`); return ' '; });
  l = l.replace(/\(\s*\)/g, ' ').replace(/\(\s*(Venia)\s*\)/gi, '($1)').replace(/\s+/g, ' ').trim().replace(/^[-–/·,.\s]+|[-–/·,\s]+$/g, '').trim();
  // texto espaciado letra a letra («A l m i ra n t e»)
  const tk = l.split(' ');
  if (tk.filter((t) => /^\p{L}$/u.test(t)).length >= 3 && tk.filter((t) => t.length <= 2).length / tk.length >= 0.5 && Math.max(...tk.map((t) => t.length)) <= 4)
    l = tk.join('').replace(/\.(?=\S)/g, '. ').replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, '$1 $2');
  // rótulo de jornada superpuesto («D DEE R ERSEUSRURRERCECCIÓCNIÓN»)
  if (tk.filter((t) => t.length === 1 && !/^[yeaoYEAO]$/.test(t)).length >= 2 && tk.some((t) => t.length >= 12 && t === t.toUpperCase())) return null;
  // frases repetidas por celdas combinadas («Campana Campana», «P. PALOS P. PALOS»)
  for (let i = 0; i < 3; i++) l = l.replace(/(^|\s)(\S+(?:\s\S+){0,3})\s\2(?=\s|$)/g, '$1$2');
  // paréntesis sueltos («Salida )»)
  if (!l.includes('(')) l = l.replace(/\s*\)\s*/g, ' ').trim();
  if (!l.includes(')')) l = l.replace(/\s*\(\s*$/g, '').trim();
  // cola minúscula pegada a un nombre en mayúsculas («JUDERÍA hy»)
  l = l.replace(/^([^a-záéíóúñ]+)\s[a-záéíóúñ]{1,2}$/, '$1');
  if (!/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(l)) return { lugar: '', horas };
  if (ROTULOS.test(l)) return { lugar: '', horas };
  // en Sevilla «PLAZA» es la de San Francisco (carrera oficial); en la rejilla del Consejo va en minúscula y con su hora en la
  // celda («Plaza 21:34», en rojo): sin esto se perdía (La Quinta Angustia, Los Javieres…). Un «Plaza» suelto sin hora sigue
  // siendo el primer renglón de un nombre partido o un rótulo. (plazaConHora: la hora va aparte, en las columnas copiadas a mano)
  if (SUELTAS.test(l) && !(ciudad === 'sevilla' && (l === 'PLAZA' || (/^plaza$/i.test(l) && (horas.size === 1 || plazaConHora))))) return { lugar: '', horas };
  return { lugar: l, horas };
}
// Nombres partidos en dos renglones de una misma celda que el texto solo no distingue de dos calles seguidas (los dos renglones
// en mayúscula): [primer renglón, segundo, texto unido]. Cada par, mirado en la página renderizada y en la capa de texto (25-nov):
// Canal Sur (SEVILLA 26.pdf) pp. 23, 31, 32, 49, 50, 51 y 81; rejilla del Consejo, p. 2 (La Misión, Bellavista).
// «Pl. España / (Torre Norte)» lleva el paréntesis impreso, que el lector perdía.
const UNIR = { sevilla: [
  ['Cardenal', 'Ilundain'], ['Avda. Manuel', 'Siurot'], ['Glorieta', 'Covadonga'], ['Pl. España', 'Torre Norte', 'Pl. España (Torre Norte)'],
  ['Pl. España', 'Torre Sur', 'Pl. España (Torre Sur)'], ['Doña María', 'Coronel'], ['Cardenal Carlos', 'Amigo'], ['Avda. Isabel la', 'Católica'],
  ['Paseo Cristóbal', 'Colón'], ['Fray Ceferino', 'González'], ['Jesús del Gran', 'Poder'], ['Santa María la', 'Blanca'],
  ['Adolfo Rodríguez', 'Jurado'], ['Francisco Carrión', 'Mejías'], ['Cristo de las Cinco', 'Llagas'], ['Almirante', 'Argandoña'],
] };
// Renglones que el lector pierde (un «Avda.» o un «Cruz» solos se toman por rótulos) y horas que lee como un lugar aparte:
// [hermandad, tramo, franja, lugar leído, lugar impreso, hora impresa]. Mirados en la página renderizada (25-nov):
// La Paz, Canal Sur p. 23 («Avda. / Constitución»); Siete Palabras, p. 51 («Jesús de la Vera / Cruz»); Bellavista, Consejo p. 2
// («Entrada / 1:45» en una celda).
const CORREGIR = [
  ['la-paz-sevilla', 'cruz de guía', '15:00', 'Constitución', 'Avda. Constitución'],
  ['la-paz-sevilla', 'palio', '16:00', 'Constitución', 'Avda. Constitución'],
  ['siete-palabras-sevilla', 'palio', '22:00', 'Jesús de la Vera', 'Jesús de la Vera Cruz'],
  ['bellavista-sevilla', 'palio', '1:30', 'Entrada', 'Entrada', '1:45'],
  // («Santa» suelto se tira como rótulo, SUELTAS; Consejo p. 2, cruz de Bellavista, franja 20:30: «Santa / Margarita»)
  ['bellavista-sevilla', 'cruz de guía', '20:30', 'Margarita', 'Santa Margarita'],
  // El Cerro, Canal Sur p. 40, franja 22:30: las dos celdas dicen «Avda. Ramón y Cajal»; el texto de la cruz desborda su celda y
  // el lector pegaba su «Cajal» al principio de la del palio
  ['el-cerro-sevilla', 'cruz de guía', '22:30', 'Avda. Ramón y', 'Avda. Ramón y Cajal'],
  ['el-cerro-sevilla', 'palio', '22:30', 'CajalAvda. Ramón y Cajal', 'Avda. Ramón y Cajal'],
  // La Borriquita, Canal Sur p. 22, cruz, franja 16:30: «P. SAN MIGUEL / (16,41)» en dos renglones; el lector perdía el paréntesis y la
  // hora se quedaba pegada al nombre (sin hora, y sin la Puerta de San Miguel en el plano)
  ['la-borriquita-sevilla', 'cruz de guía', '16:30', 'P. SAN MIGUEL 16,41', 'P. SAN MIGUEL', '16:41'],
  // Cristo de la Corona, Consejo p. 2, cruz: «Salida (Pta / del Perdón)» (19:00) y «Entrada / (Pta del / Perdón)» (23:00). El lector
  // quita el «)» del último renglón (lo toma por un paréntesis suelto) y, en la entrada, también el «(»; solo cambia el texto
  ['cristo-de-la-corona-sevilla', 'cruz de guía', '19:00', 'Salida (Pta del Perdón', 'Salida (Pta del Perdón)'],
  ['cristo-de-la-corona-sevilla', 'cruz de guía', '23:00', 'Entrada Pta del Perdón', 'Entrada (Pta del Perdón)'],
];
function corregir(slug, k, pts) {
  let n = 0;
  for (const [s, t, fila, leido, bueno, hora] of CORREGIR) {
    if (s !== slug || t !== k) continue;
    const p = pts.find((q) => q.fila === fila && q.lugar === leido);
    if (!p) { console.warn('CORREGIR: no encuentro', s, t, fila, leido); continue; }
    p.lugar = bueno; if (hora && !p.hora) p.hora = hora; n++;
  }
  return n;
}
function limpiar(ciudad, pts, aMano) {
  const out = [];
  let quitados = 0, horasRescatadas = 0;
  for (const p0 of pts) {
    // (en las columnas copiadas a mano, todo lo que queda es lo impreso: también un «Plaza» sin hora, como el del palio de El
    // Dulce Nombre, cuya hora impresa es una errata)
    const r = limpiarLugar(ciudad, p0.lugar, !!p0.hora || !!aMano);
    // una hora suelta en la fila de abajo de una «Salida» sin hora es la de esa salida (Torreblanca: «Salida» / «16:45», comprobado
    // en la p. 2 de la rejilla del Consejo; Torreblanca va ahora copiada a mano, en A_MANO)
    const ant = out[out.length - 1];
    if (r && !r.lugar && r.horas.size === 1 && ant && !ant.hora && out.length === 1 && /^(salida|sale)$/i.test(ant.lugar)) { ant.hora = [...r.horas][0]; horasRescatadas++; quitados++; continue; }
    if (!r || !r.lugar) { quitados++; continue; }
    const p = { ...p0, lugar: r.lugar };
    if (!p.hora && r.horas.size === 1) { p.hora = [...r.horas][0]; horasRescatadas++; }
    // nombre partido en dos renglones: «Alameda de» + «Hércules», y también con el artículo en minúscula: «Javier Lasso de» +
    // «la Vega», «Santa Ángela de» + «la Cruz» (Sevilla, Canal Sur), «Camino de» + «los Toros» (rejilla del Consejo); o con el corte
    // antes del «de», que deja el segundo renglón en minúscula: «Parque Sierra» + «de Aroche» (Consejo), «Hospital San Juan» +
    // «de Dios» (Canal Sur)
    const prev = out[out.length - 1];
    const sigue = /^[A-ZÁÉÍÓÚÑ]/.test(p.lugar) || (prev && /\sde$/i.test(' ' + prev.lugar) && /^(el|la|los|las)\s+[A-ZÁÉÍÓÚÑ]/.test(p.lugar));
    const cola = /^(de|del)\s+((el|la|los|las)\s+)?[A-ZÁÉÍÓÚÑ]/.test(p.lugar);
    const par = prev && prev.fila && prev.fila === p.fila && !(prev.hora && p.hora) && (UNIR[ciudad] || []).find(([a, b]) => prev.lugar === a && p.lugar === b);
    if (par) { prev.lugar = par[2] || par[0] + ' ' + par[1]; if (!prev.hora && p.hora) prev.hora = p.hora; continue; }
    if (prev && prev.fila && prev.fila === p.fila && ((CONECTOR.test(' ' + prev.lugar) && sigue) || cola) && !/^(calle|c\/|plaza|pza|pl\.|avda|av\.|salida|entrada|encierro|carrera|catedral|campana)/i.test(p.lugar) && !(prev.hora && p.hora)) {
      prev.lugar += ' ' + p.lugar; if (!prev.hora && p.hora) prev.hora = p.hora; continue;
    }
    out.push(p);
  }
  return { pts: out, quitados, horasRescatadas };
}

// Columnas que la rejilla lee juntas (cabeceras pegadas): las primeras «filas» puntos son de una hermandad concreta (slug) y el
// resto sigue como columna aparte. Cada caso, con su página del PDF.
// · Granada, Viernes Santo, «El Llamador» 2026 (GRANADA 26.pdf), p. 32: la columna «TRES TARDE» (Santo Domingo) va de 13:30 a 16:00,
//   «SALE (13:45)» … «ENTRA»; en la fila de las 16:00 la «SALIDA» es de la columna vecina. Es la Soledad de la Humildad (p. 30).
const PARTIR = [
  { ciudad: 'granada', dia: 'VIERNES SANTO', cabecera: 'TRES TARDE ESCOLAPIOS FERROVIARIOS', filas: 6, slug: 'soledad-de-nuestra-senora-humildad-granada',
    lugares: { SALE: 'SALIDA', 'ENTRA SALIDA': 'ENTRA' }, resto: { cabecera: 'ESCOLAPIOS FERROVIARIOS', lugares: { 'ENTRA SALIDA': 'SALIDA' } } },
];
function partir(ciudad, cols) {
  const res = [];
  for (const c of cols) {
    const p = PARTIR.find((x) => x.ciudad === ciudad && x.dia === c.dia && x.cabecera === c.cabecera);
    if (!p) { res.push(c); continue; }
    const pon = (pts, l) => pts.map((q) => (l[q.lugar] ? { ...q, lugar: l[q.lugar] } : q));
    res.push({ ...c, cabecera: c.cabecera, slug: p.slug, puntos: pon(c.puntos.slice(0, p.filas), p.lugares) });
    const resto = pon(c.puntos.slice(p.filas - 1), p.resto.lugares);
    res.push({ ...c, cabecera: p.resto.cabecera, puntos: resto.slice(resto[0].lugar === 'SALIDA' ? 0 : 1) });
  }
  return res;
}

// ---------- Sevilla: rejilla del Consejo («Itinerario SS Sevilla 2026 2.pdf») ----------
// Cada hermandad ocupa un bloque de columnas que empieza por su CRUZ DE GUÍA, con el nombre alineado a la izquierda del bloque.
// El lector da a cada subcolumna el nombre que la cubre, y el palio o el paso, a la derecha del bloque, salía con el nombre de
// la hermandad siguiente o con los dos («A · B»): La Amargura se quedaba con el palio de La Estrella, Redención con el de San
// Pablo, Bellavista con el paso de La Misión… (comprobado sobre el PDF, p. ej. la p. 6). Aquí:
// · el paso o el palio es de la hermandad de la cruz de guía que lo precede en la página;
// · una cruz de guía con dos nombres es del que no es la hermandad anterior («Jesús Despojado · La Hiniesta», tras el bloque
//   de Jesús Despojado, es La Hiniesta);
// · la primera columna de una página sin cruz delante (su cruz no se leyó) se descarta, porque no se sabe de quién es;
// · dos bloques seguidos con el mismo rótulo son dos hermandades cuyos nombres salen pegados en un renglón («Pasión y Muerte
//   Cristo de la Corona…», «Santa Genoveva Santa Marta…»): si el rótulo trae los nombres de dos hermandades de la ciudad, el
//   primer bloque es el de la que va primero (a la izquierda) y el segundo el de la otra; si no, se descartan los dos.
const NOMBRES_SEV = D.hermandades.filter((h) => h.ciudad === 'sevilla').map((h) => ({ nombre: h.nombre, n: norm(h.nombre).replace(/^(la|el|los|las) /, '') })).filter((x) => x.n.length >= 5);
function nombresPegados(rotulo, cuantos) {
  const t = ' ' + norm(rotulo) + ' ';
  const v = NOMBRES_SEV.map((x) => ({ ...x, i: t.indexOf(' ' + x.n + ' ') })).filter((x) => x.i >= 0)
    .filter((x, _, a) => !a.some((y) => y !== x && y.n.length > x.n.length && y.n.includes(x.n))).sort((a, b) => a.i - b.i);
  return v.length === cuantos ? v.map((x) => x.nombre) : null;
}
function bloquesConsejo(cols) {
  const porPag = new Map(), res = [], fuera = [];
  for (const c of cols) { if (!porPag.has(c.pagina)) porPag.set(c.pagina, []); porPag.get(c.pagina).push(c); }
  for (const [pag, cs] of porPag) {
    const bloques = []; let prev = null;
    for (const c of cs) {
      if (/cruz/.test(c.sub)) {
        const partes = c.cabecera.split(' · ');
        const nom = partes.length > 1 && prev && partes.includes(prev.nom) ? partes.filter((x) => x !== prev.nom).join(' · ') : c.cabecera;
        prev = { nom, cols: [{ ...c, cabecera: nom }] }; bloques.push(prev);
      } else if (prev) prev.cols.push({ ...c, cabecera: prev.nom });
      else fuera.push(`p. ${pag}, ${c.sub} rotulado «${c.cabecera}»: sin cruz de guía delante`);
    }
    const veces = {}; for (const b of bloques) veces[b.nom] = (veces[b.nom] || 0) + 1;
    const reparto = {}; for (const nom of Object.keys(veces)) if (veces[nom] > 1) reparto[nom] = nombresPegados(nom, veces[nom]);
    for (const b of bloques) {
      if (veces[b.nom] === 1) { res.push(...b.cols); continue; }
      const r = reparto[b.nom];
      if (!r) { fuera.push(`p. ${pag}, bloque «${b.nom}»: ${veces[b.nom]} cruces de guía con el mismo nombre`); continue; }
      const nuevo = r.shift(); res.push(...b.cols.map((c) => ({ ...c, cabecera: nuevo })));
    }
  }
  return { cols: res, fuera };
}
// Sevilla: columna leída junto con la vecina (celdas pegadas: «Salida 20:59 Alberto», «Doña Guiomar Entrada») o columna única con
// la cruz y el palio juntos (vísperas de Canal Sur: «Entrada», «Emilia Barral», «Entrada palio»): una segunda salida, dos entradas
// o dos salidas en un mismo punto. Solo vale si la hermandad no tiene otra columna limpia para ese papel. (Un lugar repetido en dos
// renglones seguidos, «Entrada (1:45)» en las franjas de 1:30 y 2:00, no cuenta.)
const mezclada = (pts) => {
  const v = pts.filter((p, i) => !i || p.lugar !== pts[i - 1].lugar);
  return v.some((p, i) => i > 0 && /\b(salida|sale)\b/i.test(p.lugar)) || v.filter((p) => /\b(entrada|entra)\b/i.test(p.lugar)).length > 1 || v.some((p) => (p.lugar.match(/\bsalida\b/gi) || []).length > 1);
};
// hora de salida de una columna (la exacta si la hay; si no, la franja), para comprobar que la cruz de guía sale antes que sus pasos
function salidaDe(ciudad, pts) {
  const p = pts[0]; if (!p) return null;
  const r = limpiarLugar(ciudad, p.lugar), h = p.hora || (r && r.horas.size ? [...r.horas][0] : '') || p.fila;
  return h && /^\d{1,2}:\d{2}$/.test(h) ? minutos(h) : null;
}
// Columnas que el lector mezcla con la vecina, copiadas a mano de la rejilla, celda a celda ([franja, lugar, hora exacta]).
// · Huelva, «El Llamador» 2026 (HUELVA 26.pdf): todas las hermandades, en tools/itinerarios/huelva-2026-llamador.json (30-nov), que se
//   añaden abajo. El lector pegaba columnas en todas las páginas (la cabecera «CRUZ DE / GUÍA» va en dos renglones): mezclaba la
//   cruz de guía y el paso, y a veces la columna de la hermandad vecina («Plaza San Salida Barrio Obrero Pedro»). Hasta el 30-nov
//   solo iban a mano las cuatro del Jueves Santo (p. 26, 25-nov), con las mismas celdas que ahora (el paso de La Buena Muerte, «PASO
//   VIRGEN», iba como «palio»). Los Judíos: su «Salida (20.30)» está
//   en la fila de las 19:30 y las dos celdas siguientes van una franja por delante; la hora es la buena (cuadra con el palio, que
//   sale 50 min después, pasa por la carrera oficial 55 min después y entra 60 min después). build.mjs reparte esas franjas por
//   distancia (ver DECISIONS, 30-nov). Desde el 1-dic, las horas exactas de salida, carrera oficial y entrada son las del Consejo
//   (abajo, huelva-2026-consejo.json).
const A_MANO = {
  // · Sevilla, Sábado de Pasión, rejilla del Consejo (Itinerario SS Sevilla 2026 2.pdf), p. 2: la página tiene dos escalas de horas,
  //   la del Viernes de Dolores a la izquierda (de 17:30 a 2:00, 18 filas) y la del Sábado de Pasión a la derecha (de 15:00 a 1:30,
  //   22 filas más estrechas). El lector usó la de la izquierda para todo: las franjas del Sábado de Pasión iban de 2 h 30 min a 30 min
  //   tarde y los nombres partidos entre dos filas. Por eso la cruz de Padre Pío (15:10, que sí es suya: columna «CRUZ DE GUÍA» de
  //   Padre Pío, fila de las 15:00) salía más de tres horas antes que su palio (leído en la franja de las 18:30; es la de las 16:00).
  //   Las columnas de Canal Sur (SEVILLA 26.pdf, p. 14) son una por
  //   hermandad: la cruz de guía, con la recogida del palio en rojo; coinciden calle a calle con las cruces de aquí. El «paso» de
  //   Divino Perdón y el de San José Obrero eran esas columnas de Canal Sur mal leídas (cruz de guía, no paso): se quitan.
  //   Torreblanca: la «Salida 16:45» es de su cruz de guía (aquí, fila de las 16:30; en Canal Sur, «Salida (16:45)» en su columna).
  'padre-pio-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 2, fuente: 'cgh', tramos: {
    'cruz de guía': [['15:00', 'Salida', '15:10'], ['15:30', 'Doctora'], ['16:00', 'Puebla del Río'], ['16:30', 'Doña Francisquita'], ['17:00', 'Doña Francisquita'], ['17:30', 'Puerto de la Mora'], ['18:00', 'Calatayud'], ['18:30', 'Ntra. Sra. Dolores'], ['19:00', 'Párroco A. Gómez Villa.'], ['19:30', 'Párroco A. Gómez Villa.'], ['20:00', 'Galicia'], ['20:30', 'Coimbra'], ['21:00', 'Avda. Gavilanes'], ['21:30', 'Doña Francisquita'], ['22:00', 'Doña Francisquita'], ['22:30', 'Ronda Padre Pío'], ['23:00', 'Carrión de los Céspedes'], ['23:30', 'Puebla de Cazalla'], ['0:00', 'Castillo de las Guardas'], ['0:30', 'Entrada']],
    palio: [['16:00', 'Salida'], ['16:30', 'Avda. La Plata'], ['17:00', 'Doña Francisquita'], ['17:30', 'Doña Francisquita'], ['18:00', 'Puerto de Piedrafita'], ['18:30', 'Fco Carrera Iglesias'], ['19:00', 'Afán de Ribera'], ['19:30', 'Ntra. Sra. Dolores'], ['20:00', 'Párroco A. Gómez Villa.'], ['20:30', 'Galicia'], ['21:00', 'Lisboa'], ['21:30', 'Coimbra'], ['22:00', 'Doña Francisquita'], ['22:30', 'Avda. Plata'], ['23:00', 'Ronda de Padre Pío'], ['23:30', 'Carrión de los Céspedes'], ['0:00', 'Puebla de Cazalla'], ['0:30', 'Castillo de las Guardas'], ['1:00', 'Ronda Padre Pío'], ['1:30', 'Entrada']],
  }, nomina: { palio: { Entrada: '1:30' } },
  pendiente: ['Hora exacta de salida del palio: la rejilla del Consejo (p. 2) solo da la franja de las 16:00, su Nómina de vísperas solo la de la cofradía (15:10, la de la cruz de guía) y Canal Sur (p. 14) no la trae.'] },
  'dolores-de-torreblanca-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 2, fuente: 'cgh', tramos: {
    'cruz de guía': [['16:30', 'Salida', '16:45'], ['17:00', 'Pl. Platanero'], ['17:30', 'Álamo'], ['18:00', 'Encina'], ['18:30', 'Torresquevedo'], ['19:00', 'Torresquevedo'], ['19:30', 'Torrebermeja'], ['20:00', 'Torres Naharro'], ['20:30', 'Torrenueva'], ['21:00', 'Torredonjimeno'], ['21:30', 'Torrecuadrada'], ['22:00', 'Torres del Río'], ['22:30', 'Torrescarcela'], ['23:00', 'Torrelaguna'], ['23:30', 'Torremegía'], ['0:00', 'Pl. Salvador Valverde'], ['0:30', 'Cedro'], ['1:00', 'Entrada']],
    palio: [['17:30', 'Salida', '17:45'], ['18:00', 'Pl. Platanero'], ['18:30', 'Pl. Platanero'], ['19:00', 'Pl. Acacias'], ['19:30', 'Pino'], ['20:00', 'Torresquevedo'], ['20:30', 'Torrellana'], ['21:00', 'Torres Naharro'], ['21:30', 'Torres Naharro'], ['22:00', 'Torrenueva'], ['22:30', 'Torrelaguna'], ['23:00', 'Torrecuadrada'], ['23:30', 'Torregrosa'], ['0:00', 'Torrescarcela'], ['0:30', 'Torregorda'], ['1:00', 'Acedo'], ['1:30', 'J. M. S. Román'], ['1:30', 'Entrada', '2:15']],
  } },
  // (Alcosa en la rejilla del Consejo; «Divino Perdón» en Canal Sur)
  'divino-perdon-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 2, fuente: 'cgh', tramos: {
    'cruz de guía': [['17:30', 'Salida'], ['18:00', 'Carmen Conde'], ['18:30', 'Pintor Alfonso Grosso'], ['19:00', 'Avda. Ciudad de Chiva'], ['19:30', 'Avda. Ciudad de Chiva'], ['20:00', 'Ciudad de Alfafar'], ['20:30', 'Ciudad de Paterna'], ['21:00', 'Ontur'], ['21:30', 'Pl. Zocodover'], ['22:00', 'Avda. Ciudad de Chiva'], ['22:30', 'Pl. Obradoiro'], ['23:00', 'Avda. Ciudad de Chiva'], ['23:30', 'Emilia Barral'], ['0:00', 'Entrada']],
    palio: [['18:00', 'Salida', '18:15'], ['18:30', 'Carmen Conde'], ['19:00', 'Carmen Conde'], ['19:30', 'Pintor Alfonso Grosso'], ['20:00', 'Avda. Ciudad de Chiva'], ['20:30', 'Avda. Ciudad de Chiva'], ['21:00', 'Parroquia'], ['21:30', 'Ciudad de Paterna'], ['22:00', 'Ontur'], ['22:30', 'Pl. Zocodover'], ['23:00', 'Ciudad de Chivas'], ['23:30', 'Pl. Obradoiro'], ['0:00', 'Avda. Ciudad de Chiva'], ['0:30', 'Emilia Barral'], ['1:00', 'Entrada']],
  }, nomina: { 'cruz de guía': { Salida: '17:30' }, palio: { Entrada: '1:00' } } },
  'san-jose-obrero-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 2, fuente: 'cgh', tramos: {
    'cruz de guía': [['17:00', 'Salida', '16:55'], ['17:30', 'Antonio Filpo Rojas'], ['18:00', 'Venecia'], ['18:30', 'Joaquín Morales y T.'], ['19:00', 'Mateos'], ['19:30', 'Sol'], ['20:00', 'María Auxiliadora'], ['20:30', 'Carretera de Carmona'], ['21:00', 'Jabugo'], ['21:30', 'Mamá Margarita'], ['22:00', 'José María de Mena'], ['22:30', 'Arroyo'], ['23:00', 'Luis Álvarez Duarte'], ['23:30', 'Nicasio Gallego'], ['0:00', 'Entrada']],
    palio: [['17:30', 'Salida', '17:35'], ['18:00', 'Antonio Filpo Rojas'], ['18:30', 'Venecia'], ['19:00', 'Arroyo'], ['19:30', 'Mateos'], ['20:00', 'Cristo de las Cinco Llagas'], ['20:30', 'Madre Isabel de la Trinidad'], ['21:00', 'Carretera de Carmona'], ['21:30', 'San Juan Bosco'], ['22:00', 'Pinta'], ['22:30', 'Maestro Góm. Zarzuela'], ['23:00', 'Vicente Alanís'], ['23:30', 'Guanahaní'], ['0:00', 'Luis Álvarez Duarte'], ['0:30', 'Iriarte'], ['1:00', 'Entrada', '0:50']],
  } },
  //   La Milagrosa (misma página, última hermandad; 30-nov): se usaba la columna única de Canal Sur (p. 14), que es la cruz de guía con
  //   la recogida del palio en rojo («Entrada (22:40)», «Fernández de Ribera», «Entrada palio»): el plano la dibujaba como un solo
  //   paso que entraba y volvía a salir. El Consejo trae sus dos columnas, «CRUZ DE GUÍA» y «PALIO». Copiada celda a celda de la capa
  //   de texto (cada renglón con su posición en la página) y cotejada con la página a 400 ppp: coinciden en todas las celdas. La cruz
  //   coincide calle a calle con la columna de Canal Sur.
  'la-milagrosa-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 2, fuente: 'cgh', tramos: {
    'cruz de guía': [['16:30', 'Salida'], ['17:00', 'Avda. Ciudad Jardín'], ['17:30', 'Antonio de Nebrija'], ['18:00', 'Almotamid'], ['18:30', 'Arzobispo Salcedo'], ['19:00', 'Gran Plaza'], ['19:30', 'Eduardo Dato'], ['20:00', 'San Juan de Dios'], ['20:30', 'Espinosa y Cárcel'], ['21:00', 'Villegas Marmolejo'], ['21:30', 'Parque García Lorca'], ['22:00', 'Fernández de Ribera'], ['22:30', 'Avda. Ciudad Jardín'], ['23:00', 'Entrada', '22:40']],
    palio: [['17:00', 'Salida', '17:10'], ['17:30', 'Avda. Ciudad Jardín'], ['18:00', 'Cardenal Rod. de Castro'], ['18:30', 'Antonio de Nebrija'], ['19:00', 'Almotamid'], ['19:30', 'Alfonso XI'], ['20:00', 'Eduardo Dato'], ['20:30', 'San Juan de Dios'], ['21:00', 'San Juan de Dios'], ['21:30', 'Santa María Mazzarello'], ['22:00', 'Villegas y Marmolejo'], ['22:30', 'Parque Fed. García Lorca'], ['23:00', 'Marqués de Nervión'], ['23:30', 'Fernández de Ribera'], ['0:00', 'Entrada']],
  }, nomina: { 'cruz de guía': { Salida: '16:30' }, palio: { Entrada: '0:00' } } },
  //   «nomina»: horas que la rejilla no trae y sí la Nómina de vísperas del Consejo (NOMINA_VISPERAS, abajo), que da para cada
  //   cofradía «Salida» y «Entrada». Su salida es la de la cruz de guía y su entrada la del último paso: lo confirman las que la rejilla
  //   sí trae (Padre Pío 15:10, Torreblanca 16:45 y 2:15, San José Obrero 16:55 y 0:50, Pino Montano 17:45 y 2:20).
  // · Sevilla, Viernes de Dolores, rejilla del Consejo, p. 2 (mitad izquierda, escala de 17:30 a 2:00): Pino Montano. El lector la
  //   rotulaba Sábado de Pasión, le daba como «paso» la columna de Bendición y Esperanza, pegaba el texto espaciado letra a letra
  //   («Caminodelos Toros», «Corraldel Agua»), partía «Travesía Ntra. Sra. / Consolación» y perdía la «Entrada 1:20» de la cruz.
  //   Copiada dos veces por separado, celda a celda, a 400-600 ppp; las dos copias coinciden (25-nov).
  'pino-montano-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 2, fuente: 'cgh', tramos: {
    'cruz de guía': [['17:30', 'Salida', '17:45'], ['18:00', 'Pl. Ramón Rueda'], ['18:30', 'Sembradores'], ['19:00', 'Estrella Agena'], ['19:30', 'Camino de los Toros'], ['20:00', 'Corral del Agua'], ['20:30', 'Corral de la Encarnación'], ['21:00', 'Corral del Acabose'], ['21:30', 'Mar de Alborán'], ['22:00', 'Travesía Ntra. Sra. Consolación'], ['22:30', 'Viñadores'], ['23:00', 'Impresores'], ['23:30', 'Esparteros'], ['0:00', 'Alfareros'], ['0:30', 'Alfareros'], ['1:00', 'Entrada', '1:20']],
    palio: [['18:30', 'Salida'], ['19:00', 'Pl. Ramón Rueda'], ['19:30', 'Agricultores'], ['20:00', 'Estrella Agena'], ['20:30', 'Camino de los Toros'], ['21:00', 'Parque Sierra de Aroche'], ['21:30', 'Corral de la Encarnación'], ['22:00', 'Corral del Acabose'], ['22:30', 'Mar de Alborán'], ['23:00', 'Travesía Ntra. Sra. Consolación'], ['23:30', 'Mar Egeo'], ['0:00', 'Viñadores'], ['0:30', 'Soladores'], ['1:00', 'Charolistas'], ['1:30', 'Alfareros'], ['2:00', 'Entrada', '2:20']],
  } },
  // · Sevilla, Sábado Santo, Canal Sur (SEVILLA 26.pdf), p. 81: El Santo Entierro, «CRUZ DE GUÍA» y «DUELO». El lector juntó las dos
  //   columnas en una (dos «Salida», horas que retrocedían) y el plano la usaba como paso. La rejilla del Consejo (p. 18) da las
  //   mismas calles y horas.
  'el-santo-entierro-sevilla': { pdf: 'SEVILLA 26.pdf', pagina: 81, tramos: {
    'cruz de guía': [['18:30', 'Salida', '18:45'], ['19:00', 'CAMPANA', '19:03'], ['19:30', 'PLAZA', '19:43'], ['20:00', 'P. SAN MIGUEL', '20:09'], ['20:30', 'PALOS', '20:28'], ['21:00', 'Hernando Colón'], ['21:30', 'Tetuán'], ['22:00', 'Alfonso XII'], ['22:30', 'Entrada']],
    paso: [['19:00', 'Salida', '19:15'], ['19:30', 'CAMPANA', '19:43'], ['20:00', 'PLAZA', '20:23'], ['20:30', 'P. SAN MIGUEL', '20:49'], ['21:00', 'PALOS', '21:08'], ['21:30', 'Alemanes'], ['22:00', 'Hernando Colón'], ['22:30', 'O´Donnell'], ['23:00', 'Entrada']],
  } },
  // · Sevilla, rejilla del Consejo (Itinerario SS Sevilla 2026 2.pdf): columnas que el lector mezclaba con la vecina o leía con
  //   otra escala de horas, copiadas dos veces por separado, celda a celda (una sobre la imagen a 400 ppp; otra sobre la capa de
  //   texto, comprobada en recortes a 600 ppp). Las dos copias coinciden en todas las celdas (26-nov):
  //   · Redención, p. 6: el palio salía con trozos de las celdas vecinas («17:05 Lasso Vega», «Argote de MolinaPl.», sin la Plaza
  //     de las 18:26). La cruz se tomaba de Canal Sur (p. 31), que da otro camino hasta la Campana (Encarnación, Aponte, Jesús del
  //     Gran Poder); el Consejo pone Pl. San Pedro, Orfila y Trajano. Se sigue al Consejo, como en el palio.
  //   · El Dulce Nombre y Los Javieres, p. 8: perdían la Plaza y llevaban texto pegado («Argote de MolinaP.»); el palio de Los
  //     Javieres tomaba como hora de salida la de la Campana de su cruz (20:44): su «Salida» va sin hora. En el palio de El Dulce
  //     Nombre está impreso «Plaza 20:26», entre Campana 21:49 y S. Miguel 22:51: es una errata (la cruz de Los Estudiantes, que va
  //     detrás, pone «Plaza 22:26»). Se deja sin hora exacta, solo con su franja.
  //   · La Quinta Angustia, p. 12: el paso perdía «Plaza 21:34»; la cruz es la misma que la de Canal Sur (p. 60).
  //   · Los Gitanos, p. 14: la cruz llevaba trozos del palio pegados, franjas que no existen (2:25, 5:25) y dos calles después de
  //     la Entrada; el palio se tomaba de Canal Sur (p. 67), con las mismas calles y horas.
  //   · La Resurrección, p. 18: el bloque tiene su propia escala (de 8:30 a 17:30) y el lector usó la de la izquierda (de 12:00 a
  //     22:00); solo se leía la cruz, y rota. Ahora van la cruz y el palio.
  'los-gitanos-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 14, fuente: 'cgh', tramos: {
    'cruz de guía': [['2:30', 'Salida'], ['3:00', 'Pl. San Román'], ['3:30', 'Doña María Coronel'], ['4:00', 'S. Ángela de la Cruz'], ['4:30', 'Encarnación'], ['5:00', 'Laraña'], ['5:30', 'Orfila'], ['6:00', 'Jesús del Gran Poder'], ['6:30', 'Campana', '6:32'], ['7:00', 'Plaza', '7:12'], ['7:30', 'San Miguel', '7:38'], ['8:00', 'Palos', '7:57'], ['8:30', 'Francos'], ['9:00', 'J. de las Tres Caídas'], ['9:30', 'Pl. Cristo de Burgos'], ['10:00', 'Escuelas Pías'], ['10:30', 'Pinto'], ['11:00', 'Entrada']],
    palio: [['4:00', 'Salida'], ['4:30', 'Pl. San Román'], ['5:00', 'Doña María Coronel'], ['5:30', 'S. Ángela de la Cruz'], ['6:00', 'Encarnación'], ['6:30', 'Laraña'], ['7:00', 'Jesús del Gran Poder'], ['7:30', 'Campana', '7:45'], ['8:00', 'Plaza', '8:25'], ['8:30', 'San Miguel', '8:51'], ['9:00', 'Palos', '9:10'], ['9:30', 'Argote de Molina'], ['10:00', 'Francos'], ['10:30', 'Cuesta del Rosario'], ['11:00', 'Boteros'], ['11:30', 'Pl. Cristo de Burgos'], ['12:00', 'Juan de Mesa'], ['12:30', 'Escuelas Pías'], ['13:00', 'Valle'], ['13:30', 'Entrada', '13:45']],
  } },
  'dulce-nombre-la-bofeta-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 8, fuente: 'cgh', tramos: {
    'cruz de guía': [['19:00', 'Salida', '19:22'], ['19:30', 'Cardenal Spínola'], ['20:00', 'Pl. Gavidia'], ['20:30', 'J. del Gran Poder'], ['21:00', 'Campana', '21:09'], ['21:30', 'Plaza', '21:46'], ['22:00', 'S. Miguel', '22:11'], ['22:30', 'P. Palos', '22:29'], ['23:00', 'Argote de Molina'], ['23:30', 'Chapineros'], ['0:00', 'Cuna'], ['0:30', 'Orfila'], ['1:00', 'Amor de Dios'], ['1:30', 'Santa Bárbara'], ['2:00', 'Entrada', '1:57']],
    palio: [['20:00', 'Salida', '20:17'], ['20:30', 'Cardenal Spínola'], ['21:00', 'Gavidia'], ['21:30', 'Campana', '21:49'], ['22:00', 'Plaza'], ['22:30', 'S. Miguel', '22:51'], ['23:00', 'P. Palos', '23:09'], ['23:30', 'Argote de Molina'], ['0:00', 'Chapineros'], ['0:30', 'Pl. Salvador'], ['1:00', 'Cuna'], ['1:30', 'J. L. de la Vega'], ['2:00', 'Trajano'], ['2:30', 'Conde Barajas'], ['3:00', 'Entrada']],
  } },
  'redencion-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 6, fuente: 'cgh', tramos: {
    'cruz de guía': [['14:30', 'Salida', '14:40'], ['15:00', 'Juan de Mesa'], ['15:30', 'Pl. San Pedro'], ['16:00', 'Orfila'], ['16:30', 'Trajano'], ['17:00', 'Campana', '16:59'], ['17:30', 'Plaza', '17:39'], ['18:00', 'S. Miguel', '18:05'], ['18:30', 'P. Palos', '18:24'], ['19:00', 'Álvarez Quintero'], ['19:30', 'Cuesta Rosario'], ['20:00', 'Sales y Ferré'], ['20:30', 'Dormitorio'], ['21:00', 'Pl. San Leandro'], ['21:30', 'Card. Cervantes'], ['22:00', 'Entrada', '22:05']],
    palio: [['15:30', 'Salida', '15:35'], ['16:00', 'Juan de Mesa'], ['16:30', 'Pl. Encarnación'], ['17:00', 'J. Lasso Vega'], ['17:30', 'Campana', '17:46'], ['18:00', 'Plaza', '18:26'], ['18:30', 'S. Miguel', '18:52'], ['19:00', 'P. Palos', '19:11'], ['19:30', 'Argote de Molina'], ['20:00', 'Álvarez Quintero'], ['20:30', 'Cuesta Rosario'], ['21:00', 'Sales y Ferré'], ['21:30', 'Dormitorio'], ['22:00', 'Alhóndiga'], ['22:30', 'Pl. San Leandro'], ['23:00', 'Santiago'], ['23:30', 'Entrada', '23:15']],
  } },
  'la-resurreccion-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 18, fuente: 'cgh', tramos: {
    'cruz de guía': [['8:30', 'Salida', '8:15'], ['9:00', 'San Luis - Relator'], ['9:30', 'Alameda'], ['10:00', 'Conde de Barajas'], ['10:30', 'J. del Gran Poder'], ['11:00', 'Campana', '10:55'], ['11:30', 'Plaza', '11:35'], ['12:00', 'S. Miguel', '12:06'], ['12:30', 'Palos', '12:25'], ['13:00', 'Francos'], ['13:30', 'Jesús Tres Caídas'], ['14:00', 'Pl. Cristo de Burgos'], ['14:30', 'Bustos Tavera'], ['15:00', 'San Luis'], ['15:30', 'Entrada', '15:20']],
    palio: [['8:30', 'Salida', '8:50'], ['9:00', 'San Luis'], ['9:30', 'Relator'], ['10:00', 'Alameda'], ['10:30', 'Conde de Barajas'], ['11:00', 'J. del Gran Poder'], ['11:30', 'Campana', '11:35'], ['12:00', 'Plaza', '12:15'], ['12:30', 'S. Miguel', '12:41'], ['13:00', 'Palos', '13:00'], ['13:30', 'Placentines'], ['14:00', 'Cuesta del Rosario'], ['14:30', 'Sales y Ferré'], ['15:00', 'Doña Mª Coronel'], ['15:30', 'Pl. San Marcos'], ['16:00', 'San Luis'], ['16:30', 'Entrada']],
  } },
  'la-quinta-angustia-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 12, fuente: 'cgh', tramos: {
    'cruz de guía': [['19:30', 'Salida', '19:35'], ['20:00', 'Campana', '20:16'], ['20:30', 'Plaza', '20:56'], ['21:00', 'S. Miguel', '21:22'], ['21:30', 'Palos', '21:41'], ['22:00', 'Arco del Postigo'], ['22:30', 'Castelar'], ['23:00', 'Entrada', '23:25']],
    paso: [['20:00', 'Salida', '20:05'], ['20:30', 'Campana', '20:54'], ['21:00', 'Plaza', '21:34'], ['21:30', 'S. Miguel', '22:00'], ['22:00', 'Palos', '22:19'], ['22:30', 'Fray Cefer. Glez.'], ['23:00', 'Arfe'], ['23:30', 'Zaragoza'], ['0:00', 'Entrada', '0:06']],
  } },
  'los-javieres-sevilla': { pdf: 'Itinerario SS Sevilla 2026 2.pdf', pagina: 8, fuente: 'cgh', tramos: {
    'cruz de guía': [['19:30', 'Salida', '19:50'], ['20:00', 'Santa Bárbara'], ['20:30', 'Campana', '20:44'], ['21:00', 'Plaza', '21:21'], ['21:30', 'S. Miguel', '21:46'], ['22:00', 'P. Palos', '22:04'], ['22:30', 'Almirantazgo'], ['23:00', 'Castelar'], ['23:30', 'Méndez Núñez'], ['0:00', 'O´Donnell'], ['0:30', 'J. del Gran Poder'], ['1:00', 'Entrada']],
    palio: [['20:30', 'Salida'], ['21:00', 'Campana', '21:09'], ['21:30', 'Plaza', '21:46'], ['22:00', 'S. Miguel', '22:11'], ['22:30', 'P. Palos', '22:29'], ['23:00', 'Almirantazgo'], ['23:30', 'Gamazo'], ['0:00', 'Méndez Núñez'], ['0:30', 'O´Donnell'], ['1:00', 'J. del Gran Poder'], ['1:30', 'Entrada']],
  } },
  // · Jaén, programa «Nazareno» de Canal Sur Radio (JAEN 26.pdf), 7-dic: tres hermandades que el lector no emparejó (la cabecera
  //   «ORACIÓN» no se parece a «El Huerto (Vera-Cruz)») o mezcló con la columna vecina («DIVINO MAESTRO» con «CLEMENCIA»; «ESTUDIANTES»
  //   no salía). Copiadas celda a celda de la página renderizada. Las celdas con dos calles («Bernardas / Puerta del Ángel») van como
  //   dos puntos seguidos con la misma fila, en el orden impreso; la hora entre paréntesis, como hora exacta.
  //   · El Huerto (Vera-Cruz): p. 12, columnas «ORACIÓN» (Basílica Menor de San Ildefonso). Su página (p. 11) da «Salida: 18:45 h.
  //     Venia: 20:30 h. Entrada: 23:45 h.», las de la cruz de guía.
  //   · Los Estudiantes: p. 18, columnas «ESTUDIANTES» (Parroquia Nuestra Señora de la Merced).
  //   · Divino Maestro (Lavatorio): p. 24, columnas «DIVINO MAESTRO»: sale del Colegio «Divino Maestro» y entra en él («SALIDA
  //     (COLEGIO)», «Entrada Colegio»). «Molin Alcantarilla» está así impreso (calle Molino de Alcantarilla, alias-calles-jaen.json).
  //   · La Estrella: p. 12. El lector pegaba al palio el «Plaza Sta. María» de la columna vecina (ORACIÓN) y partía «ENTRADA CASA /
  //     HDAD. (23:15)»: el plano dejaba sin situar «Pilar Imprenta», «Jesús de la Piedad» y «HDAD.».
  //   · La Clemencia: p. 24. El lector mezclaba sus dos columnas («Millán de Priego Molino Condesa», «Pza. San Bernabé Francisco
  //     Soriano») y partía el palio en dos papeles; el plano dejaba sin situar «(Pilar Arrabalejo)». Ahora, la cruz de guía y el palio.
  'la-estrella-jaen': { pdf: 'JAEN 26.pdf', pagina: 12, tramos: {
    'cruz de guía': [['16:00', 'SALIDA', '16:15'], ['16:30', 'Pilar de la Imprenta'], ['17:00', 'Ejido Alcantarilla'], ['17:30', 'Muñoz Garnica (inicio)'], ['18:00', 'Pz. San Ildefonso'], ['18:30', 'Las Bernardas'], ['19:00', 'Tablerón'], ['19:30', 'Roldán y Marín (Venia)', '19:40'], ['20:00', 'Bernabé Soriano', '20:15'], ['20:30', 'Campanas'], ['21:00', 'Carrera Jesús'], ['21:30', 'Fco. Coello (Llana)'], ['22:00', 'Pilar Imprenta'], ['22:30', 'ENTRADA CASA HDAD']],
    palio: [['17:00', 'SALIDA'], ['17:30', 'García Requena'], ['18:00', 'Ejido Alcantarilla'], ['18:30', 'Muñoz Garnica'], ['19:00', 'Reja la Capilla'], ['19:30', 'Puerta del Ángel'], ['20:00', 'Tablerón'], ['20:30', 'Roldán y Marín', '20:25'], ['21:00', 'Bernabé Soriano'], ['21:30', 'Pz. Sta. María'], ['22:00', 'Fco. Coello (Llana)'], ['22:30', 'Pilar Imprenta', '22:50'], ['23:00', 'Jesús de la Piedad'], ['23:30', 'ENTRADA CASA HDAD.', '23:15']],
  } },
  'la-clemencia-jaen': { pdf: 'JAEN 26.pdf', pagina: 24, tramos: {
    'cruz de guía': [['17:30', 'SALIDA'], ['18:00', 'Ctra Córdoba'], ['18:30', 'Millán de Priego'], ['19:00', 'Millán de Priego (Esq. Rey Alhamar)'], ['19:30', 'Pza. Jardinillos'], ['20:00', 'Roldán y Marín (Venia)', '19:40'], ['20:30', 'Bernabé Soriano'], ['21:00', 'Pza. San Francisco'], ['21:30', 'Maestra'], ['22:00', 'Martínez Molina (Inicio)'], ['22:30', 'Martínez Molina (Pz. Rosales)'], ['23:00', 'Pz. Sta. Luisa Marillac'], ['23:30', 'Sto. Domingo (Fuente Lagarto)'], ['00:00', 'ENTRADA TEMPLO', '23:45']],
    palio: [['18:00', 'SALIDA', '18:15'], ['18:30', 'Molino Condesa'], ['19:00', 'Millán de Priego (Inicio)'], ['19:30', 'Millán de Priego (Pilar Arrabalejo)'], ['20:00', 'Millán de Priego (IES San Juan Bosco)'], ['20:30', 'Roldán y Marín'], ['21:00', 'Bernabé Soriano'], ['21:30', 'Campanas', '21:40'], ['22:00', 'Maestra'], ['22:30', 'Martínez Molina (Inicio)'], ['23:00', 'Martínez Molina (Escuela Arte)'], ['23:30', 'Martínez Molina (Plz. Rosales)'], ['00:00', 'Pz. Sta. Luisa Marillac'], ['00:30', 'ENTRADA TEMPLO', '00:35']],
  } },
  'el-huerto-vera-cruz-jaen': { pdf: 'JAEN 26.pdf', pagina: 12, tramos: {
    'cruz de guía': [['18:30', 'SALIDA', '18:45'], ['19:00', 'Capitán Aranda Baja'], ['19:30', 'Teodoro Calvache'], ['19:30', 'Tablerón'], ['20:00', 'Virgen Capilla'], ['20:30', 'Roldán y Marín (Venia)'], ['21:00', 'Plaza Constitución'], ['21:30', 'Bernabé Soriano'], ['22:00', 'Plaza Sta. María'], ['22:30', 'Carrera Jesús'], ['23:00', 'Almenas'], ['23:30', 'ENTRADA TEMPLO', '23:45']],
    palio: [['19:30', 'SALIDA'], ['20:00', 'Teodoro Calvache'], ['20:30', 'Tablerón'], ['21:00', 'Roldán y Marín', '21:15'], ['21:30', 'Pz. Constitución'], ['22:00', 'Bernabé Soriano (inicio)', '21:45'], ['22:30', 'Campanas'], ['23:00', 'Carrera Jesús'], ['23:30', 'Carrera Jesús'], ['23:30', 'Almenas'], ['00:00', 'Muñoz Garnica'], ['00:30', 'ENTRADA TEMPLO']],
  } },
  'los-estudiantes-jaen': { pdf: 'JAEN 26.pdf', pagina: 18, tramos: {
    'cruz de guía': [['17:30', 'SALIDA', '17:20'], ['18:00', 'Carrera de Jesús (Convento)'], ['18:30', 'Almenas'], ['19:00', 'Plz. San Ildefonso'], ['19:30', 'Bernardas'], ['19:30', 'Puerta del Ángel'], ['20:00', 'Virgen Capilla'], ['20:30', 'Roldán y Marín (Venia)', '20:25'], ['21:00', 'Bernabé Soriano'], ['21:30', 'Maestra'], ['22:00', 'Arco San Lorenzo', '21:50'], ['22:30', 'ENTRADA TEMPLO', '22:10']],
    palio: [['18:00', 'SALIDA'], ['18:30', 'Cantón de Jesús (Camarín)'], ['19:00', 'Carrera Jesús (Pz Sta. María)'], ['19:30', 'Muñoz Garnica'], ['20:00', 'Reja de la Capilla'], ['20:30', 'Tablerón'], ['21:00', 'Roldán y Marín', '21:05'], ['21:30', 'Bernabé Soriano'], ['22:00', 'Campanas'], ['22:00', 'Maestra'], ['22:30', 'Arco San Lorenzo'], ['23:00', 'ENTRADA TEMPLO', '22:50']],
  } },
  // · El Cautivo y La Buena Muerte: p. 28 (Miércoles Santo). El lector mezclaba cada columna con la vecina («Núñez de Sagrado
  //   Balboa Corazón», «Eduardo Arroyo SALIDA (inicio)», «ENTRADA Bernabé TEMPLO»). Copiadas celda a celda (7-dic): El Cautivo, cruz
  //   de guía y palio (Parroquia de Santa Isabel); La Buena Muerte, cruz de guía y paso de las Angustias (Santa Iglesia Catedral).
  'el-cautivo-jaen': { pdf: 'JAEN 26.pdf', pagina: 28, tramos: {
    'cruz de guía': [['17:00', 'SALIDA', '16:55'], ['17:30', 'Sagrado Corazón (C/ Alberca)'], ['18:00', 'Núñez de Balboa'], ['18:30', 'Millán de Priego (Rey Alhamar)'], ['19:00', 'Plaza Jardinillos (Eduardo Arroyo)'], ['19:30', 'Roldán y Marín (Venia)', '19:20'], ['20:00', 'Bernabé Soriano', '19:50'], ['20:30', 'Campanas'], ['21:00', 'Plaza Audiencia'], ['21:30', 'Martínez Molina (Pza. Rosales)'], ['22:00', 'Santo Domingo'], ['22:30', 'Iglesia Magdalena', '22:20'], ['23:00', 'C/ Puerta Martos (Sede AAVV)'], ['23:30', 'Tallista Vicente Castillo'], ['00:00', 'Santo Rostro'], ['00:30', 'ENTRADA TEMPLO']],
    palio: [['17:30', 'SALIDA', '17:15'], ['18:00', 'Sagrado Corazón'], ['18:30', 'Núñez de Balboa'], ['19:00', 'Millán de Priego (Rey Alhamar)'], ['19:30', 'Plaza Jardinillos (Eduardo Arroyo)'], ['20:00', 'Roldán y Marín', '19:50'], ['20:30', 'Bernabé Soriano', '20:15'], ['21:00', 'Campanas'], ['21:30', 'Plaza Audiencia'], ['22:00', 'Martínez Molina (Pza. Rosales)'], ['22:30', 'Santo Domingo'], ['23:00', 'Iglesia Magdalena', '22:50'], ['23:30', 'C/ Puerta Martos (Sede AAVV)'], ['00:00', 'Tallista Vicente Castillo'], ['00:30', 'Santo Rostro'], ['01:00', 'ENTRADA TEMPLO']],
  } },
  'la-buena-muerte-jaen': { pdf: 'JAEN 26.pdf', pagina: 28, tramos: {
    'cruz de guía': [['18:30', 'SALIDA', '18:45'], ['19:00', 'Campanas'], ['19:30', 'Eduardo Arroyo (inicio)'], ['20:00', 'Eduardo Arroyo (final)'], ['20:30', 'Madre Soledad Torres Acosta'], ['21:00', 'Roldán y Marín (Venia)', '20:50'], ['21:30', 'Bernabé Soriano'], ['22:00', 'Campanas', '22:10'], ['22:30', 'ENTRADA TEMPLO', '22:40']],
    paso: [['19:30', 'SALIDA', '19:45'], ['20:00', 'Campanas'], ['20:30', 'Eduardo Arroyo (inicio)'], ['21:00', 'Eduardo Arroyo (final)'], ['21:30', 'Madre Soledad Torres Acosta'], ['22:00', 'Roldán y Marín'], ['22:30', 'Bernabé Soriano'], ['23:00', 'Campanas'], ['23:30', 'ENTRADA TEMPLO', '23:40']],
  } },
  'divino-maestro-lavatorio-jaen': { pdf: 'JAEN 26.pdf', pagina: 24, tramos: {
    'cruz de guía': [['16:30', 'SALIDA (COLEGIO)'], ['17:00', 'Molin Alcantarilla'], ['17:30', 'Muñoz Garnica (Inicio)'], ['18:00', 'S. Ildefonso'], ['18:00', 'Cuatro Torres'], ['18:30', 'Vgn. Capilla'], ['18:30', 'Rastro'], ['19:00', 'Roldán y Marín (Venia)', '18:45'], ['19:30', 'Bernabé Soriano'], ['20:00', 'Campanas'], ['20:30', 'Carrera Jesús'], ['21:00', 'Manuel Jontoya'], ['21:00', 'Ejido Alcantarilla'], ['21:30', 'García Requena'], ['22:00', 'Senda Los Huertos'], ['22:30', 'Entrada Colegio', '22:15']],
    palio: [['17:30', 'SALIDA', '17:20'], ['18:00', 'Ejido Alcantarilla'], ['18:30', 'Pza. San Ildefonso'], ['19:00', 'Virgen Capilla'], ['19:30', 'Roldán y Marín (Inicio)'], ['20:00', 'Constitución'], ['20:00', 'B. Soriano'], ['20:30', 'Pza. San Francisco'], ['21:00', 'Pza. Santa María'], ['21:30', 'Almenas'], ['22:00', 'Manuel Jontoya'], ['22:30', 'García Requena'], ['23:00', 'Entrada Colegio', '23:05']],
  } },
};
// fuente de las columnas copiadas a mano que no son del PDF de la primera lectura («cgh»: la rejilla del Consejo de Sevilla)
// · Huelva: las horas, del Consejo (1-dic). El Consejo de Hermandades y Cofradías de Huelva publica su «Horario e Itinerario
//   Oficial 2026» (huelva-2026-consejo.json): salida, entrada en la carrera oficial y entrada en el templo de la cruz de guía y del
//   último paso. Es la fuente oficial: sus horas van en las celdas «Salida», «C. OFICIAL» y «Templo» de cada columna (la cruz de
//   guía con las de la cruz; el palio o el paso, que es el último, con las del último paso), tanto si «El Llamador» solo da la fila
//   de media hora como si da otra hora (cinco celdas: La Borriquita, La Sagrada Cena, El Cautivo y La Victoria). «El Llamador» se
//   queda para las calles de cada media hora. Las celdas que contradicen el itinerario oficial («quitar») no pasan al plano.
//   En «consejo» queda escrito, por hermandad, lo que cambia sobre «El Llamador».
{
  const J = JSON.parse(fs.readFileSync(path.join(DIR, 'huelva-2026-llamador.json'), 'utf8'));
  const C = JSON.parse(fs.readFileSync(path.join(DIR, 'huelva-2026-consejo.json'), 'utf8'));
  // [campo del Consejo, celda de «El Llamador», la última de la columna (la entrada) o la primera]
  const CAMPOS = [['salida', /^Salida$/i, false], ['entrada_co', /^C\.\s*OFICIAL$/i, false], ['entrada', /^Templo$/i, true]];
  for (const [slug, e] of Object.entries(J.hermandades)) {
    const o = C.hermandades[slug];
    if (!o) { console.warn('Huelva: sin horas del Consejo', slug); A_MANO[slug] = { pdf: J.pdf, pagina: e.pagina, tramos: e.tramos }; continue; }
    const quitar = o.quitar || [], cambios = [], tramos = {};
    for (const q of quitar) if (!(e.tramos[q.tramo] || []).some(([f, l]) => f === q.fila && l === q.lugar)) console.warn('Huelva: no encuentro la celda que se quita', slug, q.tramo, q.fila, q.lugar);
    for (const [k, pts0] of Object.entries(e.tramos)) {
      const pts = [];
      for (const p of pts0) {
        if (quitar.some((q) => q.tramo === k && q.fila === p[0] && q.lugar === p[1])) { cambios.push(`${k}: fuera «${p[1]}» (fila de las ${p[0]}), que no está en el itinerario oficial`); continue; }
        pts.push([...p]);
      }
      const of = k === 'cruz de guía' ? o.cruz : o.ultimo;
      for (const [campo, re, ultima] of CAMPOS) {
        if (!of[campo]) continue;
        const v = pts.filter((p) => re.test(p[1])), p = ultima ? v[v.length - 1] : v[0];
        if (!p) { console.warn('Huelva: sin celda para la hora del Consejo', slug, k, campo); continue; }
        if (p[2] !== of[campo]) cambios.push(`${k}, ${p[1]}: ${of[campo]} (El Llamador: ${p[2] ? p[2] : 'sin hora, fila de las ' + p[0]})`);
        p[2] = of[campo];
      }
      tramos[k] = pts;
    }
    A_MANO[slug] = { pdf: J.pdf, pagina: e.pagina, tramos, fuente: 'consejo-huelva', horas_fuente: `${C.url} (p. ${o.pagina}: ${C.titulo})`, ...(cambios.length ? { consejo: cambios } : {}) };
  }
}
// · Huelva, La Bendición (Sábado de Pasión, 7-dic): «El Llamador» no la trae; su itinerario y sus horas son los del «Horario e
//   Itinerario Oficial 2026» del Consejo (huelva-2026-consejo.json, p. 6). Lista de calles en orden, sin filas (como las listas de
//   Málaga), con la salida y la entrada en «Templo»: la cruz de guía con las suyas y el paso, el último, con las del último paso.
{
  const C = JSON.parse(fs.readFileSync(path.join(DIR, 'huelva-2026-consejo.json'), 'utf8'));
  for (const slug of ['la-bendicion-huelva']) {
    const o = C.hermandades[slug]; if (!o) { console.warn('Huelva: sin itinerario del Consejo', slug); continue; }
    const calles = o.itinerario.replace(/\.$/, '').split(/,\s*|\s+y\s+(?=Templo$)/).map((s) => s.trim()).filter(Boolean);
    const lista = (h) => calles.map((c, i) => ['', c, i === 0 ? h.salida : i === calles.length - 1 ? h.entrada : undefined]);
    A_MANO[slug] = { pdf: 'Horario-e-itinerario-2026.pdf', pagina: o.pagina, tramos: { 'cruz de guía': lista(o.cruz), paso: lista(o.ultimo) }, fuente: 'consejo-huelva-solo', horas_fuente: `${C.url} (p. ${o.pagina}: ${C.titulo})` };
  }
}
// · Málaga, seis de las vísperas (7-dic): ni la Agrupación ni Canal Sur traen el Viernes de Dolores ni el Sábado de Pasión. Pablo
//   acepta para ellas la web o las redes oficiales de cada hermandad o los comunicados del Ayuntamiento, la que aparezca antes (la
//   prensa sola no vale); para estas seis es el comunicado de Movilidad del 27-mar-2026 (malaga-2026-ayuntamiento.json). Lista de
//   calles en orden, sin filas, con la salida y la entrada en la sede (o en la calle de «salida»/«entrada» si no hay sede situada) y
//   con el horario de la procesión que da el comunicado.
{
  const C = JSON.parse(fs.readFileSync(path.join(DIR, 'malaga-2026-ayuntamiento.json'), 'utf8'));
  for (const [slug, o] of Object.entries(C.hermandades)) {
    const lista = [['', o.salida ? 'Salida ' + o.salida : 'Salida', o.desde], ...o.calles.map((c) => ['', c]), ['', o.entrada ? 'Entrada ' + o.entrada : 'Entrada', o.hasta]];
    A_MANO[slug] = { pdf: 'COMUNICADO.pdf', pagina: o.pagina, tramos: { paso: lista }, fuente: 'ayto-malaga', horas_fuente: `${C.url} (p. ${o.pagina}: ${C.titulo}; «${o.texto}»)` };
  }
}
const FUENTE_A_MANO = { cgh: FUENTES.find(([, f]) => f === 'sevilla-cgh-2026.json')[2], 'consejo-huelva': 'Horario oficial 2026 del Consejo de Hermandades y Cofradías de Huelva y, para las calles, el programa «El Llamador» de Canal Sur Radio', 'consejo-huelva-solo': 'Horario e Itinerario Oficial 2026 del Consejo de Hermandades y Cofradías de Huelva', 'ayto-malaga': 'Comunicado de Movilidad del Ayuntamiento de Málaga (27 de marzo de 2026), con los recorridos y horarios de las procesiones del fin de semana' };
// Nómina de las vísperas de Sevilla (Consejo General de Hermandades y Cofradías, marzo de 2026), con la hora de salida y de entrada
// de cada cofradía y su itinerario: es la fuente de «hora_fuente» de esas fichas en portal.json
const NOMINA_VISPERAS = 'Horarios e itinerarios de las hermandades de penitencia que efectúan estación en los días previos a la Semana Santa (Consejo General de Hermandades y Cofradías de Sevilla, marzo de 2026): https://www.hermandades-de-sevilla.org/wp-content/uploads/2026/03/nomina_previas.pdf';

const out = { generado: new Date().toISOString(), anio: 2026, hermandades: {}, sin_emparejar: [] };
// todas las columnas que caen en cada hermandad y papel (cruz de guía, paso, palio…); se elige al final
const CAND = new Map();
// de qué lectura sale cada columna ({fuente, pdf}): al final, la fuente de la hermandad es la de la columna que se elige, no la de
// la primera que se leyó (Pino Montano, La Misión, Redención, La Quinta Angustia y Los Gitanos citaban Canal Sur con columnas del
// Consejo)
const ORIGEN = new WeakMap();
for (const [ciudad, f, fuente] of FUENTES) {
  const p = path.join(DIR, f); if (!fs.existsSync(p)) continue;
  const J = JSON.parse(fs.readFileSync(p, 'utf8'));
  // las fichas con columna asignada a mano (PARTIR) no compiten por las demás columnas
  const hs = D.hermandades.filter((h) => h.ciudad === ciudad && !PARTIR.some((p) => p.slug === h.slug));
  const hsTodas = D.hermandades.filter((h) => h.ciudad === ciudad);
  let columnas = J.columnas;
  if (f === 'sevilla-cgh-2026.json') { const b = bloquesConsejo(columnas); columnas = b.cols; for (const x of b.fuera) console.log('  Consejo, descartada:', x); }
  for (const c0 of partir(ciudad, columnas)) {
    const c = ciudad === 'cadiz' ? horasCadiz(J, c0) : c0;
    if (c.slug) { // columna asignada a mano (PARTIR)
      const h = hsTodas.find((x) => x.slug === c.slug); if (!h) { console.warn('PARTIR: no está la ficha', c.slug); continue; }
      out.hermandades[h.slug] = { ciudad, dia: h.dia, fuente, pdf: J.fuente, tramos: { paso: c.puntos } };
      continue;
    }
    const dia = DIA[c.dia] || null;
    let cands = hs.filter((h) => !dia || h.dia === dia || (dia === 'Madrugá' && /Madrug/.test(h.dia)) || (dia === 'Jueves Santo' && /Jueves/.test(h.dia)));
    if (!cands.length) cands = hs;
    let best = cands.map((h) => [h, puntuar(h, c.cabecera)]).sort((x, y) => y[1] - x[1]);
    // si la jornada leída no cuadra (página mal etiquetada), se busca en toda la ciudad
    // (exigiendo más: una sola palabra suelta, p. ej. «TRIANA», no basta para saltar de jornada)
    if (!best.length || best[0][1] < 3) {
      best = hs.map((h) => [h, puntuar(h, c.cabecera)]).sort((x, y) => y[1] - x[1]);
      // (las rejillas mal rotuladas se desplazan como mucho una jornada; ni un nombre completo vale para saltar más: «PAZ Y
      // MISERICORDIA», del Viernes de Dolores, contiene «Paz» y se quedaba como paso de La Paz, del Domingo de Ramos)
      if (best.length && dia && Math.abs(ORDEN(best[0][0].dia) - ORDEN(dia)) > 1) best[0][1] = Math.min(best[0][1], 1);
    }
    if (!best.length || best[0][1] < 2 || (best[1] && best[1][1] >= best[0][1] - 0.5)) { out.sin_emparejar.push({ ciudad, dia: c.dia, cabecera: c.cabecera, sub: c.sub, opciones: best.slice(0, 3).map(([h, s]) => h.slug + ':' + s) }); continue; }
    const h = best[0][0];
    const e = (out.hermandades[h.slug] = out.hermandades[h.slug] || { ciudad, dia: h.dia, fuente, pdf: J.fuente, tramos: {} });
    const sub = c.sub ? (/cruz/.test(c.sub) ? 'cruz de guía' : /final/.test(c.sub) ? 'final del cortejo' : /palio|virgen/.test(c.sub) ? 'palio' : 'paso') : 'paso';
    if (!e.tramos[sub]) e.tramos[sub] = c.puntos; // (el orden de los papeles, el de la primera columna leída)
    const k = h.slug + '|' + sub; if (!CAND.has(k)) CAND.set(k, []); CAND.get(k).push(c.puntos); ORIGEN.set(c.puntos, { fuente, pdf: J.fuente });
  }
}
// Elección de la columna de cada papel: la más larga (a igualdad, la primera leída), pero en Sevilla antes las que no salen
// mezcladas con la vecina y, para los pasos, antes las que no salen antes que su cruz de guía (La Quinta Angustia: Canal Sur pone
// «Salida (19:05)» al paso, en la franja de las 20:00; el Consejo, 20:05, y su cruz sale a las 19:35).
const masLarga = (v) => v.reduce((a, b) => (b.length > a.length ? b : a));
for (const [slug, e] of Object.entries(out.hermandades)) {
  const cand = (sub) => CAND.get(slug + '|' + sub) || [];
  const limpias = (v) => { if (e.ciudad !== 'sevilla') return v; const l = v.filter((p) => !mezclada(p)); return l.length ? l : v; };
  if (CAND.has(slug + '|cruz de guía')) e.tramos['cruz de guía'] = masLarga(limpias(cand('cruz de guía')));
  const cruz0 = e.tramos['cruz de guía'] ? salidaDe(e.ciudad, e.tramos['cruz de guía']) : null;
  for (const sub of Object.keys(e.tramos)) {
    if (sub === 'cruz de guía' || !CAND.has(slug + '|' + sub)) continue;
    let v = limpias(cand(sub));
    if (cruz0 != null) { const ok = v.filter((p) => { const t = salidaDe(e.ciudad, p); return t == null || t >= cruz0; }); if (ok.length) v = ok; }
    e.tramos[sub] = masLarga(v);
  }
  // Sevilla: un paso o palio mezclado sobra si la hermandad tiene otro limpio
  if (e.ciudad === 'sevilla') {
    const pasos = Object.keys(e.tramos).filter((s) => !/cruz/.test(s));
    if (pasos.some((s) => !mezclada(e.tramos[s]))) for (const s of pasos) if (mezclada(e.tramos[s])) delete e.tramos[s];
  }
  // Fuente: la del tramo principal (el que usan el plano y erCuñao: paso; si no, palio; si no, el primero), y en «fuentes» la de
  // cada tramo que venga de otra lectura
  const ks = Object.keys(e.tramos), kp = e.tramos.paso ? 'paso' : e.tramos.palio ? 'palio' : ks[0];
  const op = kp && ORIGEN.get(e.tramos[kp]);
  if (op) {
    e.fuente = op.fuente; e.pdf = op.pdf;
    const otras = {}; for (const s of ks) { const o = ORIGEN.get(e.tramos[s]); if (o && o.fuente !== op.fuente) otras[s] = { fuente: o.fuente, pdf: o.pdf }; }
    if (Object.keys(otras).length) e.fuentes = otras;
  }
}
// Málaga: horas oficiales de la Agrupación sobre la rejilla, o el itinerario completo de la ficha si no hay rejilla
const FH = path.join(DIR, 'malaga-horarios-2026.json');
const est = { fichas: 0, emparejadas: 0, horasPuestas: 0, nuevas: 0 };
if (fs.existsSync(FH)) {
  const J = JSON.parse(fs.readFileSync(FH, 'utf8'));
  const { res, sueltas } = emparejarFichas(J.fichas, D.hermandades.filter((h) => h.ciudad === 'malaga'));
  est.fichas = J.fichas.length; est.emparejadas = res.length;
  for (const [f, h] of res) {
    let e = out.hermandades[h.slug];
    if (e) for (const k of Object.keys(e.tramos)) {
      // la rejilla arrastra a veces filas de la jornada siguiente tras el encierro: se cortan
      const t = e.tramos[k], u = t.map((p) => /^Encierro$/i.test(p.lugar)).lastIndexOf(true);
      if (u >= 0 && u < t.length - 1) e.tramos[k] = t.slice(0, u + 1);
      // columna mezclada con la vecina (rótulos de control pegados a calles: «Atarazanas Tribuna», «Alameda Salida»):
      // se descarta y se usa el itinerario oficial completo de la ficha
      if (e.tramos[k].some((p) => !/^(Salida|Tribuna|Torre Sur|Catedral|Encierro)$/i.test(p.lugar) && !/Tribuna (de los )?Pobres/i.test(p.lugar) && /\b(Salida|Tribuna|Torre|Encierro)\b/i.test(p.lugar))) { delete e.tramos[k]; est.mezcladas = (est.mezcladas || 0) + 1; }
    }
    if (e && Object.keys(e.tramos).length) {
      for (const t of Object.values(e.tramos)) est.horasPuestas += horasEnRejilla(t, f.horas);
      e.horas_fuente = `Horarios oficiales de la Agrupación de Cofradías de Málaga 2026 (${J.fuente})`;
    } else {
      if (e) est.nuevas--; // ya existía (rejilla descartada): no cuenta como hermandad nueva
      e = out.hermandades[h.slug] = { ciudad: 'malaga', dia: h.dia, fuente: 'Horarios e itinerarios oficiales de la Agrupación de Cofradías de Málaga 2026', pdf: J.fuente, tramos: { paso: horasEnLista(f.puntos, f.horas) } };
      est.nuevas++;
    }
    e.horas_oficiales = f.horas;
  }
  for (const f of sueltas) out.sin_emparejar.push({ ciudad: 'malaga', dia: f.dia, cabecera: f.cabecera.slice(0, 120), sub: 'horarios', opciones: [] });
}
// Granada: todas las horas de la rejilla de «El Llamador» (que no tiene enlace que se pueda abrir) coinciden con la Guía oficial
// de horarios e itinerarios 2026 de la Real Federación de Cofradías de Granada (comprobado punto a punto el 5-nov-2026:
// 27 horas de salida y 141 puntos). Se cita la guía, con la página de cada cofradía.
const GUIA_GR = 'https://hermandadesdegranada.com/wp-content/uploads/2026/03/GUIA-HORARIOS-2026_FEDERACION.pdf';
const PAG_GR = {
  'la-borriquilla-granada': 10, 'santa-cena-granada': 11, 'el-despojado-silencio-blanco-granada': 12, 'la-sentencia-maravillas-granada': 13,
  'el-cautivo-granada': 14, 'el-huerto-granada': 18, 'el-trabajo-granada': 19, 'nuestra-senora-de-los-dolores-granada': 20,
  'jesus-del-rescate-granada': 21, 'la-lanzada-granada': 26, 'el-via-crucis-granada': 27, 'la-esperanza-granada': 28, 'la-canilla-granada': 29,
  'los-gitanos-granada': 32, 'los-estudiantes-granada': 33, 'paciencia-y-penas-granada': 34, 'tres-caidas-y-rosario-granada': 35,
  'la-concha-granada': 40, 'los-salesianos-granada': 41, 'la-aurora-granada': 42, 'la-estrella-granada': 43, 'el-silencio-granada': 44,
  'soledad-de-nuestra-senora-humildad-granada': 48, 'los-escolapios-granada': 49, 'los-ferroviarios-granada': 50, 'los-favores-granada': 51,
  'cristo-de-san-agustin-granada': 22, 'el-nazareno-granada': 36, 'santo-entierro-granada': 52, 'las-chias-granada': 53, 'santa-maria-de-la-alhambra-granada': 56,
  'los-facundillos-granada': 60, 'la-resurreccion-granada': 61, 'el-resucitado-granada': 62,
};
const fuenteGR = (slug) => `${GUIA_GR} (pág. ${PAG_GR[slug]}: Guía oficial de horarios e itinerarios 2026 de la Real Federación de Cofradías de Granada)`;
// Escolapios y Ferroviarios: «El Llamador» los da pegados en una sola columna; sus horas salen de la guía (págs. 49 y 50).
// Desde el 7-dic, ellas y las cofradías que la rejilla no da o el lector no empareja (San Agustín, El Nazareno, la Soledad del Viernes
// Santo de la Humildad, el Santo Entierro, Las Chías y Santa María de la Alhambra) van con el itinerario completo de la guía oficial:
// la lista de calles de su página, tal como está impresa (una calle por punto; «a su Templo» es el «Encierro»), y en cada punto de
// control de su tabla, su hora. La hora de «Salida Puerta Perdón» (de la S.I. Catedral) va en «Cárcel Baja», la calle de la Puerta
// del Perdón y la siguiente de la lista. Dos horas de control que no van después de la anterior no se ponen: el Santo Entierro (p. 52)
// imprime «Gran Vía 23.30» tras «Salida Puerta Perdón 23.35», y Las Chías (p. 53), «Plaza de la Universidad 00.10» como su «Salida
// Puerta Perdón». Cada página, mirada renderizada (la capa de texto de la p. 48 desordena su tabla). [página, puntos]
const GUIA_LISTA = {
  'cristo-de-san-agustin-granada': [22, [['Salida', '20:30'], ['San Antón'], ['Verónica de la Virgen'], ['Acera del Darro', '20:55'], ['Puente de la Virgen'], ['Carrera de la Virgen (paseo central)', '21:10'], ['plaza del Campillo'], ['plaza Mariana Pineda'], ['Ángel Ganivet', '21:50'], ['Puerta Real de España'], ['Mesones'], ['Marqués de Gerona'], ['plaza de las Pasiegas', '22:35'], ['S.I. Catedral'], ['Cárcel Baja', '23:15'], ['San Jerónimo'], ['plaza de la Romanilla'], ['Capuchinas'], ['plaza de la Trinidad'], ['Mesones'], ['Puerta Real de España'], ['Recogidas', '23:45'], ['San Antón'], ['Encierro', '00:15']]],
  'el-nazareno-granada': [36, [['Salida', '20:30'], ['Pl. S. Juan de la Cruz'], ['S. Matías'], ['pl. Mariana Pineda'], ['Enriqueta Lozano', '21:15'], ['Ancha de la Virgen'], ['Carrera de la Virgen (paseo central)', '21:40'], ['pl. Bibataubín'], ['pl. Mariana Pineda'], ['Ángel Ganivet', '21:55'], ['Puerta Real'], ['Mesones'], ['Marqués de Gerona'], ['pl. de las Pasiegas', '22:40'], ['S.I. Catedral'], ['Cárcel Baja', '23:30'], ['S. Jerónimo'], ['pl. de la Romanilla'], ['Capuchinas'], ['pl. de la Trinidad'], ['Mesones'], ['Puerta Real'], ['Reyes Católicos'], ['pl. del Carmen'], ['Mariana Pineda'], ['Corral del Carbón', '00:30'], ['pl. Tovar'], ['pl. Poeta Luis Rosales'], ['pl. Descalzas'], ['pl. San Juan de la Cruz'], ['Encierro', '00:55']]],
  'soledad-de-nuestra-senora-humildad-granada': [48, [['Salida', '13:45'], ['Plaza de Santo Domingo'], ['Carnicería'], ['plaza del Realejo'], ['Santiago', '14:05'], ['Jarrería'], ['Molinos'], ['Huete'], ['Campo del Príncipe (Oración junto al Monumento al Cristo de los Favores)', '14:50'], ['Misericordia Coronada'], ['Molinos', '15:30'], ['plaza del Realejo'], ['Carnicería'], ['plaza de Santo Domingo'], ['Encierro', '16:00']]],
  'los-escolapios-granada': [49, [['Salida', '18:20'], ['Paseo de los Basilios'], ['Puente Romano'], ['pl. del Humilladero', '18:50'], ['Carrera de la Virgen (paseo central)', '19:10'], ['pl. Bibataubín'], ['pl. del Campillo'], ['pl. Mariana Pineda'], ['Ganivet', '19:55'], ['Puerta Real'], ['Mesones'], ['Marqués de Gerona'], ['pl. de las Pasiegas', '20:40'], ['S.I. Catedral'], ['Cárcel Baja', '21:25'], ['pje. Diego de Siloé'], ['Gran Vía de Colón'], ['pl. Isabel la Católica'], ['San Matías'], ['pl. Mariana Pineda'], ['pl. del Campillo Bajo'], ['pl. Bibataubín'], ['Carrera de la Virgen (lateral)'], ['pl. del Humilladero'], ['Puente Romano', '00:00'], ['paseo de los Basilios'], ['Encierro', '00:15']]],
  'los-ferroviarios-granada': [50, [['Salida', '16:00'], ['Av. de la Constitución'], ['San Juan de Dios'], ['San Jerónimo'], ['pl. de la Universidad'], ['Escuelas'], ['Málaga', '17:50'], ['Fábrica Vieja'], ['pl. de la Trinidad'], ['Alhóndiga'], ['San Antón'], ['Verónica de la Virgen'], ['Acera del Darro'], ['Puente de la Virgen'], ['Carrera de la Virgen (paseo central)', '19:50'], ['pl. Bibataubín'], ['pl. del Campillo'], ['pl. Mariana Pineda'], ['Ángel Ganivet', '20:30'], ['Puerta Real de España'], ['Mesones'], ['Marqués de Gerona'], ['pl. de las Pasiegas', '21:20'], ['S.I. Catedral'], ['Cárcel Baja', '22:00'], ['San Jerónimo'], ['San Juan de Dios (Estación en Basílica)', '22:15'], ['av. de la Constitución'], ['Encierro', '00:15']]],
  'santo-entierro-granada': [52, [['Salida', '20:00'], ['Plaza de Santa Ana'], ['plaza Nueva'], ['Reyes Católicos'], ['Colcha'], ['San Matías'], ['plaza Mariana Pineda', '20:45'], ['Enriqueta Lozano'], ['Ancha de la Virgen'], ['Carrera de la Virgen (paseo central)', '21:30'], ['plaza Bibataubín'], ['plaza del Campillo'], ['plaza Mariana Pineda'], ['Ángel Ganivet', '22:10'], ['Puerta Real de España'], ['Mesones'], ['Marqués de Gerona'], ['plaza de las Pasiegas', '23:00'], ['S.I. Catedral'], ['Cárcel Baja', '23:35'], ['Gran Vía de Colón'], ['Reyes Católicos'], ['plaza Nueva'], ['plaza de Santa Ana'], ['Encierro', '00:15']]],
  'las-chias-granada': [53, [['Salida', '18:15'], ['Rector López Argüeta'], ['San Juan de Dios'], ['San Jerónimo'], ['plaza de la Universidad'], ['Escuelas'], ['Málaga'], ['Fábrica Vieja'], ['plaza de la Trinidad', '20:15'], ['Alhóndiga'], ['Recogidas'], ['San Antón'], ['Verónica de la Virgen'], ['Acera del Darro'], ['Puente de la Virgen'], ['Carrera de la Virgen (paseo central)', '22:05'], ['plaza Bibataubín'], ['plaza del Campillo'], ['plaza Mariana Pineda'], ['Ángel Ganivet', '22:40'], ['Puerta Real de España'], ['Mesones'], ['Marqués de Gerona'], ['plaza de las Pasiegas', '23:25'], ['S.I. Catedral'], ['Cárcel Baja', '00:10'], ['San Jerónimo'], ['plaza de la Universidad'], ['San Juan de Dios'], ['Rector López Argüeta'], ['Encierro', '00:45']]],
  'santa-maria-de-la-alhambra-granada': [56, [['Salida', '17:00'], ['Real de la Alhambra'], ['Puerta del Vino'], ['Puerta de la Justicia'], ['Pº de Coches'], ['Puerta Granadas'], ['Cta. Gomérez'], ['plaza Nueva', '19:00'], ['Reyes Católicos'], ['pl. Isabel la Católica'], ['Reyes Católicos'], ['Puerta Real'], ['Recogidas'], ['S. Antón'], ['Verónica de la Virgen'], ['Acera del Darro'], ['Puente de la Virgen'], ['Carrera de la Virgen (paseo central)', '20:55'], ['pl. Bibataubín'], ['pl. Mariana Pineda'], ['Ganivet', '21:35'], ['Puerta Real'], ['Mesones'], ['Marqués de Gerona'], ['pl. de las Pasiegas', '22:20'], ['S.I. Catedral'], ['Cárcel Baja', '23:00'], ['Gran Vía'], ['pl. Isabel la Católica'], ['Reyes Católicos'], ['plaza Nueva'], ['Cta. Gomérez'], ['Puerta Granadas'], ['Pº de Coches'], ['Puerta de la Justicia', '00:30'], ['Puerta del Vino'], ['Real de la Alhambra'], ['Encierro', '01:05']]],
};
for (const [slug, [pag, pts]] of Object.entries(GUIA_LISTA)) {
  const h = D.hermandades.find((x) => x.slug === slug); if (!h) { console.warn('GUIA_LISTA: no está la ficha', slug); continue; }
  out.hermandades[slug] = { ciudad: 'granada', dia: h.dia, fuente: '', pdf: 'GUIA-HORARIOS-2026_FEDERACION.pdf', tramos: { paso: pts.map(([lugar, hora]) => ({ fila: '', lugar, ...(hora ? { hora } : {}) })) }, a_mano: `GUIA-HORARIOS-2026_FEDERACION.pdf, p. ${pag}` };
}
// Almería: las rejillas del programa «Pasión» de Canal Sur (ALMERIA 26.pdf, pp. 11, 15, 22, 28, 36, 41 y 42) copiadas columna a columna
// (7-dic). El lector de columnas de 2026 mezclaba columnas vecinas en celdas («Virgen del Mar Carrera oficial»), partía calles («Gregorio»,
// «Marañón») y emparejaba a algunas con la columna de otra cofradía (Las Angustias llevaba las de El Encuentro, «NAZARENO» y «AMARGURA»).
// Cada columna es un paso; la hermandad lleva su primer paso como «paso» y el último como «palio» (Prendimiento: «PRENDIMIENTO» y «MERCED»,
// sin el del medio, «CAUTIVO», que va entre los dos). Cabeceras de la página: [página, [columnas], paso, palio?]; cada punto, [fila, lugar,
// hora?]: la fila es la hora de la rejilla; la hora exacta, la que va entre paréntesis («Sale (18:45)», «Paseo (21:15 h)»).
// Leídas con PyMuPDF por las líneas de la tabla y revisadas contra la página renderizada (la 28, a mano: sus líneas no se leen).
// Van con «rejilla» (la página y las columnas), no con «a_mano»: la hora de la ficha sigue saliendo de la fila de «Sale», como en las
// columnas que se leían antes (build-data.js no la toma de los itinerarios «a_mano»).
const ALM_REJILLA = {
  'la-borriquita-almeria': [11, ["BORRIQUITA","PAZ"], [["10:00","Sale"],["10:30","Gregorio Marañón"],["11:00","Obispo Orberá"],["11:30","Carrera oficial"],["12:00","Virgen del Mar"],["12:30","Catedral"],["13:00","Lope de Vega"],["13:30","Puerta de Purchena"],["14:00","Terriza"],["14:30","Canga Argüelles"],["15:00","Espíritu Santo"]], [["10:30","Tirso de Molina"],["11:00","Rambla"],["11:30","Javier Sanz"],["12:00","Carrera oficial"],["12:30","Trajano"],["13:00","Catedral"],["13:30","Tiendas"],["14:00","San Sebastián"],["14:30","Rambla"],["15:00","Tirso de Molina"],["15:30","Entra"]]],
  'la-estrella-almeria': [11, ["PENAS","ESTRELLA"], [["15:00","Sale"],["15:30","Ronda"],["16:00","Real del Barrio Alto"],["16:30","Murcia"],["17:00","San Leonardo"],["17:30","Navarro Rodrigo"],["18:00","Carrera oficial"],["18:30","Virgen del Mar"],["19:00","Catedral"],["19:30","Mariana"],["20:00","Tiendas"],["20:30","Puerta de Purchena"],["21:00","Alcalde Muñoz"],["21:30","San Juan Bosco"],["22:00","Carrera del Peru"],["22:30","Redonda"],["23:00","Baja de la Iglesia"],["23:30","Entra"]], [["15:30","Alta de la Iglesia"],["16:00","Verbena"],["16:30","Real del Barrio Alto"],["17:00","Rambla Amatisteros"],["17:30","San Leonardo"],["18:00","Obispo Orberá"],["18:30","General Tamayo"],["19:00","Trajano"],["19:30","Catedral"],["20:00","Cervantes"],["20:30","Mariana"],["21:00","San Sebastián"],["21:30","Rambla"],["22:00","San Francisco Javier"],["22:30","Ntra. Sra. del Mar"],["23:00","Santiago"],["23:30","Alta de la Iglesia"],["00:00","Se recoge"]]],
  'los-angeles-almeria': [11, ["MISERICORDIA","ÁNGELES"], [["16:00","Sale"],["16:30","Maestría"],["17:00","Inglés"],["17:30","Granada"],["18:00","Puerta de Purchena"],["18:30","Carrera oficial"],["19:00","Virgen del Mar"],["19:30","Catedral"],["20:00","Plaza San Fernando"],["20:30","Puerta de Purchena"],["21:00","Las Cruces"],["21:30","Avda. Vilches"],["22:00","San Ildefonso"],["22:30","Lopán"],["23:00","Avda. de los Ángeles"],["23:30","Entra"]], [["16:30","Turquesa"],["17:00","Quinta avenida"],["17:30","Badén de la Rambla"],["18:00","Granada"],["18:30","Paseo de Almería"],["19:00","General Tamayo"],["19:30","Trajano"],["20:00","Catedral"],["20:30","Tiendas"],["21:00","Puerta de Purchena"],["21:30","Quintana"],["22:00","Acosta"],["22:30","Rambla"],["23:00","Lopán"],["23:30","Diamante"],["00:00","Se recoge"]]],
  'la-santa-cena-almeria': [11, ["CENA","FE Y CARIDAD"], [["19:00","Sale"],["19:30","Carrera oficial"],["20:00","General Tamayo"],["20:30","Catedral"],["21:00","Mariana"],["21:30","Real"],["22:00","Las Esclavas"],["22:30","Ricardos"],["23:00","Entra"]], [["19:30","Ricardos"],["20:00","Paseo de Almería"],["20:30","Virgen del Mar"],["21:00","Cervantes"],["21:30","Las Claras"],["22:00","Real"],["22:30","Trajano"],["23:00","Gómez Ulla"],["23:30","Entra"]]],
  'pasion-almeria': [15, ["PASIÓN","DESAMPARADOS"], [["18:00","Sale"],["18:30","Hermanos Machado"],["19:00","Rambla"],["19:30","Javier Sanz"],["20:00","Carrera oficial"],["20:30","Virgen del Mar"],["21:00","Catedral"],["21:30","Plaza de Bendicho"],["22:00","Gravina"],["22:30","Oliveros"],["23:00","Entra"]], [["18:30","Rafael Alberti"],["19:00","Artés de Arcos"],["19:30","Eguilior"],["20:00","Rueda López"],["20:30","Carrera oficial"],["21:00","Lucano"],["21:30","Catedral"],["22:00","Masnou"],["22:30","Gerona"],["23:00","Canónigo Molina Alonso"],["23:30","Se recoge"]]],
  'gran-poder-almeria': [15, ["GRAN PODER"], [["18:30","Sale"],["19:00","Avda. Cabo de Gata"],["19:30","Avda. Cabo de Gata"],["20:00","Almadrabillas"],["20:30","Marqués de Comillas"],["21:00","Carrera oficial"],["21:30","Virgen del Mar"],["22:00","Catedral"],["22:30","Plaza de Bendicho"],["23:00","Arapiles"],["23:30","Reina Regente"],["00:00","Almadrabillas"],["00:30","Avda. Cabo de Gata"],["01:00","Entra"]]],
  'la-coronacion-almeria': [22, ["HUMILDAD Y PACIENCIA","GRACIA Y AMPARO"], [["18:00","La Salle"],["18:30","Obispo Orberá"],["19:00","Celia Viñas"],["19:30","Carrera oficial"],["20:00","Virgen del Mar"],["20:30","Catedral"],["21:00","Cervantes"],["21:30","Tiendas"],["22:00","Puerta de Purchena"],["22:30","Alcalde Muñoz"],["23:00","San Juan Bosco"],["23:30","Carrera del Peru"],["00:00","Olivo"],["00:30","Juan Segura Murcia"],["01:00","Entra"]], [["18:30","Rambla"],["19:00","Javier Sanz"],["19:30","Rueda López"],["20:00","Carrera oficial"],["20:30","Virgen del Mar"],["21:00","Catedral"],["21:30","Mariana"],["22:00","Tiendas"],["22:30","San Sebastián"],["23:00","Plaza Santa Rita"],["23:30","San Juan Bosco"],["00:00","Rosa Felices"],["00:30","Ctra. de Níjar"],["01:00","Juan Segura Murcia"],["01:30","Se recoge"]]],
  'el-amor-almeria': [22, ["AMOR","PRIMER DOLOR"], [["18:00","Sale"],["18:30","Cristo del Amor"],["19:00","Santa Rita"],["19:30","San Leonardo"],["20:00","Carrera oficial"],["20:30","Virgen del Mar"],["21:00","Catedral"],["21:30","Mariana"],["22:00","Tiendas"],["22:30","Puerta de Purchena"],["23:00","Entra"]], [["19:00","Murcia"],["19:30","Santos Zárate"],["20:00","Obispo Orberá"],["20:30","Paseo"],["21:00","General Tamayo"],["21:30","Lucano"],["22:00","Catedral"],["22:30","Tiendas"],["23:00","San Sebastián"],["23:30","Se recoge"]]],
  'el-perdon-silencio-almeria': [22, ["PERDÓN"], [["22:00","Sale"],["22:30","Silencio"],["23:00","San Leonardo"],["23:30","Carrera oficial"],["00:00","Catedral"],["00:30","Tiendas"],["01:00","Puerta de Purchena"],["01:30","Las Cruces"],["02:00","Entra"]]],
  'el-calvario-cristo-del-mar-almeria': [28, ["CALVARIO"], [["18:00","Sale"],["18:30","Avda. del Mar"],["19:00","Pedro Jover"],["19:30","Almedina"],["20:00","Catedral"],["20:30","Plaza Flores"],["21:00","Paseo","21:15"],["21:30","Santo Domingo"],["22:00","Trajano"],["22:30","Catedral"],["23:00","La Reina"],["23:30","San Juan"],["00:00","Rosario"],["00:30","San Roque"]]],
  'el-prendimiento-almeria': [28, ["PRENDIMIENTO","MERCED"], [["18:30","Sale"],["19:00","Arráez"],["19:30","Plaza del Monte"],["20:00","San Pedro"],["20:30","Las Esclavas"],["21:00","Carrera oficial"],["21:30","Catedral"],["22:00","Velázquez"],["22:30","Ronda"],["23:00","Entra"]], [["19:30","UNED"],["20:00","Santiago"],["20:30","Siloy"],["21:00","Correos"],["21:30","Lachambre"],["22:00","Virgen del Mar"],["22:30","Catedral"],["23:00","Torre catedral"],["23:30","Se recoge"]]],
  'la-macarena-almeria': [28, ["SENTENCIA","ESPERANZA MACARENA"], [["19:00","Sale"],["19:30","Avda. Vilches"],["20:00","Granada"],["20:30","San Sebastián"],["21:00","Santiago"],["21:30","Real"],["22:00","Carrera oficial"],["22:30","Virgen del Mar"],["23:00","Catedral"],["23:30","San Indalecio"],["00:00","Lope de Vega"],["00:30","Santiago"],["01:00","Puerta de Purchena"],["01:30","Las Cruces"],["02:00","Acosta"],["02:30","Entra"]], [["20:00","Avda. Vilches"],["20:30","Granada"],["21:00","Puerta de Purchena"],["21:30","Plaza Flores"],["22:00","Ricardos"],["22:30","Carrera oficial"],["23:00","Virgen del Mar"],["23:30","Catedral"],["00:00","Cervantes"],["00:30","Tiendas"],["01:00","Santiago"],["01:30","Puerta de Purchena"],["02:00","Virgen del Consuelo"],["02:30","Las Cruces"],["03:00","Se recoge"]]],
  'los-estudiantes-almeria': [28, ["ORACIÓN","ESPERANZA"], [["20:00","Sale"],["20:30","Almedina"],["21:00","Pedro Jover"],["21:30","Arráez"],["22:00","Las Tiendas"],["22:30","Santiago"],["23:00","Ricardos"],["23:30","Carrera oficial"],["00:00","Virgen del Mar"],["00:30","Catedral"],["01:00","Entra"]], [["20:30","Las Puras"],["21:00","Almedina"],["21:30","La Reina"],["22:00","UNED"],["22:30","Las Claras"],["23:00","Plaza Flores"],["23:30","San Pedro"],["00:00","Carrera oficial"],["00:30","Virgen del Mar"],["01:00","Catedral"],["01:30","Se recoge"]]],
  'rosario-del-mar-almeria': [36, ["PENAS","ROSARIO"], [["20:00","Sale"],["20:30","Carrera oficial"],["21:00","Catedral"],["21:30","Velázquez"],["22:00","La Reina"],["22:30","Juez"],["23:00","Santiago"],["23:30","San Pedro"],["00:00","Lachambre"],["00:30","Entra"]], [["20:30","Sale"],["21:00","Lucano"],["21:30","General Castaños"],["22:00","Hospital"],["22:30","La Reina"],["23:00","Las Claras"],["23:30","Plaza Flores"],["00:00","Dr. Gómez Ulla"],["00:30","Paseo"],["01:00","Se recoge"]]],
  'las-angustias-almeria': [36, ["BUENA MUERTE","ANGUSTIAS"], [["19:00","Sale"],["19:30","Pta. de Purchena"],["20:00","San Pedro"],["20:30","Carrera oficial"],["21:00","Virgen del Mar"],["21:30","Catedral"],["22:00","Mariana"],["22:30","Ricardos"],["23:00","Navarro Rodrigo"],["23:30","Entra"]], [["19:30","San Sebastián"],["20:00","Santiago"],["20:30","Ricardos"],["21:00","Carrera oficial"],["21:30","Virgen del Mar"],["22:00","Catedral"],["22:30","Jovellanos"],["23:00","San Pedro"],["23:30","Navarro Rodrigo"],["00:00","Se recoge"]]],
  'el-encuentro-jesus-nazareno-almeria': [36, ["NAZARENO","AMARGURA"], [["18:30","Sale","18:45"],["19:00","Plaza de España"],["19:30","El Salvador"],["20:00","Sierra Alhamilla"],["20:30","Cable Inglés"],["21:00","Plaza Circular"],["21:30","Carrera oficial"],["22:00","Virgen del Mar"],["22:30","Catedral"],["23:00","Bendicho"],["23:30","Real"],["00:00","Gerona"],["00:30","Santa Teresa"],["01:00","La Marina"],["01:30","Entra"]], [["19:30","La Marina"],["20:00","Sierra Alhamilla"],["20:30","Santa Teresa"],["21:00","Plaza Circular"],["21:30","Marqués de Comillas"],["22:00","Carrera oficial"],["22:30","Virgen del Mar"],["23:00","Catedral"],["23:30","Bendicho"],["00:00","Masnou"],["00:30","Plaza Circular"],["01:00","Sierra Alhamilla"],["01:30","El Salvador"],["02:00","Se recoge"]]],
  'el-silencio-descendimiento-almeria': [36, ["DESCENDIMIENTO","CONSUELO"], [["21:00","Sale"],["21:30","Las Cruces"],["22:00","Santiago"],["22:30","Carrera oficial"],["23:00","Virgen del Mar"],["23:30","Catedral"],["00:00","Las Claras"],["00:30","Santiago"],["01:00","Entra"]], [["21:30","Sale"],["22:00","Plaza V. del Consuelo"],["22:30","San Pedro"],["23:00","Carrera oficial"],["23:30","Virgen del Mar"],["00:00","Catedral"],["00:30","Plaza del Monte"],["01:00","Puerta de Purchena"],["01:30","Se recoge"]]],
  'el-santo-sepulcro-almeria': [41, ["SANTO SEPULCRO","DOLORES"], [["19:00","Sale"],["19:30","Carrera oficial"],["20:00","Virgen del Mar"],["20:30","Catedral"],["21:00","Catedral"],["21:30","Catedral"],["22:00","Mariana"],["22:30","Entra"]], [["20:00","Carrera oficial"],["20:30","Virgen del Mar"],["21:00","Catedral"],["21:30","Catedral"],["22:00","Cervantes"],["22:30","Real"],["23:00","Se recoge"]]],
  'la-caridad-almeria': [41, ["CARIDAD"], [["20:00","Sale"],["20:30","Artés de Arcos"],["21:00","Los Picos"],["21:30","Carrera oficial"],["22:00","Virgen del Mar"],["22:30","Catedral"],["23:00","Bendicho"],["23:30","Gravina"],["00:00","Entra"]]],
  'la-soledad-almeria': [41, ["VUELTA DEL SEPULCRO","SOLEDAD"], [["20:00","Sale"],["20:30","Pósito"],["21:00","Plaza Vieja"],["21:30","San Pedro"],["22:00","Carrera oficial"],["22:30","Virgen del Mar"],["23:00","Catedral"],["23:30","Tiendas"],["00:00","Entra"]], [["20:30","Quisco Amalia"],["21:00","Arco del Ayto."],["21:30","Real"],["22:00","Conde Ofalia"],["22:30","General Tamayo"],["23:00","Trajano"],["23:30","Catedral"],["00:00","UNED"],["00:30","Se recoge"]]],
};
// El Resucitado no tiene rejilla: su tabla «Hora / Resucitado» va en la p. 42, con su ficha.
ALM_REJILLA['el-resucitado-almeria'] = [42, ['RESUCITADO'], [['10:00', 'Sale'], ['10:30', 'Calzada de Castro'], ['11:00', 'Gregorio Marañón'], ['11:30', 'Navarro Rodrigo'], ['12:00', 'Carrera oficial'], ['12:30', 'Virgen del Mar'], ['13:00', 'Catedral'], ['13:30', 'Mariana'], ['14:00', 'Santiago'], ['14:30', 'San Sebastián'], ['15:00', 'Paco Aquino'], ['15:30', 'Entra']]];
for (const [slug, [pag, cols, paso, palio]] of Object.entries(ALM_REJILLA)) {
  const h = D.hermandades.find((x) => x.slug === slug); if (!h) { console.warn('ALM_REJILLA: no está la ficha', slug); continue; }
  const pts = (l) => l.map(([fila, lugar, hora]) => ({ fila, lugar, ...(hora ? { hora } : {}) }));
  out.hermandades[slug] = { ciudad: 'almeria', dia: h.dia, fuente: (FUENTES.find(([c]) => c === 'almeria') || [])[2], pdf: 'ALMERIA 26.pdf', tramos: { paso: pts(paso), ...(palio ? { palio: pts(palio) } : {}) }, rejilla: `ALMERIA 26.pdf, p. ${pag} (${cols.join(' / ')})` };
}
for (const [slug, x] of Object.entries(A_MANO)) {
  const h = D.hermandades.find((y) => y.slug === slug), e = out.hermandades[slug];
  if (!h) { console.warn('A_MANO: no está la ficha', slug); continue; }
  const tramos = Object.fromEntries(Object.entries(x.tramos).map(([k, pts]) => [k, pts.map(([fila, lugar, hora]) => ({ fila, lugar, ...(hora ? { hora } : {}) }))]));
  // horas de la Nómina de vísperas: la salida en la primera «Salida» del tramo y la entrada en su última «Entrada», si no llevan hora
  for (const [k, hs] of Object.entries(x.nomina || {})) for (const [lugar, hora] of Object.entries(hs)) {
    const pts = tramos[k] || [], es = pts.map((p) => p.lugar === lugar), i = lugar === 'Entrada' ? es.lastIndexOf(true) : es.indexOf(true);
    if (i < 0 || pts[i].hora) { console.warn('A_MANO, nómina: no pongo', slug, k, lugar, hora); continue; }
    pts[i].hora = hora;
  }
  const hf = x.nomina ? NOMINA_VISPERAS : x.horas_fuente || (e && e.horas_fuente);
  out.hermandades[slug] = { ciudad: h.ciudad, dia: h.dia, fuente: x.fuente ? FUENTE_A_MANO[x.fuente] : e ? e.fuente : (FUENTES.find(([c]) => c === h.ciudad) || [])[2] || '', pdf: x.pdf, ...(hf ? { horas_fuente: hf } : {}), tramos, a_mano: `${x.pdf}, p. ${x.pagina}`, ...(x.consejo ? { consejo: x.consejo } : {}), ...(x.pendiente ? { pendiente: x.pendiente } : {}) };
}
for (const [slug, e] of Object.entries(out.hermandades)) if (e.ciudad === 'granada') {
  if (PAG_GR[slug]) e.fuente = fuenteGR(slug); else console.warn('Granada sin página en la guía oficial:', slug);
}
// limpieza final de etiquetas en todas las ciudades
const lim = { quitados: 0, horasRescatadas: 0, corregidos: 0 };
for (const [slug, e] of Object.entries(out.hermandades)) for (const k of Object.keys(e.tramos)) {
  const r = limpiar(e.ciudad, e.tramos[k], e.a_mano); e.tramos[k] = r.pts; lim.quitados += r.quitados; lim.horasRescatadas += r.horasRescatadas;
  lim.corregidos += corregir(slug, k, e.tramos[k]);
}
const OUT = path.join(DIR, '..', 'sources', 'itinerarios-2026.json');
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
const por = {}; for (const e of Object.values(out.hermandades)) por[e.ciudad] = (por[e.ciudad] || 0) + 1;
console.log('Málaga horarios:', JSON.stringify(est), '· limpieza:', JSON.stringify(lim));
console.log('Con itinerario:', Object.keys(out.hermandades).length, JSON.stringify(por), '· sin emparejar:', out.sin_emparejar.length);
for (const s of out.sin_emparejar) console.log('  ?', s.ciudad, s.dia, '|', s.cabecera, s.sub || '', '→', s.opciones.join(' '));
