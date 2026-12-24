// Las secciones de «Próxima Semana Santa» bajo la escena de la vela: la semana día a día, a la luz de un cirio que se consume al
// bajar y acaba amaneciendo el Domingo de Resurrección, y las ocho capitales en foto. Lo pinta site/build.mjs; estilos en assets/proxima.css.
const rad = Math.PI / 180;
// La luna de esa noche (fase real, Meeus cap. 48 abreviado; error < 1 %): luz de 0 a 1 y si crece.
export function luna(ms) {
  const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T;
  const i = 180 - D - 6.289 * Math.sin(N * rad) + 2.1 * Math.sin(M * rad) - 1.274 * Math.sin((2 * D - N) * rad) - .658 * Math.sin(2 * D * rad) - .214 * Math.sin(2 * N * rad) - .11 * Math.sin(D * rad);
  return { luz: (1 + Math.cos(i * rad)) / 2, crece: (((-i + 180) % 360) + 360) % 360 < 180 };
}
const nombreLuna = ({ luz, crece }) => (luz > .985 ? 'luna llena' : crece ? 'luna creciente' : 'luna menguante');
const dibujoLuna = ({ luz, crece }) => { // lado iluminado: a la derecha si crece (hemisferio norte)
  const k = (2 * luz - 1) * 10, s = crece ? 1 : 0;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" class="px-luna-s"/><path class="px-luna-l" d="M12 2A10 10 0 0 ${s} 12 22A${Math.abs(k).toFixed(2)} 10 0 0 ${k > 0 ? s : 1 - s} 12 2Z"/></svg>`;
};
// «… Orden: la Borriquita, Jesús Despojado y el Amor.» → lo de antes, y la lista
const conOrden = (t) => {
  const m = t.match(/^(.*?)\s*Orden: (.+)\.$/); if (!m) return { t };
  return { t: m[1], orden: m[2].split(/, | y (?=[^,]+$)/) };
};
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const DIA = { 'Sábado de Pasión': 'visperas', 'Viernes de Dolores': 'visperas', 'Madrugada del Viernes Santo': 'madruga' };

// slots: [{ id, label, fecha, iso, noche }] (noche: el momento de esa luna, en ms); capitales: [{ slug, nombre, color, cifra, plano, enlace, foto }] (foto: la etiqueta ya montada); aprobado: el de semana-santa-<año>.json
export function seccionesProxima({ anio, slots, capitales, aprobado, img, esc, icono, calendario }) {
  const porDia = {}, sueltos = [];
  for (const c of capitales) for (const [d, t] of (aprobado[c.slug] || { puntos: [] }).puntos) {
    const id = DIA[d] || (slots.find((s) => s.label === d) || {}).id;
    if (id) (porDia[id] = porDia[id] || []).push({ c, d, ...conOrden(t) }); else sueltos.push({ c, d, t });
  }
  const punto = ({ c, d, t, orden }, s) => `<div class="px-dato" style="--c:${c.color}"><h4><i aria-hidden="true"></i>${esc(c.nombre)}${d !== s.label ? ` <span>${esc(d)}</span>` : ''}</h4>${t ? `<p>${esc(t)}</p>` : ''}${orden ? `<details><summary>El orden: ${orden.length} cofradías</summary><ol role="list">${orden.map((o) => `<li>${esc(mayus(o))}</li>`).join('')}</ol></details>` : ''}</div>`;
  const dias = slots.map((s) => {
    const l = luna(s.noche), datos = porDia[s.id] || [];
    return `<li class="px-dia px-${s.id}${datos.length ? '' : ' is-solo'}"><div class="px-cab"><h3>${esc(s.label)}</h3><p><time datetime="${s.iso}">${esc(s.fecha)}</time></p>${s.id === 'resurreccion' ? '' : `<span class="px-luna" role="img" aria-label="${mayus(nombreLuna(l))}" title="${mayus(nombreLuna(l))}">${dibujoLuna(l)}</span>`}</div>${datos.map((x) => punto(x, s)).join('')}</li>`;
  }).join('');
  const conDatos = capitales.filter((c) => aprobado[c.slug]).map((c) => c.nombre);
  const falta = capitales.filter((c) => aprobado[c.slug]).map((c) => `<li style="--c:${c.color}"><b><i aria-hidden="true"></i>${esc(c.nombre)}</b> ${sueltos.filter((x) => x.c === c).map((x) => `${esc(x.d)}: ${esc(x.t.charAt(0).toLowerCase() + x.t.slice(1))} `).join('')}${esc(aprobado[c.slug].pendiente)}</li>`).join('');
  const caps = capitales.map((c) => `<li class="px-cap" id="${c.slug}" style="--c:${c.color}"><a class="px-cap-foto" href="${c.enlace}">${c.foto}<div><h3>${esc(c.nombre)}</h3><small>${esc(c.cifra)}</small><b>Su Semana Santa${icono}</b></div></a>${c.plano ? `<a class="oc-link" href="${c.plano}">Sus hermandades en el plano${icono}</a>` : ''}</li>`).join('');
  return `<section class="px-semana" aria-labelledby="prox-jornadas"><div class="px-cirio" aria-hidden="true"><div class="px-cirio-caja"><div class="px-cirio-baja"><i class="px-halo"></i><img class="px-llama" src="${img('vela-llama.webp')}" width="240" height="560" alt="" loading="lazy" decoding="async"><i class="px-cera" style="--cera:url('${img('vela-cirio.webp')}')"></i><canvas class="px-cera-gotas" width="1" height="1"></canvas></div></div></div>
<h2 class="oc-h2" id="prox-jornadas">Las jornadas</h2>${conDatos.length ? `<p class="px-intro">Lo que ya se sabe de ${anio} en ${conDatos.join(', ').replace(/, ([^,]+)$/, ' y $1')}.${conDatos.length < capitales.length ? ' Las demás capitales se irán sumando.' : ''}</p>` : ''}<ol class="px-dias" role="list">${dias}</ol></section>
${falta ? `<section class="px-falta" aria-labelledby="prox-falta"><h2 class="oc-h2" id="prox-falta">Lo demás y lo que falta</h2><ul role="list">${falta}</ul></section>` : ''}
<section class="px-caps" aria-labelledby="prox-caps"><h2 class="oc-h2" id="prox-caps">Qué tendrá cada capital</h2><p class="oc-prox-nota">Los recorridos y horarios de ${anio} llegarán a cada capital en cuanto se publiquen sus itinerarios oficiales.</p><ul class="px-caps-fila" role="list" aria-label="Las ocho capitales">${caps}</ul></section>
<p class="oc-note">Mientras tanto, las salidas extraordinarias anunciadas están en el plano de cada ciudad (portada) y en el <a href="${calendario}">calendario cofrade</a>.</p>`;
}
