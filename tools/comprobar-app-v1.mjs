// Ocho Capitales: el paquete de datos de la app (/app/v1/, paqueteApp en site/build.mjs) está entero y cuadra con su manifiesto.
// La publicación se para si:
//   - en la raíz del dominio (base «/») falta app/v1/manifest.json, o no se puede leer, o su «esquema» no es 1;
//   - un archivo del manifiesto no existe, o su tamaño («bytes») o su sha256 no coinciden, o JSON.parse falla con él;
//   - la «version» no es la que sale de las huellas (12 primeros hex del sha256 de las líneas «nombre:sha256», por nombre, con «\n»);
//   - hay en app/v1/ un archivo que el manifiesto no lista;
//   - falta alguno de los archivos del plan mínimo (avisos, temporada, capitales, hermandades, agenda, y recorridos/ y sedes/ de las 8)
//     o de la segunda entrega (bandas, imagineros, marchas, marchas-fuentes, buscar y buscar-marchas);
//   - «perezoso: true» no está justo en marchas, marchas-fuentes y buscar-marchas (la app solo baja esos cuando los necesita);
//   - en marchas.json o marchas-fuentes.json se cita o se enlaza una partitura (Pablo, 13-nov: la partitura no se enseña ni se cita):
//     una fuente cuyo rótulo diga «partitura» o la Biblioteca Nacional (sus fichas de marchas son de partituras), que aporte «partitura»
//     o que enlace bne.es; en marchas.json, una clave que no es de la ficha ligera (como la lista «partituras») o un enlace a bne.es.
//     Los títulos y demás textos de las marchas no se miran: una marcha puede llamarse «Partitura de…» (ronda 1, 30-nov);
//   - en marchas.json, un «vt» que no sea una posición de «grabaciones», o que vaya en una marcha sin vídeo, o un texto con saltos de línea;
//   - en hermandades.json, «bandas» junto a «acompanamiento» (la web solo enseña esas bandas sin acompañamiento) o una banda que no
//     está en bandas.json; o un «horaFuente» o «carrera.fuente» que la lista «Fuentes» de la ficha no enseña como fuente de ese dato,
//     ni en el paquete ni en la web (acerca/fuentes/<capital>/, la sección de la ficha); lo mismo con «horaFuenteTexto» y
//     «carrera.fuenteTexto», las fuentes sin enlace, en «fuentesTexto» y en las líneas sin enlace de la web; o una línea de
//     «fuentesTexto» con «url», sin rótulo o sin campos, o que la web no enseña;
//   - agenda.json no empieza ayer (hora de Madrid; o anteayer, si la compilación cruzó la medianoche), no lleva los mismos actos que
//     /calendario/ desde ahí (le falta o le sobra alguno, o cambia lo que la web enseña de él: fecha, tipo, capital, título, hora,
//     hermandad, «Confirmado», nota o fuente), no lleva ninguno cuando el Calendario sí tiene, o su «hasta» no es la última fecha
//     que lleva; y también si falta calendario/index.html, con el que se compara;
//   - buscar.json lleva noticias (la app las tiene en su pestaña) o una fila con un número de campos distinto al de «campos».
// Con otra base (la copia de GitHub Pages) el paquete no se escribe: si no está, no pasa nada.
// Uso: node tools/comprobar-app-v1.mjs <carpeta de la web> <base, «/» o «/ocho-capitales/»>
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const DIST = process.argv[2] || 'site/dist';
const BASE = process.argv[3] || '/';
const DIR = path.join(DIST, 'app', 'v1');
const MAN = path.join(DIR, 'manifest.json');
const CAPITALES = ['sevilla', 'malaga', 'granada', 'cordoba', 'cadiz', 'huelva', 'almeria', 'jaen'];
const MINIMO = ['avisos.json', 'temporada.json', 'capitales.json', 'hermandades.json', 'agenda.json', ...CAPITALES.flatMap((c) => [`recorridos/${c}.json`, `sedes/${c}.json`])];
const SEGUNDA = ['bandas.json', 'imagineros.json', 'marchas.json', 'marchas-fuentes.json', 'buscar.json', 'buscar-marchas.json'];
const PEREZOSOS = new Set(['marchas.json', 'marchas-fuentes.json', 'buscar-marchas.json']);
let errores = 0;
const mal = (m) => { if (errores < 40) console.log('ERROR', m); errores++; };

