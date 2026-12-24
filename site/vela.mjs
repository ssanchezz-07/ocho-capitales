// Ocho Capitales · «Enciende la vela»: de una llama a toda Andalucía, camino de la próxima Semana Santa.
// Va en la portada fuera de temporada (empieza con una vela apagada, a oscuras) y en «Próxima Semana Santa» (empieza en una calle, ante el último
// nazareno de dos filas: hasta él vuela la cámara cuando se toca el botón de la portada). Al tocar la vela, la cámara retrocede sin cortes: la vela es una entre miles, y esas velas, vistas desde la órbita,
// son las luces de Andalucía. Ninguna ciudad sale por las ocho (Pablo, 23-dic): la calle es de la capital que se haya elegido y, si no hay ninguna,
// de una distinta cada vez. Los nazarenos son nuestros (tools/calle-zoom/) y no son de ninguna hermandad.
//
// Las velas de cera, de tools/generar-vela.cjs; Andalucía de noche, con la luz de la NASA (tools/generar-orbita.py), y cada vela puesta
// donde hay una luz de verdad (tools/generar-velas-mar.py). Sin JavaScript o con «reducir movimiento» se ve la vista final, quieta y con
// todo el texto. Con JavaScript, assets/vela.js enciende la vela, assets/vela-mar.js pinta el mar de velas, y al acabar queda la vista final.

// Frases que van rotando arriba (Pablo: «dale más sentido el camino al 2027, más metafórico, nostálgico»).
export const FRASES_VELA = [
  'Desde el último Domingo de Resurrección…',
  'pasan el otoño, la Navidad y la Cuaresma…',
  'vuelve a oler a azahar y a cera…',
  'y otra vez, camino de la Semana Santa.',
];
export const IMG_VELA = { orbitaM: 'orbita-m.webp', orbita: 'orbita-pc.webp', cera: 'vela-cera.webp', cirio: 'vela-cirio.webp', luz: 'vela-cera-luz.webp', llama: 'vela-llama.webp', velas: 'velas.bin', fachada: 'fachada.webp', suelo: 'adoquin.webp', naz: 'nazarenos.webp' };
// Las capitales con calle (assets/vuelo/<capital>.bin y assets/img/calle-<capital>-*.webp)
export const CALLES_VELA = ['almeria', 'cadiz', 'cordoba', 'granada', 'huelva', 'jaen', 'malaga', 'sevilla'];
// Dónde cae cada capital en la vista desde la órbita, en tanto por uno (lo escribe tools/generar-orbita.py): [móvil, ordenador]
const CAPITALES = [[[0.3043, 0.7493], [0.5643, 0.7869]], [[0.5589, 0.8011], [0.699, 0.8524]], [[0.6883, 0.7643], [0.7373, 0.797]], [[0.4956, 0.7172], [0.6343, 0.7356]], [[0.2158, 0.8188], [0.5566, 0.8895]], [[0.1461, 0.7592], [0.4963, 0.806]], [[0.8972, 0.7919], [0.8334, 0.8288]], [[0.6422, 0.7246], [0.7006, 0.7425]]];

// Qué capital toca: la de tu hermandad, si has guardado alguna (si son de varias capitales, la elegida en la web o, si no, la última
// guardada); sin hermandad, la elegida; si no hay ninguna, la de hace un momento (así la otra página enseña la misma calle a la que se ha
// volado) y, si no, la siguiente a la última. otra: que no valga la de hace un momento (assets/vela.js, al preparar cada vuelo).
const QUE_CALLE = `function(otra){var L=${JSON.stringify(CALLES_VELA)},c='';try{var v=(localStorage.getItem('oc-calle')||'').split('|'),f={},h;c=localStorage.getItem('oc-city')||'';try{f=JSON.parse(localStorage.getItem('oc-favs'))||{}}catch(e){}h=Object.keys(f).filter(function(k){return!k.indexOf('hermandad:')}).sort(function(a,b){return(f[b].t||0)-(f[a].t||0)}).map(function(k){return k.split('-').pop()}).filter(function(k){return L.indexOf(k)>=0});if(h[0]&&h.indexOf(c)<0)c=h[0];if(L.indexOf(v[0])<0)v=[L[Math.floor(Math.random()*8)],0];if(L.indexOf(c)<0)c=!otra&&Date.now()-v[1]<6e5?v[0]:L[(L.indexOf(v[0])+1)%8];localStorage.setItem('oc-calle',c+'|'+Date.now())}catch(e){}return c||L[Math.floor(Math.random()*8)]}`;
// La foto de «Próxima Semana Santa»: se decide al leer la página, antes de pintar nada
const PONE_CALLE = `(function(){var c=window.ocCalle(),d=@,f=function(k){return d[k].replace('*',c)},n=function(t,a){var e=document.createElement(t);for(var k in a)e.setAttribute(k,a[k]);return e},p=n('picture',{}),i=n('img',{width:2640,height:1488,alt:'Dos filas de nazarenos con sus cirios encendidos, de noche, en una calle estrecha con balcones',fetchpriority:'high',decoding:'sync'});p.appendChild(n('source',{media:'(max-aspect-ratio: 3/4)',srcset:f('ms')+' 900w, '+f('m')+' 1650w',sizes:'max(100vw, 44vh)',width:1650,height:3000}));p.appendChild(i);document.currentScript.parentNode.appendChild(p);i.src=f('pc');if(window.ocCuadro)window.ocCuadro(i)})()`;

