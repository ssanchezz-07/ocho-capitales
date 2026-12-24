/* Ocho Capitales · la ciudad en 3D de «Quedamos aquí», de «En la calle» y de la cabecera de cada capital, entera en un hilo aparte (Worker + OffscreenCanvas): bajar, abrir y pintar la
   ciudad no detiene la página. La abren quedamos.js, calle3d.js y capital.js, que se quedan con el plano de siempre si esto no puede.
   Solo se pinta cuando algo cambia (la llegada, un giro, otra hora): parada, no gasta. */
(function () {
  'use strict';
  var C = null, gl, lienzo, motor, W = 0, H = 0, dpr = 1, quieto = false, nivel = 'baja', forzado = false, prueba = [], techo = 9, sube = false;
  var vista, meta, viaje = null, t = 0, hora = null, cors = [], trazos = [], fijos = [], cv2 = null, c2 = null, origen, punto, marcas = [], sol = null, der = 0, antes = 0, pide = 0, para = false, lista = false, luces = null, noche = null, medidas = [], px = new Uint8Array(4);
  var dice = function (o) { self.postMessage(o); };
  var falla = function (e) { para = true; dice({ m: 'falla', por: String(e && e.message || e) }); };

  // ---- el archivo de la ciudad (tools/ciudad3d-web.mjs): contornos en diferencias, por columnas → los búferes que espera el motor
  // calles: el callejero del plano (trazados «M x y l dx dy…», en metros). Donde el mapa no tiene edificios, el suelo quedaba vacío: ahí se pintan
  function abre(buf, calles) {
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
    var mas = calles ? asfalto(calles, tv, te, J.esc) : [], ns = J.sue + mas.length / 4, ni = J.sui + mas.length / 16 * 6, gr = ns > 65535;
    if (mas.length) {
      var sv2 = new Int16Array(ns * 4), si2 = gr ? new Uint32Array(ni) : new Uint16Array(ni + ni % 2); sv2.set(sv); sv2.set(mas, J.sue * 4); si2.set(si.subarray(0, J.sui)); sv = sv2; si = si2;
      for (i = J.sue, j = J.sui; i < ns; i += 4) { si[j++] = i; si[j++] = i + 1; si[j++] = i + 2; si[j++] = i; si[j++] = i + 2; si[j++] = i + 3; }
    }
    var sec = {}, p = 0, partes = [['muros', M, nm], ['tejV', V, nv], ['tejI', new Uint16Array(ti), ti.length], ['arb', new Int16Array(arb), arb.length / 4], ['sueV', sv, ns], ['sueI', si, ni], ['far', fa, J.far]];
    partes.forEach(function (q) { sec[q[0]] = [p, q[1].byteLength, q[2]]; p += q[1].byteLength + (4 - q[1].byteLength % 4) % 4; });
    var cab = JSON.stringify({ v: 2, esc: J.esc, i32: gr ? 1 : 0, sec: sec, te: te }); while (cab.length % 4) cab += ' ';
    var F = new ArrayBuffer(8 + cab.length + p), dv = new DataView(F), fu = new Uint8Array(F); dv.setUint32(0, 0x3143434f, true); dv.setUint32(4, cab.length, true); fu.set(new TextEncoder().encode(cab), 8);
    partes.forEach(function (q) { fu.set(new Uint8Array(q[1].buffer), 8 + cab.length + sec[q[0]][0]); });
    return F;
  }

  function asfalto(calles, tv, te, esc) {
    var casas = new Set(), cerca = new Set(), sale = [], M = function (x, y) { return (x + 2000) * 4000 + y + 2000; }, i, a, b, f = Math.floor;
    for (i = 0; i < tv.length; i += 5) casas.add(M(f(tv[i] * esc / 40), f(tv[i + 1] * esc / 40)));
    te.forEach(function (q) { for (a = f(q[0] / 250) - 2; a <= f(q[2] / 250) + 2; a++) for (b = f(q[1] / 250) - 2; b <= f(q[3] / 250) + 2; b++) cerca.add(M(a, b)); });
    var hay = function (x, y) { x = f(x / 40); y = f(y / 40); for (var u = -1; u < 2; u++) for (var w = -1; w < 2; w++) if (casas.has(M(x + u, y + w))) return true; return false; }, tope = 32700 * esc;
    calles.forEach(function (d) {
      var x = 0, y = 0, re = /([Ml])|(-?\d+)[ ,]?(-?\d+)/g, m, ini = true, x0, y0; if (typeof d !== 'string') return;
      while ((m = re.exec(d))) {
        if (m[1]) { ini = m[1] === 'M'; continue; } x0 = x; y0 = y;
        if (ini) { x = +m[2]; y = +m[3]; ini = false; continue; } x += +m[2]; y += +m[3];
        if (!cerca.has(M(f(x / 250), f(y / 250))) || Math.max(Math.abs(x), Math.abs(y), Math.abs(x0), Math.abs(y0)) > tope || hay((x + x0) / 2, (y + y0) / 2)) continue;
        var dx = x - x0, dy = y - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * 3.2, ny = dx / L * 3.2, e = Math.min(1.5, L / 2), ex = dx / L * e, ey = dy / L * e;
        [[x0 - ex + nx, y0 - ey + ny], [x + ex + nx, y + ey + ny], [x + ex - nx, y + ey - ny], [x0 - ex - nx, y0 - ey - ny]].forEach(function (q) { sale.push(Math.round(q[0] / esc), Math.round(q[1] / esc), 28, 13); });
      }
    });
    return sale;
  }

  // ---- la cámara y la hora
  var suave = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; };
  function entre(a, b, k) { return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, e: a.e * Math.pow(b.e / a.e, k), inc: a.inc + (b.inc - a.inc) * k, rum: a.rum + (b.rum - a.rum) * k, py: a.py + (b.py - a.py) * k }; }
  // la luz de esa fecha y esa hora. De noche se levanta un poco la sombra: en una pantalla al sol no se veían las calles
  function luz(t) {
    var c = C.cielo(t, 0, C.sol(((t + sol.mas) % 1440 + 1440) % 1440, sol.dec, origen[1], origen[0])), n = Math.max(0, Math.min(1, (4 - c.s.alt) / 10));
    c.amb = c.amb.map(function (v) { return v * (1 + 0.12 * n); }); return c;
  }
  // la noche de las capitales: la luna algo más clara y las farolas más cálidas, para que la ciudad se lea entera desde arriba (como en la app)
  function deNoche() {
    var n = C.cielo(1290), mz = function (a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); };
    return Object.assign({}, n, { sol: n.sol.map(function (v) { return v * 1.7; }), amb: mz(n.amb, C.hex('#8a78b8'), 0.35), hor: C.hex('#33204c'), far: n.far * 1.9 });
  }
  // dónde poner el nombre de la cofradía: en el paso si se ve; si no, en lo primero de su cortejo que caiga en la vista
  function seVe(c, r) {
    var cor = cors[0]; for (var s = r.a, i = 0; s <= r.b && i < 60; s += 15, i++) { var e = C.enS(cor, s); if (e[4]) continue; var q = C.proyecta(c, e[0], e[1]); if (q[2] > c.near * 2 && q[0] > 62 && q[0] < W - der - 62 && q[1] > 200 && q[1] < H - (der ? 110 : 150)) return q; }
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
    var esc = Math.min(dpr, C.CALIDAD[motor.nivel].esc), w = Math.round(W * esc), h = Math.round(H * esc), a = performance.now(), hs = [], r = null;
    if (luces) luces.forEach(function (l) { if (cors[l[0]]) hs.push({ i: l[0], a: 0, b: cors[l[0]].largo, v: l[1], pal: false, c: cors[l[0]].rgb }); }); // la cabecera de una capital: cirios en las calles de cada templo
    else cors.forEach(function (q, i) { var z = C.tramo(q, t); if (z) hs.push({ i: i, a: z.a, b: z.b, v: 1, pal: z.fuera, c: q.rgb }); if (!i) r = z; });
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    try {
      motor.pinta(c, { cielo: noche || luz(t), hs: hs, ms: 1200, lluvia: 0, lineas: [], borde: luces ? 1 : 0 }, w, h);
      if (gl.getError() === gl.OUT_OF_MEMORY) throw new Error('sin memoria');
      var mas = false; if (!lista) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); mas = calibra(performance.now() - a); }
      else if (medidas.length < 6 || (sigue || luces) && !(medidas.n = (medidas.n || 0) + 1 & 7)) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); mide(performance.now() - a); }
      if (c2) traza(c);
    } catch (e) { return falla(e); }
    // dónde cae cada cosa que la página pone encima
    var m = marcas.map(function (z) { return C.proyecta(c, z[0], z[1], z[2] || 0); });
    dice({ m: 'cuadro', p: m, va: r && !c2 ? seVe(c, r) : null, cerca: c.near, rum: vista.rum, v: vista, t: t, sigue: sigue });
    if (mas) { if (viaje) viaje.ini = null; if (hora) hora.ini = null; antes = 0; return otra(); } // todavía no se enseña: la bajada de la cámara empieza cuando se vea
    if (!lista) { lista = true; dice({ m: 'lista', nivel: motor.nivel }); }
    if (sigue) otra(); else { antes = 0; if (sube) { sube = false; if (motor.nivel === 'media' && techo > 1) { motor.calidad('alta'); medidas = []; otra(); } } }
  }
  // ---- los recorridos, dibujados encima de las casas en su propio lienzo (en «En la calle» tienen que verse siempre)
  // cada trazo: { p: [x, y, x, y…] en metros, c: color, w: grosor, f: filo oscuro, d: discontinuo, a: opacidad, flecha: cada cuántos píxeles, punta, lejos: solo de lejos }
  function traza(c) {
    var k = Math.min(2, dpr), w = Math.round(W * k), h = Math.round(H * k); if (cv2.width !== w || cv2.height !== h) { cv2.width = w; cv2.height = h; }
    c2.setTransform(k, 0, 0, k, 0, 0); c2.clearRect(0, 0, W, H); c2.lineCap = c2.lineJoin = 'round';
    fijos.concat(trazos).map(function (l) {
      var a = l.a == null ? 1 : l.a; if (l.lejos) a *= Math.max(0, Math.min(1, (0.95 - vista.e) / 0.4)); if (a < 0.02) return null; // de cerca, lo que se ve es el cortejo de verdad
      var q = [], n = 0, x0 = 0, y0 = 0; for (var i = 0; i < l.p.length; i += 2) { var z = C.proyecta(c, l.p[i], l.p[i + 1]); if (z[2] < c.near * 1.5) { n = 0; continue; } var x = Math.max(-9999, Math.min(9999, z[0])), y = Math.max(-9999, Math.min(9999, z[1])); if (n && i < l.p.length - 2 && Math.abs(x - x0) + Math.abs(y - y0) < 1.2) continue; q.push(x, y, n++); x0 = x; y0 = y; }
      return { l: l, a: a, q: q };
    }).forEach(function (o, i, todo) {
      // primero todos los filos y después los colores: donde se cruzan dos, ninguno tapa al otro con su borde
      if (!i) todo.forEach(function (u) { if (u && u.l.f) { camino(u.q); c2.globalAlpha = u.a * 0.85; c2.setLineDash(u.l.d || []); c2.strokeStyle = '#12061b'; c2.lineWidth = u.l.w + u.l.f; c2.stroke(); } });
      if (!o) return; var l = o.l, q = o.q; camino(q); c2.globalAlpha = o.a; c2.setLineDash(l.d || []); c2.strokeStyle = l.c; c2.lineWidth = l.w; c2.stroke(); c2.setLineDash([]);
      if (l.flecha) for (var j = 3, s = l.flecha / 2; j < q.length; j += 3) {
        if (!q[j + 2]) continue; var dx = q[j] - q[j - 3], dy = q[j + 1] - q[j - 2], L = Math.hypot(dx, dy); if (L > 4000) continue;
        for (; s <= L; s += l.flecha) punta(q[j - 3] + dx * s / L, q[j - 2] + dy * s / L, Math.atan2(dy, dx), 0.85, '#fff8e8'); s -= L;
      }
      // la punta, con el rumbo de lo último que se ve de su recorrido (de lejos, los tramos cortos son ruido)
      if (l.punta && q.length > 3) { var u = q.length - 3, v = u; while (v > 0 && q[v + 2] && Math.hypot(q[u] - q[v], q[u + 1] - q[v + 1]) < 9) v -= 3; if (v !== u) punta(q[u], q[u + 1], Math.atan2(q[u + 1] - q[v + 1], q[u] - q[v]), 1.25, l.c); }
    });
    c2.globalAlpha = 1;
  }
  function camino(q) { c2.beginPath(); for (var i = 0; i < q.length; i += 3) if (q[i + 2]) c2.lineTo(q[i], q[i + 1]); else c2.moveTo(q[i], q[i + 1]); }
  function punta(x, y, a, k, col) {
    var s = Math.sin(a) * k, c = Math.cos(a) * k; c2.beginPath(); [[-5, -6.5], [6, 0], [-5, 6.5], [-2, 0]].forEach(function (p, i) { c2[i ? 'lineTo' : 'moveTo'](x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c); }); c2.closePath();
    c2.strokeStyle = '#12061b'; c2.lineWidth = 2.6; c2.stroke(); c2.fillStyle = col; c2.fill();
  }
  function salen(hs) { cors = []; (hs || []).forEach(function (h) { var q = C.cortejo(h, h.col); if (q) { q.rgb = C.hex(h.col); cors.push(q); } }); if (motor) motor.cortejos(cors); }
  function otra() { if (!pide) pide = (self.requestAnimationFrame || function (f) { return setTimeout(function () { f(performance.now()); }, 16); })(pinta); }
  // la primera imagen lleva el trabajo de estreno: no cuenta. Si va justa, baja la calidad; si no puede ni con la baja, sin animación
  var NIV = ['baja', 'media', 'alta'];
  // Antes de enseñarla se prueba con unas imágenes que no se ven: empieza en la baja y sube si sobra. Así un móvil sencillo no abre a tirones y nadie ve el cambio de calidad
  function calibra(ms) {
    if (forzado) return false; prueba.push(ms); if (prueba.length < 4) return true; // la primera de cada calidad es de estreno: no cuenta
    var x = prueba.slice(1).sort(function (a, b) { return a - b; })[1], i = NIV.indexOf(motor.nivel); prueba = [];
    if (i < 2 && x < (i ? 7 : 9)) { motor.calidad(NIV[i + 1]); return true; }
    if (i && x > 17) { techo = i - 1; motor.calidad(NIV[techo]); }
    return false;
  }
  function mide(ms) {
    medidas.push(ms); if (forzado || medidas.length < 5) return; var l = medidas.slice(-4).sort(function (a, b) { return a - b; }), x = l[1]; if (medidas.length > 40) medidas = medidas.slice(-6);
    if (x > 30 && motor.nivel !== 'baja') { techo = NIV.indexOf(motor.nivel) - 1; motor.calidad(NIV[techo]); medidas = []; } // y ya no vuelve a subir
    else if (x > 60 && !quieto) { quieto = true; viaje = hora = null; vista = meta; dice({ m: 'llega' }); otra(); } // la ciudad se ve igual, pero quieta: una imagen cada vez que algo cambia
    else if (x < 6 && motor.nivel === 'media' && techo > 1) sube = true; // espera a que esté quieta: cambiar de calidad para un momento la imagen
  }

  function empieza(d) {
    importScripts(d.motor); C = self.OCCiudad; // el motor, con su huella en la dirección
    lienzo = d.lienzo; W = d.W; H = d.H; dpr = d.dpr; quieto = d.quieto; origen = d.origen; punto = d.punto; t = d.t; marcas = d.marcas; sol = d.sol || { dec: 3.45, mas: 0 }; der = d.der || 0; if (d.nivel) { nivel = d.nivel; forzado = true; }
    if (d.lienzo2) { cv2 = d.lienzo2; c2 = cv2.getContext('2d'); trazos = d.trazos || []; fijos = d.fijos || []; salen(d.hs); }
    if (d.luces) { luces = d.luces; noche = deNoche(); if (!d.lienzo2) salen(d.hs); }
    var rum = 18;
    if (d.h) {
      salen([d.h]); var cor = cors[0];
      // se mira a lo largo de la calle, con la cofradía viniendo de frente: así las casas no la tapan
      if (cor && d.s != null) { var a = C.enS(cor, Math.max(0, d.s - 25)), b = C.enS(cor, Math.min(cor.largo, d.s + 25)); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 5) rum = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI + 9; }
    }
    meta = { x: punto[0], y: punto[1], e: d.e || 1.5, inc: 57, rum: rum, py: d.py || 0.62 };
    if (d.v) vista = meta = d.v; else vista = quieto ? meta : { x: punto[0] + 0, y: punto[1], e: 0.2, inc: 30, rum: rum - 48, py: 0.5 }; if (!quieto && !d.v) viaje = { de: vista, ms: 3000, ini: null };
    var baja = fetch(d.datos).then(function (r) { if (!r.ok) throw new Error('datos ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); });
    gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !forzado });
    if (!gl) throw new Error('sin WebGL2');
    lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); falla('contexto perdido'); });
    return baja.then(function (b) { motor = new C.Motor(gl, abre(b, d.calles), nivel); motor.cortejos(cors); otra(); });
  }
  self.onmessage = function (ev) {
    var d = ev.data;
    if (d.m === 'abre') { try { empieza(d).catch(falla); } catch (e) { falla(e); } return; }
    if (d.m === 'mide') { W = d.W; H = d.H; der = d.der; }
    else if (d.m === 'mira') { viaje = null; meta = Object.assign({}, meta, d.v); if (d.ya) vista = Object.assign({}, vista, d.v); }
    else if (d.m === 'vuela') { meta = d.v; viaje = quieto ? null : { de: vista, ms: d.ms, ini: null }; }
    else if (d.m === 'dia') { salen(d.hs); sol = d.sol; hora = null; t = d.t; trazos = []; fijos = []; }
    else if (d.m === 'traza') { if (d.fijos) fijos = d.fijos; if (d.trazos) trazos = d.trazos; if (d.t != null) { t = d.t; hora = null; } }
    else if (d.m === 'hora') { if (quieto || !d.ms) { t = d.t; hora = null; } else hora = { de: t, a: d.t, ms: d.ms, ini: null }; }
    else if (d.m === 'escena') { viaje = null; vista = meta = d.v; luces = d.luces; }
    else if (d.m === 'corros') { luces = []; salen(d.hs); }
    else if (d.m === 'para') { para = true; return; } else if (d.m === 'sigue') { para = false; antes = 0; }
    otra();
  };
})();
