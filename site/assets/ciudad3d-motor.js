/* Ocho Capitales · motor de la ciudad en 3D (WebGL2). Lo genera tools/ciudad3d-motor.mjs desde el código de la app: no se edita aquí. */
(function (raiz) {
'use strict';
// ---- luz
const RAD = Math.PI / 180;
const hex = (s)=>[
        1,
        3,
        5
    ].map((i)=>parseInt(s.slice(i, i + 2), 16) / 255);
const mezcla = (a, b, k)=>a.map((v, i)=>v + (b[i] - v) * k);
const num = (a, b, k)=>a + (b - a) * k;
function sol(t, dec = 3.45, lon = -5.99, lat = 37.386) {
    const f = lat * RAD, d = dec * RAD, H = ((t - 120) / 4 + lon - 180 - 1.2) * RAD;
    const al = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H));
    return {
        e: -Math.cos(d) * Math.sin(H),
        n: Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(H),
        u: Math.sin(al),
        alt: al / RAD
    };
}
function solEn(fecha, t, lon, lat) {
    const m0 = Date.parse(`${fecha}T00:00:00Z`);
    if (Number.isNaN(m0)) return sol((t % 1440 + 1440) % 1440, undefined, lon, lat);
    const ya = m0 + t * 60000, y = new Date(ya).getUTCFullYear();
    const domingo = (mes)=>{
        const u = new Date(Date.UTC(y, mes, 31, 2));
        return +u - u.getUTCDay() * 864e5;
    };
    const verano = ya >= domingo(2) && ya < domingo(9), n = (ya - Date.UTC(y, 0, 0)) / 864e5;
    return sol(((t + (verano ? 0 : 60)) % 1440 + 1440) % 1440, -23.44 * Math.cos((n + 10) * 2 * Math.PI / 365.24), lon, lat);
}
const FILAS = [
    [
        -14,
        '#9fb2f2',
        .5,
        '#5660a6',
        1,
        '#3d3569',
        '#14122f',
        1,
        2.5
    ],
    [
        -7,
        '#9aa5ea',
        .4,
        '#5c5fa4',
        1,
        '#64497a',
        '#1d1c47',
        1,
        1.8
    ],
    [
        -2.5,
        '#ff9a6a',
        .36,
        '#7566a0',
        1,
        '#c96f62',
        '#262650',
        .9,
        .85
    ],
    [
        1.5,
        '#ff8a48',
        1.15,
        '#75679a',
        .78,
        '#ee9a62',
        '#35396f',
        .6,
        .35
    ],
    [
        8,
        '#ffb876',
        1.5,
        '#8d92b4',
        .62,
        '#dfb791',
        '#3b4c7c',
        .4,
        0
    ],
    [
        20,
        '#ffdcae',
        1.3,
        '#97a6c4',
        .56,
        '#c3c6c8',
        '#3f5f86',
        .3,
        0
    ],
    [
        45,
        '#ffedd0',
        1.12,
        '#9fb0cc',
        .54,
        '#bcc8d0',
        '#456a92',
        .25,
        0
    ]
].map((f)=>f.map((v)=>typeof v === 'string' ? hex(v) : v));
function cielo(t, lluvia = 0, s = sol((t % 1440 + 1440) % 1440)) {
    let i = 1;
    while(i < FILAS.length - 1 && s.alt > FILAS[i][0])i++;
    const a = FILAS[i - 1], b = FILAS[i], k = Math.max(0, Math.min(1, (s.alt - a[0]) / (b[0] - a[0])));
    const fs = num(a[2], b[2], k), fa = num(a[4], b[4], k);
    const o = {
        s,
        sol: mezcla(a[1], b[1], k).map((v)=>v * fs),
        amb: mezcla(a[3], b[3], k).map((v)=>v * fa),
        hor: mezcla(a[5], b[5], k),
        cen: mezcla(a[6], b[6], k),
        cir: num(a[7], b[7], k),
        far: num(a[8], b[8], k)
    };
    if (!lluvia) return o;
    const g = lluvia * Math.max(0, Math.min(1, (s.alt + 4) / 8));
    return {
        ...o,
        sol: o.sol.map((v)=>v * (1 - lluvia)),
        amb: mezcla(o.amb, [
            .36,
            .41,
            .5
        ], g),
        hor: mezcla(o.hor, [
            .44,
            .49,
            .56
        ], g),
        cen: mezcla(o.cen, [
            .13,
            .16,
            .23
        ], g),
        cir: Math.max(.75, o.cir),
        far: Math.max(.45 * lluvia, o.far)
    };
}
// ---- camara
function camara(v, W, H) {
    const D = 648 / v.e;
    return {
        x: v.x,
        y: v.y,
        e: v.e,
        W,
        H,
        sr: Math.sin(v.rum * RAD),
        cr: Math.cos(v.rum * RAD),
        si: Math.sin(v.inc * RAD),
        ci: Math.cos(v.inc * RAD),
        D,
        f: v.e * D,
        ox: W / 2,
        oy: H * v.py,
        near: D * 0.12
    };
}
function proyecta(k, x, y, z = 0) {
    const a = x - k.x, b = y - k.y, X = a * k.cr - b * k.sr, Y = a * k.sr + b * k.cr, d = k.D - Y * k.si - z * k.ci, w = Math.max(d, k.near);
    return [
        k.ox + X * k.f / w,
        k.oy + (Y * k.ci - z * k.si) * k.f / w,
        d
    ];
}
function suelo(k, sx, sy) {
    const u = (sx - k.ox) / k.f, w = (sy - k.oy) / k.f, Y = w * k.D / (k.ci + w * k.si), X = u * (k.D - Y * k.si);
    return [
        k.x + X * k.cr + Y * k.sr,
        k.y - X * k.sr + Y * k.cr
    ];
}
const angulo = (a, b, k)=>a + (((b - a) % 360 + 540) % 360 - 180) * k;
function acerca(a, b, dt) {
    const k = 1 - Math.exp(-dt / 210), kr = 1 - Math.exp(-dt / 265);
    const v = {
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k,
        e: a.e + (b.e - a.e) * k,
        inc: a.inc + (b.inc - a.inc) * k,
        py: a.py + (b.py - a.py) * k,
        rum: angulo(a.rum, b.rum, kr)
    };
    const giro = Math.abs(angulo(0, b.rum - v.rum, 1));
    return {
        v,
        quieta: Math.hypot(b.x - v.x, b.y - v.y) * v.e < 0.4 && Math.abs(b.e / v.e - 1) < 0.002 && giro < 0.06 && Math.abs(b.inc - v.inc) < 0.05 && Math.abs(b.py - v.py) < 0.001
    };
}
// ---- cortejo
const acumula = (p)=>{
    let s = 0;
    return p.map((q, i)=>s += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0);
};
const interpola = (xs, ys, x)=>{
    if (x <= xs[0]) return ys[0];
    for(let i = 1; i < xs.length; i++)if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1);
    return ys[ys.length - 1];
};
function cortejo(h, color) {
    const p = h.t.paso?.length ? h.t.paso : h.t.cruz, z = h.t.cruz?.length ? h.t.cruz : h.t.paso;
    if (!p || !z || p.length < 2) return null;
    const S = acumula(p);
    let s = 0;
    const zS = z.map((q)=>{
        let m = 1e9, b = s;
        for(let i = 1; i < p.length; i++){
            if (S[i] < s || S[i - 1] > s + 900) continue;
            const a = p[i - 1], c = p[i], dx = c[0] - a[0], dy = c[1] - a[1], k = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
            const d = Math.hypot(a[0] + k * dx - q[0], a[1] + k * dy - q[1]), sk = S[i - 1] + k * (S[i] - S[i - 1]);
            if (d < m - 3 && sk >= s) {
                m = d;
                b = sk;
            }
        }
        return s = b;
    });
    return {
        s: h.s,
        n: h.n,
        c: color,
        p,
        S,
        T: p.map((q)=>q[2]),
        zS,
        zT: z.map((q)=>q[2]),
        largo: S[S.length - 1],
        ini: z[0][2],
        fin: p[p.length - 1][2]
    };
}
function enS(h, s) {
    let a = 1, b = h.S.length - 1;
    while(a < b){
        const m = a + b >> 1;
        if (h.S[m] < s) a = m + 1;
        else b = m;
    }
    const p = h.p[a - 1], q = h.p[a], k = Math.max(0, Math.min(1, (s - h.S[a - 1]) / (h.S[a] - h.S[a - 1] || 1))), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [
        p[0] + k * (q[0] - p[0]),
        p[1] + k * (q[1] - p[1]),
        -(q[1] - p[1]) / L,
        (q[0] - p[0]) / L,
        p[8] && q[8] ? 1 : 0
    ];
}
function tramo(h, t) {
    if (t < h.ini || t > h.fin) return null;
    const a = t < h.T[0] ? 0 : interpola(h.T, h.S, t);
    return {
        a,
        b: Math.max(a, interpola(h.zT, h.zS, t)),
        fuera: t >= h.T[0]
    };
}
// ---- sombreadores
const cab = (c, esc)=>`#version 300 es
precision highp float;precision highp int;precision mediump sampler2D;precision mediump sampler2DShadow;
#define TAPS ${c.taps}
#define E ${esc.toFixed(4)}
#define RUIDO ${c.ruido}
#define SUAVE ${c.suave}
`;
const COM = `uniform vec3 uSol,uDir,uAmb,uHor,uCen,uOjo;uniform vec4 uVen,uTodo;uniform float uCir,uFar,uLlu,uT,uLej;uniform sampler2D tCir,tFar;
#if TAPS>0
uniform mediump sampler2DShadow tSom;uniform mat4 mSom;uniform float uTx;
float som(vec3 p,vec3 n){vec3 s=(mSom*vec4(p+n*.8,1.)).xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;s.z-=.0013;
#if TAPS>1
 return .25*(texture(tSom,s+vec3(-.7,-.3,0.)*uTx)+texture(tSom,s+vec3(.3,-.7,0.)*uTx)+texture(tSom,s+vec3(.7,.3,0.)*uTx)+texture(tSom,s+vec3(-.3,.7,0.)*uTx));
#else
 return texture(tSom,s);
#endif
}
#else
float som(vec3 p,vec3 n){return 1.;}
#endif
mediump float h1(highp vec2 p){highp vec2 q=fract(p*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x);}
#if RUIDO
mediump float rui(highp vec2 p){highp vec2 i=floor(p);mediump vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
#else
#define rui(p) .5
#endif
mediump vec2 lc(highp vec2 p){highp vec2 u=(p-uVen.xy)/uVen.zw;mediump vec2 b=smoothstep(0.,.06,u)*(1.-smoothstep(.94,1.,u));return texture(tCir,u).rg*b.x*b.y;}
mediump float lf(highp vec2 p){return texture(tFar,(p-uTodo.xy)/uTodo.zw).r;}
mediump vec3 fin(mediump vec3 c,highp vec3 p){highp float d=distance(p.xy,uOjo.xy)/uLej;mediump float k=1.-exp(-pow(max(0.,d-.35)*1.15,1.7));c=mix(c,uHor,clamp(k,0.,1.));c*=.69;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14)*.98;return mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.1);}
`;
const V_M = `layout(location=0)in vec4 aS;layout(location=1)in vec2 aU;layout(location=2)in vec4 aD;uniform mat4 mVP;
#ifdef COLOR
out vec3 p;flat out vec2 n;out vec4 d;
#endif
void main(){float s=float(gl_VertexID&1),z=float(gl_VertexID>>1)*aU.x*.1;vec2 a=aS.xy*E,b=aS.zw*E;vec3 q=vec3(mix(a,b,s),z);gl_Position=mVP*vec4(q,1.);
#ifdef COLOR
 vec2 t=b-a;float l=max(.01,length(t));p=q;n=vec2(t.y,-t.x)/l;d=vec4(aU.y*.1+l*s,aD.x/255.,aD.y,aU.x*.1);
#endif
}`;
const F_M = `in vec3 p;flat in vec2 n;in vec4 d;out vec4 o;void main(){float id=d.y,k=d.z,H=d.w,z=p.z,t=fract(id*3.3+.013);mediump vec3 a=k>.5&&k<1.5?vec3(.74,.60,.44):t<.52?vec3(.86,.83,.78):t<.74?vec3(.88,.72,.47):t<.86?vec3(.70,.36,.27):vec3(.83,.72,.66),emi=vec3(0.);
 if(k<.5||k>1.5){vec2 c=vec2(d.x/3.1,z/3.4),g=fract(c),ce=floor(c);float an=fwidth(c.x)+fwidth(c.y),le=1.-smoothstep(.35,1.1,an);if(le>0.){float v=smoothstep(.30,.36,g.x)*(1.-smoothstep(.64,.70,g.x))*smoothstep(.16,.2,g.y)*(1.-smoothstep(.78,.82,g.y))*step(z,H-1.1)*step(2.,H-2.)*le;float hv=h1(ce+id*91.);a=mix(a,vec3(.16,.15,.17),v*.8);emi=vec3(1.,.68,.34)*(v*step(.72,hv)*(.35+.9*fract(hv*17.))*uFar*.85);a*=1.-.22*(1.-smoothstep(.0,.05,abs(g.y-.08)))*le;}}
 if(z<1.4)a=mix(a,vec3(.62,.45,.24),.55);if(z>H-.7)a*=.86;
 float ld=max(0.,dot(n,uDir.xy));float s=ld>0.&&uSol.r>.02?som(p,vec3(n,0.)):0.;mediump vec3 L=uSol*ld*s+uAmb*(.85*mix(.62,1.,clamp(z/max(6.,H*.8),0.,1.)));
 vec2 q=p.xy+n*1.6;mediump vec2 C=lc(q);if(C.x+C.y>.01){float g=max(0.,lc(q+n*4.).x-C.x*.55);L+=vec3(1.,.58,.22)*((C.x*.45+g*2.2)*exp(-pow(max(0.,z)/8.5,1.3))*uCir*2.6)+vec3(1.,.50,.18)*(C.y*uCir*.3*exp(-z/16.));}
 if(uFar>0.){L+=vec3(1.,.66,.33)*(lf(q)*.75*exp(-abs(z-3.)/3.6)*uFar);}
 o=vec4(fin(a*L+emi,p),1.);}`;
