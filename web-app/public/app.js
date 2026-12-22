// Página de descarga de la app. Sin librerías. Tres piezas: las tiendas, la escena del plano (el desplazamiento es el reloj) y lo que se toca.
(() => {
'use strict';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const html = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h); return e; };
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q;
const suave = (v, a, b) => { const q = lim((v - a) / (b - a)); return q * q * (3 - 2 * q); };

// ── Tiendas: en un móvil, la suya primero; en el ordenador, las dos y el QR ──
const T = window.OC_APP || {}, ua = navigator.userAgent;
const esIOS = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), esAndroid = /Android/.test(ua);
const lista = [['ios', 'Descargar para iPhone', T.ios], ['android', 'Descargar para Android', T.android]].filter((t) => t[2]);
if (esAndroid) lista.reverse();
$$('[data-tiendas]').forEach((c) => {
  if (!lista.length) return c.append(el('p', { className: 'pronto', textContent: 'Muy pronto en iPhone y Android' }), el('a', { className: 'boton', href: 'https://ochocapitales.com/', textContent: 'Entrar en la web' }));
  const suya = lista.filter(([k]) => (esIOS ? k === 'ios' : esAndroid ? k === 'android' : true));
  // en la portada del móvil solo cabe la suya; al final están las dos
  (c.closest('.lema') && suya.length ? suya : lista).forEach(([, texto, url], i) => c.append(el('a', { className: 'boton' + (i ? ' otro' : ''), href: url, textContent: texto })));
});
if (!lista.length) { $('[data-qr]').remove(); $('[data-boton-cab]').textContent = 'Muy pronto'; $('#final-texto').textContent = 'Estamos rematando los últimos bordados.'; }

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

// ── Las colgaduras (la tela la pone tela.js, la misma de la web) ──
$('#colgaduras').append(...[['sevilla', 'Sevilla'], ['malaga', 'Málaga'], ['granada', 'Granada'], ['cordoba', 'Córdoba'], ['cadiz', 'Cádiz'], ['huelva', 'Huelva'], ['almeria', 'Almería'], ['jaen', 'Jaén']].map(([s, n]) =>
  el('span', { className: 'oc-colg' }, el('img', { src: `img/colgadura-${s}.webp`, alt: '', width: 265, height: 971 }), el('span', { className: 'oc-colg-name' }, ...[...n.toUpperCase()].map((l) => el('i', { textContent: l }))))));
setTimeout(() => html.classList.remove('oc-entrando'), 250);

// ── La escena ──
const escena = $('#escena'), movil = $('#movil'), captura = $('#movil img'), portada = $('.portada'), reloj = $('#reloj'), lienzo = $('#plano'), cielo = $('.cielo'), x = lienzo.getContext('2d');
let P = null, W = 0, H = 0, dpr = 1, fondo = null, escF = 1, fotos = [], brillo = null, pedido = 0, ultimaHora = '';

function trazar(c, L) { c.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]); }
function pintarFondo() { // las calles, una sola vez, a la escala más grande que se va a ver
  const [x0, y0, x1, y1] = P.caja, w = x1 - x0, h = y1 - y0;
  escF = Math.min(escala(W, H) * 1.6 * dpr, Math.sqrt((W < 800 ? 9e6 : 16e6) / (w * h)));
  fondo = fondo || document.createElement('canvas'); fondo.width = w * escF; fondo.height = h * escF;
  const c = fondo.getContext('2d'); c.scale(escF, escF); c.translate(-x0, -y0); c.lineCap = c.lineJoin = 'round';
  const capa = (L, color, ancho, relleno) => { c.beginPath(); L.forEach((l) => trazar(c, l)); if (relleno) { c.fillStyle = color; c.fill(); } else { c.strokeStyle = color; c.lineWidth = ancho; c.stroke(); } };
  capa(P.parques, 'rgba(120,150,110,.16)', 0, true);
  capa(P.rios, 'rgba(92,120,190,.34)', 105); capa(P.agua, 'rgba(92,120,190,.3)', 0, true);
  capa(P.calles, 'rgba(190,165,225,.2)', 4.5); capa(P.principales, 'rgba(205,180,235,.34)', 10);
}
const escala = (w, h) => Math.max(h / 3150, w / 3300);
const valor = (L, t) => { const i = lim((t - P.t0) / P.paso, 0, L.length - 1), k = Math.floor(i); return mix(L[k], L[Math.min(k + 1, L.length - 1)], i - k); };
function enRuta(c, d) { // punto de la ruta a d metros de la salida
  const A = c.acum, R = c.ruta; let a = 0, b = A.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= d) a = m; else b = m; }
  const q = lim((d - A[a]) / (A[b] - A[a] || 1)), X = R[a * 2], Y = R[a * 2 + 1], ex = R[b * 2] - X, ey = R[b * 2 + 1] - Y, l = Math.hypot(ex, ey) || 1;
  return [X + ex * q, Y + ey * q, -ey / l, ex / l];
}
function halo() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,248,222,1)'); r.addColorStop(.16, 'rgba(255,218,140,.9)'); r.addColorStop(.42, 'rgba(240,170,80,.26)'); r.addColorStop(1, 'rgba(240,150,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; }

