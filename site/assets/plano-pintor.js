/* Ocho Capitales: pintor del fondo de los planos (calles, agua, parques, arterias, templos y su luz).
   Corre en un hilo aparte (Worker + OffscreenCanvas): pintar miles de calles ya no detiene los gestos. Devuelve una imagen hecha.
   Donde no se puede, site.js carga este mismo archivo en la página (OCPintor) y se pinta como siempre. */
(function () {
  'use strict';
  var enHilo = typeof document === 'undefined';
  var lienzo = function () { return enHilo ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); };
  // recuadro de un trazado (solo M, m, L, l, como los genera build.mjs), para no pintar lo que cae fuera de la vista
  function cajaDe(d) {
    var t = d.match(/[MmLl]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], c = 'M', x = 0, y = 0, b = [Infinity, Infinity, -Infinity, -Infinity];
    for (var i = 0; i < t.length; i++) {
      if (/[MmLl]/.test(t[i])) { c = t[i]; continue; }
      var a = +t[i], o = +t[++i]; if (c === 'M' || c === 'L') { x = a; y = o; } else { x += a; y += o; }
      if (c === 'M') c = 'L'; else if (c === 'm') c = 'l';
      if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
    }
    return b;
  }
  // las calles engordan al acercarse y adelgazan al alejarse (a 10 m por píxel, el grosor del CSS)
  function grosor(clase, px) { return /calles|princ/.test(clase) ? Math.max(0.6, Math.min(1.6, Math.pow(10 / px, 0.3))) : 1; }
  // --luz: «ancho r g b a pasos / …»: cada grupo son trazos cada vez más finos y casi transparentes que juntos hacen un resplandor
  // (sin desenfoque, que en el iPhone cuesta). Con --luz-dentro: 1 se recorta a la figura: la claridad del agua en la orilla.
  function capasLuz(s) {
    if (s.capas) return s.capas; s.capas = [];
    if (s.luz) s.luz.split('/').forEach(function (c) { var q = c.trim().split(/\s+/).map(Number), n = q[5] || 1; for (var i = n; i > 0; i--) s.capas.push([q[0] * Math.pow(i / n, 1.4), q[1], q[2], q[3], q[4] / n]); });
    return s.capas;
  }
  var aux = {}; // lienzos de trabajo, los mismos para todos los planos
  function deTrabajo(n, w, h) { var c = aux[n] || (aux[n] = lienzo()); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } var x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); return x; }
  // E: { trazos: [{ d, orilla, capa (0 suelo, 1 calles, 2 encima), cl, fuera }], mascara, arriba }; v: { pw, ph, ax, ay, k, px, estilos }
  function pintar(E, v, x) {
    var pw = v.pw, ph = v.ph, k = v.k, px = v.px, pl = v.pxLuz || px, m = 12 * px, x1 = v.ax + pw / k + m, y1 = v.ay + ph / k + m, x0 = v.ax - m, y0 = v.ay - m;
    var alPlano = function (c, e) { c.setTransform(k * e, 0, 0, k * e, -v.ax * k * e, -v.ay * k * e); };
    var vistos = [[], [], []];
    E.trazos.forEach(function (t) {
      if (!t.p) { t.p = new Path2D(t.d); t.b = cajaDe(t.d); if (t.orilla) t.o = new Path2D(t.orilla); t.d = t.orilla = ''; }
      if (t.b[0] > x1 || t.b[2] < x0 || t.b[1] > y1 || t.b[3] < y0 || !v.estilos[t.cl]) return;
      vistos[t.capa].push(t);
    });
    var trazar = function (c, t) {
      var s = v.estilos[t.cl];
      if (s.fill) { c.globalAlpha = s.fa; c.fillStyle = s.fill; c.fill(t.p, 'evenodd'); }
      if (s.stroke) { c.globalAlpha = s.sa; c.strokeStyle = s.stroke; c.lineWidth = s.w * px * grosor(t.cl, px); c.setLineDash(s.guion.map(function (g) { return g * px; })); c.lineCap = s.cap; c.lineJoin = s.join; c.stroke(t.p); }
    };
    // la luz es difusa: a media resolución se ve igual y cuesta la cuarta parte
    var luz = deTrabajo('luz', Math.round(pw / 2), Math.round(ph / 2)); alPlano(luz, 0.5);
    vistos[0].concat(vistos[2]).forEach(function (t) {
      var s = v.estilos[t.cl], cs = capasLuz(s); if (!cs.length) return;
      luz.save(); if (s.dentro) luz.clip(t.p, 'evenodd'); luz.lineCap = 'butt'; luz.lineJoin = s.dentro ? 'round' : 'bevel'; // sin puntas redondas: son miles de calles y no se nota
      cs.forEach(function (c) { luz.lineWidth = c[0] * pl; luz.strokeStyle = 'rgba(' + c[1] + ',' + c[2] + ',' + c[3] + ',' + c[4] + ')'; luz.stroke(t.o || t.p); });
      luz.restore();
    });
    var poner = function (c) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.drawImage(c, 0, 0, pw, ph); x.restore(); };
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, pw, ph); alPlano(x, 1);
    vistos[0].forEach(function (t) { trazar(x, t); });
    if (!E.arriba) poner(aux.luz);
    // calles del centro con su desvanecido (degradado y círculos de cada eje, multiplicados) y luego las de fuera
    var M = E.mascara, centro = M ? vistos[1].filter(function (t) { return !t.fuera; }) : [];
    if (centro.length) {
      var c1 = deTrabajo('calles', pw, ph), L = M.L; alPlano(c1, 1); centro.forEach(function (t) { trazar(c1, t); });
      [[L[0], 0, L[2], 0, M.fx], [0, L[1], 0, L[3], M.fy]].forEach(function (g) {
        var c = deTrabajo('mascara', pw, ph); alPlano(c, 1); c.save(); c.beginPath(); c.rect(L[0], L[1], L[2] - L[0], L[3] - L[1]); c.clip();
        var lg = c.createLinearGradient(g[0], g[1], g[2], g[3]); [[0, 0], [g[4], 1], [1 - g[4], 1], [1, 0]].forEach(function (s) { lg.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'); });
        c.fillStyle = lg; c.fillRect(L[0], L[1], L[2] - L[0], L[3] - L[1]);
        M.circulos.forEach(function (q) {
          if (q[0] + 700 < x0 || q[0] - 700 > x1 || q[1] + 700 < y0 || q[1] - 700 > y1) return;
          var r = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], 700); [[0, 1], [0.55, 1], [1, 0]].forEach(function (s) { r.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'); }); c.fillStyle = r; c.beginPath(); c.arc(q[0], q[1], 700, 0, 2 * Math.PI); c.fill();
        });
        c.restore(); c1.save(); c1.setTransform(1, 0, 0, 1, 0, 0); c1.globalAlpha = 1; c1.globalCompositeOperation = 'destination-in'; c1.drawImage(aux.mascara, 0, 0); c1.restore();
      });
      poner(aux.calles);
    }
    vistos[1].forEach(function (t) { if (!M || t.fuera) trazar(x, t); });
    vistos[2].forEach(function (t) { trazar(x, t); });
    if (E.arriba) poner(aux.luz);
    x.globalAlpha = 1;
    // los bordes se desvanecen: a mitad de un gesto largo, lo detallado se funde con la vista de lejos en vez de cortarse
    if (v.borde) {
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
      [[0, 0, 1, 0], [pw, 0, -1, 0], [0, 0, 0, 1], [0, ph, 0, -1]].forEach(function (g) {
        var bw = pw * v.borde, bh = ph * v.borde, d = x.createLinearGradient(g[0], g[1], g[0] + g[2] * bw, g[1] + g[3] * bh); d.addColorStop(0, '#000'); d.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = d; if (g[2]) x.fillRect(g[2] > 0 ? 0 : pw - bw, 0, bw, ph); else x.fillRect(0, g[3] > 0 ? 0 : ph - bh, pw, bh);
      });
      x.restore();
    }
  }
  if (!enHilo) { window.OCPintor = { pintar: pintar }; return; }
  var escenas = {}, salida = new OffscreenCanvas(1, 1);
  self.onmessage = function (e) {
    var m = e.data;
    if (m.escena) escenas[m.id] = m.escena;
    if (m.soltar) { delete escenas[m.soltar]; return; }
    try {
      var v = m.vista; if (salida.width !== v.pw || salida.height !== v.ph) { salida.width = v.pw; salida.height = v.ph; }
      pintar(escenas[m.id], v, salida.getContext('2d')); var im = salida.transferToImageBitmap();
      self.postMessage({ n: m.n, im: im }, [im]);
    } catch (er) { self.postMessage({ n: m.n, error: String(er) }); }
  };
})();
