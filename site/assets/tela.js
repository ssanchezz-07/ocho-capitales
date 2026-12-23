/* Ocho Capitales · las colgaduras, de tela de verdad.
   Cada colgadura es una malla de puntos que cuelga de su barra (física de tela, integración de Verlet) y se pinta con WebGL: el
   terciopelo se traga la luz y el bordado y el galón de oro la devuelven, con el relieve sacado del propio dibujo. Se mueve solo
   cuando algo la toca (el puntero, el dedo, el desplazamiento de la página o su primera caída) y se para sola: sin bucles.
   Mejora progresiva: si no hay WebGL, se pide «reducir movimiento» o hay ahorro de datos, se quedan las imágenes de siempre.
   Sin librerías. Además, la luz de vela de las fichas de hermandad (al final). */
(function () {
  'use strict';
  var html = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var COLS = 8, FILAS = 24, NX = COLS + 1, NY = FILAS + 1, NP = NX * NY, PASO = 1 / 90;

  var VERT = 'attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform vec2 res;uniform vec2 des;varying vec3 vP;varying vec3 vN;varying vec2 vT;' +
    'void main(){vP=p;vN=n;vT=t;float w=1.0-p.z/1400.0;vec2 c=res*.5;vec2 q=(p.xy+des-c)/w+c;gl_Position=vec4(q.x/res.x*2.0-1.0,1.0-q.y/res.y*2.0,-p.z/2000.0,1.0);}';
  var FRAG = '#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec3 vP;varying vec3 vN;varying vec2 vT;uniform sampler2D tex;uniform vec3 luz;uniform vec2 px;uniform float fuerza;uniform float sombra;uniform vec3 campo;' +
    'float oro(vec3 c){return smoothstep(.10,.34,c.r-c.b)*smoothstep(.22,.55,c.r)*smoothstep(.10,.30,distance(c,campo));}' +
    'float alto(vec2 t){vec4 c=texture2D(tex,t);return oro(c.rgb)*(.35+c.g);}' +
    'void main(){vec4 c=texture2D(tex,vT);float a=smoothstep(.5,.92,c.a);' +
    'if(sombra>0.0){gl_FragColor=vec4(0.0,0.0,0.0,c.a*sombra);return;}' +
    'if(a<.01)discard;vec3 col=c.rgb/max(c.a,.001);' +
    'vec3 N=normalize(vN);if(N.z<0.0)N=-N;' +
    'float o=oro(col);float hx=alto(vT+vec2(px.x,0.0))-alto(vT-vec2(px.x,0.0)),hy=alto(vT+vec2(0.0,px.y))-alto(vT-vec2(0.0,px.y));' +
    'vec3 B=normalize(N-vec3(hx,hy,0.0)*.85);' +
    'vec3 L=luz-vP;float d=length(L);L/=d;vec3 H=normalize(L+vec3(0.0,0.0,1.0));' +
    'float cerca=1.0/(1.0+d*d/fuerza);' +
    // terciopelo: oscuro de frente, con un filo de luz en los pliegues
    'float dif=max(dot(N,L),0.0);float filo=pow(1.0-N.z,1.6);' +
    'vec3 vel=col*(.62+.75*dif)+col*filo*2.1+(col*.9+.02)*cerca*dif*1.1;' +
    // oro: brillo de metal que corre por el hilo
    'float hilo=.78+.22*sin(vT.y*900.0+sin(vT.x*260.0)*2.0);' +
    'float esp=pow(max(dot(B,H),0.0),22.0),esp2=pow(max(dot(B,H),0.0),90.0);' +
    'vec3 met=col*(.62+.5*max(dot(B,L),0.0))+vec3(1.0,.80,.44)*esp*hilo*(.26+.62*cerca)+vec3(1.0,.95,.8)*esp2*(.25+.75*cerca);' +
    'gl_FragColor=vec4(mix(vel,met,o)*a,a);}';

  function compila(gl, tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  // un paso por fotograma: compilar y subir ocho texturas de una vez paraba la página casi medio segundo en un móvil lento
  function porPasos(pasos) { return new Promise(function (ok, ko) { (function sigue() { var p = pasos[0]; if (!p) return ok(); try { if (p() !== false) pasos.shift(); } catch (e) { return ko(e); } requestAnimationFrame(sigue); })(); }); }

  // sin tarjeta gráfica (WebGL por programa) se quedaría todo a tirones: ahí, lo de siempre
  function sinGrafica(gl) { var x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); }

  // ---------- una tela ----------
  function Tela(retardo) {
    this.x = new Float32Array(NP * 3); this.v = new Float32Array(NP * 3); this.n = new Float32Array(NP * 3);
    this.espera = retardo || 0; this.w = 0; this.h = 0;
  }
  // El pliegue natural: la barra frunce la tela un poco y el fruncido se abre hacia abajo
  function pliegue(u, f, w) { return Math.sin(u * 9.4 + f * 1.7) * w * 0.05 * (0.35 + 0.65 * f); }
  Tela.prototype.colocar = function (x, y, w, h, recogida) {
    var dw = this.w ? w / this.w : 0, dh = this.h ? h / this.h : 0, X = this.x, V = this.v, i, j, k;
    if (dw && !recogida) { // cambio de tamaño: la misma postura, a la nueva medida
      var ox = this.ox, oy = this.oy;
      for (k = 0; k < NP * 3; k += 3) { X[k] = x + (X[k] - ox) * dw; X[k + 1] = y + (X[k + 1] - oy) * dh; X[k + 2] *= dw; V[k] = X[k]; V[k + 1] = X[k + 1]; V[k + 2] = X[k + 2]; }
    } else for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) {
      k = (j * NX + i) * 3; var u = i / COLS, f = j / FILAS;
      X[k] = V[k] = x + u * w;
      if (recogida) { X[k + 1] = V[k + 1] = y + f * h * 0.1; X[k + 2] = V[k + 2] = (j % 2 ? 1 : -1) * h / FILAS * 0.46 * (j ? 1 : 0); }
      else { X[k + 1] = V[k + 1] = y + f * h; X[k + 2] = V[k + 2] = pliegue(u, f, w); }
    }
    this.ox = x; this.oy = y; this.w = w; this.h = h;
  };
  Tela.prototype.paso = function () {
    var X = this.x, V = this.v, w = this.w, h = this.h, g = 5.2 * h * PASO * PASO, i, j, k, it, cx, energia = 0;
    var lx = w / COLS, ly = h / FILAS, roz = 0.986;
    for (k = NX * 3; k < NP * 3; k += 3) {
      var a = X[k], b = X[k + 1], c = X[k + 2], va = (a - V[k]) * roz, vb = (b - V[k + 1]) * roz, vc = (c - V[k + 2]) * roz;
      V[k] = a; V[k + 1] = b; V[k + 2] = c;
      j = k / 3; i = j % NX; j = (j - i) / NX;
      // un poco de memoria del pliegue, para que al parar no quede como una tabla
      vc += (pliegue(i / COLS, j / FILAS, w) - c) * 0.0035;
      X[k] = a + va; X[k + 1] = b + vb + g; X[k + 2] = c + vc;
      energia += va * va + vb * vb + vc * vc;
    }
    for (it = 0; it < 7; it++) {
      for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) {
        k = (j * NX + i) * 3;
        if (j) this.une(k - NX * 3, k, ly, j === 1);
        if (j && i) this.une(k - 3, k, lx, false);
        if (j > 1 && it > 4) this.dobla(k - NX * 6, k, ly * 2, j === 2);
      }
    }
    this.energia = energia / (w * w);
  };
  Tela.prototype.une = function (a, b, l, fijo) {
    var X = this.x, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, q = (d - l) / d;
    if (fijo) { X[b] -= dx * q; X[b + 1] -= dy * q; X[b + 2] -= dz * q; return; }
    q *= 0.5; X[a] += dx * q; X[a + 1] += dy * q; X[a + 2] += dz * q; X[b] -= dx * q; X[b + 1] -= dy * q; X[b + 2] -= dz * q;
  };
  // rigidez: dos filas más allá no se acercan del todo (la tela bordada pesa y no se arruga como un pañuelo)
  Tela.prototype.dobla = function (a, b, l, fijo) {
    var X = this.x, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
    if (d >= l) return; var q = (d - l) / d * 0.12;
    if (!fijo) { X[a] += dx * q; X[a + 1] += dy * q; X[a + 2] += dz * q; }
    X[b] -= dx * q; X[b + 1] -= dy * q; X[b + 2] -= dz * q;
  };
  // empujón alrededor de un punto: fx, fy, fz en px por paso
  Tela.prototype.empuja = function (px, py, r, fx, fy, fz) {
    var X = this.x, V = this.v, k, q = 1 / (2 * r * r);
    for (k = NX * 3; k < NP * 3; k += 3) { var dx = X[k] - px, dy = X[k + 1] - py, e = Math.exp(-(dx * dx + dy * dy) * q); if (e < 0.01) continue; V[k] -= fx * e; V[k + 1] -= fy * e; V[k + 2] -= fz * e; }
  };
  Tela.prototype.viento = function (fx, fz) {
    var V = this.v, j, i, k; for (j = 1; j < NY; j++) for (i = 0; i < NX; i++) { k = (j * NX + i) * 3; var f = j / FILAS; V[k] -= fx * f; V[k + 2] -= fz * f * (0.7 + 0.3 * Math.sin(i * 1.3 + j * 0.4)); }
  };
  Tela.prototype.normales = function () {
    var X = this.x, N = this.n, i, j, k;
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) {
      k = (j * NX + i) * 3; var l = i ? k - 3 : k, r = i < COLS ? k + 3 : k, u = j ? k - NX * 3 : k, d = j < FILAS ? k + NX * 3 : k;
      var ax = X[r] - X[l], ay = X[r + 1] - X[l + 1], az = X[r + 2] - X[l + 2], bx = X[d] - X[u], by = X[d + 1] - X[u + 1], bz = X[d + 2] - X[u + 2];
      var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      N[k] = nx / m; N[k + 1] = ny / m; N[k + 2] = nz / m;
    }
  };

  // Textura: la colgadura y, si lo lleva, su nombre (las mismas letras y en el mismo sitio que en el HTML)
  function textura(img, nombre, n, campos) {
    var W = 512, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    x.drawImage(img, 0, 0, W, H);
    // el color del paño (una tira lisa del centro): en las colgaduras de fondo dorado, el paño no brilla como el bordado
    var m = document.createElement('canvas'); m.width = m.height = 12; var y = m.getContext('2d', { willReadFrequently: true }), ex = img.naturalWidth / W, ey = img.naturalHeight / H; y.drawImage(img, 150 * ex, 480 * ey, 60 * ex, 60 * ey, 0, 0, 12, 12); var d = y.getImageData(0, 0, 12, 12).data, s = [0, 0, 0], z; for (z = 0; z < d.length; z += 4) { s[0] += d[z]; s[1] += d[z + 1]; s[2] += d[z + 2]; } campos[n] = s.map(function (v) { return v / (d.length / 4) / 255; });
    if (nombre) {
      var ri = img.getBoundingClientRect(), t = [].slice.call(nombre.querySelectorAll('i')), cs = getComputedStyle(nombre), sx = W / img.offsetWidth, sy = H / img.offsetHeight, pr = nombre.getBoundingClientRect(), q = img.offsetWidth / (ri.width || 1);
      if (t.length) {
        x.save(); x.scale(sx, sy); x.font = '400 ' + cs.fontSize + ' ' + cs.fontFamily; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.shadowColor = 'rgba(10,4,16,.75)'; x.shadowBlur = 10; x.fillStyle = '#ffeec2';
        t.forEach(function (l) { var r = l.getBoundingClientRect(); for (z = 0; z < 2; z++) x.fillText(l.textContent, (pr.left + pr.width / 2 - ri.left) * q, (r.top + r.height / 2 - ri.top) * q); });
        x.restore();
      }
    }
    return c;
  }

  // ---------- un grupo de telas sobre un lienzo ----------
  // o.caja: donde se pone el lienzo · o.zona: lo que escucha el puntero · o.piezas: [{img, nombre}] · o.caer: caen al empezar
  function montar(o) {
    var cv = document.createElement('canvas'); cv.className = 'oc-tela'; cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
    if (!gl || sinGrafica(gl) || !gl.getExtension('OES_standard_derivatives')) return null;
    var pr = gl.createProgram(), par = gl.getExtension('KHR_parallel_shader_compile'), vueltas = 0; gl.attachShader(pr, compila(gl, gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, compila(gl, gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    var tex = [], campos = [];
    return porPasos([function () { return !par || ++vueltas > 90 || !!gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR); }, function () { if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('tela'); }].concat(o.piezas.map(function (p, n) { return function () { ponTextura(p, n); }; }))).then(cuelga);
    function ponTextura(p, n) {
      tex[n] = tex[n] || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textura(p.img, p.nombre, n, campos)); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    function cuelga() {
    gl.useProgram(pr);
    var U = {}; ['res', 'des', 'luz', 'px', 'fuerza', 'sombra', 'campo'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var aP = gl.getAttribLocation(pr, 'p'), aN = gl.getAttribLocation(pr, 'n'), aT = gl.getAttribLocation(pr, 't');
    var uv = new Float32Array(NP * 2), idx = new Uint16Array(COLS * FILAS * 6), i, j, k = 0;
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) { uv[k++] = i / COLS; uv[k++] = j / FILAS; }
    for (k = 0, j = 0; j < FILAS; j++) for (i = 0; i < COLS; i++) { var a = j * NX + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + NX; idx[k++] = a + 1; idx[k++] = a + NX + 1; idx[k++] = a + NX; }
    var bP = gl.createBuffer(), bN = gl.createBuffer(), bT = gl.createBuffer(), bI = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bT); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.enableVertexAttribArray(aT); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aN);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    gl.uniform2f(U.px, 1.6 / 512, 1.6 / 1024);

    var telas = o.piezas.map(function (p, n) { return new Tela(o.caer ? o.turno ? o.turno(n) : n * 0.075 : 0); });
    function ponTexturas() { o.piezas.forEach(ponTextura); }

    // sitio de cada imagen en la página, sin las transformaciones de los botones (offset*), y del lienzo, con margen para el vuelo
    var W = 0, H = 0, MX = o.margen || 60, luz = { x: 0, y: 0, z: 0, tx: 0, ty: 0 }, dentro = false;
    function sitio(el, tope) { var x = 0, y = 0, e = el; while (e && e !== tope) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight }; }
    function medir(recogida) {
      var tope = o.caja, S = o.piezas.map(function (p) { return sitio(p.img, tope); });
      var x0 = Math.min.apply(0, S.map(function (s) { return s.x; })), x1 = Math.max.apply(0, S.map(function (s) { return s.x + s.w; })), y0 = Math.min.apply(0, S.map(function (s) { return s.y; })), y1 = Math.max.apply(0, S.map(function (s) { return s.y + s.h; }));
      if (!(x1 > x0 && y1 > y0)) return false;
      var firma = [x0, x1, y0, y1, devicePixelRatio].join(); if (firma === medir.firma) return false; medir.firma = firma;
      var ax = x0 - MX, ay = y0 - 10; W = Math.ceil(x1 - x0 + MX * 2); H = Math.ceil(y1 - y0 + 10 + MX * 0.8);
      var dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.cssText = 'left:' + ax + 'px;top:' + ay + 'px;width:' + W + 'px;height:' + H + 'px';
      gl.viewport(0, 0, cv.width, cv.height);
      telas.forEach(function (t, n) { t.colocar(S[n].x - ax, S[n].y - ay, S[n].w, S[n].h, recogida); });
      var ref = Math.max(S[0].w * 2.2, S[0].h * 0.5); luz.z = ref; luz.ref = ref; reposo(); luz.x = luz.tx; luz.y = luz.ty;
      return true;
    }
    function reposo() { luz.tx = W * 0.36; luz.ty = H * 0.12; }

    function pintar() {
      gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.res, W, H); gl.uniform3f(U.luz, luz.x, luz.y, luz.z); gl.uniform1f(U.fuerza, luz.ref * luz.ref * 2.2);
      var n, s; for (n = 0; n < telas.length; n++) telas[n].normales();
      // la sombra que echan en la pared, blanda a base de capas
      for (n = 0; n < telas.length; n++) { sube(telas[n], n); for (s = 1; s <= 4; s++) { gl.uniform1f(U.sombra, 0.13); gl.uniform2f(U.des, s * 1.1, s * 2.6); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); } }
      gl.uniform1f(U.sombra, 0); gl.uniform2f(U.des, 0, 0);
      for (n = 0; n < telas.length; n++) { sube(telas[n], n); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
    }
    function sube(t, n) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, t.x, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferData(gl.ARRAY_BUFFER, t.n, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.uniform3fv(U.campo, campos[n]);
    }

    var tarde = 0, raf = 0, ult = 0, resto = 0, visible = true, quietos = 0, lento = 0, muerto = false;
    function cuadro(ahora) {
      raf = 0; if (muerto || !visible || document.hidden) return;
      var hueco = ahora - ult, dt = Math.min(0.05, hueco / 1000 || PASO); ult = ahora; resto += dt; var e = 0, n, vueltas = 0;
      var t0 = performance.now();
      while (resto >= PASO && vueltas < 5) { resto -= PASO; vueltas++; for (n = 0; n < telas.length; n++) { if (telas[n].espera > 0) { telas[n].espera -= PASO; e = 1; continue; } telas[n].paso(); } }
      if (vueltas === 5) resto = 0;
      for (n = 0; n < telas.length; n++) e = Math.max(e, telas[n].espera > 0 ? 1 : telas[n].energia || 0);
      var q = 1 - Math.exp(-dt * 7), dx = luz.tx - luz.x, dy = luz.ty - luz.y; luz.x += dx * q; luz.y += dy * q;
      pintar();
      // un móvil que no llega: se vuelve a las imágenes de siempre
      lento = performance.now() - t0 > 22 ? lento + 1 : Math.max(0, lento - 1); if (lento > 24) return quitar();
      // y si lo que no llega es la gráfica (menos de 20 cuadros por segundo sostenidos), también
      tarde = hueco > 50 && hueco < 1000 ? tarde + 1 : Math.max(0, tarde - 1); if (tarde > 20) return quitar();
      quietos = e < 2e-7 * 225 && Math.abs(dx) + Math.abs(dy) < 0.4 ? quietos + 1 : 0;
      if (quietos < 12) raf = requestAnimationFrame(cuadro);
    }
    function despierta() { quietos = 0; if (!raf && !muerto && visible) { ult = performance.now(); resto = 0; raf = requestAnimationFrame(cuadro); } }
    function quitar() { muerto = true; cancelAnimationFrame(raf); o.marca.classList.remove('con-tela'); cv.remove(); }

    // el puntero (o el dedo) roza la tela y lleva la luz
    var ux = null, uy = 0, ut = 0;
    o.zona.addEventListener('pointermove', function (ev) {
      if (muerto) return; var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      luz.tx = x; luz.ty = y;
      if (ux !== null && ev.timeStamp > ut) {
        var ms = Math.max(4, ev.timeStamp - ut), lim = function (v) { return Math.max(-1, Math.min(1, v)); }, vx = lim((ev.clientX - ux) / ms / 1.6), vy = lim((ev.clientY - uy) / ms / 1.6), f = Math.min(1, Math.hypot(vx, vy));
        telas.forEach(function (t) { t.empuja(x, y, t.w * 0.7, vx * t.w * 0.028, vy * t.w * 0.008, -f * t.w * 0.05); });
      }
      ux = ev.clientX; uy = ev.clientY; ut = ev.timeStamp; despierta();
    }, { passive: true });
    o.zona.addEventListener('pointerdown', function (ev) {
      if (muerto) return; var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; ux = ev.clientX; uy = ev.clientY; ut = ev.timeStamp; luz.tx = x; luz.ty = y;
      telas.forEach(function (t) { t.empuja(x, y, t.w * 0.8, 0, 0, -t.w * 0.16); }); despierta();
    }, { passive: true });
    ['pointerleave', 'pointercancel', 'pointerup'].forEach(function (n) { o.zona.addEventListener(n, function (ev) { if (n === 'pointerup' && ev.pointerType === 'mouse') return; ux = null; reposo(); despierta(); }, { passive: true }); });
    // al desplazar la página, el aire las levanta un poco
    var us = scrollY; addEventListener('scroll', function () { var d = Math.max(-60, Math.min(60, scrollY - us)); us = scrollY; if (!visible || muerto || Math.abs(d) < 2) return; telas.forEach(function (t, n) { t.viento(d / 60 * t.w * 0.004, -Math.abs(d) / 60 * t.w * 0.02); }); despierta(); }, { passive: true });
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[en.length - 1].isIntersecting; if (visible) despierta(); }).observe(cv);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) despierta(); });
    if (window.ResizeObserver) new ResizeObserver(function () { if (!muerto && medir(false)) { ponTexturas(); pintar(); despierta(); } }).observe(o.piezas[0].img);
    cv.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); quitar(); });

    o.caja.appendChild(cv);
    if (!medir(!!o.caer)) { cv.remove(); return null; }
    pintar(); o.marca.classList.add('con-tela');
    if (!o.caer) telas.forEach(function (t, n) { t.viento(t.w * 0.008, -t.w * (0.022 + 0.006 * (n % 3))); });
    despierta();
    // otra vuelta del globo: se recogen en el palo y se sueltan al llegar
    return { quitar: quitar,
      recoge: function () { if (muerto) return; telas.forEach(function (t) { t.w = 0; t.espera = 1e9; }); medir.firma = ''; medir(true); ponTexturas(); pintar(); },
      suelta: function () { if (muerto) return; telas.forEach(function (t, n) { t.espera = o.turno ? o.turno(n) : n * 0.075; }); despierta(); } };
    }
  }

  // primero, la página: la tela empieza con todo cargado y un respiro, para no retrasar la foto principal
  var cargada = new Promise(function (ok) { var ya = function () { (window.requestIdleCallback || setTimeout)(ok, window.requestIdleCallback ? { timeout: 600 } : 120); }; if (document.readyState === 'complete') ya(); else addEventListener('load', ya, { once: true }); });
  function listas(imgs) { return cargada.then(function () { return Promise.all(imgs.map(function (i) { return i.complete && i.naturalWidth ? 0 : i.decode(); }).concat(document.fonts ? document.fonts.load('400 24px Karantina', 'SEVILLA') : 0)); }); }

  // Portada: las ocho. La primera vez, cuando el globo ha llegado a Andalucía, caen de su barra una tras otra
  var fila = document.querySelector('.oc-portada .oc-colg-row');
  if (fila) {
    var portada = fila.closest('.oc-portada'), caer = html.classList.contains('oc-entrando') || !!document.querySelector('.oc-globo'), piezas = [].map.call(fila.querySelectorAll('.oc-colg'), function (a) { return { img: a.querySelector('img'), nombre: a.querySelector('.oc-colg-name') }; });
    // caen en el orden en que se encienden las capitales en el globo, de oeste a este
    var ORDEN = ['huelva', 'sevilla', 'cadiz', 'cordoba', 'malaga', 'jaen', 'granada', 'almeria'], colgs = fila.querySelectorAll('.oc-colg'), turno = function (n) { var s = colgs[n].getAttribute('data-colg'); return 0.09 * Math.max(0, ORDEN.indexOf(s)); };
    // si van a caer, no se ven colgadas antes (con tope: pase lo que pase, a los 12 s están)
    var fuera = function () { portada.classList.remove('tela-espera'); }; if (caer) { portada.classList.add('tela-espera'); setTimeout(function tope() { if (document.querySelector('.oc-globo')) setTimeout(tope, 1500); else fuera(); }, 12000); }
    listas(piezas.map(function (p) { return p.img; })).then(function espera() {
      if (html.classList.contains('oc-entrando') || document.querySelector('.oc-globo')) return void setTimeout(espera, 60);
      if (portada.classList.contains('is-ciudad')) return void setTimeout(espera, 600);
      return Promise.resolve(montar({ caja: portada, zona: fila, marca: portada, piezas: piezas, caer: caer, turno: turno })).then(function (g) { fuera(); if (g) document.addEventListener('oc-globo', function (e) { if (e.detail === 'empieza') g.recoge(); else g.suelta(); }); }, fuera);
    }).catch(fuera);
  }
  // Capital: la suya, que cuelga de lo alto de la foto
  var cab = document.querySelector('.oc-caphero.es-inmersiva'), una = cab && cab.querySelector('.oc-caphero-colg');
  if (una) {
    // si va a caer, no se ve colgada antes; si la página tarda, se queda colgada y solo la mueve la brisa
    var puesta = function () { cab.classList.remove('tela-espera'); }, cae = scrollY < 80; if (cae) { cab.classList.add('tela-espera'); setTimeout(function () { cae = false; puesta(); }, 2200); }
    listas([una]).then(function () { return montar({ caja: cab, zona: cab, marca: cab, piezas: [{ img: una }], caer: cae, margen: 90 }); }).then(puesta).catch(puesta);
  }

  // ---------- fichas: la luz de la vela sigue al puntero sobre las imágenes ----------
  var alt = document.querySelector('.fx-hero.has-media');
  if (alt && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var marco = alt.querySelector('.oc-diptico-par, .oc-diptico.is-juntos, .oc-figure:not(.is-escudo)');
    if (marco) {
      var L = { x: 50, y: 30, tx: 50, ty: 30 }, rf = 0;
      var anda = function () { rf = 0; L.x += (L.tx - L.x) * 0.12; L.y += (L.ty - L.y) * 0.12; alt.style.setProperty('--vx', L.x.toFixed(2) + '%'); alt.style.setProperty('--vy', L.y.toFixed(2) + '%'); if (Math.abs(L.tx - L.x) + Math.abs(L.ty - L.y) > 0.1) rf = requestAnimationFrame(anda); };
      alt.addEventListener('pointermove', function (e) { var r = marco.getBoundingClientRect(); L.tx = Math.max(-20, Math.min(120, (e.clientX - r.left) / r.width * 100)); L.ty = Math.max(-20, Math.min(120, (e.clientY - r.top) / r.height * 100)); if (!rf) rf = requestAnimationFrame(anda); }, { passive: true });
      alt.addEventListener('pointerleave', function () { L.tx = 50; L.ty = 30; if (!rf) rf = requestAnimationFrame(anda); });
    }
  }
})();