// La sección entera. modo «portada»: vela apagada; los textos aparecen al final del alejamiento. modo «proxima»: ya en la escena
// final, con los textos puestos. lead: la cuenta atrás (leadHoy() de build.mjs; site.js la recalcula en el navegador). boton: el
// enlace de abajo, ya montado. img: de nombre de archivo a dirección, con su huella. mar y vuelo: las direcciones de
// assets/vela-mar.js y assets/vuelo.js; calle: las de una capital, con * donde va su nombre: { datos, m, ms, pc }.
export function escenaVela({ modo = 'portada', anio, lead, boton, img, mar, vuelo, calle }) {
  const portada = modo === 'portada', H = portada ? 'h2' : 'h1', I = IMG_VELA, foto = `<picture><source media="(max-aspect-ratio: 3/4)" srcset="${img(I.orbitaM)}" width="1650" height="3000"><img src="${img(I.orbita)}" width="2640" height="1488" alt="Andalucía de noche vista desde el espacio, con las luces de sus ciudades"${portada ? ' loading="lazy"' : ''} decoding="async"></picture>`;
  return `<section class="oc-vela" data-vela="${portada ? 'portada' : 'proxima'}" aria-labelledby="vela-t"><div class="oc-vela-escena">
<div class="oc-vela-foto">${portada ? foto : `<script>${PONE_CALLE.replace('@', JSON.stringify(calle))}</script><noscript>${foto}</noscript>`}${!portada ? '' : CAPITALES.map(([a, b], i) => `<i class="oc-vela-luz" aria-hidden="true" style="--mx:${a[0]};--my:${a[1]};--px:${b[0]};--py:${b[1]};--n:${i}"></i>`).join('')}</div>
<div class="oc-vela-velo" aria-hidden="true"></div>
${portada ? `<canvas class="oc-vela-vuelo" aria-hidden="true"></canvas><canvas class="oc-vela-lienzo" aria-hidden="true"></canvas><img class="oc-vela-cera" src="${img(I.cera)}" data-luz="${img(I.luz)}" data-llama="${img(I.llama)}" data-cirio="${img(I.cirio)}" data-mar="${mar}" data-velas="${img(I.velas)}" data-vuelo="${vuelo}" data-naz="${img(I.naz)}" data-fachada="${img(I.fachada)}" data-suelo="${img(I.suelo)}" data-calle='${JSON.stringify(calle)}' width="470" height="1260" alt="" loading="lazy" decoding="async">
<button type="button" class="oc-vela-boton" aria-label="Enciende la vela" aria-describedby="vela-pista"><span class="oc-vela-pista"><span aria-hidden="true">Enciende la vela</span><small id="vela-pista">Tócala y empieza el camino hacia la próxima Semana Santa</small></span></button>` : ''}
<div class="oc-vela-txt"><p class="oc-vela-frase" aria-hidden="true" data-frases="${FRASES_VELA.join('|')}">${FRASES_VELA[FRASES_VELA.length - 1]}</p><p class="oc-sr">${FRASES_VELA.join(' ')}</p>
<header class="oc-vela-cab"><p class="oc-kicker">Próxima Semana Santa</p><${H} class="oc-vela-titulo" id="vela-t" tabindex="-1">Semana Santa ${anio}</${H}>${lead}${boton}</header></div>
</div></section>`;
}

// En el <head>: con «reducir movimiento» no se marca nada y se queda la escena final. Si vela.js no llega a arrancar en 8 s (red
// muy lenta), también: mejor la escena quieta que una vela que no se enciende. f: si se llega volando desde la portada, y desde dónde; la
// página puede estar ya abierta de antemano (prerender), y entonces se mira al enseñarla.
export const cabezaVela = (src) => `<script>window.ocCalle=${QUE_CALLE};(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var h=document.documentElement;h.classList.add('oc-vela-js');var f=function(){var v=(sessionStorage.getItem('oc-llega')||'').split('|'),t=+v[0];sessionStorage.removeItem('oc-llega');if(t&&Date.now()-t<9000&&/proxima-semana-santa/.test(location.pathname)){h.classList.add('oc-llega');h.style.setProperty('--z',+v[1]||1);var q=(sessionStorage.getItem('oc-cuadro')||'').split('|');if(q[2])h.classList.add('oc-sinprevia'),window.ocCuadro=function(i){var m=new Image(),s=function(){m.classList.add('is-ida');setTimeout(function(){m.remove()},220)};m.className='oc-cuadro';m.alt='';m.decoding='sync';m.width=q[0];m.height=q[1];m.style.height=q[1]+'px';m.src=q[2];document.body.appendChild(m);(i.decode?i.decode():Promise.reject()).then(s,function(){if(i.complete)s();else i.onload=i.onerror=s});setTimeout(s,4000)}}sessionStorage.removeItem('oc-cuadro')};if(document.prerendering)document.addEventListener('prerenderingchange',f,{once:true});else f();setTimeout(function(){if(!window.ocVelaVivo)h.classList.remove('oc-vela-js')},8000)}catch(e){}})()</script><script src="${src}" defer></script>`;
