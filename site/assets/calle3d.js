/* Ocho Capitales · «En la calle» en 3D. Lo carga calle.js cuando el plano ya se ve. La ciudad y los recorridos los pinta el hilo de
   ciudad3d.js en dos lienzos; los medallones y los nombres siguen siendo los del plano, colocados donde dice esta cámara.
   La ciudad sale a la misma escala y con el mismo encuadre que el plano y luego se inclina: el cambio no se nota. */
(function () {
  'use strict';
  var RAD = Math.PI / 180, acota = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  // la misma cámara que el motor (camara.ts de la app)
  function camara(v, W, H) { var D = 648 / v.e; return { x: v.x, y: v.y, e: v.e, sr: Math.sin(v.rum * RAD), cr: Math.cos(v.rum * RAD), si: Math.sin(v.inc * RAD), ci: Math.cos(v.inc * RAD), D: D, f: v.e * D, ox: W / 2, oy: H * v.py, near: D * 0.12 }; }
  function proyecta(k, x, y) { var a = x - k.x, b = y - k.y, X = a * k.cr - b * k.sr, Y = a * k.sr + b * k.cr, d = k.D - Y * k.si, w = Math.max(d, k.near); return [k.ox + X * k.f / w, k.oy + Y * k.ci * k.f / w, d]; }
  function suelo(k, sx, sy) { var u = (sx - k.ox) / k.f, w = (sy - k.oy) / k.f, Y = w * k.D / (k.ci + w * k.si), X = u * (k.D - Y * k.si); return [k.x + X * k.cr + Y * k.sr, k.y - X * k.sr + Y * k.cr]; }
  // de lejos se mira más desde arriba (se ve la ciudad entera); de cerca, más tumbado
  function inclina(e) { return acota(40 + Math.log(e / 0.14) / Math.LN2 * 5.5, 22, 56); }
  var MIN = 0.015, MAX = 3.2; // píxeles por metro; con los dedos no se aleja más de lo que haga falta para verlas todas (tope)

  // o: { caja, antes, hilo, motor, datos, D, quieto, vb: encuadre del plano, hs, sol, t, lim, alLlegar, alMover, alFallar }
  window.OCCalle3D = function (o) {
    var W = o.caja.clientWidth, H = o.caja.clientHeight, vivo = true, visible = true, api = { va: false }, lona = document.createElement('canvas'), lona2 = document.createElement('canvas'), reloj = 0, pend = 0, van = 0;
    var meta = { x: o.vb.x + o.vb.w / 2, y: o.vb.y + o.vb.h / 2, e: W / o.vb.w, inc: 1, rum: 0, py: 0.5 }, vista = meta, k = camara(vista, W, H), libre = false, tope = 0.1;
    [lona, lona2].forEach(function (c, i) { c.className = 'oc-calle-3d' + (i ? ' es-trazos' : ''); c.setAttribute('aria-hidden', 'true'); o.caja.insertBefore(c, o.antes); });
    var hilo = new Worker(o.hilo), a = lona.transferControlToOffscreen(), b = lona2.transferControlToOffscreen();
    var di = function (m, t) { if (vivo) hilo.postMessage(m, t || []); };
    function fuera(por) { if (!vivo) return; vivo = false; api.va = false; clearInterval(reloj); hilo.terminate(); lona.remove(); lona2.remove(); if (io) io.disconnect(); document.removeEventListener('visibilitychange', duerme); if (por) o.alFallar(por); }
    hilo.onerror = function (e) { fuera(e.message || 'no arranca'); };
    hilo.onmessage = function (ev) {
      var d = ev.data; if (!vivo) return;
      if (d.m === 'falla') fuera(d.por);
      else if (d.m === 'cuadro') { vista = d.v; k = camara(vista, W, H); api.sigue = d.sigue; if (api.va) o.alMover(d.sigue); }
      else if (d.m === 'lista') { clearInterval(reloj); api.va = true; o.alLlegar(); }
    };
    di({ m: 'abre', motor: o.motor, datos: o.datos, lienzo: a, lienzo2: b, W: W, H: H, dpr: window.devicePixelRatio || 1, quieto: o.quieto, nivel: window.OC_CIUDAD3D || '', origen: o.D.origen, punto: [meta.x, meta.y], v: meta, hs: o.hs, sol: o.sol, t: o.t, marcas: [], calles: (o.D.calles || []).concat(o.D.callesFuera || []) }, [a, b]);
    reloj = setInterval(function () { if (!document.hidden && visible && (van += 1) >= 25) fuera('tarda demasiado'); }, 1000);
    function duerme() { di({ m: document.hidden || !visible ? 'para' : 'sigue' }); }
    document.addEventListener('visibilitychange', duerme);
    var io = window.IntersectionObserver ? new IntersectionObserver(function (l) { var v = l[l.length - 1].isIntersecting; if (v !== visible) { visible = v; duerme(); } }) : null; if (io) io.observe(o.caja);
    if (document.hidden) duerme();

    function limpia(v) { v.e = acota(v.e, MIN, MAX); if (o.lim) { v.x = acota(v.x, o.lim[0], o.lim[2]); v.y = acota(v.y, o.lim[1], o.lim[3]); } return v; }
    // lo que pide el dedo, como mucho una vez por imagen
    var ya = false;
    function manda(directo) { ya = directo; if (!pend) pend = requestAnimationFrame(function () { pend = 0; di({ m: 'mira', v: meta, ya: ya }); }); }
    // deja el punto del suelo «p» debajo de (sx, sy)
    function clava(v, p, sx, sy) { var q = suelo(camara(v, W, H), sx, sy); v.x += p[0] - q[0]; v.y += p[1] - q[1]; return limpia(v); }
    function copia(c) { var v = {}; for (var i in meta) v[i] = meta[i]; for (i in c || {}) v[i] = c[i]; return v; }
    api.pos = function (x, y) { var p = proyecta(k, x, y); p[2] = p[2] > k.near * 1.5; return p; };
    api.escala = function () { return vista.e; };
    api.arrastra = function (x0, y0, x1, y1) {
      var c = camara(meta, W, H), t = H * 0.1, A = suelo(c, x0, Math.max(t, y0)), B = suelo(c, x1, Math.max(t, y1)); // arriba del todo, un píxel son muchos metros
      meta = limpia(copia({ x: meta.x + A[0] - B[0], y: meta.y + A[1] - B[1] })); manda(true);
    };
    // dos dedos: acercar y girar a la vez, con el suelo que hay entre ellos quieto
    api.pellizca = function (f, giro, x0, y0, x1, y1) { var p = suelo(camara(meta, W, H), x0, y0), e = acota(meta.e * f, tope, MAX); meta = clava(copia({ e: e, inc: libre ? inclina(e) : meta.inc, rum: meta.rum - giro }), p, x1, y1); manda(true); };
    api.zoom = function (f, x, y) { if (x == null) { x = W / 2; y = H / 2; } var p = suelo(camara(meta, W, H), x, y), e = acota(meta.e * f, tope, MAX); meta = clava(copia({ e: e, inc: inclina(e) }), p, x, y); manda(false); }
    api.gira = function (g, directo) { meta = copia({ rum: meta.rum + g }); manda(directo); };
    // encuadra unos puntos en el hueco que dejan los botones: la cámara se acerca y se corre hasta que caben justos
    api.encuadra = function (xs, ys, m, ms) {
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), v = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, e: 0.5, inc: 45, rum: 0, py: 0.5 }, P = [], i;
      for (i = 0; i < xs.length; i++) P.push([xs[i], ys[i]]);
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; P.push([cx - 150, cy], [cx + 150, cy], [cx, cy - 150], [cx, cy + 150]); // nunca más cerca que 300 m
      var iw = Math.max(80, W - m.izq - m.der), ih = Math.max(80, H - m.arriba - m.abajo), mx = m.izq + iw / 2, my = m.arriba + ih / 2;
      v.e = acota(Math.min(iw / Math.max(300, x1 - x0), ih / Math.max(300, y1 - y0)), MIN, MAX);
      for (var n = 0; n < 14; n++) {
        v.inc = inclina(v.e); var c = camara(v, W, H), a = [1e9, 1e9, -1e9, -1e9];
        P.forEach(function (p) { var q = proyecta(c, p[0], p[1]); a[0] = Math.min(a[0], q[0]); a[1] = Math.min(a[1], q[1]); a[2] = Math.max(a[2], q[0]); a[3] = Math.max(a[3], q[1]); });
        var s = Math.min(iw / Math.max(1, a[2] - a[0]), ih / Math.max(1, a[3] - a[1])), p = suelo(c, (a[0] + a[2]) / 2, (a[1] + a[3]) / 2), e = acota(v.e * Math.pow(s * 0.98, 0.8), MIN, MAX);
        v.x = p[0]; v.y = p[1]; v.e = e; clava(v, p, mx, my);
      }
      v.inc = inclina(v.e); libre = true; meta = limpia(v); tope = Math.min(0.1, meta.e * 0.8); meta.rum = Math.round(vista.rum / 360) * 360; cancelAnimationFrame(pend); pend = 0; di(ms && !o.quieto ? { m: 'vuela', v: meta, ms: ms } : { m: 'mira', v: meta, ya: true });
    };
    // justo donde estaba el plano en el momento de cambiar
    api.empieza = function (b) { meta = { x: b.x + b.w / 2, y: b.y + b.h / 2, e: W / b.w, inc: 1, rum: 0, py: 0.5 }; vista = meta; k = camara(vista, W, H); di({ m: 'mira', v: meta, ya: true }); };
    // el encuadre del plano que se corresponde con lo que se está viendo
    api.vb = function () { var p = suelo(k, W / 2, H / 2), w = W / vista.e, h = w * H / W; return { x: p[0] - w / 2, y: p[1] - h / 2, w: w, h: h }; };
    api.dia = function (hs, sol, t) { di({ m: 'dia', hs: hs, sol: sol, t: t }); };
    api.traza = function (t, trazos, fijos) { di({ m: 'traza', t: t, trazos: trazos, fijos: fijos }); };
    api.mide = function () { W = o.caja.clientWidth; H = o.caja.clientHeight; if (W && H) { k = camara(vista, W, H); di({ m: 'mide', W: W, H: H, der: 0 }); } };
    api.quita = function () { fuera(); };
    return api;
  };
})();
