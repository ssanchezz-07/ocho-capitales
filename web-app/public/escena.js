// Las tres escenas en 3D de la página de descarga, en un solo lienzo: el móvil entre cirios, Sevilla con sus cofradías y las cartas (y la estrella del final).
// Los sombreadores propios trabajan en color de pantalla (sin conversión) para que la ciudad se vea igual dentro del móvil que a pantalla completa.
import * as THREE from './vendor/three.module.min.js';

const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, q) => a + (b - a) * q;
const suave = (v, a, b) => { const q = lim((v - a) / (b - a)); return q * q * (3 - 2 * q); };
const col = (h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const RUIDO = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}`;
const VUV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const luzSuma = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

export function crear({ lienzo, quieto, P, ciudad, zonas, alVolar, cartas: listaCartas }) {
  const r3 = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  const aniso = Math.min(8, r3.capabilities.getMaxAnisotropy()), reloj = { value: 0 };
  let W = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, 2), tope = dpr, alto = false;
  const cargador = new THREE.TextureLoader();
  const textura = (u) => { const t = cargador.load(u); t.anisotropy = aniso; return t; };   // sin espacio de color: valores tal cual
  const mat = ({ side = THREE.FrontSide, ...o }) => new THREE.ShaderMaterial({ side, ...o, uniforms: { t: reloj, ...o.uniforms } });
  const raton = { x: 0, y: 0, sx: 0, sy: 0 };

  // Lo que se refleja en los metales: una capilla a oscuras con cera encendida a los lados y una ventana malva arriba
  const entorno = (() => {
    const s = new THREE.Scene(), panel = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new THREE.Color('#0d0714');
    panel('#ffe2b0', 1.5, 9, 9, 0, 1, 11); panel('#ffb35c', 9, 1.2, 7, -6, 0, 2); panel('#ffa040', 7, 1, 6, 6, -1, 1); panel('#ffcf8a', 5, 8, .7, 0, -4, 5);
    panel('#8f6bff', 3.2, 6, 3, 0, 7, 1); panel('#fff0d8', 10, .5, 6, 3.4, 2, 7); panel('#c9a6ff', 2, 3, 4, -4, 3, 7); panel('#ff8a3c', 3, 10, 1.2, 0, -2, -7);
    const g = new THREE.PMREMGenerator(r3), e = g.fromScene(s, .02).texture; g.dispose(); return e;
  })();
  const metal = (c, rug) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: rug, envMap: entorno });

  const fondo = (esc, frag, u = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ uniforms: u, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: RUIDO + 'varying vec2 vUv;uniform float t;' + frag, depthTest: false, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; esc.add(m); return m; };
  function polvo(esc, n, caja, color, tam) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { a.set([(azar() - .5) * caja[0], azar() * caja[1], (azar() - .5) * caja[2]], i * 3); s[i] = azar(); }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, mat({ uniforms: { c: { value: col(color) }, alt: { value: caja[1] }, px: pixel, tam: { value: tam } }, ...luzSuma,
      vertexShader: 'attribute float s;uniform float t,alt,px,tam;varying float a;void main(){vec3 p=position;p.y=mod(p.y+t*(.08+.16*s),alt);p.x+=sin(t*.4+s*40.)*.25;p.z+=cos(t*.3+s*30.)*.2;a=(.35+.65*pow(.5+.5*sin(t*(1.+2.*s)+s*50.),3.))*smoothstep(0.,.6,p.y)*smoothstep(alt,alt*.7,p.y);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=tam*(.5+s)*px/-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*a*pow(max(0.,1.-d),2.),1.);}' }));
    m.frustumCulled = false; esc.add(m); return m;
  }
  const pixel = { value: 1 };

  // ───────────────────────── 1 · El móvil entre cirios ─────────────────────────
  const E1 = new THREE.Scene(), C1 = new THREE.PerspectiveCamera(30, 1, .05, 60), altar = new THREE.Group(), espejo = new THREE.Group();
  E1.add(altar, espejo); espejo.scale.y = -1;
  fondo(E1, 'uniform float cx;void main(){vec2 p=vUv-vec2(cx,.3);float d=length(p*vec2(1.1,1.35));vec3 c=mix(vec3(.30,.13,.36),vec3(.062,.02,.095),smoothstep(0.,.75,d));c+=vec3(.42,.19,.06)*exp(-d*d*9.)*.75;c+=(h21(vUv*900.)-.5)*.012;gl_FragColor=vec4(c,1.);}', { cx: { value: .5 } });
  const cx = E1.children.at(-1).material.uniforms.cx;

  const MW = 1.86, MH = 4.02, MD = .19;
  const redondo = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const movil = new THREE.Group(), pantalla = { a: { value: null }, b: { value: null }, k: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, br: { value: 0 }, av: { value: 1 } };
  {
    const cuerpo = new THREE.ExtrudeGeometry(redondo(MW - .1, MH - .1, .27), { depth: MD - .09, bevelThickness: .045, bevelSize: .05, bevelSegments: 8, curveSegments: 24 }); cuerpo.translate(0, 0, -(MD - .09) / 2);
    const oro = metal('#e3b566', .2);
    const negro = new THREE.Mesh(new THREE.ShapeGeometry(redondo(MW - .055, MH - .055, .295), 24), new THREE.MeshStandardMaterial({ color: '#050208', roughness: .12, metalness: .2, envMap: entorno, envMapIntensity: .5 })); negro.position.z = MD / 2 + .0015;
    const cristal = new THREE.Mesh(new THREE.ShapeGeometry(redondo(MW - .13, MH - .13, .26), 24), mat({ uniforms: pantalla,
      vertexShader: `varying vec2 q;varying vec3 v;void main(){q=position.xy/vec2(${(MW - .13).toFixed(3)},${(MH - .13).toFixed(3)})+.5;vec4 m=modelViewMatrix*vec4(position,1.);v=(vec4(normalize(m.xyz),0.)*modelViewMatrix).xyz;gl_Position=projectionMatrix*m;}`,
      fragmentShader: RUIDO + `uniform sampler2D a,b;uniform float k,br,t,av;uniform vec2 res;varying vec2 q;varying vec3 v;void main(){vec3 c=texture2D(a,q).rgb*1.05;if(k>0.){vec3 d=texture2D(b,gl_FragCoord.xy/res).rgb;float r=length((q-vec2(.5,.46))*vec2(.5,1.))+ruido(q*vec2(5.,10.)+t*.3)*.08,f=k*.9;c=mix(d,c,smoothstep(f-.09,f,r));c+=vec3(1.,.72,.3)*exp(-pow((r-f)*26.,2.))*step(.001,k)*(1.-smoothstep(.75,1.,k));}
      float s=q.x*.9+q.y*.55+v.x*1.6+br;c+=vec3(.95,.86,1.)*(.10*exp(-pow((s-.55)*3.2,2.))+.07*smoothstep(.02,.0,abs(s-.98)-.06))*av;gl_FragColor=vec4(c,1.);}` }));
    cristal.position.z = MD / 2 + .003;
    const isla = new THREE.Mesh(new THREE.CircleGeometry(.035, 24), new THREE.MeshBasicMaterial({ color: '#000' })); isla.position.set(0, MH / 2 - .165, MD / 2 + .005);
    const boton = (x, y, h) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.022, h, 4, 8), oro); b.position.set(x, y, 0); return b; };
    movil.add(new THREE.Mesh(cuerpo, oro), negro, cristal, isla, boton(MW / 2 + .008, .6, .42), boton(-MW / 2 - .008, .85, .26), boton(-MW / 2 - .008, .42, .26));
    pantalla.a.value = textura('img/pantalla-calle.webp');
  }
  const reflejoMovil = movil.clone(); altar.add(movil); espejo.add(reflejoMovil);

  // Candelería: filas que suben hacia atrás, como en un paso
  const cirios = [];
  for (const lado of [-1, 1]) for (let f = 0; f < 5; f++) for (let c = 0; c < (lado < 0 ? 3 : 6); c++) cirios.push([lado * (1.5 + c * .6 + (azar() - .5) * .16 + (f % 2) * .22), 1.5 - f * .95 + (azar() - .5) * .18, .42 + f * .46 + c * .07 + azar() * .22]);
  for (let i = 0; i < 7; i++) cirios.push([(i - 3) * .55, -3 - Math.abs(i - 3) * .12, 3 - Math.abs(i - 3) * .16]);
  {
    const n = cirios.length, BASE = .62, cera = new THREE.CylinderGeometry(.075, .082, 1, 14, 6, false); cera.translate(0, .5, 0);
    const perfil = [[0, 0], [.17, 0], [.17, .03], [.1, .07], [.05, .12], [.035, .2], [.07, .26], [.07, .3], [.035, .34], [.03, .47], [.06, .53], [.12, .57], [.12, .6], [.07, .62], [0, .62]].map((p) => new THREE.Vector2(...p));
    const pie = new THREE.InstancedMesh(new THREE.LatheGeometry(perfil, 18), metal('#e9d5ae', .24), n);
    const vela = new THREE.InstancedMesh(cera, mat({ vertexShader: 'varying float d;varying vec3 n;varying float s;void main(){float h=instanceMatrix[1][1];d=(1.-position.y)*h;s=fract(instanceMatrix[3][0]*7.3);n=normalize((modelViewMatrix*instanceMatrix*vec4(normal.x,0.,normal.z,0.)).xyz);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float t;varying float d,s;varying vec3 n;void main(){float l=.9+.1*sin(t*9.+s*60.)*sin(t*5.3+s*20.);float f=.62+.38*n.z;vec3 c=mix(vec3(.33,.17,.21),vec3(.98,.70,.42),exp(-d*1.7)*l)*f;c+=vec3(.5,.36,.18)*exp(-d*9.)*l;c+=vec3(.25,.11,.04)*max(0.,abs(n.x)-.3);gl_FragColor=vec4(c,1.);}' }), n);
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const a = new Float32Array(n * 4), M = new THREE.Matrix4();
    cirios.forEach(([x, z, h], i) => { M.makeTranslation(x, 0, z); pie.setMatrixAt(i, M); M.makeScale(1, h, 1).setPosition(x, BASE, z); vela.setMatrixAt(i, M); a.set([x, BASE + h + .1, z, azar()], i * 4); });
    g.setAttribute('p', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const llama = new THREE.Mesh(g, mat({ ...luzSuma, vertexShader: 'attribute vec4 p;varying vec2 f;varying float s;void main(){s=p.w;vec4 m=modelViewMatrix*vec4(p.xyz,1.);f=position.xy*.95;m.xy+=f;f.y*=sign(modelMatrix[1][1]);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float t;varying vec2 f;varying float s;void main(){float l=.86+.14*sin(t*8.+s*60.)*sin(t*4.7+s*25.);vec2 q=f;q.x+=sin(t*3.6+s*30.+q.y*9.)*.02*max(0.,q.y+.08)/.2;float y=(q.y+.085)/(.3*l);float r=.052*sqrt(clamp(y,0.,1.))*(1.-clamp(y,0.,1.))*2.4+.0001;float a=smoothstep(r,r*.25,abs(q.x))*step(0.,y)*step(y,1.);float d=length(f);vec3 c=mix(vec3(1.,.5,.12),vec3(1.,.93,.74),smoothstep(.1,.75,a))*a;c+=vec3(1.,.6,.22)*(exp(-d*d*34.)*.34+exp(-d*6.5)*.2)*l*smoothstep(.95,.5,d);gl_FragColor=vec4(c,1.);}' }));
    llama.frustumCulled = pie.frustumCulled = vela.frustumCulled = false; llama.renderOrder = 4;
    altar.add(pie, vela, llama);
    for (const o of [pie, vela]) { const e = new THREE.InstancedMesh(o.geometry, o.material, n); e.instanceMatrix = o.instanceMatrix; e.frustumCulled = false; espejo.add(e); }
    const e = new THREE.Mesh(g, llama.material); e.frustumCulled = false; e.renderOrder = 0; espejo.add(e);
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), mat({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 p;void main(){vec4 m=modelMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}', uniforms: { ox: { value: 0 } },
      fragmentShader: RUIDO + 'varying vec3 p;uniform float ox;void main(){float d=length((p.xz-vec2(ox,-.6))*vec2(.8,1.));vec3 c=vec3(.075,.028,.105)+vec3(.36,.17,.06)*exp(-d*d*.07)*.5;vec2 g=abs(fract(p.xz*.62+.5)-.5);float j=smoothstep(.012,.0,min(g.x,g.y));c*=1.-.35*j;gl_FragColor=vec4(c,mix(.74,1.,smoothstep(4.,13.,d))+.06*ruido(p.xz*3.));}' }));
    suelo.rotation.x = -Math.PI / 2; suelo.renderOrder = 1; E1.add(suelo); altar.userData.suelo = suelo.material.uniforms.ox;
  }
  // Las ocho colgaduras, con el nombre bordado
  const telas = new THREE.Group(); E1.add(telas);
  function colgar(nombres) {
    const g = new THREE.PlaneGeometry(1, 3.664, 14, 44); g.translate(0, -1.832, 0);
    nombres.forEach(([s, n], i) => {
      const c = document.createElement('canvas'); c.width = 530; c.height = 1942; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.anisotropy = aniso;
      const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, 530, 1942); x.font = '150px Karantina'; x.textAlign = 'center'; x.fillStyle = '#ffeec2'; x.shadowColor = '#0a0410'; x.shadowBlur = 14; [...n.toUpperCase()].forEach((l, j) => x.fillText(l, 265, 730 + j * 136)); tex.needsUpdate = true; pide(); }; im.src = `img/colgadura-${s}.webp`;
      const m = new THREE.Mesh(g, mat({ uniforms: { a: { value: tex }, s: { value: i * 1.7 }, luz: { value: 1 } }, side: THREE.DoubleSide, transparent: true,
        vertexShader: 'uniform float t,s;varying vec2 vUv;varying float l;void main(){vUv=uv;vec3 p=position;float b=1.-uv.y;float w=p.x*11.+s+sin(p.y*1.3+t*.8+s)*.9;p.z+=sin(w)*.05*(.35+b)+sin(t*.75+s+b*2.6)*.14*b*b;p.x+=sin(t*.5+s*2.)*.04*b*b;l=cos(w)*.55*(.35+b);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: 'uniform sampler2D a;uniform float luz;varying vec2 vUv;varying float l;void main(){vec4 c=texture2D(a,vUv);if(c.a<.05)discard;float b=1.-vUv.y;c.rgb*=(.5+.3*l+.42*b*b)*luz;c.rgb+=vec3(.10,.045,.02)*b*b*luz;gl_FragColor=c;}' }));
      m.renderOrder = -2; telas.add(m);
    });
  }
  const humo = new THREE.Mesh(new THREE.PlaneGeometry(15, 9), mat({ ...luzSuma, vertexShader: VUV, fragmentShader: RUIDO + 'varying vec2 vUv;uniform float t;void main(){vec2 p=vUv*vec2(4.5,2.6);p.y-=t*.09;p.x+=ruido(p*1.1+t*.04)*1.1;float n=ruido(p)*.55+ruido(p*2.1+3.)*.3+ruido(p*4.3-t*.05)*.15;n=smoothstep(.46,.95,n);float m=smoothstep(0.,.3,vUv.x)*smoothstep(1.,.7,vUv.x)*smoothstep(0.,.2,vUv.y)*smoothstep(1.,.45,vUv.y);gl_FragColor=vec4(mix(vec3(.85,.5,.24),vec3(.5,.36,.7),vUv.y)*n*m*.5,1.);}' }));
  humo.position.set(0, 3.4, -1.9); humo.renderOrder = 3; altar.add(humo);
  polvo(altar, 90, [9, 5.5, 6], '#ffc87a', .075).renderOrder = 5;

  // ───────────────────────── 2 · Sevilla ─────────────────────────  (1 unidad = 10 m; x este, z sur)
  const E2 = new THREE.Scene(), C2 = new THREE.PerspectiveCamera(38, 1, 1, 1600);
  const REG = { x0: -156, z0: -181, w: 288, h: 330 };
  const cielo = { inv: { value: new THREE.Matrix4() }, noche: { value: 0 }, ocaso: { value: 0 }, sol: { value: new THREE.Vector3(0, 1, 0) }, luz: { value: null }, som: { value: null }, mSom: { value: new THREE.Matrix4() }, ojo: { value: new THREE.Vector3() } };
  const rtLuz = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false }); cielo.luz.value = rtLuz.texture;
  const rtSom = new THREE.WebGLRenderTarget(2048, 2048, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rtSom.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); cielo.som.value = rtSom.depthTexture;
  const CS = new THREE.OrthographicCamera(-100, 100, 100, -100, 1, 700), matSom = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
  const SOMBRA = `uniform sampler2D som;uniform mat4 mSom;float claro(vec3 p,vec3 n){if(noche>.98)return 1.;vec4 q=mSom*vec4(p+n*.12,1.);vec3 c=q.xyz*.5+.5;if(min(c.x,c.y)<.005||max(c.x,c.y)>.995)return 1.;float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)/2048.;s+=step(c.z-.0012,texture2D(som,c.xy+o*1.6).r);}return s*.25;}`;
  const AIRE = `uniform float noche,ocaso;uniform vec3 sol,ojo;
