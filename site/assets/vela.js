// Ocho Capitales · «Enciende la vela» (portada fuera de temporada) y la escena de «Próxima Semana Santa». Ver site/vela.mjs.
//
// Portada: vela apagada y a oscuras → al tocarla prende la llama y la cera se ilumina por dentro → la cámara se aleja de una vez:
// la vela es una de la candelería de un paso, el paso va por una avenida llena y la ciudad es una luz de Andalucía desde la órbita →
// entran los textos. El lienzo solo existe mientras hay movimiento; al acabar queda la vista final, en el mismo sitio exacto.
// Cada imagen está metida dentro de un punto de la siguiente, así que todas comparten cámara: solo cambia el aumento.
(function () {
  'use strict';
  var raiz = document.documentElement, sec = document.querySelector('[data-vela]');
  if (!sec || !raiz.classList.contains('oc-vela-js')) return;
  window.ocVelaVivo = true;
  var $ = function (s) { return sec.querySelector(s); };
  var esc = $('.oc-vela-escena'), foto = $('.oc-vela-foto img'), velo = $('.oc-vela-velo');
  var lienzo = $('.oc-vela-lienzo'), cera = $('.oc-vela-cera'), boton = $('.oc-vela-boton'), frase = $('.oc-vela-frase');
  var FR = (frase && frase.getAttribute('data-frases') || '').split('|').filter(Boolean);
  var portada = sec.getAttribute('data-vela') === 'portada', c = lienzo && lienzo.getContext && lienzo.getContext('2d');

  // Medidas, en píxeles de cada imagen. CERA: la vela grande. LLAMA: su base, y su alto respecto a lo ancha que es la vela.
  var CERA = { w: 470, h: 1260, x: 236, y: 82, ancho: 395 }, LLAMA = { w: 240, h: 560, x: 120, y: 500, alto: 430, k: .84 };
  // CIRIO: cada una de las otras velas. Con qué se pinta, y dónde está en la foto de Almería (centro, borde de arriba, ancho), de atrás adelante:
  // de cerca, la foto no da para verlas nítidas, así que se pintan encima, en su sitio exacto, hasta que la foto basta
  var CIRIO = { w: 286, h: 1780, x: 143.4, y: 49.8, ancho: 240 };
  var OTRAS = [[352, 95, 68], [540, 10, 70], [1040, 60, 68], [262, 20, 62], [72, 90, 66], [1205, 0, 60], [1510, 0, 60], [1575, 35, 65], [620, 105, 78], [1555, 140, 60], [262, 175, 70], [545, 190, 70], [1005, 170, 62], [15, 185, 60], [1275, 215, 68], [460, 225, 62],
    [995, 230, 64], [225, 240, 65], [915, 312, 62], [1145, 308, 60], [447, 315, 62], [225, 335, 60], [12, 325, 50], [1000, 410, 75], [235, 425, 52], [455, 430, 62], [30, 455, 60]].map(function (v) { return [350 + v[0] / 5, 1040 + v[1] / 5, v[2] / 5]; });
  // PLANOS. en: el punto donde va metido lo anterior, y lo ancho que es ahí. sale: lo que de este plano se mete en el siguiente.
  // foco: qué punto se encuadra y en qué sitio de la pantalla (de 0 a 1). luz: se pasa de uno a otro por la luz (ver «entreLuces»);
  // los tres números: cuándo empieza a encenderse este, y cuándo empieza y acaba de apagarse
  // el anterior. núcleo: lo ancho que es lo que queda encendido. Los de la ciudad son recortes exactos de la vista final, cada vez más abiertos (VISTAS)
  var PLANOS = [
    { n: 'Almería', w: 1024, h: 1544, en: [510.5, 1119, 11.3], sale: [485, 1210, 640], foco: [485, 1200, .5, .62] },
    { n: 'Sevilla', w: 1920, h: 1440, en: [1384, 930, 66], luz: [.36, .52, .76], nucleo: 400, sale: [1384, 900, 1000], foco: [1300, 760, .5, .5] }
  ], VISTAS = [36, 19, 10, 5.3, 2.8]; // aumento de cada una sobre la vista final (tools/generar-orbita.py)
  VISTAS.forEach(function (z, i) { PLANOS.push({ en: [.5, .5, i ? z / VISTAS[i - 1] : 0], luz: i ? 0 : [.4, .24, .46], nucleo: 460, sale: [.5, .5, 1], foco: [.5, .5, .5, .5] }); });
  PLANOS.push({ en: null });
  var N = PLANOS.length - 1;
  var vertical = matchMedia('(max-aspect-ratio: 3/4)').matches, SEVILLA = vertical ? [.30372, .74956] : [.56412, .78731]; // en la vista final, en tanto por uno
  // Tiempos en ms desde que se enciende. hitos: cuándo llega a [plano, ms, a qué velocidad pasa por él]
  var T = { prende: 900, luz: 1500, sale: 1500, hitos: [[0, 1500, 0], [1, 4500, .14], [2, 7600, .12], [3, 10000, .5], [N, 14000, 0]], texto: 12700 }, FIN = 14000;

  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, ss = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  // el aumento (en logaritmo) es una sola curva de principio a fin, que pasa por los hitos sin pararse (Hermite): devuelve [plano, de 0 a 1]
  var LS = null;
  function viaje(tv) {
    if (tv <= T.sale) return [0, 0];
    if (!LS) { LS = [0]; for (var n = 0; n <= N; n++) LS.push(LS[n] + Math.log(par(n)[4])); }
    var Q = T.hitos, h = 0, cual = function (q) { return q[0] === N ? N + 1 : q[0]; }; while (h < Q.length - 2 && tv >= Q[h + 1][1]) h++;
    var d = Q[h + 1][1] - Q[h][1], u = cl((tv - Q[h][1]) / d), a = LS[cual(Q[h])], b = LS[cual(Q[h + 1])];
    var L = a * (2 * u * u * u - 3 * u * u + 1) + b * (3 * u * u - 2 * u * u * u) + Q[h][2] * d / 1000 * (u * u * u - 2 * u * u + u) + Q[h + 1][2] * d / 1000 * (u * u * u - u * u), i = 0;
    while (i < N && L >= LS[i + 1]) i++; return [i, cl((L - LS[i]) / (LS[i + 1] - LS[i]))];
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
  var luz = null, llama = null, viva = null, cirio = null;
  var carga = function (d) { var i = new Image(); i.decoding = 'async'; i.src = d; return i; }, dato = function (d) { return cera.getAttribute('data-' + d); };
  function pide() {
    if (!portada || luz) return;
    luz = carga(dato('luz')); llama = carga(dato('llama')); cirio = carga(dato('cirio')); PLANOS[0].im = carga(dato('paso'));
    PLANOS[1].im = carga(dato(Math.min(innerWidth, innerHeight) < 760 ? 'calle-m' : 'calle'));
    dato(vertical ? 'ciudad-m' : 'ciudad').split(' ').forEach(function (d, i) { PLANOS[2 + i].im = carga(d); }); PLANOS[N].im = foto; foto.loading = 'eager';
  }
  var lista = function (i) { return i && i.complete && i.naturalWidth > 0; };
  function copia(de, w, h) { var q = document.createElement('canvas'); q.width = w; q.height = Math.round(h); var x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(de, 0, 0, q.width, q.height); return q; }
  // de las vistas de la ciudad, una copia con los bordes perdidos (para cuando ya son más pequeñas que la pantalla); de la primera foto, otra desenfocada
  function prepara(p, i) {
    if (p.lista || i >= N || !lista(p.im)) return false;
    p.lista = true;
    var r = p.im.naturalHeight / p.im.naturalWidth, q = p.im;
    if (!i) { [512, 256, 96, 192, 384, 768].forEach(function (w) { q = copia(q, w, w * r); }); p.lejos = q; }
    if (i < 2) return true;
    var s = copia(p.im, p.im.naturalWidth, p.im.naturalHeight), x = s.getContext('2d'), m = .16; x.globalCompositeOperation = 'destination-in';
    [[s.width, 0], [0, s.height]].forEach(function (l) { // los cuatro lados, que ninguno se vea recto
      var b = x.createLinearGradient(0, 0, l[0], l[1]); [[0, 0], [m * .35, .22], [m * .7, .8], [m, 1], [1 - m, 1], [1 - m * .7, .8], [1 - m * .35, .22], [1, 0]].forEach(function (z) { b.addColorStop(z[0], 'rgba(0,0,0,' + z[1] + ')'); });
      x.fillStyle = b; x.fillRect(0, 0, s.width, s.height);
    });
    p.suelta = s; return true;
  }

  // ---------- medidas ----------
  // e: px de pantalla por px de imagen con el plano encuadrado; x, y: dónde cae su esquina
  var W = 0, H = 0, dpr = 1, V = null, fondo = '#080512';
  function encuadra(p) {
    var e = p.e = Math.max(W / p.w, H / p.h), f = p.foco;
    p.x = Math.min(0, Math.max(W - p.w * e, W * f[2] - f[0] * e)); p.y = Math.min(0, Math.max(H - p.h * e, H * f[3] - f[1] * e));
  }
  function mide() {
    var r = esc.getBoundingClientRect(), f = foto.getBoundingClientRect(), v = cera.getBoundingClientRect(), kv = v.width / CERA.w;
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); // a la resolución de la pantalla
    if (v.width) V = { x: v.left - r.left + CERA.x * kv, y: v.top - r.top + CERA.y * kv, ancho: CERA.ancho * kv };
    var o = PLANOS[N]; o.w = 1000; o.h = 1000 * f.height / f.width; o.e = f.width / 1000; o.x = f.left - r.left; o.y = f.top - r.top; o.en = [SEVILLA[0] * 1000, SEVILLA[1] * o.h, 1000 / VISTAS[VISTAS.length - 1]]; LS = null;
    for (var i = 0; i < N; i++) {
      var p = PLANOS[i];
      if (i > 1 && !p.w && lista(p.im)) { p.w = p.im.naturalWidth; p.h = p.im.naturalHeight; [p.en, p.sale, p.foco].forEach(function (z) { z[0] *= p.w; z[1] *= p.h; }); p.en[2] *= p.w; p.sale[2] = p.w; }
      if (p.w) encuadra(p);
      if (i === 2 && p.w) p.en[2] = PLANOS[1].sale[2] * PLANOS[1].e / p.e / 4.5; // de la avenida a la ciudad no hay escala que respetar
    }
    fondo = getComputedStyle(esc).backgroundColor;
    var w = Math.round(W * dpr), h = Math.round(H * dpr); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
  }


  // ---------- pintar ----------
  // lo de dentro (la vela, o el plano anterior) y lo de fuera comparten un punto de la pantalla y su tamaño ahí: [x, y, ancho de lo de dentro; ancho de fuera; aumento]
  function par(i) { var A = i ? PLANOS[i - 1] : null, B = PLANOS[i], a = A ? A.sale[2] * A.e : V.ancho, b = B.en[2] * B.e; return [A ? A.x + A.sale[0] * A.e : V.x, A ? A.y + A.sale[1] * A.e : V.y, a, b, a / b]; }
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
  // De un plano a otro por la luz, sin que se vean dos fotos a la vez: la noche se cierra sobre lo que alumbra (sale), de lejos solo queda
  // esa luz, y desde ella se enciende lo siguiente (entra). Multiplicar la imagen por sí misma apaga las sombras y respeta las luces.
  var aparte = null;
  function cerco(g, x, y, r0, r1, op, rgb, a0, a1) { // degradado redondo sin canto: de a0 en el centro a a1 fuera
    var z = g.createRadialGradient(x, y, r0, x, y, r1); for (var k = 0; k < 9; k++) z.addColorStop(k / 8, 'rgba(' + rgb + ',' + (a0 + (a1 - a0) * ss(0, 1, k / 8)).toFixed(3) + ')');
    g.globalAlpha = 1; g.globalCompositeOperation = op; g.fillStyle = z; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }
  function entra(B, eB, X, Y, x, y, u) {
    var a = ss(B.luz[0], 1, u), R = Math.hypot(W, H); if (a <= 0) return;
    pintaPlano(B, B.im, eB, X, Y, 1);
    if (B.n) { var m = 1 - ss(.55, .98, u); c.globalCompositeOperation = 'multiply'; pintaPlano(B, B.im, eB, X, Y, m); pintaPlano(B, B.im, eB, X, Y, m * m); c.globalCompositeOperation = 'source-over'; }
    if (a < 1) cerco(c, x, y, 0, R * 1.9 * Math.pow(a, 1.25) + 1, 'source-over', fondo.match(/\d+/g).slice(0, 3).join(','), ss(.16, 0, a), ss(1, .72, a));
  }
  // Mientras aún no hay nada debajo se pinta directo, y la noche se echa encima. Después va en un lienzo aparte, del tamaño de lo poco
  // que queda encendido, para sumar su luz a la que entra: a pantalla completa costaría demasiado en un móvil modesto.
  function sale(A, eA, XA, YA, x, y, u, B) {
    var a = 1 - ss(B.luz[1], B.luz[2], u); if (a <= 0) return;
    var m = c, g = c, f = ss(.02, B.luz[1] * .4 + .22, u), r = Math.exp(Math.log(Math.hypot(W, H) * 2.4) * (1 - f) + Math.log(B.nucleo * eA) * f), solo = u < B.luz[0];
    var rgb = fondo.match(/\d+/g).slice(0, 3).join(','), op = solo ? 'source-over' : 'destination-in', bx = Math.floor(x - r), by = Math.floor(y - r), lado = Math.ceil(r * 2) + 2, px = Math.ceil(lado * dpr);
    if (!solo) {
      if (!aparte) aparte = document.createElement('canvas'); if (aparte.width < px) aparte.width = aparte.height = px;
      g = aparte.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, aparte.width, aparte.height); g.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr); c = g;
    }
    pintaPlano(A, A.im, eA, XA, YA, 1); g.globalCompositeOperation = 'multiply'; pintaPlano(A, A.im, eA, XA, YA, f); pintaPlano(A, A.im, eA, XA, YA, f * f * .8); c = m;
    if (solo) cerco(g, x, y, r * .1, r, op, rgb, 0, 1); else cerco(g, x, y, r * .1, r, op, '0,0,0', 1, 0);
    // si la foto ya no llega al borde de la pantalla, su canto se pierde en la noche: el fundido crece con el hueco
    var an = A.w * eA, al = A.h * eA; g.globalCompositeOperation = op;
    [[XA, 0, 1, 0], [W - XA - an, W, -1, 0], [YA, 0, 0, 1], [H - YA - al, H, 0, -1]].forEach(function (l) {
      if (l[0] <= -30) return;
      var q = Math.min((l[0] + 30) * 2.6, (l[2] ? an : al) * .45) * ss(0, .16, u) + 1, k = l[2] + l[3], o = l[1] + k * l[0], z = l[2] ? g.createLinearGradient(o, 0, o + k * q, 0) : g.createLinearGradient(0, o, 0, o + k * q);
      [[0, 0], [.25, .1], [.5, .42], [.75, .82], [1, 1]].forEach(function (t) { z.addColorStop(t[0], solo ? 'rgba(' + rgb + ',' + (1 - t[1]) + ')' : 'rgba(0,0,0,' + t[1] + ')'); });
      g.fillStyle = z; g.fillRect(0, 0, W, H);
    });
    g.globalCompositeOperation = 'source-over'; if (solo) { c.globalAlpha = 1 - a; c.fillStyle = fondo; c.fillRect(0, 0, W, H); return; }
    c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.drawImage(aparte, 0, 0, px, px, bx, by, px / dpr, px / dpr); c.globalCompositeOperation = 'source-over';
  }
  function pintaPlano(p, im, e, x, y, a) { // solo el trozo que se ve; x, y: su esquina
    if (a <= .003) return;
    var x0 = Math.max(0, -x / e), y0 = Math.max(0, -y / e), x1 = Math.min(p.w, (W - x) / e), y1 = Math.min(p.h, (H - y) / e), q = (im.naturalWidth || im.width) / p.w;
    if (x1 <= x0 || y1 <= y0) return;
    c.globalAlpha = a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(im, x0 * q, y0 * q, (x1 - x0) * q, (y1 - y0) * q, x + x0 * e, y + y0 * e, (x1 - x0) * e, (y1 - y0) * e);
  }
  var rotulo = $('.oc-vela-sitio'), rN = '';
  function dibuja(tv) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = fondo; c.fillRect(0, 0, W, H);
    var j = viaje(tv), i = j[0], u = j[1], B = PLANOS[i], A = i ? PLANOS[i - 1] : null;
    var m = par(i), ax = m[0], ay = m[1], ancho0 = m[2], ancho1 = m[3], bx = B.x + B.en[0] * B.e, by = B.y + B.en[1] * B.e, K = m[4], k = Math.pow(K, 1 - u), w = Math.pow(Math.max(0, (k - 1) / (K - 1)), i < N ? .5 : 1); // en la vista final, recta: así nunca asoma su borde
    var x = bx + (ax - bx) * w, y = by + (ay - by) * w, eB = B.e * k, ancho = ancho1 * k, d = ancho / ancho0; // d: lo de dentro, de 1 a casi nada
    var X = x - B.en[0] * eB, Y = y - B.en[1] * eB, aB = i ? 1 : ss(.02, .3, u), cerca = 0;
    if (B.luz) {
      if (u > 0) entra(B, eB, X, Y, x, y, u);
      if (u > 0) { sale(A, A.e * d, x - A.sale[0] * A.e * d, y - A.sale[1] * A.e * d, x, y, u, B); resplandor(x, y, Math.max(W, H) * .42, ss(.12, .5, u) * ss(.95, .55, u) * .9); }
      else pintaPlano(A, A.im, A.e, A.x, A.y, 1);
    } else {
      if (u > 0 && lista(B.im)) {
        if (B.lejos) { var n = ss(4.4, 2.7, eB); pintaPlano(B, B.lejos, eB, X, Y, aB); pintaPlano(B, B.im, eB, X, Y, aB * n); cerca = ss(.02, .14, u) * ss(1.7, 2.7, eB); }
        else pintaPlano(B, B.im, eB, X, Y, 1);
      }
      // las vistas de la ciudad son la misma imagen a distinto aumento: se funden todo el rato y no se nota el paso
      if (A && lista(A.im)) { var eA = A.e * d, XA = x - A.sale[0] * eA, YA = y - A.sale[1] * eA, en = ss(.92, 1, d); if (en < 1 && A.suelta) pintaPlano(A, A.suelta, eA, XA, YA, ss(.54, .96, d)); pintaPlano(A, A.im, eA, XA, YA, A.suelta ? en : 1); }
    }
    var vida = tv < 0 ? 0 : cl(tv / T.prende), brota = vida < 1 ? 1 - Math.pow(1 - vida, 3) * Math.cos(vida * 7) : 1;
    if (!i) {
      var L = tv < 0 ? 0 : ss(100, T.luz, tv) * (1 + .03 * Math.sin(tv * .0137) + .02 * Math.sin(tv * .031)), va = ss(22, 40, ancho), q = ancho / CERA.ancho, r = [x - CERA.x * q, y - CERA.y * q, CERA.w * q, CERA.h * q];
      resplandor(x, y - ancho * .3, ancho * 3.4, cl(L) * va);
      pintaLlama(-1e4, 0, ancho, tv, brota, .01); // deja lista la llama de este instante
      if (cerca > .003 && lista(cirio) && viva) {
        c.globalAlpha = cerca;
        OTRAS.forEach(function (o, n) { var ox = X + o[0] * eB, oy = Y + o[1] * eB, oa = o[2] * eB; if (ox < -oa * 2 || ox > W + oa * 2 || oy > H + oa) return; pintaCirio(ox, oy - oa * .05, oa); otraLlama(ox, oy, oa, n); });
        pintaCirio(x, y, ancho);
      }
      if (va > 0) {
        if (lista(cera)) { c.globalAlpha = va * (1 - cerca); c.drawImage(cera, r[0], r[1], r[2], r[3]); }
        if (lista(luz) && L > 0) { c.globalAlpha = va * cl(L) * (1 - cerca); c.drawImage(luz, r[0], r[1], r[2], r[3]); }
      }
      pintaLlama(x + ancho * .012, y + ancho * .03, ancho, tv, brota, Math.max(cerca, 1 - ss(.2, .5, u)));
    }
    velo.style.opacity = i < N ? 0 : ss(.3, 1, u).toFixed(3);
    // el nombre de la ciudad, al pasar por ella
    var nom = B.n && u > .72 ? B.n : A && A.n && u < .10 ? A.n : '';
    if (nom !== rN) { if (nom) rotulo.textContent = nom; rotulo.style.opacity = nom ? 1 : 0; rN = nom; }
  }

  // ---------- encendido ----------
  var encendida = !portada, reloj = 0, ultimo = 0, raf = 0;
  function bucle(ahora) {
    raf = 0; if (acabada) return; if (!visible || document.hidden) { ultimo = 0; return; }
    reloj += ultimo ? Math.min(ahora - ultimo, 64) : 16; ultimo = ahora;
    // con red lenta, la vela espera encendida a que lleguen las imágenes; si alguna falla, se va directo al final
    if (reloj > T.sale && reloj < T.sale + 200) { if (!PLANOS.every(function (p, i) { return p.im && p.im.complete && (i >= N || p.lista || !p.im.naturalWidth); })) reloj = T.sale; else if (!PLANOS.every(function (p) { return lista(p.im); }) || !lista(cirio)) { termina(); return; } }
    if (reloj >= T.texto) textos();
    if (reloj >= FIN) { termina(); return; }
    // mientras prende la vela se preparan los planos, de uno en uno, para no dar tirones después
    for (var i = 0; i < N; i++) if (prepara(PLANOS[i], i)) break;
    if (reloj >= T.sale && !PLANOS[2].w) mide();
    dibuja(reloj); raf = requestAnimationFrame(bucle);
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
    setTimeout(function () { if (lienzo) { lienzo.width = lienzo.height = 1; lienzo.style.display = 'none'; } }, 900); // ya retirado, se suelta su memoria
    PLANOS.forEach(function (p) { p.lejos = p.suelta = p.im = null; }); aparte = null; if (rotulo) rotulo.style.opacity = 0;
    ritmo();
  }
  function enciende(ev) {
    if (encendida) return; encendida = true; pide();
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
