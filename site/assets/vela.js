// Ocho Capitales · «Enciende la vela» (portada fuera de temporada) y la escena de «Próxima Semana Santa». Ver site/vela.mjs.
//
// Portada: vela apagada y a oscuras → al tocarla prende la llama y la cera se ilumina por dentro → la cámara retrocede y la vela es una
// entre miles, apagadas → su llama las prende, de una en otra → sube girando, y desde la órbita todas esas velas son las luces de Andalucía (assets/vela-mar.js) → entran los
// textos. No hay ningún cambio de imagen: es una sola cámara. Aquí se pintan la vela grande y su llama hasta que las releva la del mar de
// velas, en el mismo sitio. Los lienzos solo existen mientras hay movimiento; al acabar queda la vista final, en el mismo sitio exacto.
(function () {
  'use strict';
  var raiz = document.documentElement, sec = document.querySelector('[data-vela]');
  if (!sec || !raiz.classList.contains('oc-vela-js')) return;
  window.ocVelaVivo = true;
  var $ = function (s) { return sec.querySelector(s); };
  var esc = $('.oc-vela-escena'), foto = $('.oc-vela-foto img'), velo = $('.oc-vela-velo');
  var aire = $('.oc-vela-vuelo'), lienzo = $('.oc-vela-lienzo'), cera = $('.oc-vela-cera'), boton = $('.oc-vela-boton'), frase = $('.oc-vela-frase');
  var FR = (frase && frase.getAttribute('data-frases') || '').split('|').filter(Boolean);
  var portada = sec.getAttribute('data-vela') === 'portada', c = lienzo && lienzo.getContext && lienzo.getContext('2d');

  // Medidas, en píxeles de cada imagen. CERA: la vela grande. LLAMA: su base, y su alto respecto a lo ancha que es la vela.
  var CERA = { w: 470, h: 1260, x: 236, y: 82, ancho: 395 }, LLAMA = { w: 240, h: 560, x: 120, y: 500, alto: 430, k: .84 };
  var vertical = matchMedia('(max-aspect-ratio: 3/4)').matches;
  // Tiempos en ms desde que se enciende. viaje: curva de [ms, valor, velocidad por segundo] que pasa por cada punto sin pararse (Hermite):
  // de la vela (0) a la órbita (1); cada tramo igual aleja la cámara las mismas veces
  // ola: hasta dónde ha llegado la luz, de vela en vela (logaritmo de los km)
  var T = { prende: 900, luz: 1500, sale: 1500, viaje: [[1500, 0, 0], [4700, .26, .108], [9700, .745, .086], [13900, 1, 0]], ola: [[2300, 1, .9], [3600, 2.2, .8], [5600, 3.35, .45], [8000, 4.1, .27], [10000, 4.68, .4], [11400, 5.5, .75], [12600, 6.5, .9], [13500, 7.5, 1.1]], abre: 3000, texto: 13000 }, FIN = 14400;

  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; }, ss = function (a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  function curva(Q, t) {
    var h = 0; if (t <= Q[0][0]) return Q[0][1]; while (h < Q.length - 2 && t >= Q[h + 1][0]) h++;
    var d = Q[h + 1][0] - Q[h][0], u = cl((t - Q[h][0]) / d), v = u * u, w = v * u; d /= 1000;
    return Q[h][1] * (2 * w - 3 * v + 1) + Q[h + 1][1] * (3 * v - 2 * w) + Q[h][2] * d * (w - 2 * v + u) + Q[h + 1][2] * d * (w - v);
  }

  // ---------- frases: cada 3,6 s se va una y entra la siguiente ----------
  var fi = -1, tic = 0, visible = false, acabada = !portada;
  function pasaFrase() {
    if (!frase || !FR.length) return;
    frase.style.opacity = 0;
    setTimeout(function () { fi = (fi + 1) % FR.length; frase.textContent = FR[fi]; frase.style.opacity = 1; }, fi < 0 ? 0 : 800);
  }
  // fuera de la vista o con la pestaña oculta, todo se para
  function ritmo() {
    var si = visible && !document.hidden;
    sec.classList.toggle('is-viva', si && acabada);
    if (si && acabada && !tic) { if (fi < 0) pasaFrase(); tic = setInterval(pasaFrase, 3600); }
    else if (!si && tic) { clearInterval(tic); tic = 0; }
    if (si && encendida && !acabada) arranca();
    if (portada && acabada && !bajando) { if (si) listoParaBajar(); else if (!visible) suelta(); }
  }
  function vigila() {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; if (visible) pide(); ritmo(); }, { rootMargin: '80px 0px' }).observe(esc);
    else { visible = true; pide(); ritmo(); }
    document.addEventListener('visibilitychange', ritmo);
  }

  // ---------- imágenes: se piden al llegar la escena ----------
  var luz = null, llama = null, viva = null, cirio = null, mar = null, vu = null; // mar: el alejamiento; vu: el vuelo hasta la calle
  var carga = function (d) { var i = new Image(); i.decoding = 'async'; i.src = d; return i; }, dato = function (d) { return cera.getAttribute('data-' + d); };
  function pide() {
    if (!portada || luz) return;
    luz = carga(dato('luz')); llama = carga(dato('llama')); cirio = carga(dato('cirio')); foto.loading = 'eager'; fetch(dato('velas')).catch(function () {});
    var s = document.createElement('script'); s.src = dato('mar'); s.onerror = function () { mar = { falla: true }; }; s.onload = function () { if (encendida && !acabada) despega(); }; document.head.appendChild(s);
  }
  function despega() { if (!mar && window.ocMar) try { mar = window.ocMar(aire, { cirio: cirio, llama: llama, fin: foto }, dato('velas')); } catch (e) { mar = { falla: true }; } }
  var lista = function (i) { return i && i.complete && i.naturalWidth > 0; };

  // ---------- medidas ----------
  // V: la vela en la pantalla. F: la vista final.
  var W = 0, H = 0, dpr = 1, dprA = 1, V = null, F = null, fondo = '#080512', brio = 1, lentos = 0;
  function mide() {
    var r = esc.getBoundingClientRect(), f = foto.getBoundingClientRect(), v = cera.getBoundingClientRect(), kv = v.width / CERA.w;
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); dprA = Math.max(.6, Math.min(dpr, 2.5, Math.max(1, Math.sqrt(2.4e6 / (W * H)))) * brio); // a la resolución de la pantalla
    if (v.width) V = { x: v.left - r.left + CERA.x * kv, y: v.top - r.top + CERA.y * kv, ancho: CERA.ancho * kv };
    F = { x: f.left - r.left, y: f.top - r.top, w: f.width, h: f.height };
    fondo = getComputedStyle(esc).backgroundColor;
    [[lienzo, dpr], [aire, dprA]].forEach(function (z) { var w = Math.round(W * z[1]), h = Math.round(H * z[1]); if (z[0].width !== w || z[0].height !== h) { z[0].width = w; z[0].height = h; } });
  }

  // ---------- pintar ----------
  // la llama, por franjas: la base quieta y la punta que cabecea; los senos no son múltiplos y no se nota que se repita
  function pintaLlama(x, y, ancho, t, vida, a) {
    if (vida <= 0 || a <= 0 || !lista(llama)) return;
    var n = Math.sin(t * .0061) * .5 + Math.sin(t * .0137 + 1.3) * .3 + Math.sin(t * .0291 + .4) * .2, m = Math.sin(t * .0089 + 2) * .6 + Math.sin(t * .0213) * .4;
    var k = ancho * LLAMA.k / LLAMA.alto, ky = k * vida * (1 + .05 * m), kx = k * (.55 + .45 * vida) * (1 - .035 * m);
    if (!viva) { viva = document.createElement('canvas'); viva.width = LLAMA.w; viva.height = LLAMA.h; }
    var v = viva.getContext('2d'); v.clearRect(0, 0, LLAMA.w, LLAMA.h);
    for (var sy = 0; sy < LLAMA.h; sy += 4) { // franjas de píxeles enteros, sin solaparse: no dejan rayas
      var u = cl((LLAMA.y - sy) / LLAMA.alto);
      v.drawImage(llama, 0, sy, LLAMA.w, 4, n * 15 * u * u + Math.sin(t * .011 - u * 4.2) * 5 * u, sy, LLAMA.w, 4);
    }
    c.globalAlpha = a; c.drawImage(viva, x - LLAMA.x * kx, y - LLAMA.y * ky, LLAMA.w * kx, LLAMA.h * ky);
  }
  function resplandor(x, y, r, a) {
    if (a <= 0) return; var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,178,92,' + .42 * a + ')'); g.addColorStop(.18, 'rgba(236,140,62,' + .20 * a + ')'); g.addColorStop(.5, 'rgba(190,96,48,' + .06 * a + ')'); g.addColorStop(1, 'rgba(160,80,50,0)');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  var limpio = false, CUAL = vertical ? 'm' : 'pc';
  function dibuja(tv) {
    var p = curva(T.viaje, tv), ancho = V.ancho, x = V.x, y = V.y;
    velo.style.opacity = ss(T.texto - 900, FIN - 200, tv).toFixed(3);
    if (mar && mar.listo && tv > T.sale - 100) {
      var fin = mar.fin(CUAL), z0 = 1.5 * mar.foco(CUAL, F) / V.ancho, l = z0 * Math.pow(fin.lejos / z0, p), S = mar.sitio(CUAL, F), m = ss(.38, 1, p);
      var alza = fin.alza * l / (l + 130) * (fin.lejos + 130) / fin.lejos + (.03 + .17 * ss(4, 22, l)) * Math.exp(-Math.pow(l / 110, 1.6)), k = p >= 1 ? 1 : Math.pow(cl((l - 40) / (fin.lejos - 40)), 1.12);
      x = V.x + (S.x - V.x) * m; y = V.y + (S.y - V.y) * m; ancho = mar.pinta(CUAL, { lejos: l, cerca: z0, alza: alza, x: x, y: y, k: k, luz: tv < 1900 ? 0 : Math.exp(curva(T.ola, tv)), gira: ss(.3, 1, p) }, F, dprA, tv / 1000).ancho;
      if (!limpio) sec.classList.add('is-vuelo');
    }
    var va = ss(V.ancho * .42, V.ancho * .8, ancho), aB = ss(T.sale, T.abre, tv);
    if (va <= 0) { if (!limpio) { limpio = true; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lienzo.width, lienzo.height); } return; } // ya basta con el mar de velas
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    if (aB < 1) { c.globalAlpha = 1 - aB; c.fillStyle = fondo; c.fillRect(0, 0, W, H); } // al principio solo se ve la suya; las demás salen de la oscuridad
    var vida = tv < 0 ? 0 : cl(tv / T.prende), brota = vida < 1 ? 1 - Math.pow(1 - vida, 3) * Math.cos(vida * 7) : 1, L = tv < 0 ? 0 : ss(100, T.luz, tv) * (1 + .03 * Math.sin(tv * .0137) + .02 * Math.sin(tv * .031)), q = ancho / CERA.ancho, r = [x - CERA.x * q, y - CERA.y * q, CERA.w * q, CERA.h * q];
    resplandor(x, y - ancho * .3, ancho * 3.4, cl(L) * va);
    if (lista(cera) && !(va < 1 && L > .9 && lista(luz))) { c.globalAlpha = va; c.drawImage(cera, r[0], r[1], r[2], r[3]); }
    if (lista(luz) && L > 0) { c.globalAlpha = va * cl(L); c.drawImage(luz, r[0], r[1], r[2], r[3]); }
    pintaLlama(x + ancho * .012, y + ancho * .03, ancho, tv, brota, va);
  }

  // ---------- encendido ----------
  var encendida = !portada, reloj = 0, ultimo = 0, raf = 0, espera = 0; // espera: ms parada a que llegue el mar de velas; a los 6 s, a la vista final
  function bucle(ahora) {
    raf = 0; if (acabada) return; if (!visible || document.hidden) { ultimo = 0; return; }
    var dt = ultimo ? ahora - ultimo : 16; reloj += Math.min(dt, 64); ultimo = ahora;
    // un móvil modesto que no llega a 25 imágenes por segundo en el vuelo: antes menos nítido que a tirones
    if (reloj > T.sale + 200) { lentos = dt > 40 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 7 && brio > .3) { lentos = 0; brio *= .7; mide(); } }
    // con red lenta, la vela espera encendida a que llegue todo; sin WebGL, de la vela a la vista final
    if (reloj > T.sale) { if (mar && mar.falla) { termina(); return; } if (!mar || !mar.listo) { reloj = T.sale; espera += dt; if (espera > 6000) { termina(); return; } } }
    if (reloj >= T.texto) textos();
    if (reloj >= FIN) { termina(); return; }
    // mientras prende la vela se prepara todo, de poco en poco, para no dar tirones después
    if (mar && mar.prepara) mar.prepara(CUAL); dibuja(reloj); if (enlace && !ims && reloj > T.sale + 500) adelanta(); raf = requestAnimationFrame(bucle);
  }
  function arranca() { if (!raf) { ultimo = 0; raf = requestAnimationFrame(bucle); } }
  function textos() {
    if (sec.classList.contains('is-texto')) return;
    sec.classList.add('is-texto');
    // quien la encendió con el teclado sigue en el título, que ya se ve
    if (document.activeElement === boton) $('#vela-t').focus({ preventScroll: true });
    boton.hidden = true;
  }
  function termina() {
    acabada = true; textos(); velo.style.opacity = ''; sec.classList.add('is-final');
    fijo = performance.now() + 900; setTimeout(function () { if (!bajando && !caliente) { if (nuevo) cambiaLienzo(); else { if (!puede()) suelta(); recoge(); } } }, 900);
    ritmo();
  }
  // ---------- volar a la página siguiente ----------
  // Al tocar «Fechas y qué traerá cada capital» la escena llena la pantalla y la cámara cae desde la órbita, sobre una capital
  // con el recorrido de una cofradía encendido, y entra en una calle suya entre dos filas de nazarenos, hasta el último (assets/vuelo.js). No hay
  // fundidos: es una sola toma. La cámara no se para: la otra página empieza con ese mismo cuadro y sigue acercándose hasta CERCA (portada.css, oc-acerca). Al volver atrás, sube desde ahí.
  var enlace = portada && $('.oc-vela-btn'), bajando = 0, tb = 0, sb = 0, pide2 = 0, pide3 = 0, caliente = false, plazo = 0, llegada = null, cap = '', ims = null, D = null, CERCA = 1.07, EJE = vertical ? [.70, .70] : [.72, .60], TOPE = 1.005, RITMO = .32, SALTA = 4350, prisa = 1, turno = 0, salta = null, nuevo = null, fijo = 0, quiere = false; // prisa: la primera vez, unos 4 s; las siguientes de la visita, menos de 3
  // Arranca suave, cae a ritmo parejo (cada segundo se acerca las mismas veces) y frena ante el último nazareno, sin llegar a pararse; la subida sí tiene final
  var cae = function (t, fin) { var A = 700, B = .88, v = RITMO / 1000, x = t < A ? v * t * t / 2 / A : v * (t - A / 2), t1 = B / v + A / 2, q = TOPE - B; return x <= B ? x : TOPE - q * Math.exp(-(t - t1) * v / q) * (fin ? 1 - ss(t1 + 500, t1 + 1900, t) : 1); };
  // Chrome y Edge abren ya la otra página, sin enseñarla: al llegar la cámara no hay que esperar a que se pinte. Los demás, como siempre
  function previa(si) { clearTimeout(pide3); if (!enlace) return; if (si) pide3 = setTimeout(function () { if (visible && !bajando) enlace.setAttribute('data-previa', ''); }, 600); else enlace.removeAttribute('data-previa'); }
  function recoge() { [lienzo, aire].forEach(function (l) { if (l) { l.width = l.height = 1; l.style.display = 'none'; } }); sec.classList.remove('is-lista'); }
  // el vuelo se prepara en un lienzo aparte mientras el del alejamiento se retira de la vista; después, uno ocupa el sitio del otro
  function cambiaLienzo() { if (mar && mar.suelta) mar.suelta(); mar = null; nuevo.width = nuevo.height = 1; nuevo.style.display = 'none'; aire.replaceWith(nuevo); aire = nuevo; nuevo = null; lienzo.width = lienzo.height = 1; lienzo.style.display = 'none'; }
  function suelta() { // fuera de la vista, se suelta su memoria; un lienzo que ha perdido su contexto no sirve más
    clearTimeout(pide2); pide2 = 0; caliente = false; previa(false); cap = ''; llegada = null; for (var k in ims) if (ims[k] && ims[k].complete && !ims[k].naturalWidth) { ims = null; break; } // una descarga cortada se pide otra vez
    if (!mar && !vu) return; [mar, vu].forEach(function (m) { if (m && m.suelta) m.suelta(); }); mar = vu = nuevo = null;
    var n = aire.cloneNode(false); aire.replaceWith(n); aire = n; recoge();
  }
  // el lienzo, a pantalla completa. F: dónde está ahora la foto de la portada; D: dónde estará la de la otra página (portada.css, .oc-vela-foto)
  function midePantalla() {
    sec.classList.add('is-lista'); aire.style.display = '';
    var q = aire.getBoundingClientRect(), f = foto.getBoundingClientRect(), W2 = q.width, H2 = q.height, cs = getComputedStyle(raiz), px = function (n) { return parseFloat(cs.getPropertyValue(n)) || 0; };
    var cab = document.querySelector('.oc-header'), pie = document.querySelector('.oc-tabbar'), ab = pie && pie.offsetParent !== null || (pie && getComputedStyle(pie).display !== 'none') ? pie.offsetHeight : 0;
    var ancho = window.innerWidth, migas = ancho < 760 ? 40 : 46, arriba = (cab ? cab.offsetHeight : px('--header-h')) + migas, cabe = H2 - arriba - (ab ? ab + 1 : 0), tumbado = !vertical && H2 < 560 && ancho < 960, alto = Math.max(ancho <= 700 && H2 <= 665 ? 360 : 560 - (ancho < 960 ? migas : arriba), Math.min(920, cabe)), r = vertical ? .55 : 1.7742, fw = Math.max(ancho, alto * r), sx = vertical ? .5 : ancho < H2 ? .52 : .66;
    D = { x: esc.getBoundingClientRect().left - q.left + Math.min(0, Math.max(ancho - fw, sx * ancho - fw * (vertical ? .52 : .665))), y: tumbado ? arriba + cabe * .78 - fw / r * .60 : arriba + alto - fw / r + (vertical ? Math.max(0, Math.min(px('--bajo') + ancho * .936 - alto, ancho * .54 - 56)) : 0), w: fw, h: fw / r };
    F = { x: f.left - q.left, y: f.top - q.top, w: f.width, h: f.height };
    dprA = Math.max(.6, Math.min(window.devicePixelRatio || 1, 2.5, Math.max(1, Math.sqrt(2.4e6 / (W2 * H2)))) * brio);
    var w = Math.round(W2 * dprA), h = Math.round(H2 * dprA); if (aire.width !== w || aire.height !== h) { aire.width = w; aire.height = h; }
  }
  function vuelo(s, t, corre) { // la foto de aquí se convierte en la de allí mientras se cae
    var m = ss(0, .8, s), R = { x: F.x + (D.x - F.x) * m, y: F.y + (D.y - F.y) * m, w: F.w + (D.w - F.w) * m, h: F.h + (D.h - F.h) * m };
    TOPE = vu.tope(CUAL, CERCA); if (s > 1) { m = vu.zum(CUAL, s); R = { x: R.x + R.w * EJE[0] * (1 - m), y: R.y + R.h * EJE[1] * (1 - m), w: R.w * m, h: R.h * m }; s = 1; } // al final ya es la imagen de la otra página, que se acerca
    vu.baja(CUAL, s, R, t, dprA, corre);
  }
  function listoParaBajar() { // con la escena quieta y a la vista, se deja todo preparado, de poco en poco
    if (pide2 || caliente || !puede()) return;
    pide2 = setTimeout(function sigue() {
      pide2 = 0; if (!visible || document.hidden || (bajando && !quiere)) return; if (mar && !nuevo) nuevo = aire.cloneNode(false); traza(); if (vu && vu.falla) return;
      if (!vu || vu.prepara()) { pide2 = setTimeout(sigue, quiere ? 0 : 16); return; }
      if (!quiere) pide2 = setTimeout(calienta, Math.max(60, fijo + 60 - performance.now()), 0);
    }, 60);
  }
  var puede = function () { return !(vu && vu.falla) && !(navigator.deviceMemory < 3) && !!window.DecompressionStream && !(navigator.connection && navigator.connection.saveData); };
  // durante el alejamiento ya se descarga lo que necesita el vuelo: quien toque el botón nada más verlo no tiene que esperar
  function adelanta() { ims = ims || {}; if (!puede()) return; pideVuelo(); fetch(dire('datos')).catch(function () {}); trae(); }
  function pideVuelo() {
    ims = { fin: foto, cirio: cirio || carga(dato('cirio')), llama: llama || carga(dato('llama')), naz: carga(dato('naz')), fachada: carga(dato('fachada')), suelo: carga(dato('suelo')) };
    if (window.ocVuelo) return; var s = document.createElement('script'); s.src = dato('vuelo'); s.onerror = function () { vu = { falla: true }; ims = null; }; document.head.appendChild(s);
  }
  // qué capital: la elegida o, si no hay, cada vez una; la otra página lee lo mismo (site/vela.mjs). El motor y sus imágenes, a partir de ahora
  function traza() {
    if (vu) return; if (!cap) cap = window.ocCalle(true);
    try { if (localStorage.getItem('oc-calle').split('|')[0] !== cap) throw 0; } catch (e) { vu = { falla: true }; return; } // sin memoria, la otra página no sabría a qué calle se ha volado
    if (!ims || !ims.naz) pideVuelo();
    if (window.ocVuelo) vu = window.ocVuelo(nuevo || aire, CUAL, ims, dire('datos'), dato('velas'));
  }
  var CALLE = null, dire = function (k) { CALLE = CALLE || JSON.parse(dato('calle')); if (!cap) cap = window.ocCalle(true); return CALLE[k].replace('*', cap); };
  // El lienzo ya a su tamaño y todo pintado una vez, sin que se vea: reservar memoria y estrenar cada programa con el toque daba un parón. De
  // paso se mide lo que tarda un cuadro; en un móvil justo se baja con menos detalle, que en pleno movimiento no se nota
  function calienta(paso) {
    pide2 = 0; if (!visible || document.hidden || bajando || !vu || !vu.listo || vu.falla) return;
    try {
      if (!paso) { midePantalla(); trae(); }
      var ms = vu.mide(function () { vuelo([1, .3, .6, .8, .7, 0][paso], 3); }); // de uno en uno: ninguna tarea larga
      if (paso === 4 && ms > 11 && brio > .5) { brio = Math.max(.5, brio * Math.sqrt(11 / ms)); midePantalla(); }
      if (paso < 5) pide2 = setTimeout(calienta, 60, paso + 1); else { caliente = true; previa(true); }
    } catch (e) { recoge(); }
  }
  // la misma calle, aquí y allí. Dice si a la otra página ya le tocaría otra capital que la preparada
  function cambia() { try { if (cap) localStorage.setItem('oc-calle', cap + '|' + Date.now()); return !!cap && window.ocCalle() !== cap; } catch (e) { return false; } }
  function trae() { if (!llegada) { llegada = new Image(); llegada.sizes = 'max(100vw, 44vh)'; if (vertical) llegada.srcset = dire('ms') + ' 900w, ' + dire('m') + ' 1650w'; else llegada.src = dire('pc'); } return llegada; }
  function cuadro(ahora) {
    raf = 0; if (!bajando) return;
    var dt = ultimo ? Math.min(ahora - ultimo, 64) : 16; ultimo = ahora; tb += bajando > 0 ? dt * prisa : dt;
    var s = bajando > 0 ? cae(tb) : TOPE - cae(tb * 1.3, true), corre = Math.min(1, Math.abs(s - sb) / dt * 1000 * 1.6); sb = s;
    if (vu.falla) { if (bajando < 0) vuelve(); else sec.classList.replace('is-baja', 'is-cae'); return; }
    vuelo(s, ahora / 1000, corre);
    if (bajando < 0 && s < .16) { sec.classList.remove('is-llena'); raiz.classList.remove('oc-vuela'); }
    if (bajando < 0 && s <= 0) { vuelve(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function vuelve() { bajando = 0; quiere = false; clearTimeout(plazo); cancelAnimationFrame(raf); raf = 0; sec.classList.remove('is-baja', 'is-cae', 'is-llena', 'is-parte'); raiz.classList.remove('oc-vuela', 'oc-quieta'); previa(false); if (caliente) previa(true); }
  function recorta() { // de lo que se ve de la escena, entre las dos barras, a toda la pantalla. Se recorta el lienzo: en Safari, el recorte de la escena no puede crecer
    var q = aire.getBoundingClientRect(), e = esc.getBoundingClientRect(), cab = document.querySelector('.oc-header'), pie = document.querySelector('.oc-tabbar'), c = cab ? cab.getBoundingClientRect().bottom : 0, p = pie && pie.offsetHeight ? pie.getBoundingClientRect().top : q.bottom, n = function (v) { return v.toFixed(1) + 'px'; };
    aire.style.setProperty('--corte', 'inset(' + n(Math.max(0, Math.max(c, e.top) - q.top)) + ' ' + n(Math.max(0, q.right - e.right)) + ' ' + n(Math.max(0, q.bottom - Math.min(p, e.bottom))) + ' ' + n(Math.max(0, e.left - q.left)) + ')');
  }
  function baja(ev) {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (!acabada) { if (!sec.classList.contains('is-texto')) return; termina(); } // el botón ya se ve en el último instante del alejamiento
    var ir = enlace.href; ev.preventDefault(); bajando = 1; tb = ultimo = sb = 0; try { prisa = sessionStorage.getItem('oc-bajada') ? 1.6 : 1.1; sessionStorage.setItem('oc-bajada', '1'); } catch (e) { prisa = 1.1; } clearTimeout(pide2); pide2 = 0;
    var t0 = performance.now(), yo = ++turno, ido = false, aire3d = !!(vu && vu.listo && !vu.falla);
    var pasa = function (ya) { if (ido || bajando <= 0 || yo !== turno) return; ido = true; try { if (ya !== true && sec.classList.contains('is-baja')) { sessionStorage.setItem('oc-llega', Date.now() + '|' + Math.max(1, vu.zum(CUAL, sb)).toFixed(4)); guarda(); } } catch (e) {} location.href = ir; plazo = setTimeout(vuelve, 12000); }; // si no llega a irse (la conexión se corta o se detiene), la portada vuelve
    salta = function (ya) { if (ya || performance.now() - t0 > 350) pasa(true); }; // un toque doble no cuenta
    // la página y su primera imagen, pedidas ya: al llegar abajo están
    if (cambia()) { suelta(); aire3d = false; } // guardada otra hermandad en otra pestaña: allí se verá su capital, así que no se vuela a esta
    var im = trae();
    var p1 = fetch(ir).then(function (r) { return r.text(); }), p2 = new Promise(function (r) { if (im.complete) r(); else im.onload = im.onerror = r; });
    raiz.classList.add('oc-quieta');
    if (!aire3d && puede()) { // aún se está preparando: los textos se van, la foto empieza a acercarse y el vuelo sale de ahí en cuanto puede
      quiere = true; sec.classList.add('is-parte'); listoParaBajar();
      var paso = 0, va = 0, u = t0; // va: lo esperado con la página a la vista
      (function mira() {
        if (yo !== turno || bajando <= 0) return; aire3d = !!(vu && vu.listo && !vu.falla);
        // listo: se pinta una vez cada tramo, sin que se vea, para que el vuelo no tropiece al estrenarlos
        if (aire3d && paso < 5) { try { if (nuevo) cambiaLienzo(); if (!paso) midePantalla(); vuelo([1, .3, .6, .8, .7][paso++], 3); requestAnimationFrame(mira); return; } catch (e) { aire3d = false; vu.falla = true; } }
        va += Math.min(100, performance.now() - u); u = performance.now(); if (!aire3d && puede() && va < 6000) { listoParaBajar(); requestAnimationFrame(mira); return; }
        quiere = false; clearTimeout(pide2); pide2 = 0; sale();
      })();
    } else sale();
    function sale() {
    t0 = performance.now(); if (aire3d) { try { if (nuevo) cambiaLienzo(); midePantalla(); vuelo(0, t0 / 1000); recorta(); } catch (e) { aire3d = false; } }
    sec.classList.add(aire3d ? 'is-baja' : 'is-cae'); sec.classList.remove('is-parte');
    if (aire3d) {
      cancelAnimationFrame(raf); raf = requestAnimationFrame(cuadro);
      setTimeout(function () { if (bajando > 0) { sec.classList.add('is-llena'); raiz.classList.add('oc-vuela'); } }, 260); // cuando la foto ya no manda, la escena se abre a toda la pantalla
    }
    var hasta = aire3d ? SALTA / prisa : 700;
    Promise.race([Promise.all([p1, p2]).catch(function () {}), new Promise(function (r) { setTimeout(r, 5200); })]).then(function () {
      // si el móvil va justo y el vuelo aún no ha llegado, se le espera un poco: la otra página empieza donde él acaba
      setTimeout(function mira() { if (aire3d && bajando > 0 && yo === turno && sb < 1 && !vu.falla && performance.now() - t0 < hasta + 1500) setTimeout(mira, 40); else pasa(); }, Math.max(0, hasta - (performance.now() - t0)));
    });
    }
  }
  // Sin la otra página abierta de antemano (Safari, Firefox, o tocando muy pronto), al llegar habría un instante a oscuras: se le pasa el último cuadro, y empieza con él
  function guarda() {
    if (enlace.hasAttribute('data-previa') && window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) return;
    vuelo(sb, ultimo / 1000, 0); var q = aire.getBoundingClientRect(), l = document.createElement('canvas'), e = Math.min(1, 900 / Math.max(aire.width, 1)); l.width = Math.round(aire.width * e); l.height = Math.round(aire.height * e);
    l.getContext('2d').drawImage(aire, 0, 0, l.width, l.height); sessionStorage.setItem('oc-cuadro', Math.round(q.width) + '|' + Math.round(q.height) + '|' + l.toDataURL('image/jpeg', .8));
  }
  if (enlace) {
    // otra capital elegida, o la pantalla girada, con el vuelo ya preparado: se prepara otra vez
    var rehaz = function () { if (bajando) return; cap = ''; llegada = null; if (!(vu || caliente || pide2)) return; suelta(); if (visible && acabada) listoParaBajar(); };
    if (window.MutationObserver) new MutationObserver(rehaz).observe(raiz, { attributes: true, attributeFilter: ['data-city'] });
    var gira = matchMedia('(max-aspect-ratio: 3/4)'), girada = function () { vertical = gira.matches; CUAL = vertical ? 'm' : 'pc'; EJE = vertical ? [.70, .70] : [.72, .60]; if (encendida && !acabada) termina(); if (bajando > 0) { if (salta) salta(true); } else { if (bajando) vuelve(); rehaz(); } };
    if (gira.addEventListener) gira.addEventListener('change', girada);
    // mientras se vuela, un toque en cualquier sitio pasa ya a la página
    addEventListener('click', function (e) { if (bajando <= 0 || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); if (salta) salta(); }, true);
    enlace.addEventListener('click', baja);
    addEventListener('keydown', function (e) { if (bajando <= 0) return; if (e.key === 'Escape') { if (window.stop) window.stop(); vuelve(); } else if (e.key === 'Tab') e.preventDefault(); }); // lo de debajo está tapado
    var recoloca = function () { if (bajando && vu && sec.classList.contains('is-baja')) { midePantalla(); recorta(); } }; // si se gira o la página aún se movía al tocar
    addEventListener('resize', recoloca); addEventListener('scroll', recoloca, { passive: true });
    addEventListener('pagehide', function () { clearTimeout(plazo); previa(false); }); // y al volver no se abre otra vez mientras se sube
    // de vuelta con la flecha de atrás: la portada sigue abajo, en la calle, y sube
    addEventListener('pageshow', function (e) { if (!e.persisted) return; if (!bajando) { if (cambia()) rehaz(); return; } if (!sec.classList.contains('is-baja') || !vu || vu.falla) { vuelve(); return; } bajando = -1; tb = ultimo = 0; sb = TOPE; cancelAnimationFrame(raf); raf = requestAnimationFrame(cuadro); });
  }
  // recién llegados desde la portada: los textos y las barras entran una vez, y ya
  var llego = function () { if (raiz.classList.contains('oc-llega')) setTimeout(function () { raiz.classList.remove('oc-llega'); }, 2600); };
  if (!portada) { if (document.prerendering && foto.decode) foto.decode().catch(function () {}); if (document.prerendering) document.addEventListener('prerenderingchange', llego, { once: true }); else llego(); }

  function enciende(ev) {
    if (encendida) return; encendida = true; pide(); despega();
    try { mide(); dibuja(0); } catch (e) { termina(); return; }
    sec.classList.add('is-encendida');
    // con el dedo o el ratón el botón se va; con el teclado (detail 0) guarda el foco hasta que aparecen los textos. Con VoiceOver
    // el foco puede estar en el botón o suelto en un antecesor: pasa ya al título para que el lector no se quede sin sitio
    if (!ev || ev.detail !== 0) {
      var ae = document.activeElement;
      if (ae === boton || (ev && boton.contains(ev.target) && (!ae || ae.contains(sec)))) $('#vela-t').focus({ preventScroll: true });
      setTimeout(function () { boton.hidden = true; }, 550);
    }
    arranca();
  }

  if (portada) {
    if (!c) { raiz.classList.remove('oc-vela-js'); return; }
    // de vuelta de «Próxima» con la portada recargada: la vela ya estaba encendida
    var nv = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0], ya = false;
    try { ya = nv && nv.type === 'back_forward' && sessionStorage.getItem('oc-vela') === '1'; } catch (e) {}
    if (ya) { encendida = true; sec.classList.add('is-encendida', 'is-ya'); termina(); requestAnimationFrame(function () { requestAnimationFrame(function () { sec.classList.remove('is-ya'); }); }); }
    addEventListener('pagehide', function () { try { sessionStorage.setItem('oc-vela', encendida ? '1' : '0'); } catch (e) {} });
    boton.addEventListener('click', enciende);
    // un toque en cualquier punto de la escena también la enciende (menos en un enlace)
    esc.addEventListener('click', function (ev) { if (!encendida && !boton.contains(ev.target) && !ev.target.closest('a')) enciende(ev); else if (!acabada && reloj > 1200) termina(); }); // otro toque, y se salta al final
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (encendida && !acabada) mide(); }).observe(esc);
  }
  vigila();
})();
