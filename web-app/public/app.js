// Página de descarga de la app: las tiendas, lo que se lee y se toca, y los mandos de las escenas en 3D (escena.js).
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const html = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q;
const suave = (v, a, b) => { const q = lim((v - a) / (b - a)); return q * q * (3 - 2 * q); };

const icono = (k) => { const t = document.createElement('template'); t.innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-${k}"/></svg>`; return t.content.firstChild; };
const guarda = { lee: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, pon: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin permiso, no se recuerda */ } } };

// ── Tiendas: en un móvil, la suya primero; en el ordenador, las dos y el QR ──
const T = window.OC_APP || {}, ua = navigator.userAgent;
const esIOS = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), esAndroid = /Android/.test(ua);
const lista = [['ios', 'Descargar para iPhone', T.ios], ['android', 'Descargar para Android', T.android]].filter((t) => t[2]);
if (esAndroid) lista.reverse();
$$('[data-tiendas]').forEach((c) => {
  if (!lista.length) return c.append(el('p', { className: 'pronto', textContent: 'Muy pronto en iPhone y Android' }), el('a', { className: 'boton', href: 'https://ochocapitales.com/' }, 'Entrar en la web', icono('web')));
  const suya = lista.filter(([k]) => (esIOS ? k === 'ios' : esAndroid ? k === 'android' : true));
  // en la portada del móvil solo cabe la suya; al final están las dos
  (c.closest('.lema') && suya.length ? suya : lista).forEach(([, texto, url], i) => c.append(el('a', { className: 'boton' + (i ? ' otro' : ''), href: url }, texto, icono('baja'))));
});
if (!lista.length) { $('[data-qr]').remove(); $('[data-boton-cab]').textContent = 'Muy pronto'; $('#final-titulo').textContent = 'La app, muy pronto'; $('#final-texto').textContent = 'Estamos rematando los últimos bordados.'; }