vec3 tono(vec3 d,vec3 o,vec3 n){return mix(mix(d,o,ocaso),n,noche);}
vec3 horizonte(vec3 v){vec3 c=tono(vec3(.74,.66,.72),vec3(.90,.47,.34),vec3(.175,.085,.27));float s=max(0.,dot(normalize(v*vec3(1.,.25,1.)),normalize(sol*vec3(1.,.25,1.))));return c+vec3(.30,.17,.02)*pow(s,6.)*(1.-noche)*(.35+ocaso);}
vec3 niebla(vec3 c,vec3 p){float d=distance(p,ojo);return mix(c,horizonte(normalize(p-ojo)),1.-exp(-pow(d/340.,1.7)));}`;
  fondo(E2, AIRE + `uniform mat4 inv;void main(){vec4 q=inv*vec4(vUv*2.-1.,1.,1.);vec3 v=normalize(q.xyz/q.w-ojo);float y=max(0.,v.y);vec3 c=mix(horizonte(v),tono(vec3(.36,.40,.70),vec3(.27,.14,.42),vec3(.045,.018,.085)),smoothstep(0.,.42,y));
  c+=vec3(1.,.8,.5)*pow(max(0.,dot(v,sol)),420.)*(1.-noche);vec2 g=vec2(atan(v.x,v.z)*60.,v.y*70.);float e=h21(floor(g));vec2 f=fract(g)-.5;c+=vec3(1.,.93,.82)*step(.985,e)*smoothstep(.12,.0,length(f))*noche*(.5+.5*sin(t*2.+e*900.))*smoothstep(.05,.2,y);gl_FragColor=vec4(c,1.);}`, cielo);

  const LUZ = `uniform sampler2D luz;vec3 cera(vec2 p){vec3 l=texture2D(luz,vec2((p.x-(${REG.x0}.))/${REG.w}.,1.-(p.y-(${REG.z0}.))/${REG.h}.)).rgb;return vec3(1.,.62,.27)*(1.-exp(-l.r*1.9))*.92;}`;
  const matCasas = mat({ uniforms: cielo, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 d;varying vec3 p,n;varying vec3 q;void main(){p=position;n=normal;q=d.xyz*255.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: RUIDO + AIRE + LUZ + SOMBRA + `uniform float t;varying vec3 p,n,q;void main(){
    float s=q.x/255.,alto=q.y*.1,tipo=q.z,techo=step(.5,n.y);
    vec3 cal=mix(vec3(.93,.86,.78),vec3(.86,.66,.45),step(.62,s)*.8);cal=mix(cal,vec3(.80,.50,.40),step(.86,s)*.8);
    vec3 teja=mix(vec3(.72,.43,.33),vec3(.84,.74,.68),step(.45,fract(s*7.3)));vec3 b=mix(cal,teja,techo);if(tipo>1.5)b=vec3(.90,.76,.55);
    float dif=max(0.,dot(n,sol))*claro(p,n),y=p.y;
    vec3 dia=b*(vec3(.27,.25,.41)+vec3(.98,.80,.52)*dif);vec3 tarde=b*(vec3(.27,.15,.34)+vec3(1.25,.60,.22)*dif);
    vec3 nit=b*mix(vec3(.17,.10,.26),vec3(.27,.175,.42),techo)*(.8+.4*s);
    vec3 c=mix(mix(dia,tarde,ocaso),nit,noche);
    c*=mix(.62+.38*smoothstep(0.,max(.6,alto*.8),y),1.,techo);
    if(techo<.5){vec2 g=vec2(dot(p.xz,vec2(-n.z,n.x))/.34,y/.33);vec2 a=fwidth(g);float ve=1.-smoothstep(.25,.8,max(a.x,a.y));vec2 f=fract(g);float w=smoothstep(.27,.33,f.x)*smoothstep(.73,.67,f.x)*smoothstep(.22,.28,f.y)*smoothstep(.78,.72,f.y)*step(.3,y)*step(y,alto-.1)*step(tipo,.5);
      float e=step(.80,h21(floor(g)+s*91.));c=mix(c,c*.62,w*ve*(1.-noche*.6));c+=vec3(1.,.66,.30)*w*e*ve*noche*.75;c+=vec3(.10,.055,.02)*(1.-ve)*noche*step(.3,y);
      vec3 l=cera(p.xz+n.xz*.55);c+=l*b*(exp(-y*.85)*1.15+.08);}
    else c+=cera(p.xz)*b*.10;
    if(tipo>1.5&&techo<.5){float pi=fract(dot(p.xz,vec2(-n.z,n.x))/.9),lv=1.-smoothstep(.3,.9,fwidth(dot(p.xz,vec2(-n.z,n.x))/.9));c*=1.-.13*lv*smoothstep(.2,.3,pi)*smoothstep(.8,.7,pi);}
    if(tipo>1.5)c+=vec3(1.,.63,.28)*b*noche*(techo>.5?.22:.38+.5*exp(-fract(y/3.4)*1.3)*smoothstep(12.,0.,y)+.18*smoothstep(3.,9.,y))*(techo>.5?1.:1.-.12*smoothstep(.2,.3,fract(dot(p.xz,vec2(-n.z,n.x))/.9))*smoothstep(.8,.7,fract(dot(p.xz,vec2(-n.z,n.x))/.9)));
    else if(tipo>.5)c+=vec3(1.,.60,.28)*b*noche*(1.-techo)*.42;
    gl_FragColor=vec4(niebla(c,p),1.);}` });
  let masa = null, listo = false;
  const espera = () => new Promise((s) => setTimeout(s, 0));
  async function levantar() {
    const V = [], N = [], D = [], I = []; let nv = 0;
    const pon = (x, y, z, nx, ny, nz, s, h, t) => { V.push(x, y, z); N.push(nx * 127, ny * 127, nz * 127, 0); D.push(s, h, t, 0); return nv++; };
    function bloque(anillos, base, h, s, tipo) {
      const y = h / 10, R = anillos.map((r) => r.map(([a, b]) => new THREE.Vector2(a / 10, b / 10)));
      const F = THREE.ShapeUtils.triangulateShape(R[0], R.slice(1)), n0 = nv, H1 = Math.min(255, h);
      R.forEach((r, k) => {
        const sg = (THREE.ShapeUtils.area(r) > 0 ? 1 : -1) * (k ? -1 : 1);
        for (let i = 0; i < r.length; i++) pon(r[i].x, y, r[i].y, 0, 1, 0, s, H1, tipo);
        for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = sg * (b.y - a.y) / l, nz = -sg * (b.x - a.x) / l; 
          muros.push([a, b, nx, nz]); }
      });
      F.forEach((f) => I.push(n0 + f[0], n0 + f[1], n0 + f[2]));
      for (const [a, b, nx, nz] of muros) { const o = pon(a.x, base / 10, a.y, nx, 0, nz, s, H1, tipo); pon(b.x, base / 10, b.y, nx, 0, nz, s, H1, tipo); pon(b.x, y, b.y, nx, 0, nz, s, H1, tipo); pon(a.x, y, a.y, nx, 0, nz, s, H1, tipo); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      muros.length = 0;
    }
    const muros = [], abre = (r) => { let x = r[0], y = r[1]; const o = [[x / 2, y / 2]]; for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push([x / 2, y / 2]); } return o; };
    const plano2 = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 2, r[i + 1] / 2]); return o; };
    let k = 0;
    for (const e of ciudad.edificios) {
      bloque(e.slice(3).map(abre), e[2], e[1], Math.floor(azar() * 255), e[0]);
      if (++k % 1800 === 0) await espera();
    }
    for (const p of ciudad.puentes) bloque([plano2(p)], -3, .3, 40, 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('d', new THREE.BufferAttribute(new Uint8Array(D), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
    masa = new THREE.Mesh(g, matCasas); masa.frustumCulled = false; E2.add(masa);

    // el suelo: calles, parques y el hueco del río, dibujados una vez
    const L = 4800, c = document.createElement('canvas'); c.width = c.height = 2048; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048); x.scale(2048 / L, 2048 / L); x.translate(L / 2, L / 2); x.lineCap = x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter';
    const traza = (r) => { x.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) x.lineTo(r[i], r[i + 1]); };
    const capa = (R, color, ancho) => { x.beginPath(); R.forEach(traza); if (ancho) { x.strokeStyle = color; x.lineWidth = ancho; x.stroke(); } else { x.fillStyle = color; x.fill(); } };
    capa(P.parques, '#00c000'); capa(P.calles, '#600000', 6); capa(P.principales, '#a00000', 13); capa(ciudad.agua.map((a) => a[0].map((v) => v / 2)), '#0000ff');
    const ts = new THREE.CanvasTexture(c); ts.anisotropy = aniso; ts.wrapS = ts.wrapT = THREE.ClampToEdgeWrapping;
    const llano = (y, frag, u, side) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), mat({ uniforms: { ...cielo, ...u }, side, vertexShader: 'varying vec3 p;void main(){vec4 m=modelMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: RUIDO + AIRE + LUZ + SOMBRA + 'uniform float t;varying vec3 p;' + frag })); m.position.y = y; E2.add(m); return m; };
    llano(0, `uniform sampler2D s;void main(){vec3 k=texture2D(s,vec2(p.x/480.+.5,.5-p.z/480.)).rgb;if(k.b>.5)discard;vec3 b=mix(vec3(.62,.53,.46),vec3(.74,.65,.55),k.r);b=mix(b,vec3(.27,.38,.20)*(.75+.5*ruido(p.xz*.7)),step(.3,k.g));
      float l=claro(p,vec3(0.,1.,0.));vec3 c=b*tono(vec3(.30,.27,.42)+vec3(.72,.60,.40)*l,vec3(.29,.17,.35)+vec3(.72,.34,.12)*l,vec3(.20,.12,.31));c+=vec3(.26,.135,.045)*k.r*noche;c+=cera(p.xz)*vec3(1.,.86,.66)*.95;gl_FragColor=vec4(niebla(c,p),1.);}`, { s: { value: ts } });
    llano(-.55, `void main(){vec3 v=normalize(p-ojo);vec2 q=p.xz*vec2(.55,.9);float o=ruido(q+t*.25)*.6+ruido(q*2.7-t*.4)*.4;float f=pow(1.-abs(v.y),2.5);vec3 c=mix(tono(vec3(.20,.27,.38),vec3(.30,.16,.32),vec3(.045,.03,.12)),horizonte(v),clamp(f*(.45+.9*o),0.,1.));
      vec3 r=reflect(v,normalize(vec3((o-.5)*.5,1.,(ruido(q*1.9+9.)-.5)*.5)));c+=vec3(1.,.72,.36)*pow(max(0.,dot(r,sol)),60.)*(1.-noche)*1.1;c+=vec3(1.,.62,.26)*smoothstep(.70,.95,o)*noche*.16*exp(-abs(fract(p.x*.06)-.5)*3.);c+=cera(p.xz)*.7;gl_FragColor=vec4(niebla(c,p),1.);}`);
    listo = true; pide();
  }

  // Los cirios de cada cofradía
  const NMAX = 5200, gC = new THREE.BufferGeometry(), aC = new Float32Array(NMAX * 4);
  gC.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NMAX * 3), 3)); gC.setAttribute('p', new THREE.BufferAttribute(aC, 4).setUsage(THREE.DynamicDrawUsage));
  const VC = 'attribute vec4 p;uniform float t,px,fu;varying float a;void main(){vec4 m=modelViewMatrix*vec4(p.xyz,1.);float s=fract(p.x*3.7+p.z*5.1);a=(p.w>1.5?1.:.72+.28*sin(t*7.+s*60.))*fu;gl_PointSize=clamp((p.w>1.5?2.6:.42)*px/-m.z,p.w>1.5?9.:2.2,150.);gl_Position=projectionMatrix*m;}';
  const FC = 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float n=smoothstep(.34,.1,d);gl_FragColor=vec4((vec3(1.,.90,.66)*n+vec3(1.,.58,.2)*pow(max(0.,1.-d),2.2)*.75)*a,1.);}';
  const cirioV = new THREE.Points(gC, mat({ uniforms: { px: pixel, fu: { value: 1 } }, ...luzSuma, vertexShader: VC, fragmentShader: FC }));
  const cirioT = new THREE.Points(gC, mat({ uniforms: { px: pixel, fu: { value: .34 } }, ...luzSuma, depthTest: false, vertexShader: VC, fragmentShader: FC }));   // lo que tapan las casas, más tenue
  cirioV.frustumCulled = cirioT.frustumCulled = false; cirioV.renderOrder = 6; cirioT.renderOrder = 5; E2.add(cirioV, cirioT);
  const EL = new THREE.Scene(), CL = new THREE.Camera(), mancha = new THREE.Points(gC, mat({ ...luzSuma, depthTest: false, uniforms: { fuerza: { value: 1 } },
    vertexShader: `attribute vec4 p;varying float a;uniform float fuerza;void main(){a=(p.w>1.5?1.:.105)*fuerza;gl_PointSize=p.w>1.5?34.:19.;gl_Position=vec4((p.x-(${REG.x0}.))/${REG.w}.*2.-1.,1.-(p.z-(${REG.z0}.))/${REG.h}.*2.,0.,1.);}`,
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.60,.22)*pow(max(0.,1.-d),1.8)*a,1.);}' })); mancha.frustumCulled = false; EL.add(mancha);

  const valor = (L, t) => { const i = lim((t - P.t0) / P.paso, 0, L.length - 1), k = Math.floor(i); return mix(L[k], L[Math.min(k + 1, L.length - 1)], i - k); };
  P.cofradias.forEach((c) => { c.acum = [0]; for (let i = 2; i < c.ruta.length; i += 2) c.acum.push(c.acum.at(-1) + Math.hypot(c.ruta[i] - c.ruta[i - 2], c.ruta[i + 1] - c.ruta[i - 1])); });
  function enRuta(c, d) {
    const A = c.acum, R = c.ruta; let a = 0, b = A.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= d) a = m; else b = m; }
    const q = lim((d - A[a]) / (A[b] - A[a] || 1)), X = R[a * 2], Y = R[a * 2 + 1], ex = R[b * 2] - X, ey = R[b * 2 + 1] - Y, l = Math.hypot(ex, ey) || 1; return [X + ex * q, Y + ey * q, -ey / l, ex / l];
  }
  // El vuelo: hora, a qué mira (metros), distancia, inclinación y giro en grados
  const VUELO = [
    [0, 855, -60, -120, 1750, 36, -28], [.2, 985, -40, -520, 760, 31, 24], [.42, 1062, -520, -170, 640, 18, -58], [.6, 1190, -80, -560, 600, 27, -20], [.8, 1300, 50, -40, 470, 15, 34], [1, 1405, 40, -420, 1400, 30, 8]];
  const catmull = (a, b, c, d, q) => .5 * (2 * b + (c - a) * q + (2 * a - 5 * b + 4 * c - d) * q * q + (3 * b - a - 3 * c + d) * q * q * q);
  function clave(u) { let i = 0; while (i < VUELO.length - 2 && u > VUELO[i + 1][0]) i++; const q = lim((u - VUELO[i][0]) / (VUELO[i + 1][0] - VUELO[i][0])), s = q * q * (3 - 2 * q), A = VUELO[Math.max(0, i - 1)], B = VUELO[i], C = VUELO[i + 1], D = VUELO[Math.min(VUELO.length - 1, i + 2)]; return [mix(B[1], C[1], q), ...[2, 3, 4, 5, 6].map((k) => (k > 3 ? mix(B[k], C[k], s) : catmull(A[k], B[k], C[k], D[k], s)))]; }
  const v3 = new THREE.Vector3();
  // seguir a una cofradía: la cámara se le acerca y va con su cruz de guía
  const sigue = { s: null, q: 0, x: 0, z: 0 };
  function ponerCiudad(u, avisa) {
    let [t, mx, mz, d0, inc, gir] = clave(u); const sc = sigue.s && P.cofradias.find((c) => c.s === sigue.s);
    if (sc) { const a = valor(sc.cab, t), [X, Y] = enRuta(sc, Math.max(0, a - 45)), k = sigue.q < .02 ? 1 : .12; sigue.x = mix(sigue.x, X, k); sigue.z = mix(sigue.z, Y, k); }
    sigue.q = quieto ? +!!sc : mix(sigue.q, +!!sc, .05); if (sigue.q > .001) { const q = sigue.q; mx = mix(mx, sigue.x, q); mz = mix(mz, sigue.z, q); d0 = mix(d0, 300, q); inc = mix(inc, 34, q); }
    const g = Math.PI / 180, d = d0 * (alto ? 1.22 : 1), pit = (inc + (alto ? 4 : 0)) * g, y = (gir + raton.sx * 5) * g;
    C2.position.set(mx / 10 + Math.sin(y) * Math.cos(pit) * d / 10, Math.sin(pit) * d / 10, mz / 10 + Math.cos(y) * Math.cos(pit) * d / 10); C2.lookAt(mx / 10, 1, mz / 10); C2.updateMatrixWorld();
    cielo.ojo.value.copy(C2.position); cielo.inv.value.multiplyMatrices(C2.matrixWorld, C2.projectionMatrixInverse);
    cielo.noche.value = suave(t, 1215, 1290); cielo.ocaso.value = suave(t, 1080, 1215);
    const az = mix(-10, 100, lim((t - 840) / 396)) * g, el = Math.max(.05, mix(48, 3, lim((t - 840) / 396)) * g); cielo.sol.value.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    sombras(t, mx / 10, mz / 10);
    mancha.material.uniforms.fuerza.value = mix(.12, 1, Math.max(cielo.noche.value, cielo.ocaso.value * .55));
    let n = 0; const vivas = P.cofradias.filter((c) => t >= c.sale && t < c.entra);
    for (const c of vivas) {
      const a = valor(c.cab, t), b = valor(c.cola, t);
      for (let s = Math.ceil(b / 4.5) * 4.5; s < a && n < NMAX - 4; s += 4.5) for (const l of [-2.6, 2.6]) { const [X, Y, nx, ny] = enRuta(c, s), i = n++ * 4; aC[i] = (X + nx * l) / 10; aC[i + 1] = .17; aC[i + 2] = (Y + ny * l) / 10; aC[i + 3] = 1; }
      if (a > b + 30) { const [X, Y] = enRuta(c, b), i = n++ * 4; aC[i] = X / 10; aC[i + 1] = .4; aC[i + 2] = Y / 10; aC[i + 3] = 2; }
    }
    gC.setDrawRange(0, n); gC.attributes.p.needsUpdate = true;
    if (avisa) alVolar(t, vivas, vivas.map((c) => { const [X, Y] = enRuta(c, valor(c.cab, t)); v3.set(X / 10, 1.6, Y / 10).project(C2); return { c, x: (v3.x * .5 + .5) * W, y: (.5 - v3.y * .5) * H, d: v3.z, ve: v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05 }; }));
    r3.setRenderTarget(rtLuz); r3.clear(); r3.render(EL, CL); r3.setRenderTarget(null);
  }
  let rtCiudad = null, somT = -99, somX = 1e9, somZ = 1e9;
  function sombras(t, mx, mz) { // el sol proyecta las casas en el suelo; de noche no hace falta
    if (!masa || cielo.noche.value > .98 || (Math.abs(t - somT) < 1.5 && Math.hypot(mx - somX, mz - somZ) < 3)) return; somT = t; somX = mx; somZ = mz;
    CS.position.set(mx, 0, mz).addScaledVector(cielo.sol.value, 340); CS.lookAt(mx, 0, mz); const m = alto ? 95 : 125; CS.left = CS.bottom = -m; CS.right = CS.top = m; CS.updateProjectionMatrix(); CS.updateMatrixWorld(); cielo.mSom.value.multiplyMatrices(CS.projectionMatrix, CS.matrixWorldInverse);
    const v = E2.children.map((o) => o.visible); E2.children.forEach((o) => { o.visible = o === masa; }); E2.overrideMaterial = matSom; const s = cielo.som.value; cielo.som.value = null; r3.setRenderTarget(rtSom); r3.clear(); r3.render(E2, CS); r3.setRenderTarget(null); cielo.som.value = s; E2.overrideMaterial = null; E2.children.forEach((o, i) => { o.visible = v[i]; });
  }

  // ───────────────────────── 3 · Las cartas ─────────────────────────
  const E3 = new THREE.Scene(), C3 = new THREE.PerspectiveCamera(30, 1, .1, 60), mazo = []; C3.position.z = 10;
  fondo(E3, 'uniform float as;void main(){vec2 p=(vUv-vec2(.5,.46))*vec2(as,1.);float d=length(p),a=atan(p.y,p.x);float r=.5+.5*sin(a*22.+t*.12);vec3 c=mix(vec3(.07,.27,.20),vec3(.016,.06,.05),smoothstep(.0,.95,d));c+=vec3(.30,.24,.10)*r*r*exp(-d*3.)*.42;c+=(h21(vUv*900.)-.5)*.012;gl_FragColor=vec4(c,1.);}', { as: { value: 1 } });
  const as3 = E3.children[0].material.uniforms.as;
  const FR = RUIDO + `uniform sampler2D a;uniform float t,sombra,rev;varying vec2 vUv;varying vec3 n,v;void main(){vec2 u=vUv;vec4 c=texture2D(a,u);if(c.a<.4)discard;vec3 N=normalize(n);float g=smoothstep(.10,.42,c.r-c.b)*smoothstep(.28,.72,c.r);
  float x=N.x*2.2+N.y*1.3,b=u.x+u.y*.62;float onda=pow(.5+.5*sin(b*6.2+x*7.),8.);float fino=pow(.5+.5*sin(b*38.+x*16.),4.);vec2 q=floor(u*vec2(150.,225.));float ch=h21(q),chispa=step(.962,ch)*pow(.5+.5*sin(ch*600.+x*42.+t*1.4),14.);
  vec3 z=c.rgb*(.80+.20*N.z)+g*vec3(1.,.82,.45)*(onda*.62+fino*.10*onda+chispa*1.3);z+=vec3(1.,.95,.85)*pow(max(0.,1.-abs(b-.8-x*1.5)*3.2),3.)*.16;gl_FragColor=vec4(z*sombra,1.);}`;
  const VR = 'varying vec2 vUv;varying vec3 n,v;void main(){vUv=uv;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}';
  const abanico = new THREE.Group(); E3.add(abanico);
  listaCartas.forEach(([s]) => {
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(2.4, 3.6), so = { value: 1 };
    const cara = (f, giro) => { const m = new THREE.Mesh(geo, mat({ uniforms: { a: { value: null }, sombra: so, rev: { value: giro } }, vertexShader: VR, fragmentShader: FR })); m.userData.u = f; m.rotation.y = giro * Math.PI; m.position.z = giro ? -.006 : .006; g.add(m); return m; };
    cara(`img/carta-${s}.webp`, 0); cara(`img/reverso-${s}.webp`, 1); g.userData = { giro: 0, meta: 0, so }; mazo.push(g); abanico.add(g);
  });
  const polvo3 = polvo(E3, 130, [12, 9, 6], '#f3cf83', .07); polvo3.position.y = -4.5;
  let foco = 0, hayCartas = false;
  const traerCartas = () => { if (hayCartas) return; hayCartas = true; mazo.forEach((g) => g.children.forEach((m) => { m.material.uniforms.a.value = textura(m.userData.u); })); };
  function ponerCartas(s) {
    const n = mazo.length, abre = quieto ? 1 : suave(s, -.35, .12), f = lim(foco, 0, n - 1);
    C3.position.z = alto ? 13.6 : 12.3; abanico.position.y = alto ? -.42 : -.42;
    mazo.forEach((g, i) => {
      const d = (i - f) * abre, a = Math.abs(d), u = g.userData; u.giro += (u.meta - u.giro) * (quieto ? 1 : .11); const sube = Math.sin(Math.min(1, Math.abs(u.giro % 1)) * Math.PI);
      g.position.set(d * (alto ? 1.75 : 2.05) - Math.sign(d) * Math.min(a, 1) * -.25, -a * a * .13 + (1 - abre) * -3 + Math.sin(reloj.value * .8 + i) * .035, -a * 1.05 + (n - i) * .002 + sube * .9);
      g.rotation.set(-raton.sy * .16 * (1 - Math.min(1, a)), u.giro * Math.PI - d * .34 + (a < .5 ? raton.sx * .42 + Math.sin(reloj.value * .55) * .16 : 0), -d * .055);
      g.scale.setScalar(alto ? 1.06 : 1.02); u.so.value = 1 - Math.min(.62, a * .3);
    });
  }

  // ───────────────────────── 4 · La estrella ─────────────────────────
  const E4 = new THREE.Scene(), C4 = new THREE.PerspectiveCamera(30, 1, .1, 60), estrella = new THREE.Group(); C4.position.z = 10;
  fondo(E4, 'uniform float as;void main(){vec2 p=(vUv-vec2(.5,.66))*vec2(as,1.);float d=length(p),a=atan(p.y,p.x);float r=pow(.5+.5*sin(a*8.+t*.1),2.)*.7+pow(.5+.5*sin(a*24.-t*.07),3.)*.4;vec3 c=mix(vec3(.36,.16,.52),vec3(.075,.025,.115),smoothstep(0.,.9,d));c+=vec3(.75,.45,.16)*exp(-d*4.2)*.55+vec3(.5,.3,.2)*r*exp(-d*3.2)*.4;c+=(h21(vUv*900.)-.5)*.012;gl_FragColor=vec4(c,1.);}', { as: as3 });
  {
    const punta = (n, R, r, g = 0) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + g, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return s; };
    const saca = (s, p, b) => { const g = new THREE.ExtrudeGeometry(s, { depth: p, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 40 }); g.translate(0, 0, -p / 2); return g; };
    const k = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8), fuera = punta(8, 1.25, 1.25 * k); fuera.holes.push(punta(8, 1.0, 1.0 * k));
    const aro = new THREE.Shape().absarc(0, 0, .5, 0, Math.PI * 2); aro.holes.push(new THREE.Path().absarc(0, 0, .4, 0, Math.PI * 2));
    estrella.add(new THREE.Mesh(saca(fuera, .22, .05), metal('#eab75e', .2)), new THREE.Mesh(saca(punta(8, .86, .86 * k), .1, .06), metal('#7a45b8', .3)), new THREE.Mesh(saca(aro, .34, .035), metal('#f0c878', .16)), new THREE.Mesh(saca(punta(8, .3, .12), .34, .04), metal('#f0c878', .16)));
    E4.add(estrella); const p = polvo(E4, 110, [9, 8, 6], '#f3cf83', .07); p.position.y = -4;
  }

  // ───────────────────────── Marcha ─────────────────────────
  let y = 0, pedido = 0, antes = 0, lento = 0, cuenta = 0, activa = '';
  function medir() {
    W = lienzo.clientWidth; H = lienzo.clientHeight; alto = W < H * .95 || W < 760; r3.setPixelRatio(dpr); r3.setSize(W, H, false); pixel.value = H * dpr;
    [C1, C2, C3, C4].forEach((c) => { c.aspect = W / H; c.updateProjectionMatrix(); }); r3.getDrawingBufferSize(pantalla.res.value); as3.value = W / H;
    rtCiudad?.dispose(); rtCiudad = new THREE.WebGLRenderTarget(pantalla.res.value.x, pantalla.res.value.y, { samples: 4 }); pantalla.b.value = rtCiudad.texture;
    const baja = W < 760 ? Math.max(0, W / H - .47) * 7 : 0, n = telas.children.length, w = alto ? .46 : 1.12, sep = alto ? .545 : 1.5, top = alto ? 9.06 + baja * 1.05 : 5.55; telas.children.forEach((m, i) => { const q = i - (n - 1) / 2; m.scale.setScalar(w); m.position.set(q * sep, top - (alto ? .05 : .09) * (6 - Math.abs(q) * 1.6), -4.6 + Math.abs(q) * (alto ? .1 : .22)); m.rotation.y = -q * .05; });
    pide();
  }
  const base = { p: new THREE.Vector3(), m: new THREE.Vector3() };
  function ponerMovil(s) {
    const gx = alto ? 0 : Math.min(2.5, 1.36 * W / H), d0 = alto ? 13.6 : 11.6, my = alto ? 2.22 : 2.3, e = suave(s, .06, 1), ql = Math.min((MH - .16) / 2, (MW - .16) / 2 * H / W) / Math.tan(15 * Math.PI / 180) * .93;
    const dd = d0 * Math.pow(ql / d0, Math.pow(e, 1.15)), sig = 1 - suave(s, .05, .8), va = Math.sin(reloj.value * .7) * .035 * sig;
    altar.position.x = espejo.position.x = gx; altar.userData.suelo.value = gx; cx.value = alto ? .5 : .5 + gx / (d0 * .536 * W / H);
    const ry = (alto ? -.3 : -.46) * sig + raton.sx * .22 * sig + Math.sin(reloj.value * .45) * .05 * sig, rx = (alto ? -.05 : .02) * sig - raton.sy * .1 * sig;
    for (const m of [movil, reflejoMovil]) { m.position.set(0, my + va, .4); m.rotation.set(rx, ry, (alto ? .035 : .05) * sig); }
    const mira = alto ? 4.95 + (W < 760 ? Math.max(0, W / H - .47) * 7 : 0) : 2.0; base.p.set(mix(raton.sx * .35, gx, e), mix(mira + (alto ? .5 : .25), my, e), .4 + MD / 2 + dd); base.m.set(mix(0, gx, e), mix(mira, my, e), .4);
    C1.position.copy(base.p); C1.lookAt(base.m); pantalla.br.value = Math.sin(reloj.value * .3) * .12; pantalla.av.value = 1 - suave(s, .6, .95);
    pantalla.k.value = listo ? suave(s, .3, .78) : 0; telas.children.forEach((m, i) => { m.material.uniforms.luz.value = (alto || i > 3 ? 1.12 : .72) * (1 - suave(s, .3, .8)); });
  }
  function cuadro(ms) {
    pedido = 0; const dt = Math.min(.05, (ms - antes) / 1000 || .016); antes = ms;
    if (!quieto) reloj.value += dt;
    let z = null, mejor = 0; for (const o of zonas) { const r = o.el.getBoundingClientRect(), v = Math.min(H, r.bottom) - Math.max(0, r.top); if (v > mejor) { mejor = v; z = o; o.r = r; } }
    if (!z || document.hidden) { if (activa) lienzo.style.visibility = 'hidden'; activa = ''; return; }
    if (activa !== z.n) { lienzo.style.visibility = 'visible'; if (!activa || z.n !== activa) y = -z.r.top / H; activa = z.n; }
    const meta = -z.r.top / H; y = quieto ? meta : Math.abs(meta - y) > 3 ? meta : mix(y, meta, 1 - Math.exp(-dt * 9));
    raton.sx = mix(raton.sx, raton.x, .06); raton.sy = mix(raton.sy, raton.y, .06);
    if (z.n === 'viaje') {
      const s = y / 1.15, u = lim((y - 1.15) / (z.r.height / H - 1 - 1.15 - .25));
      if (s < 1 || !listo) { ponerMovil(Math.min(s, 1)); if (pantalla.k.value > 0) { ponerCiudad(0, true); r3.setRenderTarget(rtCiudad); r3.render(E2, C2); r3.setRenderTarget(null); } r3.render(E1, C1); } else { ponerCiudad(u, true); r3.render(E2, C2); }
      z.alMover(y, u);
    } else if (z.n === 'cartas') { traerCartas(); const largo = z.r.height / H - 1; const m = lim((y - .1) / Math.max(.1, largo - .3)) * (mazo.length - 1), q = Math.round(m), so = q + Math.sign(m - q) * Math.pow(Math.abs(m - q) * 2, 3) / 2; foco = quieto ? q : mix(foco, so, .14); ponerCartas(y); z.alMover(Math.round(foco)); r3.render(E3, C3); }
    else { estrella.position.y = alto ? 1.16 : 1.06; estrella.scale.setScalar(alto ? .68 : .68); estrella.rotation.set(-raton.sy * .3, Math.sin(reloj.value * .5) * .5 + raton.sx * .6, reloj.value * .06); r3.render(E4, C4); }
    if (!quieto) { // si el móvil no llega, menos resolución
      if (dt < .05) { lento = mix(lento, dt, .05); if (++cuenta > 70 && lento > .024 && dpr > .9) { dpr = Math.max(.9, dpr * .82); cuenta = 0; medir(); } }
      pide();
    }
  }
  function pide() { if (!pedido) pedido = requestAnimationFrame(cuadro); }
  addEventListener('scroll', pide, { passive: true }); addEventListener('resize', medir); document.addEventListener('visibilitychange', pide);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !quieto) { raton.x = e.clientX / innerWidth * 2 - 1; raton.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  medir();
  const horaEn = (u) => clave(u)[0], sitioDe = (t) => { let i = 0; while (i < VUELO.length - 2 && t > VUELO[i + 1][1]) i++; return mix(VUELO[i][0], VUELO[i + 1][0], lim((t - VUELO[i][1]) / (VUELO[i + 1][1] - VUELO[i][1]))); };
  return { horas: [VUELO[0][1], VUELO.at(-1)[1]], horaEn, sitioDe, seguir(s) { sigue.s = s; pide(); }, colgar(n) { colgar(n); medir(); }, levantar, precarga() { r3.compile(E2, C2); }, voltear(i) { const u = mazo[i].userData; u.meta = u.meta ? 0 : 1; mazo.forEach((g, j) => { if (j !== i) g.userData.meta = 0; }); pide(); return !!u.meta; }, info: () => ({ dpr, lento, ...r3.info.render }) };
}
