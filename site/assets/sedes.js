/* Ocho Capitales · «En la calle» fuera de Semana Santa: el plano de las sedes de las hermandades (rediseño del 1-dic-2026, la opción A
   con retoques que eligió Pablo; EQUIPO/REDISENO-PLANO-SEDES.md). La página la escribe build.mjs (pageSedes) y el plano lo pinta
   assets/plano.js. Aquí:
   · qué se enseña: si la fecha de Madrid (o el reloj de prueba, solo en local y en las vistas previas) cae en Semana Santa, el plano
     de recorridos de siempre (la <template> «ss» y assets/calle.js, sin tocar nada); con ?dia=<salida extraordinaria>, su recorrido
     (la <template> «ex»); si no, las sedes;
   · la hoja con dos alturas (plegada: cuenta atrás y cifras; desplegada: buscador y lista), que se arrastra por su cabecera o se
     abre y se cierra tocándola; en el ordenador (900 px o más) es un panel fijo;
   · la hoja de sede, que sustituye a la de la lista (no se monta encima), y el plano que va a la sede;
   · la columna del pulgar (cómo leer el plano, dónde estoy, acercar y alejar) y el selector de capital. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-sedes]'); if (!sec) return;
  var $ = function (s, r) { return (r || sec).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || sec).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var BASE = window.OC_BASE || '/';
  var q = new URLSearchParams(location.search);

  // ---------- la fecha de Madrid (con el reloj de prueba de site.js: ?reloj=AAAA-MM-DDTHH:MM, solo en local y en *.pages.dev) ----------
  var RELOJ = (function () {
    if (!/^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$|\.pages\.dev$/.test(location.hostname)) return null;
    var r = q.get('reloj'), v = null;
    if (r != null) v = r ? { r: r, t: Date.now() } : null;
    else try { v = JSON.parse(sessionStorage.getItem('oc-reloj') || 'null'); } catch (e) { }
    var m = v && /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})$/.exec(v.r || '');
    return m && v.t > 0 ? { d: Date.UTC(+m[1], +m[2] - 1, +m[3]), m: +m[4] * 60 + +m[5], t: v.t } : null;
  })();
  // hoy en Madrid, a medianoche UTC (para contar días sin que el horario de verano mueva nada)
  function hoyMs() {
    if (RELOJ) { var mm = RELOJ.m + Math.floor((Date.now() - RELOJ.t) / 6e4); return RELOJ.d + Math.floor(mm / 1440) * 864e5; }
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }
  var iso = function (ms) { return new Date(ms).toISOString().slice(0, 10); };
  var dia = function (f) { var p = String(f).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };

  // ---------- ¿sedes o recorridos? ----------
  var TEMP = {}; try { TEMP = JSON.parse(sec.getAttribute('data-temporada')) || {}; } catch (e) { }
  var hoy = iso(hoyMs());
  // la misma regla que la portada y el menú (site.js, fueraDeTemporada)
  var fuera = TEMP.modo === 'fuera' || (TEMP.modo !== 'semana-santa' && !!TEMP.desde && !(hoy >= TEMP.desde && hoy <= TEMP.hasta));
  var tSS = document.querySelector('template[data-sd-plantilla="ss"]'), tEx = document.querySelector('template[data-sd-plantilla="ex"]');
  var qDia = q.get('dia');
  if (!fuera && tSS) return recorridos(tSS, 'En la calle: recorridos de ');
  if (qDia && tEx && tEx.content.querySelector('[data-dia="' + (window.CSS && CSS.escape ? CSS.escape(qDia) : qDia.replace(/"/g, '\\"')) + '"]')) return recorridos(tEx, 'En la calle: ');
  // El plano de recorridos es el de siempre: se pone su HTML tal cual en lugar de la pantalla de las sedes y se carga calle.js
  function recorridos(t, titulo) {
    var padre = sec.parentNode, ns = sec.nextElementSibling;
    padre.insertBefore(t.content.cloneNode(true), sec);
    if (ns && ns.tagName === 'NOSCRIPT') ns.remove();
    $$('template[data-sd-plantilla]', document).forEach(function (x) { x.remove(); });
    sec.remove();
    document.title = titulo + (sec.getAttribute('data-nombre') || '') + ' | Ocho Capitales';
    var s = document.createElement('script'); s.src = sec.getAttribute('data-calle-js'); document.body.appendChild(s);
  }

  // ---------- pantalla de las sedes ----------
  sec.classList.add('is-vivo');
  var mapaEl = $('[data-sd-mapa]'), barra = $('.oc-sd-barra'), hoja = $('[data-sd-hoja]'), tirador = $('[data-sd-tirador]'), abrirB = $('[data-sd-abrir]'), verT = $('[data-sd-ver]');
  var cuerpo = $('[data-sd-cuerpo]'), ficha = $('[data-sd-ficha]'), fichaCab = $('[data-sd-tirador-ficha]'), fichaT = $('[data-sd-ficha-t]'), fichaC = $('[data-sd-ficha-c]');
  var pulgar = $('.oc-sd-pulgar'), leyB = $('[data-sd-ley]'), leyC = $('[data-sd-ley-caja]'), avisoEl = $('[data-sd-aviso]');
  var capB = $('[data-sd-capital]'), capL = $('[data-sd-capitales]');
  // «ancho»: la hoja es un panel fijo (ordenador, o móvil en horizontal); «medio»: tarjeta a la izquierda (tableta)
  var ancho = matchMedia('(min-width: 900px), (min-width: 600px) and (max-height: 520px)'), medio = matchMedia('(min-width: 600px)');
  var estado = 'plegada', D = null, plano = null, porSlug = {}, pendiente = null, volverA = null;
  var setInert = function (el, si) { if (si) el.setAttribute('inert', ''); else el.removeAttribute('inert'); };

  // la pantalla va entre la cabecera de la web y la barra de abajo (se miden: con el reloj de prueba o la letra grande cambian)
  var barraB = 80;
  function medir() {
    var cab = document.querySelector('.oc-header'), tab = document.querySelector('.oc-tabbar');
    var top = cab ? Math.max(0, Math.round(cab.getBoundingClientRect().bottom)) : 0, bot = 0;
    if (tab && getComputedStyle(tab).display !== 'none') bot = Math.max(0, Math.round(innerHeight - tab.getBoundingClientRect().top));
    sec.style.setProperty('--sd-top', top + 'px'); sec.style.setProperty('--sd-bot', bot + 'px');
    // letra grande (1,3 veces o más): la cabecera plegada se queda en una línea
    var fs = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    sec.classList.toggle('is-letra-grande', fs >= 20.8);
    var sb = sec.getBoundingClientRect(), bb = barra.getBoundingClientRect();
    barraB = Math.round(bb.bottom - sb.top); sec.style.setProperty('--sd-barra-b', (ancho.matches ? 0 : barraB) + 'px');
    sec.style.setProperty('--sd-plegada', plegada() + 'px');
    visible();
  }
  // lo que asoma la hoja plegada: su cabecera y el filete de arriba
  var plegada = function () { return tirador.offsetHeight + hoja.clientTop; };
  // cuánto tapa ahora la hoja por abajo (la atribución y la columna del pulgar van pegadas a ella)
  function visible(px) {
    var v = 0;
    if (!ancho.matches) v = px != null ? px : estado === 'sede' ? ficha.offsetHeight : estado === 'desplegada' ? hoja.offsetHeight : plegada();
    sec.style.setProperty('--sd-visible', Math.round(v) + 'px');
    // la columna del pulgar, solo si cabe entre la barra (y el chip) y la hoja
    var libre = sec.clientHeight - v - barraB - 64;
    sec.classList.toggle('sin-pulgar', !ancho.matches && !medio.matches && (estado === 'desplegada' || libre < pulgar.offsetHeight));
  }
  // la parte del plano que se ve (para encuadrar y para acercarse a un grupo de sedes)
  function margenes() {
    if (ancho.matches) return { arriba: 76, abajo: 44, izq: 28, der: 84 };
    var v = parseFloat(sec.style.getPropertyValue('--sd-visible')) || plegada();
    return { arriba: barraB + 60, abajo: v + 40, izq: 20, der: medio.matches ? 84 : 76 };
  }

  function ponerEstado(e) {
    var antes = estado; estado = e; sec.setAttribute('data-estado', e);
    abrirB.setAttribute('aria-expanded', e === 'desplegada' ? 'true' : 'false');
    verT.textContent = e === 'desplegada' ? 'Ocultar lista' : 'Ver lista';
    setInert(cuerpo, ancho.matches ? e === 'sede' : e !== 'desplegada');
    setInert(hoja, e === 'sede'); setInert(ficha, e !== 'sede');
    // al plegar, el foco no se queda dentro de la lista escondida
    if (antes === 'desplegada' && e === 'plegada' && cuerpo.contains(document.activeElement)) abrirB.focus({ preventScroll: true });
    visible();
  }
  var noClick = 0;
  abrirB.addEventListener('click', function () { if (performance.now() - noClick < 350) return; cerrarCajas(); ponerEstado(estado === 'desplegada' ? 'plegada' : 'desplegada'); });

  // ---------- arrastrar la hoja (y la de sede) por su cabecera: 1:1, y al soltar decide por distancia (1/3) o por velocidad ----------
  function arrastrable(asa, panel, abierta, alSoltar) {
    var d = null;
    asa.addEventListener('pointerdown', function (e) {
      if (ancho.matches || (e.pointerType === 'mouse' && e.button) || e.target.closest('a, input, .oc-iconbtn')) return;
      d = { id: e.pointerId, y: e.clientY, mov: false, ly: e.clientY, lt: performance.now(), v: 0, base: abierta() ? 0 : panel.offsetHeight - plegada() };
    });
    asa.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      var dy = e.clientY - d.y;
      if (!d.mov) { if (Math.abs(dy) < 6) return; d.mov = true; try { asa.setPointerCapture(e.pointerId); } catch (er) { } sec.classList.add('is-arrastrando'); }
      var max = panel === hoja ? panel.offsetHeight - plegada() : panel.offsetHeight, off = Math.min(max, Math.max(0, d.base + dy));
      panel.style.translate = '0 ' + off + 'px'; visible(panel.offsetHeight - off);
      var t = performance.now(); d.v = (e.clientY - d.ly) / Math.max(1, t - d.lt); d.ly = e.clientY; d.lt = t;
    });
    var fin = function (e) {
      if (!d || e.pointerId !== d.id) return; var x = d; d = null; if (!x.mov) return;
      noClick = performance.now(); sec.classList.remove('is-arrastrando'); panel.style.translate = '';
      var max = panel === hoja ? panel.offsetHeight - plegada() : panel.offsetHeight;
      alSoltar(e.clientY - x.y, max, x.v);
    };
    asa.addEventListener('pointerup', fin); asa.addEventListener('pointercancel', fin);
  }
  arrastrable(tirador, hoja, function () { return estado === 'desplegada'; }, function (dy, max, v) {
    if (estado === 'plegada' && (dy < -max / 3 || v < -0.45)) ponerEstado('desplegada');
    else if (estado === 'desplegada' && (dy > max / 3 || v > 0.45)) ponerEstado('plegada');
    else ponerEstado(estado);
  });
  arrastrable(fichaCab, ficha, function () { return true; }, function (dy, max, v) { if (dy > max / 3 || v > 0.45) cerrarFicha(); else ponerEstado('sede'); });

  // ---------- cuenta atrás, en hora de Madrid: «N días», «Mañana» y «Hoy» ----------
  function cuenta() {
    var c = $('[data-sd-cuenta]'); if (!c) return;
    var n = Math.max(0, Math.round((dia(c.getAttribute('data-ramos')) - hoyMs()) / 864e5)), pal = n > 1 ? String(n) : n === 1 ? 'Mañana' : 'Hoy';
    $('[data-sd-num]', c).textContent = pal; $('[data-sd-uni]', c).hidden = n <= 1; c.classList.toggle('is-palabra', n <= 1);
    var co = $('[data-sd-corta]', c); co.textContent = co.textContent.replace(/^[^·]*·/, (n > 1 ? n + ' días' : pal) + ' ·');
    // salidas extraordinarias: fuera las que ya han pasado; hoy y mañana, dicho así
    $$('.oc-sd-extra').forEach(function (a) {
      var f = a.getAttribute('data-fecha'), k = Math.round((dia(f) - hoyMs()) / 864e5);
      a.hidden = k < 0; var t = $('time', a); if (t && (k === 0 || k === 1)) t.textContent = k ? 'Mañana' : 'Hoy';
    });
    var ex = $('.oc-sd-extras'); if (ex) ex.hidden = !$$('.oc-sd-extra:not([hidden])').length;
  }
  cuenta();

  // ---------- buscador: por el nombre o por el templo, sin tildes ----------
  var qIn = $('[data-sd-q]'), filas = $$('.oc-sd-lista > li'), nada = $('[data-sd-nada]'), res = $('[data-sd-res]'), tQ = 0;
  function filtrar() {
    var t = norm(qIn.value.trim()).split(/\s+/).filter(Boolean), n = 0;
    filas.forEach(function (li) { var dq = li.firstElementChild.getAttribute('data-q') || '', si = t.every(function (w) { return dq.indexOf(w) >= 0; }); li.hidden = !si; if (si) n++; });
    nada.hidden = n > 0; res.textContent = t.length ? (n === 1 ? '1 hermandad' : n + ' hermandades') : '';
  }
  qIn.addEventListener('input', function () { clearTimeout(tQ); tQ = setTimeout(filtrar, 90); });

  // ---------- la hoja de sede: los titulares, la sede, el día de salida, el hábito, los próximos cultos y «Ver su ficha» ----------
  var fSem = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  var fmtF = function (f) { return fSem.format(new Date(f + 'T12:00:00Z')).replace(/\./g, ''); };
  // arriba, sus titulares: el díptico (Cristo y Virgen), la foto de los dos juntos o la que haya; sin ninguna, la lámina de su
  // nazareno. Nunca la miniatura del punto ni la foto de la sede (como la hoja de la portada, site.js)
  function mediaSede(h) {
    var d = h.dip || {};
    var img = function (x) { return '<img src="' + esc(x.src) + '" alt="' + esc(x.alt) + '" style="object-position:' + esc(x.foco || '50% 22%') + '" decoding="async">'; };
    var cred = function (x) { return x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener nofollow">' + esc(x.credito) + '</a>' : esc(x.credito); };
    if (d.c && d.v) return '<figure class="oc-sede-dip"><div class="oc-sede-par">' + img(d.c) + img(d.v) + '</div><figcaption>' + (d.c.credito === d.v.credito ? cred(d.c) : cred(d.c) + ' · ' + cred(d.v)) + '</figcaption></figure>';
    var uno = d.j || d.c || d.v;
    if (uno) return '<figure class="oc-sede-dip is-uno">' + img(uno) + '<figcaption>' + cred(uno) + '</figcaption></figure>';
    return h.naz ? '<img class="oc-sede-foto is-naz" src="' + esc(h.naz) + '" alt="' + esc(h.nazl || '') + '" width="360" height="240" decoding="async">' : '';
  }
  function fichaHerm(h) {
    var a = (D.anio || '') + '', may = function (s) { return String(s || '').replace(/^\S/, function (c) { return c.toLocaleUpperCase('es'); }); };
    return mediaSede(h) +
      '<dl class="oc-sede-datos">' +
      (h.tp ? '<div><dt>Templo</dt><dd>' + esc(h.tp[2] || h.sede) + '</dd></div>' : h.sede ? '<div><dt>Sede</dt><dd>' + esc(h.sede) + '</dd></div>' : '') +
      (h.cs ? '<div><dt>Casa hermandad</dt><dd>' + esc(h.cs[2]) + '</dd></div>' : '') +
      (h.d ? '<div><dt>Salida' + (a ? ' en ' + a : '') + '</dt><dd>' + esc(h.d) + '</dd></div>' : '') +
      (h.col ? '<div><dt>Hábito</dt><dd><i class="oc-sd-habito" style="--hc:' + esc(h.col) + '" aria-hidden="true"></i><span>' + esc(may(h.coln)) + (h.colf ? ' (<a href="' + esc(h.colf) + '" target="_blank" rel="noopener nofollow">fuente</a>)' : '') + '</span></dd></div>' : '') +
      '</dl>' +
      (h.ev && h.ev.length ? '<h3 class="oc-sede-h">Próximos cultos y actos</h3><ul class="oc-sede-ev">' + h.ev.map(function (e) { return '<li><time datetime="' + e[0] + '">' + esc(fmtF(e[0])) + (e[1] ? ', ' + esc(e[1]) + ' h' : '') + '</time><span>' + esc(e[2]) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<div class="oc-sd-ficha-pie"><a class="oc-btn" href="' + esc(BASE + 'hermandad/' + h.s + '/') + '">Ver su ficha</a></div>' +
      '<p class="oc-sede-fuente">Ubicación: ' + [h.tp, h.cs].filter(Boolean).map(function (p) { var m = String(p[3] || '').match(/https?:\/\/[^\s,;]+/); return m ? '<a href="' + esc(m[0]) + '" target="_blank" rel="noopener nofollow">' + (p === h.cs ? 'casa hermandad' : 'templo') + '</a>' : esc(p[3]); }).join(' · ') + '</p>';
  }
  function pintarFicha(h) {
    plano.marcarSede(h.s); fichaT.textContent = h.n; fichaC.innerHTML = fichaHerm(h); fichaC.style.setProperty('--hc', h.col || D.color); fichaC.scrollTop = 0;
  }
  // El plano va a la sede (templo y casa hermandad, si las dos están), al centro de la parte que queda a la vista sobre la hoja, y a
  // una escala de barrio (unos 1,4 m por píxel, con los nombres de las calles); si las dos quedan lejos, las encuadra a las dos.
  function irA(h) {
    var p = [h.tp, h.cs].filter(Boolean); if (!p.length || !plano) return;
    var m = margenes(), W = mapaEl.clientWidth, H = mapaEl.clientHeight, xs = p.map(function (x) { return x[0]; }), ys = p.map(function (x) { return x[1]; });
    var Z = 1.4, sx = (m.izq + W - m.der) / 2, sy = (m.arriba + H - m.abajo) / 2;
    if ((Math.max.apply(null, xs) - Math.min.apply(null, xs)) / Z > W - m.izq - m.der - 80 || (Math.max.apply(null, ys) - Math.min.apply(null, ys)) / Z > H - m.arriba - m.abajo - 80) { plano.volar(plano.caja(xs, ys, m), calm ? 0 : 620); return; }
    var cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    plano.volar({ x: cx - sx * Z, y: cy - sy * Z, w: W * Z }, calm ? 0 : 620);
  }
  function abrirFicha(hs, s, origen) {
    volverA = origen || document.activeElement;
    if (hs.length === 1) pintarFicha(hs[0]);
    else {
      // varias en el mismo edificio: primero, cuáles
      plano.marcarSede(''); fichaT.textContent = hs.length + ' hermandades en ' + (s.tipo === 'cs' ? 'esta casa' : (s.h.tp ? s.h.tp[2] : 'este templo'));
      fichaC.innerHTML = '<ul class="oc-sede-lista">' + hs.map(function (h, i) { return '<li><button type="button" data-i="' + i + '" style="--hc:' + esc(h.col || D.color) + '"><i aria-hidden="true"></i><span>' + esc(h.n) + '</span><small>' + esc(h.d) + '</small></button></li>'; }).join('') + '</ul>';
      $$('[data-i]', fichaC).forEach(function (b) { b.addEventListener('click', function () { pintarFicha(hs[+b.getAttribute('data-i')]); requestAnimationFrame(function () { visible(); fichaT.focus({ preventScroll: true }); }); }); });
    }
    cerrarCajas(); ponerEstado('sede');
    requestAnimationFrame(function () { visible(); if (hs.length === 1) irA(hs[0]); });
    // el foco va a su nombre cuando la abre alguien (un toque, el teclado); con ?h= al cargar, no: nadie ha tocado nada
    if (origen !== null) setTimeout(function () { fichaT.focus({ preventScroll: true }); }, calm ? 0 : 60);
  }
  function cerrarFicha() {
    if (estado !== 'sede') return;
    if (plano) plano.marcarSede('');
    ponerEstado('plegada');
    var a = volverA; volverA = null;
    // el foco vuelve a lo que la abrió si sigue a la vista (una fila de la lista plegada no lo está: entonces, a la cabecera)
    if (a && document.contains(a) && !a.closest('[inert]')) a.focus({ preventScroll: true }); else abrirB.focus({ preventScroll: true });
  }
  $('[data-sd-cerrar]').addEventListener('click', cerrarFicha);
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { sec.style.setProperty('--sd-plegada', plegada() + 'px'); if (!sec.classList.contains('is-arrastrando')) visible(); }); ro.observe(tirador); ro.observe(ficha); }

  // una fila de la lista: la hoja baja, el plano va a la sede y se abre su hoja
  $('[data-sd-lista]').addEventListener('click', function (e) {
    var b = e.target.closest('button.oc-sd-fila'); if (!b) return;
    var h = porSlug[b.getAttribute('data-s')]; if (!h) { pendiente = b; return; }
    abrirFicha([h], null, b);
  });

  // ---------- columna del pulgar ----------
  function aviso(t) { avisoEl.textContent = t; avisoEl.classList.add('is-on'); clearTimeout(aviso.t); aviso.t = setTimeout(function () { avisoEl.classList.remove('is-on'); }, 3200); }
  $$('[data-sd-zoom]').forEach(function (b) { b.addEventListener('click', function () { if (plano) plano.zoom(+b.getAttribute('data-sd-zoom'), calm ? 0 : 320); }); });
  $('[data-sd-yo]').addEventListener('click', function () {
    var b = this;
    if (!navigator.geolocation || !D) { aviso('Este navegador no puede decir dónde estás.'); return; }
    b.setAttribute('aria-busy', 'true');
    navigator.geolocation.getCurrentPosition(function (pos) {
      b.removeAttribute('aria-busy');
      var x = (pos.coords.longitude - D.origen[1]) * D.kx, y = (D.origen[0] - pos.coords.latitude) * D.ky, L = D.lim || [-2e4, -2e4, 2e4, 2e4];
      if (x < L[0] - 1500 || x > L[2] + 1500 || y < L[1] - 1500 || y > L[3] + 1500) { aviso('Estás fuera del plano de ' + D.nombre + '.'); return; }
      plano.yo(x, y); plano.volar(plano.caja([x - 350, x + 350], [y - 350, y + 350], margenes()), calm ? 0 : 620); aviso('Estás aquí.');
    }, function () { b.removeAttribute('aria-busy'); aviso('No se ha podido saber dónde estás: mira si el navegador tiene permiso para tu ubicación.'); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });
  // «Cómo leer el plano» y el selector de capital: cajas pequeñas que se cierran al tocar fuera o con Escape
  function cerrarCajas(salvo) {
    if (salvo !== leyC && !leyC.hidden) { leyC.hidden = true; leyB.setAttribute('aria-expanded', 'false'); }
    if (salvo !== capL && capL.classList.contains('is-on')) { capL.classList.remove('is-on'); capB.setAttribute('aria-expanded', 'false'); }
  }
  leyB.addEventListener('click', function () { var abrir = leyC.hidden; cerrarCajas(leyC); leyC.hidden = !abrir; leyB.setAttribute('aria-expanded', abrir ? 'true' : 'false'); });
  capB.addEventListener('click', function () { var abrir = !capL.classList.contains('is-on'); cerrarCajas(capL); capL.classList.toggle('is-on', abrir); capB.setAttribute('aria-expanded', abrir ? 'true' : 'false'); if (abrir) { var a = $('a[aria-current]', capL) || $('a', capL); if (a) a.focus({ preventScroll: true }); } });
  // elegir aquí es elegir en toda la web (el mismo estado que el chip de la cabecera, las banderas y los filtros)
  capL.addEventListener('click', function (e) { var a = e.target.closest('a[data-slug]'); if (a) try { localStorage.setItem('oc-city', a.getAttribute('data-slug')); } catch (er) { } });
  document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.oc-sd-ley, [data-sd-ley], .oc-sd-capitales, [data-sd-capital]')) cerrarCajas(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!leyC.hidden) { cerrarCajas(); leyB.focus(); }
    else if (capL.classList.contains('is-on')) { cerrarCajas(); capB.focus(); }
    else if (estado === 'sede') cerrarFicha();
    else if (estado === 'desplegada' && !ancho.matches) { ponerEstado('plegada'); abrirB.focus({ preventScroll: true }); }
  });

  // ---------- el plano ----------
  function pedir(url, ms) {
    var ac = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ac) ac.abort(); }, ms);
    return fetch(url, ac ? { signal: ac.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { clearTimeout(t); return j; }, function (e) { clearTimeout(t); throw e; });
  }
  function cargar(reintento) {
    var viejo = $('.oc-calle-reintentar', mapaEl); if (viejo) viejo.remove();
    mapaEl.setAttribute('aria-busy', 'true');
    pedir(sec.getAttribute('data-sedes'), 30000).then(function (j) {
      mapaEl.removeAttribute('aria-busy');
      if (!window.OCPlano) throw new Error('plano');
      D = j; empezar();
    }).catch(function () {
      mapaEl.removeAttribute('aria-busy');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'oc-calle-reintentar';
      b.textContent = navigator.onLine === false ? 'Sin conexión. Toca para volver a intentarlo.' : 'No se ha podido cargar el plano. Toca para volver a intentarlo.';
      b.addEventListener('click', function () { cargar(true); }); mapaEl.appendChild(b); if (reintento) b.focus({ preventScroll: true });
    });
  }
  function alTocar(hs, s) { abrirFicha(hs, s, s && s.g); }
  function empezar() {
    if (plano) return;
    (D.sedes || []).forEach(function (h) { porSlug[h.s] = h; });
    plano = OCPlano.Plano(mapaEl, D, { color: D.color, margenes: margenes, pantalla: true });
    plano.svg.setAttribute('aria-label', 'Plano de ' + D.nombre + ' con las sedes de sus hermandades');
    plano.ponerSedes(D.sedes || [], alTocar); plano.verSedes(true);
    plano.encuadrarSedes(0, margenes());
    // ?h=<hermandad> abre su sede (y una fila tocada antes de que llegaran los datos, también)
    var hq = q.get('h');
    if (pendiente && porSlug[pendiente.getAttribute('data-s')]) abrirFicha([porSlug[pendiente.getAttribute('data-s')]], null, pendiente);
    else if (hq && porSlug[hq]) abrirFicha([porSlug[hq]], null, null);
    pendiente = null;
  }

  // ---------- arranque ----------
  medir(); ponerEstado('plegada');
  var tMed = 0;
  addEventListener('resize', function () { cancelAnimationFrame(tMed); tMed = requestAnimationFrame(medir); });
  var alCambiar = function () { cerrarCajas(); ponerEstado(estado); medir(); if (plano) plano.encuadrarSedes(0, margenes()); };
  if (ancho.addEventListener) { ancho.addEventListener('change', alCambiar); medio.addEventListener('change', alCambiar); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  // la fecha cambia a medianoche: la cuenta atrás se corrige al volver a la pestaña
  document.addEventListener('visibilitychange', function () { if (!document.hidden) cuenta(); });
  cargar(false);
})();
