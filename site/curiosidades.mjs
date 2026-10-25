// Curiosidades, símbolos y leyendas de las hermandades (idea de un usuario, órdenes de Pablo del 2026-10-25).
// Datos: tools/sources/curiosidades/<capital>.json (una lista por capital) y glosario.json. Cada entrada lleva hermandad,
// tipo (simbolo | leyenda | suceso), texto con palabras propias y fuente con URL. Lo que no pasa la validación no se publica.
// build.mjs le pasa sus utilidades en `ctx` para que el aspecto sea el mismo que el del resto del sitio.
import fs from 'node:fs';
import path from 'node:path';

export const TIPOS = {
  simbolo: { label: 'Símbolo', plural: 'Símbolos' },
  leyenda: { label: 'Tradición', plural: 'Tradiciones y leyendas', nota: 'lo que se cuenta' },
  suceso: { label: 'Historia', plural: 'Sucesos históricos' },
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = (f) => {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(f || '').trim()); if (!m) return '';
  if (m[3]) return `${+m[3]} de ${MESES[+m[2] - 1]} de ${m[1]}`;
  if (m[2]) return `${MESES[+m[2] - 1]} de ${m[1]}`;
  return m[1];
};
const urlOk = (s) => { try { return /^https?:$/.test(new URL(s).protocol); } catch { return false; } };

// Lee y valida. Devuelve también los avisos para que el build los muestre (sin romper la compilación).
export function cargar(dirDatos, HERM) {
  const avisos = []; const lista = []; const ids = new Set();
  const leer = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { avisos.push(`${path.basename(f)}: ${e.message}`); return null; } };
  const glosario = (fs.existsSync(path.join(dirDatos, 'glosario.json')) && leer(path.join(dirDatos, 'glosario.json'))) || [];
  const GLOS = new Map(glosario.filter((g) => g.id && g.termino && g.texto && (g.fuentes || []).some((x) => urlOk(x.url))).map((g) => [g.id, g]));
  const archivos = fs.existsSync(dirDatos) ? fs.readdirSync(dirDatos).filter((f) => f.endsWith('.json') && f !== 'glosario.json' && !f.startsWith('_')).sort() : [];
  for (const f of archivos) {
    const arr = leer(path.join(dirDatos, f)); if (!Array.isArray(arr)) continue;
    for (const c of arr) {
      // `pendiente`: investigada pero sin poder cotejar la fuente; no se publica hasta resolverlo
      const fallo = c.pendiente ? `pendiente: ${c.pendiente}` : !c.id ? 'sin id' : ids.has(c.id) ? 'id repetido' : !HERM[c.hermandad] ? `hermandad desconocida «${c.hermandad}»` : !TIPOS[c.tipo] ? `tipo «${c.tipo}»`
        : !c.titulo || !c.texto ? 'sin título o texto' : !(c.fuentes || []).some((x) => urlOk(x.url)) ? 'sin fuente con URL'
          : (c.fuentes || []).every((x) => /wikipedia\.org/.test(x.url)) ? 'solo Wikipedia (vale como pista, no como fuente)'
            : c.tipo === 'suceso' && !fechaLarga(c.fecha) ? 'suceso sin fecha' : '';
      if (fallo) { avisos.push(`${f} · ${c.id || '?'}: ${fallo}`); continue; }
      ids.add(c.id);
      lista.push({ ...c, ciudad: HERM[c.hermandad].ciudad, simbolos: (c.simbolos || []).filter((s) => GLOS.has(s)) });
    }
  }
  return { lista, GLOS, avisos };
}

