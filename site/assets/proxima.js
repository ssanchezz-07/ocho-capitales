/* Ocho Capitales · la cera del cirio de «Próxima Semana Santa» (Pablo, 24-dic: «Que le salgan y caigan gotitas de cera»).
   Cada gota asoma por el borde, engorda, resbala cada vez más despacio y se queda pegada; alguna, en el canto, se suelta y cae.
   Se pinta solo mientras alguna gota se mueve y con el cirio a la vista. A los 40 s sin bajar ni subir, el cirio
   deja de gotear hasta el siguiente gesto. Con «reducir movimiento», nada. */
(function () {
  var l = document.querySelector('.px-cera-gotas'), caja = l && l.closest('.px-cirio-caja'), quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!l || !l.getContext || !window.IntersectionObserver) return;
  // las ya pegadas van en un lienzo aparte, que solo se repinta cuando cambian
  var fijo = document.createElement('canvas'), cf = fijo.getContext('2d'), cv = l.getContext('2d'), firma = '', c = cv, W = 0, H = 0, dpr = 1, A = 40, gotas = [], raf = 0, antes = 0, cita = 0, visto = false, sy = scrollY, lado = 0, tocado = performance.now();
  var azar = function (a, b) { return a + Math.random() * (b - a); };
  // el cirio dentro del lienzo: M de margen a cada lado; el cuerpo de la imagen va del 6 % al 93 % de su ancho y su borde está a un 23 %
  var M = 14, izq = function () { return M + A * .06; }, der = function () { return M + A * .93; }, RAS = [.27, .25, .262, .272, .262, .24, .222, .22, .245, .285, .32, .345],
    borde = function (k) { var p = (k + 1) / 2 * 11, i = Math.min(10, Math.floor(p)); return A * (RAS[i] + (RAS[i + 1] - RAS[i]) * (p - i)); }; // el perfil del borde en la imagen
  function mide() {
    var a = parseFloat(getComputedStyle(l).getPropertyValue('--cirio')) || 40, w = a + 2 * M, h = caja.clientHeight; if (a === A && w === W && h === H) return;
    A = a; W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2); l.width = Math.round(W * dpr); l.height = Math.round(H * dpr); l.style.width = W + 'px'; l.style.height = H + 'px'; gotas = []; fijo.width = l.width; fijo.height = l.height; firma = ''; pinta();
  }
  function nace() {
    if (!H) return;
    var vivas = gotas.filter(function (g) { return !g.quieta; }).length; if (vivas > 2) return;
    // una vez por un lado y otra por otro, y nunca encima de una reciente; k: dónde da la vuelta el cilindro (-1 canto izquierdo, 1 derecho)
    lado = (lado + azar(.55, 1.2)) % 2; var k = lado - 1, r = azar(.062, .1) * A; k = Math.sign(k || 1) * Math.pow(Math.abs(k), .7); var cae = Math.abs(k) > .72 && Math.random() < .8; if (cae) k = Math.sign(k); // la que cae va por el canto: se ve contra la noche
    gotas.push({ k: k, r: r, y: 0, t: 0, v: 0, fin: (.05 + .4 * Math.pow(Math.random(), 1.7)) * H, cae: cae, suelta: false, quieta: false, m: azar(0, 9) });
    if (gotas.length > 9) { var i = gotas.findIndex(function (g) { return g.quieta; }); if (i >= 0) gotas[i].va = 1; }
    anda();
  }
  function mueve(g, dt) {
    g.t += dt;
    if (g.va) { g.va -= dt / 1.6; return; }
    if (g.quieta || g.t < 1.1) return; // asomando: la tensión la aguanta en el borde
    if (g.suelta) { g.v += 620 * dt; g.cy += g.v * dt; if (g.cy > H + 20) { g.quieta = true; g.cy = null; } return; }
    var p = g.y / g.fin, tope = (12 + 62 * Math.exp(-g.y / 50)) * (A / 40) * Math.max(0, 1 - p * p) + 4; // caliente corre; al enfriarse, se frena
    g.v += (tope - g.v) * Math.min(1, dt * 3.2); g.y += g.v * dt;
    if (g.y >= g.fin) { if (g.cae && !g.espera) g.espera = g.t; if (!g.cae) g.quieta = true; else if (g.t - g.espera > .9) { g.suelta = true; g.v = 0; g.cy = g.y; } else g.y = g.fin; }
  }
  // el color de la cera a esa altura: encendida junto a la llama y apagándose hacia abajo, como la imagen del cirio
  function cera(o, y, a) { var t = Math.min(1, y / (A * 5.6)), m = function (p, q, r) { return Math.round(t < .35 ? p + (q - p) * t / .35 : q + (r - q) * (t - .35) / .65); }; return 'rgba(' + m(o[0], o[3], o[6]) + ',' + m(o[1], o[4], o[7]) + ',' + m(o[2], o[5], o[8]) + ',' + a + ')'; }
  var CLARA = [255, 224, 170, 226, 186, 146, 176, 134, 108], SOMBRA = [150, 88, 44, 104, 70, 52, 62, 42, 40];
  function una(g) {
    var y0 = borde(g.k) + (g.cae ? 1.5 : 0), cx = (izq() + der()) / 2 + g.k * (der() - izq()) / 2 * (g.cae ? .97 : .93), br = Math.min(1, g.t / 1.1), al = g.va == null ? 1 : Math.max(0, g.va); br = 1 - Math.pow(1 - br, 3);
    var ancho = 1 - .3 * Math.abs(g.k), r = g.r * br, y = y0 + g.y + r * .9, cab = r * (1.1 - .22 * Math.min(1, g.y / g.fin)), tr = r * .7 * ancho, n = Math.max(6, Math.ceil(g.y / 5));
    c.globalAlpha = al;
    // el reguero: la misma cera, con relieve. Sombra ancha, sombra fina, cuerpo y filo de luz; arriba nace del borde sin corte
    if (g.y > 1) [[.55, 1.45, SOMBRA, .16], [.34, 1.16, SOMBRA, .34], [0, 1, CLARA, .9], [-.34, .26, null, .6]].forEach(function (capa) {
      var gr = c.createLinearGradient(0, y0, 0, y0 + g.y + r), i, q, h; for (i = 0; i <= 6; i++) { q = i / 6; h = g.y * q; gr.addColorStop(q, capa[2] ? cera(capa[2], h, i ? capa[3] : 0) : 'rgba(255,246,222,' + (i ? capa[3] * Math.exp(-h / (A * 2.2)) : 0).toFixed(3) + ')'); if (!i) gr.addColorStop(Math.min(.15, 5 / (g.y + r)), capa[2] ? cera(capa[2], 4, capa[3] * .8) : 'rgba(255,246,222,' + capa[3] * .6 + ')'); }
      c.fillStyle = gr; c.beginPath();
      for (i = 0; i <= n; i++) c.lineTo(cx + capa[0] * tr - onda(g, i / n, tr) * capa[1], y0 + (g.y + r * .4) * i / n);
      for (i = n; i >= 0; i--) c.lineTo(cx + capa[0] * tr + onda(g, i / n, tr) * capa[1], y0 + (g.y + r * .4) * i / n);
      c.fill();
    });
    if (!g.suelta) gota(cx, y, cab * ancho, cab * (1 + Math.min(.45, g.v / 90)), g.y); else {
      gota(cx, y - r * .5, cab * .56, cab * .62, g.y); // lo que se queda pegado
      if (g.cy != null) gota(cx + g.k * Math.min(r * .8, (g.cy - g.y) * .05), y0 + g.cy + r * .9, cab * .8, cab * (1.05 + Math.min(.8, g.v / 420)), g.y);
    }
    c.globalAlpha = 1;
  }
  function onda(g, p, tr) { var y = p * g.y; return tr * (.74 + .13 * Math.sin(g.m + y / 9) + .13 * Math.sin(g.m * 2.3 + y / 23)) * (1 + (g.cae ? .15 : .9) * Math.exp(-y / (A * .22))) + (g.r - tr) * .5 * Math.exp((y - g.y) / (g.r * 1.6)); }
  function gota(x, y, rx, ry, h) {
    var pun = Math.min(1.9, 1 + h / (ry * 6)), forma = function (dx, dy, e) { c.beginPath(); c.moveTo(x + dx, y + dy - ry * pun * e); c.bezierCurveTo(x + dx + rx * .55 * e, y + dy - ry * .9 * e, x + dx + rx * 1.08 * e, y + dy - ry * .35 * e, x + dx + rx * e, y + dy + ry * .15 * e); c.ellipse(x + dx, y + dy + ry * .15 * e, rx * e, ry * .9 * e, 0, 0, Math.PI); c.bezierCurveTo(x + dx - rx * 1.08 * e, y + dy - ry * .35 * e, x + dx - rx * .55 * e, y + dy - ry * .9 * e, x + dx, y + dy - ry * pun * e); c.fill(); };
    var punta = pun; pun = 1; c.fillStyle = cera(SOMBRA, h, .2); forma(rx * .3, ry * .35, 1.12); c.fillStyle = cera(SOMBRA, h, .4); forma(rx * .2, ry * .2, 1.06); pun = punta;
    var g = c.createRadialGradient(x - rx * .35, y - ry * .5, 0, x - rx * .2, y - ry * .7, ry * 1.95); g.addColorStop(0, cera([255, 240, 206, 240, 208, 170, 198, 158, 130], h, 1)); g.addColorStop(.55, cera(CLARA, h, 1)); g.addColorStop(1, cera([206, 138, 74, 158, 112, 82, 112, 80, 68], h, 1));
    c.fillStyle = g; forma(0, 0, 1);
    c.fillStyle = 'rgba(255,252,240,' + (.85 * Math.exp(-h / (A * 3.4)) + .1).toFixed(3) + ')'; c.beginPath(); c.ellipse(x - rx * .34, y - ry * .25, rx * .2, ry * .3, .3, 0, 7); c.fill();
  }
  function pega(g) { return g.quieta && !(g.va > 0); }
  function pinta() {
    var f = W + 'x' + H + gotas.filter(pega).map(function (g) { return ',' + g.m; }).join('');
    if (f !== firma) { firma = f; c = cf; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); gotas.filter(pega).forEach(una); c = cv; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, l.width, l.height); if (fijo.width) c.drawImage(fijo, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    gotas.forEach(function (g) { if (!pega(g)) una(g); });
  }
  function paso(ahora) {
    raf = 0; if (!visto || document.hidden) { antes = 0; return; }
    var dt = antes ? Math.min(.07, (ahora - antes) / 1000) : .016; antes = ahora; gotas.forEach(function (g) { mueve(g, dt); }); gotas = gotas.filter(function (g) { return !(g.va < 0); }); pinta();
    if (!gotas.some(function (g) { return !g.quieta || g.va > 0; })) { antes = 0; return; }
    // cuanto más despacio, menos cuadros; cayendo, todos
    var v = 0; gotas.forEach(function (g) { if (!g.quieta) v = Math.max(v, g.suelta ? 999 : g.t < 1.1 ? 20 : g.v); });
    raf = 1; if (v > 99) requestAnimationFrame(paso); else setTimeout(function () { requestAnimationFrame(paso); }, v > 13 ? 20 : 36);
  }
  function anda() { if (!raf && visto && !document.hidden) raf = requestAnimationFrame(paso); }
  function cuenta() { clearTimeout(cita); if (!visto || document.hidden || quieto.matches) return; cita = setTimeout(function () { if (performance.now() - tocado > 40000) return; nace(); cuenta(); }, azar(2200, 4600)); }
  // a la vista: el cirio en pantalla y sin haber amanecido (el Domingo de Resurrección ya está apagado)
  var alba = document.querySelector('.px-resurreccion h3'), dentro = false, dia = false;
  function mira() { var si = dentro && !dia; if (si === visto) return; visto = si; if (si && !quieto.matches) { mide(); if (!gotas.length) nace(); anda(); } cuenta(); }
  new IntersectionObserver(function (e) { dentro = e[e.length - 1].isIntersecting; mira(); }, { rootMargin: '0px 0px -25% 0px' }).observe(caja);
  if (alba) new IntersectionObserver(function (e) { e = e[e.length - 1]; dia = e.isIntersecting || e.boundingClientRect.top < 0; mira(); }).observe(alba);
  document.addEventListener('visibilitychange', function () { anda(); cuenta(); });
  // al bajar, el cirio se gasta: también suelta cera
  addEventListener('scroll', function () { var dormida = performance.now() - tocado > 40000; tocado = performance.now(); if (dormida) cuenta(); if (!visto || quieto.matches || Math.abs(scrollY - sy) < 260) return; sy = scrollY; nace(); }, { passive: true });
  addEventListener('resize', function () { if (visto) { mide(); } });
  if (quieto.addEventListener) quieto.addEventListener('change', function () { if (quieto.matches) { gotas = []; pinta(); } else if (visto) mide(); cuenta(); });
})();
