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
  // PLANOS. en: el punto donde va metido lo anterior, y lo ancho que es ahí. sale: lo que de este plano se mete en el siguiente.
  // foco: qué punto se encuadra y en qué sitio de la pantalla (de 0 a 1)
  var PLANOS = [
    { n: 'Almería', w: 1024, h: 1544, en: [510.5, 1119, 11.3], sale: [485, 1210, 640], foco: [485, 1200, .5, .62] },
    { n: 'Sevilla', w: 1920, h: 1440, en: [1384, 930, 60], sale: [1300, 800, 1920], foco: [1300, 760, .5, .5] },
    { n: '', en: null, w: 0, h: 0 }
  ];
  var ANCHO_CIUDAD = .05; // la ciudad, respecto al ancho de la vista final
  // Tiempos en ms desde que se enciende: cuándo empieza a alejarse y cuándo llega a cada plano
  var T = { prende: 900, luz: 1500, paradas: [1500, 4300, 6900, 10300], texto: 9000 }, FIN = 10300;

  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, ss = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  // de parada en parada sin pararse: curva con velocidad en las de en medio (Hermite), y al final frena largo
  function viaje(tv) {
    var P = T.paradas, i = 0; if (tv <= P[0]) return [0, 0]; while (i < 2 && tv >= P[i + 1]) i++;
    var d = P[i + 1] - P[i], u = cl((tv - P[i]) / d), v = .3, a = i ? v : 0, b = i < 2 ? v : 0;
    return [i, a * (u * u * u - 2 * u * u + u) + (3 * u * u - 2 * u * u * u) + b * (u * u * u - u * u)];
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
  var luz = null, llama = null, viva = null;
  var carga = function (d) { var i = new Image(); i.decoding = 'async'; i.src = cera.getAttribute(d); return i; };
  function pide() {
    if (!portada || luz) return;
    luz = carga('data-luz'); llama = carga('data-llama'); PLANOS[0].im = carga('data-paso');
    PLANOS[1].im = carga(Math.min(innerWidth, innerHeight) < 760 ? 'data-calle-m' : 'data-calle'); PLANOS[2].im = foto; foto.loading = 'eager';
  }
  var lista = function (i) { return i && i.complete && i.naturalWidth > 0; };
  function copia(de, w, h) { var q = document.createElement('canvas'); q.width = w; q.height = Math.round(h); var x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(de, 0, 0, q.width, q.height); return q; }
  // de cada plano, una copia desenfocada (para verlo muy de cerca) y otra con los bordes perdidos (para cuando ya es pequeño)
  function prepara(p, i) {
    if (p.lejos || !lista(p.im)) return;
    var r = p.im.naturalHeight / p.im.naturalWidth, q = p.im;
    [[512, 256, 96, 192, 384, 768], [768, 384, 220, 440, 880], [1024, 512, 1024]][i].forEach(function (w) { q = copia(q, w, w * r); }); p.lejos = q;
    if (i < 2) {
      var s = copia(p.im, 800, 800 * r), x = s.getContext('2d'), g = x.createRadialGradient(0, 0, .3, 0, 0, 1);
      g.addColorStop(0, '#000'); g.addColorStop(.6, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalCompositeOperation = 'destination-in'; x.translate(p.sale[0] / p.w * s.width, p.sale[1] / p.h * s.height); x.scale(s.width * .5, s.height * .5); x.fillStyle = g; x.fillRect(-4, -4, 8, 8);
      x.setTransform(1, 0, 0, 1, 0, 0); // y además los cuatro lados, que ninguno se vea recto
      [[s.width, 0], [0, s.height]].forEach(function (l) {
        var b = x.createLinearGradient(0, 0, l[0], l[1]); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(.24, '#000'); b.addColorStop(.76, '#000'); b.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = b; x.fillRect(0, 0, s.width, s.height);
      });
      p.suelta = s;
    }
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
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (v.width) V = { x: v.left - r.left + CERA.x * kv, y: v.top - r.top + CERA.y * kv, ancho: CERA.ancho * kv };
    encuadra(PLANOS[0]); encuadra(PLANOS[1]);
    var o = PLANOS[2], l = getComputedStyle($('.oc-vela-luz')); o.w = 1000; o.h = 1000 * f.height / f.width; o.e = f.width / 1000; o.x = f.left - r.left; o.y = f.top - r.top;
    o.en = [parseFloat(l.getPropertyValue('--x')) * 1000, parseFloat(l.getPropertyValue('--y')) * o.h, 1000 * ANCHO_CIUDAD];
    fondo = getComputedStyle(esc).backgroundColor;
    var w = Math.round(W * dpr), h = Math.round(H * dpr); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
  }


  // ---------- pintar ----------
  // la llama, por franjas: la base quieta y la punta que cabecea; los senos no son múltiplos y no se nota que se repita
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
    // lo de dentro (la vela, o el plano anterior) y lo de fuera (B) comparten un punto de la pantalla y su tamaño ahí
    var ancho0 = A ? A.sale[2] * A.e : V.ancho, ax = A ? A.x + A.sale[0] * A.e : V.x, ay = A ? A.y + A.sale[1] * A.e : V.y;
    var ancho1 = B.en[2] * B.e, bx = B.x + B.en[0] * B.e, by = B.y + B.en[1] * B.e, K = ancho0 / ancho1, k = Math.pow(K, 1 - u), w = Math.sqrt(Math.max(0, (k - 1) / (K - 1)));
    var x = bx + (ax - bx) * w, y = by + (ay - by) * w, eB = B.e * k, ancho = ancho1 * k, d = ancho / ancho0; // d: lo de dentro, de 1 a casi nada
    if (u > 0 && lista(B.im)) {
      prepara(B, i); var a = i === 2 ? ss(0, .05, u) : i ? .42 * ss(0, .06, u) + .58 * ss(.12, .5, u) : ss(.02, .34, u), px = eB * B.w / (B.im.naturalWidth || 1), n = ss(4.2, 1.5, px), X = x - B.en[0] * eB, Y = y - B.en[1] * eB;
      if (B.lejos && n < 1) pintaPlano(B, B.lejos, eB, X, Y, a);
      pintaPlano(B, B.im, eB, X, Y, a * n);
    }
    if (A && lista(A.im)) {
      prepara(A, i - 1); var eA = A.e * d, XA = x - A.sale[0] * eA, YA = y - A.sale[1] * eA, va2 = i === 1 ? ss(.34, .92, d) : ss(.30, .88, d), en = ss(.955, 1, d);
      pintaPlano(A, A.suelta, eA, XA, YA, va2 * (1 - en * .999)); pintaPlano(A, A.im, eA, XA, YA, en);
      if (i === 2) resplandor(x, y, Math.max(ancho * .5, 70), ss(.01, .2, d) * ss(1, .6, d) * 2.2);
    }
    var vida = tv < 0 ? 0 : cl(tv / T.prende), brota = vida < 1 ? 1 - Math.pow(1 - vida, 3) * Math.cos(vida * 7) : 1;
    if (!i) {
      var L = tv < 0 ? 0 : ss(100, T.luz, tv) * (1 + .03 * Math.sin(tv * .0137) + .02 * Math.sin(tv * .031)), va = ss(5, 16, k);
      resplandor(x, y - ancho * .3, ancho * 3.4, cl(L) * va);
      if (va > 0) {
        var q = ancho / CERA.ancho, r = [x - CERA.x * q, y - CERA.y * q, CERA.w * q, CERA.h * q];
        if (lista(cera)) { c.globalAlpha = va; c.drawImage(cera, r[0], r[1], r[2], r[3]); }
        if (lista(luz) && L > 0) { c.globalAlpha = va * cl(L); c.drawImage(luz, r[0], r[1], r[2], r[3]); }
      }
      pintaLlama(x + ancho * .012, y + ancho * .03, ancho, tv, brota, ss(1.05, 3, k));
    }
    velo.style.opacity = i < 2 ? 0 : ss(.5, 1, u).toFixed(3);
    // el nombre de la ciudad, al pasar por ella
    var nom = i < 2 && u > .72 ? B.n : A && u < .10 ? A.n : '';
    if (nom !== rN) { if (nom) rotulo.textContent = nom; rotulo.style.opacity = nom ? 1 : 0; rN = nom; }
  }

  // ---------- encendido ----------
  var encendida = !portada, reloj = 0, ultimo = 0, raf = 0;
  function bucle(ahora) {
    raf = 0; if (!visible || document.hidden) { ultimo = 0; return; }
    reloj += ultimo ? Math.min(ahora - ultimo, 64) : 16; ultimo = ahora;
    // con red lenta, la vela espera encendida a que lleguen las imágenes; si alguna falla, se va directo al final
    if (reloj > T.paradas[0] && reloj < T.paradas[0] + 200) { if (!PLANOS.every(function (p) { return p.im && p.im.complete; })) reloj = T.paradas[0]; else if (!PLANOS.every(function (p) { return lista(p.im); })) { termina(); return; } }
    if (reloj >= T.texto) textos();
    if (reloj >= FIN) { termina(); return; }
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
    if (lienzo) lienzo.width = lienzo.height = 1; // se suelta su memoria
    PLANOS.forEach(function (p) { p.lejos = p.suelta = p.im = null; }); if (rotulo) rotulo.style.opacity = 0;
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