const V_T = `layout(location=0)in vec3 aP;layout(location=1)in vec2 aD;uniform mat4 mVP;out vec3 p;flat out vec2 d;void main(){p=vec3(aP.xy*E,aP.z*.1);d=vec2(aD.x/255.,aD.y);gl_Position=mVP*vec4(p,1.);}`;
const F_T = `in vec3 p;flat in vec2 d;out vec4 o;void main(){float id=d.x,k=d.y,t=fract(id*13.7+.007);mediump vec3 a=k>.5&&k<1.5?vec3(.63,.52,.43):t<.34?vec3(.47,.30,.23):t<.84?vec3(.62,.55,.49):vec3(.53,.37,.30);
#if RUIDO
 a*=.84+.22*rui(p.xy*.45+id*50.)+.05*h1(floor(p.xy*2.2))+.05*sin(p.x*2.6+p.y*1.4)*step(t,.34);
#else
 a*=.95;
#endif
 float ld=max(0.,uDir.z);float s=uSol.r>.02?som(p,vec3(0.,0.,1.)):0.;mediump vec3 L=uSol*ld*s+uAmb*1.15;mediump vec2 C=lc(p.xy);L+=vec3(1.,.60,.24)*(C.x*exp(-p.z/3.2)*uCir*2.5)+vec3(1.,.50,.18)*(C.y*uCir*.36*exp(-p.z/14.));if(uFar>0.)L+=vec3(1.,.66,.33)*(lf(p.xy)*exp(-p.z/3.)*uFar*.75);
 mediump vec3 c=a*L;if(uLlu>0.)c=c*(1.-.28*uLlu)+uHor*(.15*uLlu*smoothstep(.48,.78,rui(p.xy*.11)));o=vec4(fin(c,p),1.);}`;
const V_S = `layout(location=0)in vec4 aP;uniform mat4 mVP;out vec3 p;flat out float k;void main(){p=vec3(aP.xy*E,aP.z*.01);k=aP.w;gl_Position=mVP*vec4(p,1.);}`;
const F_S = `uniform float uBor;in vec3 p;flat in float k;out vec4 o;void main(){float j=k,ag=0.;mediump vec3 mar=vec3(0.);mediump vec3 a;mediump vec2 C=lc(p.xy);mediump float F=uFar>0.?lf(p.xy):0.;
 if(k>11.5&&k<12.5){vec2 q=p.xy*.09;
#if RUIDO
 float w=rui(q*vec2(1.3,3.)+uT*vec2(.25,.12))+rui(q*vec2(3.1,1.7)-uT*vec2(.2,.3))-1.;
#else
 float w=.35*sin(q.x*1.9+q.y*4.+uT*.5)+.25*sin(q.y*2.3-q.x*3.7-uT*.4);
#endif
 a=mix(uCen,uHor,.33+.10*w)*.62;o=vec4(fin(a+vec3(1.,.62,.28)*((F*uFar*.5+C.y*uCir*.8)*(.7+.5*w))+uSol*(pow(clamp(.5+.5*w,0.,1.),14.)*.18),p),1.);ag=uBor>0.?1.-smoothstep(.55,.92,length(p.xy)/(32767.*E)):1.;if(ag>=1.)return;mar=o.rgb;j=0.;}
 a=j<9.5?vec3(.45,.40,.39):j<10.5?vec3(.60,.50,.40):j<11.5?vec3(.17,.25,.13):j>13.5?vec3(.74,.63,.45):vec3(.33,.31,.33);
#if RUIDO
 a*=.92+.12*h1(floor(p.xy*.8));
#endif
 float ld=max(0.,uDir.z);float s=uSol.r>.02?som(p,vec3(0.,0.,1.)):0.;mediump vec3 L=uSol*ld*s+uAmb*1.15+vec3(1.,.60,.24)*(C.x*uCir*2.5)+vec3(1.,.50,.18)*(C.y*uCir*.36)+vec3(1.,.66,.33)*(F*uFar*.75);
#if TAPS==0
 L*=j<11.?.8:1.;
#endif
 mediump vec3 c=a*L;if(uLlu>0.){float br=rui(p.xy*.11)*.6+rui(p.xy*.37)*.4;c=c*(1.-.28*uLlu)+uHor*(.27*uLlu*smoothstep(.48,.78,br))+vec3(1.,.62,.28)*(C.x*.5);}o=vec4(mix(fin(c,p),mar,ag),1.);}`;
