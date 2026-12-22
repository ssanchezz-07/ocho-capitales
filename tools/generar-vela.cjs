// Vela de cera en 3D (trazado de rayos por distancia), para sacar dos imágenes: apagada y encendida. La llama va aparte.
// Uso: node tools/generar-vela.cjs CARPETA 1100 1730, y después python3 tools/generar-vela.py CARPETA
const {chromium}=require('playwright');const fs=require('fs');const [out,W=700,H=1100]=process.argv.slice(2);
const FS=`precision highp float;uniform vec2 res;uniform float luz;uniform vec2 jit;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float smin(float a,float b,float k){float x=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,x)-k*x*(1.-x);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-r;}
// borde de la vela: más bajo por delante a la derecha, como gastada
float borde(float a){return 1.0+.045*sin(a+2.2)+.02*sin(a*3.+1.)+.012*sin(a*5.+.5);}
float cera(vec3 p){float a=atan(p.x,p.z),r=length(p.xz);float R=.34+.006*sin(p.y*5.+a*2.)+.010*ru(vec2(a*2.5,p.y*2.2))+.0035*ru(vec2(a*9.,p.y*14.));
 float top=borde(a);float d=max(r-R,p.y-top);d=smin(d,length(vec2(r-R+.028,p.y-top+.012))-.034,.03);
 float pozo=length((p-vec3(0,1.09,0))*vec3(1.,1.6,1.))-.29;d=-smin(-d,pozo,.05);
 // chorretones
 d=smin(d,cap(p,vec3(.10,1.0,.335),vec3(.125,.52,.345),.026),.035);d=smin(d,length((p-vec3(.125,.50,.350))*vec3(1.,.55,1.))-.031,.03);
 d=smin(d,cap(p,vec3(-.20,1.0,.285),vec3(-.215,.74,.285),.022),.03);d=smin(d,length((p-vec3(-.215,.72,.288))*vec3(1.,.55,1.))-.026,.03);
 d=smin(d,cap(p,vec3(.285,.98,.2),vec3(.30,.22,.19),.02),.03);d=smin(d,length((p-vec3(.30,.20,.193))*vec3(1.,.5,1.))-.026,.03);
 d=smin(d,cap(p,vec3(-.32,.95,.12),vec3(-.335,.40,.11),.018),.03);
 d=max(d,-p.y-4.);return d*.8;}
float mecha(vec3 p){return cap(p,vec3(0,.86,0),vec3(.004,1.15,.0),.015)*.9;}
float punta(vec3 p){return cap(p,vec3(.004,1.15,.0),vec3(.030,1.235,.01),.0135)*.9;}
// platillo de latón
float lat(vec3 p){float r=length(p.xz);float y=p.y+1.42;float d=max(abs(y-.10*smoothstep(.35,.85,r)*smoothstep(.35,.85,r))-.014,r-.84);d=min(d,length(vec2(r-.84,y-.10))-.026);
 float c=max(abs(r-.385)-.018,abs(y-.10)-.13);d=smin(d,c,.05);d=min(d,length(vec2(r-.385,y-.23))-.028);return d*.8;}
vec2 mapa(vec3 p){vec2 m=vec2(cera(p),1.);float w=min(mecha(p),punta(p));if(w<m.x)m=vec2(w,2.);return m;}
vec3 nor(vec3 p){vec2 e=vec2(.0015,0);return normalize(vec3(mapa(p+e.xyy).x-mapa(p-e.xyy).x,mapa(p+e.yxy).x-mapa(p-e.yxy).x,mapa(p+e.yyx).x-mapa(p-e.yyx).x));}
float som(vec3 p,vec3 l,float m){float t=.02,s=1.;for(int i=0;i<40;i++){float d=mapa(p+l*t).x;s=min(s,9.*d/t);t+=clamp(d,.01,.12);if(t>m||s<.01)break;}return clamp(s,0.,1.);}
vec3 amb(vec3 d){return mix(vec3(.020,.012,.036),vec3(.075,.052,.12),smoothstep(-.3,1.,d.y))+vec3(.20,.16,.30)*pow(max(dot(d,normalize(vec3(-.7,.55,.35))),0.),10.)*1.4;}
void main(){vec2 u=(gl_FragCoord.xy+jit-.5*res)/res.y;vec3 ro=vec3(0,1.02,5.0),ta=vec3(0,.34,0);vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),up=cross(r,f);vec3 rd=normalize(f*1.62+u.x*r+u.y*up);
 float t=3.5;vec2 m;for(int i=0;i<160;i++){m=mapa(ro+rd*t);if(m.x<.0007||t>12.)break;t+=m.x;}
 vec3 L=vec3(0,1.42,0);vec3 fu=vec3(1.,.62,.26);vec3 c=vec3(0);float al=0.;
 if(t<12.){vec3 p=ro+rd*t,n=nor(p),v=-rd;vec3 k=normalize(vec3(-.75,.7,.55)),dl=L-p;float ds=length(dl);dl/=ds;float so=som(p+n*.004,dl,ds-.12);float at=1./(.35+ds*ds*1.6);al=1.;
 float fr=pow(1.-max(dot(n,v),0.),4.);
 if(m.y<1.5){vec3 b=vec3(.92,.86,.74);float wr=.5+.5*dot(n,k);c=b*(vec3(.060,.046,.082)*wr*wr*wr+amb(n)*.28)+vec3(.30,.25,.42)*pow(max(dot(reflect(-k,n),v),0.),40.)*.35+fr*vec3(.10,.08,.16);
  // la luz entra en la cera: la parte de arriba se ilumina por dentro
  float prof=max(0.,1.04-p.y),trans=exp(-prof*1.75);float dentro=smoothstep(.36,.0,length(p.xz))*step(.8,p.y);
  c+=luz*(b*fu*max(dot(n,dl),0.)*so*at*.9+vec3(1.,.50,.17)*trans*1.05*(.55+.45*(1.-fr))+vec3(1.,.78,.42)*exp(-prof*5.)*.62+vec3(1.,.7,.35)*dentro*.35);
  c+=luz*vec3(1.,.85,.6)*pow(max(dot(reflect(-dl,n),v),0.),50.)*so*.8;}
 else if(m.y<2.5){float al2=smoothstep(1.10,1.20,p.y);c=mix(vec3(.10,.075,.055),vec3(.012),al2*.8+.2)*(.3+.7*max(dot(n,k),0.))+luz*(mix(vec3(.6,.25,.06),vec3(1.,.38,.08),al2)*.9);}
 else if(m.y<3.5){vec3 b=vec3(.80,.58,.26);vec3 rf=reflect(rd,n);float br=ru(vec2(atan(p.x,p.z)*60.,length(p.xz)*5.))*.12;c=b*(amb(rf)*2.4+vec3(.02,.014,.02)+pow(max(dot(rf,k),0.),24.)*vec3(.5,.42,.62)*.8+br*.03);
  c+=luz*b*fu*(max(dot(n,dl),0.)*so*at*1.6+pow(max(dot(rf,dl),0.),14.)*so*1.3);c+=luz*b*vec3(1.,.5,.2)*exp(-length(p-vec3(0,-1.2,0))*1.5)*.18;}
 else{float so2=som(p+n*.004,dl,ds-.12);float ao=smoothstep(.55,1.35,length(p.xz));vec3 b=vec3(.10,.07,.13);c=b*(.25+.35*ao);c+=luz*vec3(.55,.30,.16)*max(dl.y,0.)*so2*at*1.5;al=1.-smoothstep(1.2,2.6,length(p.xz*vec2(1.,.75)));}
 }
 c=c/(1.+c*.35);c=pow(c,vec3(1./1.75));al*=smoothstep(-1.02,.10,(ro+rd*t).y);gl_FragColor=vec4(c*al,al);}`;
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('console',m=>/ERR/.test(m.text())&&console.log(m.text()));
const r=await p.evaluate(({FS,W,H})=>{const cv=document.createElement('canvas');cv.width=W;cv.height=H;const gl=cv.getContext('webgl',{premultipliedAlpha:true,preserveDrawingBuffer:true});const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.log('ERR',gl.getShaderInfoLog(x));return x};const q=gl.createProgram();gl.attachShader(q,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(q,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(q);gl.useProgram(q);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(q,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(q,'p'),2,gl.FLOAT,false,0,0);
const o=[];for(const l of[0,1]){const ac=new Float32Array(W*H*4),N=[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]];for(const j of N){gl.uniform2f(gl.getUniformLocation(q,'res'),W,H);gl.uniform1f(gl.getUniformLocation(q,'luz'),l);gl.uniform2f(gl.getUniformLocation(q,'jit'),...j);gl.drawArrays(gl.TRIANGLES,0,3);const px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);for(let i=0;i<px.length;i++)ac[i]+=px[i]/4}
const c=document.createElement('canvas');c.width=W;c.height=H;const im=c.getContext('2d').createImageData(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=((H-1-y)*W+x)*4,d=(y*W+x)*4,a=ac[s+3]/255;for(let k=0;k<3;k++)im.data[d+k]=a>0?Math.min(255,ac[s+k]/a):0;im.data[d+3]=ac[s+3]}c.getContext('2d').putImageData(im,0,0);o.push(c.toDataURL())}return o},{FS,W:+W,H:+H});
r.forEach((d,i)=>fs.writeFileSync(`${out}/vela-${i?'encendida':'apagada'}.png`,Buffer.from(d.split(',')[1],'base64')));await b.close()})()
