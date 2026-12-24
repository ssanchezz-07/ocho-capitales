// Ocho Capitales · de la portada a «Próxima Semana Santa»: de Andalucía vista desde la órbita se cae sobre una capital, y de ahí a una calle
// suya de verdad, entre dos filas de nazarenos, hasta el último. WebGL2 a pelo, una sola toma. Casas y calles son las de OpenStreetMap
// (vuelo/<capital>.bin, tools/calle-zoom/); la fachada, los adoquines y los nazarenos se hacen con tools/calle-zoom/ y tools/nazareno/.
(function () {
  'use strict';
  // En metros desde el último nazareno: X a la derecha, Y calle adelante (hacia donde vuela la cámara), Z arriba
  var R = 6371, RAD = Math.PI / 180,
    // las cámaras de la vista desde la órbita (tools/generar-orbita.py): lon, lat, alto en km, campo, cabeceo, giro, proporción
    VI = { m: [-4.75, 32.5, 450, 74, -20.5, 0, .55], pc: [-7.3, 32.7, 450, 54, -25.5, 4, 2200 / 1240] }, HLO = -4.62, HLA = 37.36,
    // FIN: dónde acaba. d: a cuántos metros del nazareno; x, y: dónde queda su llama en la imagen (tanto por uno); lat: cuánto se separa la cámara del eje; z: a qué altura
    FIN = { m: { d: 3.55, x: .70, y: .70, lat: .78, z: 1.5 }, pc: { d: 3.5, x: .715, y: .60, lat: .55, z: 1.5 } },
    FILA = 1.75, PASO = 2.7, NAZ = { w: 1.02, h: 2.52, z0: -.03, de: [[.4469, .4509, 0, 0, .6667, 1], [.3424, .4506, .6667, 0, .3333, .5], [.5182, .4509, .6667, .5, .3333, .5]] };
  var ss = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // curva por puntos (x creciente), sin pasarse de ninguno
  function curva(P) {
    var n = P.length, m = [], i, d = [];
    for (i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
    for (i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return function (x) { if (x <= P[0][0]) return P[0][1] + (x - P[0][0]) * m[0]; if (x >= P[n - 1][0]) return P[n - 1][1]; var j = 0; while (x > P[j + 1][0]) j++; var h = P[j + 1][0] - P[j][0], t = (x - P[j][0]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * P[j][1] + (w - 2 * u + t) * h * m[j] + (3 * u - 2 * w) * P[j + 1][1] + (w - u) * h * m[j + 1]; };
  }
  var V3 = { dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, mix: function (a, b, k) { return a.map(function (x, i) { return x + (b[i] - x) * k; }); }, uni: function (a) { var m = Math.hypot(a[0], a[1], a[2]); return a.map(function (x) { return x / m; }); }, por: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }, mas: function (a, b, k) { return a.map(function (x, i) { return x + b[i] * k; }); } };
  var ecef = function (lo, la, r) { lo *= RAD; la *= RAD; return [r * Math.cos(la) * Math.cos(lo), r * Math.cos(la) * Math.sin(lo), r * Math.sin(la)]; };
  var ejes = function (lo, la) { var u = ecef(lo, la, 1), e = [-Math.sin(lo * RAD), Math.cos(lo * RAD), 0]; return [e, V3.por(u, e), u]; };

  // ---------- sombreadores ----------
  var CAB = '#version 300 es\nprecision highp float;uniform vec3 O,F,U,D;uniform vec4 v,w;uniform float s,l,pega;vec4 pon(vec3 P){vec3 d=P-O;float z=dot(d,F);return vec4(dot(d,D)*v.z/w.x+(v.x/w.x-1.)*z,dot(d,U)*v.z/w.y+(v.y/w.y-1.)*z,z-.36,z);}' +
    'float az(float n){return fract(sin(n*12.9898)*43758.5453);}float late(float a,float b){return .5*sin(s*(5.1+a*2.3)+b*40.)+.3*sin(s*(11.3+b*3.)+a*70.)+.2*sin(s*23.+a*90.);}',
    // el aire de la calle, encendido por tanta vela: lo de lejos se funde en él
    AIRE = 'uniform float br;vec3 aire(vec3 c,vec3 P){float d=distance(P,O),k=(1.-exp(-d/115.))*br*exp(-max(P.z,0.)/9.);return mix(c,vec3(.195,.125,.090),k*.80);}',
    LUZ = 'uniform sampler2D lu,lc;vec2 luz(vec2 p){vec2 u=p/640.+.5;vec2 b=smoothstep(0.,.08,u)*(1.-smoothstep(.92,1.,u));vec2 L=texture(lu,u).rg;return vec2(L.r*b.x*b.y,mix(textureLod(lc,p/13000.+.5,1.).r*.9,L.g,b.x*b.y));}float halo(vec2 p){vec2 u=p/13000.+.5;return textureLod(lc,u,3.5).r*.45+textureLod(lc,u,5.).r*.75+textureLod(lc,u,6.3).r*.8;}' +
      'vec3 lejos(vec3 c,vec2 p,float h){vec2 u=p/13000.+.5,m=step(abs(u-.5),vec2(.5));return c+m.x*m.y*(1.-smoothstep(45.,130.,h))*(vec3(1.,.66,.40)*1.12*texture(lc,u).r*mix(.30,.46,smoothstep(.3,1.2,h))*smoothstep(.02,.16,h)+vec3(1.,.62,.38)*.9*halo(p)*mix(.13,.42,smoothstep(1.,14.,h)));}' +
      'vec3 orla(vec3 c,vec2 p,float l){return mix(c,lejos(vec3(.013,.012,.027),p,l*.0007),mix(smoothstep(110.,300.,length(p)),1.,smoothstep(1100.,2600.,l))*smoothstep(300.,900.,l));}';
  var LLENA = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,1.,1.);}';
  // suelo y cielo. De lejos, la foto de la órbita proyectada sobre la Tierra (al empezar encaja píxel a píxel); de cerca, la calle
  var SUELO = CAB + AIRE + LUZ + 'uniform sampler2D m,ad;uniform vec3 K,O1,F1,U1,D1;uniform vec4 v1;uniform float h,n,k,bo;out vec4 o;' +
    'void main(){vec2 c=vec2(gl_FragCoord.x-v.x,gl_FragCoord.y-v.y)/v.z;vec3 d=normalize(F+c.x*D+c.y*U);const float R=6371.;vec3 Z=vec3(0.,0.,R),up=normalize(K+Z);float z=dot(d,up),r=length(K+Z),b=r*z,q=b*b-h*(2.*R+h),lo=clamp(log(1.+h)/6.1,0.,1.);' +
    'vec2 e=vec2(c.x/v1.x,c.y/v1.y)*.5+.5;vec3 fin=texture(m,vec2(e.x,1.-e.y)).rgb;float dm=sqrt(max(r*r-b*b,0.))-R,al=max(z+sqrt(max(1.-R*R/(r*r),0.)),0.),es=smoothstep(.80,.99,lo)*smoothstep(.02,-.02,b/r);' +
    'vec3 ca=vec3(.010,.009,.030)+vec3(.030,.026,.070)*exp(-al*2.6)+vec3(.20,.105,.055)*exp(-al*7.)*(1.-smoothstep(.0,.5,lo));ca+=es*(exp(-max(dm,0.)/26.)*vec3(.26,.24,.66)*.5+exp(-pow((dm-86.)/17.,2.))*vec3(.62,.44,.26)*.12);vec3 col=ca;' +
    'if(q>0.&&z<0.){float t=h*(2.*R+h)/(sqrt(q)-b);vec3 P=K+d*t,g=P-O1;float y=dot(g,F1);vec2 u=vec2(dot(g,D1),dot(g,U1))/max(y,1.)/v1.xy*.5+.5,bb=smoothstep(vec2(-.02),vec2(.05),u)*smoothstep(vec2(1.02),vec2(.95),u);' +
    'vec3 g0=mix(vec3(.013,.012,.027),vec3(.026,.025,.064),smoothstep(3.,40.,h)),su=texture(m,vec2(u.x,1.-u.y)).rgb;float ve=smoothstep(35.,150.,h);col=mix(g0,mix(su*mix(vec3(.40,.27,.22),vec3(1.),smoothstep(50.,260.,h)),su,k),ve*bb.x*bb.y);' +
    'if(h<130.)col=lejos(col,P.xy*1000.,h);' +
    'col=mix(col,ca,(1.-exp(-t/(16.+h*10.)))*(1.-smoothstep(20.,200.,h)));' +
    'if(h<9.){vec3 Q=vec3(O.xy-d.xy/d.z*O.z,0.);vec2 L=luz(Q.xy);float ce=1.-smoothstep(4.,9.,h);vec3 a=vec3(.62,.58,.62);float br2=.35;' +
    'if(O.z<140.){float dd=distance(Q,O);vec4 x=texture(ad,Q.xy/2.3);x.a=x.a*2.-1.;float f=1.-smoothstep(30.,140.,dd);a=mix(a,mix(vec3(dot(x.rgb,vec3(.33))),x.rgb,.35)*1.30,f);vec2 m2=normalize(Q.xy-O.xy);float es2=(luz(Q.xy+m2*2.2).r+luz(Q.xy+m2*4.5).r*.8+luz(Q.xy+m2*8.).r*.6)*.42;float fr=pow(1.-abs(d.z),3.);br2=0.;col+=f*vec3(1.,.64,.36)*es2*fr*(x.a*x.a)*.55;}' +
    'col+=ce*a*(vec3(1.,.70,.46)*L.r*.42+vec3(.95,.68,.44)*L.g*.20);col=aire(col,Q);}}' +
    'col=mix(col,fin,smoothstep(.93,1.,k));o=vec4(col+(az(dot(gl_FragCoord.xy,vec2(1.,61.7))+n)-.5)*.010,1.);}';
  // las casas: cada muro repite la fachada a su medida (tramos de 3,2 m y plantas de 3,5)
  var MURO_V = CAB + 'in vec2 e;in vec4 p;in vec2 q;out vec3 P;out vec2 u;flat out vec4 t;flat out vec2 n;void main(){vec2 a=p.yx*.1,b=p.wz*.1;float H=q.x*.1,L=max(distance(a,b),.1),n1=max(1.,floor(L/3.2+.5));P=vec3(mix(a,b,e.x),e.y*H);u=vec2(e.x*n1,e.y);t=vec4(max(1.,floor(H/3.5+.5)),q.y,H,L);vec2 r=(b-a)/L;n=vec2(r.y,-r.x);if(dot(n,O.xy-a)<0.)n=-n;gl_Position=pon(P);}';
  var MURO_F = CAB + AIRE + LUZ + 'uniform sampler2D m;uniform float ve;in vec3 P;in vec2 u;flat in vec4 t;flat in vec2 n;out vec4 o;float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=dot(i,vec2(1.,57.));return mix(mix(az(a),az(a+1.),f.x),mix(az(a+57.),az(a+58.),f.x),f.y);}void main(){float y=u.y*t.x,i=min(floor(y),t.x-1.),f=y-i,r=i<.5?0.:i>t.x-1.5?2.:1.,a=t.y;vec2 g=vec2((u.x+floor(a*4.))/4.,1.-(r+clamp(f,.004,.996))/3.);' +
    'vec4 c=textureGrad(m,g,dFdx(u)/vec2(4.,1.),dFdy(u)*vec2(1.,-t.x)/vec2(4.,3.));float b=fract(a*7.13);c.a=c.a*2.-1.;vec3 ti=b<.46?vec3(1.,.985,.95):b<.70?vec3(.98,.88,.70):b<.84?vec3(1.,.94,.84):b<.93?vec3(.94,.83,.75):vec3(.76,.62,.52);c.rgb=mix(vec3(dot(c.rgb,vec3(.3,.55,.15)))*vec3(1.08,1.,.88),c.rgb,.58)*mix(vec3(1.),ti,c.a);float br1=dot(c.rgb,vec3(.33));c.rgb=mix(c.rgb*mix(vec3(1.),mix(vec3(.98,.70,.42),vec3(1.,.82,.58),az(floor(u.x)*3.1+i*7.3+a*91.))*mix(.34,1.08,az(floor(u.x)*5.7+i*2.9+a*37.))*(.55+.45*f),smoothstep(.35,.6,br1)),c.rgb,c.a);'+
    'float ce=1.-smoothstep(25.,90.,distance(P,O));if(ce>0.){vec2 w=vec2(dot(P.xy,vec2(-n.y,n.x)),P.z)+t.y*37.;float d=rui(w*vec2(.9,.35))*.6+rui(w*vec2(3.1,.6))*.28+rui(w*31.)*.12;c.rgb*=mix(1.,.70+.50*d,c.a*ce);c.rgb*=mix(1.,.80+.20*smoothstep(0.,.9,P.z+d*.7),c.a*ce);}'+
    '' +
    'vec2 L=luz(P.xy+n*2.);float z=P.z,cae=mix(.72,.16,smoothstep(1.,8.,z));vec3 al=c.rgb/cae*.62;float mas=i>1.5&&r<1.5?.55:1.;vec3 col=c.rgb*(L.r*.88+L.g*.25*exp(-z/9.))*mas+al*(vec3(.034,.038,.082)*(1.+.5*smoothstep(0.,12.,z))+vec3(1.,.62,.36)*halo(P.xy)*.10*(1.-br));' +
    'o=vec4(orla(mix(vec3(.013,.012,.027),aire(col,P),ve),P.xy,l),1.);}';
  var TEJA_V = CAB + 'in vec4 p;out vec3 P;flat out float a;void main(){P=vec3(p.yx*.1,p.z*.1);a=p.w;gl_Position=pon(P);}';
  var TEJA_F = CAB + AIRE + LUZ + 'uniform float ve;in vec3 P;flat in float a;out vec4 o;void main(){vec2 L=luz(P.xy);float f=1.-smoothstep(120.,420.,distance(P,O)),te=dot(P.xy,vec2(cos(a*6.),sin(a*6.)))*26.;vec3 c=mix(vec3(.036,.031,.062),vec3(.056,.037,.050),fract(a*5.7))*(1.+f*.22*sin(te)*(1.-smoothstep(.6,2.2,fwidth(te))));c=c*1.25+vec3(1.,.6,.36)*(L.r*.12+L.g*.05+halo(P.xy)*.07);o=vec4(orla(mix(vec3(.013,.012,.027),aire(c,P),ve),P.xy,l),1.);}';
  // balcones de los que se ven de cerca: losa, barandilla y, en algunos, colgadura
  var BALC_V = CAB + 'in vec3 e;in vec4 p;in vec2 q;out vec3 P,g;flat out float a;void main(){vec2 r=vec2(cos(p.w),sin(p.w)),n=vec2(r.y,-r.x)*q.y;float k=e.z,A=.86;vec3 x;' +
    'if(k<.5)x=vec3(mix(-A,A,e.x),.56,mix(.0,.95,e.y));else if(k<1.5)x=vec3(-A,.56*e.x,mix(0.,.95,e.y));else if(k<2.5)x=vec3(A,.56*e.x,mix(0.,.95,e.y));else if(k<3.5)x=vec3(mix(-A,A,e.x)*1.05,.60*e.y,-.26);else if(k<4.5)x=vec3(mix(-A,A,e.x)*1.05,.60,mix(-.26,-.04,e.y));else if(k<5.5)x=vec3(-A*1.05,.60*e.x,mix(-.26,-.04,e.y));else x=vec3(A*1.05,.60*e.x,mix(-.26,-.04,e.y));' +
    'P=vec3(p.xy+r*x.x+n*x.y,p.z+x.z);g=vec3(k<.5?x.x:x.y,x.z,k);a=q.x;gl_Position=pon(P);}';
  var BALC_F = CAB + AIRE + LUZ + 'in vec3 P,g;flat in float a;out vec4 o;void main(){vec2 L=luz(P.xy);float z=P.z,ll=L.r*mix(1.,.34,smoothstep(2.5,9.,z)),al=1.;vec3 c;if(g.z>2.5){c=vec3(.60,.44,.29)*(g.z<3.5?.95:.55)*ll;}' +
    'else{float x=g.x/.105,an=fwidth(x)*.75,b=1.-smoothstep(.085-an*.5,.085+an,abs(fract(x)-.5));b=mix(b,.17,smoothstep(.5,1.4,an*1.6));float y=g.y,ay=fwidth(y),h=max(1.-smoothstep(.014,.014+ay,abs(y-.93)),max(1.-smoothstep(.010,.010+ay,abs(y-.82)),1.-smoothstep(.012,.012+ay,abs(y-.06))));al=max(b,h);c=vec3(.050,.042,.045)*(.5+ll);' +
    'if(a>.62&&g.z<.5){float f=.5+.5*sin(g.x*19.+sin(g.x*7.+a*30.)*1.6),t=smoothstep(.955,.945,y)*smoothstep(.10,.11,y),fl=smoothstep(.16,.155,y);vec3 te=a>.82?vec3(.17,.030,.036):vec3(.105,.042,.125);te=mix(te,vec3(.46,.36,.20),max(fl,smoothstep(.90,.91,y)));c=mix(c,te*(.55+.55*f)*(ll*1.5+.05),t);al=max(al,t);}}' +
    'o=vec4(aire(c+vec3(.006,.007,.014),P),1.)*al;}';
  // una lámina de pie que mira a la cámara, con su llama: nazarenos y velas
  var NAZ_V = CAB + 'uniform vec4 T[3],M[3];uniform vec3 z0;in vec2 e;in vec4 p;in vec4 q;out vec2 u,h,f;out vec3 P;flat out vec2 a;flat out vec4 b;void main(){int i=int(q.z+.5);vec4 t=T[i],m=M[i];float g=q.y,k=q.x;vec2 c=vec2((e.x-m.x)*z0.x*g,(1.-e.y)*z0.y+z0.z)*k,la=normalize(vec2(O.y-p.y,p.x-O.x)*-1.+vec2(1e-4,0.));vec3 in_=normalize(vec3(p.xy-O.xy,0.));' +
    'P=vec3(p.xy+la*c.x,c.y);float n=late(q.w,p.w);gl_Position=pon(P);u=e;h=t.xy+e*t.zw;vec2 r=vec2((e.x-m.x)*z0.x,(m.y-e.y)*z0.y)*k/.115;f=vec2(.5+(r.x+n*.05*(r.y+.03))*430./240.,(500.-(r.y+.03)*430.)/560.);a=vec2(n,q.w);b=vec4(z0.xy,m.xy);}';
  var NAZ_F = CAB + AIRE + 'uniform sampler2D m,m2;uniform float ve;in vec2 u,h,f;in vec3 P;flat in vec2 a;flat in vec4 b;out vec4 o;void main(){vec4 c=texture(m,h);float d=length((u-b.zw)*b.xy);c.rgb=mix(vec3(dot(c.rgb,vec3(.33,.5,.17)))*vec3(1.05,.98,1.02),c.rgb,.70)*.93*(1.+.10*a.x*exp(-d*3.));vec3 cr=c.rgb/max(c.a,.001);float ce=smoothstep(.34,.55,min(cr.r,min(cr.g,cr.b*1.25)))*step(b.w,u.y);c.rgb*=mix(vec3(1.),mix(vec3(1.06,.98,.84),vec3(.50,.40,.33),smoothstep(.04,.75,d)),ce);c.rgb=aire(c.rgb/max(c.a,.001),P)*c.a;vec4 l=texture(m2,f);if(f.x<0.||f.x>1.||f.y<0.||f.y>1.)l=vec4(0.);o=vec4(l.rgb*1.12,l.a*.9)+c*(1.-l.a);if(o.a<.12)discard;o*=ve;}';
  var VELA_V = CAB + 'in vec2 e;in vec4 p;in vec4 q;out vec2 u,f;out vec3 P;flat out vec3 a;void main(){float H=p.z,g=.046*q.x,n=late(q.w,p.w);vec2 la=normalize(vec2(O.y-p.y,p.x-O.x)*-1.+vec2(1e-4,0.));float x=(e.x-.5)*2.*.72,y=mix(-H/g,2.4,e.y);P=vec3(p.xy+la*x*g,H+y*g);gl_Position=pon(P);u=vec2(x*240.+143.4,49.8-y*240.)/vec2(286.,1780.);vec2 r=vec2(x,y+.03);r.x+=n*.07*r.y;f=vec2(.5+r.x*430./240.,(500.-r.y*430.)/560.);a=vec3(n,q.w,H/g);}';
  var VELA_F = CAB + AIRE + 'uniform sampler2D m,m2;uniform float ve;in vec2 u,f;in vec3 P;flat in vec3 a;out vec4 o;void main(){float px=u.y*1780.,to=50.+a.z*240.;if(px>400.&&to>1650.)px=400.+(px-400.)*1250./(to-400.);vec4 c=texture(m,vec2(u.x,px/1780.));if(u.x<0.||u.x>1.||u.y<0.||px>1780.)c=vec4(0.);c.rgb*=mix(vec3(1.02,.92,.72),vec3(.52,.27,.12),smoothstep(0.,a.z*36.,(u.y*1780.-50.)/6.));c.rgb=aire(c.rgb/max(c.a,.001),P)*c.a;vec4 l=texture(m2,f);if(f.x<0.||f.x>1.||f.y<0.||f.y>1.)l=vec4(0.);o=vec4(l.rgb*1.12,l.a*.9)+c*(1.-l.a);if(o.a<.12)discard;o*=ve;}';
  var SOM_V = CAB + 'in vec2 e;in vec4 p;in vec4 q;out vec2 u;void main(){u=e*2.-1.;gl_Position=pon(vec3(p.xy+u*vec2(.52,.46)*q.x,.012));}';
  var SOM_F = '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;void main(){float r=dot(u,u);if(r>1.)discard;o=vec4(0.,0.,0.,.72*(1.-r)*(1.-.4*r));}';
  // resplandores: p.xyz en metros (o en km si rg), q: tamaño, fuerza
  var BRI_V = CAB + 'uniform mat4 A;uniform vec4 j;in vec2 e;in vec4 p;in vec2 q;out vec2 u;out vec3 c;void main(){vec3 P=(A*vec4(p.xyz,1.)).xyz;vec4 g=pon(P);float z=g.w,n=late(p.w,fract(p.w*7.3)),r=q.x*j.x*v.z/max(z,.01),mi=w.z*j.y,k=max(r,mi);k=min(k,w.y*.8);float f=q.y*j.z*(1.+.14*n)*min(1.,pow(r/mi,j.w)+.02)*smoothstep(.5,2.5,z)*mix(1.,.22,smoothstep(8.,45.,z)*step(q.x,.5));gl_Position=z>.4&&f>.004?g+vec4(e*k/w.xy*z,-min(z*.02,pega),0.):vec4(2.,2.,2.,1.);u=e;c=mix(vec3(1.,.58,.28),vec3(1.,.76,.50),smoothstep(mi*5.,mi,r))*f;}';
  var BRI_F = '#version 300 es\nprecision highp float;in vec2 u;in vec3 c;out vec4 o;void main(){float r=dot(u,u);if(r>1.)discard;float k=1.-r;o=vec4(c*(exp(-r*26.)*.62+exp(-r*5.)*.26*k+.07*k*k),0.);}';

  // ims: { fin, naz, cirio, llama, fachada, suelo } (imágenes ya pedidas); datos: la calle; velas: velas.bin
  window.ocVuelo = function (lienzo, v, ims, datos, velas) {
    var gl = lienzo.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }), S = { listo: false, falla: !gl, n: 0 };
    if (!gl) return S;
    var P = {}, X = {}, G = {}, J = null, crudo = null, paso = 0, aniso = gl.getExtension('EXT_texture_filter_anisotropic'), par = gl.getExtension('KHR_parallel_shader_compile'), vueltas = 0, luces = null, cam, km, meta, elv, azi, mir;
    var mal = function (e) { S.falla = true; S.error = String(e && e.message || e); };
    lienzo.addEventListener('webglcontextlost', function () { S.falla = true; });
    var abre = function (u, z) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return z ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : r.arrayBuffer(); }); };
    try { Promise.all([abre(datos, true), abre(velas)]).then(function (x) { crudo = x; }).catch(mal); } catch (e) { mal(e); }
    function prog(a, b, at) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); }); at.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p); p.u = {}; return p; }
    var U = function (p, n) { return n in p.u ? p.u[n] : p.u[n] = gl.getUniformLocation(p, n); };
    function textura(im, op) {
      op = op || {}; var t = gl.createTexture(), R1 = op.repite ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !op.suelta); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, R1], [gl.TEXTURE_WRAP_T, R1]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); }); if (aniso && op.repite) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
    }
    // atributos: [búfer, cuántos, tipo, normalizado, paso, desde, por instancia]
    function vao(L, ind) { var a = gl.createVertexArray(); gl.bindVertexArray(a); L.forEach(function (x, i) { gl.bindBuffer(gl.ARRAY_BUFFER, x[0]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, x[1], x[2], x[3], x[4], x[5]); if (x[6]) gl.vertexAttribDivisor(i, 1); }); if (ind) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ind); gl.bindVertexArray(null); return a; }
    var bufer = function (d, t) { var b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(t || gl.ARRAY_BUFFER, b); gl.bufferData(t || gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    function lee() {
      var b = crudo[0], n = new DataView(b).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n; J = c;
      c.sec.forEach(function (x) { var u = new Uint16Array(b, o, x[1]), w = x[2], m = x[1] / w, s = x[0] === 'caras' ? new Uint16Array(x[1]) : new Int16Array(x[1]); for (var k = 0, i = 0; k < w; k++) for (var j = 0, a = 0; j < m; j++) { a = a + u[i++] & 65535; s[j * w + k] = a; } o += x[1] * 2; c[x[0]] = s; });
    }
    // el azar de siempre: cada visita, la misma calle
    var az = function (n) { n = Math.sin(n * 12.9898) * 43758.5453; return n - Math.floor(n); };
    var tareas = [
      function () { P.suelo = prog(LLENA, SUELO, ['p']); P.muro = prog(MURO_V, MURO_F, ['e', 'p', 'q']); P.teja = prog(TEJA_V, TEJA_F, ['p']); P.balc = prog(BALC_V, BALC_F, ['e', 'p', 'q']); P.naz = prog(NAZ_V, NAZ_F, ['e', 'p', 'q']); P.som = prog(SOM_V, SOM_F, ['e', 'p', 'q']); P.vela = prog(VELA_V, VELA_F, ['e', 'p', 'q']); P.bri = prog(BRI_V, BRI_F, ['e', 'p', 'q']); return true; },
      function () { var L = Object.keys(P); if (par && ++vueltas < 240 && !L.every(function (k) { return gl.getProgramParameter(P[k], par.COMPLETION_STATUS_KHR); })) return false; L.forEach(function (k) { if (!gl.getProgramParameter(P[k], gl.LINK_STATUS)) throw new Error(k + ': ' + gl.getProgramInfoLog(P[k]) + gl.getAttachedShaders(P[k]).map(function (s) { return gl.getShaderInfoLog(s); })); }); return true; },
      function () { return !!crudo; }, lee, camaras, geometria, gente, pueblos, reflejos, camino, ciudad, resplandor
    ].concat([['fin', {}], ['fachada', { repite: true, suelta: true }], ['suelo', { repite: true, suelta: true }], ['naz', {}], ['cirio', {}], ['llama', {}]].map(function (x) { return function () {
      var i = ims[x[0]], t = X[x[0]]; if (!i.complete) return false; if (!i.naturalWidth) throw new Error('imagen ' + x[0]); if (t === 0) return false;
      if (t || t === null || !window.createImageBitmap) { X[x[0]] = textura(t || i, x[1]); if (t) t.close(); return true; }
      X[x[0]] = 0; fetch(i.currentSrc || i.src).then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: x[1].suelta ? 'none' : 'premultiply', colorSpaceConversion: 'none' }); }).then(function (b) { X[x[0]] = b; }, function () { X[x[0]] = null; }); return false; // se descodifica en otro hilo
    }; }));
    // una tarea corta cada vez, con la escena quieta; devuelve si queda algo por hacer
    S.prepara = function () { if (S.listo || S.falla) return false; try { if (tareas[paso]() !== false) paso++; } catch (e) { mal(e); return false; } S.listo = paso >= tareas.length; return !S.listo; };

    function camaras() {
      var c = VI[v], A = ejes(J.lo, J.la), r = J.rumbo, cr = Math.cos(r), sr = Math.sin(r), base = [V3.mas(A[0].map(function (x) { return x * cr; }), A[1], -sr), V3.mas(A[0].map(function (x) { return x * sr; }), A[1], cr), A[2]], P0 = ecef(J.lo, J.la, R), gira = function (d) { return base.map(function (b) { return V3.dot(b, d); }); };
      var O = ecef(c[0], c[1], R + c[2]), e = ejes(c[0], c[1]), g = c[5] * RAD, p = c[4] * RAD, fr = V3.mas(e[1].map(function (x) { return x * Math.cos(g); }), e[0], Math.sin(g)), D = V3.mas(e[0].map(function (x) { return x * Math.cos(g); }), e[1], -Math.sin(g)), F = V3.mas(fr.map(function (x) { return x * Math.cos(p); }), e[2], Math.sin(p)), Up = V3.mas(e[2].map(function (x) { return x * Math.cos(p); }), fr, -Math.sin(p));
      cam = { O: gira(V3.mas(O, P0, -1)), F: gira(F), U: gira(Up), D: gira(D), T: Math.tan(c[3] / 2 * RAD), a: c[6] };
      // las luces de Andalucía vienen en km desde la vela de «Enciende la vela»
      var H = ejes(HLO, HLA), H0 = V3.mas(ecef(HLO, HLA, R), P0, -1), h = H.map(gira), t = gira(H0); km = new Float32Array([].concat(h[0], 0, h[1], 0, h[2], 0, t, 1)); for (var i = 0; i < 16; i++) if (i % 4 < 3) km[i] *= 1000;
      cam.lejos = Math.hypot(cam.O[0], cam.O[1], cam.O[2]) * 1000; var L = Math.log, el = Math.asin(cam.O[2] * 1000 / cam.lejos), az0 = Math.atan2(cam.O[0], -cam.O[1]), f = FIN[v]; meta = [FILA, 0, NAZ.h - NAZ.h * NAZ.de[0][1] + NAZ.z0];
      // desde dónde se mira según lo lejos que se esté: cuánto sobre el horizonte y hacia qué lado de la calle (0: por el eje)
      elv = curva([[L(f.d / 1.2), Math.asin((f.z - meta[2]) / f.d * 1.1)], [L(f.d), Math.asin((f.z - meta[2]) / f.d)], [L(14), .06], [L(40), .075], [L(95), .125], [L(170), .24], [L(420), .50], [L(1500), .92], [L(9000), 1.15], [L(60000), 1.0], [L(250000), el + .16], [L(cam.lejos), el]]);
      azi = curva([[L(f.d / 1.2), 0], [L(110), 0], [L(260), az0 * .10], [L(1200), az0 * .42], [L(9000), az0 * .80], [L(80000), az0 * .97], [L(cam.lejos), az0]]);
      mir = curva([[L(f.d / 1.2), f.lat], [L(f.d), f.lat], [L(18), .12], [L(70), 0], [L(400), 0]]);
    }
    function geometria() {
      G.q = bufer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); G.lado = bufer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); G.pleno = vao([[G.lado, 2, gl.FLOAT, false, 0, 0]]);
      // muros: x, y, x2, y2, alto y azar. Primero los de la calle, que son los que tapan
      var M = J.muros, n = M.length / 6, or = []; for (var i = 0; i < n; i++) or.push(i); var ce = function (i) { return Math.abs(M[i * 6 + 1] + M[i * 6 + 3]); }; or.sort(function (a, b) { return ce(a) - ce(b); });
      var m = new Int16Array(n * 6); or.forEach(function (x, i) { for (var k = 0; k < 6; k++) m[i * 6 + k] = M[x * 6 + k]; }); var bm = bufer(m); G.muros = n; G.muro = vao([[G.q, 2, gl.FLOAT, false, 0, 0], [bm, 4, gl.SHORT, false, 12, 0, 1], [bm, 2, gl.SHORT, false, 12, 8, 1]]);
      G.caras = J.caras.length; G.teja = vao([[bufer(J.techos), 4, gl.SHORT, false, 8, 0]], bufer(J.caras, gl.ELEMENT_ARRAY_BUFFER));
      // balcones de las fachadas de la calle, donde la lámina tiene su hueco
      var B = []; for (i = 0; i < n; i++) {
        var a = m.subarray(i * 6, i * 6 + 6), x = a[1] / 10, y = a[0] / 10, x2 = a[3] / 10, y2 = a[2] / 10, H = a[4] / 10, L = Math.hypot(x2 - x, y2 - y); if (L < 2.4 || Math.abs(x + x2) > 24 || Math.max(y, y2) < -J.antes - 10 || Math.min(y, y2) > 80) continue;
        var nt = Math.max(1, Math.floor(L / 3.2 + .5)), np = Math.max(1, Math.floor(H / 3.5 + .5)), ini = Math.floor(a[5] / 255 * 4), an = Math.atan2(y2 - y, x2 - x), nx = Math.sin(an), s = nx * -(x + x2) > 0 ? 1 : -1; if (Math.abs(nx) < .55) continue; // solo los que dan a la calle
        for (var t = 0; t < nt; t++) for (var p = 1; p < np; p++) { var fi = p === np - 1 ? 2 : 1, tr = (t + ini) % 4; if (fi === 1 ? tr === 2 : tr === 0 || tr === 3) continue; var k = (t + .5) / nt; B.push([x + (x2 - x) * k, y + (y2 - y) * k, (p + .10 / 3.5) * H / np, an, az(i * 3.1 + t * 7.7 + p), s]); }
      }
      B.sort(function (a, b) { return b[1] - a[1]; }); G.balcs = B.length; var ca = []; for (i = 6; i >= 0; i--) [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]].forEach(function (z) { ca.push(z[0], z[1], i); });
      var bb = bufer(new Float32Array([].concat.apply([], B))); G.balc = vao([[bufer(new Float32Array(ca)), 3, gl.FLOAT, false, 0, 0], [bb, 4, gl.FLOAT, false, 24, 0, 1], [bb, 2, gl.FLOAT, false, 24, 16, 1]]);
    }
    // las luces de toda la ciudad, en un mapa de 13 km: sus niveles más pequeños son el resplandor
    function ciudad() {
      var n = 1024, d = new Float32Array(n * n), f = J.luces, i, a, b; for (i = 0; i < f.length; i += 2) { var x = f[i + 1] / 5, y = f[i] / 5, q = Math.hypot(x, y), w = Math.min(4, 1 / Math.min(1, Math.pow(1500 / q, 1.5))) * (1 - ss(3000, 5700 + 700 * Math.sin(3 * Math.atan2(y, x) + 1), q)), u = (x / 13000 + .5) * n, v2 = (y / 13000 + .5) * n, cu = Math.floor(u), cv = Math.floor(v2); if (cu < 4 || cv < 4 || cu > n - 5 || cv > n - 5) continue; for (a = -3; a < 4; a++) for (b = -3; b < 4; b++) { var e = cu + a + .5 - u, g = cv + b + .5 - v2; d[(cv + b) * n + cu + a] += w * .46 * Math.exp(-(e * e + g * g) / 2.6); } }
      luces = d;
    }
    function resplandor() {
      var n = 1024, d = luces, o = new Uint8Array(n * n), i, t = X.lc = gl.createTexture(), W = gl.TEXTURE_2D; for (i = 0; i < n * n; i++) if (d[i]) o[i] = 255 * (1 - Math.exp(-d[i])); luces = null;
      gl.bindTexture(W, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(W, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, o); gl.generateMipmap(W); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(W, x[0], x[1]); });
    }
    function borde(y, l) { var b = J.bordes, i = Math.max(0, Math.min(b.length / 2 - 1.001, (y + J.antes) / 3)), k = Math.floor(i), f = i - k; return (b[k * 2 + l] * (1 - f) + b[Math.min(k * 2 + 2 + l, b.length - 2 + l)] * f) / 10; }
    function lote(a) { var b = bufer(new Float32Array(a)); return [vao([[G.lado, 2, gl.FLOAT, false, 0, 0], [b, 4, gl.FLOAT, false, 24, 0, 1], [b, 2, gl.FLOAT, false, 24, 16, 1]]), a.length / 6]; }
    function gente() {
      var N = [], C = [], L = [], i, y, l;
      // dos filas, de lo más lejano a lo más cercano: la cámara avanza y ese orden vale siempre
      for (i = 26; i > -44; i--) for (l = 1; l > -2; l -= 2) {
        y = i * PASO + (l < 0 ? 1.25 : 0) + (i ? (az(i * 5.3 + l) - .5) * .5 : 0); if (l > 0 && i < 0 && i > -3) continue; var fi = i || l < 0 ? 1 + Math.floor(az(i * 9.1 + l * 3) * 2) : 0; if (i && az(i * 4.7 + l) > .72) fi = 0;
        var ta = i || l < 0 ? .95 + .1 * az(i * 2.9 + l * 11) : 1, x = l * FILA + (i ? (az(i * 7.7 + l) - .5) * .18 : 0), de = NAZ.de[fi]; N.push(x, y, 0, az(i + l * 50), ta, l > 0 ? 1 : -1, fi, az(i * 1.7 + l)); L.push(x, y - .05, (NAZ.h * (1 - de[1]) + NAZ.z0 + .06) * ta, az(i * 3 + l), .8, .62);
      }
      // velas al pie de las casas; donde la calle cambia de ancho de golpe no, que quedarían dentro de una
      for (y = 74; y > -J.antes; y -= .47) for (l = 0; l < 2; l++) if (Math.abs(borde(y - 1.6, l) - borde(y + 1.6, l)) < .9) for (var g = 0; g < (az(y * 3 + l) > .45 ? 2 : 1); g++) { var b = borde(y, l) - .30 - g * .16 - az(y * 5 + l) * .1, H = .16 + .42 * Math.pow(az(y * 7.3 + l * 9 + g * 3), 1.6), xx = (l ? 1 : -1) * b, yy = y + (az(y * 11 + g + l) - .5) * .3; C.push(xx, yy, H, az(y + l + g), .75 + .5 * az(y * 2.1 + g), 0, 0, az(y * 1.3 + l)); L.push(xx, yy, H + .06, az(y * 3.3 + l), .34, .50); }
      var bn = bufer(new Float32Array(N)), bc = bufer(new Float32Array(C)), at = function (b) { return vao([[G.q, 2, gl.FLOAT, false, 0, 0], [b, 4, gl.FLOAT, false, 32, 0, 1], [b, 4, gl.FLOAT, false, 32, 16, 1]]); }; G.nazs = N.length / 8; G.naz = at(bn); G.velas = C.length / 8; G.vela = at(bc);
      var br = lote;
      G.llamas = br(L);
      // la cofradía entera por su recorrido, y las farolas de la ciudad
      var r = J.ruta, Q = []; for (i = 2; i < r.length; i += 2) { var ax = r[i - 1] / 10, ay = r[i - 2] / 10, cx = r[i + 1] / 10, cy = r[i] / 10, d = Math.hypot(cx - ax, cy - ay); for (var z = 0; z < d; z += 7) { var px = ax + (cx - ax) * z / d, py = ay + (cy - ay) * z / d; if (py > -J.antes + 8 && py < 70 && Math.abs(px) < 7) continue; Q.push(px + (az(z + i) - .5) * 3, py + (az(z * 3 + i) - .5) * 3, 1.5, az(z + i * 3), 1.5, 1); } } G.ruta = br(Q);
      var f = J.luces, W = []; for (i = 0; i < f.length; i += 2) { px = f[i + 1] / 5; py = f[i] / 5; if (Math.abs(px) < 9 && py > -J.antes && py < 76) continue; W.push(px, py, 4.2, az(i * 1.1), 3.4, (.35 + .5 * az(i * 2.7)) * (1 - .93 * ss(3000, 5700 + 700 * Math.sin(3 * Math.atan2(py, px) + 1), Math.hypot(px, py)))); } G.farolas = br(W);
    }
    function pueblos() {
      var i, z, br = lote, e = new Int16Array(crudo[1]), y8 = new Uint8Array(crudo[1]), E = [], PU = []; for (i = 0; i < e.length; i += 3) { var xk = e[i] / 20, yk = e[i + 1] / 20, lz = y8[i * 2 + 4] / 255; if (lz < .02) lz = .10; var zk = Math.sqrt(R * R - xk * xk - yk * yk) - R + .02, gx = km[0] * xk + km[4] * yk + km[8] * zk + km[12], gy = km[1] * xk + km[5] * yk + km[9] * zk + km[13], gd = Math.hypot(gx, gy); if (gd < 7500) continue; E.push(xk, yk, zk, az(i), 1, lz);
        // cada pueblo brilla lo que brilla de verdad, y hacia el borde del corro se apagan: que no se vea dónde acaba
        var pz = (.10 + .90 * Math.min(1, lz * 1.7)) * (1 - ss(18000, 58000, gd)), qa = 6.283 * az(i * 4.7); gx += Math.cos(qa) * 1500 * az(i * 5.3); gy += Math.sin(qa) * 1500 * az(i * 5.3);
        if (gd < 60000) PU.push(gx, gy, 0, az(i), 900 * (.3 + lz), (.10 + .16 * lz) * (.3 + .7 * pz));
        if (gd < 60000) for (z = 0; z < 16 + 110 * lz * (.4 + az(i * 1.9)); z++) { var ra = 1900 * (.22 + lz) * Math.pow(az(i + z * 3.7), .9) * (.4 + az(z + i * 1.9)), an = 6.283 * az(i * 1.3 + z * 7.1); PU.push(gx + Math.cos(an) * ra, gy + Math.sin(an) * ra, 0, az(z + i), 4, (.5 + .6 * az(z * 2.3 + i)) * pz); } } G.cerca = br(PU); G.pueblos = br(E); crudo = null;
    }
    // el mapa de luz: por dónde va la cofradía (rojo) y las farolas (verde), 640 m de lado
    function reflejos() {
      var n = 512, t = document.createElement('canvas'), c = t.getContext('2d'), k = n / 640; t.width = t.height = n; c.fillStyle = '#000'; c.fillRect(0, 0, n, n); c.globalCompositeOperation = 'lighter'; c.setTransform(k, 0, 0, k, n / 2, n / 2);
      var h = document.createElement('canvas'), q = h.getContext('2d'), g; h.width = h.height = 48; g = q.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, 'rgba(0,120,0,1)'); g.addColorStop(.4, 'rgba(0,55,0,1)'); g.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = g; q.fillRect(0, 0, 48, 48);
      var f = J.luces, i; for (i = 0; i < f.length; i += 2) { var x = f[i + 1] / 5, y = f[i] / 5; if (Math.abs(x) > 330 || Math.abs(y) > 330) continue; c.drawImage(h, x - 15, y - 15, 30, 30); } luces = t;
    }
    function camino() {
      var t = luces, c = t.getContext('2d'), i;
      c.lineJoin = c.lineCap = 'round'; var r = J.ruta; [[26, 14], [19, 24], [13, 44], [9, 80]].forEach(function (z) { c.lineWidth = z[0]; c.strokeStyle = 'rgb(' + z[1] + ',0,0)'; c.beginPath(); for (i = 0; i < r.length; i += 2) c.lineTo(r[i + 1] / 10, r[i] / 10); c.stroke(); c.beginPath(); c.moveTo(0, -J.antes); c.lineTo(0, 74); c.stroke(); });
      X.lu = textura(t, { suelta: true }); luces = null;
    }

    // r: dónde está en la pantalla (px) la imagen de la órbita y, al final, la de la otra página; s: de 0 a 1
    S.baja = function (v0, s, r, seg, dpr, corre) {
      var f = FIN[v], L0 = Math.log(cam.lejos), L1 = Math.log(f.d), ll = s <= 0 ? L0 : L0 + (L1 - L0) * s, l = Math.exp(ll), W = lienzo.width, H = lienzo.height, foc = r.h / 2 / cam.T, T0 = [meta[0], meta[1], meta[2]];
      var sit = function () { var d = V3.mas([0, 0, 0], cam.O, -1), z = V3.dot(d, cam.F); return [r.x + r.w / 2 + V3.dot(d, cam.D) / z * foc, r.y + r.h / 2 - V3.dot(d, cam.U) / z * foc]; }(), el = elv(ll), a = azi(ll), ce = Math.cos(el), m = 1 - ss(.0, .86, s), g = ss(9.6, L0 - .15, ll);
      var O = [T0[0] + Math.sin(a) * ce * l - (FILA - mir(ll)) * (1 - ss(400, 4000, l)), -Math.cos(a) * ce * l, T0[2] + Math.sin(el) * l]; if (s <= 0) O = cam.O.map(function (x) { return x * 1000; });
      var fr = [-Math.sin(a), Math.cos(a), 0], F0 = cam.F, U0 = cam.U, D0 = cam.D; if (s > 0) { F0 = V3.uni(V3.mix(fr, cam.F, g)); D0 = V3.mix([Math.cos(a), Math.sin(a), 0], cam.D, g); D0 = V3.uni(V3.mas(D0, F0, -V3.dot(D0, F0))); U0 = V3.por(D0, F0); }
      var la = Math.sin(Math.PI * ss(.30, .97, s)); la = -.20 * la * la * (s > 0 ? 1 : 0); if (la) { var cl = Math.cos(la), sl = Math.sin(la), D9 = D0; D0 = V3.mix(D0, D0, 0).map(function (x, i) { return x * cl + U0[i] * sl; }); U0 = U0.map(function (x, i) { return x * cl - D9[i] * sl; }); }
      var X1 = r.x + r.w * f.x, Y1 = r.y + r.h * f.y, ce2 = .9 * ss(0, .24, s) * (1 - ss(.50, .88, s)), tx = (X1 + (sit[0] - X1) * m) * (1 - ce2) + W / dpr * .5 * ce2, ty = (Y1 + (sit[1] - Y1) * m) * (1 - ce2) + H / dpr * .53 * ce2, d = V3.mas(T0, O, -1), cy = r.y + r.h / 2, A = Math.atan2(V3.dot(d, U0), V3.dot(d, F0)), re = 1 - ss(12, 90, l), an = s <= 0 ? 0 : (A - Math.atan((cy - ty) / foc)) * (1 - re);
      var cs = Math.cos(an), sn = Math.sin(an), F = V3.mix(F0, F0, 0).map(function (x, i) { return x * cs + U0[i] * sn; }), Up = U0.map(function (x, i) { return x * cs - F0[i] * sn; }), z = V3.dot(d, F); if (s > 0) cy = ty + V3.dot(d, Up) / z * foc; var cx = s <= 0 ? r.x + r.w / 2 : tx - V3.dot(d, D0) / z * foc, K = O.map(function (x) { return x / 1000; }), h = Math.hypot(K[0], K[1], K[2] + R) - R;
      var br = 1 - ss(60, 420, l), ve = 1 - ss(2500, 7000, l), k = s <= 0 ? 1 : 1 - ss(0, .13, s);
      gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL);
      function usa(n) { var a = P[n]; gl.useProgram(a); gl.uniform3fv(U(a, 'O'), O); gl.uniform3fv(U(a, 'F'), F); gl.uniform3fv(U(a, 'U'), Up); gl.uniform3fv(U(a, 'D'), D0); gl.uniform4f(U(a, 'v'), cx * dpr, H - cy * dpr, foc * dpr, 0); gl.uniform4f(U(a, 'w'), W / 2, H / 2, dpr, 0); gl.uniform1f(U(a, 's'), seg); gl.uniform1f(U(a, 'l'), l); gl.uniform1f(U(a, 'br'), br); gl.uniform1f(U(a, 've'), ve); return a; }
      function tex(a, n, t, i) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, X[t]); gl.uniform1i(U(a, n), i); }
      var p;
      if (l < 7000) { // las casas primero: lo que tapan no se pinta
        p = usa('muro'); tex(p, 'm', 'fachada', 0); tex(p, 'lu', 'lu', 1); tex(p, 'lc', 'lc', 3); gl.bindVertexArray(G.muro); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.muros);
        p = usa('teja'); tex(p, 'lu', 'lu', 1); tex(p, 'lc', 'lc', 3); gl.bindVertexArray(G.teja); gl.drawElements(gl.TRIANGLES, G.caras, gl.UNSIGNED_SHORT, 0);
      }
      p = usa('suelo'); gl.uniform3fv(U(p, 'K'), K); gl.uniform3fv(U(p, 'O1'), cam.O); gl.uniform3fv(U(p, 'F1'), cam.F); gl.uniform3fv(U(p, 'U1'), cam.U); gl.uniform3fv(U(p, 'D1'), cam.D); gl.uniform4f(U(p, 'v1'), cam.T * r.w / r.h, cam.T, 0, 0); gl.uniform1f(U(p, 'h'), h); gl.uniform1f(U(p, 'k'), k); gl.uniform1f(U(p, 'n'), S.n = (S.n + 7) % 97); tex(p, 'm', 'fin', 0); tex(p, 'lu', 'lu', 1); tex(p, 'lc', 'lc', 3); tex(p, 'ad', 'suelo', 2); gl.bindVertexArray(G.pleno); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
      if (l < 600) {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); p = usa('balc'); tex(p, 'lu', 'lu', 1); tex(p, 'lc', 'lc', 3); gl.bindVertexArray(G.balc); gl.drawArraysInstanced(gl.TRIANGLES, 0, 42, G.balcs); gl.depthMask(true);
        gl.depthMask(false); p = usa('som'); gl.bindVertexArray(G.naz); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.nazs); gl.depthMask(true);
        p = usa('vela'); tex(p, 'm', 'cirio', 0); tex(p, 'm2', 'llama', 1); gl.bindVertexArray(G.vela); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.velas);
      }
      if (l < 1500) { p = usa('naz'); gl.uniform1f(U(p, 've'), 1 - ss(500, 1500, l)); tex(p, 'm', 'naz', 0); tex(p, 'm2', 'llama', 1); gl.uniform3f(U(p, 'z0'), NAZ.w, NAZ.h, NAZ.z0); gl.uniform4fv(U(p, 'T'), [].concat.apply([], NAZ.de.map(function (x) { return x.slice(2); }))); gl.uniform4fv(U(p, 'M'), [].concat.apply([], NAZ.de.map(function (x) { return [x[0], x[1], 0, 0]; }))); gl.bindVertexArray(G.naz); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.nazs); }
      gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); p = usa('bri'); var UNO = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], bri = function (g, A, a, b, c, e, ad) { if (c < .004) return; gl.uniform1f(U(p, 'pega'), ad || .5); gl.uniformMatrix4fv(U(p, 'A'), false, A); gl.uniform4f(U(p, 'j'), a, b, c, e); gl.bindVertexArray(g[0]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g[1]); };
      if (s > 0) bri(G.pueblos, km, 420, 2.4, (1.4 + 2.6 * ss(30000, 90000, l)) * (1 - .55 * k) * ss(12000, 60000, l), .55);
      if (l < 200000) bri(G.cerca, UNO, 1.6, 1.4, (1.5 + .7 * ss(15000, 40000, l)) * (1 - ss(60000, 190000, l)), .3);
      if (l < 160000) bri(G.farolas, UNO, 1.6, 1.5, (.95 + 2.4 * ss(400, 2000, l)) * (1 - .8 * ss(7000, 60000, l)) * (1 - ss(60000, 160000, l)), .75 - .45 * ss(500, 4000, l));
      if (l < 60000) bri(G.ruta, UNO, 1.5, 1.9, 1.6 * (1 - ss(20000, 60000, l)), .40);
      if (l < 9000) bri(G.llamas, UNO, 1.15, 1.5, .85 * (1 - ss(4000, 9000, l)), .8, .08); // pegadas a la pared: que no se vean a través
      gl.depthMask(true); gl.bindVertexArray(null);
    };
    S.tope = function (v0, z) { return 1 + Math.log(z) / Math.log(cam.lejos / FIN[v].d); };
    S.zum = function (v0, s) { return Math.pow(cam.lejos / FIN[v].d, s - 1); };
    S.mide = function (f) { var p = new Uint8Array(4), t = performance.now(); if (f) f(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); return performance.now() - t; };
    S.suelta = function () { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
    return S;
  };
})();