const V_A = `layout(location=0)in vec3 aC;layout(location=1)in vec4 aP;uniform mat4 mVP;out vec3 p;out vec3 n;flat out float id;void main(){float r=aP.z*.1;n=vec3(aC.xy,aC.z-.75);p=vec3(aP.xy*E+aC.xy*r,1.8+r*aC.z);id=aP.w/255.;gl_Position=mVP*vec4(p,1.);}`;
const F_A = `in vec3 p;in vec3 n;flat in float id;out vec4 o;void main(){mediump vec3 N=normalize(n),a=mix(vec3(.10,.17,.07),vec3(.25,.33,.12),fract(id*7.7))*(.55+.5*smoothstep(0.,1.,N.z*.5+.5));float ld=max(0.,dot(N,uDir));mediump vec3 L=uSol*ld*(uSol.r>.02?som(p,N):0.)+uAmb*(.55+.6*(N.z*.5+.5))+vec3(1.,.55,.2)*(lc(p.xy).x*uCir*1.2);o=vec4(fin(a*L,p),1.);}`;
const F_0 = `void main(){}`;
const V_L = `layout(location=0)in vec4 aP;layout(location=1)in vec4 aQ;uniform vec4 uV;uniform float uR,uPx,uM;uniform vec2 uAB;flat out float f;void main(){vec2 p=aP.xy+aQ.xy*uM;f=uAB.y>=0.?step(uAB.x,aQ.z)*step(aQ.z,uAB.y)*aQ.w:1.;vec2 u=(p-uV.xy)/uV.zw*2.-1.;gl_Position=vec4(f>0.?u:vec2(9.),0.,1.);gl_PointSize=uR*2.*uPx;}`;
const F_L = `flat in float f;uniform float uR,uI,uA;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float m=d*uR*uR,w=(1.-d)*(1.-d);o=vec4(w/(1.+m*.045)*uI,w*uI*uA,0.,0.);}`;
const F_F = F_L.replace('flat in float f;', '');
const V_F = `layout(location=0)in vec2 aP;uniform vec4 uV;uniform float uPx;void main(){gl_Position=vec4((aP*E-uV.xy)/uV.zw*2.-1.,0.,1.);gl_PointSize=40.*uPx;}`;
const V_N = `layout(location=0)in vec4 aP;layout(location=1)in vec4 aQ;uniform mat4 mVP;uniform float uM,uAlt,uTam,uMin;uniform vec2 uAB,uRes;flat out float r;void main(){vec2 p=aP.xy+aQ.xy*uM;float v=step(uAB.x,aQ.z)*step(aQ.z,uAB.y)*aQ.w;vec4 q=mVP*vec4(p,0.,1.),q2=mVP*vec4(p,uAlt,1.);r=aP.z;float px=max(uMin,abs(q2.y/q2.w-q.y/q.w)*uRes.y*.5)*uTam;gl_Position=v>0.?(uTam>1.01?q2:mix(q,q2,.5)):vec4(9.,9.,9.,1.);gl_PointSize=min(px,90.);}`;
const F_N = `flat in float r;uniform vec3 uC,uLuz;out vec4 o;void main(){vec2 q=gl_PointCoord;float x=abs(q.x-.5),y=q.y;if(x>(y<.45?y*.30:.13+(y-.45)*.20))discard;o=vec4(mix(uC,vec3(.93,.9,.86),step(.5,y)*.75)*uLuz*(.8+.4*r)*(1.-.35*smoothstep(0.,.2,q.x-.5)),1.);}`;
const F_V = `flat in float r;uniform float uT,uK;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float p=.75+.25*sin(uT*9.+r*40.)*sin(uT*5.3+r*17.);o=vec4((vec3(1.,.93,.74)*(exp(-d*42.)*1.5)+vec3(1.,.55,.18)*(exp(-d*6.)*(1.-d)*.36))*(p*uK),0.);}`;
const V_P = `out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,0.,1.);}`;
const F_C = `in vec2 u;uniform vec3 uHor,uCen;uniform float uYh;out vec4 o;void main(){mediump vec3 c=mix(uHor,uCen,smoothstep(0.,.42,u.y-uYh))*.69;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14)*.98;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.1);o=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)*.012,1.);}`;
const F_K = `in vec2 u;uniform sampler2D t;uniform vec2 uPx;out vec4 o;mediump float l(mediump vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){mediump vec3 m=texture(t,u).rgb;
#if SUAVE
 mediump float a=l(texture(t,u+vec2(-.5,-.5)*uPx).rgb),b=l(texture(t,u+vec2(.5,-.5)*uPx).rgb),c=l(texture(t,u+vec2(-.5,.5)*uPx).rgb),d=l(texture(t,u+vec2(.5,.5)*uPx).rgb),e=l(m),mi=min(e,min(min(a,b),min(c,d))),ma=max(e,max(max(a,b),max(c,d)));
 if(ma-mi>max(.03,ma*.10)){vec2 q=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03,.008);q=clamp(q/(min(abs(q.x),abs(q.y))+r),-6.,6.)*uPx;mediump vec3 A=.5*(texture(t,u+q*(-.1667)).rgb+texture(t,u+q*.1667).rgb),B=A*.5+.25*(texture(t,u+q*-.5).rgb+texture(t,u+q*.5).rgb);mediump float L=l(B);m=L<mi||L>ma?A:B;}
#endif
 o=vec4(m,1.);}`;
