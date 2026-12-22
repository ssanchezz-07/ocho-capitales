// Ocho Capitales · «Enciende la vela»: de una llama a toda Andalucía, camino de la próxima Semana Santa.
// Va en la portada fuera de temporada (empieza con una vela apagada, a oscuras) y en «Próxima Semana Santa» (empieza ya en la
// vista final). Al tocar la vela, la cámara se aleja sin cortes: la vela es una de las de un paso, el paso va por una avenida
// llena y la ciudad es una de las luces de Andalucía, de noche, vista desde la órbita.
//
// Todo son imágenes: las fotos de Almería y Sevilla de las capitales, desde su original (tools/generar-vela-fotos.py; crédito en
// Créditos), las velas de cera (tools/generar-vela.cjs) y Sevilla y Andalucía de noche, con las calles de OpenStreetMap y la luz de la
// NASA (tools/generar-orbita.py). Sin
// JavaScript o con «reducir movimiento» se ve la vista final, quieta y con todo el texto. Con JavaScript, assets/vela.js pinta
// el alejamiento en un <canvas> y al acabar deja la vista final en su sitio.

// Frases que van rotando arriba (Pablo: «dale más sentido el camino al 2027, más metafórico, nostálgico»).
export const FRASES_VELA = [
  'Desde el último Domingo de Resurrección…',
  'pasan el otoño, la Navidad y la Cuaresma…',
  'vuelve a oler a azahar y a cera…',
  'y otra vez, camino de la Semana Santa.',
];
export const IMG_VELA = { paso: 'vela-almeria.webp', calleM: 'vela-sevilla-m.webp', calle: 'vela-sevilla.webp', orbitaM: 'orbita-m.webp', orbita: 'orbita-pc.webp', cera: 'vela-cera.webp', cirio: 'vela-cirio.webp', molde: 'vela-paso-molde.webp', ciudadM: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `ciudad-m-${n}.webp`), ciudad: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `ciudad-pc-${n}.webp`), luz: 'vela-cera-luz.webp', llama: 'vela-llama.webp' };
// Dónde cae cada capital en la vista desde la órbita, en tanto por uno (lo escribe tools/generar-orbita.py): [móvil, ordenador]
const CAPITALES = [[[0.3043, 0.7493], [0.5643, 0.7869]], [[0.5589, 0.8011], [0.699, 0.8524]], [[0.6883, 0.7643], [0.7373, 0.797]], [[0.4956, 0.7172], [0.6343, 0.7356]], [[0.2158, 0.8188], [0.5566, 0.8895]], [[0.1461, 0.7592], [0.4963, 0.806]], [[0.8972, 0.7919], [0.8334, 0.8288]], [[0.6422, 0.7246], [0.7006, 0.7425]]];

// La sección entera. modo «portada»: vela apagada; los textos aparecen al final del alejamiento. modo «proxima»: ya en la escena
// final, con los textos puestos. lead: la cuenta atrás (leadHoy() de build.mjs; site.js la recalcula en el navegador). boton: el
// enlace de abajo, ya montado. img: de nombre de archivo a dirección, con su huella.
export function escenaVela({ modo = 'portada', anio, lead, boton, img }) {
  const portada = modo === 'portada', H = portada ? 'h2' : 'h1', I = IMG_VELA;
  return `<section class="oc-vela" data-vela="${portada ? 'portada' : 'proxima'}" aria-labelledby="vela-t"><div class="oc-vela-escena">
<div class="oc-vela-foto"><picture><source media="(max-aspect-ratio: 3/4)" srcset="${img(I.orbitaM)}" width="1650" height="3000"><img src="${img(I.orbita)}" width="2640" height="1488" alt="Andalucía de noche vista desde el espacio, con las luces de sus ciudades"${portada ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></picture>${CAPITALES.map(([a, b], i) => `<i class="oc-vela-luz" aria-hidden="true" style="--mx:${a[0]};--my:${a[1]};--px:${b[0]};--py:${b[1]};--n:${i}"></i>`).join('')}</div>
<div class="oc-vela-velo" aria-hidden="true"></div>
${portada ? `<canvas class="oc-vela-lienzo" aria-hidden="true"></canvas><img class="oc-vela-cera" src="${img(I.cera)}" data-luz="${img(I.luz)}" data-llama="${img(I.llama)}" data-cirio="${img(I.cirio)}" data-molde="${img(I.molde)}" data-paso="${img(I.paso)}" data-calle="${img(I.calle)}" data-calle-m="${img(I.calleM)}" data-ciudad="${I.ciudad.map((n) => img(n)).join(' ')}" data-ciudad-m="${I.ciudadM.map((n) => img(n)).join(' ')}" width="470" height="1260" alt="" loading="lazy" decoding="async"><p class="oc-vela-sitio" aria-hidden="true"></p>
<button type="button" class="oc-vela-boton" aria-label="Enciende la vela" aria-describedby="vela-pista"><span class="oc-vela-pista"><span aria-hidden="true">Enciende la vela</span><small id="vela-pista">Tócala y empieza el camino hacia la próxima Semana Santa</small></span></button>` : ''}
<div class="oc-vela-txt"><p class="oc-vela-frase" aria-hidden="true" data-frases="${FRASES_VELA.join('|')}">${FRASES_VELA[FRASES_VELA.length - 1]}</p><p class="oc-sr">${FRASES_VELA.join(' ')}</p>
<header class="oc-vela-cab"><p class="oc-kicker">Próxima Semana Santa</p><${H} class="oc-vela-titulo" id="vela-t" tabindex="-1">Semana Santa ${anio}</${H}>${lead}${boton}</header></div>
</div></section>`;
}

// En el <head>: con «reducir movimiento» no se marca nada y se queda la escena final. Si vela.js no llega a arrancar en 8 s (red
// muy lenta), también: mejor la escena quieta que una vela que no se enciende.
export const cabezaVela = (src) => `<script>(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var h=document.documentElement;h.classList.add('oc-vela-js');setTimeout(function(){if(!window.ocVelaVivo)h.classList.remove('oc-vela-js')},8000)}catch(e){}})()</script><script src="${src}" defer></script>`;