// ── Ir a cada parte: el menú, la barra de avance y los saltos (con un velo si queda lejos, para no pasar volando por todo) ──
const APARTADOS = [['#viaje', 'En la calle', 1.45], ['#tuya', 'Tu hermandad', 0], ['#capitales', 'Las capitales', 0], ['#cartas', 'Las cartas', .1], ['#ercunao', 'erCuñao', 0], ['#dentro', 'Por dentro', 0]];
function irA(y) {
  const lejos = Math.abs(y - scrollY) > innerHeight * 2.2; if (quieto || !lejos) return scrollTo({ top: y, behavior: quieto ? 'instant' : 'smooth' });
  const v = $('#velo'); v.classList.add('ve'); setTimeout(() => { scrollTo({ top: y, behavior: 'instant' }); setTimeout(() => v.classList.remove('ve'), 120); }, 230);
}
const altoDe = (e, k = 0) => e.getBoundingClientRect().top + scrollY + k * innerHeight, menu = $('#menu');
$$('[data-apartados]').forEach((n) => n.append(...APARTADOS.concat(n.closest('dialog') ? [['#descargar', 'Descargar', 0]] : []).map(([s, t, k]) => el('a', { href: s, textContent: t, onclick: (e) => { e.preventDefault(); if (menu.open) menu.close(); irA(altoDe($(s), k)); } }))));
$$('a[href="#descargar"]').forEach((a) => { if (!a.closest('[data-apartados]')) a.addEventListener('click', (e) => { e.preventDefault(); irA(altoDe($('#descargar'))); }); });
$('.marca').addEventListener('click', (e) => { e.preventDefault(); irA(0); });
$('#abre-menu').addEventListener('click', () => menu.showModal()); $('#cierra-menu').addEventListener('click', () => menu.close());
menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); });
const enlaces = $$('.cab-nav a, .menu nav a');
function avanza() {
  $('#avance').style.transform = `scaleX(${lim(scrollY / (html.scrollHeight - innerHeight))})`; $('.cab').classList.toggle('bajada', scrollY > innerHeight * .25);
  let aqui = ''; for (const [s] of [...APARTADOS, ['#descargar']]) if ($(s).getBoundingClientRect().top < innerHeight * .5) aqui = s; if (scrollY < innerHeight * .8) aqui = '';
  enlaces.forEach((a) => (a.getAttribute('href') === aqui ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', avanza, { passive: true }); addEventListener('resize', avanza); avanza();

// ── De dónde viene: ochocapitales.com manda aquí con ?desde=… y la portada responde a lo que buscaba ──
const DESDE = {
  cunao: ['erCuñao te espera en la app', 'Pregúntale por horas, hermandades, bandas o curiosidades de las capitales andaluzas.'],
  calle: ['Sigue cada cofradía desde la app', 'El plano de tu ciudad con todos los recorridos, hora a hora.'],
  bandas: ['Todas las bandas suenan en la app', 'A quién acompaña cada una, su repertorio y sus marchas.'],
  imagineros: ['Quién talló a quién, en la app', 'Los imagineros y sus obras, hermandad a hermandad.'],
  cartas: ['Tu álbum cofrade empieza en la app', 'Un álbum de 200 cartas con momentos que pasaron de verdad.'],
};
const d0 = DESDE[new URLSearchParams(location.search).get('desde')];
if (d0) { $('#titular').textContent = d0[0]; $('#entrada').textContent = d0[1]; }


// ── Las ocho capitales: al salir a la calle, dejar aquí solo las confirmadas (la portada y esta sección salen de la lista) ──
const CAPITALES = [['sevilla', 'Sevilla'], ['malaga', 'Málaga'], ['granada', 'Granada'], ['cordoba', 'Córdoba'], ['cadiz', 'Cádiz'], ['huelva', 'Huelva'], ['almeria', 'Almería'], ['jaen', 'Jaén']];
const CARTAS = [['cachorro', 'El Cachorro camino de la Magna, 2024'], ['macarena', 'Esperanza Macarena, 2024'], ['esperanza', 'Esperanza Coronada de Málaga, en Roma, 2025'], ['rocio', 'Rocío Coronada de Málaga, 1988'], ['pasion', 'Jesús de la Pasión de Málaga, 2026']];
const viaje = $('#viaje'), capitales = $('#capitales'), secCartas = $('#cartas');

const pases = fetch('datos/capitales.json').then((r) => r.json()).then((L) => {
  L = L.filter(([s]) => CAPITALES.some((c) => c[0] === s)); capitales.style.setProperty('--n', L.length);
  $('#pases').append(...L.map(([s, n, h, nombre], i) => { const a = el('article', { className: 'pase' }, el('img', { src: `img/ciudad-${s}.webp`, alt: '', loading: i ? 'lazy' : 'eager', decoding: 'async' }), el('img', { className: 'pase-colg', src: `img/colgadura-${s}.webp`, alt: '', loading: 'lazy' }), el('div', { className: 'pase-texto' }, el('h3', { textContent: n, className: n.length > 6 ? 'largo' : '' }), el('p', {}, el('b', { textContent: h }), ` ${nombre}`))); a.style.zIndex = i; a.dataset.s = s; return a; }));
  const fila = $('#ir-capital'), F = L.map(([, n], i) => el('button', { type: 'button', className: 'ficha', textContent: n, onclick: () => irA(altoDe(capitales) + (capitales.offsetHeight - innerHeight) * i / (L.length - 1)) })); fila.append(...F); let cual = -1;
  const A = $$('.pase'), mueve = () => {
    const r = capitales.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = lim(-r.top / (r.height - innerHeight)) * (A.length - 1);
    A.forEach((a, i) => { const q = lim((p - i + 1 - .3) / .7), e = i ? suave(q, 0, 1) : 1, sale = suave(p - i, .3, 1); a.style.visibility = e > 0 && sale < 1 || i === A.length - 1 && e > 0 ? 'visible' : 'hidden'; a.style.setProperty('--e', e.toFixed(4)); a.style.setProperty('--s', sale.toFixed(4)); });
    const c = Math.round(p); if (c !== cual) { cual = c; F.forEach((b, i) => b.setAttribute('aria-pressed', i === c)); fila.scrollTo({ left: F[c].offsetLeft - (fila.clientWidth - F[c].offsetWidth) / 2, behavior: quieto ? 'instant' : 'smooth' }); }
  };
  addEventListener('scroll', mueve, { passive: true }); addEventListener('resize', mueve); mueve(); return L;
});

// ── Las cartas: el pie dice cuál está delante y el botón le da la vuelta ──
let delante = -1, escena = null; const pie = $('#carta-nombre'), vuelta = $('#carta-vuelta'), toque = $('.cartas-toque'), antes = $('#carta-antes'), luego = $('#carta-luego');
const rotVuelta = (t) => { vuelta.lastElementChild.textContent = t; };
function ponPie(i) { if (i === delante) return; delante = i; pie.textContent = CARTAS[i][1]; rotVuelta('Darle la vuelta'); antes.disabled = i === 0; luego.disabled = i === CARTAS.length - 1; }
const girar = () => { if (escena) rotVuelta(escena.voltear(delante) ? 'Ver la carta' : 'Darle la vuelta'); };
const irCarta = (i) => { i = lim(i, 0, CARTAS.length - 1); irA(altoDe(secCartas) + (.1 + i / (CARTAS.length - 1) * (secCartas.offsetHeight / innerHeight - 1.3)) * innerHeight); };
vuelta.addEventListener('click', girar); antes.addEventListener('click', () => irCarta(delante - 1)); luego.addEventListener('click', () => irCarta(delante + 1));
let dedo = null; toque.addEventListener('pointerdown', (e) => { dedo = e.clientX; });
toque.addEventListener('pointerup', (e) => { if (dedo === null) return; const d = e.clientX - dedo; dedo = null; if (Math.abs(d) > 36) irCarta(delante - Math.sign(d)); else if (Math.abs(d) < 10) girar(); });
toque.addEventListener('pointercancel', () => { dedo = null; });

// ── El vuelo sobre Sevilla: la hora, cuántas van y el nombre de cada una sobre su cruz de guía ──
let P = null, ultimaHora = '', elegida = null, suena = 0;
const reloj12 = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
const horas = $('#horas'), marcha = $('#marcha');
function seguir(s) { elegida = s === elegida ? null : s; escena?.seguir(elegida); ultimaHora = ''; rotulos.forEach((r, k) => r.setAttribute('aria-pressed', k === elegida)); $('#pista').textContent = elegida ? 'Tócala otra vez para soltarla. ' : 'Toca una cofradía para seguirla. '; }
 const rotulos = new Map();
function alVolar(t, vivas, sitios) {
  if (elegida && !vivas.some((c) => c.s === elegida)) seguir(elegida);
  const h = Math.floor(t / 5) * 5, txt = `${Math.floor(h / 60) % 24}:${String(h % 60).padStart(2, '0')}`;
  if (txt !== ultimaHora) {
    ultimaHora = txt; $('#hora').textContent = txt; $('#cuantas').textContent = vivas.length === 1 ? '1 cofradía en la calle' : `${vivas.length} cofradías en la calle`;
    const s = P.cofradias.flatMap((c) => [[c.sale, 'Acaba de salir ' + c.n], [c.entra, 'Ha entrado ' + c.n]]).filter(([m]) => m <= t && t - m < 35).sort((a, b) => b[0] - a[0])[0]; const e = P.cofradias.find((c) => c.s === elegida); $('#suceso').textContent = e ? `${e.n}: de ${reloj12(e.sale)} a ${reloj12(e.entra)}` : s ? s[1] : '';
    if (document.activeElement !== horas || suena) horas.value = t; horas.setAttribute('aria-valuetext', txt); horas.style.setProperty('--v', (t - horas.min) / (horas.max - horas.min));
  }
  const puestos = [], movil = innerWidth < 760, visto = new Set(), reloj = $('#hora').getBoundingClientRect(), suelo = reloj.top - 6, techo = +hudLema.style.opacity > .12 ? hudLema.getBoundingClientRect().bottom + 72 : 134; // ni sobre la hora ni sobre el titular
  sitios.filter((s) => s.ve && s.x > 24 && s.x < innerWidth - 24 && s.y > techo && s.y < (movil || s.x < reloj.left + reloj.height * 2.3 ? suelo : innerHeight * .74)).sort((a, b) => (b.c.s === elegida) - (a.c.s === elegida) || a.d - b.d).forEach((s) => {
    const largo = 46 + s.c.n.length * (movil ? 7.4 : 8.4), izq = s.x > innerWidth - largo - 6; s.de = izq ? s.x - largo : s.x - 22; s.a = izq ? s.x + 22 : s.x + largo; // lo que ocupa el rótulo entero
    if (puestos.length >= (movil ? 4 : 9) || puestos.some((o) => s.de < o.a + 8 && s.a > o.de - 8 && Math.abs(o.y - s.y) < 56)) return;
    puestos.push(s); visto.add(s.c.s); let r = rotulos.get(s.c.s);
    if (!r) { r = el('button', { type: 'button', className: 'rotulo', onclick: () => seguir(s.c.s) }, el('img', { src: `img/c-${s.c.s}.webp`, alt: '', width: 40, height: 40 }), el('span', { textContent: s.c.n })); r.setAttribute('aria-pressed', false); $('#rotulos').append(r); rotulos.set(s.c.s, r); }
    r.classList.toggle('izq', izq); r.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`;
  });
  rotulos.forEach((r, k) => r.classList.toggle('ve', visto.has(k)));
}
const lema = $('.lema'), hud = $('#reloj'), hudLema = $('.reloj-lema');
// la tarde sola: baja la página a ritmo de reloj; en cuanto tocas, se para
const altoVuelo = (u) => altoDe(viaje) + (1.15 + u * (viaje.offsetHeight / innerHeight - 2.4)) * innerHeight;
const enVuelo = () => lim(((scrollY - altoDe(viaje)) / innerHeight - 1.15) / (viaje.offsetHeight / innerHeight - 2.4));
function para() { if (!suena) return; cancelAnimationFrame(suena); suena = 0; marcha.replaceChildren(icono('ver')); marcha.setAttribute('aria-label', 'Reproducir la tarde'); }
marcha.addEventListener('click', () => {
  if (suena) return para(); let u = enVuelo(), a = 0; if (u > .985) u = 0;
  marcha.replaceChildren(icono('pausa')); marcha.setAttribute('aria-label', 'Pausar');
  const paso = (ms) => { u += a ? Math.min(60, ms - a) / 48000 : 0; a = ms; scrollTo({ top: altoVuelo(Math.min(1, u)), behavior: 'instant' }); if (u >= 1) return para(); suena = requestAnimationFrame(paso); }; suena = requestAnimationFrame(paso);
});
['wheel', 'touchmove', 'keydown'].forEach((e) => addEventListener(e, (v) => { if (!(e === 'keydown' && [' ', 'Enter', 'Tab'].includes(v.key))) para(); }, { passive: true }));
horas.addEventListener('input', () => { para(); if (escena) scrollTo({ top: altoVuelo(escena.sitioDe(+horas.value)), behavior: 'instant' }); }); horas.addEventListener('change', () => horas.blur());
$('#saltar').addEventListener('click', () => { para(); irA(altoDe($('#tuya'))); });

function alMover(y, u) {
  const f = suave(y, .06, .42); lema.style.opacity = 1 - f; lema.style.transform = `translateY(${-f * 70}px)`; lema.style.visibility = f >= 1 ? 'hidden' : '';
  const hv = suave(y, 1.02, 1.3); hud.style.opacity = hv; hud.classList.toggle('activo', hv > .5); $('#rotulos').classList.toggle('activo', hv > .5); const l = 1 - suave(u, .12, .2); hudLema.style.opacity = l; hud.style.setProperty('--l', l); $('#rotulos').style.opacity = suave(y, 1.1, 1.3);
}

const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const datos = json('datos/plano.json').then((d) => {
  P = d; pases.catch(() => []).then((L) => $('#creditos').append(
    ...L.map(([, n, , , c]) => el('li', {}, `${n}: `, el('a', { href: c.pagina, textContent: c.autor }), c.licencia ? `, ${c.licencia}` : '')),
    ...P.creditos.map((c) => el('li', {}, `${c.n}: `, el('a', { href: c.pagina || 'https://ochocapitales.com/', textContent: c.autor || 'Autor en la web' }), c.licencia ? `, ${c.licencia}` : '')),
    el('li', { textContent: 'Calles, río y edificios de Sevilla: © colaboradores de OpenStreetMap (ODbL). Donde no consta la altura de un edificio, se le ha puesto la de una casa del centro.' }),
    el('li', {}, 'El resto de fotos y textos: ', el('a', { href: 'https://ochocapitales.com/acerca/', textContent: 'fuentes y créditos de Ocho Capitales' }), '.'), el('li', {}, 'Escenas en 3D hechas con ', el('a', { href: 'vendor/three-LICENSE.txt', textContent: 'three.js' }), ' (MIT).')));
  const p0 = P.cofradias[0], dd = dias('Domingo de Ramos');
  preguntar([['¿Cuánto falta para el Domingo de Ramos?', dd.n === 0 ? '¡Que es hoy, cuñao! ¿Qué haces mirando el móvil?' : `${dd.n === 1 ? 'Un día' : dd.n + ' días'}, cuñao. Es el ${dd.f}. Vete planchando la túnica.`],
    ['¿Quién sale primero ese día en Sevilla?', `En ${P.anio} abrió ${p0.n}, a las ${Math.floor(p0.sale / 60)}:${String(p0.sale % 60).padStart(2, '0')}. Coge sitio en el parque.`],
    ['¿Y la mía, cuándo sale?', () => { const d = mia && dias(mia[2]); return !d ? 'Esa sale fuera de los días grandes. Mírala en la app, cuñao.' : `${mia[0]}, de ${CAP[mia[1]]}: ${mia[2]}, ${d.f}. ${d.n ? `${d.n === 1 ? 'Queda un día' : `Quedan ${d.n} días`} y ya` : 'Es hoy y'} estoy nervioso.`; }],
    ['¿Cuántas hermandades hay en Málaga?', 'Cincuenta: 41 de la Agrupación, Servitas y 8 de Vísperas. Y yo, hermano de todas.']]);
});
datos.catch(() => $('.cunao').remove());

(async () => {
  try {
    const [{ crear }, , ciudad] = await Promise.all([import('./escena.js'), datos, json('datos/ciudad.json'), document.fonts?.load('150px Karantina', 'SEVILLA')]);
    escena = crear({ lienzo: $('#lienzo'), quieto, P, ciudad, cartas: CARTAS, alVolar, zonas: [{ n: 'viaje', el: viaje, alMover }, { n: 'cartas', el: secCartas, alMover: ponPie }, { n: 'final', el: $('#descargar') }] });
    escena.colgar(CAPITALES); html.classList.add('con3d'); window.OC_ESCENA = escena; await escena.levantar(); html.classList.add('con-ciudad'); setTimeout(() => escena?.precarga(), 600);
  } catch (e) { // sin WebGL la página se lee igual, con imágenes
    console.warn('Sin escenas en 3D:', e); html.classList.add('sin3d'); ponPie(0); escena = null;
    $('.cartas-toque').replaceChildren(...CARTAS.map(([s, n]) => el('img', { src: `img/carta-${s}.webp`, alt: n, loading: 'lazy' })));
  }
})();

// ── Lo que entra al asomar ──
const mira = new IntersectionObserver((L) => L.forEach((e) => { if (e.isIntersecting) { e.target.querySelector('[data-entra]').classList.add('dentro-ya'); mira.unobserve(e.target); } }), { rootMargin: '0px 0px -18%' });
$$('[data-entra]').forEach((e) => mira.observe(e.parentElement));
const tira = $('#tira'); $$('[data-paso]').forEach((b) => b.addEventListener('click', () => tira.scrollBy({ left: +b.dataset.paso * tira.firstElementChild.offsetWidth * 1.1, behavior: quieto ? 'auto' : 'smooth' })));

// ── Tu hermandad: el mismo cálculo que la app (hora por confirmar mientras el horario sea de 2026) ──
const DE = { 'Viernes de Dolores': -9, 'Sábado de Pasión': -8, 'Vísperas': -9, 'Domingo de Ramos': -7, 'Lunes Santo': -6, 'Martes Santo': -5, 'Miércoles Santo': -4, 'Jueves Santo': -3, 'Jueves Santo y Madrugada': -3, 'Madrugá': -2, 'Viernes Santo': -2, 'Sábado Santo': -1, 'Domingo de Resurrección': 0 };
function pascua(a) { const b = a % 19, c = Math.floor(a / 100), d = a % 100, f = (19 * b + c - Math.floor(c / 4) - Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30, g = (32 + 2 * (c % 4) + 2 * Math.floor(d / 4) - f - (d % 4)) % 7, h = Math.floor((b + 11 * f + 22 * g) / 451), i = f + g - 7 * h + 114; return Date.UTC(a, Math.floor(i / 31) - 1, (i % 31) + 1); }
function dias(jornada) {
  if (!(jornada in DE)) return null;
  const h = new Date(), hoy = Date.UTC(h.getFullYear(), h.getMonth(), h.getDate());
  for (const a of [h.getFullYear(), h.getFullYear() + 1]) { const f = pascua(a) + DE[jornada] * 864e5; if (f >= hoy) return { n: Math.round((f - hoy) / 864e5), a, dia: f, f: new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }) }; }
}
const CAP = { sevilla: 'Sevilla', malaga: 'Málaga', granada: 'Granada', cordoba: 'Córdoba', cadiz: 'Cádiz', huelva: 'Huelva', almeria: 'Almería', jaen: 'Jaén' };
const llano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const SUGERIDAS = [['El Gran Poder', 'sevilla'], ['Cautivo', 'malaga'], ['Los Gitanos', 'granada'], ['Las Angustias', 'cordoba'], ['Nuestro Padre Jesús «El Abuelo»', 'jaen']];
let todas = [], mia = null;
function ponMia(h) {
  mia = h; $('#aviso').textContent = ''; $('#apuntar').hidden = !dias(h[2]) || h[2] === 'Vísperas'; const r = dias('Domingo de Ramos'), d = dias(h[2]);
  $('#w-nombre').textContent = h[0]; $('#w-ciudad').textContent = CAP[h[1]];
  $('#w-numero').textContent = d ? (d.n || 'Hoy') : r.n; $('#w-dias').textContent = d ? (d.n === 0 ? '' : d.n === 1 ? 'día' : 'días') : 'días';
  $('#w-jornada').textContent = h[2] + (d ? `, ${d.f} de ${d.a}` : `. Los días son hasta el Domingo de Ramos, ${r.f}`);
  $('#w-hora').textContent = !h[3] ? 'Hora por confirmar' : d && d.a === 2026 ? `Sale a las ${h[3]}` : `Hora por confirmar; en 2026 salió a las ${h[3]}`;
}
const claveDe = (h) => llano(h[0] + ' ' + CAP[h[1]]).replace(/[^a-z0-9]+/g, '-');
function elige(h) { ponMia(h); guarda.pon('oc-hermandad', claveDe(h)); buscar(); if ($('.mia').getBoundingClientRect().bottom > innerHeight + 60) $('.mia').scrollIntoView({ behavior: quieto ? 'instant' : 'smooth' }); }
$('#hermandad').addEventListener('keydown', (e) => { if (e.key === 'Enter') { $('#encontradas button')?.click(); e.target.blur(); } });
$('#compartir').addEventListener('click', async () => {
  const d = dias(mia[2]), url = `https://app.ochocapitales.com/?h=${claveDe(mia)}`, text = d ? (d.n ? `${d.n === 1 ? 'Falta 1 día' : `Faltan ${d.n} días`} para ver a ${mia[0]} en la calle.` : `¡Hoy sale ${mia[0]}!`) : `${mia[0]}, en Ocho Capitales.`;
  try { if (navigator.share) return await navigator.share({ title: 'Ocho Capitales', text, url }); await navigator.clipboard.writeText(`${text} ${url}`); $('#aviso').textContent = 'Copiado. Pégalo donde quieras.'; } catch (e) { if (e.name !== 'AbortError') $('#aviso').textContent = `${text} ${url}`; }
});
$('#apuntar').addEventListener('click', () => { // un día entero: la hora no se pone hasta que salga la de ese año
  const d = dias(mia[2]), f = (t) => new Date(t).toISOString().slice(0, 10).replaceAll('-', ''), li = (t) => t.replace(/([,;\\])/g, '\\$1');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ocho Capitales//ES', 'BEGIN:VEVENT', `UID:${claveDe(mia)}-${d.a}@ochocapitales.com`, `DTSTAMP:${f(Date.now())}T000000Z`, `DTSTART;VALUE=DATE:${f(d.dia)}`, `DTEND;VALUE=DATE:${f(d.dia + 864e5)}`, `SUMMARY:${li(`Sale ${mia[0]} (${CAP[mia[1]]})`)}`, `DESCRIPTION:${li(`${mia[2]}. ${$('#w-hora').textContent}.`)}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Mañana sale', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const u = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); el('a', { href: u, download: claveDe(mia) + '.ics' }).click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $('#aviso').textContent = 'Abre el archivo que se descarga y queda en tu calendario, con aviso el día antes.';
});
function buscar() {
  const q = llano($('#hermandad').value.trim()), L = q ? todas.filter((h) => llano(h[0] + ' ' + CAP[h[1]]).includes(q)).sort((a, b) => !llano(a[0]).startsWith(q) - !llano(b[0]).startsWith(q)) : SUGERIDAS.map(([n, c]) => todas.find((h) => h[0] === n && h[1] === c)).filter(Boolean);
  $('#encontradas').replaceChildren(...(L.length ? L.slice(0, 6).map((h) => { const b = el('button', { type: 'button', onclick: () => elige(h) }, h[0], el('span', { textContent: CAP[h[1]] })); b.setAttribute('aria-pressed', h === mia); return el('li', {}, b); }) : [el('li', {}, el('p', { textContent: 'No la encuentro con ese nombre. Prueba con el popular o con su ciudad.' }))]));
}
fetch('datos/hermandades.json').then((r) => r.json()).then((d) => { todas = d; const q = new URLSearchParams(location.search).get('h') || guarda.lee('oc-hermandad'); ponMia(d.find((h) => claveDe(h) === q) || d.find((h) => h[0] === 'El Gran Poder') || d[0]); buscar(); $('#hermandad').addEventListener('input', buscar); });


function preguntar(L) { $('#preguntas').append(...L.map(([p, r]) => el('button', { type: 'button', className: 'ficha', textContent: p, onclick: () => { $('#respuesta').textContent = typeof r === 'function' ? r() : r; } }))); }