const F_G = `in vec2 u;uniform float uT,uLlu;uniform vec2 uRes;out vec4 o;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float g(vec2 p,float s,float v){p=vec2(p.x+p.y*.09,p.y)*vec2(s,s*.055);float c=floor(p.x),f=fract(p.x)-.5,y=p.y+uT*v+h(vec2(c,3.))*9.,k=h(vec2(c,floor(y)));return (1.-smoothstep(.0,.10,abs(f+(k-.5)*.7)))*smoothstep(0.,.5,fract(y))*step(fract(y),.62)*step(.55,k);}
void main(){vec2 p=u*vec2(uRes.x/uRes.y,1.)*uRes.y/800.*uRes.x/uRes.x;o=vec4(vec3(.62,.70,.80)*((g(p,34.,2.4)*.5+g(p+3.,60.,2.)*.3)*.42*uLlu),0.);}`;
const V_R = `layout(location=0)in vec2 aP;uniform mat4 mVP;uniform float uTam;void main(){gl_Position=mVP*vec4(aP,.5,1.);gl_PointSize=uTam;}`;
const F_R = `uniform vec4 uC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);if(d>1.)discard;float b=(1.-smoothstep(.5,.62,d));o=vec4(mix(vec3(.08,.03,.11),uC.rgb,b),mix(.55,uC.a,b)*(1.-smoothstep(.85,1.,d)));}`;
// ---- motor
const CALIDAD = {
    alta: {
        esc: 2,
        som: 2048,
        taps: 4,
        luz: 512,
        ruido: 1,
        suave: 1,
        lej: 1.35
    },
    media: {
        esc: 1.5,
        som: 1024,
        taps: 1,
        luz: 384,
        ruido: 1,
        suave: 1,
        lej: 1
    },
    baja: {
        esc: 1,
        som: 0,
        taps: 0,
        luz: 256,
        ruido: 0,
        suave: 1,
        lej: 0.6
    }
};
const MAGIA = 0x3143434f;
const azar = (i)=>{
    const n = Math.sin(i * 91.7) * 43758.5;
    return n - Math.floor(n);
};
const PASO_N = 3.2, PASO_L = 6.4;
class Motor {
    g;
    info = {
        llamadas: 0,
        triangulos: 0,
        teselas: 0
    };
    nivel = 'media';
    lim = [
        0,
        0,
        1,
        1
    ];
    vb = {};
    J;
    te;
    nc;
    vs;
    vf;
    vq;
    vac;
    filas = [];
    caminos = new Map();
    P = {};
    tS = null;
    tC = null;
    tF = null;
    dest = null;
    zs = null;
    constructor(g, buf, nivel){
        this.g = g;
        const dv = new DataView(buf);
        if (dv.getUint32(0, true) !== MAGIA) throw new Error('No es un archivo de ciudad');
        const jl = dv.getUint32(4, true), b = new Uint8Array(buf, 8, jl);
        let s = '';
        for(let i = 0; i < jl; i += 4096)s += String.fromCharCode(...b.subarray(i, Math.min(jl, i + 4096)));
        const J = this.J = JSON.parse(s), sec = (k)=>new Uint8Array(buf, 8 + jl + J.sec[k][0], J.sec[k][1]);
        const L = J.te.reduce((a, t)=>[
                Math.min(a[0], t[0]),
                Math.min(a[1], t[1]),
                Math.max(a[2], t[2]),
                Math.max(a[3], t[3])
            ], [
            1e9,
            1e9,
            -1e9,
            -1e9
        ]);
        this.lim = [
            L[0] - 50,
            L[1] - 50,
            L[2] - L[0] + 100,
            L[3] - L[1] + 100
        ];
        for (const k of [
            'muros',
            'tejV',
            'arb',
            'sueV',
            'far'
        ])this.vb[k] = this.buffer(g.ARRAY_BUFFER, sec(k));
        for (const k of [
            'tejI',
            'sueI'
        ])this.vb[k] = this.buffer(g.ELEMENT_ARRAY_BUFFER, sec(k));
        const K = 6, cv = [
            0,
            0,
            2.1
        ], ci = [];
        for (const [q, z] of [
            [
                0.82,
                1.55
            ],
            [
                1,
                0.8
            ],
            [
                0.55,
                0.05
            ]
        ])for(let j = 0; j < K; j++){
            const w = (j + q) * 6.283 / K;
            cv.push(Math.cos(w) * q, Math.sin(w) * q, z);
        }
        for(let j = 0; j < K; j++){
            const n = (j + 1) % K;
            ci.push(0, 1 + j, 1 + n);
            for(let f = 0; f < 2; f++){
                const u = 1 + f * K;
                ci.push(u + j, u + K + j, u + K + n, u + j, u + K + n, u + n);
            }
        }
        this.nc = ci.length;
        this.vb.copa = this.buffer(g.ARRAY_BUFFER, new Float32Array(cv));
        this.vb.copaI = this.buffer(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ci));
        this.te = J.te.map(([x0, y0, x1, y1, h, mo, mn, ml, vo, io, inn, ao, an])=>({
                cx: (x0 + x1) / 2,
                cy: (y0 + y1) / 2,
                r: Math.hypot(x1 - x0, y1 - y0) / 2,
                h,
                mn,
                ml,
                io,
                inn,
                an,
                ao,
                d: 0,
                vm: this.vao(()=>{
                    this.at('muros', 0, 4, g.SHORT, 16, mo * 16, 1);
                    this.at('muros', 1, 2, g.SHORT, 16, mo * 16 + 8, 1);
                    this.at('muros', 2, 4, g.UNSIGNED_BYTE, 16, mo * 16 + 12, 1);
                }),
                vt: this.vao(()=>{
                    this.at('tejV', 0, 3, g.SHORT, 8, vo * 8);
                    this.at('tejV', 1, 2, g.UNSIGNED_BYTE, 8, vo * 8 + 6);
                    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.vb.tejI);
                }),
                va: an ? this.vao(()=>{
                    this.at('copa', 0, 3, g.FLOAT, 12, 0);
                    this.at('arb', 1, 4, g.SHORT, 8, ao * 8, 1);
                    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.vb.copaI);
                }) : null
            }));
        this.vs = this.vao(()=>{
            this.at('sueV', 0, 4, g.SHORT, 8, 0);
            g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.vb.sueI);
        });
        this.vf = this.vao(()=>this.at('far', 0, 2, g.SHORT, 4, 0));
        const S = 20000 / this.J.esc;
        this.vb.base = this.buffer(g.ARRAY_BUFFER, new Float32Array([
            -S,
            -S,
            0,
            9,
            S,
            -S,
            0,
            9,
            -S,
            S,
            0,
            9,
            S,
            S,
            0,
            9
        ]));
        this.vq = this.vao(()=>this.at('base', 0, 4, g.FLOAT, 16, 0));
        this.vac = g.createVertexArray();
        this.calidad(nivel);
    }
    buffer(tipo, datos) {
        const g = this.g, b = g.createBuffer();
        g.bindVertexArray(null);
        g.bindBuffer(tipo, b);
        g.bufferData(tipo, datos, g.STATIC_DRAW);
        return b;
    }
    at(b, l, n, t, paso, desde, div = 0) {
        const g = this.g;
        g.bindBuffer(g.ARRAY_BUFFER, this.vb[b]);
        g.enableVertexAttribArray(l);
        g.vertexAttribPointer(l, n, t, false, paso, desde);
        if (div) g.vertexAttribDivisor(l, div);
    }
    vao(f) {
        const g = this.g, v = g.createVertexArray();
        g.bindVertexArray(v);
        f();
        g.bindVertexArray(null);
        return v;
    }
    prog(v, f) {
        const g = this.g, p = g.createProgram();
        const partes = [
            [
                g.VERTEX_SHADER,
                v
            ],
            [
                g.FRAGMENT_SHADER,
                f
            ]
        ].map(([t, s])=>{
            const x = g.createShader(t);
            g.shaderSource(x, s);
            g.compileShader(x);
            g.attachShader(p, x);
            return x;
        });
        g.linkProgram(p);
        if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(partes.map((x)=>g.getShaderInfoLog(x)).join(' ') + g.getProgramInfoLog(p));
        for (const x of partes)g.deleteShader(x);
        const u = {};
        for (const m of (v + f).matchAll(/uniform\s+(?:mediump\s+|highp\s+)?\w+\s+([^;]+);/g))for (const n of m[1].split(',')){
            const k = n.trim(), l = g.getUniformLocation(p, k);
            if (l) u[k] = l;
        }
        return {
            p,
            u
        };
    }
    tex(w, h, sombra = false) {
        const g = this.g, t = g.createTexture(), b = g.createFramebuffer();
        g.bindTexture(g.TEXTURE_2D, t);
        g.texStorage2D(g.TEXTURE_2D, 1, sombra ? g.DEPTH_COMPONENT24 : g.RGBA8, w, h);
        for (const k of [
            g.TEXTURE_MIN_FILTER,
            g.TEXTURE_MAG_FILTER
        ])g.texParameteri(g.TEXTURE_2D, k, g.LINEAR);
        for (const k of [
            g.TEXTURE_WRAP_S,
            g.TEXTURE_WRAP_T
        ])g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
        if (sombra) {
            g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
            g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL);
        }
        g.bindFramebuffer(g.FRAMEBUFFER, b);
        g.framebufferTexture2D(g.FRAMEBUFFER, sombra ? g.DEPTH_ATTACHMENT : g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
        if (sombra) {
            g.drawBuffers([
                g.NONE
            ]);
            g.readBuffer(g.NONE);
        }
        return {
            t,
            b,
            w,
            h
        };
    }
    borra(x) {
        if (!x) return;
        this.g.deleteTexture(x.t);
        this.g.deleteFramebuffer(x.b);
        if (x.r) this.g.deleteRenderbuffer(x.r);
    }
    usa(p, U) {
        const g = this.g;
        g.useProgram(p.p);
        let n = 0;
        for(const k in U){
            const l = p.u[k], v = U[k];
            if (!l || v == null) continue;
            if (typeof v === 'number') g.uniform1f(l, v);
            else if ('t' in v) {
                g.activeTexture(g.TEXTURE0 + n);
                g.bindTexture(g.TEXTURE_2D, v.t);
                g.uniform1i(l, n++);
            } else if (v.length === 16) g.uniformMatrix4fv(l, false, v);
            else if (v.length === 2) g.uniform2f(l, v[0], v[1]);
            else if (v.length === 3) g.uniform3f(l, v[0], v[1], v[2]);
            else g.uniform4f(l, v[0], v[1], v[2], v[3]);
        }
    }
    calidad(n) {
        if (this.P.m && this.nivel === n) return;
        const g = this.g, c = CALIDAD[n], H = cab(c, this.J.esc), C = '#define COLOR\n';
        for(const k in this.P)g.deleteProgram(this.P[k].p);
        for (const t of [
            this.tS,
            this.tC,
            this.tF,
            this.dest
        ])this.borra(t);
        this.nivel = n;
        this.dest = null;
        this.zs = null;
        this.P = {
            m: this.prog(H + C + V_M, H + COM + F_M),
            t: this.prog(H + V_T, H + COM + F_T),
            s: this.prog(H + V_S, H + COM + F_S),
            a: this.prog(H + V_A, H + COM + F_A),
            l: this.prog(H + V_L, H + F_L),
            n: this.prog(H + V_N, H + F_N),
            v: this.prog(H + V_N, H + F_V),
            q: this.prog(H + V_P, H + F_C),
            g: this.prog(H + V_P, H + F_G),
            k: this.prog(H + V_P, H + F_K),
            r: this.prog(H + V_R, H + F_R),
            f: this.prog(H + V_F, H + F_F),
            ...c.som ? {
                zm: this.prog(H + V_M, H + F_0),
                zt: this.prog(H + V_T, H + F_0)
            } : null
        };
        this.tS = c.som ? this.tex(c.som, c.som, true) : null;
        this.tC = this.tex(c.luz, c.luz);
        const f = this.tF = this.tex(c.luz * 2, c.luz * 2);
        g.viewport(0, 0, f.w, f.h);
        g.clearColor(0, 0, 0, 0);
        g.clear(g.COLOR_BUFFER_BIT);
        g.disable(g.DEPTH_TEST);
        g.disable(g.CULL_FACE);
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE);
        this.usa(this.P.f, {
            uV: this.lim,
            uR: 20,
            uPx: f.w / this.lim[2],
            uI: 0.75,
            uA: 0
        });
        g.bindVertexArray(this.vf);
        g.drawArrays(g.POINTS, 0, this.J.sec.far[2]);
        g.disable(g.BLEND);
    }
    cortejos(hs) {
        const g = this.g;
        for (const f of this.filas)for (const x of f)g.deleteVertexArray(x.v);
        for(const k in this.vb)if (k.startsWith('fila')) {
            g.deleteBuffer(this.vb[k]);
            delete this.vb[k];
        }
        let n = 0;
        this.filas = hs.map((h, j)=>[
                [
                    PASO_N,
                    [
                        -1.9,
                        1.9
                    ]
                ],
                [
                    PASO_L,
                    [
                        0
                    ]
                ]
            ].map(([P, lados], x)=>{
                const a = [];
                for(let s = 0; s < h.largo; s += P){
                    const e = enS(h, s);
                    for (const m of lados)a.push(e[0] + e[2] * m, e[1] + e[3] * m, azar(++n), 0, e[3], -e[2], s, e[4] ? 0 : 1);
                }
                const k = `fila${j}-${x}`;
                this.vb[k] = this.buffer(g.ARRAY_BUFFER, new Float32Array(a));
                return {
                    v: this.vao(()=>{
                        this.at(k, 0, 4, g.FLOAT, 32, 0);
                        this.at(k, 1, 4, g.FLOAT, 32, 16);
                    }),
                    n: a.length / 8
                };
            }));
    }
    camino(l) {
        let c = this.caminos.get(l.id);
        if (!c) {
            const a = [];
            let r = 0;
            for(let i = 2; i < l.p.length; i += 2){
                const x = l.p[i - 2], y = l.p[i - 1], X = l.p[i], Y = l.p[i + 1], n = Math.hypot(X - x, Y - y);
                while(r < n){
                    a.push(x + (X - x) * r / n, y + (Y - y) * r / n);
                    r += l.cada;
                }
                r -= n;
            }
            const b = this.vb['cam' + l.id] = this.buffer(this.g.ARRAY_BUFFER, new Float32Array(a));
            c = {
                b,
                n: a.length / 2,
                v: this.vao(()=>this.at('cam' + l.id, 0, 2, this.g.FLOAT, 8, 0))
            };
            this.caminos.set(l.id, c);
            if (this.caminos.size > 12) {
                const [k, x] = this.caminos.entries().next().value;
                this.g.deleteVertexArray(x.v);
                this.g.deleteBuffer(x.b);
                delete this.vb['cam' + k];
                this.caminos.delete(k);
            }
        }
        return c;
    }
    mide(w, h) {
        if (this.dest?.w === w && this.dest.h === h) return;
        const g = this.g;
        this.borra(this.dest);
        const x = this.tex(w, h), r = g.createRenderbuffer();
        g.bindRenderbuffer(g.RENDERBUFFER, r);
        g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, w, h);
        g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r);
        this.dest = {
            ...x,
            r
        };
        if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('No cabe la imagen en la tarjeta gráfica');
    }
    sombras(S, D, K) {
        const g = this.g, ra = Math.min(1000, K.D * 1.05), cx = K.x - K.sr * ra * 0.35, cy = K.y - K.cr * ra * 0.35, z = this.zs;
        if (z && Math.hypot(cx - z.x, cy - z.y) <= z.ra * 0.16 && Math.abs(Math.log(ra / z.ra)) <= 0.16 && D[0] * z.D[0] + D[1] * z.D[1] + D[2] * z.D[2] >= 0.99996) return;
        const e = ra * 1.18, l = Math.hypot(D[1], D[0]) || 1, R = [
            -D[1] / l,
            D[0] / l,
            0
        ], U = [
            D[1] * R[2] - D[2] * R[1],
            D[2] * R[0] - D[0] * R[2],
            D[0] * R[1] - D[1] * R[0]
        ], M = new Float32Array(16);
        [
            [
                R,
                1 / e
            ],
            [
                U,
                1 / e
            ],
            [
                D,
                -1 / 2200
            ]
        ].forEach(([v, k], i)=>{
            for(let j = 0; j < 3; j++)M[j * 4 + i] = v[j] * k;
            M[12 + i] = -(v[0] * cx + v[1] * cy) * k;
        });
        M[15] = 1;
        this.zs = {
            x: cx,
            y: cy,
            ra,
            D,
            M
        };
        g.bindFramebuffer(g.FRAMEBUFFER, this.tS.b);
        g.viewport(0, 0, S, S);
        g.enable(g.DEPTH_TEST);
        g.depthFunc(g.LEQUAL);
        g.depthMask(true);
        g.disable(g.CULL_FACE);
        g.clear(g.DEPTH_BUFFER_BIT);
        g.enable(g.POLYGON_OFFSET_FILL);
        g.polygonOffset(2, 3);
        const L = this.te.filter((t)=>Math.hypot(t.cx - cx, t.cy - cy) < e * 1.42 + t.r);
        this.usa(this.P.zm, {
            mVP: M
        });
        for (const t of L){
            g.bindVertexArray(t.vm);
            g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, t.ml);
        }
        this.usa(this.P.zt, {
            mVP: M
        });
        for (const t of L){
            g.bindVertexArray(t.vt);
            g.drawElements(g.TRIANGLES, t.inn, g.UNSIGNED_SHORT, t.io * 2);
        }
        g.disable(g.POLYGON_OFFSET_FILL);
        this.info.llamadas += L.length * 2;
    }
    pinta(K, o, w, h, sw = w, sh = h) {
        const g = this.g, c = CALIDAD[this.nivel], C = o.cielo, s = C.s, { W, H, x: X0, y: Y0 } = K, info = this.info = {
            llamadas: 0,
            triangulos: 0,
            teselas: 0
        };
        this.mide(w, h);
        const F = K.D * 6, N = K.near * 0.6, A = (F + N) / (F - N), B = -2 * F * N / (F - N), fx = K.f * 2 / W, fy = K.f * 2 / H, oy = (K.oy - H / 2) * 2 / H;
        const wx = -K.sr * K.si, wy = -K.cr * K.si, q = [
            wx,
            wy,
            -K.ci,
            K.D - wx * X0 - wy * Y0
        ];
        const X = [
            K.cr * fx,
            -K.sr * fx,
            0,
            (-K.cr * X0 + K.sr * Y0) * fx
        ], Y = [
            K.sr * K.ci,
            K.cr * K.ci,
            -K.si,
            -(K.sr * X0 + K.cr * Y0) * K.ci
        ].map((v)=>-v * fy);
        const ex = K.ox * 2 / W - 1, R = [
            X.map((v, i)=>v + ex * q[i]),
            Y.map((v, i)=>v - oy * q[i]),
            q.map((v, i)=>v * A + (i === 3 ? B : 0)),
            q
        ], M = new Float32Array(16);
        for(let i = 0; i < 4; i++)for(let j = 0; j < 4; j++)M[j * 4 + i] = R[i][j];
        const planos = [
            [
                1,
                0
            ],
            [
                -1,
                0
            ],
            [
                0,
                1
            ],
            [
                0,
                -1
            ]
        ].map(([a, b])=>{
            const v = [
                0,
                1,
                2,
                3
            ].map((i)=>q[i] + (a ? a * R[0][i] : b * R[1][i])), l = Math.hypot(v[0], v[1], v[2]) || 1;
            return v.map((z)=>z / l);
        });
        const D0 = K.D * c.lej * 1.5, ve = [];
        for (const t of this.te){
            const z = t.h / 2, r = t.r + z;
            if (planos.some((p)=>p[0] * t.cx + p[1] * t.cy + p[2] * z + p[3] < -r)) continue;
            t.d = q[0] * t.cx + q[1] * t.cy + q[2] * z + q[3];
            if (t.d > -r && t.d < K.D * 3.4) ve.push(t);
        }
        ve.sort((a, b)=>a.d - b.d);
        info.teselas = ve.length;
        const sd = [
            s.e,
            -s.n,
            Math.max(0.03, s.u)
        ], sl = Math.hypot(...sd), D = sd.map((v)=>v / sl);
        if (c.som && C.sol[0] > 0.02) this.sombras(c.som, D, K);
        const lz = c.luz, vt = Math.min(1500, Math.max(420, K.D * 1.05)), vn = [
            X0 - K.sr * vt * 0.18 - vt / 2,
            Y0 - K.cr * vt * 0.18 - vt / 2,
            vt,
            vt
        ];
        g.bindFramebuffer(g.FRAMEBUFFER, this.tC.b);
        g.viewport(0, 0, lz, lz);
        g.clearColor(0, 0, 0, 0);
        g.clear(g.COLOR_BUFFER_BIT);
        g.disable(g.DEPTH_TEST);
        g.disable(g.CULL_FACE);
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE);
        const cola = o.hs.filter((l)=>this.filas[l.i]).map((l)=>{
            const m = l.a % PASO_N;
            return {
                ...l,
                a: l.a - m,
                b: l.b - m,
                m
            };
        });
        const tr = (l, k)=>{
            const f = this.filas[l.i][k], P = k ? PASO_L : PASO_N, z = k ? 1 : 2, a = Math.max(0, Math.floor(l.a / P) * z);
            return [
                f,
                a,
                Math.max(0, Math.min(f.n, (Math.ceil(l.b / P) + 1) * z) - a)
            ];
        };
        for (const l of cola){
            const [f, a, n] = tr(l, 1);
            if (!n) continue;
            const U = {
                uV: vn,
                uPx: lz / vt,
                uM: l.m,
                uAB: [
                    l.a,
                    l.b
                ]
            };
            g.bindVertexArray(f.v);
            this.usa(this.P.l, {
                ...U,
                uR: 15,
                uI: 0.42 * l.v,
                uA: 0
            });
            g.drawArrays(g.POINTS, a, n);
            this.usa(this.P.l, {
                ...U,
                uR: 44,
                uI: 0.045 * l.v,
                uA: 1
            });
            g.drawArrays(g.POINTS, a, n);
            if (l.pal) {
                this.usa(this.P.l, {
                    ...U,
                    uAB: [
                        l.a,
                        l.a + 7
                    ],
                    uR: 26,
                    uI: 0.6 * l.v,
                    uA: 0.3
                });
                g.drawArrays(g.POINTS, a, Math.min(n, 3));
            }
            info.llamadas += 3;
        }
        g.disable(g.BLEND);
        g.bindFramebuffer(g.FRAMEBUFFER, this.dest.b);
        g.viewport(0, 0, w, h);
        g.depthMask(true);
        g.clearColor(0, 0, 0, 1);
        g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
        const T = o.ms / 1000 % 600, yh = 1 - (K.oy - K.f * K.ci / K.si) / H;
        const U = {
            mVP: M,
            uSol: C.sol,
            uDir: D,
            uAmb: C.amb,
            uHor: C.hor,
            uCen: C.cen,
            uOjo: [
                X0,
                Y0,
                0
            ],
            uVen: vn,
            uTodo: this.lim,
            uCir: C.cir,
            uFar: C.far,
            uLlu: o.lluvia,
            uT: T,
            uBor: o.borde || 0, uLej: K.D * 1.18,
            tCir: this.tC,
            tFar: this.tF,
            tSom: this.tS,
            mSom: this.zs?.M ?? M,
            uTx: 1 / (c.som || 1)
        };
        g.enable(g.DEPTH_TEST);
        g.depthFunc(g.LEQUAL);
        g.enable(g.CULL_FACE);
        g.cullFace(g.BACK);
        g.frontFace(g.CW);
        this.usa(this.P.m, U);
        for (const t of ve){
            const n = t.d > D0 ? t.ml : t.mn;
            g.bindVertexArray(t.vm);
            g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n);
            info.triangulos += n * 2;
        }
        g.disable(g.CULL_FACE);
        this.usa(this.P.t, U);
        for (const t of ve){
            g.bindVertexArray(t.vt);
            g.drawElements(g.TRIANGLES, t.inn, g.UNSIGNED_SHORT, t.io * 2);
            info.triangulos += t.inn / 3;
        }
        this.usa(this.P.a, U);
        for (const t of ve)if (t.va && t.d < D0 * 1.3) {
            g.bindVertexArray(t.va);
            g.drawElementsInstanced(g.TRIANGLES, this.nc, g.UNSIGNED_SHORT, 0, t.an);
            info.triangulos += t.an * this.nc / 3;
        }
        this.usa(this.P.s, U);
        g.bindVertexArray(this.vs);
        g.drawElements(g.TRIANGLES, this.J.sec.sueI[2], this.J.i32 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, 0);
        g.enable(g.POLYGON_OFFSET_FILL);
        g.polygonOffset(0, 200);
        g.bindVertexArray(this.vq);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        g.disable(g.POLYGON_OFFSET_FILL);
        info.llamadas += ve.length * 3 + 2;
        g.depthMask(false);
        {
            g.bindVertexArray(this.vac);
            this.usa(this.P.q, {
                uHor: C.hor,
                uCen: C.cen,
                uYh: yh
            });
            g.depthRange(1, 1);
            g.drawArrays(g.TRIANGLES, 0, 3);
            g.depthRange(0, 1);
        }
        const k = w / W, luz = C.sol.map((v, i)=>v * 0.45 + C.amb[i] * 0.9 + [
                1,
                0.55,
                0.22
            ][i] * C.cir * 0.45), brillo = 0.25 + 0.75 * C.cir, z0 = {
            mVP: M,
            uT: T,
            uRes: [
                w,
                h
            ]
        };
        for (const l of cola){
            const [f, a, n] = tr(l, 0);
            if (!n) continue;
            const Z = {
                ...z0,
                uM: l.m,
                uAB: [
                    l.a,
                    l.b
                ]
            };
            g.bindVertexArray(f.v);
            g.depthMask(true);
            this.usa(this.P.n, {
                ...Z,
                uAlt: 3.1,
                uTam: 1,
                uMin: 4.6 * k,
                uC: l.c,
                uLuz: luz
            });
            g.drawArrays(g.POINTS, a, n);
            g.depthMask(false);
            g.enable(g.BLEND);
            g.blendFunc(g.ONE, g.ONE);
            this.usa(this.P.v, {
                ...Z,
                uAlt: 2.3,
                uTam: 7.5,
                uMin: k,
                uK: brillo * l.v
            });
            g.drawArrays(g.POINTS, a, n);
            if (l.v >= 0.9) {
                g.disable(g.DEPTH_TEST);
                g.uniform1f(this.P.v.u.uK, 0.3 * brillo * l.v);
                g.drawArrays(g.POINTS, a, n);
                g.enable(g.DEPTH_TEST);
            }
            if (l.pal) {
                this.usa(this.P.v, {
                    ...Z,
                    uAB: [
                        l.a,
                        l.a + 7
                    ],
                    uAlt: 3.4,
                    uTam: 14,
                    uMin: k * 1.07,
                    uK: (0.3 + 0.7 * C.cir) * l.v
                });
                g.drawArrays(g.POINTS, a, Math.min(n, 8));
            }
            g.disable(g.BLEND);
            info.llamadas += 4;
        }
        g.disable(g.DEPTH_TEST);
        g.enable(g.BLEND);
        if (o.lluvia) {
            g.blendFunc(g.ONE, g.ONE);
            g.bindVertexArray(this.vac);
            this.usa(this.P.g, {
                uT: T,
                uLlu: o.lluvia,
                uRes: [
                    w,
                    h
                ]
            });
            g.drawArrays(g.TRIANGLES, 0, 3);
        }
        g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
        for (const l of o.lineas){
            const x = this.camino(l);
            g.bindVertexArray(x.v);
            this.usa(this.P.r, {
                mVP: M,
                uTam: l.tam * k,
                uC: l.c
            });
            g.drawArrays(g.POINTS, 0, x.n);
        }
        g.disable(g.BLEND);
        g.depthMask(true);
        g.invalidateFramebuffer?.(g.FRAMEBUFFER, [
            g.DEPTH_ATTACHMENT
        ]);
        g.bindFramebuffer(g.FRAMEBUFFER, null);
        g.viewport(0, 0, sw, sh);
        g.bindVertexArray(this.vac);
        this.usa(this.P.k, {
            t: this.dest,
            uPx: [
                1 / w,
                1 / h
            ]
        });
        g.drawArrays(g.TRIANGLES, 0, 3);
        g.bindVertexArray(null);
    }
}
// ---- Earcut (mapbox/earcut 2.2.4, licencia ISC): Copyright (c) 2016, Mapbox. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies. The software is provided "as is" and the author disclaims all warranties.
/**
 * Port from https://github.com/mapbox/earcut (v2.2.4)
 */

