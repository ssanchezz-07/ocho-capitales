/* Ocho Capitales · la ciudad en 3D de «Quedamos aquí», entera en un hilo aparte (Worker + OffscreenCanvas): bajar, abrir y pintar la
   ciudad no detiene la página. La abre quedamos.js, que se queda con el plano de siempre si esto no puede.
   Solo se pinta cuando algo cambia (la llegada, un giro, otra hora): parada, no gasta. */
(function () {
  'use strict';
  var C = null, gl, lienzo, motor, W = 0, H = 0, dpr = 1, quieto = false, nivel = 'media', forzado = false;
  var vista, meta, viaje = null, t = 0, hora = null, cor = null, color, origen, punto, marcas = [], sol = null, der = 0, antes = 0, pide = 0, para = false, lista = false, medidas = [], px = new Uint8Array(4);
  var dice = function (o) { self.postMessage(o); };
  var falla = function (e) { para = true; dice({ m: 'falla', por: String(e && e.message || e) }); };

  // ---- el archivo de la ciudad (tools/ciudad3d-web.mjs): contornos en diferencias, por columnas → los búferes que espera el motor
  function abre(buf) {
    var u = new Uint8Array(buf), n = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))), o = 4 + n, K = {};
    if (J.v !== 1) throw new Error('formato de ciudad');
    J.cols.forEach(function (c) {
      var i = o, v = 0; o += c[1];
      var k = K[c[0]] = {
        n: function () { var r = 0, m = 1, b; do { b = u[i++]; r += (b & 127) * m; m *= 128; } while (b > 127); return r; },
        z: function () { var r = k.n(); return r % 2 ? -(r + 1) / 2 : r / 2; }, d: function () { return (v += k.z()); } };
    });
    var te = [], mu = [], tv = [], ti = [], arb = [], ne = 0;
    J.te.forEach(function (q) {
      var ms = [], v0 = tv.length / 5, i0 = ti.length, h = 0, k = 0, id = 0, a0 = arb.length / 4, base = 0, pl = [], hu = [];
      var cierra = function () { if (pl.length) { var x = C.Earcut.triangulate(pl, hu, 2); for (var i = 0; i < x.length; i++) ti.push(base + x[i]); } pl = []; hu = []; };
      for (var a = 0; a < q[5]; a++) {
        var c = K.n.n(), hueco = c % 2, m = (c - hueco) / 2, X = K.x0.d(), Y = K.y0.d(), r = [X, Y];
        if (!hueco) { cierra(); base = tv.length / 5 - v0; h = K.h.n(); k = K.k.n(); id = Math.floor(ne++ * 0.61803 % 1 * 256); } else hu.push(pl.length / 2);
        for (var j = 1; j < m; j++) r.push(X += K.x.z(), Y += K.y.z());
        for (var s = 0, d = 0; j = s * 2, s < m; s++) {
          var x = r[j], y = r[j + 1], x2 = r[(j + 2) % (m * 2)], y2 = r[(j + 3) % (m * 2)], l = Math.hypot(x2 - x, y2 - y) * J.esc;
          pl.push(x, y); tv.push(x, y, h, id, k); if (l > 0) ms.push([x, y, x2, y2, h, Math.min(32767, Math.round(d * 10)), id, k, l * h]); d += l;
        }
      }
      cierra(); ms.sort(function (a, b) { return b[8] - a[8]; }); // primero los que más se ven: de lejos solo se pintan esos
      for (a = 0; a < q[7]; a++) arb.push(K.ax.d(), K.ay.d(), K.ar.n(), a * 37 % 255);
      te.push([q[0], q[1], q[2], q[3], q[4], mu.length, ms.length, Math.min(q[6], ms.length), v0, i0, ti.length - i0, a0, q[7]]);
      for (a = 0; a < ms.length; a++) mu.push(ms[a]);
    });
    var nm = mu.length, nv = tv.length / 5, M = new Int16Array(nm * 8), MB = new Uint8Array(M.buffer), V = new Int16Array(nv * 4), VB = new Uint8Array(V.buffer), i, j;
    for (i = 0; i < nm; i++) { var w = mu[i]; for (j = 0; j < 6; j++) M[i * 8 + j] = w[j]; MB[i * 16 + 12] = w[6]; MB[i * 16 + 13] = w[7]; }
    for (i = 0; i < nv; i++) { for (j = 0; j < 3; j++) V[i * 4 + j] = tv[i * 5 + j]; VB[i * 8 + 6] = tv[i * 5 + 3]; VB[i * 8 + 7] = tv[i * 5 + 4]; }
    var sv = new Int16Array(J.sue * 4), si = new Uint16Array(J.sui + J.sui % 2), fa = new Int16Array(J.far * 2);
    for (i = 0; i < J.sue; i++) { sv[i * 4] = K.sx.d(); sv[i * 4 + 1] = K.sy.d(); sv[i * 4 + 2] = K.sz.d(); sv[i * 4 + 3] = K.sk.d(); }
    for (i = 0; i < J.sui; i++) si[i] = K.si.d();
    for (i = 0; i < J.far; i++) { fa[i * 2] = K.fx.d(); fa[i * 2 + 1] = K.fy.d(); }
    if (ti.length % 2) ti.push(0);
    var sec = {}, p = 0, partes = [['muros', M, nm], ['tejV', V, nv], ['tejI', new Uint16Array(ti), ti.length], ['arb', new Int16Array(arb), arb.length / 4], ['sueV', sv, J.sue], ['sueI', si, J.sui], ['far', fa, J.far]];
    partes.forEach(function (q) { sec[q[0]] = [p, q[1].byteLength, q[2]]; p += q[1].byteLength + (4 - q[1].byteLength % 4) % 4; });
    var cab = JSON.stringify({ v: 2, esc: J.esc, i32: 0, sec: sec, te: te }); while (cab.length % 4) cab += ' ';
    var F = new ArrayBuffer(8 + cab.length + p), dv = new DataView(F), fu = new Uint8Array(F); dv.setUint32(0, 0x3143434f, true); dv.setUint32(4, cab.length, true); fu.set(new TextEncoder().encode(cab), 8);
    partes.forEach(function (q) { fu.set(new Uint8Array(q[1].buffer), 8 + cab.length + sec[q[0]][0]); });
    return F;
  }

  // ---- la cámara y la hora
  var suave = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; };
  function entre(a, b, k) { return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, e: a.e * Math.pow(b.e / a.e, k), inc: a.inc + (b.inc - a.inc) * k, rum: a.rum + (b.rum - a.rum) * k, py: a.py + (b.py - a.py) * k }; }
  // la luz de esa fecha y esa hora. De noche se levanta un poco la sombra: en una pantalla al sol no se veían las calles
  function luz(t) {
    var c = C.cielo(t, 0, C.sol(((t + sol.mas) % 1440 + 1440) % 1440, sol.dec, origen[1], origen[0])), n = Math.max(0, Math.min(1, (4 - c.s.alt) / 10));
    c.amb = c.amb.map(function (v) { return v * (1 + 0.5 * n); }); c.far *= 1 + 0.25 * n; return c;
  }
  // dónde poner el nombre de la cofradía: en el paso si se ve; si no, en lo primero de su cortejo que caiga en la vista
  function seVe(c, r) {
    for (var s = r.a, i = 0; s <= r.b && i < 60; s += 15, i++) { var e = C.enS(cor, s); if (e[4]) continue; var q = C.proyecta(c, e[0], e[1]); if (q[2] > c.near * 2 && q[0] > 62 && q[0] < W - der - 62 && q[1] > 200 && q[1] < H - (der ? 110 : 150)) return q; }
    return null;
  }
  function pinta(ms) {
    pide = 0; if (para || !motor || !W || !H) return;
    var dt = Math.min(100, ms - (antes || ms - 16)), sigue = false; antes = ms;
    if (viaje) {
      if (viaje.ini == null) viaje.ini = ms; // cuenta desde la primera imagen, no desde que se pidió
      var k = Math.min(1, (ms - viaje.ini) / viaje.ms); vista = entre(viaje.de, meta, suave(k)); if (k < 1) sigue = true; else { viaje = null; dice({ m: 'llega' }); }
    } else if (quieto) vista = meta; else { var q = C.acerca(vista, meta, dt); vista = q.v; if (q.quieta) vista = meta; else sigue = true; }
    if (hora) { if (hora.ini == null) hora.ini = ms; var kh = Math.min(1, (ms - hora.ini) / hora.ms); t = hora.de + (hora.a - hora.de) * suave(kh); if (kh < 1) sigue = true; else hora = null; }
    var c = C.camara(vista, W, H); c.ox = (W - der) / 2; // en ancho, la papeleta tapa la derecha: el punto va al centro de lo que queda
    var esc = Math.min(dpr, C.CALIDAD[motor.nivel].esc), w = Math.round(W * esc), h = Math.round(H * esc), a = performance.now(), hs = [], r = cor && C.tramo(cor, t);
    if (r) hs.push({ i: 0, a: r.a, b: r.b, v: 1, pal: r.fuera, c: color });
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    try {
      motor.pinta(c, { cielo: luz(t), hs: hs, ms: 1200, lluvia: 0, lineas: [] }, w, h);
      if (gl.getError() === gl.OUT_OF_MEMORY) throw new Error('sin memoria');
      if (medidas.length < 6 || sigue && !(medidas.n = (medidas.n || 0) + 1 & 7)) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); mide(performance.now() - a); }
    } catch (e) { return falla(e); }
    // dónde cae cada cosa que la página pone encima
    var m = marcas.map(function (z) { return C.proyecta(c, z[0], z[1], z[2] || 0); });
    dice({ m: 'cuadro', p: m, va: r ? seVe(c, r) : null, cerca: c.near, rum: vista.rum, t: t, sigue: sigue });
    if (!lista) { lista = true; dice({ m: 'lista', nivel: motor.nivel }); }
    if (sigue) otra(); else antes = 0;
  }
  function otra() { if (!pide) pide = (self.requestAnimationFrame || function (f) { return setTimeout(function () { f(performance.now()); }, 16); })(pinta); }
  // la primera imagen lleva el trabajo de estreno: no cuenta. Si va justa, baja la calidad; si no puede ni con la baja, sin animación
  function mide(ms) {
    medidas.push(ms); if (forzado || medidas.length < 5) return; var l = medidas.slice(-4).sort(function (a, b) { return a - b; }), x = l[1]; if (medidas.length > 40) medidas = medidas.slice(-6);
    if (x > 30 && motor.nivel !== 'baja') { motor.calidad(motor.nivel === 'alta' ? 'media' : 'baja'); medidas = []; }
    else if (x > 60 && !quieto) { quieto = true; viaje = hora = null; vista = meta; dice({ m: 'llega' }); otra(); } // la ciudad se ve igual, pero quieta: una imagen cada vez que algo cambia
    else if (x < 6 && motor.nivel === 'media' && !viaje && !hora) { motor.calidad('alta'); medidas = []; otra(); }
  }

  function empieza(d) {
    importScripts(d.motor); C = self.OCCiudad; // el motor, con su huella en la dirección
    lienzo = d.lienzo; W = d.W; H = d.H; dpr = d.dpr; quieto = d.quieto; origen = d.origen; punto = d.punto; t = d.t; marcas = d.marcas; sol = d.sol || { dec: 3.45, mas: 0 }; der = d.der || 0; if (d.nivel) { nivel = d.nivel; forzado = true; }
    var rum = 18;
    if (d.h) {
      cor = C.cortejo(d.h, d.h.col); color = C.hex(d.h.col);
      // se mira a lo largo de la calle, con la cofradía viniendo de frente: así las casas no la tapan
      if (cor && d.s != null) { var a = C.enS(cor, Math.max(0, d.s - 25)), b = C.enS(cor, Math.min(cor.largo, d.s + 25)); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 5) rum = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 9; }
    }
    meta = { x: punto[0], y: punto[1], e: d.e || 1.5, inc: 57, rum: rum, py: d.py || 0.62 };
    vista = quieto ? meta : { x: punto[0] + 0, y: punto[1], e: 0.2, inc: 30, rum: rum - 48, py: 0.5 }; if (!quieto) viaje = { de: vista, ms: 3000, ini: null };
    var baja = fetch(d.datos).then(function (r) { if (!r.ok) throw new Error('datos ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); });
    gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !forzado });
    if (!gl) throw new Error('sin WebGL2');
    lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); falla('contexto perdido'); });
    return baja.then(function (b) { motor = new C.Motor(gl, abre(b), nivel); motor.cortejos(cor ? [cor] : []); otra(); });
  }
  self.onmessage = function (ev) {
    var d = ev.data;
    if (d.m === 'abre') { try { empieza(d).catch(falla); } catch (e) { falla(e); } return; }
    if (d.m === 'mide') { W = d.W; H = d.H; der = d.der; }
    else if (d.m === 'mira') { viaje = null; meta = Object.assign({}, meta, d.v); if (d.ya) vista = Object.assign({}, vista, d.v); }
    else if (d.m === 'hora') { if (quieto || !d.ms) { t = d.t; hora = null; } else hora = { de: t, a: d.t, ms: d.ms, ini: null }; }
    else if (d.m === 'para') { para = true; return; } else if (d.m === 'sigue') { para = false; antes = 0; }
    otra();
  };
})();
