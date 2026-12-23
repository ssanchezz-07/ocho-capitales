/* Ocho Capitales · En la calle: plano propio con los recorridos oficiales y la posición estimada de cada cortejo.
   Sin librerías: el plano es SVG en metros (calles de OpenStreetMap simplificadas) y el movimiento usa muelles e inercia. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-calle]'); if (!sec) return;
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || sec).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || sec).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var svg = $('.oc-calle-svg'), mapa = $('[data-mapa]'), capa = document.createElement('div'), rango = $('[data-tiempo]'), hora = $('[data-hora]'), lista = $('[data-lista]');
  var fechas = {}; try { fechas = JSON.parse(sec.getAttribute('data-fechas')); } catch (e) { }
  // el SVG va dentro de una capa HTML, que es la que se desplaza y escala en caliente: si se transformara el propio SVG, el navegador
  // volvería a maquetar todos sus rótulos en cada fotograma (elige el tamaño de letra según la escala en pantalla)
  capa.className = 'oc-calle-capa'; svg.parentNode.insertBefore(capa, svg); capa.appendChild(svg);
  var D = null, dia = null, T = 0, vb = { x: 0, y: 0, w: 1000, h: 1000 }, capas = {}, yo = null, sel = null;
  var tres = null, ultMin = null, cortejoDe = {}, filaDe = {}, fichaDe = '', firmaLista = '', firmaFicha = ''; // lo último pintado, para no repetirlo en cada fotograma
  var el = function (t, a) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); return n; };
  // Encuadre de la foto en el punto redondo: el mismo foco (object-position) que su miniatura en el resto de la web
  var encuadre = function (h, r) {
    var d = 2 * r; if (!h.f || !h.ar) return { x: -r, y: -r, width: d, height: d };
    var f = String(h.f).split(' '), px = parseFloat(f[0]) / 100, py = parseFloat(f[1]) / 100, w = h.ar < 1 ? d : d * h.ar, hh = h.ar < 1 ? d / h.ar : d;
    return { x: +(-r - px * (w - d)).toFixed(2), y: +(-r - py * (hh - d)).toFixed(2), width: +w.toFixed(2), height: +hh.toFixed(2) };
  };
  var hhmm = function (m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); };
  var fHora = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), fDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }); // crearlos cuesta: una sola vez
  var ahoraMin = function () { var f = fHora.format(new Date()).split(':'); return +f[0] * 60 + +f[1]; };
  var hoyISO = function () { return fDia.format(new Date()); };
  var aLatLon = function (x, y) { return [D.origen[0] - y / D.ky, D.origen[1] + x / D.kx]; };

  // ---------- plano ----------
  function pathDe(lineas) { var d = ''; for (var i = 0; i < lineas.length; i++) { var l = lineas[i]; d += 'M' + l[0] + ' ' + l[1]; for (var j = 2; j < l.length; j += 2) d += 'L' + l[j] + ' ' + l[j + 1]; } return d; }
  function dibujarPlano() {
    svg.textContent = '';
    var defs = el('defs', {});
    var f = el('filter', { id: 'oc-brillo', x: '-50%', y: '-50%', width: '200%', height: '200%' }); f.appendChild(el('feGaussianBlur', { stdDeviation: '6' })); defs.appendChild(f);
    svg.appendChild(defs);
    capas.mundo = el('g', { 'class': 'oc-c-mundo' }); svg.appendChild(capas.mundo);
    // Lo fijo (agua, plazas, calles, templos) va en una capa de fondo aparte y más grande que la vista: al arrastrar o pellizcar
    // la desliza el navegador sin repintarla, y se vuelve a pintar al parar o al acercarse a su borde (moverFondo).
    if (!fondo) {
      fondo = el('svg', { 'class': 'oc-calle-fondo', 'aria-hidden': 'true', focusable: 'false' }); fondo.style.cssText = 'display:block;position:absolute;left:-25%;top:-25%;width:150%;height:150%;pointer-events:none;transform-origin:0 0;will-change:transform;contain:strict'; mapa.insertBefore(fondo, capa);
      // en canvas si se puede (Safari repinta un SVG entero cada vez que cambia su escala; un canvas se escala como imagen), pintado en otro
      // hilo (OCPlanoLuz.Fondo, plano-pintor.js): el SVG se queda oculto, como fuente de los trazados y de los colores del CSS
      if (typeof Path2D === 'function' && window.OCPlanoLuz) { cajaCv = document.createElement('div'); cajaCv.setAttribute('aria-hidden', 'true'); cajaCv.style.cssText = 'position:absolute;left:-25%;top:-25%;width:150%;height:150%;pointer-events:none;contain:layout style'; mapa.insertBefore(cajaCv, capa); fondo.style.display = 'none'; }
    }
    if (fondoCv) fondoCv.soltar(); fondoCv = null;
    fondo.textContent = ''; fondoVb = null;
    var base = el('g', { 'class': 'oc-c-mundo' }); fondo.appendChild(base);
    // Fondo fiel (si el plano lo trae, tools/itinerarios/fondo-osm.mjs): agua, ríos, costa, playas, parques y plazas debajo de las calles
    var A = D.areas || {}, poli = function (ls) { var d = ''; (ls || []).forEach(function (l) { d += pathDe([l]) + 'Z'; }); return d; };
    // el mar: cada pieza es [borde, hueco, hueco…]; con evenodd la tierra queda recortada
    var mar = ''; (A.mar || []).forEach(function (z) { mar += poli(z); });
    [['oc-c-mar', mar], ['oc-c-agua', poli(A.agua)], ['oc-c-playa', poli(A.playas)], ['oc-c-parque', poli(A.parques)], ['oc-c-plaza', poli(A.plazas)], ['oc-c-rio', D.rios ? pathDe(D.rios) : ''], ['oc-c-costa', D.costa ? pathDe(D.costa) : '']]
      .forEach(function (c) { if (c[1]) base.appendChild(el('path', { 'class': c[0], d: c[1] })); });
    // las calles menores llegan ya como trazado, por celdas de 1 km (build.mjs, celdasCalles); entran tras el primer fotograma
    var gCalles = el('g', {}); base.appendChild(gCalles);
    base.appendChild(el('path', { 'class': 'oc-c-princ', d: pathDe(D.principales) }));
    requestAnimationFrame(function () { setTimeout(function () { var fr = document.createDocumentFragment(); (D.calles || []).concat(D.callesFuera || []).forEach(function (d) { fr.appendChild(el('path', { 'class': 'oc-c-calles', d: typeof d === 'string' ? d : pathDe([d]) })); }); gCalles.appendChild(fr); if (cajaCv) { crearFondoCv(); if (vbC) moverFondo(); } }, 0); });
    // templos y casas hermandad, como edificios encima de las calles (sus nombres los rotula el plano)
    if (A.edificios) { base.appendChild(el('path', { 'class': 'oc-c-templo', d: poli(A.edificios.filter(function (e) { return e.c === 'templo'; }).map(function (e) { return e.p; })) })); base.appendChild(el('path', { 'class': 'oc-c-casa', d: poli(A.edificios.filter(function (e) { return e.c === 'casa'; }).map(function (e) { return e.p; })) })); }
    // nombres de calles e iglesias: se repintan al mover el plano (tamaño fijo en pantalla, sin solaparse)
    // el recorrido de la hermandad elegida (OCRutas, en site.js)
    capas.rutas = el('g', { 'class': 'oc-c-rutas' }); capas.mundo.appendChild(capas.rutas);
    capas.sentido = el('g', { 'class': 'oc-c-sentido', 'aria-hidden': 'true' }); capas.mundo.appendChild(capas.sentido);
    // los nombres, encima de los recorridos: son justo los de las calles por las que pasan
    capas.nombres = el('g', { 'class': 'oc-c-nombres', 'aria-hidden': 'true' }); capas.mundo.appendChild(capas.nombres);
    capas.cortejos = el('g', { 'class': 'oc-c-cortejos' }); capas.mundo.appendChild(capas.cortejos);
    capas.guias = el('g', { 'class': 'oc-c-guias' }); capas.mundo.appendChild(capas.guias);
    capas.marcas = el('g', { 'class': 'oc-c-marcas' }); capas.mundo.appendChild(capas.marcas);
    capas.yo = el('g', { 'class': 'oc-c-yo' }); capas.mundo.appendChild(capas.yo);
  }
  // metros por píxel: las marcas se dibujan a tamaño de pantalla, sea cual sea el zoom
  var Z = 1;
  // límites del plano: el centro de la vista no puede salir de la ciudad dibujada (no se «pierde» el plano)
  var lim = null;
  function calcularLimites() {
    if (D.lim) { lim = D.lim; return; }
    var a = [Infinity, Infinity, -Infinity, -Infinity];
    [D.calles, D.principales].forEach(function (ls) { ls.forEach(function (l) { for (var i = 0; i < l.length; i += 2) { if (l[i] < a[0]) a[0] = l[i]; if (l[i + 1] < a[1]) a[1] = l[i + 1]; if (l[i] > a[2]) a[2] = l[i]; if (l[i + 1] > a[3]) a[3] = l[i + 1]; } }); });
    lim = a;
  }
  // Vista «en caliente»: mientras se arrastra, se pellizca, se gira la rueda o dura una animación, el plano NO se vuelve a pintar
  // en cada fotograma (era lo que hacía lento el zoom: viewBox nuevo, rótulos rehechos y medidas forzadas en cada paso). El SVG
  // (rutas, rótulos, medallones) es, como el fondo, un 50 % mayor que la vista: se desplaza y escala con transform desde la vista
  // ya pintada (lo hace la GPU) y solo los medallones se recolocan a su tamaño de pantalla. Al parar (140 ms), o si se vería su
  // borde, se fija la vista y se pinta nítida una vez.
  var vbC = null, tVista = 0;
  function ampliada(v) { return { x: v.x - v.w / 4, y: v.y - v.h / 4, w: v.w * 1.5, h: v.h * 1.5 }; }
  // transform que lleva una capa pintada con la vista ampliada «a» (W·1.5 × H·1.5 px, en -25 %) a la vista actual; null si no cubre
  function encaje(a, W, H, kMax) {
    var px = W / vb.w, k = a.w / 1.5 / vb.w, tx = (a.x - vb.x) * px + W / 4, ty = (a.y - vb.y) * px + H / 4;
    var x0 = tx - W / 4, y0 = ty - H / 4, x1 = x0 + 1.5 * W * k, y1 = y0 + 1.5 * H * k;
    // si ya no cubre la vista entera (nunca asoma morado vacío, Pablo 8-nov) o se ha escalado mucho, se pinta ya
    if (k < 0.5 || k > kMax || x0 > 0 || y0 > 0 || x1 < W || y1 < H) return null;
    return 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
  }
  // con mar (Cádiz, Málaga, Huelva y Almería), la vista no pasa de donde llega dibujado (1,4 km más allá de lim): más lejos se vería cortado en recto
  function cajaMar() { return lim && D && D.areas && D.areas.mar ? [lim[0] - 1400, lim[1] - 1400, lim[2] + 1400, lim[3] + 1400] : null; }
  function anchoMax() { var b = cajaMar(); return b ? Math.min(30000, b[2] - b[0], (b[3] - b[1]) * vb.w / vb.h) : 30000; }
  function dentro(v, l, a, b) { return l >= b - a ? (a + b - l) / 2 : Math.min(Math.max(v, a), b - l); }
  function aplicarVista(fijar) {
    if (tres) return;
    var bm = cajaMar();
    if (bm) { vb.x = dentro(vb.x, vb.w, bm[0], bm[2]); vb.y = dentro(vb.y, vb.h, bm[1], bm[3]); }
    else if (lim) { var cx = Math.min(Math.max(vb.x + vb.w / 2, lim[0]), lim[2]), cy = Math.min(Math.max(vb.y + vb.h / 2, lim[1]), lim[3]); vb.x = cx - vb.w / 2; vb.y = cy - vb.h / 2; }
    var t = tamMapa(), W = Math.max(1, t[0]), H = Math.max(1, t[1]); Z = vb.w / W;
    var tr = !fijar && vbC && !calm ? encaje(ampliada(vbC), W, H, 2.5) : null;
    if (!tr) return fijarVista();
    capa.style.transform = tr;
    moverFondo();
    if (D && dia) colocarMarcas();
    clearTimeout(tVista); tVista = setTimeout(fijarVista, 140);
  }
  function fijarVista() {
    clearTimeout(tVista); if (tres) return;
    vbC = { x: vb.x, y: vb.y, w: vb.w, h: vb.h }; var a = ampliada(vbC);
    svg.setAttribute('viewBox', a.x + ' ' + a.y + ' ' + a.w + ' ' + a.h); capa.style.transform = '';
    moverFondo();
    if (D && dia) colocarMarcas();
    colocarSentido();
    // los rótulos, en el mismo fotograma que el viewBox nuevo (si no, se verían un instante a la escala anterior)
    if (nombresPend) { cancelAnimationFrame(nombresPend); nombresPend = 0; }
    clearTimeout(tNombres); zNombres = Z; pintarNombres();
  }
  // posición del plano en pantalla (el contenedor, que no se transforma), guardada: medirla en cada evento forzaba la maqueta
  var rS = null;
  function rectSvg() {
    if (rS) return rS; var r = mapa.getBoundingClientRect();
    if (r.width) rS = { left: r.left, top: r.top, width: r.width, height: r.height }; return r;
  }
  window.addEventListener('scroll', function () { rS = null; }, { passive: true, capture: true });
  // Capa de fondo: pintada con la vista fondoVb (la de entonces más un 25 % por cada lado). Mientras la vista cambia poco solo se
  // desplaza y escala; se repinta 140 ms después del último cambio, o al momento si se vería su borde o perdería nitidez.
  var fondo = null, cajaCv = null, fondoCv = null, fondoVb = null, tFondo = 0, tam = null;
  function tamMapa() { if (tam) return tam; var t = [mapa.clientWidth, mapa.clientHeight]; if (t[0]) tam = t; return t; } // sin guardar mientras mida 0 (oculto)
  window.addEventListener('resize', function () { tam = null; fondoVb = null; rS = null; if (fondoCv) requestAnimationFrame(function () { if (vbC) moverFondo(); }); }); // el canvas no se reajusta solo, como el SVG
  function fijarFondo() {
    clearTimeout(tFondo); if (!fondo) return;
    fondoVb = ampliada(vb);
    fondo.setAttribute('viewBox', fondoVb.x + ' ' + fondoVb.y + ' ' + fondoVb.w + ' ' + fondoVb.h); fondo.style.transform = '';
  }
  // el fondo en canvas: los trazados del SVG oculto, con sus colores y grosores del CSS
  function crearFondoCv() {
    var ts = Array.prototype.map.call(fondo.querySelectorAll('path'), function (n) {
      var c = n.getAttribute('class') || '';
      return { el: n, d: n.getAttribute('d') || '', orilla: c === 'oc-c-mar' ? OCPlanoLuz.orilla(D.areas.mar) : '', capa: c === 'oc-c-calles' ? 1 : /oc-c-princ|oc-c-templo|oc-c-casa/.test(c) ? 2 : 0 };
    }).filter(function (q) { return q.d; });
    fondoCv = OCPlanoLuz.Fondo({ padre: cajaCv, antes: null, trazos: ts, arriba: true, calm: calm, limites: function () { return cajaMar() || lim || [vb.x, vb.y, vb.x + vb.w, vb.y + vb.h]; } });
  }
  function moverFondoCv() {
    var t = tamMapa(), v = { x: vb.x, y: vb.y, w: vb.w, h: vb.h }; if (!t[0] || !t[1]) return;
    fondoCv.colocar(v, v, t[0], t[1]); clearTimeout(tFondo);
    // si lo pintado ya no cubre la vista entera, o se ha escalado mucho, se encarga ya; si no, al parar
    if (!fondoVb || !encaje(fondoVb, t[0], t[1], 4)) pedirFondoCv(); else tFondo = setTimeout(pedirFondoCv, 140);
  }
  function pedirFondoCv() { clearTimeout(tFondo); if (!fondoCv) return; fondoVb = ampliada(vb); fondoCv.pedir({ x: vb.x, y: vb.y, w: vb.w, h: vb.h }); }
  function moverFondo() {
    if (!fondo || tres) return;
    if (cajaCv) { if (fondoCv) moverFondoCv(); return; }
    if (!fondoVb) return fijarFondo();
    // si la capa ya no cubre la vista entera, o se ha escalado mucho, se repinta ya
    var t = tamMapa(), tr = encaje(fondoVb, t[0], t[1], 4); if (!tr) return fijarFondo();
    fondo.style.transform = tr;
    clearTimeout(tFondo); tFondo = setTimeout(fijarFondo, 140);
  }
  // ---------- rótulos de calles e iglesias ----------
  // Cada etiqueta [x, y, ángulo, nombre, rango, largo en m] se coloca si cabe en su calle y no pisa a otra ya colocada.
  // Rango 1 (calles del recorrido y arterias) desde lejos; 2 y 3 (calles menores) al acercar. Las iglesias, muy cerca.
  var nombresPend = 0, posMarcas = [];
  // al arrastrar sin cambiar la escala, los rótulos ya puestos se mueven con el plano: se recolocan cuando se para (120 ms)
  var zNombres = 0, tNombres = 0;
  function pedirNombres() {
    clearTimeout(tNombres);
    if (zNombres === Z && Object.keys(punteros).length) { tNombres = setTimeout(pedirNombres, 120); return; }
    if (nombresPend) return; nombresPend = requestAnimationFrame(function () { nombresPend = 0; zNombres = Z; pintarNombres(); });
  }
  var tapas = [];
  // los números de «Tu ruta de penitencia», para que ningún nombre los tape
  function cajasParada() { return (mia ? mia.paradas : []).map(function (p) { var q = tres ? tres.pos(p.c.x, p.c.y) : [(p.c.x - vb.x) / Z, (p.c.y - vb.y) / Z]; return [q[0], q[1], 15, 15]; }); }
  function medirTapas() {
    var rm = mapa.getBoundingClientRect(); tapas = [];
    mapa.querySelectorAll('.oc-calle-leyenda, .oc-calle-osm, .oc-calle-ctl').forEach(function (n) {
      if (n.hidden) return; var r = n.getBoundingClientRect(); if (!r.width) return;
      // la columna de controles guarda sitio para uno más debajo (el botón de erCuñao se coloca ahí con el plano a la vista)
      var extra = n.classList.contains('oc-calle-ctl') ? 52 : 0;
      tapas.push([r.left - rm.left + r.width / 2, r.top - rm.top + (r.height + extra) / 2, r.width / 2 + 4, (r.height + extra) / 2 + 2]);
    });
  }
  window.addEventListener('resize', function () { requestAnimationFrame(function () { medirTapas(); pedirNombres(); }); });
  function pintarNombres() {
    var g = capas.nombres; if (!g || !D) return;
    if (tres) return nombres3d(g);
    g.textContent = '';
    var tm = tamMapa(), W = tm[0], H = tm[1], rMax = Z < 1.9 ? 3 : Z < 4.2 ? 2 : Z < 14 ? 1 : 0;
    var cajas = [], puestas = 0, frag = document.createDocumentFragment();
    // los medallones, sus nombres y los botones del plano no se tapan con rótulos
    posMarcas.forEach(function (p) { var x = (p[0] - vb.x) / Z, y = (p[1] - vb.y) / Z, c = p[2].caja; cajas.push([x, y, 26, 26]); if (c) cajas.push([x + c[0], y + c[1], c[2], c[3]]); });
    // ni debajo de los controles (derecha), de la leyenda ni del crédito del plano; se miden al cambiar de jornada o de tamaño
    if (!tapas.length) cajas.push([W - 34, 126, 36, 136]);
    tapas.concat(cajasParada()).forEach(function (c) { cajas.push(c); });
    var cabe = function (cx, cy, w, h, ang) {
      var r = ang * Math.PI / 180, hw = (Math.abs(Math.cos(r)) * w + Math.abs(Math.sin(r)) * h) / 2, hh = (Math.abs(Math.sin(r)) * w + Math.abs(Math.cos(r)) * h) / 2;
      if (cx - hw < 2 || cx + hw > W - 2 || cy - hh < 2 || cy + hh > H - 2) return false; // nada de letras cortadas en el borde del plano
      for (var i = 0; i < cajas.length; i++) { var c = cajas[i]; if (Math.abs(c[0] - cx) < c[2] + hw && Math.abs(c[1] - cy) < c[3] + hh) return false; }
      cajas.push([cx, cy, hw, hh]); return true;
    };
    var poner = function (clase, x, y, ang, txt) {
      var t = el('text', { 'class': clase, transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ang + ') scale(' + Z.toFixed(3) + ')' }); t.textContent = txt; frag.appendChild(t);
    };
    // nombres del mar y de los ríos, antes que los de las calles
    if (window.OCPlanoLuz && Z < 26) ((D.areas || {}).nombres || []).forEach(function (n) {
      var q = n.q || (n.q = { l: n[1], w: n[0].length * 9 + 8 }), p = window.OCPlanoLuz.sitio(q, vb, Z, [6, 6, W - 6, H - 6], cajas); if (!p) return;
      cajas.push([(p[0] - vb.x) / Z, (p[1] - vb.y) / Z, p.hw, p.hh]); poner('oc-pl-agua-n', p[0], p[1], p[2], n[0]);
    });
    // iglesias: cruz de tamaño fijo y, muy cerca, su nombre
    (D.templos || []).forEach(function (t) {
      var sx = (t.x - vb.x) / Z, sy = (t.y - vb.y) / Z; if (sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30 || Z > 14) return;
      var gl = el('path', { 'class': 'oc-c-cruz-templo', d: 'M0 -6V6M-4 -2H4', transform: 'translate(' + t.x + ' ' + t.y + ') scale(' + Z.toFixed(3) + ')' }); frag.appendChild(gl);
      if (Z < 1.7 && t.n && cabe(sx, sy + 14, t.n.length * 5.4 + 8, 12, 0)) poner('oc-c-nombre-templo', t.x, t.y + 14 * Z, 0, t.n);
    });
    var E = D.etiquetas || [];
    for (var i = 0; i < E.length && puestas < 110; i++) {
      var e = E[i]; if (e[4] > rMax) continue;
      var sx = (e[0] - vb.x) / Z, sy = (e[1] - vb.y) / Z; if (sx < -50 || sx > W + 50 || sy < -20 || sy > H + 20) continue;
      var w = e[3].length * 5.5 + 10; if (e[5] / Z < w * 0.85) continue; // la calle, a esta escala, es más corta que su nombre
      if (!cabe(sx, sy, w, 12, e[2])) continue;
      poner('oc-c-nombre-calle r' + e[4], e[0], e[1], e[2], e[3]); puestas++;
    }
    g.appendChild(frag);
  }
  // Salida extraordinaria sola en su jornada, o la hermandad elegida: un filo oscuro bajo el trazo (se lee sobre el plano sin sombras, que repintaban caro),
  // flechas de sentido discretas y un punto sobrio en los lugares del itinerario oficial con hora fija: su templo (salida y entrada)
  // y el templo del final de la ida (el acto). Las flechas se reparten a distancia fija en pantalla: se recolocan al fijar la vista.
  var sentido = null;
  function adornar(h) {
    sentido = null; $$('.oc-c-ruta-filo').forEach(function (n) { n.remove(); }); if (capas.sentido) capas.sentido.textContent = ''; if (!h) { if (tres) fijos3d(null); return; }
    $$('.oc-c-ruta.is-sola:not(.is-aprox):not(.is-estimado), .oc-c-ruta.is-sel:not(.is-aprox):not(.is-estimado)').forEach(function (r) { var f = r.cloneNode(false); f.setAttribute('class', r.getAttribute('class').replace('oc-c-ruta', 'oc-c-ruta-filo')); f.removeAttribute('data-s'); capas.rutas.insertBefore(f, capas.rutas.firstChild); });
    var pts = h.t.paso || h.t.cruz, ida = [], vuelta = [];
    pts.forEach(function (p) { (p[7] ? vuelta : ida).push(p); });
    if (!ida.length) return;
    if (vuelta.length) vuelta.unshift(ida[ida.length - 1]); vuelta.reg = true;
    if (tres) fijos3d(h); sentido = { col: h.x && delDia().length === 1 ? '' : h.hc, tramos: [ida, vuelta], puntos: [ida[0], ida[ida.length - 1]] };
    colocarSentido();
  }
  function colocarSentido() {
    var g = capas.sentido; if (!g) return; g.textContent = ''; if (!sentido || tres) return;
    if (sentido.col) g.style.setProperty('--hc', sentido.col); else g.style.removeProperty('--hc');
    var paso = 170 * Z, fr = document.createDocumentFragment();
    sentido.tramos.forEach(function (ls) {
      var acum = paso / 2;
      for (var i = 1; i < ls.length; i++) {
        var a = ls[i - 1], b = ls[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (!d) continue;
        for (; acum <= d; acum += paso) fr.appendChild(el('path', { 'class': 'oc-c-flecha' + (ls.reg ? ' is-regreso' : ''), d: 'M-4.6 -5.2L5.2 0L-4.6 5.2L-2.2 0Z', transform: 'translate(' + (a[0] + dx * acum / d).toFixed(1) + ' ' + (a[1] + dy * acum / d).toFixed(1) + ') rotate(' + Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + ') scale(' + Z.toFixed(3) + ')' }));
        acum -= d;
      }
    });
    sentido.puntos.forEach(function (p) { fr.appendChild(el('circle', { 'class': 'oc-c-hito', cx: p[0], cy: p[1], r: (5 * Z).toFixed(2) })); });
    g.appendChild(fr);
  }
  // Huecos de la pantalla tapados por los controles (derecha) y por el reloj (abajo): lo encuadrado queda a la vista
  // El reloj se mide: en pantallas anchas ocupa unos 150 px del plano y el medallón (con su nombre, ~44 px) quedaba debajo.
  var relojEl = sec.querySelector('.oc-calle-reloj');
  var cabecera = document.querySelector('.oc-header');
  function altoCab() { return cabecera ? Math.round(cabecera.getBoundingClientRect().height) : 0; }
  // En el móvil, con la ficha abierta el plano sube hasta debajo de la cabecera (abrir): lo que se ve va de ahí al reloj, que se pone sobre la ficha
  function margenes() {
    var hoja = sel && tamMapa()[0] < 600 && !ficha.hidden && ficha.querySelector('.oc-sheet-panel');
    if (hoja) { var fin = window.innerHeight - hoja.offsetHeight - 10 - (relojEl && !relojEl.hidden ? relojEl.offsetHeight : 0), tapa = altoCab() + mapa.clientHeight - fin; return { arriba: 44, abajo: Math.max(20, Math.min(tapa + 16, mapa.clientHeight - 170)), izq: 24, der: 68 }; }
    var ancho = tamMapa()[0] < 600, bajo = !ancho && mapa.clientHeight < 340, abajo = ancho ? (sel ? Math.round(window.innerHeight * 0.42) : 84) : bajo ? 30 : 96;
    if (relojEl && !relojEl.hidden) { var rm = mapa.getBoundingClientRect(), rr = relojEl.getBoundingClientRect(); if (rr.height && rr.top < rm.bottom && rr.top > rm.top + rm.height / 2) abajo = Math.max(abajo, Math.min(Math.round(rm.bottom - rr.top) + 44, Math.round(rm.height * 0.35))); } // solo si está abajo (con la ficha, en tableta, sube)
    return { arriba: ancho ? 84 : bajo ? 62 : 44, abajo: abajo, izq: ancho ? 30 : 40, der: !ancho && sel ? 400 : 68 };
  }
  function encuadrar(xs, ys, animar) {
    if (tres) { var g = margenes(); g.arriba += 44; g.der += 14; g.izq += 8; return tres.encuadra(xs, ys, g, animar && !calm ? 900 : 0); } // el medallón va por encima de su sitio
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var m = margenes(), W = Math.max(1, mapa.clientWidth), H = Math.max(1, mapa.clientHeight), iw = Math.max(80, W - m.izq - m.der), ih = Math.max(80, H - m.arriba - m.abajo);
    var esc = Math.max(Math.max(x1 - x0, 300) / iw, Math.max(y1 - y0, 300) / ih) * 1.06; // metros por píxel
    var w = W * esc, h = H * esc, cx = (x0 + x1) / 2 - (m.izq - m.der) / 2 * esc, cy = (y0 + y1) / 2 - (m.arriba - m.abajo) / 2 * esc;
    var obj = { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    if (!animar || calm) { vb = obj; aplicarVista(true); return; }
    var de = { x: vb.x, y: vb.y, w: vb.w, h: vb.h }, t0 = performance.now();
    (function paso(t) { if (tres) return; var k = Math.max(0, Math.min(1, (t - t0) / 520)), e = 1 - Math.pow(1 - k, 3); for (var p in obj) vb[p] = de[p] + (obj[p] - de[p]) * e; aplicarVista(); if (k < 1) requestAnimationFrame(paso); })(t0);
  }

  // ---------- gestos: arrastrar con inercia, rueda y pellizco anclados al dedo ----------
  var punteros = {}, vel = { x: 0, y: 0 }, ultimo = null, inercia = 0, inicio = null, movido = false, finArrastre = 0, toque = null, gira = false;
  function aMundo(cx, cy) { var r = rectSvg(); if (tres) return { x: cx - r.left, y: cy - r.top }; // en 3D, el punto de la pantalla
    return { x: vb.x + (cx - r.left) / r.width * vb.w, y: vb.y + (cy - r.top) / r.height * vb.h }; }
  function zoomEn(px, py, f) { if (tres) return; var w = Math.min(Math.max(vb.w * f, 150), anchoMax()), k = w / vb.w; vb.x = px - (px - vb.x) * k; vb.y = py - (py - vb.y) * k; vb.w = w; vb.h = vb.h * k; aplicarVista(); }
  function zoomAnimado(px, py, f) {
    if (tres) return tres.zoom(1 / f, px, py);
    if (calm) return zoomEn(px, py, f);
    var de = vb.w, t0 = performance.now();
    (function p(t) { if (tres) return; var k = Math.max(0, Math.min(1, (t - t0) / 260)), e = 1 - Math.pow(1 - k, 3), w = de * (1 + (f - 1) * e); zoomEn(px, py, w / vb.w); if (k < 1) requestAnimationFrame(p); })(t0);
  }
  // El plano no se captura al tocar: hasta que el dedo se mueve 6 px es un toque (y llega a la marca que haya debajo).
  svg.addEventListener('pointerdown', function (e) {
    cancelAnimationFrame(inercia); rueda = null; punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(punteros).length === 1) { gira = !!tres && (e.button === 2 || e.shiftKey); inicio = { x: e.clientX, y: e.clientY }; movido = false; }
    else { movido = aMano = true; Object.keys(punteros).forEach(function (id) { try { svg.setPointerCapture(+id); } catch (er) { } }); }
    ultimo = { t: performance.now(), x: e.clientX, y: e.clientY }; vel = { x: 0, y: 0 };
  });
  svg.addEventListener('pointermove', function (e) {
    if (!punteros[e.pointerId]) return;
    var ids = Object.keys(punteros), r = rectSvg(), s = vb.w / r.width;
    if (ids.length === 1) {
      if (!movido) { if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 6) return; movido = aMano = true; try { svg.setPointerCapture(e.pointerId); } catch (er) { } svg.classList.add('is-arrastrando'); }
      var p = punteros[e.pointerId], dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (tres) { if (gira) tres.gira(dx * 0.3, true); else tres.arrastra(p.x - r.left, p.y - r.top, e.clientX - r.left, e.clientY - r.top); }
      else { vb.x -= dx * s; vb.y -= dy * s; aplicarVista(); }
      var now = performance.now(), dt = Math.max(1, now - ultimo.t); vel = { x: dx / dt, y: dy / dt }; ultimo = { t: now, x: e.clientX, y: e.clientY };
    } else if (ids.length === 2) {
      var o = punteros[ids[0] == e.pointerId ? ids[1] : ids[0]], a = punteros[e.pointerId];
      var d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      if (d0 > 0 && d1 > 0 && tres) { var gi = Math.atan2(e.clientY - o.y, e.clientX - o.x) - Math.atan2(a.y - o.y, a.x - o.x); gi = Math.atan2(Math.sin(gi), Math.cos(gi)) * 180 / Math.PI; tres.pellizca(d1 / d0, gi, (a.x + o.x) / 2 - r.left, (a.y + o.y) / 2 - r.top, (e.clientX + o.x) / 2 - r.left, (e.clientY + o.y) / 2 - r.top); }
      else if (d0 > 0) { var c = aMundo((e.clientX + o.x) / 2, (e.clientY + o.y) / 2); zoomEn(c.x, c.y, d0 / d1); }
    }
    punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
  });
  function soltar(e) {
    delete punteros[e.pointerId];
    svg.classList.remove('is-arrastrando');
    if (movido) finArrastre = performance.now();
    else if (e.type === 'pointerup' && !e.target.closest('.oc-c-marca')) {
      // el nombre también es de la cofradía: se abre aunque el dedo caiga entre dos letras
      var rn = rectSvg(), nx = e.clientX - rn.left, ny = e.clientY - rn.top, suya = posMarcas.filter(function (p) { var c = p[2].caja; return c && Math.abs((p[0] - vb.x) / Z + c[0] - nx) < c[2] + 3 && Math.abs((p[1] - vb.y) / Z + c[1] - ny) < c[3] + 6; })[0];
      if (suya) { toque = null; return abrir(suya[2]); }
      // doble toque en el plano: acercar ahí (como en Mapas)
      var ahora = performance.now();
      if (toque && ahora - toque.t < 320 && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 30) { var c = aMundo(e.clientX, e.clientY); zoomAnimado(c.x, c.y, 0.5); toque = null; }
      else toque = { t: ahora, x: e.clientX, y: e.clientY };
    }
    if (Object.keys(punteros).length || calm || !movido || gira) return;
    var r = rectSvg(), s = vb.w / r.width, vx = vel.x * 16, vy = vel.y * 16;
    if (Math.hypot(vx, vy) < 2) return;
    (function des() { vx *= 0.92; vy *= 0.92; if (tres) tres.arrastra(r.width / 2, r.height / 2, r.width / 2 + vx, r.height / 2 + vy); else { vb.x -= vx * s; vb.y -= vy * s; aplicarVista(); } if (Math.hypot(vx, vy) > 0.3) inercia = requestAnimationFrame(des); })();
  }
  svg.addEventListener('pointerup', soltar); svg.addEventListener('pointercancel', soltar);
  // rueda suave: cada golpe fija un ancho objetivo y la vista se acerca a él en unos fotogramas, anclada al punto bajo el cursor
  // (antes cada golpe era un salto seco). Con «menos movimiento», salto directo.
  var rueda = null;
  svg.addEventListener('wheel', function (e) {
    e.preventDefault(); cancelAnimationFrame(inercia); aMano = true;
    var c = aMundo(e.clientX, e.clientY), d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
    if (tres) return tres.zoom(Math.exp(-d * 0.0016), c.x, c.y);
    var w = Math.min(Math.max((rueda ? rueda.w : vb.w) * Math.exp(d * 0.0016), 150), anchoMax());
    if (calm) return zoomEn(c.x, c.y, w / vb.w);
    var nueva = !rueda; rueda = { w: w, x: c.x, y: c.y };
    if (nueva) requestAnimationFrame(function paso() {
      if (!rueda || tres) { rueda = null; return; } var f = Math.pow(rueda.w / vb.w, 0.35);
      if (Math.abs(f - 1) < 0.003) { zoomEn(rueda.x, rueda.y, rueda.w / vb.w); rueda = null; return; }
      zoomEn(rueda.x, rueda.y, f); requestAnimationFrame(paso);
    });
  }, { passive: false });
  svg.addEventListener('contextmenu', function (e) { if (tres) e.preventDefault(); }); // con el botón derecho (o Mayúsculas) se gira
  svg.addEventListener('dblclick', function (e) { e.preventDefault(); });
  $$('[data-zoom]').forEach(function (b) { b.addEventListener('click', function () { aMano = true; var f = b.getAttribute('data-zoom') === '1' ? 0.6 : 1.6; if (tres) tres.zoom(1 / f); else zoomAnimado(vb.x + vb.w / 2, vb.y + vb.h / 2, f); }); });
  // botón «encuadrar»: vuelve a ver todos los recorridos de la jornada
  var bEnc = $('[data-encuadrar]'); if (bEnc) bEnc.addEventListener('click', function () { aMano = false; encuadrarDia(true); });

  // ---------- tiempo y posiciones ----------
  function enTramo(pts, t) {
    if (!pts || !pts.length) return null;
    if (t < pts[0][2]) return { x: pts[0][0], y: pts[0][1], i: 0, estado: 'antes' };
    var n = pts.length - 1;
    if (t >= pts[n][2]) return { x: pts[n][0], y: pts[n][1], i: n, estado: 'despues' };
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[i + 1];
      if (t >= a[2] && t <= b[2]) { var k = b[2] === a[2] ? 0 : (t - a[2]) / (b[2] - a[2]); return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, i: i, estado: 'calle' }; }
    }
    return null;
  }
  // La hora de salida de la cofradía es la de su cruz de guía, la de la ficha. El paso sale después: «Sale a las» daba la del
  // paso (Vera Cruz y Oración de Huelva, «19:55», cuando la cruz sale a las 19:10; 30-nov).
  function salidaDe(h) {
    var c = h.t.cruz, p = h.t.paso || c;
    return c && c.length && c[0][2] < p[0][2] ? c[0][2] : p[0][2];
  }
  // «Por Salida» o «Por Entrada» no se dice: la lista y la ficha dicen «Saliendo de su templo» o «Entrando en su templo»
  // «SALIDA (COLEGIO)» y parecidos (Jaén): se lee «Salida (colegio)»
  function salidaDesde(lugar) { var m = /^salida\s*\((.+)\)$/i.exec(lugar); return m ? '(' + (m[1] === m[1].toUpperCase() ? m[1].toLowerCase() : m[1]) + ')' : ''; }
  function porDonde(lugar) { return /^salida$/i.test(lugar) ? 'Saliendo de su templo' : salidaDesde(lugar) ? 'Saliendo ' + salidaDesde(lugar) : /^(entrada|recogida)$/i.test(lugar) ? 'Entrando en su templo' : null; }
  // de dónde sale: el lugar de quien sale primero (la cruz de guía puede salir del templo y el paso de otro sitio: la Sentencia de Jaén)
  function sitioSalida(h) {
    var p = h.t.paso || h.t.cruz, l = (salidaDe(h) < p[0][2] ? h.t.cruz : p)[0][3];
    return salidaDesde(l) || 'de ' + l.toLowerCase().replace(/^salida$/, 'su templo');
  }
  // la cruz de guía ya está en la calle y el paso aún no ha salido
  function soloCruz(h, t) { return !!(h.t.cruz && h.t.paso && t >= h.t.cruz[0][2] && t < h.t.paso[0][2]); }
  // Minutos que la cruz de guía le lleva al paso a la hora t, contados por hora: en la salida, en la entrada y en cada sitio por el
  // que pasan las dos con hora oficial (la carrera oficial, la catedral…), la diferencia entre sus horas; entre dos de esos sitios,
  // repartida según la hora de la cruz (el cortejo se estira o se encoge por el camino). Sin cruz, o si los datos dicen que la cruz
  // va detrás, 0: el cortejo se queda en el paso.
  function refsVentaja(c, p) {
    var r = [[c[0][2], p[0][2] - c[0][2]]];
    for (var i = 1; i < c.length - 1; i++) {
      var a = c[i]; if (a[6] || !a[4]) continue; // punto oficial de la cruz con su hora exacta
      for (var j = 1; j < p.length - 1; j++) { var b = p[j]; if (!b[6] && b[4] && b[2] >= a[2] && b[2] - a[2] < 240 && Math.hypot(b[0] - a[0], b[1] - a[1]) < 40) { r.push([a[2], b[2] - a[2]]); break; } }
    }
    r.push([c[c.length - 1][2], p[p.length - 1][2] - c[c.length - 1][2]]);
    return r.sort(function (x, y) { return x[0] - y[0]; });
  }
  function ventaja(h, t) {
    var c = h.t.cruz, p = h.t.paso; if (!c || !p || !c.length || !p.length) return 0;
    var r = h.vref || (h.vref = refsVentaja(c, p)), k = 0;
    if (t <= r[0][0]) return Math.max(0, r[0][1]);
    while (k < r.length - 1 && r[k + 1][0] < t) k++;
    if (k === r.length - 1) return Math.max(0, r[k][1]);
    var f = r[k + 1][0] > r[k][0] ? (t - r[k][0]) / (r[k + 1][0] - r[k][0]) : 0;
    return Math.max(0, r[k][1] + (r[k + 1][1] - r[k][1]) * f);
  }
  var delDia = function () { return D.hermandades.filter(function (h) { return h.d === dia; }).sort(function (a, b) { return (a.o || 0) - (b.o || 0); }); };
  function limites() { var a = Infinity, b = -Infinity; delDia().forEach(function (h) { for (var k in h.t) { var p = h.t[k]; a = Math.min(a, p[0][2]); b = Math.max(b, p[p.length - 1][2]); } }); return [a - 30, b + 30]; }

  function dibujarRutas() {
    capas.rutas.textContent = ''; capas.marcas.textContent = ''; capas.cortejos.textContent = '';
    cortejoDe = {}; filaDe = {}; claveRot = claveCam = ''; lista.textContent = ''; firmaLista = firmaFicha = ''; ultMin = null; delDia().forEach(function (h) { h.est0 = null; });
    var xs = [], ys = [];
    var cols = window.OCRutas.colores(delDia());
    delDia().forEach(function (h, i) {
      var pts = h.t.paso || h.t.cruz, st = '--hc:' + (h.hc = cols[i].c); h.hcIgual = cols[i].igual;
      // tramos por calle, continuos; los que no se pudieron enrutar (recta de más de 150 m entre dos puntos oficiales), discontinuos
      // salidas extraordinarias: el regreso (posición 7) va aparte, con trazo discontinuo
      var d = '', da = '', dr = '', de = '', enR = false, enE = false;
      pts.forEach(function (p, j) {
        if (!j) { d = 'M' + p[0] + ' ' + p[1]; return; }
        var q = pts[j - 1], recta = !p[6] && !q[6] && Math.hypot(p[0] - q[0], p[1] - q[1]) > 150;
        if (recta) { da += 'M' + q[0] + ' ' + q[1] + 'L' + p[0] + ' ' + p[1]; d += 'M' + p[0] + ' ' + p[1]; enR = enE = false; }
        else if (p[7] && q[7]) { dr += (enR ? '' : 'M' + q[0] + ' ' + q[1]) + 'L' + p[0] + ' ' + p[1]; d += 'M' + p[0] + ' ' + p[1]; enR = true; enE = false; }
        // tramo estimado: el itinerario no da sus calles; se dibuja en discontinuo fino (leyenda «Tramo estimado»)
        else if (q[5]) { de += (enE ? '' : 'M' + q[0] + ' ' + q[1]) + 'L' + p[0] + ' ' + p[1]; d += 'M' + p[0] + ' ' + p[1]; enE = true; enR = false; }
        else { d += 'L' + p[0] + ' ' + p[1]; enR = enE = false; }
      });
      var r = el('path', { 'class': 'oc-c-ruta', d: d, 'data-s': h.s, style: st }); capas.rutas.appendChild(r);
      if (dr) capas.rutas.appendChild(el('path', { 'class': 'oc-c-ruta is-regreso', d: dr, 'data-s': h.s, style: st }));
      if (da) capas.rutas.appendChild(el('path', { 'class': 'oc-c-ruta is-aprox', d: da, 'data-s': h.s, style: st }));
      if (de) { capas.rutas.appendChild(el('path', { 'class': 'oc-c-ruta is-estimado', d: de, 'data-s': h.s, style: st })); h.est = true; }
      // marca de la hermandad: su titular (o su inicial bordada) en un medallón con galón de oro
      var gm = el('g', { 'class': 'oc-c-marca', 'data-s': h.s, tabindex: '0', role: 'button', 'aria-label': h.n, style: '--hc:' + h.hc });
      var g = el('g', { 'class': 'oc-c-medalla' }); // lo que se encoge cuando no está en la calle
      gm.appendChild(el('circle', { 'class': 'oc-c-toque', r: '30' })); gm.appendChild(g); // lo que toca el dedo: el halo late y se encoge
      g.appendChild(el('circle', { 'class': 'oc-c-halo', r: '30' }));
      g.appendChild(el('circle', { 'class': 'oc-c-galon', r: '22' }));
      if (h.img) { var cp = el('clipPath', { id: 'cp-' + h.s }); cp.appendChild(el('circle', { r: '19' })); g.appendChild(cp); g.appendChild(el('image', Object.assign({ href: h.img, 'clip-path': 'url(#cp-' + h.s + ')', preserveAspectRatio: 'xMidYMid slice' }, encuadre(h, 19)))); }
      else { g.appendChild(el('circle', { 'class': 'oc-c-fondo', r: '19' })); var tx = el('text', { 'class': 'oc-c-ini', y: '7' }); tx.textContent = h.ini; g.appendChild(tx); }
      // su nombre, siempre a la vista si está en la calle o es la elegida (OCRutas.rotular le busca sitio)
      h.nom = OCRutas.nombre('oc-c-nombre', h.n); g.appendChild(h.nom);
      var cz = el('circle', { 'class': 'oc-c-cruz', r: '6', 'data-cruz': h.s });
      capas.marcas.appendChild(cz); capas.marcas.appendChild(gm);
      gm.addEventListener('click', function () { if (performance.now() - finArrastre < 250) return; abrir(h); }); gm.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(h); } });
    });
    // una salida extraordinaria sola en su jornada: su recorrido se ve siempre, sin tener que elegirla
    var dd = delDia(), sola = dd.length === 1 && dd[0].x ? dd[0] : null;
    if (sola) $$('.oc-c-ruta').forEach(function (n) { n.classList.add('is-sola'); });
    // al redibujar con una hermandad elegida (p. ej. al girar el móvil), sigue resaltada
    if (sel && sel.d === dia) $$('.oc-c-marca, .oc-c-cruz, .oc-c-ruta').forEach(function (n) { if ((n.getAttribute('data-s') || n.getAttribute('data-cruz')) === sel.s) n.classList.add('is-sel'); });
    capas.mundo.insertBefore(capas.nombres, sola ? capas.rutas : capas.cortejos); // en las extraordinarias, los nombres siguen debajo
    adornar(sola || (sel && sel.d === dia ? sel : null));
    var ley = $('[data-leyenda]'); if (ley) { ley.style.setProperty('--ley', sola ? sola.hc : ''); ley.classList.toggle('is-sola', !!sola); }
    if (tres) { pantalla3d(); tres.dia(hs3d(), luz3d(), T); fijos3d(sola || (sel && sel.d === dia ? sel : null)); }
    aMano = false; encuadrarDia(!!capas.yaEncuadrado); capas.yaEncuadrado = true; pedir3d();
  }
  // Encuadre: dónde están las que van por la calle y su próxima media hora, para verlo de cerca (con el recorrido entero de todas, el centro
  // era un montón de medallones). Sin ninguna en la calle, o con una extraordinaria sola, el recorrido entero.
  var aMano = false, tEnc = 0, tSeg = 0; // en cuanto la persona mueve el plano, la vista es suya
  function encuadrarDia(animar) {
    var xs = [], ys = [], hs = delDia(), suma = function (p) { xs.push(p[0]); ys.push(p[1]); };
    if (!(hs.length === 1 && hs[0].x)) hs.forEach(function (h) {
      var pts = h.t.paso || h.t.cruz, a = enTramo(pts, T), c = h.t.cruz && enTramo(h.t.cruz, T); if (!a || (a.estado !== 'calle' && !(c && c.estado === 'calle'))) return;
      var t1 = Math.min(Math.max(T, pts[0][2]) + ventaja(h, T) + OCRutas.MEDIA, pts[pts.length - 1][2]), z = enTramo(pts, t1); suma([a.x, a.y]); if (z) { for (var k = a.i + 1; k <= z.i; k++) suma(pts[k]); suma([z.x, z.y]); }
    });
    if (!xs.length) hs.forEach(function (h) { (h.t.paso || h.t.cruz).forEach(suma); });
    tEnc = performance.now(); if (xs.length) encuadrar(xs, ys, animar);
  }
  // Al soltar la hora, o si en la reproducción alguna se sale de la vista: se vuelve a encuadrar, salvo que la vista sea de la persona
  function seguir(reproduciendo) {
    if (aMano || sel) return;
    if (reproduciendo) {
      var ahr = performance.now(); if (ahr - tEnc < 2500 || ahr - tSeg < 400) return; tSeg = ahr; var m = margenes(), W = tamMapa()[0], H = tamMapa()[1];
      if (!delDia().some(function (h) { var p = h.est0 === 'calle' && enTramo(h.t.paso || h.t.cruz, T); if (!p) return false; var u = tres && tres.pos(p.x, p.y), x = u ? u[0] : (p.x - vb.x) / Z, y = u ? u[1] : (p.y - vb.y) / Z; return x < m.izq || x > W - m.der || y < m.arriba || y > H - m.abajo; })) return;
    }
    encuadrarDia(true);
  }
  // posición de las marcas (se llama al cambiar la hora y al mover o ampliar el plano)
  // De lejos los medallones se encogen (hasta 44 px con su halo, que es lo que toca el dedo) para no tapar los recorridos
  var tRot = 0, tLey = 0, claveRot = '', claveCam = '', camino = [];
  function enPantalla(px) { return camino.map(function (c) { var q = tres ? tres.pos(c[0], c[1]) : px(c[0], c[1]); return [q[0], q[1], c[2]]; }); }
  function rotularMarcas(ms, esc) {
    if (!tapas.length) return; var tm = tamMapa(), ct = Math.floor(T / 4) + dia; // no en cada fotograma: cada cuatro minutos de reloj o si cambia la vista
    var k = [ct, sel ? sel.s : '', Z.toFixed(3), Math.round(vb.x / Z / 24), Math.round(vb.y / Z / 24), ms.length, tres ? ms.map(function (m) { return Math.round(m.px / 20) + ',' + Math.round(m.py / 20); }).join() : ''].join('|'); if (k === claveRot) return;
    var ah = performance.now(); if ((playing || tres && tres.sigue) && ah - tRot < 500) return; tRot = ah; claveRot = k; // al reproducir, dos veces por segundo
    if (claveCam !== ct) {
      claveCam = ct; camino = [];
      ms.forEach(function (m) { if (m.viva) for (var p = m.h.t.paso || m.h.t.cruz, a = 0, f = ventaja(m.h, T) + OCRutas.MEDIA; a <= f; a += 3) { var q = enTramo(p, T + a); camino.push([q.x, q.y]); if (a + 3 > f) { var de = enTramo(p, T + f - OCRutas.MEDIA), fin = enTramo(p, T + f), pu = de && fin && fin.i >= de.i && OCRutas.proximo(p, de, fin); if (pu) camino.push([pu.x, pu.y, 1]); } } });
    }
    var px = function (x, y) { return [(x - vb.x) / Z, (y - vb.y) / Z]; };
    var l = ms.filter(function (m) { return !sel || m.sel; }).map(function (m) { var p = px(m.px, m.py); return { t: m.h.nom, x: p[0], y: p[1], ver: m.viva || m.sel, palo: !!tres, m: m }; });
    ms.forEach(function (m) { m.h.caja = null; if (sel && !m.sel && m.h.nom.oc.pos !== -1) { m.h.nom.oc.pos = -1; m.h.nom.style.display = 'none'; } });
    OCRutas.rotular(l, esc, tm[0], tm[1], enPantalla(px), tapas.concat(cajasParada()));
    l.forEach(function (q) { q.m.h.caja = q.caja; });
  }
  function escMarca() { if (tres) return tamMapa()[0] < 600 ? 0.84 : 0.95; return Math.max(0.74, Math.min(tamMapa()[0] < 600 ? 0.84 : 1, 1 - (Z - 2.5) * 0.05)); }
  function colocarMarcas() {
    // posiciones reales y, si dos medallones se pisan en pantalla, se separan (como las chinchetas de Mapas) con una guía
    var ms = [];
    delDia().forEach(function (h) {
      var paso = enTramo(h.t.paso || h.t.cruz, T), cruz = enTramo(h.t.cruz || h.t.paso, T);
      var g = capas.marcas.querySelector('.oc-c-marca[data-s="' + h.s + '"]'), cz = capas.marcas.querySelector('[data-cruz="' + h.s + '"]');
      if (g && paso) ms.push({ g: g, h: h, x: paso.x, y: paso.y, px: paso.x, py: paso.y, sel: g.classList.contains('is-sel'), viva: paso.estado === 'calle' || !!(cruz && cruz.estado === 'calle') });
      if (tres && ms.length && ms[ms.length - 1].h === h) sube(ms[ms.length - 1], h);
      if (tres && cz && cruz) { var qz = tres.pos(cruz.x, cruz.y); cz.style.display = qz[2] && tres.escala() > 0.45 ? '' : 'none'; cz.setAttribute('cx', qz[0].toFixed(1)); cz.setAttribute('cy', qz[1].toFixed(1)); cz.setAttribute('r', '4.6'); }
      else if (cz && cruz) { cz.setAttribute('cx', cruz.x.toFixed(1)); cz.setAttribute('cy', cruz.y.toFixed(1)); cz.setAttribute('r', (4.6 * Z).toFixed(2)); }
    });
    var e = Z * escMarca(), R = Math.max(46 * e, 40 * Z), hayUna = !!sel; // diámetro del medallón con su galón, en metros a este zoom
    for (var it = 0; it < 8; it++) for (var a = 0; a < ms.length; a++) for (var b = a + 1; b < ms.length; b++) {
      var A = ms[a], B = ms[b], dx = B.px - A.px, dy = B.py - A.py, d = Math.hypot(dx, dy);
      if (d >= R) continue;
      if (d < 0.01) { dx = Math.cos(a + b); dy = Math.sin(a + b); d = 1; }
      var emp = (R - d) / 2, ux = dx / d, uy = dy / d;
      A.px -= ux * emp; A.py -= uy * emp; B.px += ux * emp; B.py += uy * emp;
    }
    for (var c in cortejoDe) cortejoDe[c].escala(Z);
    capa.classList.toggle('is-lejos', !tres && Z > 2.6); // de lejos, el cortejo es una línea limpia; los cirios, al acercarse
    posMarcas = ms.map(function (m) { return [m.px, m.py, m.h]; });
    rotularMarcas(ms, hayUna ? 1 : escMarca());
    var guias = capas.guias; if (guias) guias.textContent = '';
    ms.forEach(function (m) {
      if (tres) { var v = m.ok ? '' : 'none'; if (m.g.style.display !== v) m.g.style.display = v; if (!m.ok) return; }
      m.g.setAttribute('transform', 'translate(' + m.px.toFixed(1) + ' ' + m.py.toFixed(1) + ') scale(' + (hayUna && !m.sel ? 0.74 * Z : hayUna ? Z : e).toFixed(3) + ')'); // con una elegida, las demás se apartan
      if (guias && Math.hypot(m.px - m.x, m.py - m.y) > 4 * Z) { guias.appendChild(el('path', { 'class': 'oc-c-guia' + (hayUna && !m.sel ? ' es-otra' : ''), d: 'M' + m.x.toFixed(1) + ' ' + m.y.toFixed(1) + 'L' + m.px.toFixed(1) + ' ' + m.py.toFixed(1) })); guias.appendChild(el('circle', { 'class': 'oc-c-guia-punto' + (hayUna && !m.sel ? ' es-otra' : ''), cx: m.x.toFixed(1), cy: m.y.toFixed(1), r: (3.5 * Z).toFixed(2) })); }
    });
    if (tres) sueltos3d(); else capas.mundo && capas.mundo.querySelectorAll('.oc-c-parada').forEach(function (m) { m.setAttribute('transform', m.getAttribute('transform').replace(/scale\([^)]*\)/, 'scale(' + Z.toFixed(3) + ')')); });
  }
  function actualizar() {
    // hora del día, no minutos de un vídeo: «18:30 h», con el sol, la tarde o la luna según la hora
    // en la reproducción esto corre en cada fotograma: solo se toca el DOM cuando algo cambia de verdad
    // (en el iPhone, cambiar la página sin parar hacía que Safari se tragara el toque de «Pausar»)
    var mm = Math.round(T);
    if (mm !== ultMin) { ultMin = mm; var hd = ((mm % 1440) + 1440) % 1440 / 60, mo = hd >= 21 || hd < 7 ? 'noche' : hd >= 18 ? 'tarde' : 'dia'; hora.textContent = hhmm(T) + ' h'; if (hora.getAttribute('data-momento') !== mo) hora.setAttribute('data-momento', mo); rango.setAttribute('aria-valuetext', hhmm(T) + ' horas' + (dia ? ', ' + dia : '')); }
    var ah = performance.now(); if (!playing || ah - tLey > 500) { tLey = ah; var lu = $('[data-leyenda] .is-luego'), tl = 'Hasta aquí a las ' + hhmm(T + OCRutas.MEDIA); if (lu && lu.textContent !== tl) lu.textContent = tl; } // al reproducir, dos veces por segundo
    var filas = [], vivos = {}, trz = tres ? [] : null;
    colocarMarcas();
    delDia().forEach(function (h) {
      var paso = enTramo(h.t.paso || h.t.cruz, T), cruz = enTramo(h.t.cruz || h.t.paso, T);
      var g = capas.marcas.querySelector('.oc-c-marca[data-s="' + h.s + '"]'), cz = capas.marcas.querySelector('[data-cruz="' + h.s + '"]');
      // (el menú «Secciones» usa este mismo criterio en Semana Santa: build.mjs, menuSemanaSanta; si cambia aquí, cámbialo allí)
      var est = !paso ? 'fuera' : (cruz && cruz.estado === 'calle') || paso.estado === 'calle' ? 'calle' : paso.estado === 'antes' && (!cruz || cruz.estado === 'antes') ? 'antes' : 'despues';
      if (h.est0 !== est) {
        h.est0 = est;
        if (g) g.setAttribute('data-estado', est);
        if (cz) cz.setAttribute('data-estado', est);
      }
      // el cortejo ocupa la calle desde el paso hasta la cruz de guía: es el tramo que el paso recorrerá en los minutos de
      // ventaja que le lleva la cruz (contado por hora, no por cercanía: en las idas y vueltas por la misma calle, el punto
      // más cercano a la cruz podía caer en la vuelta y el cortejo se dibujaba de más)
      if (est === 'calle' && paso) {
        var pts = h.t.paso || h.t.cruz, ult = pts[pts.length - 1][2], d = '', hueco = '', cabeza = paso, tc = T;
        if (h.t.paso && cruz) {
          var i0 = paso.i; tc = Math.min(T + ventaja(h, T), ult); d = 'M' + paso.x + ' ' + paso.y;
          var fin = enTramo(pts, tc) || paso; cabeza = fin;
          // por los tramos sin calle conocida (recta de más de 150 m entre puntos oficiales) el cortejo no se dibuja: unos puntos unen el medallón con lo que se ve
          for (var k = i0 + 1; k <= fin.i; k++) { var pa = pts[k - 1], pb = pts[k], salto = !pa[6] && !pb[6] && Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) > 150; if (salto) hueco += 'M' + (k === i0 + 1 ? paso.x + ' ' + paso.y : pa[0] + ' ' + pa[1]) + 'L' + pb[0] + ' ' + pb[1]; d += (salto ? 'M' : 'L') + pb[0] + ' ' + pb[1]; }
          if (fin.i >= i0 && fin.estado === 'calle') {
            var enRecta = pts[fin.i + 1] && recta(pts[fin.i], pts[fin.i + 1]); // la cabeza va por una recta sin calle conocida: puntos, no línea
            if (enRecta) hueco += 'M' + (fin.i > i0 ? pts[fin.i][0] + ' ' + pts[fin.i][1] : paso.x + ' ' + paso.y) + 'L' + fin.x + ' ' + fin.y;
            d += (enRecta ? 'M' : 'L') + fin.x + ' ' + fin.y;
          }
          // la cruz de guía solo se une si está junto a donde acaba el cortejo (si no, sería una recta inventada a través de la ciudad)
          if (Math.hypot(fin.x - cruz.x, fin.y - cruz.y) < 80) d += 'L' + cruz.x + ' ' + cruz.y;
        }
        if (trz) trazo3d(trz, h, pts, paso, cabeza, tc, ult);
        else {
        // y por dónde irá la cabeza en la próxima media hora: es lo que hace falta para decidir dónde esperarla
        var meta = enTramo(pts, Math.min(Math.max(tc, pts[0][2]) + OCRutas.MEDIA, ult));
        // el mismo trazo se alarga o se acorta: no se crea uno nuevo en cada fotograma
        var cp = cortejoDe[h.s]; if (!cp) { cp = cortejoDe[h.s] = OCRutas.grupo(h.hc); cp.g.setAttribute('data-s', h.s); capas.cortejos.appendChild(cp.g); }
        cp.g.classList.toggle('is-sel', !!sel && sel.s === h.s);
        cp.poner(d, meta && meta.i >= cabeza.i && ult > tc ? OCRutas.proximo(pts, cabeza, meta) : null, Z, hueco);
        }
        vivos[h.s] = 1;
      }
      var pts2 = h.t.paso || h.t.cruz, sal = salidaDe(h), fin = pts2[pts2.length - 1][2];
      var donde = est === 'calle' ? pts2[Math.min(paso.i + 1, pts2.length - 1)][3] : '';
      var por = pts2[paso ? paso.i : 0][3] || donde;
      filas.push({ h: h, est: est, t: est === 'despues' ? fin : sal, txt: est === 'calle' ? (porDonde(por) || 'Por ' + por) : est === 'antes' ? 'Sale a las ' + hhmm(sal) : 'Recogida a las ' + hhmm(fin) });
    });
    if (tres) tres.traza(T, trz);
    // lista: primero las que están en la calle, luego las que van a salir y al final las recogidas; dentro de cada grupo, por hora
    var orden = { calle: 0, antes: 1, despues: 2, fuera: 3 };
    for (var cs in cortejoDe) if (!vivos[cs]) { cortejoDe[cs].g.remove(); delete cortejoDe[cs]; }
    filas.sort(function (a, b) { return orden[a.est] - orden[b.est] || a.t - b.t; });
    // la lista (con sus fotos) solo se rehace si cambia el orden, el estado o el texto de alguna fila
    var firma = filas.map(function (f) { return f.h.s + '|' + f.est + '|' + f.txt; }).join('~');
    if (firma !== firmaLista) { firmaLista = firma; pintarLista(filas); }
    if (sel) { var fs = firmaDeFicha(sel); if (fs !== firmaFicha) { firmaFicha = fs; pintarFicha(sel); } }
  }
  // Cada fila se crea una vez por jornada; luego solo cambian su texto y su estado (rehacerla bajo el dedo perdía el toque
  // en el iPhone, y recargaba la foto). Si cambia el orden, se mueven las filas que haga falta.
  // Lo que enseña la ficha cambia solo con el estado, la calle por la que va, el próximo punto oficial y el acto en el templo
  // de destino; el índice del punto cambia cada pocos metros y rehacerla tanto cerraba «Itinerario completo» y perdía toques.
  function firmaDeFicha(h) {
    var pts = h.t.paso || h.t.cruz, p = enTramo(pts, T); if (!p) return h.s;
    var k = p.estado === 'antes' ? 0 : Math.min(p.i + 1, pts.length - 1); while (k < pts.length - 1 && pts[k][6]) k++;
    var acto = '';
    if (h.x) { if (h.fIda == null) { h.fIda = -1; for (var a = 0; a < pts.length; a++) if (!pts[a][7]) h.fIda = a; } var r = pts[h.fIda + 1]; acto = h.fIda >= 0 && r && T >= pts[h.fIda][2] && T < r[2] ? '1' : '0'; }
    return h.s + '|' + p.estado + (soloCruz(h, T) ? 'c' : '') + '|' + (p.estado === 'calle' ? pts[p.i][3] : '') + '|' + k + '|' + acto;
  }
  function pintarLista(filas) {
    var vistas = {};
    filas.forEach(function (f, i) {
      var r = filaDe[f.h.s] || (filaDe[f.h.s] = crearFila(f.h));
      vistas[f.h.s] = 1;
      if (r.li.getAttribute('data-estado') !== f.est) r.li.setAttribute('data-estado', f.est);
      if (r.txt.textContent !== f.txt) r.txt.textContent = f.txt;
      if (lista.children[i] !== r.li) lista.insertBefore(r.li, lista.children[i] || null);
    });
    for (var k in filaDe) if (!vistas[k]) { filaDe[k].li.remove(); delete filaDe[k]; }
  }
  function crearFila(h) {
    var f = { h: h };
    var li = document.createElement('li'); li.className = 'oc-calle-item'; li.style.setProperty('--hc', h.hc); // el aro de su foto, del color de su recorrido
    var b = document.createElement('button'); b.type = 'button';
    var thumb = document.createElement('span'); thumb.className = 'oc-calle-thumb';
    if (f.h.img) { var im = document.createElement('img'); im.src = f.h.img; if (f.h.f) im.style.objectPosition = f.h.f; im.alt = ''; im.loading = 'lazy'; thumb.appendChild(im); } else thumb.textContent = f.h.ini;
    var t = document.createElement('span'); t.className = 'oc-calle-txt';
    var n = document.createElement('strong'); n.textContent = f.h.n; var s = document.createElement('span');
    t.appendChild(n); t.appendChild(s); b.appendChild(thumb); b.appendChild(t);
    var dot = document.createElement('i'); dot.className = 'oc-calle-dot'; dot.setAttribute('aria-hidden', 'true'); b.appendChild(dot);
    b.addEventListener('click', function () { abrir(f.h); });
    li.appendChild(b);
    return { li: li, txt: s };
  }

  // ---------- ficha de una hermandad: dónde va, por dónde pasará y cómo llegar ----------
  var ficha = $('[data-ficha]'), abridor = null;
  function abrir(h) {
    sel = h; pintarFicha(h);
    if (ficha.hidden) abridor = document.activeElement;
    ficha.hidden = false; sec.classList.add('has-ficha'); requestAnimationFrame(function () { ficha.classList.add('is-open'); var pn = ficha.querySelector('.oc-sheet-panel'); if (pn) sec.style.setProperty('--ficha-h', pn.offsetHeight + 'px'); });
    // el foco entra en la ficha (antes se quedaba detrás del diálogo)
    var x = $('[data-ficha-cerrar]'); if (x) setTimeout(function () { x.focus({ preventScroll: true }); }, calm ? 0 : 40);
    marcarSel(h);
    if (mapa.clientWidth < 600) window.scrollBy({ top: mapa.getBoundingClientRect().top - altoCab(), behavior: calm ? 'auto' : 'smooth' });
    var rp = h.t.paso || h.t.cruz; if (rp && rp.length) encuadrar(rp.map(function (q) { return q[0]; }), rp.map(function (q) { return q[1]; }), !calm);
  }
  // «Tramo estimado» solo cuando se ve: con el recorrido entero de una hermandad que lo tiene
  function leyendaDe(h) { var se = $('[data-leyenda] .is-estimado'); if (se) se.hidden = !h || !(h.t.paso || h.t.cruz || []).some(function (p) { return p[5]; }); }
  function marcarSel(h) {
    leyendaDe(h);
    $$('.oc-c-marca, .oc-c-cruz, .oc-c-ruta, .oc-c-cortejo').forEach(function (n) { n.classList.toggle('is-sel', (n.getAttribute('data-s') || n.getAttribute('data-cruz')) === h.s); });
    // la elegida, por encima de las demás (marca y recorrido), y el resto atenuado
    var gm = capas.marcas.querySelector('.oc-c-marca[data-s="' + h.s + '"]'); if (gm) capas.marcas.appendChild(gm);
    var rr = capas.rutas.querySelector('.oc-c-ruta[data-s="' + h.s + '"]'); if (rr) capas.rutas.appendChild(rr);
    svg.classList.add('has-sel'); adornar(h); if (tres) setTimeout(actualizar, 0);
  }
  function cerrar() { sel = null; if (tres) setTimeout(actualizar, 0); svg.classList.remove('has-sel'); leyendaDe(null); sec.classList.remove('has-ficha'); ficha.classList.remove('is-open'); setTimeout(function () { ficha.hidden = true; }, calm ? 0 : 200); $$('.is-sel').forEach(function (n) { n.classList.remove('is-sel'); }); var unica = delDia(); adornar(unica.length === 1 && unica[0].x ? unica[0] : null); colocarMarcas(); if (abridor && abridor.focus && document.contains(abridor)) abridor.focus({ preventScroll: true }); abridor = null; }
  $('[data-ficha-cerrar]').addEventListener('click', cerrar);
  ficha.addEventListener('click', function (e) { if (e.target === ficha) cerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ficha.hidden) cerrar(); });
  function enlaceMapa(x, y, apple) { var ll = aLatLon(x, y); return apple ? 'https://maps.apple.com/?daddr=' + ll[0].toFixed(6) + ',' + ll[1].toFixed(6) + '&dirflg=w' : 'https://www.google.com/maps/dir/?api=1&destination=' + ll[0].toFixed(6) + ',' + ll[1].toFixed(6) + '&travelmode=walking'; }
  function pintarFicha(h) {
    $('[data-ficha-titulo]').textContent = h.n;
    var c = $('[data-ficha-cuerpo]'), itiAbierto = fichaDe === h.s && !!c.querySelector('details.oc-calle-iti[open]'); fichaDe = h.s; c.textContent = '';
    var pts = h.t.paso || h.t.cruz, p = enTramo(pts, T);
    var est = document.createElement('p'); est.className = 'oc-calle-estado';
    est.textContent = !p ? '' : p.estado === 'antes' && soloCruz(h, T) ? (h.mi ? 'El primer paso salió a las ' : 'La cruz de guía salió a las ') + hhmm(h.t.cruz[0][2]) + '; ' + (h.pa ? 'el palio' : 'el paso') + ' sale a las ' + hhmm(pts[0][2]) : p.estado === 'antes' ? 'Sale a las ' + hhmm(salidaDe(h)) + ' ' + sitioSalida(h) : p.estado === 'despues' ? 'Ya se ha recogido (' + hhmm(pts[pts.length - 1][2]) + ')' : porDonde(pts[p.i][3]) || 'Ahora, aproximadamente, por ' + pts[p.i][3];
    c.appendChild(est);
    if (h.coln) {
      var hb = document.createElement('p'); hb.className = 'oc-calle-habito';
      var mu = document.createElement('i'); mu.setAttribute('aria-hidden', 'true'); mu.style.background = h.hc; hb.appendChild(mu);
      hb.appendChild(document.createTextNode((h.x && delDia().length === 1 ? 'Color del hábito: ' : h.hcIgual && !/negr/i.test(h.coln) ? 'Color del recorrido: su hábito, ' : 'Su hábito: ') + h.coln));
      c.appendChild(hb);
    }
    var x = h.x;
    if (x) {
      // salida extraordinaria: fecha y, entre la ida y el regreso, el acto en el templo de destino
      var fIda = -1; for (var a = 0; a < pts.length; a++) if (!pts[a][7]) fIda = a;
      var rIni = pts[fIda + 1];
      if (p && x.acto && rIni && T >= pts[fIda][2] && T < rIni[2]) est.textContent = x.acto + ' (' + hhmm(pts[fIda][2]) + '–' + hhmm(rIni[2]) + ')';
      var fe = document.createElement('p'); fe.className = 'oc-calle-extra';
      var fl = new Date(x.fecha + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      fe.textContent = (x.fecha < hoyISO() ? 'Celebrada el ' : '') + fl + ' · ' + x.titulo;
      c.insertBefore(fe, est);
    }
    // próximo punto alcanzable: el siguiente del recorrido (o la salida si aún no ha salido)
    var i0 = p ? (p.estado === 'antes' ? 0 : Math.min(p.i + 1, pts.length - 1)) : 0;
    var ol = document.createElement('ol'); ol.className = 'oc-calle-proximos';
    var oficiales = pts.slice(i0).filter(function (q) { return !q[6]; });
    // con cruz de guía, la salida de esta lista es la del paso, no la de la cofradía («Sale a las», arriba): «Salida del palio» (o
    // «del paso»). Vera Cruz y Oración de Huelva, a las 18:40: «Sale a las 19:10» y, debajo, «19:55 Salida» (revisión del 1-dic)
    var delPaso = !!(h.t.cruz && h.t.paso && pts === h.t.paso);
    oficiales.slice(0, 5).forEach(function (q) { var li = document.createElement('li'); var hh = document.createElement('b'); hh.textContent = (h.x && !q[4] ? '≈' : '') + hhmm(q[2]); var l = document.createElement('span'); l.textContent = (delPaso && /^salida$/i.test(q[3]) ? 'Salida del ' + (h.pa ? 'palio' : 'paso') : salidaDesde(q[3]) ? 'Salida ' + (delPaso ? 'del ' + (h.pa ? 'palio' : 'paso') + ' ' : '') + salidaDesde(q[3]) : q[3]) + (q[5] ? ' (aprox.)' : ''); li.appendChild(hh); li.appendChild(l); ol.appendChild(li); });
    c.appendChild(ol);
    var dest = oficiales[Math.min(1, oficiales.length - 1)] || pts[pts.length - 1];
    var acc = document.createElement('div'); acc.className = 'oc-calle-acc';
    [['Cómo llegar · Google Maps', enlaceMapa(dest[0], dest[1], false)], ['Apple Maps', enlaceMapa(dest[0], dest[1], true)]].forEach(function (x, i) { var a = document.createElement('a'); a.className = 'oc-btn' + (i ? ' is-quiet' : ''); a.href = x[1]; a.target = '_blank'; a.rel = 'noopener'; a.textContent = x[0]; acc.appendChild(a); });
    var f = document.createElement('a'); f.className = 'oc-btn is-quiet'; f.href = (window.OC_BASE || '/') + 'hermandad/' + h.s + '/'; f.textContent = 'Ver la hermandad'; acc.appendChild(f);
    c.appendChild(acc);
    if (x) {
      // itinerario completo, tal cual el cartel: solo las horas oficiales
      var it = document.createElement('details'); it.className = 'oc-calle-iti'; if (itiAbierto) it.open = true;
      var su = document.createElement('summary'); su.textContent = 'Itinerario completo'; it.appendChild(su);
      var tramo = function (tit, lista, cls) {
        var hh3 = document.createElement('p'); hh3.className = 'oc-calle-iti-t ' + cls; hh3.textContent = tit; it.appendChild(hh3);
        var ul = document.createElement('ol');
        lista.forEach(function (q) { var li = document.createElement('li'); if (q[1]) { var bb = document.createElement('b'); bb.textContent = q[1]; li.appendChild(bb); } li.appendChild(document.createTextNode(q[0])); ul.appendChild(li); });
        it.appendChild(ul);
      };
      if (x.iti.ida) tramo('Ida', x.iti.ida, 'is-ida');
      if (x.acto) { var ac = document.createElement('p'); ac.className = 'oc-calle-iti-acto'; ac.textContent = x.acto; it.appendChild(ac); }
      if (x.iti.regreso) tramo('Regreso', x.iti.regreso, 'is-regreso');
      // sin nombrar la fuente: va en «Fuentes de esta ficha» (regla de Pablo, 9-dic-2026)
      var fu = document.createElement('p'); fu.className = 'oc-calle-iti-fuente';
      fu.appendChild(document.createTextNode(x.vel ? 'Solo se conoce la hora de salida: la posición supone el paso medio de las cofradías de la ciudad (unos ' + x.vel + ' metros por minuto) y es una estimación.' : 'Las horas sin marcar en el plano son una estimación.')); it.appendChild(fu);
      c.appendChild(it);
    }
    if (yo) {
      // el punto del recorrido más cercano a ti que aún no ha pasado
      var mejor = null; for (var k = i0; k < pts.length; k++) { if (pts[k][6]) continue; var d = Math.hypot(pts[k][0] - yo.x, pts[k][1] - yo.y); if (!mejor || d < mejor.d) mejor = { d: d, q: pts[k] }; }
      if (mejor) { var n = document.createElement('p'); n.className = 'oc-calle-cerca'; n.textContent = 'Cerca de ti: pasará por ' + mejor.q[3] + ' hacia las ' + hhmm(mejor.q[2]) + ' (a unos ' + (mejor.d < 1000 ? Math.round(mejor.d / 10) * 10 + ' m' : (mejor.d / 1000).toFixed(1) + ' km') + ').'; c.appendChild(n); }
    }
  }

  // ---------- mi ubicación ----------
  $('[data-yo]').addEventListener('click', function () {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude, lo = pos.coords.longitude;
      yo = { x: (lo - D.origen[1]) * D.kx, y: (D.origen[0] - la) * D.ky };
      capas.yo.textContent = ''; capas.yo.appendChild(el('circle', { 'class': 'oc-c-yo-halo', cx: yo.x, cy: yo.y, r: '40' })); capas.yo.appendChild(el('circle', { 'class': 'oc-c-yo-punto', cx: yo.x, cy: yo.y, r: '9' }));
      if (Math.abs(yo.x) < 20000 && Math.abs(yo.y) < 20000) encuadrar([yo.x - 600, yo.x + 600], [yo.y - 600, yo.y + 600], true);
      if (sel) pintarFicha(sel); if (tres) colocarMarcas();
    }, function () { }, { enableHighAccuracy: true, timeout: 10000 });
  });

  // ---------- jornada, reloj y reproducción ----------
  var playing = false, raf = 0;
  function ponerDia(d) {
    if (sel && sel.d !== d) { abridor = null; cerrar(); } // la ficha de otra jornada no se queda abierta (y el foco sigue en la pestaña)
    dia = d; $$('[data-dia]').forEach(function (b) {
      var si = b.getAttribute('data-dia') === d; b.setAttribute('aria-selected', si ? 'true' : 'false');
      // la pestaña elegida, a la vista en la tira deslizable (sin mover la página)
      if (si) { var tira = b.parentNode, x = b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2; if (tira.scrollWidth > tira.clientWidth) tira.scrollLeft = Math.max(0, x); }
    });
    var ley = $('[data-leyenda]');
    var hay = delDia(), extra = hay.some(function (h) { return h.x; });
    if (ley) {
      // ida y regreso, en las salidas extraordinarias; en Semana Santa, por dónde va cada una y su próxima media hora
      ley.hidden = false; $$('.is-ida, .is-regreso', ley).forEach(function (s) { s.hidden = !extra; }); $$('.is-ahora, .is-luego', ley).forEach(function (s) { s.hidden = extra; });
      leyendaDe(sel || (extra && hay.length === 1 ? hay[0] : null));
    }
    var L = limites(); rango.min = L[0]; rango.max = L[1];
    var hoy = fechas[d] === hoyISO(), ah = ahoraMin();
    $('[data-ahora]').hidden = !hoy;
    T = hoy && ah >= L[0] - 180 ? Math.max(L[0], Math.min(L[1], ah < L[0] - 180 ? ah + 1440 : ah)) : L[0] + 60;
    if (mia) pintarRuta(null); rParadas.textContent = ''; // la ruta era de la otra jornada
    rango.value = T; medirTapas(); dibujarRutas(); actualizar(); opcionesInicio();
  }
  $$('[data-dia]').forEach(function (b) { b.addEventListener('click', function () { parar(); ponerDia(b.getAttribute('data-dia')); }); });
  rango.addEventListener('input', function () { parar(); T = +rango.value; actualizar(); });
  rango.addEventListener('change', function () { seguir(); });
  $('[data-ahora]').addEventListener('click', function () { parar(); var a = ahoraMin(); T = a < +rango.min - 180 ? a + 1440 : a; rango.value = T; actualizar(); });
  // el botón cambia de verdad su icono y su nombre (el truco de CSS «d: path()» no funciona en Safari)
  var playB = $('[data-play]'), ICO_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>', ICO_PAUSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
  function botonPlay() {
    var pausa = playing ? 'true' : 'false'; if (playB.getAttribute('aria-pressed') === pausa) return;
    playB.innerHTML = playing ? ICO_PAUSA : ICO_PLAY; playB.setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir la jornada'); playB.setAttribute('aria-pressed', pausa);
  }
  function parar() { if (!playing) return; playing = false; cancelAnimationFrame(raf); raf = 0; sec.classList.remove('is-playing'); botonPlay(); actualizar(); }
  function reproducir() {
    if (playing) return;
    playing = true; sec.classList.add('is-playing'); botonPlay();
    if (+rango.value >= +rango.max - 1) T = +rango.min;
    // 12 minutos de la jornada por segundo; con el tiempo entre fotogramas (y como mucho 1/10 s, por si el móvil se atasca)
    // el cortejo avanza igual a 60 o a 120 Hz y no da saltos al volver de un parón
    var prev = 0;
    raf = requestAnimationFrame(function paso(t) {
      if (!playing) return;
      if (prev) T += Math.min(100, t - prev) / 1000 * 12;
      prev = t;
      if (T >= +rango.max) { T = +rango.max; rango.value = T; actualizar(); return parar(); }
      rango.value = T; actualizar(); seguir(true); raf = requestAnimationFrame(paso);
    });
  }
  function alternar() { if (playing) parar(); else reproducir(); }
  // En el iPhone el «click» no siempre llega mientras la página cambia en cada fotograma: el botón responde al levantar el dedo
  // (pointerup) y el click que viene detrás se ignora; con teclado (Intro o Espacio) sigue valiendo el click.
  var toqueBoton = null, ultimoToque = -1e4;
  playB.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') toqueBoton = e.pointerId; });
  playB.addEventListener('pointerup', function (e) {
    if (toqueBoton !== e.pointerId) return; toqueBoton = null;
    var r = playB.getBoundingClientRect(); if (e.clientX < r.left - 8 || e.clientX > r.right + 8 || e.clientY < r.top - 8 || e.clientY > r.bottom + 8) return;
    ultimoToque = performance.now(); alternar();
  });
  playB.addEventListener('pointercancel', function () { toqueBoton = null; });
  playB.addEventListener('click', function (e) { if (e.detail && performance.now() - ultimoToque < 700) return; alternar(); }); // detail 0 = teclado
  // si la página deja de verse (otra pestaña, pantalla bloqueada), la reproducción se para: al volver, sigue en pausa
  document.addEventListener('visibilitychange', function () { if (document.hidden) parar(); });
  window.addEventListener('pagehide', parar);

  // ---------- la ciudad en 3D (calle3d.js) ----------
  // El plano sale primero, siempre; cuando ya se ve, se baja la ciudad y se pone encima. Mientras está, el SVG solo lleva los medallones y los
  // nombres, a tamaño de pantalla (vb = la pantalla, Z = 1), y las calles y los recorridos los pinta el otro hilo.
  var mia = null, pedida = false, llave = 'oc-calle-3d', b3 = $('[data-3d]');
  function quiere() { try { return localStorage.getItem(llave) !== 'no'; } catch (e) { return true; } }
  function puede() { var c = navigator.connection; return !!(sec.getAttribute('data-hilo') && window.Worker && window.DecompressionStream && document.createElement('canvas').transferControlToOffscreen && !(c && c.saveData)); }
  if (b3 && puede()) { b3.hidden = false; b3.addEventListener('click', function () { try { localStorage.setItem(llave, tres ? 'no' : 'si'); } catch (e) { } if (tres) aPlano(); else { pedida = false; pedir3d(true); } }); }
  // la que lleva dibujado su recorrido entero: la elegida o una extraordinaria sola en su jornada
  function laSuya() { var dd = delDia(); return sel || (dd.length === 1 && dd[0].x ? dd[0] : null); }
  function pon3d(si) { if (b3) { b3.setAttribute('aria-pressed', si ? 'true' : 'false'); b3.classList.remove('is-carga'); } }
  function pedir3d(ya) {
    if (pedida || !puede() || !(ya || quiere())) return; pedida = true; if (ya && b3) b3.classList.add('is-carga');
    var va = function () {
      if (window.OCCalle3D) return arranca3d(); var s = document.createElement('script'); s.src = sec.getAttribute('data-calle3d'); s.onload = arranca3d; s.onerror = function () { sin3d('no se ha podido bajar'); }; document.head.appendChild(s);
    };
    if (ya) va(); else setTimeout(function () { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(va, { timeout: 1500 }); }, 700);
  }
  function sin3d(por) { if (window.console) console.info('Ciudad en 3D: ' + por); if (tres) aPlano(); if (b3) b3.hidden = true; }
  var hs3d = function () { return delDia().map(function (h) { return { s: h.s, n: h.n, t: h.t, col: h.hc }; }); };
  // la luz de esa jornada: la declinación del sol y lo que separa el reloj de Madrid del horario de verano (el motor cuenta con él)
  function luz3d() {
    var d = new Date((fechas[dia] || hoyISO()) + 'T12:00:00Z'), n = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, f = fHora.format(d).split(':');
    return { dec: -23.44 * Math.cos((n + 10) * 2 * Math.PI / 365.24), mas: 120 - (+f[0] * 60 + +f[1] - 720) };
  }
  var prep = null;
  function arranca3d() {
    if (tres || prep || !D || !dia) return; var W = tamMapa()[0]; if (!W) { pedida = false; return; }
    try {
      prep = window.OCCalle3D({ caja: mapa, antes: capa, hilo: sec.getAttribute('data-hilo'), motor: sec.getAttribute('data-motor'), datos: sec.getAttribute('data-ciudad'), D: D, quieto: calm, vb: vb, hs: hs3d(), sol: luz3d(), t: T, lim: lim,
        alLlegar: llega3d, alFallar: function (p) { prep = null; sin3d(p); },
        alMover: function (sigue) { colocarMarcas(); capa.classList.toggle('en-viaje', sigue); if (!sigue) { clearTimeout(tNombres); tNombres = setTimeout(pintarNombres, 60); } } });
    } catch (e) { prep = null; sin3d(e.message); }
  }
  // en 3D el SVG mide lo mismo que la pantalla (también al girar el móvil)
  function pantalla3d() { var t = tamMapa(); vb = { x: 0, y: 0, w: t[0], h: t[1] }; Z = 1; vbC = null; claveRot = ''; var a = ampliada(vb); svg.setAttribute('viewBox', a.x + ' ' + a.y + ' ' + a.w + ' ' + a.h); tres.mide(); }
  function llega3d() {
    // mientras se bajaba, el plano ha podido cambiar de sitio, de hora o de jornada
    tres = prep; prep = null; var plano = { x: vb.x, y: vb.y, w: vb.w, h: vb.h };
    clearTimeout(tVista); capa.style.transform = ''; pantalla3d(); tres.empieza(plano); tres.dia(hs3d(), luz3d(), T); mapa.classList.add('es-3d'); capas.cortejos.textContent = ''; cortejoDe = {}; capas.nombres.textContent = ''; claveRot = '';
    fijos3d(laSuya()); actualizar(); pon3d(true);
    // primero se funde con el plano, que está igual debajo, y luego se inclina
    setTimeout(function () { if (tres && !aMano) { if (sel) { var p = sel.t.paso || sel.t.cruz; encuadrar(p.map(function (q) { return q[0]; }), p.map(function (q) { return q[1]; }), true); } else encuadrarDia(true); } else if (tres) tres.zoom(1); }, calm ? 0 : 520);
  }
  function aPlano() {
    var v = tres.vb(); tres.quita(); tres = null; pedida = true; mapa.classList.remove('es-3d'); capa.classList.remove('en-viaje'); pon3d(false);
    $$('.oc-c-marca, .oc-c-cruz').forEach(function (n) { n.style.display = ''; }); vb = v; claveRot = ''; fondoVb = null; aplicarVista(true); actualizar();
    capas.yo.removeAttribute('transform'); capas.yo.style.display = ''; adornar(laSuya());
    if (mia) { $$('.oc-c-parada').forEach(function (n, i) { var c = mia.paradas[i].c; n.style.display = ''; n.setAttribute('transform', 'translate(' + c.x.toFixed(0) + ' ' + c.y.toFixed(0) + ') scale(' + Z.toFixed(3) + ')'); }); colocarMarcas(); }
  }
  // el medallón de la que está en la calle va clavado en su sitio, por encima de las casas
  function sube(m, h) { var q = tres.pos(m.x, m.y), e = escMarca(), W = vb.w, H = vb.h; m.x = m.px = q[0]; m.y = m.py = q[1]; m.ok = q[2] && q[0] > -40 && q[0] < W + 40 && q[1] > -40 && q[1] < H + 80; if (m.viva || m.sel) m.py -= 44 * e; }
  // tramos de un recorrido por calles conocidas, entre dos sitios de la línea (lo que da enTramo)
  // corta: dónde no se dibuja. El cortejo, como en el plano, solo salta las rectas largas sin calle conocida (y ahí, unos puntos: «huecos»)
  function recta(a, b) { return !a[6] && !b[6] && Math.hypot(b[0] - a[0], b[1] - a[1]) > 150; }
  function trozos(pts, de, a, corta, huecos) {
    var l = [de.x, de.y], sal = [l];
    for (var k = de.i + 1; k <= a.i + 1; k++) { var fin = k === a.i + 1, p = fin ? [a.x, a.y] : pts[k]; if (corta(pts[k - 1], pts[Math.min(k, pts.length - 1)])) { if (huecos) huecos.push(l.slice(-2).concat([p[0], p[1]])); sal.push(l = [p[0], p[1]]); } else l.push(p[0], p[1]); }
    return sal.filter(function (q) { for (var i = 2; i < q.length; i += 2) if (Math.abs(q[i] - q[0]) + Math.abs(q[i + 1] - q[1]) > 0.5) return true; return false; }); // un tramo sin largo daría una flecha suelta
  }
  function trazo3d(sale, h, pts, paso, cabeza, tc, ult) {
    var otra = sel && sel.s !== h.s, a = otra ? 0.25 : 1;
    if (!sel) { var m = enTramo(pts, Math.min(Math.max(tc, pts[0][2]) + OCRutas.MEDIA, ult)); if (m && m.i >= cabeza.i && ult > tc) trozos(pts, cabeza, m, OCRutas.sinCalle).forEach(function (l, i, t) { sale.push({ p: l, c: h.hc, w: 3.4, f: 3.6, punta: i === t.length - 1 }); }); }
    var hu = []; if (cabeza !== paso && cabeza.i >= paso.i) trozos(pts, paso, cabeza, recta, hu).forEach(function (l) { sale.push({ p: l, c: h.hc, w: 6, f: 3.4, a: a, lejos: 1 }); });
    hu.forEach(function (l) { sale.push({ p: l, c: h.hc, w: 2.6, f: 2.6, d: [1, 8], a: a * 0.8 }); });
  }
  // lo que no cambia con la hora: el recorrido entero de la elegida (o el de una extraordinaria sola) y mi ruta de penitencia
  function fijos3d(h) {
    var f = [];
    if (h) {
      var pts = h.t.paso || h.t.cruz, l = null, de = '', c = h.x && delDia().length === 1 ? '#f0d79c' : h.hc, E = { ida: { w: 4.6, f: 3.6, flecha: 120 }, reg: { w: 2.8, f: 3, flecha: 120, d: [11, 7] }, est: { w: 2.6, f: 2.6, d: [1, 7] }, apr: { w: 2.6, f: 2.6, d: [2, 8], a: 0.7 } };
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], q = !a[6] && !b[6] && Math.hypot(b[0] - a[0], b[1] - a[1]) > 150 ? 'apr' : a[7] && b[7] ? 'reg' : a[5] ? 'est' : 'ida';
        if (q !== de) { l = { p: [a[0], a[1]], c: c }; for (var z in E[q]) l[z] = E[q][z]; f.push(l); de = q; } l.p.push(b[0], b[1]);
      }
    }
    if (mia) f.push({ p: mia.p, c: '#fff8e8', w: 3.2, f: 3.6, d: [1, 7] });
    tres.traza(null, null, f);
  }
  function sueltos3d() {
    if (mia) $$('.oc-c-parada').forEach(function (n, i) { var p = mia.paradas[i] && tres.pos(mia.paradas[i].c.x, mia.paradas[i].c.y); if (!p) return; n.style.display = p[2] ? '' : 'none'; n.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')'); });
    if (yo) { var q = tres.pos(yo.x, yo.y); capas.yo.style.display = q[2] ? '' : 'none'; capas.yo.setAttribute('transform', 'translate(' + (q[0] - yo.x).toFixed(1) + ' ' + (q[1] - yo.y).toFixed(1) + ')'); }
  }
  // los nombres de las calles, rectos y pocos: primero los de las avenidas y los más largos, sin pisar nada
  function nombres3d(g) {
    g.textContent = ''; if (tres.sigue) return; var W = vb.w, H = vb.h, e = tres.escala(), cajas = tapas.concat(cajasParada()), puestos = {}, n = 0, tope = Math.round(W * H / 42000) + 2, fr = document.createDocumentFragment();
    posMarcas.forEach(function (p) { var c = p[2].caja; cajas.push([p[0], p[1] + 14, 26, 42]); if (c) cajas.push([p[0] + c[0], p[1] + c[1], c[2], c[3]]); });
    if (!sel) enPantalla().forEach(function (q) { var r = q[2] ? 11 : 5; cajas.push([q[0], q[1], r, r]); }); // ni las calles ni el río tapan por dónde van
    var pon = function (x, y, t, clase, f) {
      var q = tres.pos(x, y), w = t.length * f + 6; if (!q[2] || q[0] < w + 4 || q[0] > W - w - 4 || q[1] < 34 || q[1] > H - 46 || cajas.some(function (c) { return Math.abs(c[0] - q[0]) < c[2] + w && Math.abs(c[1] - q[1]) < c[3] + 9; })) return false;
      cajas.push([q[0], q[1], w + 12, 16]); var s = el('text', { 'class': clase, x: q[0].toFixed(1), y: (q[1] + 4).toFixed(1) }); s.textContent = t; fr.appendChild(s); return true;
    };
    ((D.areas || {}).nombres || []).forEach(function (a) { (a[1] || []).some(function (q) { return pon(q[0], q[1], a[0], 'oc-pl-agua-n', 4.2); }); });
    (D.etq3 || (D.etq3 = (D.etiquetas || []).filter(function (q) { return q[3].length < 26; }).sort(function (a, b) { return a[4] - b[4] || b[5] - a[5]; }))).some(function (q) {
      if (n >= tope) return true; if (puestos[q[3]] || q[5] * e < 46) return false; if (pon(q[0], q[1], q[3], 'oc-c-nombre-3d', 3.2)) { puestos[q[3]] = 1; n++; } return false;
    });
    g.appendChild(fr);
  }

  // ---------- ruta de penitencia del día ----------
  // Rejilla de «sitios para verlas»: los puntos de todos los recorridos de la jornada agrupados cada ~120 m.
  // Desde donde estés, elige la siguiente parada a la que llegas andando (70 m/min) antes de que pase una cofradía que
  // aún no has visto, con la menor espera; en modo «evitar la bulla» penaliza las zonas donde coinciden muchas.
  var rForm = $('[data-ruta-form]'), rParadas = $('[data-ruta-paradas]'), rInicio = $('[data-ruta-inicio]');
  var TIPOS = { bar: 'Bar o cafetería', comer: 'Para comer', tienda: 'Tienda de alimentación', panaderia: 'Panadería', agua: 'Fuente de agua', aseo: 'Aseos', farmacia: 'Farmacia' };
  function opcionesInicio() {
    var L = limites(); rInicio.textContent = '';
    for (var m = Math.ceil(L[0] / 30) * 30; m <= L[1] - 60; m += 30) { var o = document.createElement('option'); o.value = m; o.textContent = hhmm(m); rInicio.appendChild(o); }
    var cerca = Math.max(+rInicio.options[0].value, Math.round(T / 30) * 30); rInicio.value = Math.min(cerca, +rInicio.options[rInicio.options.length - 1].value);
  }
  function planificar(t0, horas, modo) {
    var ev = [], celdas = {};
    delDia().forEach(function (h) { var pts = h.t.paso || h.t.cruz; pts.forEach(function (p) { if (p[6]) return; var k = Math.round(p[0] / 120) + ':' + Math.round(p[1] / 120); var c = celdas[k] || (celdas[k] = { x: 0, y: 0, n: 0, ev: [], lugar: p[3] }); c.x += p[0]; c.y += p[1]; c.n++; c.ev.push({ t: p[2], h: h, lugar: p[3] }); }); });
    var lista = Object.keys(celdas).map(function (k) { var c = celdas[k]; c.x /= c.n; c.y /= c.n; return c; });
    var bulla = function (c, t) { var n = 0, vistas = {}; lista.forEach(function (o) { if (Math.hypot(o.x - c.x, o.y - c.y) > 300) return; o.ev.forEach(function (e) { if (Math.abs(e.t - t) <= 45 && !vistas[e.h.s]) { vistas[e.h.s] = 1; n++; } }); }); return n + (c.ev.some(function (e) { return /carrera oficial|campana|catedral/i.test(e.lugar); }) ? 4 : 0); };
    var pos = yo && Math.hypot(yo.x, yo.y) < 15000 ? { x: yo.x, y: yo.y } : null, t = t0, fin = t0 + horas * 60, vistas = {}, paradas = [];
    while (t < fin && paradas.length < 10) {
      var mejor = null;
      lista.forEach(function (c) {
        var andar = pos ? Math.hypot(c.x - pos.x, c.y - pos.y) / 70 : 0, llega = t + andar + (pos ? 4 : 0);
        if (andar > 30) return; // más de media hora andando entre bullas no es realista
        c.ev.forEach(function (e) {
          if (vistas[e.h.s] || e.t < llega + 2 || e.t > llega + 60 || e.t > fin) return;
          // cuántas cofradías aún no vistas pasan por aquí en la hora siguiente (esperarlas en el mismo sitio)
          var nuevas = {}; c.ev.forEach(function (o) { if (!vistas[o.h.s] && o.t >= e.t && o.t <= Math.min(fin, e.t + 60)) { if (!nuevas[o.h.s] || o.t < nuevas[o.h.s].t) nuevas[o.h.s] = o; } });
          var nn = Object.keys(nuevas).length, b = bulla(c, e.t);
          var valor = nn / ((e.t - t) + andar + 10);
          if (modo === 'tranquilo') valor /= (1 + b * 0.3) * (/carrera|catedral|tribuna|oficial|campana/i.test(e.lugar) ? 3 : 1);
          if (!mejor || valor > mejor.valor) mejor = { valor: valor, c: c, t: e.t, andar: andar, nuevas: nuevas, bulla: b };
        });
      });
      if (!mejor) { t += 30; continue; } // hueco sin cofradías a mano: se espera media hora y se vuelve a mirar
      var vistasAqui = Object.keys(mejor.nuevas).map(function (s) { return mejor.nuevas[s]; }).sort(function (a, b) { return a.t - b.t; });
      vistasAqui.forEach(function (e) { vistas[e.h.s] = 1; });
      var sit = (D.sitios || []).map(function (s) { return [s, Math.hypot(s[0] - mejor.c.x, s[1] - mejor.c.y)]; }).filter(function (s) { return s[1] < 160; }).sort(function (a, b) { return a[1] - b[1]; });
      paradas.push({ c: mejor.c, t: mejor.t, andar: mejor.andar, ven: vistasAqui, bulla: mejor.bulla, sitios: sit });
      pos = { x: mejor.c.x, y: mejor.c.y };
      t = vistasAqui[vistasAqui.length - 1].t + 10;
    }
    return paradas;
  }
  // ---------- tramos a pie por las calles del propio plano ----------
  // Grafo ligero con las líneas de calles ya cargadas (nodos de coordenada idéntica = cruces). Las calles que acaban a pocos metros
  // de otra (cruces que la simplificación quitó del trazado) se unen a ella. Si no hay camino verosímil, se deja la recta.
  var grafo = null;
  function crearGrafo() {
    var id = {}, nx = [], ny = [], ady = [], segs = [], puntas = [];
    function nodo(x, y) { var k = x + ',' + y, i = id[k]; if (i === undefined) { i = nx.length; id[k] = i; nx.push(x); ny.push(y); ady.push([]); } return i; }
    function arista(a, b) { if (a === b) return; var d = Math.hypot(nx[a] - nx[b], ny[a] - ny[b]); ady[a].push([b, d]); ady[b].push([a, d]); }
    [D.calles, D.principales].forEach(function (ls) {
      ls.forEach(function (l) {
        var prev = -1, primero = -1;
        for (var i = 0; i < l.length; i += 2) { var n = nodo(l[i], l[i + 1]); if (primero < 0) primero = n; if (prev >= 0 && prev !== n) { arista(prev, n); segs.push([prev, n]); } prev = n; }
        if (primero >= 0 && prev >= 0) { puntas.push(primero); if (prev !== primero) puntas.push(prev); }
      });
    });
    var C = 25, cel = {};
    function celdas(a, b, f) { var L = Math.hypot(nx[b] - nx[a], ny[b] - ny[a]), n = Math.max(1, Math.ceil(L / 12)); for (var s = 0; s <= n; s++) { f(Math.floor((nx[a] + (nx[b] - nx[a]) * s / n) / C) + ':' + Math.floor((ny[a] + (ny[b] - ny[a]) * s / n) / C)); } }
    segs.forEach(function (s, i) { var vistos = {}; celdas(s[0], s[1], function (k) { if (vistos[k]) return; vistos[k] = 1; (cel[k] || (cel[k] = [])).push(i); }); });
    var hechas = {};
    puntas.forEach(function (p) {
      if (hechas[p] || ady[p].length > 1) return; hechas[p] = 1;
      var cx = Math.floor(nx[p] / C), cy = Math.floor(ny[p] / C), mejor = null;
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) (cel[(cx + a) + ':' + (cy + b)] || []).forEach(function (si) {
        var A = segs[si][0], B = segs[si][1]; if (A === p || B === p) return;
        var dx = nx[B] - nx[A], dy = ny[B] - ny[A], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((nx[p] - nx[A]) * dx + (ny[p] - ny[A]) * dy) / L2));
        var px = nx[A] + dx * t, py = ny[A] + dy * t, d = Math.hypot(nx[p] - px, ny[p] - py);
        if (d <= 7 && (!mejor || d < mejor.d)) mejor = { d: d, A: A, B: B, t: t, px: px, py: py };
      });
      if (!mejor) return;
      if (mejor.t <= 0.02) arista(p, mejor.A); else if (mejor.t >= 0.98) arista(p, mejor.B);
      else { var q = nx.length; nx.push(mejor.px); ny.push(mejor.py); ady.push([]); arista(q, mejor.A); arista(q, mejor.B); arista(p, q); }
    });
    // Componentes conexas: las paradas se atan siempre a la red grande, no a un trozo de calle suelto.
    var comp = new Array(nx.length), tam = [];
    for (var s0 = 0; s0 < nx.length; s0++) {
      if (comp[s0] !== undefined) continue;
      var pila = [s0], c = tam.length, n = 0; comp[s0] = c;
      while (pila.length) { var u0 = pila.pop(); n++; ady[u0].forEach(function (e) { if (comp[e[0]] === undefined) { comp[e[0]] = c; pila.push(e[0]); } }); }
      tam.push(n);
    }
    var G = 60, rej = {};
    nx.forEach(function (x, i) { if (!ady[i].length) return; var k = Math.floor(x / G) + ':' + Math.floor(ny[i] / G); (rej[k] || (rej[k] = [])).push(i); });
    return { nx: nx, ny: ny, ady: ady, rej: rej, G: G, comp: comp, tam: tam };
  }
  function nodoCerca(g, x, y) {
    var cx = Math.floor(x / g.G), cy = Math.floor(y / g.G), best = -1, bd = 1e9;
    for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) (g.rej[(cx + a) + ':' + (cy + b)] || []).forEach(function (i) { if (g.tam[g.comp[i]] < 300) return; var d = Math.hypot(g.nx[i] - x, g.ny[i] - y); if (d < bd) { bd = d; best = i; } });
    return bd <= 120 ? best : -1;
  }
  // Camino por calles entre dos puntos del plano: [[x,y],…] o null si no hay uno verosímil (entonces se dibuja la recta).
  function caminoPorCalles(a, b) {
    if (!D.calles) return null;
    if (!grafo) grafo = crearGrafo();
    var g = grafo, recta = Math.hypot(b.x - a.x, b.y - a.y), s = nodoCerca(g, a.x, a.y), t = nodoCerca(g, b.x, b.y);
    if (s < 0 || t < 0) return null;
    var tope = recta * 2.6 + 500, dist = {}, de = {}, cola = [[0, s]]; dist[s] = 0;
    while (cola.length) {
      var mi = 0; for (var i = 1; i < cola.length; i++) if (cola[i][0] < cola[mi][0]) mi = i; // cola pequeña: basta el mínimo lineal
      var cur = cola.splice(mi, 1)[0], d = cur[0], u = cur[1];
      if (u === t) break; if (d > dist[u] || d > tope) continue;
      g.ady[u].forEach(function (e) { var nd = d + e[1]; if (nd < (dist[e[0]] === undefined ? 1e9 : dist[e[0]])) { dist[e[0]] = nd; de[e[0]] = u; cola.push([nd, e[0]]); } });
    }
    if (dist[t] === undefined || dist[t] > tope) return null;
    var ruta = [[b.x, b.y]], u2 = t; ruta.push([g.nx[t], g.ny[t]]);
    while (u2 !== s) { u2 = de[u2]; ruta.push([g.nx[u2], g.ny[u2]]); }
    ruta.push([a.x, a.y]); return ruta.reverse();
  }
  function pintarRuta(paradas) {
    rParadas.textContent = '';
    var vieja = capas.mundo.querySelector('.oc-c-ruta-mia'); if (vieja) vieja.remove(); mia = null; claveRot = ''; if (tres) fijos3d(laSuya());
    if (!paradas) return;
    if (!paradas.length) { var li0 = document.createElement('li'); li0.className = 'oc-ruta-vacia'; li0.textContent = 'A esas horas no queda ninguna cofradía por ver. Prueba a empezar antes.'; rParadas.appendChild(li0); return; }
    var g = el('g', { 'class': 'oc-c-ruta-mia' }); capas.mundo.insertBefore(g, capas.marcas.nextSibling); // encima de los medallones: el número manda
    var mm = [];
    g.appendChild(el('path', { 'class': 'oc-c-camino', d: paradas.map(function (p, i) {
      if (!i) mm.push(p.c.x, p.c.y);
      if (!i) return 'M' + p.c.x.toFixed(0) + ' ' + p.c.y.toFixed(0);
      var ruta = null; try { ruta = caminoPorCalles(paradas[i - 1].c, p.c); } catch (e) { ruta = null; }
      (ruta ? ruta.slice(1) : [[p.c.x, p.c.y]]).forEach(function (q) { mm.push(q[0], q[1]); });
      if (!ruta) return 'L' + p.c.x.toFixed(0) + ' ' + p.c.y.toFixed(0);
      return ruta.slice(1).map(function (q) { return 'L' + q[0].toFixed(0) + ' ' + q[1].toFixed(0); }).join('');
    }).join('') }));
    mia = { p: mm, paradas: paradas }; claveRot = ''; if (tres) { fijos3d(laSuya()); setTimeout(colocarMarcas, 0); }
    var xs = [], ys = [];
    paradas.forEach(function (p, i) {
      xs.push(p.c.x); ys.push(p.c.y);
      var m = el('g', { 'class': 'oc-c-parada', transform: 'translate(' + p.c.x.toFixed(0) + ' ' + p.c.y.toFixed(0) + ') scale(' + Z.toFixed(3) + ')' });
      m.appendChild(el('circle', { r: '14' })); var tx = el('text', { y: '5' }); tx.textContent = i + 1; m.appendChild(tx); g.appendChild(m);
      var li = document.createElement('li'); li.className = 'oc-ruta-parada';
      var cab = document.createElement('div'); cab.className = 'oc-ruta-cab';
      var n = document.createElement('span'); n.className = 'oc-ruta-n'; n.textContent = i + 1;
      var h = document.createElement('div');
      var lug = document.createElement('strong'); lug.textContent = hhmm(p.ven[0].t - 5) + ' · ' + (!p.ven[0].lugar || /^salida$/i.test(p.ven[0].lugar) ? 'A la salida de ' + p.ven[0].h.n : p.ven[0].lugar);
      var meta = document.createElement('span'); meta.textContent = (i ? 'Andando unos ' + Math.max(1, Math.round(p.andar)) + ' min desde la parada anterior · ' : '') + 'Afluencia ' + (p.bulla > 5 ? 'alta' : p.bulla > 2 ? 'media' : 'baja');
      h.appendChild(lug); h.appendChild(meta); cab.appendChild(n); cab.appendChild(h); li.appendChild(cab);
      var ul = document.createElement('ul'); ul.className = 'oc-ruta-ven';
      p.ven.forEach(function (e) { var x = document.createElement('li'); var b = document.createElement('b'); b.textContent = hhmm(e.t); var s = document.createElement('span'); s.textContent = e.h.n; x.appendChild(b); x.appendChild(s); ul.appendChild(x); });
      li.appendChild(ul);
      var cerca = {}; p.sitios.forEach(function (s) { var t2 = s[0][2]; if (!cerca[t2]) cerca[t2] = s; });
      var sit = document.createElement('div'); sit.className = 'oc-ruta-sitios';
      ['bar', 'comer', 'tienda', 'panaderia', 'agua', 'aseo', 'farmacia'].forEach(function (t2) { var s = cerca[t2]; if (!s) return; var ll = aLatLon(s[0][0], s[0][1]); var a = document.createElement('a'); a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((s[0][3] || TIPOS[t2]) + ' ' + ll[0].toFixed(5) + ',' + ll[1].toFixed(5)); a.target = '_blank'; a.rel = 'noopener'; a.textContent = TIPOS[t2] + (s[0][3] ? ': ' + s[0][3] : '') + ' (' + Math.round(s[1] / 10) * 10 + ' m)'; sit.appendChild(a); });
      if (sit.childNodes.length) li.appendChild(sit);
      var ll2 = aLatLon(p.c.x, p.c.y), ir = document.createElement('a'); ir.className = 'oc-btn is-quiet'; ir.href = 'https://www.google.com/maps/dir/?api=1&destination=' + ll2[0].toFixed(6) + ',' + ll2[1].toFixed(6) + '&travelmode=walking'; ir.target = '_blank'; ir.rel = 'noopener'; ir.textContent = 'Cómo llegar';
      li.appendChild(ir);
      rParadas.appendChild(li);
    });
    encuadrar(xs.concat(xs.map(function (x) { return x + 200; })), ys.concat(ys.map(function (y) { return y + 200; })), true);
    mapa.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }
  rForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var modo = (rForm.querySelector('input[name="modo"]:checked') || {}).value || 'maximo';
    pintarRuta(planificar(+rInicio.value, +$('[data-ruta-horas]').value, modo));
  });

  // Los datos del plano, con tiempo máximo: con mala cobertura la petición no se queda colgada. Si falla, un botón lo reintenta.
  function pedirDatos(url, ms) {
    var ac = window.AbortController ? new AbortController() : null, t;
    var tope = new Promise(function (ok, ko) { t = setTimeout(function () { if (ac) ac.abort(); ko(new Error('tiempo')); }, ms); });
    return Promise.race([tope, fetch(url, ac ? { signal: ac.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })])
      .then(function (j) { clearTimeout(t); return j; }, function (e) { clearTimeout(t); throw e; });
  }
  var arrancado = false;
  function cargar(e) {
    var viejo = mapa.querySelector('.oc-calle-reintentar'); if (viejo) viejo.remove();
    var reintento = !!e;
    mapa.classList.remove('is-error'); mapa.setAttribute('aria-busy', 'true');
    pedirDatos(sec.getAttribute('data-calle'), 30000).then(function (j) {
      mapa.removeAttribute('aria-busy'); if (arrancado) return;
      arrancado = true; try { empezar(j); } catch (err) { arrancado = false; fallo(); }
    }, fallo);
    function fallo() {
      mapa.removeAttribute('aria-busy'); mapa.classList.add('is-error');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'oc-calle-reintentar';
      b.textContent = navigator.onLine === false ? 'Sin conexión. Toca para volver a intentarlo.' : 'No se ha podido cargar el plano. Toca para volver a intentarlo.';
      b.addEventListener('click', cargar); mapa.appendChild(b);
      if (reintento) b.focus({ preventScroll: true }); // si falla otra vez tras tocar, el foco (y el lector de pantalla) vuelve al aviso
    }
  }
  cargar();
  function empezar(j) {
    D = j; calcularLimites(); dibujarPlano();
    var hoy = hoyISO(), dHoy = null; for (var k in fechas) if (fechas[k] === hoy) dHoy = k;
    var botones = $$('[data-dia]').map(function (b) { return b.getAttribute('data-dia'); });
    // salidas extraordinarias: la próxima se destaca; las ya celebradas se apagan (se comprueba aquí, no al compilar)
    var proxima = null;
    $$('[data-fecha]').forEach(function (b) {
      var f = b.getAttribute('data-fecha'), pasada = f < hoy;
      b.classList.toggle('is-pasada', pasada);
      if (!pasada && !proxima) { proxima = b.getAttribute('data-dia'); b.classList.add('is-proxima'); b.setAttribute('aria-label', b.textContent + ' (próxima salida)'); }
      if (pasada) b.setAttribute('aria-label', b.textContent + ' (ya celebrada)');
    });
    // ?dia=<jornada> (desde la portada o desde «Hoy») manda; si no, la jornada de hoy; si no, la próxima salida extraordinaria;
    // si no, la jornada con más cofradías (la primera, Viernes de Dolores, suele tener muy pocas)
    var q = new URLSearchParams(location.search), pedido = q.get('dia');
    var masLlena = botones.filter(function (d) { return !document.querySelector('[data-dia="' + d.replace(/"/g, '\\"') + '"][data-fecha]'); }).sort(function (a, b) { return D.hermandades.filter(function (h) { return h.d === b; }).length - D.hermandades.filter(function (h) { return h.d === a; }).length; })[0];
    ponerDia(pedido && botones.indexOf(pedido) >= 0 ? pedido : dHoy && botones.indexOf(dHoy) >= 0 ? dHoy : proxima || masLlena || botones[0]);
    // ?t=<minutos> y ?h=<hermandad>: se llega desde la portada a la misma hora y, si se tocó un medallón, con su ficha abierta
    var tq = +q.get('t'); if (q.get('t') && isFinite(tq)) { T = Math.max(+rango.min, Math.min(+rango.max, tq)); rango.value = T; capas.yaEncuadrado = false; dibujarRutas(); actualizar(); }
    var hq = q.get('h'), hh = hq && delDia().filter(function (x) { return x.s === hq; })[0]; if (hh) abrir(hh);
    // solo si cambia el tamaño del plano: en el iPhone la barra de Safari lanza «resize» al plegarse, pero el plano (en svh) no cambia
    var tamAntes = mapa.clientWidth + 'x' + mapa.clientHeight;
    window.addEventListener('resize', function () { var t = mapa.clientWidth + 'x' + mapa.clientHeight; if (t === tamAntes) return; tamAntes = t; capas.yaEncuadrado = false; dibujarRutas(); if (sel) marcarSel(sel); actualizar(); });
  }
})();