const Earcut = {

	triangulate: function ( data, holeIndices, dim = 2 ) {

		const hasHoles = holeIndices && holeIndices.length;
		const outerLen = hasHoles ? holeIndices[ 0 ] * dim : data.length;
		let outerNode = linkedList( data, 0, outerLen, dim, true );
		const triangles = [];

		if ( ! outerNode || outerNode.next === outerNode.prev ) return triangles;

		let minX, minY, maxX, maxY, x, y, invSize;

		if ( hasHoles ) outerNode = eliminateHoles( data, holeIndices, outerNode, dim );

		// if the shape is not too simple, we'll use z-order curve hash later; calculate polygon bbox
		if ( data.length > 80 * dim ) {

			minX = maxX = data[ 0 ];
			minY = maxY = data[ 1 ];

			for ( let i = dim; i < outerLen; i += dim ) {

				x = data[ i ];
				y = data[ i + 1 ];
				if ( x < minX ) minX = x;
				if ( y < minY ) minY = y;
				if ( x > maxX ) maxX = x;
				if ( y > maxY ) maxY = y;

			}

			// minX, minY and invSize are later used to transform coords into integers for z-order calculation
			invSize = Math.max( maxX - minX, maxY - minY );
			invSize = invSize !== 0 ? 32767 / invSize : 0;

		}

		earcutLinked( outerNode, triangles, dim, minX, minY, invSize, 0 );

		return triangles;

	}

};

