// Ocho Capitales: comprobación repetible del modelo único de marchas (tools/sources/marchas.json).
// Falla (código 1) si encuentra un error; los avisos son para revisar a mano. Se pasa antes de cada subida.
// Uso: node tools/comprobar-marchas.mjs [sitemap.xml]   (con el sitemap publicado, comprueba que ninguna dirección de marcha se pierde)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(DIR, '..');
const P = JSON.parse(fs.readFileSync(path.join(RAIZ, 'portal-cofrade/data/portal.json'), 'utf8'));
const U = JSON.parse(fs.readFileSync(path.join(DIR, 'sources/marchas.json'), 'utf8'));
const ESP = JSON.parse(fs.readFileSync(path.join(DIR, 'sources/marchas-espana.json'), 'utf8'));
const HERM = Object.fromEntries(P.hermandades.map((h) => [h.slug, h]));
const CAPS = Object.fromEntries(P.capitales.map((c) => [c.slug, c.nombre]));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const FIABLE = new Set(Object.entries(U.fuentes).filter(([, f]) => f.fiable).map(([k]) => k));
const errores = [], avisos = [];
const err = (m, t) => errores.push(`${m.slug}: ${t}`), av = (m, t) => avisos.push(`${m.slug}: ${t}`);
const caidos = new Set(ESP.marchas.filter((e) => e.caido).map((e) => e.video));
const slugs = new Set();

