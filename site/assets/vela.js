// Ocho Capitales · «Enciende la vela» (portada fuera de temporada) y la escena de «Próxima Semana Santa». Ver site/vela.mjs.
//
// Portada: vela apagada y a oscuras → al tocarla prende la llama y la cera se ilumina por dentro → la cámara se aleja de una vez,
// sin cortes: alrededor aparecen, desenfocadas, otras llamas, y la vela resulta ser una de la candelería de un paso, de noche →
// entran los textos. El lienzo solo existe mientras hay movimiento; al acabar queda la foto, en el mismo sitio exacto.
(function () {
  'use strict';
  var raiz = document.documentElement, sec = document.querySelector('[data-vela]');
  if (!sec || !raiz.classList.contains('oc-vela-js')) return;
  window.ocVelaVivo = true;
  var $ = function (s) { return sec.querySelector(s); };
  var esc = $('.oc-vela-escena'), caja = $('.oc-vela-foto'), foto = caja.querySelector('img'), velo = $('.oc-vela-velo');
  var lienzo = $('.oc-vela-lienzo'), cera = $('.oc-vela-cera'), boton = $('.oc-vela-boton'), frase = $('.oc-vela-frase');
  var FR = (frase && frase.getAttribute('data-frases') || '').split('|').filter(Boolean);
  var portada = sec.getAttribute('data-vela') === 'portada', c = lienzo && lienzo.getContext && lienzo.getContext('2d');

  // Medidas, en píxeles de cada imagen. FOTO: la vela elegida de la candelería (base de su llama y lo ancha que es).
  // CERA: la vela grande. LLAMA: base, y su alto respecto a lo ancha que es la vela.
  var FOTO = { w: 1024, h: 1544, x: 510.5, y: 1119, ancho: 11.3 }, CERA = { w: 470, h: 1260, x: 236, y: 82, ancho: 395 }, LLAMA = { w: 240, h: 560, x: 120, y: 500, alto: 430, k: .84 };
  // Tiempos en ms desde que se enciende
  var T = { prende: 900, luz: 1500, sale: 1700, dura: 5200, texto: 5700 }, FIN = T.sale + T.dura;

  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, ss = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  // el alejamiento: arranca y frena sin tirones
  var curva = function (p) { return ss(0, 1, p); };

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

  // ---------- imágenes del encendido: se piden al llegar la escena ----------
  var luz = null, llama = null, lejos = null, viva = null;
  function pide() {
    if (!portada || luz) return;
    luz = new Image(); luz.src = cera.getAttribute('data-luz'); llama = new Image(); llama.src = cera.getAttribute('data-llama');
    foto.loading = 'eager';
  }
  var lista = function (i) { return i && i.complete && i.naturalWidth > 0; };
  // copia pequeña de la foto: ampliada queda desenfocada, como lo que está fuera de foco
  function haceLejos() {
    if (lejos || !lista(foto)) return;
    // baja a 96 de ancho y vuelve a subir al doble cada vez: así no se notan los cuadros al ampliarla
    var de = foto;
    [512, 256, 96, 192, 384, 768].forEach(function (w) {
      var q = document.createElement('canvas'); q.width = w; q.height = Math.round(w * FOTO.h / FOTO.w);
      var x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(de, 0, 0, q.width, q.height); de = q;
    });
    lejos = de;
  }

  // ---------- medidas ----------
  var W = 0, H = 0, dpr = 1, F = null, V = null, fondo = '#080512';
  function mide() {
    var r = esc.getBoundingClientRect(), f = caja.getBoundingClientRect(), v = cera.getBoundingClientRect(), kv = v.width / CERA.w;
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2);
    F = { x: f.left - r.left, y: f.top - r.top, w: f.width, s: f.width / FOTO.w };
    V = { x: v.left - r.left + CERA.x * kv, y: v.top - r.top + CERA.y * kv, ancho: CERA.ancho * kv };
    fondo = getComputedStyle(esc).backgroundColor;
    var g = getComputedStyle(caja); F.izq = parseFloat(g.getPropertyValue('--fi')) || 0; F.der = parseFloat(g.getPropertyValue('--fd')) || 0;
    var w = Math.round(W * dpr), h = Math.round(H * dpr); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
  }
  var clar = function (a) { return fondo.replace(/^rgba?\(([^,]+),([^,]+),([^,)]+).*$/, 'rgba($1,$2,$3,' + a + ')'); };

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
  function pintaFoto(im, k, x, y, a) { // solo el trozo que se ve
    if (a <= 0) return;
    var e = F.s * k, x0 = Math.max(0, FOTO.x - x / e), y0 = Math.max(0, FOTO.y - y / e), x1 = Math.min(FOTO.w, FOTO.x + (W - x) / e), y1 = Math.min(FOTO.h, FOTO.y + (H - y) / e), q = (im.naturalWidth || im.width) / FOTO.w;
    if (x1 <= x0 || y1 <= y0) return;
    c.globalAlpha = a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(im, x0 * q, y0 * q, (x1 - x0) * q, (y1 - y0) * q, x + (x0 - FOTO.x) * e, y + (y0 - FOTO.y) * e, (x1 - x0) * e, (y1 - y0) * e);
  }
  function orilla(xa, xb) { // los lados de la foto se pierden en la noche, como en portada.css (.oc-vela-foto::after)
    var g = c.createLinearGradient(xa, 0, xb, 0); g.addColorStop(0, clar(1)); g.addColorStop(1, clar(0));
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(Math.min(xa, xb) - 1, 0, Math.abs(xb - xa) + 1, H);
  }
  function dibuja(tv) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = fondo; c.fillRect(0, 0, W, H);
    var p = curva((tv - T.sale) / T.dura), K = V.ancho / (FOTO.ancho * F.s), k = Math.pow(K, 1 - p), w = Math.sqrt(Math.max(0, (k - 1) / (K - 1)));
    var fx = F.x + FOTO.x * F.s, fy = F.y + FOTO.y * F.s, x = fx + (V.x - fx) * w, y = fy + (V.y - fy) * w, ancho = FOTO.ancho * F.s * k;
    var vida = tv < 0 ? 0 : cl(tv / T.prende), brota = vida < 1 ? 1 - Math.pow(1 - vida, 3) * Math.cos(vida * 7) : 1;
    var L = tv < 0 ? 0 : ss(100, T.luz, tv) * (1 + .03 * Math.sin(tv * .0137) + .02 * Math.sin(tv * .031)), va = ss(5, 16, k);
    if (p > 0 && lista(foto)) {
      haceLejos(); var a = ss(.02, .34, p), n = ss(10, 3, k);
      if (lejos && n < 1) pintaFoto(lejos, k, x, y, a);
      pintaFoto(foto, k, x, y, a * n);
      var e = F.w * k, ix = x - FOTO.x * F.s * k; // bordes
      if (F.izq) { c.globalAlpha = 1; c.fillStyle = fondo; if (ix > 0) c.fillRect(0, 0, ix, H); if (ix + e * F.izq > 0) orilla(ix, ix + e * F.izq); }
      if (F.der) { if (ix + e < W) { c.globalAlpha = 1; c.fillStyle = fondo; c.fillRect(ix + e - 1, 0, W - ix - e + 2, H); } if (ix + e * (1 - F.der) < W) orilla(ix + e, ix + e * (1 - F.der)); }
    }
    resplandor(x, y - ancho * .3, ancho * 3.4, cl(L) * va);
    if (va > 0) {
      var q = ancho / CERA.ancho, d = [x - CERA.x * q, y - CERA.y * q, CERA.w * q, CERA.h * q];
      if (lista(cera)) { c.globalAlpha = va; c.drawImage(cera, d[0], d[1], d[2], d[3]); }
      if (lista(luz) && L > 0) { c.globalAlpha = va * cl(L); c.drawImage(luz, d[0], d[1], d[2], d[3]); }
    }
    pintaLlama(x + ancho * .012, y + ancho * .03, ancho, tv, brota, ss(1.05, 3, k));
    velo.style.opacity = ss(.55, 1, p).toFixed(3);
  }

  // ---------- encendido ----------
  var encendida = !portada, reloj = 0, ultimo = 0, raf = 0;
  function bucle(ahora) {
    raf = 0; if (!visible || document.hidden) { ultimo = 0; return; }
    reloj += ultimo ? Math.min(ahora - ultimo, 64) : 16; ultimo = ahora;
    // con red lenta, la vela espera encendida a que llegue la foto
    if (reloj > T.sale && !lista(foto) && !foto.complete) reloj = T.sale;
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
    esc.addEventListener('click', function (ev) { if (!encendida && !boton.contains(ev.target) && !ev.target.closest('a')) enciende(ev); });
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (encendida && !acabada) mide(); }).observe(esc);
  }
  vigila();
})();