// create a circular doubly linked list from polygon points in the specified winding order
function linkedList( data, start, end, dim, clockwise ) {

	let i, last;

	if ( clockwise === ( signedArea( data, start, end, dim ) > 0 ) ) {

		for ( i = start; i < end; i += dim ) last = insertNode( i, data[ i ], data[ i + 1 ], last );

	} else {

		for ( i = end - dim; i >= start; i -= dim ) last = insertNode( i, data[ i ], data[ i + 1 ], last );

	}

	if ( last && equals( last, last.next ) ) {

		removeNode( last );
		last = last.next;

	}

	return last;

}

// eliminate colinear or duplicate points
function filterPoints( start, end ) {

	if ( ! start ) return start;
	if ( ! end ) end = start;

	let p = start,
		again;
	do {

		again = false;

		if ( ! p.steiner && ( equals( p, p.next ) || area( p.prev, p, p.next ) === 0 ) ) {

			removeNode( p );
			p = end = p.prev;
			if ( p === p.next ) break;
			again = true;

		} else {

			p = p.next;

		}

	} while ( again || p !== end );

	return end;

}

// main ear slicing loop which triangulates a polygon (given as a linked list)
function earcutLinked( ear, triangles, dim, minX, minY, invSize, pass ) {

	if ( ! ear ) return;

	// interlink polygon nodes in z-order
	if ( ! pass && invSize ) indexCurve( ear, minX, minY, invSize );

	let stop = ear,
		prev, next;

	// iterate through ears, slicing them one by one
	while ( ear.prev !== ear.next ) {

		prev = ear.prev;
		next = ear.next;

		if ( invSize ? isEarHashed( ear, minX, minY, invSize ) : isEar( ear ) ) {

			// cut off the triangle
			triangles.push( prev.i / dim | 0 );
			triangles.push( ear.i / dim | 0 );
			triangles.push( next.i / dim | 0 );

			removeNode( ear );

			// skipping the next vertex leads to less sliver triangles
			ear = next.next;
			stop = next.next;

			continue;

		}

		ear = next;

		// if we looped through the whole remaining polygon and can't find any more ears
		if ( ear === stop ) {

			// try filtering points and slicing again
			if ( ! pass ) {

				earcutLinked( filterPoints( ear ), triangles, dim, minX, minY, invSize, 1 );

				// if this didn't work, try curing all small self-intersections locally

			} else if ( pass === 1 ) {

				ear = cureLocalIntersections( filterPoints( ear ), triangles, dim );
				earcutLinked( ear, triangles, dim, minX, minY, invSize, 2 );

				// as a last resort, try splitting the remaining polygon into two

			} else if ( pass === 2 ) {

				splitEarcut( ear, triangles, dim, minX, minY, invSize );

			}

			break;

		}

	}

}