function pintarPlano(t, R, q) {
  const noche = suave(t, 1140, 1275), k = mix(1, 1.5, suave(t, 800, 1200)) * escala(R.w, R.h);
  const cx = mix(-60, 60, suave(t, 800, 1200)), cy = mix(-170, -380, suave(t, 800, 1200)), ox = R.x + R.w / 2, oy = R.y + R.h / 2;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = `rgb(${mix(66, 20, noche)},${mix(34, 8, noche)},${mix(98, 29, noche)})`; x.fillRect(0, 0, W, H);
  const m = () => { x.translate(ox, oy); x.scale(k, k); x.translate(-cx, -cy); };
  x.save(); m(); x.drawImage(fondo, P.caja[0], P.caja[1], fondo.width / escF, fondo.height / escF);
  x.lineCap = x.lineJoin = 'round';
  const vivas = P.cofradias.filter((c) => t >= c.sale && t < c.entra);
  vivas.forEach((c) => { x.beginPath(); trazar(x, c.ruta); x.strokeStyle = 'rgba(217,181,96,.2)'; x.lineWidth = 3 / k; x.stroke(); });
  x.restore();
  // cada cofradía, un hilo de cirios: dos filas entre la cruz de guía y el último paso
  const sx = (X) => ox + (X - cx) * k, sy = (Y) => oy + (Y - cy) * k, tam = W < 800 ? 8 : 10;
  x.globalCompositeOperation = 'lighter';
  vivas.forEach((c) => {
    const a = valor(c.cab, t), b = valor(c.cola, t), paso = Math.max(6, 3 / k), sep = Math.max(3.5, 2.4 / k);
    for (let d = Math.ceil(b / paso) * paso; d < a; d += paso) {
      const [X, Y, nx, ny] = enRuta(c, d), f = .72 + .28 * Math.sin(d * 12.9);
      const l = Math.round(d / paso) % 2 ? sep : -sep; x.globalAlpha = f; x.drawImage(brillo, sx(X + nx * l) - tam / 2, sy(Y + ny * l) - tam / 2, tam, tam);
    }
    x.globalAlpha = 1; const [X, Y] = enRuta(c, b), g = tam * 5.5; if (a > b + 30) x.drawImage(brillo, sx(X) - g / 2, sy(Y) - g / 2, g, g);
  });
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  const r = W < 800 ? 17 : 25, puestas = []; x.textAlign = 'center'; x.font = `600 ${W < 800 ? 13 : 15}px Heebo, sans-serif`; x.lineJoin = 'round';
  vivas.forEach((c) => {
    const [X, Y] = enRuta(c, valor(c.cab, t)); let px = sx(X), py = sy(Y);
    for (const o of puestas) { const e = Math.hypot(px - o[0], py - o[1]), min = r * 2.5; if (e < min) { const z = e || 1; px = o[0] + (e ? (px - o[0]) / z : 1) * min; py = o[1] + (e ? (py - o[1]) / z : 0) * min; } }
    puestas.push([px, py]);
    x.save(); x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = '#2b1140'; x.fill(); x.clip(); if (c.foto.complete && c.foto.naturalWidth) x.drawImage(c.foto, px - r, py - r, r * 2, r * 2); x.restore();
    x.beginPath(); x.arc(px, py, r, 0, 7); x.strokeStyle = '#f0d79c'; x.lineWidth = 2.5; x.stroke();
    x.strokeStyle = 'rgba(20,8,29,.85)'; x.lineWidth = 4; x.strokeText(c.n, px, py + r + 16); x.fillStyle = '#fff'; x.fillText(c.n, px, py + r + 16);
  });
  const h = Math.floor(t / 5) * 5, txt = `${Math.floor(h / 60) % 24}:${String(h % 60).padStart(2, '0')}`;
  if (txt !== ultimaHora) {
    ultimaHora = txt; $('#hora').textContent = txt; $('#cuantas').textContent = vivas.length === 1 ? '1 cofradía en la calle' : `${vivas.length} cofradías en la calle`;
    const s = P.cofradias.flatMap((c) => [[c.sale, 'Acaba de salir ' + c.n], [c.entra, 'Ha entrado ' + c.n]]).filter(([m0]) => m0 <= t && t - m0 < 35).sort((a, b) => b[0] - a[0])[0];
    $('#suceso').textContent = s ? s[1] : '';
  }
}

