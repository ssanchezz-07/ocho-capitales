// Ocho Capitales · entrada de la portada: el globo «Terciopelo y oro» (elegido por Pablo, 26-oct; el mismo del vídeo de marketing).
// Globo iluminado por la luz de una vela (un lado en sombra), tierra fundida sin fronteras con la costa en hilo de oro, España con
// su galón y un aura cálida. Gira hasta España y baja sin cortes hasta Andalucía; al llegar, cada provincia se tiñe de su color de
// oeste a este, se enciende su capital y el globo se funde con el mapa de la portada, que está debajo en el mismo sitio.
// Desde el 22-dic-2026 (Pablo: «más impresionante») el cuerpo del globo se pinta con WebGL propio, sin librerías: terciopelo con luz de
// amanecer, la vela de Andalucía encendida desde el primer instante, humo de incienso en la bajada, el suelo inclinado como desde el
// aire y, al llegar, un hilo de oro que sube de cada capital y suelta su colgadura (tela.js). Las líneas siguen en SVG, nítidas, y
// sin WebGL se ve el globo de siempre.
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
  var FRAG = '#extension GL_EXT_shader_texture_lod : enable\nprecision highp float;uniform vec2 res,cen,ver;uniform float k,t,dpr,sale,humo,vela,cerca,alba,sol,pav,onda,hay;uniform vec2 geo;uniform sampler2D mundo,zona,alt1,alt2,luz1,luz2;uniform vec4 caja;uniform vec2 lod;' +
    // el desenfoque se elige a mano: si no, cerca del polo la tierra saldría borrosa y en anillos
    '\n#ifdef GL_EXT_shader_texture_lod\n#define TX(s,u,b,l) texture2DLodEXT(s,u,max(0.0,l)+b)\n#else\n#define TX(s,u,b,l) texture2D(s,u,b)\n#endif\n' +
    'float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}' +
    'float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float nube(vec2 p){float a=.5,s=0.0;for(int i=0;i<5;i++){s+=a*ru(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}' +
    'float tierra(vec2 ll,float b){vec2 u=vec2(ll.x/360.0+.5,.5-ll.y/180.0);float g=TX(mundo,u,b,lod.x).r;vec2 z=vec2((ll.x-caja.x)/(caja.z-caja.x),(caja.w-ll.y)/(caja.w-caja.y));' +
    'vec2 q=smoothstep(vec2(0.0),vec2(.12),z)*smoothstep(vec2(0.0),vec2(.12),1.0-z);return mix(g,TX(zona,z,b,lod.y).r,q.x*q.y*smoothstep(1.2,3.0,cerca));}' +
    // altura del terreno y luces de las ciudades: el mundo y, de cerca, la zona de España, más fina
    'float dos(sampler2D A,sampler2D B,vec2 ll,float b){float g=TX(A,vec2(ll.x/360.0+.5,.5-ll.y/180.0),b,lod.x).r;vec2 z=vec2((ll.x-caja.x)/(caja.z-caja.x),(caja.w-ll.y)/(caja.w-caja.y));vec2 q=smoothstep(vec2(0.0),vec2(.1),z)*smoothstep(vec2(0.0),vec2(.1),1.0-z);return mix(g,TX(B,z,b,lod.y).r,q.x*q.y*smoothstep(1.0,2.4,cerca));}' +
    'void main(){vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;vec2 p=(f-cen)/k;p.y=-p.y;float r=length(p);vec3 L=normalize(vec3(mix(.98,-.42,alba),mix(.30,.62,alba),mix(-.34,.72,alba)));vec4 o=vec4(0.0);' +
    'if(r<1.0){vec3 n=vec3(p,sqrt(1.0-r*r));float s=sin(geo.y),c=cos(geo.y);float Y=n.y*c+n.z*s,Z=n.z*c-n.y*s;vec2 ll=vec2(geo.x+degrees(atan(n.x,Z)),degrees(asin(clamp(Y,-1.0,1.0))));' +
    // relieve: la orilla sube como un bordado con relleno
    'float m=smoothstep(.35,.65,tierra(ll,0.0)),bl=tierra(ll,3.6);float e=2.2/(1.0+cerca*1.4);vec2 g=vec2(tierra(ll+vec2(e,0),2.4)-tierra(ll-vec2(e,0),2.4),tierra(ll+vec2(0,e),2.4)-tierra(ll-vec2(0,e),2.4));' +
    'float polo=1.0-smoothstep(70.0,84.0,abs(ll.y));g*=polo;float eh=mix(.34,.05,smoothstep(1.0,3.4,cerca));float h0=dos(alt1,alt2,ll,0.0);vec2 gh=vec2(dos(alt1,alt2,ll+vec2(eh,0),0.0)-dos(alt1,alt2,ll-vec2(eh,0),0.0),dos(alt1,alt2,ll+vec2(0,eh),0.0)-dos(alt1,alt2,ll-vec2(0,eh),0.0))*hay*polo;vec3 N=normalize(n-vec3(g,0.0)*.45*m-vec3(gh,0.0)*3.4*m);float d=dot(N,L),dif=smoothstep(-.12,1.0,d);' +
    'float pelo=.86+.28*ru(ll*vec2(5.5,7.0)*(1.0+cerca*.5))*(.6+.4*h(floor(f*dpr)));float filo=pow(1.0-n.z,2.4);' +
    'vec3 mar=vec3(.045,.018,.085)+vec3(.12,.055,.21)*dif+vec3(1.0,.78,.5)*pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.0),26.0)*.16;' +
    'vec3 tie=vec3(.105,.045,.165)*pelo+vec3(.275,.125,.405)*dif*pelo+vec3(.50,.28,.68)*filo*smoothstep(-.1,.5,d)*.5;' +
    'float cima=smoothstep(.34,.95,h0)*hay;tie=tie*(1.0-.22*smoothstep(.0,.3,length(gh)))+vec3(1.0,.72,.42)*pow(max(dot(N,normalize(L+vec3(0,0,1))),0.0),7.0)*(.05+.42*cima)*smoothstep(-.1,.5,d+.2);' +
    'vec3 col=mix(mar,tie,m);' +
    // las ciudades, encendidas: brasas de oro que se ven de noche y no se apagan del todo al amanecer
    'float lu=dos(luz1,luz2,ll,0.0)*hay,lb=dos(luz1,luz2,ll,2.6)*hay;float noche=1.0-.62*smoothstep(-.05,.75,d);float ce=noche*(.9+.1*sin(t*5.0+h(floor(ll*3.0))*40.0));col=mix(col,vec3(.95,.46,.12),min(.7,lb*1.5*ce));col=mix(col,vec3(1.0,.80,.40),min(1.0,pow(lu,1.1)*1.9*ce));col+=vec3(1.0,.85,.5)*pow(lu,3.0)*.6*ce;' +
    // velo de nubes finas alrededor del planeta
    'float lejos=1.0-smoothstep(.55,1.5,cerca);if(lejos>.01){float nb=smoothstep(.50,.82,nube(vec2(ll.x*.055+t*.05,ll.y*.095)+nube(ll*.03)*1.4));col=mix(col,vec3(.17,.10,.24)+vec3(.80,.60,.62)*smoothstep(-.1,.8,dot(n,L)),nb*.42*lejos*polo);}' +
    // la costa: resplandor de oro donde le da la luz, y un rescoldo donde no
    'float orilla=bl*(1.0-bl)*4.0*polo;col+=vec3(1.0,.70,.30)*orilla*orilla*(.06+.36*dif)*(1.0-.55*smoothstep(3.0,9.0,cerca));' +
    'col+=mix(vec3(.42,.20,.75),vec3(1.0,.66,.34),smoothstep(.0,.8,dot(n,L)+.25))*filo*smoothstep(-.35,.45,dot(n,L))*1.15;' +
    'float borde=smoothstep(1.0,1.0-1.6/k,r);o=vec4(col*borde,borde)*sale;}' +
    // el aire: un anillo fino encendido por el lado del amanecer
    'if(r>=1.0-1.6/k){float x=(r-1.0)*max(1.0,1.0)/.055,lado=smoothstep(-.55,.95,dot(p/r,normalize(L.xy)));vec3 a=vec3(1.0,.72,.40)*exp(-x*2.6)*lado*1.1+vec3(.46,.24,.80)*exp(-x*.75)*(.12+.5*lado);' +
    'o.rgb+=a*sale*(1.0-o.a);o.a=max(o.a,min(1.0,max(a.r,a.b))*sale*.6);}' +
    // el sol que asoma por el borde: destello, rayos y una raya de luz
    'if(sol>.003){vec2 s=normalize(L.xy)*1.0,q=p-s;float ds=length(q),an=atan(q.y,q.x);float ray=.72+.28*sin(an*9.0+t*.7)*sin(an*5.0-t*.5);vec3 fl=vec3(1.0,.93,.78)*exp(-ds*ds*170.0)*1.5+vec3(1.0,.74,.40)*exp(-ds*7.5)*.75*ray+vec3(1.0,.60,.34)*exp(-abs(dot(q,normalize(L.xy)))*30.0)*exp(-ds*2.6)*.55+vec3(.62,.32,.85)*exp(-ds*2.6)*.22;o.rgb+=fl*sol;}' +
    // la onda que echa la vela al encender la tierra
    'if(onda>0.0&&onda<1.0){float R=onda*min(res.x,res.y)/dpr*.62,dr=length(f-ver)-R;float an=exp(-dr*dr/90.0)+.35*exp(-max(-dr,0.0)/46.0)*step(dr,0.0);o.rgb+=vec3(1.0,.70,.32)*an*(1.0-onda)*.62;}' +
    // la vela de Andalucía
    'float dv=length(f-ver),ti=.9+.1*sin(t*11.0)*sin(t*7.3+1.0);float ll2=vela*ti;o.rgb=mix(o.rgb,vec3(1.0,.52,.14),min(.8,exp(-dv/38.0)*.42*ll2));o.rgb=mix(o.rgb,vec3(1.0,.76,.34),min(1.0,exp(-dv/9.0)*.9*ll2));o.rgb=mix(o.rgb,vec3(1.0,.96,.82),min(1.0,exp(-dv*dv/9.0)*1.3*ll2));' +
    // incienso: dos velos que crecen al cruzarlos
    'if(humo>.003){vec2 q=(f-ver)/min(res.x,res.y)*dpr;for(int j=0;j<2;j++){float fa=fract(t*.62+float(j)*.5),z=mix(4.6,.55,fa);float v=nube(q*z+vec2(float(j)*7.3,t*.12));v=smoothstep(.42,.86,v)*sin(fa*3.14159)*humo;' +
    'vec3 cv=mix(vec3(.50,.36,.68),vec3(1.0,.82,.58),clamp(1.0-length(q)*1.5,0.0,1.0));o.rgb=mix(o.rgb,cv,v*.62);o.a=max(o.a,v*.62);}}' +
    // pavesas de oro que pasan junto a la cámara
    'if(pav>.003){vec2 q=(f-ver)/min(res.x,res.y)*dpr;for(int j=0;j<3;j++){float fa=fract(t*.55+float(j)*.3333),z=mix(11.0,1.1,fa*fa);vec2 c=q*z+float(j)*17.0,i=floor(c);vec2 az=vec2(h(i),h(i+7.7));vec2 e=fract(c)-.2-.6*az;float br=exp(-dot(e,e)*mix(2600.0,520.0,fa))*step(.55,h(i+3.3))*sin(fa*3.14159);o.rgb+=vec3(1.0,.76,.38)*br*pav;}}' +
    'o.a=clamp(max(o.a,max(o.r,max(o.g,o.b))),0.0,1.0);gl_FragColor=o;}';
  // sin tarjeta gráfica (WebGL por programa) se quedaría todo a tirones: ahí, lo de siempre
  function sinGrafica(gl) { var x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); }
  function cuerpo(cv, d3, M, relieve) {
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true }); if (!gl || sinGrafica(gl)) return null; gl.getExtension('EXT_shader_texture_lod');
    function sh(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var a = sh(gl.VERTEX_SHADER, VERT), b = sh(gl.FRAGMENT_SHADER, FRAG), pr = gl.createProgram(); if (!a || !b) return null;
    gl.attachShader(pr, a); gl.attachShader(pr, b); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); var ap = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    // la tierra, dibujada en un mapa plano: el mundo entero y, más fina, la zona de España
    var CAJA = [-12, 33, 6, 46];
    function subir(n, c) {
      gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    function mapa(n, w, h, geo, escala, tx, ty) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath();
      var pm = d3.geoEquirectangular().scale(escala[0] / R0).translate([0, 0]).precision(0), rp = d3.geoPath(pm, x); x.setTransform(1, 0, 0, escala[1] / escala[0], tx, ty); geo.forEach(function (g) { rp(g); }); x.fill('evenodd');
      subir(n, c);
    }
    mapa(0, 2048, 1024, [M.tierra110], [2048 / 360, 1024 / 180], 1024, 512);
    function plano(n, img, mitad) {
      var c = document.createElement('canvas'), w = img ? img.naturalWidth : 2, h = img ? img.naturalHeight / 2 : 2; c.width = w; c.height = h; var x = c.getContext('2d'); if (img) x.drawImage(img, 0, mitad * h, w, h, 0, 0, w, h); subir(n, c);
    }
    for (var j = 0; j < 4; j++) plano(2 + j, null, 0);
    var hay = 0, llega = relieve ? Promise.all(relieve.map(function (src) { return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = ko; im.src = src; }); })).then(function (I) { plano(2, I[0], 0); plano(3, I[1], 0); plano(4, I[0], 1); plano(5, I[1], 1); hay = 1; }).catch(function () { }) : Promise.resolve();
    var ex = 1024 / (CAJA[2] - CAJA[0]), ey = 1024 / (CAJA[3] - CAJA[1]); mapa(1, 1024, 1024, [M.tierra50], [ex, ey], -CAJA[0] * ex, CAJA[3] * ey);
    var U = {}; ['res', 'cen', 'ver', 'k', 't', 'dpr', 'sale', 'humo', 'vela', 'cerca', 'alba', 'sol', 'pav', 'onda', 'hay', 'geo', 'mundo', 'zona', 'alt1', 'alt2', 'luz1', 'luz2', 'caja', 'lod'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.uniform1i(U.mundo, 0); gl.uniform1i(U.zona, 1); gl.uniform1i(U.alt1, 2); gl.uniform1i(U.alt2, 3); gl.uniform1i(U.luz1, 4); gl.uniform1i(U.luz2, 5); gl.uniform4f(U.caja, CAJA[0], CAJA[1], CAJA[2], CAJA[3]);
    var dibuja = function (v) {
      v.hay = hay; var w = Math.round(v.w * v.dpr), h = Math.round(v.h * v.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(U.res, w, h); gl.uniform2f(U.cen, v.cx, v.cy); gl.uniform2f(U.ver, v.vx, v.vy); gl.uniform2f(U.geo, v.lon, v.lat * R0); var gp = v.k * v.dpr * R0; gl.uniform2f(U.lod, Math.log2(2048 / 360 / gp), Math.log2(1024 / (CAJA[2] - CAJA[0]) / gp));
      ['k', 't', 'dpr', 'sale', 'humo', 'vela', 'cerca', 'alba', 'sol', 'pav', 'onda', 'hay'].forEach(function (n) { gl.uniform1f(U[n], v[n]); });
      // mientras no se inclina, solo se pinta lo que cabe en la pantalla
      if (v.recorte) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(v.recorte[0] * v.dpr), Math.floor(v.recorte[1] * v.dpr), Math.ceil(v.recorte[2] * v.dpr) + 1, Math.ceil(v.recorte[3] * v.dpr) + 1); } else gl.disable(gl.SCISSOR_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    dibuja.llega = llega; return dibuja;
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
    document.documentElement.classList.remove('oc-entrando'); // la capa del HTML deja paso al globo, con el mismo cielo
    var hecho = false, raf = 0, rafH = 0, T = 0, avisa = function (n) { document.dispatchEvent(new CustomEvent('oc-globo', { detail: n })); };
    if (!o.quieto) avisa('empieza');
    function acabar() {
      if (hecho) return; hecho = true; cancelAnimationFrame(raf);
      capa.style.pointerEvents = 'none'; // mientras se funde ya no se come ningún toque
      capa.style.transition = 'opacity .3s ease'; capa.style.opacity = '0'; saltar.remove();
      document.removeEventListener('keydown', tecla);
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
      var pinta = null; try { pinta = cuerpo(cv, d3, M, o.relieve); } catch (e) { } if (pinta) { capa.classList.add('con-cuerpo'); provs.forEach(function (p) { p.e.style.fill = '#f0d79c'; }); } else cv.remove();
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
      var calidad = 1, DUR = 6300, vela = datos.caps && caps.length ? [-4.9, 37.4] : null;
      function cuadro(t) {
        var m = Math.min(W, H), k0 = m * (pinta && H > W ? 0.43 : 0.36), a = sine(cl(t / 3400)), kb = cl((t - 900) / 3900), b = pinta ? (kb < 0.6 ? 0.62 * Math.pow(kb / 0.6, 2.5) : 0.62 + 0.38 * (1 - Math.pow(1 - (kb - 0.6) / 0.4, 4.0761))) : pow2(kb);
        var l0 = pinta ? 24 : 35, f0 = pinta ? 17 : 22, lon = l0 + (dest.lon - l0) * a, lat = f0 + (dest.lat - f0) * a, k = k0 * Math.pow(dest.k / k0, b) * (pinta ? 0.92 + 0.08 * suave(0, 1200, t) : 1);
        proy.rotate([-lon, -lat]).scale(k).translate([W / 2 + (dest.x - W / 2) * b, H * 0.47 + (dest.y - H * 0.47) * b]);
        var esf = ruta(esfera), cerca = k / m;
        n.aura.setAttribute('d', esf); n.aura2.setAttribute('d', esf); n.mar.setAttribute('d', esf);
        // sin saltos: la costa de 1:110m se funde poco a poco con la de 1:50m, y al llegar la tierra deja paso a las provincias,
        // que son las mismas del mapa de la portada (el fundido final no cambia ninguna forma)
        var a5 = cl((cerca - 2) / 2.2), sale = pinta ? 1 - cl((t - 5700) / 600) : 1 - cl((t - 4700) / 900);
        n.tierra.setAttribute('d', a5 < 1 ? ruta(M.tierra110) : ''); n.tierra5.setAttribute('d', a5 > 0 ? ruta(M.tierra50) : ''); n.espana.setAttribute('d', ruta(M.espana));
        n.tierra.style.opacity = ((1 - a5) * sale).toFixed(3); n.tierra5.style.opacity = (a5 * sale).toFixed(3); n.espana.style.opacity = sale.toFixed(3);
        n.sombra.setAttribute('d', cerca < 4.5 ? esf : ''); n.sombra.style.opacity = 1 - cl((cerca - 2.5) / 2);
        n.galon.setAttribute('d', cerca > 5 ? ruta(M.espana) : ''); n.galon.style.opacity = (cl((cerca - 5) / 3) * sale).toFixed(3);
        var vp = cerca > 6; provs.forEach(function (p) { p.e.setAttribute('d', vp ? ruta(p.f) : ''); p.e.style.strokeOpacity = (cl((cerca - 6) / 2) * (pinta ? 1 - cl((t - 5300) / 700) : 1)).toFixed(3); });
        caps.forEach(function (c) { var q = proy(c.ll); c.g.setAttribute('transform', 'translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')'); });
        if (pinta) {
          // el suelo se inclina en plena bajada, como desde el aire, y se endereza al llegar (el último cuadro es el mapa, plano)
          var tl = suave(2500, 3700, t) * (1 - suave(3900, 5100, t)), qv = vela && proy(vela), MA = 0.22;
          vuelo.style.transformOrigin = ((dest.x / W + MA) / (1 + 2 * MA) * 100).toFixed(2) + '% ' + ((dest.y / H + MA) / (1 + 2 * MA) * 100).toFixed(2) + '%';
          vuelo.style.transform = tl > 0.001 ? 'perspective(' + Math.round(m * 1.7) + 'px) rotateX(' + (46 * tl).toFixed(2) + 'deg) scale(' + (1 + 0.12 * tl).toFixed(3) + ')' : 'none';
          vuelo.classList.toggle('es-inclinado', tl > 0.001);
          pinta({ w: W * (1 + 2 * MA), h: H * (1 + 2 * MA), dpr: calidad * Math.min(devicePixelRatio || 1, W > 900 ? 1 : 1.5), cx: proy.translate()[0] + W * MA, cy: proy.translate()[1] + H * MA, vx: (qv ? qv[0] : -999) + W * MA, vy: (qv ? qv[1] : -999) + H * MA,
            k: k, t: t / 1000, sale: sale, humo: suave(2500, 3300, t) * (1 - suave(3700, 4600, t)), vela: suave(250, 900, t) * (1 - suave(4300, 4800, t)) * (1 + 0.8 * suave(1500, 3600, t)), cerca: cerca, lon: lon, lat: lat, alba: sine(cl((t - 700) / 3900)) * 0.9 * (1 - 0.75 * suave(4200, 5400, t)), sol: suave(500, 1300, t) * (1 - suave(1500, 2700, t)), pav: suave(1700, 2500, t) * (1 - suave(4000, 4900, t)), onda: cl((t - 3950) / 1150), recorte: tl > 0.001 ? null : [W * MA, H * MA, W, H] });
          if (!o.quieto) hilar(t);
        }
        // al llegar: las provincias destellan una a una de oeste a este (sin WebGL, se tiñen) y se enciende su capital
        ORDEN.forEach(function (s, i) {
          var k1 = cl((t - 4350 - i * 130) / 450);
          provs.forEach(function (p) { if (p.s === s) p.e.style.fillOpacity = (pinta ? 0.2 * k1 * (1 - cl((t - 4750 - i * 130) / 700)) : 0.82 * k1).toFixed(3); });
          caps.forEach(function (c) { if (c.s === s) c.g.setAttribute('opacity', cl((t - 4450 - i * 130) / 300).toFixed(3)); });
        });
        if (pinta) vuelo.style.opacity = cl(t / 700); else { S.style.transform = 'scale(' + (0.92 + 0.08 * cl(t / 1000)) + ')'; S.style.opacity = cl(t / 700); }
        // al llegar, el mar del globo se va y queda el mismo cielo estrellado de la portada
        n.mar.style.opacity = n.aura.style.opacity = n.aura2.style.opacity = sale.toFixed(3);
        capa.style.opacity = pinta ? 1 - sine(cl((t - 5150) / 1150)) : 1 - cl((t - 5600) / 700);
      }
      // el relieve pesa 170 KB: se le espera un momento; si no llega, el planeta sale liso
      var listo = pinta ? Promise.race([pinta.llega, new Promise(function (ok) { setTimeout(ok, 1500); })]) : Promise.resolve();
      listo.then(function () { if (hecho) return;
      // con «reducir movimiento»: España ya de frente, quieta, y un fundido
      if (o.quieto) { cuadro(3600); S.style.transform = 'none'; S.style.opacity = '1'; capa.style.opacity = '1'; setTimeout(acabar, 1600); return; }
      // si el teléfono no llega, el planeta baja de resolución (nunca de velocidad)
      var t0 = 0, antes = 0, tarde = 0;
      raf = requestAnimationFrame(function anim(ts) { if (!t0) t0 = ts; var t = T = ts - t0; tarde = antes && ts - antes > 30 ? tarde + 1 : Math.max(0, tarde - 1); antes = ts; if (tarde > 5 && calidad > 0.45) { calidad *= 0.7; tarde = 0; } cuadro(t); if (t < DUR) raf = requestAnimationFrame(anim); else { acabar(); if (pinta) rafH = requestAnimationFrame(function sigue(ts) { var t = ts - t0; hilar(t); if (t < 7900) rafH = requestAnimationFrame(sigue); else hilos.remove(); }); } });
      });
    }).catch(acabar);
  };
})();