// check whether a polygon node forms a valid ear with adjacent nodes
function isEar( ear ) {

	const a = ear.prev,
		b = ear,
		c = ear.next;

	if ( area( a, b, c ) >= 0 ) return false; // reflex, can't be an ear

	// now make sure we don't have other points inside the potential ear
	const ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;

	// triangle bbox; min & max are calculated like this for speed
	const x0 = ax < bx ? ( ax < cx ? ax : cx ) : ( bx < cx ? bx : cx ),
		y0 = ay < by ? ( ay < cy ? ay : cy ) : ( by < cy ? by : cy ),
		x1 = ax > bx ? ( ax > cx ? ax : cx ) : ( bx > cx ? bx : cx ),
		y1 = ay > by ? ( ay > cy ? ay : cy ) : ( by > cy ? by : cy );

	let p = c.next;
	while ( p !== a ) {

		if ( p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 &&
			pointInTriangle( ax, ay, bx, by, cx, cy, p.x, p.y ) &&
			area( p.prev, p, p.next ) >= 0 ) return false;
		p = p.next;

	}

	return true;

}

function isEarHashed( ear, minX, minY, invSize ) {

	const a = ear.prev,
		b = ear,
		c = ear.next;

	if ( area( a, b, c ) >= 0 ) return false; // reflex, can't be an ear

	const ax = a.x, bx = b.x, cx = c.x, ay = a.y, by = b.y, cy = c.y;

	// triangle bbox; min & max are calculated like this for speed
	const x0 = ax < bx ? ( ax < cx ? ax : cx ) : ( bx < cx ? bx : cx ),
		y0 = ay < by ? ( ay < cy ? ay : cy ) : ( by < cy ? by : cy ),
		x1 = ax > bx ? ( ax > cx ? ax : cx ) : ( bx > cx ? bx : cx ),
		y1 = ay > by ? ( ay > cy ? ay : cy ) : ( by > cy ? by : cy );

	// z-order range for the current triangle bbox;
	const minZ = zOrder( x0, y0, minX, minY, invSize ),
		maxZ = zOrder( x1, y1, minX, minY, invSize );

	let p = ear.prevZ,
		n = ear.nextZ;

	// look for points inside the triangle in both directions
	while ( p && p.z >= minZ && n && n.z <= maxZ ) {

		if ( p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c &&
			pointInTriangle( ax, ay, bx, by, cx, cy, p.x, p.y ) && area( p.prev, p, p.next ) >= 0 ) return false;
		p = p.prevZ;

		if ( n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c &&
			pointInTriangle( ax, ay, bx, by, cx, cy, n.x, n.y ) && area( n.prev, n, n.next ) >= 0 ) return false;
		n = n.nextZ;

	}

	// look for remaining points in decreasing z-order
	while ( p && p.z >= minZ ) {

		if ( p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && p !== a && p !== c &&
			pointInTriangle( ax, ay, bx, by, cx, cy, p.x, p.y ) && area( p.prev, p, p.next ) >= 0 ) return false;
		p = p.prevZ;

	}

	// look for remaining points in increasing z-order
	while ( n && n.z <= maxZ ) {

		if ( n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1 && n !== a && n !== c &&
			pointInTriangle( ax, ay, bx, by, cx, cy, n.x, n.y ) && area( n.prev, n, n.next ) >= 0 ) return false;
		n = n.nextZ;

	}

	return true;

}

// go through all polygon nodes and cure small local self-intersections
function cureLocalIntersections( start, triangles, dim ) {

	let p = start;
	do {

		const a = p.prev,
			b = p.next.next;

		if ( ! equals( a, b ) && intersects( a, p, p.next, b ) && locallyInside( a, b ) && locallyInside( b, a ) ) {

			triangles.push( a.i / dim | 0 );
			triangles.push( p.i / dim | 0 );
			triangles.push( b.i / dim | 0 );

			// remove two nodes involved
			removeNode( p );
			removeNode( p.next );

			p = start = b;

		}

		p = p.next;

	} while ( p !== start );

	return filterPoints( p );

}

// try splitting polygon into two and triangulate them independently
function splitEarcut( start, triangles, dim, minX, minY, invSize ) {

	// look for a valid diagonal that divides the polygon into two
	let a = start;
	do {

		let b = a.next.next;
		while ( b !== a.prev ) {

			if ( a.i !== b.i && isValidDiagonal( a, b ) ) {

				// split the polygon in two by the diagonal
				let c = splitPolygon( a, b );

				// filter colinear points around the cuts
				a = filterPoints( a, a.next );
				c = filterPoints( c, c.next );

				// run earcut on each half
				earcutLinked( a, triangles, dim, minX, minY, invSize, 0 );
				earcutLinked( c, triangles, dim, minX, minY, invSize, 0 );
				return;

			}

			b = b.next;

		}

		a = a.next;

	} while ( a !== start );

}

// link every hole into the outer loop, producing a single-ring polygon without holes
function eliminateHoles( data, holeIndices, outerNode, dim ) {

	const queue = [];
	let i, len, start, end, list;

	for ( i = 0, len = holeIndices.length; i < len; i ++ ) {

		start = holeIndices[ i ] * dim;
		end = i < len - 1 ? holeIndices[ i + 1 ] * dim : data.length;
		list = linkedList( data, start, end, dim, false );
		if ( list === list.next ) list.steiner = true;
		queue.push( getLeftmost( list ) );

	}

	queue.sort( compareX );

	// process holes from left to right
	for ( i = 0; i < queue.length; i ++ ) {

		outerNode = eliminateHole( queue[ i ], outerNode );

	}

	return outerNode;

}

function compareX( a, b ) {

	return a.x - b.x;

}

// find a bridge between vertices that connects hole with an outer ring and link it
function eliminateHole( hole, outerNode ) {

	const bridge = findHoleBridge( hole, outerNode );
	if ( ! bridge ) {

		return outerNode;

	}

	const bridgeReverse = splitPolygon( bridge, hole );

	// filter collinear points around the cuts
	filterPoints( bridgeReverse, bridgeReverse.next );
	return filterPoints( bridge, bridge.next );

}

// David Eberly's algorithm for finding a bridge between hole and outer polygon
function findHoleBridge( hole, outerNode ) {

	let p = outerNode,
		qx = - Infinity,
		m;

	const hx = hole.x, hy = hole.y;

	// find a segment intersected by a ray from the hole's leftmost point to the left;
	// segment's endpoint with lesser x will be potential connection point
	do {

		if ( hy <= p.y && hy >= p.next.y && p.next.y !== p.y ) {

			const x = p.x + ( hy - p.y ) * ( p.next.x - p.x ) / ( p.next.y - p.y );
			if ( x <= hx && x > qx ) {

				qx = x;
				m = p.x < p.next.x ? p : p.next;
				if ( x === hx ) return m; // hole touches outer segment; pick leftmost endpoint

			}

		}

		p = p.next;

	} while ( p !== outerNode );

	if ( ! m ) return null;

	// look for points inside the triangle of hole point, segment intersection and endpoint;
	// if there are no points found, we have a valid connection;
	// otherwise choose the point of the minimum angle with the ray as connection point

	const stop = m,
		mx = m.x,
		my = m.y;
	let tanMin = Infinity, tan;

	p = m;

	do {

		if ( hx >= p.x && p.x >= mx && hx !== p.x &&
				pointInTriangle( hy < my ? hx : qx, hy, mx, my, hy < my ? qx : hx, hy, p.x, p.y ) ) {

			tan = Math.abs( hy - p.y ) / ( hx - p.x ); // tangential

			if ( locallyInside( p, hole ) && ( tan < tanMin || ( tan === tanMin && ( p.x > m.x || ( p.x === m.x && sectorContainsSector( m, p ) ) ) ) ) ) {

				m = p;
				tanMin = tan;

			}

		}

		p = p.next;

	} while ( p !== stop );

	return m;

}