function cuadro() {
  pedido = 0;
  const y = lim(-escena.getBoundingClientRect().top, 0, escena.offsetHeight) / H, ancho = W >= 800;
  if (y > escena.offsetHeight / H - .02) return;
  const sube = suave(y, .02, .8), abre = quieto ? +(y > .9) : suave(y, .95, 1.7);
  // el móvil: asoma abajo, sube al centro y su pantalla se abre hasta ser la calle entera
  const h1 = Math.min(H * .84, 820), w1 = h1 * .45, asoma = portada.asoma || H * .8;
  const R = { w: mix(w1, W + 24, abre), h: mix(h1, H + 24, abre) }; R.x = (W - R.w) / 2; R.y = mix(mix(asoma, (H - h1) / 2 + 18, sube), -12, abre);
  const rad = mix(ancho ? 46 : 38, 0, abre);
  movil.style.cssText = `width:${R.w}px;height:${R.h}px;transform:translate(${R.x}px,${R.y}px);--r:${rad}px`;
  movil.style.opacity = 1 - suave(abre, .75, 1); captura.style.opacity = P ? 1 - suave(y, .8, 1.15) : 1;
  const fuera = suave(y, .05, .62); portada.style.opacity = 1 - fuera; portada.style.transform = `translateY(${-fuera * H * .22}px)`; portada.style.visibility = fuera >= 1 ? 'hidden' : '';
  cielo.style.opacity = 1 - abre;
  const texto = suave(y, 1.5, 1.8); reloj.style.opacity = texto;
  $('.reloj-lema').style.opacity = 1 - suave(y, 2.5, 2.9);
  if (P && y > .75) { lienzo.style.visibility = 'visible'; lienzo.style.clipPath = `inset(${Math.max(0, R.y)}px ${Math.max(0, R.x)}px ${Math.max(0, H - R.y - R.h)}px ${Math.max(0, R.x)}px round ${rad}px)`; pintarPlano(mix(P.t0, P.t1 - 45, lim((y - 1.6) / 3.45)), R); } else lienzo.style.visibility = 'hidden';
}
const pide = () => { if (!pedido) pedido = requestAnimationFrame(cuadro); };
function medir() {
  const f = $('.fija'), w = f.clientWidth, h = f.clientHeight; if (w === W && h === H) return pide();
  const antes = W; W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 2); lienzo.width = W * dpr; lienzo.height = H * dpr;
  const l = $('.lema'); portada.asoma = Math.max(l.offsetTop + l.offsetHeight + 28, H * .74);
  if (P && antes !== W) pintarFondo(); pide();
}
addEventListener('scroll', pide, { passive: true }); addEventListener('resize', medir); medir(); document.fonts?.ready.then(() => { W = 0; medir(); });
fetch('datos/plano.json').then((r) => r.json()).then((d) => {
  P = d; brillo = halo();
  P.cofradias.forEach((c) => { c.acum = [0]; for (let i = 2; i < c.ruta.length; i += 2) c.acum.push(c.acum.at(-1) + Math.hypot(c.ruta[i] - c.ruta[i - 2], c.ruta[i + 1] - c.ruta[i - 1])); c.foto = new Image(); c.foto.onload = pide; c.foto.src = `img/c-${c.s}.webp`; });
  pintarFondo(); pide();
  $('#creditos').append(...P.creditos.map((c) => el('li', {}, `${c.n}: `, el('a', { href: c.pagina || 'https://ochocapitales.com/', textContent: c.autor || 'Autor en la web' }), c.licencia ? `, ${c.licencia}` : '')), el('li', { textContent: 'Plano: © colaboradores de OpenStreetMap (ODbL).' }), el('li', {}, 'El resto de fotos y textos: ', el('a', { href: 'https://ochocapitales.com/acerca/', textContent: 'fuentes y créditos de Ocho Capitales' }), '.'));
  // erCuñao contesta con los datos de la app
  const p0 = P.cofradias[0], dd = dias('Domingo de Ramos');
  preguntar([['¿Cuánto falta para el Domingo de Ramos?', dd.n === 0 ? '¡Que es hoy, cuñao! ¿Qué haces mirando el móvil?' : `${dd.n === 1 ? 'Un día' : dd.n + ' días'}, cuñao. Es el ${dd.f}. Vete planchando la túnica.`],
    ['¿Quién sale primero ese día en Sevilla?', `En ${P.anio} abrió ${p0.n}, a las ${Math.floor(p0.sale / 60)}:${String(p0.sale % 60).padStart(2, '0')}. Coge sitio en el parque.`],
    ['¿Cuántas hermandades hay en Málaga?', 'Cincuenta: 41 de la Agrupación, Servitas y 8 de Vísperas. Y yo, hermano de todas.']]);
}).catch(() => { $('.cunao').remove(); });

