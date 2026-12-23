// Ocho Capitales · «Enciende la vela»: el mar de velas. La que se enciende es una entre miles, apagadas; su llama prende a las demás en
// una ola que avanza mientras la cámara retrocede y sube girando, y desde la órbita son las luces de Andalucía. WebGL2 a pelo. Cada vela está donde hay una luz de verdad (tools/generar-velas-mar.py). El suelo es la propia
// vista final, proyectada sobre la Tierra (redonda), y la cámara termina justo donde se hizo: al acabar, encajan píxel a píxel.
(function () {
  'use strict';
  // Medidas en km. CAM: la cámara final desde la vela que se enciende (O: dónde; F, U, D: delante, arriba y derecha; T: media altura de lo que abarca)
  var R = 6371, A = 1.5, ALTO = 7, CAM = {
    m: { O: [-13.0526, -577.8752, 425.4646], F: [.001812, .962973, -.269591], U: [-.001365, .269593, .962973], D: [.999997, -.001377, .001803], T: .753554 },
    pc: { O: [-268.387, -550.3469, 422.4621], F: [.102576, .930036, -.35286], U: [.005332, .354212, .93515], D: [.994711, -.097805, .031374], T: .509525 }
  };
  // ABAJO: dónde acaba el descenso: ante el nazareno (km a su cirio y sitio de su llama en la vista final, en tanto por uno)
  var ABAJO = { m: [30, .64, .72], pc: [37, .70, .76] };
  // Los nazarenos: el primero lleva la vela de la que se partió; detrás, su fila y la de enfrente. En km desde él: a la derecha y hacia el fondo; tamaño, si va
  // mirando al otro lado y cuál es de las tres figuras de la lámina (tools/nazareno/). KM: lo que mide aquí un metro suyo (su cirio es tan grueso como los del mar). NAZ: ancho y alto de cada figura en metros,
  // y de cada una, dónde está la boca del cirio y qué trozo de la lámina ocupa (x, y, ancho, alto)
  var KM = 22, NAZ = { w: .94, h: 1.88, de: [[.4424, .6096, 0, 0, .6667, 1], [.3291, .6093, .6667, 0, .3333, .5], [.5198, .6097, .6667, .5, .3333, .5]] },
    FILAS = [[0, 0, 1, 1, 0], [11, 34, .97, 1, 2], [14, 70, 1.03, 1, 1], [17, 108, .96, 1, 0], [20, 150, 1.01, 1, 2], [-26, 24, 1, -1, 1], [-25, 60, .96, -1, 2], [-23, 97, 1.04, -1, 0], [-21, 136, .99, -1, 1]];
  // GIRO: lo que gira la cámara alrededor de la vela mientras sube (radianes); acaba en cero, de L0 a L1 (logaritmo de los km a la vela)
  var GIRO = { m: 1.05, pc: 1.05 }, L0 = Math.log(9), L1 = Math.log(420), PASOS = 9, giro = function (l) { var x = Math.min(1, Math.max(0, (Math.log(l) - L0) / (L1 - L0))); return 1 - x * x * (3 - 2 * x); };
  var CAB = '#version 300 es\nprecision highp float;uniform vec3 O,F,U,D;uniform vec4 v,w;uniform float k,s;const float R=6371.;' +
    'vec4 pon(vec3 P){vec3 d=P-O;float z=dot(d,F);return vec4(dot(d,D)*v.z/w.x+(v.x/w.x-1.)*z,dot(d,U)*v.z/w.y+(v.y/w.y-1.)*z,z*1.0003-1.2,z);}' +
    'float az(float n){return fract(sin(n*12.9898)*43758.5453);}' +
    // el parpadeo de cada llama: dos senos que no casan, a destiempo de las demás
    'float late(float a,float b){return .5*sin(s*(5.1+a*2.3)+b*40.)+.3*sin(s*(11.3+b*3.)+a*70.)+.2*sin(s*23.+a*90.);}' +
    'uniform float lz,z0;uniform vec4 ru;float claro(vec2 p){float n=length(p),h=ru.x+ru.y*(1.-smoothstep(ru.z,ru.w,log(max(n,1.))));vec2 q=vec2(cos(h),sin(h));float t=dot(p,q),d=abs(p.x*q.y-p.y*q.x);return max(1.-smoothstep(4.4,5.2,length(p)),step(0.,t)*step(t,42.)*(1.-smoothstep(1.9,2.5,d)));}' +   // el claro alrededor de la que se enciende y el pasillo por el que retrocede la cámara: esas velas aparecen después
    // la luz pasa de vela en vela: on, hasta dónde ha llegado (km). frente: cuánto hace que pasó por aquí; no avanza igual por todas partes.
    // luce: cuánto está encendida. llamarada: el golpe de luz al prender
    'uniform float on;float frente(vec2 p){float o=.6*sin(p.x*.023+1.7*sin(p.y*.017))+.4*sin(p.y*.041-p.x*.019+1.3),c=.6*sin(p.x*.31+p.y*.17)+.4*sin(p.y*.43-p.x*.13+2.);return on-length(p)*(1.+.13*o+.08*c*exp(-length(p)/60.));}' +
    'float luce(float x){return smoothstep(0.,1.,x/(.05*on+.8));}float llamarada(float x){return x>0.?luce(x)*exp(-x/(.13*on+2.)):0.;}' +
    'float mengua(){return 1.-.97*smoothstep(.26,.74,k);}' +
    'vec3 pie(vec2 p){vec2 q=p*.05;return vec3(q,sqrt(R*R-dot(q,q))-R);}';
  var SUELO_V = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var SUELO_F = CAB.replace('vec4 pon', 'uniform sampler2D m;uniform vec3 O1,F1,U1,D1;uniform vec4 v1;uniform float h,n;out vec4 o;vec4 pon') +
    'void main(){vec2 c=vec2(gl_FragCoord.x-v.x,gl_FragCoord.y-v.y)/v.z;vec3 d=normalize(F+c.x*D+c.y*U),Z=vec3(0.,0.,R),up=normalize(O+Z);float z=dot(d,up),r=length(O+Z),b=r*z,q=b*b-h*(2.*R+h),fi=1.;' +
    'vec2 e=vec2(c.x/v1.x,c.y/v1.y)*.5+.5;vec3 fin=texture(m,vec2(e.x,1.-e.y)).rgb;float lo=clamp(log(1.+h)/6.1,0.,1.);' + // fin: la vista final tal cual, en esta dirección
    // el cielo: noche cerrada con un resto de luz de velas en el horizonte, que se apaga al subir
    'float dm=sqrt(max(r*r-b*b,0.))-R;float al=max(z+sqrt(max(1.-R*R/(r*r),0.)),0.);vec3 ca=vec3(.012,.008,.028)+vec3(.34,.17,.07)*exp(-al*11.)*smoothstep(4.,60.,on)*(1.-smoothstep(.15,.75,lo))*.45+vec3(.05,.035,.075)*exp(-al*3.2)*(1.-lo);' +
    'float es=smoothstep(.80,.99,lo)*smoothstep(.02,-.02,b/r);ca+=es*(exp(-max(dm,0.)/26.)*vec3(.26,.24,.66)*.5+exp(-pow((dm-86.)/17.,2.))*vec3(.62,.44,.26)*.12);vec3 col=ca;' +
    'if(q>0.&&z<0.){float t=h*(2.*R+h)/(sqrt(q)-b);vec3 P=O+d*t,g=P-O1;float y=dot(g,F1);vec2 u=vec2(dot(g,D1),dot(g,U1))/max(y,1.)/v1.xy*.5+.5;vec3 g0=vec3(.016,.010,.016);' +
    'vec2 bo=smoothstep(vec2(-.02),vec2(.05),u)*smoothstep(vec2(1.02),vec2(.95),u);vec3 su=texture(m,vec2(u.x,1.-u.y)).rgb;float fr=frente(P.xy);su=mix(min(su,vec3(.105,.088,.185))*.82,su,luce(fr))+vec3(.95,.52,.20)*llamarada(fr)*(.10*smoothstep(.066,.10,su.r)+1.3*max(su.r-.12,0.));' +
    'fi=1.-bo.x*bo.y;float ve=smoothstep(.12,.82,k);col=mix(g0,su,ve*bo.x*bo.y);col=mix(col,ca,(1.-exp(-t/(60.+h*9.)))*(1.-ve));}' +
    'col=mix(col,fin,smoothstep(.93,1.,k)*fi);o=vec4(col+(az(dot(gl_FragCoord.xy,vec2(1.,61.7))+n)-.5)*.010,1.);}';
  // cada vela, con su llama, en un solo rectángulo de pie que mira a la cámara; así la de delante tapa a la de detrás
  var VELA_V = CAB + 'uniform float vi,na;in vec2 e;in vec2 p;in vec2 l;out vec2 u,f;out float ap,fr;flat out vec3 t;flat out float nit;flat out vec2 enc;void main(){float a=l.y,b=az(a*7.+p.x*.013+p.y*.0071),yo=step(dot(p,p),.5);vec3 P=pie(p);float fx=frente(P.xy)-(b-.5)*(.10*on+1.2),lu=max(luce(fx),yo),ll=llamarada(fx)*(1.-yo),me=mengua(),z=dot(P-O,F),g=me*A*mix(.86+.30*b,1.,yo),H=ALTO*mix(.60+.38*a,1.,yo);'.replace(/\bA\*/g, A + '*').replace(/ALTO\*/g, ALTO + '.*') +
    'vec2 lado=normalize(vec2(O.y-P.y,P.x-O.x))*-1.;float y=mix(-H,2.3,e.y),x=e.x*.70;' +
    'float px=g*v.z/max(z,.01);ap=smoothstep(.55,1.6,px)*smoothstep(1.2,4.2,z)*(1.-smoothstep(.45,.75,k))*mix(1.,smoothstep(46.,95.,lz),claro(P.xy)*(1.-yo))*(1.-na*yo);P+=normalize(P+vec3(0.,0.,R))*(H*1.5*me+y*g);P.xy+=lado*x*g;gl_Position=ap>0.?pon(P):vec4(2.,2.,2.,1.);' +
    'u=vec2(x*240.+143.4,49.8-y*240.)/vec2(286.,1780.);enc=vec2(lu,ll+(1.-yo)*(1.-lu)*exp(min(fx,0.)/(.10*on+1.5))*.45);float n=late(a,b),q=(.25+.75*lu+.75*ll)*mix(1.05+.55*b,.84+1.0*smoothstep(z0*2.4,z0*5.,z),yo)*(1.+.06*n*(1.-yo));f=vec2(x*(a>.5?1.:-1.),y+.03)/q;f.x+=n*.07*f.y*(1.-yo*(1.-smoothstep(z0*2.4,z0*4.,z)));float ce=exp(-max(z,0.)/14.)*vi*(1.-yo);f.x-=(a>.5?1.:-1.)*(dot(P-O,D)>0.?1.:-1.)*ce*f.y*f.y*.24;f=vec2(.5+f.x*430./240.,(500.-f.y*430.)/560.);' +
    'fr=-y/H;nit=clamp(log2(lz*.62/max(z,.1))*1.7,0.,5.);t=mix(vec3(1.24,1.13,.96),vec3(.98,.88+.05*a,.74+.12*a),1.-yo)*(.92+.05*n);}';
  var VELA_F = '#version 300 es\nprecision highp float;uniform sampler2D m,m2;in vec2 u,f;in float ap,fr;flat in vec3 t;flat in float nit;flat in vec2 enc;out vec4 o;void main(){vec4 c=texture(m,u,nit);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)c=vec4(0.);' +
    'c.rgb*=mix((vec3(.125,.125,.19)*(1.-.75*fr)+vec3(.40,.25,.12)*enc.y*(1.-.8*fr)),t*mix(vec3(1.06,1.03,1.),vec3(.10,.045,.022),pow(smoothstep(-.02,.62,fr),.75))*(1.+.5*enc.y),enc.x);c*=1.-smoothstep(.55,.97,fr);vec4 l=texture(m2,f,nit*.8);if(f.x<0.||f.x>1.||f.y<0.||f.y>1.)l=vec4(0.);l*=smoothstep(0.,.25,enc.x);' +
    'o=(vec4(l.rgb*1.12,l.a*.9)+c*(1.-l.a))*ap;if(o.a<mix(.22,.02,smoothstep(.3,.55,fr)))discard;}';
  // el resplandor de cada llama; de lejos es lo único que queda: un punto de luz, que al final coincide con el de la vista desde la órbita
  var LUZ_V = CAB + 'uniform float na;in vec2 e;in vec2 p;in vec2 l;out vec2 u;out vec3 c;void main(){float a=l.y,b=az(a*7.+p.x*.013+p.y*.0071),yo=step(dot(p,p),.5);vec3 P=pie(p);float H=' + ALTO + '.*mix(.60+.38*a,1.,yo),n=late(a,b),fx=frente(P.xy)-(b-.5)*(.10*on+1.2),lu=max(luce(fx),yo),ll=llamarada(fx)*(1.-yo);P+=normalize(P+vec3(0.,0.,R))*(H*1.5+.75)*mengua();' +
    'vec4 g=pon(P);float z=g.w,r=3.6*(1.+.8*ll+1.9*yo*smoothstep(z0*2.2,z0*4.,z)*(1.-smoothstep(90.,260.,z)))*v.z/max(z,.01),mi=w.z*3.2,q=max(r,mi);q=min(q,w.y*1.3);gl_Position=z>1.&&dot(P-O,P+vec3(0.,0.,R))<0.?g+vec4(e*q/w.xy*z,-mix(min(z*.25,2.),3./max(z,3.),na),0.):vec4(2.,2.,2.,1.);u=e;' +
    'float f=mix(.95,.20,smoothstep(mi*.8,mi*7.,r))*smoothstep(1.2,5.,z),luz=mix(1.,l.x,smoothstep(.12,.55,k))*(1.-smoothstep(.62,.97,k));f*=min(1.,pow(r/mi,1.5)+.05*k)*luz*(1.+.16*n)*mix(1.,smoothstep(46.,95.,lz),claro(P.xy)*(1.-yo))*mix(1.,.55,smoothstep(20.,120.,z)*(1.-smoothstep(.05,.25,k)));' +
    'f*=(1.-.6*na*yo)*lu*(1.+mix(1.2,2.8,smoothstep(8.,60.,z))*ll);f*=1.+1.6*yo*smoothstep(z0*2.2,z0*4.,z)*(1.-smoothstep(90.,260.,z));c=mix(mix(vec3(1.,.50,.17),vec3(1.,.70,.36),b),vec3(1.,.84,.58),smoothstep(.25,.7,k))*f;}';
  var LUZ_F = '#version 300 es\nprecision highp float;in vec2 u;in vec3 c;out vec4 o;void main(){float r=dot(u,u);if(r>1.)discard;float k=1.-r;o=vec4(c*(exp(-r*26.)*.62+exp(-r*5.)*.26*k+.07*k*k),0.);}';
  // y el que deja en el suelo, a su alrededor
  var CHARCO_V = CAB + 'in vec2 e;in vec2 p;in vec2 l;out vec2 u;out float a;void main(){vec3 P=pie(p);P.xy+=e*7.;float z=dot(P-O,F);a=(1.-smoothstep(.04,.30,k))*mix(1.,smoothstep(46.,95.,lz),claro(p*.05)*step(.5,dot(p,p)))*smoothstep(.8,3.,7.*v.z/max(z,.01)/w.z)*.045*(1.+.1*late(l.y,l.y))*max(luce(frente(p*.05)),step(dot(p,p),.5))*(1.+1.2*llamarada(frente(p*.05)));gl_Position=a>.001?pon(P):vec4(2.,2.,2.,1.);u=e;}';
  var CHARCO_F = '#version 300 es\nprecision highp float;in vec2 u;in float a;out vec4 o;void main(){float r=dot(u,u);if(r>1.)discard;o=vec4(vec3(.95,.44,.15)*a*exp(-r*3.5)*(1.-r),0.);}';

  // cada nazareno es una lámina que mira a la cámara, en su sitio del mar: las velas de delante lo tapan y él tapa a las de detrás. Hacia abajo se pierde en la oscuridad
  var NAZ_V = CAB + 'uniform vec4 q,j,t;uniform vec2 b;in vec2 p;out vec2 u,f,h;out float z,n;void main(){vec3 P=pie(b*20.),N=normalize(P+vec3(0.,0.,R));vec2 e=vec2(p.x*.5+.5,.5-p.y*.5);vec2 m=vec2((e.x-q.z)*q.x*j.y,(q.w-e.y)*q.y)*j.x;vec2 l=normalize(vec2(O.y-P.y,P.x-O.x))*-1.;P+=N*(' + ALTO * A + '+m.y);P.xy+=l*m.x;z=dot(P-O,F);n=late(j.z,j.w);gl_Position=pon(P);u=e;h=t.xy+e*t.zw;vec2 g=m/' + (A * 1.6) + ';f=vec2(.5+(g.x+n*.05*(g.y+.03))*430./240.,(500.-(g.y+.03)*430.)/560.);}';
  var NAZ_F = '#version 300 es\nprecision highp float;uniform sampler2D m,m2;uniform float a;uniform vec4 q;in vec2 u,f,h;in float z,n;out vec4 o;void main(){vec4 c=texture(m,h);float d=length((u-q.zw)*q.xy),y=(u.y-q.w)*q.y;c.rgb*=(1.+.10*n*exp(-d*3.))*mix(vec3(1.),vec3(.16,.11,.09),smoothstep(.12,.42,y));c*=1.-smoothstep(.36,.475,y);vec4 l=texture(m2,f);if(f.x<0.||f.x>1.||f.y<0.||f.y>1.)l=vec4(0.);o=vec4(l.rgb*1.12,l.a*.9)+c*(1.-l.a);o.rgb+=vec3(1.,.52,.2)*(exp(-d*d*220.)*.34+exp(-d*9.)*.10)*(1.+.12*n)*(1.-.4*o.a);if(o.a<.25)discard;o*=a;}';

  // ims: { cirio, llama, m, pc } ya pedidas; bin: dónde va cada vela
  window.ocMar = function (lienzo, ims, bin) {
    var gl = lienzo.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }), S = { listo: false, falla: !gl, n: 0 }, N = 0, vaos = [], P = null, texs = {}, datos = null, paso = 0;
    if (!gl) return S;
    function prog(a, b, at) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); });
      at.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); p.u = {}; return p;
    }
    // los programas se compilan a la vez y sin esperar (preguntar cómo ha ido para la página): se pregunta cuando ya están, y de uno en uno
    var par = gl.getExtension('KHR_parallel_shader_compile'), vistos = 0, vueltas = 0;
    function compilados() {
      if (par && ++vueltas < 240 && !P.every(function (p) { return gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR); })) return false;
      var p = P[vistos]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { S.falla = true; S.error = gl.getProgramInfoLog(p); } return ++vistos === P.length;
    }
    var U = function (p, n) { return n in p.u ? p.u[n] : p.u[n] = gl.getUniformLocation(p, n); };
    lienzo.addEventListener('webglcontextlost', function () { S.falla = true; });
    fetch(bin).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { datos = b; }).catch(function () { S.falla = true; });
    function textura(im, mip) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); }); return t;
    }
    // una tarea corta cada vez, mientras se mira la vela; devuelve si queda algo por hacer
    S.prepara = function (v) {
      if (S.listo || S.falla) return false; var L = [ims.cirio, ims.llama, ims.fin];
      if (paso < 1) { P = [prog(SUELO_V, SUELO_F, ['p']), prog(CHARCO_V, CHARCO_F, ['e', 'p', 'l']), prog(VELA_V, VELA_F, ['e', 'p', 'l']), prog(LUZ_V, LUZ_F, ['e', 'p', 'l']), prog(NAZ_V, NAZ_F, ['p'])]; paso = 1; return true; }
      if (vistos < P.length) { compilados(); return !S.falla; }
      if (paso < 4) { var im = L[paso - 1]; if (im.complete && !im.naturalWidth) { S.falla = true; return false; } if (im.complete) { texs[paso] = textura(im, true); paso++; } return true; }
      if (!datos) return true;
      // de la más lejana a la más cercana, para cada rumbo desde el que mira la cámara mientras gira (uno por tarea)
      N = datos.byteLength / 6; var e16 = new Int16Array(datos), o16 = new Int16Array(e16.length), h = Math.atan2(CAM[v].O[1], CAM[v].O[0]) + GIRO[v] * vaos.length / (PASOS - 1), ch = Math.cos(h), sh = Math.sin(h), llave = new Float32Array(N), orden = [];
      for (var j = 0; j < N; j++) { llave[j] = e16[j * 3] * ch + e16[j * 3 + 1] * sh; orden.push(j); }
      orden.sort(function (x, y) { return llave[x] - llave[y]; }).forEach(function (x, i) { for (var q = 0; q < 3; q++) o16[i * 3 + q] = e16[x * 3 + q]; });
      var C = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, C); gl.bufferData(gl.ARRAY_BUFFER, o16, gl.STATIC_DRAW);
      vaos.push([0, 1].map(function (i) {
        var a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(i ? [-1, 0, 1, 0, -1, 1, 1, 1] : [-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, C); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.SHORT, false, 6, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, 6, 4); gl.vertexAttribDivisor(2, 1); return a;
      }));
      if (vaos.length < PASOS) return true; S.listo = true; return false;
    };
    // v: qué cámara; q: { lejos: distancia en km a la vela, cerca: la del principio, k: de 0 a la vista final (1), luz: hasta dónde ha llegado (km), gira: lo que lleva girado hacia ella, alza: ángulo sobre el horizonte (radianes) desde el que se mira, x, y, ancho: dónde se quiere la vela en la pantalla,
    // en px }; r: dónde queda la vista final. Devuelve dónde ha quedado la vela
    S.fin = function (v) { var c = CAM[v], h = [c.O[0], c.O[1], c.O[2] - ALTO * A]; return { lejos: Math.hypot(h[0], h[1], h[2]), alza: Math.asin(h[2] / Math.hypot(h[0], h[1], h[2])) }; };
    S.foco = function (v, r) { return r.h / 2 / CAM[v].T; };
    S.sitio = function (v, r) { var c = CAM[v], d = [-c.O[0], -c.O[1], ALTO * A - c.O[2]], p = function (a) { return a[0] * d[0] + a[1] * d[1] + a[2] * d[2]; }, z = p(c.F), f = r.h / 2 / c.T; return { x: r.x + r.w / 2 + p(c.D) / z * f, y: r.y + r.h / 2 - p(c.U) / z * f }; };
    // El descenso: s va de 0 (la vista final) a 1 (ante el cirio del nazareno: la imagen de «Próxima Semana Santa»)
    S.baja = function (v, s, r, seg, dpr, aire) {
      var fin = S.fin(v), o = S.sitio(v, r), a = ABAJO[v], p = 1 - s, l = s <= 0 ? fin.lejos : Math.exp(Math.log(fin.lejos) * p + Math.log(a[0]) * s), e = function (x, y) { x = Math.min(1, Math.max(0, (p - x) / (y - x))); return x * x * (3 - 2 * x); }, m = e(.1, 1);
      // se cae de lejos y, ya cerca, se vuela a ras de las llamas; en medio, la cámara se ladea como un avión y se endereza antes de llegar
      var w = Math.min(1, Math.max(0, Math.log(150 / l) / Math.log(150 / 28))), alza = fin.alza * l / (l + 130) * (fin.lejos + 130) / fin.lejos + .2 * Math.exp(-Math.pow(l / 110, 1.6)); w = w * w * (3 - 2 * w);
      alza += (.13 + .0016 * l - alza) * w; var lado = Math.sin(Math.PI * Math.min(1, s * 1.04)); lado = -.24 * lado * lado * lado;
      var X = r.x + r.w * a[1] + (o.x - r.x - r.w * a[1]) * m, Y = r.y + r.h * a[2] + (o.y - r.y - r.h * a[2]) * m - r.h * .17 * Math.pow(Math.sin(Math.PI * s), 2);
      if (texs[4] && S.vino == null) S.vino = l < 260 ? seg : seg - 9; // si su imagen llega tarde, no aparecen de golpe
      // de lejos no se distinguen: aparecen con un punto de tamaño, mientras la cámara cae
      return S.pinta(v, { lejos: l, cerca: 5.6, alza: alza, x: X, y: Y, k: s <= 0 ? 1 : Math.pow(Math.max(0, (l - 60) / (fin.lejos - 60)), 1.12), luz: 3000, gira: e(.3, 1), ladea: lado, viento: aire || 0, naz: texs[4] ? (1 - Math.min(1, Math.max(0, (l - 170) / 110))) * Math.min(1, (seg - S.vino) / .4) : 0 }, r, dpr, seg);
    };
    // hasta dónde se puede pasar de s = 1 para acabar z veces más cerca, y cuánto más cerca se está en s: la otra página sigue desde ahí
    S.tope = function (v, z) { return 1 + Math.log(z) / Math.log(S.fin(v).lejos / ABAJO[v][0]); };
    S.zum = function (v, s) { return Math.pow(S.fin(v).lejos / ABAJO[v][0], s - 1); };
    S.naz = function (im) { if (im && !texs[4]) texs[4] = textura(im, true); return !!texs[4]; };
    function nazarenos(usa, v, naz, vao) {
      var a = usa(4), c = CAM[v], h = Math.atan2(c.O[1], c.O[0]) + GIRO[v] * giro(ABAJO[v][0]), ch = Math.cos(h), sh = Math.sin(h);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[4]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[2]); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U(a, 'm2'), 1); gl.uniform1f(U(a, 'a'), naz); gl.bindVertexArray(vao);
      FILAS.map(function (n, i) { return [n, i]; }).sort(function (x, y) { return y[0][1] - x[0][1]; }).forEach(function (x) { var n = x[0], d = NAZ.de[n[4]]; gl.uniform4f(U(a, 'q'), NAZ.w, NAZ.h, d[0], d[1]); gl.uniform4f(U(a, 't'), d[2], d[3], d[4], d[5]); gl.uniform2f(U(a, 'b'), -ch * n[1] - sh * n[0], -sh * n[1] + ch * n[0]); gl.uniform4f(U(a, 'j'), KM * n[2], n[3], x[1] * .37 % 1, x[1] * .61 % 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
    }
    S.pinta = function (v, q, r, dpr, seg) {
      var W = lienzo.width, H = lienzo.height, c = CAM[v], f = r.h / 2 / c.T, fin = Math.atan2(c.O[1], c.O[0]), gi = giro(q.lejos), rum = fin + GIRO[v] * gi, vao = vaos[Math.round(gi * (PASOS - 1))], ca = Math.cos(q.alza), al = ALTO * A, O = [Math.cos(rum) * ca * q.lejos, Math.sin(rum) * ca * q.lejos, al + Math.sin(q.alza) * q.lejos];
      if (q.k >= 1) O = c.O;
      // al empezar se mira de frente, con las velas derechas; al subir, la cámara gira hasta como está en la vista final
      var g = q.k >= 1 ? 1 : q.gira, cr = Math.cos(rum), sr = Math.sin(rum), une = function (a, b) { return a.map(function (x, i) { return x + (b[i] - x) * g; }); }, F0 = c.F, U0 = c.U, D0 = c.D, uni = function (a) { var m = Math.hypot(a[0], a[1], a[2]); return a.map(function (x) { return x / m; }); };
      if (g < 1) { F0 = uni(une([-cr, -sr, 0], c.F)); D0 = une([-sr, cr, 0], c.D); var e = D0[0] * F0[0] + D0[1] * F0[1] + D0[2] * F0[2]; D0 = uni(D0.map(function (x, i) { return x - e * F0[i]; })); U0 = [D0[1] * F0[2] - D0[2] * F0[1], D0[2] * F0[0] - D0[0] * F0[2], D0[0] * F0[1] - D0[1] * F0[0]]; }
      if (q.ladea) { var cl = Math.cos(q.ladea), sl = Math.sin(q.ladea), D9 = D0; D0 = D0.map(function (x, i) { return x * cl + U0[i] * sl; }); U0 = U0.map(function (x, i) { return x * cl - D9[i] * sl; }); }
      // se cabecea lo justo para que la llama quede a la altura pedida; de lado, se desplaza la imagen
      var d = [-O[0], -O[1], al - O[2]], p = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, cy = r.y + r.h / 2, an = q.k >= 1 ? 0 : Math.atan2(p(d, U0), p(d, F0)) - Math.atan((cy - q.y) / f), cs = Math.cos(an), sn = Math.sin(an);
      var F = F0.map(function (x, i) { return x * cs + U0[i] * sn; }), Up = U0.map(function (x, i) { return x * cs - F0[i] * sn; }), z = p(d, F), cx = q.k >= 1 ? r.x + r.w / 2 : q.x - p(d, D0) / z * f, V = [cx * dpr, H - cy * dpr, f * dpr], h = Math.hypot(O[0], O[1], O[2] + R) - R;
      gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      function usa(i) { var a = P[i]; gl.useProgram(a); gl.uniform3fv(U(a, 'O'), O); gl.uniform3fv(U(a, 'F'), F); gl.uniform3fv(U(a, 'U'), Up); gl.uniform3fv(U(a, 'D'), D0); gl.uniform4f(U(a, 'v'), V[0], V[1], V[2], 0); gl.uniform4f(U(a, 'w'), W / 2, H / 2, dpr, 0); gl.uniform1f(U(a, 'k'), q.k); gl.uniform1f(U(a, 's'), seg); gl.uniform1f(U(a, 'lz'), q.lejos); gl.uniform1f(U(a, 'z0'), q.cerca); gl.uniform4f(U(a, 'ru'), fin, GIRO[v], L0, L1); gl.uniform1f(U(a, 'on'), q.luz); gl.uniform1f(U(a, 'vi'), q.viento || 0); return a; }
      var a = usa(0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[3]); gl.uniform3fv(U(a, 'O1'), c.O); gl.uniform3fv(U(a, 'F1'), c.F); gl.uniform3fv(U(a, 'U1'), c.U); gl.uniform3fv(U(a, 'D1'), c.D); gl.uniform4f(U(a, 'v1'), c.T * r.w / r.h, c.T, 0, 0); gl.uniform1f(U(a, 'h'), h); gl.uniform1f(U(a, 'n'), (S.n = (S.n + 7) % 97));
      gl.bindVertexArray(vao[0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); if (q.k < .3) { usa(1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
      if (q.k < .6) { a = usa(2); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, texs[1]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[2]); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U(a, 'm2'), 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.ALWAYS); if (q.naz > 0) { nazarenos(usa, v, q.naz, vao[0]); a = usa(2); gl.bindTexture(gl.TEXTURE_2D, texs[1]); gl.depthFunc(gl.LEQUAL); } gl.uniform1f(U(a, 'na'), q.naz || 0); gl.bindVertexArray(vao[1]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); }
      if (q.k < .99) { a = usa(3); gl.uniform1f(U(a, 'na'), q.naz || 0); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(vao[0]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N); }
      return { ancho: A * f / z };
    };
    // lo que tarda de verdad (ms) en pintarse lo que haga f: leer un punto obliga a que la gráfica acabe
    S.mide = function (f) { var p = new Uint8Array(4), t = performance.now(); if (f) f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return performance.now() - t; };
    S.suelta = function () { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
    return S;
  };
})();