export function crear(ctx) {
  const { D, CAP, HERM, u, esc, norm, icon, layout, write, dirFilters, dirMore, dirEmpty, cityTag, fondoLegible, plural, dirDatos } = ctx;
  const { lista, GLOS, avisos } = cargar(dirDatos, HERM);
  for (const a of avisos) console.warn('Curiosidades · descartada: ' + a);
  const orden = (a, b) => D.capitales.findIndex((c) => c.slug === a.ciudad) - D.capitales.findIndex((c) => c.slug === b.ciudad) || HERM[a.hermandad].nombre.localeCompare(HERM[b.hermandad].nombre, 'es') || a.id.localeCompare(b.id);
  lista.sort(orden);
  const porHerm = new Map(); for (const c of lista) (porHerm.get(c.hermandad) || porHerm.set(c.hermandad, []).get(c.hermandad)).push(c);
  const ancla = (c) => 'curiosidad-' + c.id;
  const enFicha = (c) => u('hermandad/' + c.hermandad + '/') + '#' + ancla(c);

  // Glosario enlazado desde los textos: la primera aparición de cada término (ya escapado el texto) lleva a su definición.
  const PATRONES = [...GLOS.values()].flatMap((g) => (g.patrones || [g.termino.toLowerCase()]).map((p) => ({ id: g.id, p: norm(p) }))).sort((a, b) => b.p.length - a.p.length);
  function conGlosario(texto) {
    const t = esc(texto); const nt = norm(t); const usados = new Set(); const tramos = [];
    for (const { id, p } of PATRONES) {
      if (usados.has(id) || !p) continue;
      const re = new RegExp('(^|[^a-z0-9ñ])(' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![a-z0-9ñ])');
      const m = re.exec(nt); if (!m) continue;
      const ini = m.index + m[1].length, fin = ini + m[2].length;
      if (tramos.some(([a, b]) => ini < b && fin > a)) continue;
      usados.add(id); tramos.push([ini, fin, id]);
    }
    // norm() no cambia la longitud del texto (solo quita tildes y pasa a minúsculas), así que los índices valen para el original
    tramos.sort((a, b) => b[0] - a[0]);
    let out = t; for (const [a, b, id] of tramos) out = out.slice(0, a) + `<a class="oc-glosa" href="${u('curiosidades/simbolos/')}#${id}">${out.slice(a, b)}</a>` + out.slice(b);
    return out;
  }
  const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const fuentesHtml = (c) => `<p class="oc-curiosidad-src">Fuente: ${(c.fuentes || []).filter((x) => urlOk(x.url)).map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.medio || host(x.url))}</a>`).join(' · ')}</p>`;
  const etiqueta = (c) => { const T = TIPOS[c.tipo]; const f = fechaLarga(c.fecha); return `<p class="oc-curiosidad-tipo is-${c.tipo}"><span>${T.label}</span>${c.tipo === 'leyenda' ? `<small>${T.nota}</small>` : c.tipo === 'suceso' && f ? `<small>${esc(f)}</small>` : ''}</p>`; };

  // Sección de la ficha de hermandad
  function deFicha(h) {
    const L = porHerm.get(h.slug); if (!L || !L.length) return '';
    const items = L.map((c) => `<article class="oc-curiosidad" id="${ancla(c)}">${etiqueta(c)}<h3 class="oc-curiosidad-titulo">${esc(c.titulo)}</h3><p class="oc-curiosidad-texto">${conGlosario(c.texto)}</p>${fuentesHtml(c)}</article>`).join('');
    return `<section class="oc-section oc-curiosidades" aria-labelledby="curiosidades-t"><h2 class="oc-h2" id="curiosidades-t">Curiosidades</h2>${items}<p class="oc-note">Las tradiciones se cuentan como tales: es lo que se transmite, no un hecho comprobado. <a href="${u('curiosidades/?ciudad=' + h.ciudad)}">Más curiosidades de ${esc(CAP[h.ciudad].nombre)}</a>.</p></section>`;
  }

  // Página para explorarlas: filtros de capital y tipo (los mismos del resto de directorios) y glosario aparte
  function paginas() {
    if (!lista.length) return;
    const tipos = Object.keys(TIPOS).filter((t) => lista.some((c) => c.tipo === t));
    const fila = (c) => {
      const h = HERM[c.hermandad]; const cap = CAP[c.ciudad];
      const mono = `<div class="oc-entry-img is-blank" style="--c:${cap.color};--c-plate:${fondoLegible(cap.color)}" aria-hidden="true"><span>${esc(h.nombre.replace(/^(La|El|Los|Las)\s+/i, '').charAt(0))}</span></div>`;
      return `<li class="oc-entry oc-curiosidad is-fila" data-q="${esc(norm([c.titulo, c.texto, h.nombre, cap.nombre, TIPOS[c.tipo].plural].join(' ')))}" data-ciudad="${c.ciudad}" data-tipo="${c.tipo}">${mono}<div class="oc-entry-body">${etiqueta(c)}<h3 class="oc-curiosidad-titulo"><a href="${enFicha(c)}">${esc(c.titulo)}</a></h3><p class="oc-entry-meta">${cityTag(c.ciudad)}<a href="${u('hermandad/' + h.slug + '/')}">${esc(h.nombre)}</a></p><p class="oc-curiosidad-texto">${conGlosario(c.texto)}</p>${fuentesHtml(c)}</div></li>`;
    };
    const filtros = dirFilters(false, null, lista.length, false, 'Gallo, incendio, bandolero, hermandad…')
      .replace('</div></details>', `<div class="oc-field"><label for="ft">Tipo</label><select id="ft" data-f="tipo"><option value="">Todos</option>${tipos.map((t) => `<option value="${t}">${TIPOS[t].plural}</option>`).join('')}</select></div></div></details>`);
    const cuenta = tipos.map((t) => plural(lista.filter((c) => c.tipo === t).length, TIPOS[t].label.toLowerCase(), TIPOS[t].plural.toLowerCase())).join(', ');
    const body = `<header class="oc-pagehead"><h1 class="oc-title">Curiosidades, símbolos y leyendas</h1><p class="oc-lead">Qué significa el gallo de un misterio, qué se cuenta de una Virgen y qué le pasó a una imagen en 1931. ${lista.length} curiosidades de las hermandades, cada una con su fuente. Las tradiciones se rotulan como tales: es lo que se cuenta, no un hecho comprobado.</p><p><a class="oc-link" href="${u('curiosidades/simbolos/')}">Glosario de símbolos${icon('arrow')}</a></p></header>${filtros}<h2 class="oc-sr">Resultados</h2><ul class="oc-entries oc-curiosidades-lista" data-dir>${lista.map(fila).join('')}</ul>${dirMore}${dirEmpty}`;
    write('curiosidades/index.html', layout({ title: 'Curiosidades, símbolos y leyendas', desc: `${lista.length} curiosidades de las hermandades andaluzas con su fuente (${cuenta}): el gallo de San Pedro, el bandolero de Zamarrilla, imágenes quemadas y recuperadas…`, body, path: 'curiosidades/', active: 'hermandades/', crumbs: [['Portada', u()], ['Curiosidades', '']] }));

    const usos = (id) => lista.filter((c) => c.simbolos.includes(id) || conGlosario(c.texto).includes(`simbolos/#${id}"`));
    const glos = [...GLOS.values()].sort((a, b) => a.termino.localeCompare(b.termino, 'es'));
    const bodyG = `<header class="oc-pagehead"><h1 class="oc-title">Glosario de símbolos</h1><p class="oc-lead">Lo que significan las piezas de un paso y de un cortejo, explicado en pocas líneas y con su fuente. Desde los textos de las curiosidades se llega aquí pulsando la palabra subrayada.</p><p><a class="oc-link" href="${u('curiosidades/')}">Todas las curiosidades${icon('arrow')}</a></p></header>
<dl class="oc-glosario">${glos.map((g) => { const L = usos(g.id); return `<div id="${esc(g.id)}"><dt>${esc(g.termino)}</dt><dd><p>${esc(g.texto)}</p><p class="oc-curiosidad-src">Fuente: ${(g.fuentes || []).filter((x) => urlOk(x.url)).map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener nofollow">${esc(x.medio || host(x.url))}</a>`).join(' · ')}</p>${L.length ? `<p class="oc-glosario-usos">Aparece en: ${L.slice(0, 8).map((c) => `<a href="${enFicha(c)}">${esc(HERM[c.hermandad].nombre)} <span class="oc-muted">(${esc(CAP[c.ciudad].nombre)})</span></a>`).join(', ')}${L.length > 8 ? ` y ${L.length - 8} más` : ''}.</p>` : ''}</dd></div>`; }).join('')}</dl>`;
    if (glos.length) write('curiosidades/simbolos/index.html', layout({ title: 'Glosario de símbolos cofrades', desc: 'Qué significan el gallo, el sudario, la escalera, la calavera, el INRI, el simpecado o el senatus en la Semana Santa andaluza, con su fuente.', body: bodyG, path: 'curiosidades/simbolos/', active: 'hermandades/', crumbs: [['Portada', u()], ['Curiosidades', u('curiosidades/')], ['Símbolos', '']] }));
  }

  // Portada: las destacadas, una por día. Texto corto y enlace a su ficha.
  const destacadas = lista.filter((c) => c.destacada && c.resumen);
  function delDia(dia) {
    if (!destacadas.length) return null;
    const c = destacadas[(dia * 7919) % destacadas.length];
    return { t: c.resumen, u: enFicha(c), l: 'Leer la curiosidad', tipo: TIPOS[c.tipo].label, todas: u('curiosidades/') };
  }

  return { lista, GLOS, deFicha, paginas, delDia, total: lista.length };
}