// ── Tu hermandad: el mismo cálculo que la app (hora por confirmar mientras el horario sea de 2026) ──
const DE = { 'Viernes de Dolores': -9, 'Sábado de Pasión': -8, 'Vísperas': -9, 'Domingo de Ramos': -7, 'Lunes Santo': -6, 'Martes Santo': -5, 'Miércoles Santo': -4, 'Jueves Santo': -3, 'Jueves Santo y Madrugada': -3, 'Madrugá': -2, 'Viernes Santo': -2, 'Sábado Santo': -1, 'Domingo de Resurrección': 0 };
function pascua(a) { const b = a % 19, c = Math.floor(a / 100), d = a % 100, f = (19 * b + c - Math.floor(c / 4) - Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30, g = (32 + 2 * (c % 4) + 2 * Math.floor(d / 4) - f - (d % 4)) % 7, h = Math.floor((b + 11 * f + 22 * g) / 451), i = f + g - 7 * h + 114; return Date.UTC(a, Math.floor(i / 31) - 1, (i % 31) + 1); }
function dias(jornada) {
  if (!(jornada in DE)) return null;
  const h = new Date(), hoy = Date.UTC(h.getFullYear(), h.getMonth(), h.getDate());
  for (const a of [h.getFullYear(), h.getFullYear() + 1]) { const f = pascua(a) + DE[jornada] * 864e5; if (f >= hoy) return { n: Math.round((f - hoy) / 864e5), a, f: new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }) }; }
}
const CAP = { sevilla: 'Sevilla', malaga: 'Málaga', granada: 'Granada', cordoba: 'Córdoba', cadiz: 'Cádiz', huelva: 'Huelva', almeria: 'Almería', jaen: 'Jaén' };
const llano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cuenta = (n) => (n === 0 ? 'hoy' : n === 1 ? '1 día' : n + ' días');
const SUGERIDAS = [['El Gran Poder', 'sevilla'], ['Cautivo', 'malaga'], ['Los Gitanos', 'granada'], ['Las Angustias', 'cordoba'], ['El Abuelo', 'jaen']];
let todas = [], mia = null;
function ponMia(h) {
  mia = h; const r = dias('Domingo de Ramos'), d = dias(h[2]);
  $('#w-ramos').textContent = cuenta(r.n); $('#w-fecha').textContent = r.f; $('#w-nombre').textContent = h[0];
  $('#w-jornada').textContent = h[2] + (d ? (d.n ? `. ${d.n === 1 ? 'Falta' : 'Faltan'} ${cuenta(d.n)}` : '. Sale hoy') : '');
  $('#w-hora').textContent = !h[3] ? 'Hora por confirmar' : d && d.a === 2026 ? `Sale a las ${h[3]}` : `Hora por confirmar; en 2026 salió a las ${h[3]}`;
}
function buscar() {
  const q = llano($('#hermandad').value.trim()), L = q ? todas.filter((h) => llano(h[0] + ' ' + CAP[h[1]]).includes(q)).sort((a, b) => !llano(a[0]).startsWith(q) - !llano(b[0]).startsWith(q)) : SUGERIDAS.map(([n, c]) => todas.find((h) => h[0] === n && h[1] === c)).filter(Boolean);
  $('#encontradas').replaceChildren(...(L.length ? L.slice(0, 5).map((h) => { const b = el('button', { type: 'button', onclick: () => { ponMia(h); buscar(); } }, h[0], el('span', { textContent: CAP[h[1]] })); b.setAttribute('aria-pressed', h === mia); return el('li', {}, b); }) : [el('li', {}, el('p', { textContent: 'No la encuentro con ese nombre. Prueba con el popular o con su ciudad.' }))]));
}
fetch('datos/hermandades.json').then((r) => r.json()).then((d) => { todas = d; ponMia(d.find((h) => h[0] === 'El Gran Poder') || d[0]); buscar(); $('#hermandad').addEventListener('input', buscar); });

