// Ocho Capitales · entrada de la portada: el globo «Terciopelo y oro» (elegido por Pablo, 26-oct; el mismo del vídeo de marketing).
// Globo iluminado por la luz de una vela (un lado en sombra), tierra fundida sin fronteras con la costa en hilo de oro, España con
// su galón y un aura cálida. Gira hasta España y baja sin cortes hasta Andalucía; al llegar, cada provincia se tiñe de su color de
// oeste a este, se enciende su capital y el globo se funde con el mapa de la portada, que está debajo en el mismo sitio.
// Desde el 22-dic-2026 (Pablo: «buena definición y luces con sentido») el globo es la Tierra real, pintada con WebGL propio y sin
// librerías: suelo a la luz de la luna y luces de las ciudades de la NASA, las mismas del mapa de la portada. Anochece de este a oeste
// mientras se baja: cada ciudad se enciende cuando le llega la noche, y Andalucía, al llegar la cámara. No hay más luz que el sol y las
// ciudades. Al final, un hilo de oro sube de cada capital y suelta su colgadura (tela.js). Sin WebGL, o si no llegan las imágenes, se ve
// el globo de siempre en SVG.
// Se carga solo en la entrada (site.js), se salta tocando, con «Saltar» o con Escape, y con «reducir movimiento» es una imagen quieta.
// Datos: Natural Earth (dominio público) vía world-atlas (tools/generar-globo.mjs); proyección: d3-geo 3.1.1 (ISC, assets/vendor).
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', R0 = Math.PI / 180;
  function el(t, a, p) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; }
  var cl = function (x) { return Math.max(0, Math.min(1, x)); };
  var sine = function (k) { return -(Math.cos(Math.PI * k) - 1) / 2; }, pow2 = function (k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  // provincias del mapa de la portada (en sus píxeles) → GeoJSON en lon/lat, con el giro de anillo que espera d3
  function provinciaGeo(p, P) {
    var anillos = p.d.split('M').filter(Boolean).map(function (t) { return t.replace(/Z/gi, '').trim().split('L').map(function (q) { var v = q.trim().split(/[ ,]+/).map(Number); return [P.lon0 + (v[0] - P.pad) / P.sx, P.lat1 - (v[1] - P.pad) / P.sy]; }); });
    anillos.forEach(function (r) { var a = r[0], b = r[r.length - 1]; if (a[0] !== b[0] || a[1] !== b[1]) r.push(a); });
    var f = { type: 'Feature', properties: { s: p.s, c: p.c }, geometry: { type: 'MultiPolygon', coordinates: anillos.map(function (r) { return [r]; }) } };
    if (window.d3.geoArea(f) > 2 * Math.PI) f.geometry.coordinates = f.geometry.coordinates.map(function (pol) { return pol.map(function (r) { return r.slice().reverse(); }); });
    return f;
  }
  // ---------- el cuerpo del globo (WebGL) ----------
  // Una esfera en proyección ortográfica, la misma de d3, para que las líneas de oro del SVG caigan encima píxel a píxel
  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  var FRAG = '#extension GL_EXT_shader_texture_lod : enable\nprecision highp float;uniform vec2 res,cen,geo;uniform float k,dpr,sale,llega;uniform vec3 hay,sol,lod;uniform vec4 caja1,caja2;uniform sampler2D s0,s1,s2,l0,l1,l2;' +
    // el desenfoque se elige a mano: si no, cerca del polo la tierra saldría borrosa y en anillos
    '\n#ifdef GL_EXT_shader_texture_lod\n#define TX(s,u,b,l) texture2DLodEXT(s,u,max(0.0,l)+b)\n#else\n#define TX(s,u,b,l) texture2D(s,u,b)\n#endif\n' +
    'float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}' +
    'vec2 en(vec2 ll,vec4 c){return vec2((ll.x-c.x)/(c.z-c.x),(c.w-ll.y)/(c.w-c.y));}' +
    'float pe(vec2 z){vec2 q=smoothstep(vec2(0.0),vec2(.08),z)*smoothstep(vec2(0.0),vec2(.08),1.0-z);return q.x*q.y;}' +
    'void main(){vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;vec2 p=(f-cen)/k;p.y=-p.y;float r=length(p);vec4 o=vec4(0.0);vec2 S=normalize(sol.xy);' +
    'if(r<1.0){vec3 n=vec3(p,sqrt(1.0-r*r));float s=sin(geo.y),c=cos(geo.y);float Y=n.y*c+n.z*s,Z=n.z*c-n.y*s;vec2 ll=vec2(geo.x+degrees(atan(n.x,Z)),degrees(asin(clamp(Y,-1.0,1.0))));ll.x=mod(ll.x+180.0,360.0)-180.0;' +
    // tres planos, cada vez más finos: el mundo, Europa y la península. De cada luz, su punto y sus dos halos
    'vec2 u=vec2(ll.x/360.0+.5,.5-ll.y/180.0),u1=en(ll,caja1),u2=en(ll,caja2);float g=TX(s0,u,0.0,lod.x).r;vec3 lu=vec3(TX(l0,u,0.0,lod.x).r,TX(l0,u,1.6,lod.x).r,TX(l0,u,3.2,lod.x).r);' +
    'float w1=pe(u1)*hay.y,w2=pe(u2)*hay.z;if(w1>0.0&&w2<1.0){g=mix(g,TX(s1,u1,0.0,lod.y).r,w1);lu=mix(lu,vec3(TX(l1,u1,0.0,lod.y).r,TX(l1,u1,1.6,lod.y).r,TX(l1,u1,3.2,lod.y).r),w1);}' +
    'if(w2>0.0){g=mix(g,TX(s2,u2,0.0,lod.z).r,w2);lu=mix(lu,vec3(TX(l2,u2,0.0,lod.z).r,TX(l2,u2,1.6,lod.z).r,TX(l2,u2,3.4,lod.z).r),w2);}' +
    'g*=1.8;float m=smoothstep(.03,.16,g),d=dot(n,sol),dia=smoothstep(-.10,.42,d),noche=1.0-smoothstep(-.13,.05,d),filo=1.0-n.z;' +
    // el suelo: morado de la casa a la luz de la luna; de día, malva claro. El mar, casi negro, con el brillo del sol
    'vec3 col=mix(vec3(.020,.011,.040)+vec3(.085,.062,.165)*dia,vec3(.205,.135,.315)*g*1.12+vec3(.42,.33,.44)*g*dia,m);' +
    'col+=vec3(1.0,.80,.62)*pow(max(dot(reflect(-sol,n),vec3(0,0,1)),0.0),9.0)*.07*(1.0-m)*dia;' +
    // la franja del ocaso
    'col+=vec3(.42,.21,.12)*exp(-pow((d-.05)/.11,2.0))*(.05+.42*m*g);' +
    // las ciudades: brasa alrededor, oro y centro claro, solo donde ya es de noche. Al llegar manda Andalucía, como en el mapa
    'float lejos=smoothstep(-.5,2.4,lod.y),q=mix(1.0,mix(.45,1.0,1.0-smoothstep(2.4,4.6,length((ll-vec2(-4.6,37.4))*vec2(.8,1.25)))),llega);lu=pow(lu,vec3(mix(1.0,.84,lejos)))*mix(1.0,1.3,lejos)*noche*q;' +
    'vec3 ci=vec3(1.0,.56,.20)*lu.z*.75+vec3(1.0,.68,.32)*lu.y*.75+vec3(1.0,.88,.66)*pow(lu.x,1.2)*1.15;col=1.0-(1.0-min(col,1.0))*(1.0-min(ci,1.0));' +
    // el aire, visto de canto
    'col+=mix(vec3(.30,.20,.62),vec3(.78,.58,.80),dia)*pow(filo,3.2)*(.10+.75*smoothstep(-.25,.45,d));' +
    'col+=(h(f*dpr)-.5)/170.0;float borde=smoothstep(1.0,1.0-1.6/k,r);o=vec4(max(col,0.0)*borde,borde)*sale;}' +
    'if(r>=1.0-1.6/k){float x=(r-1.0)/.055,lado=smoothstep(-.45,.75,dot(p/r,sol.xy)+sol.z*.35);vec3 a=vec3(.80,.62,.86)*exp(-x*4.2)*lado*.62+vec3(.36,.24,.70)*exp(-x*1.5)*(.10+.34*lado);o.rgb+=a*sale*(1.0-o.a);o.a=max(o.a,min(1.0,max(a.r,a.b))*sale*.6);}' +
    // el sol, solo mientras cruza el borde: sale de la vista cuando anochece del todo
    'float po=exp(-pow((sol.z+.04)/.17,2.0));if(po>.01){vec2 e=p-S;float ds=length(e);o.rgb+=(vec3(1.0,.95,.86)*exp(-ds*ds*520.0)*1.1+vec3(1.0,.72,.42)*exp(-ds*9.0)*.42+vec3(1.0,.66,.40)*exp(-abs(r-1.0)*46.0)*exp(-ds*3.4)*.5)*po*sale;}' +
    'o.a=clamp(max(o.a,max(o.r,max(o.g,o.b))),0.0,1.0);gl_FragColor=o;}';
  // sin tarjeta gráfica (WebGL por programa) se quedaría todo a tirones: ahí, lo de siempre
  function sinGrafica(gl) { var x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); }
  function cuerpo(cv, d3, M, relieve) {
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true }); if (!gl || sinGrafica(gl)) return null; gl.getExtension('EXT_shader_texture_lod');
    function sh(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var a = sh(gl.VERTEX_SHADER, VERT), b = sh(gl.FRAGMENT_SHADER, FRAG), pr = gl.createProgram(); if (!a || !b) return null;
    gl.attachShader(pr, a); gl.attachShader(pr, b); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    // la Tierra en tres planos lon/lat (tools/generar-globo-noche.py): el mundo es imprescindible; los otros dos entran según llegan
    var CAJAS = [[-180, -90, 180, 90], [-30, 25, 50, 65], [-13, 30, 7, 46]], TAM = [[2048, 1024], [2048, 1024], [2048, 2048]], hay = [0, 0, 0];
    function subir(n, img, mitad, w, h) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; if (img) c.getContext('2d').drawImage(img, 0, mitad * img.naturalHeight / 2, img.naturalWidth, img.naturalHeight / 2, 0, 0, w, h);
      gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    var llegan = (relieve || []).map(function (src, i) {
      subir(i, null, 0, 2, 2); subir(3 + i, null, 0, 2, 2);
      return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { subir(i, im, 0, TAM[i][0], TAM[i][1]); subir(3 + i, im, 1, TAM[i][0], TAM[i][1]); hay[i] = 0.001; ok(); }; im.onerror = ko; im.src = src; });
    });
    llegan.forEach(function (q) { q.catch(function () { }); });
    var U = {}; ['res', 'cen', 'geo', 'k', 'dpr', 'sale', 'llega', 'hay', 'sol', 'lod', 'caja1', 'caja2', 's0', 's1', 's2', 'l0', 'l1', 'l2'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    for (var i = 0; i < 3; i++) { gl.uniform1i(U['s' + i], i); gl.uniform1i(U['l' + i], 3 + i); if (i) gl.uniform4fv(U['caja' + i], CAJAS[i]); }
    var antes = 0;
    var dibuja = function (v) {
      // lo que llega tarde entra fundido; lo que ya estaba al empezar, de golpe
      var paso = antes ? Math.max(0, v.t - antes) / 350 : 1; antes = v.t || 1; hay = hay.map(function (x) { return x ? Math.min(1, x + paso) : 0; });
      var w = Math.round(v.w * v.dpr), h = Math.round(v.h * v.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(U.res, w, h); gl.uniform2f(U.cen, v.cx, v.cy); gl.uniform2f(U.geo, v.lon, v.lat * R0); gl.uniform3fv(U.hay, hay);
      var gp = v.k * v.dpr * R0; gl.uniform3fv(U.lod, CAJAS.map(function (c, i) { return Math.log2(TAM[i][0] / (c[2] - c[0]) / gp); }));
      // el sol, en su sitio de la Tierra: gira con ella
      var a = (v.sol - v.lon) * R0, s = Math.sin(v.lat * R0), c = Math.cos(v.lat * R0), y = Math.sin(5 * R0), z = Math.cos(5 * R0) * Math.cos(a); gl.uniform3f(U.sol, Math.cos(5 * R0) * Math.sin(a), y * c - z * s, z * c + y * s);
      ['k', 'dpr', 'sale', 'llega'].forEach(function (n) { gl.uniform1f(U[n], v[n]); });
      // mientras no se inclina, solo se pinta lo que cabe en la pantalla
      if (v.recorte) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(v.recorte[0] * v.dpr), Math.floor(v.recorte[1] * v.dpr), Math.ceil(v.recorte[2] * v.dpr) + 1, Math.ceil(v.recorte[3] * v.dpr) + 1); } else gl.disable(gl.SCISSOR_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    dibuja.llega = llegan[0] || Promise.reject(); dibuja.lista = Promise.all(llegan.slice(0, 2)); dibuja.lista.catch(function () { }); return dibuja;
  }
  var suave = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  var ORDEN = ['huelva', 'sevilla', 'cadiz', 'cordoba', 'malaga', 'jaen', 'granada', 'almeria'];

  window.OCGlobo = function (o) {
    var datos = o.datos, P = datos.proy, mapaSvg = o.svg, fin = o.alAcabar || function () { };
    var capa = document.createElement('div'); capa.className = 'oc-globo'; capa.setAttribute('aria-hidden', 'true');
    var vuelo = document.createElement('div'); vuelo.className = 'oc-globo-vuelo'; capa.appendChild(vuelo);
    var cv = document.createElement('canvas'); cv.className = 'oc-globo-cuerpo'; vuelo.appendChild(cv);
    var S = el('svg', { 'class': 'oc-globo-svg' }, vuelo);
    var hilos = el('svg', { 'class': 'oc-hilos', 'aria-hidden': 'true' });
    var saltar = document.createElement('button'); saltar.type = 'button'; saltar.className = 'oc-globo-saltar'; saltar.textContent = 'Saltar'; saltar.setAttribute('aria-label', 'Saltar la entrada');
    document.body.appendChild(capa); document.body.appendChild(hilos); document.body.appendChild(saltar);
    // con teclado: mientras el globo tapa la portada, el tabulador se queda en «Saltar»
    function atrapa(e) { if (e.key === 'Tab') { e.preventDefault(); saltar.focus(); } }
    document.addEventListener('keydown', atrapa);
    document.documentElement.classList.remove('oc-entrando'); // la capa del HTML deja paso al globo, con el mismo cielo
    var hecho = false, raf = 0, rafH = 0, T = 0, avisa = function (n) { document.dispatchEvent(new CustomEvent('oc-globo', { detail: n })); };
    if (!o.quieto) avisa('empieza');
    function acabar() {
      if (hecho) return; hecho = true; cancelAnimationFrame(raf);
      capa.style.pointerEvents = 'none'; // mientras se funde ya no se come ningún toque
      capa.style.transition = 'opacity .3s ease'; capa.style.opacity = '0'; saltar.remove();
      document.removeEventListener('keydown', tecla); document.removeEventListener('keydown', atrapa);
      setTimeout(function () { capa.remove(); fin(); avisa('llega'); }, 320);
      if (T < 5600) { cancelAnimationFrame(rafH); hilos.remove(); }
    }
    function tecla(e) { if (e.key === 'Escape') acabar(); }
    // El toque que cierra el globo también vale para la barra de pestañas o la cabecera que haya debajo: un solo toque basta.
    capa.addEventListener('click', function (e) { acabar(); if (window.ocDebajo) window.ocDebajo(e); }); saltar.addEventListener('click', acabar); document.addEventListener('keydown', tecla);

    var cargas = window.d3 && window.d3.geoOrthographic ? Promise.resolve() : script(o.vendor[0]).then(function () { return script(o.vendor[1]); });
    // con mala cobertura nada se queda esperando: si en 8 s no han llegado las piezas, la entrada se cierra y se ve la portada
    var tope = new Promise(function (ok, ko) { setTimeout(ko, 8000); });
    Promise.race([tope, Promise.all([cargas, fetch(o.mundo).then(function (r) { if (!r.ok) throw r.status; return r.json(); })])]).then(function (r) {
      if (hecho) return;
      var d3 = window.d3, M = r[1];
      var defs = el('defs', {}, S);
      var gm = el('radialGradient', { id: 'oc-gl-mar', cx: '.38', cy: '.34', r: '.78' }, defs);
      [['0', '#3b1d58'], ['.65', '#1d0d2e'], ['1', '#0d0616']].forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1] }, gm); });
      // la luz de la vela llega de arriba a la izquierda: el otro lado del globo, en sombra
      var gs = el('radialGradient', { id: 'oc-gl-sombra', cx: '.36', cy: '.32', r: '.82' }, defs);
      [['.45', '#000', '0'], ['1', '#05020a', '.78']].forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }, gs); });
      var n = {}; ['aura', 'aura2', 'mar', 'tierra', 'tierra5', 'espana', 'sombra', 'galon'].forEach(function (k) { n[k] = el('path', { 'class': 'oc-gl-' + k }, S); });
      n.mar.setAttribute('fill', 'url(#oc-gl-mar)'); n.sombra.setAttribute('fill', 'url(#oc-gl-sombra)');
      var gP = el('g', {}, S), gC = el('g', {}, S);
      var provs = datos.prov.map(function (p) { var f = provinciaGeo(p, P), e = el('path', { 'class': 'oc-gl-prov' }, gP); e.style.fill = '#22123a'; e.style.fillOpacity = 0; return { f: f, e: e, s: p.s }; });
      var caps = (datos.caps || []).map(function (c) {
        var ll = [P.lon0 + (c.x / 100 * P.ancho - P.pad) / P.sx, P.lat1 - (c.y / 100 * P.alto - P.pad) / P.sy];
        var g = el('g', { 'class': 'oc-gl-cap', opacity: '0' }, gC); el('circle', { r: '4', fill: '#fff4d6' }, g); return { ll: ll, g: g, s: c.s };
      });
      var proy = d3.geoOrthographic().clipAngle(90).precision(0.3), ruta = d3.geoPath(proy), esfera = { type: 'Sphere' };
      var pinta = null; try { pinta = cuerpo(cv, d3, M, o.relieve); } catch (e) { }
      // un hilo por capital: de su luz al palo de su colgadura
      var cuerdas = [];
      function tender() {
        ORDEN.forEach(function (s, i) {
          var c = caps.filter(function (c) { return c.s === s; })[0], a = document.querySelector('.oc-portada .oc-colg[data-colg="' + s + '"] img'); if (!c || !a) return;
          var r = a.getBoundingClientRect(), q = proy(c.ll), x = r.left + r.width / 2, y = r.top + 4, d = 'M' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + 'C' + q[0].toFixed(1) + ' ' + (q[1] - Math.abs(q[1] - y) * 0.75 - 20).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + Math.abs(q[1] - y) * 0.6 + 40).toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1);
          var h = el('path', { 'class': 'oc-hilo-oro', d: d }, hilos), l = h.getTotalLength(), g = el('circle', { 'class': 'oc-chispa', r: 2.6 }, hilos); h.style.strokeDasharray = l + ' ' + l; h.style.strokeDashoffset = l; g.style.opacity = 0;
          cuerdas.push({ h: h, g: g, l: l, i: i });
        });
      }
      function hilar(t) {
        if (t < 4850) return; if (!cuerdas.length) tender();
        cuerdas.forEach(function (c) {
          var u = cl((t - 4850 - c.i * 120) / (1750 - c.i * 35)), v = 1 - Math.pow(1 - u, 2.6), f = cl((t - 6750 - c.i * 85) / 450), q = c.h.getPointAtLength(c.l * v);
          c.h.style.strokeDashoffset = c.l * (1 - v); c.h.style.opacity = u ? 0.9 * (1 - f) : 0; c.g.setAttribute('cx', q.x); c.g.setAttribute('cy', q.y); c.g.style.opacity = u ? 1 - f : 0; c.g.setAttribute('r', (2.4 + 5 * suave(0.9, 1, u) * (1 - f)).toFixed(2));
        });
      }
      var W, H, dest;
      function medir() {
        W = capa.clientWidth || innerWidth; H = capa.clientHeight || innerHeight; S.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
        // la última imagen de la cámara coincide con el mapa de la portada (misma escala vertical y mismo centro)
        var rc = mapaSvg.getBoundingClientRect();
        dest = { lon: P.lon0 + (P.ancho / 2 - P.pad) / P.sx, lat: P.lat1 - (P.alto / 2 - P.pad) / P.sy, x: rc.left + rc.width / 2, y: rc.top + rc.height / 2, k: P.sy * rc.height / P.alto / R0 };
      }
      medir(); addEventListener('resize', function () { if (!hecho) medir(); });
      var calidad = 1, DUR = 6300;
      function cuadro(t) {
        var m = Math.min(W, H), k0 = m * (pinta && H > W ? 0.43 : 0.36), a = sine(cl(t / 3400)), kb = cl((t - 900) / 3900), b = pinta ? (kb < 0.6 ? 0.62 * Math.pow(kb / 0.6, 2.5) : 0.62 + 0.38 * (1 - Math.pow(1 - (kb - 0.6) / 0.4, 4.0761))) : pow2(kb);
        var l0 = pinta ? 24 : 35, f0 = pinta ? 17 : 22, lon = l0 + (dest.lon - l0) * a, lat = f0 + (dest.lat - f0) * a, k = k0 * Math.pow(dest.k / k0, b) * (pinta ? 0.92 + 0.08 * suave(0, 1200, t) : 1);
        proy.rotate([-lon, -lat]).scale(k).translate([W / 2 + (dest.x - W / 2) * b, H * 0.47 + (dest.y - H * 0.47) * b]);
        var esf = ruta(esfera), cerca = k / m;
        n.aura.setAttribute('d', esf); n.aura2.setAttribute('d', esf); n.mar.setAttribute('d', esf);
        // sin saltos: la costa de 1:110m se funde poco a poco con la de 1:50m, y al llegar la tierra deja paso a las provincias,
        // que son las mismas del mapa de la portada (el fundido final no cambia ninguna forma)
        var a5 = cl((cerca - 2) / 2.2), sale = pinta ? 1 - cl((t - 5700) / 600) : 1 - cl((t - 4700) / 900);
        if (!pinta) {
        n.tierra.setAttribute('d', a5 < 1 ? ruta(M.tierra110) : ''); n.tierra5.setAttribute('d', a5 > 0 ? ruta(M.tierra50) : ''); n.espana.setAttribute('d', ruta(M.espana));
        n.tierra.style.opacity = ((1 - a5) * sale).toFixed(3); n.tierra5.style.opacity = (a5 * sale).toFixed(3); n.espana.style.opacity = sale.toFixed(3);
        n.sombra.setAttribute('d', cerca < 4.5 ? esf : ''); n.sombra.style.opacity = 1 - cl((cerca - 2.5) / 2);
        n.galon.setAttribute('d', cerca > 5 ? ruta(M.espana) : ''); n.galon.style.opacity = (cl((cerca - 5) / 3) * sale).toFixed(3);
        }
        var vp = cerca > 6; provs.forEach(function (p) { p.e.setAttribute('d', vp ? ruta(p.f) : ''); p.e.style.strokeOpacity = (pinta ? 0 : cl((cerca - 6) / 2)).toFixed(3); });
        caps.forEach(function (c) { var q = proy(c.ll); c.g.setAttribute('transform', 'translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')'); });
        if (pinta) {
          // el suelo se inclina en plena bajada, como desde el aire, y se endereza al llegar (el último cuadro es el mapa, plano)
          var tl = suave(2500, 3700, t) * (1 - suave(3900, 5100, t)), MA = 0.22;
          vuelo.style.transformOrigin = ((dest.x / W + MA) / (1 + 2 * MA) * 100).toFixed(2) + '% ' + ((dest.y / H + MA) / (1 + 2 * MA) * 100).toFixed(2) + '%';
          vuelo.style.transform = tl > 0.001 ? 'perspective(' + Math.round(m * 1.7) + 'px) rotateX(' + (46 * tl).toFixed(2) + 'deg) scale(' + (1 + 0.12 * tl).toFixed(3) + ')' : 'none';
          vuelo.classList.toggle('es-inclinado', tl > 0.001);
          pinta({ w: W * (1 + 2 * MA), h: H * (1 + 2 * MA), dpr: calidad * Math.min(devicePixelRatio || 1, W > 900 ? 1.5 : 2), cx: proy.translate()[0] + W * MA, cy: proy.translate()[1] + H * MA, k: k, t: t, lon: lon, lat: lat, sale: sale, llega: suave(3600, 5000, t),
            sol: -38 - 100 * sine(cl((t - 350) / 3000)), recorte: tl > 0.001 ? null : [W * MA, H * MA, W, H] });
          if (!o.quieto) hilar(t);
        }
        // al llegar: se enciende cada capital, de oeste a este (sin WebGL, además se tiñe su provincia)
        ORDEN.forEach(function (s, i) {
          var k1 = cl((t - 4350 - i * 130) / 450);
          provs.forEach(function (p) { if (p.s === s) p.e.style.fillOpacity = (pinta ? 0 : 0.82 * k1).toFixed(3); });
          caps.forEach(function (c) { if (c.s === s) c.g.setAttribute('opacity', cl((t - 4450 - i * 130) / 300).toFixed(3)); });
        });
        if (pinta) vuelo.style.opacity = cl(t / 700); else { S.style.transform = 'scale(' + (0.92 + 0.08 * cl(t / 1000)) + ')'; S.style.opacity = cl(t / 700); }
        // al llegar, el mar del globo se va y queda el mismo cielo estrellado de la portada
        n.mar.style.opacity = n.aura.style.opacity = n.aura2.style.opacity = sale.toFixed(3);
        capa.style.opacity = pinta ? 1 - sine(cl((t - 5150) / 1150)) : 1 - cl((t - 5600) / 700);
      }
      // a las imágenes de la Tierra se les espera un momento; si ni la del mundo ha llegado, el globo de siempre
      var espera = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms, 0); }); }, si = function () { return 1; }, no = function () { return 0; };
      var listo = pinta ? Promise.race([pinta.lista.then(si, no), espera(1500)]).then(function (x) { return x || Promise.race([pinta.llega.then(si, no), espera(1200)]); }) : Promise.resolve(0);
      listo.then(function (hay) { if (hecho) return;
      if (hay) { capa.classList.add('con-cuerpo'); } else { pinta = null; cv.remove(); }
      // con «reducir movimiento»: España ya de frente, quieta, y un fundido
      if (o.quieto) { cuadro(3600); S.style.transform = 'none'; S.style.opacity = '1'; capa.style.opacity = '1'; setTimeout(acabar, 1600); return; }
      // si el teléfono no llega, el planeta baja de resolución (nunca de velocidad); a 30 imágenes por segundo, las del ahorro de batería, no baja
      var t0 = 0, antes = 0, tarde = 0;
      raf = requestAnimationFrame(function anim(ts) { if (!t0) t0 = ts; var t = T = ts - t0; tarde = antes && ts - antes > 40 ? tarde + 1 : Math.max(0, tarde - 1); antes = ts; if (tarde > 5 && calidad > 0.55) { calidad *= 0.7; tarde = 0; } cuadro(t); if (t < DUR) raf = requestAnimationFrame(anim); else { acabar(); if (pinta) rafH = requestAnimationFrame(function sigue(ts) { var t = ts - t0; hilar(t); if (t < 7900) rafH = requestAnimationFrame(sigue); else hilos.remove(); }); } });
      });
    }).catch(acabar);
  };
})();