if (!fs.existsSync(MAN)) {
  if (BASE === '/') { console.log('ERROR falta app/v1/manifest.json (el paquete de la app)'); process.exit(1); }
  console.log(`Paquete de la app: no se escribe con la base ${BASE}`); process.exit(0);
}
let m = null;
try { m = JSON.parse(fs.readFileSync(MAN, 'utf8')); } catch (e) { console.log('ERROR app/v1/manifest.json no es JSON: ' + e.message); process.exit(1); }
if (!m || m.esquema !== 1) mal('el manifiesto no tiene «esquema»: 1');
if (!/^https:\/\//.test((m && m.base) || '')) mal('el manifiesto no tiene «base» con https');
const archivos = (m && m.archivos) || {};
const leidos = {};
let total = 0;
for (const [nombre, a] of Object.entries(archivos)) {
  const f = path.join(DIR, nombre);
  if (!fs.existsSync(f)) { mal(`${nombre}: está en el manifiesto y no existe`); continue; }
  const buf = fs.readFileSync(f);
  total += buf.length;
  if (buf.length !== a.bytes) mal(`${nombre}: pesa ${buf.length} bytes y el manifiesto dice ${a.bytes}`);
  if (createHash('sha256').update(buf).digest('hex') !== a.sha256) mal(`${nombre}: su sha256 no es el del manifiesto`);
  try { leidos[nombre] = JSON.parse(buf.toString('utf8')); } catch (e) { mal(`${nombre}: JSON.parse falla (${e.message})`); }
  if (!!a.perezoso !== PEREZOSOS.has(nombre)) mal(`${nombre}: ${PEREZOSOS.has(nombre) ? 'tiene que llevar «perezoso: true»' : 'no puede ser perezoso (la app lo necesita siempre)'}`);
}
const version = createHash('sha256').update(Object.keys(archivos).sort().map((k) => k + ':' + archivos[k].sha256).join('\n')).digest('hex').slice(0, 12);
if (m && m.version !== version) mal(`la versión del manifiesto (${m.version}) no es la de sus huellas (${version})`);
for (const n of [...MINIMO, ...SEGUNDA]) if (!archivos[n]) mal(`falta ${n} en el manifiesto`);
const anda = (d, pre = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? anda(path.join(d, e.name), pre + e.name + '/') : [pre + e.name]));
for (const f of anda(DIR)) if (f !== 'manifest.json' && !archivos[f]) mal(`app/v1/${f} no está en el manifiesto`);