for (const m of U.marchas) {
  if (!m.slug || slugs.has(m.slug)) err(m, 'dirección vacía o repetida'); slugs.add(m.slug);
  if (!m.titulo) err(m, 'sin título');
  // cada dato que se enseña tiene al menos una fuente, y cada fuente un enlace
  for (const c of ['titulo', 'autor', 'anio', 'formacion', 'video']) if (m[c] && !(m.fuentes[c] || []).length) err(m, `«${c}» sin fuente`);
  for (const fs_ of Object.values(m.fuentes)) for (const f of fs_) if (!m.urls[f] && !(U.fuentes[f] && (U.fuentes[f].url || U.fuentes[f].privada))) err(m, `fuente «${f}» sin enlace`);
  if (m.video && caidos.has(m.video)) err(m, 'enlaza un vídeo retirado de YouTube');
  if (m.anio && !/^\d{4}$/.test(m.anio)) err(m, `año raro: ${m.anio}`);
  if (m.anio && (+m.anio < 1800 || +m.anio > new Date().getFullYear() + 1)) av(m, `año fuera de rango: ${m.anio}`);
  const dAnio = (m.discrepancias || []).find((d) => d.campo === 'anio');
  if (dAnio && m.anio && !dAnio.elegido) err(m, 'año con discrepancia sin fuente elegida');
  const d = m.dedicatoria;
  // la dedicatoria es solo la dedicatoria (1-dic-2026): sin otra nota de la ficha pegada («Duración aproximada…», «TIPO: …», el
  // «Banda» de la nota siguiente de la BNE), sin la fecha delante («en 1975 a la…», la web diría «Dedicada a en 1975…») y sin
  // cortar al final («…de San Gil de», un paréntesis sin cerrar). Se arregla comparando con la fuente, en marchas-dedicatorias-limpias.json.
  if (d && d.texto) {
    const t = d.texto.trim(); const ant = (t.match(/(\S+)\s+Banda$/) || [])[1];
    const mal = /duraci[oó]n aprox/i.test(t) || /\b(?:AUTORÍA|INSTRUMENTACIÓN|AÑO DE COMPOSICIÓN|BANDA QUE LA ESTRENÓ|DEDICATORIA|TIPO|UBICACIÓN GEOGRÁFICA|MÁS DETALLES):/.test(t) || /contacto@/i.test(t) ? 'lleva texto de la ficha del catálogo'
      : ant && !/^(?:la|una|su|sus|de|del|al|a|y|esta|nuestra|mi|tu)$/i.test(ant) ? 'acaba en «Banda», la nota siguiente de la ficha'
      : /^(?:respectivamente\s|en (?:\d{4}|(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) de \d{4})\s)/i.test(t) ? 'empieza por lo que iba tras «Dedicada»'
      : /\s(?:de|del|y|e|a|al|en|con|por|la|el|los|las|su|sus)$/i.test(t) || (t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length ? 'está cortada al final' : '';
    if (mal) err(m, `dedicatoria que ${mal}: «${t}»`);
  }
  // lo mismo para el tipo, la banda que la estrenó y el lugar (1-dic-2026): sin otro campo de la ficha pegado detrás («Marcha para
  // Banda de Música UBICACIÓN GEOGRÁFICA: Cádiz MÁS DETALLES…»). Se arregla en «campos» de marchas-dedicatorias-limpias.json.
  for (const c of ['tipo', 'estreno', 'lugar']) if (m[c] && (/\b(?:AUTORÍA|INSTRUMENTACIÓN|AÑO DE COMPOSICIÓN|BANDA QUE LA ESTRENÓ|DEDICATORIA|TIPO|UBICACIÓN GEOGRÁFICA|MÁS DETALLES):/.test(m[c]) || /contacto@/i.test(m[c]))) err(m, `«${c}» con texto de la ficha del catálogo: «${m[c]}»`);
  if (d && d.hermandad) {
    const h = HERM[d.hermandad];
    if (!h) { err(m, `dedicada a una hermandad que no está en el portal: ${d.hermandad}`); continue; }
    if (d.ciudad !== h.ciudad) err(m, `ciudad de la dedicatoria (${d.ciudad}) distinta de la de la hermandad (${h.ciudad})`);
    // un sitio = una fuente: la revisión hecha con una ficha de Patrimonio Musical cuenta como Patrimonio Musical
    const sitio = (f) => { if (f !== 'rev') return f; const u = m.urls.rev || ''; let h = ''; try { h = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { /* sin url */ } return h === 'patrimoniomusical.com' ? 'pm' : u && u === m.urls.mdpFicha ? 'mdp' : 'rev:' + h; };
    const fiables = new Set((m.fuentes.dedicatoria || []).filter((f) => FIABLE.has(f)).map(sitio));
    const esperado = fiables.size >= 2 ? 'contrastada' : fiables.size === 1 ? 'dedicada' : 'sin-verificar';
    if (d.estado !== esperado) err(m, `estado «${d.estado}» y sus fuentes dicen «${esperado}»`);
    // la dedicatoria no puede nombrar otra capital y no la suya
    const t = ' ' + norm(d.texto) + ' ';
    const otras = Object.entries(CAPS).filter(([s, n]) => s !== h.ciudad && t.includes(' ' + norm(n) + ' '));
    if (otras.length && !t.includes(' ' + norm(CAPS[h.ciudad]) + ' ')) err(m, `la dedicatoria nombra ${otras.map((o) => o[1]).join(', ')}: «${d.texto}»`);
    // una ficha de cyh puede nombrar dos imágenes de la misma hermandad: «Titular A y Titular B» (16-nov)
    // o tres: «A, B y C». Cada titular una vez y sin « y » colgando (auditoría de 258e5bf5)
    //  (formato exacto: «A», «A y B», «A, B y C»: la última separación « y », las anteriores «, »)
    const formaBuena = (seps) => !seps.length || (seps.at(-1) === ' y ' && seps.slice(0, -1).every((p) => p === ', '));
    //  (cada titular con el nombre del portal o sin su anotación final entre paréntesis: «(misterio)»; las comillas «…» se quedan)
    const sinAnot = (t) => String(t || '').replace(/\s*\((?![«"])[^()]*\)\s*$/, '');
    const deTitulares = (s, usados = new Set(), seps = []) => (h.titulares || []).some((x) => {
      if (usados.has(x.nombre)) return false;
      return [...new Set([x.nombre, sinAnot(x.nombre)])].some((nom) => {
        if (s === nom) return formaBuena(seps);
        return [' y ', ', '].some((p) => s.startsWith(nom + p) && deTitulares(s.slice(nom.length + p.length), new Set([...usados, x.nombre]), [...seps, p]));
      });
    });
    if (d.titular && !deTitulares(d.titular)) err(m,`titular «${d.titular}» que no es de ${h.nombre}`);
    if (d.estado === 'sin-verificar') av(m, `sin verificar (${(m.fuentes.dedicatoria || []).join('+')}) → ${h.nombre}`);
  }
  for (const r of m.retiradas || []) if (!r.motivo || !r.fuente) err(m, `retirada de ${r.hermandad} sin motivo o sin fuente`);
  for (const r of m.revision || []) if (!/^https?:\/\//.test(r.url || '')) err(m, 'revisión a mano sin URL de la fuente');
}
// Duplicados (orden de Pablo, 27-oct: «No pueden haber marchas ni dedicatorias duplicadas»): la misma obra no puede estar en
// dos fichas. Misma obra = mismo título (sin artículo inicial) y mismo compositor (apellidos que casan sin contradecirse y
// nombres de pila compatibles, también con varios autores en otro orden) y formación igual o sin indicar. Dos versiones para
// formaciones distintas sí son fichas distintas (se distinguen por la formación).
{
  const kt = (t) => norm(t).replace(/^(el|la|los|las|a la|al|a)\s+/, '');
  const PILA = new Set('jose juan manuel francisco antonio miguel jesus javier luis pedro rafael carlos angel alberto david daniel pablo sergio maria ramon joaquin alejandro fernando jorge vicente andres enrique alfonso emilio eduardo salvador cristobal diego mario victor ignacio gabriel abel ivan oscar raul ruben sebastian perfecto agustin ana isaac primitivo benjamin gines gonzalo desiderio paco bienvenido dionisio nicolas adolfo alfonso fernando gustavo hector jacinto julio ricardo roberto tomas vicente victor alvaro jaime jorge'.split(' '));
  const ap = (a) => norm(a).split(' ').filter((w) => w.length >= 3 && !PILA.has(w) && !['del', 'los', 'las', 'san'].includes(w));
  const pil = (a) => norm(a).split(' ').filter((w) => PILA.has(w));
  const misma = (a, b) => {
    const x = ap(a.autor), y = ap(b.autor);
    if (!x.some((w) => y.includes(w))) return false;
    if (x.some((w) => !y.includes(w)) && y.some((w) => !x.includes(w))) return false;
    const pa = pil(a.autor), pb = pil(b.autor); if (pa.length && pb.length && !pa.some((w) => pb.includes(w))) return false;
    if (a.formacion && b.formacion && norm(a.formacion) !== norm(b.formacion)) return false;
    const ha = a.dedicatoria && a.dedicatoria.hermandad, hb = b.dedicatoria && b.dedicatoria.hermandad;
    return !(ha && hb && ha !== hb);
  };
  const g = new Map(); for (const m of U.marchas) { const k = kt(m.titulo); if (k) (g.get(k) || g.set(k, []).get(k)).push(m); }
  let dups = 0;
  for (const v of g.values()) for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (misma(v[i], v[j])) { dups++; err(v[i], `duplicada con ${v[j].slug} («${v[j].titulo}», ${v[j].autor})`); }
  // dedicatorias repetidas: en una hermandad, la misma obra no puede salir dos veces
  const porH = new Map(); for (const m of U.marchas) if (m.dedicatoria && m.dedicatoria.hermandad) { const k = m.dedicatoria.hermandad + '|' + kt(m.titulo) + '|' + ap(m.autor).sort().join(' ') + '|' + norm(m.formacion); if (porH.has(k)) err(m, `dedicatoria repetida en ${m.dedicatoria.hermandad} (también ${porH.get(k)})`); else porH.set(k, m.slug); }
  console.log(`duplicados: ${dups}`);
  // Versiones (la misma obra en otra formación, dentro de una ficha): cada una con su formación, distinta de la de la ficha, y con
  // fuente; la dirección de la ficha que se unió sigue viva como alias (redirige)
  for (const m of U.marchas) for (const v of m.versiones || []) {
    if (!v.formacion || norm(v.formacion) === norm(m.formacion)) err(m, `versión sin formación o con la misma de la ficha (${v.formacion || '—'})`);
    if (!(v.fuentes || []).length) err(m, `versión para ${v.formacion} sin fuente`);
    if (v.slug && !(m.alias || []).includes(v.slug)) err(m, `la dirección de la versión ${v.slug} no redirige a la ficha`);
  }
  // Probables duplicados que quedan por revisar a mano: mismo título y compositor escrito casi igual («Lembergh» / «Lembherg»,
  // «Gálvez Vera» / «Gálvez Martín»). No se unen solos (pueden ser dos personas: Sánchez Molero y Sánchez Martín); se avisan.
  {
    const lev1 = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
    const parecidos = (a, b) => {
      const x = ap(a), y = ap(b); if (!x.length || !y.length || norm(a) === norm(b)) return false;
      if (x[0] !== y[0] && !(x[0].length >= 5 && lev1(x[0], y[0]) <= 2)) return false; // el primer apellido casa
      const px = pil(a), py = pil(b); if (px.length && py.length && px[0] !== py[0]) return false; // el primer nombre de pila, también
      return true;
    };
    let prob = 0;
    for (const v of g.values()) for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const a = v[i], b = v[j];
      if (misma(a, b) || !parecidos(a.autor, b.autor)) continue;
      prob++; av(a, `¿la misma obra que ${b.slug}? («${b.titulo}», ${b.autor}${b.anio ? ', ' + b.anio : ''}, ${b.formacion || 'sin formación'}) frente a ${a.autor}${a.anio ? ', ' + a.anio : ''}, ${a.formacion || 'sin formación'}: revisar con fuente`);
    }
    console.log(`probables duplicados por revisar: ${prob}`);
  }
  // Altas nuevas (Pablo, 3-nov: «para añadir nuevas primero tengo que saber las que tengo para no duplicar»): cada marcha que no
  // estaba en origin/main se compara con todas las demás de forma más laxa que arriba: título sin tildes, signos, artículos ni
  // espacios («Iesu Christe» = «Iesuchriste»), con una o dos letras de diferencia, y un apellido del compositor que casa con una
  // letra de margen («Marín» = «Martín»). Si se parece, es error: o se completa la ficha que ya existe, o se apunta el par en
  // tools/sources/marchas-distintas.json con la fuente que dice que son obras distintas.
  let previas = null;
  try { previas = new Set(JSON.parse(execFileSync('git', ['show', 'origin/main:tools/sources/marchas.json'], { cwd: RAIZ, maxBuffer: 1 << 30, encoding: 'utf8' })).marchas.flatMap((m) => [m.slug, ...(m.alias || [])])); }
  catch (e) { avisos.push('altas nuevas: no se pudo leer origin/main, no se comparan'); }
  if (previas) {
    const DIST = fs.existsSync(path.join(DIR, 'sources/marchas-distintas.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'sources/marchas-distintas.json'), 'utf8')).pares : [];
    const distintas = (a, b) => DIST.some((p) => p.fuente && ((p.a === a && p.b === b) || (p.a === b && p.b === a)));
    const k2 = (t) => norm(t).replace(/\b(el|la|los|las|lo|un|una|de|del|y|a|al|en)\b/g, ' ').replace(/\s+/g, '');
    const lev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
    const tituloParecido = (a, b) => a === b || (Math.min(a.length, b.length) >= 6 && lev(a, b) <= (a.length >= 12 ? 2 : 1));
    const autorParecido = (a, b) => { const x = ap(a), y = ap(b); return x.some((w) => y.some((z) => w === z || (w.length >= 5 && lev(w, z) <= 1))); };
    const todas = U.marchas.map((m) => ({ m, k: k2(m.titulo) }));
    let altas = 0, parecidas = 0;
    for (const { m, k } of todas) {
      if (previas.has(m.slug)) continue;
      altas++;
      for (const o of todas) if (o.m !== m && tituloParecido(k, o.k) && autorParecido(m.autor, o.m.autor) && !distintas(m.slug, o.m.slug)) { parecidas++; err(m, `alta nueva parecida a ${o.m.slug} («${o.m.titulo}», ${o.m.autor}): completa esa ficha o apunta el par en marchas-distintas.json con su fuente`); }
    }
    console.log(`altas nuevas frente a origin/main: ${altas} · parecidas a una que ya estaba: ${parecidas}`);
  }
}
// Bandas: dos fichas con el mismo nombre y la misma localidad son la misma banda partida en dos (Jesús Despojado, 27-oct)
{
  const vistas = new Map();
  for (const b of P.bandas) { const k = norm(b.nombre) + '|' + norm(b.localidad); if (vistas.has(k)) errores.push(`banda duplicada: ${b.slug} y ${vistas.get(k)} («${b.nombre}», ${b.localidad})`); else vistas.set(k, b.slug); }
  // nombres casi iguales: el mismo con la localidad pegada al final y sin localidad («… Despojado de Jaén», sin localidad)
  for (const b of P.bandas) { if (b.localidad) continue; const m = b.nombre.match(/^(.*)\s+de\s+(\S.*)$/); if (m && vistas.has(norm(m[1]) + '|' + norm(m[2]))) errores.push(`banda casi repetida: ${b.slug} y ${vistas.get(norm(m[1]) + '|' + norm(m[2]))} («${b.nombre}» sin localidad)`); }
  // Nombre casi igual en la misma localidad (4-nov, Pablo: «quitar duplicidades YA»): se quitan «Banda de Música», «Municipal», «Sinfónica»,
  // «Nuestro Padre», «de <localidad>»…, sin mezclar tipos (la de cornetas y la de música de un pueblo son dos bandas). Cada par se resuelve en
  // tools/sources/bandas-unidas.json: en «unidas» si son la misma (con su fuente) o en «distintas» si no lo son (también con fuente).
  const BU = JSON.parse(fs.readFileSync(path.join(DIR, 'sources/bandas-unidas.json'), 'utf8'));
  const tipoB = (s) => (/cornetas|\bbct\b/.test(s) ? 'cct' : /agrupacion|^am /.test(s) ? 'am' : /capilla/.test(s) ? 'cap' : 'bm');
  const nucleo = (b) => { const l = norm(b.localidad); let s = norm(b.nombre).replace(/\b(sinfonica|municipal|de musica|musical|juvenil)\b/g, ' ');
    if (l) s = s.replace(new RegExp('\\b(de |del )?' + l + '$'), ' ');
    return s.replace(/\b(nuestro padre|nuestra senora|maria santisima|santisimo|jesus|banda|cornetas|tambores|agrupacion|asociacion|de|del|la|el|los|las|y|maestro)\b/g, ' ').replace(/\s+/g, ' ').trim(); };
  const lev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
  const par = (a, b) => [norm(a), norm(b)].sort().join('|');
  const resueltos = new Set(BU.distintas.map((x) => par(x.a, x.b) + '|' + norm(x.localidad)));
  for (const x of BU.correcciones || []) if (!x.fuente) errores.push(`bandas-unidas.json: corrección de «${x.nombre}» sin fuente`);
  for (const x of BU.distintas) if (!x.fuente) errores.push(`bandas-unidas.json: «${x.a}» y «${x.b}» como distintas sin fuente`);
  for (const x of BU.unidas) { if (!x.fuente) errores.push(`bandas-unidas.json: «${x.de.nombre}» unida sin fuente`); if (vistas.has(norm(x.de.nombre) + '|' + norm(x.de.localidad))) errores.push(`bandas-unidas.json: «${x.de.nombre}» (${x.de.localidad}) sigue teniendo ficha propia (¿no está «${x.a.nombre}» con esa localidad?)`); }
  const B = P.bandas.map((b) => ({ b, k: nucleo(b), l: norm(b.localidad), t: tipoB(norm(b.nombre)) }));
  let casi = 0;
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
    const x = B[i], y = B[j];
    if (x.t !== y.t || !x.k || !y.k || (x.l !== y.l && !(x.l && y.l && (x.l.startsWith(y.l) || y.l.startsWith(x.l))))) continue;
    if (!(x.k === y.k || lev(x.k, y.k) <= 2 || (x.k.length > 5 && y.k.length > 5 && (x.k.includes(y.k) || y.k.includes(x.k))))) continue;
    if (resueltos.has(par(x.b.nombre, y.b.nombre) + '|' + x.l) || resueltos.has(par(x.b.nombre, y.b.nombre) + '|' + y.l)) continue;
    casi++; avisos.push(`bandas con nombre casi igual en ${x.b.localidad || y.b.localidad}: ${x.b.slug} («${x.b.nombre}») y ${y.b.slug} («${y.b.nombre}»): únelas o apúntalas como distintas en bandas-unidas.json, con su fuente`);
  }
  console.log(`bandas: ${P.bandas.length} · con nombre casi igual en la misma localidad, sin resolver: ${casi}`);
}
// Orden de paso (tools/sources/orden-paso.json): dentro de una jornada, el orden oficial va por la hora de CARRERA OFICIAL, no por la de
// salida (La Paz sale antes que la Borriquita y pasa después). Error si la hora de carrera no sube, si el orden se repite o si se pasa por
// carrera antes de salir. Sin hora de carrera solo se puede comparar la salida: aviso, porque a veces será legítimo.
{
  const mins = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  // ¿b va antes que a? Un salto de más de 12 horas hacia atrás es que se ha pasado la medianoche, no un desorden
  const antes = (a, b) => { const d = mins(b) - mins(a); return d < 0 && d > -720; };
  const OP = JSON.parse(fs.readFileSync(path.join(DIR, 'sources/orden-paso.json'), 'utf8')).jornadas;
  const J = new Map(); for (const h of P.hermandades) { const k = h.ciudad + '|' + h.dia; (J.get(k) || J.set(k, []).get(k)).push(h); }
  for (const k of Object.keys(OP)) if (!J.has(k)) errores.push(`orden-paso.json: jornada que no existe: ${k}`);
  // toda hora publicada dice de dónde sale (y así de qué año es)
  for (const h of P.hermandades) {
    if (h.hora && !h.hora_fuente) errores.push(`${h.slug}: hora de salida ${h.hora} sin fuente`);
    if (h.hora_carrera && !h.carrera_fuente) errores.push(`${h.slug}: hora de carrera ${h.hora_carrera} sin fuente`);
  }
  let conCarrera = 0, sinCarrera = 0;
  for (const [k, l] of J) {
    l.sort((a, b) => a.orden - b.orden);
    // una jornada con orden oficial tiene que recogerlas todas: las demás irían al final sin fuente
    if (OP[k]) for (const h of l) if (!OP[k].orden.some((e) => e.hermandad === h.slug)) errores.push(`orden-paso.json: falta ${h.slug} en ${k}`);
    if (new Set(l.map((h) => h.orden)).size !== l.length) errores.push(`orden repetido en ${k}`);
    const con = l.filter((h) => h.hora_carrera); if (con.length) conCarrera++;
    for (let i = 1; i < con.length; i++) if (antes(con[i - 1].hora_carrera, con[i].hora_carrera)) errores.push(`orden de paso de ${k}: ${con[i].nombre} (${con[i].hora_carrera}) va tras ${con[i - 1].nombre} (${con[i - 1].hora_carrera}) en carrera oficial`);
    for (const h of con) if (h.hora && antes(h.hora, h.hora_carrera)) errores.push(`${h.slug}: pasa por carrera oficial (${h.hora_carrera}) antes de salir (${h.hora})`);
    if (!con.length) {
      const sal = l.filter((h) => h.hora); let salto = false;
      for (let i = 1; i < sal.length; i++) if (antes(sal[i - 1].hora, sal[i].hora)) { salto = true; avisos.push(`orden y hora no encajan en ${k}: ${sal[i].nombre} (${sal[i].hora}) va tras ${sal[i - 1].nombre} (${sal[i - 1].hora}), y no hay hora de carrera oficial`); }
      if (salto) sinCarrera++;
    }
  }
  console.log(`orden de paso: ${conCarrera} jornadas con hora de carrera oficial; ${sinCarrera} sin ella y con salidas desordenadas (aviso)`);
}
// alias: no chocan con otra marcha
for (const m of U.marchas) for (const a of m.alias || []) if (slugs.has(a) && a !== m.slug) err(m, `alias ${a} es la dirección de otra marcha`);
// direcciones publicadas: siguen existiendo o redirigen
const sm = process.argv[2];
if (sm && fs.existsSync(sm)) {
  const vivos = [...fs.readFileSync(sm, 'utf8').matchAll(/\/marcha\/([^/<]+)\//g)].map((x) => x[1]);
  const al = new Set([...U.marchas.flatMap((m) => m.alias || []), ...Object.keys(U.redirecciones || {})]);
  const perdidas = vivos.filter((s) => !slugs.has(s) && !al.has(s));
  if (perdidas.length) errores.push(`${perdidas.length} direcciones publicadas se pierden: ${perdidas.slice(0, 5).join(', ')}`);
  else console.log(`direcciones publicadas: ${vivos.length}, todas cubiertas`);
}
// Fichas publicadas en origin/main: siguen vivas (con su dirección o como alias) o redirigen a la MISMA obra (no al listado: «» no
// vale). Una regeneración que las pierde es un error (auditoría de 258e5bf5: 24 marchas sin ligar desaparecían en la segunda pasada).
{
  let pub = null;
  try { pub = JSON.parse(execFileSync('git', ['show', 'origin/main:tools/sources/marchas.json'], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })); } catch (e) { avisos.push('origin/main: no se pudo leer tools/sources/marchas.json publicado; no se comprueban sus direcciones'); }
  if (pub) {
    const vivo = new Set(U.marchas.flatMap((m) => [m.slug, ...(m.alias || [])]));
    const porSlug = new Map(U.marchas.map((m) => [m.slug, m]));
    // misma obra: mismo título y mismo compositor (apellidos sin partículas, como mismoAutor en unificar)
    const autorK = (s) => norm(s).split(' ').filter((w) => !['de', 'del', 'la', 'las', 'los', 'y'].includes(w)).sort().join(' ');
    const misma = (a, b) => b && norm(a.titulo) === norm(b.titulo) && (!a.autor || !b.autor || autorK(a.autor) === autorK(b.autor) || autorK(a.autor).split(' ').some((w) => w.length > 3 && autorK(b.autor).split(' ').includes(w)));
    const perdidas = [];
    for (const m of pub.marchas || []) {
      if (vivo.has(m.slug)) continue;
      const dest = (U.redirecciones || {})[m.slug];
      if (!dest || !misma(m, porSlug.get(dest))) perdidas.push(m.slug + (dest === '' ? ' (redirige al listado)' : dest ? ` (redirige a ${dest}, otra obra)` : ''));
    }
    if (perdidas.length) errores.push(`${perdidas.length} fichas publicadas en origin/main desaparecen sin redirigir a la misma obra: ${perdidas.slice(0, 8).join(', ')}`);
    else console.log(`fichas publicadas en origin/main: ${(pub.marchas || []).length}, todas vivas o redirigidas a la misma obra`);
  }
}
const r = U.resumen;
console.log(`marchas ${r.marchas} · ligadas ${r.ligadas} en ${r.hermandades} hermandades (contrastadas ${r.contrastadas}, dedicadas ${r.dedicadas}, sin verificar ${r.sin_verificar}) · retiradas ${r.retiradas}`);
console.log(`errores ${errores.length} · avisos ${avisos.length}`);
for (const e of errores.slice(0, 40)) console.log('ERROR', e);
if (process.argv.includes('--avisos')) for (const a of avisos) console.log('aviso', a);
process.exit(errores.length ? 1 : 0);