// ── Las cartas: abanico que se pasa con el dedo; la de delante se inclina y se da la vuelta ──
const CARTAS = [['esperanza', 'Esperanza Coronada de Málaga, en Roma, 2025'], ['macarena', 'Esperanza Macarena, 2024'], ['cachorro', 'El Cachorro camino de la Magna, 2024'], ['rocio', 'Rocío Coronada de Málaga, 1988'], ['pasion', 'Jesús de la Pasión de Málaga, 2026']];
let delante = 2, arrastre = null;
const abanico = $('#abanico'), cartas = CARTAS.map(([s, n], i) => {
  const b = el('button', { type: 'button', className: 'carta' }, el('img', { src: `img/carta-${s}.webp`, alt: '', loading: 'lazy', draggable: false }), el('img', { src: `img/reverso-${s}.webp`, alt: '', loading: 'lazy', draggable: false }));
  b.setAttribute('aria-label', n); b.addEventListener('click', () => { if (arrastre === 'hecho') return; if (i === delante) { b.vuelta = !b.vuelta; } else delante = i; colocar(); }); return b;
});
function colocar() { cartas.forEach((b, i) => { const d = i - delante; if (d) b.vuelta = false; b.classList.remove('sigue'); b.style.cssText = `--d:${d};--a:${Math.abs(d)};--v:${b.vuelta ? 1 : 0};z-index:${9 - Math.abs(d)}`; }); }
abanico.append(...cartas); colocar();
abanico.addEventListener('pointerdown', (e) => { arrastre = { x: e.clientX }; });
abanico.addEventListener('pointermove', (e) => {
  if (arrastre?.x !== undefined && e.buttons) { const d = e.clientX - arrastre.x; if (Math.abs(d) > 46) { delante = lim(delante - Math.sign(d), 0, cartas.length - 1); arrastre = 'hecho'; colocar(); } return; }
  if (quieto || e.pointerType !== 'mouse') return;
  const b = cartas[delante], r = abanico.getBoundingClientRect(), u = (e.clientX - r.left) / r.width - .5, v = (e.clientY - r.top) / r.height - .5; b.classList.add('sigue'); b.style.setProperty('--ry', u * 38 + 'deg'); b.style.setProperty('--rx', -v * 16 + 'deg');
});
addEventListener('pointerup', () => setTimeout(() => { arrastre = null; }, 0));
abanico.addEventListener('pointerleave', () => { const b = cartas[delante]; b.classList.remove('sigue'); b.style.setProperty('--ry', '0deg'); b.style.setProperty('--rx', '0deg'); });

function preguntar(L) { $('#preguntas').append(...L.map(([p, r]) => el('button', { type: 'button', textContent: p, onclick: () => { $('#respuesta').textContent = r; } }))); }
})();
