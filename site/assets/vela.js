// Ocho Capitales · «Enciende la vela» (portada fuera de temporada) y la escena de «Próxima Semana Santa». Ver site/vela.mjs.
//
// Portada: vela apagada y a oscuras → al tocarla prende la llama y la cera se ilumina por dentro → la cámara se aleja: la vela es una de la
// candelería de un palio, que va de noche por una calle de Granada (una sola foto) → la cámara sube por encima de los tejados y por detrás
// asoma la ciudad (assets/vela-vuelo.js), que se aleja hasta Andalucía entera desde la órbita → entran los textos. No hay cambio de imagen:
// lo único que se sustituye es el cielo de la foto, recortado por el borde de los tejados, por otro del mismo color. Los lienzos solo
// existen mientras hay movimiento; al acabar queda la vista final, en el mismo sitio exacto.
(function () {
  'use strict';
  var raiz = document.documentElement, sec = document.querySelector('[data-vela]');
  if (!sec || !raiz.classList.contains('oc-vela-js')) return;
  window.ocVelaVivo = true;
  var $ = function (s) { return sec.querySelector(s); };
  var esc = $('.oc-vela-escena'), foto = $('.oc-vela-foto img'), velo = $('.oc-vela-velo');
  var aire = $('.oc-vela-vuelo'), lienzo = $('.oc-vela-lienzo'), cera = $('.oc-vela-cera'), boton = $('.oc-vela-boton'), frase = $('.oc-vela-frase');
  var FR = (frase && frase.getAttribute('data-frases') || '').split('|').filter(Boolean);
  var portada = sec.getAttribute('data-vela') === 'portada', c = lienzo && lienzo.getContext && lienzo.getContext('2d');

  // Medidas, en píxeles de cada imagen. CERA: la vela grande. LLAMA: su base, y su alto respecto a lo ancha que es la vela.
  var CERA = { w: 470, h: 1260, x: 236, y: 82, ancho: 395 }, LLAMA = { w: 240, h: 560, x: 120, y: 500, alto: 430, k: .84 };
  // CIRIO: cada una de las otras velas. Con qué se pinta, y dónde está en la foto (centro, borde de arriba, ancho), de atrás adelante:
  // de cerca, la foto no da para verlas nítidas, así que se pintan encima, en su sitio exacto, hasta que la foto basta
  var CIRIO = { w: 286, h: 1780, x: 143.4, y: 49.8, ancho: 240 };
  var OTRAS = [[764, 1318, 30], [1097, 1323, 28], [815, 1400, 28], [1082, 1405, 30], [707, 1423, 30], [595, 1428, 32], [1191, 1433, 32], [1217, 1460, 28], [1116, 1483, 30], [685, 1498, 31], [536, 1510, 28], [1290, 1518, 28], [860, 1520, 30], [1197, 1525, 30],
    [1055, 1530, 26], [630, 1533, 32], [1116, 1543, 30], [722, 1550, 31], [816, 1558, 30], [593, 1608, 30], [1072, 1610, 30], [1156, 1610, 30], [1257, 1613, 30], [685, 1618, 33], [1114, 1658, 30], [1212, 1658, 32], [632, 1665, 30], [728, 1665, 32], [824, 1670, 31],
    [530, 1693, 32], [875, 1715, 30], [1264, 1730, 28], [582, 1733, 31], [1170, 1733, 28], [1072, 1735, 30]];
  // PALIO: la foto. vela: la que se enciende (centro, borde de arriba, ancho). arriba, corte: qué filas trae la copia con el cielo recortado
  var PALIO = { w: 1920, h: 2881, vela: [774, 1603, 35], centro: 948, arriba: -1000, corte: 640 };
  var vertical = matchMedia('(max-aspect-ratio: 3/4)').matches;
  // Tiempos en ms desde que se enciende. zoom y vuelo: curvas de [ms, valor, velocidad por segundo] que pasan por cada punto sin pararse
  // (Hermite). zoom: de la vela (0) a la calle entera (1). vuelo: logaritmo de lo lejos que está la cámara (0, en la órbita)
  var T = { prende: 900, luz: 1500, sale: 1500, zoom: [[1500, 0, 0], [4700, .74, .16], [7700, 1, 0]], sube: 6300, fuera: 9000, vuelo: [[6300, -9.35, .1], [9000, -8.1, 1.25], [14400, 0, 0]], texto: 13000 }, FIN = 14400;

  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, ss = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  function curva(Q, t) {
    var h = 0; if (t <= Q[0][0]) return Q[0][1]; while (h < Q.length - 2 && t >= Q[h + 1][0]) h++;
    var d = Q[h + 1][0] - Q[h][0], u = cl((t - Q[h][0]) / d), v = u * u, w = v * u; d /= 1000;
    return Q[h][1] * (2 * w - 3 * v + 1) + Q[h + 1][1] * (3 * v - 2 * w) + Q[h][2] * d * (w - 2 * v + u) + Q[h + 1][2] * d * (w - v);
  }

  // ---------- frases: cada 3,6 s se va una y entra la siguiente ----------
  var fi = -1, tic = 0, visible = false, acabada = !portada;
  function pasaFrase() {
    if (!frase || !FR.length) return;
    frase.style.opacity = 0;
    setTimeout(function () { fi = (fi + 1) % FR.length; frase.textContent = FR[fi]; frase.style.opacity = 1; }, fi < 0 ? 0 : 800);
  }
  // fuera de la vista o con la pestaña oculta, todo se para
  function ritmo() {
    var si = visible && !document.hidden;
    sec.classList.toggle('is-viva', si && acabada);
    if (si && acabada && !tic) { if (fi < 0) pasaFrase(); tic = setInterval(pasaFrase, 3600); }
    else if (!si && tic) { clearInterval(tic); tic = 0; }
    if (si && encendida && !acabada) arranca();
  }
  function vigila() {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; if (visible) pide(); ritmo(); }, { rootMargin: '80px 0px' }).observe(esc);
    else { visible = true; pide(); ritmo(); }
    document.addEventListener('visibilitychange', ritmo);
  }

  // ---------- imágenes: se piden al llegar la escena ----------
  var luz = null, llama = null, viva = null, cirio = null, palio = null, tejados = null, lejos = null, vuelo = null;
  var carga = function (d) { var i = new Image(); i.decoding = 'async'; i.src = d; return i; }, dato = function (d) { return cera.getAttribute('data-' + d); };
  function pide() {
    if (!portada || luz) return;
    luz = carga(dato('luz')); llama = carga(dato('llama')); cirio = carga(dato('cirio')); palio = carga(dato('palio')); tejados = carga(dato('tejados')); foto.loading = 'eager';
    var s = document.createElement('script'); s.src = dato('vuelo'); s.onerror = function () { vuelo = { falla: true }; }; s.onload = function () { if (encendida) despega(); }; document.head.appendChild(s);
    dato('suelo').split(' ').forEach(carga);
  }
  function despega() { if (!vuelo && window.ocVuelo) try { vuelo = window.ocVuelo(aire, dato('suelo').split(' '), dato('casas')); } catch (e) { vuelo = { falla: true }; } }
  var lista = function (i) { return i && i.complete && i.naturalWidth > 0; };
  function copia(de, w, h) { var q = document.createElement('canvas'); q.width = Math.round(w); q.height = Math.round(h); var x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(de, 0, 0, q.width, q.height); return q; }
  // lejos: la foto desenfocada, para cuando está tan ampliada que no da más. Devuelve si queda algo por hacer
  function prepara() {
    if (!lejos && lista(palio)) { lejos = palio; [960, 480, 240, 480, 960].forEach(function (a) { lejos = copia(lejos, a, a * PALIO.h / PALIO.w); }); return true; }
    return !!(vuelo && vuelo.prepara && vuelo.prepara());
  }

  // ---------- medidas ----------
  // V: la vela en la pantalla. E: el recorrido de la foto: aumento y esquina al empezar y con la calle entera a la vista. F: la vista final
  var W = 0, H = 0, dpr = 1, dprA = 1, V = null, E = null, F = null, fondo = '#080512', brio = 1, lentos = 0;
  function mide() {
    var r = esc.getBoundingClientRect(), f = foto.getBoundingClientRect(), v = cera.getBoundingClientRect(), kv = v.width / CERA.w;
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); dprA = Math.max(.6, Math.min(dpr, 2.5, Math.max(1, Math.sqrt(2.4e6 / (W * H)))) * brio); // a la resolución de la pantalla
    if (v.width) V = { x: v.left - r.left + CERA.x * kv, y: v.top - r.top + CERA.y * kv, ancho: CERA.ancho * kv };
    F = { x: f.left - r.left, y: f.top - r.top, w: f.width, h: f.height };
    var e = Math.max(W / PALIO.w, H / PALIO.h) * 1.002; // la calle entera, o todo lo que cabe: siempre con el palio de arriba abajo
    E = { e0: V.ancho / PALIO.vela[2], e1: e, x1: Math.min(0, Math.max(W - PALIO.w * e, W / 2 - PALIO.centro * e)), y1: Math.min(0, Math.max(H - PALIO.h * e, H * .5 - 1190 * e)), e2: Math.max(W / PALIO.w * 1.002, e * .72) };
    fondo = getComputedStyle(esc).backgroundColor;
    [[lienzo, dpr], [aire, dprA]].forEach(function (z) { var w = Math.round(W * z[1]), h = Math.round(H * z[1]); if (z[0].width !== w || z[0].height !== h) { z[0].width = w; z[0].height = h; } });
  }

  // ---------- pintar ----------
  // la llama, por franjas: la base quieta y la punta que cabecea; los senos no son múltiplos y no se nota que se repita
  function otraLlama(x, y, ancho, i) { // la misma llama, más o menos alta y de un lado o del otro
    var k = ancho * LLAMA.k / LLAMA.alto * (1 + .3 * Math.sin(i * 2.4)), s = i % 2 ? 1 : -1; c.save(); c.translate(x, y); c.scale(s, 1); c.drawImage(viva, -LLAMA.x * k, -LLAMA.y * k, LLAMA.w * k, LLAMA.h * k); c.restore();
  }
  function pintaCirio(x, y, ancho) { var q = ancho / CIRIO.ancho; c.drawImage(cirio, x - CIRIO.x * q, y - CIRIO.y * q, CIRIO.w * q, CIRIO.h * q); }
  function pintaLlama(x, y, ancho, t, vida, a) {
    if (vida <= 0 || a <= 0 || !lista(llama)) return;
    var n = Math.sin(t * .0061) * .5 + Math.sin(t * .0137 + 1.3) * .3 + Math.sin(t * .0291 + .4) * .2, m = Math.sin(t * .0089 + 2) * .6 + Math.sin(t * .0213) * .4;
    var k = ancho * LLAMA.k / LLAMA.alto, ky = k * vida * (1 + .05 * m), kx = k * (.55 + .45 * vida) * (1 - .035 * m);
    if (!viva) { viva = document.createElement('canvas'); viva.width = LLAMA.w; viva.height = LLAMA.h; }
    var v = viva.getContext('2d'); v.clearRect(0, 0, LLAMA.w, LLAMA.h);
    for (var sy = 0; sy < LLAMA.h; sy += 4) { // franjas de píxeles enteros, sin solaparse: no dejan rayas
      var u = cl((LLAMA.y - sy) / LLAMA.alto);
      v.drawImage(llama, 0, sy, LLAMA.w, 4, n * 15 * u * u + Math.sin(t * .011 - u * 4.2) * 5 * u, sy, LLAMA.w, 4);
    }
    c.globalAlpha = a; c.drawImage(viva, x - LLAMA.x * kx, y - LLAMA.y * ky, LLAMA.w * kx, LLAMA.h * ky);
  }
  function resplandor(x, y, r, a) {
    if (a <= 0) return; var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,178,92,' + .42 * a + ')'); g.addColorStop(.18, 'rgba(236,140,62,' + .20 * a + ')'); g.addColorStop(.5, 'rgba(190,96,48,' + .06 * a + ')'); g.addColorStop(1, 'rgba(160,80,50,0)');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function pinta(im, x, y, e, y0, y1, a, q0) { // las filas y0..y1 de la foto; q0: la fila en que empieza la imagen
    if (a <= .003) return; var q = (im.naturalWidth || im.width) / PALIO.w; q0 = q0 || 0;
    var a0 = Math.max(0, -x / e), b0 = Math.max(y0, -y / e), a1 = Math.min(PALIO.w, (W - x) / e), b1 = Math.min(y1, (H - y) / e); if (a1 <= a0 || b1 <= b0) return;
    c.globalAlpha = a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(im, a0 * q, (b0 - q0) * q, (a1 - a0) * q, (b1 - b0) * q, x + a0 * e, y + b0 * e, (a1 - a0) * e, (b1 - b0) * e);
  }
  var rotulo = $('.oc-vela-sitio'), rN = '', vacio = false;
  function dibuja(tv) {
    var P = PALIO.vela, z = curva(T.zoom, tv), e = E.e0 * Math.pow(E.e1 / E.e0, z), w = Math.pow(Math.max(0, (e / E.e1 - 1) / (E.e0 / E.e1 - 1)), .5);
    // la vela va de su sitio en la pantalla al que le toca en la foto
    var vx = E.x1 + P[0] * E.e1, vy = E.y1 + P[1] * E.e1, x = vx + (V.x - vx) * w, y = vy + (V.y - vy) * w, ancho = P[2] * e, sube = cl((tv - T.sube) / (T.fuera - T.sube)), arriba = tv > T.sube - 260;
    if (arriba) { if (!vacio) sec.classList.add('is-vuelo'); // la cámara sube: la calle se queda abajo, cada vez más deprisa, y sigue alejándose
      var s = Math.pow(sube, 2.1), e2 = e * Math.pow(E.e2 / E.e1, ss(0, 1, sube)), cy = H * .62, cx = W / 2 + (E.x1 + PALIO.w * E.e1 / 2 - W / 2) * (1 - ss(0, 1, sube)), x0 = x - P[0] * e, y0 = y - P[1] * e;
      x0 = Math.min(0, Math.max(W - PALIO.w * e2, cx - (cx - x0) / e * e2)); y0 = cy - (cy - y0) / e * e2; e = e2; y0 += (H - PALIO.arriba * e - y0) * s; x = x0 + P[0] * e; y = y0 + P[1] * e; ancho = P[2] * e;
      vuelo.pinta(vertical ? 'm' : 'pc', Math.exp(curva(T.vuelo, tv)), (vertical ? .05 : .27) * (1 - ss(T.sube + 900, T.fuera + 2400, tv)), F, dprA);
    }
    velo.style.opacity = ss(T.texto - 900, FIN - 200, tv).toFixed(3);
    var nom = tv > 5000 && tv < 7300 ? 'Granada' : ''; if (nom !== rN) { if (nom) rotulo.textContent = nom; rotulo.style.opacity = nom ? 1 : 0; rN = nom; }
    if (sube >= 1) { if (!vacio) { vacio = true; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lienzo.width, lienzo.height); } return; }
    var X = x - P[0] * e, Y = y - P[1] * e;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    if (arriba) { // el cielo de la foto se va y queda el del vuelo, que es del mismo color; lo demás no se toca
      c.clearRect(0, 0, W, H); pinta(palio, X, Y, e, 0, PALIO.corte + 1, 1 - ss(T.sube - 240, T.sube + 260, tv)); pinta(tejados, X, Y, e, PALIO.arriba, PALIO.corte, 1, PALIO.arriba); pinta(palio, X, Y, e, PALIO.corte - .5, PALIO.h, 1); return;
    }
    c.fillStyle = fondo; c.fillRect(0, 0, W, H);
    var u = z, nitido = ss(3.4, 1.3, e), aB = ss(.004, .17, u), cerca = ss(Math.max(.72, E.e1 * 1.3), Math.max(1.5, E.e1 * 2.1), e), llamas = ss(Math.max(.42, E.e1 * 1.12), Math.max(.8, E.e1 * 1.5), e);
    if (aB > 0 && lista(palio)) {
      if (nitido < 1 && lejos) pinta(lejos, X, Y, e, 0, PALIO.h, 1); pinta(palio, X, Y, e, 0, PALIO.h, lejos ? nitido : 1);
      // de cerca mandan las velas y lo de atrás queda en penumbra; al alejarse, la noche se va abriendo
      c.globalAlpha = .62 * ss(Math.log(Math.max(.5, E.e1 * 1.12)), Math.log(E.e0 * .8), Math.log(e)); c.fillStyle = '#0c0709'; c.fillRect(0, 0, W, H);
    }
    var vida = tv < 0 ? 0 : cl(tv / T.prende), brota = vida < 1 ? 1 - Math.pow(1 - vida, 3) * Math.cos(vida * 7) : 1, L = tv < 0 ? 0 : ss(100, T.luz, tv) * (1 + .03 * Math.sin(tv * .0137) + .02 * Math.sin(tv * .031)), va = ss(22, 40, ancho), q = ancho / CERA.ancho, r = [x - CERA.x * q, y - CERA.y * q, CERA.w * q, CERA.h * q];
    if (llamas <= 0) return; // ya basta la foto
    pintaLlama(-1e4, 0, ancho, tv, brota, .01); // deja lista la llama de este instante
    var otra = ss(.01, .09, u);
    if (u > 0 && llamas > .003 && lista(cirio) && viva) OTRAS.forEach(function (o, n) {
      var ox = X + o[0] * e, oy = Y + o[1] * e, oa = o[2] * e; if (ox < -oa * 2 || ox > W + oa * 2 || oy > H + oa * 2) return;
      c.globalAlpha = cerca; if (cerca > .003) pintaCirio(ox, oy - oa * .05, oa); c.globalAlpha = llamas; otraLlama(ox, oy, oa, n);
    });
    if (aB < 1) { c.globalAlpha = 1 - aB; c.fillStyle = fondo; c.fillRect(0, 0, W, H); } // al principio solo se ve la suya; las demás salen de la oscuridad
    resplandor(x, y - ancho * .3, ancho * 3.4, cl(L) * va);
    if (va > 0 && otra < 1) {
      if (lista(cera)) { c.globalAlpha = va; c.drawImage(cera, r[0], r[1], r[2], r[3]); }
      if (lista(luz) && L > 0) { c.globalAlpha = va * cl(L); c.drawImage(luz, r[0], r[1], r[2], r[3]); }
    }
    if (otra * cerca > .003 && lista(cirio)) { c.globalAlpha = otra * cerca; pintaCirio(x, y, ancho); }
    if (llamas > .003) pintaLlama(x + ancho * .012, y + ancho * .03, ancho, tv, brota, llamas);
  }

  // ---------- encendido ----------
  var encendida = !portada, reloj = 0, ultimo = 0, raf = 0;
  function bucle(ahora) {
    raf = 0; if (acabada) return; if (!visible || document.hidden) { ultimo = 0; return; }
    var dt = ultimo ? ahora - ultimo : 16; reloj += Math.min(dt, 64); ultimo = ahora;
    // un móvil modesto que no llega a 25 imágenes por segundo en el vuelo: antes menos nítido que a tirones
    if (reloj > T.sube) { lentos = dt > 40 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 7 && brio > .3) { lentos = 0; brio *= .7; mide(); } }
    // con red lenta, la vela espera encendida a que llegue todo; si algo falla, se va directo al final
    if (reloj > T.sale && reloj < T.sale + 200) { if (![palio, tejados, cirio, llama].every(function (i) { return i.complete; }) || !vuelo || !(vuelo.listo || vuelo.falla)) reloj = T.sale; else if (![palio, tejados, cirio, llama].every(lista)) { termina(); return; } }
    if (vuelo && vuelo.falla && reloj > T.sube - 300) { termina(); return; } // sin WebGL: de la calle, a la vista final
    if (reloj >= T.texto) textos();
    if (reloj >= FIN) { termina(); return; }
    // mientras prende la vela se prepara todo, de poco en poco, para no dar tirones después
    prepara(); dibuja(reloj); raf = requestAnimationFrame(bucle);
  }
  function arranca() { if (!raf) { ultimo = 0; raf = requestAnimationFrame(bucle); } }
  function textos() {
    if (sec.classList.contains('is-texto')) return;
    sec.classList.add('is-texto');
    // quien la encendió con el teclado sigue en el título, que ya se ve
    if (document.activeElement === boton) $('#vela-t').focus({ preventScroll: true });
    boton.hidden = true;
  }
  function termina() {
    acabada = true; textos(); velo.style.opacity = ''; sec.classList.add('is-final');
    setTimeout(function () { if (vuelo && vuelo.suelta) vuelo.suelta(); [lienzo, aire].forEach(function (l) { if (l) { l.width = l.height = 1; l.style.display = 'none'; } }); palio = tejados = lejos = vuelo = null; }, 900); // ya retirados, se suelta su memoria
    if (rotulo) rotulo.style.opacity = 0;
    ritmo();
  }
  function enciende(ev) {
    if (encendida) return; encendida = true; pide(); despega();
    try { mide(); dibuja(0); } catch (e) { termina(); return; }
    sec.classList.add('is-encendida');
    // con el dedo o el ratón el botón se va; con el teclado (detail 0) guarda el foco hasta que aparecen los textos. Con VoiceOver
    // el foco puede estar en el botón o suelto en un antecesor: pasa ya al título para que el lector no se quede sin sitio
    if (!ev || ev.detail !== 0) {
      var ae = document.activeElement;
      if (ae === boton || (ev && boton.contains(ev.target) && (!ae || ae.contains(sec)))) $('#vela-t').focus({ preventScroll: true });
      setTimeout(function () { boton.hidden = true; }, 550);
    }
    arranca();
  }

  if (portada) {
    if (!c) { raiz.classList.remove('oc-vela-js'); return; }
    // de vuelta de «Próxima» con la portada recargada: la vela ya estaba encendida
    var nv = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0], ya = false;
    try { ya = nv && nv.type === 'back_forward' && sessionStorage.getItem('oc-vela') === '1'; } catch (e) {}
    if (ya) { encendida = true; sec.classList.add('is-encendida', 'is-ya'); termina(); requestAnimationFrame(function () { requestAnimationFrame(function () { sec.classList.remove('is-ya'); }); }); }
    addEventListener('pagehide', function () { try { sessionStorage.setItem('oc-vela', encendida ? '1' : '0'); } catch (e) {} });
    boton.addEventListener('click', enciende);
    // un toque en cualquier punto de la escena también la enciende (menos en un enlace)
    esc.addEventListener('click', function (ev) { if (!encendida && !boton.contains(ev.target) && !ev.target.closest('a')) enciende(ev); else if (!acabada && reloj > 1200) termina(); }); // otro toque, y se salta al final
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (encendida && !acabada) mide(); }).observe(esc);
  }
  vigila();
})();
