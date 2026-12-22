// Ocho Capitales · «Enciende la vela» y el paso que aparece detrás, camino de la próxima Semana Santa.
// Va en la portada fuera de temporada (empieza con una vela apagada, a oscuras) y en «Próxima Semana Santa» (empieza ya en la
// escena final). Al tocar la vela, la cámara se aleja sin cortes y la vela resulta ser una de las de la candelería de un paso, de noche.
//
// Todo son imágenes: la foto (la de Almería de site/data/imagenes.json, con su crédito en Créditos), la vela de cera (apagada y
// encendida, tools/generar-vela.cjs) y la llama. Sin JavaScript o con «reducir movimiento» se ve la escena final, quieta y con
// todo el texto. Con JavaScript, assets/vela.js pinta la vela y el alejamiento en un <canvas> y al acabar deja otra vez la foto.

// Frases que van rotando arriba (Pablo: «dale más sentido el camino al 2027, más metafórico, nostálgico»).
export const FRASES_VELA = [
  'Desde el último Domingo de Resurrección…',
  'pasan el otoño, la Navidad y la Cuaresma…',
  'vuelve a oler a azahar y a cera…',
  'y otra vez, camino de la Semana Santa.',
];
export const IMG_VELA = { foto: 'c-almeria-1024.webp', cera: 'vela-cera.webp', luz: 'vela-cera-luz.webp', llama: 'vela-llama.webp' };

// La sección entera. modo «portada»: vela apagada; los textos aparecen al final del alejamiento. modo «proxima»: ya en la escena
// final, con los textos puestos. lead: la cuenta atrás (leadHoy() de build.mjs; site.js la recalcula en el navegador). boton: el
// enlace de abajo, ya montado. img: de nombre de archivo a dirección, con su huella.
export function escenaVela({ modo = 'portada', anio, lead, boton, img }) {
  const portada = modo === 'portada', H = portada ? 'h2' : 'h1', I = IMG_VELA;
  return `<section class="oc-vela" data-vela="${portada ? 'portada' : 'proxima'}" aria-labelledby="vela-t"><div class="oc-vela-escena">
<div class="oc-vela-foto"><img src="${img(I.foto)}" width="1024" height="1544" alt="Paso de la Soledad en la calle, de noche, con la candelería encendida"${portada ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"><span class="oc-vela-ascua" aria-hidden="true"></span></div>
<div class="oc-vela-velo" aria-hidden="true"></div>
${portada ? `<canvas class="oc-vela-lienzo" aria-hidden="true"></canvas><img class="oc-vela-cera" src="${img(I.cera)}" data-luz="${img(I.luz)}" data-llama="${img(I.llama)}" width="470" height="1260" alt="" loading="lazy" decoding="async">
<button type="button" class="oc-vela-boton" aria-label="Enciende la vela" aria-describedby="vela-pista"><span class="oc-vela-pista"><span aria-hidden="true">Enciende la vela</span><small id="vela-pista">Tócala y empieza el camino hacia la próxima Semana Santa</small></span></button>` : ''}
<div class="oc-vela-txt"><p class="oc-vela-frase" aria-hidden="true" data-frases="${FRASES_VELA.join('|')}">${FRASES_VELA[FRASES_VELA.length - 1]}</p><p class="oc-sr">${FRASES_VELA.join(' ')}</p>
<header class="oc-vela-cab"><p class="oc-kicker">Próxima Semana Santa</p><${H} class="oc-vela-titulo" id="vela-t" tabindex="-1">Semana Santa ${anio}</${H}>${lead}${boton}</header></div>
</div></section>`;
}

// En el <head>: con «reducir movimiento» no se marca nada y se queda la escena final. Si vela.js no llega a arrancar en 8 s (red
// muy lenta), también: mejor la escena quieta que una vela que no se enciende.
export const cabezaVela = (src) => `<script>(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var h=document.documentElement;h.classList.add('oc-vela-js');setTimeout(function(){if(!window.ocVelaVivo)h.classList.remove('oc-vela-js')},8000)}catch(e){}})()</script><script src="${src}" defer></script>`;
