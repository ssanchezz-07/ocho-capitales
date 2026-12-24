/* Ocho Capitales · la cabecera de cada capital: su ciudad en 3D, de noche. Al deslizar, la cámara va de templo en templo; los cirios de abajo cambian de
   jornada. Es la misma escena que la app (src/components/capital/ciudad-viva.tsx): si se cambia allí, se cambia aquí. La ciudad la pinta en su propio
   hilo ciudad3d.js, y solo cuando algo se mueve. Si no puede, queda la imagen fija de la ciudad y todo lo demás funciona igual. */
(function () {
  'use strict';
  var sec = document.querySelector('.cv'); if (!sec || !window.fetch) return;
  var q1 = function (s) { return sec.querySelector(s); }, pags = q1('[data-pags]'), marcas = q1('.cv-marcas'), caja = q1('.cv-lona'), cinta = q1('.cv-cinta i'), tit = q1('.cv-tit'), umbral = q1('.cv-umbral'), donde = q1('.cv-donde'), mandos = q1('.cv-mandos');
  var cirios = [].slice.call(sec.querySelectorAll('.cv-cirio')), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RAD = Math.PI / 180, mix = function (a, b, k) { return a + (b - a) * k; }, suave = function (k) { return k * k * (3 - 2 * k); }, acota = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, entre = function (a, b, v) { return suave(acota((v - a) / (b - a), 0, 1)); };
  var APAGA = 260, VUELO = 1500, BAJADA = 520, TEJADO = 13, ALTO = 92, LLEGADA = 2600, CHICA = 0.74, HUECO = 42; // CHICA: el medallón en la vista de toda la jornada; HUECO: lo que se deja entre dos
  var D = null, dia = Math.max(0, cirios.findIndex(function (a) { return a.hasAttribute('aria-current'); })), W = 0, H = 0, abajo = 0, bajoTit = 150, filas = [], sitios = [], luces = [], lejos = null, caben = [];

  // ---- la misma cámara que el motor (camara.ts de la app)
  function camara(v) { var d = 648 / v.e; return { x: v.x, y: v.y, sr: Math.sin(v.rum * RAD), cr: Math.cos(v.rum * RAD), si: Math.sin(v.inc * RAD), ci: Math.cos(v.inc * RAD), D: d, f: v.e * d, ox: W / 2, oy: H * v.py, near: d * 0.12 }; }
  function proyecta(k, x, y, z) { var a = x - k.x, b = y - k.y, X = a * k.cr - b * k.sr, Y = a * k.sr + b * k.cr, d = k.D - Y * k.si - (z || 0) * k.ci, w = Math.max(d, k.near); return [k.ox + X * k.f / w, k.oy + (Y * k.ci - (z || 0) * k.si) * k.f / w, d]; }
  /** La vista de un templo desde la calle; n: su puesto en la jornada (el lado por el que se mira va alternando) */
  function vistaTemplo(q, n) {
    var rum = lejos.rum + (n % 2 ? 26 : -30), s = W > 900 ? W * 0.18 / 1.9 : 0; // en el ordenador, a la derecha del nombre: en el centro se quedaba detrás
    return { x: q.x - s * Math.cos(rum * RAD), y: q.y + s * Math.sin(rum * RAD), e: 1.9, inc: 60, rum: rum, py: 0.4 };
  }
  // hasta dónde llega lo escrito por arriba: el titular a la izquierda, los botones a la derecha
  function techoDe(x, p) { var ancho = W > 900 && H > 520; return p < 0.5 && x < (ancho ? W * 0.3 : 250) ? (ancho ? 230 : bajoTit) : p >= 0.5 && H > 520 && x < (W > 759 ? tit.offsetLeft + 340 : 150) ? 165 : 64; }
  /** La vista de toda la jornada. La cámara se corre y se aleja hasta que caben los templos entre el titular y los nombres; si uno muy apartado obligaba a
   *  verlo todo diminuto (en el móvil, casi siempre), se prueba a ceñirse a los del centro y se queda la vista en la que más hermandades se ven; a igualdad, la más cercana. */
  function deLejos(ps) {
    var med = function (l) { return l.slice().sort(function (a, b) { return a - b; })[l.length >> 1] || 0; }, cx = med(ps.map(function (p) { return p.x; })), cy = med(ps.map(function (p) { return p.y; }));
    var lej = function (p) { return Math.hypot(p.x - cx, p.y - cy); }, cerca = ps.filter(function (p) { return lej(p) < 3200; }).sort(function (a, b) { return lej(a) - lej(b); }), mejor = null;
    [1, 0.86, 0.72, 0.58, 0.44, 0.3].forEach(function (z) { var n = Math.max(2, Math.ceil(cerca.length * z)), v = encaja(cerca.slice(0, n), cx, cy), c = seVen(v, ps).filter(Boolean).length + Math.min(2.4, Math.log(v.e / 0.05) * (W > 900 ? 0.9 : 1.5)); if (!mejor || c > mejor.c) mejor = { v: v, c: c }; });
    // en el móvil, con todos muy apartados, no se veía ninguno: se va al del centro
    return cerca.length && !seVen(mejor.v, ps).some(Boolean) ? encaja(cerca.slice(0, 1), cx, cy) : mejor.v;
  }
  function encaja(cerca, cx, cy) {
    var v = { x: cx, y: cy, e: 0.2, inc: 38, rum: -14, py: 0.42 }, ancho = W > 900 && H > 520, bajo = !ancho && H < 520 && W > 560;
    var x0 = ancho ? W * 0.3 : bajo ? W * 0.46 : 44, x1 = W - (ancho ? W * 0.12 : 44), y0 = ancho ? 170 : bajo ? 148 : bajoTit + 20 + ALTO * CHICA, y1 = Math.max(y0 + 24, H - abajo - (ancho ? 60 : bajo ? 54 : q1('[data-dia]').parentNode.offsetHeight + q1('.es-dentro').offsetHeight + 40));
    if (!cerca.length) { v.e = 0.42; return v; }
    for (var n = 0; n < 24; n++) {
      var k = camara(v), a = 1e9, b = -1e9, c = 1e9, d = -1e9; cerca.forEach(function (p) { var q = proyecta(k, p.x, p.y); a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); });
      v.x += ((a + b) / 2 - (x0 + x1) / 2) / v.e * 0.6; v.y += ((c + d) / 2 - (y0 + y1) / 2) / v.e * 0.6;
      v.e = acota(v.e * Math.pow(Math.min((x1 - x0) / Math.max(1, b - a), (y1 - y0) / Math.max(1, d - c)), 0.6), W < 480 ? 0.125 : 0.05, W < 480 && cerca.length > 1 ? 0.2 : 0.42);
    }
    return v;
  }
  /** Cuáles se ven enteras desde esa vista, sin pisar lo escrito ni otra foto */
  function seVen(v, ps) {
    var k = camara(v), l = [], piso = H - abajo, letras = q1('[data-dia]'), dx = letras.offsetWidth ? 24 + Math.min(W * 0.95, letras.textContent.length * parseFloat(getComputedStyle(letras).fontSize) * 0.36) : 0, dy = piso - (letras.offsetHeight + q1('[data-salen]').offsetHeight + q1('.es-dentro').offsetHeight + 26);
    return ps.map(function (p) { var q = p.si === false ? null : proyecta(k, p.x, p.y), si = q && q[0] > 34 && q[0] < W - 34 && q[1] - ALTO * CHICA > techoDe(q[0], 0) + 16 && q[1] < (q[0] < dx + (W > 1280 ? (W - 1280) / 2 : 0) ? dy : piso - 56) && l.every(function (b) { return Math.hypot(q[0] - b[0], q[1] - b[1]) >= HUECO; }); if (si) l.push(q); return si ? 1 : 0; });
  }

  // ---- la jornada: páginas, medallones y resplandores
  var nodos = [], paginas = [];
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }
  function foto(f, cls) { var i = new Image(); i.alt = ''; i.decoding = 'async'; if (cls) i.className = cls; i.width = f.w; i.height = f.h; if (f.foco) i.style.objectPosition = f.foco; i.src = f.src; return i; }
  // de cuerpo entero no se distinguía a nadie en el medallón: se va a su cara (medida) o se acerca a su foco
  function medallon(f) {
    var m = el('div', 'cv-medalla'), aro = m.appendChild(el('div')), im = f.f[f.cara ? f.cara[0] : 0]; m.appendChild(el('i'));
    if (!im) { aro.textContent = f.n.replace(/^(La|El|Los|Las) /, '')[0]; return m; }
    var i = foto(im), pc = function (n) { return (n * 100).toFixed(1) + '%'; }; aro.appendChild(i);
    if (f.cara) { var c = f.cara, al = im.h / im.w / c[3], tope = function (v, n) { return Math.min(0, Math.max(1 - n, v)); }; i.style.cssText = 'width:' + pc(1 / c[3]) + ';height:' + pc(al) + ';left:' + pc(tope(0.5 - c[1] / c[3], 1 / c[3])) + ';top:' + pc(tope(0.5 - c[2] * al, al)); }
    else { var z = im.h > im.w * 1.15 ? 0.4 : 0, o = (im.foco || '50% 25%').split(' '); i.style.cssText = 'width:' + pc(1 + z) + ';height:' + pc(1 + z) + ';left:' + pc(-z * parseFloat(o[0]) / 100) + ';top:' + pc(-z * parseFloat(o[1] || '25') / 100) + ';object-position:' + (im.foco || '50% 25%'); }
    return m;
  }
  /** El banco del retablo: las hermandades de la jornada en sus hornacinas, por hora de salida. Dentro de la primera página en el móvil; en el ordenador, siempre a la vista */
  var tira = [], tiraEn = null, tiraDe = '';
  function banco() {
    var c = sec.querySelectorAll('.cv-tira'), en = matchMedia('(min-width: 760px) and (min-height: 690px)').matches ? c[1] : c[0], ancha = filas.length < (en === c[1] ? Math.min(7, sec.clientWidth / 200) : 3), de = [dia, en === c[1], ancha].join();
    if (de === tiraDe) return; tiraDe = de; tiraEn = en; c[0].textContent = c[1].textContent = ''; en.classList.toggle('es-ancha', ancha); en.classList.toggle('son-pocas', filas.length < 4); sec.classList.toggle('va-sola', filas.length < 2); // con una sola, el banco repetía lo que ya se ve
    tira = filas.map(function (f, i) {
      var b = tiraEn.appendChild(el('button', 'cv-nicho')), cara = medallon(f).firstChild; b.type = 'button'; cara.className = 'cv-cara'; b.appendChild(el('span', 'cv-arco')).appendChild(cara);
      var t = b.appendChild(el('span')); if (f.h) t.appendChild(el('b')).textContent = f.h; t.appendChild(el('span', 'cv-nicho-n')).textContent = f.n.replace(/ \([^)]*\)$/, ''); var mas = / \([^)]*\)$/.exec(f.n); if (mas) t.appendChild(el('span', 'oc-sr')).textContent = mas[0];
      if (f.se) t.appendChild(el('span', 'cv-nicho-s')).textContent = f.se.replace(/ \([^)]*\)$/, '');
      b.addEventListener('click', function (e) { e.stopPropagation(); vuela(i + 1, !e.detail && tiraEn.parentNode !== sec); }); return b;
    });
  }
  function pagina(f) {
    var a = el('a', 'cv-pag cv-herm' + (f.f.length ? '' : ' sin-foto') + (f.f.length > 1 ? ' es-par' : '')); a.href = f.u; a.draggable = false;
    if (f.f.length) { var m = a.appendChild(el('span', 'cv-marco')), d = m.appendChild(el('span')); f.f.forEach(function (x) { d.appendChild(foto(x)); }); }
    var t = a.appendChild(el('span', 'cv-txt')), n;
    if (f.h) t.appendChild(el('b', 'cv-hora')).textContent = f.h;
    n = t.appendChild(el('strong', 'cv-nombre')); n.textContent = f.n;
    if (f.se) t.appendChild(el('span', 'cv-sede')).textContent = f.se.length > 36 ? f.se.replace(/ \([^)]*\)$/, '') : f.se; // lo que va entre paréntesis (el barrio) se cortaba a medias
    if (f.ti) t.appendChild(el('span', 'cv-tits')).textContent = f.ti;
    t.appendChild(el('span', 'cv-entrar', 'Entrar<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'));
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      try { history.replaceState(Object.assign({}, history.state, { cv: [dia, filas.indexOf(f) + 1] }), ''); } catch (x) { /* al volver, la jornada de siempre */ }
      if (quieto || !va || lento) return; e.preventDefault(); entra(f.u); });
    return a;
  }
  function monta() {
    filas = D.dias[dia].h; var primera = pags.firstElementChild;
    q1('[data-dia]').textContent = D.dias[dia].d; q1('[data-salen]').textContent = (filas.length === 1 ? 'Sale una hermandad. ' : 'Salen ' + filas.length + '. ') + (matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Pasa con las flechas ' : 'Desliza ') + (filas.length === 1 ? 'y ve a su templo.' : 'y ve de templo en templo.');
    while (primera.nextSibling) primera.nextSibling.remove(); marcas.textContent = '';
    paginas = filas.map(function (f) { return pags.appendChild(pagina(f)); });
    nodos = filas.map(function (f) { return f.x == null ? null : { l: marcas.appendChild(el('div', 'cv-lumbre')) }; }); filas.forEach(function (f, i) { if (nodos[i]) nodos[i].m = marcas.appendChild(medallon(f)); });
    luces = []; filas.forEach(function (f, t) { (f.l || []).forEach(function (p, k) { luces.push({ t: t, k: k, p: p }); }); });
    encuadra(); nombres();
  }
  function encuadra() {
    W = sec.clientWidth; H = sec.clientHeight; var movil = W < 480 || H < 520; CHICA = movil ? 0.64 : 0.74; HUECO = movil ? 37 : 42; banco(); marcaNicho(Math.round(pag)); abajo = q1('.cv-cirios').offsetHeight + q1('.es-fuera').offsetHeight + 12;
    bajoTit = Math.min(190, tit.offsetTop + tit.offsetHeight + 2); donde.style.left = W > 759 ? tit.offsetLeft + tit.offsetWidth * 0.38 + 26 + 'px' : '';
    var todas = []; D.dias.forEach(function (d) { d.h.forEach(function (f) { if (f.x != null) todas.push(f); }); });
    var con = filas.filter(function (f) { return f.x != null; }); lejos = deLejos(con.length ? con : todas);
    sitios = filas.map(function (f) { return f.x != null ? { x: f.x, y: f.y, si: true } : { x: lejos.x, y: lejos.y, si: false }; });
    sec.style.setProperty('--tira', q1('.es-fuera').offsetHeight + 'px'); subeN = tiraEn.offsetHeight; flechas();
    // en la vista de toda la jornada no caben todas las fotos: se decide de una vez cuáles, para que ninguna se quede a medio encoger
    caben = seVen(lejos, sitios);
  }
  // el nombre, lo más grande que quepa sin partir una palabra y sin pasar de tres líneas (nombreCabe en la app)
  var regla = document.createElement('canvas').getContext('2d');
  function nombres() {
    var ancho = W > 759 && H > 480; regla.font = '400 100px Karantina, serif';
    paginas.forEach(function (a, i) {
      var n = a.querySelector('.cv-nombre'), w = n.clientWidth, s = H < 400 ? 40 : filas[i].n.length > 20 ? (ancho ? (H < 740 ? 58 : 72) : 46) : (ancho ? (H < 740 ? 78 : 104) : H < 540 ? 46 : 64), pal = filas[i].n.split(' ').map(function (t) { return regla.measureText(t).width / 100; }), esp = regla.measureText(' ').width / 100;
      if (!w) return; s = Math.min(s, w / Math.max.apply(null, pal) * 0.98);
      for (; s > 24; s -= 2) { var l = 1, x = 0; pal.forEach(function (q) { if (x && (x + esp + q) * s > w) { l++; x = q; } else x += (x ? esp : 0) + q; }); if (l <= (ancho && H < 740 ? 2 : 3)) break; }
      a.style.setProperty('--t', s.toFixed(1) + 'px');
    });
  }
  var corros = function () { return luces.map(function (l, i) { var p = []; for (var j = 0; j < l.p.length; j += 2) p.push([l.p[j], l.p[j + 1], j, '', 0, 0, 0, 0]); return { s: 'c' + i, n: '', col: '#ffd68a', t: { paso: p } }; }); };

  // ---- la cámara: pag es la página con sus decimales; 0, la ciudad entera; n, la hermandad n
  var pag = 0, t0 = 0, llega = 0, dentro = 0, ultima = null, salto = null, pideVuelo = false, apagando = false, reposo = 0, prendidas = [], vivos = {}, paso = 1, antesMs = 0, falta = false, puestos = [];
  // lo que se enciende, se apaga, crece o encoge tarda lo suyo aunque su medida cambie de un cuadro a otro
  function poco(id, v) { var a = vivos[id] || 0, n = a + acota(v - a, -paso, paso); if (Math.abs(v - n) > 0.004) falta = true; vivos[id] = n; return n; }
  function vistaDe(n) { if (n <= 0) return lejos; var q = sitios[Math.min(n, sitios.length) - 1]; return q.si ? vistaTemplo(q, n) : lejos; }
  function escena(ms) {
    var fija = quieto || lento; if (!t0) t0 = ms; if (!llega) llega = ms;
    paso = fija ? 9 : Math.min(60, ms - antesMs) / 300; antesMs = ms; var sigue = falta; falta = false;
    var p = pag, a = Math.floor(p), k = suave(p - a), A = vistaDe(a), B = vistaDe(Math.min(a + 1, filas.length));
    // entre un templo y otro se levanta el vuelo, más cuanto más lejos están
    var d = Math.hypot(A.x - B.x, A.y - B.y), sube = a > 0 ? Math.sin(Math.PI * k) * Math.min(1.7, d / 700) : 0;
    var v = { x: mix(A.x, B.x, k), y: mix(A.y, B.y, k), e: Math.exp(mix(Math.log(A.e), Math.log(B.e), k) - sube), inc: mix(A.inc, B.inc, k) - sube * 6, rum: mix(A.rum, B.rum, k), py: mix(A.py, B.py, k) };
    // al abrir se cae desde arriba, mirando a plomo (como la imagen fija), y se va tumbando
    var q = fija ? 1 : Math.min(1, (ms - t0) / LLEGADA), z = suave(q), s = q < 1 ? cruza(alta(), v, z) : Object.assign({}, v);
    if (pideVuelo) { pideVuelo = false; salto = ultima && !fija ? { de: ultima, t: ms } : null; }
    if (salto) {
      var u = salto, n = Math.min(1, (ms - u.t) / VUELO), h = suave(n), lej = Math.hypot(u.de.x - v.x, u.de.y - v.y);
      s = cruza(u.de, v, h); s.e *= Math.exp(-Math.sin(Math.PI * h) * Math.min(0.9, lej / 1400 * Math.min(1, Math.min(u.de.e, v.e) / 0.4))); if (n >= 1 || fija) salto = null;
    }
    reposo = suave(Math.max(0, q * 4 - 3)) * Math.max(0, 1 - p / 0.3); ultima = Object.assign({}, s);
    if (dentro < 0) dentro = ms; if (dentro) { var b = suave(Math.min(1, (ms - dentro) / BAJADA)); s.e *= 1 + b * 1.6; s.inc += b * 9; }
    var prende = function (i) { return fija ? 1 : acota((ms - llega - 500 - i * 130) / 700, 0, 1); }, L = [];
    for (var i = 0; i < filas.length; i++) prendidas[i] = !apagando && prende(i) > 0;
    luces.forEach(function (l, j) { var x = 0.12 * poco('h' + j, apagando ? 0 : prende(l.t) * mix(l.k ? 0 : Math.max(0, 1 - p), 1, suave(1 - Math.min(1, Math.abs(p - l.t - 1))))); if (x > 0.002) L.push([j, x]); });
    return { v: s, luces: L, vivo: sigue || !!salto || q < 1 || dentro > 0 || prende(filas.length - 1) < 1 };
  }
  function cruza(a, b, h) { var giro = (((b.rum - a.rum) % 360) + 540) % 360 - 180; return { x: mix(a.x, b.x, h), y: mix(a.y, b.y, h), e: Math.exp(mix(Math.log(a.e), Math.log(b.e), h)), inc: mix(a.inc, b.inc, h), rum: a.rum + giro * h, py: mix(a.py, b.py, h) }; }
  /** Desde donde está hecha la imagen fija: así, al aparecer la ciudad encima, no se nota el cambio */
  function alta() { var c = JSON.parse(sec.getAttribute('data-cartel')), pc = matchMedia('(min-width: 760px)').matches, k = pc ? c.pc : c.m; return { x: k[0], y: k[1], e: k[2] * Math.max(W / k[4], H / k[5]), inc: 4, rum: k[3], py: 0.5 }; }

  function pon(n, x, y, e) { var t = e < 0.02 ? 'translate3d(-999px,-999px,0)' : 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + e.toFixed(3) + ')'; if (n.t !== t) { n.t = t; n.style.transform = t; } }
  function coloca(v) {
    var k = camara(v), p = pag, ocupado = [], aqui = p > 0.4 ? sitios[acota(Math.round(p), 1, filas.length) - 1] : null, piso = H - abajo;
    var orden = filas.map(function (_, i) { return i; }).sort(function (a, b) { return Math.abs(a + 1 - p) - Math.abs(b + 1 - p) || a - b; }); puestos = [];
    orden.forEach(function (i) {
      var n = nodos[i]; if (!n) return;
      var cerca = poco('c' + i, p > 0 ? suave(1 - Math.min(1, Math.abs(p - i - 1))) : 0), q = proyecta(k, sitios[i].x, sitios[i].y, cerca * TEJADO);
      // se encoge antes de llegar a un borde, al titular, a los botones o a otra foto: nunca se monta ni desaparece de golpe
      var e = mix(CHICA, 1.12, cerca), alto = q[1] - ALTO * e, techo = techoDe(q[0], p);
      e *= (q[2] > k.near * 1.5 ? 1 : 0) * entre(14, 44, q[0]) * entre(14, 44, W - q[0]) * entre(techo, techo + 26, alto) * entre(piso - 30, piso - 70, q[1]) * (prendidas[i] ? 1 : 0); var luce = e;
      if (aqui && cerca < 0.5 && Math.hypot(sitios[i].x - aqui.x, sitios[i].y - aqui.y) < 60) e = 0;
      var libre = 1; ocupado.forEach(function (o) { libre *= entre(HUECO - 3, HUECO + 3, Math.hypot(o[0] - q[0], o[1] - q[1])); }); e *= mix(libre, caben[i], reposo);
      var quiere = e; e = poco('m' + i, e); luce = poco('l' + i, luce); pon(n.l, q[0], q[1], luce); pon(n.m, q[0], q[1], e);
      if (e < 0.05) return; if (quiere > 0.05) ocupado.push([q[0], q[1]]); puestos.push([q[0], q[1] - ALTO * e + 27, i]);
    });
  }

  // ---- el hilo que pinta: solo se le pide otra imagen cuando ha acabado la anterior
  var hilo = null, va = false, lento = false, libre = false, toca = false, pend = 0, visible = true, dormido = false, espera = 0, vivo = false;
  function pide() { toca = true; if (!pend && va) pend = requestAnimationFrame(cuadro); }
  function cuadro(ms) {
    pend = 0; if (!va || dormido || !libre) return; // si aún pinta, sigue al avisar
    toca = false; var s = escena(ms); vivo = s.vivo; libre = false; hilo.postMessage({ m: 'escena', v: s.v, luces: s.luces });
  }
  function fuera() { va = false; clearInterval(espera); if (hilo) hilo.terminate(); hilo = null; sec.classList.remove('va-3d'); puestos = []; nodos.forEach(function (n) { if (n) { pon(n.l, 0, 0, 0); pon(n.m, 0, 0, 0); } }); }
  function abre() {
    if (hilo || !window.Worker || !window.OffscreenCanvas || !HTMLCanvasElement.prototype.transferControlToOffscreen || !window.DecompressionStream) return;
    var c = el('canvas'), o, v = alta(), n = 0; caja.textContent = ''; caja.appendChild(c); try { o = c.transferControlToOffscreen(); hilo = new Worker(sec.dataset.hilo); } catch (e) { return fuera(); }
    hilo.onerror = fuera;
    hilo.onmessage = function (ev) {
      var d = ev.data; if (!hilo) return;
      if (d.m === 'falla') fuera(); else if (d.m === 'llega') { lento = true; pide(); }
      else if (d.m === 'lista') { clearInterval(espera); va = libre = true; sec.classList.add('va-3d'); setTimeout(function () { t0 = llega = 0; antesMs = performance.now(); pide(); }, quieto ? 0 : 420); }
      else if (d.m === 'cuadro' && va) { libre = true; if (t0) coloca(d.v); if (toca || vivo || falta) { if (!pend) pend = requestAnimationFrame(cuadro); } }
    };
    hilo.postMessage({ m: 'abre', motor: sec.dataset.motor, datos: sec.dataset.bin, lienzo: o, W: W, H: H, dpr: window.devicePixelRatio || 1, quieto: false, nivel: window.OC_CIUDAD3D || '', origen: [0, 0], punto: [v.x, v.y], v: v, hs: corros(), luces: [], t: 1290, marcas: [] }, [o]);
    espera = setInterval(function () { if (!document.hidden && visible && ++n > 25) fuera(); }, 1000);
  }
  function duerme() { var z = document.hidden || !visible; if (z === dormido) return; dormido = z; if (hilo) hilo.postMessage({ m: z ? 'para' : 'sigue' }); if (!z) { libre = va; pide(); } }

  // ---- el dedo
  var anima = 0, destino = 0, tocado = -1e4;
  function aPagina(n, suaveSi) { pags.scrollTo({ left: n * pags.clientWidth, behavior: suaveSi && !quieto ? 'smooth' : 'instant' }); }
  function alPasar() {
    var x = pags.scrollLeft / (pags.clientWidth || 1), n = Math.round(x); pag = acota(x, 0, filas.length);
    tit.style.setProperty('--d', Math.min(1, pag).toFixed(3)); cinta.style.transform = 'scaleX(' + Math.max(0.02, pag / filas.length).toFixed(4) + ')';
    if (!quieto) paginas.forEach(function (a, i) { var d = x - i - 1; if (Math.abs(d) > 1.1) return; a.style.setProperty('--d', acota(d, -1, 1).toFixed(3)); });
    if (n !== nicho) marcaNicho(n); donde.style.opacity = acota(pag * 2.5 - 1.5, 0, 1).toFixed(2);
    flechas(); mandos.firstElementChild.disabled = n <= 0; mandos.lastElementChild.disabled = n >= filas.length; pide();
  }
  // las flechas, por encima del banco mientras se ve; si va dentro de la primera página, bajan con ella
  var subeN = 0;
  function flechas() { mandos.style.setProperty('--sube', (tiraEn.parentNode === sec ? subeN : (subeN && subeN + 20) * (1 - Math.min(1, pag))).toFixed(1) + 'px'); }
  var nicho = -1;
  function marcaNicho(n) {
    nicho = n; tira.forEach(function (b, i) { if (i === n - 1) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (n > 0) { donde.textContent = D.dias[dia].d; donde.appendChild(el('span')).textContent = n + ' de ' + filas.length; }
  }
  function vuela(n, foco) {
    if (apagando) return; destino = n; tocado = performance.now(); if (n === Math.round(pag)) { clearTimeout(anima); pags.classList.remove('se-va'); return; }
    pags.classList.add('se-va'); clearTimeout(anima); anima = setTimeout(function () { pideVuelo = true; aPagina(n); alPasar(); pags.classList.remove('se-va'); if (foco) paginas[n - 1].focus({ preventScroll: true }); }, quieto ? 0 : APAGA);
  }
  // tocar un medallón lleva derecho a su templo
  function alTocar(e) {
    if (e.target.closest('a, button') || apagando) return; var r = sec.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, m = null; puestos.forEach(function (q) { var d = Math.hypot(q[0] - x, q[1] - y); if (d < 44 && (!m || d < m[0])) m = [d, q[2]]; }); if (m) vuela(m[1] + 1);
  }
  function otroDia(n, e) {
    if (e) e.preventDefault(); if (n === dia) { if (!apagando) { clearTimeout(anima); pags.classList.remove('se-va'); } aPagina(0, true); return; } dia = n; marcaDia(true);
    // nada cambia de golpe: primero se apaga el que está y entonces entra el nuevo, con la cámara volando
    apagando = true; pags.classList.add('se-va'); pide(); clearTimeout(anima);
    anima = setTimeout(function () { apagando = false; vivos = {}; falta = false; pag = 0; monta(); aPagina(0); llega = 0; pideVuelo = true; if (hilo) hilo.postMessage({ m: 'corros', hs: corros() }); alPasar(); pags.classList.remove('se-va'); }, quieto ? 0 : APAGA + 40);
  }
  function marcaDia(mueve) {
    cirios.forEach(function (a, i) { if (i === dia) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var li = cirios[dia].parentNode, ul = li.parentNode; ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: mueve && !quieto ? 'smooth' : 'instant' });
  }
  function entra(url) { if (dentro) return; dentro = -1; pide(); umbral.classList.add('es-noche'); setTimeout(function () { location.href = url; }, BAJADA + 10); }

  addEventListener('pageshow', function (e) { if (!e.persisted) return; dentro = 0; umbral.classList.remove('es-noche'); pide(); });
  // al volver de una hermandad, donde estaba
  var vuelve = history.state && history.state.cv; if (vuelve && cirios[vuelve[0]]) dia = vuelve[0]; else vuelve = null;
  marcaDia(false);
  fetch(sec.dataset.ciudad).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    return (document.fonts ? document.fonts.load('100px Karantina', 'Aé') : Promise.resolve()).then(function () { return j; }, function () { return j; }); }).then(function (j) {
    D = j; monta(); sec.classList.add('es-viva'); mandos.hidden = false; if (vuelve) aPagina(Math.min(vuelve[1], filas.length)); alPasar();
    pags.addEventListener('scroll', alPasar, { passive: true }); pags.addEventListener('click', alTocar);
    mandos.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return;
      // si aún está pasando la anterior, se cuenta desde donde iba
      var ya = performance.now(), desde = ya - tocado < 700 ? destino : Math.round(pags.scrollLeft / pags.clientWidth); tocado = ya; destino = acota(desde + +b.dataset.paso, 0, filas.length); aPagina(destino, true); });
    cirios.forEach(function (a, i) { a.addEventListener('click', function (e) { otroDia(i, e); }); });
    document.addEventListener('visibilitychange', duerme);
    if (window.IntersectionObserver) new IntersectionObserver(function (l) { var u = l[l.length - 1]; visible = u.isIntersecting; sec.classList.toggle('se-ve', u.intersectionRatio > 0.3); duerme(); }, { threshold: [0, 0.3, 0.32] }).observe(sec);
    if (window.ResizeObserver) new ResizeObserver(function () { if (sec.clientWidth === W && sec.clientHeight === H) return; var n = Math.round(pag); encuadra(); nombres(); aPagina(n); if (hilo) hilo.postMessage({ m: 'mide', W: W, H: H, der: 0 }); pide(); }).observe(sec);
    // la ciudad, cuando la página ya está puesta: primero lo que se lee
    var ya = function () { (window.requestIdleCallback || setTimeout)(abre, { timeout: 1500 }); };
    if (navigator.connection && navigator.connection.saveData) return; if (document.readyState === 'complete') ya(); else addEventListener('load', ya);
  }).catch(function () { /* se queda la imagen fija, y los cirios llevan a la lista */ });
})();