// whether sector in vertex m contains sector in vertex p in the same coordinates
function sectorContainsSector( m, p ) {

	return area( m.prev, m, p.prev ) < 0 && area( p.next, m, m.next ) < 0;

}

// interlink polygon nodes in z-order
function indexCurve( start, minX, minY, invSize ) {

	let p = start;
	do {

		if ( p.z === 0 ) p.z = zOrder( p.x, p.y, minX, minY, invSize );
		p.prevZ = p.prev;
		p.nextZ = p.next;
		p = p.next;

	} while ( p !== start );

	p.prevZ.nextZ = null;
	p.prevZ = null;

	sortLinked( p );

}

// Simon Tatham's linked list merge sort algorithm
// http://www.chiark.greenend.org.uk/~sgtatham/algorithms/listsort.html
function sortLinked( list ) {

	let i, p, q, e, tail, numMerges, pSize, qSize,
		inSize = 1;

	do {

		p = list;
		list = null;
		tail = null;
		numMerges = 0;

		while ( p ) {

			numMerges ++;
			q = p;
			pSize = 0;
			for ( i = 0; i < inSize; i ++ ) {

				pSize ++;
				q = q.nextZ;
				if ( ! q ) break;

			}

			qSize = inSize;

			while ( pSize > 0 || ( qSize > 0 && q ) ) {

				if ( pSize !== 0 && ( qSize === 0 || ! q || p.z <= q.z ) ) {

					e = p;
					p = p.nextZ;
					pSize --;

				} else {

					e = q;
					q = q.nextZ;
					qSize --;

				}

				if ( tail ) tail.nextZ = e;
				else list = e;

				e.prevZ = tail;
				tail = e;

			}

			p = q;

		}

		tail.nextZ = null;
		inSize *= 2;

	} while ( numMerges > 1 );

	return list;

}

// z-order of a point given coords and inverse of the longer side of data bbox
function zOrder( x, y, minX, minY, invSize ) {

	// coords are transformed into non-negative 15-bit integer range
	x = ( x - minX ) * invSize | 0;
	y = ( y - minY ) * invSize | 0;

	x = ( x | ( x << 8 ) ) & 0x00FF00FF;
	x = ( x | ( x << 4 ) ) & 0x0F0F0F0F;
	x = ( x | ( x << 2 ) ) & 0x33333333;
	x = ( x | ( x << 1 ) ) & 0x55555555;

	y = ( y | ( y << 8 ) ) & 0x00FF00FF;
	y = ( y | ( y << 4 ) ) & 0x0F0F0F0F;
	y = ( y | ( y << 2 ) ) & 0x33333333;
	y = ( y | ( y << 1 ) ) & 0x55555555;

	return x | ( y << 1 );

}

// find the leftmost node of a polygon ring
function getLeftmost( start ) {

	let p = start,
		leftmost = start;
	do {

		if ( p.x < leftmost.x || ( p.x === leftmost.x && p.y < leftmost.y ) ) leftmost = p;
		p = p.next;

	} while ( p !== start );

	return leftmost;

}

// check if a point lies within a convex triangle
function pointInTriangle( ax, ay, bx, by, cx, cy, px, py ) {

	return ( cx - px ) * ( ay - py ) >= ( ax - px ) * ( cy - py ) &&
           ( ax - px ) * ( by - py ) >= ( bx - px ) * ( ay - py ) &&
           ( bx - px ) * ( cy - py ) >= ( cx - px ) * ( by - py );

}

// check if a diagonal between two polygon nodes is valid (lies in polygon interior)
function isValidDiagonal( a, b ) {

	return a.next.i !== b.i && a.prev.i !== b.i && ! intersectsPolygon( a, b ) && // dones't intersect other edges
           ( locallyInside( a, b ) && locallyInside( b, a ) && middleInside( a, b ) && // locally visible
            ( area( a.prev, a, b.prev ) || area( a, b.prev, b ) ) || // does not create opposite-facing sectors
            equals( a, b ) && area( a.prev, a, a.next ) > 0 && area( b.prev, b, b.next ) > 0 ); // special zero-length case

}

// signed area of a triangle
function area( p, q, r ) {

	return ( q.y - p.y ) * ( r.x - q.x ) - ( q.x - p.x ) * ( r.y - q.y );

}

// check if two points are equal
function equals( p1, p2 ) {

	return p1.x === p2.x && p1.y === p2.y;

}

// check if two segments intersect
function intersects( p1, q1, p2, q2 ) {

	const o1 = sign( area( p1, q1, p2 ) );
	const o2 = sign( area( p1, q1, q2 ) );
	const o3 = sign( area( p2, q2, p1 ) );
	const o4 = sign( area( p2, q2, q1 ) );

	if ( o1 !== o2 && o3 !== o4 ) return true; // general case

	if ( o1 === 0 && onSegment( p1, p2, q1 ) ) return true; // p1, q1 and p2 are collinear and p2 lies on p1q1
	if ( o2 === 0 && onSegment( p1, q2, q1 ) ) return true; // p1, q1 and q2 are collinear and q2 lies on p1q1
	if ( o3 === 0 && onSegment( p2, p1, q2 ) ) return true; // p2, q2 and p1 are collinear and p1 lies on p2q2
	if ( o4 === 0 && onSegment( p2, q1, q2 ) ) return true; // p2, q2 and q1 are collinear and q1 lies on p2q2

	return false;

}

// for collinear points p, q, r, check if point q lies on segment pr
function onSegment( p, q, r ) {

	return q.x <= Math.max( p.x, r.x ) && q.x >= Math.min( p.x, r.x ) && q.y <= Math.max( p.y, r.y ) && q.y >= Math.min( p.y, r.y );

}

function sign( num ) {

	return num > 0 ? 1 : num < 0 ? - 1 : 0;

}

// check if a polygon diagonal intersects any polygon segments
function intersectsPolygon( a, b ) {

	let p = a;
	do {

		if ( p.i !== a.i && p.next.i !== a.i && p.i !== b.i && p.next.i !== b.i &&
			intersects( p, p.next, a, b ) ) return true;
		p = p.next;

	} while ( p !== a );

	return false;

}

// check if a polygon diagonal is locally inside the polygon
function locallyInside( a, b ) {

	return area( a.prev, a, a.next ) < 0 ?
		area( a, b, a.next ) >= 0 && area( a, a.prev, b ) >= 0 :
		area( a, b, a.prev ) < 0 || area( a, a.next, b ) < 0;

}

// check if the middle point of a polygon diagonal is inside the polygon
function middleInside( a, b ) {

	let p = a,
		inside = false;
	const px = ( a.x + b.x ) / 2,
		py = ( a.y + b.y ) / 2;
	do {

		if ( ( ( p.y > py ) !== ( p.next.y > py ) ) && p.next.y !== p.y &&
			( px < ( p.next.x - p.x ) * ( py - p.y ) / ( p.next.y - p.y ) + p.x ) )
			inside = ! inside;
		p = p.next;

	} while ( p !== a );

	return inside;

}

// link two polygon vertices with a bridge; if the vertices belong to the same ring, it splits polygon into two;
// if one belongs to the outer ring and another to a hole, it merges it into a single ring
function splitPolygon( a, b ) {

	const a2 = new Node( a.i, a.x, a.y ),
		b2 = new Node( b.i, b.x, b.y ),
		an = a.next,
		bp = b.prev;

	a.next = b;
	b.prev = a;

	a2.next = an;
	an.prev = a2;

	b2.next = a2;
	a2.prev = b2;

	bp.next = b2;
	b2.prev = bp;

	return b2;

}

// create a node and optionally link it with previous one (in a circular doubly linked list)
function insertNode( i, x, y, last ) {

	const p = new Node( i, x, y );

	if ( ! last ) {

		p.prev = p;
		p.next = p;

	} else {

		p.next = last.next;
		p.prev = last;
		last.next.prev = p;
		last.next = p;

	}

	return p;

}

function removeNode( p ) {

	p.next.prev = p.prev;
	p.prev.next = p.next;

	if ( p.prevZ ) p.prevZ.nextZ = p.nextZ;
	if ( p.nextZ ) p.nextZ.prevZ = p.prevZ;

}

function Node( i, x, y ) {

	// vertex index in coordinates array
	this.i = i;

	// vertex coordinates
	this.x = x;
	this.y = y;

	// previous and next vertex nodes in a polygon ring
	this.prev = null;
	this.next = null;

	// z-order curve value
	this.z = 0;

	// previous and next nodes in z-order
	this.prevZ = null;
	this.nextZ = null;

	// indicates whether this is a steiner point
	this.steiner = false;

}

function signedArea( data, start, end, dim ) {

	let sum = 0;
	for ( let i = start, j = end - dim; i < end; i += dim ) {

		sum += ( data[ j ] - data[ i ] ) * ( data[ i + 1 ] + data[ j + 1 ] );
		j = i;

	}

	return sum;

}
raiz.OCCiudad = { Motor, CALIDAD, camara, proyecta, acerca, cielo, sol, hex, cortejo, enS, tramo, Earcut };
})(self);
