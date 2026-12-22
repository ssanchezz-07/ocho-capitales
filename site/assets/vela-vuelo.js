// Ocho Capitales · el vuelo de «Enciende la vela»: de los tejados de una capital a Andalucía vista desde la órbita, sin cortes. WebGL2 a pelo.
// El suelo son 15 mapas de noche centrados en la misma calle, cada uno el doble de grande que el anterior (tools/generar-vuelo.py); cada
// píxel mira a qué punto de la Tierra (redonda) apunta y coge el mapa que le toca. Encima, las casas y farolas de alrededor. La cámara se
// aleja siempre en línea recta y termina justo donde se hizo la vista final (tools/generar-orbita.py), así que encajan una sobre otra.
(function () {
  'use strict';
  var R = 6371, N = 15, L = 1024;
  // dónde acaba la cámara, en km al este, norte y arriba de la calle (O), hacia dónde mira (F), su arriba (U), su derecha (D) y media altura
  // de lo que abarca (T): 13 números para la vista vertical y otros 13 para la apaisada, al principio de vuelo-CAPITAL.bin
  function camaras(b) { var f = new Float32Array(b, 0, 26), g = function (n) { return { O: [f[n], f[n + 1], f[n + 2]], F: [f[n + 3], f[n + 4], f[n + 5]], U: [f[n + 6], f[n + 7], f[n + 8]], D: [f[n + 9], f[n + 10], f[n + 11]], T: f[n + 12] }; }; return { m: g(0), pc: g(13) }; }
  var CIELO = 'vec3 cielo(float e,float h){' + // e: seno de la altura sobre el horizonte
    'float s=smoothstep(.3,3.7,log(1.+h)/2.303*1.5);vec3 b=mix(vec3(.140,.138,.180),vec3(.092,.134,.196),smoothstep(-.02,.30,e));b=mix(b,vec3(.072,.108,.168),smoothstep(.3,.8,e));return mix(b,vec3(.012,.008,.028),s);}';
  var SUELO_V = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var SUELO_F = '#version 300 es\nprecision highp float;precision highp sampler2DArray;uniform sampler2DArray m;uniform vec3 O,F,U,D,up;uniform vec4 v;uniform float h,g,n;out vec4 o;const float R=6371.;' + CIELO +
    'float az(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}' +
    'vec3 capa(float i,vec2 q,vec2 dx,vec2 dy){float H=.25*exp2(i);vec2 k=vec2(q.x,-q.y)/(2.*H)+.5;return textureGrad(m,vec3(k,i),vec2(dx.x,-dx.y)/(2.*H),vec2(dy.x,-dy.y)/(2.*H)).rgb;}' +
    'void main(){vec2 s=vec2(gl_FragCoord.x-v.x,gl_FragCoord.y-v.y)/v.z;vec3 d=normalize(F+s.x*D+s.y*U);float z=dot(d,up),a=1./(2.*(R+h)),c=h*(2.*R+h)*a,w=z*z-4.*a*c;' +
    'vec3 b=cielo(z+sqrt(4.*a*c),h);float esp=smoothstep(8.,150.,h);' +
    // el aire visto de canto: una línea de luz sobre el borde de la Tierra
    'float dm=z<0.?sqrt(max((R+h)*(R+h)*(1.-z*z),0.))-R:h;if(esp>0.){float t=max(dm,0.);b+=esp*(exp(-t/26.)*vec3(.26,.24,.66)*.50+exp(-pow((t-86.)/17.,2.))*vec3(.62,.44,.26)*.12+exp(-t/95.)*vec3(.12,.08,.26)*.45);}' +
    'float ho=1.;vec3 col=b;if(w>0.&&z<0.){float t=2.*c/(-z+sqrt(w));vec3 P=O+d*t;vec2 q=R*P.xy/(P.z+R);vec2 dx=dFdx(q),dy=dFdy(q);float r=max(abs(q.x),abs(q.y)),pie=t/v.z;' +
    'float l=clamp(max(log2(pie*' + (L / 2).toFixed(1) + '*1.05/.25),log2(max(r,1e-4)/.25)+.03),0.,14.),i=floor(l),f=l-i;float H=.25*exp2(i);f=max(f,smoothstep(.86,.99,r/H));' +
    'vec3 s0=capa(i,q,dx,dy),s1=capa(min(i+1.,14.),q,dx,dy);col=mix(s0,s1,f);' +
    // de noche, la ciudad lejana se pierde en su propia neblina; desde arriba se ve limpia
    'float ni=(1.-exp(-t/(5.+h*7.)))*(1.-smoothstep(3.,60.,h));col=mix(col,vec3(.140,.138,.180),ni*.82);' +
    'float mi=clamp(-dot(d,normalize(P+vec3(0.,0.,R))),0.,1.);col*=mix(1.,.40+.60*exp(-max(t-500.,0.)/1500.),esp);col+=esp*exp(-mi/.16)*.30*vec3(.30,.27,.72);' +
    'col=mix(col,b,(1.-esp)*smoothstep(mix(.075,.02,smoothstep(.1,6.,h)),0.,sqrt(w)));}' +
    'o=vec4(col+(az(gl_FragCoord.xy+n)-.5)*.010,1.);}';
  var CASA_V = '#version 300 es\nprecision highp float;precision highp sampler2DArray;uniform sampler2DArray m;uniform vec3 O,F,U,D;uniform vec4 v,w;in vec4 p;in vec4 e;out vec3 c;out vec2 u;flat out vec2 ta;out float al;uniform float h;void main(){' +
    'float ra=length(p.xy)*1e-4;al=(1.-smoothstep(.45,1.5,h))*(1.-smoothstep(.62,.98,ra));vec3 P=vec3(p.xy*1e-4,p.z*1e-4)-O;float z=dot(P,F);gl_Position=vec4(dot(P,D)*v.z/w.x+(v.x/w.x-1.)*z,dot(P,U)*v.z/w.y+(v.y/w.y-1.)*z,z*1.0002-.004,z);' +
    'vec2 q=p.xy*1e-4+e.xy*.00004;vec3 l=textureLod(m,vec3(q.x/.5+.5,-q.y/.5+.5,0.),2.5).rgb;float r=max(abs(q.x),abs(q.y));if(r>.24)l=textureLod(m,vec3(q.x+.5,-q.y+.5,1.),1.5).rgb;if(r>.49)l=textureLod(m,vec3(q.x*.5+.5,-q.y*.5+.5,2.),1.).rgb;' +
    'ta=vec2(p.w,e.w/255.);c=l;u=vec2(e.z*.1,p.z*.1);}';
  var CASA_F = '#version 300 es\nprecision highp float;uniform float h;in vec3 c;in vec2 u;flat in vec2 ta;in float al;out vec4 o;float az(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}void main(){' +
    'vec3 b=vec3(.050,.050,.082);if(ta.x>.5){o=vec4(b*(.8+.5*ta.y)+c*.22,al);return;}' + // tejado
    'vec3 k=b*.8+c*vec3(1.05,.92,.8)*(1.35*exp(-u.y/6.)+.20);vec2 g=vec2(u.x/2.9,u.y/3.2),i=floor(g),f=fract(g);float q=az(i+ta.y*91.);' +
    'float ve=step(.30,f.x)*step(f.x,.66)*step(.26,f.y)*step(f.y,.80),su=clamp(1.-fwidth(g.x)*1.6,0.,1.);k*=1.-.35*ve*su;k+=ve*su*step(.86,q)*mix(vec3(.62,.40,.18),vec3(.55,.46,.34),fract(q*37.))*.8;' +
    'o=vec4(k,al);}';
  var FAROL_V = '#version 300 es\nprecision highp float;uniform vec3 O,F,U,D;uniform vec4 v,w;uniform float h;in vec2 p;in vec2 e;out vec3 c;out float s;void main(){vec2 q=p/6000.;float r=dot(q,q);vec3 P=vec3(q,.0055-r/12742.)-O;float z=dot(P,F);' +
    'gl_Position=vec4(dot(P,D)*v.z/w.x+(v.x/w.x-1.)*z,dot(P,U)*v.z/w.y+(v.y/w.y-1.)*z,z*1.0002-.004,z);float t=.0052*v.z/max(z,1e-3),m=w.z*2.6;s=max(t,m);gl_PointSize=min(s,w.z*70.)*2.;' +
    'float a=min(1.,.25+e.x*1.7)*pow(min(1.,t/m),.75)*exp(-z/(5.+h*6.))*(1.-smoothstep(.7,2.6,h))*(1.-smoothstep(9.,19.,r));if(z<.012)a=0.;c=mix(vec3(1.,.60,.24),vec3(1.,.86,.64),e.y)*a;}';
  var FAROL_F = '#version 300 es\nprecision highp float;in vec3 c;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float k=1.-r;o=vec4(c*(exp(-r*34.)*1.25+exp(-r*7.)*.30*k+.05*k*k),0.);}';

  window.ocVuelo = function (lienzo, dirs, bin) {
    var gl = lienzo.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }), S = { listo: false, falla: !gl, n: 0 };
    if (!gl) return S;
    function prog(a, b, at) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); });
      at.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { S.falla = true; S.error = gl.getProgramInfoLog(p); } p.u = {}; return p;
    }
    var pS = prog(SUELO_V, SUELO_F, ['p']), pC = prog(CASA_V, CASA_F, ['p', 'e']), pF = prog(FAROL_V, FAROL_F, ['p', 'e']); if (S.falla) return S;
    var U = function (p, n) { return n in p.u ? p.u[n] : p.u[n] = gl.getUniformLocation(p, n); };
    function malla(L) { // [datos, tipo, cuántos, normalizado]
      var a = gl.createVertexArray(); gl.bindVertexArray(a); L.forEach(function (l, i) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, l[0], gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, l[2], l[1], !!l[3], 0, 0); }); return a;
    }
    var todo = malla([[new Float32Array([-1, -1, 3, -1, -1, 3]), gl.FLOAT, 2]]), casas, nC = 0, farolas, nF = 0;
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, L, L, N);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D_ARRAY, x[0], x[1]); });
    var an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    lienzo.addEventListener('webglcontextlost', function () { S.falla = true; });
    // los mapas se suben de uno en uno, para no dar tirones mientras se mira la vela
    var cola = [], ims = dirs.map(function (d, i) { var m = new Image(); m.decoding = 'async'; m.onload = function () { cola.push([m, i]); }; m.onerror = function () { S.falla = true; }; m.src = d; return m; }), subidos = 0, datos = null, CAM = null;
    fetch(bin).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { datos = b; }).catch(function () { S.falla = true; });
    function levanta(b) {
      CAM = camaras(b); var c = new Uint16Array(b, 104, 2), n = c[0], f = c[1], o = 108, ta = new Uint16Array(b, o, n * 3), pu = 0, i; o += n * 6; for (i = 0; i < n; i++) pu += ta[i * 3];
      var P = new Int16Array(b, o, pu * 2); o += pu * 4; var X = new Int16Array(b, o, f * 2); o += f * 4; var B = new Uint8Array(b, o, f * 2); o += f * 2; var T = new Uint8Array(b, o), a = [], e = [], j = 0, t = 0;
      for (i = 0; i < n; i++) {
        var m = ta[i * 3], h = ta[i * 3 + 1], q = ta[i * 3 + 2], az = Math.floor((i * .618034 % 1) * 255), k, l = 0;
        for (k = 0; k < m; k++) {
          var x0 = P[(j + k) * 2], y0 = P[(j + k) * 2 + 1], g = (k + 1) % m, x1 = P[(j + g) * 2], y1 = P[(j + g) * 2 + 1], d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = Math.round((y1 - y0) / d * 100), ny = Math.round((x0 - x1) / d * 100), l1 = l + d;
          [[x0, y0, 0, l], [x1, y1, 0, l1], [x1, y1, h, l1], [x0, y0, 0, l], [x1, y1, h, l1], [x0, y0, h, l]].forEach(function (v) { a.push(v[0], v[1], v[2], 0); e.push(nx, ny, Math.min(v[3], 32000), az); }); l = l1;
        }
        for (k = 0; k < q * 3; k++) { var w = T[t + k]; a.push(P[(j + w) * 2], P[(j + w) * 2 + 1], h, 1); e.push(0, 0, 0, az); }
        t += q * 3; j += m;
      }
      casas = malla([[new Int16Array(a), gl.SHORT, 4], [new Int16Array(e), gl.SHORT, 4]]); nC = a.length / 4; farolas = malla([[X, gl.SHORT, 2], [B, gl.UNSIGNED_BYTE, 2, true]]); nF = f;
    }
    // una tarea corta cada vez; devuelve si queda algo por hacer
    S.prepara = function () {
      if (S.listo || S.falla) return false;
      if (cola.length) { var c = cola.shift(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, c[1], L, L, 1, gl.RGBA, gl.UNSIGNED_BYTE, c[0]); subidos++; return true; }
      if (datos) { levanta(datos); datos = null; return true; }
      if (subidos === N && nC) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); ims = null; S.listo = true; }
      return true;
    };
    // v: qué cámara; k: de 1e-4 (sobre los tejados) a 1 (en la órbita); sube: cuánto más arriba mira (radianes); r: dónde queda la vista final en la pantalla, en px
    S.pinta = function (v, k, sube, r, dpr) {
      var W = lienzo.width, H = lienzo.height, C = CAM[v], O = C.O.map(function (x) { return x * k; }), z = O[2] + R, m = Math.hypot(O[0], O[1], z), h = (O[0] * O[0] + O[1] * O[1] + O[2] * O[2] + 2 * R * O[2]) / (m + R), up = [O[0] / m, O[1] / m, z / m], cs = Math.cos(sube), sn = Math.sin(sube);
      var F = C.F.map(function (x, i) { return x * cs + C.U[i] * sn; }), Up = C.U.map(function (x, i) { return x * cs - C.F[i] * sn; }), V = [(r.x + r.w / 2) * dpr, H - (r.y + r.h / 2) * dpr, r.h * dpr / 2 / C.T];
      gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
      function usa(p) { gl.useProgram(p); gl.uniform3fv(U(p, 'O'), O); gl.uniform3fv(U(p, 'F'), F); gl.uniform3fv(U(p, 'U'), Up); gl.uniform3fv(U(p, 'D'), C.D); gl.uniform4f(U(p, 'v'), V[0], V[1], V[2], 0); gl.uniform4f(U(p, 'w'), W / 2, H / 2, dpr, 0); gl.uniform1f(U(p, 'h'), h); }
      usa(pS); gl.uniform3fv(U(pS, 'up'), up); gl.uniform1f(U(pS, 'n'), (S.n = (S.n + 7) % 97)); gl.bindVertexArray(todo); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (h < 1.6) { gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); usa(pC); gl.bindVertexArray(casas); gl.drawArrays(gl.TRIANGLES, 0, nC); }
      if (h < 2.7) { usa(pF); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.bindVertexArray(farolas); gl.drawArrays(gl.POINTS, 0, nF); gl.depthMask(true); }
      return h;
    };
    S.suelta = function () { var x = gl.getExtension('WEBGL_lose_context'); gl.deleteTexture(tx); if (x) x.loseContext(); };
    return S;
  };
})();