// Sin partituras en las marchas (Pablo, 13-nov: la partitura no se enseña ni se cita). Se mira solo donde puede ir una cita, y no en
// los textos de la ficha: una marcha o un disco pueden llamarse «Partitura de…» sin citar nada, y eso no puede parar la web (ronda 1).
//   - marchas-fuentes.json: el rótulo de cada fuente (ni «partitura» ni la Biblioteca Nacional, cuyas fichas de marchas son de
//     partituras), su enlace (ni bne.es ni «partitur») y lo que aporta (nunca «partitura»); cada marcha, solo con «f» y «nota»;
//   - marchas.json: solo las claves de la ficha ligera (ni «partituras» ni otra lista del catálogo) y ningún enlace a bne.es.
const recorre = (x, ruta, fn) => {
  if (typeof x === 'string') return fn(x, ruta);
  if (Array.isArray(x)) return x.forEach((v, i) => recorre(v, ruta + '[' + i + ']', fn));
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) recorre(v, ruta + '.' + k, fn);
};
const BNE = /\bbne\.es\b/i, ROTULO_PARTITURA = /partitur|biblioteca nacional/i;
if (leidos['marchas-fuentes.json']) {
  const MF = leidos['marchas-fuentes.json'].marchas;
  if (!MF || typeof MF !== 'object' || Array.isArray(MF)) mal('marchas-fuentes.json: tiene que ser { columnas: [...], marchas: { <slug>: { f, nota } } }');
  else {
    const malas = [];
    for (const [s, x] of Object.entries(MF)) {
      for (const k of Object.keys(x || {})) if (k !== 'f' && k !== 'nota') malas.push(`${s}: clave «${k}» (solo van «f» y «nota»)`);
      for (const l of (x && x.f) || []) {
        if (!Array.isArray(l) || l.length !== 3 || !Array.isArray(l[2])) { malas.push(`${s}: una fuente que no es [rótulo, enlace, [aporta]]`); continue; }
        const [rotulo, url, aporta] = l;
        if (ROTULO_PARTITURA.test(rotulo)) malas.push(`${s}: la fuente «${String(rotulo).slice(0, 60)}» es de partituras`);
        if (BNE.test(url) || /partitur/i.test(url)) malas.push(`${s}: enlaza una partitura (${String(url).slice(0, 80)})`);
        if (aporta.some((a) => /partitur/i.test(a))) malas.push(`${s}: una fuente que aporta «partitura»`);
      }
    }
    malas.slice(0, 5).forEach((t) => mal('marchas-fuentes.json: ' + t));
    if (malas.length > 5) mal(`marchas-fuentes.json: ${malas.length} citas o enlaces de partituras en total`);
  }
}
const CLAVES_MARCHA = new Set(['s', 't', 'a', 'as', 'y', 'f', 'ar', 'tipo', 'h', 'ti', 'est', 'ded', 'c', 'v', 'vt', 'rep', 'es', 'lu']);
if (leidos['marchas.json'] && Array.isArray(leidos['marchas.json'].marchas)) {
  const malas = [];
  leidos['marchas.json'].marchas.forEach((x, i) => {
    for (const k of Object.keys(x || {})) if (!CLAVES_MARCHA.has(k)) malas.push(`${(x && x.s) || i}: clave «${k}», que no es de la ficha ligera`);
    // los textos, en una sola línea (como los enseña la web); y ningún enlace a la Biblioteca Nacional
    recorre(x, (x && x.s) || String(i), (t, ruta) => { if (BNE.test(t)) malas.push(`${ruta}: enlaza la Biblioteca Nacional`); if (/[\r\n]/.test(t)) malas.push(`${ruta}: lleva un salto de línea o un retorno de carro`); });
  });
  malas.slice(0, 5).forEach((t) => mal('marchas.json: ' + t));
  if (malas.length > 5) mal(`marchas.json: ${malas.length} fallos de este tipo en total`);
}
// hermandades.json: las fichas de banda enlazadas («bandas»), con la regla de la web (pageHerm, datosMenu, datosCunao): solo en las
// hermandades sin acompañamiento, y cada una, una banda de bandas.json (ronda 1: con acompañamiento salían 21 que la web no enseña)
if (leidos['hermandades.json'] && Array.isArray(leidos['hermandades.json'].hermandades)) {
  const B = new Set(((leidos['bandas.json'] && leidos['bandas.json'].bandas) || []).map((b) => b.s));
  const H = leidos['hermandades.json'].hermandades;
  const juntas = H.filter((h) => h.acompanamiento && h.bandas).map((h) => h.s);
  if (juntas.length) mal(`hermandades.json: ${juntas.length} hermandades llevan «bandas» junto a «acompanamiento» (la web no las enseña): ${juntas.slice(0, 3).join(', ')}`);
  if (B.size) { const rotas = H.flatMap((h) => (h.bandas || []).filter((s) => !B.has(s)).map((s) => h.s + ' → ' + s)); if (rotas.length) mal(`hermandades.json: ${rotas.length} bandas que no están en bandas.json: ${rotas.slice(0, 3).join(', ')}`); }
  // horaFuente y carrera.fuente: solo las que la lista «Fuentes» de la ficha enseña como fuente de ese dato (coordinación, 1-dic):
  // una línea con esa misma dirección que diga «hora» o «carrera». Si la web no la enseña, no va.
  // Se mira en la lista «fuentes» del paquete y en la web de verdad: la sección de la ficha en «Fuentes y metodología»
  // (acerca/fuentes/<capital>/, adonde lleva «Fuentes de esta ficha»), con un enlace a esa dirección cuyo texto diga «hora» o
  // «carrera» (ronda 1 de la revisión, 1-dic: una línea inventada solo en el paquete pasaba).
  const enseña = (h, url, re) => (h.fuentes || []).some((f) => f.url === url && (f.campos || []).some((c) => re.test(c)));
  const desHtml = (t) => t.replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const paginas = new Map();
  // la sección de la ficha en acerca/fuentes/<capital>/ (vacía si no está)
  const seccionWeb = (h) => {
    const f = path.join(DIST, 'acerca', 'fuentes', String(h.c || ''), 'index.html');
    if (!paginas.has(f)) paginas.set(f, fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
    const html = paginas.get(f), i = html.indexOf(`id="${h.s}"`);
    if (i < 0) return '';
    const fin = html.indexOf('</section>', i);
    return html.slice(i, fin < 0 ? undefined : fin);
  };
  const lineasWeb = (h) => [...seccionWeb(h).matchAll(/<li><a href="([^"]*)"[^>]*>[\s\S]*?<\/a><span>([\s\S]*?)<\/span><\/li>/g)].map(([, href, sp]) => ({ url: desHtml(href), campos: desHtml(sp).split(/[,;]\s*/).map((s) => s.trim()) }));
  const enseñaWeb = (h, url, re) => lineasWeb(h).some((l) => l.url === url && l.campos.some((c) => re.test(c)));
  const ocultas = H.flatMap((h) => [...(h.horaFuente && (!h.hora || !enseña(h, h.horaFuente, /^hora\b/)) ? [h.s + ' (hora)'] : []), ...(h.carrera && h.carrera.fuente && !enseña(h, h.carrera.fuente, /carrera/) ? [h.s + ' (carrera)'] : [])]);
  if (ocultas.length) mal(`hermandades.json: ${ocultas.length} fuentes de hora o de carrera que la ficha no enseña como tales: ${ocultas.slice(0, 3).join(', ')}`);
  const fueraWeb = H.flatMap((h) => [...(h.horaFuente && !enseñaWeb(h, h.horaFuente, /^hora\b/) ? [h.s + ' (hora)'] : []), ...(h.carrera && h.carrera.fuente && !enseñaWeb(h, h.carrera.fuente, /carrera/) ? [h.s + ' (carrera)'] : [])]);
  if (fueraWeb.length) mal(`hermandades.json: ${fueraWeb.length} fuentes de hora o de carrera que la web no enseña como tales en acerca/fuentes/<capital>/: ${fueraWeb.slice(0, 3).join(', ')}`);
  // Las fuentes sin enlace (Pablo, 1-dic: «A»; el itinerario impreso de la Agrupación de Córdoba y los programas de Canal Sur Radio):
  // en el paquete, «fuentesTexto» con { rotulo, campos } y sin «url», y «horaFuenteTexto» o «carrera.fuenteTexto»; en la web, una
  // línea <li><cite>rótulo</cite><span>campos</span></li> en la misma sección. Cada línea de «fuentesTexto» tiene que estar en la web,
  // y cada «…FuenteTexto», en «fuentesTexto» y en la web como fuente de ese dato.
  const textosWeb = (h) => [...seccionWeb(h).matchAll(/<li><cite>([\s\S]*?)<\/cite><span>([\s\S]*?)<\/span><\/li>/g)].map(([, t, sp]) => ({ rotulo: desHtml(t), campos: desHtml(sp).split(/[,;]\s*/).map((s) => s.trim()) }));
  const enseñaTexto = (lineas, t, re) => lineas.some((l) => l.rotulo === t && (l.campos || []).some((c) => re.test(c)));
  const malTexto = [];
  for (const h of H) {
    if (h.fuentesTexto !== undefined && !Array.isArray(h.fuentesTexto)) { malTexto.push(`${h.s}: «fuentesTexto» no es una lista`); continue; }
    const web = h.fuentesTexto || h.horaFuenteTexto || (h.carrera && h.carrera.fuenteTexto) ? textosWeb(h) : [];
    for (const f of h.fuentesTexto || []) {
      if (!f || 'url' in f || !f.rotulo || !Array.isArray(f.campos) || !f.campos.length) malTexto.push(`${h.s}: una línea de «fuentesTexto» que no es { rotulo, campos } sin «url»`);
      else if (!f.campos.every((c) => enseñaTexto(web, f.rotulo, new RegExp('^' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$')))) malTexto.push(`${h.s}: «${f.rotulo.slice(0, 50)}» no sale así en la web`);
    }
    if (h.horaFuenteTexto && (!h.hora || !enseñaTexto(h.fuentesTexto || [], h.horaFuenteTexto, /^hora\b/) || !enseñaTexto(web, h.horaFuenteTexto, /^hora\b/))) malTexto.push(`${h.s}: «horaFuenteTexto» que la ficha no enseña como fuente de la hora`);
    if (h.carrera && h.carrera.fuenteTexto && (!enseñaTexto(h.fuentesTexto || [], h.carrera.fuenteTexto, /carrera/) || !enseñaTexto(web, h.carrera.fuenteTexto, /carrera/))) malTexto.push(`${h.s}: «carrera.fuenteTexto» que la ficha no enseña como fuente de la carrera`);
  }
  malTexto.slice(0, 5).forEach((t) => mal('hermandades.json: ' + t));
  if (malTexto.length > 5) mal(`hermandades.json: ${malTexto.length} fallos de fuentes sin enlace en total`);
}
// agenda.json (coordinación, 1-dic: la app sin red, fiel a la web):
//   - «desde» es ayer con la hora de Madrid, como lo calcula paqueteApp() (madridNow). Se acepta también anteayer: la red de
//     seguridad corre justo después de compilar, y si la compilación empezó antes de la medianoche y la red acaba después, el
//     «desde» bueno es el del día anterior. Nada más: ni adelantado (faltarían los actos de en medio) ni más atrasado;
//   - los mismos actos que #oc-eventos de /calendario/ desde ese «desde», con todo lo que la web enseña de cada uno: fecha, tipo,
//     capital, título, hora, hermandad, «Confirmado» (v), nota y fuente (los medios y el primer enlace, los que pinta la web);
//   - con actos, si el Calendario los tiene desde ayer; y «hasta», la última fecha del archivo.
// Ronda 1 de la revisión (1-dic): se comparaba desde el «desde» del propio archivo sin mirar que fuese ayer, y una agenda vacía con
// «desde» 9999-12-31, o empezando en junio de 2027 con los actos recortados a juego, pasaba la red.
const AG = leidos['agenda.json'], CAL = path.join(DIST, 'calendario', 'index.html');
if (AG) {
  const pm = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const hoyMs = Date.UTC(+pm.year, +pm.month - 1, +pm.day), dia = (n) => new Date(hoyMs + n * 864e5).toISOString().slice(0, 10);
  const AYER = dia(-1), ANTEAYER = dia(-2);
  const esFecha = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f);
  const desdeBueno = esFecha(AG.desde) && AG.desde <= AYER && AG.desde >= ANTEAYER;
  if (!esFecha(AG.desde)) mal(`agenda.json: «desde» (${AG.desde}) no es una fecha AAAA-MM-DD; tiene que ser ayer, ${AYER} (hora de Madrid)`);
  else if (AG.desde > AYER) mal(`agenda.json: «desde» es ${AG.desde}, después de ayer (${AYER}, hora de Madrid): le faltarían los actos de en medio`);
  else if (AG.desde < ANTEAYER) mal(`agenda.json: «desde» es ${AG.desde} y tiene que ser ayer, ${AYER} (hora de Madrid; o ${ANTEAYER} si la compilación cruzó la medianoche)`);
  if (!Array.isArray(AG.actos)) mal('agenda.json: «actos» no es una lista');
  if (!fs.existsSync(CAL)) mal('falta calendario/index.html: sin él no se puede comparar agenda.json con /calendario/');
  else if (Array.isArray(AG.actos)) {
    const x = /<script type="application\/json" id="oc-eventos">([\s\S]*?)<\/script>/.exec(fs.readFileSync(CAL, 'utf8'));
    let EV = null; try { EV = x ? JSON.parse(x[1]) : null; } catch { EV = null; }
    if (!Array.isArray(EV)) mal('calendario/index.html: no se pueden leer sus actos (#oc-eventos) para compararlos con agenda.json');
    else {
      // con un «desde» malo se compara desde ayer, para decir cuántos actos de la web faltan
      const desde = desdeBueno ? AG.desde : AYER;
      const cuenta = (l) => l.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map());
      const delWeb = EV.filter((e) => e.f >= desde);
      const web = cuenta(delWeb.map((e) => [e.f, e.t, e.c || '', e.n, e.hr || '', e.h || '', e.v ? 1 : 0, e.o || '', e.m || '', e.u || ''].join('|')));
      const app = cuenta(AG.actos.map((e) => [e.fecha, e.tipo, e.c || '', e.t, e.hora || '', e.h || '', e.ok ? 1 : 0, e.nota || '', (e.fuentes || []).map((f) => f.medio).join(', '), (e.fuentes && e.fuentes[0] && e.fuentes[0].url) || ''].join('|')));
      const resta = (a, b) => [...a].flatMap(([k, n]) => Array(Math.max(0, n - (b.get(k) || 0))).fill(k));
      const faltan = resta(web, app), sobran = resta(app, web), corto = (l) => l.slice(0, 2).map((k) => k.split('|').slice(0, 5).join('|')).join(' · ');
      if (!AG.actos.length && delWeb.length) mal(`agenda.json: no lleva ningún acto y /calendario/ enseña ${delWeb.length} desde ${desde}`);
      if (faltan.length) mal(`agenda.json: le faltan ${faltan.length} actos que /calendario/ enseña desde ${desde} (o los lleva distintos): ${corto(faltan)}`);
      if (sobran.length) mal(`agenda.json: lleva ${sobran.length} actos que /calendario/ no enseña así: ${corto(sobran)}`);
      const ultima = [AG.desde, ...AG.actos.map((e) => e.fecha), ...(AG.extraordinarias || []).map((e) => e.fecha)].filter(esFecha).reduce((a, b) => (b > a ? b : a), '');
      if (AG.hasta !== ultima) mal(`agenda.json: «hasta» es ${AG.hasta} y la última fecha que lleva es ${ultima}`);
    }
  }
}
// marchas.json: «vt» (el texto de la grabación) es una posición de «grabaciones», y va justo en las marchas con vídeo
if (leidos['marchas.json']) {
  const { grabaciones: G, marchas: L } = leidos['marchas.json'];
  if (!Array.isArray(G) || !Array.isArray(L)) mal('marchas.json: tiene que ser { grabaciones: [...], marchas: [...] }');
  else { const rotas = L.filter((x) => (x.v ? !(Number.isInteger(x.vt) && x.vt >= 0 && x.vt < G.length) : x.vt !== undefined)).length; if (rotas) mal(`marchas.json: ${rotas} marchas con «vt» fuera de «grabaciones» o sin vídeo`); }
}
// Los índices de Buscar: filas con tantos campos como «campos», y buscar.json sin noticias
for (const n of ['buscar.json', 'buscar-marchas.json']) {
  const b = leidos[n]; if (!b) continue;
  if (!Array.isArray(b.campos) || typeof b.filas !== 'string') { mal(`${n}: tiene que ser { campos: [...], filas: "…" }`); continue; }
  const filas = b.filas ? b.filas.split('\n') : [];
  const rotas = filas.filter((f) => f.split('\t').length !== b.campos.length).length;
  if (rotas) mal(`${n}: ${rotas} filas no tienen ${b.campos.length} campos`);
  if (!filas.length) mal(`${n}: no tiene filas`);
  if (n === 'buscar.json') { const t = b.campos.indexOf('t'), nn = filas.filter((f) => f.split('\t')[t] === 'n').length; if (t < 0) mal('buscar.json: falta el campo «t»'); else if (nn) mal(`buscar.json: lleva ${nn} noticias (no van en el paquete)`); }
}
if (errores) { console.log(`Paquete de la app: ${errores} errores`); process.exit(1); }
console.log(`Paquete de la app: ${Object.keys(archivos).length} archivos y el manifiesto, ${(total / 1024).toFixed(1)} KB, versión ${version}: todo cuadra`);
