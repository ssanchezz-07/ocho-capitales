/* Ocho Capitales: interacción. Tema, ciudad, jornada de hoy, hoja «Más», buscador, filtros, noticias y favoritos. */
(function () {
  'use strict';
  var BASE = window.OC_BASE || '/';
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { if (v == null || v === '') localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } },
    json: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  };
  // ---------- fondo de los planos (plano.js y calle.js): lo pinta plano-pintor.js en un hilo aparte ----------
  var URL_PINTOR = document.currentScript && document.currentScript.getAttribute('data-pintor'), hilo = null, sinHilo = false, tHilo = 0, tareas = {}, nTarea = 0, nEscena = 0, vivas = [], pintorP = null;
  function pintorAqui() { return pintorP || (pintorP = new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = URL_PINTOR; s.onload = function () { ok(window.OCPintor); }; s.onerror = ko; document.head.appendChild(s); })); }
  function elHilo() {
    if (hilo || sinHilo) return hilo;
    try {
      if (!window.Worker || !window.OffscreenCanvas || !OffscreenCanvas.prototype.transferToImageBitmap || !window.ImageBitmapRenderingContext) throw 0;
      hilo = new Worker(URL_PINTOR);
      hilo.onmessage = function (e) { clearTimeout(tHilo); tHilo = 0; for (var k in tareas) if (+k !== e.data.n) { vigila(); break; } var f = tareas[e.data.n]; delete tareas[e.data.n]; if (e.data.error) return caeHilo(f); if (f) f(e.data.im); else if (e.data.im) e.data.im.close(); };
      hilo.onerror = function () { caeHilo(); };
    } catch (er) { sinHilo = true; hilo = null; }
    return hilo;
  }
  // si el hilo falla (navegador antiguo, sin memoria…), se sigue pintando en la página
  function caeHilo(f) { clearTimeout(tHilo); tHilo = 0; if (hilo) hilo.terminate(); hilo = null; sinHilo = true; var fs = f ? [f] : []; for (var k in tareas) fs.push(tareas[k]); tareas = {}; fs.forEach(function (g) { g(null); }); }
  // Fondo de un plano. «padre»: donde van los lienzos (cajas de 1,5 × 1,5 la vista), delante de «antes»; «trazos»: [{ el, d, orilla, capa, fuera }];
  // «limites»: hasta dónde llega el dibujo. Lo pintado se desliza y escala con la vista hasta que llega lo nuevo; donde aún no hay,
  // se ve la ciudad entera pintada antes, a menos detalle: nunca asoma vacío ni se espera a nada.
  function vigila() { if (!tHilo) tHilo = setTimeout(function () { tHilo = setTimeout(function () { tHilo = 0; caeHilo(); }, 1500); }, 5500); } // un hilo que no contesta ni falla (en dos plazos: al volver de tener el móvil bloqueado, el primero ya ha vencido)
  var BORDE = 0.05; // la franja de cada lado que se funde con la vista de lejos
  function Fondo(o) {
    var id = ++nEscena, W = 1, H = 1, C = null, frente = null, lejos = null, ocupado = false, cola = null, tLejos = 0, muerto = false;
    var nuevo = function (c) { var n = document.createElement('canvas'); n.className = 'oc-pl-cv ' + c; n.setAttribute('aria-hidden', 'true'); n.style.visibility = 'hidden'; o.padre.insertBefore(n, o.antes); return { n: n, v: null, clave: '' }; };
    lejos = nuevo('oc-pl-cv-lejos'); frente = nuevo('oc-pl-cv-frente');
    var unicas = {}; o.trazos.forEach(function (t) { t.cl = t.el.getAttribute('class') + (t.fuera ? ' f' : ''); unicas[t.cl] = unicas[t.cl] || t.el; });
    var escena = { mascara: o.mascara || null, arriba: !!o.arriba, trazos: o.trazos.map(function (t) { return { d: t.d, orilla: t.orilla || '', capa: t.capa, cl: t.cl, fuera: !!t.fuera }; }) };
    // los colores y grosores, los del CSS (leídos de los trazados del SVG)
    function estilos() {
      var r = {}, num = function (v) { v = parseFloat(v); return isNaN(v) ? 1 : v; };
      for (var cl in unicas) {
        var cs = getComputedStyle(unicas[cl]); if (cs.display === 'none') continue; var op = num(cs.opacity), s = cs.stroke && cs.stroke !== 'none';
        r[cl] = { fill: cs.fill && cs.fill !== 'none' ? cs.fill : '', fa: op * num(cs.fillOpacity), stroke: s ? cs.stroke : '', sa: op * num(cs.strokeOpacity), w: parseFloat(cs.strokeWidth) || 1, cap: cs.strokeLinecap || 'butt', join: cs.strokeLinejoin || 'miter',
          guion: s && cs.strokeDasharray && cs.strokeDasharray !== 'none' ? cs.strokeDasharray.split(/[\s,]+/).map(parseFloat) : [], luz: (cs.getPropertyValue('--luz') || '').trim(), dentro: +cs.getPropertyValue('--luz-dentro') || 0 };
      }
      return r;
    }
    function encargar(c, v, vista, clave) {
      ocupado = true; c.clave = clave; var deLejos = c === lejos;
      var listo = function (im) {
        if (muerto) { if (im && im.close) im.close(); return; }
        if (!im) return encargarAqui(deLejos ? null : v, vista, clave);
        if (c.n.width !== vista.pw || c.n.height !== vista.ph) { c.n.width = vista.pw; c.n.height = vista.ph; }
        c.n.getContext('bitmaprenderer').transferFromImageBitmap(im); puesto(c, v);
      };
      var h = elHilo(); if (!h) return encargarAqui(deLejos ? null : v, vista, clave);
      var m = { id: id, n: ++nTarea, vista: vista }; tareas[m.n] = listo;
      if (vivas.indexOf(id) < 0) { m.escena = escena; vivas.push(id); if (vivas.length > 3) h.postMessage({ soltar: vivas.shift() }); }
      h.postMessage(m); vigila();
    }
    // sin hilo: en la página, sin la vista de lejos (sería otra parada)
    function encargarAqui(v, vista, clave) {
      if (!v) { ocupado = false; return siguiente(); }
      ocupado = true; pintorAqui().then(function (P) {
        if (muerto) return;
        // el lienzo que recibía las imágenes del hilo no se puede pintar: se cambia por otro, ya pintado, en el mismo sitio
        var viejo = frente, c = frente; if (!c.aqui) { c = nuevo('oc-pl-cv-frente'); c.aqui = true; }
        c.clave = clave; if (c.n.width !== vista.pw || c.n.height !== vista.ph) { c.n.width = vista.pw; c.n.height = vista.ph; }
        P.pintar(escena, vista, c.n.getContext('2d'));
        if (c !== viejo) { frente = c; if (viejo.n.style.visibility !== 'hidden') c.n.style.visibility = ''; viejo.n.remove(); }
        puesto(c, v);
      }).catch(function () { ocupado = false; });
    }
    function puesto(c, v) {
      var primera = c === frente && c.n.style.visibility === 'hidden'; c.v = v; ocupado = false;
      if (primera && !api.oculto) {
        c.n.style.visibility = '';
        if (!o.calm) { c.n.style.transition = 'none'; c.n.style.opacity = '0'; c.n.getBoundingClientRect(); c.n.style.transition = ''; c.n.style.opacity = ''; }
        if (o.alLlegar) o.alLlegar();
      }
      colocar(); siguiente();
    }
    function siguiente() { if (cola && !ocupado) { var q = cola; cola = null; api.pedir(q); } else if (!ocupado && !sinHilo) { clearTimeout(tLejos); tLejos = setTimeout(pedirLejos, lejos.v ? 900 : 250); } }
    function pedirLejos() {
      if (ocupado || cola || api.oculto || !o.limites || !frente.v) return;
      var L = o.limites(), w = Math.max(L[2] - L[0], (L[3] - L[1]) * W / H), h = w * H / W, g = 1400 / Math.max(W, H), pw = Math.round(W * g), ph = Math.round(H * g), k = pw / w, ax = (L[0] + L[2] - w) / 2, ay = (L[1] + L[3] - h) / 2, es = estilos(), zl = Math.pow(2, Math.round(Math.log(frente.v.w / W) / Math.LN2 * 2) / 2), clave = JSON.stringify([ax, ay, k, zl, es]); // la luz, al ancho que tiene en lo pintado con detalle: así casan
      if (clave === lejos.clave) return;
      encargar(lejos, { x: ax + w / 6, y: ay + h / 6, w: w / 1.5, h: h / 1.5 }, { pw: pw, ph: ph, ax: ax, ay: ay, k: k, px: 1 / k, pxLuz: zl, estilos: es }, clave);
    }
    var pon = function (n, p, v) { if (n.style[p] !== v) n.style[p] = v; };
    // cada lienzo, desde la vista con la que se pintó (c.v) hasta la que enseña la caja (C.a); C.v es lo que se ve de verdad
    function colocar() {
      if (!C) return;
      [lejos, frente].forEach(function (c) { if (c.v) pon(c.n, 'transform', c.v.x === C.a.x && c.v.y === C.a.y && c.v.w === C.a.w ? 'none' : 'translate(' + ((c.v.x - c.v.w / 4 - C.a.x + C.a.w / 4) / C.a.w * W).toFixed(2) + 'px,' + ((c.v.y - c.v.h / 4 - C.a.y + C.a.h / 4) / C.a.w * W).toFixed(2) + 'px) scale(' + (c.v.w / C.a.w).toFixed(5) + ')'); });
      var f = frente.v, l = lejos.v, v = C.v;
      if (!l || api.oculto || !f) return pon(lejos.n, 'visibility', 'hidden');
      var fx = f.x - f.w * (0.25 - 1.5 * BORDE), fy = f.y - f.h * (0.25 - 1.5 * BORDE), fw = f.w * 1.5 * (1 - 2 * BORDE), fh = f.h * 1.5 * (1 - 2 * BORDE);
      if (fx <= v.x && fy <= v.y && fx + fw >= v.x + v.w && fy + fh >= v.y + v.h) return pon(lejos.n, 'visibility', 'hidden');
      // el hueco de lo que ya está pintado con detalle
      var e = W / l.w, a = ((fx - l.x + l.w / 4) * e).toFixed(1) + 'px', b = ((fy - l.y + l.h / 4) * e).toFixed(1) + 'px', c = ((fx + fw - l.x + l.w / 4) * e).toFixed(1) + 'px', d = ((fy + fh - l.y + l.h / 4) * e).toFixed(1) + 'px';
      pon(lejos.n, 'clipPath', 'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,' + a + ' ' + b + ',' + a + ' ' + d + ',' + c + ' ' + d + ',' + c + ' ' + b + ',' + a + ' ' + b + ')'); pon(lejos.n, 'visibility', '');
    }
    var api = {
      oculto: false,
      // a: la vista de la caja; v: la que se ve ahora
      colocar: function (a, v, w, h) { C = { a: a, v: v }; W = w; H = h; colocar(); },
      pedir: function (v) {
        if (ocupado) { cola = v; return; }
        var dpr = Math.min(2, window.devicePixelRatio || 1), pw = Math.round(W * 1.5 * dpr), ph = Math.round(H * 1.5 * dpr), k = pw / (v.w * 1.5), es = estilos(), clave = JSON.stringify([v.x, v.y, v.w, pw, ph, es]);
        if (W < 2 || H < 2) return; if (clave === frente.clave && frente.v) return siguiente();
        encargar(frente, v, { pw: pw, ph: ph, ax: v.x - v.w / 4, ay: v.y - v.h / 4, k: k, px: dpr / k, borde: elHilo() ? BORDE : 0, estilos: es }, clave);
      },
      // hasta que llegue otra imagen, nada (el vuelo de la portada enseña el SVG)
      ocultar: function (si) { api.oculto = si; if (si) cola = null; frente.v = null; frente.clave = ''; frente.n.style.visibility = 'hidden'; colocar(); },
      soltar: function () { muerto = true; clearTimeout(tLejos); lejos.n.remove(); frente.n.remove(); var i = vivas.indexOf(id); if (i >= 0) { vivas.splice(i, 1); if (hilo) hilo.postMessage({ soltar: id }); } }
    };
    return api;
  }
  // ---------- Recorridos de una jornada, para los dos planos (plano.js y calle.js) ----------
  // Cada hermandad con su color y, donde varias pasan por la misma calle, sus trazos en paralelo, como en un plano de metro (si no, la
  // última tapaba a las demás). Todo son trazos planos sobre un filo oscuro: ni sombras ni filtros, que Safari repinta caros.
  function oklab(hex) {
    var c = [1, 3, 5].map(function (i) { var v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    var l = Math.cbrt(0.4122 * c[0] + 0.5363 * c[1] + 0.0515 * c[2]), m = Math.cbrt(0.2119 * c[0] + 0.6807 * c[1] + 0.1074 * c[2]), s = Math.cbrt(0.0883 * c[0] + 0.2817 * c[1] + 0.63 * c[2]);
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  }
  function deOklab(L, a, b) {
    var l = Math.pow(L + 0.3963 * a + 0.2158 * b, 3), m = Math.pow(L - 0.1056 * a - 0.0639 * b, 3), s = Math.pow(L - 0.0895 * a - 1.2915 * b, 3);
    return '#' + [4.0767 * l - 3.3077 * m + 0.231 * s, -1.2684 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s].map(function (v) {
      v = Math.max(0, Math.min(1, v)); v = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return ('0' + Math.round(v * 255).toString(16)).slice(-2);
    }).join('');
  }
  var PALETA = ['#e0b84f', '#e8735a', '#5fb3d9', '#9c7ce0', '#6cc58a', '#e86fa6', '#efe4c8', '#4fc7c0', '#b98050', '#d9a6e8', '#7f9cf5', '#b5d94c', '#f5b3a4', '#8fa3b8'];
  window.OCRutas = {
    // Un color por hermandad: el de su hábito (o la paleta, sin dato). Hay muchos morados y negros el mismo día: el que se parece a otro ya
    // puesto se mueve en luz y en tono, lo justo para distinguirse. Devuelve [{ c: color, igual: si es el del hábito tal cual }]
    colores: function (hs) {
      var puestos = [], sal = hs.map(function () { return null; });
      var lejos = function (o) { var d = 9; puestos.forEach(function (p) { d = Math.min(d, Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2])); }); return d; };
      var poner = function (i, hex, igual) { puestos.push(oklab(hex)); sal[i] = { c: hex, igual: igual }; };
      // primero, un hábito de cada color (el suyo, sin tocar); después, los repetidos y los que no tienen dato
      var cola = [];
      hs.forEach(function (h, i) { var b = h.col || h.coln0; if (b && /^#[0-9a-f]{6}$/i.test(b) && lejos(oklab(b)) >= 0.1) poner(i, b, true); else cola.push([i, b]); });
      cola.forEach(function (q) {
        var mejor = null, nota = -1, cands = [];
        if (q[1] && /^#[0-9a-f]{6}$/i.test(q[1])) {
          // si ni así se separa (un día con tres blancos o cuatro negros), la paleta: distinguirlo importa más que el parecido
          var o = oklab(q[1]), c = Math.max(0.05, Math.hypot(o[1], o[2])), t = Math.atan2(o[2], o[1]);
          [[0.1, 0], [-0.12, 0], [0, 0.45], [0, -0.45], [0.1, 0.45], [0.1, -0.45], [-0.12, 0.45], [-0.12, -0.45], [0.04, 0.85], [0.04, -0.85], [-0.1, 0.85], [-0.1, -0.85]].forEach(function (v) { var L = Math.min(0.92, Math.max(0.66, o[0] + v[0])); cands.push(deOklab(L, c * Math.cos(t + v[1]), c * Math.sin(t + v[1]))); });
        }
        cands = cands.concat(PALETA);
        cands.some(function (x) { var d = lejos(oklab(x)); if (d > nota) { nota = d; mejor = x; } return d >= 0.1; });
        poner(q[0], mejor, false);
      });
      return sal;
    },
    // El nombre de una hermandad junto a su medallón: en dos líneas si es largo
    nombre: function (clase, n) {
      var NS = 'http://www.w3.org/2000/svg', t = document.createElementNS(NS, 'text'), l = [n.length > 34 ? n.slice(0, 33).replace(/\s+\S*$/, '') + '…' : n]; t.setAttribute('class', clase);
      if (l[0].length > 15) { var m = l[0].length / 2, c = -1; for (var i = 0; i < l[0].length; i++) if (l[0][i] === ' ' && Math.abs(i - m) < Math.abs(c - m)) c = i; if (c > 0) l = [l[0].slice(0, c), l[0].slice(c + 1)]; }
      l.forEach(function (x) { var s = document.createElementNS(NS, 'tspan'); s.textContent = x; t.appendChild(s); });
      t.oc = { n: l.length, w: Math.max.apply(null, l.map(function (x) { return x.length; })), pos: -1 }; return t;
    },
    // Coloca los nombres sin que se pisen: debajo, encima, a un lado o en diagonal al medallón, donde menos tape. El que no cabe se esconde (al acercar, sale).
    // ms: [{ t: texto, x, y: en píxeles, ver }]; esc: escala del medallón; puntos: [x, y, es la punta] por donde pasan los cortejos; tapas: [x, y, medio ancho, medio alto]
    rotular: function (ms, esc, W, H, puntos, tapas) {
      var F = 12.5, r = 24 * esc, cajas = ms.map(function (m) { return [m.x, m.y, r - 2, r - 2]; }).concat(tapas || []);
      ms.forEach(function (m, yo) {
        var o = m.t.oc, mejor = -1, nota = 1e9; if (!m.ver) { if (o.pos !== -1) { o.pos = -1; m.t.style.display = 'none'; } m.caja = null; return; }
        var w = (o.w * F * 0.56 + 6) / 2, h = (o.n * F * 1.1 + 2) / 2, C = [[0, r + h + 1], [0, -r - h - 1], [r + w + 1, 0], [-r - w - 1, 0], [-w * 0.6, r + h + 1], [w * 0.6, r + h + 1], [-w * 0.6, -r - h - 1], [w * 0.6, -r - h - 1], [w + 5, r + h + 1], [-w - 5, r + h + 1], [w + 5, -r - h - 1], [-w - 5, -r - h - 1]];
        C.forEach(function (c, i) {
          var x = m.x + c[0], y = m.y + c[1], n = i * 0.4 - (o.pos === i ? 1.2 : 0) + (m.palo && (!i || i === 4 || i === 5) ? 3 : 0); // con el palo hasta el suelo (en 3D), debajo solo si no hay otro sitio
          if (x - w < 2 || x + w > W - 2 || y - h < 2 || y + h > H - 2) n += 100;
          cajas.forEach(function (q, k) { if (k !== yo && Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < q[3] + h) n += 100; });
          puntos.forEach(function (p) { var hol = p[2] ? 9 : 3; if (Math.abs(p[0] - x) < w + hol && Math.abs(p[1] - y) < h + hol) n += p[2] ? 5 : 0.4; }); // la punta de la flecha pesa más: dice hacia dónde va
          if (n < nota) { nota = n; mejor = i; }
        });
        if (nota >= 90) { o.pos = -1; m.t.style.display = 'none'; m.caja = null; return; }
        var c = C[mejor]; cajas.push([m.x + c[0], m.y + c[1], w, h]); m.caja = [c[0], c[1], w, h];
        var clave = mejor + '/' + esc.toFixed(2); if (o.clave === clave && o.pos === mejor) return; o.clave = clave; o.pos = mejor;
        m.t.style.display = 'inline'; m.t.style.fontSize = (F / esc).toFixed(2) + 'px'; m.t.style.textAnchor = mejor === 2 ? 'start' : mejor === 3 ? 'end' : 'middle';
        var x0 = (mejor === 2 ? r + 4 : mejor === 3 ? -r - 4 : c[0]) / esc;
        Array.prototype.forEach.call(m.t.childNodes, function (s, i) { s.setAttribute('x', x0.toFixed(1)); s.setAttribute('y', ((c[1] - h + F * (0.9 + i * 1.1)) / esc).toFixed(1)); });
      });
    },
    // La cabeza de una cofradía (su cruz de guía), contada en la hora del paso: cuándo llegará él a donde la cruz está a las «t». Cada una
    // tiene sus horas en el itinerario y la ventaja cambia por el camino. Es la misma cuenta que la app (calle3d/cortejo.ts)
    cabeza: function (h, t) { return Math.max(t, enPaso(h, t)); },
    // Los horarios ponen a la cruz por detrás de su paso: no puede ser, así que no se pinta y el cortejo empieza en el paso (como en la app)
    detras: function (h, t) { return enPaso(h, t) < t - 0.1; },
    // Tramo sin calle conocida: recta de más de 150 m entre dos puntos oficiales, o estimado
    sinCalle: function (a, b) { return !!a[5] || (!a[6] && !b[6] && Math.hypot(b[0] - a[0], b[1] - a[1]) > 150); },
    // Por dónde va a pasar: del punto «de» al punto «a» del recorrido (lo que da enTramo). Devuelve el trazo y su punta (sitio y rumbo)
    proximo: function (pts, de, a) {
      var d = 'M' + de.x + ' ' + de.y, q = [de.x, de.y], punta = null; // la punta, al final de lo último que va por calle conocida
      for (var k = de.i + 1; k <= a.i + 1; k++) {
        var fin = k === a.i + 1, p = fin ? [a.x, a.y] : pts[k]; if (fin && !(a.i in pts)) break;
        if (p[0] === q[0] && p[1] === q[1]) continue;
        if (OCRutas.sinCalle(pts[k - 1], pts[Math.min(k, pts.length - 1)])) d += 'M' + p[0] + ' ' + p[1]; else { d += 'L' + p[0] + ' ' + p[1]; punta = [p[0], p[1], Math.round(Math.atan2(p[1] - q[1], p[0] - q[0]) * 180 / Math.PI)]; }
        q = p;
      }
      return punta ? { d: d, x: punta[0], y: punta[1], rumbo: punta[2] } : null;
    },
    // Lo que se dibuja de cada una que está en la calle: la próxima media hora (fina, con su punta) y, encima, el cortejo
    MEDIA: 30,
    grupo: function (hc) {
      var NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g'), t = {}, punta = document.createElementNS(NS, 'path'), pos = null, z0 = 1; g.setAttribute('class', 'oc-c-cortejo'); g.style.setProperty('--hc', hc);
      ['hueco', 'luego-filo', 'luego', 'filo', 'tunica', 'cirios'].forEach(function (c) { var n = document.createElementNS(NS, 'path'); n.setAttribute('class', 'oc-c-cortejo-' + c); g.appendChild(n); t[c] = [n, '']; });
      punta.setAttribute('class', 'oc-c-cortejo-punta'); punta.setAttribute('d', 'M-5 -6.5L6 0L-5 6.5L-2 0Z'); g.appendChild(punta);
      var pon = function (cs, d) { cs.forEach(function (c) { if (t[c][1] !== d) { t[c][1] = d; t[c][0].setAttribute('d', d); } }); };
      function escala(z) { z0 = z; if (!pos || pos.rumbo == null) punta.style.display = 'none'; else { punta.style.display = ''; punta.setAttribute('transform', 'translate(' + pos.x + ' ' + pos.y + ') rotate(' + pos.rumbo + ') scale(' + z.toFixed(3) + ')'); } }
      return { g: g, escala: escala, poner: function (cortejo, luego, z, hueco) { pon(['hueco'], hueco || ''); pon(['filo', 'tunica', 'cirios'], cortejo || ''); pon(['luego-filo', 'luego'], luego ? luego.d : ''); pos = luego; escala(z || z0); } };
    }
  };
  var OCRutas = window.OCRutas;
  function interpola(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (var i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1); return ys[ys.length - 1]; }
  // La hora del paso en el sitio por donde va la cruz a las «t», aunque ya haya pasado
  function enPaso(h, t) {
    var p = h.t.paso, z = h.t.cruz; if (!p || !z || p.length < 2 || !z.length) return t;
    var c = h.enLinea || (h.enLinea = enLinea(p, z)); return interpola(c.S, c.T, interpola(c.zT, c.zS, t));
  }
  // Dónde cae cada punto de la cruz sobre la línea del paso (metros desde la salida), siempre hacia delante: el reparto que menos se aparta de
  // la calle en conjunto y, a igualdad (ida y vuelta por la misma), el que cuadra con la hora. Punto a punto se colaba en la calle de vuelta
  function enLinea(p, z) {
    var S = [0], T = p.map(function (q) { return q[2]; }), zT = z.map(function (q) { return q[2]; }), n = p.length - 1, i, j;
    for (i = 1; i <= n; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    if (z.length === p.length && z.every(function (q, k) { return q[0] === p[k][0] && q[1] === p[k][1]; })) return { S: S, T: T, zS: S, zT: zT };
    var antes = T[0] - zT[0], sk = [], de = [], G = new Float64Array(n);
    for (j = 0; j < z.length; j++) {
      var q = z[j], N = new Float64Array(n).fill(1e15), D = new Int32Array(n), s = [], esp = interpola(T, S, q[2] + antes), m = 1e18, mi = 0;
      for (i = 0; i < n; i++) {
        if (j && G[i] < m) { m = G[i]; mi = i; }
        var a = p[i], c = p[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], k = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        s[i] = S[i] + k * (S[i + 1] - S[i]); N[i] = (j ? m : 0) + Math.hypot(a[0] + k * dx - q[0], a[1] + k * dy - q[1]) + Math.abs(s[i] - esp) * 0.03; D[i] = mi;
      }
      sk.push(s); de.push(D); G = N;
    }
    var l = []; i = G.indexOf(Math.min.apply(null, G));
    for (j = z.length - 1; j >= 0; j--) { l[j] = sk[j][i]; i = de[j][i]; }
    for (j = 1; j < l.length; j++) l[j] = Math.max(l[j], l[j - 1]);
    return { S: S, T: T, zS: l, zT: zT };
  }
  window.OCPlanoLuz = {
    Fondo: Fondo,
    // la orilla del mar: su contorno sin los lados rectos del recuadro donde acaba el dibujo
    orilla: function (mar) {
      var a = [Infinity, Infinity, -Infinity, -Infinity], d = '';
      (mar || []).forEach(function (z) { z.forEach(function (l) { for (var i = 0; i < l.length; i += 2) { a[0] = Math.min(a[0], l[i]); a[1] = Math.min(a[1], l[i + 1]); a[2] = Math.max(a[2], l[i]); a[3] = Math.max(a[3], l[i + 1]); } }); });
      var borde = function (x, y) { return (x === a[0] ? 1 : 0) | (y === a[1] ? 2 : 0) | (x === a[2] ? 4 : 0) | (y === a[3] ? 8 : 0); };
      (mar || []).forEach(function (z) { z.forEach(function (l) {
        var n = l.length, sigue = false;
        for (var i = 0; i < n; i += 2) { var x = l[i], y = l[i + 1], u = l[(i + 2) % n], v = l[(i + 3) % n]; if (borde(x, y) & borde(u, v)) { sigue = false; continue; } d += (sigue ? '' : 'M' + x + ' ' + y) + 'L' + u + ' ' + v; sigue = true; }
      }); });
      return d;
    },
    // el sitio del nombre de un agua: el que ya tenía, si aún cabe; si no, el primero de su lista que entra en la caja (en píxeles) sin pisar
    // nada de «ocupado» [x, y, medio ancho, medio alto]
    sitio: function (q, vb, Z, caja, ocupado) {
      var cabe = function (p) {
        if (p[3] < 0 && q.w * 0.9 > -p[3] / Z) return false; // en un río: más largo que su tramo recto, cruzaría tierra
        if (p[3] > 0 && p[3] / Z < Math.min(26, q.w / 5)) return false; // muy pegado a la costa
        var a = p[2] * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); p.hw = (q.w * c + 16 * s) / 2; p.hh = (q.w * s + 16 * c) / 2;
        if (p[3] > 0 && p[3] / Z < Math.hypot(p.hw, p.hh) * 0.8) return false;
        var x = (p[0] - vb.x) / Z, y = (p[1] - vb.y) / Z;
        if (x - p.hw < caja[0] || x + p.hw > caja[2] || y - p.hh < caja[1] || y + p.hh > caja[3]) return false;
        return !(ocupado || []).some(function (b) { return Math.abs(b[0] - x) < b[2] + p.hw && Math.abs(b[1] - y) < b[3] + p.hh; });
      };
      if (q.va && cabe(q.va)) return q.va;
      q.va = null; for (var i = 0; i < q.l.length && !q.va; i++) if (cabe(q.l[i])) q.va = q.l[i];
      return q.va;
    }
  };
  // ---------- búsqueda por palabras (filtros de los listados) ----------
  // «¡El Día del Señor!» → «el dia del senor»: sin tildes, mayúsculas ni signos
  var palabras = function (s) { return norm(s).replace(/[^a-z0-9]+/g, ' ').trim(); };
  var VACIAS = { a: 1, al: 1, de: 1, del: 1, el: 1, la: 1, las: 1, lo: 1, los: 1, y: 1, e: 1, en: 1, o: 1, u: 1, un: 1, una: 1, por: 1, con: 1 };
  // ¿a y b se diferencian en una sola letra (de más, de menos, cambiada o dos seguidas al revés)?
  var unaLetra = function (a, b) {
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1 || a === b) return false;
    var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  };
  // Prepara una búsqueda. nivel(texto): 2 = todas las palabras completas, 1 = la última solo como principio de palabra, 0 = no.
  // orden(fila): 0 título exacto, 1 título que empieza así, 2 todas en el título, 3 el resto.
  function buscaPalabras(texto) {
    var todas = palabras(texto).split(' ').filter(Boolean);
    var utiles = todas.filter(function (w) { return !VACIAS[w]; });
    if (!utiles.length) utiles = todas; // «a», «la»…: si solo hay palabras vacías, cuentan
    var frase = todas.join(' '), ultima = utiles[utiles.length - 1] || '';
    var nivel = function (s) {
      var pre = false;
      for (var i = 0; i < utiles.length; i++) {
        if (s.indexOf(' ' + utiles[i] + ' ') !== -1) continue;
        if (i === utiles.length - 1 && s.indexOf(' ' + utiles[i]) !== -1) { pre = true; continue; }
        return 0;
      }
      return pre ? 1 : 2;
    };
    return {
      palabras: utiles, ultima: ultima, nivel: nivel,
      orden: function (x) { if (!frase) return 3; var t = x.t; return t === ' ' + frase + ' ' ? 0 : t.indexOf(' ' + frase) === 0 ? 1 : nivel(t) ? 2 : 3; },
      casi: function (s) {
        var ws = null;
        return utiles.every(function (w) {
          if (s.indexOf(' ' + w + ' ') !== -1) return true;
          if (w.length >= 3 && s.indexOf(' ' + w) !== -1) return true; // «nazar jesus»: principio de palabra en cualquier sitio
          if (w.length < 5) return false;
          ws = ws || s.trim().split(' ');
          return ws.some(function (v) { return unaLetra(w, v); });
        });
      }
    };
  }
  // JSON con tiempo máximo, contando también la descarga del cuerpo: con mala cobertura una petición colgada
  // no deja la página esperando para siempre (al vencer se cancela y la promesa falla)
  var traer = function (url, ms) {
    var ac = window.AbortController ? new AbortController() : null, t = ac && setTimeout(function () { ac.abort(); }, ms || 15000);
    var fin = function () { if (t) clearTimeout(t); };
    return fetch(url, ac ? { signal: ac.signal } : undefined).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { fin(); return j; }, function (e) { fin(); throw e; });
  };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ¿Fuera de temporada? (site/data/temporada.json, que build.mjs pasa como {modo, desde, hasta}). La misma regla para el plano
  // de la portada y para el menú «Secciones»: «fuera» lo fuerza, «semana-santa» también, y en «auto» manda la fecha de Madrid (hoy).
  function fueraDeTemporada(TEMP, hoy) { TEMP = TEMP || {}; return TEMP.modo === 'fuera' || (TEMP.modo !== 'semana-santa' && !!TEMP.desde && !(hoy >= TEMP.desde && hoy <= TEMP.hasta)); }
  // Reloj de prueba (30-nov): para ver el menú de Semana Santa fuera de temporada. ?reloj=2027-03-21T18:00 (hora de Madrid) pone el
  // reloj del menú en esa hora, que sigue andando desde ahí; se guarda en la pestaña (sessionStorage) y ?reloj= lo quita. Solo en
  // local (localhost, 127.0.0.1) y en las vistas previas de Cloudflare (*.pages.dev): en ochocapitales.com, siempre la hora de
  // verdad. Mientras está puesto, una franja roja arriba lo dice.
  var RELOJ = (function () {
    if (!/^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$|\.pages\.dev$/.test(location.hostname)) return null;
    var q = null, v = null; try { q = new URLSearchParams(location.search).get('reloj'); } catch (e) { }
    if (q != null) { v = q ? { r: q, t: Date.now() } : null; try { if (v) sessionStorage.setItem('oc-reloj', JSON.stringify(v)); else sessionStorage.removeItem('oc-reloj'); } catch (e) { } }
    else try { v = JSON.parse(sessionStorage.getItem('oc-reloj') || 'null'); } catch (e) { }
    var m = v && /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})$/.exec(v.r || '');
    if (!m || !(v.t > 0)) return null;
    var f = document.createElement('p');
    f.className = 'oc-reloj-prueba'; f.setAttribute('style', 'position:fixed;z-index:400;top:0;left:0;right:0;margin:0;padding:3px 12px;background:#b3261e;color:#fff;font:600 12px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none');
    f.textContent = 'Reloj de prueba: ' + +m[3] + '/' + +m[2] + '/' + m[1] + ', ' + m[4] + ':' + m[5] + ' (Madrid), andando. Se quita con ?reloj=';
    document.body.appendChild(f);
    return { d: Date.UTC(+m[1], +m[2] - 1, +m[3]), m: +m[4] * 60 + +m[5], t: v.t };
  })();
  var CITY_NAMES = {};
  $$('[data-city-select] option').forEach(function (o) { if (o.value) CITY_NAMES[o.value] = o.textContent; });

  // Desplaza solo la tira horizontal que contiene el elemento (nunca la página): evita tirones al hacer scroll.
  function hscroll(el, center) {
    var p = el.parentNode;
    while (p && p !== document.body && p.scrollWidth <= p.clientWidth) p = p.parentNode;
    if (!p || p === document.body) return;
    var r = el.getBoundingClientRect(), q = p.getBoundingClientRect();
    var d = center ? (r.left - q.left) - (q.width - r.width) / 2 : r.left < q.left ? r.left - q.left - 16 : r.right > q.right ? r.right - q.right + 16 : 0;
    if (d) p.scrollLeft += d;
  }

  // ---------- tema ----------
  var themeSel = $('[data-theme-select]');
  if (themeSel) {
    themeSel.value = root.dataset.theme || '';
    themeSel.addEventListener('change', function () {
      if (themeSel.value) root.dataset.theme = themeSel.value; else delete root.dataset.theme;
      store.set('oc-theme', themeSel.value);
    });
  }

  // ---------- capas (hoja «Más» y buscador) con entrada/salida animadas ----------
  var lastFocus = null;
  function openLayer(el, focusEl, instant) {
    lastFocus = document.activeElement;
    el.classList.toggle('is-instant', !!instant);
    el.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-open'); }); });
    if (focusEl) setTimeout(function () { focusEl.focus(); }, reduced ? 0 : 30);
  }
  function closeLayer(el) {
    if (!el || el.hidden) return;
    el.classList.remove('is-open');
    document.body.style.overflow = '';
    // las hojas que suben desde el borde («Tu capital» y la sede) tardan 200 ms en bajar: se esconden al acabar, no a mitad
    var bajaDelBorde = el.classList.contains('oc-citysheet') || el.classList.contains('oc-sede-hoja');
    setTimeout(function () { el.hidden = true; }, reduced || el.classList.contains('is-instant') ? 0 : bajaDelBorde ? 220 : 150);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function trapFocus(el, e) {
    if (e.key !== 'Tab') return;
    var f = $$('a[href], button, input, select, [tabindex]:not([tabindex="-1"])', el).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // ---------- menú «Secciones»: «En la calle» enseña la salida que toca y por dónde va (o las sedes de una capital) y erCuñao
  // dice algo distinto cada vez que se abre. Datos: data/menu.json (build.mjs, datosMenu) y data/menu/<capital>.json (menuPlano).
  // Si algo falla, el menú se queda como viene en el HTML, que ya sirve.
  var mDatos = null, mPide = null, mPlanos = {}, mVez = 0, mDicho = -1, mCapIni = Math.floor(Math.random() * 8);
  var SVGNS = 'http://www.w3.org/2000/svg', MESES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  function mJson(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function mCarga() {
    if (!mPide && sheet && sheet.getAttribute('data-menu') && window.fetch) mPide = mJson(sheet.getAttribute('data-menu')).then(function (d) { mDatos = d; return d; }).catch(function () { mPide = null; });
    return mPide;
  }
  function mEl(n, a, padre) { var e = document.createElementNS(SVGNS, n); for (var k in a) e.setAttribute(k, a[k]); padre.appendChild(e); return e; }
  // hora de Madrid: el día (en ms, a medianoche UTC) y los minutos desde las 00:00 (con el reloj de prueba, la suya)
  function mMadrid() {
    if (RELOJ) { var mm = RELOJ.m + Math.floor((Date.now() - RELOJ.t) / 6e4), dd = Math.floor(mm / 1440); return { d: RELOJ.d + dd * 864e5, m: mm - dd * 1440 }; }
    var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { d: Date.UTC(+p.year, +p.month - 1, +p.day), m: +p.hour * 60 + +p.minute };
  }
  function hoyMadrid() { return new Date(mMadrid().d).toISOString().slice(0, 10); }
  var mHHMM = function (m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); };
  // como la portada (EXT_CALC): ahora en la calle, hoy, mañana o más adelante; las ya terminadas no cuentan.
  // Orden: ahora, hoy, mañana, más adelante; a igualdad, la de tu capital y luego la más cercana.
  function mSalidas(L, city) {
    var T = mMadrid(), out = [], R = { ahora: 0, hoy: 1, man: 2, pronto: 3 };
    (L || []).forEach(function (e) {
      var f = e.f.split('-'), d = Math.round((Date.UTC(+f[0], +f[1] - 1, +f[2]) - T.d) / 864e5), s = '', t = T.m;
      if (d === 0) s = T.m >= e.i && T.m <= e.e ? 'ahora' : T.m < e.i ? 'hoy' : '';
      else if (d === -1 && e.e > 1440 && T.m + 1440 <= e.e) { s = 'ahora'; t = T.m + 1440; }
      else if (d === 1) s = 'man';
      else if (d > 1) s = 'pronto';
      if (s) out.push({ e: e, s: s, d: d, t: t });
    });
    out.sort(function (a, b) { return R[a.s] - R[b.s] || (a.e.c === city ? 0 : 1) - (b.e.c === city ? 0 : 1) || a.d - b.d || a.e.i - b.e.i; });
    return out;
  }
  // dónde va, a la hora t (minutos del día de su jornada), lo que sigue el recorrido R ([x, y, minuto, lugar], …): en qué tramo
  // (i) y en qué punto (x, y); antes de salir, en el primero, y recogido, en el último. El mismo reparto por la hora que enTramo
  // (calle.js), entre cada dos puntos con hora; justo a la hora de un punto, como allí, en el tramo que llega a él
  function mPos(R, t) {
    var n = R.length, i = 0, f = 0;
    if (t != null && t > R[0][2]) {
      if (t >= R[n - 1][2]) i = n - 1;
      else { while (i < n - 2 && R[i + 1][2] < t) i++; f = Math.min(1, (t - R[i][2]) / ((R[i + 1][2] - R[i][2]) || 1)); }
    }
    return { i: i, x: R[i][0] + (i < n - 1 ? (R[i + 1][0] - R[i][0]) * f : 0), y: R[i][1] + (i < n - 1 ? (R[i + 1][1] - R[i][1]) * f : 0) };
  }
  // el último lugar con nombre por el que ha pasado (hasta el tramo i)
  function mLugar(R, i) { var lug = ''; for (var j = i; j >= 0 && !lug; j--) lug = R[j][3] || ''; return lug; }
  // el recorrido, lo andado hasta la hora t, el templo y dónde va (con su halo); grande: la que se destaca
  function mRuta(svg, R, t, px, grande) {
    var p = mPos(R, t), pts = R.map(function (q) { return q[0] + ',' + q[1]; }), x = p.x.toFixed(1), y = p.y.toFixed(1);
    if (!grande) { mEl('circle', { cx: x, cy: y, r: (4.2 * px).toFixed(1), 'class': 'm-otra' }, svg); return p; }
    if (t != null && t > R[0][2]) mEl('polyline', { points: pts.slice(0, p.i + 1).concat([x + ',' + y]).join(' '), 'class': 'm-hecho' }, svg);
    mEl('circle', { cx: R[0][0], cy: R[0][1], r: (4 * px).toFixed(1), 'class': 'm-templo' }, svg);
    mEl('circle', { cx: x, cy: y, r: (15 * px).toFixed(1), 'class': 'm-halo' }, svg);
    mEl('circle', { cx: x, cy: y, r: (6.5 * px).toFixed(1), 'class': 'm-cruz' }, svg);
    return p;
  }
  // dibuja el trozo de plano; con recorrido, la cruz de guía va donde marca su horario a la hora t (minutos del día) y
  // devuelve el último lugar con nombre por el que ha pasado
  function mPinta(svg, P, t) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', P.vb.join(' '));
    var px = P.vb[3] / 190;
    (P.ri || []).forEach(function (l) { mEl('polyline', { points: l.join(' '), 'class': 'm-rio' }, svg); });
    if (P.ca) mEl('path', { d: P.ca, 'class': 'm-calles' }, svg);
    (P.f || []).forEach(function (l) { mEl('polyline', { points: l.join(' '), 'class': 'm-calles' }, svg); });
    (P.p || []).forEach(function (q) { mEl('circle', { cx: q[0], cy: q[1], r: (3.2 * px).toFixed(1), 'class': 'm-sede' }, svg); });
    var R = P.ru; if (!R || R.length < 2) return '';
    mEl('polyline', { points: R.map(function (q) { return q[0] + ',' + q[1]; }).join(' '), 'class': 'm-ruta' }, svg);
    return mLugar(R, mRuta(svg, R, t, px, true).i);
  }

  // ---- En Semana Santa (30-nov): las cofradías de la jornada que están en la calle, con su recorrido ----
  // Solo en temporada (fueraDeTemporada, la regla del plano de la portada) y si hoy, ayer (la jornada que cruza la medianoche) o
  // mañana es una jornada: entonces, y solo entonces, se pide data/menu/ss.json (build.mjs, menuSemanaSanta), con cuándo está en
  // la calle cada cofradía, y luego el fondo de la capital y los recorridos de su jornada. Fuera de la Semana Santa no se pide nada
  // y el bloque sigue como siempre (salidas extraordinarias o sedes). Por capital, lo que toca: «ahora» (alguna en la calle), «hoy»
  // (aún no ha salido ninguna, o ya se recogieron unas y faltan otras) o «man» (mañana; «esta noche» si la jornada empieza de madrugada).
  var mSSPide = null, mSSArch = {};
  function mArch(url) { return mSSArch[url] || (mSSArch[url] = mJson(url).catch(function (e) { mSSArch[url] = null; throw e; })); }
  function mSemana(city, vez) {
    var S = mDatos.ss, T = mMadrid(); if (!S || !S.f) return Promise.resolve(null);
    if (fueraDeTemporada(S.t, new Date(T.d).toISOString().slice(0, 10))) return Promise.resolve(null);
    var dias = {}, hay = false;
    for (var j in S.f) { var f = S.f[j].split('-'), dd = Math.round((T.d - Date.UTC(+f[0], +f[1] - 1, +f[2])) / 864e5); if (dd >= -1 && dd <= 1) { dias[j] = dd; hay = true; } }
    if (!hay) return Promise.resolve(null);
    if (!mSSPide) mSSPide = mJson(S.u).catch(function () { mSSPide = null; return null; });
    return mSSPide.then(function (W) {
      if (!W || !W.c) return null;
      var R = { ahora: 0, hoy: 1, man: 2 }, cands = [];
      Object.keys(W.c).forEach(function (cap) {
        var C = W.c[cap], est = { ahora: [], hoy: [], man: [] };
        for (var j in C.j) {
          if (!(j in dias)) continue;
          var dd = dias[j], t = T.m + dd * 1440; // minutos del día de la jornada: la de ayer, pasada la medianoche, más de 1.440
          C.j[j].h.forEach(function (x) { // x: [slug, nombre, sale, se recoge, hora de la cruz de guía]
            var s = dd >= 0 && t >= x[2] && t < x[3] ? 'ahora' : dd === 0 && t < x[2] ? 'hoy' : dd === -1 ? 'man' : '';
            if (s) est[s].push({ j: j, x: x, t: t });
          });
        }
        var s = est.ahora.length ? 'ahora' : est.hoy.length ? 'hoy' : est.man.length ? 'man' : '';
        if (s) cands.push({ c: cap, C: C, s: s, L: est[s].sort(function (a, b) { return a.x[2] - b.x[2]; }) });
      });
      if (!cands.length) return null;
      // tu capital, si tiene algo; si no, lo que antes toque y, entre varias capitales con cofradías en la calle, una cada vez
      var mia = cands.filter(function (x) { return x.c === city; })[0];
      if (mia) return mia;
      cands.sort(function (a, b) { return R[a.s] - R[b.s]; });
      var top = cands.filter(function (x) { return x.s === cands[0].s; });
      return top[vez % top.length];
    });
  }
  // pinta lo que toca en Semana Santa: el fondo de la capital y los recorridos (los de las que están en la calle o, si aún no ha
  // salido ninguna, los de la jornada), encuadrados como en el resto del menú (el recorrido a la derecha y el texto a la izquierda)
  function mPintaSemana(a, ss, caps, vez) {
    // en la calle, todas las que lo están (de una jornada o de dos, pasada la medianoche); si no, las de la jornada de la primera
    var ahora = ss.s === 'ahora', L0 = ahora ? ss.L : ss.L.filter(function (e) { return e.j === ss.L[0].j; }), C = ss.C, js = {};
    L0.forEach(function (e) { js[e.j] = 1; });
    var pide = [mArch(C.f)].concat(Object.keys(js).map(function (j) { return mArch(C.j[j].u); }));
    return Promise.all(pide).then(function (r) {
      var F = r[0], rutas = {}; Object.keys(js).forEach(function (j, i) { var h = r[i + 1].h; for (var s in h) rutas[s] = h[s]; });
      var L = L0.filter(function (e) { return rutas[e.x[0]] && rutas[e.x[0]].length > 1; }); if (!L.length) return false;
      var sel = ahora ? L[vez % L.length] : L[0], n = L.length;
      // encuadre: lo que se enseña (en la calle: sus recorridos; si no, todos los de la jornada), con la proporción del bloque
      var dibujo = ahora ? L : C.j[sel.j].h.filter(function (x) { return rutas[x[0]] && rutas[x[0]].length > 1; }).map(function (x) { return { x: x, j: sel.j, t: null }; });
      var bb = [Infinity, Infinity, -Infinity, -Infinity];
      dibujo.forEach(function (e) { rutas[e.x[0]].forEach(function (q) { if (q[0] < bb[0]) bb[0] = q[0]; if (q[1] < bb[1]) bb[1] = q[1]; if (q[0] > bb[2]) bb[2] = q[0]; if (q[1] > bb[3]) bb[3] = q[1]; }); });
      var AS = 358 / 190, w = bb[2] - bb[0], h = bb[3] - bb[1], pad = Math.max(w, h) * 0.1 + 60, H = Math.max(h + 2 * pad, (w + 2 * pad) / 0.6 / AS), W = H * AS;
      var vb = [Math.round((bb[0] + bb[2]) / 2 - W * 0.66), Math.round((bb[1] + bb[3]) / 2 - H / 2), Math.round(W), Math.round(H)], px = vb[3] / 190;
      var svg = $('[data-mplano]', a); while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute('viewBox', vb.join(' '));
      if (F.ri) mEl('path', { d: F.ri, 'class': 'm-rio' }, svg);
      if (F.f) mEl('path', { d: F.f, 'class': 'm-calles' }, svg);
      dibujo.forEach(function (e) { mEl('polyline', { points: rutas[e.x[0]].map(function (q) { return q[0] + ',' + q[1]; }).join(' '), 'class': 'm-ruta' }, svg); });
      if (ahora) L.forEach(function (e) { if (e !== sel) mRuta(svg, rutas[e.x[0]], e.t, px, false); });
      var Rs = rutas[sel.x[0]], p = mRuta(svg, Rs, ahora ? sel.t : null, px, true);
      // textos: la capital y la jornada, cuántas, cuál se destaca y por dónde va. Los recorridos son los del último itinerario
      // publicado: si aún son de otro año, se dice (la posición es una estimación con aquel horario)
      var capN = ((caps.filter(function (x) { return x[0] === ss.c; })[0]) || [])[1] || '', cpU = ((caps.filter(function (x) { return x[0] === ss.c; })[0]) || [])[2] || '';
      var hor = C.y && mDatos.ss.a && +C.y < +mDatos.ss.a ? ' (horario de ' + C.y + ')' : ' (según su horario)';
      var nom = sel.x[1], tt, k, q, l, b, href = cpU + '?dia=' + encodeURIComponent(sel.j);
      if (ahora) {
        var lug = sel.t < Rs[0][2] ? 'Salida' : mLugar(Rs, p.i), por = /^salida$/i.test(lug) ? 'saliendo de su templo' : /^(entrada|recogida)$/i.test(lug) ? 'entrando en su templo' : lug ? 'por ' + lug : '';
        tt = 'Ahora en la calle'; k = capN + ' · ' + Object.keys(js).join(' y ');
        q = n > 1 ? n + ' cofradías' : nom;
        l = por ? (n > 1 ? nom + ', ' + por : por.charAt(0).toUpperCase() + por.slice(1)) + hor : '';
        b = n > 1 ? 'Verlas en el plano' : 'Seguirla en el plano';
        href += '&t=' + Math.round(sel.t) + (n > 1 ? '' : '&h=' + encodeURIComponent(sel.x[0]));
      } else {
        tt = 'En la calle'; k = (ss.s === 'hoy' ? 'Hoy' : sel.x[4] < 360 ? 'Esta noche' : 'Mañana') + ', ' + mHHMM(sel.x[4]);
        q = sel.j + ' en ' + capN;
        l = (n > 1 ? n + (n < C.j[sel.j].h.length ? ' por salir; la próxima, ' : ' cofradías; la primera, ') + nom : 'Sale ' + nom) + (C.y && +C.y < +mDatos.ss.a ? hor : '');
        b = 'Abrir el plano';
      }
      $('[data-mt]', a).textContent = tt; $('[data-mk]', a).textContent = k; $('[data-mq]', a).textContent = q; $('[data-mb]', a).textContent = b;
      var ml = $('[data-ml]', a); ml.textContent = l; ml.hidden = !l;
      a.href = href; a.classList.toggle('is-ahora', ahora);
      return true;
    });
  }
  function mCalle() {
    var a = $('[data-mcalle]', sheet); if (!a || !mDatos) return;
    var caps = mDatos.caps || [], esCap = function (c) { return caps.some(function (x) { return x[0] === c; }); };
    var city = store.get('oc-city', '') || ((location.pathname.match(/\/(semana-santa|en-la-calle)\/([a-z]+)\/?$/) || [])[2] || '');
    if (!esCap(city)) city = '';
    var vez = mVez, R = { ahora: 0, hoy: 1, man: 2, pronto: 3 };
    // en Semana Santa, lo de la jornada manda (a igualdad, también sobre una salida extraordinaria); si falla, como siempre
    mSemana(city, vez).then(function (ss) {
      var L = mSalidas(mDatos.sal, city);
      if (ss && (!L.length || R[ss.s] <= R[L[0].s])) return mPintaSemana(a, ss, caps, vez);
      return false;
    }).catch(function () { return false; }).then(function (hecho) { if (!hecho) mCalleSalidas(a, caps, city, vez); });
  }
  function mCalleSalidas(a, caps, city, vez) {
    var L = mSalidas(mDatos.sal, city), ya = L.filter(function (x) { return x.s === 'ahora'; });
    var sel = ya.length > 1 ? ya[vez % ya.length] : L[0] || null;
    var capi = sel ? sel.e.c : city || (caps[(mCapIni + vez) % caps.length] || [])[0];
    if (!capi) return;
    var dir = sheet.getAttribute('data-menu-dir');
    var pide = mPlanos[capi] || (mPlanos[capi] = mJson(dir + capi + '.json').catch(function (e) { mPlanos[capi] = null; throw e; }));
    pide.then(function (P) {
      var svg = $('[data-mplano]', a), X = sel && P.x && P.x[sel.e.k], tt = 'En la calle', k = '', q = '', l = '', b = 'Abrir el plano', href = '';
      if (sel) {
        var e = sel.e, lug = '';
        if (X) lug = mPinta(svg, X, sel.s === 'ahora' ? sel.t : null); else if (P.s) mPinta(svg, P.s, null);
        if (sel.s === 'ahora') { tt = 'Ahora en la calle'; k = e.he ? 'Hasta las ' + e.he : ''; if (lug) l = 'Por ' + lug + ' (según su horario)'; }
        else if (sel.s === 'hoy') k = 'Hoy, ' + e.hi;
        else if (sel.s === 'man') k = 'Mañana, ' + e.hi;
        else { var f = e.f.split('-'), dt = new Date(Date.UTC(+f[0], +f[1] - 1, +f[2])); k = SEMANA[dt.getUTCDay()] + ' ' + (+f[2]) + ' ' + MESES3[+f[1] - 1] + ', ' + e.hi; }
        q = e.n; b = 'Seguirla en el plano'; href = e.u;
      } else {
        if (!P.s) return;
        mPinta(svg, P.s, null);
        var cp = caps.filter(function (x) { return x[0] === capi; })[0] || [];
        // sin cifra: el plano solo tiene las sedes con coordenadas, no siempre todas las hermandades de la capital
        k = cp[1] || ''; q = 'Las sedes de sus hermandades, en el plano'; b = 'Abrir el plano'; href = cp[2] || '';
      }
      $('[data-mt]', a).textContent = tt; $('[data-mk]', a).textContent = k; $('[data-mq]', a).textContent = q; $('[data-mb]', a).textContent = b;
      var ml = $('[data-ml]', a); ml.textContent = l; ml.hidden = !l;
      if (href) a.href = href;
      a.classList.toggle('is-ahora', !!(sel && sel.s === 'ahora'));
    }).catch(function () { });
  }
  // erCuñao: una curiosidad al azar (nunca la misma dos veces seguidas)
  function mDice() {
    var b = $('[data-mdice]', sheet), L = mDatos && mDatos.cu; if (!b || !L || !L.length) return;
    var i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === mDicho) i = (i + 1) % L.length; mDicho = i;
    b.textContent = L[i][0]; b.classList.remove('is-nueva'); void b.offsetWidth; b.classList.add('is-nueva');
  }
  function mAbre() {
    var p = mCarga(); if (!p) return;
    p.then(function () { mCalle(); mDice(); mVez++; });
  }

  var sheet = $('[data-more-sheet]'), moreBtns = $$('[data-more]');
  if (sheet && moreBtns.length) {
    // los datos se piden al apoyar el dedo, para que estén al abrirse
    moreBtns.forEach(function (b) { b.addEventListener('pointerdown', mCarga, { passive: true }); });
    moreBtns.forEach(function (b) { b.addEventListener('click', function () { moreBtns.forEach(function (x) { x.setAttribute('aria-expanded', 'true'); }); mAbre(); openLayer(sheet, $('[data-more-close]', sheet)); }); });
    var closeSheet = function () { moreBtns.forEach(function (x) { x.setAttribute('aria-expanded', 'false'); }); closeLayer(sheet); };
    $('[data-more-close]', sheet).addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    sheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); trapFocus(sheet, e); });
  }

  // ---------- fechas relativas ----------
  // se crea la primera vez que hace falta: crearlo al arrancar costaba ~20 ms en cada página, aunque no tuviera fechas
  // Los formateadores también se crean una sola vez: toLocaleDateString/TimeString con opciones crea uno nuevo en cada llamada,
  // y en una capital con muchas noticias eso eran ~0,5 s de CPU en un móvil normal (perfil del 9-nov)
  var rtf, fDiaMes, fFecha, fHora, fDiaLargo, fDiaMesU, fSemDiaMesU;
  var fmt = function (k, o) { try { return new Intl.DateTimeFormat('es-ES', o); } catch (e) { return { format: function (d) { return d.toLocaleDateString('es-ES'); } }; } };
  function ago(iso) {
    var d = (new Date(iso) - Date.now()) / 1000, a = Math.abs(d);
    if (rtf === undefined) rtf = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat('es', { numeric: 'auto' }) : null;
    if (!rtf) return (fFecha || (fFecha = fmt('f', {}))).format(new Date(iso));
    if (a < 60) return 'ahora';
    if (a < 3600) return rtf.format(Math.round(d / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(d / 3600), 'hour');
    if (a < 86400 * 7) return rtf.format(Math.round(d / 86400), 'day');
    return (fDiaMes || (fDiaMes = fmt('dm', { day: 'numeric', month: 'short' }))).format(new Date(iso));
  }
  // En la marca de «última lectura» de noticias, pasado un rato se dice la hora exacta («ayer a las 19:16»), que suena a
  // dato y no a abandono como «hace 24 horas»
  function paintAgo(r) {
    $$('time[data-ago]', r).forEach(function (t) {
      var iso = t.getAttribute('datetime'), horas = (Date.now() - new Date(iso)) / 36e5;
      if (horas > 6 && t.closest('.oc-updated, .oc-pagehead')) {
        var d = new Date(iso), hoy = new Date(), ayer = new Date(Date.now() - 864e5), hm = (fHora || (fHora = fmt('h', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }))).format(d);
        t.textContent = (d.toDateString() === hoy.toDateString() ? 'hoy' : d.toDateString() === ayer.toDateString() ? 'ayer' : 'el ' + (fDiaLargo || (fDiaLargo = fmt('dl', { day: 'numeric', month: 'long' }))).format(d)) + ' a las ' + hm;
      } else t.textContent = ago(iso);
    });
  }
  paintAgo();

  // Foto de un medio que no carga: la noticia se queda solo con texto (la colgadura de la capital no se repite en las listas).
  function dropImg(img) {
    var nx = img.closest('.nx-foto, .nx-destacada-foto');
    if (nx) { var card = nx.closest('.nx-card, .nx-destacada'); if (nx.classList.contains('nx-foto')) { var src = card && card.querySelector('.nx-src'); nx.className = 'nx-sello'; nx.innerHTML = '<span>' + esc(window.OCNoticias ? window.OCNoticias.iniciales(src ? src.textContent : '') : '·') + '</span>'; card.classList.remove('has-foto'); } else if (card) { card.classList.add('is-sin-foto'); nx.remove(); } return; }
    var box = img.closest('.oc-news-img'); if (!box) return; var card = box.closest('.oc-news');
    box.remove(); if (card) card.classList.remove('has-img', 'is-destacada');
  }
  document.addEventListener('error', function (e) { if (e.target && e.target.matches && e.target.matches('img[data-hide-broken]')) dropImg(e.target); }, true);
  $$('img[data-hide-broken]').forEach(function (img) { if (img.complete && !img.naturalWidth) dropImg(img); });
  // Foto de un medio cuyo servidor no contesta nunca: el navegador se queda «cargando» sin fin. A los 20 s, si la página aún no
  // ha terminado, se cortan las fotos de medios que siguen a medias y que de verdad frenan la carga: la destacada (no perezosa)
  // y las perezosas ya en pantalla o a menos de 1250 px (las de más abajo ni se han pedido y se respetan). La noticia se queda
  // con texto. Lo propio de la web no se toca: si lo lento es nuestro, se sigue notando. Medido: libera «load» en Chrome;
  // en WebKit (Safari) la petición colgada sigue frenándolo aunque se quite la foto, así que allí solo se ve el texto.
  setTimeout(function () {
    if (document.readyState === 'complete') return;
    $$('img[data-hide-broken]').forEach(function (img) {
      if (img.complete || !img.getAttribute('src')) return;
      if (img.loading === 'lazy' && img.getBoundingClientRect().top > innerHeight + 1250) return;
      img.removeAttribute('src'); dropImg(img);
    });
  }, 20000);

  // ---------- ciudad persistente ----------
  var cityListeners = [];
  function getCity() { return root.dataset.city || ''; }
  function setCity(c) {
    if (c && !CITY_NAMES[c]) c = '';
    if (c) root.dataset.city = c; else delete root.dataset.city;
    store.set('oc-city', c);
    $$('[data-city-select]').forEach(function (s) { s.value = c; });
    cityListeners.forEach(function (fn) { fn(c); });
  }
  if (getCity() && !CITY_NAMES[getCity()]) delete root.dataset.city;
  $$('[data-city-select]').forEach(function (s) {
    s.value = getCity();
    s.addEventListener('change', function () { setCity(s.value); });
  });
  // Chip de la cabecera con el punto de color de tu capital; abre una hoja con las ocho colgaduras.
  var cityChip = $('[data-city-open]'), citySheet = $('[data-city-sheet]');
  // En la página de una capital (o de su plano) el chip dice dónde estás; elegir otra capital lleva a ella
  var pagCap = location.pathname.match(/\/(semana-santa|en-la-calle)\/([a-z]+)\/?$/);
  var paintChip = function (c) {
    if (!cityChip) return;
    if (pagCap && CITY_NAMES[pagCap[2]]) c = pagCap[2];
    $('[data-city-label]', cityChip).textContent = c ? CITY_NAMES[c] : '8 capitales';
    cityChip.style.setProperty('--c', c && window.OC_COLORS ? window.OC_COLORS[c] : '');
    cityChip.classList.toggle('has-city', !!c);
    $$('[data-set-city]', citySheet || undefined).forEach(function (b) { if (citySheet && citySheet.contains(b)) b.setAttribute('aria-pressed', b.dataset.setCity === c ? 'true' : 'false'); });
  };
  var closeCity = function () { if (cityChip) cityChip.setAttribute('aria-expanded', 'false'); closeLayer(citySheet); };
  if (cityChip && citySheet) {
    cityChip.addEventListener('click', function () { cityChip.setAttribute('aria-expanded', 'true'); openLayer(citySheet, $('[aria-pressed="true"]', citySheet) || $('[data-city-close]', citySheet)); });
    $('[data-city-close]', citySheet).addEventListener('click', closeCity);
    citySheet.addEventListener('click', function (e) { if (e.target === citySheet) closeCity(); });
    citySheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCity(); trapFocus(citySheet, e); });
  }
  paintChip(getCity()); cityListeners.push(paintChip);
  // «Mostrando solo <ciudad>» en Hoy, con la salida a las ocho capitales (la elección se hace en las colgaduras o en el selector).
  $$('[data-set-city]').forEach(function (b) {
    b.addEventListener('click', function () {
      setCity(b.dataset.setCity);
      // en la hoja, se ve la elección un instante antes de cerrarse (como al elegir en un menú de iOS)
      if (citySheet && citySheet.contains(b)) {
        var nueva = b.dataset.setCity;
        if (pagCap && nueva && nueva !== pagCap[2]) { setTimeout(function () { location.href = BASE + pagCap[1] + '/' + nueva + '/'; }, reduced ? 0 : 160); return; }
        setTimeout(closeCity, reduced ? 0 : 160);
      }
    });
  });

  // ---------- hojas: asa y cierre arrastrando hacia abajo ----------
  // El panel sigue al dedo 1:1; se cierra si se arrastra más de un tercio o con un gesto rápido (velocidad), si no vuelve
  // a su sitio. Solo desde el asa y la cabecera, para no pelearse con el scroll del contenido.
  function arrastrable(sh) {
    var panel = $('.oc-sheet-panel', sh), head = $('.oc-sheet-head', sh); if (!panel || !head) return;
    var asa = document.createElement('div'); asa.className = 'oc-grabber'; asa.setAttribute('aria-hidden', 'true');
    panel.insertBefore(asa, panel.firstChild);
    var y0 = 0, dy = 0, yA = 0, tA = 0, v = 0, id = null;
    function down(e) {
      if (id !== null || e.button > 0 || e.target.closest('button, a, input, select, textarea')) return;
      id = e.pointerId; y0 = yA = e.clientY; tA = performance.now(); dy = v = 0;
      try { e.currentTarget.setPointerCapture(id); } catch (err) { }
      panel.style.transition = 'none';
    }
    function move(e) {
      if (e.pointerId !== id) return;
      var d = e.clientY - y0, now = performance.now();
      dy = d > 0 ? d : -Math.sqrt(-d) * 2; // hacia arriba, resistencia creciente
      panel.style.transform = 'translateY(' + dy + 'px)';
      if (now > tA) { v = (e.clientY - yA) / (now - tA); yA = e.clientY; tA = now; }
    }
    function up(e) {
      if (e.pointerId !== id) return; id = null;
      if (dy > panel.offsetHeight / 3 || (dy > 12 && v > 0.45)) {
        panel.style.transition = 'transform 220ms cubic-bezier(.32,.72,0,1)';
        panel.style.transform = 'translateY(100%)';
        var x = $('.oc-sheet-head .oc-iconbtn', sh); if (x) x.click();
        setTimeout(function () { panel.style.transition = ''; panel.style.transform = ''; }, 260);
      } else {
        panel.style.transition = 'transform 320ms cubic-bezier(.32,.72,0,1)';
        panel.style.transform = '';
        setTimeout(function () { panel.style.transition = ''; }, 340);
      }
    }
    [asa, head].forEach(function (el) {
      el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  }
  $$('.oc-sheet').forEach(arrastrable);
  var paintCityPick = function (c) {
    var box = $('[data-today-showing]'); if (!box) return;
    box.hidden = !c; var n = $('[data-today-city]', box); if (n) n.textContent = c ? CITY_NAMES[c] : '';
  };
  paintCityPick(getCity()); cityListeners.push(paintCityPick);

  // ---------- jornada de hoy (portada) ----------
  var SLOTS = [['visperas', -9], ['ramos', -7], ['lunes', -6], ['martes', -5], ['miercoles', -4], ['jueves', -3], ['madruga', -2], ['viernes', -2], ['sabado', -1], ['resurreccion', 0]];
  function easter(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return Date.UTC(y, mo - 1, da); }
  function pickSlot(now) {
    var y = now.getFullYear(), today = Date.UTC(y, now.getMonth(), now.getDate());
    var off = Math.round((today - easter(y)) / 864e5);
    if (off >= -9 && off <= 0) {
      var id = off <= -8 ? 'visperas' : off === -2 ? (now.getHours() < 7 ? 'madruga' : 'viernes') : SLOTS.filter(function (s) { return s[1] === off; })[0][0];
      return { id: id, hoy: true, year: y, days: 0 };
    }
    var yy = off > 0 ? y + 1 : y;
    return { id: 'ramos', hoy: false, year: yy, days: Math.round((easter(yy) - 7 * 864e5 - today) / 864e5) };
  }
  // Hoy y Calendario: la cabecera toma el terciopelo de la capital elegida
  var headCap = $('[data-head-capital]');
  if (headCap) {
    var tintaCab = function (c) { var C = window.OC_COLORS || {}; if (c && C[c]) headCap.style.setProperty('--nx-c', C[c]); else headCap.style.removeProperty('--nx-c'); };
    tintaCab(getCity()); cityListeners.push(tintaCab);
  }
  var today = $('[data-today]');
  if (today) {
    var tabs = $$('[role="tab"]', today);
    var selectSlot = function (id, focus, animate) {
      tabs.forEach(function (t) {
        var on = t.dataset.slot === id;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (on) { if (focus) t.focus(); hscroll(t); }
      });
      $$('[data-panel]', today).forEach(function (p) {
        var on = p.dataset.panel === id;
        p.hidden = !on;
        if (on && animate && !reduced) { p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering'); }
      });
      checkTodayEmpty();
    };
    var checkTodayEmpty = function () {
      var c = getCity();
      $$('[data-panel]', today).forEach(function (p) {
        var has = !c || !!$('.hy-cap[data-city="' + c + '"]', p);
        var em = $('[data-today-empty]', p);
        if (em) { em.hidden = has; if (!has) em.textContent = (CITY_NAMES[c] || 'Tu ciudad') + ' no tiene salidas documentadas en esta jornada. Prueba otro día o elige «8 capitales».'; }
      });
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectSlot(t.dataset.slot, false, true); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
        if (j < 0) return;
        e.preventDefault(); j = (j + tabs.length) % tabs.length; selectSlot(tabs[j].dataset.slot, true, false);
      });
    });
    // La página se genera cada dos horas: el navegador corrige la jornada si la copia en caché se ha quedado atrás.
    var pick = pickSlot(new Date());
    var home = $('[data-home]');
    if (pick.hoy) {
      var mark = $('[data-slot="' + pick.id + '"]', today); if (mark) mark.setAttribute('data-today-mark', '');
      $('[data-today-title]', today).textContent = 'Hoy en la calle';
      if (home) home.dataset.season = 'hoy';
    }
    if (String(pick.year) === today.dataset.year) {
      var lead = $('[data-today-lead]');
      if (lead) {
        if (pick.hoy) {
          var tab = $('[data-slot="' + pick.id + '"]', today);
          lead.innerHTML = 'Hoy en la calle: <strong>' + esc(tab ? tab.firstChild.textContent : '') + '</strong>';
        } else {
          var ramos = new Date(easter(pick.year) - 7 * 864e5);
          lead.innerHTML = 'Faltan <strong>' + pick.days + '</strong> ' + (pick.days === 1 ? 'día' : 'días') + ' para el Domingo de Ramos <span>(' + ramos.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ')</span>';
        }
      }
      if (pick.id !== today.dataset.buildSlot) selectSlot(pick.id, false, false);
    }
    checkTodayEmpty();
    cityListeners.push(checkTodayEmpty);
  } else {
    // Cuenta atrás de la portada: se corrige si la copia en caché se ha quedado atrás
    // (todas: la de arriba y la del nazareno de «Próxima Semana Santa», para que digan lo mismo)
    var leads0 = document.querySelectorAll('[data-today-lead]'), pk = pickSlot(new Date());
    if (leads0.length && !pk.hoy) { var ramos0 = new Date(easter(pk.year) - 7 * 864e5); [].forEach.call(leads0, function (lead0) { lead0.innerHTML = 'Faltan <strong>' + pk.days + '</strong> ' + (pk.days === 1 ? 'día' : 'días') + ' para el Domingo de Ramos <span>(' + ramos0.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ')</span>'; }); }
  }

  // ---------- portada: las banderas, Andalucía y, al elegir una, el plano de su ciudad («Del mapa a la calle») ----------
  // Movimiento: muelles que parten de donde está el elemento y heredan la velocidad del gesto (response = segundos hasta llegar;
  // damping 1 = sin rebote, <1 = se balancea) y una sola cámara que baja de Andalucía a la ciudad. Con «reducir movimiento», todo al instante.
  var colg = $('[data-colgaduras]');
  if (colg) (function () {
    var NS = 'http://www.w3.org/2000/svg', mapa = $('[data-colg-map]', colg), datos = {};
    try { datos = JSON.parse($('#oc-mapa').textContent); } catch (err) { }
    function pintado(f) { requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(f, 80); }); }); }
    function el(tag, attrs) { var n = document.createElementNS(NS, tag); Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }
    var svg = null;
    if (mapa && datos.prov) {
      svg = el('svg', { 'class': 'oc-colg-svg', viewBox: datos.vb, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
      datos.prov.forEach(function (p) { var n = el('path', { 'class': 'oc-prov2', 'data-prov': p.s, d: p.d }); n.style.setProperty('--c', p.c); svg.appendChild(n); });
      var hs = el('svg', { 'class': 'oc-colg-hilos', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
      datos.caps.forEach(function (c) { hs.appendChild(el('path', { 'class': 'oc-hilo', 'data-hilo': c.s, d: 'M' + c.b + ' 0 V' + c.l + ' H' + c.x + ' V' + c.y })); });
      mapa.appendChild(svg); mapa.appendChild(hs);
      // Entrada: la cámara baja del globo a Andalucía (assets/globo.js). Una vez por visita (Pablo, 26-oct: «sólo muéstralo una
      // vez»), no si se llega a una ciudad (#malaga), con la página ya desplazada o en ahorro de datos; con «reducir movimiento»,
      // una imagen quieta y un fundido. El globo pequeño junto al mapa la vuelve a poner.
      (function () {
        // la capa del HTML (oc-entrando) se quita cuando el globo ya está encima, o si algo falla
        function soltar() { document.documentElement.classList.remove('oc-entrando'); }
        function globo(otraVez) {
          // a la llegada, si mientras bajaba globo.js se tocó para saltar (o pasaron los 9 s), el globo ya no sale encima de la web
          var ir = function () { if (!otraVez && !document.documentElement.classList.contains('oc-entrando')) return; if (window.OCGlobo) window.OCGlobo({ datos: datos, svg: svg, mundo: datos.mundo, relieve: datos.relieve, vendor: datos.vendor, quieto: reduced }); else soltar(); };
          if (window.OCGlobo) return ir();
          var s = document.createElement('script'); s.src = datos.globo; s.onload = ir; s.onerror = soltar; document.head.appendChild(s);
        }
        if (!datos.globo) { soltar(); return; }
        var otra = document.createElement('button'); otra.type = 'button'; otra.className = 'oc-colg-otra'; otra.setAttribute('aria-label', 'Ver otra vez la llegada desde el globo');
        otra.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>';
        otra.addEventListener('click', function () { var r = mapa.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) mapa.scrollIntoView({ block: 'center' }); globo(true); });
        mapa.appendChild(otra);
        var visto = '1'; try { visto = sessionStorage.getItem('oc-entrada') || ''; } catch (e) { }
        if (visto || location.hash || scrollY > 40 || (navigator.connection && navigator.connection.saveData)) { soltar(); return; }
        // arranca cuando la página ya ha cargado (con sus imágenes): antes competía con el pintado de la imagen principal y
        // retrasaba el LCP en móviles lentos. Si mientras tanto se ha bajado por la página o elegido una ciudad, no sale.
        var ya = false, arrancar = function () { if (ya) return; ya = true; if (location.hash || actual || !document.documentElement.classList.contains('oc-entrando')) { soltar(); return; } // si la capa ya se retiró (9 s), no salta el globo sobre la web
          try { sessionStorage.setItem('oc-entrada', '1'); } catch (e) { } globo(); };
        // con la capa puesta no se ve la web: se espera a «load», pero en una red lenta no más de 1,8 s
        // y, tras «load», a que el navegador haya pintado ya las imágenes de la página: así el globo no se les cuela delante
        if (document.readyState === 'complete') pintado(arrancar); else { addEventListener('load', function () { pintado(arrancar); }, { once: true }); setTimeout(arrancar, 1800); }
      })();
      // ---- Mapa «Noche» (elegido por Pablo, 22-dic): Andalucía vista de noche desde el espacio, con la imagen real de la NASA, sin fronteras
      // ni dibujos: la tierra apenas se adivina y mandan las luces de los pueblos. Sustituye al «Bordado» del 26-oct. Dos imágenes, tierra y
      // luces (tools/generar-mapa-noche.py), que se piden con la página ya pintada; sin ellas queda la silueta en terciopelo oscuro.
      var vbM = datos.vb.split(' ').map(Number), estrecho = mapa.clientWidth < 520, encender = function () { mapa.classList.add('is-encendido'); };
      // la provincia se enciende al pasar el ratón o al tocarla (ella, su punto o su nombre)
      var luzP = '', apaga = 0, provM = $$('.oc-prov2', svg);
      function iluminar(c) { clearTimeout(apaga); if (actual) c = ''; if (luzP === c) return; luzP = c; provM.forEach(function (n) { n.classList.toggle('is-luz', n.getAttribute('data-prov') === c); }); $$('.oc-capnom', mapa).forEach(function (n) { n.classList.toggle('is-luz', n.getAttribute('data-capnom') === c); }); }
      function deQuien(t) { var n = t.closest && t.closest('[data-prov],[data-punto],[data-capnom]'); return n ? n.getAttribute('data-prov') || n.getAttribute('data-punto') || n.getAttribute('data-capnom') : ''; }
      mapa.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') iluminar(deQuien(e.target)); });
      mapa.addEventListener('pointerdown', function (e) { iluminar(deQuien(e.target)); });
      mapa.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') { clearTimeout(apaga); apaga = setTimeout(function () { iluminar(''); }, 250); } });
      ['pointerleave', 'pointercancel'].forEach(function (n) { mapa.addEventListener(n, function () { iluminar(''); }); });
      mapa.addEventListener('click', function (e) { var n = e.target.closest && e.target.closest('.oc-prov2'); if (n) { iluminar(''); elegir(n.getAttribute('data-prov')); } });
      if (datos.mapa && !(navigator.connection && navigator.connection.saveData)) (function () {
        function traerlas() {
          Promise.all((estrecho && datos.mapaMovil || datos.mapa).map(function (src, i) {
            return new Promise(function (ok, ko) { var im = new Image(); im.decoding = 'async'; im.className = 'oc-mapa-' + (i ? 'luces' : 'tierra'); im.onload = function () { ok(im); }; im.onerror = ko; im.src = src; });
          })).then(function (I) {
            // en lienzo, como la tela y el globo: es un fondo que llega después y así no se vuelve a descodificar al moverse
            I.forEach(function (im) { var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.className = im.className; cv.setAttribute('aria-hidden', 'true'); cv.getContext('2d').drawImage(im, 0, 0); mapa.insertBefore(cv, svg); });
            void mapa.offsetWidth; mapa.classList.add('con-noche');
            // las luces se encienden de oeste a este al verse el mapa; bajo el globo ya están encendidas, porque el globo trae las suyas
            if (reduced || !window.IntersectionObserver || document.querySelector('.oc-globo') || document.documentElement.classList.contains('oc-entrando')) return encender();
            var ob = new IntersectionObserver(function (v) { if (v.some(function (x) { return x.isIntersecting; })) { ob.disconnect(); setTimeout(encender, 250); } }, { threshold: 0.35 }); ob.observe(mapa);
          }).catch(function () { });
        }
        if (document.readyState === 'complete') pintado(traerlas); else addEventListener('load', function () { pintado(traerlas); }, { once: true });
      })();
      var mares = el('g', { 'class': 'oc-mares', 'aria-hidden': 'true' }); svg.appendChild(mares);
      [['Océano Atlántico', 120, 575], ['Mar Mediterráneo', 650, 585]].forEach(function (m) { var tx = el('text', { x: m[1], y: m[2] }); tx.textContent = m[0]; mares.appendChild(tx); });
      // los puntos de las capitales también eligen (antes el mapa parecía tocable y no respondía), con su nombre al lado
      datos.caps.forEach(function (c) {
        var d = document.createElement('span'); d.className = 'oc-punto'; d.setAttribute('data-punto', c.s); d.style.cssText = '--c:' + c.c + ';left:' + c.x + '%;top:' + c.y + '%'; d.addEventListener('click', function () { elegir(c.s); }); mapa.appendChild(d);
        var n = document.createElement('span'); // en el móvil, el nombre debajo del punto (a la derecha chocaba con la vecina), salvo Jaén, que tiene encima la catedral de Granada
        n.className = 'oc-capnom ' + (estrecho && c.s === 'cadiz' ? 'is-l' : estrecho && c.s !== 'jaen' ? 'is-b' : 'is-r'); n.setAttribute('data-capnom', c.s); n.setAttribute('aria-hidden', 'true'); n.textContent = c.n || ''; n.style.cssText = 'left:' + c.x + '%;top:' + c.y + '%'; n.addEventListener('click', function () { elegir(c.s); }); mapa.appendChild(n);
      });
    }
    // Las banderas son enlaces a su capital (sin JavaScript funcionan así); con JavaScript, botones que bajan a su calle
    var items = $$('.oc-colg', colg).map(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = a.className; b.dataset.colg = a.dataset.colg; b.setAttribute('style', a.getAttribute('style') || ''); b.setAttribute('aria-pressed', 'false');
      while (a.firstChild) b.appendChild(a.firstChild); a.parentNode.replaceChild(b, a); return b;
    });
    var provs = $$('.oc-prov2', colg), hilos = $$('.oc-hilo', colg), puntos = $$('.oc-punto', colg);
    var row = $('.oc-colg-row', colg);
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DRAWER = 'cubic-bezier(0.32, 0.72, 0, 1)', EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

    function Spring(response, damping) { var w = 2 * Math.PI / response; this.k = w * w; this.c = 2 * damping * w; this.x = 0; this.v = 0; this.t = 0; }
    Spring.prototype.step = function (dt) { this.v += (-this.k * (this.x - this.t) - this.c * this.v) * dt; this.x += this.v * dt; };
    Spring.prototype.still = function () { return Math.abs(this.x - this.t) < 0.01 && Math.abs(this.v) < 0.05; };
    var S = items.map(function (el) { return { el: el, rot: new Spring(0.5, 0.5), dy: new Spring(0.38, 1), sc: new Spring(0.2, 1) }; });
    var raf = 0, last = 0;
    function paint(s) { s.el.style.transform = 'translate3d(0,' + s.dy.x.toFixed(2) + 'px,0) rotate(' + s.rot.x.toFixed(2) + 'deg) scale(' + s.sc.x.toFixed(4) + ')'; }
    function tick(now) {
      // el muelle se calcula en pasos fijos de 8 ms: con fotogramas lentos (móvil cargado, menos de 30 por segundo) un paso grande
      // lo volvía inestable y la bandera temblaba sin parar (la escala llegaba a valores negativos)
      var dt = Math.min(0.064, (now - last) / 1000 || 0.016); last = now; var moving = false, pasos = Math.ceil(dt / 0.008), h = dt / pasos;
      S.forEach(function (s) {
        for (var k = 0; k < pasos; k++) [s.rot, s.dy, s.sc].forEach(function (p) { p.step(h); });
        if (s.rot.still() && s.dy.still() && s.sc.still()) { s.rot.x = s.rot.t; s.dy.x = s.dy.t; s.sc.x = s.sc.t; s.rot.v = s.dy.v = s.sc.v = 0; } else moving = true;
        paint(s);
      });
      raf = moving ? requestAnimationFrame(tick) : 0;
    }
    function wake() { if (!raf && !calm) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    function setTarget(s, rot, dy, sc) { s.rot.t = rot; s.dy.t = dy; s.sc.t = sc; if (calm) { s.rot.x = rot; s.dy.x = dy; s.sc.x = sc; s.rot.v = s.dy.v = s.sc.v = 0; paint(s); } else wake(); }

    // ---- elegir: la bandera se mece, su hilo se dibuja hasta la capital y la cámara baja a la ciudad ----
    var actual = '';
    function pintarBanderas(city, animar) {
      var prev = actual; actual = city || '';
      if (actual) colg.setAttribute('data-sel', actual); else colg.removeAttribute('data-sel');
      S.forEach(function (s, i) {
        var on = s.el.dataset.colg === actual;
        s.el.setAttribute('aria-pressed', on ? 'true' : 'false'); s.el.parentNode.classList.toggle('is-elegida', on);
        setTarget(s, 0, 0, 1);
        if (on && animar && !calm && prev !== actual) { s.rot.v += 70; var vecino = S[i + (i % 2 ? -1 : 1)]; if (vecino) vecino.rot.v -= 22; wake(); }
      });
      provs.forEach(function (p) { p.classList.toggle('is-on', p.dataset.prov === actual); });
      puntos.forEach(function (p) { p.classList.toggle('is-on', p.dataset.punto === actual); });
      hilos.forEach(function (h) {
        var on = h.dataset.hilo === actual; h.classList.toggle('is-on', on);
        // Con trazo de grosor fijo, Chrome mide los guiones en píxeles de pantalla: se calcula la longitud real en pantalla
        if (on && animar && !calm && h.animate && prev !== actual) {
          var c = (datos.caps || []).filter(function (k) { return k.s === actual; })[0], box = h.ownerSVGElement.getBoundingClientRect();
          var len = c ? Math.ceil((c.l + Math.abs(c.y - c.l)) * box.height / 100 + Math.abs(c.x - c.b) * box.width / 100) + 2 : 0;
          if (len) h.animate([{ strokeDasharray: len + ' ' + len, strokeDashoffset: len }, { strokeDasharray: len + ' ' + len, strokeDashoffset: 0 }], { duration: 420, easing: EASE });
        }
      });
    }

    // ---- la ciudad ----
    var portada = colg.closest('[data-portada]') || colg, host = $('[data-colg-plano]', colg), andBox = $('[data-colg-and]', colg), ciuBox = $('[data-colg-ciudad]', colg);
    var rango = $('[data-colg-tiempo]', colg), horaEl = $('[data-colg-hora]', colg), jorEl = $('[data-colg-jornada]', colg), resEl = $('[data-colg-res]', colg), nomEl = $('[data-colg-nombre]', colg);
    var entrarA = $('[data-colg-entrar]', colg), capA = $('[data-colg-capital]', colg), notaEl = $('[data-colg-nota]', colg), pieEl = $('[data-colg-pie]', colg);
    var plano = null, D = null, J = [], dia = '', T = 0, cargas = {}, vbAnd = svg ? datos.vb.split(' ').map(Number) : null, vbAhora = vbAnd ? vbAnd.slice() : null, animAnd = 0;
    var hoyISO = function () { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()); };
    var ahoraMin = function () { var f = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':'); return +f[0] * 60 + +f[1]; };
    // una sola petición de plano.js aunque se pida a la vez al precargar y al tocar
    var planoP = null;
    function cargarPlano() { if (window.OCPlano) return Promise.resolve(); return planoP || (planoP = new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = datos.plano; s.onload = ok; s.onerror = function (e) { planoP = null; ko(e); }; document.head.appendChild(s); })); }
    function datosCiudad(c) { return cargas[c] || (cargas[c] = traer(datos.ciudades[c].d).catch(function (e) { delete cargas[c]; throw e; })); }
    function fechaDe(d) { if (datos.fechas[d]) return datos.fechas[d]; var h = D.hermandades.filter(function (x) { return x.d === d && x.x; })[0]; return h ? h.x.fecha : '9999'; }
    function delDia(d) { return D.hermandades.filter(function (h) { return h.d === d; }).sort(function (a, b) { return (a.o || 0) - (b.o || 0); }); }
    // Hoy, si es jornada; si no, la próxima salida extraordinaria de los 45 días siguientes; si no, la jornada con más cofradías
    function jornadaInicial() {
      var hoy = hoyISO(), j = J.filter(function (d) { return fechaDe(d) === hoy; })[0];
      if (j) return { d: j, ahora: true };
      var lim = new Date(Date.now() + 45 * 864e5).toISOString().slice(0, 10);
      var ex = J.filter(function (d) { var f = fechaDe(d); return delDia(d).some(function (h) { return h.x; }) && f >= hoy && f <= lim; })[0];
      if (ex) return { d: ex, ahora: false };
      return { d: J.slice().sort(function (a, b) { return delDia(b).length - delDia(a).length; })[0], ahora: false };
    }
    function etiquetaJornada(d) {
      var f = fechaDe(d); if (f === '9999') return d;
      if (/·/.test(d)) return d;
      return d + ' · ' + (fDiaMesU || (fDiaMesU = fmt('dmu', { day: 'numeric', month: 'short', timeZone: 'UTC' }))).format(new Date(f + 'T12:00:00Z')).replace('.', '');
    }
    function urlCalle(extra) { return datos.ciudades[actual].calle + '?dia=' + encodeURIComponent(dia) + '&t=' + Math.round(T) + (extra || ''); }
    function ponerJornada(d, t) {
      dia = d; var hs = delDia(d); plano.ponerDia(hs);
      var L = OCPlano.limites(hs); rango.min = Math.floor(L[0]); rango.max = Math.ceil(L[1]);
      T = t != null ? Math.max(L[0], Math.min(L[1], t)) : OCPlano.horaPico(hs); rango.value = T;
      jorEl.textContent = etiquetaJornada(d);
      var x = hs[0] && hs[0].x, cap = datos.ciudades[actual];
      notaEl.textContent = x ? (x.vel ? 'Itinerario publicado de la salida. Solo se conoce la hora de salida: la posición supone el paso medio de las cofradías de la ciudad y es una estimación.' : 'Itinerario publicado de la salida. Entre las horas del cartel, la posición es una estimación.') : 'Recorridos del itinerario publicado de ' + (cap.anio || 'la última Semana Santa') + '. La posición de cada cortejo es una estimación.';
      ponerHora(T);
    }
    function ponerHora(t) {
      T = t; plano.ponerHora(T);
      var hh = OCPlano.hhmm(T), hd = ((Math.round(T) % 1440) + 1440) % 1440 / 60; horaEl.textContent = hh + ' h'; horaEl.setAttribute('data-momento', hd >= 21 || hd < 7 ? 'noche' : hd >= 18 ? 'tarde' : 'dia'); rango.setAttribute('aria-valuetext', hh + ' horas, ' + dia);
      var c = OCPlano.cielo(T); portada.style.setProperty('--cielo', c.fondo); portada.style.setProperty('--noche', c.noche.toFixed(2));
      var n = plano.cuantas();
      resEl.textContent = n.calle ? (n.calle === 1 ? '1 cofradía en la calle' : n.calle + ' cofradías en la calle') + (n.antes ? ' · ' + n.antes + ' por salir' : '') : n.antes ? (n.antes === 1 ? '1 cofradía por salir' : n.antes + ' cofradías por salir') : 'Todas recogidas a esta hora';
      entrarA.href = urlCalle();
    }
    rango.addEventListener('input', function () { if (plano) ponerHora(+rango.value); });
    rango.addEventListener('change', function () { if (plano && dia) plano.encuadrar(calm ? 0 : 520, margenes()); }); // al soltar, la cámara va a donde están a esa hora
    $$('[data-colg-jor]', colg).forEach(function (b) { b.addEventListener('click', function () { if (!plano) return; var i = J.indexOf(dia) + +b.dataset.colgJor; ponerJornada(J[(i + J.length) % J.length]); plano.encuadrar(calm ? 0 : 520, margenes()); }); });
    // cada medallón abre su ficha en «En la calle», a la misma jornada y hora
    host.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.oc-pl-marca'); if (a && actual) a.setAttribute('href', urlCalle('&h=' + encodeURIComponent(a.getAttribute('data-s')))); });
    // En Andalucía la portada mide lo que su contenido; en la ciudad, la pantalla (entre la cabecera y la barra inferior)
    var alturaAnd = 0;
    function alturaCiudad() { var cab = $('.oc-header'), tab = $('.oc-tabbar'); return Math.round(Math.min(880, Math.max(560, innerHeight - (cab ? cab.offsetHeight : 0) - (tab && tab.offsetParent ? tab.offsetHeight : 0)))); }
    function ponerAltura(h, animar) { var desde = portada.offsetHeight; portada.style.height = desde + 'px'; if (animar && !calm) void portada.offsetHeight; portada.style.height = h + 'px'; }
    window.addEventListener('resize', function () { if (actual) portada.style.height = alturaCiudad() + 'px'; });
    // la parte del plano que se ve: entre la cabecera de la portada y el pie, sin la columna de los controles
    var pieUlt = 0;
    function margenes() { var p = pieEl.getBoundingClientRect().height; pieUlt = Math.round(p); portada.style.setProperty('--pie', pieUlt + 'px'); return { arriba: 58, abajo: pieUlt + 16, izq: 30, der: 84 }; } // der: la columna de botones y medio símbolo
    // Andalucía se acerca a la capital elegida (o vuelve) moviendo su viewBox; centro en línea, escala en exponencial.
    // Arranca deprisa y frena (responde al dedo en el mismo fotograma)
    var acerca = null;
    function moverAnd(destino, ms) {
      if (!svg) return; cancelAnimationFrame(animAnd); acerca = null;
      if (calm || !ms) { vbAhora = destino.slice(); svg.setAttribute('viewBox', vbAhora.join(' ')); return; }
      var de = vbAhora.slice(), t0 = performance.now();
      acerca = { t0: t0, ms: ms, l: Math.log(destino[2] / de[2]) };
      (function paso(t) {
        var k = cl((t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        var w = de[2] * Math.pow(destino[2] / de[2], e), h = w * vbAnd[3] / vbAnd[2], cx = de[0] + de[2] / 2 + (destino[0] + destino[2] / 2 - de[0] - de[2] / 2) * e, cy = de[1] + de[3] / 2 + (destino[1] + destino[3] / 2 - de[1] - de[3] / 2) * e;
        vbAhora = [cx - w / 2, cy - h / 2, w, h]; svg.setAttribute('viewBox', vbAhora.map(function (v) { return v.toFixed(2); }).join(' '));
        if (k < 1) animAnd = requestAnimationFrame(paso);
      })(t0);
    }
    // ---- fuera de temporada (site/data/temporada.json): el plano enseña las sedes de las hermandades; los recorridos de la última
    // Semana Santa no se ven. «Extraordinarias» cambia a las salidas extraordinarias vigentes (próximas o en curso) de la ciudad.
    var TEMP = datos.temporada || {}, FUERA = fueraDeTemporada(TEMP, hoyISO());
    var accSS = $('[data-colg-acc-ss]', colg), accFuera = $('[data-colg-acc-fuera]', colg), extraB = $('[data-colg-extra]', colg), extraN = $('[data-colg-extra-n]', colg), proxA = $('[data-colg-proxima]', colg);
    if (accSS) accSS.hidden = FUERA; if (accFuera) accFuera.hidden = !FUERA;
    portada.classList.toggle('is-fuera', FUERA);
    var extraOn = false, hoja = $('[data-sede-hoja]', colg), hojaT = hoja && $('[data-sede-titulo]', hoja), hojaC = hoja && $('[data-sede-cuerpo]', hoja), volverA = null;
    function vigentes() { var h = hoyISO(); return D ? D.hermandades.filter(function (x) { return x.x && x.x.fecha >= h; }) : []; }
    function modoSedes() {
      extraOn = false; portada.classList.add('is-sedes'); if (extraB) { extraB.setAttribute('aria-pressed', 'false'); extraB.firstChild.nodeValue = 'Extraordinarias'; }
      plano.ponerDia([]); plano.ponerSedes(D.sedes || [], abrirHoja); plano.verSedes(true);
      portada.style.removeProperty('--cielo'); portada.style.removeProperty('--noche');
      var n = (D.sedes || []).length, ex = vigentes(), dEx = {}; ex.forEach(function (h) { dEx[h.d] = 1; });
      // la cifra cuadra con las fichas de la capital; si a alguna aún le falta su sede comprobada, se dice cuántas
      var nf = D.nFichas || n, faltan = Math.max(0, nf - n);
      // cada mitad sin partir: si no cabe en una línea, el salto cae tras el «·», que va con la primera
      var mitades = !n ? ['Aún no hay sedes con ubicación comprobada'] : [(n === 1 ? '1 hermandad' : n + ' hermandades') + ' en el plano'].concat(faltan ? [(faltan === 1 ? '1 aún sin ubicar' : faltan + ' aún sin ubicar')] : []);
      resEl.textContent = ''; mitades.forEach(function (t, i) { if (i) resEl.appendChild(document.createTextNode(' ')); var sp = document.createElement('span'); sp.style.whiteSpace = 'nowrap'; sp.textContent = t + (i < mitades.length - 1 ? ' ·' : ''); resEl.appendChild(sp); });
      // leyenda corta: qué es cada símbolo, qué es el color y qué es un número
      notaEl.innerHTML = n ? '<span class="oc-ley"><svg viewBox="-12 -38 24 40" aria-hidden="true"><path class="oc-ley-t" d="M-10 0V-17Q-10 -25 0 -29Q10 -25 10 -17V0Z"/></svg>Templo</span><span class="oc-ley"><svg viewBox="-12 -26 24 28" aria-hidden="true"><path class="oc-ley-c" d="M-9 0V-14L0 -21L9 -14V0Z"/></svg>Casa hermandad</span><span class="oc-ley"><i class="oc-ley-n" aria-hidden="true">3</i>Varias juntas: toca para separarlas</span><span class="oc-ley is-txt">El color es el de su hábito.</span>' : '';
      if (extraB) { var k = Object.keys(dEx).length; extraN.textContent = k ? ' · ' + k : ''; extraB.disabled = !k; extraB.title = k ? '' : 'No hay salidas extraordinarias anunciadas en ' + datos.ciudades[actual].n; }
      if (proxA) proxA.href = TEMP.proxima + '#' + actual;
    }
    function modoExtra() {
      var ex = vigentes(); if (!ex.length) return;
      extraOn = true; portada.classList.remove('is-sedes'); extraB.setAttribute('aria-pressed', 'true'); extraB.firstChild.nodeValue = 'Volver a las sedes'; cerrarHoja(); plano.verSedes(false);
      var v = {}; J = ex.map(function (h) { return h.d; }).filter(function (d) { return v[d] ? false : (v[d] = 1); }).sort(function (a, b) { return fechaDe(a).localeCompare(fechaDe(b)); });
      var hoy = J.filter(function (d) { return fechaDe(d) === hoyISO(); })[0], a = ahoraMin();
      ponerJornada(hoy || J[0], hoy ? (a < 300 ? a + 1440 : a) : null); plano.encuadrar(calm ? 0 : 700, margenes());
    }
    if (extraB) extraB.addEventListener('click', function () { if (!plano) return; if (extraOn) { modoSedes(); plano.encuadrarSedes(calm ? 0 : 700, margenes()); } else modoExtra(); });
    // la hoja de una hermandad: foto, sede, día de salida, próximos cultos de la agenda y su ficha
    var fmtF = function (f) { return (fSemDiaMesU || (fSemDiaMesU = fmt('sdmu', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }))).format(new Date(f + 'T12:00:00Z')).replace(/\./g, ''); };
    // Arriba, sus titulares: el díptico (Cristo y Virgen) si están los dos; si no, la foto de los dos juntos o la que haya, a todo el ancho;
    // sin ninguna, la lámina de su nazareno (assets/naz/<slug>.svg). Nunca la miniatura del punto ni la foto de la sede.
    function mediaSede(h) {
      var d = h.dip || {};
      var img = function (x) { return '<img src="' + esc(x.src) + '" alt="' + esc(x.alt) + '" style="object-position:' + esc(x.foco || '50% 22%') + '" decoding="async">'; };
      var cred = function (x) { return x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener nofollow">' + esc(x.credito) + '</a>' : esc(x.credito); };
      if (d.c && d.v) return '<figure class="oc-sede-dip"><div class="oc-sede-par">' + img(d.c) + img(d.v) + '</div><figcaption>' + (d.c.credito === d.v.credito ? cred(d.c) : cred(d.c) + ' · ' + cred(d.v)) + '</figcaption></figure>';
      var uno = d.j || d.c || d.v;
      if (uno) return '<figure class="oc-sede-dip is-uno">' + img(uno) + '<figcaption>' + cred(uno) + '</figcaption></figure>';
      return h.naz ? '<img class="oc-sede-foto is-naz" src="' + esc(h.naz) + '" alt="' + esc(h.nazl || '') + '" width="360" height="240" decoding="async">' : '';
    }
    function fichaHerm(h) {
      var a = (D.anio || '') + '';
      return mediaSede(h) +
        '<dl class="oc-sede-datos">' +
        (h.tp ? '<div><dt>Templo</dt><dd>' + esc(h.tp[2] || h.sede) + '</dd></div>' : h.sede ? '<div><dt>Sede</dt><dd>' + esc(h.sede) + '</dd></div>' : '') +
        (h.cs ? '<div><dt>Casa hermandad</dt><dd>' + esc(h.cs[2]) + '</dd></div>' : '') +
        (h.d ? '<div><dt>Salida' + (a ? ' en ' + a : '') + '</dt><dd>' + esc(h.d) + '</dd></div>' : '') +
        (h.col ? '<div><dt>Hábito</dt><dd><i class="oc-calle-habito" style="--hc:' + h.col + '"></i>' + esc((h.coln || '').replace(/^\S/, function (c) { return c.toLocaleUpperCase('es'); })) + '</dd></div>' : '') +
        '</dl>' +
        (h.ev && h.ev.length ? '<h3 class="oc-sede-h">Próximos cultos y actos</h3><ul class="oc-sede-ev">' + h.ev.map(function (e) { return '<li><time datetime="' + e[0] + '">' + esc(fmtF(e[0])) + (e[1] ? ', ' + esc(e[1]) + ' h' : '') + '</time><span>' + esc(e[2]) + '</span></li>'; }).join('') + '</ul>' : '') +
        '<a class="oc-btn" href="' + BASE + 'hermandad/' + h.s + '/">Ver su ficha' + '</a>' +
        '<p class="oc-sede-fuente">Ubicación: ' + [h.tp, h.cs].filter(Boolean).map(function (p) { var m = String(p[3] || '').match(/https?:\/\/[^\s,;]+/); return m ? '<a href="' + esc(m[0]) + '" target="_blank" rel="noopener nofollow">' + (p === h.cs ? 'casa hermandad' : 'templo') + '</a>' : esc(p[3]); }).join(' · ') + '</p>';
    }
    function abrirHoja(hs, s) {
      if (!hoja) return; volverA = s && s.g;
      var pinta = function (h) { plano.marcarSede(h.s); hojaT.textContent = h.n; hojaC.innerHTML = fichaHerm(h); hojaC.style.setProperty('--hc', h.col || D.color); };
      if (hs.length === 1) pinta(hs[0]);
      else {
        plano.marcarSede(''); hojaT.textContent = hs.length + ' hermandades en ' + (s.tipo === 'cs' ? 'esta casa' : (s.h.tp ? s.h.tp[2] : 'este templo'));
        hojaC.innerHTML = '<ul class="oc-sede-lista">' + hs.map(function (h, i) { return '<li><button type="button" data-i="' + i + '" style="--hc:' + (h.col || D.color) + '"><i aria-hidden="true"></i><span>' + esc(h.n) + '</span><small>' + esc(h.d) + '</small></button></li>'; }).join('') + '</ul>';
        $$('[data-i]', hojaC).forEach(function (b) { b.addEventListener('click', function () { pinta(hs[+b.dataset.i]); var f = $('a, button', hojaC); if (f) f.focus(); }); });
      }
      openLayer(hoja, $('[data-sede-cerrar]', hoja));
    }
    function cerrarHoja() { if (!hoja || hoja.hidden) return; closeLayer(hoja); if (plano) plano.marcarSede(''); if (volverA) try { volverA.focus({ preventScroll: true }); } catch (e) { } volverA = null; }
    if (hoja) {
      // fuera de la portada, para que no herede sus colores de terciopelo
      document.body.appendChild(hoja);
      $('[data-sede-cerrar]', hoja).addEventListener('click', cerrarHoja);
      hoja.addEventListener('click', function (e) { if (e.target === hoja) cerrarHoja(); });
      hoja.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); cerrarHoja(); } trapFocus(hoja, e); });
    }
    function controles() {
      var w = document.createElement('div'); w.className = 'oc-colg-zoom';
      w.innerHTML = '<button type="button" data-z="0.5" aria-label="Acercar">+</button><button type="button" data-z="2" aria-label="Alejar">−</button><button type="button" data-z="0" aria-label="Ver toda la ciudad"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>';
      $$('button', w).forEach(function (b) { b.addEventListener('click', function () { if (!plano) return; var z = +b.dataset.z; if (z) plano.zoom(z, calm ? 0 : 320); else if (FUERA && !extraOn) plano.encuadrarSedes(calm ? 0 : 520, margenes()); else plano.encuadrar(calm ? 0 : 520, margenes()); }); });
      host.appendChild(w);
    }
    // ---- Una sola cámara de Andalucía a la ciudad (Pablo, 27-oct: «se ve feísimo, nada inmersivo ni transformante») ----
    // La cámara vive en metros del plano. Mientras se ve el mapa de Andalucía, se pinta con el mismo encuadre convertido a sus
    // píxeles: los dos enseñan el mismo sitio en el mismo punto de la pantalla, así que el relevo es un fundido sin cambio de
    // escala. La provincia elegida queda debajo de las calles (es el mapa que se convierte en plano) y se apaga al llegar; las
    // calles menores, los rótulos y las sedes, al final. Al volver, lo mismo al revés. Se puede interrumpir en cualquier momento.
    // REPINTA: el plano se repinta en cada fotograma (solo las calles principales); con «transform» el navegador dejaba huecos
    // sin pintar en el móvil mientras ampliaba
    var REPINTA = true;
    var Pm = datos.proy, vuelo = 0, f2 = function (v) { return v.toFixed(2); };
    function rects() { return { m: svg.getBoundingClientRect(), h: host.getBoundingClientRect() }; }
    function andAPlano(v, R) {
      var Z = v[2] / R.m.width * D.kx / Pm.sx, lon = Pm.lon0 + (v[0] - Pm.pad) / Pm.sx, lat = Pm.lat1 - (v[1] - Pm.pad) / Pm.sy;
      return { x: (lon - D.origen[1]) * D.kx - (R.m.left - R.h.left) * Z, y: (D.origen[0] - lat) * D.ky - (R.m.top - R.h.top) * Z, w: R.h.width * Z };
    }
    function planoAAnd(c, R) {
      var Z = c.w / R.h.width, X = c.x + (R.m.left - R.h.left) * Z, Y = c.y + (R.m.top - R.h.top) * Z, w = R.m.width * Z * Pm.sx / D.kx;
      var lon = D.origen[1] + X / D.kx, lat = D.origen[0] - Y / D.ky;
      return [Pm.pad + (lon - Pm.lon0) * Pm.sx, Pm.pad + (Pm.lat1 - lat) * Pm.sy, w, w * vbAnd[3] / vbAnd[2]];
    }
    // la provincia del mapa de Andalucía, pasada a metros del plano
    function provinciaEnMetros(c) {
      var p = (datos.prov || []).filter(function (q) { return q.s === c; })[0]; if (!p) return '';
      return p.d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, function (_, a, b) { var lon = Pm.lon0 + (+a - Pm.pad) / Pm.sx, lat = Pm.lat1 - (+b - Pm.pad) / Pm.sy; return Math.round((lon - D.origen[1]) * D.kx) + ' ' + Math.round((D.origen[0] - lat) * D.ky); });
    }
    var cl = function (x) { return Math.max(0, Math.min(1, x)); }, suave = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
    // vuela de «de» a «a» (encuadres del plano, en metros): centro en línea y escala en exponencial, con el mapa siguiéndola
    // «hacia» puede ser una función: el destino se recalcula en cada fotograma (la portada cambia de alto mientras tanto)
    // la velocidad de zoom del acercamiento previo ahora mismo (logaritmo del ancho por milisegundo; 0 si ya acabó)
    function velAnd() { if (!acerca) return 0; var k = (performance.now() - acerca.t0) / acerca.ms; return k >= 1 ? 0 : 3 * Math.pow(1 - cl(k), 2) * acerca.l / acerca.ms; }
    // «v0»: el mapa ya se estaba acercando a esa velocidad; la cámara la hereda (curva de Hermite) y frena, sin escalón en el relevo
    function volarCamara(de, hacia, ms, ida, fin, refFijo, v0) {
      var a0 = typeof hacia === 'function' ? hacia() : hacia, lr = Math.log(a0.w / de.w), n = v0 && Math.abs(lr) > 1e-3 ? Math.max(0, Math.min(3, v0 * ms / lr)) : -1;
      cancelAnimationFrame(vuelo);
      var t0 = performance.now(), Wc = plano.ancho(), prov = plano.provincia(), capas = plano.capas(), ref = refFijo || (ida ? null : { x: de.x, y: de.y, w: de.w }), fijo = !!ref;
      var quitarTransform = function () { capas.forEach(function (n) { n.style.transform = ''; n.style.willChange = ''; n.style.overflow = ''; }); };
      // a la vuelta se parte del dibujo que ya está en pantalla, sin repintarlo
      if (ref) { base0(); }
      function base0() { capas.forEach(function (n) { n.style.willChange = 'transform'; n.style.transformOrigin = '0 0'; n.style.overflow = 'visible'; }); }
      host.style.transition = 'none'; mapa.style.transition = 'none';
      (function paso(t) {
        if (!plano) return;
        var k = ms ? cl((t - t0) / ms) : 1, e = n >= 0 ? n * k + (3 - 2 * n) * k * k + (n - 2) * k * k * k : suave(k), R = rects(), q = R.h.height / R.h.width, a = typeof hacia === 'function' ? hacia() : hacia;
        var w = de.w * Math.pow(a.w / de.w, e), dcx = de.x + de.w / 2, dcy = de.y + de.w * q / 2, acx = a.x + a.w / 2, acy = a.y + a.w * q / 2;
        var c = { w: w, x: dcx + (acx - dcx) * e - w / 2, y: dcy + (acy - dcy) * e - w * q / 2 };
        // el relevo, por escala: del mapa al plano entre 4 y 1,4 veces el ancho de la ciudad; mientras no se ve, el plano no se pinta
        var r = Math.log(w / Wc), op = cl((Math.log(4) - r) / (Math.log(4) - Math.log(1.4)));
        // el plano no se vuelve a pintar en cada fotograma: se pinta con un encuadre de referencia y se mueve con «transform»
        // (barato, en la tarjeta gráfica); solo se repinta cuando ha crecido o encogido bastante, para que no se vea borroso
        if (op > 0 && k < 1 && !REPINTA) {
          var s = ref ? ref.w / c.w : 0;
          if (!ref || (!fijo && (s > 1.8 || s < 0.55))) { quitarTransform(); ref = { x: c.x, y: c.y, w: c.w }; plano.fijar(ref, true); capas.forEach(function (n) { n.style.willChange = 'transform'; n.style.transformOrigin = '0 0'; n.style.overflow = 'visible'; }); s = 1; }
          var tx = (ref.x - c.x) / c.w * R.h.width, ty = (ref.y - c.y) / c.w * R.h.width;
          capas.forEach(function (n) { n.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')'; });
        }
        if (op > 0 && k < 1 && REPINTA) plano.fijar(c, true);
        if (svg && op < 1) { vbAhora = planoAAnd(c, R); svg.setAttribute('viewBox', vbAhora.map(f2).join(' ')); }
        host.style.opacity = op.toFixed(3); mapa.style.opacity = (1 - op).toFixed(3);
        // la provincia se apaga al acercarse a las calles
        // ida: se apaga del todo al llegar; vuelta: no hay provincia (se quitó al llegar) y la pone el mapa
        if (prov && ida) prov.style.opacity = (0.85 * (1 - cl((k - 0.55) / 0.45))).toFixed(3);
        if (k < 1) vuelo = requestAnimationFrame(paso); else { quitarTransform(); host.style.transition = ''; mapa.style.transition = ''; if (fin) fin(); }
      })(t0);
    }
    function entrar(c, desdeHistoria) {
      var cap = datos.ciudades[c];
      if (!cap) { location.href = BASE + 'semana-santa/' + c + '/'; return; }
      if (!desdeHistoria && location.hash !== '#' + c) history.pushState({ ocCiudad: c }, '', '#' + c);
      pintarBanderas(c, !desdeHistoria); setCity(c); cancelAnimationFrame(vuelo);
      if (!portada.classList.contains('is-ciudad')) alturaAnd = portada.offsetHeight;
      // fuera de temporada, sin reloj desde el primer momento (antes asomaba «Cargando…» con el deslizador y la página saltaba)
      portada.classList.add('is-ciudad'); portada.classList.toggle('is-sedes', FUERA); root.classList.add('oc-en-ciudad'); andBox.hidden = true;
      ponerAltura(alturaCiudad(), !desdeHistoria); ciuBox.hidden = false;
      nomEl.textContent = cap.n; capA.href = cap.cap; resEl.textContent = ''; jorEl.textContent = ''; horaEl.textContent = ''; notaEl.textContent = '';
      var directo = calm || desdeHistoria;
      // la bandera tocada baja hasta el nombre de la ciudad y se queda como su emblema (las demás se recogen)
      var emb = $('[data-colg-emblema]', colg), bt = items.filter(function (x) { return x.dataset.colg === c; })[0], bi = bt && $('img', bt);
      if (emb && bi) {
        var r0 = bi.getBoundingClientRect(), im = document.createElement('img'); im.src = bi.currentSrc || bi.src; im.alt = ''; emb.textContent = ''; emb.appendChild(im);
        if (!directo && emb.animate && r0.width) {
          var r1 = emb.getBoundingClientRect();
          if (r1.width) emb.animate([{ transform: 'translate(' + (r0.left - r1.left) + 'px,' + (r0.top - r1.top) + 'px) scale(' + (r0.width / r1.width) + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 720, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
      // sin esperar a los datos: el mapa empieza ya a acercarse a la capital y la cámara sigue desde ahí cuando llegan
      // (Pablo, 2-nov: en el iPhone tardaba en reaccionar al tocar una bandera)
      var capT = (datos.caps || []).filter(function (k) { return k.s === c; })[0];
      if (!directo && svg && capT) {
        // la capital, al centro de la parte del plano que se verá (los mismos márgenes que margenes(), con la altura de la ciudad).
        // El pie aún está vacío: vale el alto que tuvo en la última ciudad o, la primera vez en el móvil, el que suele tener
        var mR = svg.getBoundingClientRect(), pR = portada.getBoundingClientRect(), pieH = pieUlt || (pR.width < 700 ? 340 : pieEl.getBoundingClientRect().height);
        var vx = pR.left + 16 + (pR.width - 80) / 2, vy = pR.top + 58 + (alturaCiudad() - 58 - pieH - 16) / 2;
        var wA = vbAnd[2] / 2.4, hA = wA * vbAnd[3] / vbAnd[2], cxA = capT.x / 100 * vbAnd[2], cyA = capT.y / 100 * vbAnd[3];
        if (mR.width) moverAnd([cxA - (vx - mR.left) / mR.width * wA, cyA - (vy - mR.top) / mR.height * hA, wA, hA], 900);
      }
      Promise.all([cargarPlano(), datosCiudad(c)]).then(function (r) {
        if (actual !== c) return;
        D = r[1]; host.textContent = ''; host.hidden = false; host.style.opacity = '0';
        plano = OCPlano.Plano(host, D, { color: D.color, margenes: margenes }); controles(); extraOn = false;
        var vistos = {}, dias = D.hermandades.map(function (h) { return h.d; }).filter(function (d) { return vistos[d] ? false : (vistos[d] = 1); });
        J = dias.sort(function (a, b) { return fechaDe(a).localeCompare(fechaDe(b)); });
        if (FUERA) { modoSedes(); plano.verSedes(false); } else { var ini = jornadaInicial(), a = ahoraMin(); ponerJornada(ini.d, ini.ahora ? (a < 300 ? a + 1440 : a) : null); }
        var capC = (datos.caps || []).filter(function (k) { return k.s === c; })[0];
        plano.provincia(provinciaEnMetros(c), capC ? capC.c : D.color);
        var destino = function () { var m = margenes(); return FUERA ? plano.encuadrarSedes(0, m, true) : plano.encuadrar(0, m, true); };
        var llegar = function () { if (actual !== c || !plano) return; plano.provincia('', ''); portada.classList.add('is-plano'); host.style.opacity = ''; mapa.style.opacity = ''; var d = destino(); if (d) plano.fijar(d, false); if (FUERA) plano.verSedes(true); };
        if (directo || !svg) { llegar(); return; }
        // la cámara arranca en el fotograma siguiente a crear el plano (el tirón de crearlo no cae en mitad del vuelo)
        // el plano se pinta una sola vez, en su encuadre final, antes de que arranque la cámara (pintarlo en pleno relevo daba un
        // tirón); durante el vuelo solo se escala con «transform» desde ese dibujo
        var d0 = destino(); if (d0) plano.fijar(d0, true);
        host.style.opacity = '0.01';
        requestAnimationFrame(function () { requestAnimationFrame(function () { if (actual !== c || !plano) return; var v0 = velAnd(); cancelAnimationFrame(animAnd); acerca = null; volarCamara(andAPlano(vbAhora, rects()), destino, 1000, true, llegar, d0, v0); }); });
      }).catch(function () {
        if (actual !== c) return;
        resEl.textContent = 'No se ha podido cargar el plano. Comprueba la conexión o entra en su página.';
        entrarA.href = cap.calle;
      });
      if (!desdeHistoria) setTimeout(function () { nomEl.focus({ preventScroll: true }); }, calm ? 0 : 60);
    }
    var focoPendiente = '';
    function salir(desdeHistoria) {
      var antes = actual; if (!antes) return; cerrarHoja();
      if (!desdeHistoria) { if (history.state && history.state.ocCiudad && !history.state.directo) { focoPendiente = antes; history.back(); return; } history.replaceState(null, '', location.pathname + location.search); }
      pintarBanderas('', false); setCity('');
      var p0 = plano;
      var limpiar = function () {
        if (actual) return; cancelAnimationFrame(vuelo); cancelAnimationFrame(animAnd);
        portada.classList.remove('is-plano', 'is-ciudad', 'is-acercando', 'is-sedes'); root.classList.remove('oc-en-ciudad');
        if (alturaAnd) { ponerAltura(alturaAnd, !desdeHistoria); setTimeout(function () { if (!actual) portada.style.height = ''; }, calm || desdeHistoria ? 0 : 440); } else portada.style.height = '';
        portada.style.removeProperty('--cielo'); portada.style.removeProperty('--noche');
        andBox.hidden = false; ciuBox.hidden = true;
        if (vbAnd) { vbAhora = vbAnd.slice(); svg.setAttribute('viewBox', vbAnd.join(' ')); }
        mapa.style.opacity = ''; host.style.opacity = ''; host.hidden = true; host.textContent = ''; if (plano === p0) plano = null;
      };
      // la misma cámara, al revés: de la ciudad a toda Andalucía, y entonces vuelven las banderas
      if (p0 && svg && !calm && !desdeHistoria) { portada.classList.remove('is-plano'); p0.verSedes(false); volarCamara(p0.vista(), andAPlano(vbAnd, rects()), 1200, false, limpiar); }
      else limpiar();
      // el foco vuelve a la bandera de la que se bajó (también cuando la salida pasa por el historial)
      var b = items.filter(function (x) { return x.dataset.colg === antes; })[0]; if (b && (!desdeHistoria || focoPendiente === antes)) b.focus({ preventScroll: true }); focoPendiente = '';
    }
    function elegir(c) { if (actual === c) salir(); else if (actual) { salir(true); history.replaceState({ ocCiudad: c }, '', '#' + c); entrar(c, true); pintarBanderas(c, true); } else entrar(c); }
    $('[data-colg-atras]', colg).addEventListener('click', function () { salir(); });
    // el plano y los datos se piden ya al acercar el dedo o el ratón (o al enfocar), para que la cámara no tenga que esperar
    var precargar = function (c) { if (datos.ciudades && datos.ciudades[c]) { cargarPlano().catch(function () { }); datosCiudad(c).catch(function () { }); } };
    items.concat(puntos).forEach(function (el2) { var c = el2.dataset.colg || el2.dataset.punto; ['pointerdown', 'mouseenter', 'focus'].forEach(function (ev) { el2.addEventListener(ev, function () { precargar(c); }, { passive: true }); }); });
    // plano.js (pequeño, el mismo para las ocho) se trae en un rato libre, cuando ya ha pasado la entrada del globo
    if (datos.plano && !(navigator.connection && navigator.connection.saveData)) (function luego() {
      if (root.classList.contains('oc-entrando') || $('.oc-globo')) return setTimeout(luego, 2000);
      var ir = function () { cargarPlano().catch(function () { }); };
      if (window.requestIdleCallback) requestIdleCallback(ir, { timeout: 5000 }); else setTimeout(ir, 2500);
    })();
    window.addEventListener('popstate', function () { var c = location.hash.slice(1); if (datos.ciudades && datos.ciudades[c]) { if (c !== actual) { if (actual) salir(true); entrar(c, true); } } else salir(true); });
    portada.addEventListener('keydown', function (e) { if (e.key === 'Escape' && actual) salir(); });

    // Toque: se hunde al pulsar (no al soltar) y elige al soltar
    items.forEach(function (el, i) {
      var s = S[i];
      el.addEventListener('pointerdown', function () { setTarget(s, s.rot.t, s.dy.t + 2, 0.965); });
      var suelta = function () { setTarget(s, s.rot.t, 0, 1); };
      el.addEventListener('pointerup', suelta); el.addEventListener('pointercancel', suelta); el.addEventListener('pointerleave', function () { if (s.sc.t < 1) suelta(); });
      el.addEventListener('click', function () { elegir(el.dataset.colg); });
    });
    // Rozarlas: el movimiento del puntero empuja las colgaduras cercanas y siguen balanceándose con su inercia
    var px = null, pt = 0, vx = 0, down = false;
    function roza(e) {
      if (calm || actual) return;
      var fino = e.pointerType === 'mouse'; if (!fino && !down) return;
      var now = e.timeStamp, x = e.clientX;
      if (px !== null && now > pt) { var inst = (x - px) / ((now - pt) / 1000); vx = vx * 0.6 + Math.max(-1800, Math.min(1800, inst)) * 0.4; }
      px = x; pt = now;
      var w = items[0] ? items[0].parentNode.getBoundingClientRect().width : 50;
      S.forEach(function (s) { var r = s.el.getBoundingClientRect(), cx = r.left + r.width / 2, d = (x - cx) / w, inf = Math.exp(-d * d / 1.1); if (inf > 0.05) { s.rot.v += (vx / 1800) * 26 * inf; wake(); } });
    }
    row.addEventListener('pointermove', roza);
    row.addEventListener('pointerdown', function (e) { down = true; px = e.clientX; pt = e.timeStamp; vx = 0; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { row.addEventListener(n, function () { down = false; px = null; vx = 0; }); });
    // Teclado: flechas entre banderas
    row.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
      var i = items.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); items[(i + k + items.length) % items.length].focus();
    });
    pintarBanderas('', false);
    // Enlace directo a una capital: /#malaga abre la portada ya en su calle
    var h0 = location.hash.slice(1); if (datos.ciudades && datos.ciudades[h0]) { history.replaceState({ ocCiudad: h0, directo: true }, '', '#' + h0); entrar(h0, true); pintarBanderas(h0, false); }
    // Primera visita de la sesión: se despliegan escalonadas, como al colgarlas en el balcón
    var visto = false; try { visto = sessionStorage.getItem('oc-colg') === '1'; sessionStorage.setItem('oc-colg', '1'); } catch (err) { }
    if (!visto && !calm && !h0 && items[0] && items[0].animate) items.forEach(function (el, i) { el.animate([{ transform: 'scaleY(0.5)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 560, delay: 60 * i, easing: DRAWER, fill: 'backwards' }); });
  })();

  // ---------- favoritos ----------
  // «Añadir al calendario» y «Mi Semana Santa»: se genera un .ics en el propio navegador
  var icsEsc = function (t) { return String(t || '').replace(/\r\n|\r|\n/g, '\\n').replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '').replace(/\\(?!n)/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,'); };
  window.ocIcs = function (evs, nombre) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ocho Capitales//ES', 'CALSCALE:GREGORIAN', 'BEGIN:VTIMEZONE', 'TZID:Europe/Madrid', 'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'END:VTIMEZONE'];
    evs.forEach(function (e) {
      var dia = e.f.replace(/-/g, ''), hh = e.hr ? e.hr.split(':') : null;
      L.push('BEGIN:VEVENT', 'UID:' + dia + '-' + (e.n || '').length + (e.c || '') + Math.abs(String(e.n).split('').reduce(function (a, c) { return a * 31 + c.charCodeAt(0) | 0; }, 7)) + '@ocho-capitales', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''));
      if (hh) { L.push('DTSTART;TZID=Europe/Madrid:' + dia + 'T' + hh[0].padStart(2, '0') + hh[1] + '00', 'DTEND;TZID=Europe/Madrid:' + dia + 'T' + String(Math.min(23, +hh[0] + 1)).padStart(2, '0') + hh[1] + '00'); }
      else { var sig = new Date(Date.parse(e.f + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, ''); L.push('DTSTART;VALUE=DATE:' + dia, 'DTEND;VALUE=DATE:' + sig); }
      L.push('SUMMARY:' + icsEsc(e.n), 'LOCATION:' + icsEsc(CITY_NAMES[e.c] || ''));
      if (e.u) L.push('DESCRIPTION:' + icsEsc('Más información: ' + e.u));
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    var blob = new Blob([L.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (nombre || 'acto') + '.ics'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  var favs = store.json('oc-favs', {});
  function paintFavs() {
    $$('[data-fav]').forEach(function (b) {
      var on = !!favs[b.dataset.fav];
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var t = $('.oc-fav-txt', b); if (t) t.textContent = on ? 'Guardado' : 'Guardar';
    });
  }
  $$('[data-fav]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.fav;
      if (favs[k]) delete favs[k]; else { favs[k] = { n: b.dataset.name, u: location.pathname, t: Date.now() }; if (!reduced) { b.classList.add('is-pop'); setTimeout(function () { b.classList.remove('is-pop'); }, 200); } }
      try { localStorage.setItem('oc-favs', JSON.stringify(favs)); } catch (e) {
        // sin sitio o con el almacenamiento bloqueado: no se dice «Guardado» si no se ha guardado
        favs = store.json('oc-favs', {}); paintFavs();
        var av = b.parentNode.querySelector('.oc-fav-aviso') || document.createElement('span');
        av.className = 'oc-fav-aviso'; av.setAttribute('role', 'status'); b.parentNode.appendChild(av); av.textContent = 'No se puede guardar en este navegador.';
        return;
      }
      paintFavs();
    });
  });
  paintFavs();
  var favList = $('[data-fav-list]');
  if (favList) {
    var keys = Object.keys(favs).sort(function (a, b) { return favs[b].t - favs[a].t; });
    var labels = { hermandad: 'Hermandad', banda: 'Banda', imaginero: 'Imaginero', capital: 'Capital', marcha: 'Marcha', compositor: 'Compositor' };
    favList.innerHTML = keys.map(function (k) {
      var f = favs[k], type = k.split(':')[0];
      return '<li class="oc-entry is-text"><div class="oc-entry-body"><h3 class="oc-entry-title"><a href="' + esc(f.u) + '">' + esc(f.n) + '</a></h3><p class="oc-entry-meta">' + esc(labels[type] || type) + '</p></div><button type="button" class="oc-fav-quitar" data-fav-quitar="' + esc(k) + '" aria-label="Quitar ' + esc(f.n) + ' de favoritos">Quitar</button></li>';
    }).join('');
    var cuentaFavs = function () {
      var n = Object.keys(favs).length;
      $('[data-fav-empty]').hidden = n > 0;
      $('[data-fav-pulso]').hidden = !n;
      $('[data-fav-n]').textContent = n;
      $('[data-fav-n-txt]').textContent = n === 1 ? 'guardado' : 'guardados';
    };
    cuentaFavs();
    // Quitar un favorito desde la propia lista: la fila desaparece, «Mi Semana Santa» se recalcula y el foco pasa a la fila vecina
    favList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fav-quitar]'); if (!b || !favs[b.dataset.favQuitar]) return;
      delete favs[b.dataset.favQuitar];
      try { localStorage.setItem('oc-favs', JSON.stringify(favs)); } catch (err) { }
      var li = b.closest('li'), vecina = li && (li.nextElementSibling || li.previousElementSibling);
      var fin = function () {
        if (li) li.remove();
        cuentaFavs(); pintaMiSS();
        var foco = vecina ? $('[data-fav-quitar]', vecina) : $('.fv-acc a');
        if (foco) foco.focus();
      };
      if (li && li.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 160, easing: 'ease-out' }).onfinish = fin;
      else fin();
    });
    // Mi Semana Santa: las hermandades guardadas ordenadas por jornada, con sus fechas del próximo año
    var miss = $('[data-mi-ss]'), pintaMiSS = function () { };
    if (miss) {
      var SS = {}; try { SS = JSON.parse($('#oc-ss').textContent); } catch (e) { }
      var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], mine = [];
      pintaMiSS = function () {
        mine = Object.keys(favs).filter(function (k) { return k.indexOf('hermandad:') === 0 && SS.herms && SS.herms[k.split(':')[1]]; }).map(function (k) { var s = k.split(':')[1], h = SS.herms[s]; return { slug: s, n: favs[k].n, u: favs[k].u, d: h.d, o: h.o || 99, c: h.c, f: SS.dias[h.d] || '' }; })
          .filter(function (x) { return x.f; }).sort(function (a, b) { return a.f.localeCompare(b.f) || a.o - b.o; });
        miss.hidden = !mine.length;
        $('[data-mi-ss-list]').innerHTML = mine.map(function (x) { var d = new Date(x.f + 'T12:00:00Z'); return '<li class="oc-ev"' + (window.OC_COLORS && OC_COLORS[x.c] ? ' style="--c:' + OC_COLORS[x.c] + '"' : '') + '><time class="oc-ev-date" datetime="' + x.f + '"><span>' + d.getUTCDate() + '</span>' + MES[d.getUTCMonth()].slice(0, 3) + '</time><div class="oc-ev-body"><p class="oc-ev-meta"><span class="oc-ev-tipo is-salidas">' + esc(x.d) + '</span><span>' + esc(SS.ciudades[x.c] || '') + '</span></p><p class="oc-ev-title"><a href="' + esc(x.u) + '">' + esc(x.n) + '</a></p></div></li>'; }).join('');
      };
      pintaMiSS();
      $('[data-mi-ss-ics]').addEventListener('click', function () { window.ocIcs(mine.map(function (x) { return { f: x.f, n: 'Salida de ' + x.n + ' (' + x.d + ')', c: x.c, u: location.origin + x.u, m: 'Ocho Capitales' }; }), 'mi-semana-santa-' + SS.anio); });
    }
  }

  // ---------- compartir ----------
  $$('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      var label = $('span', b);
      if (navigator.share) navigator.share(data).catch(function () { });
      else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { return 'Enlace copiado'; }, function () { return 'No se pudo copiar'; }).then(function (t) { label.textContent = t; setTimeout(function () { label.textContent = 'Compartir'; }, 2200); });
    });
  });

  // ---------- volver arriba ----------
  // Aparece pasadas unas dos pantallas y nunca encima de un plano (ni de su crédito de OpenStreetMap) ni de la calle del nazareno
  // («Enciende la vela»), que llena la pantalla. Con «reducir movimiento», salto directo.
  (function () {
    var b = $('[data-arriba]'); if (!b) return;
    var planos = $$('.oc-calle-mapa, .oc-colg-plano, .oc-vela-escena'), reloj = $('.oc-calle-reloj'), osm = $('.oc-calle-osm'), cunao = $('.oc-cunao-btn'), pedido = false;
    var choca = function (a, p, m) { return p.width > 0 && p.left < a.right && p.right > a.left && p.top < a.bottom + m && p.bottom > a.top - m; };
    var mira = function () {
      pedido = false;
      // arriba del todo no se mide nada: leer scrollHeight y posiciones obliga al navegador a maquetar a destiempo (hasta 0,2 s
      // en la portada de un móvil al cargar); con la regla de abajo el botón nunca sale antes del 60 % de una pantalla
      if (window.scrollY < innerHeight * .6 && !reloj) { b.classList.remove('is-visible'); return; }
      // dos pantallas; en las páginas cortas, algo más de la mitad del recorrido (y nada si apenas hay que desplazar)
      var largo = document.documentElement.scrollHeight - innerHeight;
      var ver = largo > innerHeight && window.scrollY > Math.min(innerHeight * 2, largo * .6);
      if (ver) {
        var r = b.getBoundingClientRect();
        ver = !planos.some(function (m) { return choca(r, m.getBoundingClientRect(), 72); }) && !(reloj && choca(r, reloj.getBoundingClientRect(), 8));
      }
      b.classList.toggle('is-visible', ver);
      // En la calle: el reloj sube y baja con el final del plano; erCuñao se aparta mientras pasa por su altura o por el crédito del plano
      // (se mide su sitio sin el desplazamiento de esconderse, que va animado: si no, al volver podría quedar encima)
      if (reloj && cunao) {
        // como control del plano (dentro de él, con offsets relativos al plano) ya va con el plano y cunao-ui.js lo coloca: no se aparta
        if (cunao.classList.contains('is-control')) cunao.classList.remove('is-apartado');
        else {
          var c = { left: cunao.offsetLeft, top: cunao.offsetTop, right: cunao.offsetLeft + cunao.offsetWidth, bottom: cunao.offsetTop + cunao.offsetHeight };
          cunao.classList.toggle('is-apartado', choca(c, reloj.getBoundingClientRect(), 8) || (!!osm && choca(c, osm.getBoundingClientRect(), 4)));
        }
      }
    };
    addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(mira); } }, { passive: true });
    addEventListener('resize', mira);
    mira();
    b.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      var m = $('#contenido'); if (m) m.focus({ preventScroll: true });
    });
  })();

  // ---------- fichas: las historias largas se leen de entrada por el principio (24-dic, «Claridad») ----------
  $$('.fx-prosa.is-larga').forEach(function (p) {
    if (!matchMedia('(max-width: 760px)').matches || p.offsetHeight < 520) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'fx-leer'; b.textContent = 'Seguir leyendo'; b.setAttribute('aria-expanded', 'false');
    p.classList.add('is-plegada'); p.after(b);
    b.addEventListener('click', function () {
      var abierta = !p.classList.toggle('is-plegada');
      b.textContent = abierta ? 'Leer menos' : 'Seguir leyendo'; b.setAttribute('aria-expanded', String(abierta));
      if (!abierta) p.parentNode.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    p.addEventListener('focusin', function () { if (p.classList.contains('is-plegada')) b.click(); }); // un enlace de la parte plegada, con el teclado
  });

  // ---------- directorios ----------
  // Tarjetas «Por capital» y «Por tipo» de los listados (marchas, bandas…): filtran el listado de abajo
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-filtro-ciudad], [data-filtro-tipo]'); if (!b) return;
    var porTipo = b.hasAttribute('data-filtro-tipo'), sel = document.getElementById(porTipo ? 'ft' : 'fc'); if (!sel) return;
    // son píldoras (vida.css, «Claridad»): se quitan volviendo a tocarlas, no despliegan los filtros ni mueven la página
    var val = b.getAttribute(porTipo ? 'data-filtro-tipo' : 'data-filtro-ciudad');
    sel.value = sel.value === val ? '' : val; sel.dispatchEvent(new Event('change', { bubbles: true }));
  });
  $$('[data-dir-filters]').forEach(function (bar) {
    var scope = bar.parentNode;
    var grid = $('[data-dir]', scope);
    var cards = $$('.oc-entry', grid), empty = $('[data-dir-empty]', scope), count = $('[data-dir-count]', scope);
    var fields = {}; $$('[data-f]', bar).forEach(function (el) { fields[el.dataset.f] = el; });
    var params = new URLSearchParams(location.search);
    Object.keys(fields).forEach(function (k) { if (params.get(k)) fields[k].value = params.get(k); });
    var timer, PAGE = 50, limit = PAGE;
    // Listados muy largos (marchas): la página trae las primeras filas; el resto llega como datos (resto.json)
    // y solo se pintan las filas que se ven. Antes llegaban 6 MB de HTML y casi 10.000 filas de golpe: el móvil se quedaba pillado.
    var restoUrl = grid.getAttribute('data-resto'), extra = +grid.getAttribute('data-extra') || 0, restoOk = !restoUrl;
    // Una sola petición aunque se escriba deprisa; si falla, se avisa y el siguiente toque lo reintenta
    var restoP = null, fallo = false, filas = [], caps = {}, hechas = {};
    function conResto(fn) {
      if (restoOk) return fn();
      if (count) count.textContent = 'Buscando en todas las marchas…';
      if (!restoP) restoP = traer(BASE + restoUrl, 20000)
        .then(function (j) {
          caps = j.caps || {}; var forms = j.forms || [], nombresB = j.bandas || [], src = j.filas || [], lista = [], i = 0;
          // fila: [slug, título, compositor, año, nº de formación, capital, dedicatoria, grabación, iniciales] (build.mjs, pageDirMarchas)
          // Por tandas, cediendo el turno entre ellas: el móvil sigue respondiendo a los toques mientras prepara las 10.000
          return new Promise(function (listo) {
            (function tanda() {
              for (var fin = Math.min(src.length, i + 1500); i < fin; i++) {
                var f = src[i], fm = forms[f[4]] || ['', 'sin-formacion'], bs = (f[9] || []).map(function (k) { return nombresB[k]; }).filter(Boolean);
                lista.push({ f: f, i: i, tipo: fm[0], ciudad: f[5], tipoS: fm[1], t: ' ' + palabras(f[1]) + ' ', a: ' ' + palabras(f[1] + ' ' + f[2] + ' ' + (f[6][1] || '') + ' ' + fm[0]) + ' ', b: bs, ab: bs.length ? palabras(bs.join(' ')) + ' ' : '' });
              }
              if (i < src.length) setTimeout(tanda, 0); else { filas = lista; restoOk = true; fallo = false; listo(); }
            })();
          });
        }).catch(function () { fallo = true; restoP = null; });
      var p = restoP; p.then(fn);
    }
    // «Dedicada a…» sin repetir lo que la dedicatoria ya trae, como fraseDedicatoria() de build.mjs (1-dic-2026): «A la hija…» →
    // «Dedicada a la hija…», «Dedicada al Santísimo…» → la palabra una vez, «"Ofrecida con todo mi cariño a…"» → tal cual
    function lineaDedicatoria(t) {
      t = String(t || '').replace(/^\s+|\s+$/g, ''); if (!t) return '';
      if (/^["«“]?ofrecid[ao]\s/i.test(t)) return t[0].toUpperCase() + t.slice(1);
      var sin = t.replace(/^dedicad[ao]\s+/i, '');
      if (sin !== t) return 'Dedicada ' + sin;
      if (/^(en|por|con) /i.test(t) || /^(marcha|pieza|obra|composición|himno|homenaje|inspirad[ao]|compuest[ao]|escrit[ao])\s+(a\s|en\s|para\s|por\s|al?\s|de\s|conmemorativ|inspirad|dedicad|compuest|escrit|encargad|que\s)/i.test(t)) return t[0].toUpperCase() + t.slice(1).replace(/\bde el\b/g, 'del'); // «En memoria de…», «Marcha conmemorativa del…»: ya es la frase entera
      var prep = t.match(/^(al?)\s+/i); // con un solo espacio detrás: «A  la Semana Santa…» → «Dedicada a la Semana Santa…»
      return prep ? 'Dedicada ' + prep[1].toLowerCase() + ' ' + t.slice(prep[0].length) : 'Dedicada a ' + t;
    }
    function filaMarcha(x) {
      var f = x.f, cap = caps[f[5]], li = document.createElement('li'), c = cap ? ' style="--c:' + esc(cap[0]) + '"' : '', d = f[6];
      var meta = (f[2] ? '<span class="vx-autor">' + esc(f[2]) + '</span>' : '') + (f[3] ? '<span>' + esc(f[3]) + '</span>' : '') + (x.tipo ? '<span class="nx-tema">' + esc(x.tipo) + '</span>' : '');
      var ded = d[0] === 3 ? esc(lineaDedicatoria(d[1])) : d[0] ? (d[0] === 2 ? 'Asociada a' : 'Dedicada a') + ' <b>' + esc(d[1]) + '</b>' : '';
      var pie = (cap ? '<span class="oc-city"' + c + '>' + esc(cap[1]) + '</span>' : '') + (f[7] ? '<span class="vx-play">Grabación</span>' : '');
      li.className = 'oc-entry vx-m';
      li.innerHTML = '<span class="vx-sello" aria-hidden="true"' + c + '><span>' + esc(f[8]) + '</span></span><div class="vx-body"><h3 class="vx-tit"><a href="' + BASE + 'marcha/' + esc(f[0]) + '/"' + (String(f[1]).length > 60 ? ' title="' + esc(f[1]) + '"' : '') + '>' + esc(f[1]) + '</a></h3>'
        + (meta ? '<p class="vx-meta">' + meta + '</p>' : '') + (ded ? '<p class="vx-ded">' + ded + '</p>' : '') + (pie ? '<p class="vx-pie">' + pie + '</p>' : '') + '</div>';
      return li;
    }
    var more = $('[data-dir-more]', scope), moreBtn = more && $('button', more);
    // En móvil los desplegables empiezan plegados; la búsqueda queda siempre a la vista
    var mf = $('[data-morefilters]', bar);
    if (mf && window.matchMedia('(max-width: 640px)').matches && !Object.keys(fields).some(function (k) { return k !== 'q' && fields[k].value; })) mf.open = false;
    // Las filas que ya trae la página, con sus palabras preparadas una sola vez (título aparte, para ponerlo primero)
    var propias = cards.map(function (el, k) {
      var tit = el.dataset.t || norm(($('a', el) || el).textContent);
      var bs = (el.dataset.b || '').split('|').filter(Boolean);
      return { el: el, k: k, ciudad: el.dataset.ciudad, dia: el.dataset.dia, tipoS: el.dataset.tipo, origen: el.dataset.origen, t: ' ' + palabras(tit) + ' ', a: ' ' + palabras(el.dataset.q || el.textContent) + ' ', b: bs, ab: bs.length ? palabras(bs.join(' ')) + ' ' : '' };
    });
    // «La toca: …» en las filas que salen solo por una banda de su repertorio, con las palabras buscadas en negrita
    function lineaToca(el, bandas, b) {
      var p = $('.vx-toca', el);
      if (!bandas) { if (p) p.remove(); return; }
      var marca = function (nombre) { return nombre.split(' ').map(function (w) { var k = palabras(w); return k && b.palabras.some(function (q) { return k === q || k.indexOf(q) === 0; }) ? '<b>' + esc(w) + '</b>' : esc(w); }).join(' '); };
      var cuales = bandas.filter(function (n) { return b.nivel(' ' + palabras(n) + ' ') || b.palabras.some(function (q) { return (' ' + palabras(n) + ' ').indexOf(' ' + q) !== -1; }); });
      if (!p) { p = document.createElement('p'); p.className = 'vx-ded vx-toca'; var body = $('.vx-body', el); body.insertBefore(p, $('.vx-pie', body)); }
      p.innerHTML = 'La toca: ' + (cuales.length ? cuales : bandas).map(marca).join(', ');
    }
    var vistas = [];
    function apply() {
      var b = buscaPalabras(fields.q && fields.q.value);
      var c = fields.ciudad ? fields.ciudad.value : '', d = fields.dia ? fields.dia.value : '', t = fields.tipo ? fields.tipo.value : '', o = fields.origen ? fields.origen.value : '';
      var pasa = function (x) { return (!c || (' ' + x.ciudad + ' ').indexOf(' ' + c + ' ') !== -1) && (!d || x.dia === d) && (!t || x.tipoS === t) && (!o || x.origen === o); };
      var todas = restoOk && filas.length ? propias.concat(filas) : propias;
      // Todas las palabras tienen que estar (Y). Palabra completa; la última, mientras se escribe, también vale como principio de palabra.
      // Si hay coincidencias con palabras completas, las de solo principio se descartan: «señor» no trae «Señora».
      var hay = [], completas = 0;
      // Si solo coincide contando las bandas que la tocan, va al final (orden 4) y se explica con «La toca: …»
      todas.forEach(function (x) {
        if (!pasa(x)) return;
        var nv = b.nivel(x.a), banda = false;
        if (!nv && x.ab && b.palabras.length) { nv = b.nivel(x.a + x.ab); banda = !!nv; }
        if (nv) { hay.push({ x: x, nv: nv, s: banda ? 4 : b.orden(x), banda: banda }); if (nv === 2) completas++; }
      });
      if (completas && b.ultima.length >= 5) hay = hay.filter(function (h) { return h.nv === 2; });
      // Sin nada: se aceptan principios de palabra en cualquier posición y una letra de más, de menos o cambiada en las largas («cigareras»)
      if (!hay.length && b.palabras.length) todas.forEach(function (x) { if (pasa(x) && b.casi(x.a)) hay.push({ x: x, nv: 1, s: b.orden(x) }); });
      // Orden: título exacto → título que empieza así → todas las palabras en el título → el resto; a igualdad, alfabético
      if (b.palabras.length) hay.sort(function (p, q) { return p.s - q.s || q.nv - p.nv || (p.x.el ? p.x.k : 1e6 + p.x.i) - (q.x.el ? q.x.k : 1e6 + q.x.i); });
      var n = hay.length;
      vistas.forEach(function (el) { el.hidden = true; });
      cards.forEach(function (el) { el.hidden = true; el.classList.remove('is-mas'); }); // is-mas: ocultas por CSS hasta este momento (build.mjs)
      vistas = hay.slice(0, limit).map(function (h) { var x = h.x, el = x.el || hechas[x.i] || (hechas[x.i] = filaMarcha(x)); el.hidden = false; if (x.b && x.b.length) lineaToca(el, h.banda ? x.b : null, b); return el; });
      vistas.forEach(function (el) { grid.appendChild(el); }); // en el orden de arriba
      if (!restoOk) n += extra;
      if (more) { more.hidden = n <= limit; if (moreBtn) moreBtn.textContent = 'Mostrar ' + Math.min(PAGE, n - limit) + ' más (quedan ' + (n - limit) + ')'; }
      if (count) count.textContent = !restoOk && fallo ? 'No se ha podido cargar la lista completa. Revisa la conexión y vuelve a probar.' : String(n).replace(/\B(?=(\d{3})+$)/g, '.') + (n === 1 ? ' resultado' : ' resultados');
      if (empty) empty.hidden = n !== 0;
      // La dirección (para compartir o volver con los filtros) se apunta después y solo si cambia:
      // replaceState en cada tecla tardaba casi 1 s con un móvil lento y dejaba el campo pillado
      clearTimeout(urlT); urlT = setTimeout(function () {
        var p = new URLSearchParams();
        Object.keys(fields).forEach(function (k) { if (fields[k].value) p.set(k, fields[k].value); });
        var dir = location.pathname + (p.toString() ? '?' + p : '');
        if (dir !== location.pathname + location.search) history.replaceState(null, '', dir);
      }, 600);
    }
    var urlT;
    // La píldora o tarjeta elegida, siempre igual que el desplegable (también al volver atrás o con la dirección compartida)
    var pilas = $$('[data-filtro-ciudad], [data-filtro-tipo]', scope), pinta = function () {
      pilas.forEach(function (p) { var tipo = p.hasAttribute('data-filtro-tipo'), f = tipo ? fields.tipo : fields.ciudad; p.setAttribute('aria-pressed', f && f.value === p.getAttribute(tipo ? 'data-filtro-tipo' : 'data-filtro-ciudad') ? 'true' : 'false'); });
    };
    pinta(); bar.addEventListener('change', pinta);
    Object.keys(fields).forEach(function (k) {
      fields[k].addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { limit = PAGE; conResto(apply); }, restoUrl ? 180 : 80); }); // con 10.000 marchas, se espera a que se deje de teclear
      fields[k].addEventListener('change', function () { limit = PAGE; conResto(apply); });
    });
    if (moreBtn) moreBtn.addEventListener('click', function () {
      // el foco pasa al primer resultado nuevo para seguir leyendo con teclado o lector de pantalla
      var first = limit; limit += PAGE; conResto(function () {
        apply();
        var vis = $$('.oc-entry', grid).filter(function (el) { return !el.hidden; }); var a = vis[first] && $('a', vis[first]); if (a) a.focus({ preventScroll: false });
      });
    });
    var reset = $('[data-dir-reset]', scope);
    if (reset) reset.addEventListener('click', function () { Object.keys(fields).forEach(function (k) { fields[k].value = ''; }); pinta(); limit = PAGE; conResto(apply); fields.q && fields.q.focus(); });
    if (restoUrl && Object.keys(fields).some(function (k) { return fields[k].value; })) conResto(apply); else apply();
    window.OC_DIR = 1; // el listado ya manda: sin esta marca, la cabecera quita oc-js al cargar y se ven todas (build.mjs)
  });

  // ---------- calendario (pestañas por capital) ----------
  var calTabs = $('[data-cal-tabs]');
  if (calTabs) {
    var ctabs = $$('[role="tab"]', calTabs);
    var showCal = function (id, focus) {
      if (!document.getElementById(id)) return;
      $$('[data-cal]').forEach(function (s) { s.hidden = s.id !== id; });
      ctabs.forEach(function (a) { var on = a.getAttribute('href') === '#' + id; a.setAttribute('aria-selected', on ? 'true' : 'false'); a.tabIndex = on ? 0 : -1; if (on) { if (focus) a.focus(); hscroll(a); } });
    };
    ctabs.forEach(function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); var id = a.getAttribute('href').slice(1); showCal(id); history.replaceState(null, '', '#' + id); });
      a.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
        if (j < 0) return; e.preventDefault(); j = (j + ctabs.length) % ctabs.length; showCal(ctabs[j].getAttribute('href').slice(1), true);
      });
    });
    if (location.hash && /^#cal-/.test(location.hash)) showCal(location.hash.slice(1));
    else if (getCity()) showCal('cal-' + getCity());
    cityListeners.push(function (c) { if (c) showCal('cal-' + c); });
  }

  // Portada: fuera los actos que ya pasaron desde la última compilación (los de detrás suben: hay ocho en la página y se ven seis)
  $$('.oc-agenda-home .oc-ev').forEach(function (li) { if ((li.dataset.fin || li.dataset.fecha) < hoyMadrid()) li.remove(); });

  // ---------- agenda cofrade: mes interactivo, filtros por tipo y capital ----------
  var ag = $('[data-agenda]');
  if (ag) {
    var EVS = []; try { EVS = JSON.parse($('#oc-eventos').textContent); } catch (e) { }
    var TIPOS_AG = {}; try { TIPOS_AG = JSON.parse($('#oc-tipos').textContent); } catch (e) { }
    var COLS = window.OC_COLORS || {};
    var hoy = hoyMadrid(); // el día de verdad, no el de la última compilación (de madrugada son distintos)
    var st = { g: '', c: getCity(), sel: '', y: +hoy.slice(0, 4), m: +hoy.slice(5, 7) - 1 };
    var monthBox = $('[data-month]', ag), daysBox = $('[data-month-days]', ag), titleBox = $('[data-month-title]', ag);
    var listBox = $('[data-agenda-list]', ag), listTitle = $('[data-agenda-list-title]', ag), emptyBox = $('[data-agenda-empty]', ag), resetBtn = $('[data-agenda-reset]', ag);
    var citySel = $('[data-agenda-ciudad]', ag);
    var MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var key = function (y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); };
    var dotClass = function (g) { return g === 'liturgico' || g === 'salidas' || g === 'cultos' ? g : 'otros'; };
    // los eventos litúrgicos valen para todas las capitales
    var match = function (e) { return (!st.g || e.g === st.g) && (!st.c || !e.c || e.c === st.c); };
    // Un mismo culto en días seguidos (un quinario, un triduo) es una sola fila «1–5 ene»: igual que agrupaDias en build.mjs
    var agrupa = function (L) {
      var out = [];
      L.forEach(function (e) {
        var g = out.filter(function (x) { return x.e.n === e.n && x.e.c === e.c && x.e.t === e.t && (x.e.hr || '') === (e.hr || '') && Date.parse(e.f) - Date.parse(x.fin) === 864e5; })[0];
        if (g) { g.fin = e.f; g.ids.push(EVS.indexOf(e)); } else out.push({ e: e, fin: e.f, ids: [EVS.indexOf(e)] });
      });
      return out;
    };
    var item = function (g) {
      var e = g.e, d = new Date(e.f + 'T12:00:00Z'), d2 = new Date(g.fin + 'T12:00:00Z'), varios = g.fin !== e.f, m1 = MESES_L[d.getUTCMonth()].slice(0, 3), m2 = MESES_L[d2.getUTCMonth()].slice(0, 3);
      var city = e.c ? '<span class="oc-city" style="--c:' + (COLS[e.c] || 'var(--primary)') + '">' + esc(CITY_NAMES[e.c] || e.c) + '</span>' : '<span>Todas las capitales</span>';
      var title = e.u ? '<a href="' + esc(e.u) + '" target="_blank" rel="nofollow noopener noreferrer">' + esc(e.n) + '<span class="oc-sr"> (abre ' + esc(e.m) + ')</span></a>' : esc(e.n);
      var hora = e.hr ? '<span class="oc-ev-hora">' + esc(e.hr) + ' h</span>' : '';
      var herm = e.hn ? '<p class="oc-ev-note">Hermandad: <a href="' + esc(e.hu) + '">' + esc(e.hn) + '</a></p>' : '';
      return '<li class="oc-ev"' + (e.c && COLS[e.c] ? ' style="--c:' + COLS[e.c] + '"' : '') + '><time class="oc-ev-date' + (varios ? ' is-rango' : '') + '" datetime="' + e.f + '"><span>' + d.getUTCDate() + (varios ? '–' + d2.getUTCDate() : '') + '</span>' + m1 + (m1 !== m2 ? '–' + m2 : '') + '</time><div class="oc-ev-body"><p class="oc-ev-meta"><span class="oc-ev-tipo is-' + e.g + '">' + esc(TIPOS_AG[e.t] || e.t) + '</span>' + city + (e.v ? '<span class="oc-ev-ok">Confirmado</span>' : '') + hora + '</p><p class="oc-ev-title">' + title + '</p>' + herm + (e.o ? '<p class="oc-ev-note">' + esc(e.o) + '</p>' : '') + '<p class="oc-ev-note"><button class="oc-textbtn" type="button" data-ics="' + g.ids.join(',') + '">Añadir al calendario</button></p></div></li>';
    };
    var renderList = function () {
      var r, mesHoy = st.y === +hoy.slice(0, 4) && st.m === +hoy.slice(5, 7) - 1;
      if (st.sel) {
        r = EVS.filter(function (e) { return e.f === st.sel && match(e); });
        var d = new Date(st.sel + 'T12:00:00Z');
        listTitle.textContent = 'Eventos del ' + d.getUTCDate() + ' de ' + MESES_L[d.getUTCMonth()];
      } else {
        var mes = st.y + '-' + pad(st.m + 1);
        r = mesHoy ? EVS.filter(function (e) { return e.f >= hoy && match(e); }) : EVS.filter(function (e) { return e.f.slice(0, 7) === mes && match(e); });
        listTitle.textContent = mesHoy ? 'Próximos eventos' : MESES_L[st.m].charAt(0).toUpperCase() + MESES_L[st.m].slice(1) + ' de ' + st.y;
      }
      r = agrupa(r); if (!st.sel && mesHoy) r = r.slice(0, 14);
      listBox.innerHTML = r.map(item).join('');
      // sin actos propios de la capital elegida (solo fechas litúrgicas), se dice; si no, parece que falta algo
      var propios = !st.c || EVS.some(function (e) { return e.c === st.c && e.f >= hoy; });
      emptyBox.innerHTML = propios ? 'No hay eventos con esos filtros en estas fechas.' : 'Aún no tenemos actos anunciados en ' + esc(CITY_NAMES[st.c]) + '. ¿Sabes de alguno? <a href="' + BASE + 'colabora/?capital=' + st.c + '">Cuéntanoslo</a>.';
      emptyBox.hidden = propios && r.length > 0;
      resetBtn.hidden = !st.sel && mesHoy;
    };
    var renderMonth = function () {
      titleBox.textContent = MESES_L[st.m].charAt(0).toUpperCase() + MESES_L[st.m].slice(1) + ' ' + st.y;
      var first = new Date(Date.UTC(st.y, st.m, 1));
      var lead = (first.getUTCDay() + 6) % 7; // lunes primero
      var days = new Date(Date.UTC(st.y, st.m + 1, 0)).getUTCDate();
      var byDay = {};
      EVS.forEach(function (e) { if (match(e)) (byDay[e.f] = byDay[e.f] || []).push(e); });
      var html = '';
      for (var i = 0; i < lead; i++) html += '<span class="oc-mday is-blank" aria-hidden="true"></span>';
      for (var d = 1; d <= days; d++) {
        var k = key(st.y, st.m, d), evs = byDay[k] || [];
        var groups = []; evs.forEach(function (e) { var c = dotClass(e.g); if (groups.indexOf(c) === -1) groups.push(c); });
        var label = d + ' de ' + MESES_L[st.m] + (evs.length ? ', ' + evs.length + (evs.length === 1 ? ' evento' : ' eventos') : ', sin eventos');
        html += '<button type="button" class="oc-mday' + (k === hoy ? ' is-today' : '') + (k === st.sel ? ' is-selected' : '') + (evs.length ? ' has-ev' : '') + '" data-day="' + k + '" aria-label="' + label + '" aria-pressed="' + (k === st.sel) + '"' + (evs.length ? '' : ' disabled') + '><span>' + d + '</span><i class="oc-dots">' + groups.slice(0, 3).map(function (g) { return '<b class="oc-dot is-' + g + '"></b>'; }).join('') + '</i></button>';
      }
      daysBox.innerHTML = html;
    };
    listBox.classList.add('is-vivo'); // los botones «Añadir al calendario» solo se ven cuando funcionan (vida.css)
    listBox.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ics]'); if (!b) return;
      var L = b.dataset.ics.split(',').map(function (i) { return EVS[+i]; }).filter(Boolean); if (L.length) window.ocIcs(L, 'ocho-capitales-' + L[0].f);
    });
    // Al cambiar de mes los días entran desde su lado; al filtrar, la lista se asienta. Con «reducir movimiento», nada.
    var CURVA = 'cubic-bezier(.23, 1, .32, 1)';
    var render = function (lado) {
      renderMonth(); renderList();
      if (reduced || lado === 0 || !daysBox.animate) return;
      if (lado) daysBox.animate([{ opacity: .3, transform: 'translateX(' + lado * 14 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: CURVA });
      listBox.animate([{ opacity: .4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: CURVA });
    };
    daysBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-day]'); if (!b || b.disabled) return;
      st.sel = st.sel === b.dataset.day ? '' : b.dataset.day; render();
      if (st.sel && window.matchMedia('(max-width: 959px)').matches) listTitle.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    });
    $('[data-month-prev]', ag).addEventListener('click', function () { st.m--; if (st.m < 0) { st.m = 11; st.y--; } st.sel = ''; render(-1); });
    $('[data-month-next]', ag).addEventListener('click', function () { st.m++; if (st.m > 11) { st.m = 0; st.y++; } st.sel = ''; render(1); });
    resetBtn.addEventListener('click', function () { st.sel = ''; st.y = +hoy.slice(0, 4); st.m = +hoy.slice(5, 7) - 1; render(); });
    $$('[data-agenda-tipo] button', ag).forEach(function (b) {
      b.addEventListener('click', function () {
        st.g = b.dataset.v;
        $$('[data-agenda-tipo] button', ag).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        render();
      });
    });
    function paintCity() { $$('button', citySel).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === st.c ? 'true' : 'false'); }); }
    paintCity();
    $$('button', citySel).forEach(function (b) { b.addEventListener('click', function () { st.c = b.dataset.v; paintCity(); render(); }); });
    cityListeners.push(function (c) { st.c = c; paintCity(); render(); });
    monthBox.hidden = false;
    render(0);
  }

  // ---------- capital: jornada visible resaltada en la barra de días ----------
  var daynav = $('.oc-daynav');
  if (daynav && 'IntersectionObserver' in window) {
    var links = $$('a', daynav), byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    // Píldora que se desliza de una jornada a otra (como un control segmentado); sin animación con «reducir movimiento».
    var dnUl = $('ul', daynav), ind = document.createElement('span');
    ind.className = 'oc-daynav-ind'; ind.setAttribute('aria-hidden', 'true'); dnUl.appendChild(ind);
    var moveInd = function (a) {
      if (!a) { ind.style.opacity = '0'; return; }
      ind.style.width = a.offsetWidth + 'px';
      // en PC la barra puede tener dos líneas: la píldora también baja
      var fila = a.parentNode.offsetTop - dnUl.firstElementChild.offsetTop;
      ind.style.transform = 'translate(' + a.offsetLeft + 'px,' + fila + 'px)';
      ind.style.opacity = '1';
    };
    window.addEventListener('resize', function () { moveInd($('.is-current', daynav)); });
    var marcar = function (a) { links.forEach(function (x) { x.classList.toggle('is-current', x === a); }); moveInd(a); if (a) hscroll(a, true); };
    // En el móvil, las jornadas son un carrusel: se desliza de una a otra con el dedo (scroll-snap nativo, sin librerías).
    // La altura sigue a la jornada visible para que no quede hueco debajo de las cortas.
    var carr = $('.oc-split-main'), dias = $$('.oc-day');
    if (carr && dias.length > 1 && matchMedia('(max-width: 759px)').matches) {
      carr.classList.add('is-carrusel');
      var actual = -1;
      var ajustar = function (i) {
        i = Math.max(0, Math.min(dias.length - 1, i));
        carr.style.height = dias[i].offsetHeight + 'px';
        if (i === actual) return; var primera = actual < 0; actual = i;
        dias.forEach(function (d, j) { d.setAttribute('aria-hidden', j === i ? 'false' : 'true'); d.inert = j !== i; });
        marcar(byId[dias[i].id]);
        if (!primera && history.replaceState) history.replaceState(null, '', '#' + dias[i].id);
      };
      var idx0 = Math.max(0, dias.findIndex(function (d) { return '#' + d.id === location.hash; }));
      carr.scrollLeft = idx0 * carr.clientWidth; ajustar(idx0);
      var fin;
      carr.addEventListener('scroll', function () { clearTimeout(fin); fin = setTimeout(function () { ajustar(Math.round(carr.scrollLeft / carr.clientWidth)); }, 60); }, { passive: true });
      if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { if (actual >= 0) carr.style.height = dias[actual].offsetHeight + 'px'; }); dias.forEach(function (d) { ro.observe(d); }); }
      window.addEventListener('resize', function () { carr.scrollLeft = actual * carr.clientWidth; ajustar(actual); });
      links.forEach(function (a) {
        a.addEventListener('click', function (e) {
          var i = dias.findIndex(function (d) { return '#' + d.id === a.getAttribute('href'); }); if (i < 0) return;
          e.preventDefault();
          carr.scrollTo({ left: i * carr.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
          var top = carr.getBoundingClientRect().top - daynav.offsetHeight - 70;
          if (top < 0) window.scrollBy({ top: top, behavior: reduced ? 'auto' : 'smooth' });
        });
      });
    }
    if (!carr || !carr.classList.contains('is-carrusel')) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-current'); });
        var a = byId[en.target.id]; if (a) { a.classList.add('is-current'); moveInd(a); hscroll(a, true); }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    $$('.oc-day').forEach(function (s) { io.observe(s); });
    }
  }

  // ---------- Noticias en el móvil (diseño «Periódico», 13-nov): «Filtros» despliega el buscador, «Oficiales» y los temas
  // (vida.css los pliega por debajo de 761 px) y lleva el número de filtros puestos además de la capital.
  $$('[data-nx-filtrar]').forEach(function (b) {
    var f = b.closest('[data-news-filters]'), n = $('[data-nx-filtrar-n]', b); if (!f || !n) return;
    var cuenta = function () {
      var q = $('[data-f="q"]', f), t = $('[data-f="tema"] [aria-pressed="true"]', f), o = $('[data-f="oficiales"]', f);
      var k = (q && q.value.trim() ? 1 : 0) + (t && t.getAttribute('data-v') ? 1 : 0) + (o && o.getAttribute('aria-pressed') === 'true' ? 1 : 0);
      n.textContent = k; n.hidden = !k;
    };
    b.addEventListener('click', function () { var ab = !f.classList.contains('is-abierto'); f.classList.toggle('is-abierto', ab); b.setAttribute('aria-expanded', ab ? 'true' : 'false'); });
    f.addEventListener('input', function () { setTimeout(cuenta, 0); });
    f.addEventListener('click', function () { setTimeout(cuenta, 0); });
    addEventListener('popstate', function () { setTimeout(cuenta, 50); });
    cuenta(); setTimeout(cuenta, 400);
  });

  // ---------- filtros de Noticias en carrusel: si no caben, se desvanecen por el lado que sigue y, con ratón, una flecha lo
  // avanza (antes, a 1440 las capitales se cortaban en seco y no había forma de verlas con la rueda; auditoría de diseño del
  // 10-nov). Pasarlos a varias líneas hacía la barra fija de un tercio de la pantalla; por eso siguen en una fila.
  $$('.nx-filtros .nx-chips').forEach(function (u) {
    var fila = u.parentNode, sig = null, ant = null, pend = false;
    if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var flecha = function (dir) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'nx-flecha is-' + dir; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.hidden = true;
        b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="' + (dir === 'sig' ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6') + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        b.addEventListener('click', function () { u.scrollBy({ left: (dir === 'sig' ? 1 : -1) * u.clientWidth * 0.7, behavior: reduced ? 'auto' : 'smooth' }); });
        fila.appendChild(b); return b;
      };
      fila.classList.add('nx-con-flechas'); sig = flecha('sig'); ant = flecha('ant');
    }
    var mira = function () {
      pend = false;
      var max = u.scrollWidth - u.clientWidth, x = u.scrollLeft, hayD = max > 2 && x < max - 2, hayI = max > 2 && x > 2;
      u.classList.toggle('is-mas-d', hayD); u.classList.toggle('is-mas-i', hayI);
      if (!sig) return;
      // las flechas van sobre los bordes del carrusel (su sitio cambia con el ancho y con erCuñao acoplado)
      sig.hidden = !hayD; ant.hidden = !hayI;
      sig.style.top = ant.style.top = (u.offsetTop + (u.offsetHeight - 44) / 2) + 'px';
      sig.style.left = (u.offsetLeft + u.offsetWidth - 44) + 'px'; ant.style.left = u.offsetLeft + 'px';
    };
    var pide = function () { if (!pend) { pend = true; requestAnimationFrame(mira); } };
    // con el teclado, el chip que recibe el foco se ve entero, fuera del borde desvanecido y de la flecha (auditoría del 10-nov)
    u.addEventListener('focusin', function (ev) {
      if (u.scrollWidth <= u.clientWidth + 2) return;
      try { if (!ev.target.matches(':focus-visible')) return; } catch (e) { } // solo con teclado: al tocarlo en Android no se mueve
      var r = ev.target.getBoundingClientRect(), c = u.getBoundingClientRect(), m = 60, d = 0;
      if (r.right > c.right - m) d = r.right - (c.right - m); else if (r.left < c.left + m) d = r.left - (c.left + m);
      if (d) u.scrollBy({ left: d, behavior: reduced ? 'auto' : 'smooth' });
    });
    u.addEventListener('scroll', pide, { passive: true }); addEventListener('resize', pide);
    if (window.ResizeObserver) new ResizeObserver(pide).observe(u);
    mira();
  });

  // ---------- página de noticias (dibuja assets/noticias.js, el mismo que en la página compilada) ----------
  var nf = $('[data-news-filters]');
  if (nf && window.OCNoticias) {
    window.OCNoticias.dias(document);
    var list = $('[data-news-list]'), more = $('[data-news-more]'), emptyN = $('[data-news-empty]'), countN = $('[data-news-count]'), quedanN = $('[data-news-quedan]'), headN = $('[data-nx-head]');
    var qIn = $('[data-f="q"]', nf), ofiB = $('[data-f="oficiales"]', nf), all = null, shown = 24, oficiales = false, tema = '';
    var NOMBRE_TEMA = {}; (window.OCNoticias.TEMAS || []).forEach(function (t) { NOMBRE_TEMA[t[0]] = t[1]; });
    var CAPS = $$('[data-f="ciudad"] button', nf).map(function (b) { return b.dataset.v; }).filter(Boolean);
    var city = new URLSearchParams(location.search).get('ciudad') || getCity();
    var desdeUrl = !!new URLSearchParams(location.search).get('ciudad');
    if (city && !CITY_NAMES[city]) city = '';
    var COLORS = window.OC_COLORS || {};
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paintChips = function () {
      $$('[data-f="ciudad"] button', nf).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === city ? 'true' : 'false'); });
      ofiB.setAttribute('aria-pressed', oficiales ? 'true' : 'false');
      $$('[data-f="tema"] button', nf).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === tema ? 'true' : 'false'); });
      // el terciopelo de la cabecera toma el color de la capital elegida
      if (headN) { if (city && COLORS[city]) headN.style.setProperty('--nx-c', COLORS[city]); else headN.style.removeProperty('--nx-c'); }
    };
    var render = function () {
      // los filtros responden desde el primer toque; si las noticias aún no han llegado, se marca la elección y se avisa
      if (!all) { paintChips(); if (countN) countN.textContent = fallidas ? 'No se han podido cargar todas las noticias. Revisa la conexión y recarga la página.' : 'Cargando las noticias…'; return; }
      var v = window.OCNoticias.vista(all, { city: city, q: qIn.value, oficiales: oficiales, tema: tema, shown: shown, names: CITY_NAMES, colors: COLORS, capitales: CAPS });
      list.innerHTML = v.html;
      paintAgo(list);
      emptyN.hidden = v.total > 0; more.hidden = v.quedan <= 0;
      if (quedanN) quedanN.textContent = v.quedan ? '(quedan ' + v.quedan + ')' : '';
      countN.textContent = v.total + (v.total === 1 ? ' noticia' : ' noticias') + (city ? ' de ' + CITY_NAMES[city] : '') + (tema ? ' · ' + NOMBRE_TEMA[tema] : '') + (oficiales ? ' de fuentes oficiales' : '');
      paintChips();
      var p = new URLSearchParams(); if (city) p.set('ciudad', city); if (qIn.value) p.set('q', qIn.value); if (oficiales) p.set('oficiales', '1'); if (tema) p.set('tema', tema);
      history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
    };
    // cambiar de capital o de fuente es un cambio de vista: transición entre los dos estados (si el navegador la tiene)
    var cambiar = function (fn) { if (document.startViewTransition && !reduce) document.startViewTransition(function () { fn(); render(); }); else { fn(); render(); } };
    var irA = function (c) { cambiar(function () { city = c; shown = 24; setCity(city); }); var y = nf.getBoundingClientRect().top + scrollY - 70; if (y < scrollY) scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); };
    paintChips();
    var u0 = new URLSearchParams(location.search), q0 = u0.get('q'); if (q0) qIn.value = q0; oficiales = u0.get('oficiales') === '1'; tema = NOMBRE_TEMA[u0.get('tema')] ? u0.get('tema') : '';
    // las noticias frescas vienen de OC_NOTICIAS (R2, se actualiza cada hora sin volver a publicar la web); si falla, las de la compilación
    var pintado = $$('time[datetime]', list).reduce(function (m, t) { return Math.max(m, +new Date(t.getAttribute('datetime')) || 0); }, 0);
    var leer = function (url) { return traer(url); };
    var fallidas = false, tocado = false;
    // elegir capital aquí es elegirla en toda la web (el chip de la cabecera la muestra)
    $$('[data-f="ciudad"] button', nf).forEach(function (b) { b.addEventListener('click', function () { tocado = true; irA(b.dataset.v); }); });
    ofiB.addEventListener('click', function () { tocado = true; cambiar(function () { oficiales = !oficiales; shown = 24; }); });
    $$('[data-f="tema"] button', nf).forEach(function (b) { b.addEventListener('click', function () { tocado = true; cambiar(function () { tema = b.dataset.v; shown = 24; }); }); });
    list.addEventListener('click', function (e) { var b = e.target.closest('[data-ver-ciudad]'); if (b) { tocado = true; irA(b.dataset.verCiudad); } });
    cityListeners.push(function (c) { if (c === city) return; city = c; shown = 24; tocado = true; render(); });
    var t; qIn.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { shown = 24; tocado = true; render(); }, 120); });
    more.addEventListener('click', function () { shown += 24; tocado = true; render(); });
    (window.OC_NOTICIAS ? leer(window.OC_NOTICIAS).catch(function () { return leer(BASE + 'news.json'); }) : leer(BASE + 'news.json')).then(function (j) {
      all = j.items;
      var nuevas = all.some(function (n) { return n.ts > pintado; });
      if (city || q0 || oficiales || tema || nuevas || tocado) render(); else { paintChips(); paintAgo(list); }
      if (desdeUrl && city !== getCity()) setCity(city);
    }).catch(function () {
      fallidas = true; more.hidden = true;
      if (countN) countN.textContent = tocado ? 'No se han podido cargar todas las noticias. Revisa la conexión y recarga la página.' : 'No se pudo cargar el archivo completo; se muestran las últimas noticias.';
    });
  }

  // ---------- buscador instantáneo ----------
  var idx = null, idxPromise = null;
  function loadIdx() {
    if (!idxPromise) idxPromise = traer(BASE + 'search-index.json').then(function (j) { idx = j.map(function (e) { e.nn = norm(e.n); return e; }); return idx; }).catch(function (err) { idxPromise = null; throw err; });
    return idxPromise;
  }
  // Las marchas van aparte (search-marchas.json, más de 7.000): se piden al escribir 3 letras y se suman al índice.
  // Fila: [título, compositor, hermandad, formación, slug, capital, claves]
  var mPromise = null;
  function loadMarchas(q) {
    if (norm(q || '').trim().length < 3) return null;
    if (!mPromise) mPromise = Promise.all([loadIdx(), traer(BASE + 'search-marchas.json')]).then(function (res) {
      res[1].forEach(function (f) { idx.push({ t: 'm', n: f[0], nn: norm(f[0]), s: 'Marcha' + (f[1] ? ' de ' + f[1] : '') + (f[2] ? ', ' + f[2] : f[3] ? ' · ' + f[3] : ''), u: 'marcha/' + f[4] + '/', c: f[5], k: f[6] }); });
    }).catch(function (err) { mPromise = null; throw err; });
    return mPromise;
  }
  // Pinta con lo que haya y, si faltan las marchas, vuelve a pintar cuando lleguen
  function conMarchas(q, pintar) { var p = loadMarchas(q); if (p) p.then(pintar, function () { }); }
  var TYPES = { c: 'Capitales', h: 'Hermandades', b: 'Bandas', i: 'Imagineros', m: 'Marchas', n: 'Noticias' };
  var ORDER = ['c', 'h', 'b', 'i', 'm', 'n'];
  var VACIAS = { el: 1, la: 1, los: 1, las: 1, de: 1, del: 1, y: 1 };
  var sinArticulo = function (s) { return s.replace(/^(el|la|los|las) /, ''); };
  function words(q) { var ws = norm(q).trim().split(/\s+/).filter(function (w) { return w.length > 1; }); var sin = ws.filter(function (w) { return !VACIAS[w]; }); return sin.length ? sin : ws; }
  // ciudad de la página actual (capital, hermandad…) para desempatar
  var ciudadPagina = (location.pathname.match(/\/(?:semana-santa|en-la-calle)\/([a-z]+)\//) || [])[1] || '';
  function search(q) {
    var ws = words(q), full = sinArticulo(norm(q).trim()), miCiudad = getCity() || ciudadPagina;
    if (!ws.length) return [];
    var res = [];
    idx.forEach(function (e) {
      var score = 0;
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i], at = e.nn.indexOf(w);
        // plural tolerado: «amarguras» encuentra «Amargura»
        if (at === -1 && w.length > 4 && /s$/.test(w)) { w = w.replace(/e?s$/, ''); at = e.nn.indexOf(w); if (at === -1) { w = ws[i].slice(0, -1); at = e.nn.indexOf(w); } }
        if (at !== -1) score += (at === 0 || e.nn.charAt(at - 1) === ' ') ? 6 : 3;
        else if (e.a && norm(e.a).indexOf(w) !== -1) score += 4; // un titular pesa más que el texto suelto (Macarena, al buscar «esperanza»)
        else if (e.k.indexOf(w) !== -1) score += 1;
        else return;
      }
      var nombre = sinArticulo(e.nn);
      if (nombre === full) score += 20; else if (nombre.indexOf(full) === 0) score += 8;
      if (e.t === 'c') score += 3;
      if (miCiudad && e.c === miCiudad) score += 2;
      e._s = score; res.push([score, e]);
    });
    return res.sort(function (a, b) { return b[0] - a[0] || (b[1].d || 0) - (a[1].d || 0); }).map(function (x) { return x[1]; });
  }
  function hl(text, q) {
    var n = norm(text), marks = [];
    words(q).forEach(function (w) { var i = n.indexOf(w); if (i !== -1) marks.push([i, i + w.length]); });
    if (!marks.length) return esc(text);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', last = 0;
    marks.forEach(function (m) { if (m[0] < last) return; out += esc(text.slice(last, m[0])) + '<mark>' + esc(text.slice(m[0], m[1])) + '</mark>'; last = m[1]; });
    return out + esc(text.slice(last));
  }
  // Miniatura de cada resultado: foto del titular o monograma en el color de su capital.
  var ICONO_T = { b: '♪', i: '✦', m: '♫', n: '¶' };
  // Si lo buscado está en un titular y no en el nombre, se enseña cuál es: si no, no se entiende por qué sale la hermandad
  function titularHallado(e, q) {
    if (!e.a) return '';
    var ws = words(q).filter(function (w) { return e.nn.indexOf(w) === -1; });
    var t = ws.length ? e.a.split(' · ').filter(function (x) { var n = norm(x); return ws.some(function (w) { return n.indexOf(w) !== -1; }); })[0] : '';
    return t ? ' · ' + hl(t, q) : '';
  }
  function miniatura(e) {
    var col = (window.OC_COLORS && e.c && window.OC_COLORS[e.c]) || '#2b1140'; // no --primary: en oscuro es lila claro y el icono no se ve
    if (e.i) return '<span class="oc-sr-thumb' + (e.i.indexOf('/img/d-') > -1 || e.w ? ' is-dip' : '') + '" aria-hidden="true" style="--c:' + col + '"><img src="' + esc(e.i) + '" alt=""' + (e.f ? ' style="object-position:' + esc(e.f) + '"' : '') + ' loading="lazy" decoding="async"></span>';
    var ini = e.t === 'h' ? esc(String(e.n).replace(/^(La|El|Los|Las)\s+/i, '').charAt(0)) : e.t === 'c' ? esc(String(e.n).replace(/^Semana Santa de /, '').charAt(0)) : (ICONO_T[e.t] || '·');
    return '<span class="oc-sr-thumb is-mono" aria-hidden="true" style="--c:' + col + '">' + ini + '</span>';
  }
  // Recientes: lo último que abriste desde el buscador (solo en este navegador).
  function recientes() { return store.json('oc-recientes', []); }
  function guardarReciente(a) {
    var r = recientes().filter(function (x) { return x.u !== a.getAttribute('href'); });
    r.unshift({ u: a.getAttribute('href'), n: a.getAttribute('data-sr-n') || a.textContent, h: a.innerHTML });
    store.set('oc-recientes', JSON.stringify(r.slice(0, 6)));
  }
  function inicioBuscador(box) {
    var r = recientes(), c = getCity(), html = '';
    if (r.length) html += '<p class="oc-sr-group">Recientes <button type="button" class="oc-textbtn" data-sr-borrar>Borrar</button></p>' + r.map(function (x) { return '<a class="oc-sr-item" href="' + esc(x.u) + '" data-sr-n="' + esc(x.n) + '">' + x.h.replace(/<mark>|<\/mark>/g, '') + '</a>'; }).join('');
    html += '<p class="oc-sr-group">Sugerencias</p><div class="oc-sr-sug">' +
      (c ? '<a href="' + BASE + 'semana-santa/' + c + '/">Semana Santa de ' + esc(CITY_NAMES[c]) + '</a><a href="' + BASE + 'en-la-calle/' + c + '/">En la calle: ' + esc(CITY_NAMES[c]) + '</a>' : '') +
      '<a href="' + BASE + 'calendario/">Calendario</a><a href="' + BASE + 'hermandades/">Todas las hermandades</a><a href="' + BASE + 'marchas/">Marchas</a></div>';
    box.innerHTML = html;
    var b = $('[data-sr-borrar]', box); if (b) b.addEventListener('click', function () { store.set('oc-recientes', ''); inicioBuscador(box); });
  }
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.oc-sr-item'); if (a && a.closest('[data-search-results], [data-search-page-results]')) guardarReciente(a); });
  function renderResults(box, q, limit) {
    if (norm(q).trim().length < 2) { if (box === results) inicioBuscador(box); else box.innerHTML = '<p class="oc-hint">Escribe al menos dos letras. Da igual con o sin tildes.</p>'; return; }
    var r = search(q);
    if (!r.length) { box.innerHTML = '<p class="oc-hint">Sin resultados para «' + esc(q) + '». Prueba con el nombre popular de la hermandad, el de una imagen o el de su barrio.</p>'; return; }
    var g = {};
    r.forEach(function (e) { (g[e.t] = g[e.t] || []).push(e); });
    // los grupos se ordenan por su mejor resultado (buscar «lastrucci» pone primero Imagineros); Intro abre el primero
    var present = ORDER.filter(function (t) { return g[t]; }).sort(function (a, b) { return (g[b][0]._s || 0) - (g[a][0]._s || 0) || ORDER.indexOf(a) - ORDER.indexOf(b); });
    box.innerHTML = present.map(function (t) {
      return '<p class="oc-sr-group">' + TYPES[t] + ' <span class="oc-muted">(' + g[t].length + ')</span></p>' + g[t].slice(0, limit).map(function (e) {
        var ext = /^https?:/.test(e.u);
        return '<a class="oc-sr-item" href="' + esc(ext ? e.u : BASE + e.u) + '"' + (ext ? ' target="_blank" rel="nofollow noopener noreferrer"' : '') + ' data-sr-n="' + esc(e.n) + '">' + miniatura(e) + '<span class="oc-sr-txt"><strong>' + hl(e.n, q) + '</strong><small>' + esc(e.s) + titularHallado(e, q) + (ext ? ' (abre el medio)' : '') + '</small></span></a>';
      }).join('');
    }).join('');
  }
  var failMsg = '<p class="oc-hint">No se pudo cargar el buscador. Comprueba la conexión y vuelve a intentarlo.</p>';
  var ov = $('[data-search-overlay]'), input = $('[data-search-input]'), results = $('[data-search-results]');
  function openSearch(e, fromKey) { if (!ov) return; if (e && e.preventDefault) e.preventDefault(); input.value = ''; inicioBuscador(results); openLayer(ov, input, fromKey); loadIdx().catch(function () { }); }
  function closeSearch() { closeLayer(ov); }
  $$('[data-open-search]').forEach(function (b) { b.addEventListener('click', openSearch); });
  $$('[data-close-search]').forEach(function (b) { b.addEventListener('click', closeSearch); });
  if (ov) {
    ov.addEventListener('click', function (e) { if (e.target === ov) closeSearch(); });
    var st;
    var pintaBuscador = function () { renderResults(results, input.value, 8); };
    input.addEventListener('input', function () { clearTimeout(st); st = setTimeout(function () { loadIdx().then(function () { pintaBuscador(); conMarchas(input.value, pintaBuscador); }, function () { results.innerHTML = failMsg; }); }, 60); });
    ov.addEventListener('keydown', function (e) {
      var items = $$('.oc-sr-item', results), i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { closeSearch(); return; }
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); (items[i + 1] || items[0]).focus(); }
      else if (e.key === 'ArrowUp' && document.activeElement !== input) { e.preventDefault(); (i > 0 ? items[i - 1] : input).focus(); }
      else if (e.key === 'Enter' && document.activeElement === input) { e.preventDefault(); if (items.length) items[0].click(); else if (input.value) location.href = BASE + 'buscar/?q=' + encodeURIComponent(input.value); }
      trapFocus(ov, e);
    });
  }
  document.addEventListener('keydown', function (e) {
    var tag = document.activeElement && document.activeElement.tagName;
    if (e.key === '/' && !/input|textarea|select/i.test(tag) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openSearch(null, true); }
  });
  var sp = $('[data-search-page]');
  if (sp) {
    var spIn = $('input', sp), spOut = $('[data-search-page-results]');
    var q0s = new URLSearchParams(location.search).get('q') || '';
    spIn.value = q0s;
    var pintaPagina = function () { renderResults(spOut, spIn.value, 30); };
    var run = function () { loadIdx().then(function () { pintaPagina(); conMarchas(spIn.value, pintaPagina); history.replaceState(null, '', location.pathname + (spIn.value ? '?q=' + encodeURIComponent(spIn.value) : '')); }, function () { spOut.innerHTML = failMsg; }); };
    sp.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    var spt; spIn.addEventListener('input', function () { clearTimeout(spt); spt = setTimeout(run, 80); });
    if (q0s) run(); else spIn.focus({ preventScroll: true });
  }
  // modo sin cobertura: copia de las páginas visitadas (service worker)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE }).catch(function () { }); });
    // La primera página se abre antes de que el service worker mande en la pestaña: se le pide que la guarde, con sus estilos, para que
    // también esté sin cobertura (si no, quien llega de un buscador a una ficha la pierde al quedarse sin red)
    if (!navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(function (r) {
      var l = $$('link[rel="stylesheet"], script[src]').map(function (x) { return x.href || x.src; }).concat($$('main img').slice(0, 4).map(function (x) { return x.currentSrc; }));
      if (r.active) r.active.postMessage({ pagina: location.href.split('#')[0], recursos: l.filter(function (x) { return x && x.indexOf(location.origin) === 0; }) });
    }).catch(function () { });
    // Precarga en Safari y demás navegadores sin speculationrules: al apoyar el dedo (o pasar el ratón) por un enlace de la web,
    // el service worker pide ya la página y la sirve al soltar (sw.js, precarga). En Chrome lo hacen las reglas de la cabecera.
    // Solo con intención: el dedo apoyado 50 ms sin moverse (si arrastra es scroll) o el ratón 65 ms encima; nunca con «ahorro de datos».
    var sinReglas = !(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'));
    var ahorro = navigator.connection && navigator.connection.saveData;
    if (sinReglas && !ahorro) {
      var pedidas = {}, espera = 0;
      var enlace = function (e) {
        var a = e.target && e.target.closest && e.target.closest('a[href]');
        if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin || a.pathname.indexOf(BASE) !== 0) return null;
        if (/^(assets|data)\//.test(a.pathname.slice(BASE.length)) || /\.[a-z0-9]{2,5}$/i.test(a.pathname)) return null;
        var u = a.href.split('#')[0]; return u === location.href.split('#')[0] || pedidas[u] ? null : u;
      };
      var pedir = function (u) {
        if (!navigator.serviceWorker.controller || pedidas[u]) return;
        pedidas[u] = 1; setTimeout(function () { delete pedidas[u]; }, 15000);
        fetch(u, { headers: { 'X-OC-Precarga': '1' } }).catch(function () { delete pedidas[u]; });
      };
      var cancela = function () { clearTimeout(espera); };
      var tras = function (ms) { return function (e) { var u = enlace(e); cancela(); if (u) espera = setTimeout(function () { pedir(u); }, ms); }; };
      document.addEventListener('touchstart', tras(50), { passive: true });
      document.addEventListener('touchmove', cancela, { passive: true });
      document.addEventListener('mouseover', tras(65), { passive: true });
      document.addEventListener('mouseout', cancela, { passive: true });
    }
  }
  // ---------- buscador de fuentes («Fuentes y metodología», pulido 4-nov-2026) ----------
  // Encuentra cualquier ficha con el mismo índice que el buscador de la web y lleva a su apartado de fuentes.
  // fuentes-apartados.json dice qué imagineros y bandas tienen apartado y qué marchas no (capitales y hermandades, todas).
  (function () {
    var f = $('[data-fuentes-busca]'); if (!f) return;
    var q = $('input', f), n = $('.oc-fbusca-n', f), ul = $('.oc-fbusca-res', f);
    var aps = null, listo = null, mListas = false, MAX = 20;
    var NOMBRE = { c: 'Capital', h: 'Hermandad', b: 'Banda', i: 'Imaginero', m: 'Marcha' };
    f.hidden = false;
    var abrir = false; // Enter antes de que lleguen los resultados: el texto buscado; se abre su primer resultado en cuanto llegue
    f.addEventListener('submit', function (ev) { ev.preventDefault(); var a = $('a', ul); if (a) ir(a); else abrir = q.value.trim(); });
    // al apartado; si está en esta misma página, el foco va a él para seguir con el teclado desde ahí
    function ir(a) {
      abrir = false; var h = a.getAttribute('href'), i = h.indexOf('#'), aqui = i > 0 && h.slice(0, i) === location.pathname, el = aqui && document.getElementById(decodeURIComponent(h.slice(i + 1)));
      if (!el) { location.href = a.href; return; }
      el.setAttribute('tabindex', '-1'); if (location.hash === h.slice(i)) el.scrollIntoView(); else location.hash = h.slice(i); /* con :target, como al llegar de otra página */ el.focus({ preventScroll: true });
    }
    ul.addEventListener('click', function (ev) { var a = ev.target.closest && ev.target.closest('a'); if (a && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && ev.button === 0) { ev.preventDefault(); ir(a); } });
    var slugDe = function (url) { return (String(url).match(/([^\/]+)\/$/) || [])[1] || ''; };
    function destino(e) {
      var s = slugDe(e.u);
      if (e.t === 'c') return e.c ? 'acerca/fuentes/' + e.c + '/#capital' : '';
      if (e.t === 'h') return e.c ? 'acerca/fuentes/' + e.c + '/#' + s : '';
      if (e.t === 'm') return aps.mx[s] ? '' : 'acerca/fuentes/marchas/' + (/[a-z]/.test(s.charAt(0)) ? s.charAt(0) : '0-9') + '/#' + s;
      if (e.t === 'i') return aps.i[s] ? 'acerca/fuentes/imagineros/#' + s : '';
      if (e.t === 'b') return aps.b[s] ? 'acerca/fuentes/bandas/#' + s : '';
      return '';
    }
    var conjunto = function (xs) { var o = {}; (xs || []).forEach(function (x) { o[x] = 1; }); return o; };
    function cargar() {
      if (!listo) listo = Promise.all([loadIdx(), traer(BASE + 'fuentes-apartados.json')]).then(function (r) { aps = { i: conjunto(r[1].i), b: conjunto(r[1].b), mx: conjunto(r[1].mx) }; }).catch(function (err) { listo = null; throw err; });
      return listo;
    }
    function pintar() {
      var v = q.value.trim();
      if (norm(v).replace(/[^a-z0-9]/g, '').length < 2) { ul.innerHTML = ''; n.textContent = v ? 'Escribe al menos dos letras.' : ''; return; }
      if (!aps) { n.textContent = 'Buscando…'; return; }
      var r = search(v).filter(function (e) { return NOMBRE[e.t]; }).map(function (e) { return [e, destino(e)]; }).filter(function (x) { return x[1]; });
      var esperando = !mListas && norm(v).trim().length >= 3;
      n.textContent = r.length ? (r.length > MAX ? 'Las ' + MAX + ' primeras de ' + r.length.toLocaleString('es-ES') + ' fichas. Escribe más para afinar.' : r.length === 1 ? '1 ficha' : r.length + ' fichas') + (esperando ? ' (buscando también en las marchas…)' : '') : esperando ? 'Buscando…' : 'Ninguna ficha con fuentes coincide con «' + v + '».';
      ul.innerHTML = r.slice(0, MAX).map(function (x) {
        var e = x[0], sub = e.t === 'm' ? e.s : NOMBRE[e.t] + (e.s ? ' · ' + e.s : '');
        return '<li><a href="' + esc(BASE + x[1]) + '"><strong>' + hl(e.n, v) + '</strong><span>' + esc(sub) + '</span></a></li>';
      }).join('');
      if (abrir !== false && abrir === v && r.length && !esperando) ir($('a', ul)); else if (abrir !== false && abrir !== v) abrir = false; /* solo la búsqueda en la que se pulsó Enter */
    }
    var t = null;
    q.addEventListener('focus', function () { cargar().then(pintar, function () { n.textContent = 'No se ha podido cargar el buscador. Revisa la conexión.'; }); }, { once: true });
    q.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        cargar().then(function () {
          pintar();
          var p = loadMarchas(q.value); if (p && !mListas) p.then(function () { mListas = true; pintar(); }, function () { mListas = true; pintar(); });
        }, function () { n.textContent = 'No se ha podido cargar el buscador. Revisa la conexión.'; });
      }, 120);
    });
  })();
})();
