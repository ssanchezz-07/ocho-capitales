// Ocho Capitales: generador del sitio estático (dist/).
// Uso: node build.mjs   (variables opcionales: BASE_PATH="/repo/"  SITE_URL="https://usuario.github.io/repo")
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { detectarEventos, tituloDeActo, trozoDeFrase, sigueValiendo, tituloGuardado } from './eventos.mjs';
import { clasificar, TEMAS } from './filtro-noticias.mjs';
import { escribeSw as swDespliegue, escribeCabeceras, comprobarLimites } from './despliegue.mjs';
import { escenaVela, cabezaVela, CALLES_VELA } from './vela.mjs';
import { seccionesProxima } from './proxima.mjs';
import { cabeceraCiudad, datosCiudad, fotosCiudad, porHora } from './capital.mjs';
import { minificaCss, minificaJsComprobado } from './minificar.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(DIR, process.env.DIST_DIR || 'dist');
const BASE = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
// Colabora: clave pública de Web3Forms (alias del correo del portal; no revela la dirección). Variable de GitHub FORMULARIO_CLAVE.
// La de ochocapitales@gmail.com va por defecto (Pablo, 2026-10-27); la variable, si existe, manda.
// Noticias frescas sin volver a publicar la web: el flujo sube news.json a R2 cada mañana a las 7 y la página de Noticias lo pide ahí
// (si falla, usa el news.json de la compilación). Variable de GitHub NOTICIAS_URL, p. ej. https://datos.ochocapitales.com/news.json
const NOTICIAS_URL = /^https:\/\/[^\s"'<>]+$/.test(process.env.NOTICIAS_URL || '') ? process.env.NOTICIAS_URL : '';
const FORM_CLAVE = /^[0-9a-f-]{36}$/i.test((process.env.FORMULARIO_CLAVE || '').trim()) ? process.env.FORMULARIO_CLAVE.trim() : 'f0d03380-0d78-434f-a777-0114181a2ea7';
const D = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'portal-cofrade', 'data', 'portal.json'), 'utf8'));
// Encuadre propio de la foto pequeña de algunos titulares en su ficha (la cara queda fuera con el normal)
const ENCUADRES = JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'encuadres-titulares.json'), 'utf8'));
const NEWS_FILE = path.join(DIR, 'data', 'news.json');
const NEWS_RAW = fs.existsSync(NEWS_FILE) ? JSON.parse(fs.readFileSync(NEWS_FILE, 'utf8')) : { items: [], actualizado: 0 };
// news.json y las agendas automáticas: el bot las guarda en la rama «datos» (así el historial de main no crece con cada lectura)
if (!fs.existsSync(NEWS_FILE)) console.warn('Aviso: falta site/data/news.json; para tener las noticias del día ejecuta «node tools/traer-datos.mjs» desde la raíz.');
// Eventos verificados a mano (prioridad sobre los detectados en noticias).
const EVENTOS_FILE = path.join(DIR, '..', 'portal-cofrade', 'data', 'eventos.json');
const EVENTOS_VERIFICADOS = fs.existsSync(EVENTOS_FILE) ? JSON.parse(fs.readFileSync(EVENTOS_FILE, 'utf8')).eventos : [];
const BRAND = 'Ocho Capitales';
const TAGLINE = 'La Semana Santa de las ocho capitales andaluzas: qué sale hoy, noticias de cada ciudad y la historia de sus hermandades, bandas e imagineros.';
const TZ = 'Europe/Madrid';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// nombre legible de una fuente web por su dominio («es.wikipedia.org» → «Wikipedia»)
const WEBS = { 'wikipedia.org': 'Wikipedia', 'wikidata.org': 'Wikidata', 'ecured.cu': 'EcuRed', 'iaph.es': 'Instituto Andaluz del Patrimonio Histórico', 'unia.es': 'Universidad Internacional de Andalucía', 'depo.gal': 'Museo de Pontevedra', 'almudi.org': 'Almudi', 'rah.es': 'Real Academia de la Historia' };
const nombreWeb = (url) => { let h = ''; try { h = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url; } const k = Object.keys(WEBS).find((d) => h === d || h.endsWith('.' + d)); return k ? WEBS[k] : h; };
const u = (p = '') => BASE + String(p).replace(/^\//, '');
const abs = (p) => (SITE ? SITE + '/' + String(p).replace(/^\//, '') : u(p));
const slugify = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Tarjetas: los títulos se cortan a 3 líneas (vida.css §9); el largo va entero en el title del enlace
const tLargo = (t) => (String(t || '').length > 60 ? ` title="${esc(t)}"` : '');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// «Málaga», «Málaga y Sevilla», «Málaga, Sevilla y Jaén»
const listaY = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a.at(-1) : a[0] || '');

// Noticias: solo imágenes https y sin iconos/emojis de WordPress (no son fotos).
const badImg = (s) => !s || !/^https:/.test(s) || /s\.w\.org\/images\/core\/emoji|gravatar|feeds\.feedburner/.test(s);
const NEWS = { ...NEWS_RAW, items: NEWS_RAW.items.map((n) => ({ ...n, img: badImg(n.img) ? '' : n.img })) };
// Criterio editorial (filtro-noticias.mjs): solo lo cofrade de las ocho capitales, etiquetado por temas y capital.
// Se aplica también al archivo ya guardado, sin tocar data/news.json (lo escribe el lector de noticias).
NEWS.items = NEWS.items.flatMap((n) => { const c = clasificar(n); return c.entra ? [{ ...n, ciudades: c.ciudades, temas: c.temas }] : []; });
// Medios con dos grafías («Diario SUR» y «Diario Sur», «101TV» y «101tv Sevilla»): se muestran con la más usada.
// Solo se quita la capital del final si lo que queda es una sola palabra (así «Diario de Sevilla» y «Diario de Cádiz» no se juntan).
{
  const CIUD = /\s+(sevilla|malaga|granada|cordoba|cadiz|huelva|almeria|jaen)$/;
  const clave = (f) => { const n = norm(f).trim().replace(/\.(es|com|net|org|info)$/, ''); const sin = n.replace(CIUD, ''); return (sin !== n && !/\s/.test(sin) ? sin : n).replace(/[^a-z0-9]/g, ''); };
  const cuenta = {};
  // el agregador da a veces la dirección en vez del nombre: «https://tuperiodico.soy/» → «Tu Periódico»
  const PROPIO = { 'tuperiodico.soy': 'Tu Periódico', 'cancionero.es': 'Cancionero', 'hermandades-de-sevilla.org': 'Consejo de Hermandades de Sevilla' };
  for (const n of NEWS.items) { const f = n.fuente.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''); n.fuente = PROPIO[f.toLowerCase()] || f; }
  for (const n of NEWS.items) { const k = clave(n.fuente); (cuenta[k] = cuenta[k] || {})[n.fuente] = (cuenta[k][n.fuente] || 0) + 1; }
  const mejor = Object.fromEntries(Object.entries(cuenta).map(([k, v]) => [k, Object.entries(v).sort((a, b) => /\.\w{2,4}$/.test(a[0]) - /\.\w{2,4}$/.test(b[0]) || b[1] - a[1] || a[0].length - b[0].length)[0][0]]));
  for (const n of NEWS.items) n.fuente = mejor[clave(n.fuente)] || n.fuente;
}
// La misma noticia contada por varios medios (o repetida por el mismo) se agrupa: sale la más reciente y «También en…» las demás.
// Mismo asunto = al menos el 60 % de las palabras con contenido del titular más corto en común, con 3 días de margen como máximo.
{
  const VACIAS = new Set(['para', 'como', 'este', 'esta', 'estos', 'estas', 'sobre', 'entre', 'desde', 'hasta', 'tras', 'pero', 'porque', 'cuando', 'donde', 'todo', 'todos', 'toda', 'todas', 'otro', 'otra', 'otros', 'otras', 'hermandad', 'hermandades', 'cofradia', 'cofradias', 'semana', 'santa', 'cofrade', 'cofrades', 'sevilla', 'malaga', 'granada', 'cordoba', 'cadiz', 'huelva', 'almeria', 'jaen', 'nuestra', 'senora', 'jesus', 'cristo', 'virgen', 'maria', 'santisimo', 'santisima', 'video', 'fotos', 'imagenes', 'directo', 'hoy', 'procesion', 'procesiones', 'horario', 'horarios', 'itinerario', 'itinerarios', 'recorrido', 'agenda', 'galeria', 'semana', 'octubre', 'noviembre', 'diciembre', 'enero', 'febrero', 'marzo', 'abril', 'cuaresma', 'salida', 'salidas']);
  const pal = (t) => new Set(norm(t).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !VACIAS.has(w)));
  const grupos = [];
  const orden = [...NEWS.items].sort((a, b) => b.ts - a.ts);
  for (const n of orden) {
    const p = pal(n.titulo);
    if (p.size < 3) { grupos.push({ cab: n, p }); continue; }
    const g = grupos.find((x) => Math.abs(x.cab.ts - n.ts) <= 3 * 864e5 && x.p.size >= 3 && (() => { let c = 0; for (const w of p) if (x.p.has(w)) c++; return c / Math.min(p.size, x.p.size) >= 0.6 && c >= 3; })());
    if (g) { n.dup = true; if (g.cab.url !== n.url) { (g.cab.otros = g.cab.otros || []); if (!g.cab.otros.some((o) => o.f === n.fuente) && n.fuente !== g.cab.fuente) g.cab.otros.push({ f: n.fuente, u: n.url }); } }
    else grupos.push({ cab: n, p });
  }
  NEWS.items = NEWS.items.filter((n) => !n.dup);
}

// Imágenes alojadas en el sitio (WebP 160/480/960 generados con scripts/procesar-imagenes.mjs).
// Si una hermandad o capital tiene entrada en data/imagenes.json, se sirve la copia local en vez de la de Wikimedia.
const MAPA_FILE = path.join(DIR, 'data', 'mapa-andalucia.json');
const MAPA = fs.existsSync(MAPA_FILE) ? JSON.parse(fs.readFileSync(MAPA_FILE, 'utf8')) : null;
const IMG_FILE = path.join(DIR, 'data', 'imagenes.json');
const IMGX = fs.existsSync(IMG_FILE) ? JSON.parse(fs.readFileSync(IMG_FILE, 'utf8')) : { hermandades: {}, capitales: {} };
const localImg = (kind, slug, x) => ({ local: true, kind, slug, sizes: x.widths, src: `assets/img/${kind}-${slug}-${x.widths.at(-1)}.webp`, w: x.w, h: x.h, escudo: x.escudo, autor: x.autor, licencia: x.licencia, licurl: x.licurl, pagina: x.pagina, alt: x.alt, foco: x.foco, focoFicha: x.focoFicha, recorte: !!x.recorte, cedida: !!x.cedida });
// Díptico (Cristo y Virgen en una sola imagen 3:2), o foto apaisada de los dos titulares juntos: la miniatura la enseña entera en 3:2,
// sin cortar por la junta ni dejar a uno fuera. Las demás fotos van al cuadrado con su foco (la cara dentro).
const dipCls = (im) => (im && (im.kind === 'd' || (im.kind === 't' && /-juntos$/.test(im.slug) && im.w / im.h >= 1.3)) ? ' is-dip' : '');
// Fotos retiradas tras comprobar su ficha en Commons (tools/sources/fotos-retiradas.json): no salen ni como foto principal ni en el díptico
const FRET_FILE = path.join(DIR, '..', 'tools', 'sources', 'fotos-retiradas.json');
const FRET_ALL = fs.existsSync(FRET_FILE) ? JSON.parse(fs.readFileSync(FRET_FILE, 'utf8')) : {};
const FRET = FRET_ALL.retiradas || {};
// retiradas_en: «slug|rol» → la foto no vale para ESA hermandad o ese papel (sí para otra); no_portada: foto de cortejo, que no
// encabeza la ficha si hay foto de un titular; titular_corregido: «slug|rol» → nombre correcto del titular que sale en la foto.
const FRET_EN = FRET_ALL.retiradas_en || {}, NO_PORTADA = FRET_ALL.no_portada || {}, TIT_OK = FRET_ALL.titular_corregido || {};
const archivoCommons = (u) => { try { return decodeURIComponent(String(u || '').split('?')[0].split('/').pop()).replace(/^File:/, '').replace(/^\d+px-/, ''); } catch { return ''; } };
// retiradas_en vale solo para su archivo: otra foto para esa hermandad y ese papel sí se publica (9-dic-2026)
const retEn = (x, slug, rol) => { const e = slug && FRET_EN[slug + '|' + rol]; return !!e && (!e.archivo || e.archivo === archivoCommons(x.pagina) || e.archivo === archivoCommons(x.src)); };
const fotoRetirada = (x, slug, rol) => !!x && !!(FRET[archivoCommons(x.pagina)] || FRET[archivoCommons(x.src)] || retEn(x, slug, rol));
for (const h of D.hermandades) if (fotoRetirada(h.imagen, h.slug, 'ficha')) h.imagen = null;
for (const h of D.hermandades) if (IMGX.hermandades[h.slug] && !fotoRetirada(IMGX.hermandades[h.slug], h.slug, 'ficha')) h.imagen = localImg('h', h.slug, IMGX.hermandades[h.slug]);
for (const c of D.capitales) if (fotoRetirada(c.imagen, null, 'capital')) c.imagen = null; // una foto retirada tampoco entra desde portal.json
for (const c of D.capitales) if (IMGX.capitales[c.slug] && !fotoRetirada(IMGX.capitales[c.slug], null, 'capital')) c.imagen = localImg('c', c.slug, IMGX.capitales[c.slug]);
// Díptico de titulares (petición de Pablo, 2026-10-15): el Cristo y la Virgen juntos, o una foto en la que salgan los dos.
for (const h of D.hermandades) {
  const t = (IMGX.titulares || {})[h.slug]; if (!t) continue;
  const im = (tipo) => (t[tipo] && !fotoRetirada(t[tipo], h.slug, tipo) ? { ...localImg('t', `${h.slug}-${tipo}`, t[tipo]), titular: (TIT_OK[h.slug + '|' + tipo] || {}).titular || t[tipo].titular } : null);
  h.diptico = { cristo: im('cristo'), virgen: im('virgen'), juntos: im('juntos'), sede: im('sede') };
  // La miniatura de las listas y del plano es siempre un titular cuando lo hay (regla de Pablo, 3-nov: nunca un sayón,
  // un paso de lejos o el templo); la sede, solo si no hay otra
  const lead = h.diptico.juntos || h.diptico.cristo || h.diptico.virgen || (!h.imagen ? h.diptico.sede : null);
  if (lead && (!h.imagen || h.imagen.escudo || NO_PORTADA[archivoCommons(h.imagen.pagina)] || lead !== h.diptico.sede)) h.imagen = lead;
  // Con Cristo y Virgen, la miniatura es el mismo díptico de la ficha en una sola imagen (d-<slug>, de procesar-imagenes.mjs)
  const dp = (IMGX.dipticos || {})[h.slug];
  if (dp && !h.diptico.juntos && h.diptico.cristo && h.diptico.virgen) h.imagen = { ...localImg('d', h.slug, dp), partes: [h.diptico.cristo, h.diptico.virgen] };
}

// Salidas adicionales de vísperas (p. ej. la Virgen de los Dolores de la Lanzada de Huelva el Viernes de Dolores):
// entradas virtuales que se listan en su jornada y enlazan a la misma ficha.
const conSalidas = (list) => [...list, ...list.flatMap((h) => (h.salidas || []).map((s, i) => ({ ...h, dia: s.dia, orden: 90 + i, sede: s.sede || h.sede, hora: s.hora || '', extra: s })))];

// Solo desarrollo: PEOR_CASO=1 genera el sitio con datos extremos pero plausibles para comprobar que nada se rompe.
if (process.env.PEOR_CASO) {
  const longest = [...D.hermandades].sort((a, b) => (b.nombre_oficial || '').length - (a.nombre_oficial || '').length);
  D.hermandades.forEach((h, i) => {
    if (i % 4 === 0 && longest[i % 20].nombre_oficial) h.nombre = longest[i % 20].nombre_oficial; // nombre oficial completo como nombre visible
    if (i % 5 === 1) { h.sede = ''; h.titulares = []; h.historia = ''; h.fundacion = ''; h.imagen = null; h.web = ''; h.nombre_oficial = ''; h.paso = ''; h.musica = ''; }
    if (i % 7 === 2) { h.web = 'https://www.hermandaddelsantisimocristodelaexpiracionymariasantisimadelaesperanza.es/inicio/historia-de-la-hermandad/'; h.sede = 'Parroquia de Nuestra Señora de la Asunción y San Juan Bautista (Barrio de San Juan de Aznalfarache, junto a la Plaza de la Constitución)'; }
  });
  D.bandas[0].acompana = []; D.bandas[1].nombre = 'Agrupación Musical Nuestra Señora de los Reyes y Santísimo Cristo de la Buena Muerte de San Juan de Aznalfarache';
  D.imagineros[0].obras = D.imagineros[0].obras.slice(0, 1); D.imagineros[1].obras = []; D.imagineros[1].bio = ''; D.imagineros[1].vida = '';
  NEWS.items.forEach((n, i) => {
    if (i % 3 === 0) n.titulo = 'La Agrupación de Hermandades y Cofradías presenta el cartel, el pregón y el itinerario oficial de la Semana Santa 2027 con importantes novedades en la carrera oficial, los horarios de paso por la Catedral y el acompañamiento musical';
    if (i % 4 === 1) { n.ciudades = ['sevilla', 'cordoba', 'almeria']; n.fuente = 'Agrupación de Hermandades y Cofradías de la Ciudad de Almería'; }
    if (i % 5 === 2) n.img = 'https://example.invalid/imagen-que-no-existe.jpg';
  });
}

// ---------- índices ----------
const CAP = Object.fromEntries(D.capitales.map((c) => [c.slug, c]));
const IMAG = Object.fromEntries(D.imagineros.map((i) => [i.slug, i]));
const BANDA = Object.fromEntries(D.bandas.map((b) => [b.slug, b]));
// Bandas unidas con otra ficha (tools/sources/bandas-unidas.json): el repertorio que citaba la dirección vieja pasa a la ficha que queda
const BANDA_UNIDA = D.bandas_unidas || {};
const HERM = Object.fromEntries(D.hermandades.map((h) => [h.slug, h]));
// Marchas dedicadas: una por título+compositor+hermandad, con ficha propia
// Tramos de cada itinerario tal como los da su fuente (cruz de guía, paso, palio…): para saber de qué parte del cortejo son las horas
const ITI26 = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, '..', 'tools', 'sources', 'itinerarios-2026.json'), 'utf8')).hermandades || {}; } catch { return {}; } })();
const HABITOS_FILE = path.join(DIR, '..', 'tools', 'sources', 'habitos.json');
const HABITOS = fs.existsSync(HABITOS_FILE) ? JSON.parse(fs.readFileSync(HABITOS_FILE, 'utf8')) : {};
// Colores del hábito por sección y prenda (tools/sources/habitos-colores.json, transcritos del texto de habitos.json; se comprueban con tools/diseno/comprobar-habitos-colores.mjs)
const HABCOL_FILE = path.join(DIR, '..', 'tools', 'sources', 'habitos-colores.json');
const HABCOL = fs.existsSync(HABCOL_FILE) ? JSON.parse(fs.readFileSync(HABCOL_FILE, 'utf8')) : {};
// Tonos sobrios de cada color cofrade; el esparto es material, con su color natural
const COLORES = { negro: '#1b1b1f', blanco: '#f5f3ee', 'blanco roto': '#ece6d6', crema: '#efe3c2', marfil: '#efe6cf', hueso: '#e8dfc8', beige: '#d9c8a5', esparto: '#c4a46a', gris: '#8a8a90', morado: '#5b2a86', malva: '#9c7bb0', burdeos: '#5a1020', vino: '#641a2c', guinda: '#6b0f24', corinto: '#6e1a2e', granate: '#6e1424', rojo: '#b3202a', azul: '#1f3f8f', 'azul marino': '#1b2a4e', 'azul noche': '#1a2340', 'azul real': '#23409a', 'azul pavo real': '#1f5f78', azulino: '#5b8fd1', celeste: '#7fb2e5', turquesa: '#2a9d9a', verde: '#1f6b3a', 'verde oscuro': '#17452a', marrón: '#6b4423', dorado: '#c9a227', amarillo: '#e6b800' };
// El color se escribe concertado con la prenda («túnica negra», «capirote morado»)
const PRENDAS_F = new Set(['túnica', 'sotana', 'capa', 'botonadura', 'botonera', 'faja', 'correa']);
const COLOR_GENERO = { negro: 'negra', blanco: 'blanca', morado: 'morada', rojo: 'roja', amarillo: 'amarilla', dorado: 'dorada', azulino: 'azulina' };
const colorDe = (prenda, c) => c === 'esparto' ? 'de esparto' : c.split(' y ').map((x) => (PRENDAS_F.has(prenda) && COLOR_GENERO[x]) || x).join(' y ');
const muestra = (c) => { const cs = c.split(' y ').map((x) => COLORES[x] || '#8a8a90'); return cs.length > 1 ? `linear-gradient(90deg, ${cs[0]} 50%, ${cs[1]} 50%)` : cs[0]; };
// Primera letra en mayúscula sin tocar el resto, saltando comillas, paréntesis o signos de apertura
const mayus = (t) => String(t || '').replace(/^([^\p{L}]*)(\p{L})/u, (_, a, b) => a + b.toLocaleUpperCase('es'));
// Nazareno pequeño de la ficha (oc-diseno, 3-nov): el dibujo del nazareno de la portada, simplificado y vestido con los colores de
// tools/sources/habitos-colores.json, uno por sección. Solo se pinta lo que dice la tabla: la prenda sin color va solo con su contorno,
// y sin túnica no hay figura. Sin cirio ni escudo, que no constan. Sin movimiento.
const NAZ_PRENDA = { túnica: 'tunica', sotana: 'tunica', hábito: 'tunica', capirote: 'cabeza', antifaz: 'cabeza', capillo: 'cabeza', caperuz: 'cabeza', caperuza: 'cabeza', cubrerrostro: 'cabeza', 'cubre rostro': 'cabeza', 'cubre-rostro': 'cabeza', morrión: 'cabeza', capucha: 'cabeza', verdugo: 'cabeza', capa: 'capa', escapulario: 'escapulario', botonadura: 'botones', botonera: 'botones', cíngulo: 'cinto', cordón: 'cinto', cinturón: 'cinto', ceñidor: 'cinto', correa: 'cinto', faja: 'cinto', fajín: 'cinto' };
let nazMiniN = 0;
const NAZ_CINTO = 'M84 300Q120 312 156 300M134 306C136 340 132 380 136 410M142 304C146 335 146 370 150 400';
// Partes del dibujo vestidas con los colores de una sección de la tabla, en las coordenadas del nazareno de la portada (240×560).
// null si la sección no dice la túnica.
function nazPartes(p, id) {
  const col = {}; // parte del dibujo → color de la tabla (la primera prenda que la nombra; antifaz antes que capirote, que es lo que se ve)
  for (const k of ['túnica', 'sotana', 'hábito', 'antifaz', 'capirote', 'capillo', 'caperuz', 'caperuza', 'cubrerrostro', 'cubre rostro', 'cubre-rostro', 'morrión', 'capucha', 'verdugo', 'capa', 'escapulario', 'botonadura', 'botonera', 'cíngulo', 'cordón', 'cinturón', 'ceñidor', 'correa', 'faja', 'fajín']) if (p[k] && !col[NAZ_PRENDA[k]]) col[NAZ_PRENDA[k]] = p[k];
  if (p['hábito'] && !col.cabeza) col.cabeza = p['hábito'];
  if (!col.tunica) return null;
  const defs = [];
  const fill = (c) => { if (!c) return 'none'; const cs = c.split(' y ').map((x) => COLORES[x] || '#8a8a90'); if (cs.length === 1) return cs[0]; const g = id + 'g' + defs.length; defs.push(`<linearGradient id="${g}"><stop offset=".5" stop-color="${cs[0]}"/><stop offset=".5" stop-color="${cs[1]}"/></linearGradient>`); return `url(#${g})`; };
  const vacio = (c) => (c ? '' : ' class="is-vacio"');
  const morrion = !!(p['morrión'] || p.capucha || p.verdugo) && !['capirote', 'antifaz', 'capillo', 'caperuz', 'caperuza', 'cubrerrostro', 'cubre rostro', 'cubre-rostro'].some((k) => p[k]);
  const cabeza = morrion ? 'M120 104C100 104 92 124 95 150C88 176 80 205 84 232Q120 252 156 232C160 205 152 176 145 150C148 124 140 104 120 104Z' : 'M120 24L95 152C88 175 80 205 84 232Q120 252 156 232C160 205 152 175 145 152Z';
  const partes = [
    col.capa ? `<path d="M88 220C62 250 50 330 46 420C44 470 46 510 50 530Q120 548 190 530C194 510 196 470 194 420C190 330 178 250 152 220Z" fill="${fill(col.capa)}"/>` : '',
    `<path d="M86 228C78 300 72 420 66 528Q120 540 174 528C168 420 162 300 154 228Z" fill="${fill(col.tunica)}"/>`,
    col.escapulario ? `<path d="M108 238H132L134 526Q120 530 106 526Z" fill="${fill(col.escapulario)}"/>` : '',
    col.botones ? `<g fill="${fill(col.botones)}">${[262, 292, 322, 352, 382, 412, 442, 472].map((y) => `<circle cx="120" cy="${y}" r="4.5"/>`).join('')}</g>` : '',
    col.cinto ? `<path class="oc-nazm-cinto-b" d="${NAZ_CINTO}" fill="none" stroke="rgb(20 6 30 / .6)" stroke-width="10" stroke-linecap="round"/><path class="oc-nazm-cinto" d="${NAZ_CINTO}" fill="none" stroke-width="7" stroke-linecap="round" style="stroke:${COLORES[col.cinto.split(' y ')[0]] || '#8a8a90'}"/>${col.cinto.includes(' y ') ? `<path class="oc-nazm-cinto" d="${NAZ_CINTO}" fill="none" stroke-width="7" stroke-dasharray="9 9" style="stroke:${COLORES[col.cinto.split(' y ')[1]] || '#8a8a90'}"/>` : ''}` : '', // de dos colores, trenzado (mitad y mitad parecía un trazo cortado)
    `<path${vacio(col.cabeza)} d="${cabeza}" fill="${fill(col.cabeza)}"/>`,
    `<path d="M104 ${morrion ? 158 : 150}q6-4 12 0q-6 4-12 0ZM124 ${morrion ? 158 : 150}q6-4 12 0q-6 4-12 0Z" fill="#0b0511"/>`,
  ].join('');
  return { partes, defs: defs.length ? `<defs>${defs.join('')}</defs>` : '', dice: Object.entries(p).map(([pr, c]) => `${pr} ${colorDe(pr, c)}`).join(', ') };
}
function nazarenoMini(p, nombre) {
  const r = nazPartes(p, 'nz' + ++nazMiniN); if (!r) return '';
  return `<svg class="oc-nazm" viewBox="38 16 164 532" width="40" height="130" role="img" aria-label="${esc(`Nazareno${nombre ? ', ' + nombre.toLowerCase() : ''}: ${r.dice}`)}">${r.defs}${r.partes}</svg>`;
}
// Respaldo de las hermandades sin foto de un titular (Pablo y Coordinación, 4-nov): su nazareno con el hábito de la primera sección
// de la tabla; si la tabla no lo dice, el nazareno en trazo dorado, como el de la portada, sin colores inventados.
const NAZ_TRAZO = '<g fill="rgb(255 255 255 / .05)" stroke="#e2c27a" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"><path d="M86 228C78 300 72 420 66 528Q120 540 174 528C168 420 162 300 154 228Z" vector-effect="non-scaling-stroke"/><path d="M120 24L95 152C88 175 80 205 84 232Q120 252 156 232C160 205 152 175 145 152Z" vector-effect="non-scaling-stroke"/><path d="M84 300Q120 312 156 300M100 300C98 380 94 460 92 532M140 300C142 380 146 460 148 532" fill="none" vector-effect="non-scaling-stroke"/><path d="M104 150q6-4 12 0q-6 4-12 0ZM124 150q6-4 12 0q-6 4-12 0Z" fill="#e2c27a" vector-effect="non-scaling-stroke"/></g>';
function nazRespaldo(h, id) {
  const sec = (HABCOL[h.slug] || []).find(([, p]) => nazPartes(p, 'x'));
  const r = sec ? nazPartes(sec[1], id) : null;
  return r ? { defs: r.defs, fig: `<g stroke="rgb(255 255 255 / .6)" stroke-width="1.2" stroke-linejoin="round">${r.partes.replace(/<(path|circle)(?![^>]*oc-nazm-cinto)/g, '<$1 vector-effect="non-scaling-stroke"')}</g>`, label: `Nazareno de ${h.nombre} con su hábito: ${r.dice}` }
    : { defs: '', fig: NAZ_TRAZO, label: `Nazareno de ${h.nombre}, dibujado sin colores: ${(HABCOL[h.slug] || []).some(([, p]) => Object.keys(p).length) ? 'su ficha no dice el color de la túnica' : 'su hábito aún no está descrito aquí'}` };
}
// Lámina 3:2 (assets/naz/<slug>.svg): terciopelo de su capital, galón de oro y el nazareno en el centro. La usan el listado, el
// buscador y la hoja del plano; no depende del modo claro u oscuro de la página.
function laminaNaz(h) {
  const c = CAP[h.ciudad], id = 'l', r = nazRespaldo(h, id + 'g'), k = 214 / 532;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" width="360" height="240"><defs><radialGradient id="${id}f" cx="78%" cy="0%" r="120%"><stop offset="0" stop-color="${c.color}"/><stop offset=".55" stop-color="${fondoLegible(c.color)}"/><stop offset="1" stop-color="#13071d"/></radialGradient></defs>${r.defs}<rect width="360" height="240" fill="url(#${id}f)"/><rect x="7" y="7" width="346" height="226" rx="10" fill="none" stroke="#c9a14a" stroke-opacity=".55"/><g transform="translate(${(180 - 120 * k).toFixed(2)} ${(13 - 16 * k).toFixed(2)}) scale(${k.toFixed(4)})">${r.fig}</g></svg>`;
}
// Medallón cuadrado (assets/naz/<slug>-r.svg) para los puntos del plano y de «En la calle», que recortan la foto en un círculo:
// el terciopelo de su capital y el nazareno de pie, que llena el alto del círculo. Sin galón: el punto ya lleva su aro.
function medallonNaz(h) {
  const c = CAP[h.ciudad], r = nazRespaldo(h, 'mg'), k = 208 / 532;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><radialGradient id="mf" cx="50%" cy="10%" r="110%"><stop offset="0" stop-color="${c.color}"/><stop offset=".55" stop-color="${fondoLegible(c.color)}"/><stop offset="1" stop-color="#13071d"/></radialGradient></defs>${r.defs}<rect width="240" height="240" fill="url(#mf)"/><g transform="translate(${(120 - 120 * k).toFixed(2)} ${(16 - 16 * k).toFixed(2)}) scale(${k.toFixed(4)})">${r.fig}</g></svg>`;
}
// Sin foto guardada en la web (ninguna, o solo enlazada a Commons): el plano y «En la calle» no pueden usarla y llevan su nazareno
const sinFotoLocal = (h) => !(h.imagen && h.imagen.local);
// La hoja de sede del plano enseña el díptico (Cristo y Virgen); sin él (sin foto, o solo el escudo o la sede), la lámina del nazareno
const sinDipCalle = (h) => !Object.keys(dipCalle(h)).length;
// Procesión sin ficha en el portal (p. ej. una de gloria): medallón neutro, el terciopelo de su capital y una cruz de oro; ni letra ni nazareno
function medallonNeutro(c) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><radialGradient id="nf" cx="50%" cy="10%" r="110%"><stop offset="0" stop-color="${c.color}"/><stop offset=".55" stop-color="${fondoLegible(c.color)}"/><stop offset="1" stop-color="#13071d"/></radialGradient></defs><rect width="240" height="240" fill="url(#nf)"/><path d="M108 58h24v40h34v24h-34v62h-24v-62H74V98h34z" fill="#e2c27a" stroke="#13071d" stroke-opacity=".35" stroke-width="3"/></svg>`;
}
const neutroUrl = (c) => u('assets/naz/_neutro-' + c.slug + '.svg') + '?v=' + createHash('sha256').update(medallonNeutro(c)).digest('hex').slice(0, 8);
const medUrl = (h, c) => !HERM[h.slug] ? (c ? neutroUrl(c) : '') : u('assets/naz/' + h.slug + '-r.svg') + '?v=' + createHash('sha256').update(medallonNaz(h)).digest('hex').slice(0, 8);
// Miniatura de una hermandad sin foto del titular (sin foto, o solo su escudo: decisión de Pablo, 5-nov): su medallón cuadrado, con el nazareno entero sobre el terciopelo de su capital (el mismo del plano)
const nazMini = (h) => `<img src="${medUrl(h)}" alt="" width="240" height="240" loading="lazy" decoding="async">`;
const NAZ_OBRAS = new Set(); // hermandades cuyo medallón del nazareno sale en una obra de imaginero aunque tengan foto: hay que escribirlo
// Al compartir una hermandad sin foto: su lámina 1200×630 (tools/diseno/og-respaldo.py, con las letras de la web)
// Solo si su huella (tools/diseno/og-respaldo.py) es la de la lámina de hoy: con un hábito cambiado, la genérica, nunca un nazareno viejo.
const OG_HUELLAS = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'assets', 'og', 'huellas.json'), 'utf8')); } catch { return {}; } })();
const huellaNaz = (h) => createHash('sha256').update(laminaNaz(h)).digest('hex').slice(0, 12);
const ogViejas = new Set(), ogFaltan = new Set();
const ogNaz = (h) => { if (!OG_HUELLAS[h.slug]) { ogFaltan.add(h.slug); return ''; } if (OG_HUELLAS[h.slug] !== huellaNaz(h)) { ogViejas.add(h.slug); return ''; } return abs('assets/og/h-' + h.slug + '.jpg'); };
const nazUrl = (h) => u('assets/naz/' + h.slug + '.svg') + '?v=' + createHash('sha256').update(laminaNaz(h)).digest('hex').slice(0, 8);
function coloresHabito(slug) {
  const secs = HABCOL[slug] || [];
  return secs.filter(([, p]) => Object.keys(p).length).map(([nombre, p]) => { const naz = nazarenoMini(p, nombre); return `<div class="oc-habito-sec${naz ? ' has-naz' : ''}">${nombre ? `<p class="oc-habito-sec-t">${esc(nombre)}</p>` : ''}${naz}<ul class="oc-swatches" aria-label="Colores del hábito${nombre ? ', ' + esc(nombre.toLowerCase()) : ''}">${Object.entries(p).map(([pr, c]) => `<li><i style="background:${muestra(c)}" aria-hidden="true"></i><span>${esc(mayus(`${pr} ${colorDe(pr, c)}`))}</span></li>`).join('')}</ul></div>`; }).join('');
}
// Marchas: modelo único de tools/unificar-marchas.mjs (todas las bases unidas, con la fuente de cada campo y el estado de la dedicatoria).
// m.h = hermandad a la que está dedicada (solo si la dedicatoria es de una hermandad del portal); m.est = contrastada | dedicada | sin-verificar.
const MU = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'tools', 'sources', 'marchas.json'), 'utf8'));
const FUENTES_M = MU.fuentes;
const MARCHAS = MU.marchas.map((m) => {
  const d = m.dedicatoria || null; const h = d && d.hermandad ? HERM[d.hermandad] || null : null;
  return { ...m, tipo: m.formacion, tipoMarcha: m.tipo || '', dedicatoria: d ? d.texto : '', h, est: h ? d.estado : '', titularDed: d ? d.titular : '', espana: !h };
});
const MARCHA_SLUG = new Map(); const MARCHA_SLUGS = new Set(MARCHAS.map((m) => m.slug));
const MARCHA_POR = new Map(MARCHAS.map((m) => [m.slug, m]));
for (const m of MARCHAS) {
  if (m.repertorio) { const vis = new Set(); m.repertorio = m.repertorio.filter((r) => { if (r && BANDA_UNIDA[r.banda]) r.banda = BANDA_UNIDA[r.banda]; return !r || !r.banda || (!vis.has(r.banda) && vis.add(r.banda)); }); }
  for (const v of m.versiones || []) if (v.bandas) v.bandas = [...new Set(v.bandas.map((s) => BANDA_UNIDA[s] || s))];
}
const REPERTORIO = new Map(); // banda → [{marcha, arreglo, propia}]
// Fichas de bandas desde su web y redes oficiales (tools/sources/bandas-fichas.json, orden de revisión de marchas, fase 0): logo, datos, historia
// con nuestras palabras y su fuente, y redes oficiales. Sin ficha, la página de la banda sale como antes.
const BFICHAS = (() => { const f = path.join(DIR, '..', 'tools', 'sources', 'bandas-fichas.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).bandas : {}; })();
for (const m of MARCHAS) for (const r of m.repertorio || []) if (r && r.banda) (REPERTORIO.get(r.banda) || REPERTORIO.set(r.banda, []).get(r.banda)).push({ m, arreglo: r.arreglo || '', propia: !!r.propia });
const ciudadMarcha = (m) => (m.h ? m.h.ciudad : m.ciudad && CAP[m.ciudad] ? m.ciudad : '');
// Las marchas de cada hermandad salen del modelo (no de portal.json): incluye las ligadas por la dedicatoria del catálogo
for (const h of D.hermandades) h.marchas = [];
for (const m of MARCHAS) if (m.h) { m.h.marchas.push({ titulo: m.titulo, autor: m.autor, anio: m.anio, tipo: m.tipo, slug: m.slug, est: m.est }); MARCHA_SLUG.set(m.h.slug + '|' + m.titulo + '|' + (m.autor || ''), m.slug); }
const DAY_ORDER = D.dias_orden;
const dayIdx = (d) => { const i = DAY_ORDER.indexOf(d); return i < 0 ? 99 : i; };
const imagSlug = (name) => (name ? slugify(name) : '');
const hermsOf = (city) => D.hermandades.filter((h) => h.ciudad === city);
// Hermandades de la capital: el total de la web con lo oficial entre paréntesis (CIFRAS en tools/build-data.js); si falta, las fichas
const cifraCap = (c) => (c.cifra ? c.cifra.corto : plural(hermsOf(c.slug).length, 'hermandad', 'hermandades'));
// La cifra oficial y, si no coinciden, cuántas fichas tiene la web (barrido del 9-nov: Hermandades decía 72 y Capitales 71 en Sevilla).
// Las mismas palabras en Capitales y en Hermandades: hay más fichas que hermandades cuando una sale en varios cortejos o días.
const cifraFichas = (c) => { const n = hermsOf(c.slug).length; return cifraCap(c) + (c.cifra && c.cifra.n !== n ? ' · ' + plural(n, 'ficha', 'fichas') : ''); };
const pages = [];

import { createHash } from 'node:crypto';
import vm from 'node:vm';
// Noticias: el mismo dibujante que usa el navegador (assets/noticias.js), para que la página compilada y la filtrada sean idénticas
const NX = (() => { const sb = {}; vm.runInNewContext(fs.readFileSync(path.join(DIR, 'assets', 'noticias.js'), 'utf8'), sb); return sb.OCNoticias; })();
// Política de contenido: solo scripts propios o con el hash exacto de los bloques en línea (tema, base), sin eval ni manejadores en línea.
// Huella del contenido de la CSS y el JS: cambia la URL al publicar para que ni el navegador ni el service worker sirvan una versión vieja.
// los juegos de erCuñao (assets/juegos.js y /juegos/): si están, erCuñao los propone
const HAY_JUEGOS = fs.existsSync(path.join(DIR, 'assets', 'juegos.js'));
// El JS y el CSS propios de assets/ se sirven sin comentarios ni espacios (minificar.mjs). El JS solo sale minificado si el
// analizador de Node da el mismo árbol de sintaxis que el original; si no, o si no se puede comprobar, se sirve el original.
// La huella ?v= sale de lo que se sirve: si cambia el minificado, cambia la dirección aunque el original sea el mismo.
const SERVIDO = (() => {
  const m = new Map(), js = [];
  for (const f of fs.readdirSync(path.join(DIR, 'assets'))) {
    if (!/\.(js|css)$/.test(f) || !fs.statSync(path.join(DIR, 'assets', f)).isFile()) continue;
    const txt = fs.readFileSync(path.join(DIR, 'assets', f), 'utf8');
    if (f.endsWith('.css')) m.set(f, minificaCss(txt)); else js.push([f, txt]);
  }
  for (const r of minificaJsComprobado(js)) { m.set(r.nombre, r.codigo); if (r.motivo) console.warn(`::warning::assets/${r.nombre} se sirve sin minificar: ${r.motivo}`); }
  return m;
})();
const HUELLA = Object.fromEntries([['css', 'site.css'], ['js', 'site.js'],['calle', 'calle.js'], ['plano', 'plano.js'], ['pintor', 'plano-pintor.js'],['sedes', 'sedes.js'], ['sedescss', 'sedes.css'], ['quedamos', 'quedamos.js'], ['calle3d', 'calle3d.js'], ['ciudad3d', 'ciudad3d.js'], ['ciudad3dmotor', 'ciudad3d-motor.js'], ['quedamoscss', 'quedamos.css'], ['cunao', 'cunao.js'], ['cunaoui', 'cunao-ui.js'], ['cunaopinta', 'cunao-pinta.js'], ['noticias', 'noticias.js'], ['vida', 'vida.css'], ['portada', 'portada.css'], ['proxima', 'proxima.css'], ['cera', 'proxima.js'], ['globo', 'globo.js'], ['mundo', 'globo-datos.json'], ['relieve1', 'img/globo-mundo.webp'], ['relieve2', 'img/globo-europa.webp'], ['relieve3', 'img/globo-zona.webp'], ['mapa1', 'img/mapa-tierra.webp'], ['mapa2', 'img/mapa-luces.webp'], ['mapa1m', 'img/mapa-tierra-m.webp'], ['mapa2m', 'img/mapa-luces-m.webp'], ['d3a', 'vendor/d3-array.min.js'], ['d3g', 'vendor/d3-geo.min.js'], ['vela', 'vela.js'], ['mar', 'vela-mar.js'], ['vuelo', 'vuelo.js'],['tela', 'tela.js'], ['impacto', 'impacto.css'], ['capital', 'capital.js'], ['capitalcss', 'capital.css'], ['colabora', 'colabora.js'], ['juegos', 'juegos.js']].map(([k, f]) => [k, createHash('sha256').update(SERVIDO.has(f) ? SERVIDO.get(f) : fs.readFileSync(path.join(DIR, 'assets', f))).digest('hex').slice(0, 10)]));
// las ciudades en 3D y los nombres de sus calles (tools/ciudad3d-web.mjs): una sola huella para todas
const HUELLA_CIUDADES = (() => { const d = path.join(DIR, 'assets', 'ciudad3d'), h = createHash('sha256'); for (const f of fs.readdirSync(d).sort()) h.update(f).update(fs.readFileSync(path.join(d, f))); return h.digest('hex').slice(0, 10); })();
// la calle de cada capital a la que vuela la portada (tools/calle-zoom/) y su foto: otra huella para todas
const HUELLA_CALLES = (() => { const h = createHash('sha256'); for (const c of CALLES_VELA) for (const f of [`vuelo/${c}.bin`, `img/calle-${c}-m.webp`, `img/calle-${c}-m-900.webp`, `img/calle-${c}-pc.webp`]) h.update(f).update(fs.readFileSync(path.join(DIR, 'assets', f))); return h.digest('hex').slice(0, 10); })();
// Precarga de la página siguiente (Chrome y Edge; los demás lo ignoran): las pestañas de abajo se piden en cuanto se ven,
// y cualquier otro enlace de la web al empezar a tocarlo. Solo se descarga el HTML (prefetch, sin ejecutar nada).
const ESPECULA = `<script type="speculationrules">${JSON.stringify({ prefetch: [
  { where: { and: [{ selector_matches: '.oc-tabbar a' }, { href_matches: u('*') }] }, eagerness: 'eager' },
  { where: { and: [{ href_matches: u('*') }, { not: { href_matches: [u('*.json'), u('*.xml'), u('data/*'), u('assets/*')] } }, { not: { selector_matches: '[target], [download], [rel~="nofollow"]' } }] }, eagerness: 'moderate' },
], prerender: [{ where: { selector_matches: '.oc-vela-btn[data-previa]' }, eagerness: 'immediate' }] })}</script>`; // la única que se abre entera de antemano: la del vuelo de la portada, cuando vela.js marca su botón, para que el cambio de página no corte el movimiento
// Escenas inmersivas (portada, capitales y fichas de hermandad): las colgaduras de tela en WebGL y sus estilos
// La textura del terciopelo es lo último que se pinta de la cabecera de una ficha y solo se descubre al leer vida.css: se pide ya (0,4 s menos)
const GRANO = `<link rel="preload" as="image" href="${u('assets/img/grano.png')}">`;
const INMERSIVA = () =>`<link rel="stylesheet" href="${u('assets/impacto.css')}?v=${HUELLA.impacto}"><script src="${u('assets/tela.js')}?v=${HUELLA.tela}" defer></script>`;
function conCsp(html) {
  const hashes = [...html.matchAll(/<script(?: type="speculationrules")?>([\s\S]*?)<\/script>/g)].map((m) => "'sha256-" + createHash('sha256').update(m[1]).digest('base64') + "'");
  // Cloudflare Web Analytics (zona ochocapitales.com, auto-instalado en el borde): su script y su envío de datos
  const csp = ["default-src 'self'", "script-src 'self' https://static.cloudflareinsights.com " + [...new Set(hashes)].join(' '), "style-src 'self' 'unsafe-inline'", "img-src 'self' https: data:", "font-src 'self'", "connect-src 'self' https://cloudflareinsights.com" + (FORM_CLAVE ? ' https://api.web3forms.com' : '') + (NOTICIAS_URL ? ' ' + new URL(NOTICIAS_URL).origin : ''), "manifest-src 'self'", "worker-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join('; ');
  return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">');
}
function write(rel, html) {
  if (rel.endsWith('.html') && html.includes('<meta charset="utf-8">')) html = conCsp(html);
  const f = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
  if (rel.endsWith('index.html')) pages.push(rel.replace(/index\.html$/, ''));
}

// ---------- jornadas de la Semana Santa (desde la fecha de Pascua) ----------
// off = días respecto al Domingo de Resurrección. La misma lógica vive en site.js para recalcular en el navegador.
const SLOTS = [
  { id: 'visperas', label: 'Vísperas', corto: 'Vísperas', off: -9, span: 2, dias: ['Viernes de Dolores', 'Sábado de Pasión', 'Vísperas'] },
  { id: 'ramos', label: 'Domingo de Ramos', corto: 'Ramos', off: -7, dias: ['Domingo de Ramos'] },
  { id: 'lunes', label: 'Lunes Santo', corto: 'Lunes', off: -6, dias: ['Lunes Santo'] },
  { id: 'martes', label: 'Martes Santo', corto: 'Martes', off: -5, dias: ['Martes Santo'] },
  { id: 'miercoles', label: 'Miércoles Santo', corto: 'Miércoles', off: -4, dias: ['Miércoles Santo'] },
  { id: 'jueves', label: 'Jueves Santo', corto: 'Jueves', off: -3, dias: ['Jueves Santo', 'Jueves Santo y Madrugada'] },
  { id: 'madruga', label: 'Madrugá', corto: 'Madrugá', off: -2, dias: ['Madrugá'] },
  { id: 'viernes', label: 'Viernes Santo', corto: 'Viernes', off: -2, dias: ['Viernes Santo'] },
  { id: 'sabado', label: 'Sábado Santo', corto: 'Sábado', off: -1, dias: ['Sábado Santo'] },
  { id: 'resurreccion', label: 'Domingo de Resurrección', corto: 'Resurrección', off: 0, dias: ['Domingo de Resurrección'] },
];
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return Date.UTC(y, mo - 1, da); }
function madridNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour };
}
function pickSlot({ y, m, d, h }) {
  const today = Date.UTC(y, m - 1, d);
  let off = Math.round((today - easter(y)) / 864e5);
  if (off >= -9 && off <= 0) {
    const id = off <= -8 ? 'visperas' : off === -2 ? (h < 7 ? 'madruga' : 'viernes') : SLOTS.find((s) => s.off === off).id;
    return { id, hoy: true, year: y, days: 0 };
  }
  const yy = off > 0 ? y + 1 : y;
  return { id: 'ramos', hoy: false, year: yy, days: Math.round((easter(yy) - 7 * 864e5 - today) / 864e5) };
}
const fmtDay = (ms, opts) => new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', ...opts }).format(new Date(ms));
function slotDate(s, year) {
  const e = easter(year);
  if (s.span) return `${fmtDay(e + s.off * 864e5, { day: 'numeric' })} y ${fmtDay(e + (s.off + 1) * 864e5, { day: 'numeric', month: 'long' })}`;
  return fmtDay(e + s.off * 864e5, { day: 'numeric', month: 'long' });
}

// ---------- iconos (trazo 1.75, cuadrícula 24) ----------
const IC = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  news: '<path d="M5 4h11a1 1 0 0 1 1 1v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M17 9h2a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2"/><path d="M8 8h5M8 12h5M8 16h3"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  more: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  out: '<path d="M14 5h5v5M19 5l-8 8"/><path d="M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  hoy: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
const icon = (n, cls = 'oc-i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${IC[n]}</svg>`;

// Estrella de ocho puntas (dos cuadrados): una punta por capital.
// El icono (favicon y manifest), el mismo que el de la app desde el 28-nov (Pablo aprobó la «muestra 2»: terciopelo oscuro con un
// brillo arriba a la izquierda y la estrella dorada, sin el galón circular). Los PNG (apple-touch-icon, icon-192 e icon-512) salen del
// icono de 1024 de la app; este SVG lo imita con degradados, porque a 16-32 px el relieve no se ve.
const MARK_INNER = '<defs><radialGradient id="tc" cx=".3" cy=".24" r=".95"><stop offset="0" stop-color="#6f4382"/><stop offset=".35" stop-color="#2f183d"/><stop offset=".7" stop-color="#14071f"/><stop offset="1" stop-color="#0e0518"/></radialGradient><linearGradient id="or" x1="0" y1="8" x2="0" y2="32" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ebd191"/><stop offset="1" stop-color="#be994a"/></linearGradient></defs><rect width="40" height="40" rx="9" fill="url(#tc)"/><g fill="none" stroke="url(#or)" stroke-width="2"><rect x="11.5" y="11.5" width="17" height="17"/><rect x="11.5" y="11.5" width="17" height="17" transform="rotate(45 20 20)"/></g><circle cx="20" cy="20" r="2.6" fill="url(#or)"/>';
const LOGO = '<svg class="oc-mark" viewBox="0 0 40 40" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="11" y="11" width="18" height="18"/><rect x="11" y="11" width="18" height="18" transform="rotate(45 20 20)"/><circle cx="20" cy="20" r="2.4" fill="#c79a3b" stroke="none"/></svg>';
const WORDMARK = `${LOGO}<span class="oc-wordmark">Ocho <span>Capitales</span></span>`;
// erCuñao: el cuñao que lo sabe todo de la Semana Santa. Gafas de sol en la cabeza y la medalla de su hermandad al cuello.
const CUNAO_SVG = `<svg class="oc-cunao-cara" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="31" fill="#2b1140"/><path d="M14 64c2-11 9-16 18-16s16 5 18 16z" fill="#f4efe6"/><path d="M22 49l10 11 10-11" fill="none" stroke="#6b2fa3" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="58" r="4.6" fill="#d9b560" stroke="#7a5a16" stroke-width="1"/><path d="M32 55.4v5.2M29.4 58h5.2" stroke="#7a5a16" stroke-width="1.2"/><ellipse cx="32" cy="33" rx="13.5" ry="15" fill="#e7b48c"/><path d="M18.5 30c0-11 6-16 13.5-16S45.5 19 45.5 30c-2-5-6-8-13.5-8s-11.5 3-13.5 8z" fill="#2a1b14"/><circle cx="26.5" cy="32.5" r="1.7" fill="#2a1b14"/><circle cx="37.5" cy="32.5" r="1.7" fill="#2a1b14"/><g class="cu-cejas"><path d="M24 29.3q2.5-1.6 5 0M35 29.3q2.5-1.6 5 0" stroke="#2a1b14" stroke-width="1.3" fill="none" stroke-linecap="round"/></g><g class="cu-gafas"><rect x="19.5" y="18.5" width="11" height="6.5" rx="3.2" fill="#1b1024" stroke="#d9b560" stroke-width="1.2"/><rect x="33.5" y="18.5" width="11" height="6.5" rx="3.2" fill="#1b1024" stroke="#d9b560" stroke-width="1.2"/><path d="M30.5 21.5h3" stroke="#d9b560" stroke-width="1.2"/></g><path d="M25.5 39.5q6.5-4 13 0q-6.5 2-13 0z" fill="#2a1b14"/><path d="M27.5 42.5q4.5 3 9 0" stroke="#8a3d2e" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="23" cy="37.5" r="2.2" fill="#e8907a" opacity=".45"/><circle cx="41" cy="37.5" r="2.2" fill="#e8907a" opacity=".45"/><g class="cu-mano" opacity="0"><path d="M55 52L47.5 25" stroke="#f4efe6" stroke-width="6.5" stroke-linecap="round"/><ellipse cx="45.2" cy="20.2" rx="4.8" ry="3.6" fill="#e7b48c" stroke="#b9805c" stroke-width=".8" transform="rotate(-38 45.2 20.2)"/><path d="M40.6 17.6q-1.7.7-1.7 2.6M42.2 15.6q-1.8.8-1.8 2.8M44.4 14.4q-1.6 1-1.4 2.9" stroke="#e7b48c" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M40.6 17.6q-1.7.7-1.7 2.6M42.2 15.6q-1.8.8-1.8 2.8M44.4 14.4q-1.6 1-1.4 2.9" stroke="#b9805c" stroke-width=".5" fill="none" stroke-linecap="round" opacity=".6"/></g></svg>`;

// ---------- imágenes ----------
// Las miniaturas de Wikimedia admiten otro ancho cambiando «/960px-» en la URL.
const clean = (src) => String(src).split('?')[0];
const wmAt = (src, w) => clean(src).replace(/\/\d+px-/, `/${w}px-`);
const isThumb = (src) => /\/\d+px-/.test(clean(src));
// ?v= con la huella del archivo, como el CSS y el JS: si una foto se sustituye con el mismo nombre (Cádiz capital, 3-nov),
// la dirección cambia y nadie sigue viendo la vieja por la caché del navegador o del service worker.
const HUELLA_IMG = new Map();
const huellaImg = (f) => { if (!HUELLA_IMG.has(f)) { let h = ''; try { h = createHash('sha256').update(fs.readFileSync(path.join(DIR, 'assets', 'img', f))).digest('hex').slice(0, 8); } catch (e) { console.warn('Falta la imagen assets/img/' + f); } HUELLA_IMG.set(f, h); } return HUELLA_IMG.get(f); };
const localUrl = (im, w) => { const f = `${im.kind}-${im.slug}-${w}.webp`, h = huellaImg(f); return `assets/img/${f}${h ? '?v=' + h : ''}`; };
// Ancho más pequeño disponible que cubre la mayor de las medidas pedidas (evita descargar 960 px para una miniatura).
const localSet = (im, widths) => { const max = Math.max(...widths); const cut = im.sizes.findIndex((x) => x >= max); return im.sizes.slice(0, cut < 0 ? im.sizes.length : cut + 1); };
// Anchos de la cabecera de capital: los mismos en la etiqueta y en su precarga (si no, en pantallas de alta densidad se baja dos veces)
const ANCHOS_CABECERA = [500, 960, 1920];
// sizes de las imágenes con pantallas de alta densidad (x2,5 o más, la mayoría de los móviles): las miniaturas de 64 px piden
// 160 en vez de 480 (11 KB frente a 95) y se ven igual. La cabecera de la capital y las fotos de la portada NO: van recortadas
// con object-fit: cover y con menos píxeles se ablandaban el bordado y las fachadas (auditoría del 10-nov); se quedan como estaban.
const SIZES_MINI = '(min-resolution: 2.5dppx) 53px, 72px';
const SIZES_PORTADA_CAP = '(max-width: 1000px) 50vw, 25vw';
const SIZES_CABECERA = '(max-width: 1240px) 100vw, 1200px';
const SIZES_SANGRE = '100vw'; // la foto de una capital, de borde a borde
const ogOf = (im) => (!im ? '' : im.local ? abs(localUrl(im, im.sizes.at(-1))) : isThumb(im.src) ? wmAt(im.src, 960) : clean(im.src));
function imgTag(im, alt, { cls = '', sizes = '(max-width: 640px) 100vw, 33vw', widths = [330, 500, 960], eager = false } = {}) {
  if (!im) return '';
  if (im.local) {
    const set = localSet(im, widths);
    const pick = set.find((x) => x >= 480) || set.at(-1);
    return `<img src="${u(localUrl(im, pick))}" srcset="${set.map((x) => `${u(localUrl(im, x))} ${x}w`).join(', ')}" sizes="${sizes}" alt="${esc(alt)}" width="${im.w}" height="${im.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${cls ? ` class="${cls}"` : ''}${im.foco ? ` style="object-position:${esc(im.foco)}"` : ''}>`;
  }
  const w = im.w || 900; const h = im.h || 600;
  const srcset = isThumb(im.src) ? ` srcset="${widths.map((x) => `${esc(wmAt(im.src, x))} ${x}w`).join(', ')}" sizes="${sizes}"` : '';
  const src = isThumb(im.src) ? wmAt(im.src, widths[Math.min(1, widths.length - 1)]) : clean(im.src);
  return `<img src="${esc(src)}"${srcset} alt="${esc(alt)}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" crossorigin="anonymous" referrerpolicy="no-referrer"${cls ? ` class="${cls}"` : ''}>`;
}
// Imagen principal (LCP) de fichas y capitales: conexión previa y precarga con el mismo srcset que la etiqueta.
function heroPreload(im, sizes, widths) {
  if (!im) return '';
  if (im.local) { const set = localSet(im, widths); return `<link rel="preload" as="image" href="${u(localUrl(im, set.find((x) => x >= 480) || set.at(-1)))}" imagesrcset="${set.map((x) => `${u(localUrl(im, x))} ${x}w`).join(', ')}" imagesizes="${sizes}" fetchpriority="high">`; }
  let origin = ''; try { origin = new URL(im.src).origin; } catch (e) { return ''; }
  const set = isThumb(im.src) ? ` imagesrcset="${widths.map((x) => `${esc(wmAt(im.src, x))} ${x}w`).join(', ')}" imagesizes="${sizes}"` : '';
  const href = isThumb(im.src) ? wmAt(im.src, widths[Math.min(1, widths.length - 1)]) : clean(im.src);
  return `<link rel="preconnect" href="${origin}" crossorigin><link rel="preload" as="image" href="${esc(href)}"${set} fetchpriority="high" crossorigin="anonymous">`;
}
// Crédito de las dos fotos del díptico (Pablo, 4-nov: sin «Izquierda/Derecha»): una sola línea si son del mismo autor
function creditPar(c, v) {
  const enlace = (im, txt) => `<a href="${esc(im.pagina)}" target="_blank" rel="noopener">${txt}</a>`;
  const rec = c.recorte && v.recorte ? ' (recortadas)' : c.recorte ? ' (recortada la del Cristo)' : v.recorte ? ' (recortada la de la Virgen)' : '';
  if (c.autor && c.autor === v.autor && !!c.cedida === !!v.cedida && (c.cedida || c.licencia === v.licencia)) {
    // mismo autor con dos enlaces distintos (p. ej. su Instagram y su X): se enlazan los dos
    if (c.cedida && c.pagina && v.pagina && c.pagina !== v.pagina) return `Fotos: ${esc(c.autor)}: ${enlace(c, 'Cristo')} y ${enlace(v, 'Virgen')}${rec}`;
    if (c.cedida) return `Fotos: ${c.pagina ? enlace(c, esc(c.autor)) : esc(c.autor)}${rec}`;
    const lic = c.licurl ? `<a href="${esc(c.licurl)}" rel="license noopener" target="_blank">${esc(c.licencia)}</a>` : esc(c.licencia);
    return `Imágenes: ${esc(c.autor)}, ${lic}, vía Wikimedia Commons (${enlace(c, 'Cristo')} y ${enlace(v, 'Virgen')})${rec}`;
  }
  const sin = (im) => credit(im).replace(/^(Imagen|Foto): /, '');
  return `Cristo: ${sin(c)} · Virgen: ${sin(v)}`;
}
function credit(im) {
  if (!im) return '';
  if (im.partes) return creditPar(im.partes[0], im.partes[1]);
  // Foto cedida por la propia hermandad (no de Commons): su nombre, enlazado a su web o red oficial
  if (im.cedida) return `Foto: ${im.pagina ? `<a href="${esc(im.pagina)}" target="_blank" rel="noopener">${esc(im.autor)}</a>` : esc(im.autor)}${im.recorte ? ' (recortada)' : ''}`;
  const lic = im.licurl ? `<a href="${esc(im.licurl)}" rel="license noopener" target="_blank">${esc(im.licencia)}</a>` : esc(im.licencia);
  return `Imagen: ${esc(im.autor || 'autor en Wikimedia Commons')}, ${lic}, vía <a href="${esc(im.pagina)}" target="_blank" rel="noopener">Wikimedia Commons</a>${im.recorte ? ' (recortada)' : ''}`;
}

const cityTag = (slug) => (CAP[slug] ? `<span class="oc-city" style="--c:${CAP[slug].color}">${esc(CAP[slug].nombre)}</span>` : '');
const favBtn = (type, slug, name) => `<button class="oc-btn is-quiet oc-fav" type="button" data-fav="${type}:${slug}" data-name="${esc(name)}" aria-pressed="false">${icon('star')}<span class="oc-fav-txt">Guardar</span></button>`;
const shareBtn = () => `<button class="oc-btn is-quiet" type="button" data-share>${icon('share')}<span>Compartir</span></button>`;
const timeTag = (ts) => { const d = new Date(ts); return `<time datetime="${d.toISOString()}" data-ago>${fmtDay(d.getTime() + 0, { day: 'numeric', month: 'short' })}</time>`; };

// Hora siempre como HH:MM («0:00» → «00:00»)
const mil = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
// Texto para las descripciones de buscadores y redes: como mucho n letras, sin partir una palabra
const corta = (t, n = 300) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n - 1); return c.slice(0, Math.max(c.lastIndexOf(' '), n >> 1)).replace(/[\s,;:·(«]+$/, '') + '…'; };
// «el Lunes Santo», pero «la Madrugá»; «la Parroquia de…», pero «el Convento de…»
const elDia = (d) => (/^Madrug/.test(d) ? 'la ' : 'el ') + d;
const laSede = (s) => (/^(Parroquia|Iglesia|Capilla|Basílica|Catedral|Ermita|Abadía|Colegiata|Plaza|Real (Parroquia|Iglesia|Capilla|Basílica|Ermita|Colegiata)|Santa Iglesia)/.test(s) ? 'la ' : /^(Convento|Santuario|Monasterio|Oratorio|Colegio|Real (Convento|Monasterio|Santuario))/.test(s) ? 'el ' : '') + s;
const fmtHora = (s) => String(s || '').replace(/\b(\d{1,2})[:.](\d{2})\b/g, (_, a, b) => a.padStart(2, '0') + ':' + b);
// Una salida de vísperas u otra fuera de su día (conSalidas, h.extra) dice solo sus titulares, y su miniatura es la foto propia
// de uno de ellos (díptico: cristo, virgen o juntos) o la lámina del nazareno de la hermandad; nunca la foto de otro titular
function fotoYTitSalida(h) {
  const x = h.extra; if (!x) return null;
  // nombre completo, no un trozo: un titular corto («María») nunca debe traer la foto de otro
  const limpio = (t) => norm(t).replace(/\s+/g, ' ').trim();
  const sale = limpio(x.titulares || ''), partes = new Set([sale, ...sale.split(/\s*(?:,|·|;)\s*|\s+y\s+(?=(?:nuestr[oa]|santisim[oa]|maria|san|santa|jesus|cristo)\b)/).map((t) => t.trim()).filter(Boolean)]);
  const d = h.diptico || {};
  const im = [d.juntos, d.cristo, d.virgen].find((f) => f && f.titular && partes.has(limpio(String(f.titular).split(',')[0]))) || null;
  return { im, tit: x.titulares || '' };
}
function entryHerm(h, extra = '', enCapital = false) {
  const c = CAP[h.ciudad];
  const sal = fotoYTitSalida(h);
  // En la página de su capital, capital y día ya se saben: la fila dice la hora de salida y la sede
  if (enCapital) {
    const im = sal ? sal.im : h.imagen;
    const thumb = im && !im.escudo ? `<div class="oc-entry-img${dipCls(im)}">${imgTag(im, '', { sizes: SIZES_MINI, widths: [120, 250] })}</div>` : `<div class="oc-entry-img is-naz">${nazMini(h)}</div>`;
    const tit = sal ? sal.tit : h.titulares.slice(0, 2).map((t) => t.nombre.split(',')[0]).join(' · ');
    const meta = [h.hora ? fmtHora(h.hora) + ' h' : '', h.sede].filter(Boolean).map(esc).join(' · ');
    return `<li class="oc-entry"${extra}>${thumb}<div class="oc-entry-body"><h3 class="oc-entry-title"><a href="${u('hermandad/' + h.slug + '/')}">${esc(h.nombre)}</a></h3>${meta ? `<p class="oc-entry-sub is-hora">${meta}</p>` : ''}${tit ? `<p class="oc-entry-sub">${esc(tit)}</p>` : ''}</div></li>`;
  }
  const im = sal ? sal.im : h.imagen;
  const thumb = im && !im.escudo ? `<div class="oc-entry-img${dipCls(im)}">${imgTag(im, '', { sizes: SIZES_MINI, widths: [120, 250] })}</div>` : `<div class="oc-entry-img is-naz">${nazMini(h)}</div>`;
  const tit = sal ? sal.tit : h.titulares.slice(0, 2).map((t) => t.nombre.split(',')[0]).join(' · ');
  return `<li class="oc-entry"${extra}>${thumb}<div class="oc-entry-body"><h3 class="oc-entry-title"><a href="${u('hermandad/' + h.slug + '/')}">${esc(h.nombre)}</a></h3><p class="oc-entry-meta">${cityTag(h.ciudad)}<span>${esc(h.dia)}</span></p>${tit || h.sede ? `<p class="oc-entry-sub">${esc(tit || h.sede)}</p>` : ''}</div></li>`;
}
function entrySimple(href, title, sub, cities, extra = '') {
  return `<li class="oc-entry is-text"${extra}><div class="oc-entry-body"><h3 class="oc-entry-title"><a href="${href}">${esc(title)}</a></h3>${sub ? `<p class="oc-entry-sub">${esc(sub)}</p>` : ''}${cities && cities.length ? `<p class="oc-entry-meta">${cities.map(cityTag).join('')}</p>` : ''}</div></li>`;
}
// Noticia: el titular primero y, debajo, una sola línea con el medio y la hora (la capital, solo si la lista mezcla capitales).
// Si otros medios cuentan lo mismo, «También en…» con sus enlaces. Siempre lleva al medio original.
// Foto del medio a la derecha si la hay; si no, solo texto: la colgadura de la capital no se repite en las listas.
const otrosMedios = (n) => (n.otros && n.otros.length ? `<p class="oc-news-otros">También en ${n.otros.slice(0, 2).map((o) => `<a href="${esc(o.u)}" target="_blank" rel="nofollow noopener noreferrer">${esc(o.f)}</a>`).join(n.otros.length === 2 ? ' y ' : ', ')}${n.otros.length > 2 ? ` y ${n.otros.length - 2} más` : ''}</p>` : '');
function newsItem(n, { img = true, eager = false, ciudad = true, destacada = false } = {}) {
  const pic = img && n.img ? `<div class="oc-news-img" aria-hidden="true"><img src="${esc(n.img)}" alt="" width="160" height="120" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer" data-hide-broken></div>` : '';
  return `<article class="oc-news${pic ? ' has-img' : ''}${destacada ? ' is-destacada' : ''}" data-cities="${n.ciudades.join(' ')}"><div class="oc-news-body"><h3 class="oc-news-title"><a href="${esc(n.url)}" target="_blank" rel="nofollow noopener noreferrer">${esc(n.titulo)}<span class="oc-sr"> (abre ${esc(n.fuente)} en otra pestaña)</span></a></h3><p class="oc-news-meta"><span class="oc-news-src">${esc(n.fuente)}</span>${timeTag(n.ts)}${ciudad ? n.ciudades.map(cityTag).join('') : ''}</p>${otrosMedios(n)}${n.extracto ? `<p class="oc-news-text">${esc(n.extracto)}</p>` : ''}</div>${pic}</article>`;
}
const newsFor = (city, n = 6) => NEWS.items.filter((x) => !city || x.ciudades.includes(city)).slice(0, n);

// ---------- agenda cofrade: fechas litúrgicas calculadas + eventos anunciados en las noticias ----------
const TIPOS = { liturgico: 'Calendario litúrgico', magna: 'Magna', extraordinaria: 'Salida extraordinaria', procesion: 'Procesión', traslado: 'Traslado', coronacion: 'Coronación', 'via-crucis': 'Vía crucis', culto: 'Cultos', acto: 'Acto', besamanos: 'Besamanos', concierto: 'Concierto', pregon: 'Pregón', cartel: 'Cartel' };
const GRUPOS = [['', 'Todo'], ['liturgico', 'Litúrgico'], ['salidas', 'Procesiones'], ['via-crucis', 'Vía crucis'], ['cultos', 'Cultos y actos'], ['musica', 'Conciertos'], ['anuncios', 'Pregones y carteles']];
const GRUPO_DE = { liturgico: 'liturgico', magna: 'salidas', extraordinaria: 'salidas', procesion: 'salidas', traslado: 'salidas', coronacion: 'salidas', 'via-crucis': 'via-crucis', culto: 'cultos', acto: 'cultos', besamanos: 'cultos', concierto: 'musica', pregon: 'anuncios', cartel: 'anuncios' };
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
function eventosLiturgicos(years) {
  const ev = [];
  for (const y of years) {
    const e = easter(y);
    const add = (off, titulo, nota) => ev.push({ fecha: isoDay(e + off * 864e5), tipo: 'liturgico', titulo, nota, ciudad: '' });
    add(-46, 'Miércoles de Ceniza', 'Comienza la Cuaresma.');
    add(-9, 'Viernes de Dolores', 'Viernes anterior al Domingo de Ramos.');
    add(-7, 'Domingo de Ramos', 'Comienza la Semana Santa.');
    add(-3, 'Jueves Santo', 'Misa de la Cena del Señor, que abre el Triduo Pascual.');
    add(-2, 'Viernes Santo', 'Pasión y muerte del Señor.');
    add(0, 'Domingo de Resurrección', 'Pascua de Resurrección.');
    add(60, 'Corpus Christi', 'Sevilla y Granada mantienen en jueves la procesión del Corpus.');
  }
  return ev;
}
// Eventos detectados en las noticias (ver eventos.mjs): del texto completo leído en fetch-news (n.ev)
// o, en noticias antiguas, del titular y el extracto. Solo noticias de una capital.
function eventosNoticias() {
  const ev = new Map();
  for (const n of NEWS.items) {
    if (!n.ciudades || !n.ciudades.length) continue;
    // lo guardado en news.json se detectó con las reglas de entonces: solo cuenta si la frase sigue dando ese tipo y esa fecha
    const found = n.ev ? n.ev.map((e) => ({ fecha: e.f, tipo: e.t, frase: e.s })).filter((e) => sigueValiendo(e, n.ts)) : detectarEventos(n.titulo + '. ' + (n.extracto || ''), n.ts);
    for (const e of found) {
      for (const ciudad of n.ciudades) {
        const k = e.fecha + '|' + GRUPO_DE[e.tipo] + '|' + ciudad;
        const prev = ev.get(k);
        if (prev) { if (prev.fuentes.length < 3 && !prev.fuentes.some((f) => f.url === n.url || f.medio === n.fuente)) prev.fuentes.push({ url: n.url, medio: n.fuente }); continue; }
        // con uno o con varios actos: la frase si nombra el acto; si no, el titular si lo nombra sin ser una oración
        const titulo = tituloDeActo(e, n.titulo, found);
        if (!titulo) continue; // la frase no nombra el acto y el titular no dice cuál es: no se inventa un nombre
        ev.set(k, { fecha: e.fecha, tipo: e.tipo, titulo, ciudad, fuentes: [{ url: n.url, medio: n.fuente }] });
      }
    }
  }
  return [...ev.values()];
}
function eventosVerificados() {
  // «pendiente»: el acto está anunciado, pero su fecha aún depende de algo (una autorización…): no se marca «Confirmado»
  return EVENTOS_VERIFICADOS.map((e) => ({ fecha: e.fecha, hora: e.hora || '', tipo: e.tipo, titulo: e.titulo, ciudad: e.ciudad, nota: e.nota || '', fuentes: e.fuentes, ...(e.pendiente ? { externo: true, pendiente: true } : { verificado: true }) }));
}
// Agendas de terceros (tools/agenda-externa.mjs): InfoCofrade, El Itinerario y agendas semanales de prensa. Salen como «detectado».
const AGENDA_EXT_FILE = path.join(DIR, '..', 'tools', 'sources', 'agenda-externa.json');
const EXT_ORDEN = { 'Diario SUR': 0, 'La Opinión de Málaga': 0, InfoCofrade: 1, 'El Itinerario': 2 };
const STOPW_EV = new Set(['del', 'las', 'los', 'con', 'por', 'una', 'procesion', 'extraordinaria', 'nuestra', 'nuestro', 'senora', 'senor', 'virgen', 'santisima', 'maria', 'padre', 'jesus', 'dia', 'triduo', 'funcion', 'solemne', 'honor', 'ntra', 'sra', 'stma', 'stmo', 'cristo', 'traslado', 'vuelta', 'ida', 'regreso', 'besamanos', 'rosario', 'cultos', 'primer', 'segundo', 'tercer', 'principal', 'misa', 'hermandad', 'cofradia', 'este', 'esta', 'estos', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'itinerario', 'horario', 'horarios', 'recorrido', 'hora', 'horas', 'gloria', 'patrona', 'patron', 'calles', 'almeria', 'cadiz', 'cordoba', 'granada', 'huelva', 'jaen', 'malaga', 'sevilla']);
const sigEv = (t) => new Set(norm(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !STOPW_EV.has(w)));
const mismoActo = (a, b) => { if (a.fecha !== b.fecha || a.ciudad !== b.ciudad || GRUPO_DE[a.tipo] !== GRUPO_DE[b.tipo]) return false; const x = sigEv(a.titulo), y = sigEv(b.titulo); let n = 0; for (const w of x) if (y.has(w)) n++; return x.size && y.size && n / Math.min(x.size, y.size) >= 0.5; };
const AGENDA_CUERPOS_FILE = path.join(DIR, '..', 'tools', 'sources', 'agenda-cuerpos.json');
function eventosExternos(previos) {
  if (!fs.existsSync(AGENDA_EXT_FILE)) return [];
  // agenda-externa.json lo escribe el bot cada hora (no en un push) y puede traer lo leído con reglas de antes: aquí se le aplican
  // las de hoy, sin esperar a que vuelva a correr tools/agenda-externa.mjs.
  //  · Lo sacado del texto de una noticia (origen «noticia») se vuelve a titular como en eventosNoticias(): con la frase y el
  //    titular guardados en agenda-cuerpos.json o, si ya no están, con su título. Si no sale el nombre limpio de un acto, fuera:
  //    un titular de prensa no es un acto («José Manuel Peña será el pregonero…»; site/eventos.mjs, tituloGuardado).
  //  · Un cabildo (de elecciones, extraordinario…) no es un culto: «Acto».
  //  · En InfoCofrade, la capital la dice la sede entre paréntesis del título: «(Sevilla-Este)» es Sevilla aunque la banda que
  //    acompaña sea de Jerez (tools/agenda-externa.mjs, ciudadDe).
  let cuerpos = {}; try { cuerpos = JSON.parse(fs.readFileSync(AGENDA_CUERPOS_FILE, 'utf8')); } catch (e) { cuerpos = {}; }
  const lecturas = new Map(); for (const c of Object.values(cuerpos)) if (c && c.url) lecturas.set(c.url, [...(lecturas.get(c.url) || []), c]);
  const raw = [];
  for (const e of JSON.parse(fs.readFileSync(AGENDA_EXT_FILE, 'utf8')).eventos) {
    let titulo = e.origen === 'noticia' ? tituloGuardado(e, lecturas.get(e.url)) : e.titulo;
    if (!titulo) continue;
    titulo = titulo.replace(/\b(V[ií]a|Vera)\+(Crucis|Cruz)\b/gi, '$1 $2'); // «Vía+Crucis»: así lo escribe alguna agenda
    const tipo = /^cabildo\b/.test(norm(titulo)) ? 'acto' : e.tipo;
    const sede = e.fuente === 'InfoCofrade' ? (titulo.match(/\(([^()]+)\)/g) || []).map((p) => norm(p).replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/)[0]).find((w) => CAP[w]) : '';
    const x = { ...e, titulo, tipo, ciudad: sede || e.ciudad };
    if (GRUPO_DE[x.tipo] && CAP[x.ciudad]) raw.push(x);
  }
  // Las agendas dan el acto en pocas palabras; de la prensa solo valen los titulares cortos (una frase larga es una noticia, no un acto).
  const AGENDAS = new Set(['InfoCofrade', 'El Itinerario', 'Andalucía Información', 'Diario SUR', 'Diario Sur', 'La Opinión de Málaga', 'Real Federación de Hermandades y Cofradías de Granada']);
  // Lo leído en el texto de una noticia (origen «noticia», o cualquier medio que no sea agenda estructurada) no se libra por el
  // nombre del medio: «Diario SUR» publica agendas, pero también frases sueltas («Por último, también hay que recordar que…»).
  const ESTRUCTURADAS = new Set(['InfoCofrade', 'El Itinerario', 'Real Federación de Hermandades y Cofradías de Granada', 'Agrupación de Hermandades y Cofradías de Almería']);
  for (let i = raw.length - 1; i >= 0; i--) { const e = raw[i]; if ((!AGENDAS.has(e.fuente) || e.origen === 'noticia') && (e.titulo.length > 100 || /^Previous Post|…$|\.\.\.$/.test(e.titulo))) raw.splice(i, 1); else if (!ESTRUCTURADAS.has(e.fuente) && (e.origen === 'noticia' || !AGENDAS.has(e.fuente) || !/^[^:.]{2,60}: \S/.test(e.titulo)) && trozoDeFrase(e.titulo)) raw.splice(i, 1); }
  raw.sort((a, b) => (EXT_ORDEN[a.fuente] ?? 1) - (EXT_ORDEN[b.fuente] ?? 1));
  const out = [];
  for (const e of raw) {
    const ev = { fecha: e.fecha, hora: e.hora || '', tipo: e.tipo, titulo: e.titulo, ciudad: e.ciudad, nota: e.nota || '', fuentes: [{ url: e.url, medio: e.fuente }], externo: true };
    if (previos.some((p) => mismoActo(p, ev)) || out.some((p) => mismoActo(p, ev))) continue;
    out.push(ev);
  }
  return out;
}
// Municipios andaluces (Wikidata): un acto detectado «de/en <pueblo>» de la misma provincia no es de la capital.
const MUNI_FILE = path.join(DIR, '..', 'tools', 'sources', 'municipios-andalucia.json');
const MUNI = fs.existsSync(MUNI_FILE) ? Object.entries(JSON.parse(fs.readFileSync(MUNI_FILE, 'utf8')).municipios).map(([n, p]) => [' ' + norm(n).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ', p]) : [];
const CRONICA = /\b(en imagenes|las fotos|fotos de|fotogaleria|galeria|video|asi fue|asi vivio|asi se vivio|minuto a minuto|en directo)\b/;
// Avisos de tráfico y movilidad: hablan de una procesión, pero no son el acto (Pablo, 14-nov: erCuñao contaba «Cortes en el
// tráfico este fin de semana por una procesión y la Carrera de la Prensa» como una salida de Málaga).
const MOVILIDAD = /\b(trafico|cortes? (de|en) (las )?calles?|calles cortadas|desvios?|movilidad|aparcamientos?|autobus(es)?|lineas? de autobus|emt|metro de|restricciones|carrera de la prensa|media maraton|maraton)\b/;
function actoFuera(e) {
  if (e.verificado || e.tipo === 'liturgico') return false;
  const t = ' ' + norm(e.titulo).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  if (CRONICA.test(t) || MOVILIDAD.test(t)) return true;
  // En conciertos «Banda de <pueblo>» dice de dónde es la banda, no dónde toca: solo cuenta «en <pueblo>».
  const deVale = GRUPO_DE[e.tipo] !== 'musica';
  return MUNI.some(([n, p]) => p === e.ciudad && ((deVale && t.includes(' de' + n)) || t.includes(' en' + n)) && !t.includes(n + 'cruz '));
}
// Títulos de terceros cortados a media palabra: se recortan en un espacio con puntos suspensivos.
const recorta = (t, n = 120) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)).replace(/[\s,;:.-]+$/, '') + '…'; };
function agenda() {
  const now = madridNow();
  const verif = eventosVerificados();
  const clave = (e) => e.fecha + '|' + GRUPO_DE[e.tipo] + '|' + e.ciudad;
  const ya = new Set(verif.map(clave));
  // Las agendas externas suelen traer la hora: si una noticia habla del mismo acto, se queda el de la agenda.
  const externos = eventosExternos(verif).filter((e) => !actoFuera(e));
  const noticias = eventosNoticias().filter((e) => !ya.has(clave(e)) && !actoFuera(e) && !externos.some((x) => mismoActo(x, e)));
  // Un pregón o un pregonero no es una procesión aunque la noticia la mencione; y el mismo acto detectado en dos capitales
  // (una noticia mal etiquetada) se queda en la capital que nombra su título, o en la primera.
  const detectados = [...noticias, ...externos].map((e) => (/\bpregon(ero|era|eros|eras)?\b/.test(norm(e.titulo)) && GRUPO_DE[e.tipo] === 'salidas' ? { ...e, tipo: 'pregon' } : e));
  const nombraCap = (e) => norm(e.titulo).includes(norm((CAP[e.ciudad] || {}).nombre || '~'));
  const unicos = detectados.filter((e, i) => !detectados.some((o, j) => j !== i && o.fecha === e.fecha && o.ciudad !== e.ciudad && GRUPO_DE[o.tipo] === GRUPO_DE[e.tipo] && mismoActo({ ...o, ciudad: e.ciudad }, e) && ((nombraCap(o) && !nombraCap(e)) || (nombraCap(o) === nombraCap(e) && j < i))));
  const list = [...eventosLiturgicos([now.y - 1, now.y, now.y + 1]), ...verif, ...unicos].map((e) => (e.verificado ? e : { ...e, titulo: recorta(e.titulo), fuentes: e.fuentes && e.fuentes.some((f) => /^https?:\/\//.test(f.url)) ? e.fuentes.filter((f) => /^https?:\/\//.test(f.url)) : undefined }));
  // Dentro de cada día: lo litúrgico primero, luego salidas, vía crucis, cultos y el resto; a igual grupo, por hora y lo verificado antes.
  const GP = { liturgico: 0, salidas: 1, 'via-crucis': 2, cultos: 3, musica: 4, anuncios: 5 };
  const orden = (e) => GP[GRUPO_DE[e.tipo]] ?? 9;
  return list.sort((a, b) => a.fecha.localeCompare(b.fecha) || orden(a) - orden(b) || (a.hora || '99').localeCompare(b.hora || '99') || (b.verificado ? 1 : 0) - (a.verificado ? 1 : 0));
}
// Hermandad a la que se refiere un acto: el nombre de la hermandad aparece entero en el título (o el encabezado «Hermandad: acto» es el comienzo de su nombre), dentro de su capital.
const nombresHerm = D.hermandades.map((h) => ({ h, n: norm(h.nombre).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() }));
function hermDeEvento(e) {
  if (!CAP[e.ciudad]) return '';
  const t = ' ' + norm(e.titulo).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const pre = (e.titulo.split(':')[1] !== undefined ? e.titulo.split(':')[0] : '');
  const pn = pre ? norm(pre).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() : '';
  const par = (e.titulo.match(/\(([^()]+)\)[^()]*$/) || [])[1];
  const parn = par ? norm(par).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() : '';
  let best = null;
  for (const { h, n } of nombresHerm) {
    if (h.ciudad !== e.ciudad || n.length < 4) continue;
    let sc = 0;
    if (pn && (n === pn || n.startsWith(pn + ' ') || pn.startsWith(n + ' '))) sc = 100 + n.length;
    else if (parn && parn.length >= 3 && (n === parn || n === 'la ' + parn || n === 'el ' + parn || n.endsWith(' ' + parn))) sc = 90 + n.length;
    else if (t.includes(' ' + n + ' ')) sc = n.length;
    if (sc && (!best || sc > best.sc)) best = { h, sc }; else if (sc && best && sc === best.sc) best.dup = true;
  }
  return best && !best.dup ? best.h.slug : '';
}
// Un mismo culto en días seguidos (un quinario, un triduo) es una sola fila «1–5 ene». La misma regla está en site.js (agrupa)
function agrupaDias(L, [f, t, c, tipo, hr] = ['fecha', 'titulo', 'ciudad', 'tipo', 'hora']) {
  const out = [];
  for (const e of L) {
    const g = out.find((x) => x.e[t] === e[t] && x.e[c] === e[c] && x.e[tipo] === e[tipo] && (x.e[hr] || '') === (e[hr] || '') && Date.parse(e[f]) - Date.parse(x.fin) === 864e5);
    if (g) { g.fin = e[f]; g.dias.push(e); } else out.push({ e, fin: e[f], dias: [e] });
  }
  return out;
}
const sello = (f, fin) => { const M = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], m1 = M[+f.slice(5, 7) - 1], m2 = M[+fin.slice(5, 7) - 1], varios = f !== fin; return `<time class="oc-ev-date${varios ? ' is-rango' : ''}" datetime="${f}"><span>${+f.slice(8)}${varios ? '–' + +fin.slice(8) : ''}</span>${m1}${m1 !== m2 ? '–' + m2 : ''}</time>`; };
// La agenda de la portada: por fecha, pero con dos actos como mucho por capital mientras haya de otras (si no, salían los seis de Sevilla)
function agendaPortada(evs, n) {
  const G = agrupaDias(evs), pocos = [], resto = [], ve = {};
  for (const g of G) { const c = g.e.ciudad || ''; ve[c] = (ve[c] || 0) + 1; (ve[c] <= 2 ? pocos : resto).push(g); }
  return [...pocos.slice(0, n), ...resto.slice(0, Math.max(0, n - pocos.length))].sort((a, b) => a.e.fecha.localeCompare(b.e.fecha));
}
function agendaItem({ e, fin }) {
  const c = CAP[e.ciudad];
  const link = e.fuentes ? `<a href="${esc(e.fuentes[0].url)}" target="_blank" rel="nofollow noopener noreferrer">${esc(e.titulo)}<span class="oc-sr"> (abre ${esc(e.fuentes[0].medio)})</span></a>` : esc(e.titulo);
  return `<li class="oc-ev" data-grupo="${GRUPO_DE[e.tipo]}" data-ciudad="${e.ciudad}" data-fecha="${e.fecha}" data-fin="${fin}"${c ? ` style="--c:${c.color}"` : ''}>${sello(e.fecha, fin)}<div class="oc-ev-body"><p class="oc-ev-meta"><span class="oc-ev-tipo is-${GRUPO_DE[e.tipo]}">${TIPOS[e.tipo]}</span>${c ? cityTag(e.ciudad) : '<span>Todas las capitales</span>'}${e.verificado ? '<span class="oc-ev-ok">Confirmado</span>' : ''}</p><p class="oc-ev-title">${link}</p>${e.nota ? `<p class="oc-ev-note">${esc(e.nota)}</p>` : ''}</div></li>`;
}

// ---------- maqueta común ----------
const NAV = [['hoy/', 'Hoy'], ['noticias/', 'Noticias'], ['calendario/', 'Calendario'], ['hermandades/', 'Hermandades'], ['bandas/', 'Bandas'], ['marchas/', 'Marchas'], ['imagineros/', 'Imagineros']];
const OG_DEFAULT = 'assets/og.png';

// Pie de las fichas: lleva al formulario de Colabora con la página, el nombre y la capital ya puestos
const capitalDe = (p) => { const [tipo, slug] = String(p).split('/'); return tipo === 'hermandad' && HERM[slug] ? HERM[slug].ciudad : ''; };
const colabora = (p, t) => /^(hermandad|banda|imaginero|marcha|compositor)\//.test(p)
  ? `<p class="oc-note oc-colabora">¿Falta algún dato o hay un error? <a href="${esc(u('colabora/') + '?' + new URLSearchParams({ pagina: '/' + p, nombre: t || '', ...(capitalDe(p) ? { capital: capitalDe(p) } : {}) }))}">Sugerir una corrección</a>: te lo agradecemos y lo revisamos con su fuente.</p>` : '';
// Barra de abajo: «Hoy» solo en /hoy/ (antes se marcaba también en capitales, fichas y el plano, que no son «Hoy»); lo que está
// dentro de «Más» (capitales, hermandades, bandas, marchas, calendario, el plano…) marca «Más» (Coordinación, 4-nov).
const TABS = (p, active) => [[u(), p === '', 'home', 'Inicio', ''], [u('hoy/'), p === 'hoy/', 'hoy', 'Hoy', ''], [u('noticias/'), active === 'noticias/', 'news', 'Noticias', ''], [u('buscar/'), p === 'buscar/', 'search', 'Buscar', ' data-open-search']];
const masAqui = (p, active) => p !== '' && !TABS(p, active).some(([, cur]) => cur);
function layout({ title, desc, body, path: p = '', image = '', jsonld = null, active = '', crumbs: cr = null, wide = false, head = '' }) {
  const fullTitle = title ? `${title} | ${BRAND}` : `${BRAND}: Semana Santa de Andalucía hoy, noticias y hermandades`;
  const description = desc || TAGLINE;
  const canonical = abs(p);
  const ogImage = image ? (image.startsWith('http') ? clean(image) : image) : abs(OG_DEFAULT);
  const ld = [jsonld, cr && cr.length > 1 ? { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: cr.map(([l, h], i) => ({ '@type': 'ListItem', position: i + 1, name: l, item: h ? (SITE ? SITE + h.slice(BASE.length - 1) : h) : canonical })) } : null].filter(Boolean);
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(corta(description))}">${TEMP_PRUEBA ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="canonical" href="${esc(canonical)}">${process.env.REDIRIGIR ? `<meta http-equiv="refresh" content="0;url=${esc(canonical)}">` : ''}
<meta name="color-scheme" content="light dark">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1e1030">
<meta property="og:site_name" content="${BRAND}"><meta property="og:locale" content="es_ES"><meta property="og:type" content="${p.startsWith('hermandad/') || p.startsWith('banda/') || p.startsWith('imaginero/') ? 'article' : 'website'}">
<meta property="og:title" content="${esc(title || BRAND)}"><meta property="og:description" content="${esc(corta(description, 200))}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(ogImage)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title || BRAND)}"><meta name="twitter:description" content="${esc(corta(description, 200))}"><meta name="twitter:image" content="${esc(ogImage)}">
<link rel="icon" href="${u('assets/icon.svg')}?v=3" type="image/svg+xml">
<link rel="icon" href="${u('assets/icon-192.png')}?v=3" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${u('assets/apple-touch-icon.png')}?v=3">
<link rel="manifest" href="${u('manifest.webmanifest')}">
${ESPECULA}
<link rel="preload" href="${u('assets/fonts/karantina-latin.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${u('assets/fonts/heebo-latin.woff2')}" as="font" type="font/woff2" crossorigin>
${head}<link rel="stylesheet" href="${u('assets/site.css')}?v=${HUELLA.css}">
<link rel="stylesheet" href="${u('assets/vida.css')}?v=${HUELLA.vida}">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')}
<script>document.documentElement.classList.add('oc-js');addEventListener('load',function(){if(!window.OC_DIR)document.documentElement.classList.remove('oc-js')});try{var t=localStorage.getItem('oc-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;var c=localStorage.getItem('oc-city');if(c)document.documentElement.dataset.city=c;}catch(e){}window.OC_BASE=${JSON.stringify(BASE)};${NOTICIAS_URL ? 'window.OC_NOTICIAS=' + JSON.stringify(NOTICIAS_URL) + ';' : ''}window.OC_COLORS=${JSON.stringify(Object.fromEntries(D.capitales.map((c) => [c.slug, c.color])))};</script>
</head>
<body>
<a class="oc-skip" href="#contenido">Saltar al contenido</a>${TEMP_PRUEBA ? `<p class="oc-prueba" style="position:sticky;top:0;z-index:300;margin:0;padding:6px 12px;background:#b3261e;color:#fff;font:600 13px/1.3 system-ui;text-align:center">Compilación de prueba: temporada forzada a «${TEMP_PRUEBA}» (OC_TEMPORADA). No se publica.</p>` : ''}
<header class="oc-header">
  <div class="oc-wrap oc-header-in">
    <a class="oc-logo" href="${u()}" aria-label="${BRAND}, portada">${WORDMARK}</a>
    <nav class="oc-nav" aria-label="Secciones"><ul>${NAV.map(([h, l]) => `<li><a href="${u(h)}"${active === h ? ' aria-current="page"' : ''}>${l}</a></li>`).join('')}</ul></nav>
    <div class="oc-tools">
      <button class="oc-searchbtn" type="button" data-open-search aria-label="Buscar">${icon('search')}<span class="oc-searchbtn-txt">Buscar</span><kbd>/</kbd></button>
      <select class="oc-cityselect" data-city-select hidden aria-hidden="true" tabindex="-1"><option value="">8 capitales</option>${D.capitales.map((c) => `<option value="${c.slug}">${esc(c.nombre)}</option>`).join('')}</select>
      <button class="oc-citychip" type="button" data-city-open aria-haspopup="dialog" aria-controls="oc-city" aria-expanded="false"><i class="oc-citychip-dot" aria-hidden="true"></i><span data-city-label>8 capitales</span><svg viewBox="0 0 12 8" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5L6 6l4.5-4.5"/></svg><span class="oc-sr">: elegir tu capital</span></button>
    </div>
  </div>
</header>
<main id="contenido" class="oc-main${wide ? ' is-wide' : ''}" tabindex="-1">
<div class="oc-wrap">
${cr ? crumbsHtml(cr) : ''}
${body}${colabora(p, title)}
</div>
</main>
<footer class="oc-footer">
  <div class="oc-wrap">
    <div class="oc-footer-grid">
      <div class="oc-footer-brand"><a class="oc-logo" href="${u()}">${WORDMARK}</a><p>${TAGLINE}</p></div>
      <nav aria-label="Capitales"><h2>Capitales</h2><ul>${D.capitales.map((c) => `<li><a href="${u('semana-santa/' + c.slug + '/')}">${esc(c.nombre)}</a></li>`).join('')}</ul></nav>
      <nav aria-label="Archivo"><h2>Archivo</h2><ul><li><a href="${u('noticias/')}">Noticias</a></li><li><a href="${u('calendario/')}">Calendario</a></li><li><a href="${u('hermandades/')}">Hermandades</a></li><li><a href="${u('bandas/')}">Bandas</a></li><li><a href="${u('marchas/')}">Marchas</a></li><li><a href="${u('imagineros/')}">Imagineros</a></li><li><a href="${u('favoritos/')}">Mis favoritos</a></li></ul></nav>
      <div><h2>${BRAND}</h2><ul><li><a href="${u('colabora/')}">Colabora</a></li><li><a href="${u('acerca/')}">Fuentes y metodología</a></li><li><a href="${u('acerca/#imagenes')}">Créditos de imágenes</a></li><li><a href="${u('buscar/')}">Buscador</a></li><li><a href="${u('juegos/')}">Juegos</a></li></ul>
        <label class="oc-theme"><span>Tema</span><select data-theme-select><option value="">Automático</option><option value="light">Claro</option><option value="dark">Oscuro</option></select></label></div>
    </div>
    <p class="oc-legal">Las noticias pertenecen a sus medios y se enlazan al original. Imágenes de Wikimedia Commons, de las propias hermandades, de sus agrupaciones y consejos, y de fotógrafos que nos han cedido su uso; cada foto lleva su autor.</p>
    <div class="oc-footer-legal"><p class="oc-copy">© 2026 Ocho Capitales · <span>Todos los derechos reservados</span></p>${TITULAR ? `<ul aria-label="Información legal">${LEGALES.map(([h, t]) => `<li><a href="${u(h)}">${t}</a></li>`).join('')}</ul>` : ''}</div>
  </div>
</footer>
<nav class="oc-tabbar" aria-label="Accesos rápidos">
  ${TABS(p, active).map(([h, cur, ic, l, x]) => `<a href="${h}"${x}${cur ? ' aria-current="page"' : ''}>${cur ? '<i class="oc-tabpill" aria-hidden="true"></i>' : ''}${icon(ic)}<span>${l}</span></a>`).join('\n  ')}
  <button type="button" data-more aria-expanded="false" aria-controls="oc-more"${masAqui(p, active) ? ' class="is-aqui"' : ''}>${masAqui(p, active) ? '<i class="oc-tabpill" aria-hidden="true"></i>' : ''}${icon('more')}<span>Más</span></button>
</nav>
<button class="oc-cunao-btn" type="button" data-cunao aria-controls="oc-cunao" aria-expanded="false" aria-label="Pregúntale a erCuñao">${CUNAO_SVG}<span class="oc-cunao-bocadillo" aria-hidden="true">¿Qué sale hoy?</span></button>
<button class="oc-arriba" type="button" data-arriba aria-label="Volver arriba">${icon('up')}</button>
<div class="oc-sheet oc-cunao" id="oc-cunao" hidden data-cunao-hoja data-datos="${u('data/cunao.json')}?v=${HUELLA.cunao}" data-motor="${u('assets/cunao.js')}?v=${HUELLA.cunao}" data-pinta="${u('assets/cunao-pinta.js')}?v=${HUELLA.cunaopinta}"${HAY_JUEGOS ? ' data-juegos' : ''}>
  <div class="oc-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="oc-cunao-t">
    <div class="oc-sheet-head oc-cunao-head">${CUNAO_SVG}<div><p class="oc-sheet-title" id="oc-cunao-t">erCuñao</p><p class="oc-cunao-sub">Lo sabe todo de la Semana&nbsp;Santa, o&nbsp;eso&nbsp;dice…</p></div>${HAY_JUEGOS ? `<a class="oc-cunao-jugar" href="${u('juegos/')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 6.6L21 9.3l-5 4.4 1.5 6.8L12 17l-5.5 3.5L8 13.7 3 9.3l6.4-.7z" fill="currentColor"/></svg><span>Jugar</span></a>` : ''}<button class="oc-iconbtn" type="button" data-cunao-cerrar aria-label="Cerrar">${icon('x')}</button><div class="oc-cunao-galon" aria-hidden="true"></div></div>
    <div class="oc-cunao-chat" data-cunao-chat aria-live="polite"></div>
    <form class="oc-cunao-form" data-cunao-form><label class="oc-sr" for="oc-cunao-q">Pregunta a erCuñao</label><input id="oc-cunao-q" type="text" autocomplete="off" enterkeyhint="send" placeholder="¿A qué hora sale la Macarena?" data-cunao-q><button class="oc-cunao-enviar" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l15-7-5 15-2.5-5.5z" fill="currentColor"/></svg></button></form>
  </div>
</div>
<script src="${u('assets/cunao-ui.js')}?v=${HUELLA.cunaoui}" defer></script>
${menuSecciones()}
<div class="oc-sheet oc-citysheet" id="oc-city" hidden data-city-sheet>
  <div class="oc-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="oc-city-t">
    <div class="oc-sheet-head"><p class="oc-sheet-title" id="oc-city-t">Tu capital</p><button class="oc-iconbtn" type="button" data-city-close aria-label="Cerrar">${icon('x')}</button></div>
    <p class="oc-citysheet-sub">«Hoy» te enseñará primero sus cofradías y el buscador la tendrá en cuenta. Puedes cambiarla cuando quieras.</p>
    <ul class="oc-citysheet-grid is-baldosas">${D.capitales.map((c) => `<li><button type="button" data-set-city="${c.slug}" style="--c:${c.color}"><img src="${u('assets/plates/colgadura-' + c.slug + '.webp')}" alt="" width="265" height="971" loading="lazy" decoding="async"><span>${esc(c.nombre)}</span><b class="oc-cs-ok" aria-hidden="true">${icon('ok')}</b></button></li>`).join('')}</ul>
    <button class="oc-btn is-quiet oc-citysheet-todas" type="button" data-set-city=""><i class="oc-cs-franja" aria-hidden="true" style="background:linear-gradient(90deg,${D.capitales.map((c, i) => `${c.color} ${(i * 12.5).toFixed(1)}% ${((i + 1) * 12.5).toFixed(1)}%`).join(',')})"></i>Ver las ocho capitales<b class="oc-cs-ok" aria-hidden="true">${icon('ok')}</b></button>
  </div>
</div>
<div class="oc-search" hidden data-search-overlay>
  <div class="oc-search-box" role="dialog" aria-modal="true" aria-label="Buscar en ${BRAND}">
    <div class="oc-search-row">${icon('search')}<input type="search" placeholder="Hermandad, banda, imaginero…" aria-label="Buscar" data-search-input autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"><button class="oc-iconbtn" type="button" data-close-search aria-label="Cerrar buscador">${icon('x')}</button></div>
    <div class="oc-search-results" data-search-results aria-live="polite"><p class="oc-hint">Escribe al menos dos letras. Da igual con o sin tildes.</p></div>
  </div>
</div>
<script src="${u('assets/site.js')}?v=${HUELLA.js}" data-pintor="${u('assets/plano-pintor.js')}?v=${HUELLA.pintor}" defer></script>
</body>
</html>`;
}

function crumbsHtml(items) {
  return `<nav class="oc-crumbs" aria-label="Migas de pan"><ol>${items.map(([l, h], i) => `<li>${h ? `<a href="${h}">${esc(l)}</a>` : `<span aria-current="page">${esc(l)}</span>`}</li>`).join('')}</ol></nav>`;
}
const facts = (rows, cls = '') => { const r = rows.filter(([, v]) => v && String(v).trim()); return r.length ? `<dl class="oc-facts ${cls}">${r.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''; };
const section = (title, inner, id = '', cls = '') => (inner && inner.trim() ? `<section class="oc-section ${cls}"${id ? ` id="${id}"` : ''}><h2 class="nx-h">${title}</h2>${inner}</section>` : ''); // el mismo encabezado con galón que las fichas de hermandad e imaginero
const chips = (links) => (links.length ? `<ul class="oc-chips">${links.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul>` : '');
// Los primeros MAX_CHIPS y, si hay más, un botón «Ver las N…» a la lista completa (el mismo de «Ver todas las bandas» de la ficha)
const MAX_CHIPS = 8;
const chipsVerMas = (links, href, txt) => chips(links.slice(0, MAX_CHIPS)) + (links.length > MAX_CHIPS ? `<p class="fx-vermas"><a class="oc-btn is-quiet" href="${href}">${txt}${icon('arrow')}</a></p>` : '');
const para = (t) => (t ? `<p>${esc(t)}</p>` : '');
const mapLink = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const stackTable = (heads, rows) => `<table class="oc-table"><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-l="${esc(heads[i])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// ---------- portada ----------
function slotShort(s, year) {
  const e = easter(year);
  const f = (off) => fmtDay(e + off * 864e5, { day: 'numeric', month: 'short' }).replace('.', '');
  return s.span ? fmtDay(e + s.off * 864e5, { day: 'numeric' }) + '-' + f(s.off + 1) : f(s.off);
}
// Fila de una cofradía en el orden de paso (Hoy y Calendario): sello con su número, nombre, sede y la hora en dorado.
function filaPaso(h, extra = '') {
  return `<li><span class="hy-fila"><a href="${u('hermandad/' + h.slug + '/')}">${esc(h.nombre)}${h.extra ? ` <small>${esc(h.extra.titulares)}</small>` : ''}</a>${extra ? `<span class="hy-dia-nota">${esc(extra)}</span>` : ''}${h.sede ? `<span class="hy-sede">${esc(h.sede)}</span>` : ''}</span>${horasPaso(h)}</li>`;
}
// El orden de paso es el de la carrera oficial: donde hay ese dato manda su hora, y la salida va debajo; donde no, la salida
function horasPaso(h) {
  if (h.hora_carrera && !h.extra) return `<span class="hy-horas"><span class="hy-hora-et">Carrera</span><time class="hy-hora">${esc(fmtHora(h.hora_carrera))}</time>${h.hora ? `<span class="hy-hora-sale">Sale ${esc(fmtHora(h.hora))}</span>` : ''}</span>`;
  return h.hora ? `<span class="hy-horas"><span class="hy-hora-et">Salida</span><time class="hy-hora">${esc(fmtHora(h.hora))}</time></span>` : '';
}
// Los horarios cargados son de esta Semana Santa: fuera de temporada se avisa para que no parezcan los del año que viene
const ANIO_HORARIOS = 2026;
const avisoHorarios = () => { const { year } = pickSlot(madridNow()); return !TEMPORADA.fuera || year <= ANIO_HORARIOS ? '' : `<p class="hy-aviso">Horarios de ${ANIO_HORARIOS}; los de ${year} se pondrán en cuanto se publiquen.</p>`; };
const notaCarrera = (hs) => { const h = hs.find((x) => x.lugar_carrera); return h ? `<p class="hy-carrera">Carrera: hora de paso por ${esc(h.lugar_carrera)}, que marca el orden. Sin ese dato, se indica la salida.</p>` : ''; };
function todayPanel() {
  const now = madridNow();
  const pick = pickSlot(now);
  const year = pick.year;
  const tabs = SLOTS.map((s) => `<button type="button" role="tab" id="tab-${s.id}" aria-controls="dia-${s.id}" aria-selected="${s.id === pick.id}" tabindex="${s.id === pick.id ? 0 : -1}" data-slot="${s.id}">${esc(s.label)}<small>${slotShort(s, year)}</small></button>`).join('');
  const panels = SLOTS.map((s) => {
    const list = conSalidas(D.hermandades).filter((h) => s.dias.includes(h.dia));
    let k = 0;
    const groups = D.capitales.map((c) => {
      const hs = list.filter((h) => h.ciudad === c.slug).sort((a, b) => dayIdx(a.dia) - dayIdx(b.dia) || a.orden - b.orden);
      if (!hs.length) return '';
      const anchor = slugify(hs[0].dia), base = u('semana-santa/' + c.slug + '/#' + anchor), plano = calleDias(c.slug).has(hs[0].dia);
      const mas = hs.length > 3 ? `<a class="hy-mas" href="${base}">Ver las ${hs.length} de ${esc(c.nombre)}${icon('arrow')}</a>` : '';
      const enPlano = plano ? `<a class="hy-plano" href="${u('en-la-calle/' + c.slug + '/')}?dia=${encodeURIComponent(hs[0].dia)}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 3.5v14.5M15 6v14.5"/></svg>En el plano</a>` : '';
      return `<section class="hy-cap" data-city="${c.slug}" style="--c:${c.color};--i:${k++}"><h4 class="hy-cap-nombre"><a href="${base}">${esc(c.nombre)}</a><span><b>${hs.length}</b> ${hs.length === 1 ? 'hermandad' : s.id === 'visperas' && hs.some((h) => /\(agrupaci[oó]n( parroquial)?\)$/i.test(h.fundacion || '')) ? 'entre hermandades y agrupaciones' : 'hermandades'}</span></h4><ol class="hy-paso">${hs.map((h) => filaPaso(h, !h.extra && s.span ? h.dia : '')).join('')}</ol>${notaCarrera(hs)}${mas || enPlano ? `<p class="hy-pie">${mas}${enPlano}</p>` : ''}</section>`;
    }).join('');
    return `<div class="hy-panel" role="tabpanel" id="dia-${s.id}" aria-labelledby="tab-${s.id}" data-panel="${s.id}" tabindex="0"${s.id === pick.id ? '' : ' hidden'}><h3 class="nx-h hy-dia"><span>${esc(s.label)} <small data-slot-date="${s.id}">${esc(slotDate(s, year))}</small></span></h3><div class="hy-caps">${groups}</div><p class="oc-empty" data-today-empty hidden>Tu ciudad no tiene salidas documentadas esta jornada. Prueba otro día o elige «8 capitales».</p></div>`;
  }).join('');
  return `<section class="hy-hoy" id="hoy" aria-labelledby="hoy-titulo" data-today data-build-slot="${pick.id}" data-year="${year}">
  <h2 class="oc-sr" id="hoy-titulo" data-today-title>${pick.hoy ? 'Hoy en la calle' : `Así sale Semana Santa ${year}`}</h2>
  <div class="hy-tabs" role="tablist" aria-label="Jornadas">${tabs}</div>
  <p class="hy-mostrando" data-today-showing hidden><span>Mostrando solo <strong data-today-city></strong>.</span> <button type="button" class="oc-textbtn" data-set-city="">Ver las ocho capitales</button></p>
  ${avisoHorarios()}
  ${panels}
  <p class="hy-nota">Orden de paso según la última configuración documentada; consulta los horarios oficiales de este año.</p>
</section>`;
}

// Cuenta atrás (o «hoy») de la cabecera de la portada; el JS la corrige si la copia en caché se ha quedado atrás.
function leadHoy() {
  const pick = pickSlot(madridNow());
  const ramos = easter(pick.year) - 7 * 864e5;
  return pick.hoy
    ? `<p class="oc-hero2-count" data-today-lead>Hoy en la calle: <strong>${esc(SLOTS.find((s) => s.id === pick.id).label)}</strong></p>`
    : `<p class="oc-hero2-count" data-today-lead>Faltan <strong>${pick.days}</strong> ${pick.days === 1 ? 'día' : 'días'} para el Domingo de Ramos <span>(${fmtDay(ramos, { day: 'numeric', month: 'long' })})</span></p>`;
}

// ---------- Temporada (site/data/temporada.json) ----------
// «auto»: los recorridos se ven de Viernes de Dolores a Domingo de Resurrección (o entre las fechas que fije el archivo para ese año);
// el resto del año la web está fuera de temporada: el plano enseña las sedes de las hermandades y solo las extraordinarias vigentes.
// «fuera» o «semana-santa» lo fuerzan a mano. Los recorridos se conservan en los datos aunque no se enseñen.
const TEMP_FILE = path.join(DIR, 'data', 'temporada.json');
const TEMP = fs.existsSync(TEMP_FILE) ? JSON.parse(fs.readFileSync(TEMP_FILE, 'utf8')) : { modo: 'auto' };
// Modo de prueba para comprobar los recorridos fuera de temporada (tools/itinerarios/rutas/probar-plano.py):
// OC_TEMPORADA=semana-santa node site/build.mjs. Solo en compilaciones locales: marca cada página con una franja y «noindex».
const TEMP_PRUEBA = /^(fuera|semana-santa|auto)$/.test(process.env.OC_TEMPORADA || '') ? process.env.OC_TEMPORADA : '';
if (TEMP_PRUEBA) TEMP.modo = TEMP_PRUEBA;
function ventanaSS(y) { const f = (TEMP.semana_santa || {})[y], e = easter(y); return f ? [f.desde, f.hasta] : [isoDay(e - 9 * 864e5), isoDay(e)]; }
function temporada() {
  const N = madridNow(), hoy = isoDay(Date.UTC(N.y, N.m - 1, N.d)), anio = hoy > ventanaSS(N.y)[1] ? N.y + 1 : N.y, [desde, hasta] = ventanaSS(anio);
  const modo = /^(fuera|semana-santa)$/.test(TEMP.modo) ? TEMP.modo : 'auto';
  const en = modo === 'semana-santa' || (modo === 'auto' && hoy >= desde && hoy <= hasta);
  return { fuera: !en, modo, anio, desde, hasta, ramos: isoDay(easter(anio) - 7 * 864e5) };
}
const TEMPORADA = temporada();

// ---------- Colgaduras: las ocho capitales colgadas sobre el mapa ----------
// En el orden del portal, como la maqueta aprobada; cada hilo baja a su capital.
// Cada hilo baja recto desde su colgadura, corre en horizontal por su «carril» y baja a su capital. Se elige el reparto de carriles
// (de 8! posibles) con menos cruces entre hilos, para que se lea como en la maqueta: líneas rectas con codos, sin enredo.
function carrilesHilos(caps) {
  const niveles = caps.map((_, k) => 4 + k * 3.4);
  const coste = (p) => {
    let n = 0;
    for (let i = 0; i < caps.length; i++) {
      const Li = niveles[p[i]]; if (Li > caps[i].y - 2) return 1e6;
      const lo = Math.min(caps[i].b, caps[i].x), hi = Math.max(caps[i].b, caps[i].x);
      for (let j = 0; j < caps.length; j++) {
        if (i === j) continue; const Lj = niveles[p[j]];
        if (caps[j].b > lo && caps[j].b < hi && Li < Lj) n++;
        if (caps[j].x > lo && caps[j].x < hi && Li > Lj && Li < caps[j].y) n++;
      }
    }
    return n;
  };
  let mejor = null, mejorC = Infinity; const a = caps.map((_, i) => i);
  const permuta = (n) => { if (n === 1) { const c = coste(a); if (c < mejorC) { mejorC = c; mejor = [...a]; } return; } for (let i = 0; i < n; i++) { permuta(n - 1); const j = n % 2 ? 0 : i; [a[j], a[n - 1]] = [a[n - 1], a[j]]; } };
  permuta(caps.length);
  return caps.map((c, i) => ({ ...c, l: +niveles[mejor[i]].toFixed(1) }));
}
function colgaduras(extHtml = '') {
  const P = MAPA && MAPA.proyeccion;
  const orden = D.capitales;
  const pos = (c) => {
    const [lat, lon] = COORD[c.slug];
    return { x: P ? ((P.pad + (lon - P.lon0) * P.sx) / MAPA.ancho) * 100 : 10 + ((lon + 7.1) / 4.9) * 80, y: P ? ((P.pad + (P.lat1 - lat) * P.sy) / MAPA.alto) * 100 : 12 + ((38 - lat) / 1.65) * 76 };
  };
  // Cada colgadura es un enlace a la página de su capital (sin JavaScript sigue funcionando); con JS elige la ciudad y anima.
  const items = orden.map((c, i) => {
    const letras = [...c.nombre.toUpperCase()].map((l) => `<i>${esc(l)}</i>`).join('');
    return `<li class="oc-colg-slot"><a class="oc-colg" data-colg="${c.slug}" href="${capHref(c)}" style="--c:${c.color};--i:${i}"><img src="${u('assets/plates/colgadura-' + c.slug + '.webp')}" alt="" width="265" height="971" decoding="async" fetchpriority="high" style="view-transition-name:colg-${c.slug}"><span class="oc-colg-name" aria-hidden="true" style="--n:${[...c.nombre].length}">${letras}</span><span class="oc-sr">${esc(c.nombre)}, ${cifraCap(c)}</span></a></li>`;
  }).join('');
  // El mapa y los hilos los dibuja el navegador a partir de estos datos (una gráfica con datos, no una ilustración incrustada).
  const datos = {
    vb: MAPA ? MAPA.viewBox : '0 0 100 60',
    prov: MAPA ? MAPA.provincias.map((p) => ({ s: p.slug, c: (CAP[p.slug] || {}).color || '#888', d: p.d })) : [],
    caps: carrilesHilos(orden.map((c, i) => { const { x, y } = pos(c); return { s: c.slug, n: c.nombre, p: COORD[c.slug][2], c: c.color, x: +x.toFixed(2), y: +y.toFixed(2), b: +((i + 0.5) * 12.5).toFixed(2) }; })),
  };
  // «Del mapa a la calle»: al elegir una bandera, Andalucía se acerca hasta el plano de esa ciudad (assets/plano.js, se carga
  // entonces) con los cortejos donde irían a esa hora. Fechas de cada jornada de la próxima Semana Santa y año del itinerario.
  const N = madridNow(); const anio = (Date.UTC(N.y, N.m - 1, N.d) > easter(N.y) + 864e5) ? N.y + 1 : N.y; const P2 = easter(anio);
  datos.fechas = {}; for (const sl of SLOTS) for (const d of sl.dias) datos.fechas[d] = isoDay(P2 + sl.off * 864e5);
  datos.fechas['Viernes de Dolores'] = isoDay(P2 - 9 * 864e5); datos.fechas['Sábado de Pasión'] = isoDay(P2 - 8 * 864e5);
  datos.ciudades = Object.fromEntries(orden.map((c) => {
    const fR = path.join(DIR, 'data', 'recorridos', c.slug + '.json'); if (!fs.existsSync(fR)) return [c.slug, null];
    return [c.slug, { n: c.nombre, d: u('data/calle/' + c.slug + '.json'), cap: capHref(c), calle: u('en-la-calle/' + c.slug + '/'), anio: JSON.parse(fs.readFileSync(fR, 'utf8')).anio || '' }];
  }));
  datos.plano = u('assets/plano.js') + '?v=' + HUELLA.plano;
  if (P) { datos.proy = { ...P, ancho: MAPA.ancho, alto: MAPA.alto }; datos.globo = u('assets/globo.js') + '?v=' + HUELLA.globo; datos.mundo = u('assets/globo-datos.json') + '?v=' + HUELLA.mundo; datos.mapa = [u('assets/img/mapa-tierra.webp') + '?v=' + HUELLA.mapa1, u('assets/img/mapa-luces.webp') + '?v=' + HUELLA.mapa2]; datos.mapaMovil = [u('assets/img/mapa-tierra-m.webp') + '?v=' + HUELLA.mapa1m, u('assets/img/mapa-luces-m.webp') + '?v=' + HUELLA.mapa2m]; datos.relieve = [u('assets/img/globo-mundo.webp') + '?v=' + HUELLA.relieve1, u('assets/img/globo-europa.webp') + '?v=' + HUELLA.relieve2, u('assets/img/globo-zona.webp') + '?v=' + HUELLA.relieve3]; datos.vendor = [u('assets/vendor/d3-array.min.js') + '?v=' + HUELLA.d3a, u('assets/vendor/d3-geo.min.js') + '?v=' + HUELLA.d3g]; }
  datos.temporada = { modo: TEMPORADA.modo, desde: TEMPORADA.desde, hasta: TEMPORADA.hasta, anio: TEMPORADA.anio, ramos: TEMPORADA.ramos, proxima: u('proxima-semana-santa/') };
  return `<div class="oc-colgaduras" data-colgaduras>
  <ol class="oc-colg-row" aria-label="Elige tu capital">${items}</ol>
  <div class="oc-colg-map" data-colg-map></div>
  <div class="oc-colg-plano" data-colg-plano hidden></div>
  <div class="oc-colg-pie" data-colg-pie>
    <div class="oc-colg-and" data-colg-and><p class="oc-colg-ayuda">Toca una bandera y baja a su calle</p>${leadHoy()}${extHtml}</div>
    <div class="oc-colg-ciudad" data-colg-ciudad hidden>
      <div class="oc-colg-cab"><button type="button" class="oc-colg-atras" data-colg-atras>${icon('back')}<span>Andalucía</span></button><span class="oc-colg-emblema" data-colg-emblema aria-hidden="true"></span><h2 class="oc-colg-cap" data-colg-nombre tabindex="-1"></h2><p class="oc-colg-res" data-colg-res></p></div>
      <div class="oc-colg-reloj"><div class="oc-colg-jornada" role="group" aria-label="Jornada"><button type="button" class="oc-colg-paso" data-colg-jor="-1" aria-label="Jornada anterior">${icon('back')}</button><span data-colg-jornada aria-live="polite"></span><button type="button" class="oc-colg-paso" data-colg-jor="1" aria-label="Jornada siguiente">${icon('arrow')}</button></div><div class="oc-colg-hora-w"><output class="oc-colg-hora" data-colg-hora>--:--</output><input class="oc-colg-tiempo" type="range" min="0" max="1" step="1" value="0" data-colg-tiempo aria-label="Hora de la jornada"></div></div>
      <div class="oc-colg-acc" data-colg-acc-ss${TEMPORADA.fuera ? ' hidden' : ''}><a class="oc-btn" data-colg-entrar href="#">Entrar en la calle${icon('arrow')}</a><a class="oc-btn is-quiet" data-colg-capital href="#">Su Semana Santa</a></div>
      <div class="oc-colg-acc" data-colg-acc-fuera${TEMPORADA.fuera ? '' : ' hidden'}><a class="oc-btn" data-colg-proxima href="${u('proxima-semana-santa/')}">Próxima Semana Santa ${TEMPORADA.anio}${icon('arrow')}</a><button type="button" class="oc-btn is-quiet" data-colg-extra aria-pressed="false">Extraordinarias<span class="oc-colg-extra-n" data-colg-extra-n></span></button></div>
      <p class="oc-colg-nota" data-colg-nota></p>
    </div>
  </div>
  <div class="oc-sheet oc-sede-hoja" hidden data-sede-hoja><div class="oc-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="oc-sede-t"><div class="oc-sheet-head"><p class="oc-sheet-title" id="oc-sede-t" data-sede-titulo></p><button class="oc-iconbtn" type="button" data-sede-cerrar aria-label="Cerrar">${icon('x')}</button></div><div class="oc-sede-cuerpo" data-sede-cuerpo></div></div></div>
  <script type="application/json" id="oc-mapa">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>
  <noscript><style>.oc-colg-map,.oc-colg-pie{display:none}</style></noscript>
</div>`;
}

// ---------- Atlas: plano de capitales, planchas y portada ----------
const STAR = '<svg class="oc-plate-seal" viewBox="0 0 40 40" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="11" y="11" width="18" height="18"/><rect x="11" y="11" width="18" height="18" transform="rotate(45 20 20)"/><circle cx="20" cy="20" r="2.2" fill="currentColor" stroke="none"/></svg>';
// [latitud, longitud, posición de la etiqueta] de cada capital, para el plano esquemático.
const COORD = { sevilla: [37.39, -5.98, 'r'], malaga: [36.72, -4.42, 'r'], granada: [37.18, -3.60, 'r'], cordoba: [37.88, -4.78, 't'], cadiz: [36.53, -6.29, 'r'], huelva: [37.26, -6.95, 'b'], almeria: [36.84, -2.46, 'b'], jaen: [37.77, -3.79, 'r'] };
const capHref = (c) => u('semana-santa/' + c.slug + '/');
function mapaCapitales() {
  const P = MAPA && MAPA.proyeccion;
  const pins = D.capitales.map((c, i) => {
    const [lat, lon, pos] = COORD[c.slug];
    const x = P ? ((P.pad + (lon - P.lon0) * P.sx) / MAPA.ancho) * 100 : 10 + ((lon + 7.1) / 4.9) * 80;
    const y = P ? ((P.pad + (P.lat1 - lat) * P.sy) / MAPA.alto) * 100 : 12 + ((38 - lat) / 1.65) * 76;
    const num = String(i + 1).padStart(2, '0');
    return `<a class="oc-pin${pos === 'l' ? ' is-l' : pos === 'b' ? ' is-b' : pos === 't' ? ' is-t' : ''}" style="--c:${c.color};left:${x.toFixed(1)}%;top:${y.toFixed(1)}%" href="${capHref(c)}">${num} <span>${esc(c.nombre)}</span></a>`;
  }).join('');
  const svg = MAPA ? `<svg class="oc-map-svg" viewBox="${MAPA.viewBox}" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">${MAPA.provincias.map((p) => `<path class="oc-prov" style="--c:${(CAP[p.slug] || {}).color || '#888'}" d="${p.d}"/>`).join('')}</svg>` : '';
  return `<div class="oc-map" role="group" aria-label="Mapa de las ocho capitales andaluzas" style="--ratio:${MAPA ? (MAPA.ancho / MAPA.alto).toFixed(3) : '1.667'}">${svg}${pins}<span class="oc-map-tag is-a oc-mono">Andalucía</span><span class="oc-map-tag is-b oc-mono">8 capitales</span></div>`;
}
// Fondo de placa con el color de la capital oscurecido lo justo para que el texto blanco pase AA (4,5:1) con margen.
function fondoLegible(hex, min = 4.8) {
  const rgb = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (let k = 0; k <= 60; k += 2) { const c = rgb.map((v) => Math.round(v * (1 - k / 100))); if (1.05 / (lum(c) + 0.05) >= min) return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''); }
  return hex;
}
function plates(big) {
  return `<ul class="oc-plates${big ? ' is-big' : ''}">${D.capitales.map((c, i) => {
    // las dos primeras (la fila de arriba en el móvil) son el elemento más grande de la pantalla: sin carga diferida y con prioridad
    // alta (PageSpeed, 14-nov: con loading=lazy perdía 1,5 s antes de empezar a bajar)
    const img = c.imagen ? imgTag(c.imagen, '', { sizes: SIZES_PORTADA_CAP, widths: [330, 500], eager: i < 2 }) : '';
    return `<li><article class="oc-plate${c.imagen ? '' : ' is-blank'}" style="--c:${c.color};--c-plate:${fondoLegible(c.color)}">${img}<div class="oc-plate-top"><span>${String(i + 1).padStart(2, '0')}<i>${COORD[c.slug][0].toFixed(2)}° N</i></span>${STAR}</div><div><h3><a href="${capHref(c)}">${esc(c.nombre)}</a></h3>${big ? `<p class="oc-plate-lema">${esc(c.lema)}</p><p class="oc-plate-meta">${cifraFichas(c)}</p>` : ''}</div></article></li>`; // portada (big = false) sin la cifra: Pablo, 4-nov, ya está en la ficha de cada capital
  }).join('')}</ul>`;
}

// Curiosidades calculadas con los datos del propio portal: cada una enlaza a su ficha. Una distinta cada día (según la fecha de Madrid).
function curiosidades() {
  const out = [];
  for (const i of D.imagineros) if (i.obras.length >= 6) out.push({ t: `${i.nombre} tiene ${i.obras.length} obras en las hermandades del portal${i.obras.some((o) => o.atrib) ? ' (' + i.obras.filter((o) => o.atrib).length + ' de ellas, atribuidas)' : ''}, repartidas en ${plural(i.ciudades.length, 'capital', 'capitales')}.`, u: u('imaginero/' + i.slug + '/'), l: 'Ver imaginero' });
  for (const a of AUTORES.values()) if (a.marchas.length >= 5) out.push({ t: `${a.nombre} tiene ${a.marchas.length} marchas en el catálogo, entre ellas «${a.marchas[0].titulo}».`, u: u('compositor/' + a.slug + '/'), l: 'Ver compositor' });
  for (const b of D.bandas) { const n = new Set(b.acompana.map((x) => x.hermandad_slug)).size; const k = new Set(b.acompana.map((x) => x.ciudad)).size; if (n >= 4) out.push({ t: `${b.nombre} figura en el portal con ${n} cofradías de ${plural(k, 'capital', 'capitales')}.`, u: u('banda/' + b.slug + '/'), l: 'Ver banda' }); }
  for (const h of D.hermandades) { const y = String(h.fundacion).match(/^(\d{4})$/); if (y && +y[1] <= 1650) out.push({ t: `${h.nombre} (${CAP[h.ciudad].nombre}) se fundó en ${y[1]}: hace ${new Date().getFullYear() - +y[1]} años.`, u: u('hermandad/' + h.slug + '/'), l: 'Ver hermandad' }); }
  for (const cp of D.capitales) for (const d of DAY_ORDER) { const n = D.hermandades.filter((h) => h.ciudad === cp.slug && h.dia === d).length; if (n >= 6) out.push({ t: `El ${d} salen ${n} hermandades en ${cp.nombre}.`, u: u('semana-santa/' + cp.slug + '/#' + slugify(d)), l: 'Ver la jornada' }); }
  for (const m of MARCHAS) if (m.h && m.anio && m.autor && +m.anio <= 1960 && m.est !== 'sin-verificar') out.push({ t: `«${m.titulo}», de ${m.autor}, se compuso en ${m.anio} y está dedicada ${aQuien(m.h.nombre)} (${CAP[m.h.ciudad].nombre}).`, u: u('marcha/' + m.slug + '/'), l: 'Ver marcha' });
  return out;
}
// Menú «Secciones» (diseño C de Pablo, 13-nov): «En la calle» con un trozo de plano real, las ocho colgaduras, erCuñao con
// una curiosidad y las cifras. Es igual en todas las páginas: se genera una vez. Lo vivo lo pone site.js al abrirlo (data/menu.json):
// la salida que toca y dónde va, o las sedes de una capital, y otra curiosidad cada vez. Sin JS se queda este HTML, que ya sirve.
let MENU_HTML = null;
function menuSecciones() {
  if (MENU_HTML) return MENU_HTML;
  const N = madridNow(), dia = Math.floor(Date.UTC(N.y, N.m - 1, N.d) / 864e5);
  const L = curiosidades().filter((k) => k.t.length <= 110), dice = L.length ? L[(dia * 7919) % L.length].t : '¿Echamos una partida?';
  const T = temporada(), [ay, am, ad] = T.ramos.split('-').map(Number);
  const cifras = [['hermandades/', 'Hermandades', D.hermandades.length], ['bandas/', 'Bandas', D.bandas.length], ['marchas/', 'Marchas', MARCHAS.length], ['imagineros/', 'Imagineros', D.imagineros.length]];
  MENU_HTML = `<div class="oc-sheet" id="oc-more" hidden data-more-sheet data-menu="${u('data/menu.json')}" data-menu-dir="${u('data/menu/')}">
  <div class="oc-sheet-panel oc-menu" role="dialog" aria-modal="true" aria-label="Más secciones">
    <div class="oc-sheet-head"><p class="oc-sheet-title">Secciones</p><button class="oc-iconbtn" type="button" data-more-close aria-label="Cerrar">${icon('x')}</button></div>
    <a class="oc-mcalle" href="${u('en-la-calle/')}" data-mcalle><svg class="oc-mcalle-plano" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice" data-mplano></svg><span class="oc-mcalle-txt"><b data-mt>En la calle</b><span class="oc-mcalle-k" data-mk></span><span class="oc-mcalle-q" data-mq>Plano de los recorridos</span><span class="oc-mcalle-l" data-ml hidden></span><span class="oc-mcalle-btn"><span data-mb>Abrir el plano</span>${icon('arrow')}</span></span></a>
    <ul class="oc-mcaps">${D.capitales.map((c) => `<li><a href="${u('semana-santa/' + c.slug + '/')}" style="--c:${c.color}"><img src="${u('assets/plates/colgadura-' + c.slug + '.webp')}" alt="" width="265" height="971" loading="lazy" decoding="async"><span>${esc(c.nombre)}</span></a></li>`).join('')}</ul>
    <a class="oc-mjuegos" href="${u('juegos/')}" aria-label="Juegos con erCuñao"><span class="oc-mjuegos-cara">${CUNAO_SVG}</span><span class="oc-mjuegos-dice" data-mdice>${esc(dice)}</span><span class="oc-mjuegos-t"><b>Juegos</b><small>con erCuñao</small></span><span class="oc-mjuegos-chips"><i>El intruso</i><i>¿Quién va antes?</i><i>Pistas</i><i>Cifras</i></span></a>
    <a class="oc-mcal" href="${u('calendario/')}"><strong>${ad}<small>${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][am - 1]}</small></strong><span><b>Calendario</b><small>Domingo de Ramos ${ay}</small></span>${icon('arrow')}</a>
    <ul class="oc-mgrid">${cifras.map(([h, l, n]) => `<li><a class="oc-mnum" href="${u(h)}"><strong>${n.toLocaleString('es-ES')}</strong><b>${l}</b></a></li>`).join('')}<li><a class="oc-mmini" href="${u('favoritos/')}">${icon('star')}<b>Mis favoritos</b></a></li><li><a class="oc-mmini" href="${u('colabora/')}">${icon('arrow')}<b>Colabora</b></a></li><li class="is-ancho"><a class="oc-mmini" href="${u('acerca/')}">${icon('news')}<b>Fuentes y metodología</b>${icon('arrow')}</a></li></ul>
  </div>
</div>`;
  return MENU_HTML;
}
// data/menu.json: lo que lee site.js al abrir el menú. sal: las salidas de los próximos 45 días (las mismas que la portada, con su
// capital y su id para el miniplano); caps: cada capital con su plano; cu: curiosidades cortas de erCuñao (las de «Dime una
// curiosidad»), 160 elegidas cada día para que pese poco y repartidas por tipo (imagineros, compositores, bandas, hermandades,
// jornadas, marchas): las de compositores son las más cortas y, sin repartir, erCuñao casi solo hablaba de ellas.
// ss (Semana Santa, 30-nov): la temporada (t, la de temporada.json, para la misma regla que el plano de la portada), la fecha de
// cada jornada (f), su año (a) y dónde está data/menu/ss.json (u), que solo se pide si hoy, ayer o mañana es una jornada.
// data/menu/ss.json: por capital, el año de sus recorridos (y), su fondo (f) y, por jornada, su archivo de recorridos (u) y
// cuándo está en la calle cada cofradía (h). Lo escribe menuSemanaSanta (pageCalle va antes).
function datosMenu() {
  const N = madridNow(), hoy = isoDay(Date.UTC(N.y, N.m - 1, N.d)), dia = Math.floor(Date.UTC(N.y, N.m - 1, N.d) / 864e5);
  const tipos = new Map();
  for (const k of curiosidades()) { if (k.t.length > 110) continue; const t = k.u.replace(BASE, '').split('/')[0]; if (!tipos.has(t)) tipos.set(t, []); tipos.get(t).push(k); }
  const G = [...tipos.values()], cu = [];
  for (let r = 0; cu.length < 160 && G.some((g) => r < g.length); r++) for (const g of G) { if (r < g.length && cu.length < 160) { const k = g[(dia * 7919 + r) % g.length]; cu.push([k.t, k.u, k.l]); } }
  const FJ = fechasJornadas();
  let ss;
  if (Object.keys(MENU_SS).length) {
    fs.mkdirSync(path.join(DIST, 'data', 'menu'), { recursive: true });
    fs.writeFileSync(path.join(DIST, 'data', 'menu', 'ss.json'), JSON.stringify({ c: MENU_SS }));
    ss = { t: { modo: TEMPORADA.modo, desde: TEMPORADA.desde, hasta: TEMPORADA.hasta }, f: FJ.f, a: FJ.anio, u: u('data/menu/ss.json') };
  }
  fs.writeFileSync(path.join(DIST, 'data', 'menu.json'), JSON.stringify({ v: 1, sal: extHome(hoy, 45), caps: D.capitales.map((c) => [c.slug, c.nombre, u('en-la-calle/' + c.slug + '/')]), cu, ...(ss ? { ss } : {}) }));
}
function curiosidadDelDia() {
  const L = curiosidades(); if (!L.length) return '';
  const N = madridNow(); const dia = Math.floor(Date.UTC(N.y, N.m - 1, N.d) / 864e5); const k = L[(dia * 7919) % L.length];
  return `<aside class="hy-curio" aria-label="Curiosidad del día">${STAR}<p>${esc(k.t)}</p><a href="${k.u}">${esc(k.l)}${icon('arrow')}</a></aside>`;
}
// Portada (decisiones de Pablo, 24 y 26-oct): las banderas con el mapa de Andalucía, las láminas «Las ocho capitales»
// tal cual estaban («ese apartado es precioso») y la agenda. Lo demás no se pierde: «Hoy» y la curiosidad del día van a
// /hoy/, las noticias a /noticias/ y el archivo (hermandades, bandas, marchas, imagineros) a la hoja «Más».
// Cielo de la portada y de la entrada (Pablo, 1-nov: «el fondo debe ser el mismo oscuro y estrellado»), el de la landing: va en línea en
// el HTML para pintarse desde el primer byte. La capa tapa la web hasta que entra el globo («no puede verse la web antes que la
// animación»); si algo falla, se retira sola a los 9 s (temporizador en línea, sin depender de site.js). Solo una vez por visita.
const CIELO_ESTRELLAS = (() => {
  const capa = (n, tam, r, semilla) => { const o = []; let s = semilla; const az = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) o.push(`radial-gradient(${r}px ${r}px at ${(az() * 100).toFixed(1)}% ${(az() * 100).toFixed(1)}%,rgba(251,243,223,${(0.45 + az() * 0.55).toFixed(2)}) 98%,transparent)`); return { o, tam }; };
  const cs = [capa(9, 330, 1, 7), capa(6, 530, 1.5, 41), capa(3, 760, 2, 113)];
  return { img: cs.flatMap((c) => c.o).join(',') + ',radial-gradient(120% 90% at 50% 38%,#1a0a2a 0%,#0e0517 58%,#07030c 100%)', tam: cs.flatMap((c) => c.o.map(() => `${c.tam}px ${c.tam}px`)).join(',') + ',100% 100%' };
})();
// Las 8 colgaduras son lo primero que se ve de la portada: se piden pronto y con prioridad alta. Sin esto, en el móvil
// alguna tardaba 3-8 s y su hueco enseñaba solo el nombre de la ciudad, sin la tela (Pablo, 13-nov: «ojo las banderas»)
const COLG_PRELOAD = D.capitales.map((c) => `<link rel="preload" as="image" href="${u('assets/plates/colgadura-' + c.slug + '.webp')}" fetchpriority="high">`).join('');
const HEAD_ENTRADA = `<style>:root{--oc-cielo:${CIELO_ESTRELLAS.img};--oc-cielo-t:${CIELO_ESTRELLAS.tam}}html.oc-entrando{overflow:hidden;background:#07030c}html.oc-entrando::after{content:"";position:fixed;inset:0;z-index:199;background:var(--oc-cielo);background-size:var(--oc-cielo-t);animation:oc-entrada-fin .01s linear 9s forwards}@keyframes oc-entrada-fin{to{opacity:0;visibility:hidden}}</style><script>try{if(!sessionStorage.getItem('oc-entrada')&&!location.hash&&!(navigator.connection&&navigator.connection.saveData)){var h=document.documentElement;h.classList.add('oc-entrando');setTimeout(function(){h.classList.remove('oc-entrando')},9000);document.addEventListener('click',function c(e){if(!h.classList.contains('oc-entrando'))return document.removeEventListener('click',c,true);h.classList.remove('oc-entrando');try{sessionStorage.setItem('oc-entrada','1')}catch(x){}if(!e.detail)return;e.preventDefault();e.stopPropagation();window.ocDebajo(e)},true)}}catch(e){}window.ocDebajo=function(e){var t=document.elementFromPoint(e.clientX,e.clientY);t=t&&t.closest('.oc-tabbar a,.oc-tabbar button,.oc-header a,.oc-header button');if(t&&!(t.href&&t.pathname===location.pathname))t.click()};</script>`;
// Salida extraordinaria en la portada (tools/sources/itinerarios-extraordinarios.json): en lugar de la cuenta atrás, la víspera, ese día y
// mientras está en la calle, una línea con su hora y un botón al plano de esa jornada. La página es estática: las salidas de los próximos
// días van en la propia página y el navegador decide, con la hora de Madrid, si toca enseñarlas (se quitan solas al día siguiente).
// Sirve para cualquier salida de ese archivo. OCX = salidas; ocExt = las que tocan ahora, calculada en el <head> para que la entrada
// y el script del hueco la pinte antes del primer fotograma. La entrada (el globo) sale siempre, también ese día (Pablo, 11-nov).
const EXT_CALC = `(function(){var D=window.OCX||[],L=window.ocExt=[];try{var p={};new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});var m=+p.hour*60+ +p.minute,h=Date.UTC(+p.year,+p.month-1,+p.day);D.forEach(function(e){var f=e.f.split('-'),d=Math.round((h-Date.UTC(+f[0],+f[1]-1,+f[2]))/864e5),s='';if(d===-1)s='man';else if(d===0)s=m>=e.i&&m<=e.e?'ahora':m<e.i?'hoy':'fin';else if(d===1&&e.e>1440&&m<=e.e-1440)s='ahora';if(s){e.s=s;L.push(e)}});var r=function(x){return x.s==='ahora'?0:x.s==='fin'?2:1};L.sort(function(a,b){return r(a)-r(b)||a.f.localeCompare(b.f)||a.i-b.i})}catch(x){}})();`;
const EXT_PINTA = `(function(){var a=document.querySelector('[data-ext]'),L=window.ocExt||[];if(!a||!L.length)return;var e=L[0],k=e.s==='man'?'Mañana':e.s==='ahora'?'Ahora en la calle':'Hoy',t=e.s==='man'?e.hi:e.s==='ahora'?(e.he?'hasta las '+e.he:e.hi):(e.he?e.hi+'–'+e.he:e.hi),p=document.createElement('p'),b=document.createElement('strong'),A=document.createElement('a');p.className='oc-hero2-count oc-ext-t';b.textContent=k;p.appendChild(b);p.appendChild(document.createTextNode(' · '+e.n+' · '+t));A.className='oc-ext-b';A.href=e.u;A.textContent='Seguirla en el plano ';var g=document.createElement('span');g.setAttribute('aria-hidden','true');g.textContent='›';A.appendChild(g);a.appendChild(p);a.appendChild(A);a.hidden=false;var H=document.querySelector('[data-home]');if(H)H.classList.add('hay-ext')})();`;
// dias: hasta cuántos días por delante (la portada, 8; el menú «Secciones», 45; el paquete de la app, Infinity: todas, como el plano).
// c y k: capital e id de la salida (miniplano del menú).
function extHome(hoy, dias = 8) {
  const f = path.join(DIR, '..', 'tools', 'sources', 'itinerarios-extraordinarios.json');
  if (!fs.existsSync(f)) return [];
  const [y, m, d] = hoy.split('-').map(Number), tope = Number.isFinite(dias) ? isoDay(Date.UTC(y, m - 1, d) + dias * 864e5) : '9999-12-31', ayer = isoDay(Date.UTC(y, m - 1, d) - 864e5);
  const mm = (t) => { const x = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return x ? +x[1] * 60 + +x[2] : null; };
  const hh = (t) => { const x = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return x ? x[1].padStart(2, '0') + ':' + x[2] : ''; };
  const TIPO = { extraordinaria: 'extraordinaria', magna: 'magna', traslado: 'traslado', procesion: 'procesión' };
  const out = [];
  for (const [k, e] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')).salidas || {})) {
    const c = D.capitales.find((x) => x.slug === e.ciudad);
    // solo las de hoy en adelante (y como mucho de dentro de 8 días), no celebradas, con hora de salida y con plano de su ciudad
    if (!c || !e.fecha || e.celebrada || e.fecha < ayer || e.fecha > tope || !fs.existsSync(path.join(DIR, 'data', 'recorridos', c.slug + '.json'))) continue;
    const todos = Object.values(e.tramos || {}).flat(), ini = mm((todos[0] || {}).hora); if (ini == null) continue;
    let fin = todos.length > 1 ? mm(todos[todos.length - 1].hora) : null; if (fin != null && fin < ini) fin += 1440;
    if (e.fecha < hoy && !((fin != null ? fin : ini + 300) > 1440)) continue; // la de ayer solo si cruzaba la medianoche y aún puede estar en la calle
    const h = HERM[e.hermandad] || { nombre: e.nombre_hermandad || '' }, nom = e.corto || h.nombre; if (!nom) continue;
    const [, M_, D_] = e.fecha.split('-').map(Number);
    const etq = `${D_} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][M_ - 1]} · ${nom}`; // la jornada de su pestaña en el plano
    out.push({ f: e.fecha, i: ini, e: fin != null ? fin : ini + 300, hi: hh((todos[0] || {}).hora), he: fin != null ? hh(todos[todos.length - 1].hora) : '', n: `${nom} ${TIPO[e.tipo] || 'extraordinaria'} en ${c.nombre}`, u: u('en-la-calle/' + c.slug + '/') + '?dia=' + encodeURIComponent(etq), c: c.slug, k });
  }
  return out.sort((a, b) => a.f.localeCompare(b.f) || a.i - b.i);
}
function pageHome() {
  const N = madridNow(); const hoy = isoDay(Date.UTC(N.y, N.m - 1, N.d));
  const evs = agenda().filter((e) => e.fecha >= hoy);
  const EXT = extHome(hoy);
  const body = `<div class="oc-home" data-home>
<section class="oc-portada" aria-labelledby="hero-titulo" data-portada>
  <h1 class="oc-sr" id="hero-titulo">Ocho Capitales: la Semana Santa de Sevilla, Málaga, Granada, Córdoba, Cádiz, Huelva, Almería y Jaén</h1>
  ${colgaduras(EXT.length ? `<div class="oc-ext" data-ext hidden></div><script>${EXT_PINTA}</script>` : '')}
</section>
<section class="oc-section" aria-labelledby="capitales-titulo"><h2 class="oc-h2" id="capitales-titulo">Las ocho capitales</h2>${plates(false)}</section>
${TEMPORADA.fuera ? seccionVela(true) : ''}
<section class="oc-agenda-home" aria-labelledby="agenda-home"><h2 class="oc-h2" id="agenda-home">Agenda</h2>${evs.length ? `<ol class="oc-evs">${agendaPortada(evs, 8).map(agendaItem).join('')}</ol>` : '<p class="oc-empty">Aún no hay actos próximos.</p>'}<a class="oc-link" href="${u('calendario/')}">Calendario cofrade completo${icon('arrow')}</a></section>
</div>`;
  write('index.html', layout({ title: '', body, path: '', head: `${COLG_PRELOAD}${EXT.length ? `<script>window.OCX=${JSON.stringify(EXT).replace(/</g, '\\u003c')};${EXT_CALC}</script>` : ''}${HEAD_ENTRADA}<link rel="stylesheet" href="${u('assets/portada.css')}?v=${HUELLA.portada}">${INMERSIVA()}${TEMPORADA.fuera ? VELA_HEAD() : ''}`, jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, url: abs(''), inLanguage: 'es', description: TAGLINE, potentialAction: { '@type': 'SearchAction', target: abs('buscar/') + '?q={q}', 'query-input': 'required name=q' } } }));
}
// «Enciende la vela» y el paso de noche, camino de la próxima Semana Santa (site/vela.mjs y assets/vela.js).
// En la portada, fuera de temporada, empieza con la vela apagada; en «Próxima Semana Santa», ya en la escena final.
// Los textos de siempre (año, cuenta atrás y botón) están en el HTML desde el principio; en la portada aparecen al final.
function seccionVela(enPortada) {
  const boton = enPortada ? `<a class="oc-btn oc-vela-btn" href="${u('proxima-semana-santa/')}">Fechas y qué traerá cada capital${icon('arrow')}</a>` : `<a class="oc-btn oc-vela-btn is-abajo" href="#prox-jornadas">Las jornadas y cada capital${icon('arrow')}</a>`;
  return escenaVela({ modo: enPortada ? 'portada' : 'proxima', anio: TEMPORADA.anio, lead: leadHoy(), boton, img: (f) => `${u('assets/img/' + f)}?v=${huellaImg(f)}`, mar: `${u('assets/vela-mar.js')}?v=${HUELLA.mar}`, vuelo: `${u('assets/vuelo.js')}?v=${HUELLA.vuelo}`, calle: Object.fromEntries([['datos', 'vuelo/*.bin'], ['m', 'img/calle-*-m.webp'], ['ms', 'img/calle-*-m-900.webp'], ['pc', 'img/calle-*-pc.webp']].map(([k, f]) => [k, `${u('assets/' + f)}?v=${HUELLA_CALLES}`])) });
}
const VELA_HEAD = () => cabezaVela(`${u('assets/vela.js')}?v=${HUELLA.vela}`);
// Próxima Semana Santa (botón de la portada fuera de temporada): cuenta atrás, fechas de cada jornada y qué tendrá cada capital.
// Los recorridos del año se publican aquí y en el plano en cuanto cada agrupación o consejo dé a conocer sus itinerarios oficiales.
// Lo ya aprobado por consejos y agrupaciones (orden, horarios comunes) mientras no hay itinerarios: site/data/semana-santa-2027.json.
// Sus fuentes no salen en la página: van en la de fuentes de cada capital, como el resto (Pablo, 9-dic-2026).
const APROBADO = (() => { const f = path.join(DIR, 'data', `semana-santa-${TEMPORADA.anio}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).capitales : {}; })();
const fuenteAprobado = (s) => (APROBADO[s] ? `<ul class="oc-fuentes">${APROBADO[s].fuentes.map((x) => `<li><a href="${esc(x)}" target="_blank" rel="noopener">${esc(nombreWeb(x))}</a><span>lo aprobado para ${TEMPORADA.anio}</span></li>`).join('')}</ul>` : '');
function pageProxima() {
  const A = TEMPORADA.anio, e = easter(A), H = 36e5;
  const secciones = seccionesProxima({
    anio: A, aprobado: APROBADO, esc, icono: icon('arrow'), calendario: u('calendario/'), img: (f) => `${u('assets/img/' + f)}?v=${huellaImg(f)}`,
    // la luna de las nueve de la noche (en Vísperas, la del sábado) y, en la Madrugá, la de las tres
    slots: SLOTS.map((s) => ({ id: s.id, label: s.label, fecha: slotDate(s, A), iso: isoDay(e + s.off * 864e5), noche: e + (s.off + (s.span || 1) - 1) * 24 * H + (s.id === 'madruga' ? 2 : 20) * H })),
    capitales: D.capitales.map((c) => ({
      slug: c.slug, nombre: c.nombre, color: c.color, cifra: cifraCap(c), enlace: capHref(c),
      plano: tieneSedes(c.slug) && fs.existsSync(path.join(DIR, 'data', 'planos', c.slug + '.json')) ? u('en-la-calle/' + c.slug + '/') : '',
      foto: imgTag(c.imagen, '', { sizes: c.imagen ? `${Math.round(340 * Math.max(.8, c.imagen.w / c.imagen.h))}px` : '', widths: c.imagen && c.imagen.h > c.imagen.w ? [480, 640] : [480, 960] }),
    })),
  });
  const body = `<div class="oc-proxima" data-proxima>
${seccionVela(false)}
${secciones}
</div>`;
  write('proxima-semana-santa/index.html', layout({ title: `Semana Santa ${A}: fechas y cuenta atrás`, desc: `Fechas de cada jornada de la Semana Santa ${A} en las ocho capitales andaluzas y cuenta atrás para el Domingo de Ramos.`, body, path: 'proxima-semana-santa/', head: `${VELA_HEAD()}<link rel="stylesheet" href="${u('assets/portada.css')}?v=${HUELLA.portada}"><link rel="stylesheet" href="${u('assets/proxima.css')}?v=${HUELLA.proxima}"><script src="${u('assets/proxima.js')}?v=${HUELLA.cera}" defer></script>`, crumbs: [['Portada', u()], [`Semana Santa ${A}`, '']] }));
}
// Hoy: qué sale en cada jornada en las ocho capitales (antes en la portada), con la cuenta atrás y la curiosidad del día.
function pageHoy() {
  const cofradias = new Set(conSalidas(D.hermandades).filter((h) => SLOTS.some((s) => s.dias.includes(h.dia))).map((h) => h.slug)).size;
  const body = `<header class="nx-head vx-head hy-head" data-head-capital><div class="nx-head-in"><h1 class="oc-title nx-title">Hoy</h1>${leadHoy()}<p class="nx-pulso"><span><b>${cofradias}</b> hermandades</span><span><b>${D.capitales.length}</b> capitales</span><span><b>${SLOTS.length}</b> jornadas</span></p></div></header>
${todayPanel()}
${curiosidadDelDia()}`;
  write('hoy/index.html', layout({ title: 'Hoy: qué sale en las ocho capitales', desc: 'Las cofradías de cada jornada de la Semana Santa en Sevilla, Málaga, Granada, Córdoba, Cádiz, Huelva, Almería y Jaén, con su orden de paso y enlace al plano.', body, path: 'hoy/', active: 'hoy/', crumbs: [['Portada', u()], ['Hoy', '']] }));
}

function pageNews() {
  const items = NEWS.items.slice(0, 600);
  const medios = new Set(items.map((n) => n.fuente)).size;
  const desde = items.length ? Math.min(...items.map((n) => n.ts)) : Date.now();
  const names = Object.fromEntries(D.capitales.map((c) => [c.slug, c.nombre])), colors = Object.fromEntries(D.capitales.map((c) => [c.slug, c.color]));
  const v = NX.vista(items, { names, colors, capitales: D.capitales.map((c) => c.slug), now: NEWS.actualizado || Date.now() });
  // Cabecera de terciopelo (morado nazareno; toma el color de la capital elegida), con galón y flecos de oro
  const body = `<header class="nx-head is-noticias" data-nx-head><div class="nx-head-in"><h1 class="oc-title nx-title">Noticias</h1><p class="nx-lead">Lo que cuentan la prensa andaluza y las webs de hermandades y consejos, cada mañana a las 7 y con enlace al medio.</p><p class="nx-pulso"><span><i aria-hidden="true"></i>Actualizado <time data-ago datetime="${new Date(NEWS.actualizado || Date.now()).toISOString()}">${fmtDay(NEWS.actualizado || Date.now(), { day: 'numeric', month: 'long' })}</time></span><span><b>${medios}</b> medios</span><span><b>${items.length}</b> noticias desde el ${fmtDay(desde, { day: 'numeric', month: 'long' })}</span></p></div></header>
<div class="nx-filtros" id="nx-filtros-panel" data-news-filters>
  <div class="oc-field nx-buscar"><label for="nq">Buscar en las noticias</label><input id="nq" type="search" data-f="q" placeholder="Hermandad, medio, tema…" autocomplete="off" enterkeyhint="search"></div>
  <div class="nx-chips-fila"><span class="oc-sr" id="nciudad">Capital</span><ul class="nx-chips" data-f="ciudad" aria-labelledby="nciudad"><li><button type="button" data-v="" aria-pressed="true">Todas</button></li>${D.capitales.map((c) => `<li><button type="button" data-v="${c.slug}" aria-pressed="false" style="--c:${c.color}"><i aria-hidden="true"></i>${esc(c.nombre)}</button></li>`).join('')}</ul><button class="nx-toggle" type="button" data-f="oficiales" aria-pressed="false"><span class="nx-largo">Solo fuentes oficiales</span><span class="nx-corto">Oficiales</span></button><button class="nx-filtrar" type="button" aria-expanded="false" aria-controls="nx-filtros-panel" data-nx-filtrar><svg class="oc-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>Filtros<b class="nx-filtrar-n" data-nx-filtrar-n hidden></b></button></div><div class="nx-chips-fila nx-temas"><span class="oc-sr" id="ntema">Tema</span><ul class="nx-chips is-tema" data-f="tema" aria-labelledby="ntema"><li><button type="button" data-v="" aria-pressed="true">Todos los temas</button></li>${NX.TEMAS.map(([k, l]) => `<li><button type="button" data-v="${k}" aria-pressed="false">${l}</button></li>`).join('')}</ul></div>
</div>
<p class="oc-count nx-count" data-news-count aria-live="polite">${v.total} noticias</p>
<div class="nx-lista" data-news-list>${v.html}</div>
<p class="oc-empty" data-news-empty hidden>No hay noticias con esos filtros. Prueba con otra capital o borra la búsqueda.</p>
<p class="oc-center nx-mas"><button class="oc-btn is-quiet vida-toque" type="button" data-news-more${v.quedan ? '' : ' hidden'}>Ver más noticias <span data-news-quedan>${v.quedan ? `(quedan ${v.quedan})` : ''}</span></button></p>`;
  write('noticias/index.html', layout({ title: 'Noticias cofrades de hoy', desc: 'Noticias cofrades de hoy en Sevilla, Málaga, Granada, Córdoba, Cádiz, Huelva, Almería y Jaén: hermandades, bandas, pregones y carteles, con enlace a cada medio.', body, path: 'noticias/', active: 'noticias/', head: `<script src="${u('assets/noticias.js')}?v=${HUELLA.noticias}" defer></script>`, crumbs: [['Portada', u()], ['Noticias', '']] }));
}

function pageCapitales() {
  const body = `<header class="oc-pagehead"><h1 class="oc-title">Las ocho capitales</h1><p class="oc-lead">La Semana Santa de cada capital: sus hermandades por días, su historia y sus noticias.</p></header><h2 class="oc-sr">Capitales</h2>${plates(true)}`;
  write('capitales/index.html', layout({ title: 'Las ocho capitales', desc: 'La Semana Santa de Sevilla, Málaga, Granada, Córdoba, Cádiz, Huelva, Almería y Jaén: historia, hermandades por días y noticias.', body, path: 'capitales/', active: 'capitales/', crumbs: [['Portada', u()], ['Capitales', '']] }));
}

function byDay(list) {
  const g = {};
  for (const h of list) (g[h.dia] = g[h.dia] || []).push(h);
  return Object.entries(g).sort((a, b) => dayIdx(a[0]) - dayIdx(b[0])).map(([d, hs]) => [d, hs.sort((a, b) => a.orden - b.orden)]);
}

// Fuentes de cada ficha (pulido, encargo 5; sí de Pablo, 4-nov-2026): la ficha ya no pinta sus bloques «Fuentes»; los guarda aquí,
// hechos con las mismas funciones de siempre y desde los mismos campos, y deja una línea «Fuentes de esta ficha →» que lleva a su
// apartado en «Fuentes y metodología» (una página por capital, por inicial de marcha, de imagineros y de bandas: pagesFuentes()).
// tools/comprobar-fuentes-fichas.mjs para la publicación si un enlace falta, no lleva a un apartado o el apartado está vacío.
const FUENTES_FICHAS = { capitales: new Map(), marchas: new Map(), imagineros: [], bandas: [] };
const letraMarcha = (slug) => (/[a-z]/.test(slug[0]) ? slug[0] : '0-9');
// Fuente de los recorridos de «En la calle» de cada capital: va en su página de fuentes, no en el plano (Pablo, 9-dic-2026)
const FUENTE_CALLE = new Map();
const fuentesCapDe = (s) => FUENTES_FICHAS.capitales.get(s) || FUENTES_FICHAS.capitales.set(s, { capital: '', hermandades: [] }).get(s);
const enlaceFuentes = (ruta, ancla) => `<p class="oc-fuentes-ficha"><a href="${u(ruta)}#${ancla}">Fuentes de esta ficha${icon('arrow')}</a></p>`;
// Textos tomados de Wikipedia: su licencia pide citar la autoría a la vista, así que bajo la historia queda esta línea (Pablo, 4-nov)
// Regla de Pablo (9-dic-2026): las fuentes no se nombran en las páginas, solo en su apartado. Esta línea se queda porque es
// la atribución que exige la licencia CC BY-SA 4.0 del texto (como la de OpenStreetMap en los planos), y la red de seguridad la exige.
const lineaWiki = (urls) => { const w = (urls || []).find((f) => /wikipedia\.org/.test(f)); return w ? `<p class="oc-wiki">Texto basado en <a href="${esc(w)}" target="_blank" rel="noopener">Wikipedia</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>)</p>` : ''; };

// Fuentes de la historia y de la cifra oficial de hermandades de la capital, con el formato de las fichas
function fuentesCap(c) {
  const li = (url, txt, que) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(txt)}</a><span>${que}</span></li>`;
  const items = (c.intro_fuentes || []).map((url) => li(url, /wikipedia\.org/.test(url) ? 'Wikipedia (CC BY-SA 4.0)' : new URL(url).hostname.replace(/^www\./, ''), 'historia'));
  if (c.cifra && !(c.intro_fuentes || []).includes(c.cifra.fuente[1])) items.push(li(c.cifra.fuente[1], c.cifra.fuente[0], 'cifra de hermandades'));
  return items.length ? `<ul class="oc-fuentes">${items.join('')}</ul>` : '';
}

function pageCapital(c) {
  const hs = hermsOf(c.slug);
  const groups = byDay(conSalidas(hs));
  const bandas = D.bandas.filter((b) => b.acompana.some((a) => a.ciudad === c.slug));
  const imag = D.imagineros.filter((i) => i.ciudades.includes(c.slug));
  // En la portada de la capital, solo los primeros (las bandas que más cofradías de aquí acompañan y los imagineros con más obras
  // aquí) y «Ver las N…» lleva al directorio filtrado por la capital (?ciudad=), que ya tiene la lista entera: así la página no
  // carga 50 enlaces de golpe (Pablo, 12-nov).
  const nAqui = (b) => new Set(b.acompana.filter((a) => a.ciudad === c.slug).map((a) => a.hermandad_slug)).size;
  const bandasTop = [...bandas].sort((x, y) => nAqui(y) - nAqui(x) || x.nombre.localeCompare(y.nombre, 'es'));
  const obrasAqui = (i) => i.obras.filter((o) => o.ciudad === c.slug).length;
  const imagTop = [...imag].sort((x, y) => obrasAqui(y) - obrasAqui(x) || x.nombre.localeCompare(y.nombre, 'es'));
  // Fuentes de los datos clave y de los imprescindibles, sin repetir, con el formato de las fichas
  const fuentesDe = (listas, que) => { const us = [...new Set(listas.flat())]; return us.length ? `<ul class="oc-fuentes">${us.map((f) => `<li><a href="${esc(f)}" target="_blank" rel="noopener">${esc(etiquetaFuente(f, us))}</a><span>${que}</span></li>`).join('')}</ul>` : ''; };
  // Con dos enlaces de la misma web, la etiqueta lleva el título del artículo (Wikipedia) o un número para distinguirlos
  function etiquetaFuente(f, us) {
    const wiki = /wikipedia\.org\/wiki\/(.+)$/.exec(f); const base = (g) => (/wikipedia\.org/.test(g) ? 'Wikipedia' : nombreWeb(g));
    const mismas = us.filter((g) => base(g) === base(f));
    if (wiki) return `Wikipedia${mismas.length > 1 ? ': ' + decodeURIComponent(wiki[1]).replace(/_/g, ' ') : ''} (CC BY-SA 4.0)`;
    return base(f) + (mismas.length > 1 ? ` (${mismas.indexOf(f) + 1})` : '');
  }
  const datos = c.datos.length ? facts(c.datos.map(([k, v]) => [k, esc(v)]), 'is-cols') : '';
  const claves = c.claves.length ? `<ul class="oc-list">${c.claves.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>` : '';
  // sus fuentes, en su página de «Fuentes y metodología»
  fuentesCapDe(c.slug).capital = fuentesCap(c) + (c.datos.length ? fuentesDe(c.datos_fuentes || [], 'datos clave') : '') + (c.claves.length ? fuentesDe(c.claves_fuentes || [], 'imprescindibles') : '');
  const news = newsFor(c.slug, 6);
  // La cabecera es su ciudad en 3D, de noche (capital.mjs, Pablo, 24-dic); la foto de la capital abre su historia, con el crédito debajo
  const carteles = ['m', 'pc'].map((k) => `assets/img/ciudad-${c.slug}-${k}.webp`), huella = (f) => `${u(f)}?v=${huellaImg(path.basename(f))}`;
  const body = `${cabeceraCiudad({ c, grupos: groups, esc, slugify, favorito: favBtn('capital', c.slug, 'Semana Santa de ' + c.nombre), img: (k) => huella(carteles[k === 'm' ? 0 : 1]),
    attrs: `data-ciudad="${escribeCiudad(c, groups)}" data-bin="${u('assets/ciudad3d/' + c.slug + '.bin')}?v=${HUELLA_CIUDADES}" data-hilo="${u('assets/ciudad3d.js')}?v=${HUELLA.ciudad3d}" data-motor="${u('assets/ciudad3d-motor.js')}?v=${HUELLA.ciudad3dmotor}" data-cartel='${JSON.stringify(CARTELES[c.slug])}'` })}
<div class="cv-pie"><div><p class="cv-lema">${esc(c.lema)}</p><p class="cv-meta">${cifraCap(c)} · ${plural(groups.length, 'jornada', 'jornadas')}</p></div><div class="cv-puertas">${fs.existsSync(path.join(DIR, 'data', 'recorridos', c.slug + '.json')) ? `<a class="oc-calle-acceso" href="${u('en-la-calle/' + c.slug + '/')}"><svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12l12-5 12 5 12-5v29l-12 5-12-5-12 5z"/><path d="M18 7v29M30 12v29"/><circle cx="24" cy="22" r="4" fill="currentColor" stroke="none"/></svg><div><strong>En la calle</strong><span>Recorridos sobre el plano y dónde va cada cofradía, hora a hora</span></div></a>` : ''}<a class="oc-calle-acceso" href="${u('calendario/#cal-' + c.slug)}">${icon('cal')}<div><strong>Calendario</strong><span>Las jornadas de ${esc(c.nombre)}, con sus horas</span></div></a></div></div>
<nav class="oc-daynav" aria-label="Jornadas de ${esc(c.nombre)}"><ul>${groups.map(([d]) => `<li><a href="#${slugify(d)}">${esc(d)}</a></li>`).join('')}</ul></nav>
<div class="oc-split">
<div class="oc-split-main">
${groups.map(([d, list]) => `<section class="oc-section oc-day" id="${slugify(d)}"><h2 class="oc-h2">${esc(d)} <small>${plural(list.length, 'hermandad', 'hermandades')}</small></h2><ol class="oc-entries is-ordered">${list.map((h) => entryHerm(h, '', true)).join('')}</ol></section>`).join('')}
</div>
<aside class="oc-split-side">
<section class="oc-section"><h2 class="oc-h2">Historia</h2>${c.imagen ? `<figure class="cv-foto">${imgTag(c.imagen, c.imagen.alt || 'Semana Santa en ' + c.nombre, { sizes: '(max-width: 1000px) 100vw, 380px', widths: ANCHOS_CABECERA })}<figcaption class="oc-caphero-credit">${credit(c.imagen)}</figcaption></figure>` : ''}<div class="oc-prose">${c.intro.map(para).join('')}</div>${lineaWiki(c.intro_fuentes)}</section>
${section('Datos clave', datos)}
${section('Imprescindibles', claves)}
${section('Bandas y música', chipsVerMas(bandasTop.map((b) => [b.nombre, u('banda/' + b.slug + '/')]), u('bandas/?ciudad=' + c.slug + '#todas'), `Ver las ${bandas.length} bandas de ${esc(c.nombre)}`))}
${section('Imagineros con obra en la ciudad', chipsVerMas(imagTop.map((i) => [i.nombre, u('imaginero/' + i.slug + '/')]), u('imagineros/?ciudad=' + c.slug + '#todas'), `Ver los ${imag.length} imagineros con obra en ${esc(c.nombre)}`))}
${fuentesCapDe(c.slug).capital ? enlaceFuentes(`acerca/fuentes/${c.slug}/`, 'capital') : ''}
</aside>
</div>
${news.length ? section('Últimas noticias de ' + esc(c.nombre), `<div class="oc-newsgrid">${news.map((n) => newsItem(n, { ciudad: false })).join('')}</div><p><a class="oc-btn is-quiet" href="${u('noticias/?ciudad=' + c.slug)}">Más noticias de ${esc(c.nombre)}${icon('arrow')}</a></p>`) : ''}`;
  write(`semana-santa/${c.slug}/index.html`, layout({ title: `Semana Santa de ${c.nombre}: hermandades y horarios`, desc: `${c.lema} Sus hermandades por días, con su historia, titulares, imagineros y bandas.`, body, path: `semana-santa/${c.slug}/`, image: ogOf(c.imagen), active: 'capitales/', head: `<link rel="preload" as="image" href="${huella(carteles[0])}" media="(max-width: 759px)" fetchpriority="high"><link rel="preload" as="image" href="${huella(carteles[1])}" media="(min-width: 760px)" fetchpriority="high"><link rel="stylesheet" href="${u('assets/capital.css')}?v=${HUELLA.capitalcss}"><script src="${u('assets/capital.js')}?v=${HUELLA.capital}" defer></script>`, crumbs: [['Portada', u()], ['Capitales', u('capitales/')], [c.nombre, '']] }));
}
// Los templos de cada jornada para la ciudad en 3D: /data/ciudad/<capital>.json. Devuelve su dirección, con la huella de lo que lleva.
// Una salida de vísperas desde otro templo solo se sitúa si el plano trae ese templo; si no, va sin medallón: no se inventa el sitio.
const CARTELES = JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'ciudad-cartel.json'), 'utf8')), CARAS = JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'caras-medallon.json'), 'utf8'));
function escribeCiudad(c, groups) {
  const P = conAfueras(c.slug, JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'planos', c.slug + '.json'), 'utf8'))), R = JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'recorridos', c.slug + '.json'), 'utf8'));
  const xy = (la, lo) => [Math.round((lo - P.origen[1]) * P.kx), Math.round((P.origen[0] - la) * P.ky)], sedes = new Map(sedesCiudad(c, P, R, xy).map((s) => [s.s, s.tp || s.cs])), templos = new Map((P.templos || []).map((t) => [normSede(t.n), [t.x, t.y]]));
  const sitio = (h) => { const q = h.extra && normSede(h.sede) !== normSede(HERM[h.slug].sede) ? templos.get(normSede(h.sede)) : sedes.get(h.slug); return q ? [q[0], q[1]] : null; };
  const J = datosCiudad({ grupos: groups, calles: [...P.calles, ...(P.callesFuera || []), ...P.principales], sitio, slugify, hora: (h) => (/\d{1,2}[:.]\d{2}/.exec(fmtHora(h.hora)) || [''])[0], url: (h) => u('hermandad/' + h.slug + '/'), titulares: (h) => { const s = fotoYTitSalida(h); return s ? s.tit : h.titulares.slice(0, 2).map((t) => t.nombre.split(',')[0]).join(' · '); }, fotos: (h) => fotosCiudad(h, fotoYTitSalida(h), (x, w) => u(localUrl(x, w))) });
  J.dias.forEach((d, i) => d.h.forEach((x, j) => { const h = groups[i][1][j]; if (!h.extra && CARAS[h.slug] && x.f.length > CARAS[h.slug][0]) x.cara = CARAS[h.slug]; (!h.extra && CARAS._estampa[h.slug] || []).forEach((z, k) => { if (x.f[k]) x.f[k].foco = z; }); }));
  J.dias.forEach((d) => { d.h = porHora(d.h); });
  const t = JSON.stringify(J), f = path.join(DIST, 'data', 'ciudad', c.slug + '.json'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t);
  return `${u('data/ciudad/' + c.slug + '.json')}?v=${createHash('sha256').update(t).digest('hex').slice(0, 10)}`;
}

const IGUSER = (r) => String(r).replace(/^@/, '');
// Cuántas bandas cita la guía, novedades de 2027 incluidas (para decidir si la ficha las resume)
const nBandasAcomp = (a) => (a ? [...a.pasos, ...((a.novedades2027 && a.novedades2027.pasos) || [])].reduce((n, p) => n + p.bandas.length, 0) : 0);
// max: en la ficha, unas `max` bandas: solo bandas (sin escuadras ni compañías), primero las de los pasos de los titulares y luego la
// Cruz de Guía, en el orden de la guía; sin las novedades. Todo el acompañamiento va en hermandad/<slug>/musica/.
// Los pasos de un titular admiten una banda más (dos pasos de dos bandas caben); la Cruz de Guía solo si sobra sitio.
// La banda de la propia hermandad (Pablo, 3-nov: «ponla») sale siempre y no gasta sitio: la que los datos marcan como propia, o la
// que lleva el nombre de la hermandad y es de su misma ciudad («Agrupación Musical Fusionadas»). Solo por el nombre no basta:
// «Banda de Música María Santísima de la Esperanza» puede ser de otro pueblo.
const bandaPropia = (b, h) => !!h && ((b.slug && BANDA[b.slug] && BANDA[b.slug].acompana.some((x) => x.hermandad_slug === h.slug && x.propia))
  || (norm(b.localidad) === norm(CAP[h.ciudad].nombre) && (' ' + norm(b.nombre) + ' ').includes(' ' + norm(h.nombre.replace(/^(La|El|Los|Las)\s+/i, '')) + ' ')));
// Devuelve null si el resumen no esconde nada (entonces no hace falta «Ver todas las bandas»).
function resumenAcomp(a, max, h) {
  if (!a || !a.pasos.length || nBandasAcomp(a) <= max) return null; // sin guía del año no hay nada que resumir: salen las novedades enteras
  const cand = a.pasos.map((p, i) => ({ ...p, i, bandas: p.bandas.filter((b) => b.banda !== false) })).filter((p) => p.bandas.length);
  const cruz = (p) => /cruz de gu[ií]a|cortejo|escuadra/i.test(p.paso);
  const propio = (p) => p.bandas.some((b) => bandaPropia(b, h));
  let n = 0, vistas = 0; const elegidos = [];
  for (const p of [...cand].sort((x, y) => propio(y) - propio(x) || cruz(x) - cruz(y) || x.i - y.i)) {
    if (propio(p)) { elegidos.push(p); vistas += p.bandas.length; continue; }
    if (n && n + p.bandas.length > max + (cruz(p) ? 0 : 1)) continue;
    elegidos.push(p); n += p.bandas.length; vistas += p.bandas.length;
  }
  return vistas < nBandasAcomp(a) ? { ...a, pasos: elegidos.sort((x, y) => x.i - y.i), novedades2027: null, resumen: !!(a.novedades2027 && a.novedades2027.pasos.length) } : null;
}
function acompHtml(a, max = Infinity, h = null) {
  if (!a) return '';
  const r = resumenAcomp(a, max, h); const corta = !!r;
  if (corta) a = r;
  const bandaLi = (x) => {
    const nom = x.slug ? '<a href="' + u('banda/' + x.slug + '/') + '">' + esc(x.nombre) + '</a>' : esc(x.nombre);
    const loc = x.banda && x.localidad && x.localidad !== 'Málaga' && !norm(x.nombre || x.texto || '').includes(norm(x.localidad)) ? ' <span class="oc-muted">(' + esc(x.localidad) + ')</span>' : '';
    const nota = [x.novedad ? 'novedad' : '', x.nota].filter(Boolean).join(', ');
    const src = ''; // la fuente del acompañamiento va en «Fuentes de esta ficha», no aquí (regla de Pablo, 9-dic-2026)
    return nom + loc + (nota ? ' <span class="oc-muted">(' + esc(nota) + ')</span>' : '') + src;
  };
  const tabla = (pasos) => '<dl class="oc-acomp">' + pasos.map((p) => '<div><dt>' + esc(p.paso) + '</dt><dd>' + p.bandas.map(bandaLi).join('<br>') + '</dd></div>').join('') + '</dl>';
  const nv = a.novedades2027 && a.novedades2027.pasos.length ? '<h3 class="oc-h3">Novedades para 2027</h3>' + tabla(a.novedades2027.pasos) : '';
  // sin guía del año (Cádiz): el texto de música de la ficha y, debajo, lo anunciado para 2027
  if (!a.pasos.length) return (h && h.musica ? `<div class="oc-prose">${para(h.musica)}</div>` : '') + nv;
  if (corta) return '<h3 class="oc-h3">Acompañamiento en ' + a.anio + '</h3>' + tabla(a.pasos);
  return '<h3 class="oc-h3">Acompañamiento en ' + a.anio + '</h3>' + tabla(a.pasos) + nv;
}
// Estampa: cuando no existe ninguna foto con licencia libre, una lámina diseñada (colgadura de su capital, inicial bordada y
// nombres de sus titulares). No pretende ser una foto: se dice en el pie y se invita a aportar una.
function estampaHtml(h, c) {
  const tit = (h.titulares || []).slice(0, 3).map((t) => `<li>${esc(t.nombre.split(',')[0])}</li>`).join('');
  return `<figure class="oc-estampa" style="--c:${c.color};--c-plate:${fondoLegible(c.color)}"><div class="oc-estampa-lamina"><img src="${u('assets/plates/colgadura-' + c.slug + '.webp')}" alt="" width="265" height="971" loading="lazy" decoding="async">${(() => { const r = nazRespaldo(h, 'e' + h.slug); return `<svg class="oc-estampa-naz" viewBox="38 16 164 532" role="img" aria-label="${esc(r.label)}">${r.defs}${r.fig}</svg>`; })()}</div><figcaption>${tit ? `<ul class="oc-estampa-tit">${tit}</ul>` : ''}<span class="oc-diptico-cred">Todavía no tenemos una foto de sus titulares. <a href="${u('colabora/')}">¿Tienes una? Compártela</a>.</span></figcaption></figure>`;
}
// Díptico: el Cristo y la Virgen de la hermandad, cada uno con su crédito (licencias de Commons por separado).
// Nombre y capital para textos alternativos y créditos: si el nombre ya acaba en «)», la capital va tras una coma
const conCap = (n, cap) => (/\)\s*$/.test(String(n)) ? `${n}, ${cap}` : `${n} (${cap})`);
// Medallón redondo del plano: si el díptico lleva una foto con firma (focoFicha), el círculo no puede enseñarla entera;
// se usa la foto del titular sin firma o, si las dos la llevan, la del Cristo con su foco en la cara (la firma queda fuera)
const imCirculo = (h) => { const im = h.imagen, d = h.diptico; if (!im || im.kind !== "d" || !d || !d.cristo || !d.virgen || !(d.cristo.focoFicha || d.virgen.focoFicha)) return im; return !d.cristo.focoFicha ? d.cristo : !d.virgen.focoFicha ? d.virgen : d.cristo; };
function dipticoHtml(h, c) {
  const d = h.diptico; if (!d) return '';
  const nombre = (x) => esc(String(x.titular || '').split(',')[0]);
  // Foto única con firma o sello del autor (la que trae focoFicha): entera, a su proporción y con el mismo alto tope (vida.css, .is-firma)
  const figura = (x) => (x.focoFicha ? `<figure class="oc-diptico is-juntos is-firma" style="--ar:${(x.w / x.h).toFixed(4)}">` : '<figure class="oc-diptico is-juntos">');
  if (d.juntos) return `${figura(d.juntos)}${imgTag(d.juntos, `${String(d.juntos.titular || h.nombre)}, ${conCap(h.nombre, c.nombre)}`, { sizes: '(max-width: 960px) 100vw, 42vw', widths: [500, 960], eager: true })}<figcaption><span class="oc-diptico-nombres"><b>${nombre(d.juntos) || esc(h.nombre)}</b></span><span class="oc-diptico-cred">${credit(d.juntos)}</span></figcaption></figure>`;
  if (!(d.cristo && d.virgen)) {
    // un solo titular: foto grande con su nombre
    const uno = d.cristo || d.virgen;
    if (uno) return `${figura(uno)}${imgTag(uno, `${String(uno.titular || h.nombre).split(',')[0]}, ${conCap(h.nombre, c.nombre)}`, { sizes: '(max-width: 960px) 100vw, 42vw', widths: [500, 960], eager: true })}<figcaption><span class="oc-diptico-nombres"><b>${nombre(uno) || esc(h.nombre)}</b></span><span class="oc-diptico-cred">${credit(uno)}</span></figcaption></figure>`;
    // solo hay foto de su sede: se dice claramente que es la iglesia, no los titulares
    if (d.sede && (!h.imagen || h.imagen === d.sede)) return `<figure class="oc-diptico is-juntos is-sede">${imgTag(d.sede, `Sede de la hermandad: ${h.sede || ''}`, { sizes: '(max-width: 960px) 100vw, 42vw', widths: [500, 960], eager: true })}<figcaption><span class="oc-diptico-nombres"><b>Sede: ${esc(h.sede || 'templo de la hermandad')}</b></span><span class="oc-diptico-cred">${credit(d.sede)}</span></figcaption></figure>`;
    return '';
  }
  const lado = (x, eager) => `<div class="oc-diptico-img${x.focoFicha ? " con-firma" : ""}">${imgTag(x.focoFicha ? { ...x, foco: x.focoFicha } : x, `${String(x.titular).split(',')[0]}, hermandad de ${conCap(h.nombre, c.nombre)}`, { sizes: '(max-width: 960px) 50vw, 21vw', widths: [500, 960], eager })}</div>`;
  return `<figure class="oc-diptico"><div class="oc-diptico-par${d.cristo.focoFicha ? " firma-c" : ""}${d.virgen.focoFicha ? " firma-v" : ""}">${lado(d.cristo, true)}${lado(d.virgen, false)}</div><figcaption><span class="oc-diptico-nombres"><b>${nombre(d.cristo)}</b><b>${nombre(d.virgen)}</b></span><span class="oc-diptico-cred">${creditPar(d.cristo, d.virgen)}</span></figcaption></figure>`;
}
const DESTACADAS = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'marchas-destacadas.json'), 'utf8')); } catch (e) { return {}; } })();
// slug → fuentes y marchas de la ficha, para el paquete de la app (los guarda pageHerm, los lee paqueteApp)
const FICHA_APP = new Map();
function pageHerm(h) {
  const c = CAP[h.ciudad];
  const im = h.imagen;
  const bandas = (h.bandas_slugs || []).filter((s) => BANDA[s]).map((s) => [BANDA[s].nombre, u('banda/' + s + '/')]);
  // El acompañamiento de Almería de 2026 (tools/sources/almeria-musica-2026.json) no tiene fuente registrada: no se enseña hasta tenerla (3-nov-2026)
  const musicaOf = '';
  const RANGO = { contrastada: 0, dedicada: 1, 'sin-verificar': 2 };
  const isWiki = /wikipedia\.org/.test(h.fuente_url || '');
  let host = ''; try { host = h.fuente_url ? new URL(h.fuente_url).hostname.replace(/^www\./, '') : ''; } catch (e) { host = ''; }
  // además de la ficha, la fuente de cada campo rellenado o corregido aparte (complementos.json, fichas-correcciones.json)
  const ETQ = { fundacion: 'fundación', sede: 'sede', nombre_oficial: 'nombre oficial', web: 'web oficial', historia: 'historia', paso: 'pasos', titulares: 'titulares', dia: 'día', hora: 'hora de salida' };
  // La fuente de la hora de salida y la de la carrera oficial (Pablo, 1-dic: «A»): solo la registrada para ese dato (hora_fuente,
  // carrera_fuente), y nunca otra. Si su dirección ya sale en otra línea, el rótulo se añade a esa línea y no se repite el enlace;
  // si no, va en una línea suya, después de las demás, con su enlace. Si es un texto (el itinerario impreso de la Agrupación de
  // Córdoba, los programas de Canal Sur Radio), va por su nombre y sin enlace. Sin fuente registrada, no se pone nada.
  // En Granada y en Cádiz la fuente es la dirección de un PDF con la página detrás («https://….pdf (pág. 10: Guía oficial…)»):
  // se enlaza la dirección y la página va en el rótulo, «hora de salida (pág. 10)».
  const fuenteDato = (f) => { const m = /^(https?:\/\/\S+)\s+\((.+)\)$/.exec(f || ''); if (!m) return { f: f || '', pag: '' }; const p = /^pág\.\s*\d+/.exec(m[2]); return { f: m[1], pag: p ? p[0] : '' }; };
  const horaF = h.hora ? fuenteDato(h.hora_fuente) : { f: '', pag: '' }, carreraF = h.hora_carrera ? fuenteDato(h.carrera_fuente) : { f: '', pag: '' };
  const deDato = new Map();
  const ponDato = ({ f, pag }, etq) => { if (f) (deDato.get(f) || deDato.set(f, []).get(f)).push(etq + (pag ? ` (${pag})` : '')); };
  ponDato(horaF, 'hora de salida');
  ponDato(carreraF, 'carrera oficial');
  // una guía de bandas sin dirección (los programas de Canal Sur Radio, que ya no están en su web) va por su nombre, como la hora
  if (h.acompanamiento && h.acompanamiento.pasos.length && !h.acompanamiento.fuente && h.acompanamiento.medio) ponDato({ f: h.acompanamiento.medio, pag: '' }, 'acompañamiento musical ' + h.acompanamiento.anio);
  const datoPuesto = new Set();
  const datoEn = (url) => { if (!url || !deDato.has(url) || datoPuesto.has(url)) return []; datoPuesto.add(url); return deDato.get(url); };
  const datoFicha = h.fuente_url ? datoEn(h.fuente_url) : [];
  const porUrl = new Map(); for (const [c, url] of Object.entries(h.relleno_fuentes || {})) if (url && url !== h.fuente_url) (porUrl.get(url) || porUrl.set(url, []).get(url)).push(ETQ[c] || c);
  for (const t of h.titulares || []) if (t.nombre_fuente && t.nombre_fuente !== h.fuente_url) (porUrl.get(t.nombre_fuente) || porUrl.set(t.nombre_fuente, []).get(t.nombre_fuente)).push('titulares');
  // «Pasos y cortejo» (tools/sources/pasos-cortejo.json): cada fuente con su etiqueta; si es la misma ficha oficial, se dice en su línea
  const pasosDeFicha = (h.paso_fuentes || []).includes(h.fuente_url);
  for (const f of h.paso_fuentes || []) if (f !== h.fuente_url) (porUrl.get(f) || porUrl.set(f, []).get(f)).push('pasos y cortejo');
  // las otras salidas y las bandas ya no enlazan su fuente en la ficha: van aquí (regla de Pablo, 9-dic-2026)
  for (const x of h.salidas || []) if (x.fuente && x.fuente !== h.fuente_url) { const l = porUrl.get(x.fuente) || porUrl.set(x.fuente, []).get(x.fuente); if (!l.includes('otras salidas')) l.push('otras salidas'); }
  for (const p of [...((h.acompanamiento || {}).pasos || []), ...(((h.acompanamiento || {}).novedades2027 || {}).pasos || [])]) for (const b of p.bandas || []) if (b.fuente && b.fuente !== h.fuente_url && b.fuente !== (h.acompanamiento || {}).fuente) { const l = porUrl.get(b.fuente) || porUrl.set(b.fuente, []).get(b.fuente); if (!l.includes('bandas')) l.push('bandas'); }
  // Un mismo rótulo en las tres listas; un PDF (programa oficial, reglas…) se distingue de la web de su entidad (auditoría de Fichas, 10-nov)
  const rotuloFuente = (url) => (/wikipedia\.org/.test(url) ? 'Wikipedia (CC BY-SA 4.0)' : nombreWeb(url) + (/\.pdf($|[?#])/i.test(url) ? ' (documento PDF)' : ''));
  // si la fuente del hábito ya sale en otra línea (p. ej. el programa oficial de Córdoba, que da los pasos), se dice en esa línea
  const habUrl = HABITOS[h.slug] && HABITOS[h.slug].texto && HABITOS[h.slug].fuente_url;
  const habUnido = !!(habUrl && porUrl.has(habUrl));
  if (habUnido) porUrl.get(habUrl).push('hábito de nazareno' + (HABITOS[h.slug].fuente_nombre ? ' · ' + HABITOS[h.slug].fuente_nombre : ''));
  // lo mismo con la historia: si su fuente ya sale en otra línea (pasos, fundación…), se dice allí y no se repite el enlace
  for (const f of h.historia ? h.historia_fuentes || [] : []) if (f !== h.fuente_url && porUrl.has(f)) porUrl.get(f).push('historia');
  const acompUnido = !!(h.acompanamiento && h.acompanamiento.fuente && porUrl.has(h.acompanamiento.fuente));
  if (acompUnido) porUrl.get(h.acompanamiento.fuente).push('acompañamiento musical ' + h.acompanamiento.anio);
  for (const [url, cs] of porUrl) cs.push(...datoEn(url));
  const otras = [...porUrl].map(([url, cs]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(rotuloFuente(url))}</a><span>${esc([...new Set(cs)].join(', '))}</span></li>`).join('');
  // las fuentes de la historia y del hábito también van al apartado de la hermandad en «Fuentes y metodología»
  const histDeFicha = !!(h.historia && h.fuente_url && (h.historia_fuentes || []).includes(h.fuente_url)); // la misma web: una sola línea
  // el hábito con la misma fuente que la ficha oficial o que la historia va en esa línea, sin repetir el enlace (auditoría de Fichas, 10-nov)
  const habTxt = habUrl ? 'hábito de nazareno' + (HABITOS[h.slug].fuente_nombre ? ' · ' + HABITOS[h.slug].fuente_nombre : '') : '';
  const habEnFicha = !!(habUrl && !habUnido && habUrl === h.fuente_url);
  const histUrls = [...new Set((h.historia ? h.historia_fuentes || [] : []).filter((f) => (!histDeFicha || f !== h.fuente_url) && !porUrl.has(f)))];
  const habEnHist = !!(habUrl && !habUnido && !habEnFicha && histUrls.includes(habUrl));
  const datoHist = new Map(histUrls.map((f) => [f, datoEn(f)]));
  const masDato = (cs) => (cs.length ? ', ' + esc(cs.join(', ')) : '');
  const deHistoria = histUrls.map((f) => `<li><a href="${esc(f)}" target="_blank" rel="noopener">${esc(rotuloFuente(f))}</a><span>historia${habEnHist && f === habUrl ? ', ' + esc(habTxt) : ''}${masDato(datoHist.get(f))}</span></li>`).join('');
  const conHabito = !!(habUrl && !habUnido && !habEnFicha && !habEnHist);
  const datoHab = conHabito ? datoEn(habUrl) : [];
  const deHabito = conHabito ? `<li><a href="${esc(HABITOS[h.slug].fuente_url)}" target="_blank" rel="noopener">${esc(rotuloFuente(HABITOS[h.slug].fuente_url))}</a><span>hábito de nazareno${HABITOS[h.slug].fuente_nombre ? ' · ' + esc(HABITOS[h.slug].fuente_nombre) : ''}${masDato(datoHab)}</span></li>` : '';
  const conAcomp = !!(h.acompanamiento && h.acompanamiento.fuente && !acompUnido);
  const datoAcomp = conAcomp ? datoEn(h.acompanamiento.fuente) : [];
  const deAcomp = conAcomp ? `<li><a href="${esc(h.acompanamiento.fuente)}" target="_blank" rel="noopener">${esc(h.acompanamiento.medio || nombreWeb(h.acompanamiento.fuente))}</a><span>acompañamiento musical ${esc(h.acompanamiento.anio)}${masDato(datoAcomp)}</span></li>` : '';
  // la hora y la carrera cuya fuente no sale en ninguna otra línea: primero las que tienen enlace, después las que solo tienen nombre
  const datoSolos = [...deDato].filter(([f]) => !datoPuesto.has(f));
  const datoConEnlace = datoSolos.filter(([f]) => /^https?:\/\//.test(f)), datoSinEnlace = datoSolos.filter(([f]) => !/^https?:\/\//.test(f));
  const deDatos = datoConEnlace.map(([f, cs]) => `<li><a href="${esc(f)}" target="_blank" rel="noopener">${esc(rotuloFuente(f))}</a><span>${esc(cs.join(', '))}</span></li>`).join('')
    + datoSinEnlace.map(([f, cs]) => `<li><cite>${esc(f)}</cite><span>${esc(cs.join(', '))}</span></li>`).join('');
  const fuente = h.fuente_url || otras || deHistoria || deDatos ? `<ul class="oc-fuentes">${h.fuente_url ? `<li><a href="${esc(h.fuente_url)}" target="_blank" rel="noopener">${isWiki ? 'Wikipedia (CC BY-SA 4.0)' : esc(host)}</a><span>${isWiki ? 'datos de la hermandad' : /agrupacion|consejo|hermandades|federacion|cofradias/.test(host) ? 'ficha oficial de la hermandad' : 'datos de la hermandad'}${histDeFicha ? ' e historia' : ''}${pasosDeFicha ? '; pasos y cortejo' : ''}${habEnFicha ? '; ' + esc(habTxt) : ''}${datoFicha.length ? '; ' + esc(datoFicha.join(', ')) : ''}</span></li>` : ''}${otras}${deHistoria}${deHabito}${deAcomp}${deDatos}</ul>` : '';
  if (fuente) fuentesCapDe(h.ciudad).hermandades.push({ slug: h.slug, nombre: h.nombre, dia: h.dia, orden: h.orden, html: fuente });
  const vecinos = D.hermandades.filter((x) => x.ciudad === h.ciudad && x.dia === h.dia).sort((a, b) => a.orden - b.orden);
  const idx = vecinos.findIndex((x) => x.slug === h.slug);
  const prev = vecinos[idx - 1]; const next = vecinos[idx + 1];
  // el dominio solo si cabe en una línea de su tarjeta: partido a mitad de palabra no se lee
  const webLimpia = h.web ? h.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : '';
  const webRed = (webLimpia.match(/^(instagram|facebook|twitter|x)\.com\//) || [])[1];
  const webTxt = webRed ? { instagram: 'Instagram', facebook: 'Facebook', twitter: 'X', x: 'X' }[webRed] : webLimpia.length > 17 ? 'Ir a su web' : webLimpia;
  const news = newsFor(c.slug, 3);
  // ---- Ficha con el lenguaje de Noticias (oc-diseno, 27-oct): repostero de terciopelo con la imagen protagonista,
  // datos en tarjetas, titulares y marchas como fichas. Estilos .fx-* en assets/vida.css.
  const sec = (titulo, inner, cls = '') => (inner && inner.trim() ? `<section class="oc-section fx-sec${cls ? ' ' + cls : ''}"><h2 class="nx-h">${titulo}</h2>${inner}</section>` : '');
  const media = dipticoHtml(h, c) || (im ? `<figure class="oc-figure${im.escudo ? ' is-escudo' : ''}">${imgTag(im, im.escudo ? 'Escudo de la hermandad ' + h.nombre : h.nombre + ', Semana Santa de ' + c.nombre, { sizes: '(max-width: 960px) 100vw, 44vw', widths: [500, 960], eager: true })}<figcaption>${credit(im)}</figcaption></figure>` : '');
  const orden = vecinos.length > 1 ? `${idx + 1}.ª de ${vecinos.length}` : '';
  // el orden es el de carrera oficial, que no siempre es el de salida: la Macarena sale antes que el Silencio y pasa después
  const deOrden = h.hora_carrera ? ' en carrera oficial' : ' del día';
  const diaHref = u('semana-santa/' + c.slug + '/#' + slugify(h.dia));
  const dato = (cls, etq, inner) => (inner ? `<div class="fx-dato ${cls}"><dt>${etq}</dt><dd>${inner}</dd></div>` : '');
  const datos = [
    dato('is-salida', 'Salida', h.hora ? `<b class="fx-grande">${esc(fmtHora(h.hora))}</b><span><a href="${diaHref}">${esc(h.dia)}</a>${orden ? ' · ' + orden + deOrden : ''} · horario de 2026</span>` : `<b class="fx-medio"><a href="${diaHref}">${esc(h.dia)}</a></b>${orden ? `<span>${orden + deOrden}</span>` : ''}`),
    dato('is-sede', 'Sede', h.sede ? `<b class="fx-medio">${esc(h.sede)}</b><a class="oc-maplink" href="${mapLink(h.sede + ', ' + c.nombre)}" target="_blank" rel="noopener">${icon('pin')}Cómo llegar</a>` : ''),
    dato('is-fundacion' + (h.web ? '' : ' is-sola'), 'Fundación', h.fundacion ? (String(h.fundacion).length <= 12 ? `<b class="fx-grande">${esc(h.fundacion)}</b>` : `<b class="fx-medio">${esc(h.fundacion)}</b>`) : ''),
    dato('is-web' + (h.fundacion ? '' : ' is-sola'), /^https?:\/\/(www\.)?(instagram|facebook|twitter|x)\.com\//.test(h.web || '') ? 'Perfil oficial' : 'Web oficial', h.web ? `<a class="oc-break fx-web" href="${esc(h.web)}" target="_blank" rel="noopener">${esc(webTxt)}${icon('out')}</a>` : ''),
    dato('is-otras', 'Otras salidas', (h.salidas || []).map((x) => `${esc(x.dia)}${x.hora ? ', ' + esc(x.hora) + ' h' : ''}: ${esc(x.titulares)}${x.nota ? ` <span class="oc-muted">${esc(x.nota)}</span>` : ''}`).join('<br>')),
  ].join('');
  const iniTit = (t) => inicialesM(String(t).split(',')[0].replace(/^((Nuestr[oa]|Santísim[oa]|Sagrad[oa]|Mar[ií]a|Padre|Señora?|Madre|Divin[oa])\s+)+/i, '').replace(/^(de|del|la|las|los|el)\s+/i, ''));
  // Foto de cada titular (la suya, no la de los dos juntos). Si lleva firma no se recorta: se queda el sello con las iniciales
  const igualTit = (a, b) => { const n = (x) => slugify(String(x || '').split(',')[0]); return !!n(a) && n(a) === n(b); };
  const fotoTit = (t) => { const d = h.diptico || {}; const x = [d.cristo, d.virgen].find((y) => y && !y.focoFicha && igualTit(y.titular, t.nombre)); const enc = x && (ENCUADRES[x === d.cristo ? 'cristo' : 'virgen'] || {})[h.slug]; return x ? imgTag(enc ? { ...x, foco: enc } : x, '', { sizes: '92px', widths: [160, 330] }) : ''; };
  const titCards = h.titulares.length ? `<ul class="fx-titulares">${h.titulares.map((t) => {
    const sl = imagSlug(t.imaginero);
    const autor = t.autor ? (sl && IMAG[sl] ? `<a href="${u('imaginero/' + sl + '/')}">${esc(t.autor)}</a>` : esc(t.autor)) : '<span class="oc-muted">Autor sin documentar</span>';
    const foto = fotoTit(t);
    return `<li${foto ? ' class="con-foto"' : ''}>${foto ? `<span class="fx-tit-foto">${foto}</span>` : `<span class="vx-sello" aria-hidden="true"><span>${esc(iniTit(t.nombre))}</span></span>`}<div><h3>${esc(t.nombre)}</h3><p>${autor}</p></div></li>`;
  }).join('')}</ul>` : '';
  // Ficha ligera (Pablo, 3-nov: «ver unas cuantas y si quiero ver más me lleve a ese sitio»): aquí, 5 marchas y unas 3 bandas;
  // todas, en hermandad/<slug>/musica/, que solo existe cuando algo no cabe. Primero las marchas que toca su propia banda,
  // Orden (4-nov, Pablo: la Aurora no enseñaba la marcha de su vídeo): primero las destacadas a mano (data/marchas-destacadas.json),
  // luego las dedicadas a un titular concreto, las que toca su propia banda y las que tienen grabación; a igualdad, el orden de siempre.
  const MAX_M = 5, MAX_B = 3;
  const destacar = (DESTACADAS.hermandades || {})[h.slug] || [];
  for (const s of destacar) if (!(h.marchas || []).some((m) => m.slug === s)) console.warn(`marchas-destacadas: ${s} no está dedicada a ${h.slug}`);
  const marchaLi = (m) => {
    const g = MARCHA_POR.get(m.slug);
    const meta = [m.autor ? `<span class="vx-autor">${esc(m.autor)}</span>` : '', m.anio ? `<span>${esc(m.anio)}</span>` : '', m.tipo ? `<span class="nx-tema">${esc(m.tipo)}</span>` : ''].join('');
    const pie = (m.est === 'sin-verificar' ? '<span class="oc-muted">Sin verificar</span>' : '') + (g && g.video ? '<span class="vx-play">Grabación</span>' : '');
    return `<li class="oc-entry vx-m"><span class="vx-sello" aria-hidden="true"><span>${esc(inicialesM(m.autor || m.titulo))}</span></span><div class="vx-body"><h3 class="vx-tit"><a href="${u('marcha/' + m.slug + '/')}"${tLargo(m.titulo)}>${esc(m.titulo)}</a></h3>${meta ? `<p class="vx-meta">${meta}</p>` : ''}${pie ? `<p class="vx-pie">${pie}</p>` : ''}</div></li>`;
  };
  const ordenM = [...(h.marchas || [])].sort((x, y) => RANGO[x.est] - RANGO[y.est] || x.titulo.localeCompare(y.titulo, 'es'));
  const propias = new Set([...(h.bandas_slugs || []), ...((h.acompanamiento && h.acompanamiento.pasos) || []).flatMap((p) => p.bandas.map((b) => b.slug))].filter(Boolean));
  const peso = (m) => { const g = MARCHA_POR.get(m.slug); return (destacar.includes(m.slug) ? 8 : 0) + (g ? (g.titularDed ? 4 : 0) + ((g.repertorio || []).some((r) => r && propias.has(r.banda)) ? 2 : 0) + (g.video ? 1 : 0) : 0); };
  const cortaM = ordenM.length > MAX_M;
  const relevantes = ordenM.map((m, i) => [m, i]).sort(([a, i], [b, j]) => (a.est === 'sin-verificar') - (b.est === 'sin-verificar') || peso(b) - peso(a) || i - j).map(([m]) => m);
  const destacadas = relevantes.slice(0, MAX_M);
  const criterios = [[8, 'las más ligadas a la hermandad'], [4, 'las dedicadas a sus titulares'], [2, 'las que toca su propia banda'], [1, 'las que tienen grabación']].filter(([b]) => destacadas.some((m) => peso(m) & b)).map(([, t]) => t);
  const porQue = criterios.length ? ': primero ' + (criterios.length > 1 ? criterios.slice(0, -1).join(', ') + ' y ' + criterios[criterios.length - 1] : criterios[0]) : '';
  const listaM = (ms) => `<ul class="oc-entries vx-grid fx-marchas">${ms.map(marchaLi).join('')}</ul>`;
  const marchasFx = ordenM.length ? listaM(destacadas) : '';
  const musicaUrl = u('hermandad/' + h.slug + '/musica/');
  // Paquete de la app (/app/v1/, paqueteApp): la lista «Fuentes» y las 5 marchas de esta misma ficha, con los mismos datos y en el
  // mismo orden que el HTML de arriba, pero sin HTML. Los «campos» de cada fuente son los trozos del texto que la web pone junto al enlace.
  const wikiDe = (urls) => (urls || []).find((f) => /wikipedia\.org/.test(f)) || '';
  const fuentesApp = !fuente ? [] : [
    ...(h.fuente_url ? [{ url: h.fuente_url, rotulo: isWiki ? 'Wikipedia (CC BY-SA 4.0)' : host, campos: [isWiki ? 'datos de la hermandad' : /agrupacion|consejo|hermandades|federacion|cofradias/.test(host) ? 'ficha oficial de la hermandad' : 'datos de la hermandad', ...(histDeFicha ? ['historia'] : []), ...(pasosDeFicha ? ['pasos y cortejo'] : []), ...(habEnFicha ? [habTxt] : []), ...datoFicha] }] : []),
    ...[...porUrl].map(([url, cs]) => ({ url, rotulo: rotuloFuente(url), campos: [...new Set(cs)] })),
    ...histUrls.map((f) => ({ url: f, rotulo: rotuloFuente(f), campos: ['historia', ...(habEnHist && f === habUrl ? [habTxt] : []), ...datoHist.get(f)] })),
    ...(deHabito ? [{ url: habUrl, rotulo: rotuloFuente(habUrl), campos: [habTxt, ...datoHab] }] : []),
    ...(deAcomp ? [{ url: h.acompanamiento.fuente, rotulo: h.acompanamiento.medio || nombreWeb(h.acompanamiento.fuente), campos: ['acompañamiento musical ' + h.acompanamiento.anio, ...datoAcomp] }] : []),
    ...datoConEnlace.map(([f, cs]) => ({ url: f, rotulo: rotuloFuente(f), campos: cs })),
  ];
  // Las líneas sin enlace (la hora con su fuente en un texto): van aparte, en «fuentesTexto», con { rotulo, campos } y sin «url»,
  // para que «fuentes» siga siendo { url, rotulo, campos } como en /v1/. En la web van al final de la lista, después de las de
  // «fuentes»: las dos listas seguidas son la lista de la web, en su orden.
  const fuentesTextoApp = !fuente ? [] : datoSinEnlace.map(([f, cs]) => ({ rotulo: f, campos: cs }));
  // La fuente de la hora de salida y la de la carrera oficial (horaFuente y carrera.fuente del paquete): solo cuando la lista
  // «Fuentes» de esta ficha la enseña como tal (una línea con esa dirección que diga «hora» o «carrera») y es la registrada para ese
  // dato (hora_fuente, carrera_fuente). Si la web no enseña la fuente de una hora, no va (coordinación, 1-dic). Desde el 1-dic la
  // lista enseña siempre las dos (Pablo: «A»). Si la fuente es un texto, va en horaFuenteTexto (o carrera.fuenteTexto), no en
  // horaFuente: una app de /v1/ espera ahí una dirección.
  const enLaLista = (url, re) => (url && fuentesApp.some((f) => f.url === url && f.campos.some((c) => re.test(c))) ? url : '');
  const enLosTextos = (t, re) => (t && fuentesTextoApp.some((f) => f.rotulo === t && f.campos.some((c) => re.test(c))) ? t : '');
  FICHA_APP.set(h.slug, {
    fuentes: fuentesApp,
    fuentesTexto: fuentesTextoApp,
    horaFuente: enLaLista(horaF.f, /^hora\b/),
    horaFuenteTexto: enLosTextos(horaF.f, /^hora\b/),
    carreraFuente: enLaLista(carreraF.f, /carrera/),
    carreraFuenteTexto: enLosTextos(carreraF.f, /carrera/),
    // la línea «Texto basado en Wikipedia (CC BY-SA 4.0)» de la historia y de los pasos (lineaWiki): el enlace que pone la web
    historiaWiki: h.historia ? wikiDe([...(h.historia_fuentes || []), ...Object.entries(h.relleno_fuentes || {}).filter(([k]) => k === 'historia').map(([, v]) => v)]) : '',
    pasosWiki: (h.pasos || []).length ? wikiDe(h.paso_fuentes) : h.paso ? wikiDe(Object.entries(h.relleno_fuentes || {}).filter(([k]) => k === 'paso').map(([, v]) => v)) : '',
    marchas: destacadas.map((m) => { const g = MARCHA_POR.get(m.slug); return { s: m.slug, t: m.titulo, a: m.autor || '', y: m.anio || '', f: m.tipo || '', e: m.est || '', ...(g && g.video ? { g: 1 } : {}) }; }),
    nMarchas: ordenM.length,
    // Por qué estas marchas y en este orden, cuando la ficha enseña solo unas de todas: la frase que la web dejó de enseñar y que la
    // app sigue usando (9-dic-2026). Campo nuevo y opcional: /app/v1/ no cambia de forma
    marchasPorQue: cortaM ? `Aquí, ${MAX_M} de ${ordenM.length}${porQue}.` : undefined,
  });
  const habito = (() => { const hb = HABITOS[h.slug]; if (!hb || !hb.texto) return ''; const col = coloresHabito(h.slug); return sec('Hábito de nazareno', `<div class="oc-prose">${para(hb.texto)}</div>${col ? `<div class="oc-habito-cols">${col}</div>` : ''}`); })();
  const nM = ordenM.length; const nTipo = (e) => ordenM.filter((m) => m.est === e).length; const nc = nTipo('contrastada'), nd = nTipo('dedicada'), ns = nTipo('sin-verificar');
  const titM = ns === nM ? 'Marchas asociadas' : 'Marchas dedicadas';
  const verTodas = (href, txt) => `<p class="fx-vermas"><a class="oc-btn is-quiet" href="${href}">${txt}${icon('arrow')}</a></p>`;
  const marchasSec = marchasFx ? sec(titM, marchasFx + (cortaM ? verTodas(musicaUrl + '#marchas', `Ver las ${nM} marchas`) : ''), 'fx-sec-marchas') : '';
  // Bandas: la guía del año por pasos (resumida a unas 3), la música oficial o el texto de la ficha, y las fichas de banda enlazadas
  const cortaB = h.acompanamiento ? !!resumenAcomp(h.acompanamiento, MAX_B, h) : bandas.length > MAX_B;
  const musicaHtml = (max) => (h.acompanamiento ? acompHtml(h.acompanamiento, max, h) : (musicaOf || (h.musica ? `<div class="oc-prose">${para(h.musica)}</div>` : ''))) + (!h.acompanamiento && bandas.length ? '<h3 class="oc-h3">Bandas en Ocho Capitales</h3>' + chips(bandas.slice(0, max)) : '');
  const musicaFicha = musicaHtml(MAX_B) + (cortaB ? verTodas(musicaUrl + '#bandas', 'Ver todas las bandas') : '');
  const enlaces = (() => { const q = encodeURIComponent(h.nombre + ' ' + c.nombre + ' Semana Santa'); const e = [['Ver en YouTube', 'https://www.youtube.com/results?search_query=' + q], ['Marchas en Spotify', 'https://open.spotify.com/search/' + encodeURIComponent(h.nombre + ' marchas procesionales')], ...(h.web ? [[/^https?:\/\/(www\.)?(instagram|facebook|twitter|x)\.com\//.test(h.web) ? 'Perfil oficial' : 'Web oficial', h.web]] : [['Buscar su web oficial', 'https://www.google.com/search?q=' + q + '+web+oficial']])]; return sec('Escúchala y síguela', `<ul class="oc-linklist fx-enlaces">${e.map(([l, hr]) => `<li><a class="oc-btn is-quiet" href="${esc(hr)}" target="_blank" rel="noopener nofollow">${esc(l)}${icon('out')}</a></li>`).join('')}</ul>`); })();
  const body = `<article class="oc-ficha fx" style="--c:${c.color}">
<header class="fx-hero es-inmersiva${media ? ' has-media' : ' is-estampa'}">
  <div class="fx-hero-txt">
    <p class="fx-kicker"><a href="${u('semana-santa/' + c.slug + '/')}">${esc(c.nombre)}</a></p>
    <h1 class="fx-title${h.nombre.length > 34 ? ' is-long' : ''}">${esc(h.nombre)}</h1>
    ${h.nombre_oficial ? `<p class="fx-oficial">${esc(h.nombre_oficial)}</p>` : ''}
    <div class="oc-actions fx-acc">${favBtn('hermandad', h.slug, h.nombre + ' (' + c.nombre + ')')}${shareBtn()}</div>
  </div>
  <div class="fx-media">${media || estampaHtml(h, c)}</div>
</header>
${datos ? `<dl class="fx-datos" aria-label="Datos de la hermandad">${datos}</dl>` : ''}
${h.historia ? sec('Historia', `<div class="oc-prose fx-prosa${h.historia.length > 700 ? ' is-larga' : ''}">${h.historia.split(/\n\n+/).map(para).join('')}</div>${lineaWiki([...(h.historia_fuentes || []), ...Object.entries(h.relleno_fuentes || {}).filter(([k]) => k === 'historia').map(([, v]) => v)])}`) : ''}
${sec('Titulares e imagineros', titCards)}
${sec('Pasos y cortejo', (h.pasos || []).length ? `<div class="oc-prose fx-pasos"><ul>${h.pasos.map((p) => `<li><b>${esc(p.nombre)}.</b> ${esc(p.texto)}</li>`).join('')}</ul>${h.cortejo ? `<p><b>Cortejo.</b> ${esc(h.cortejo)}</p>` : ''}</div>${lineaWiki(h.paso_fuentes)}` : h.paso ? `<div class="oc-prose">${para(h.paso)}</div>${lineaWiki(Object.entries(h.relleno_fuentes || {}).filter(([k]) => k === 'paso').map(([, v]) => v))}` : '')}
${sec('Música', musicaFicha, 'fx-musica')}
${habito}
${marchasSec}
${enlaces}
${fuente ? enlaceFuentes(`acerca/fuentes/${h.ciudad}/`, h.slug) : ''}
</article>
${prev || next ? `<nav class="oc-prevnext fx-prevnext" aria-label="Hermandades del mismo día" style="--c:${c.color}">${prev ? `<a class="is-prev" href="${u('hermandad/' + prev.slug + '/')}"><span>Anterior ${esc(elDia(h.dia))}</span><strong>${esc(prev.nombre)}</strong></a>` : '<span></span>'}${next ? `<a class="is-next" href="${u('hermandad/' + next.slug + '/')}"><span>Siguiente ${esc(elDia(h.dia))}</span><strong>${esc(next.nombre)}</strong></a>` : ''}</nav>` : ''}
${news.length ? section('Noticias de ' + esc(c.nombre), `<div class="oc-newsgrid">${news.map((n) => newsItem(n, { ciudad: false })).join('')}</div>`) : ''}`;
  write(`hermandad/${h.slug}/index.html`, layout({
    title: `${h.nombre} (${c.nombre})`, desc: `${h.nombre}, hermandad de la Semana Santa de ${c.nombre} que procesiona ${elDia(h.dia)}${h.sede ? ' desde ' + laSede(h.sede) : ''}. ${h.historia || ''}`, body, path: `hermandad/${h.slug}/`, image: ogOf(im) || ogNaz(h), active: 'hermandades/', head: GRANO + INMERSIVA() +(h.diptico && h.diptico.juntos ? heroPreload(h.diptico.juntos, '(max-width: 960px) 100vw, 42vw', [500, 960]) : h.diptico && h.diptico.cristo && h.diptico.virgen ? heroPreload(h.diptico.cristo, '(max-width: 960px) 50vw, 21vw', [500, 960]) : heroPreload(im, '(max-width: 860px) 100vw, 40vw', [500, 960])),
    crumbs: [['Portada', u()], [c.nombre, u('semana-santa/' + c.slug + '/')], [h.dia, u('semana-santa/' + c.slug + '/#' + slugify(h.dia))], [h.nombre, '']],
    jsonld: { '@context': 'https://schema.org', '@type': 'Organization', name: h.nombre_oficial || h.nombre, alternateName: h.nombre, foundingDate: (String(h.fundacion).match(/\d{4}/) || [])[0], address: h.sede ? { '@type': 'PostalAddress', streetAddress: h.sede, addressLocality: c.nombre, addressRegion: 'Andalucía', addressCountry: 'ES' } : undefined, url: h.web || undefined, image: im ? ogOf(im) : undefined, description: h.historia || undefined },
  }));
  // Toda la música de la hermandad, solo si en la ficha no cabe: sin JavaScript, enlazada desde «Ver todas»
  if (cortaM || cortaB) {
    const secId = (id, titulo, inner, cls = '') => (inner && inner.trim() ? `<section class="oc-section fx-sec${cls ? ' ' + cls : ''}" id="${id}" aria-labelledby="${id}-t"><h2 class="nx-h" id="${id}-t">${titulo}</h2>${inner}</section>` : '');
    const fichaUrl = u('hermandad/' + h.slug + '/');
    const mus = `<header class="oc-caphero is-compact fx-musica-head" style="--c:${c.color};--c-plate:${fondoLegible(c.color)}">
  <img class="oc-caphero-colg" src="${u('assets/plates/colgadura-' + c.slug + '.webp')}" alt="" width="265" height="971">
  <div class="oc-caphero-text">
    <p class="fx-kicker"><a href="${fichaUrl}">${esc(h.nombre)}</a> · ${esc(c.nombre)}</p>
    <h1 class="oc-caphero-title">Bandas y marchas</h1>
    <p class="oc-caphero-lema">${[cortaB || h.acompanamiento || bandas.length ? 'La música que la acompaña' : '', nM ? plural(nM, 'marcha', 'marchas') + ' ' + (ns === nM ? 'asociadas' : 'dedicadas') : ''].filter(Boolean).join(' y ')}</p>
    <div class="oc-actions"><a class="oc-btn is-quiet fx-volver" href="${fichaUrl}">${icon('arrow')}Volver a la ficha</a></div>
  </div>
</header>
<article class="oc-ficha fx fx-musica-pag" style="--c:${c.color}">
${secId('bandas', 'Bandas', musicaHtml(Infinity), 'fx-musica')}
${secId('marchas', titM, nM ? listaM(relevantes) : '', 'fx-sec-marchas')}
</article>`;
    write(`hermandad/${h.slug}/musica/index.html`, layout({
      title: `Bandas y marchas de ${h.nombre} (${c.nombre})`, desc: `Bandas que acompañan a ${h.nombre} (${c.nombre}, ${h.dia})${nM ? ' y ' + plural(nM, 'marcha', 'marchas') + ' ' + (ns === nM ? 'asociadas' : 'dedicadas') + ' a la hermandad' : ''}.`, body: mus, path: `hermandad/${h.slug}/musica/`, image: ogOf(im) || ogNaz(h), active: 'hermandades/',
      crumbs: [['Portada', u()], [c.nombre, u('semana-santa/' + c.slug + '/')], [h.nombre, fichaUrl], ['Bandas y marchas', '']],
    }));
  } else {
    // Sin página de música (todo cabe en la ficha): su dirección no da 404 si estuvo publicada (una hermandad que baja de 6 marchas,
    // como los Civiles de Jaén al pasar 4 al Huerto, 16-nov). Va a la ficha: meta refresh aquí y 302 en _redirects (no 301: si la
    // hermandad vuelve a tener más de 5 marchas, la página vuelve, y un 301 guardado en el navegador la escondería); fuera del sitemap.
    const d = u('hermandad/' + h.slug + '/');
    REDIR_301.push([musicaUrl, d, 302]);
    write(`hermandad/${h.slug}/musica/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${d}"><link rel="canonical" href="${d}"><title>${BRAND}</title></head><body><p><a href="${d}">Ir a la hermandad</a></p></body></html>`); pages.pop();
  }
}

// slug → redes, «Texto basado en Wikipedia» y fuentes de la página de la banda, para el paquete de la app (los guarda pageBanda)
const BANDA_APP = new Map();
function pageBanda(b) {
  const prov = CAP[b.origen];
  const col = prov ? prov.color : '#3a1a5c';
  const items = b.acompana.filter((a) => HERM[a.hermandad_slug]).map((a) => ({ ...a, h: HERM[a.hermandad_slug] }));
  const ciudades = D.capitales.filter((c) => items.some((a) => a.ciudad === c.slug));
  const jornadas = new Set(items.map((a) => a.h.dia));
  const porCiudad = ciudades.map((c) => {
    const rows = items.filter((a) => a.ciudad === c.slug).sort((x, y) => dayIdx(x.h.dia) - dayIdx(y.h.dia) || x.h.orden - y.h.orden);
    return `<h3 class="oc-h3">${esc(c.nombre)}</h3>` + stackTable(['Jornada', 'Cofradía', 'Paso', 'Año'], rows.map((a) => [esc(a.h.dia), `<a href="${u('hermandad/' + a.hermandad_slug + '/')}"><strong>${esc(a.h.nombre)}</strong></a>`, esc(a.rol || 'Cortejo'), a.anio ? String(a.anio) : '<span class="oc-muted" aria-label="Sin año">—</span>']));
  }).join('');
  const lugar = b.localidad ? `${b.localidad}${prov && norm(b.localidad) !== norm(prov.nombre) ? ' (provincia de ' + prov.nombre + ')' : ''}` : '';
  const resumen = items.length
    ? `${b.nombre} es ${/^[aeiou]/i.test(b.tipo) ? 'una' : 'una'} ${b.tipo.toLowerCase()}${lugar ? ' de ' + lugar : ''}. Acompaña a ${plural(new Set(items.map((a) => a.hermandad_slug)).size, 'cofradía', 'cofradías')} en ${listaY(ciudades.map((c) => c.nombre))} (${plural(jornadas.size, 'jornada', 'jornadas')}).`
    : `${b.nombre} es ${b.tipo.toLowerCase()}${lugar ? ' de ' + lugar : ''}.`;
  const q = encodeURIComponent(b.nombre + (b.localidad ? ' ' + b.localidad : ''));
  const fb = BFICHAS[b.slug] || null, rd = (fb && fb.redes) || {};
  const REDES = [['web', 'Web oficial'], ['youtube', 'YouTube'], ['spotify', 'Spotify'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['x', 'X'], ['tiktok', 'TikTok']];
  const oficiales = REDES.map(([k, l]) => [l, k === 'web' ? fb && fb.web : rd[k]]).filter(([, h]) => h);
  const enlaces = [
    ...oficiales,
    ...(rd.youtube ? [] : [['Escuchar en YouTube', `https://www.youtube.com/results?search_query=${q}`]]),
    ...(rd.spotify ? [] : [['Buscar en Spotify', `https://open.spotify.com/search/${q}`]]),
    ...(rd.instagram ? [] : (b.redes || []).map((r) => ['Instagram @' + IGUSER(r), `https://www.instagram.com/${IGUSER(r)}/`])),
    ...(fb && fb.web ? [] : [['Buscar su web oficial', `https://www.google.com/search?q=${q}+web+oficial`]]),
  ];
  const fuenteLink = (h, t = 'su web oficial') => `<a href="${esc(h)}" target="_blank" rel="noopener">${t}</a>`;
  const historiaHtml = fb && fb.historia && fb.historia.length ? `<div class="oc-prose">${fb.historia.map((p) => `<p>${esc(p)}</p>`).join('')}</div>${lineaWiki(fb.historia_fuentes)}` : '';
  const datosHtml = fb && fb.datos && fb.datos.length ? `<dl class="bx-datos">${fb.datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
  const fueraHtml = fb && fb.fuera_capitales && fb.fuera_capitales.length ? `<h3 class="oc-h3">Fuera de las capitales</h3><ul class="bx-fuera">${fb.fuera_capitales.map((x) => `<li>${esc(x.texto)}</li>`).join('')}</ul>` : '';
  // sus fuentes (historia, cada dato y las salidas fuera de las capitales), en «Fuentes y metodología»: una línea por web, con lo que aporta
  const bxF = new Map(); const bxAdd = (url, que) => { if (url) (bxF.get(url) || bxF.set(url, []).get(url)).push(que); };
  if (historiaHtml) for (const f of fb.historia_fuentes || []) bxAdd(f, 'historia');
  if (datosHtml) for (const [k, , f] of fb.datos) bxAdd(f, k.toLowerCase());
  if (fueraHtml) for (const x of fb.fuera_capitales) bxAdd(x.fuente, 'fuera de las capitales');
  if (oficiales.length && fb) bxAdd(fb.redes_fuente || fb.web, 'redes oficiales');
  if (fb && fb.logo) bxAdd(fb.logo.fuente, 'logo');
  const bxLista = (a) => { const v = [...new Set(a)]; return v.length > 1 ? v.slice(0, -1).join(', ') + ' y ' + v.at(-1) : v[0]; };
  if (bxF.size) FUENTES_FICHAS.bandas.push({ slug: b.slug, nombre: b.nombre + (b.localidad ? ' (' + b.localidad + ')' : ''), html: `<ul class="oc-fuentes">${[...bxF].map(([url, qs]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(/wikipedia\.org/.test(url) ? 'Wikipedia (CC BY-SA 4.0)' : nombreWeb(url))}</a><span>${esc(bxLista(qs))}</span></li>`).join('')}</ul>` });
  // Paquete de la app (/app/v1/, paqueteApp): las redes oficiales que enlaza esta página (las de su ficha y, si no tiene Instagram en
  // ella, el de portal.json), la línea «Texto basado en Wikipedia» de la historia y la lista «Fuentes», con los mismos datos y sin HTML
  BANDA_APP.set(b.slug, {
    redes: { ...Object.fromEntries(REDES.map(([k]) => [k, k === 'web' ? fb && fb.web : rd[k]]).filter(([, h]) => h)), ...(!rd.instagram && (b.redes || []).length ? { instagram: `https://www.instagram.com/${IGUSER(b.redes[0])}/` } : {}) },
    historiaWiki: historiaHtml ? (fb.historia_fuentes || []).find((f) => /wikipedia\.org/.test(f)) || '' : '',
    fuentes: [...bxF].map(([url, qs]) => ({ url, rotulo: /wikipedia\.org/.test(url) ? 'Wikipedia (CC BY-SA 4.0)' : nombreWeb(url), campos: [...new Set(qs)] })),
  });
  const vecinas = b.origen ? D.bandas.filter((x) => x.slug !== b.slug && x.origen === b.origen).slice(0, 16) : [];
  const nuevas = items.filter((a) => a.anio > 2026);
  const body = `<header class="oc-caphero is-compact" style="--c:${col};--c-plate:${fondoLegible(col)}">
  ${prov ? `<img class="oc-caphero-colg" src="${u('assets/plates/colgadura-' + prov.slug + '.webp')}" alt="" width="265" height="971">` : ''}
  <div class="oc-caphero-text">
    ${fb && fb.logo ? `<figure class="bx-logo"><img src="${u(fb.logo.src)}${/^assets\/img\//.test(fb.logo.src) && huellaImg(fb.logo.src.slice(11)) ? '?v=' + huellaImg(fb.logo.src.slice(11)) : ''}" alt="${esc(fb.logo.nota)}" width="${fb.logo.ancho}" height="${fb.logo.alto}" decoding="async"></figure>` : ''}
    <h1 class="oc-caphero-title${b.nombre.length > 48 ? ' is-long' : ''}">${esc(b.nombre)}</h1>
    <p class="oc-caphero-lema">${esc(b.tipo)}${lugar ? ' de ' + esc(lugar) : ''}</p>
    ${(() => { // cifras solo cuando dicen algo (con todo a 1, la frase de resumen ya lo cuenta)
      const st = [[new Set(items.map((a) => a.hermandad_slug)).size, 'cofradía', 'cofradías'], [items.length, 'paso', 'pasos'], [jornadas.size, 'jornada', 'jornadas'], [ciudades.length, 'capital', 'capitales']];
      return st.some(([n]) => n > 1) ? `<ul class="oc-stats">${st.map(([n, s, p]) => `<li><b>${n}</b><span>${n === 1 ? s : p}</span></li>`).join('')}</ul>` : '';
    })()}
    <div class="oc-actions">${favBtn('banda', b.slug, b.nombre)}${shareBtn()}</div>
  </div>
</header>
<div class="oc-prose oc-bandaresumen"><p>${esc(resumen)}</p></div>
${section('Historia', historiaHtml + datosHtml)}
${section('Dónde sale', (porCiudad || (fueraHtml ? '' : '<p class="oc-empty">Todavía no hay cofradías del portal asociadas a esta formación.</p>')) + fueraHtml)}
${(REPERTORIO.get(b.slug) || []).length ? section('Repertorio', `<ul class="oc-entries">${[...REPERTORIO.get(b.slug)].sort((x, y) => x.m.titulo.localeCompare(y.m.titulo, 'es')).map(({ m, arreglo, propia }) => filaHerm(m.h, `<a href="${u('marcha/' + m.slug + '/')}">${esc(m.titulo)}</a>`, [esc(m.autor), arreglo ? 'arreglo de ' + esc(arreglo) : '', propia ? '<span class="bx-propia">Marcha propia</span>' : ''].filter(Boolean).join(' · '))).join('')}</ul>`) : ''}
${nuevas.length ? section('Novedades para 2027', chips(nuevas.map((a) => [`${a.h.nombre} (${a.rol || 'cortejo'})`, u('hermandad/' + a.hermandad_slug + '/')]))) : ''}
${section('Escúchala y síguela', `<ul class="oc-linklist">${enlaces.map(([l, h]) => `<li><a class="oc-btn is-quiet" href="${esc(h)}" target="_blank" rel="noopener nofollow">${esc(l)}${icon('out')}</a></li>`).join('')}</ul>`)}
${vecinas.length ? section('Otras formaciones de ' + esc(prov.nombre) + ' y su provincia', chips(vecinas.map((x) => [x.nombre + (x.localidad ? ' (' + x.localidad + ')' : ''), u('banda/' + x.slug + '/')]))) : ''}
${bxF.size ? enlaceFuentes('acerca/fuentes/bandas/', b.slug) : ''}
`;
  write(`banda/${b.slug}/index.html`, layout({ title: b.nombre + (b.localidad && D.bandas.some((x) => x !== b && x.nombre === b.nombre) ? ' (' + b.localidad + ')' : ''), desc: `${resumen}`.slice(0, 300), body, path: `banda/${b.slug}/`, active: 'bandas/', crumbs: [['Portada', u()], ['Bandas', u('bandas/')], [b.nombre, '']], jsonld: { '@context': 'https://schema.org', '@type': 'MusicGroup', name: b.nombre, genre: b.tipo, foundingLocation: b.localidad ? { '@type': 'Place', name: b.localidad } : undefined } }));
}

// Cifras grandes de cartel (obras, capitales, marchas…): solo las que dicen algo
const cifras = (list) => { const l = list.filter(([n]) => n > 0); return l.length ? `<ul class="oc-cifras">${l.map(([n, s, p]) => `<li><b>${n}</b><span>${n === 1 ? s : p}</span></li>`).join('')}</ul>` : ''; };
// Fila de obra o marcha con la miniatura de su hermandad (foto, díptico o monograma)
function filaHerm(h, titulo, sub, extra = '') {
  const c = h ? CAP[h.ciudad] : null;
  const thumb = h && h.imagen && !h.imagen.escudo ? `<div class="oc-entry-img${dipCls(h.imagen)}">${imgTag(h.imagen, '', { sizes: SIZES_MINI, widths: [120, 250] })}</div>` : h ? `<div class="oc-entry-img is-naz">${nazMini(h)}</div>` : '';
  return `<li class="oc-entry${thumb ? '' : ' is-text'}"${extra}>${thumb}<div class="oc-entry-body"><h3 class="oc-entry-title">${titulo}</h3>${sub ? `<p class="oc-entry-sub">${sub}</p>` : ''}${h ? `<p class="oc-entry-meta">${cityTag(h.ciudad)}<span>${esc(h.dia)}</span></p>` : ''}</div></li>`;
}
// slug → época, color, fuentes y obras de la página del imaginero, para el paquete de la app (los guarda pageImag)
const IMAG_APP = new Map();
function pageImag(i) {
  // Con el lenguaje de Noticias (oc-diseno, 27-oct): cabecera de terciopelo del color de su capital principal, datos en tarjetas
  // (época, escuela, capitales) y cada obra como una ficha con la imagen de su hermandad. Estilos .ix-* y .fx-* en assets/vida.css.
  const cp = capPrincipal(i), col = CAP[cp] ? CAP[cp].color : '#3a1a5c', siglo = sigloImag(i);
  // el nombre del imaginero se quita del detalle (ya está en la página), salvo en una autoría anónima con atribución tradicional,
  // donde el nombre es parte de la nota («Anónimo… atribuido tradicionalmente a Marcos Cabrera, sin base documental…»)
  const detalleObra = (o) => (/^an[oó]nim/i.test(String(o.detalle || '')) ? String(o.detalle) : String(o.detalle || '').replace(i.nombre + ', ', '').replace(i.nombre, '').trim());
  // Cada obra lleva la foto de SU talla, nunca la principal de la hermandad (que puede ser de otra: la «Presentación» de Castillo
  // Lastrucci salía con el Cristo de la Sangre, de Buiza). Solo si el nombre de la obra es el del titular fotografiado
  // (imagenes.json, ya sin las fotos retiradas); si no, la lámina del nazareno con los colores de la hermandad.
  const fotoDeObra = (o) => { const h = HERM[o.hermandad_slug]; return h && h.diptico ? [h.diptico.cristo, h.diptico.virgen, h.diptico.juntos].find((p) => p && p.titular && slugify(p.titular) === slugify(o.titular)) : null; };
  const obraCard = (o) => {
    const h = HERM[o.hermandad_slug], c = h ? CAP[h.ciudad] : null;
    const det = esc(detalleObra(o));
    const fotoObra = fotoDeObra(o);
    const foto = fotoObra ? `<div class="ix-foto${dipCls(fotoObra)}">${imgTag(fotoObra, '', { sizes: '120px', widths: [120, 250] })}</div>` : h ? (NAZ_OBRAS.add(h.slug), `<div class="ix-foto is-naz">${nazMini(h)}</div>`) : (console.warn(`Aviso: la obra «${o.titular}» de ${i.nombre} no enlaza con ninguna hermandad: sale con el nazareno sin colores`), `<div class="ix-foto is-sello" aria-hidden="true"><svg viewBox="38 16 164 532">${NAZ_TRAZO}</svg></div>`);
    const titulo = h ? `<a href="${u('hermandad/' + o.hermandad_slug + '/')}">${esc(o.titular)}</a>` : esc(o.titular);
    const meta = [h ? `<span class="vx-autor">${esc(h.nombre)}</span>` : (o.hermandad ? `<span class="vx-autor">${esc(o.hermandad)}</span>` : ''), det ? `<span>${det}</span>` : '', o.atrib ? '<span class="nx-tema">Atribución</span>' : ''].join('');
    return `<li class="oc-entry vx-m ix-obra">${foto}<div class="vx-body"><h3 class="vx-tit">${titulo}</h3>${meta ? `<p class="vx-meta">${meta}</p>` : ''}${h ? `<p class="vx-pie">${cityTag(h.ciudad)}<span class="oc-muted">${esc(h.dia)}</span></p>` : ''}</div></li>`;
  };
  const dato = (cls, etq, inner) => (inner ? `<div class="fx-dato ${cls}"><dt>${etq}</dt><dd>${inner}</dd></div>` : '');
  const datos = [
    dato('is-salida', 'Época', `<b class="fx-grande">${esc(siglo.replace('Siglo ', 's. '))}</b>${i.vida ? `<span>${esc(i.vida)}</span>` : ''}`),
    dato('is-escuela', 'Escuela', i.escuela ? `<b class="fx-medio">${esc(i.escuela)}</b>` : ''),
    dato('is-capitales', 'En las capitales', i.ciudades.length ? `<b class="fx-medio">${i.ciudades.map((s) => (CAP[s] ? `<a href="${u('semana-santa/' + s + '/')}">${esc(CAP[s].nombre)}</a>` : '')).filter(Boolean).join(', ')}</b>` : ''),
    dato('is-obras', 'Obras en el portal', `<b class="fx-grande">${i.obras.length}</b><span>${plural(new Set(i.obras.map((o) => o.hermandad_slug)).size, 'hermandad', 'hermandades')}</span>`),
  ].join('');
  const fuentesBio = (i.fuentes || (i.fuente_url ? [i.fuente_url] : []));
  const conFuentesI = !!(i.bio && fuentesBio.length);
  if (conFuentesI) FUENTES_FICHAS.imagineros.push({ slug: i.slug, nombre: i.nombre, html: `<ul class="oc-fuentes">${fuentesBio.map((f) => `<li><a href="${esc(f)}" target="_blank" rel="noopener">${esc(/wikipedia\.org/.test(f) ? 'Wikipedia (CC BY-SA 4.0)' : nombreWeb(f))}</a><span>biografía</span></li>`).join('')}</ul>` });
  // Paquete de la app (/app/v1/, paqueteApp): lo que pinta esta página y no está tal cual en portal.json (época, capital de su color,
  // «Texto basado en Wikipedia», fuentes, y de cada obra el detalle sin su nombre y la foto de SU talla), sin HTML
  IMAG_APP.set(i.slug, {
    siglo, cp, bioWiki: i.bio ? fuentesBio.find((f) => /wikipedia\.org/.test(f)) || '' : '',
    fuentes: conFuentesI ? fuentesBio.map((f) => ({ url: f, rotulo: /wikipedia\.org/.test(f) ? 'Wikipedia (CC BY-SA 4.0)' : nombreWeb(f), campos: ['biografía'] })) : [],
    obras: i.obras.map((o) => ({ o, detalle: detalleObra(o), foto: fotoDeObra(o) || null })),
  });
  const qi = encodeURIComponent(i.nombre + ' imaginero');
  const body = `<article class="fx ix" style="--c:${col}">
<header class="nx-head vx-head ix-head" style="--nx-c:${col}"><div class="nx-head-in"><p class="fx-kicker">Imaginero${siglo !== 'Sin datar' ? ' · ' + esc(siglo.toLowerCase()) : ''}</p><h1 class="oc-title nx-title${i.nombre.length > 26 ? ' is-long' : ''}">${esc(i.nombre)}</h1>${i.vida ? `<p class="nx-lead">${esc(i.vida)}${i.escuela ? ' · ' + esc(i.escuela) : ''}</p>` : (i.escuela ? `<p class="nx-lead">${esc(i.escuela)}</p>` : '')}<div class="oc-actions fx-acc">${favBtn('imaginero', i.slug, i.nombre)}${shareBtn()}</div></div></header>
<dl class="fx-datos" aria-label="Datos del imaginero">${datos}</dl>
${i.bio ? `<section class="oc-section fx-sec"><h2 class="nx-h">Biografía</h2><div class="oc-prose fx-prosa${i.bio.length > 700 ? ' is-larga' : ''}">${para(i.bio)}</div>${lineaWiki(fuentesBio)}</section>` : ''}
${i.obras.length ? `<section class="oc-section fx-sec"><h2 class="nx-h">Sus obras</h2><ul class="oc-entries vx-grid ix-obras">${i.obras.map(obraCard).join('')}</ul></section>` : ''}
<section class="oc-section fx-sec"><h2 class="nx-h">Más sobre su obra</h2><ul class="oc-linklist fx-enlaces"><li><a class="oc-btn is-quiet" href="https://www.youtube.com/results?search_query=${qi}" target="_blank" rel="noopener nofollow">Ver en YouTube${icon('out')}</a></li><li><a class="oc-btn is-quiet" href="https://www.google.com/search?q=${qi}" target="_blank" rel="noopener nofollow">Buscar en la web${icon('out')}</a></li></ul></section>
${conFuentesI ? enlaceFuentes('acerca/fuentes/imagineros/', i.slug) : ''}
</article>`;
  write(`imaginero/${i.slug}/index.html`, layout({ title: i.nombre, desc: `${i.nombre}${i.vida ? ' (' + i.vida + ')' : ''}: ${plural(i.obras.length, 'obra', 'obras')} en las hermandades de las ocho capitales andaluzas. ${i.bio || ''}`, body, path: `imaginero/${i.slug}/`, active: 'imagineros/', crumbs: [['Portada', u()], ['Imagineros', u('imagineros/')], [i.nombre, '']], jsonld: { '@context': 'https://schema.org', '@type': 'Person', name: i.nombre, jobTitle: 'Imaginero', description: i.bio || undefined } }));
}

const AUTORES = new Map();
for (const m of MARCHAS) {
  const a = (m.autor || '').trim(); if (!a || /( y | e |\/|,|-| & )/.test(a)) continue;
  const k = slugify(a); if (!k) continue;
  if (!AUTORES.has(k)) AUTORES.set(k, { slug: k, nombre: a, marchas: [] });
  AUTORES.get(k).marchas.push(m); m.autorSlug = k;
}
for (const [k, v] of AUTORES) if (v.marchas.length < 2) { v.marchas.forEach((m) => { delete m.autorSlug; }); AUTORES.delete(k); }
// La dedicatoria sin hermandad en la frase «dedicada a…», sin repetir lo que el texto ya trae (1-dic-2026; antes salía «dedicada a a
// la…» y «Dedicada a Dedicada al…»). Solo cambia la frase, nunca el dato:
//   «A la hija del autor» → «dedicada a la hija del autor» · «Al Viernes Santo» → «dedicada al Viernes Santo»
//   «Dedicada al Santísimo Cristo…» (o «Dedicado a…») → «dedicada al Santísimo Cristo…»: la palabra va una sola vez
//   «"Ofrecida con todo mi cariño a…"» (u «Ofrecida a…») → tal cual, sin «dedicada a» delante: ya dice a quién se ofrece
// En minúscula, para ir dentro de una frase; al principio de una línea, con mayuscula(). site.js (lineaDedicatoria) y cunao.js
// (dedicadaTxt) hacen lo mismo en el navegador.
function fraseDedicatoria(texto) {
  const t = String(texto || '').trim(); if (!t) return '';
  const minus = (s) => s[0].toLowerCase() + s.slice(1);
  if (/^["«“]?ofrecid[ao]\s/i.test(t)) return /^["«“]/.test(t) ? t : minus(t);
  const sinPalabra = t.replace(/^dedicad[ao]\s+/i, '');
  if (sinPalabra !== t) return 'dedicada ' + sinPalabra;
  // «En memoria de…», «Marcha conmemorativa del…», «Pieza inspirada en…»: ya es la frase entera
  if (/^(en|por|con) /i.test(t) || /^(marcha|pieza|obra|composición|himno|homenaje|inspirad[ao]|compuest[ao]|escrit[ao])\s+(a\s|en\s|para\s|por\s|al?\s|de\s|conmemorativ|inspirad|dedicad|compuest|escrit|encargad|que\s)/i.test(t)) return minus(t).replace(/\bde el\b/g, 'del');
  const prep = t.match(/^(al?)\s+/i); // con un solo espacio detrás: «A  la Semana Santa…» → «dedicada a la Semana Santa…»
  return prep ? 'dedicada ' + prep[1].toLowerCase() + ' ' + t.slice(prep[0].length) : 'dedicada a ' + t;
}
function mayuscula(s) { return s ? s[0].toUpperCase() + s.slice(1) : ''; }
function pageCompositor(a) {
  const ms = [...a.marchas].sort((x, y) => (x.anio || '9999').localeCompare(y.anio || '9999') || x.titulo.localeCompare(y.titulo, 'es'));
  const q = encodeURIComponent(a.nombre + ' marchas procesionales');
  const rows = ms.map((m) => [`<a href="${u('marcha/' + m.slug + '/')}"><strong>${esc(m.titulo)}</strong></a>`, esc(m.anio), esc(m.tipo), m.h ? `<a href="${u('hermandad/' + m.h.slug + '/')}">${esc(m.h.nombre)}</a> (${esc(CAP[m.h.ciudad].nombre)})${m.est === 'sin-verificar' ? ' <span class="oc-muted">(sin verificar)</span>' : ''}` : esc(m.dedicatoria)]);
  const ciudades = [...new Set(ms.filter((m) => m.h).map((m) => CAP[m.h.ciudad].nombre))];
  const resumen = `${a.nombre}, compositor de marchas procesionales: ${plural(ms.length, 'marcha', 'marchas')} en el catálogo${ciudades.length ? ', algunas dedicadas a cofradías de ' + listaY(ciudades) : ''}.`;
  const lista = ms.map((m) => filaHerm(m.h, `<a href="${u('marcha/' + m.slug + '/')}">${esc(m.titulo)}</a>`, [esc(m.anio), esc(m.tipo), m.h ? '' : esc(fraseDedicatoria(m.dedicatoria))].filter(Boolean).join(' · '))).join('');
  const body = `<header class="oc-dossier"><p class="oc-kicker" style="--c:var(--primary)">Compositor</p><h1 class="oc-title">${esc(a.nombre)}</h1>${cifras([[ms.length, 'marcha', 'marchas'], [ciudades.length, 'capital', 'capitales']])}<p class="oc-lead">${esc(resumen)}</p><div class="oc-actions">${favBtn('compositor', a.slug, a.nombre)}</div></header>
${section('Marchas',`<ul class="oc-entries">${lista}</ul>`)}
${section('Escucha su música', `<ul class="oc-linklist"><li><a class="oc-btn is-quiet" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener nofollow">Buscar en YouTube${icon('out')}</a></li><li><a class="oc-btn is-quiet" href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener nofollow">Buscar en Spotify${icon('out')}</a></li></ul>`)}`;
  write(`compositor/${a.slug}/index.html`, layout({ title: a.nombre, desc: resumen, body, path: `compositor/${a.slug}/`, active: 'marchas/', crumbs: [['Portada', u()], ['Marchas', u('marchas/')], [a.nombre, '']], jsonld: { '@context': 'https://schema.org', '@type': 'Person', name: a.nombre, jobTitle: 'Compositor' } }));
}
// De dónde sale cada dato de una marcha: el modelo único guarda, por campo, las fuentes que lo dan (con su URL).
// La dedicatoria a una hermandad: contrastada (dos fuentes fiables), dedicada (una fiable) o sin verificar (solo el foro de 2008 o Wikipedia).
const NOMBRE_F = { mdp: 'Marchas de Procesión', pm: 'Patrimonio Musical', fgr: 'Federación de Hermandades de Granada', wiki: 'Wikipedia', foro: 'foro de Patrimonio Musical (2008)', bne: 'Biblioteca Nacional de España', rev: 'revisión con fuente', part: (FUENTES_M.part && FUENTES_M.part.nombre) || 'Partituras de la banda', cyh: (FUENTES_M.cyh && FUENTES_M.cyh.nombre) || 'Cofradías y Hermandades' };
const FICHA_MDP = new Set(['anio', 'dedicatoria', 'tipo', 'estreno', 'lugar', 'detalles']);
// Una fuente de una marcha como datos: { f, rotulo, url, pronto }. pronto: fuente sin enlace todavía (la banda que la estrenó), y se
// avisa de que lo tendrá (Pablo, 27-oct). La web la pinta con enlaceFuente(); el paquete de la app (/app/v1/) la lleva tal cual.
function datoFuenteM(m, f, campo) {
  let url = f === 'part' ? '' : (m.urls || {})[f] || (FUENTES_M[f] && FUENTES_M[f].url) || ''; // las partituras de una banda son privadas: sin enlace
  if (f === 'mdp' && FICHA_MDP.has(campo) && m.urls.mdpFicha) url = m.urls.mdpFicha;
  const nombre = f === 'rev' && m.revision && m.revision.at(-1).fuente ? m.revision.at(-1).fuente : NOMBRE_F[f] || (FUENTES_M[f] && FUENTES_M[f].nombre) || f;
  return { f, rotulo: nombre, url, pronto: !url && !!(FUENTES_M[f] && FUENTES_M[f].privada) && f !== 'part' };
}
const enlaceFuente = (x) => (x.pronto ? `${esc(x.rotulo)} (pronto aparecerá el enlace)` : x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.rotulo)}</a>` : esc(x.rotulo));
// Las líneas «Fuentes» de una marcha como datos: una por fuente, con su enlace una sola vez y lo que aporta («Marchas de Procesión ·
// título, compositor y grabación»), y al final la que solo dice de qué hermandad es (f: «desambigua»). Sin las partituras de la banda.
function lineasFuentesM(m) {
  const campos = [['título', ['titulo'], true], ['compositor', ['autor'], m.autor], ['año', ['anio'], m.anio], ['formación', ['formacion'], m.tipo], ['dedicatoria', ['dedicatoria'], m.h || m.dedicatoria], ['grabación', ['video'], m.video], ['tipo, estreno y lugar', ['tipo', 'estreno', 'lugar', 'detalles'], m.tipoMarcha || m.estreno || m.lugar], ['capital', ['ciudad'], !m.h && ciudadMarcha(m)]];
  const porFuente = new Map(); // fuente → { f, rotulo, url, pronto, aporta: [] }
  for (const [et, cs, hay] of campos) {
    if (!hay) continue;
    const fs_ = [...new Set(cs.flatMap((c) => (m.fuentes || {})[c] || []))].filter((f) => f !== 'part'); /* las partituras privadas no se citan en la web */
    for (const f of fs_) { if (!porFuente.has(f)) porFuente.set(f, { ...datoFuenteM(m, f, cs[0]), aporta: [] }); porFuente.get(f).aporta.push(et); }
  }
  const lineas = [...porFuente.values()];
  // Fuente que solo dice de qué hermandad es la marcha (la dedicatoria la dan las de arriba)
  if (m.urls && m.urls.desambigua) { const rv = (m.revision || []).find((x) => x.url === m.urls.desambigua); lineas.push({ f: 'desambigua', rotulo: (rv && rv.fuente) || 'fuente', url: m.urls.desambigua, pronto: false, aporta: ['hermandad'] }); }
  return lineas;
}
function fuentesMarcha(m) {
  const filas = lineasFuentesM(m).map((x) => `<li>${enlaceFuente(x)}<span>${listaY(x.aporta)}</span></li>`);
  // Partituras en la Biblioteca Nacional: una por edición o manuscrito
  if ((m.partituras || []).length) filas.push(`<li>${m.partituras.slice(0, 4).map((p, k) => `<a href="${esc(p.url)}" target="_blank" rel="noopener nofollow">${k ? '' : 'Biblioteca Nacional '}${p.fecha ? '(' + esc(p.fecha) + (p.tipo ? ', ' + esc(p.tipo.replace(/^Música /, '')) : '') + ')' : k ? '(otra)' : ''}</a>`).join(' ')}<span>partitura</span></li>`);
  return filas.length ? `<ul class="oc-fuentes">${filas.join('')}</ul>` : '';
}
const DEBIL = (m) => ((m.fuentes || {}).dedicatoria || []).filter((f) => f === 'foro' || f === 'wiki').map((f) => (f === 'foro' ? 'el ' : '') + NOMBRE_F[f]).join(' y ') || 'una fuente sin contrastar'; // con su artículo: «el foro…», «Wikipedia»
// La nota de la dedicatoria en texto: [lo que va en negrita, el resto]. La web la pinta con notaDedicatoria(); la app la lleva tal cual.
function notaDedicatoriaPartes(m) {
  if (!m.h) return null;
  if (m.est === 'contrastada') return ['', `La dedicatoria a ${m.h.nombre} la dan dos fuentes independientes.`];
  if (m.est === 'dedicada') return ['', `La dedicatoria a ${m.h.nombre} la da una fuente fiable.`];
  return ['Dedicatoria sin verificar:', ` solo la recoge ${DEBIL(m)}; no se ha podido confirmar en una fuente fiable.`];
}
function notaDedicatoria(m) { const n = notaDedicatoriaPartes(m); return !n ? '' : (n[0] ? `<strong>${esc(n[0])}</strong>` : '') + esc(n[1]); }
// de qué canal sale cada grabación queda en su apartado de fuentes, no en la ficha (regla de Pablo, 9-dic-2026)
const textoGrabacion = () => 'Grabación en YouTube';
// «a El Museo» → «al Museo»
function aQuien(nombre) { return ('a ' + nombre).replace(/^a El /, 'al '); }
// dos obras distintas del mismo compositor con el mismo título: el año las distingue en la pestaña y en el buscador
const claveTitulo = (m) => norm(m.titulo + '|' + (m.autor || ''));
let TITULOS_REP = null;
function anioSiRepite(m) {
  if (!TITULOS_REP) { TITULOS_REP = new Map(); for (const x of MARCHAS) TITULOS_REP.set(claveTitulo(x), (TITULOS_REP.get(claveTitulo(x)) || 0) + 1); }
  return m.anio && TITULOS_REP.get(claveTitulo(m)) > 1 ? ' (' + m.anio + ')' : '';
}
function pageMarcha(m) {
  const h = m.h; const c = h ? CAP[h.ciudad] : null; const sinVer = h && m.est === 'sin-verificar';
  const fuentesM = fuentesMarcha(m);
  const q = encodeURIComponent(m.titulo + ' ' + (m.autor || '') + ' marcha procesional');
  const otras = MARCHAS.filter((x) => x.slug !== m.slug && ((m.autor && x.autor === m.autor) || (h && x.h && x.h.slug === h.slug))).slice(0, 14);
  const resumen = `«${m.titulo}»${m.autor ? ', marcha procesional de ' + m.autor : ', marcha procesional'}${m.anio ? ' (' + m.anio + ')' : ''}${h ? (sinVer ? ', asociada ' : ', dedicada ') + aQuien(h.nombre) + ' (' + c.nombre + ')' + (sinVer ? ', sin verificar.' : '.') : (m.dedicatoria ? ', ' + fraseDedicatoria(m.dedicatoria).replace(/\.$/, '') + '.' : '.')}${m.tipo ? ' Formación: ' + m.tipo.toLowerCase() + '.' : ''}`;
  const yt = m.video ? 'https://www.youtube.com/watch?v=' + m.video : `https://www.youtube.com/results?search_query=${q}`;
  const escucha = `<div class="oc-escucha"><a class="oc-escucha-play" href="${esc(yt)}" target="_blank" rel="noopener nofollow" aria-label="${m.video ? 'Escuchar' : 'Buscar'} «${esc(m.titulo)}» en YouTube"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></a><div class="oc-escucha-txt"><strong>${m.video ? 'Escúchala en YouTube' : 'Búscala en YouTube'}</strong><span>${m.video ? textoGrabacion(m) : 'La grabación depende de la banda que la interprete'}</span><a href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener nofollow">Buscar en Spotify${icon('out')}</a></div></div>`;
  const ded = h ? `<a href="${u('hermandad/' + h.slug + '/')}">${esc(h.nombre)}</a>${m.titularDed ? ' · ' + esc(m.titularDed) : ''}${sinVer ? ' <span class="oc-muted">(sin verificar)</span>' : ''}` : esc(m.dedicatoria);
  const body = `<header class="oc-dossier"><p class="oc-kicker" style="--c:${c ? c.color : 'var(--primary)'}">Marcha procesional${m.anio ? ' · ' + esc(m.anio) : ''}</p><h1 class="oc-title">${esc(m.titulo)}</h1>${escucha}${facts([['Compositor', m.autorSlug ? `<a href="${u('compositor/' + m.autorSlug + '/')}">${esc(m.autor)}</a>` : esc(m.autor)], ['Año', esc(m.anio)], ['Formación', esc(m.tipo) + (m.arreglos ? ` (también para ${esc(m.arreglos)})` : '')], [sinVer ? 'Asociada a' : 'Dedicada a', ded], ['Capital', ciudadMarcha(m) ? `<a href="${u('semana-santa/' + ciudadMarcha(m) + '/')}">${esc(CAP[ciudadMarcha(m)].nombre)}</a>` : ''], ['Repertorio de', (m.repertorio || []).filter((r) => BANDA[r.banda]).map((r) => `<a href="${u('banda/' + r.banda + '/')}">${esc(BANDA[r.banda].nombre)}</a>${r.arreglo ? ' (arreglo de ' + esc(r.arreglo) + ')' : ''}`).join(', ')], ['Tipo de marcha', esc(m.tipoMarcha)], ['Banda que la estrenó', esc(m.estreno)], ['Lugar', esc(m.lugar)]])}<div class="oc-actions">${favBtn('marcha', m.slug, m.titulo)}</div></header>
${otras.length ? section('Más marchas', `<ul class="oc-entries">${otras.map((x) => filaHerm(x.h, `<a href="${u('marcha/' + x.slug + '/')}">${esc(x.titulo)}</a>`, [esc(x.autor), esc(x.anio)].filter(Boolean).join(' · '))).join('')}</ul>`) : ''}
${fuentesM ? enlaceFuentes(`acerca/fuentes/marchas/${letraMarcha(m.slug)}/`, m.slug) : ''}`;
  // sus fuentes, en «Fuentes y metodología» (una página por inicial)
  if (fuentesM) { const L = letraMarcha(m.slug); (FUENTES_FICHAS.marchas.get(L) || FUENTES_FICHAS.marchas.set(L, []).get(L)).push({ slug: m.slug, nombre: m.titulo + (m.autor ? ' · ' + m.autor : ''), html: fuentesM + (h ? `<p class="oc-note">${notaDedicatoria(m)}</p>` : '') }); }
  write(`marcha/${m.slug}/index.html`, layout({ title: m.titulo + anioSiRepite(m) + (m.autor ? ' · ' + m.autor : ''), desc: resumen, body, path: `marcha/${m.slug}/`, active: 'marchas/', crumbs: [['Portada', u()], ['Marchas', u('marchas/')], [m.titulo, '']], jsonld: { '@context': 'https://schema.org', '@type': 'MusicComposition', name: m.titulo, composer: m.autor ? { '@type': 'Person', name: m.autor } : undefined, dateCreated: m.anio || undefined } }));
  // Direcciones antiguas de la misma marcha (duplicados del catálogo que se han unido): redirigen a esta
  for (const a of m.alias || []) if (a && a !== m.slug && !MARCHA_SLUGS.has(a)) { write(`marcha/${a}/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${u('marcha/' + m.slug + '/')}"><link rel="canonical" href="${u('marcha/' + m.slug + '/')}"><title>${BRAND}</title></head><body><p><a href="${u('marcha/' + m.slug + '/')}">Ir a la marcha</a></p></body></html>`); pages.pop(); }
}
// Marcha en los listados: sello (iniciales del compositor sobre el terciopelo de su capital), compositor, año, formación,
// a quién va dedicada y si hay grabación. Conserva la clase oc-entry y los data-* que lee el filtro común.
const inicialesM = (s) => { const p = String(s || '').split(/\s+/).filter((w) => w && !/^(de|del|la|las|los|el|y|e)$/i.test(w)); return p.length ? (p[0][0] + (p.length > 1 ? p.at(-1)[0] : '')).toUpperCase() : '·'; };
// data-t: el título, para que el filtro ponga primero las marchas cuyo título coincide. data-q: título, compositor, dedicatoria
// y formación. data-b: bandas que la tocan (repertorio); si la búsqueda solo coincide por ellas, la fila sale al final con «La toca: …».
const bandasMarcha = (m) => (m.repertorio || []).filter((r) => r && BANDA[r.banda]).map((r) => BANDA[r.banda].nombre);
function entryMarcha(m) {
  const c = ciudadMarcha(m), col = c ? CAP[c].color : '';
  const meta = [m.autor ? `<span class="vx-autor">${esc(m.autor)}</span>` : '', m.anio ? `<span>${esc(m.anio)}</span>` : '', m.tipo ? `<span class="nx-tema">${esc(m.tipo)}</span>` : ''].join('');
  const ded = m.h ? `<p class="vx-ded">${m.est === 'sin-verificar' ? 'Asociada a' : 'Dedicada a'} <b>${esc(m.h.nombre)}</b></p>` : m.dedicatoria ? `<p class="vx-ded">${esc(mayuscula(fraseDedicatoria(m.dedicatoria)))}</p>` : ''; /* «A la Macarena» → «Dedicada a la Macarena» */
  const pie = (c ? cityTag(c) : '') + (m.video ? '<span class="vx-play">Grabación</span>' : '');
  return `<li class="oc-entry vx-m" data-t="${esc(norm(m.titulo))}" data-q="${esc(norm([m.titulo, m.autor, m.h ? m.h.nombre : m.dedicatoria, m.tipo].join(' ')))}"${bandasMarcha(m).length ? ` data-b="${esc(bandasMarcha(m).join('|'))}"` : ''} data-ciudad="${c}" data-tipo="${slugify(m.tipo || 'sin-formacion')}"><span class="vx-sello" aria-hidden="true"${col ? ` style="--c:${col}"` : ''}><span>${esc(inicialesM(m.autor || m.titulo))}</span></span><div class="vx-body"><h3 class="vx-tit"><a href="${u('marcha/' + m.slug + '/')}"${tLargo(m.titulo)}>${esc(m.titulo)}</a></h3>${meta ? `<p class="vx-meta">${meta}</p>` : ''}${ded}${pie ? `<p class="vx-pie">${pie}</p>` : ''}</div></li>`;
}
function pageDirMarchas() {
  const tipos = [...new Set(MARCHAS.map((m) => m.tipo).filter(Boolean))].sort();
  const items = [...MARCHAS].sort((a, b) => a.titulo.localeCompare(b.titulo, 'es')).map(entryMarcha);
  // Con miles de marchas la página sirve las primeras filas; el resto va en marchas/resto.json (datos, no HTML: de 6,4 MB a ~1,5 MB; ~380 KB comprimido)
  // y se pide al filtrar o al pedir «mostrar más». El navegador solo pinta las filas que se ven (site.js, filaMarcha).
  // Cada fila: [slug, título, compositor, año, nº de formación, capital, dedicatoria, grabación (1/0), iniciales]
  // dedicatoria: [0] sin dedicatoria · [1|2, hermandad] «Dedicada a|Asociada a <b>hermandad</b>» · [3, texto] la dedicatoria tal cual: el navegador le añade «Dedicada a…» al pintarla, y se busca sin ese prefijo, como en las filas de la página
  const PRIMERAS = 50;
  const ordenadas = [...MARCHAS].sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
  const formaciones = [...new Set(ordenadas.map((m) => m.tipo || ''))];
  const bandas = []; // nombres de las bandas del repertorio, una vez; cada fila lleva sus números en la posición 9 (solo si tiene)
  const filaJson = (m) => {
    const ded = m.h ? [m.est === 'sin-verificar' ? 2 : 1, m.h.nombre] : m.dedicatoria ? [3, m.dedicatoria] : [0];
    const bs = bandasMarcha(m).map((b) => (bandas.includes(b) ? bandas : (bandas.push(b), bandas)).indexOf(b));
    return [m.slug, m.titulo, m.autor || '', m.anio || '', formaciones.indexOf(m.tipo || ''), ciudadMarcha(m) || '', ded, m.video ? 1 : 0, inicialesM(m.autor || m.titulo), ...(bs.length ? [bs] : [])];
  };
  const caps = Object.fromEntries(D.capitales.map((c) => [c.slug, [c.color, c.nombre]]));
  const forms = formaciones.map((t) => [t, slugify(t || 'sin-formacion')]);
  fs.mkdirSync(path.join(DIST, 'marchas'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'marchas', 'resto.json'), JSON.stringify((() => { const filas = ordenadas.slice(PRIMERAS).map(filaJson); return { caps, forms, bandas, filas }; })()));
  const conVideo = MARCHAS.filter((m) => m.video).length, conHerm = MARCHAS.filter((m) => m.h).length;
  // Por capital: cuántas marchas tiene cada una y una con grabación como muestra (la primera, por orden alfabético, de las mejor documentadas)
  const porCap = D.capitales.map((c) => { const ms = MARCHAS.filter((m) => ciudadMarcha(m) === c.slug); const ej = [...ms].sort((x, y) => (!!y.video - !!x.video) || ((y.est === 'contrastada') - (x.est === 'contrastada')) || x.titulo.localeCompare(y.titulo, 'es'))[0]; return { c, n: ms.length, ej }; }).filter((x) => x.n);
  const topAut = [...AUTORES.values()].sort((x, y) => y.marchas.length - x.marchas.length || x.nombre.localeCompare(y.nombre, 'es')).slice(0, 12);
  const body = `<header class="nx-head vx-head"><div class="nx-head-in"><h1 class="oc-title nx-title">Marchas</h1><p class="nx-lead">Las marchas que suenan detrás de los pasos: quién las compuso, en qué año, para qué formación y a quién van dedicadas.</p><p class="nx-pulso"><span><b>${mil(MARCHAS.length)}</b> marchas</span><span><b>${mil(AUTORES.size)}</b> compositores</span><span><b>${mil(conVideo)}</b> con grabación</span><span><b>${mil(conHerm)}</b> dedicadas a hermandades del portal</span></p></div></header>
${porCap.length ? `<section class="nx-caps" aria-labelledby="vx-caps-t"><h2 class="nx-h" id="vx-caps-t">Por capital</h2><ul>${porCap.map(({ c, n, ej }) => `<li class="nx-cap vida-entra" style="--c:${c.color}"><button type="button" class="nx-cap-nombre" data-filtro-ciudad="${c.slug}" aria-label="Ver las ${mil(n)} marchas de ${esc(c.nombre)}"><span>${esc(c.nombre)}</span><b>${mil(n)}</b></button>${ej ? `<h3 class="nx-cap-tit"><a class="nx-a" href="${u('marcha/' + ej.slug + '/')}">${esc(ej.titulo)}</a></h3><p class="nx-meta"><span class="nx-src">${esc(ej.autor || '')}</span>${ej.video ? '<span class="vx-play">Grabación</span>' : ''}</p>` : ''}</li>`).join('')}</ul></section>` : ''}
${topAut.length ? `<section class="vx-autores" aria-labelledby="vx-aut-t"><h2 class="nx-h" id="vx-aut-t">Compositores con más marchas</h2><ul>${topAut.map((a) => `<li><a href="${u('compositor/' + a.slug + '/')}"><span class="vx-sello" aria-hidden="true"><span>${esc(inicialesM(a.nombre))}</span></span><span class="vx-aut-n">${esc(a.nombre)}</span><b>${a.marchas.length}</b></a></li>`).join('')}</ul></section>` : ''}
<h2 class="nx-h vx-todas">Todas las marchas</h2>${dirFilters(false, tipos, MARCHAS.length, false, 'Título, compositor, hermandad…')}<h2 class="oc-sr">Resultados</h2><ul class="oc-entries vx-grid" data-dir data-resto="marchas/resto.json" data-extra="${Math.max(0, items.length - PRIMERAS)}">${items.slice(0, PRIMERAS).join('')}</ul>${dirMore}${dirEmpty}`;
  write('marchas/index.html', layout({ title: 'Marchas', desc: 'Catálogo de marchas procesionales: compositor, año, formación, a quién está dedicada y enlace para escucharla.', body, path: 'marchas/', active: 'marchas/', crumbs: [['Portada', u()], ['Marchas', '']] }));
}
function dirFilters(withDay, tipos, total, bandas = false, ph = 'Nombre, sede, titular…', etqTipo = 'Tipo') {
  return `<div class="oc-filters" data-dir-filters>
  <div class="oc-field oc-field-grow"><label for="fq">Filtrar</label><input id="fq" type="search" data-f="q" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="search"></div>
  <details class="oc-morefilters" open data-morefilters><summary>Más filtros</summary><div class="oc-morefilters-body">
  ${bandas ? `<div class="oc-field"><label for="fo">De la provincia de</label><select id="fo" data-f="origen"><option value="">Todas</option>${D.capitales.map((c) => `<option value="${c.slug}">${esc(c.nombre)}</option>`).join('')}</select></div>` : ''}
  <div class="oc-field"><label for="fc">${bandas ? 'Acompaña en' : 'Capital'}</label><select id="fc" data-f="ciudad"><option value="">Todas</option>${D.capitales.map((c) => `<option value="${c.slug}">${esc(c.nombre)}</option>`).join('')}</select></div>
  ${withDay ? `<div class="oc-field"><label for="fd">Día</label><select id="fd" data-f="dia"><option value="">Todos</option>${DAY_ORDER.filter((d) => D.hermandades.some((h) => h.dia === d)).map((d) => `<option value="${slugify(d)}">${esc(d)}</option>`).join('')}</select></div>` : ''}
  ${tipos ? `<div class="oc-field"><label for="ft">${etqTipo}</label><select id="ft" data-f="tipo"><option value="">Todos</option>${tipos.map((t) => `<option value="${slugify(t)}">${esc(t)}</option>`).join('')}</select></div>` : ''}
  </div></details>
</div>
<p class="oc-count" aria-live="polite" data-dir-count>${mil(total)} resultados</p>`;
}
// Tras cada listado: el navegador muestra 50 y este botón carga 50 más (sin JS se ven todos).
const dirMore = '<p class="oc-dirmore" data-dir-more hidden><button class="oc-btn is-quiet" type="button">Mostrar 50 más</button></p>';
const dirEmpty = '<p class="oc-empty" data-dir-empty hidden>Ningún resultado con esos filtros. <button class="oc-textbtn" type="button" data-dir-reset>Quitar filtros</button></p>';
// Tarjeta de la lista de Hermandades (lenguaje de Noticias): foto de la hermandad o su sello en el color de su capital
function entryHermVx(h, mas = false) {
  const c = CAP[h.ciudad], im = h.imagen;
  const foto = im && !im.escudo ? `<div class="ix-foto${dipCls(im)}">${imgTag(im, '', { sizes: '64px', widths: [120, 250] })}</div>` : `<div class="ix-foto is-naz">${nazMini(h)}</div>`;
  const tit = h.titulares.slice(0, 2).map((t) => t.nombre.split(',')[0]).join(' · ');
  const meta = `${cityTag(h.ciudad)}<span>${esc(h.dia)}</span>${h.hora ? `<span class="vx-autor">${esc(fmtHora(h.hora))} h</span>` : ''}`;
  return `<li class="oc-entry vx-m ix-obra${mas ? ' is-mas' : ''}" data-q="${esc(norm([h.nombre, ...(h.alias || []), h.nombre_oficial, h.sede, c.nombre, h.dia, ...h.titulares.map((t) => t.nombre + ' ' + t.autor)].join(' ')))}" data-ciudad="${h.ciudad}" data-dia="${slugify(h.dia)}">${foto}<div class="vx-body"><h3 class="vx-tit"><a href="${u('hermandad/' + h.slug + '/')}"${tLargo(h.nombre)}>${esc(h.nombre)}</a></h3><p class="vx-meta">${meta}</p>${tit || h.sede ? `<p class="vx-ded">${esc(tit || h.sede)}</p>` : ''}</div></li>`;
}
function pageDirHerm() {
  // De la 51 en adelante van marcadas (is-mas): con JS, el CSS las oculta desde el primer pintado, porque site.js solo enseña 50
  // y el móvil ya no maqueta 307 tarjetas al cargar. Sin JS se ven todas.
  const items = [...D.hermandades].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((h, i) => entryHermVx(h, i >= 50)).join('');
  const conFoto = D.hermandades.filter((h) => h.imagen).length;
  // Por capital: cuántas hay, en su terciopelo; al pulsar, se filtra la lista
  const caps = D.capitales.map((c) => { const hs = D.hermandades.filter((h) => h.ciudad === c.slug); return { c, n: hs.length, dias: new Set(hs.map((h) => h.dia)).size }; }).filter((x) => x.n);
  const body = `<header class="nx-head vx-head"><div class="nx-head-in"><h1 class="oc-title nx-title">Hermandades</h1><p class="nx-lead">Las hermandades de las ocho capitales andaluzas: su día, su sede, sus titulares y su historia.</p><p class="nx-pulso"><span><b>${D.hermandades.length}</b> hermandades</span><span><b>${caps.length}</b> capitales</span><span><b>${conFoto}</b> con foto</span></p></div></header>
<section class="nx-caps vx-tipos hx-caps" aria-labelledby="hx-caps-t"><h2 class="nx-h" id="hx-caps-t">Por capital</h2><ul>${caps.map(({ c, n, dias }) => `<li class="nx-cap vida-entra" style="--c:${c.color}"><button type="button" class="nx-cap-nombre" data-filtro-ciudad="${c.slug}" aria-label="Ver las ${n} fichas de ${esc(c.nombre)} en la web"><span>${esc(c.nombre)}</span><b>${n}</b></button><h3 class="nx-cap-tit"><a class="nx-a" href="${u('semana-santa/' + c.slug + '/')}">Su Semana Santa, día a día</a></h3><p class="nx-meta"><span class="nx-src">${esc(cifraFichas(c))}</span><span>${plural(dias, 'jornada', 'jornadas')}</span></p></li>`).join('')}</ul></section>
<h2 class="nx-h vx-todas">Todas las hermandades</h2>${dirFilters(true, null, D.hermandades.length)}<h2 class="oc-sr">Resultados</h2><ul class="oc-entries vx-grid" data-dir>${items}</ul>${dirMore}${dirEmpty}`;
  write('hermandades/index.html', layout({ title: 'Hermandades de Semana Santa de las ocho capitales andaluzas', desc: `Directorio de ${D.hermandades.length} hermandades de la Semana Santa de las capitales andaluzas, filtrable por ciudad y día.`, body, path: 'hermandades/', active: 'hermandades/', crumbs: [['Portada', u()], ['Hermandades', '']] }));
}
// Siglas del tipo de formación para el sello de las tarjetas de bandas
// El nombre propio de la banda, sin su tipo: de ahí salen las iniciales del sello (con el tipo, «AM» se repetía en media lista)
const propioBanda = (b) => b.nombre.replace(/^(Agrupación Musical|Asociación( Cultural)? Musical( y Cultural)?|Banda de Cornetas y Tambores|Banda( Municipal| Sinfónica)?( de Música)?( y Unidad de Música)?|Unión Musical|Sociedad( Filarmónica)?|Capilla Musical)\s+((de|y)\s+)?/i, '') || b.nombre;
function entryBanda(b, mas = false) {
  const cs = [...new Set(b.acompana.map((a) => a.ciudad))];
  const herms = new Set(b.acompana.filter((a) => HERM[a.hermandad_slug]).map((a) => a.hermandad_slug)).size;
  const col = CAP[b.origen] ? CAP[b.origen].color : '';
  const rep = (REPERTORIO.get(b.slug) || []).length;
  const meta = [b.tipo ? `<span class="nx-tema">${esc(b.tipo)}</span>` : '', b.localidad ? `<span class="vx-autor">${esc(b.localidad)}</span>` : ''].join('');
  const acomp = herms ? `<p class="vx-ded">Acompaña a <b>${plural(herms, 'cofradía', 'cofradías')}</b></p>` : '';
  const pie = cs.map(cityTag).join('') + (rep ? `<span class="vx-play is-rep">${plural(rep, 'marcha', 'marchas')} en su repertorio</span>` : '');
  return `<li class="oc-entry vx-m${mas ? ' is-mas' : ''}" data-q="${esc(norm(b.nombre + ' ' + b.localidad + ' ' + b.acompana.map((a) => a.hermandad).join(' ')))}" data-ciudad="${cs.join(' ')}" data-origen="${b.origen || ''}" data-tipo="${slugify(b.tipo)}"><span class="vx-sello" aria-hidden="true"${col ? ` style="--c:${col}"` : ''}><span>${esc(inicialesM(propioBanda(b).replace(/^((Nuestr[oa]|Santísim[oa]|Sagrad[oa]|Mar[ií]a|Padre|Señora?|Madre)\s+)+/i, '')))}</span></span><div class="vx-body"><h3 class="vx-tit"><a href="${u('banda/' + b.slug + '/')}"${tLargo(b.nombre)}>${esc(b.nombre)}</a></h3>${meta ? `<p class="vx-meta">${meta}</p>` : ''}${acomp}${pie ? `<p class="vx-pie">${pie}</p>` : ''}</div></li>`;
}
function pageDirBandas() {
  const tipos = [...new Set(D.bandas.map((b) => b.tipo))].sort();
  const items = [...D.bandas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((b, i) => entryBanda(b, i >= 50)).join(''); // is-mas: como en Hermandades (pageDirHerm)
  const nAcomp = D.bandas.reduce((s, b) => s + b.acompana.filter((a) => HERM[a.hermandad_slug]).length, 0);
  const nCap = new Set(D.bandas.flatMap((b) => b.acompana.map((a) => a.ciudad))).size;
  // Por tipo: cuántas hay y la que más cofradías acompaña de cada tipo
  const porTipo = tipos.map((t) => { const bs = D.bandas.filter((b) => b.tipo === t); const top = [...bs].sort((x, y) => new Set(y.acompana.map((a) => a.hermandad_slug)).size - new Set(x.acompana.map((a) => a.hermandad_slug)).size || x.nombre.localeCompare(y.nombre, 'es'))[0]; return { t, n: bs.length, top }; }).sort((x, y) => y.n - x.n);
  const body = `<header class="nx-head vx-head"><div class="nx-head-in"><h1 class="oc-title nx-title">Bandas</h1><p class="nx-lead">Cornetas y tambores, agrupaciones musicales y bandas de música que acompañan a las hermandades.</p><p class="nx-pulso"><span><b>${D.bandas.length}</b> formaciones</span><span><b>${nAcomp}</b> acompañamientos</span><span><b>${nCap}</b> capitales</span></p></div></header>
<section class="nx-caps vx-tipos" aria-labelledby="vx-tipos-t"><h2 class="nx-h" id="vx-tipos-t">Por tipo</h2><ul>${porTipo.map(({ t, n, top }) => `<li class="nx-cap vida-entra" style="--c:var(--nazareno)"><button type="button" class="nx-cap-nombre" data-filtro-tipo="${slugify(t)}" aria-label="Ver las ${n} formaciones de tipo ${esc(t)}"><span>${esc(t)}</span><b>${n}</b></button>${top ? `<h3 class="nx-cap-tit"><a class="nx-a" href="${u('banda/' + top.slug + '/')}">${esc(top.nombre)}</a></h3><p class="nx-meta"><span class="nx-src">${esc(top.localidad || '')}</span></p>` : ''}</li>`).join('')}</ul></section>
<h2 class="nx-h vx-todas" id="todas">Todas las formaciones</h2>${dirFilters(false, tipos, D.bandas.length, true, 'Nombre, localidad, hermandad…')}<h2 class="oc-sr">Resultados</h2><ul class="oc-entries vx-grid" data-dir>${items}</ul>${dirMore}${dirEmpty}`;
  write('bandas/index.html', layout({ title: 'Bandas', desc: 'Bandas de cornetas y tambores, agrupaciones musicales y bandas de música que acompañan a las hermandades andaluzas.', body, path: 'bandas/', active: 'bandas/', crumbs: [['Portada', u()], ['Bandas', '']] }));
}
// Época de un imaginero: el siglo de su madurez (nacimiento + 30) o, si no hay fechas de vida, el del primer año de sus obras
const ROMANO = { 15: 'XV', 16: 'XVI', 17: 'XVII', 18: 'XVIII', 19: 'XIX', 20: 'XX', 21: 'XXI' };
function sigloImag(i) {
  const v = String(i.vida || ''), y = +(v.match(/\d{4}/) || [])[0];
  let a = y ? (/^n\./.test(v) ? y + 30 : y + 30) : 0;
  if (!a) { const ys = i.obras.map((o) => +(String(o.detalle || '').match(/\b(1[4-9]\d\d|20[0-2]\d)\b/) || [])[1]).filter(Boolean).sort((p, q) => p - q); a = ys[0] || 0; }
  const s = a ? Math.min(21, Math.floor((a - 1) / 100) + 1) : 0;
  return s && ROMANO[s] ? 'Siglo ' + ROMANO[s] : 'Sin datar';
}
const capPrincipal = (i) => { const n = {}; for (const o of i.obras) { const h = HERM[o.hermandad_slug]; if (h) n[h.ciudad] = (n[h.ciudad] || 0) + 1; } return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || i.ciudades[0] || ''; };
function entryImag(i, mas = false) {
  const cp = capPrincipal(i), col = CAP[cp] ? CAP[cp].color : '', siglo = sigloImag(i);
  const meta = [i.vida ? `<span class="vx-autor">${esc(i.vida)}</span>` : '', siglo !== 'Sin datar' ? `<span class="nx-tema">${esc(siglo)}</span>` : ''].join('');
  const obra = i.obras[0] ? `<p class="vx-ded">${plural(i.obras.length, 'obra', 'obras')}: <b>${esc(String(i.obras[0].titular).split(',')[0])}</b>${i.obras.length > 1 ? ' y más' : ''}</p>` : '';
  const pie = i.ciudades.map(cityTag).join('') + (i.escuela ? `<span class="vx-play is-rep">${esc(i.escuela.replace(/\s*\(.*\)$/, ''))}</span>` : '');
  return `<li class="oc-entry vx-m${mas ? ' is-mas' : ''}" data-q="${esc(norm(i.nombre + ' ' + i.escuela + ' ' + i.obras.map((o) => o.titular + ' ' + o.hermandad).join(' ')))}" data-ciudad="${i.ciudades.join(' ')}" data-tipo="${slugify(siglo)}"><span class="vx-sello" aria-hidden="true"${col ? ` style="--c:${col}"` : ''}><span>${esc(inicialesM(i.nombre))}</span></span><div class="vx-body"><h3 class="vx-tit"><a href="${u('imaginero/' + i.slug + '/')}"${tLargo(i.nombre)}>${esc(i.nombre)}</a></h3>${meta ? `<p class="vx-meta">${meta}</p>` : ''}${obra}${pie ? `<p class="vx-pie">${pie}</p>` : ''}</div></li>`;
}
function pageDirImag() {
  const lista = [...D.imagineros].sort((a, b) => b.obras.length - a.obras.length || a.nombre.localeCompare(b.nombre, 'es'));
  const items = lista.map((x, k) => entryImag(x, k >= 50)).join(''); // is-mas: como en Hermandades (pageDirHerm)
  const nObras = D.imagineros.reduce((s, i) => s + i.obras.length, 0);
  const nCap = new Set(D.imagineros.flatMap((i) => i.ciudades)).size;
  // Por siglo: cuántos hay y el de más obra de cada uno
  const orden = ['Siglo XV', 'Siglo XVI', 'Siglo XVII', 'Siglo XVIII', 'Siglo XIX', 'Siglo XX', 'Siglo XXI', 'Sin datar'];
  const siglos = orden.map((t) => { const is = lista.filter((i) => sigloImag(i) === t); return { t, n: is.length, top: is[0] }; }).filter((x) => x.n);
  const body = `<header class="nx-head vx-head"><div class="nx-head-in"><h1 class="oc-title nx-title">Imagineros</h1><p class="nx-lead">Los escultores de las imágenes que procesionan: su época, su escuela y sus obras en las ocho capitales.</p><p class="nx-pulso"><span><b>${D.imagineros.length}</b> imagineros</span><span><b>${nObras}</b> obras</span><span><b>${nCap}</b> capitales</span></p></div></header>
<section class="nx-caps vx-tipos" aria-labelledby="vx-siglos-t"><h2 class="nx-h" id="vx-siglos-t">Por época</h2><ul>${siglos.map(({ t, n, top }) => `<li class="nx-cap vida-entra" style="--c:var(--nazareno)"><button type="button" class="nx-cap-nombre" data-filtro-tipo="${slugify(t)}" aria-label="Ver los ${n} imagineros de ${esc(t.toLowerCase())}"><span>${esc(t)}</span><b>${n}</b></button>${top ? `<h3 class="nx-cap-tit"><a class="nx-a" href="${u('imaginero/' + top.slug + '/')}">${esc(top.nombre)}</a></h3><p class="nx-meta"><span class="nx-src">${plural(top.obras.length, 'obra', 'obras')}</span>${top.vida ? `<span>${esc(top.vida)}</span>` : ''}</p>` : ''}</li>`).join('')}</ul></section>
<h2 class="nx-h vx-todas" id="todas">Todos los imagineros</h2>${dirFilters(false, siglos.map((x) => x.t), D.imagineros.length, false, 'Nombre, obra, hermandad…', 'Época')}<h2 class="oc-sr">Resultados</h2><ul class="oc-entries vx-grid" data-dir>${items}</ul>${dirMore}${dirEmpty}`;
  write('imagineros/index.html', layout({ title: 'Imagineros', desc: 'Los escultores e imagineros de la Semana Santa andaluza: su época, su escuela y sus obras en las ocho capitales.', body, path: 'imagineros/', active: 'imagineros/', crumbs: [['Portada', u()], ['Imagineros', '']] }));
}
// iCalendar: un archivo con todo lo próximo y uno por capital. Hora de Madrid; sin hora = acto de día completo.
// Los títulos y notas vienen de fuentes externas: se eliminan saltos de línea y caracteres de control antes de escapar, para que no puedan añadir líneas al .ics.
const icsEsc = (t) => String(t || '').replace(/\r\n|\r|\n/g, '\\n').replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '').replace(/\\(?!n)/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');
// Plegado a 75 octetos (RFC 5545) sin partir caracteres con tilde.
const icsFold = (l) => { const out = []; let cur = '', bytes = 0; for (const ch of l) { const b = Buffer.byteLength(ch); if (bytes + b > 75) { out.push(cur); cur = ' '; bytes = 1; } cur += ch; bytes += b; } out.push(cur); return out.join('\r\n'); };
function icsDe(eventos, nombre) {
  const sello = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ocho Capitales//Agenda cofrade//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(nombre), 'X-WR-TIMEZONE:Europe/Madrid', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'BEGIN:VTIMEZONE', 'TZID:Europe/Madrid', 'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'END:VTIMEZONE'];
  for (const e of eventos) {
    const dia = e.fecha.replace(/-/g, '');
    const uid = slugify(e.fecha + '-' + e.ciudad + '-' + e.titulo).slice(0, 80) + '@' + (SITE ? SITE.replace(/^https?:\/\//, '') : 'ocho-capitales');
    L.push('BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + sello);
    if (e.hora) { const [hh, mm] = e.hora.split(':'); const fin = String(Math.min(23, +hh + 1)).padStart(2, '0'); L.push('DTSTART;TZID=Europe/Madrid:' + dia + 'T' + hh + mm + '00', 'DTEND;TZID=Europe/Madrid:' + dia + 'T' + fin + mm + '00'); }
    else { const sig = new Date(Date.parse(e.fecha + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, ''); L.push('DTSTART;VALUE=DATE:' + dia, 'DTEND;VALUE=DATE:' + sig); }
    L.push('SUMMARY:' + icsEsc(e.titulo), 'LOCATION:' + icsEsc(CAP[e.ciudad] ? CAP[e.ciudad].nombre : ''));
    const desc = [e.nota, e.fuentes ? 'Fuente: ' + e.fuentes.map((f) => f.medio + ' ' + f.url).join(' · ') : '', e.verificado || e.pendiente ? '' : 'Acto detectado automáticamente: confirma el horario con la hermandad.'].filter(Boolean).join('\n');
    if (desc) L.push('DESCRIPTION:' + icsEsc(desc));
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}
function escribeIcs() {
  const N = madridNow(); const hoy = isoDay(Date.UTC(N.y, N.m - 1, N.d));
  const desde = isoDay(Date.parse(hoy + 'T12:00:00Z') - 14 * 864e5);
  const EV = agenda().filter((e) => e.tipo !== 'liturgico' && e.fecha >= desde);
  fs.writeFileSync(path.join(DIST, 'agenda.ics'), icsDe(EV, 'Ocho Capitales: agenda cofrade'));
  for (const c of D.capitales) fs.writeFileSync(path.join(DIST, 'agenda-' + c.slug + '.ics'), icsDe(EV.filter((e) => e.ciudad === c.slug), 'Ocho Capitales: ' + c.nombre));
}
// Los actos que pinta /calendario/, para el paquete de la app (los guarda pageCalendario, los lee paqueteApp)
let CALENDARIO_APP = [];
function pageCalendario() {
  const EV = agenda();
  CALENDARIO_APP = EV;
  const N = madridNow();
  const today = isoDay(Date.UTC(N.y, N.m - 1, N.d));
  const EVD = EV.map((e) => ({ f: e.fecha, t: e.tipo, g: GRUPO_DE[e.tipo], n: e.titulo, c: e.ciudad, o: e.nota || '', u: e.fuentes ? e.fuentes[0].url : '', m: e.fuentes ? e.fuentes.map((x) => x.medio).join(', ') : '', ...(e.hora ? { hr: e.hora } : {}), ...(hermDeEvento(e) ? { h: hermDeEvento(e), hn: HERM[hermDeEvento(e)].nombre, hu: u('hermandad/' + hermDeEvento(e) + '/') } : {}), ...(e.verificado ? { v: 1 } : {}) }));
  const data = JSON.stringify(EVD).replace(/</g, '\\u003c');
  // la lista de próximos, con el MISMO marcado que pinta site.js (item() de la agenda): al rehacerla nada cambia de alto y no
  // hay salto de diseño (CLS 0,15 en el móvil cuando el servidor la pintaba sin hora, hermandad ni «Añadir al calendario»)
  const itemCal = ({ e, fin, dias }) => {
    const city = e.c ? `<span class="oc-city" style="--c:${CAP[e.c] ? CAP[e.c].color : 'var(--primary)'}">${esc(CAP[e.c] ? CAP[e.c].nombre : e.c)}</span>` : '<span>Todas las capitales</span>';
    const title = e.u ? `<a href="${esc(e.u)}" target="_blank" rel="nofollow noopener noreferrer">${esc(e.n)}<span class="oc-sr"> (abre ${esc(e.m)})</span></a>` : esc(e.n);
    return `<li class="oc-ev"${e.c && CAP[e.c] ? ` style="--c:${CAP[e.c].color}"` : ''}>${sello(e.f, fin)}<div class="oc-ev-body"><p class="oc-ev-meta"><span class="oc-ev-tipo is-${e.g}">${esc(TIPOS[e.t] || e.t)}</span>${city}${e.v ? '<span class="oc-ev-ok">Confirmado</span>' : ''}${e.hr ? `<span class="oc-ev-hora">${esc(e.hr)} h</span>` : ''}</p><p class="oc-ev-title">${title}</p>${e.hn ? `<p class="oc-ev-note">Hermandad: <a href="${esc(e.hu)}">${esc(e.hn)}</a></p>` : ''}${e.o ? `<p class="oc-ev-note">${esc(e.o)}</p>` : ''}<p class="oc-ev-note"><button class="oc-textbtn" type="button" data-ics="${dias.map((x) => EVD.indexOf(x)).join(',')}">Añadir al calendario</button></p></div></li>`;
  };
  const proximosH = agrupaDias(EVD.filter((e) => e.f >= today), ['f', 'n', 'c', 't', 'hr']).slice(0, 14).map(itemCal).join('');
  // el mes de hoy, también con el marcado de site.js (renderMonth): la rejilla vacía crecía al pintarla y empujaba la lista (CLS)
  const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mesY = +today.slice(0, 4), mesM = +today.slice(5, 7) - 1, mesTit = MESES_L[mesM].charAt(0).toUpperCase() + MESES_L[mesM].slice(1) + ' ' + mesY;
  const mesH = (() => {
    const pad = (n) => (n < 10 ? '0' : '') + n, dotC = (g) => (g === 'liturgico' || g === 'salidas' || g === 'cultos' ? g : 'otros');
    const lead = (new Date(Date.UTC(mesY, mesM, 1)).getUTCDay() + 6) % 7, dias = new Date(Date.UTC(mesY, mesM + 1, 0)).getUTCDate(), porDia = {};
    EVD.forEach((e) => { (porDia[e.f] = porDia[e.f] || []).push(e); });
    let h = ''; for (let i = 0; i < lead; i++) h += '<span class="oc-mday is-blank" aria-hidden="true"></span>';
    for (let d = 1; d <= dias; d++) {
      const k = mesY + '-' + pad(mesM + 1) + '-' + pad(d), evs = porDia[k] || [], gr = []; evs.forEach((e) => { const c = dotC(e.g); if (gr.indexOf(c) === -1) gr.push(c); });
      const label = d + ' de ' + MESES_L[mesM] + (evs.length ? ', ' + evs.length + (evs.length === 1 ? ' evento' : ' eventos') : ', sin eventos');
      h += '<button type="button" class="oc-mday' + (k === today ? ' is-today' : '') + (evs.length ? ' has-ev' : '') + '" data-day="' + k + '" aria-label="' + label + '" aria-pressed="false"' + (evs.length ? '' : ' disabled') + '><span>' + d + '</span><i class="oc-dots">' + gr.slice(0, 3).map((g) => '<b class="oc-dot is-' + g + '"></b>').join('') + '</i></button>';
    }
    return h;
  })();
  const porVenir = EV.filter((e) => e.fecha >= today);
  const body = `<header class="nx-head vx-head cx-head" data-head-capital><div class="nx-head-in"><h1 class="oc-title nx-title">Calendario cofrade</h1><p class="nx-lead">La agenda de cultos, salidas y actos de las ocho capitales, y el orden de paso de cada jornada de la Semana Santa.</p><p class="nx-pulso"><span><b>${mil(porVenir.length)}</b> actos por venir</span>${porVenir.some((e) => e.verificado) ? `<span><b>${mil(porVenir.filter((e) => e.verificado).length)}</b> confirmados</span>` : ''}<span><b>${D.capitales.length}</b> capitales</span></p></div></header>
<section class="cx-agenda" aria-labelledby="agenda-titulo" data-agenda data-hoy="${today}">
  <h2 class="oc-sr" id="agenda-titulo">Agenda cofrade</h2>
  <div class="cx-filtros">
    <div class="cx-filtro"><span class="cx-etq" id="ag-tipo-l">Tipo</span><ul class="nx-chips" aria-labelledby="ag-tipo-l" data-agenda-tipo>${GRUPOS.map(([v, l], i) => `<li><button type="button" data-v="${v}" aria-pressed="${i === 0}">${l}</button></li>`).join('')}</ul></div>
    <div class="cx-filtro"><span class="cx-etq" id="ag-ciudad-l">Capital</span><ul class="nx-chips" aria-labelledby="ag-ciudad-l" data-agenda-ciudad><li><button type="button" data-v="" aria-pressed="true">Todas</button></li>${D.capitales.map((c) => `<li><button type="button" data-v="${c.slug}" aria-pressed="false" style="--c:${c.color}"><i></i>${esc(c.nombre)}</button></li>`).join('')}</ul></div>
  </div>
  <div class="cx-rejilla">
    <div class="cx-mes" data-month hidden>
      <div class="cx-mes-nav"><button class="oc-iconbtn" type="button" data-month-prev aria-label="Mes anterior">${icon('back')}</button><p class="cx-mes-tit" data-month-title aria-live="polite">${mesTit}</p><button class="oc-iconbtn" type="button" data-month-next aria-label="Mes siguiente">${icon('arrow')}</button></div>
      <div class="oc-month-week" aria-hidden="true"><span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
      <div class="oc-month-days" data-month-days>${mesH}</div>
      <p class="oc-month-legend"><span><i class="oc-dot is-liturgico"></i>Litúrgico</span><span><i class="oc-dot is-salidas"></i>Procesiones</span><span><i class="oc-dot is-cultos"></i>Cultos</span><span><i class="oc-dot is-otros"></i>Conciertos y anuncios</span></p>
    </div>
    <div class="cx-lista">
      <div class="cx-lista-cab"><h3 class="nx-h" data-agenda-list-title>Próximos eventos</h3><button class="oc-textbtn" type="button" data-agenda-reset hidden>Ver próximos</button></div>
      <ol class="oc-evs" data-agenda-list>${proximosH}</ol>
      <p class="oc-empty" data-agenda-empty hidden>No hay eventos con esos filtros en estas fechas.</p>
      <p class="hy-nota">Las fechas litúrgicas se calculan a partir de la Pascua. Los actos pueden cambiar: antes de ir, confírmalo con la hermandad.</p>
    </div>
  </div>
  <div class="cx-suscribe"><h3>Llévatela a tu calendario</h3><p>Suscríbete y tu móvil se actualizará solo con los nuevos actos. En Google Calendar: «Otros calendarios» → «Desde URL» y pega el enlace. En iPhone o Mac: Ajustes → Calendario → Cuentas → Añadir calendario suscrito.</p><ul class="cx-ics"><li><a class="is-toda" href="${u('agenda.ics')}" download>Toda la agenda</a></li>${D.capitales.filter((c) => porVenir.some((e) => e.ciudad === c.slug)).map((c) => `<li><a href="${u('agenda-' + c.slug + '.ics')}" download style="--c:${c.color}"><i></i>${esc(c.nombre)}</a></li>`).join('')}</ul></div>
  <script type="application/json" id="oc-eventos">${data}</script>
  <script type="application/json" id="oc-tipos">${JSON.stringify(TIPOS)}</script>
</section>
<section class="cx-orden" aria-labelledby="orden-de-paso"><h2 class="nx-h" id="orden-de-paso">Orden de paso por capital</h2>
${avisoHorarios()}
<p class="hy-nota">Según la última configuración documentada. Consulta siempre los horarios oficiales del año.</p>
<div class="cx-captabs" role="tablist" aria-label="Capital" data-cal-tabs>${D.capitales.map((c, i) => `<a role="tab" id="caltab-${c.slug}" href="#cal-${c.slug}" aria-controls="cal-${c.slug}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-city="${c.slug}" style="--c:${c.color}"><i></i>${esc(c.nombre)}</a>`).join('')}</div>
${D.capitales.map((c, i) => { const dias = byDay(conSalidas(hermsOf(c.slug))); return `<section class="cx-cap" id="cal-${c.slug}" role="tabpanel" aria-labelledby="caltab-${c.slug}" data-cal${i === 0 ? '' : ' hidden'} style="--c:${c.color}"><h3 class="hy-cap-nombre cx-cap-nombre"><a href="${u('semana-santa/' + c.slug + '/')}">Semana Santa de ${esc(c.nombre)}</a><span><b>${dias.length}</b> ${dias.length === 1 ? 'jornada' : 'jornadas'}</span></h3>${notaCarrera(dias.flatMap(([, list]) => list))}<div class="cx-dias">${dias.map(([d, list]) => `<section class="cx-dia"><h4>${esc(d)}<span>${list.length}</span></h4><ol class="hy-paso">${list.map((h) => filaPaso(h)).join('')}</ol></section>`).join('')}</div></section>`; }).join('')}</section>`;
  // Datos estructurados solo para los actos confirmados (los detectados pueden cambiar de hora o no celebrarse).
  const offMadrid = (f) => { const p = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Madrid', timeZoneName: 'shortOffset' }).formatToParts(new Date(f + 'T12:00:00Z')).find((x) => x.type === 'timeZoneName').value; const m = p.match(/([+-])(\d+)/); return m ? m[1] + m[2].padStart(2, '0') + ':00' : '+01:00'; };
  const eventLd = EV.filter((e) => e.verificado && e.fecha >= today).map((e) => ({ '@context': 'https://schema.org', '@type': 'Event', name: e.titulo, startDate: e.hora ? e.fecha + 'T' + e.hora + ':00' + offMadrid(e.fecha) : e.fecha, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: CAP[e.ciudad].nombre, address: { '@type': 'PostalAddress', addressLocality: CAP[e.ciudad].nombre, addressRegion: 'Andalucía', addressCountry: 'ES' } }, description: e.nota || undefined, isAccessibleForFree: true, url: abs('calendario/') }));
  write('calendario/index.html', layout({ jsonld: eventLd.length ? eventLd : null, title: 'Calendario cofrade', desc: 'Agenda cofrade de las ocho capitales andaluzas: Cuaresma, Semana Santa, salidas extraordinarias, vía crucis, cultos, conciertos y pregones, y el orden de paso de cada jornada.', body, path: 'calendario/', active: 'calendario/', crumbs: [['Portada', u()], ['Calendario', '']] }));
}
function pageBuscar() {
  const accesos = [['hermandades/', 'Hermandades', D.hermandades.length], ['bandas/', 'Bandas', D.bandas.length], ['marchas/', 'Marchas', MARCHAS.length], ['imagineros/', 'Imagineros', D.imagineros.length], ['calendario/', 'Calendario', 'Cultos, salidas y actos'], ['noticias/', 'Noticias', 'Cada mañana a las 7']];
  const body = `<header class="nx-head vx-head sx-head" data-head-capital><div class="nx-head-in"><h1 class="oc-title nx-title">Buscar</h1><p class="nx-lead">Hermandades, imágenes, imagineros, bandas, marchas y noticias de las ocho capitales. Da igual con o sin tildes.</p>
<form class="oc-searchform sx-form" role="search" data-search-page action="${u('buscar/')}"><label class="oc-label" for="q-page">Hermandad, imagen, imaginero, banda, capital o noticia</label><div class="oc-searchform-row"><input id="q-page" name="q" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"><button class="oc-btn" type="submit" aria-label="Buscar">${icon('search')}<span>Buscar</span></button></div></form></div></header>
<div class="oc-search-results is-page sx-results" data-search-page-results aria-live="polite"></div>
<section class="oc-explora sx-explora" aria-labelledby="explora-t"><h2 class="nx-h" id="explora-t">Explora</h2>
<ul class="oc-explora-caps">${D.capitales.map((c, i) => `<li style="--i:${i}"><a href="${capHref(c)}" style="--c:${c.color}"><img src="${u('assets/plates/colgadura-' + c.slug + '.webp')}" alt="" width="265" height="971" loading="lazy" decoding="async"><span>${esc(c.nombre)}</span></a></li>`).join('')}</ul>
<ul class="sx-dir">${accesos.map(([h, l, n]) => `<li><a href="${u(h)}"><span class="sx-dir-nombre">${l}</span>${typeof n === 'number' ? `<b>${mil(n)}</b>` : `<small>${n}</small>`}${icon('arrow')}</a></li>`).join('')}</ul>
</section>`;
  write('buscar/index.html', layout({ title: 'Buscar', desc: 'Buscador de hermandades, imágenes, imagineros, bandas, marchas y noticias de la Semana Santa andaluza.', body, path: 'buscar/', crumbs: [['Portada', u()], ['Buscar', '']] }));
}
function datosSemanaSanta() {
  const N = madridNow(); const hoy = Date.UTC(N.y, N.m - 1, N.d);
  let y = N.y; if (hoy > easter(y) + 864e5) y++;
  const P = easter(y); const dias = {};
  for (const sl of SLOTS) for (const d of sl.dias) dias[d] = isoDay(P + sl.off * 864e5);
  dias['Viernes de Dolores'] = isoDay(P - 9 * 864e5); dias['Sábado de Pasión'] = isoDay(P - 8 * 864e5);
  return { anio: y, dias, herms: Object.fromEntries(D.hermandades.map((h) => [h.slug, { d: h.dia, o: h.orden, c: h.ciudad }])), ciudades: Object.fromEntries(D.capitales.map((c) => [c.slug, c.nombre])) };
}
function pageFavoritos() {
  const body = `<header class="nx-head vx-head fv-head" data-head-capital><div class="nx-head-in"><h1 class="oc-title nx-title">Mis favoritos</h1><p class="nx-lead">Tus hermandades, bandas, imagineros y capitales, a mano. Se guardan solo en este dispositivo, sin registro.</p><p class="nx-pulso" data-fav-pulso role="status" hidden><span><b data-fav-n>0</b> <em data-fav-n-txt>guardados</em></span></p></div></header><noscript><p class="oc-note">Los favoritos necesitan JavaScript.</p></noscript>
<ul class="oc-entries fv-lista" data-fav-list></ul>
<section class="oc-miss" data-mi-ss hidden><h2 class="nx-h">Mi Semana Santa</h2><p class="hy-nota">Tus hermandades guardadas, ordenadas por jornada. Descarga el calendario para tener cada salida en tu móvil (el horario exacto se añade cuando se publica).</p><ol class="oc-evs" data-mi-ss-list></ol><p><button class="oc-btn" type="button" data-mi-ss-ics>Descargar mi Semana Santa</button></p><script type="application/json" id="oc-ss">${JSON.stringify(datosSemanaSanta()).replace(/</g, '\\u003c')}</script></section>
<div class="fv-vacio" data-fav-empty><span class="fv-sello">${icon('star')}</span><h2>Aún no has guardado nada</h2>
<ol class="fv-pasos"><li>Abre la ficha de una hermandad, banda, imaginero o capital.</li><li>Pulsa «Guardar».</li><li>Aquí la tendrás siempre. Tus hermandades aparecen con su fecha, listas para tu calendario.</li></ol>
<ul class="fv-acc"><li><a class="is-toda" href="${u('hermandades/')}">Explorar hermandades${icon('arrow')}</a></li><li><a href="${u('bandas/')}">Bandas</a></li><li><a href="${u('imagineros/')}">Imagineros</a></li></ul></div>`;
  write('favoritos/index.html', layout({ title: 'Mis favoritos', desc: 'Tus hermandades, bandas e imagineros guardados.', body, path: 'favoritos/', crumbs: [['Portada', u()], ['Mis favoritos', '']] }));
}
function pageColabora() {
  // destino del formulario: Web3Forms si hay clave; con FORMULARIO_DESTINO=api, la función /api/sugerencias de Cloudflare (D1)
  const destino = process.env.FORMULARIO_DESTINO === 'api' ? 'api' : FORM_CLAVE ? 'web3forms' : '';
  const opc = (xs) => xs.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  const body = `<header class="nx-head vx-head cl-head" data-head-capital><div class="nx-head-in"><h1 class="oc-title nx-title">Colabora</h1><p class="nx-lead">Este portal se mejora con lo que sabe la gente cofrade. Si algo está mal o falta, cuéntanoslo aquí: no hace falta registrarse. Cada aportación se revisa con su fuente antes de publicarla.</p></div></header>
<div class="cl-rejilla">
<form class="oc-colabora-form" data-colabora data-destino="${destino}"${FORM_CLAVE ? ` data-clave="${esc(FORM_CLAVE)}"` : ''} novalidate>
  <h2 class="nx-h">Tu aportación</h2>
  <p class="oc-note" data-pagina-aviso hidden>Sobre la página <span></span></p>
  <div class="oc-colabora-fila">
    <div class="oc-field"><label for="c-tipo">Qué quieres enviar</label><select id="c-tipo" name="tipo">${opc([['Corrección', 'Una corrección'], ['Dato nuevo', 'Un dato nuevo'], ['Foto', 'Una foto o su enlace'], ['Otra cosa', 'Otra cosa']])}</select></div>
    <div class="oc-field"><label for="c-capital">Capital</label><select id="c-capital" name="capital"><option value="">General o varias</option>${D.capitales.map((x) => `<option value="${x.slug}">${esc(x.nombre)}</option>`).join('')}</select></div>
  </div>
  <div class="oc-field"><label for="c-herm">Hermandad, banda o página <small>(opcional)</small></label><input id="c-herm" name="hermandad" maxlength="120" autocomplete="off" list="c-herms"><datalist id="c-herms">${D.hermandades.map((h) => `<option value="${esc(h.nombre)}">`).join('')}</datalist></div>
  <div class="oc-field"><label for="c-msg">Qué quieres contarnos</label><textarea id="c-msg" name="mensaje" maxlength="2000" required placeholder="Qué hay que corregir o añadir. Cuanto más concreto, mejor."></textarea></div>
  <div class="oc-colabora-fila">
    <div class="oc-field"><label for="c-fuente">Enlace a la fuente <small>(opcional)</small></label><input id="c-fuente" name="fuente" type="url" inputmode="url" maxlength="300" placeholder="https://"><small>Web de la hermandad, prensa o redes oficiales.</small></div>
    <div class="oc-field"><label for="c-correo">Tu correo, si quieres respuesta <small>(opcional)</small></label><input id="c-correo" name="correo" type="email" maxlength="120" autocomplete="email"><small>Solo para contestarte. No se publica.</small></div>
  </div>
  <input type="hidden" name="pagina" value="">
  <div class="oc-trampa" aria-hidden="true"><label>No rellenar <input name="web" tabindex="-1" autocomplete="off"></label><input type="checkbox" name="botcheck" tabindex="-1"></div>
  <div><button class="oc-btn" type="submit">Enviar aportación${icon('arrow')}</button></div>
  <p class="oc-colabora-estado" data-estado role="status" aria-live="polite" tabindex="-1" hidden></p>
</form>
<aside class="cl-lado">
<section><h2 class="nx-h">Qué se puede aportar</h2>
<ul class="cl-lista"><li>Bandas que acompañan a cada paso este año (con el enlace del anuncio de la hermandad).</li><li>Cultos, traslados, rosarios y salidas extraordinarias con fecha y hora.</li><li>Marchas dedicadas: título, compositor, año y formación.</li><li>Hábito de nazareno, imagineros, fotos con licencia libre y datos históricos de una hermandad.</li></ul></section>
<section class="cl-revisa"><h2>Cómo se revisa</h2>
<p>Todo dato nuevo necesita una fuente que se pueda consultar. Los actos detectados automáticamente se muestran sin la marca «Confirmado» hasta que alguien comprueba el horario. Tu correo, si lo das, solo se usa para responderte.</p></section>
</aside>
</div>`;
  write('colabora/index.html', layout({ title: 'Colabora', desc: 'Cómo avisar de un error o aportar un dato a Ocho Capitales.', body, path: 'colabora/', head: `<script src="${u('assets/colabora.js')}?v=${HUELLA.colabora}" defer></script>`, crumbs: [['Portada', u()], ['Colabora', '']] }));
}
// ---------- Páginas legales (ORDEN-PULIDO-ESTETICO, 4-nov-2026) ----------
// Aviso legal, privacidad, cookies y contacto, según la LSSI y el RGPD. Solo se generan, y el pie solo las enlaza, cuando
// site/data/titular.json trae los datos que da Pablo: {nombre, correo, nif?, localidad?, analitica?}. Sin ese archivo no se publica nada legal.
// Cada frase va en lp(…) (párrafo), lpl(…) (párrafo con un enlace, el texto del enlace entre llaves) o ll(…) (punto de lista)
// y está registrada en tools/sources/textos-autor.json (tipo «web»): lo comprueba tools/comprobar-fuentes-textos.mjs.
// Describen solo lo que la web hace (comprobado en el código el 4-nov): sin cookies; Colabora por Web3Forms o, con
// FORMULARIO_DESTINO=api, por /api/sugerencias (mismo destino que pageColabora); almacenamiento local de favoritos, tema, capital,
// búsquedas y envíos; copia sin conexión y precarga; fotos de noticias desde su medio sin referer; YouTube y Spotify solo como
// enlaces. «analitica: true» enseña el párrafo de Cloudflare Web Analytics: ponerlo solo cuando el contador esté activo en la web
// publicada (el 4-nov no lo estaba).
const TITULAR = (() => { try { const t = JSON.parse(fs.readFileSync(path.join(DIR, 'data', 'titular.json'), 'utf8')); return t && t.nombre && t.correo ? t : null; } catch (e) { return null; } })();
const LEGALES = [['aviso-legal/', 'Aviso legal'], ['privacidad/', 'Política de privacidad'], ['cookies/', 'Política de cookies'], ['contacto/', 'Contacto']];
const lp = (t) => `<p>${esc(t)}</p>`;
const lpl = (t, href, fuera = false) => `<p>${esc(t).replace(/\{([^}]+)\}/, (_, a) => `<a href="${href}"${fuera ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`)}</p>`;
const ll = (t) => `<li>${esc(t)}</li>`;
function pagesLegales() {
  if (!TITULAR) return;
  const T = TITULAR, correo = `<a href="mailto:${esc(T.correo)}">${esc(T.correo)}</a>`;
  const formApi = process.env.FORMULARIO_DESTINO === 'api'; // el mismo interruptor que usa pageColabora()
  const quien = `<p><strong>${esc(T.nombre)}</strong>${T.nif ? `, NIF ${esc(T.nif)}` : ''}${T.localidad ? `, ${esc(T.localidad)}` : ''}. Correo de contacto: ${correo}.</p>`;
  const h2 = (t) => `<h2 class="oc-h2">${t}</h2>`;
  const pag = (rel, titulo, desc, inner) => write(rel + 'index.html', layout({ title: titulo, desc, path: rel, crumbs: [['Portada', u()], [titulo, '']],
    body: `<header class="oc-pagehead"><h1 class="oc-title">${titulo}</h1></header><div class="oc-prose oc-legaltxt">${inner}</div>` }));
  pag('aviso-legal/', 'Aviso legal', 'Quién está detrás de Ocho Capitales, de dónde salen sus datos y en qué condiciones se puede usar su contenido.', [
    h2('Titular de la web'), quien,
    lp('Ocho Capitales es una web informativa y gratuita sobre la Semana Santa de las ocho capitales andaluzas: qué sale cada día, recorridos, hermandades, bandas, marchas, imagineros y noticias. No vende nada y no pide registrarse.'),
    h2('De dónde salen los datos'),
    lp('Los datos de hermandades, horarios, recorridos y marchas se toman de fuentes públicas: consejos, agrupaciones y federaciones de hermandades, las propias hermandades, Wikipedia y catálogos de marchas. Cada dato lleva su fuente, que se puede consultar desde su ficha.'),
    lp('Los horarios y recorridos pueden cambiar. Si un dato no coincide con lo que publica la hermandad o su consejo, prevalece la información oficial. Las posiciones de los cortejos en el plano son estimaciones y se indican así.'),
    lpl('Si encuentras un error, puedes avisar desde {Colabora}.', u('colabora/')),
    h2('Noticias, imágenes y planos'),
    lp('Las noticias pertenecen a sus medios. Ocho Capitales muestra el titular, un extracto breve y la imagen de cada una, y enlaza siempre a la noticia original.'),
    lp('Las imágenes proceden de Wikimedia Commons, con su autor y su licencia, o las han cedido las propias hermandades, sus agrupaciones y consejos, o sus fotógrafos. Cada foto lleva su crédito.'),
    lpl('La lista completa está en {Créditos de imágenes}.', u('acerca/#imagenes')),
    lp('Los planos usan datos de OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL).'),
    h2('Propiedad intelectual'),
    lp('Los textos propios, el diseño, las ilustraciones (el nazareno, las colgaduras y los demás dibujos), los planos, la selección y el orden de los datos y el código de Ocho Capitales son de su titular y están protegidos por la Ley de Propiedad Intelectual.'),
    lp('Se pueden citar fragmentos breves con un enlace a la página de origen. Cualquier otro uso necesita permiso por escrito: copiar, reproducir, distribuir, transformar o publicar en otro sitio, total o parcialmente, los textos, el diseño, las ilustraciones o el código, o hacer una web o una aplicación que imite su aspecto.'),
    lp('El titular se reserva expresamente la minería de textos y datos y el uso del contenido para entrenar sistemas de inteligencia artificial (art. 67 del Real Decreto-ley 24/2021). Los buscadores, también los que responden con inteligencia artificial, sí pueden consultar la web para contestar a quien les pregunta. Esta reserva también figura de forma legible por máquinas en robots.txt y en las cabeceras de la web.'),
    lp('Los textos basados en Wikipedia mantienen su licencia, CC BY-SA 4.0; los datos de OpenStreetMap, la ODbL, y las imágenes de terceros, la suya.'),
    h2('Enlaces a otras webs'),
    lp('Ocho Capitales enlaza a medios, hermandades y otras webs. No controla su contenido ni responde de él.'),
    h2('Ley aplicable'),
    lp('Esta web se rige por la ley española.'),
  ].join(''));
  pag('privacidad/', 'Política de privacidad', 'Qué datos personales trata Ocho Capitales, para qué y cómo ejercer tus derechos.', [
    h2('Responsable'), quien,
    lp('Ocho Capitales no tiene cuentas de usuario y no pide registrarse. Solo trata datos personales en los casos que se explican aquí.'),
    h2('Formulario de Colabora'),
    lp('Si envías una aportación, se recoge lo que escribes en el formulario: qué quieres enviar, la capital, la hermandad o página, el mensaje y el enlace a la fuente. Tu correo, solo si lo das.'),
    lp('Se usa para revisar la aportación y, si dejaste tu correo, para contestarte. El correo no se publica.'),
    lp('La base legal es tu consentimiento, que das al enviar el formulario. Puedes retirarlo cuando quieras escribiendo al correo de contacto.'),
    // Web3Forms, según su política de privacidad (web3forms.com/privacy, leída el 4-nov-2026): opera desde la India, usa AWS,
    // Cloudflare y Hetzner, transfiere desde el EEE con cláusulas contractuales tipo y borra cada envío a los tres años como máximo.
    ...(formApi ? [
      lp('El formulario se guarda en Cloudflare, que aloja la web. Para evitar envíos repetidos se guarda también una huella cifrada de la dirección IP, que cambia cada día y no permite saber cuál era.'),
      lp('Los mensajes se guardan solo el tiempo necesario para revisarlos y responder.'),
    ] : [
      lp('El formulario no lo guarda Ocho Capitales: lo envía Web3Forms, una plataforma externa que hace llegar el mensaje por correo al titular. Los detalles están en el apartado siguiente.'),
      lp('Ocho Capitales usa los mensajes solo el tiempo necesario para revisarlos y responder.'),
    ]),
    ...(T.analitica ? [h2('Visitas'), lp('Para saber cuántas visitas recibe, la web usa Cloudflare Web Analytics, que las cuenta de forma agregada, sin cookies y sin identificar a quien visita.')] : []),
    h2('Plataformas externas'),
    lp('Para funcionar, la web se apoya en estas plataformas de otras empresas:'),
    `<ul>${[
      ...(formApi ? [] : [ll('Web3Forms, para enviar los mensajes del formulario de Colabora;')]),
      ll('Cloudflare Pages, que aloja la web y entrega sus páginas;'),
      ll('los medios de comunicación, desde cuya web se cargan algunas fotos de noticias;'),
      ll('YouTube y Spotify, solo como enlaces que abres tú.'),
    ].join('')}</ul>`,
    ...(formApi ? [] : [
      lpl('Web3Forms opera desde la India y usa proveedores como Amazon Web Services, Cloudflare y Hetzner, que pueden tratar los datos fuera de la Unión Europea. Para esas transferencias aplica las cláusulas contractuales tipo de la Comisión Europea, según su {política de privacidad}.', 'https://web3forms.com/privacy', true),
      lp('Web3Forms conserva cada envío un máximo de tres años y después lo borra.'),
    ]),
    lp('Cloudflare Pages, como cualquier servidor, recibe la dirección IP de tu dispositivo para poder enviarte las páginas.'),
    lp('Las fotos de algunas noticias se cargan directamente desde la web de su medio, que recibe así la dirección IP de tu dispositivo. Ocho Capitales no le dice desde qué página llegas.'),
    lp('Los enlaces a YouTube, Spotify y otras webs solo se abren si los pulsas: no hay vídeos incrustados.'),
    h2('Tus derechos'),
    lp('Puedes pedir el acceso, la rectificación o la supresión de tus datos, y la limitación de su tratamiento o oponerte a él, escribiendo al correo de contacto.'),
    lpl('Si crees que no se han atendido bien, puedes reclamar ante la {Agencia Española de Protección de Datos}.', 'https://www.aepd.es/', true),
  ].join(''));
  pag('cookies/', 'Política de cookies', 'Ocho Capitales no usa cookies. Qué guarda en tu navegador para que funcionen las opciones que eliges.', [
    lp('Ocho Capitales no usa cookies: ni propias ni de terceros, ni para medir visitas ni para publicidad.'),
    lp('Para que funcionen algunas opciones que eliges tú, la web guarda pequeños datos en tu propio navegador, nunca en un servidor:'),
    `<ul>${[
      ll('tus favoritos: hermandades, bandas, imagineros o capitales;'),
      ll('el tema claro u oscuro;'),
      ll('la capital que eliges;'),
      ll('tus últimas búsquedas;'),
      ll('cuántas aportaciones has enviado hoy desde Colabora, para evitar envíos repetidos;'),
      ll('si ya has visto el saludo de erCuñao y las animaciones de entrada de la portada, para no repetirlos durante la visita.'),
    ].join('')}</ul>`,
    lp('Además, guarda una copia de las páginas que visitas, y de algunas que estás a punto de abrir, para que carguen antes y se puedan abrir sin conexión.'),
    lp('Nada de esto sirve para identificarte ni se comparte con nadie. Como es necesario para lo que tú pides, no requiere consentimiento (artículo 22.2 de la LSSI).'),
    lp('Puedes borrarlo cuando quieras desde la configuración de tu navegador, borrando los datos de este sitio.'),
  ].join(''));
  pag('contacto/', 'Contacto', 'Cómo escribir a Ocho Capitales.', [
    lp('Para cualquier consulta sobre Ocho Capitales, escribe a:'), `<p>${correo}</p>`,
    lp('Para corregir un dato o enviar una foto o una fuente, mejor desde Colabora: así llega con todo lo necesario para revisarlo.'),
    `<p><a class="oc-btn is-quiet" href="${u('colabora/')}">Ir a Colabora${icon('arrow')}</a></p>`,
  ].join(''));
}

function pageAcerca() {
  const imgs = D.hermandades.filter((h) => h.imagen).map((h) => `<li><a href="${u('hermandad/' + h.slug + '/')}">${esc(conCap(h.nombre, CAP[h.ciudad].nombre))}</a>: ${credit(h.imagen)}</li>`).join('') + D.capitales.filter((c) => c.imagen).map((c) => `<li>${esc(c.nombre)}: ${credit(c.imagen)}</li>`).join('');
  const body = `<header class="oc-pagehead"><h1 class="oc-title">Fuentes y metodología</h1><p class="oc-lead">${BRAND} reúne en un solo sitio la actualidad y la historia de la Semana Santa de las ocho capitales andaluzas.</p></header>
<div class="oc-prose">
<h2 class="oc-h2">De dónde salen los datos</h2><ul>
<li><strong>Málaga:</strong> fichas oficiales de la Agrupación de Cofradías de Semana Santa de Málaga; las ocho hermandades de Vísperas, de malagaguia.com y prensa.</li>
<li><strong>Granada:</strong> fichas oficiales de la Real Federación de Hermandades y Cofradías de Granada.</li>
<li><strong>Córdoba:</strong> fichas oficiales de la Agrupación de Hermandades y Cofradías de Córdoba.</li>
<li><strong>Cádiz:</strong> fichas oficiales del Consejo Local de Hermandades y Cofradías.</li>
<li><strong>Huelva:</strong> fichas oficiales del Consejo de Hermandades y Cofradías de la Ciudad de Huelva.</li>
<li><strong>Almería:</strong> fichas y horarios oficiales de la Agrupación de Hermandades y Cofradías.</li>
<li><strong>Jaén:</strong> fichas oficiales de la Agrupación de Cofradías y Hermandades de la Ciudad de Jaén.</li>
<li><strong>Sevilla:</strong> el Consejo General no publica fichas por hermandad; se usan los artículos de Wikipedia (CC BY-SA 4.0) para sede, fundación y titulares.</li></ul>
<p>Las reseñas están redactadas a partir de esas fuentes y cada ficha enlaza a la suya. Si detectas un error, prevalece la ficha oficial de la hermandad.</p>
<h2 class="oc-h2" id="fichas">Las fuentes de cada ficha</h2>
<p>Cada ficha lleva, al final, el enlace «Fuentes de esta ficha», que lleva a su apartado en estas páginas. Ahí está cada fuente, con su enlace (o con su nombre, si no lo tiene, como un programa de radio o un itinerario impreso) y el dato que aporta: la ficha oficial, la hora de salida y la de la carrera oficial, la historia, los titulares, la sede, el hábito…</p>
${chips([...D.capitales.map((c) => [c.nombre, u('acerca/fuentes/' + c.slug + '/')]), ['Marchas', u('acerca/fuentes/marchas/a/')], ['Imagineros', u('acerca/fuentes/imagineros/')], ['Bandas', u('acerca/fuentes/bandas/')]])}
${buscaFuentes()}
<p>Si las fuentes no coinciden, manda la oficial: la de la propia hermandad o la de su consejo, agrupación o federación.</p>
<p>En las marchas, la dedicatoria a una hermandad puede estar <strong>contrastada</strong> (la dan dos fuentes independientes), <strong>dedicada</strong> (la da una fuente fiable) o <strong>sin verificar</strong> (solo la recogen el foro de Patrimonio Musical de 2008 o Wikipedia). Sin verificar, la ficha dice «Asociada a» en vez de «Dedicada a».</p>
<p>Los textos basados en Wikipedia llevan debajo la línea «Texto basado en Wikipedia (CC BY-SA 4.0)», como pide su licencia.</p>
<h2 class="oc-h2">Noticias</h2><p>Se leen automáticamente cada mañana a las 7:00 de ${NEWS.fuentes ? Object.keys(NEWS.fuentes).length : 'decenas de'} fuentes: prensa andaluza, Google Noticias por capital y tema, y webs oficiales de hermandades y consejos. Solo se muestran el titular, un extracto breve y la imagen, siempre con enlace al medio original.</p>
<h2 class="oc-h2" id="imagenes">Créditos de imágenes</h2><p>Las imágenes proceden de Wikimedia Commons, con su autor y licencia, de las propias hermandades, de sus agrupaciones y consejos, y de fotógrafos que nos han cedido su uso; cada foto lleva su autor.</p><p id="mapas">Los planos y recorridos de «En la calle» (calles, templos, puertas y los locales donde tomar algo o comprar agua) usan datos de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© colaboradores de OpenStreetMap</a>, disponibles bajo la licencia <a href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noopener">Open Database License (ODbL)</a>.</p><p>El contorno del mapa de la portada procede de <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> (dominio público), simplificado.</p><p>En el globo de la entrada y en el mapa de la portada, las montañas proceden de <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>: datos SRTM de la NASA, ETOPO1 de la NOAA y EU-DEM, producido con datos e información de Copernicus financiados por la Unión Europea. El suelo y las luces de las ciudades son de NASA Earth Observatory: «Black Marble» 2016 (Suomi NPP VIIRS). En «Enciende la vela», las luces siguen además las calles de OpenStreetMap.</p><ul class="oc-credits">${imgs}</ul></div>`;
  write('acerca/index.html', layout({ title: 'Fuentes y metodología', desc: `De dónde salen los datos y las noticias de ${BRAND}.`, body, path: 'acerca/', crumbs: [['Portada', u()], ['Fuentes y metodología', '']] }));
}
// Páginas de fuentes (pulido, encargo 5): el apartado #slug de cada ficha con sus fuentes, guardadas al generar la ficha (FUENTES_FICHAS).
// Para leerlas y buscarlas (Pablo, 4-nov): arriba un buscador que lleva al apartado de cualquier ficha (con el índice del buscador
// de la web) y un índice de días o de grupos de letras; cada apartado es una tarjeta compacta, en dos columnas en el ordenador, y
// lleva data-ficha con la dirección de su ficha.
const buscaFuentes = () => `<form class="oc-fbusca" role="search" hidden data-fuentes-busca><label for="fb-q">Busca las fuentes de una hermandad, marcha, imaginero o banda</label><input id="fb-q" type="search" placeholder="Por ejemplo, Macarena" autocomplete="off" enterkeyhint="search" aria-describedby="fb-n"><p class="oc-fbusca-n" id="fb-n" aria-live="polite"></p><ul class="oc-fbusca-res"></ul></form>`;
function pagesFuentes() {
  const n = (x) => x.toLocaleString('es-ES');
  const bloque = (x, ficha, hn = 'h3') => `<section class="oc-fuente-ficha" id="${esc(x.slug)}" data-ficha="${u(ficha)}"><${hn}><a href="${u(ficha)}">${esc(x.nombre)}</a></${hn}>${x.html}</section>`;
  const rejilla = (html) => `<div class="oc-fuentes-grid">${html}</div>`;
  const indice = (etq, items) => (items.length > 1 ? `<nav class="oc-letras is-sub" aria-label="${etq}"><ul>${items.map(([href, t]) => `<li><a href="${href}">${esc(t)}</a></li>`).join('')}</ul></nav>` : '');
  const pagF = ({ ruta, titulo, miga, desc, lead, cuerpo }) => write(ruta + 'index.html', layout({ title: titulo, desc, body: `<header class="oc-pagehead"><h1 class="oc-title">${esc(titulo)}</h1>${lead}</header>
${buscaFuentes()}
<div class="oc-fuentes-pag">${cuerpo}</div>
<p class="oc-note"><a href="${u('acerca/#fichas')}">Cómo se eligen las fuentes</a></p>`, path: ruta, crumbs: [['Portada', u()], ['Fuentes y metodología', u('acerca/')], [miga, '']] }));
  for (const c of D.capitales) {
    const F0 = FUENTES_FICHAS.capitales.get(c.slug); if (!F0) continue;
    const F = { ...F0, capital: (F0.capital || '') + (FUENTE_CALLE.get(c.slug) || '') + fuenteAprobado(c.slug) };
    const dias = byDay(F.hermandades);
    pagF({ ruta: `acerca/fuentes/${c.slug}/`, titulo: 'Fuentes de la Semana Santa de ' + c.nombre, miga: c.nombre,
      desc: `De dónde sale cada dato de la Semana Santa de ${c.nombre} y de sus hermandades en ${BRAND}, con el enlace a cada fuente.`,
      lead: `<p class="oc-lead">De dónde sale cada dato de la Semana Santa de ${esc(c.nombre)} y de sus hermandades: primero la capital y después cada hermandad, por días. Cada línea enlaza a su fuente (o la nombra, si no tiene enlace) y dice qué dato aporta.</p>`,
      cuerpo: indice('Días', [...(F.capital ? [['#capital', 'La capital']] : []), ...dias.map(([d]) => ['#dia-' + slugify(d), d])]) + (F.capital ? bloque({ slug: 'capital', nombre: 'Semana Santa de ' + c.nombre, html: F.capital }, `semana-santa/${c.slug}/`, 'h2') : '') + dias.map(([d, hs]) => `<h2 class="oc-h2" id="dia-${slugify(d)}">${esc(d)} <small>${plural(hs.length, 'hermandad', 'hermandades')}</small></h2>${rejilla(hs.map((x) => bloque(x, `hermandad/${x.slug}/`)).join(''))}`).join('') });
  }
  const letras = [...FUENTES_FICHAS.marchas.keys()].sort((a, b) => (a === '0-9' ? -1 : b === '0-9' ? 1 : a.localeCompare(b)));
  const LET = (l) => (l === '0-9' ? '0-9' : l.toUpperCase());
  for (const L of letras) {
    const etq = L === '0-9' ? 'un número' : 'la ' + L.toUpperCase();
    const nav = `<nav class="oc-letras" aria-label="Marchas por inicial"><ul>${letras.map((l) => `<li><a href="${u(`acerca/fuentes/marchas/${l}/`)}"${l === L ? ' aria-current="page"' : ''}>${LET(l)}</a></li>`).join('')}</ul></nav>`;
    // en el orden de su dirección (la que da la inicial; a veces sin el artículo: «El Señor de los Milagros» va con las «Se»), para que cada grupo de letras salga seguido
    const ms = [...FUENTES_FICHAS.marchas.get(L)].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
    // con muchas marchas, en grupos por las dos primeras letras («Sa», «Se»…) con su índice; con pocas, una sola lista
    const clave = (x) => (L === '0-9' || ms.length < 120 ? '' : x.slug.slice(0, 2));
    const grupos = []; for (const x of ms) { const k = clave(x); if (!grupos.length || grupos.at(-1)[0] !== k) grupos.push([k, []]); grupos.at(-1)[1].push(x); }
    const G = (k) => k.charAt(0).toUpperCase() + k.slice(1);
    pagF({ ruta: `acerca/fuentes/marchas/${L}/`, titulo: `Fuentes de las marchas: ${LET(L)}`, miga: 'Marchas: ' + LET(L),
      desc: `De dónde sale cada dato de las marchas procesionales que empiezan por ${etq} en ${BRAND}: título, compositor, año, formación, grabación y dedicatoria.`,
      lead: `<p class="oc-lead">De dónde sale cada dato de las ${n(ms.length)} marchas que empiezan por ${etq}: título, compositor, año, formación, grabación y dedicatoria. Cada línea enlaza a su fuente y dice qué dato aporta.</p>`,
      cuerpo: nav + indice('Grupos de letras', grupos.filter(([k]) => k).map(([k]) => ['#grupo-' + k, G(k)])) + grupos.map(([k, xs]) => (k ? `<h2 class="oc-h2" id="grupo-${k}">${G(k)} <small>${plural(xs.length, 'marcha', 'marchas')}</small></h2>` : '') + rejilla(xs.map((x) => bloque(x, `marcha/${x.slug}/`, k ? 'h3' : 'h2')).join(''))).join('') });
  }
  const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
  if (FUENTES_FICHAS.imagineros.length) pagF({ ruta: 'acerca/fuentes/imagineros/', titulo: 'Fuentes de los imagineros', miga: 'Imagineros',
    desc: `De dónde sale la biografía de cada imaginero en ${BRAND}, con el enlace a cada fuente.`,
    lead: `<p class="oc-lead">De dónde sale la biografía de cada imaginero. Cada línea enlaza a su fuente.</p>`,
    cuerpo: rejilla([...FUENTES_FICHAS.imagineros].sort(porNombre).map((x) => bloque(x, `imaginero/${x.slug}/`, 'h2')).join('')) });
  if (FUENTES_FICHAS.bandas.length) pagF({ ruta: 'acerca/fuentes/bandas/', titulo: 'Fuentes de las bandas', miga: 'Bandas',
    desc: `De dónde salen la historia y los datos de cada banda en ${BRAND}, con el enlace a cada fuente.`,
    lead: `<p class="oc-lead">De dónde salen la historia y los datos de cada banda. Cada línea enlaza a su fuente y dice qué dato aporta.</p>`,
    cuerpo: rejilla([...FUENTES_FICHAS.bandas].sort(porNombre).map((x) => bloque(x, `banda/${x.slug}/`, 'h2')).join('')) });
  // Para el buscador de fuentes: qué imagineros y bandas tienen apartado y qué marchas no (capitales y hermandades, todas)
  const conM = new Set([...FUENTES_FICHAS.marchas.values()].flat().map((x) => x.slug));
  fs.writeFileSync(path.join(DIST, 'fuentes-apartados.json'), JSON.stringify({ i: FUENTES_FICHAS.imagineros.map((x) => x.slug), b: FUENTES_FICHAS.bandas.map((x) => x.slug), mx: MARCHAS.filter((m) => !conM.has(m.slug)).map((m) => m.slug) }));
}
// «Quedamos aquí»: abre el enlace que comparte la app con un punto de encuentro (assets/quedamos.js). Los datos van detrás de «#» y no
// llegan al servidor, así que la página es la misma para todos: fuera del buscador y del mapa del sitio
function pageQuedamos() {
  const body = `<section class="oc-qd" data-quedamos="${u('data/calle/')}" data-hilo="${u('assets/ciudad3d.js')}?v=${HUELLA.ciudad3d}" data-motor="${u('assets/ciudad3d-motor.js')}?v=${HUELLA.ciudad3dmotor}" data-ciudades="${u('assets/ciudad3d/')}" data-v="?v=${HUELLA_CIUDADES}">
<header class="oc-qd-tit"><h1 class="oc-title">Quedamos aquí</h1><p data-qd-c hidden></p></header>
<p class="oc-hint" data-qd-espera role="status" hidden>Abriendo el plano…</p>
<div class="oc-qd-cita" data-qd-cita hidden>
  <div class="oc-qd-escena" data-qd-escena><div class="oc-qd-mapa" data-qd-mapa></div><div class="oc-qd-rotulos" data-qd-rotulos aria-hidden="true"></div><div class="oc-qd-signo" data-qd-signo aria-hidden="true"></div><div class="oc-qd-grupo" data-qd-grupo aria-hidden="true"><img alt="" width="60" height="60"><b></b></div><div class="oc-qd-zoom" role="group" aria-label="Plano"><button type="button" data-qd-zoom="0.7" aria-label="Acercar"><span aria-hidden="true">+</span></button><button type="button" data-qd-zoom="1.43" aria-label="Alejar"><span aria-hidden="true">−</span></button><button type="button" data-qd-gira aria-label="Girar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.4h-4.4"/></svg></button></div><div class="oc-qd-pie"><a class="oc-qd-osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© colaboradores de OpenStreetMap, alturas aproximadas</a><div class="oc-qd-horas" data-qd-horas role="group" aria-label="La ciudad a otra hora" hidden></div></div></div>
  <div class="oc-qd-papel">
    <div class="oc-qd-cab"><div><p class="oc-qd-hora" data-qd-hora></p><h2 class="oc-qd-n" data-qd-n tabindex="-1"></h2></div><a class="oc-qd-foto" data-qd-foto tabindex="-1" aria-hidden="true" hidden><img data-qd-hi alt="" width="132" height="165"></a></div>
    <p data-qd-ver></p><p data-qd-pasa></p>
    <p class="oc-qd-dia" data-qd-dia><span data-qd-t></span><span data-qd-falta></span></p>
    <div class="oc-qd-acc"><a class="oc-btn" data-qd-ir target="_blank" rel="noopener noreferrer">Cómo llegar</a><button class="oc-btn is-quiet" type="button" data-qd-guarda>Guardar en el calendario</button></div>
  </div>
  <p class="oc-qd-mas"><a data-qd-otro target="_blank" rel="noopener noreferrer"></a><a data-qd-plano></a></p>
</div>
<div class="oc-qd-vacio" data-qd-fallo hidden role="alert"><p>No se ha podido cargar el plano.</p><button class="oc-btn" type="button" data-qd-otra>Volver a intentarlo</button></div>
<div class="oc-qd-vacio" data-qd-nada hidden><p data-qd-mal>A este enlace le falta el punto de encuentro o no es correcto. Pide que te lo envíen otra vez.</p><p data-qd-fuera hidden>El punto de este enlace queda fuera del plano de su capital. Pide que te lo envíen otra vez.</p><p data-qd-sin>Aquí se abre el punto de encuentro que alguien comparte contigo, con su sitio en el plano y la hora.</p><a class="oc-btn" href="${u('en-la-calle/')}">Ver los planos${icon('arrow')}</a></div>
<noscript><p class="oc-note">El punto de encuentro necesita JavaScript.</p></noscript></section>`;
  write('quedamos/index.html', layout({ title: 'Quedamos aquí', desc: 'Un punto de encuentro en el plano, con la hora y cómo llegar.', body, path: 'quedamos/', crumbs: [['Portada', u()], ['Quedamos aquí', '']], head: `<meta name="robots" content="noindex"><link rel="stylesheet" href="${u('assets/portada.css')}?v=${HUELLA.portada}"><link rel="stylesheet" href="${u('assets/quedamos.css')}?v=${HUELLA.quedamoscss}"><script src="${u('assets/plano.js')}?v=${HUELLA.plano}" defer></script><script src="${u('assets/quedamos.js')}?v=${HUELLA.quedamos}" defer></script>` }));
  const i = pages.indexOf('quedamos/'); if (i >= 0) pages.splice(i, 1);
}
function pageOffline() {
  const body = `<header class="oc-pagehead"><h1 class="oc-title">Sin conexión</h1><p class="oc-lead">No hay red ahora mismo. Las páginas que ya has visitado siguen disponibles; vuelve a intentarlo cuando recuperes la cobertura.</p></header><p><a class="oc-btn" href="${u()}">Ir a la portada${icon('arrow')}</a></p>`;
  write('offline/index.html', layout({ title: 'Sin conexión', desc: 'Página de reserva sin conexión.', body, path: 'offline/', head: '<meta name="robots" content="noindex">' }));
  const i = pages.indexOf('offline/'); if (i >= 0) pages.splice(i, 1); // fuera del sitemap
}
function escribeSw() {
  // la carcasa: lo que se guarda al instalar para abrir al instante y sin conexión (el resto se guarda al visitarlo)
  const carcasa = [BASE, BASE + 'offline/', BASE + 'assets/site.css?v=' + HUELLA.css, BASE + 'assets/vida.css?v=' + HUELLA.vida, BASE + 'assets/site.js?v=' + HUELLA.js, BASE + 'assets/cunao-ui.js?v=' + HUELLA.cunaoui, BASE + 'assets/portada.css?v=' + HUELLA.portada, BASE + 'assets/impacto.css?v=' + HUELLA.impacto, BASE + 'assets/tela.js?v=' + HUELLA.tela, BASE + 'assets/vela.js?v=' + HUELLA.vela, BASE + 'assets/img/grano.png', // la portada también tiene que verse bien sin red; el motor (cunao.js) no: se pide y se guarda al abrir erCuñao, con sus datos
    ...['karantina-latin.woff2', 'heebo-latin.woff2'].map((f) => BASE + 'assets/fonts/' + f), ...D.capitales.map((c) => BASE + 'assets/plates/colgadura-' + c.slug + '.webp'), BASE + 'assets/icon.svg?v=3'];
  swDespliegue({ DIST, BASE, carcasa });
  // el service worker también se sirve minificado, con la misma comprobación que el resto del JS
  const sw = path.join(DIST, 'sw.js'), [r] = minificaJsComprobado([['sw.js', fs.readFileSync(sw, 'utf8')]]);
  fs.writeFileSync(sw, r.codigo); if (r.motivo) console.warn(`::warning::sw.js se sirve sin minificar: ${r.motivo}`);
}
function page404() {
  write('404.html', layout({ title: 'Página no encontrada', desc: 'Esta página no existe.', body: `<div class="oc-emptystate is-404"><h1 class="oc-title">No encontramos esta página</h1><p>Puede que el enlace haya cambiado. Búscala o vuelve a la portada.</p><form class="oc-searchform" action="${u('buscar/')}" role="search"><label class="oc-label" for="q404">Buscar en ${BRAND}</label><div class="oc-searchform-row"><input id="q404" name="q" type="search" enterkeyhint="search"><button class="oc-btn" type="submit" aria-label="Buscar">${icon('search')}<span>Buscar</span></button></div></form><p><a class="oc-link" href="${u()}">${icon('back')}Volver a la portada</a></p></div>`, path: '404.html' }));
}

// ---------- índices y extras ----------
// Los dos índices de Buscar tal como se escriben, para el paquete de la app (los guarda searchIndex, los lee paqueteApp)
const BUSCAR_APP = { idx: [], im: [] };
function searchIndex() {
  const idx = [];
  // i: miniatura (foto del titular); c: capital, para el monograma de color si no hay foto
  for (const c of D.capitales) idx.push({ t: 'c', n: 'Semana Santa de ' + c.nombre, s: cifraCap(c), u: 'semana-santa/' + c.slug + '/', c: c.slug, k: norm(c.nombre + ' semana santa capital') });
  for (const h of D.hermandades) idx.push({ t: 'h', n: h.nombre, s: CAP[h.ciudad].nombre + ', ' + h.dia, a: h.titulares.map((t) => String(t.nombre).split(',')[0]).join(' · '), u: 'hermandad/' + h.slug + '/', i: h.imagen && h.imagen.local && !h.imagen.escudo ? u(localUrl(h.imagen, h.imagen.sizes[0])) : h.imagen && !h.imagen.escudo ? '' : medUrl(h), ...(h.imagen && h.imagen.local && h.imagen.foco ? { f: h.imagen.foco } : {}), ...(h.imagen && h.imagen.kind !== 'd' && dipCls(h.imagen) ? { w: 1 } : {}), c: h.ciudad, k: norm([h.nombre, ...(h.alias || []), h.nombre_oficial, h.sede, h.dia, CAP[h.ciudad].nombre, ...h.titulares.map((t) => t.nombre + ' ' + t.autor), ...(h.marchas || []).map((m) => m.titulo)].join(' ')) });
  for (const b of D.bandas) idx.push({ t: 'b', n: b.nombre, s: b.tipo + (b.localidad ? ', ' + b.localidad : ''), u: 'banda/' + b.slug + '/', k: norm(b.nombre + ' ' + b.localidad + ' ' + b.tipo) });
  for (const i of D.imagineros) idx.push({ t: 'i', n: i.nombre, s: plural(i.obras.length, 'obra', 'obras'), u: 'imaginero/' + i.slug + '/', k: norm(i.nombre + ' ' + i.escuela + ' ' + i.obras.map((o) => o.titular).join(' ')) });
  // Las marchas (más de 7.000) van en search-marchas.json, que el navegador pide solo al escribir 3 letras: el índice principal pesa poco.
  // Cada fila: [título, compositor, hermandad, formación, slug, capital, claves]
  const im = [];
  for (const m of MARCHAS) im.push([m.titulo, m.autor || '', m.h ? m.h.nombre : '', m.h ? '' : (m.tipo || '').toLowerCase(), m.slug, m.h ? m.h.ciudad : '', norm([m.autor, m.dedicatoria, m.h ? m.h.nombre : ''].join(' '))]);
  fs.writeFileSync(path.join(DIST, 'search-marchas.json'), JSON.stringify(im));
  for (const n of NEWS.items.slice(0, 200)) idx.push({ t: 'n', n: n.titulo, s: n.fuente + ', ' + fmtDay(n.ts, { day: 'numeric', month: 'short' }), u: n.url, d: n.ts, k: norm(n.titulo + ' ' + (n.extracto || '') + ' ' + n.ciudades.map((c) => CAP[c]?.nombre).join(' ')) });
  fs.writeFileSync(path.join(DIST, 'search-index.json'), JSON.stringify(idx));
  BUSCAR_APP.idx = idx; BUSCAR_APP.im = im; // para el paquete de la app (buscar.json sin las noticias, y buscar-marchas.json)
}
function extras() {
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(path.join(DIR, 'assets'))) {
    const src = path.join(DIR, 'assets', f), dst = path.join(DIST, 'assets', f);
    if (fs.statSync(src).isDirectory()) fs.cpSync(src, dst, { recursive: true });
    else if (SERVIDO.has(f)) fs.writeFileSync(dst, SERVIDO.get(f)); // JS y CSS minificados (los mismos de la huella)
    else fs.copyFileSync(src, dst);
  }
  fs.writeFileSync(path.join(DIST, 'assets', 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${MARK_INNER}</svg>`);
  fs.writeFileSync(path.join(DIST, 'news.json'), JSON.stringify({ actualizado: NEWS.actualizado, items: NEWS.items.slice(0, 600).map(({ h, t, ...n }) => n) }));
  fs.writeFileSync(path.join(DIST, 'manifest.webmanifest'), JSON.stringify({ id: BASE, name: BRAND, short_name: BRAND, description: TAGLINE, lang: 'es', dir: 'ltr', categories: ['news', 'travel', 'lifestyle'], start_url: BASE, scope: BASE, display: 'standalone', background_color: '#f1f2f4', theme_color: '#ffffff', shortcuts: [['Hoy', ''], ['Calendario', 'calendario/'], ['Buscar', 'buscar/'], ['Mis favoritos', 'favoritos/']].map(([name, p]) => ({ name, url: u(p), icons: [{ src: u('assets/icon-192.png') + '?v=3', sizes: '192x192' }] })), icons: [{ src: u('assets/icon.svg') + '?v=3', sizes: 'any', type: 'image/svg+xml' }, { src: u('assets/icon-192.png') + '?v=3', sizes: '192x192', type: 'image/png' }, { src: u('assets/icon-512.png') + '?v=3', sizes: '512x512', type: 'image/png' }, { src: u('assets/icon-512.png') + '?v=3', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
  // Buscadores (Google, Bing…) entran, y desde el 23-dic también los que buscan con IA (ChatGPT, Claude, Perplexity, DuckDuckGo, Mistral): lo
  // eligió Pablo («Abrir solo la búsqueda»). Los robots que recogen contenido para entrenar IA, no.
  // Es una petición que los robots serios respetan; el aviso legal y la reserva TDM (despliegue.mjs) le dan base legal.
  const ROBOTS_IA = ['GPTBot', 'CCBot', 'Google-Extended', 'anthropic-ai', 'ClaudeBot', 'Claude-Web', 'Bytespider', 'Amazonbot', 'Applebot-Extended', 'meta-externalagent', 'meta-externalfetcher', 'FacebookBot', 'cohere-ai', 'cohere-training-data-crawler', 'Diffbot', 'Timpibot', 'AI2Bot', 'Ai2Bot-Dolma', 'YouBot', 'Omgilibot', 'Omgili', 'ImagesiftBot', 'img2dataset', 'Kangaroo Bot', 'PanguBot', 'Webzio-Extended', 'iaskspider/2.0', 'Scrapy'];
  fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\n${ROBOTS_IA.map((r) => 'User-agent: ' + r).join('\n')}\nDisallow: /\n${SITE ? '\nSitemap: ' + SITE + '/sitemap.xml\n' : ''}`);
  // Reserva de minería de textos y datos (TDMRep, W3C): la forma legible por máquinas que pide el art. 67 del Real Decreto-ley 24/2021
  fs.mkdirSync(path.join(DIST, '.well-known'), { recursive: true });
  fs.writeFileSync(path.join(DIST, '.well-known', 'tdmrep.json'), JSON.stringify([{ location: '/*', 'tdm-reservation': 1 }]) + '\n');
  if (SITE) fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
}

// ---------- En la calle: mapa propio con los recorridos oficiales y la posición estimada de cada cortejo ----------
// Datos por ciudad (dist/data/calle/<ciudad>.json): plano (calles en metros) + recorridos con tiempo (min del día) y XY.
const minDia = (t) => { const m = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
// Jornadas de una capital con algún recorrido en el plano (para enlazar «En el plano» desde Hoy)
const _calleDias = {};
function calleDias(slug) {
  if (_calleDias[slug]) return _calleDias[slug];
  const f = path.join(DIR, 'data', 'recorridos', slug + '.json'), s = new Set();
  // fuera de temporada los recorridos de la última Semana Santa no se enlazan
  if (fs.existsSync(f) && !TEMPORADA.fuera) for (const k of Object.keys(JSON.parse(fs.readFileSync(f, 'utf8')).hermandades)) if (HERM[k]) s.add(HERM[k].dia);
  return (_calleDias[slug] = s);
}
// Algunos PDF escriben el nombre de la calle en vertical y llega troceado («P e ri o d is ta R a m ó n»):
// si casi todas las piezas tienen 1-2 letras, se juntan y se vuelve a separar por mayúsculas.
function limpiaLugar(s) {
  if (!s) return '';
  const pz = s.trim().split(/\s+/);
  // «de», «la»… y las iniciales («J.») no son trozos: «Cristo de la Fe» salía «Cristodela Fe»
  if (pz.length >= 4 && pz.filter((p) => p.length <= 2 && !/^(de|la|el|y|[A-ZÁÉÍÓÚÑ]\.)$/i.test(p)).length / pz.length > 0.6) s = pz.join('').replace(/([a-záéíóúñ.])([A-ZÁÉÍÓÚÑ])/g, '$1 $2');
  // horas pegadas al nombre («Jesús Gran PoderSalida 19:35» → «Jesús Gran Poder»)
  s = s.replace(/(Salida|Entrada|Recogida)\s*\d{1,2}[:.]\d{2}/gi, ' ');
  return s.replace(/\s+/g, ' ').trim();
}
// Color del hábito de cada hermandad para su recorrido (tools/colores-habito.mjs, desde tools/sources/habitos.json con fuente)
const COLHAB_FILE = path.join(DIR, 'data', 'colores-habito.json');
const COLHAB = fs.existsSync(COLHAB_FILE) ? JSON.parse(fs.readFileSync(COLHAB_FILE, 'utf8')) : {};
// sin color escrito en el texto (nombre vacío): solo el tono neutro del recorrido, sin «Hábito» en la ficha
const habito = (slug) => (!COLHAB[slug] ? {} : COLHAB[slug].n ? { col: COLHAB[slug].c, coln: COLHAB[slug].n, colf: COLHAB[slug].f } : { coln0: COLHAB[slug].c });
// Las sedes del plano fuera de Semana Santa: el mismo color y, si la hermandad aún no está en colores-habito.json, el de
// colores-habito-sedes.json (tools/colores-habito.mjs --sedes: la misma tabla de hábitos, la misma regla y la misma fuente).
// Los recorridos no lo leen, así que el plano de Semana Santa no cambia (1-dic-2026).
const COLSEDE_FILE = path.join(DIR, 'data', 'colores-habito-sedes.json');
const COLSEDE = fs.existsSync(COLSEDE_FILE) ? JSON.parse(fs.readFileSync(COLSEDE_FILE, 'utf8')) : {};
const habitoSede = (slug) => (COLHAB[slug] ? habito(slug) : !COLSEDE[slug] ? {} : COLSEDE[slug].n ? { col: COLSEDE[slug].c, coln: COLSEDE[slug].n, colf: COLSEDE[slug].f } : { coln0: COLSEDE[slug].c });
// Sedes para el plano fuera de temporada: templo y casa hermandad de cada hermandad, cada punto con su fuente.
// Si existe site/data/sedes/<ciudad>.json (lo cargan las sesiones de rutas), manda. Si no, de forma provisional: el punto de salida
// del itinerario oficial (casa hermandad si así lo dice) y el templo de su ficha si OpenStreetMap tiene uno con ese mismo nombre.
// Sin coordenada con fuente no hay símbolo.
let _agendaHerm = null;
function agendaDeHerm(slug) {
  if (!_agendaHerm) {
    const N = madridNow(), hoy = isoDay(Date.UTC(N.y, N.m - 1, N.d)), lim = isoDay(Date.UTC(N.y, N.m - 1, N.d) + 120 * 864e5);
    _agendaHerm = {};
    for (const e of agenda()) { if (e.tipo === 'liturgico' || e.fecha < hoy || e.fecha > lim) continue; const s = hermDeEvento(e); if (s) (_agendaHerm[s] = _agendaHerm[s] || []).push([e.fecha, e.hora || '', recorta(e.titulo, 90), TIPOS[e.tipo] || '']); }
  }
  return (_agendaHerm[slug] || []).slice(0, 3);
}
const SEDES_REVISADAS = new Set(['malaga', 'cordoba', 'cadiz']);
const tieneSedes = (slug) => fs.existsSync(path.join(DIR, 'data', 'sedes', slug + '.json')) || (SEDES_REVISADAS.has(slug) && fs.existsSync(path.join(DIR, 'data', 'recorridos', slug + '.json')));
const normSede = (s) => norm(String(s || '').replace(/\([^)]*\)/g, ' ')).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function sedesCiudad(c, P, R, xy) {
  const fS = path.join(DIR, 'data', 'sedes', c.slug + '.json');
  const pto = (o) => (o && o.lat != null && o.lon != null ? [...xy(o.lat, o.lon), o.nombre || o.direccion || o.dir || '', o.fuente || o.fuente_url || ''] : null);
  const out = [];
  const meter = (slug, tp, cs) => {
    const h = HERM[slug]; if (!h || h.ciudad !== c.slug || (!tp && !cs)) return;
    // si la casa está en el mismo edificio que el templo (a menos de 25 m), un solo símbolo
    if (tp && cs && Math.hypot(tp[0] - cs[0], tp[1] - cs[1]) < 25) cs = null;
    const im = h.imagen;
    out.push({ s: slug, n: h.nombre, ini: h.nombre.replace(/^(La|El|Los|Las)\s+/i, '').charAt(0), img: im && im.local && !im.escudo ? u(localUrl(im, im.sizes[0])) : medUrl(h, c), ...(im && im.local && im.foco ? { f: im.foco, ar: +(im.w / im.h).toFixed(3) } : {}), foto: im && im.local && !im.escudo ? u(localUrl(im, im.sizes.at(-1))) : '', ...(sinDipCalle(h) ? { naz: nazUrl(h), nazl: nazRespaldo(h, 'x').label } : {}), d: h.dia || '', sede: h.sede || '', tp, cs, ev: agendaDeHerm(slug), ...habitoSede(slug), ...dipCalle(h) });
  };
  if (fs.existsSync(fS)) {
    const S = JSON.parse(fs.readFileSync(fS, 'utf8')), lista = Array.isArray(S) ? S : Array.isArray(S.hermandades) ? S.hermandades : Object.entries(S.hermandades || S).filter(([k]) => !k.startsWith('_')).map(([k, v]) => ({ slug: k, ...v }));
    for (const e of lista) meter(e.slug || e.hermandad, pto(e.templo), pto(e.casa || e.casa_hermandad));
    return out;
  }
  // lo provisional, solo en las capitales con los recorridos ya revisados; las demás esperan a su archivo de sedes
  if (!SEDES_REVISADAS.has(c.slug)) return out;
  const templos = new Map(); for (const t of P.templos || []) { const k = normSede(t.n); templos.set(k, templos.has(k) ? null : t); }
  for (const [slug, e] of Object.entries(R.hermandades)) {
    const h = HERM[slug]; if (!h) continue;
    const sal = Object.values(e.tramos).flat().find((p) => p.rol === 'salida' && p.lat != null);
    let tp = null, cs = null;
    if (sal) { const q = [...xy(sal.lat, sal.lon), limpiaLugar(sal.lugar), e.fuente || '']; if (/casa\s+(de\s+)?hermandad/i.test(sal.lugar)) cs = q; else tp = q; }
    if (!tp) { const t = templos.get(normSede(h.sede)); if (t) tp = [t.x, t.y, t.n, 'OpenStreetMap']; }
    meter(slug, tp, cs);
  }
  return out;
}
// Las calles menores van ya como trazado SVG (coordenadas relativas, más ligeras) y partidas en celdas de 1 km: el navegador
// solo pinta las celdas que se ven y el cliente no tiene que montar la cadena de miles de calles.
function celdasCalles(ls, lado = 1000) {
  const celdas = new Map();
  for (const l of ls) {
    const k = Math.floor(l[0] / lado) + ',' + Math.floor(l[1] / lado);
    let d = 'M' + l[0] + ' ' + l[1] + (l.length > 2 ? 'l' : '');
    for (let j = 2; j < l.length; j += 2) d += (j > 2 && l[j] - l[j - 2] >= 0 ? ' ' : '') + (l[j] - l[j - 2]) + (l[j + 1] - l[j - 1] >= 0 ? ' ' : '') + (l[j + 1] - l[j - 1]);
    celdas.set(k, (celdas.get(k) || '') + d);
  }
  return [...celdas.values()];
}
// límites de lo dibujado (calles y arterias): el centro de la vista no sale de ahí
function limitesPlano(P) {
  const a = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of [...P.calles, ...(P.callesFuera || []), ...P.principales]) for (let i = 0; i < l.length; i += 2) { a[0] = Math.min(a[0], l[i]); a[1] = Math.min(a[1], l[i + 1]); a[2] = Math.max(a[2], l[i]); a[3] = Math.max(a[3], l[i + 1]); }
  // con fondo de afueras, su recuadro entero (también el mar, que no tiene calles: se ve oscuro, con su costa)
  if (P.limAfueras) for (let i = 0; i < 4; i++) a[i] = i < 2 ? Math.min(a[i], P.limAfueras[i]) : Math.max(a[i], P.limAfueras[i]);
  return a;
}
// Díptico para la hoja de sede del plano (va en «sedes», que es lo que lee la hoja; la pinta Diseño): Cristo, Virgen y juntos, solo los que hay, con la miniatura de
// 480 px, el foco (object-position) si Imágenes lo ha fijado, el texto alternativo y el crédito. Rutas y textos cortos.
function dipCalle(h) {
  const d = h && h.diptico; if (!d) return {};
  const t = (IMGX.titulares || {})[h.slug] || {}, out = {};
  for (const [k, tipo] of [['c', 'cristo'], ['v', 'virgen'], ['j', 'juntos']]) {
    const x = d[tipo]; if (!x || !x.local) continue;
    // una sola foto ocupa todo el ancho del móvil (unos 1000 px reales en pantallas de alta densidad): la versión más grande; en el par, cada una media hoja
    const w = d.cristo && d.cristo.local && d.virgen && d.virgen.local && tipo !== 'juntos' ? (x.sizes.find((v) => v >= 480) || x.sizes.at(-1)) : x.sizes.at(-1);
    out[k] = { src: u(localUrl(x, w)), ...(t[tipo] && t[tipo].foco ? { foco: t[tipo].foco } : {}), alt: `${String(x.titular || h.nombre).split(',')[0]}, ${h.nombre}`, credito: (x.cedida ? `Foto: ${x.autor}` : [x.autor || 'Autor en Wikimedia Commons', x.licencia].filter(Boolean).join(', ')) + (x.recorte ? ' (recortada)' : ''), url: x.pagina || '' };
  }
  return Object.keys(out).length ? { dip: out } : {};
}
// Fondo de las afueras (tools/plano/afueras.mjs): calles principales, y las del barrio alrededor de cada sede que cae fuera
// del fondo de los recorridos, para que ninguna sede quede sobre morado vacío; con ello crecen también los límites del plano.
function conAfueras(slug, P) {
  const f = path.join(DIR, 'data', 'planos-afueras', slug + '.json');
  if (!fs.existsSync(f)) return P;
  const A = JSON.parse(fs.readFileSync(f, 'utf8'));
  // limCentro: el recuadro del fondo con todas las calles; el plano desvanece ahí las calles menores para que no se vea su borde recto
  return { ...P, callesFuera: [...(A.calles || []), ...(A.barrios || [])], principales: [...P.principales, ...(A.principales || [])], costa: [...(P.costa || []), ...(A.costa || [])], limAfueras: A.lim, limCentro: limitesPlano(P) };
}
function datosCalle(c) {
  const fP = path.join(DIR, 'data', 'planos', c.slug + '.json'), fR = path.join(DIR, 'data', 'recorridos', c.slug + '.json');
  if (!fs.existsSync(fP) || !fs.existsSync(fR)) return null;
  const P = conAfueras(c.slug, JSON.parse(fs.readFileSync(fP, 'utf8'))), R = JSON.parse(fs.readFileSync(fR, 'utf8'));
  const xy = (la, lo) => [Math.round((lo - P.origen[1]) * P.kx), Math.round((P.origen[0] - la) * P.ky)];
  const hs = [];
  for (const [slug, e] of Object.entries(R.hermandades)) {
    const h = HERM[slug]; if (!h) continue;
    const tramos = {}; let nomPaso = '', primero = null;
    for (const [nom, pts] of Object.entries(e.tramos)) {
      // tiempo de cada punto: la hora exacta si la hay; si no, la franja de la rejilla. Pasada la medianoche, +24 h
      // Recorridos reconstruidos desde el itinerario oficial (tools/itinerarios/reconstruir-malaga.mjs): solo unos pocos puntos llevan hora
      // oficial; el resto se reparte por distancia andada entre dos horas oficiales (queda marcado como no oficial).
      const out = [];
      const pl = pts.filter((p) => p.lat != null);
      const tt = pl.map((p) => minDia(p.hora) ?? minDia(p.fila));
      let prevT = null; for (let i = 0; i < tt.length; i++) { if (tt[i] == null) continue; if (prevT != null && tt[i] < prevT - 180) tt[i] += 1440; prevT = tt[i]; }
      // En una jornada «… y Madrugada» (Cádiz, Córdoba), la que sale pasada la medianoche va detrás de la tarde, no al principio
      const t0 = tt.find((t) => t != null);
      // Igual la que la guía pone al final de su día y sale pasada la medianoche: «trasMedianoche» en data/recorridos (El Silencio de Granada, Jueves Santo a las 00:00)
      if ((e.trasMedianoche || / y madrugada$/i.test(h.dia)) && t0 != null && t0 < 720) for (let i = 0; i < tt.length; i++) if (tt[i] != null) tt[i] += 1440;
      // La franja es solo la fila de la rejilla: manda la hora exacta. Un punto sin hora exacta cuya franja no cae entre las horas
      // exactas de sus vecinos (la anterior y la siguiente que la tengan) se queda sin franja y se reparte por la distancia andada,
      // como los puntos sin hora. Antes la franja empujaba la hora oficial (abajo, «el tiempo nunca retrocede»): en Vera Cruz y
      // Oración de Huelva el palio entraba «00:30» y no a las 00:10, y la cruz de Los Judíos saltaba 400 m al salir (sus dos
      // primeras calles van en las filas de las 20:00 y las 20:30 y la cruz sale a las 20:30). Ver DECISIONS (30-nov).
      const exacta = (i) => !!pl[i].hora && tt[i] != null, fuera = [];
      for (let i = 0; i < tt.length; i++) {
        if (tt[i] == null || exacta(i)) continue;
        let a = i - 1; while (a >= 0 && !exacta(a)) a--; let b = i + 1; while (b < tt.length && !exacta(b)) b++;
        if ((a >= 0 && tt[i] <= tt[a]) || (b < tt.length && tt[i] >= tt[b])) fuera.push(i);
      }
      for (const i of fuera) tt[i] = null;
      const xyp = pl.map((p) => xy(p.lat, p.lon)), acum = [0];
      // andada por las calles (los «via» del punto anterior), no en línea recta: si no, el paso podía ir por delante de su cruz (DECISIONS, 23-dic)
      for (let i = 1; i < xyp.length; i++) { const cad = [xyp[i - 1], ...(pl[i - 1].via || []).map(([la, lo]) => xy(la, lo)), xyp[i]]; acum.push(cad.reduce((s, q, k) => k ? s + Math.hypot(q[0] - cad[k - 1][0], q[1] - cad[k - 1][1]) : s, acum[i - 1])); }
      for (let i = 0; i < tt.length; i++) if (tt[i] == null) {
        let a0 = i - 1; while (a0 >= 0 && tt[a0] == null) a0--; let b0 = i + 1; while (b0 < tt.length && tt[b0] == null) b0++;
        if (a0 >= 0 && b0 < tt.length) tt[i] = tt[a0] + (tt[b0] - tt[a0]) * ((acum[i] - acum[a0]) / ((acum[b0] - acum[a0]) || 1));
      }
      // una franja quitada antes de la primera hora o después de la última no tiene entre qué repartirse: la de su vecino
      for (const i of fuera) if (tt[i] == null) { let a0 = i - 1; while (a0 >= 0 && tt[a0] == null) a0--; let b0 = i + 1; while (b0 < tt.length && tt[b0] == null) b0++; tt[i] = a0 >= 0 ? tt[a0] : b0 < tt.length ? tt[b0] : null; }
      pl.forEach((p, i) => {
        if (tt[i] == null) return;
        // a décimas de minuto, como los vértices de calle de abajo: si no, un vértice redondeado hacia arriba podía quedar por
        // detrás del punto oficial que le sigue y la hora retrocedía unas centésimas (El Rescatado, La Sentencia, Zamarrilla)
        const t = Math.round(tt[i] * 10) / 10, [x, y] = xyp[i];
        const q = [x, y, t, limpiaLugar(p.lugar), p.hora ? 1 : 0, p.como === 'estimado' ? 1 : 0, 0, p.tramo === 'regreso' ? 1 : 0];
        if (p.interior) q.push(1); // posición 8: de aquí al punto siguiente va por dentro de la catedral (la app lo dibuja a trazos)
        if (p.via && p.via.length) Object.defineProperty(q, 'via', { value: p.via.map(([la, lo]) => xy(la, lo)) });
        out.push(q);
      });
      // la rejilla puede repetir franjas: el tiempo nunca retrocede
      for (let i = 1; i < out.length; i++) if (out[i][2] < out[i - 1][2]) out[i][2] = out[i - 1][2];
      // Vértices por calle (tools/itinerarios/enrutar.mjs) entre cada par de puntos oficiales: la hora se reparte según la
      // distancia andada; llevan 1 en la 7.ª posición para que la lista, la ficha y la ruta usen solo los puntos oficiales.
      const conCalles = [];
      for (let i = 0; i < out.length; i++) {
        const a = out[i]; conCalles.push(a);
        const b = out[i + 1]; if (!b || !a.via) continue;
        const cad = [[a[0], a[1]], ...a.via, [b[0], b[1]]], tramo = [0];
        for (let k = 1; k < cad.length; k++) tramo.push(tramo[k - 1] + Math.hypot(cad[k][0] - cad[k - 1][0], cad[k][1] - cad[k - 1][1]));
        const L = tramo[tramo.length - 1] || 1;
        for (let k = 1; k < cad.length - 1; k++) conCalles.push([cad[k][0], cad[k][1], Math.round((a[2] + (b[2] - a[2]) * tramo[k] / L) * 10) / 10, a[3], 0, a[5] || 0, 1, a[7] || 0]); // posición 5: tramo «estimado» (sin calles oficiales), como su punto
      }
      // con varios pasos (misterio y palio), el del plano es el último del cortejo, el que sale más tarde: el cortejo va de la cruz
      // de guía a él (antes mandaba el orden de las columnas en el PDF)
      const k = /cruz/.test(nom) ? 'cruz' : 'paso';
      if (conCalles.length >= 2 && (k === 'cruz' || !tramos.paso || conCalles[0][2] >= tramos.paso[0][2])) { if (k === 'paso' && tramos.paso) primero = tramos.paso; tramos[k] = conCalles; if (k === 'paso') nomPaso = nom; }
      else if (conCalles.length >= 2) primero = conCalles;
    }
    if (!Object.keys(tramos).length) continue;
    // El primer paso (el misterio) no se pierde: sin cruz de guía en la fuente, es él quien abre el cortejo (mi: 1). Antes 17 cofradías
    // (16 de Almería y El Amor de Sevilla) salían en el plano a la hora del palio, 30 a 60 minutos tarde. Con cruz, va en «mist».
    let mi = 0; if (primero && primero[0][2] < tramos.paso[0][2]) { if (tramos.cruz) tramos.mist = primero; else { tramos.cruz = primero; mi = 1; } }
    const im = imCirculo(h);
    hs.push({ s: slug, n: h.nombre, d: h.dia, o: h.orden, img: im && im.local && !im.escudo ? u(localUrl(im, im.sizes[0])) : medUrl(h, c), ...(im && im.local && im.foco ? { f: im.foco, ar: +(im.w / im.h).toFixed(3) } : {}), ini: h.nombre.replace(/^(La|El|Los|Las)\s+/i, '').charAt(0), t: tramos, ...(tramos.cruz && nomPaso === 'palio' ? { pa: 1 } : {}), ...(mi ? { mi: 1 } : {}), ...habito(slug) });
  }
  // Salidas extraordinarias y magnas (tools/sources/itinerarios-extraordinarios.json): una «jornada» propia con su fecha.
  // Solo hay horas en algunos puntos del cartel: el resto se reparte por la distancia andada (posición 4 = 0, hora no oficial).
  // Posición 7 = 1 en el regreso (se dibuja discontinuo). El ida y el regreso van seguidos en «paso»; entre ambos, el acto.
  // Paso medio de las cofradías de la ciudad en la última Semana Santa (metros por minuto, mediana): para las extraordinarias
  // de las que solo se conoce la hora de salida, la posición se estima con él (y se dice que es una estimación).
  const pasos = hs.map((h) => { const p = h.t.paso || h.t.cruz; let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const dt = p[p.length - 1][2] - p[0][2]; return dt > 60 ? L / dt : null; }).filter(Boolean).sort((a, b) => a - b);
  const VEL = pasos.length >= 5 ? pasos[Math.floor(pasos.length / 2)] : null;
  // las ya celebradas no salen ni en el plano ni en la portada (el calendario las sigue listando, desde su agenda)
  const NX = madridNow(), hoyX = isoDay(Date.UTC(NX.y, NX.m - 1, NX.d));
  for (const [id, e] of Object.entries(R.extraordinarias || {})) {
    if (e.fecha < hoyX) continue;
    // una hermandad sin ficha (de gloria, por ejemplo) sale con el nombre que trae su itinerario
    const h = HERM[e.hermandad] || (e.nombre_hermandad ? { nombre: e.nombre_hermandad } : null); if (!h) continue;
    const pts = [];
    for (const [nom, tr] of Object.entries(e.tramos)) {
      const reg = nom === 'regreso' ? 1 : 0, sit = tr.filter((p) => p.lat != null);
      sit.forEach((p, i) => {
        const [x, y] = xy(p.lat, p.lon);
        pts.push([x, y, minDia(p.hora), limpiaLugar(p.lugar), p.hora ? 1 : 0, p.como === 'estimado' ? 1 : 0, 0, reg]);
        if (p.via && sit[i + 1]) for (const [la, lo] of p.via) pts.push([...xy(la, lo), null, limpiaLugar(p.lugar), 0, 0, 1, reg]);
      });
    }
    const acum = [0]; for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const anc = pts.map((p, i) => (p[2] != null ? i : -1)).filter((i) => i >= 0);
    let vel = null;
    if (anc.length === 1 && VEL && pts.length > 1) { vel = VEL; const a0 = anc[0]; pts.forEach((p, i) => { if (i > a0) p[2] = Math.round((pts[a0][2] + (acum[i] - acum[a0]) / vel) * 10) / 10; }); anc.push(pts.length - 1); }
    if (anc.length < 2) continue;
    for (let i = 1; i < anc.length; i++) if (pts[anc[i]][2] < pts[anc[i - 1]][2]) pts[anc[i]][2] += 1440;
    pts.forEach((p, i) => {
      if (p[2] != null) return;
      const a = [...anc].reverse().find((k) => k < i) ?? anc[0], b = anc.find((k) => k > i) ?? anc[anc.length - 1];
      const L = acum[b] - acum[a];
      p[2] = Math.round((pts[a][2] + (L > 0 ? (pts[b][2] - pts[a][2]) * (acum[i] - acum[a]) / L : 0)) * 10) / 10;
    });
    const [Y, M, Dd] = e.fecha.split('-').map(Number);
    const etiqueta = `${Dd} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][M - 1]} · ${e.corto || h.nombre}`;
    const iti = Object.fromEntries(Object.entries(e.tramos).map(([nom, tr]) => [nom, tr.map((p) => [p.lugar, p.hora || ''])]));
    const im = imCirculo(h);
    hs.push({ s: e.hermandad, n: h.nombre, d: etiqueta, o: 0, img: im && im.local && !im.escudo ? u(localUrl(im, im.sizes[0])) : medUrl(h, c), ...(im && im.local && im.foco ? { f: im.foco, ar: +(im.w / im.h).toFixed(3) } : {}), ini: h.nombre.replace(/^(La|El|Los|Las)\s+/i, '').charAt(0), t: { paso: pts }, ...habito(e.hermandad),
      x: { id, fecha: e.fecha, anio: Y, tipo: e.tipo, titulo: e.titulo, acto: e.acto || '', fuente: e.fuente, url: e.fuente_url || '', iti, ...(vel ? { vel: Math.round(vel) } : {}) } });
  }
  const fS = path.join(DIR, 'data', 'sitios', c.slug + '.json');
  const sitios = fs.existsSync(fS) ? JSON.parse(fs.readFileSync(fS, 'utf8')).map(([la, lo, t, n]) => [...xy(la, lo), t, n]) : [];
  // Una sede nueva (con coordenada recién llegada) fuera del fondo aparece igual, pero la cámara no llega a ella hasta regenerar el fondo
  const limP = limitesPlano(P), sedesC = sedesCiudad(c, P, R, xy);
  const sinFondo = sedesC.filter((h) => [h.tp, h.cs].some((q) => q && (q[0] < limP[0] || q[0] > limP[2] || q[1] < limP[1] || q[1] > limP[3])));
  if (sinFondo.length) console.warn(`Aviso: ${sinFondo.length} sedes de ${c.nombre} fuera del fondo del plano (${sinFondo.map((h) => h.s).join(', ')}); ejecuta «node tools/plano/afueras.mjs ${c.slug}»`);
  return { ciudad: c.slug, nombre: c.nombre, color: c.color, origen: P.origen, kx: P.kx, ky: P.ky, calles: celdasCalles(P.calles), lim: limP, ...(P.limCentro ? { limCentro: P.limCentro, callesFuera: celdasCalles(P.callesFuera) } : {}), principales: P.principales, templos: P.templos, etiquetas: P.etiquetas || [], ...(P.areas ? { areas: P.areas, rios: P.rios || [], costa: P.costa || [] } : {}), hermandades: hs, sedes: sedesC, nFichas: Object.values(HERM).filter((h) => h.ciudad === c.slug).length, sitios, fuente: Object.values(R.hermandades)[0] ? Object.values(R.hermandades)[0].fuente : '', anio: R.anio };
}
// /en-la-calle/: elegir la ciudad del plano (un punto de su color y su nombre; la colgadura no se repite en listas)
function pageCalleIndice() {
  const caps = D.capitales.filter((c) => fs.existsSync(path.join(DIR, 'data', 'recorridos', c.slug + '.json')));
  const body = `<header class="oc-pagehead"><h1 class="oc-title">En la calle</h1><p class="oc-lead">El plano de cada capital con los recorridos publicados y dónde va cada cofradía a cada hora (posición estimada).</p></header>
<ul class="oc-calle-indice">${caps.map((c) => `<li><a href="${u('en-la-calle/' + c.slug + '/')}" style="--c:${c.color}"><i aria-hidden="true"></i><span>${esc(c.nombre)}</span>${icon('arrow')}</a></li>`).join('')}</ul>`;
  write('en-la-calle/index.html', layout({ title: 'En la calle: los recorridos en el plano', desc: 'Plano de los recorridos de las cofradías de las ocho capitales andaluzas, con la posición estimada de cada una a cada hora.', body, path: 'en-la-calle/', active: 'capitales/', crumbs: [['Portada', u()], ['En la calle', '']] }));
}
// erCuñao: el recorrido en miniatura de cada cofradía de la Semana Santa (ida y regreso simplificados, en las mismas
// coordenadas que el plano) y, de fondo, las calles principales y el río de la zona por donde pasan. Unos KB por capital.
function miniRutas(datos) {
  const dp = (p, t) => { if (p.length < 3) return p; const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); let md = 0, mi = 0; for (let i = 1; i < p.length - 1; i++) { const d = L < 1e-9 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs(dy * p[i][0] - dx * p[i][1] + b[0] * a[1] - b[1] * a[0]) / L; if (d > md) { md = d; mi = i; } } return md > t ? dp(p.slice(0, mi + 1), t).slice(0, -1).concat(dp(p.slice(mi), t)) : [a, b]; };
  const pares = (l) => { const o = []; for (let i = 0; i + 1 < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; };
  const h = {}; let bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const x of datos.hermandades) {
    if (x.x || h[x.s]) continue; const p = x.t.paso || x.t.cruz; if (!p || p.length < 2) continue;
    const ida = p.filter((q) => !q[7]), reg = p.filter((q) => q[7]);
    const regC = reg.length ? (ida.length ? [ida[ida.length - 1]] : []).concat(reg) : [];
    const o = { i: dp(ida.map((q) => [q[0], q[1]]), 4).flat() }; if (regC.length > 1) o.r = dp(regC.map((q) => [q[0], q[1]]), 4).flat();
    if (o.i.length < 4 && !o.r) continue;
    h[x.s] = o; p.forEach((q) => { bb = [Math.min(bb[0], q[0]), Math.min(bb[1], q[1]), Math.max(bb[2], q[0]), Math.max(bb[3], q[1])]; });
  }
  if (!Object.keys(h).length) return { f: [], rio: [], h };
  const pad = 200, B = [bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad], dentro = (q) => q[0] >= B[0] && q[0] <= B[2] && q[1] >= B[1] && q[1] <= B[3];
  const f = (datos.principales || []).map(pares).filter((l) => l.some(dentro)).map((l) => dp(l, 6).flat());
  const rio = (datos.rios || []).map(pares).filter((l) => l.some(dentro)).map((l) => dp(l, 6).flat());
  return { f, rio, h };
}
// Menú «Secciones» (Pablo, 13-nov): el bloque «En la calle» dibuja un trozo del plano real. Por capital, data/menu/<capital>.json:
// «s», las sedes de sus hermandades (cuando no hay ninguna salida a la vista), y «x», cada salida extraordinaria con su recorrido
// y la hora de cada punto (site.js coloca la cruz de guía según la hora). Solo entran las calles del encuadre, que tiene la
// proporción del bloque (358 × 190): el recorrido, a la derecha, y el texto, a la izquierda.
function menuPlano(datos) {
  const AS = 358 / 190, pares = (l) => { const o = []; for (let i = 0; i + 1 < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; };
  const caja = (pts) => pts.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  // fx: en qué parte del ancho va el centro de lo que se enseña; ocupa: qué fracción del ancho puede llenar
  const encuadre = (bb, fx, ocupa) => {
    const w = bb[2] - bb[0], h = bb[3] - bb[1], pad = Math.max(w, h) * 0.1 + 60;
    let H = Math.max(h + 2 * pad, (w + 2 * pad) / ocupa / AS), W = H * AS;
    return [Math.round((bb[0] + bb[2]) / 2 - W * fx), Math.round((bb[1] + bb[3]) / 2 - H / 2), Math.round(W), Math.round(H)];
  };
  const subs = [...(datos.calles || []), ...(datos.callesFuera || [])].flatMap((s) => s.split(/(?=M)/));
  const dentro = (vb, x, y, m) => x > vb[0] - m && x < vb[0] + vb[2] + m && y > vb[1] - m && y < vb[1] + vb[3] + m;
  const calles = (vb) => subs.filter((sp) => { const q = /^M(-?\d+) (-?\d+)/.exec(sp); return q && dentro(vb, +q[1], +q[2], vb[2] * 0.12); }).join('');
  const rios = (vb) => (datos.rios || []).filter((l) => pares(l).some((q) => dentro(vb, q[0], q[1], vb[2] * 0.3)));
  // sedes: el encuadre deja fuera las más alejadas (el 10 % de cada lado), para que el centro se lea
  const sedes = (datos.sedes || []).map((h) => h.tp || h.cs).filter(Boolean).map((q) => [q[0], q[1]]);
  const out = { x: {} };
  if (sedes.length) {
    const xs = sedes.map((q) => q[0]).sort((a, b) => a - b), ys = sedes.map((q) => q[1]).sort((a, b) => a - b), k = Math.floor(sedes.length * 0.1);
    const vb = encuadre([xs[k], ys[k], xs[xs.length - 1 - k], ys[ys.length - 1 - k]], 0.6, 0.8);
    // las sedes, sobre las calles principales (todas las calles de un barrio como el Albaicín pesaban 100 KB); el detalle, solo en los recorridos
    out.s = { vb, f: (datos.principales || []).filter((l) => pares(l).some((q) => dentro(vb, q[0], q[1], 0))), ri: rios(vb), p: sedes, n: sedes.length };
  }
  for (const h of datos.hermandades) {
    if (!h.x || !h.t.paso || h.t.paso.length < 2) continue;
    const p = h.t.paso, vb = encuadre(caja(p), 0.68, 0.58);
    let ant = '';
    const ru = p.map((q) => { const l = q[3] && q[3] !== ant ? q[3] : ''; if (q[3]) ant = q[3]; return [q[0], q[1], q[2], l]; });
    out.x[h.x.id] = { vb, ca: calles(vb), ri: rios(vb), ru };
  }
  return out;
}
// Menú «Secciones» en Semana Santa (pendiente desde el 13-nov; tanda del 30-nov): en la Semana Santa, el bloque «En la calle» enseña
// las cofradías de la jornada que están en la calle, con su recorrido. site.js decide en el navegador, con la hora de Madrid y solo en
// temporada (la misma regla que el plano de la portada), qué jornada toca. Aquí se prepara lo que necesita, de los mismos datos que el
// plano (datosCalle). Se escribe todo el año, como data/calle (que ya lleva estos recorridos): fuera de la Semana Santa no se pide.
//  · MENU_SS[capital]: por jornada, [slug, nombre, desde, hasta, salida] en minutos del día de su jornada (pasada la medianoche, más de
//    1.440). «En la calle», con el criterio de calle.js (actualizar: lo está si la cruz de guía o el paso van por su tramo, y enTramo
//    da «calle» de la primera hora a la última, sin esta): desde que sale la cruz de guía (o el paso, si saliera antes) hasta que entra
//    el último paso. salida: la hora de la cruz de guía. Lo lee data/menu/ss.json (datosMenu).
//  · data/menu/ss/<capital>-<jornada>.json: el recorrido de cada una (el del paso, como en calle.js), simplificado para el bloque
//    (Douglas-Peucker a 5 m), con la hora de cada punto y el nombre de cada lugar oficial donde cambia.
//  · data/menu/ss/<capital>.json: el fondo, las calles principales y el río alrededor de todos sus recorridos (1,5 km), en un solo
//    trazado. Por jornada habría que repetirlo (en Sevilla, de 30 a 180 KB cada una); así se pide una vez por capital.
const MENU_SS = {};
// Douglas-Peucker: los índices de los puntos que se quedan (p: [[x, y], …]; t: tolerancia, en metros)
function dpIdx(p, t, a = 0, b = p.length - 1, out = new Set([0, p.length - 1])) {
  if (b - a < 2) return out;
  const [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
  let md = 0, mi = -1;
  for (let i = a + 1; i < b; i++) { const d = L < 1e-9 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs(dy * p[i][0] - dx * p[i][1] + bx * ay - by * ax) / L; if (d > md) { md = d; mi = i; } }
  if (md > t) { out.add(mi); dpIdx(p, t, a, mi, out); dpIdx(p, t, mi, b, out); }
  return out;
}
function menuSemanaSanta(datos, c) {
  const J = {}, xs = [], ys = [];
  for (const h of datos.hermandades) { if (h.x) continue; (J[h.d] = J[h.d] || []).push(h); }
  if (!Object.keys(J).length) return;
  const dir = path.join(DIST, 'data', 'menu', 'ss'); fs.mkdirSync(dir, { recursive: true });
  const jornadas = {};
  for (const [d, hs] of Object.entries(J).sort((a, b) => dayIdx(a[0]) - dayIdx(b[0]))) {
    const ventanas = [], rutas = {};
    for (const h of hs.sort((a, b) => (a.o || 0) - (b.o || 0))) {
      const p = h.t.paso || h.t.cruz, cz = h.t.cruz || p, i0 = Math.min(p[0][2], cz[0][2]), i1 = Math.max(p[p.length - 1][2], cz[cz.length - 1][2]);
      // la más larga, El Cerro, está 15 h en la calle: más de 18 es un horario mal leído (Jaén, El Resucitado, el 30-nov: de 19:30 a
      // las 23:30 del día siguiente), que tendría la cofradía «en la calle» en el menú todo el lunes. Se queda fuera y se avisa
      if (i1 - i0 > 18 * 60) { console.warn(`Aviso: ${h.n} (${c.nombre}, ${d}) estaría ${Math.round((i1 - i0) / 60)} h en la calle según su recorrido; no sale en el menú «Secciones» hasta corregir sus horas`); continue; }
      ventanas.push([h.s, h.n, i0, i1, cz[0][2]]);
      const keep = dpIdx(p.map((q) => [q[0], q[1]]), 5);
      let ant = ''; p.forEach((q, i) => { if (!q[6] && q[3] && q[3] !== ant) keep.add(i); if (q[3]) ant = q[3]; });
      ant = '';
      rutas[h.s] = [...keep].sort((a, b) => a - b).map((i) => { const q = p[i], l = q[3] && q[3] !== ant ? q[3] : ''; if (q[3]) ant = q[3]; return l ? [q[0], q[1], q[2], l] : [q[0], q[1], q[2]]; });
      for (const q of p) { xs.push(q[0]); ys.push(q[1]); }
    }
    const f = `${c.slug}-${slugify(d)}.json`;
    fs.writeFileSync(path.join(dir, f), JSON.stringify({ h: rutas }));
    jornadas[d] = { u: u('data/menu/ss/' + f), h: ventanas };
  }
  // el fondo: lo que cae a menos de 1,5 km de algún recorrido (por caja), partido donde sale de ella; cada línea, de vértice a vértice
  const m = 1500, B = [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m];
  const dentro = (x, y) => x > B[0] && x < B[2] && y > B[1] && y < B[3];
  const trazado = (lineas) => {
    let d = '';
    for (const l of lineas) {
      let tramo = [];
      // en coordenadas relativas, como celdasCalles (pesa la mitad)
      const cierra = () => { if (tramo.length >= 4) { d += 'M' + tramo[0] + ' ' + tramo[1] + 'l'; for (let i = 2; i < tramo.length; i += 2) { const dx = tramo[i] - tramo[i - 2], dy = tramo[i + 1] - tramo[i - 1]; d += (i > 2 && dx >= 0 ? ' ' : '') + dx + (dy >= 0 ? ' ' : '') + dy; } } tramo = []; };
      for (let i = 0; i + 1 < l.length; i += 2) { if (dentro(l[i], l[i + 1]) || (i >= 2 && dentro(l[i - 2], l[i - 1])) || (i + 3 < l.length && dentro(l[i + 2], l[i + 3]))) tramo.push(l[i], l[i + 1]); else cierra(); }
      cierra();
    }
    return d;
  };
  fs.writeFileSync(path.join(dir, c.slug + '.json'), JSON.stringify({ f: trazado(datos.principales || []), ri: trazado(datos.rios || []) }));
  MENU_SS[c.slug] = { y: datos.anio || '', f: u('data/menu/ss/' + c.slug + '.json'), j: jornadas };
}
// Fechas de cada jornada de la próxima Semana Santa (o de la que está en curso), como las de la portada y las de «En la calle»
function fechasJornadas() {
  const N = madridNow(), anio = (Date.UTC(N.y, N.m - 1, N.d) > easter(N.y) + 864e5) ? N.y + 1 : N.y, P = easter(anio), f = {};
  for (const sl of SLOTS) for (const d of sl.dias) f[d] = isoDay(P + sl.off * 864e5);
  f['Viernes de Dolores'] = isoDay(P - 9 * 864e5); f['Sábado de Pasión'] = isoDay(P - 8 * 864e5);
  return { anio, f };
}
// capital → el objeto de datosCalle() que se acaba de escribir en /data/calle/ (paqueteApp lo parte en recorridos y sedes)
const CALLE_APP = new Map();
// «En la calle» fuera de Semana Santa (rediseño del 1-dic-2026: la opción A con retoques que eligió Pablo; especificación en
// EQUIPO/REDISENO-PLANO-SEDES.md). El plano de las sedes casi a pantalla completa, con:
//   · una barra fina con «En la calle» y la capital, que es su selector;
//   · la columna del pulgar («i», dónde estoy, acercar y alejar) y el chip «+N más lejos» (plano.js);
//   · una hoja con dos alturas: plegada, la cuenta atrás y las cifras; desplegada, el buscador, «Semana Santa <año>» y la lista.
// En el ordenador (900 px o más) la hoja es un panel fijo a la izquierda, con lo mismo y en el mismo orden. Lo mueve assets/sedes.js
// con assets/plano.js; sin JavaScript se ve la lista. En el HTML van la barra, la hoja, los botones y el plano, en ese orden
// (lo de encima lo pone el z-index): con el teclado y el lector de pantalla se llega antes a la lista que a cada sede del plano. Las cifras salen de los datos: las sedes con coordenada y las fichas de la capital.
// Con una salida extraordinaria anunciada, una fila en oro encima de la cuenta atrás lleva a su recorrido (?dia=…): es el plano de
// recorridos de siempre, guardado en una <template> («ex»). La otra («ss») es el plano de Semana Santa entero, que sedes.js pone si
// la fecha de Madrid (o el reloj de prueba) ya cae en Semana Santa: así el plano de recorridos nunca cambia.
function pageSedes(c, datos, ex, ss) {
  const sedes = datos.sedes || [], nf = datos.nFichas || sedes.length, faltan = Math.max(0, nf - sedes.length), enPlano = new Set(sedes.map((h) => h.s));
  // la lista, ordenada sin contar el artículo («La Macarena», en la eme)
  const clave = (n) => norm(String(n).replace(/^(el|la|los|las)\s+/i, ''));
  const porNombre = (a, b) => clave(a.n).localeCompare(clave(b.n), 'es');
  const sedeDe = (h) => h.sede || (h.tp && h.tp[2]) || (h.cs && h.cs[2]) || '';
  const med = (img, f) => `<img class="oc-sd-med" src="${esc(img)}" alt="" width="48" height="48" loading="lazy" decoding="async"${f ? ` style="object-position:${esc(f)}"` : ''}>`;
  const flecha = '<svg class="oc-sd-chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7"/></svg>';
  const filas = sedes.slice().sort(porNombre).map((h) => `<li><button type="button" class="oc-sd-fila" data-s="${esc(h.s)}" data-q="${esc(norm([h.n, sedeDe(h), h.tp && h.tp[2], h.cs && h.cs[2]].filter(Boolean).join(' ')))}">${med(h.img, h.f)}<span class="oc-sd-fila-t"><strong>${esc(h.n)}</strong><span>${esc(sedeDe(h))}</span></span>${flecha}</button></li>`).join('');
  // las que aún no tienen su sede comprobada, al final, con su nota y un enlace a su ficha
  const sinUbicar = Object.values(HERM).filter((h) => h.ciudad === c.slug && !enPlano.has(h.slug)).map((h) => { const im = h.imagen; return { s: h.slug, n: h.nombre, sede: h.sede || '', img: im && im.local && !im.escudo ? u(localUrl(im, im.sizes[0])) : medUrl(h, c), f: im && im.local && im.foco ? im.foco : '' }; }).sort(porNombre);
  const filasSin = sinUbicar.map((h) => `<li><a class="oc-sd-fila is-sin" href="${u('hermandad/' + h.s + '/')}" data-q="${esc(norm(h.n + ' ' + h.sede))}">${med(h.img, h.f)}<span class="oc-sd-fila-t"><strong>${esc(h.n)}</strong><span>${h.sede ? esc(h.sede) + ' · ' : ''}<em>Aún sin ubicar en el plano</em></span></span>${flecha}</a></li>`).join('');
  // cuenta atrás al Viernes de Dolores, el día que vuelven los recorridos (TEMPORADA.desde; Pablo, 6-dic) (sedes.js la corrige con la fecha de Madrid de quien la mira; «mañana» y «hoy» al final)
  const N = madridNow(), ramos = TEMPORADA.ramos, vuelven = TEMPORADA.desde, [ry, rm, rd] = vuelven.split('-').map(Number), msR = Date.UTC(ry, rm - 1, rd);
  const faltanDias = Math.max(0, Math.round((msR - Date.UTC(N.y, N.m - 1, N.d)) / 864e5));
  const numero = faltanDias > 1 ? String(faltanDias) : faltanDias === 1 ? 'Mañana' : 'Hoy', unidad = faltanDias > 1 ? 'días' : '';
  const fechaR = fmtDay(msR, { day: 'numeric', month: 'long', year: 'numeric' }), fechaRc = fmtDay(msR, { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '').replace(/ /g, '\u00a0');
  const corta = (faltanDias > 1 ? `${faltanDias} días` : numero) + ` · Viernes de Dolores, ${fechaRc}`;
  const cifra = sedes.length ? `${sedes.length === 1 ? '1 hermandad' : sedes.length + ' hermandades'} en el plano` : 'Aún no hay sedes con ubicación comprobada';
  const cifra2 = faltan && sedes.length ? (faltan === 1 ? '1 aún sin ubicar' : faltan + ' aún sin ubicar') : '';
  // salida extraordinaria anunciada: una fila en oro por cada una (sedes.js quita las que ya han pasado); si no hay, no se dice nada
  const TIPO_X = { magna: 'Procesión magna', traslado: 'Traslado', procesion: 'Procesión' };
  const diaX = (f) => { const [y, m, d] = f.split('-').map(Number); return fmtDay(Date.UTC(y, m - 1, d), { weekday: 'long', day: 'numeric', month: 'long' }); };
  const filaEx = (h) => `<a class="oc-sd-extra" href="?dia=${encodeURIComponent(h.d)}" data-fecha="${h.x.fecha}"><span class="oc-sd-extra-t"><small>${esc(TIPO_X[h.x.tipo] || 'Salida extraordinaria')}</small><strong>${esc(h.n)}</strong><time datetime="${h.x.fecha}">${esc(diaX(h.x.fecha))}</time></span>${flecha}</a>`;
  const extras = ex.extras.map(filaEx).join('');
  // «Cómo leer el plano»: el color, solo si las sedes de la capital lo llevan (con unas muestras de sus colores)
  const colores = [...new Set(sedes.map((h) => h.col).filter(Boolean))].slice(0, 3), conColor = sedes.filter((h) => h.col).length;
  const ESP = '<svg viewBox="-12 -38 24 40" aria-hidden="true" focusable="false"><path class="oc-sd-ley-esp" d="M-10 0V-17Q-10 -25 0 -29Q10 -25 10 -17V0Z"/><path class="oc-sd-ley-cruz" d="M0 -29V-36M-3 -33.2H3"/></svg>';
  const CASA = '<svg viewBox="-12 -24 24 26" aria-hidden="true" focusable="false"><path class="oc-sd-ley-casa" d="M-9 0V-14L0 -21L9 -14V0Z"/></svg>';
  const ley = `<li>${ESP}<span>Templo</span></li><li>${CASA}<span>Casa hermandad</span></li><li><i class="oc-sd-ley-n" aria-hidden="true">3</i><span>Varias juntas: toca para separarlas</span></li>${conColor ? `<li><span class="oc-sd-ley-col" aria-hidden="true">${colores.map((x) => `<i style="background:${x}"></i>`).join('')}</span><span>El color es el de su hábito${conColor < sedes.length ? '; sin hábito descrito, el de la capital' : ''}</span></li>` : ''}`;
  const caps = D.capitales.filter((x) => fs.existsSync(path.join(DIR, 'data', 'recorridos', x.slug + '.json')));
  const icoYo = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="7.5"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/></svg>';
  const temporada = { modo: TEMPORADA.modo, desde: TEMPORADA.desde, hasta: TEMPORADA.hasta, ramos };
  const body = `<section class="oc-sd" data-sedes="${u('data/calle/' + c.slug + '.json')}" data-temporada='${esc(JSON.stringify(temporada))}' data-calle-js="${u('assets/calle.js')}?v=${HUELLA.calle}" data-nombre="${esc(c.nombre)}" data-estado="plegada" aria-labelledby="sd-t" style="--c:${c.color}">
  <header class="oc-sd-barra">
    <a class="oc-sd-volver" href="${capHref(c)}" aria-label="Volver a la Semana Santa de ${esc(c.nombre)}">${icon('back')}</a>
    <div class="oc-sd-tit">
      <h1 class="oc-sd-kicker" id="sd-t">En la calle<span class="oc-sr"> · ${esc(c.nombre)}: sedes de las hermandades</span></h1>
      <button class="oc-sd-capital" type="button" data-sd-capital aria-expanded="false" aria-controls="sd-capitales"><i aria-hidden="true"></i><span>${esc(c.nombre)}</span><span class="oc-sr">. Cambiar de capital</span><svg viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1.5 1.8 6 6.2l4.5-4.4"/></svg></button>
    </div>
    <ul class="oc-sd-capitales" id="sd-capitales" data-sd-capitales aria-label="Elige capital">${caps.map((x) => `<li><a href="${u('en-la-calle/' + x.slug + '/')}" data-slug="${x.slug}" style="--c:${x.color}"${x.slug === c.slug ? ' aria-current="page"' : ''}><i aria-hidden="true"></i>${esc(x.nombre)}</a></li>`).join('')}</ul>
  </header>
  <section class="oc-sd-hoja" data-sd-hoja aria-label="Hermandades de ${esc(c.nombre)}">
    <div class="oc-sd-tirador" data-sd-tirador>
      <span class="oc-sd-asa" aria-hidden="true"></span>
      ${extras ? `<div class="oc-sd-extras">${extras}</div>` : ''}
      <div class="oc-sd-cab">
        <p class="oc-sd-cuenta" data-sd-cuenta data-ramos="${vuelven}"><span class="oc-sd-dias"><b data-sd-num>${numero}</b><small data-sd-uni${unidad ? '' : ' hidden'}>días</small></span><span class="oc-sd-vuelven"><strong>Los recorridos vuelven el Viernes de Dolores</strong><span>${esc(fechaR)}</span></span><span class="oc-sd-corta" data-sd-corta>${esc(corta)}</span></p>
        <p class="oc-sd-cifras"><span class="oc-sd-cifra">${cifra}</span>${cifra2 ? `<span class="oc-sd-faltan"><span class="oc-sd-punto"> · </span>${cifra2}</span>` : ''}</p>
        <span class="oc-sd-ver" aria-hidden="true"><span data-sd-ver>Ver lista</span><svg viewBox="0 0 12 8" focusable="false"><path d="M1.5 6.2 6 1.8l4.5 4.4"/></svg></span>
        <button class="oc-sd-abrir" type="button" data-sd-abrir aria-expanded="false" aria-controls="sd-cuerpo"><span class="oc-sr" data-sd-ver-sr>Ver lista de hermandades</span></button>
      </div>
    </div>
    <div class="oc-sd-cuerpo" id="sd-cuerpo" data-sd-cuerpo>
      <div class="oc-sd-buscar"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg><input type="search" id="sd-q" data-sd-q placeholder="Busca tu hermandad o su templo" aria-label="Busca tu hermandad o su templo" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div>
      <a class="oc-sd-ss" href="${u('proxima-semana-santa/')}#${c.slug}">Semana Santa ${TEMPORADA.anio}${flecha}</a>
      <p class="oc-sr" data-sd-res role="status" aria-live="polite"></p>
      <ul class="oc-sd-lista" data-sd-lista aria-label="Hermandades de ${esc(c.nombre)}">${filas}${filasSin}</ul>
      <p class="oc-sd-nada" data-sd-nada hidden>Ninguna hermandad ni templo se llama así.</p>
    </div>
  </section>
  <section class="oc-sd-ficha" data-sd-ficha aria-labelledby="sd-ficha-t" inert>
    <div class="oc-sd-ficha-cab" data-sd-tirador-ficha><span class="oc-sd-asa" aria-hidden="true"></span><h2 class="oc-sd-ficha-t" id="sd-ficha-t" data-sd-ficha-t tabindex="-1"></h2><button class="oc-iconbtn" type="button" data-sd-cerrar aria-label="Cerrar y volver a la lista">${icon('x')}</button></div>
    <div class="oc-sd-ficha-cuerpo" data-sd-ficha-c></div>
  </section>
  <div class="oc-sd-pulgar" role="group" aria-label="Plano">
    <button type="button" data-sd-ley aria-expanded="false" aria-controls="sd-ley" aria-label="Cómo leer el plano"><span aria-hidden="true">i</span></button>
    <button type="button" data-sd-yo aria-label="Dónde estoy">${icoYo}</button>
    <button type="button" data-sd-zoom="0.6" aria-label="Acercar"><span aria-hidden="true">+</span></button>
    <button type="button" data-sd-zoom="1.6" aria-label="Alejar"><span aria-hidden="true">−</span></button>
  </div>
  <div class="oc-sd-ley" id="sd-ley" data-sd-ley-caja hidden><p class="oc-sd-ley-t">Cómo leer el plano</p><ul>${ley}</ul></div>
  <p class="oc-sd-aviso" data-sd-aviso role="status" aria-live="polite"></p>
  <div class="oc-sd-mapa" data-sd-mapa></div>
</section>
<noscript><style>html:has(.oc-sd),html:has(.oc-sd) body{overflow:visible}html:has(.oc-sd) .oc-footer,html:has(.oc-sd) .oc-crumbs{display:revert!important}.oc-sd{position:static;background:none;overflow:visible;contain:none}.oc-sd-mapa,.oc-sd-pulgar,.oc-sd-ley,.oc-sd-aviso,.oc-sd-ficha,.oc-sd-asa,.oc-sd-ver,.oc-sd-abrir,.oc-sd-capital{display:none!important}.oc-sd-barra,.oc-sd-hoja{position:static;transform:none;translate:none;height:auto;margin:12px 0;box-shadow:none;border-radius:14px}.oc-sd-capitales{display:flex;flex-wrap:wrap;position:static;box-shadow:none;border:0}.oc-sd-cuerpo{overflow:visible}</style><p class="oc-note">El plano necesita JavaScript; aquí tienes la lista de las hermandades de ${esc(c.nombre)}.</p></noscript>
${ex.extras.length ? `<template data-sd-plantilla="ex">${ex.body}</template>` : ''}
<template data-sd-plantilla="ss">${ss.body}</template>`;
  write(`en-la-calle/${c.slug}/index.html`, layout({ title: `Recorridos y templos de la Semana Santa de ${c.nombre}`, desc: `Las sedes de las hermandades de ${c.nombre} en el plano, la cuenta atrás para la Semana Santa y las salidas extraordinarias anunciadas.`, body, path: `en-la-calle/${c.slug}/`, active: 'capitales/', head: `<link rel="stylesheet" href="${u('assets/portada.css')}?v=${HUELLA.portada}"><link rel="stylesheet" href="${u('assets/sedes.css')}?v=${HUELLA.sedescss}"><script src="${u('assets/plano.js')}?v=${HUELLA.plano}" defer></script><script src="${u('assets/sedes.js')}?v=${HUELLA.sedes}" defer></script>`, crumbs: [['Portada', u()], [c.nombre, capHref(c)], ['En la calle', '']] }));
}
function pageCalle(c) {
  const datos = datosCalle(c); if (!datos) return;
  {
    const f = String(datos.fuente || ''); const re = /https?:\/\/[^\s·]+/g; const urls = f.match(re) || [];
    const resto = f.replace(re, '').replace(/^[\s·]+|[\s·]+$/g, '').replace(/^\((.*)\)$/, '$1').trim();
    const que = 'recorridos y horas de «En la calle»' + (resto && urls.length ? ' (' + esc(resto) + ')' : '');
    FUENTE_CALLE.set(c.slug, urls.length ? `<ul class="oc-fuentes">${urls.map((x) => `<li><a href="${esc(x)}" target="_blank" rel="noopener">${esc(nombreWeb(x))}</a><span>${que}</span></li>`).join('')}</ul>` : f ? `<ul class="oc-fuentes"><li>${esc(f)}<span>${que}</span></li></ul>` : '');
  }
  CALLE_APP.set(c.slug, datos);
  fs.mkdirSync(path.join(DIST, 'data', 'calle'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'data', 'calle', c.slug + '.json'), JSON.stringify(datos));
  fs.mkdirSync(path.join(DIST, 'data', 'menu'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'data', 'menu', c.slug + '.json'), JSON.stringify(menuPlano(datos)));
  menuSemanaSanta(datos, c);
  fs.mkdirSync(path.join(DIST, 'data', 'cunao', 'g'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'data', 'cunao', 'g', c.slug + '.json'), JSON.stringify(miniRutas(datos)));
  const N = madridNow(); const anio = (Date.UTC(N.y, N.m - 1, N.d) > easter(N.y) + 864e5) ? N.y + 1 : N.y; const P = easter(anio);
  const fechasSS = {}; for (const sl of SLOTS) for (const d of sl.dias) fechasSS[d] = isoDay(P + sl.off * 864e5);
  fechasSS['Viernes de Dolores'] = isoDay(P - 9 * 864e5); fechasSS['Sábado de Pasión'] = isoDay(P - 8 * 864e5);
  // En Semana Santa, el plano de recorridos, tal cual. Fuera, la pantalla de las sedes (pageSedes), que guarda este mismo plano en una
  // <template> por si hace falta: el de las salidas extraordinarias vigentes (lo que antes era esta página fuera de temporada) y el de
  // Semana Santa entero (para el reloj de prueba y por si la fecha llega antes que la compilación del día)
  const FUERA_HOY = TEMPORADA.fuera, hoyC = isoDay(Date.UTC(N.y, N.m - 1, N.d));
  const recorridos = (FUERA) => {
    const fechas = { ...fechasSS };
    const dias = FUERA ? [] : [...new Set(datos.hermandades.filter((h) => !h.x).map((h) => h.d))].sort((a, b) => dayIdx(a) - dayIdx(b));
    // salidas extraordinarias y magnas: su propio grupo de pestañas, por fecha (calle.js apaga las ya celebradas)
    const extras = datos.hermandades.filter((h) => h.x && (!FUERA || h.x.fecha >= hoyC)).sort((a, b) => a.x.fecha.localeCompare(b.x.fecha));
    for (const h of extras) fechas[h.d] = h.x.fecha;
    const tabExtra = (h) => `<button type="button" role="tab" aria-selected="false" class="is-extra" data-dia="${esc(h.d)}" data-fecha="${h.x.fecha}" title="${esc(h.x.titulo)}">${esc(h.d)}</button>`;
    const body = `<header class="oc-calle-head"><h1 class="oc-title">En la calle · ${esc(c.nombre)}</h1><p class="oc-lead">${FUERA ? `Las salidas extraordinarias anunciadas en ${esc(c.nombre)}, sobre su plano: dónde va la cofradía a cada hora. Fuera de Semana Santa no se enseñan los recorridos de ${datos.anio}.` : `Dónde va cada cofradía, minuto a minuto, sobre el plano de ${esc(c.nombre)}. Elige jornada${extras.length ? ' o salida extraordinaria' : ''} y hora, o pulsa reproducir. Toca una cofradía y verás su recorrido entero.`}</p></header>
<section class="oc-calle" data-calle="${u('data/calle/' + c.slug + '.json')}" data-fechas='${esc(JSON.stringify(fechas))}' data-calle3d="${u('assets/calle3d.js')}?v=${HUELLA.calle3d}" data-hilo="${u('assets/ciudad3d.js')}?v=${HUELLA.ciudad3d}" data-motor="${u('assets/ciudad3d-motor.js')}?v=${HUELLA.ciudad3dmotor}" data-ciudad="${u('assets/ciudad3d/' + c.slug + '.bin')}?v=${HUELLA_CIUDADES}" style="--c:${c.color};--c-plate:${fondoLegible(c.color)}">
  <div class="oc-calle-dias" role="tablist" aria-label="Jornada">${dias.map((d, i) => `<button type="button" role="tab" aria-selected="${i ? 'false' : 'true'}" data-dia="${esc(d)}">${esc(d)}</button>`).join('')}${extras.length ? `<span class="oc-calle-dias-sep" aria-hidden="true">Extraordinarias y magnas</span>${extras.map(tabExtra).join('')}` : ''}</div>
  <div class="oc-calle-mapa" data-mapa><svg class="oc-calle-svg" aria-label="Plano de ${esc(c.nombre)} con los recorridos" role="img"></svg>
    <div class="oc-calle-ctl"><button class="oc-calle-btn" type="button" data-zoom="1" aria-label="Acercar">+</button><button class="oc-calle-btn" type="button" data-zoom="-1" aria-label="Alejar">−</button><button class="oc-calle-btn" type="button" data-yo aria-label="Mi ubicación"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="currentColor"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" stroke="currentColor" stroke-width="1.8"/></svg></button><button class="oc-calle-btn" type="button" data-encuadrar aria-label="Ver toda la jornada"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button class="oc-calle-btn" type="button" data-3d aria-label="Ciudad en 3D" aria-pressed="false" hidden>3D</button></div>
    <p class="oc-calle-leyenda" data-leyenda hidden><span class="is-ida">Ida</span><span class="is-regreso">Regreso</span><span class="is-ahora" hidden>Por dónde va</span><span class="is-luego" hidden>Próxima media hora</span><span class="is-estimado" hidden>Tramo estimado</span></p>
    <p class="oc-calle-osm">Plano: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© colaboradores de OpenStreetMap</a></p>
  </div>
  <div class="oc-calle-reloj"><button class="oc-calle-play" type="button" data-play aria-label="Reproducir la jornada" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></button><div class="oc-calle-tiempo"><output class="oc-calle-hora" data-hora>--:--</output><input type="range" min="0" max="1" step="1" value="0" data-tiempo aria-label="Hora"></div><button class="oc-calle-ahora" type="button" data-ahora>Ahora</button></div>
  <h2 class="oc-h2">Cofradías de la jornada</h2>
  <ol class="oc-calle-lista" data-lista aria-live="polite"></ol>
  <section class="oc-ruta" aria-labelledby="ruta-t">
    <h2 class="oc-h2" id="ruta-t">Tu ruta de penitencia</h2>
    <p class="oc-ruta-intro">Te propongo dónde ponerte en cada momento para ver las cofradías de la jornada, cuánto se anda entre un sitio y otro y dónde tomar algo o comprar agua cerca.</p>
    <form class="oc-ruta-form" data-ruta-form>
      <label class="oc-field"><span class="oc-label">Empiezo a las</span><select data-ruta-inicio></select></label>
      <label class="oc-field"><span class="oc-label">Durante</span><select data-ruta-horas><option value="3">3 horas</option><option value="5" selected>5 horas</option><option value="8">8 horas</option></select></label>
      <fieldset class="oc-ruta-modo"><legend class="oc-label">Prefiero</legend><label><input type="radio" name="modo" value="maximo" checked><span>Ver el máximo</span></label><label><input type="radio" name="modo" value="tranquilo"><span>Evitar la bulla</span></label></fieldset>
      <button class="oc-btn" type="submit">Crear mi ruta</button>
    </form>
    <ol class="oc-ruta-paradas" data-ruta-paradas aria-live="polite"></ol>
    <p class="oc-note">La afluencia es una estimación según cuántas cofradías coinciden en la zona; los locales salen de OpenStreetMap y conviene confirmar su horario en Semana Santa.</p>
  </section>
  <div class="oc-sheet oc-calle-ficha" hidden data-ficha><div class="oc-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="calle-ficha-t"><div class="oc-sheet-head"><p class="oc-sheet-title" id="calle-ficha-t" data-ficha-titulo></p><button class="oc-iconbtn" type="button" data-ficha-cerrar aria-label="Cerrar">${icon('x')}</button></div><div data-ficha-cuerpo></div></div></div>
</section>
<p class="oc-note"${FUERA ? ' hidden' : ''}>Recorridos del último itinerario publicado (${datos.anio}). La posición es una <strong>estimación</strong> a partir de las horas de paso: el cortejo puede ir adelantado o retrasado. Cuando se publiquen los itinerarios de ${anio}, se actualizarán. En la vista 3D, la altura de muchos edificios es aproximada.</p>
<noscript><p class="oc-note">El mapa necesita JavaScript. Consulta los horarios en la página de <a href="${capHref(c)}">la Semana Santa de ${esc(c.nombre)}</a>.</p></noscript>`;
    return { extras, body };
  };
  if (FUERA_HOY) return pageSedes(c, datos, recorridos(true), recorridos(false));
  const { body } = recorridos(false);
  write(`en-la-calle/${c.slug}/index.html`, layout({ title: `Recorridos de la Semana Santa de ${c.nombre}`, desc: `Mapa de los recorridos de las cofradías de ${c.nombre}, con la posición estimada de cada una a cada hora y cómo llegar.`, body, path: `en-la-calle/${c.slug}/`, active: 'capitales/', head: `<link rel="stylesheet" href="${u('assets/portada.css')}?v=${HUELLA.portada}"><script src="${u('assets/calle.js')}?v=${HUELLA.calle}" defer></script>`, crumbs: [['Portada', u()], [c.nombre, capHref(c)], ['En la calle', '']] }));
}

// ---------- erCuñao: datos compactos que consulta el asistente (sin IA, todo en el navegador) ----------
function datosCunao() {
  const N = madridNow(); const anio = (Date.UTC(N.y, N.m - 1, N.d) > easter(N.y) + 864e5) ? N.y + 1 : N.y; const P = easter(anio);
  const fechas = {}; for (const sl of SLOTS) for (const d of sl.dias) fechas[d] = isoDay(P + sl.off * 864e5);
  fechas['Viernes de Dolores'] = isoDay(P - 9 * 864e5); fechas['Sábado de Pasión'] = isoDay(P - 8 * 864e5);
  const conMapa = new Set(D.capitales.filter((c) => fs.existsSync(path.join(DIR, 'data', 'recorridos', c.slug + '.json'))).map((c) => c.slug));
  // Tablas compartidas: bandas e imagineros se citan por índice para que el JSON siga siendo ligero
  const B = [], bIdx = new Map();
  const banda = (slug, nombre) => { const k = slug || 'n:' + nombre; if (!bIdx.has(k)) { const b = slug && BANDA[slug]; bIdx.set(k, B.length); B.push([b ? b.slug : '', b ? b.nombre : nombre, b ? b.tipo || '' : '', b ? b.localidad || '' : '']); } return bIdx.get(k); };
  // con la primera frase de su biografía (solo las que tienen fuente): «¿De dónde era León Ortega?»
  const I = D.imagineros.map((i) => [i.slug, i.nombre, i.vida || '', i.escuela || '', i.bio && i.fuente_url ? (i.bio.match(/^.+?\.(?=\s|$)/) || [i.bio])[0] : '']);
  const iIdx = new Map(D.imagineros.map((i, k) => [i.slug, k]));
  const hhmm = (t) => { const m = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return m ? m[1].padStart(2, '0') + ':' + m[2] : ''; };
  const lugarOk = (s) => /[a-záéíóúñ]{3}/i.test(s || '') && !/^(.)\1+$/.test(s);
  // El itinerario oficial calle a calle de cada hermandad, donde lo hay (Huelva: el del Consejo de Hermandades, en
  // tools/itinerarios/huelva-2026-consejo.json): itiOficial(ciudad, slug) da una función que dice si nombra un sitio del programa. Se
  // empareja como en enrutar.mjs: por el núcleo del nombre (sin «Calle», «Plaza»…), cada parte de «Rascón/Bocas» por separado, con
  // los alias de «El Llamador» (alias-calles-<ciudad>.json: «Hernán Crtés») y los del Consejo que OSM escribe de otra manera.
  const OFICIAL_CIUDAD = { huelva: 'huelva-2026-consejo.json' }, ALIAS_OFI = { 'obispo garcia la higuera': 'obispo garcia lahiguera', 'camarada juan cerrejon': 'camarada cerrejon limon', 'xii de octubre': '12 de octubre', 'escacena de campo': 'escacena del campo', 'rio guadaira': 'rio guadaria' };
  const normO = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const nucO = (s) => normO(s).replace(/^(calle|plaza|pl|pza|avenida|avda|avd|av|paseo|puente|cuesta|glorieta|callejon|ronda|carrera|camino|pasaje|travesia|alameda|plazuela|explanada|carretera)\s+/, '').replace(/^(de las|de los|de la|del|de)\s+/, '').trim();
  const casaO = (x, n) => !!n && (x === n || n.endsWith(' ' + x) || x.endsWith(' ' + n) || (x.length >= 5 && n.includes(x)) || (n.length >= 5 && x.includes(n)) || (() => { const pa = (z) => z.split(' ').filter((w) => w.length >= 3 && !/^(del|las|los)$/.test(w)), q = new Set(pa(x)), w = pa(n); return w.length >= 2 && w.every((t) => q.has(t)); })());
  const OFI_CACHE = {};
  const itiOficial = (ciudad, slug) => {
    if (!OFICIAL_CIUDAD[ciudad]) return null;
    if (!OFI_CACHE[ciudad]) {
      const fo = path.join(DIR, '..', 'tools', 'itinerarios', OFICIAL_CIUDAD[ciudad]), fa = path.join(DIR, '..', 'tools', 'itinerarios', 'alias-calles-' + ciudad + '.json');
      const al = fs.existsSync(fa) ? Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(fa, 'utf8'))).filter(([k, v]) => !/^[_@]/.test(k) && typeof v === 'string').map(([k, v]) => [normO(k), v])) : {};
      OFI_CACHE[ciudad] = { H: fs.existsSync(fo) ? JSON.parse(fs.readFileSync(fo, 'utf8')).hermandades : {}, al };
    }
    const { H, al } = OFI_CACHE[ciudad], it = H[slug] && H[slug].itinerario; if (!it) return null;
    const lista = it.split(/,|\.(?:\s|$)/).flatMap((x) => x.split(/\s+y\s+/)).map(nucO).map((x) => ALIAS_OFI[x] || x).filter((x) => x.length >= 3 && x !== 'templo' && !/oficial$/.test(x));
    return (lugar) => [lugar, ...String(lugar).split('/'), al[normO(lugar)] || ''].map(nucO).filter((n) => n.length >= 3).some((n) => lista.some((x) => casaO(x, n)));
  };
  // Recorridos: el tramo principal (paso; si no, palio o cruz de guía) como [hora, lugar, exacta]
  const R = {};
  for (const c of D.capitales) {
    const f = path.join(DIR, 'data', 'recorridos', c.slug + '.json'); if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, 'utf8')); R[c.slug] = { anio: j.anio, r: {} };
    for (const [slug, e] of Object.entries(j.hermandades)) {
      if (!HERM[slug]) continue;
      const k = e.tramos.paso ? 'paso' : e.tramos.palio ? 'palio' : Object.keys(e.tramos)[0]; if (!k) continue;
      const pts = [], calles = []; let prev = '';
      for (const p of e.tramos[k]) {
        // calles sin hora publicada (Málaga solo da hora en unos pocos puntos): sirven para «¿pasa por Larios?», sin hora
        const t = hhmm(p.hora) || hhmm(p.fila); if (!t) { const l = limpiaLugar(p.lugar || '').trim(); if (lugarOk(l) && !calles.includes(l)) calles.push(l); continue; }
        const l = limpiaLugar(p.lugar).replace(/\s*\(\d{1,2}[,.:]\d{2}\)/g, '').replace(/\b\d{1,2}[:.]\d{2}\b/g, '').replace(/\s+/g, ' ').trim();
        const cof = /carrera|catedral/.test(p.como || '') || /carrera oficial|c\. ?oficial|tribuna( principal| oficial)?\b|\bs\.?i\.?\s?catedral\b|^(la )?catedral\b/i.test(l) || (c.slug === 'sevilla' && /^(la )?campana\b/i.test(l)) ? 1 : 0;
        if (!lugarOk(l) && pts.length) continue;
        if (l === prev && pts.length) continue; prev = l;
        pts.push([t, lugarOk(l) ? l : '', p.hora ? 1 : 0, cof]);
      }
      // La franja es solo la fila de la rejilla, como en el plano (datosCalle): una hora aproximada que cae antes de la hora exacta
      // anterior o después de la siguiente se lleva a esa hora exacta (sigue con «≈»). Antes, en «¿Por dónde pasa…?», el palio de
      // Vera Cruz y Oración de Huelva iba por «Concepción ≈ 00:30» y después entraba en el templo a las 00:10 (revisión del 30-nov).
      {
        const mm = pts.map((q) => { const x = /^(\d{1,2}):(\d{2})$/.exec(q[0]); return x ? +x[1] * 60 + +x[2] : null; });
        let pm = null; for (let i = 0; i < mm.length; i++) { if (mm[i] == null) continue; if (pm != null && mm[i] < pm - 180) mm[i] += 1440; pm = mm[i]; }
        const ex = (i) => pts[i][2] && mm[i] != null;
        for (let i = 0; i < pts.length; i++) {
          if (ex(i) || mm[i] == null) continue;
          let a = i - 1; while (a >= 0 && !ex(a)) a--; let b = i + 1; while (b < pts.length && !ex(b)) b++;
          if (a >= 0 && mm[i] < mm[a]) pts[i][0] = pts[a][0]; else if (b < pts.length && mm[i] > mm[b]) pts[i][0] = pts[b][0];
        }
      }
      // Los demás tramos (la cruz de guía, el otro paso), solo con los sitios que no están en el principal: para «¿pasa por…?».
      // Antes «¿Pasan los Judíos de Huelva por Puerto?» decía que no: Puerto, Vázquez Limón y José Nogales solo están en su cruz de
      // guía (30-nov). [tramo, [[hora, lugar, exacta(, 1 si el itinerario oficial de la hermandad lo nombra)], …]]: «El Llamador» da una
      // calle por media hora y columna, y que salga en la de la cruz y no en la del palio solo dice que a esa hora el palio iba por otro
      // sitio; el itinerario oficial (Huelva: el del Consejo) es de toda la cofradía (revisión de datos del 1-dic, ronda 4).
      const clave = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const oficial = itiOficial(c.slug, slug);
      const ya = new Set([...pts.map((q) => clave(q[1])), ...calles.map(clave)]), o = [];
      for (const [k2, tr] of Object.entries(e.tramos)) {
        if (k2 === k) continue;
        const l2 = [];
        for (const p of tr) {
          const l = limpiaLugar(p.lugar || '').replace(/\s*\(\d{1,2}[,.:]\d{2}\)/g, '').replace(/\b\d{1,2}[:.]\d{2}\b/g, '').replace(/\s+/g, ' ').trim();
          if (!lugarOk(l) || /^(salida|entrada|templo|encierro|recogida)\b/i.test(l) || ya.has(clave(l)) || l2.some((x) => clave(x[1]) === clave(l))) continue;
          l2.push([hhmm(p.hora) || hhmm(p.fila), l, p.hora ? 1 : 0, ...(oficial && oficial(l) ? [1] : [])]);
        }
        if (l2.length) o.push([k2, l2]);
      }
      if (pts.length >= 2) {
        R[c.slug].r[slug] = { k, f: e.fuente || '', p: pts, ...(calles.length ? { c: calles.filter((l) => !pts.some((p) => p[1] === l)) } : {}), ...(o.length ? { o } : {}) };
        // cuántos tramos trae la fuente (solo para el texto de la ficha de abajo; no va al JSON)
        Object.defineProperty(R[c.slug].r[slug], 'n', { value: Object.keys(e.tramos).length });
      }
    }
  }
  const resumen = (c, s) => {
    const x = R[c] && R[c].r[s]; if (!x) return undefined;
    const p = x.p, co = p.find((q) => q[3]), ca = p.find((q, i) => i > 0 && i < p.length - 1 && q !== co && /^(estaci[oó]n de penitencia|(la )?s\.? ?i\.? ?c\.? ?b\b|(la )?(santa iglesia )?catedral\b)/i.test(q[1] || '')) && !(co && /catedral/i.test(co[1] || '')) ? p.find((q, i) => i > 0 && i < p.length - 1 && q !== co && /^(estaci[oó]n de penitencia|(la )?s\.? ?i\.? ?c\.? ?b\b|(la )?(santa iglesia )?catedral\b)/i.test(q[1] || '')) : null;
    return [p[0][0], p[0][2], p.at(-1)[0], p.at(-1)[2], co ? co[1] : '', co ? co[0] : '', co ? co[2] : 0, ...(ca ? [ca[1], ca[0], ca[2]] : [])];
  };
  const hs = D.hermandades.map((h) => {
    const o = {
      s: h.slug, n: h.nombre, c: h.ciudad, d: h.dia, o: h.orden, h: hhmm(h.hora), se: h.sede || '', f: h.fundacion || '', w: h.web || '',
      // la miniatura de la web (foto del titular o, si no hay, el medallón con su nazareno), para la tarjeta de la respuesta
      im: h.imagen && h.imagen.local && !h.imagen.escudo ? u(localUrl(h.imagen, h.imagen.sizes[0])) : medUrl(h, CAP[h.ciudad]), ...(h.imagen && h.imagen.local && h.imagen.foco ? { fo: h.imagen.foco } : {}), ...(h.imagen && h.imagen.local && !h.imagen.escudo && dipCls(h.imagen) ? { iw: 1 } : {}),
      t: (h.titulares || []).map((t) => [titCorto(t.nombre), t.autor || '', t.imaginero && iIdx.has(imagSlug(t.imaginero)) ? iIdx.get(imagSlug(t.imaginero)) : -1]),
    };
    // Música: por paso si hay acompañamiento publicado; si no, la lista de bandas de la ficha
    const ac = h.acompanamiento && h.acompanamiento.pasos || [];
    if (ac.length) { o.b = ac.map((p) => [p.paso, p.bandas.map((b) => banda(b.slug && BANDA[b.slug] ? b.slug : '', b.nombre))]); o.ba = h.acompanamiento.anio; }
    else if ((h.bandas_slugs || []).length) o.b = [['', h.bandas_slugs.filter((s) => BANDA[s]).map((s) => banda(s))]];
    if (h.musica) o.mu = h.musica;
    if ((h.marchas || []).length) o.nm = h.marchas.length;
    if ((h.salidas || []).length) o.x = h.salidas.map((s) => [s.dia, hhmm(s.hora), s.sede || '', s.titulares || '']);
    // rk: de qué parte del cortejo son las horas del itinerario, solo cuando la fuente lo distingue (auditoría del bloque 7):
    // Córdoba, la columna CRUZ DE GUÍA del PDF oficial; Sevilla, Huelva y Jaén, el tramo «palio» o «paso» si la fuente trae
    // además el de la cruz de guía. En las demás (Málaga, Granada, Almería, Cádiz) la fuente no lo dice: sin rk.
    const r = resumen(h.ciudad, h.slug); if (r) {
      o.r = r; const k = R[h.ciudad].r[h.slug].k, tr = (ITI26[h.slug] || {}).tramos || {};
      // si algún tramo de la fuente sale antes que la cruz de guía oficial, la ficha está mal leída (Santa Marta: palio a las 13:30
      // con la cruz a las 18:10): no se dice de qué son las horas
      const mi = (t) => { const m = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }, of = mi(h.hora);
      const raro = of != null && Object.values(tr).some((v) => { const s = (v || []).find((p) => /^salida$/i.test(p.lugar || '') && mi(p.hora || p.fila) != null); if (!s) return false; let d = mi(s.hora || s.fila) - of; /* también las horas aproximadas (fila) */ if (d > 720) d -= 1440; if (d < -720) d += 1440; return d < -5; });
      const rk = h.ciudad === 'cordoba' ? 'cruz de guía' : k === 'cruz de guía' ? k : !raro && tr['cruz de guía'] && tr[k] && /^(palio|paso)$/.test(k) ? k : null;
      if (rk) { o.rk = rk; const rf = R[h.ciudad].r[h.slug].f; if (rf) o.rf = rf; } // rf: la fuente de esas horas («Programa de Canal Sur Radio…»)
    }
    // hora oficial de paso por la carrera oficial (nómina de la capital), si la hay
    if (hhmm(h.hora_carrera)) { o.hc = hhmm(h.hora_carrera); o.lc = h.lugar_carrera || ''; }
    if (HABITOS[h.slug] && HABITOS[h.slug].texto) o.ha = 1;
    return o;
  });
  // Todas las bandas (no solo las que acompañan a alguna hermandad): «¿qué toca X?», «¿de dónde es X?»
  D.bandas.forEach((b) => banda(b.slug));
  // Repertorio publicado de cada banda (pocas lo tienen): índice de banda → [título, autor, año, ficha]
  const rp = {};
  for (const [bs, l] of REPERTORIO) if (BANDA[bs]) rp[banda(bs)] = l.map((x) => [x.m.titulo, x.m.autor || '', x.m.anio || '', x.m.slug]);
  // Formación con dos letras (BM banda de música, CT cornetas y tambores, AM agrupación musical, CM capilla musical)
  const FORM = { 'Banda de música': 'BM', 'Banda de cornetas y tambores': 'CT', 'Agrupación musical': 'AM', 'Capilla musical': 'CM' };
  fs.mkdirSync(path.join(DIST, 'data', 'cunao', 'm'), { recursive: true });
  fs.mkdirSync(path.join(DIST, 'data', 'cunao', 'h'), { recursive: true });
  // Cifra oficial de cada capital (portal.json, cuadrada con cuadre-hermandades.json): [n, nombre, corto, texto, fuente, url]
  const ci = Object.fromEntries(D.capitales.filter((c) => c.cifra && c.cifra.n).map((c) => [c.slug, [c.cifra.n, c.cifra.nombre || 'hermandades', c.cifra.corto || '', c.cifra.texto || '', (c.cifra.fuente || [])[0] || '', (c.cifra.fuente || [])[1] || '']]));
  // Salidas extraordinarias y magnas con itinerario (data/recorridos/<capital>.json), de ayer en adelante: «¿qué sale hoy?» fuera de Semana Santa.
  // Fila: [fecha, hora de salida, capital, título, hermandad (slug o nombre), sede de salida, fuente, ¿en el plano?]
  const hoyEx = isoDay(Date.UTC(N.y, N.m - 1, N.d) - 864e5), ex = [];
  for (const c of D.capitales) {
    const f = path.join(DIR, 'data', 'recorridos', c.slug + '.json'); if (!fs.existsSync(f)) continue;
    for (const e of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')).extraordinarias || {})) {
      if (!e.fecha || e.fecha < hoyEx) continue;
      const todos = Object.values(e.tramos || {}).flat(), p0 = todos[0] || {}, pN = todos[todos.length - 1] || {};
      // [8] entrada: solo si la fuente da la hora del último punto (si no, se habría repartido por la distancia: no se dice)
      // [9] la jornada del plano, igual que en la pestaña de En la calle («14 nov · Pasión»), para enlazar justo esa salida
      // [10] la fuente en corto («Web oficial de la Archicofradía de la Pasión»), para decir de dónde salen las horas
      const [, M_, D_] = e.fecha.split('-').map(Number), hN = HERM[e.hermandad] || { nombre: e.nombre_hermandad || '' };
      const etq = `${D_} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][M_ - 1]} · ${e.corto || hN.nombre}`;
      const fuC = String(e.fuente || '').split(/[,(«:]/)[0].trim();
      ex.push([e.fecha, hhmm(p0.hora), c.slug, e.titulo || '', HERM[e.hermandad] ? e.hermandad : (e.nombre_hermandad || ''), limpiaLugar(p0.lugar || ''), /^https?:\/\//.test(e.fuente_url || '') ? e.fuente_url : '', 1,
        todos.length > 1 && pN.hora ? hhmm(pN.hora) : '', etq, fuC]);
    }
  }
  ex.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  fs.writeFileSync(path.join(DIST, 'data', 'cunao.json'), JSON.stringify({ v: 4, juegos: HAY_JUEGOS ? 1 : 0, hoy: isoDay(Date.UTC(N.y, N.m - 1, N.d)), anio, fechas, dias: DAY_ORDER, capitales: D.capitales.map((c) => [c.slug, c.nombre]), ci, ex, mapa: [...conMapa], B, I, hermandades: hs, rp, fuera: TEMPORADA.fuera ? 1 : 0, cu: curiosidades().map((k) => [k.t, k.u, k.l]), nt: NEWS.items.filter((n) => n.titulo && /^https?:\/\//.test(n.url || '')).sort((a, b) => b.ts - a.ts).slice(0, 8).map((n) => [n.titulo, n.url, n.fuente || '', n.ts, (n.ciudades || [])[0] || '']) }));
  // Marchas (todo el catálogo, ~10.000): en trozos por la inicial del título, sin el artículo («La Madrugá» → m/m.json).
  // Solo se piden cuando la pregunta es de marchas. Fila: [título, autor (índice), año, formación, dedicada a (slug de hermandad o texto), ficha]
  const inicialM = (t) => { const w = norm(t).replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean); const x = w.find((p, i) => i === w.length - 1 || !/^(el|la|los|las|un|una|al|a|del|de|y|en|o)$/.test(p)) || '0'; return /[a-z]/.test(x[0]) ? x[0] : '0'; };
  const AU = [], auIdx = new Map(), trozos = {};
  for (const m of MARCHAS) {
    const a = m.autor || ''; if (!auIdx.has(a)) { auIdx.set(a, AU.length); AU.push([a, m.autorSlug || '', '', 0]); }
    const k = inicialM(m.titulo), ai = auIdx.get(a); AU[ai][3]++;
    if (!AU[ai][2].includes(k)) AU[ai][2] += k;
    if (!AU[ai][1] && m.autorSlug) AU[ai][1] = m.autorSlug;
    (trozos[k] || (trozos[k] = [])).push([m.titulo, ai, m.anio || '', FORM[m.formacion] || '', m.h ? m.h.slug : (m.dedicatoria || '').slice(0, 90), m.slug]);
  }
  for (const [k, l] of Object.entries(trozos)) fs.writeFileSync(path.join(DIST, 'data', 'cunao', 'm', k + '.json'), JSON.stringify(l));
  fs.writeFileSync(path.join(DIST, 'data', 'cunao', 'm', 'autores.json'), JSON.stringify(AU));
  // Agenda de los próximos 90 días (cultos, salidas extraordinarias, conciertos…) para «¿qué hay este fin de semana?»
  const hoyIso = isoDay(Date.UTC(N.y, N.m - 1, N.d)), hasta = isoDay(Date.UTC(N.y, N.m - 1, N.d) + 90 * 864e5);
  const AG = agenda().filter((e) => e.fecha >= hoyIso && e.fecha <= hasta && GRUPO_DE[e.tipo] !== 'liturgico' && CAP[e.ciudad]);
  // Lo de los próximos 21 días en las ocho capitales (salidas, vía crucis y cultos), para «¿qué sale hoy?» y «¿qué hay este finde?» sin cargar cada capital.
  // Fila: [fecha, hora, tipo, título, hermandad, capital, fuente]. Va en un archivo aparte (cunao/agenda.json), que se pide solo para esas preguntas.
  // frases de noticia, no nombres de actos («El Císter cumple 50 años y prepara…», «La Federación prevé celebrar…»)
  const TITULAR_PRENSA = /\b(cumple|cumplen|prepara|preparan|prev[eé]n?|organiza|organizan|celebrar[aá]n?|acompañar[aá]n?|anuncia|anuncian|continuar[aá]|tendr[aá]n?|ser[aá]n?|recorrer[aá]n?|vivir[aá]n?)(?![a-záéíóúñ])/i;
  const hasta21 = isoDay(Date.UTC(N.y, N.m - 1, N.d) + 21 * 864e5);
  // Solo actos de agendas (verificados o de agendas cofrades), no los que se detectan en titulares de prensa, ni títulos cortados con «…»;
  // y el mismo acto contado dos veces, una sola.
  const AG21 = AG.filter((e) => e.fecha <= hasta21 && ['salidas', 'via-crucis', 'cultos'].includes(GRUPO_DE[e.tipo]) && (e.verificado || e.externo) && !/(…|\.\.\.)\s*$/.test(e.titulo) && !TITULAR_PRENSA.test(e.titulo)).filter((e, i, l) => !l.slice(0, i).some((o) => mismoActo(o, e))).map((e) => [e.fecha, e.hora || '', e.tipo, e.titulo, hermDeEvento(e) || '', e.ciudad, e.fuentes && e.fuentes[0] && /^https?:\/\//.test(e.fuentes[0].url) ? e.fuentes[0].url : '']);
  fs.writeFileSync(path.join(DIST, 'data', 'cunao', 'agenda.json'), JSON.stringify({ h: hasta21, l: AG21 }));
  // Por capital (se carga solo cuando hace falta): recorridos completos, historia, pasos, hábito, marchas dedicadas, agenda y las seis noticias más recientes
  for (const c of D.capitales) {
    const hi = {}, pa = {}, m = {}, ha = {}, on = {}, cu = {};
    for (const h of hermsOf(c.slug)) {
      if (h.historia) hi[h.slug] = h.historia; if (h.paso) pa[h.slug] = h.paso;
      // hábito: [texto oficial, su fuente]; sin texto, al menos la fuente oficial donde mirarlo
      if (HABITOS[h.slug] && (HABITOS[h.slug].texto || /^https?:\/\//.test(HABITOS[h.slug].fuente_url || ''))) ha[h.slug] = [HABITOS[h.slug].texto || '', /^https?:\/\//.test(HABITOS[h.slug].fuente_url || '') ? HABITOS[h.slug].fuente_url : ''];
      if (h.nombre_oficial) on[h.slug] = h.nombre_oficial;
      // cuántos nazarenos y cuántos costaleros: solo las frases de «Pasos y cortejo» que traen la cifra
      const frases = (t, re) => String(t || '').split(/(?<=\.)\s+(?=\p{Lu})/u).filter((x) => re.test(x));
      const cuantosN = frases(h.cortejo, /\d (?:nazarenos|personas con cirio|filas)\b/).join(' ');
      const RE_COST = /\d (?:costaleros|portadores|hombres de trono|cargadores)\b/;
      const cuantosC = [...(h.pasos || []).flatMap((p) => frases(p.texto, RE_COST).map((x) => p.nombre + ': ' + x)), ...frases(h.cortejo, RE_COST)];
      if (cuantosN || cuantosC.length) cu[h.slug] = [cuantosN, cuantosC];
      if ((h.marchas || []).length) m[h.slug] = h.marchas.map((x) => [x.titulo, x.autor || '', x.anio || '', MARCHA_SLUG.get(h.slug + '|' + x.titulo + '|' + (x.autor || '')) || '', FORM[x.tipo] || '']);
    }
    const no = NEWS.items.filter((n) => (n.ciudades || []).includes(c.slug)).sort((a, b) => b.ts - a.ts).slice(0, 6).map((n) => [n.titulo, n.url, n.fuente || '', n.ts]);
    const ag = AG.filter((e) => e.ciudad === c.slug).slice(0, 40).map((e) => [e.fecha, e.hora || '', e.tipo, e.titulo, hermDeEvento(e) || '']);
    fs.writeFileSync(path.join(DIST, 'data', 'cunao', c.slug + '.json'), JSON.stringify({ anio: R[c.slug] ? R[c.slug].anio : null, r: R[c.slug] ? R[c.slug].r : {}, hi, pa, ha, on, cu, m, no, ag }));
  }
  // Ficha en texto de cada hermandad para la IA (opción 2, /api/cunao): solo datos del portal, con su enlace
  for (const h of D.hermandades) {
    const c = CAP[h.ciudad] ? CAP[h.ciudad].nombre : h.ciudad, l = [];
    l.push(`${h.nombre} (${c}). Nombre oficial: ${h.nombre_oficial || 'sin dato'}.`);
    l.push(`Sale ${h.dia === 'Madrugá' ? 'la Madrugá' : 'el ' + h.dia}${hhmm(h.hora) ? ' a las ' + hhmm(h.hora) : ''}${h.sede ? ' desde ' + h.sede : ''}. Orden de salida en su jornada: ${h.orden}.`);
    for (const s of h.salidas || []) l.push(`También sale ${s.dia}${s.hora ? ' a las ' + s.hora : ''}${s.titulares ? ' con ' + s.titulares : ''}.`);
    if (h.fundacion) l.push(`Fundación: ${h.fundacion}.`);
    if (hhmm(h.hora_carrera)) l.push(`Paso por la carrera oficial (${h.lugar_carrera || 'carrera oficial'}): ${hhmm(h.hora_carrera)}.`);
    const r = R[h.ciudad] && R[h.ciudad].r[h.slug];
    // con cruz de guía y paso, el recorrido dice de cuál es: la «Salida 19:55» del palio de Vera Cruz y Oración (Huelva) iba
    // detrás de «Sale … a las 19:10», que es la de la cruz (30-nov)
    if (r) l.push(`Recorrido${r.n > 1 ? (/cruz/.test(r.k) ? ' de la ' : ' del ') + r.k : ''} (itinerario ${R[h.ciudad].anio}, hora aproximada si lleva ≈): ${r.p.map((p) => `${p[1] || '?'} ${p[2] ? '' : '≈'}${p[0]}`).join('; ')}.`);
    if ((h.titulares || []).length) l.push('Titulares: ' + h.titulares.map((t) => t.nombre + (t.autor ? ` (autor: ${t.autor})` : ' (autor sin documentar)')).join('; ') + '.');
    if (h.paso) l.push('Pasos: ' + h.paso);
    if (h.cortejo && !String(h.paso || '').includes(h.cortejo)) l.push('Cortejo: ' + h.cortejo);
    const ac = h.acompanamiento && h.acompanamiento.pasos || [];
    if (ac.length) l.push(`Música (${h.acompanamiento.anio || ''}): ` + ac.map((p) => `${p.paso}: ${p.bandas.map((b) => b.nombre).join(', ')}`).join('; ') + '.');
    else if ((h.bandas || []).length) l.push('Bandas: ' + h.bandas.join(', ') + '.');
    if (h.musica) l.push('Música: ' + h.musica);
    if ((h.marchas || []).length) l.push(`Marchas dedicadas (${h.marchas.length}): ` + h.marchas.slice(0, 15).map((x) => `«${x.titulo}»${x.autor ? ' de ' + x.autor : ''}${x.anio ? ' (' + x.anio + ')' : ''}`).join('; ') + '.');
    if (HABITOS[h.slug] && HABITOS[h.slug].texto) l.push('Hábito de los nazarenos: ' + HABITOS[h.slug].texto);
    if (h.historia) l.push('Historia: ' + h.historia);
    if (h.web) l.push('Web oficial: ' + h.web);
    fs.writeFileSync(path.join(DIST, 'data', 'cunao', 'h', h.slug + '.json'), JSON.stringify({ s: h.slug, n: h.nombre, c, u: u('hermandad/' + h.slug + '/'), t: l.join('\n') }));
  }
  // Fechas de la próxima Semana Santa para la IA (sin cargar el índice entero en el servidor)
  fs.writeFileSync(path.join(DIST, 'data', 'cunao', 'ia.json'), JSON.stringify({ anio, fechas, programa: anio - 1 }));
}

// ---------- Juegos de erCuñao «mientras esperas» (data/juegos.json y /juegos/) ----------
// Todas las preguntas las genera assets/juegos.js con estos datos, que son los de las fichas: nada escrito a mano.
// Fila de hermandad: [slug, nombre, capital, jornada, hora, sede, año de fundación, titulares [nombre, autor, imaginero], bandas,
// foto (índice en fo), nazareno (índice en naz), recorrido (índice en ru), orden, ¿sale otro día?, cofradía (las fichas de la misma
// corporación comparten número; -1 si va sola)]
// el nombre del titular sin la nota de autoría («…, anónimo s. XVII»), pero entero si la coma es parte del nombre («Nuestro Padre Jesús, Divino Salvador, en su Prendimiento»)
const titCorto = (n) => String(n || '').replace(/,\s*an[oó]nim.*$/i, '').trim();
function datosJuegos() {
  const iIdx = new Map(D.imagineros.map((i, k) => [i.slug, k]));
  const fo = [], naz = [], ru = [];
  // foto de un titular (no la sede ni el escudo), guardada en la web, con su crédito
  const fotoDe = (h) => {
    const d = h.diptico || {}, im = [d.cristo, d.virgen, d.juntos].find((x) => x && x.local) || (h.imagen && h.imagen.local && !h.imagen.escudo && h.imagen !== d.sede ? h.imagen : null);
    if (!im || !im.sizes || !im.sizes.length) return -1;
    const w = im.sizes.filter((x) => x <= 480).at(-1) || im.sizes[0];
    fo.push([localUrl(im, w), im.autor || '', im.licencia || '', im.pagina || '']); return fo.length - 1;
  };
  // el dibujo del nazareno: los trazos («d») van una sola vez en «nd» y cada nazareno los cita por su número (§n)
  const nd = [], ndI = new Map(), dicc = (svg) => svg.replace(/ d="([^"]+)"/g, (m0, d) => { if (!ndI.has(d)) { ndI.set(d, nd.length); nd.push(d); } return ' d="§' + ndI.get(d) + '"'; });
  const nazDe = (h, k) => { const sec = (HABCOL[h.slug] || []).find(([, p]) => nazPartes(p, 'x')); if (!sec) return -1; const r = nazPartes(sec[1], 'jz' + k); const x = dicc(r.defs + r.partes); const i = naz.indexOf(x); if (i >= 0) return i; naz.push(x); return naz.length - 1; };
  // forma del recorrido: los puntos del itinerario (con los tramos de calle entre ellos), proyectados y simplificados en una caja de 100×100
  const REC = Object.fromEntries(D.capitales.map((c) => { const f = path.join(DIR, 'data', 'recorridos', c.slug + '.json'); return [c.slug, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).hermandades || {} : {}]; }));
  const simplifica = (pts, tol) => {
    if (pts.length < 3) return pts;
    const d2 = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); const x = a[0] + t * dx - p[0], y = a[1] + t * dy - p[1]; return x * x + y * y; };
    let mx = 0, k = 0; for (let i = 1; i < pts.length - 1; i++) { const v = d2(pts[i], pts[0], pts.at(-1)); if (v > mx) { mx = v; k = i; } }
    return mx > tol * tol ? simplifica(pts.slice(0, k + 1), tol).slice(0, -1).concat(simplifica(pts.slice(k), tol)) : [pts[0], pts.at(-1)];
  };
  const rutaDe = (h) => {
    const e = REC[h.ciudad] && REC[h.ciudad][h.slug]; if (!e || !e.tramos) return -1;
    const k = e.tramos.paso ? 'paso' : e.tramos.palio ? 'palio' : Object.keys(e.tramos)[0]; const tr = k && e.tramos[k]; if (!tr) return -1;
    // la carrera oficial o la catedral, para orientarse (como en el plano): el primer punto que lo dice
    const CO = /carrera oficial|c\. ?oficial|tribuna|catedral|s\.?i\.?c\.?b|^(la )?campana\b/i;
    const ll = []; let ico = -1; tr.forEach((p) => { if (p.lat != null) { if (ico < 0 && CO.test(p.lugar || '')) ico = ll.length; ll.push([p.lat, p.lon]); } (p.via || []).forEach(([la, lo]) => ll.push([la, lo])); });
    if (ll.length < 6) return -1;
    const lat0 = ll.reduce((a, p) => a + p[0], 0) / ll.length, cx = Math.cos(lat0 * Math.PI / 180);
    const xy = ll.map(([la, lo]) => [lo * cx, -la]);
    const x0 = Math.min(...xy.map((p) => p[0])), x1 = Math.max(...xy.map((p) => p[0])), y0 = Math.min(...xy.map((p) => p[1])), y1 = Math.max(...xy.map((p) => p[1]));
    const s = Math.max(x1 - x0, y1 - y0); if (!s || s * 111320 < 250) return -1; // menos de 250 m de lado: no se distingue
    const ox = (100 - (x1 - x0) / s * 100) / 2, oy = (100 - (y1 - y0) / s * 100) / 2;
    const pts = xy.map(([x, y]) => [ox + (x - x0) / s * 100, oy + (y - y0) / s * 100]), n = simplifica(pts, 0.8);
    const r1 = (v) => Math.round(v);
    ru.push(['M' + n.map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L'), r1(n[0][0]), r1(n[0][1])].concat(ico >= 0 ? [r1(pts[ico][0]), r1(pts[ico][1])] : [])); return ru.length - 1;
  };
  // la misma cofradía con varias fichas (Amor y Borriquita, Piedad y Humillación, las Fusionadas…): mismo nombre oficial sin el
  // paréntesis final, misma web propia, un titular con el mismo nombre y la misma sede, o una «(sección de …)» de otra. En
  // «¿Qué hermandad es?» no se ofrecen como opción mala, que valdrían las dos.
  const cofradia = (() => {
    const nJ = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const webN = (u) => String(u || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    const L = D.hermandades, nw = new Map(); L.forEach((h) => { const w = webN(h.web); if (w) nw.set(w, (nw.get(w) || 0) + 1); });
    const pa = L.map((_, i) => i), raiz = (i) => (pa[i] === i ? i : (pa[i] = raiz(pa[i]))), une = (a, b) => { pa[raiz(a)] = raiz(b); }, ll = new Map();
    L.forEach((h, i) => {
      const ks = [], no = nJ(String(h.nombre_oficial || '').replace(/\s*\([^)]*\)\s*$/, '')), w = webN(h.web), se = nJ(h.sede);
      if (no.length > 15) ks.push('no:' + no);
      if (w && nw.get(w) <= 4) ks.push('w:' + w); // una web compartida por muchas (la del consejo) no cuenta
      if (se) (h.titulares || []).forEach((t) => { const n = nJ(titCorto(t.nombre)); if (n.length > 8) ks.push('t:' + n + '|' + se); });
      ks.forEach((k) => { k = h.ciudad + '#' + k; if (ll.has(k)) une(i, ll.get(k)); else ll.set(k, i); });
      const m = /^(.*?)\s*\(secci[oó]n\b/i.exec(h.nombre_oficial || ''), b = m ? nJ(m[1]) : '';
      if (b.length >= 25) L.forEach((x, j) => { if (j !== i && x.ciudad === h.ciudad && nJ(x.nombre_oficial).startsWith(b)) une(i, j); });
    });
    const tam = new Map(); L.forEach((_, i) => tam.set(raiz(i), (tam.get(raiz(i)) || 0) + 1));
    return L.map((_, i) => (tam.get(raiz(i)) > 1 ? raiz(i) : -1));
  })();
  const hs = D.hermandades.map((h, k) => {
    // el año de fundación solo si el texto empieza por él («1590, resultado de la fusión…»); «Siglo XVI (…reorganizada en 1921)» no da año
    const fa0 = /^\s*(1[2-9]\d\d|20[0-2]\d)\b/.exec(h.fundacion || ''), anios = (String(h.fundacion || '').match(/\b1[2-9]\d\d\b|\b20[0-2]\d\b/g) || []).map(Number);
    const fa = fa0 && !anios.some((y) => y < +fa0[1]) && !/fusi|antecedente|or[ií]gen|reorganiz|refund|primitiv/i.test(h.fundacion) ? fa0 : null;
    // una obra anónima con atribución tradicional sin base («Anónimo… atribuido tradicionalmente a…») no entra en las preguntas de imaginero
    const tit = (h.titulares || []).map((t) => [titCorto(t.nombre), t.autor || '', t.imaginero && iIdx.has(imagSlug(t.imaginero)) && !/^an[oó]nim/i.test(t.autor || '') ? iIdx.get(imagSlug(t.imaginero)) : -1, t.atrib || /atrib/i.test(t.autor || '') ? 1 : 0]);
    const ac = h.acompanamiento && h.acompanamiento.pasos || [];
    const bandas = [...new Set(ac.length ? ac.flatMap((p) => p.bandas.map((b) => b.nombre)) : (h.bandas_slugs || []).map((s) => BANDA[s] && BANDA[s].nombre).filter(Boolean))];
    return [h.slug, h.nombre, h.ciudad, h.dia, hhmmJ(h.hora), h.sede || '', fa ? +fa[1] : 0, tit, bandas, fotoDe(h), nazDe(h, k), rutaDe(h), h.orden || 0, (h.salidas || []).length ? 1 : 0, cofradia[k]];
  });
  // marchas dedicadas: hasta cuatro por hermandad (las que tienen ficha), para no cargar las 10.000 del catálogo
  const m = []; for (const h of D.hermandades) (h.marchas || []).filter((x, _, todas) => x.autor && x.titulo && x.est && x.est !== 'sin-verificar' && todas.filter((y) => y.titulo.toLowerCase() === x.titulo.toLowerCase()).length === 1).map((x) => [x.titulo, x.autor, x.anio || '', h.slug, MARCHA_SLUG.get(h.slug + '|' + x.titulo + '|' + (x.autor || '')) || '']).sort((a, b) => (b[4] ? 1 : 0) - (a[4] ? 1 : 0)).slice(0, 4).forEach((x) => m.push(x));
  const ci = Object.fromEntries(D.capitales.filter((c) => c.cifra && c.cifra.n).map((c) => [c.slug, [c.cifra.n, c.cifra.nombre || 'hermandades', c.cifra.corto || '', c.cifra.texto || '']]));
  // huella corta (5 letras) de TODOS los títulos dedicados a cada hermandad: para que ninguna opción mala esté también dedicada a ella
  const normJ = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const h5 = (t) => { let x = 2166136261; for (const ch of normJ(t)) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return ((x >>> 0) % 60466176).toString(36).padStart(5, '0'); };
  const dt = Object.fromEntries(D.hermandades.filter((h) => (h.marchas || []).length).map((h) => [h.slug, [...new Set(h.marchas.map((x) => h5(x.titulo)))].join('')]));
  const json = JSON.stringify({ v: 1, caps: D.capitales.map((c) => [c.slug, c.nombre, c.color]), ci, I: D.imagineros.map((i) => [i.nombre, i.slug]), h: hs, m, dt, fo, naz, nd, ru });
  write('data/juegos.json', json);
  return createHash('sha256').update(json).digest('hex').slice(0, 10);
}
const hhmmJ = (t) => { const x = /^(\d{1,2})[:.](\d{2})/.exec(t || ''); return x ? x[1].padStart(2, '0') + ':' + x[2] : ''; };
function pageJuegos() {
  const v = datosJuegos();
  const body = `<header class="oc-jg-head"><h1 class="oc-title">Juegos</h1><p class="oc-lead">Para la espera, con erCuñao.</p></header>
<section class="oc-jg" data-juegos data-datos="${u('data/juegos.json')}?v=${v}" aria-label="Juegos"><p class="oc-hint">Cargando los juegos…</p><noscript><p class="oc-note">Los juegos necesitan JavaScript.</p></noscript></section>`;
  write('juegos/index.html', layout({ title: 'Juegos de Semana Santa', desc: 'Trivial de las ocho capitales, ¿qué hermandad es?, el intruso y el reto diario, con erCuñao. Para jugar mientras esperas a la cofradía, sin conexión y sin cuentas.', body, path: 'juegos/', active: 'juegos/', crumbs: [['Portada', u()], ['Juegos', '']], head: `<script src="${u('assets/juegos.js')}?v=${HUELLA.juegos}" defer></script>` }));
}

// ---------- /app/v1/: el paquete de datos de la app (APP-V1-DATOS.md del repo de la app; Pablo, 30-nov: «A» a las preguntas 26-34) ----------
// Lo mismo que pinta la web, de sus mismas funciones y después de todos sus filtros (fotos retiradas, música sin fuente…), en JSON
// minificado y determinista: sin marcas de tiempo dentro de los datos, para que un archivo que no cambia salga idéntico byte a byte y su
// huella no cambie. Plan mínimo: manifest, avisos, temporada, capitales, hermandades, agenda, y recorridos/ y sedes/ de cada capital.
// Segunda entrega: bandas, imagineros, buscar, y (perezosos: la app los baja cuando hacen falta) marchas, marchas-fuentes y buscar-marchas.
// Las noticias no van (la app las lee en directo). Solo en la compilación de la raíz del dominio (Cloudflare) y con SITE_URL; nunca con
// PEOR_CASO ni OC_TEMPORADA, que son datos de prueba. Los avisos y el aviso del manifiesto los escribe coordinación a mano en
// site/data/app-v1.json, y solo con aviso oficial.
const APP_V1_FILE = path.join(DIR, 'data', 'app-v1.json');
// Un campo vacío (texto vacío, null o lista vacía) no va: la app lo lee como vacío
const limpio = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
// Imagen: la app pide el ancho que quiera de «anchos» sustituyendo {w} en «ruta» (que se resuelve contra «base») y añade ?v=<v>.
// v: huella de la foto, de las huellas de todos sus anchos (huellaImg): cambia si cambia cualquiera de sus archivos.
function imagenApp(im) {
  if (!im) return null;
  if (!im.local) { const t = isThumb(im.src); return limpio({ ruta: t ? wmAt(im.src, '{w}') : clean(im.src), anchos: t ? [330, 500, 960] : [], w: im.w, h: im.h, alt: im.alt, escudo: im.escudo || undefined }); }
  const v = createHash('sha256').update(im.sizes.map((w) => huellaImg(`${im.kind}-${im.slug}-${w}.webp`)).join(' ')).digest('hex').slice(0, 8);
  return limpio({ ruta: u(`assets/img/${im.kind}-${im.slug}-{w}.webp`), anchos: im.sizes, v, w: im.w, h: im.h, foco: im.foco, focoFicha: im.focoFicha, titular: im.titular, alt: im.alt, escudo: im.escudo || undefined });
}
// Un texto corto en una sola línea, como lo enseña el HTML (que junta los saltos de línea en un espacio): «Marcha para\r Cornetas y
// Tambores» del catálogo de marchas o el autor de un escudo de Commons con saltos de línea. En la app saldrían como saltos (ronda 1, 30-nov).
const unaLinea = (t) => (typeof t === 'string' ? t.replace(/\s*[\r\n]+\s*/g, ' ') : t);
// Crédito: los mismos datos con los que credit() y creditPar() escriben el pie de la foto
const creditoApp = (im) => (!im ? null : im.cedida
  ? limpio({ autor: unaLinea(im.autor), pagina: im.pagina, cedida: true, recortada: im.recorte || undefined })
  : limpio({ autor: unaLinea(im.autor), licencia: im.licencia, licenciaUrl: im.licurl, pagina: im.pagina, recortada: im.recorte || undefined }));
// La foto de la cabecera de la ficha, con la misma elección que dipticoHtml() y pageHerm(); sin foto, la estampa (estampaHtml)
function fotoApp(h) {
  const d = h.diptico, im = h.imagen, F = (tipo, ims) => ({ tipo, imagenes: ims.map(imagenApp), creditos: ims.map(creditoApp) });
  if (d) {
    if (d.juntos) return F('juntos', [d.juntos]);
    if (d.cristo && d.virgen) return F('diptico', [d.cristo, d.virgen]);
    if (d.cristo || d.virgen) return F('uno', [d.cristo || d.virgen]);
    if (d.sede && (!im || im === d.sede)) return F('sede', [d.sede]);
  }
  if (im) return F(im.escudo ? 'escudo' : 'foto', [im]);
  return F('estampa', []);
}
// Fecha y hora de Madrid con su zona: «2026-11-30T17:05:00+01:00»
function isoMadrid(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  const off = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(d.getTime() / 1000) * 1000) / 60000), a = Math.abs(off);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${off < 0 ? '-' : '+'}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
}
async function paqueteApp() {
  if (process.env.PEOR_CASO || process.env.OC_TEMPORADA) { console.log('/app/v1/: no se escribe (PEOR_CASO u OC_TEMPORADA puestas)'); return; }
  if (BASE !== '/' || !SITE) { console.log('/app/v1/: no se escribe (solo en la raíz del dominio y con SITE_URL)'); return; }
  const dirApp = path.join(DIST, 'app', 'v1'), archivos = {};
  // perezoso: la app solo lo baja cuando lo necesita (las marchas, sus fuentes y el buscador de marchas)
  const escribe = (nombre, obj, perezoso = false) => {
    const f = path.join(dirApp, nombre), buf = Buffer.from(JSON.stringify(obj), 'utf8');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, buf);
    archivos[nombre] = { sha256: createHash('sha256').update(buf).digest('hex'), bytes: buf.length, ...(perezoso ? { perezoso: true } : {}) };
  };
  // avisos.json (reservado; vacío hasta que haya un aviso oficial) y el aviso del manifiesto (retirada de /v1/)
  const A = fs.existsSync(APP_V1_FILE) ? JSON.parse(fs.readFileSync(APP_V1_FILE, 'utf8')) : { aviso: null, avisos: [] };
  if (!Array.isArray(A.avisos)) throw new Error('site/data/app-v1.json: «avisos» tiene que ser una lista');
  // Formato acordado con la app (23-dic-2026): { id, s, fecha, estado, min, texto, fuente, hora }. Un aviso mal escrito para la compilación
  // (se queda publicada la versión anterior), porque un «suspendida» en la hermandad equivocada hace más daño que un aviso que tarda.
  const vistosA = new Set();
  for (const a of A.avisos) {
    const mal = (q) => { throw new Error(`site/data/app-v1.json: el aviso «${(a && a.id) || '?'}» ${q}`); };
    // Date.parse da por bueno el 30 de febrero: se comprueba que el día existe
    const dia = (t) => { const d = new Date(`${t}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === t; };
    if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !a.id) mal('no tiene id (un texto)');
    for (const k of Object.keys(a)) if (!['id', 's', 'fecha', 'estado', 'min', 'texto', 'fuente', 'hora'].includes(k)) mal(`lleva un campo que no existe («${k}»)`);
    if (vistosA.has(a.id)) mal('repite el id de otro'); vistosA.add(a.id);
    if (!Object.hasOwn(HERM, a.s)) mal(`es de una hermandad que no existe («${a.s}»)`);
    if (!/^\d{4}-\d\d-\d\d$/.test(a.fecha || '') || !dia(a.fecha)) mal('necesita fecha AAAA-MM-DD, la de la jornada');
    if (!['suspendida', 'retrasada', 'recogida', 'anulado'].includes(a.estado)) mal(`tiene un estado que no vale («${a.estado}»)`);
    if (a.estado === 'retrasada' ? !(Number.isInteger(a.min) && a.min > 0 && a.min < 600) : a.min !== undefined) mal('lleva «min» (minutos de retraso) solo, y siempre, si está retrasada');
    if (typeof a.texto !== 'string' || !a.texto.trim() || [...a.texto].length > 140) mal('necesita un texto de 140 caracteres como mucho');
    if (!/^https:\/\/\S+$/.test(a.fuente || '')) mal('necesita su fuente oficial (una dirección https)');
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?([+-]\d\d:\d\d|Z)$/.test(a.hora || '') || !dia(a.hora.slice(0, 10)) || Number.isNaN(Date.parse(a.hora))) mal('necesita la hora de publicación de la fuente, con su zona');
  }
  if (A.aviso != null && (typeof A.aviso !== 'object' || !A.aviso.texto)) throw new Error('site/data/app-v1.json: «aviso» es null o { texto, url, desde }');
  escribe('avisos.json', { esquema: 1, avisos: A.avisos });
  // temporada.json: el interruptor de la web y las ventanas de este año y el siguiente (sin «fuera»: lo decide la app con la hora de Madrid)
  const T = temporada();
  escribe('temporada.json', { modo: T.modo, ventanas: Object.fromEntries([T.anio, T.anio + 1].map((y) => { const [desde, hasta] = ventanaSS(y); return [String(y), { desde, hasta, pascua: isoDay(easter(y)), ramos: isoDay(easter(y) - 7 * 864e5) }]; })), diasOrden: D.dias_orden });
  // capitales.json: lo de pageCapital() y la portada (cifra oficial tal cual, textos, fuentes que enseña la web, foto y crédito de la cabecera)
  const unicas = (l) => [...new Set((l || []).flat())];
  escribe('capitales.json', { capitales: D.capitales.map((c, i) => limpio({ s: c.slug, n: c.nombre, color: c.color, orden: i + 1, coord: COORD[c.slug].slice(0, 2), cifra: c.cifra, lema: c.lema, intro: c.intro, datos: c.datos, claves: c.claves,
    fuentes: limpio({ intro: c.intro_fuentes, datos: c.datos.length ? unicas(c.datos_fuentes) : undefined, claves: c.claves.length ? unicas(c.claves_fuentes) : undefined }),
    dias: byDay(conSalidas(hermsOf(c.slug))).map(([d]) => d), foto: imagenApp(c.imagen), credito: creditoApp(c.imagen),
    enLaCalle: fs.existsSync(path.join(DIR, 'data', 'recorridos', c.slug + '.json')), nFichas: hermsOf(c.slug).length })), diasOrden: D.dias_orden });
  // hermandades.json: la ficha A (pageHerm), con sus 5 marchas y su lista «Fuentes» tal como las ha dejado pageHerm en FICHA_APP
  escribe('hermandades.json', { anioHorarios: ANIO_HORARIOS, hermandades: D.hermandades.map((h) => {
    const F = FICHA_APP.get(h.slug) || { fuentes: [], marchas: [], nMarchas: 0 }, hb = HABITOS[h.slug], conPasos = (h.pasos || []).length > 0;
    return limpio({ s: h.slug, n: h.nombre, oficial: h.nombre_oficial, c: h.ciudad, foto: fotoApp(h), mini: imagenApp(h.imagen),
      // horaFuente y carrera.fuente: las que enseña la lista «Fuentes» de la ficha como fuente de ese dato (pageHerm); si no, no van.
      // Si esa fuente es un texto sin enlace (un programa de radio, un itinerario impreso), va en horaFuenteTexto o carrera.fuenteTexto
      d: h.dia, o: h.orden, hora: h.hora, horaFuente: F.horaFuente, horaFuenteTexto: F.horaFuenteTexto,
      carrera: h.hora_carrera ? limpio({ hora: h.hora_carrera, lugar: h.lugar_carrera, fuente: F.carreraFuente, fuenteTexto: F.carreraFuenteTexto }) : undefined,
      sede: h.sede, fundacion: h.fundacion, web: h.web,
      titulares: (h.titulares || []).map((t) => limpio({ n: t.nombre, autor: t.autor, imaginero: IMAG[imagSlug(t.imaginero)] ? imagSlug(t.imaginero) : undefined, atrib: t.atrib || undefined })),
      historia: h.historia, historiaWiki: F.historiaWiki,
      pasos: conPasos ? h.pasos.map((p) => ({ nombre: p.nombre, texto: p.texto })) : undefined, paso: conPasos ? undefined : h.paso, cortejo: conPasos ? h.cortejo : undefined, pasosWiki: F.pasosWiki,
      // el acompañamiento del año, tal cual; sin él, el texto de música de la ficha (nunca la música oficial de Almería, que no tiene fuente)
      acompanamiento: h.acompanamiento || undefined, musica: h.acompanamiento && h.acompanamiento.pasos.length ? undefined : h.musica,
      // las fichas de banda enlazadas, con la misma regla que la web (pageHerm, datosMenu, datosCunao): solo sin acompañamiento. Con
      // él, la web no las enseña, y en 3 venían de unir por nombre sin localidad (tools/build-data.js): una banda de Jaén en El Cautivo
      // y La Esperanza de Huelva, y la de Arahal en El Nazareno de Huelva (auditoría de la ronda 1, 30-nov)
      bandas: h.acompanamiento ? undefined : (h.bandas_slugs || []).filter((s) => BANDA[s]),
      habito: hb && hb.texto ? { texto: hb.texto, colores: (HABCOL[h.slug] || []).filter(([, p]) => Object.keys(p).length) } : undefined,
      marchas: F.marchas, nMarchas: F.nMarchas, marchasPorQue: F.marchasPorQue, salidas: h.salidas, fuentes: F.fuentes, fuentesTexto: F.fuentesTexto });
  }) });
  // agenda.json: los mismos actos que /calendario/ (los que ha pintado pageCalendario) desde ayer, porque las salidas cruzan la
  // medianoche, y sin tope: la app sin red enseña lo mismo que la web (coordinación, 1-dic; antes eran 120 días y faltaban los de
  // después). Las extraordinarias de extHome(), también todas las que no se han celebrado, como el plano. «hasta» es la última fecha
  // que lleva el archivo (la de su último acto o extraordinaria; sin ninguno, «desde»): después no hay nada en el Calendario.
  // Cambia cada día (por «desde»), y por eso no lleva nada más que dependa de la hora.
  const N = madridNow(), hoyMs = Date.UTC(N.y, N.m - 1, N.d), hoy = isoDay(hoyMs), desde = isoDay(hoyMs - 864e5);
  const EXT = (() => { try { return JSON.parse(fs.readFileSync(path.join(DIR, '..', 'tools', 'sources', 'itinerarios-extraordinarios.json'), 'utf8')).salidas || {}; } catch { return {}; } })();
  const actosApp = CALENDARIO_APP.filter((e) => e.fecha >= desde), extApp = extHome(hoy, Infinity);
  const hasta = [desde, ...actosApp.map((e) => e.fecha), ...extApp.map((x) => x.f)].reduce((a, b) => (b > a ? b : a));
  escribe('agenda.json', { desde, hasta, tipos: TIPOS, grupos: GRUPO_DE,
    actos: actosApp.map((e) => ({ fecha: e.fecha, hora: e.hora || '', tipo: e.tipo, c: e.ciudad || '', h: hermDeEvento(e), t: e.titulo, ok: !!e.verificado, nota: e.nota || '', fuentes: (e.fuentes || []).map((f) => ({ medio: f.medio, url: f.url })) })),
    extraordinarias: extApp.map((x) => { const e = EXT[x.k] || {}; return limpio({ id: x.k, h: HERM[e.hermandad] ? e.hermandad : undefined, hermandad: HERM[e.hermandad] ? undefined : e.nombre_hermandad, c: x.c, fecha: x.f, tipo: e.tipo, corto: e.corto, titulo: e.titulo, acto: e.acto, fuente: e.fuente, url: e.fuente_url, inicio: x.i, fin: x.e, finEstimado: x.he ? undefined : true }); }) });
  // recorridos/ y sedes/: el objeto de /data/calle/<capital>.json (datosCalle) partido en dos y sin el plano; las sedes, sin «ev»
  // (los próximos actos, que cambian con la fecha: la app los saca de agenda.json por «h»). El archivo existe siempre.
  for (const c of D.capitales) {
    const dc = CALLE_APP.get(c.slug);
    if (!dc) console.warn(`/app/v1/: ${c.nombre} no tiene plano o recorridos; sus recorridos y sedes van vacíos`);
    escribe(`recorridos/${c.slug}.json`, dc ? { ciudad: dc.ciudad, origen: dc.origen, kx: dc.kx, ky: dc.ky, anio: dc.anio, fuente: dc.fuente, nFichas: dc.nFichas, hermandades: dc.hermandades } : { ciudad: c.slug, nFichas: hermsOf(c.slug).length, hermandades: [] });
    escribe(`sedes/${c.slug}.json`, dc ? { ciudad: dc.ciudad, origen: dc.origen, kx: dc.kx, ky: dc.ky, sedes: dc.sedes.map(({ ev, ...s }) => s) } : { ciudad: c.slug, sedes: [] });
  }
  // ---- Segunda entrega (Pablo, 30-nov, pregunta 28): bandas, imagineros, marchas y sus fuentes, y los dos índices de Buscar ----
  // bandas.json: lo que pinta pageBanda(): datos, dónde sale (solo con las hermandades que tienen ficha, y «Cortejo» si no dice el
  // paso), redes oficiales, la ficha de su web (logo, datos, historia y salidas fuera de las capitales), repertorio y lista «Fuentes»
  escribe('bandas.json', { bandas: D.bandas.map((b) => {
    const fb = BFICHAS[b.slug] || null, X = BANDA_APP.get(b.slug) || { redes: {}, historiaWiki: '', fuentes: [] };
    const logo = fb && fb.logo ? limpio({ ruta: u(fb.logo.src), v: /^assets\/img\//.test(fb.logo.src) ? huellaImg(fb.logo.src.slice(11)) : undefined, w: fb.logo.ancho, h: fb.logo.alto, alt: fb.logo.nota }) : undefined;
    const ficha = fb ? limpio({ logo, datos: (fb.datos || []).map(([k, v]) => [k, v]), historia: fb.historia, historiaWiki: X.historiaWiki, fueraCapitales: (fb.fuera_capitales || []).map((x) => x.texto) }) : null;
    return limpio({ s: b.slug, n: b.nombre, tipo: b.tipo, localidad: b.localidad, origen: CAP[b.origen] ? b.origen : undefined,
      acompana: b.acompana.filter((a) => HERM[a.hermandad_slug]).map((a) => limpio({ h: a.hermandad_slug, c: a.ciudad, rol: a.rol || 'Cortejo', propia: a.propia || undefined, anio: a.anio })),
      redes: Object.keys(X.redes).length ? X.redes : undefined, ficha: ficha && Object.keys(ficha).length ? ficha : undefined,
      repertorio: [...(REPERTORIO.get(b.slug) || [])].sort((x, y) => x.m.titulo.localeCompare(y.m.titulo, 'es')).map(({ m, arreglo, propia }) => limpio({ s: m.slug, arreglo, propia: propia || undefined })),
      fuentes: X.fuentes });
  }) });
  // imagineros.json: lo que pinta pageImag(): época, escuela, capitales, biografía con sus fuentes y sus obras, cada una con la foto de
  // SU talla y su crédito cuando la hay (si no, la app pone su nazareno)
  escribe('imagineros.json', { imagineros: D.imagineros.map((i) => {
    const X = IMAG_APP.get(i.slug) || { siglo: '', cp: '', bioWiki: '', fuentes: [], obras: [] };
    return limpio({ s: i.slug, n: i.nombre, vida: i.vida, escuela: i.escuela, siglo: X.siglo, c: CAP[X.cp] ? X.cp : undefined, bio: i.bio, bioWiki: X.bioWiki, fuentes: X.fuentes,
      ciudades: (i.ciudades || []).filter((s) => CAP[s]),
      obras: X.obras.map(({ o, detalle, foto }) => limpio({ titular: o.titular, h: HERM[o.hermandad_slug] ? o.hermandad_slug : undefined, hermandad: HERM[o.hermandad_slug] ? undefined : o.hermandad, detalle, atrib: o.atrib || undefined, foto: imagenApp(foto), credito: creditoApp(foto) })) });
  }) });
  // marchas.json (perezoso): la ficha ligera de cada marcha, con lo que pinta pageMarcha() y nada más (Pablo, 13-nov: título, año,
  // compositor, dedicatoria, hermandad e imagen; estreno, lugar y arreglos si se saben). Las partituras NI se enseñan NI se citan: aquí
  // no va ninguna (ni la lista «partituras» del catálogo, ni sus enlaces). La dedicatoria a una hermandad va como «h» (y el titular en
  // «ti»); el texto de la dedicatoria, solo cuando no es de una hermandad del portal, que es cuando lo enseña la web.
  // vt: el texto bajo «Escúchala en YouTube» (textoGrabacion), como posición en «grabaciones»: son 4 textos para más de 6.000 marchas
  // (330 KB menos sin comprimir que repetirlo en cada una). «grabaciones» va en orden alfabético, para que no dependa del orden de las marchas.
  // Los textos van en una sola línea (unaLinea), como los enseña la web: 3 «tipo» del catálogo traen un retorno de carro.
  const grabaciones = [...new Set(MARCHAS.filter((m) => m.video).map(textoGrabacion))].sort((x, y) => x.localeCompare(y, 'es'));
  const enUnaLinea = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, unaLinea(v)]));
  escribe('marchas.json', { grabaciones, marchas: MARCHAS.map((m) => enUnaLinea(limpio({ s: m.slug, t: m.titulo, a: m.autor, as: m.autorSlug, y: m.anio, f: m.tipo, ar: m.arreglos, tipo: m.tipoMarcha,
    h: m.h ? m.h.slug : undefined, ti: m.h ? m.titularDed : undefined, est: m.h ? m.est : undefined, ded: m.h ? undefined : m.dedicatoria, c: ciudadMarcha(m),
    v: m.video, vt: m.video ? grabaciones.indexOf(textoGrabacion(m)) : undefined, rep: (m.repertorio || []).filter((r) => r && BANDA[r.banda]).map((r) => limpio({ b: r.banda, arreglo: unaLinea(r.arreglo) })),
    es: m.estreno, lu: m.lugar }))) }, true);
  // marchas-fuentes.json (perezoso): la lista «Fuentes» de cada marcha (lineasFuentesM, la misma que pinta la web) y la nota de la
  // dedicatoria. Sin partituras: ni las de la banda (que la web tampoco cita), ni el catálogo de la Biblioteca Nacional, cuyas fichas
  // son de partituras («bne» y la lista «partituras», que la web sí enlaza). Pablo, 13-nov: la partitura no se enseña ni se cita.
  const PARTITURA = new Set(['part', 'bne']);
  const MF = {};
  for (const m of MARCHAS) {
    const web = lineasFuentesM(m), lineas = web.filter((x) => !PARTITURA.has(x.f)).map((x) => [x.pronto ? x.rotulo + ' (pronto aparecerá el enlace)' : x.rotulo, x.url, x.aporta]);
    const nota = m.h && (web.length || (m.partituras || []).length) ? notaDedicatoriaPartes(m).join('') : ''; // la web la pone junto a sus fuentes
    if (lineas.length || nota) MF[m.slug] = limpio({ f: lineas, nota });
  }
  escribe('marchas-fuentes.json', { columnas: ['rotulo', 'url', 'aporta'], marchas: MF }, true);
  // buscar.json y buscar-marchas.json (perezoso): los índices de Buscar de la web (searchIndex), el primero sin las noticias (la app las
  // tiene en su pestaña), en filas de campos separados por tabuladores; un tabulador o salto de línea dentro de un campo pasa a espacio
  const fila = (vals) => vals.map((v) => String(v ?? '').replace(/[\t\r\n]/g, ' ')).join('\t');
  const CB = ['t', 'n', 's', 'u', 'c', 'i', 'f', 'k', 'w'];
  escribe('buscar.json', { campos: CB, filas: BUSCAR_APP.idx.filter((e) => e.t !== 'n').map((e) => fila(CB.map((k) => e[k]))).join('\n') });
  escribe('buscar-marchas.json', { campos: ['titulo', 'compositor', 'hermandad', 'formacion', 's', 'c', 'claves'], filas: BUSCAR_APP.im.map(fila).join('\n') }, true);
  // manifest.json. version: los 12 primeros hex del sha256 de las líneas «nombre:sha256» de todos los archivos, por orden de nombre y
  // unidas con «\n». Si el publicado coincide en todo salvo «fecha» y «web», se escribe ese mismo, byte a byte (mismo ETag); si no, o si
  // no se puede leer, uno nuevo con la fecha de ahora (hora de Madrid).
  const ordenados = Object.fromEntries(Object.keys(archivos).sort().map((k) => [k, archivos[k]]));
  const version = createHash('sha256').update(Object.entries(ordenados).map(([k, a]) => k + ':' + a.sha256).join('\n')).digest('hex').slice(0, 12);
  let commit = process.env.GITHUB_SHA || '';
  if (!commit) try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: DIR, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { commit = ''; }
  const manifiesto = { esquema: 1, version, fecha: '', base: new URL(SITE).origin, web: { commit }, cuentas: { hermandades: D.hermandades.length, bandas: D.bandas.length, marchas: MARCHAS.length, imagineros: D.imagineros.length },
    licencias: [{ id: 'osm', texto: '© colaboradores de OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', licencia: 'ODbL' }], aviso: A.aviso ?? null, archivos: ordenados };
  const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((kk) => [kk, v[kk]])) : v));
  const comparable = ({ fecha, web, ...m }) => canon(m);
  // APP_V1_PUBLICADO: otra dirección para leer «el publicado» (solo para probar esta regla en local, con una copia servida)
  const publicado = /^https?:\/\/\S+$/.test(process.env.APP_V1_PUBLICADO || '') ? process.env.APP_V1_PUBLICADO : SITE + '/app/v1/manifest.json';
  let texto = '', origen = 'nuevo';
  try {
    const r = await fetch(publicado, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (r.ok) { const t = await r.text(), p = JSON.parse(t); if (p && p.esquema === 1 && comparable(p) === comparable(manifiesto)) { texto = t; origen = 'el publicado, sin cambios'; } else origen = 'nuevo: cambia algún archivo o algún dato del manifiesto'; }
    else origen = 'nuevo: el publicado da ' + r.status;
  } catch (e) { origen = 'nuevo: no se pudo leer el publicado'; }
  if (!texto) { manifiesto.fecha = isoMadrid(); texto = JSON.stringify(manifiesto); }
  fs.writeFileSync(path.join(dirApp, 'manifest.json'), texto);
  console.log(`/app/v1/: ${Object.keys(archivos).length + 1} archivos, versión ${version} (manifiesto ${origen})`);
}

fs.rmSync(DIST, { recursive: true, force: true });
pageHome(); pageHoy(); pageProxima(); pageCalleIndice(); pageNews(); pageCapitales(); pageCalendario(); pageDirHerm(); pageDirBandas(); pageDirMarchas(); pageDirImag(); pageBuscar(); pageFavoritos(); pageAcerca(); pagesLegales(); pageColabora(); pageQuedamos(); pageOffline(); page404();
// Láminas de respaldo de las hermandades sin foto de un titular (las enlazan el listado, el buscador y el plano)
for (const h of D.hermandades) { if (sinFotoLocal(h) || sinDipCalle(h)) write('assets/naz/' + h.slug + '.svg', laminaNaz(h)); if (sinFotoLocal(h) || h.imagen.escudo || (h.salidas || []).some((x) => !fotoYTitSalida({ ...h, extra: x }).im)) write('assets/naz/' + h.slug + '-r.svg', medallonNaz(h)); }
// las que necesitan imagen para compartir (sin ninguna foto): la lista que lee tools/diseno/og-respaldo.py
for (const c of D.capitales) write('assets/naz/_neutro-' + c.slug + '.svg', medallonNeutro(c));
write('assets/naz/og.json', JSON.stringify(D.hermandades.filter((h) => !h.imagen).map((h) => h.slug)));
// Bandas unidas con otra ficha (tools/sources/bandas-redirecciones.json): la dirección vieja redirige a la buena
// y las unidas por escribir su nombre de dos maneras (tools/sources/bandas-unidas.json, en portal.json como bandas_unidas). En Cloudflare,
// además, con 301 en _redirects (REDIR_301); la página con meta refresh queda para GitHub Pages y para quien la tenga en caché.
const REDIR_301 = [];
{ const f = path.join(DIR, '..', 'tools', 'sources', 'bandas-redirecciones.json'); const R0 = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).redirecciones : {}; const R = { ...R0, ...BANDA_UNIDA }; for (const [a, b0] of Object.entries(R)) { if (BANDA[a]) continue; const b = BANDA_UNIDA[b0] || b0; if (BANDA_UNIDA[a]) REDIR_301.push([u('banda/' + a + '/'), u('banda/' + b + '/')]); const d = u(b ? 'banda/' + b + '/' : 'bandas/'); /* sin destino: no era una banda → al listado */ write(`banda/${a}/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${d}"><link rel="canonical" href="${d}"><title>${BRAND}</title></head><body><p><a href="${d}">Ir a la banda</a></p></body></html>`); pages.pop(); } }
// Imagineros que dejaron de existir (tools/sources/imagineros-redirecciones.json): a la ficha buena o al listado
{ const f = path.join(DIR, '..', 'tools', 'sources', 'imagineros-redirecciones.json'); const R = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).redirecciones : {}; for (const [a, b] of Object.entries(R)) { if (IMAG[a]) continue; const d = u(b && IMAG[b] ? 'imaginero/' + b + '/' : 'imagineros/'); write(`imaginero/${a}/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${d}"><link rel="canonical" href="${d}"><title>${BRAND}</title></head><body><p><a href="${d}">Ir al imaginero</a></p></body></html>`); pages.pop(); } }
// Direcciones de marchas ya publicadas que dejaron de existir (fichas unidas o registros que no eran marchas): a la misma obra o al listado
for (const [a, b] of Object.entries(MU.redirecciones || {})) { if (MARCHA_SLUGS.has(a)) continue; const d = u(b ? 'marcha/' + b + '/' : 'marchas/'); write(`marcha/${a}/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${d}"><link rel="canonical" href="${d}"><title>${BRAND}</title></head><body><p><a href="${d}">Ir a la marcha</a></p></body></html>`); pages.pop(); }
// Compositores que se quedan con una sola marcha al unir fichas repetidas (tools/sources/compositores-redirecciones.json): a esa marcha
{ const f = path.join(DIR, '..', 'tools', 'sources', 'compositores-redirecciones.json'); const R = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).redirecciones : {}; for (const [a, b] of Object.entries(R)) { if (AUTORES.has(a)) continue; const d = u(AUTORES.has(b) ? 'compositor/' + b + '/' : MARCHA_SLUGS.has(b) ? 'marcha/' + b + '/' : 'marchas/'); REDIR_301.push([u('compositor/' + a + '/'), d]); write(`compositor/${a}/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${d}"><link rel="canonical" href="${d}"><title>${BRAND}</title></head><body><p><a href="${d}">Ir a la marcha</a></p></body></html>`); pages.pop(); } }
// /hermandad/, /banda/, /marcha/ e /imaginero/ sin nombre (URL recortada a mano): a su listado, no a un 404
for (const [d, a] of [['hermandad', 'hermandades/'], ['banda', 'bandas/'], ['marcha', 'marchas/'], ['imaginero', 'imagineros/'], ['compositor', 'marchas/'], ['acerca/fuentes', 'acerca/']]) {
  write(`${d}/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${u(a)}"><link rel="canonical" href="${u(a)}"><title>${BRAND}</title></head><body><p><a href="${u(a)}">Ir al listado</a></p></body></html>`); pages.pop(); // no van al sitemap
}
D.capitales.forEach(pageCapital); D.capitales.forEach(pageCalle); D.hermandades.forEach(pageHerm); D.bandas.forEach(pageBanda); MARCHAS.forEach(pageMarcha); [...AUTORES.values()].forEach(pageCompositor); D.imagineros.forEach(pageImag);
// Medallones del nazareno de las obras que no tienen foto de su talla (aunque su hermandad sí tenga fotos: ahí no se escribían)
for (const s of NAZ_OBRAS) write('assets/naz/' + s + '-r.svg', medallonNaz(HERM[s]));
pagesFuentes(); // después de todas las fichas: cada una ha guardado ya sus fuentes
if (ogViejas.size || ogFaltan.size) console.warn(`Aviso: ${ogViejas.size + ogFaltan.size} fichas sin foto comparten la imagen genérica (${ogViejas.size} con el nazareno cambiado, ${ogFaltan.size} sin imagen); ejecuta tools/diseno/og-respaldo.py`);
pageJuegos(); searchIndex(); extras(); datosCunao(); datosMenu(); escribeIcs(); // los juegos, antes de extras(): es quien escribe el sitemap
 escribeSw(); if (BASE === '/') escribeCabeceras({ DIST, BASE, SITE, redirecciones: REDIR_301 }); // _headers y _redirects: solo para Cloudflare (raíz del dominio)
await paqueteApp(); // /app/v1/: después de pageCalle() y pageHerm(), que dejan sus datos en CALLE_APP y FICHA_APP
const LIM = comprobarLimites(DIST); for (const e of [LIM.aviso, ...LIM.errores].filter(Boolean)) console.warn('Cloudflare Pages: ' + e);
console.log(`${BRAND}: ${pages.length} páginas generadas en dist/ (base ${BASE}).`);
