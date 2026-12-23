/* Ocho Capitales · «Quedamos aquí»: abre el enlace que comparte la app con un punto de encuentro (la página la escribe build.mjs, pageQuedamos).
   /quedamos/#c=<capital>&p=<lat>,<lon>&t=AAAA-MM-DDTHH:MM&h=<hermandad>&n=<quién espera>
   Los datos van detrás de «#»: el navegador no los manda al servidor. «t» es hora de Madrid; «t», «h» y «n» pueden faltar. Lo que llega
   en el enlace lo puede haber escrito cualquiera: se valida entero y solo se enseña como texto. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-quedamos]'); if (!sec) return;
  var $ = function (s) { return sec.querySelector(s); };
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var BASE = window.OC_BASE || '/', planos = {}, turno = 0, plano = null, cita = null, titulo = document.title;

  function leer() {
    var q = new URLSearchParams(location.hash.slice(1)), c = q.get('c') || '', p = /^(-?\d{1,2}(?:\.\d{1,20})?),(-?\d{1,3}(?:\.\d{1,20})?)$/.exec(q.get('p') || '');
    if (!Object.prototype.hasOwnProperty.call(window.OC_COLORS || {}, c) || !p) return null;
    var t = /^(20\d\d)-(\d\d)-(\d\d)T([01]\d|2[0-3]):([0-5]\d)$/.exec(q.get('t') || ''), min = null;
    if (t) { var d = new Date(Date.UTC(+t[1], +t[2] - 1, +t[3], +t[4], +t[5])); if (d.getUTCMonth() === +t[2] - 1 && d.getUTCDate() === +t[3]) min = d.getTime() / 6e4; }
    // sin caracteres de control ni de los que cambian el sentido del texto; 40 como mucho; U+200D solo se queda si une dos emojis
    var n = Array.from((q.get('n') || '').replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 40).join('').replace(/\u200d(?!\p{Extended_Pictographic})/gu, '').trim();
    return { c: c, la: +p[1], lo: +p[2], t: min, h: /^[a-z0-9-]{2,80}$/.test(q.get('h') || '') ? q.get('h') : '', n: n };
  }
  // la hora de reloj de Madrid en un instante (en minutos), en la misma cuenta que «t»
  function reloj(u) {
    var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(u * 6e4)).forEach(function (x) { p[x.type] = +x.value; });
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 6e4;
  }
  // el instante real de una hora de reloj de Madrid: lo que falta se cuenta con él, que la noche del cambio de hora no dura 24 horas
  function instante(t) { var u = t - 60; u = t - (reloj(u) - u); return t - (reloj(u) - u); }
  function cuando() {
    var el = $('[data-qd-t]'), f = $('[data-qd-falta]'); $('[data-qd-dia]').hidden = !cita || cita.t == null; if ($('[data-qd-dia]').hidden) return;
    var d = new Date(cita.t * 6e4), u = Math.floor(Date.now() / 6e4), a = reloj(u), dias = Math.floor(cita.t / 1440) - Math.floor(a / 1440), m = instante(cita.t) - u, h = Math.floor(m / 60), r = m % 60;
    el.textContent = DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + (d.getUTCFullYear() !== new Date(a * 6e4).getUTCFullYear() ? ' de ' + d.getUTCFullYear() : '');
    f.textContent = m < 0 ? 'Esta hora ya ha pasado' : m === 0 ? 'Es ahora' : m < 720 || dias === 0 ? 'Dentro de ' + (h ? h + ' h' + (r ? ' ' + r + ' min' : '') : r + ' min') : dias === 1 ? 'Es mañana' : 'Faltan ' + dias + ' días';
    f.classList.toggle('is-pasada', m < 0);
  }
  function nada(enlace, fuera, foco) {
    cita = null; cierra(); $('[data-qd-cita]').hidden = true; $('[data-qd-espera]').hidden = true; $('[data-qd-nada]').hidden = false; $('[data-qd-mal]').hidden = !enlace || !!fuera; $('[data-qd-fuera]').hidden = !fuera; $('[data-qd-sin]').hidden = !!enlace; document.title = titulo;
    if (foco === true && enlace) { var p = $(fuera ? '[data-qd-fuera]' : '[data-qd-mal]'); p.tabIndex = -1; p.focus({ preventScroll: true }); }
  }
  function pedir(c) {
    if (!planos[c]) { planos[c] = fetch(sec.getAttribute('data-quedamos') + c + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); planos[c].catch(function () { planos[c] = null; }); }
    return planos[c];
  }
  // site.js (OCRutas) va detrás de este fichero: con la red lenta los datos llegan antes que él
  var guiones = window.OCRutas ? Promise.resolve() : new Promise(function (ok) { document.addEventListener('DOMContentLoaded', ok); if (document.readyState === 'complete') ok(); });
  function calles(c) { return fetch(sec.getAttribute('data-ciudades') + c + '-calles.json' + sec.getAttribute('data-v')).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  // «foco»: al reintentar o al cambiar de enlace, el foco va al sitio nuevo y el lector de pantalla lo dice
  function abrir(foco) {
    var q = leer(), mio = ++turno; if (!q) return nada(location.hash.length > 1, false, foco);
    $('[data-qd-nada]').hidden = true; $('[data-qd-fallo]').hidden = true; $('[data-qd-espera]').hidden = false;
    // el nombre de la calle no puede retrasar ni estropear lo demás
    var K = calles(q.c);
    pedir(q.c).then(function (D) { return guiones.then(function () { return D; }); }).then(function (D) { return Promise.race([K, new Promise(function (ok) { setTimeout(ok, 500, null); })]).then(function (k) { return [D, k]; }); }).then(function (r) {
      if (mio !== turno) return; var D = r[0];
      var x = (q.lo - D.origen[1]) * D.kx, y = (D.origen[0] - q.la) * D.ky, L = D.lim || D.limCentro;
      if (x < L[0] || y < L[1] || x > L[2] || y > L[3]) return nada(true, true, foco); // fuera del plano de su capital
      cita = q; pintar(D, r[1], x, y); if (!r[1]) K.then(function (k) { if (k && mio === turno && cita) ponSitio(calleDe(k, x, y)); }); if (foco === true) $('[data-qd-n]').focus({ preventScroll: true });
    }).catch(function (e) {
      if (mio !== turno) return; if (window.console) console.error('Quedamos aquí: ' + (e && e.message || e));
      cierra(); $('[data-qd-espera]').hidden = true; $('[data-qd-cita]').hidden = true; $('[data-qd-fallo]').hidden = false; if (foco === true) $('[data-qd-otra]').focus();
    });
  }
  // ---- cuándo pasa por aquí, con las horas del itinerario
  // cada vez que una línea [x, y, minuto…] pasa a menos de «r» metros: el minuto en su punto más cercano y cuántos metros lleva andados.
  // Las de un tramo estimado o sin calle conocida llevan «x»: cuentan para saber a cuál se va, pero su hora no se da
  function pasadas(l, x, y, r) {
    var todas = [], m = null, max = 0, s = 0, rato = 0;
    function otra(d, t, s, o, x) { m = { d: d, t: t, s: s, o: o, x: x, e: rato }; todas.push(m); max = 0; }
    for (var i = 1; l && window.OCRutas && i < l.length; i++) {
      var a = l[i - 1], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (L * L || 1))), d = Math.hypot(a[0] + k * dx - x, a[1] + k * dy - y), t = a[2] + k * (b[2] - a[2]), o = k > 0.98 && b[4] || k < 0.02 && a[4], z = window.OCRutas.sinCalle(a, b);
      if (d < r) {
        if (!m || (max > r * 1.3 && s + k * L - m.s > 100)) { rato++; otra(d, t, s + k * L, o, z); } // se había ido y vuelve
        else if (t - m.t > 8 && d < m.d + 12) otra(d, t, s + k * L, o, z); // sigue o vuelve aquí un buen rato después, sin haberse alejado
        else if (m.x === z ? d < m.d - 0.5 : !z && t - m.t <= 8) { m.d = d; m.t = t; m.s = s + k * L; m.o = o; m.x = z; max = 0; } // en una misma pasada, antes el tramo de hora conocida
        if (L < 5 && b[2] - m.t > 8 && d < m.d + 12) otra(d, b[2], s + L, b[4], z); // parada: hasta que echa a andar
      }
      max = Math.max(max, Math.hypot(b[0] - x, b[1] - y)); s += L;
    }
    todas.forEach(function (q) { q.k = q.s / (s || 1); });
    return todas;
  }
  var menor = function (l, f) { return l.reduce(function (a, b) { return a && f(a) <= f(b) ? a : b; }, null); };
  // la pasada a la que se va: la más cercana a la cita, y antes la que está por venir que la que ya ha pasado. Si en ese mismo rato
  // hay una hora oficial, manda esa
  function laDeLaCita(l, m) {
    var P = menor(l, function (q) { return q.t >= m - 1 ? Math.max(0, q.t - m) : (m - q.t) * 6; });
    return P && !P.o && l.filter(function (q) { return q.o && q.e === P.e && q.t >= m - 1; })[0] || P;
  }
  var JORNADA = { 'Viernes de Dolores': -9, 'Sábado de Pasión': -8, 'Domingo de Ramos': -7, 'Lunes Santo': -6, 'Martes Santo': -5, 'Miércoles Santo': -4, 'Jueves Santo': -3, 'Jueves Santo y Madrugada': -3, 'Madrugá': -2, 'Viernes Santo': -2, 'Sábado Santo': -1, 'Domingo de Resurrección': 0 };
  function pascua(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1) / 6e4; }
  // la hora de la cita en minutos de la jornada de esa cofradía (pasa de 1.440 de madrugada); null si ese día no sale
  function enJornada(h) {
    if (cita.t == null || !Object.prototype.hasOwnProperty.call(JORNADA, h.d)) return null;
    var l = h.t.paso || h.t.cruz, z = h.t.cruz || l, 
      dia = JORNADA[h.d] + (h.d === 'Jueves Santo' && z && z[0][2] < 60 ? 1 : 0), // la que sale el Jueves Santo a las doce de la noche ya es Viernes
      m = cita.t - (pascua(new Date(cita.t * 6e4).getUTCFullYear()) + dia * 1440);
    return l && m >= z[0][2] - 180 && m <= l[l.length - 1][2] + 60 ? m : null;
  }
  var hhmm = function (m) { m = (Math.round(m) % 1440 + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  // «Plaza del Salvador» → «En la plaza del Salvador»; «Cuna» → «En Cuna»
  function enCalle(n) { return n ? 'En ' + n.replace(/^(Plaza|Avenida|Cuesta|Calle|Plazuela|Alameda|Glorieta|Ronda|Puerta|Carrera|Travesía|Pasaje|Paseo|Puente)(?= )/, function (q) { return (/^Pas|^Puente/.test(q) ? 'el ' : 'la ') + (q === 'Puerta' ? q : q.toLowerCase()); }) : ''; }
  // la calle con más muestras cerca del punto, y las más cercanas pesan más: en un cruce gana la que de verdad pasa por él
  function calleDe(K, x, y) {
    var X = 0, Y = 0, N = 0, peso = {}, b = -1; if (!K) return '';
    for (var i = 0; i < K.c.length; i += 3) { X += K.c[i]; Y += K.c[i + 1]; N += K.c[i + 2]; var q = Math.hypot(X - x, Y - y); if (q < 32) peso[N] = (peso[N] || 0) + 1 / (q + 6); }
    for (i in peso) if (b < 0 || peso[i] > peso[b]) b = i;
    return b < 0 ? '' : K.n[b];
  }

  var MANZANA = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent), horas = [], sitio = '', herm = null, cual = -1;
  function ponSitio(calle) { sitio = enCalle(calle) || 'En el punto del plano'; $('[data-qd-n]').textContent = sitio; document.title = 'Quedamos ' + sitio.charAt(0).toLowerCase() + sitio.slice(1); }
  function pintar(D, K, x, y) {
    var h = herm = cita.h && (D.hermandades || []).concat(D.sedes || []).filter(function (z) { return z.s === cita.h; })[0] || null, ll = cita.la.toFixed(6) + ',' + cita.lo.toFixed(6);
    cierra(); ponSitio(calleDe(K, x, y));
    $('[data-qd-espera]').hidden = true; $('[data-qd-cita]').hidden = $('[data-qd-c]').hidden = false; sec.classList.add('con-cita');
    $('[data-qd-c]').textContent = D.nombre; $('[data-qd-hora]').textContent = cita.t == null ? '' : hhmm(cita.t); cuando();
    // a quién se va a ver y a qué hora pasa
    var m = h && h.t ? enJornada(h) : null, P = m == null ? null : laDeLaCita(pasadas(h.t.paso || h.t.cruz, x, y, 45), m), Z = P && h.t.paso && h.t.cruz ? menor(pasadas(h.t.cruz, x, y, 45), function (q) { return Math.abs(q.k - P.k); }) : null, // la cruz, en esa misma pasada: la que está a la misma altura del recorrido
      paso = h && h.pa ? 'palio' : 'paso';
    if (P && P.x) P = null; // toca una pasada de hora estimada: mejor callar que dar la de otra
    if (Z && (!P || Z.x || Z.t > P.t - 2 || Math.abs(Z.k - P.k) > 0.12)) Z = null;
    var ver = $('[data-qd-ver]'), f = $('[data-qd-foto]'), im = $('[data-qd-hi]'), s = $('[data-qd-grupo]'); ver.hidden = f.hidden = !h && !cita.n; f.hidden = !h || !h.img;
    ver.textContent = '';
    if (h) { var a = document.createElement('a'); a.href = BASE + 'hermandad/' + h.s + '/'; a.textContent = h.n; ver.append((cita.n ? cita.n + ' te espera para ver ' : 'Para ver '), a, '.'); f.href = a.href; } else if (cita.n) ver.textContent = cita.n + ' te espera.';
    var pa = $('[data-qd-pasa]'); pa.hidden = !P;
    var tarde = P && P.t < m - 1; // la cita es después de que pase: se avisa
    if (P) pa.textContent = (tarde ? 'A esa hora ya habrá pasado. ' : '') + (Z ? 'La cruz de guía pasa hacia las ' + hhmm(Z.t) + ' y su ' + paso + ', hacia las ' + hhmm(P.t) : 'Pasa hacia las ' + hhmm(P.t)) + (D.anio && +D.anio !== new Date(cita.t * 6e4).getUTCFullYear() ? ', con el itinerario de ' + D.anio : '') + '.';
    var si = s.querySelector('img'); si.hidden = !h || !h.img; s.lastChild.textContent = h ? h.n : '';
    if (h && h.img) {
      // en las fotos dobles (Cristo a la izquierda, Virgen a la derecha) el centro es la raya: se enseña a quien se espera
      si.src = h.img; si.style.objectPosition = im.style.objectPosition = h.f || (/\/d-[^/]*$/.test(h.img) ? (h.pa ? '96% 25%' : '4% 25%') : '50% 25%');
      im.onerror = function () { im.onerror = null; im.src = h.img; }; im.src = h.img.replace('-160.webp', '-480.webp');
    }
    $('[data-qd-ir]').href = MANZANA ? 'https://maps.apple.com/?daddr=' + ll + '&dirflg=w' : 'https://www.google.com/maps/dir/?api=1&destination=' + ll + '&travelmode=walking';
    var o = $('[data-qd-otro]'); o.href = MANZANA ? 'https://www.google.com/maps/dir/?api=1&destination=' + ll + '&travelmode=walking' : 'https://maps.apple.com/?daddr=' + ll + '&dirflg=w'; o.textContent = MANZANA ? 'Abrir en Google Maps' : 'Abrir en Mapas de Apple';
    $('[data-qd-guarda]').hidden = cita.t == null || instante(cita.t) * 6e4 < Date.now();
    var p = $('[data-qd-plano]'); p.href = BASE + 'en-la-calle/' + cita.c + '/'; p.textContent = 'Plano de ' + D.nombre;
    // las horas que se pueden ver en la ciudad: la de la cita, la de la cruz y la del paso
    horas = P ? [[m, 'La cita'], Z && [Z.t, 'Cruz de guía'], [P.t, h.pa ? 'Su palio' : 'Su paso']].filter(Boolean).sort(function (a, b) { return a[0] - b[0]; }) : [];
    var hs = $('[data-qd-horas]'); hs.hidden = true; hs.textContent = '';
    horas.forEach(function (q, i) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = hhmm(q[0]); b.lastChild.textContent = q[1]; b.setAttribute('aria-pressed', q[1] === 'La cita'); if (q[1] === 'La cita') cual = i; b.addEventListener('click', function () { ponHora(i); }); hs.append(b); });
    ciudad(D, x, y, h, m == null ? (cita.t == null ? 1290 : cita.t % 1440) : m, P);
  }

  // ---- la ciudad: en 3D y con la luz de esa hora (assets/ciudad3d.js, en otro hilo); si no se puede, el plano de siempre
  var hilo = null, vista = null, reloj3d = 0, marcas = [], nombres = [], QUIETO = matchMedia('(prefers-reduced-motion: reduce)');
  // en ancho, la papeleta va encima de la ciudad, a la derecha: cuánto tapa
  function lado() { var p = $('.oc-qd-papel').offsetLeft; return p > 200 ? $('[data-qd-escena]').clientWidth - p + 12 : 0; }
  function plana(D, x, y) {
    if (plano) return; $('[data-qd-escena]').classList.add('es-plano');
    plano = window.OCPlano.Plano($('[data-qd-mapa]'), D, { color: D.color });
    plano.svg.setAttribute('aria-label', 'Plano de ' + D.nombre + ' con el punto de encuentro: ' + sitio);
    plano.yo(x, y, true); plano.volar(plano.caja([x - 260, x + 260], [y - 260, y + 260], { arriba: 90, abajo: 110, izq: 16, der: 16 + lado() }), 0);
  }
  function cierra() { sec.classList.remove('con-cita'); $('[data-qd-c]').hidden = true; clearInterval(reloj3d); if (hilo) { hilo.terminate(); hilo = null; } var v = $('[data-qd-escena] > canvas'); if (v) v.remove(); vista = null; $('[data-qd-rotulos]').textContent = ''; $('[data-qd-escena]').classList.remove('es-3d', 'es-plano', 'en-reposo', 'con-horas'); if (plano) { $('[data-qd-mapa]').textContent = ''; plano = null; } }
  function ciudad(D, x, y, h, t, P) {
    var caja = $('[data-qd-escena]'), v = document.createElement('canvas'), c = navigator.connection, forzada = window.OC_CIUDAD3D;
    if (!v.transferControlToOffscreen || !window.Worker || !window.DecompressionStream || c && c.saveData) return plana(D, x, y);
    var sin = function (por) { if (window.console) console.info('Ciudad en 3D: ' + por); cierra(); sec.classList.add('con-cita'); $('[data-qd-c]').hidden = false; $('[data-qd-horas]').hidden = true; plana(D, x, y); };
    try { hilo = new Worker(sec.getAttribute('data-hilo')); } catch (e) { return sin(e.message); }
    var este = hilo, r = caja.getBoundingClientRect(); v.setAttribute('role', 'img'); v.setAttribute('aria-label', D.nombre + ' en 3D, con el punto de encuentro en el centro' + (P ? ' y ' + h.n + ' en la calle' : '') + '.'); $('[data-qd-mapa]').before(v); v = v.transferControlToOffscreen();
    // nombres de las calles de alrededor, para situarse
    nombres = (D.etiquetas || []).filter(function (e) { return e[3].length < 26 && Math.hypot(e[0] - x, e[1] - y) < 420; }).sort(function (a, b) { return Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y); }).slice(0, 26);
    marcas = [[x, y]].concat(nombres.map(function (e) { return [e[0], e[1]]; }));
    var ro = $('[data-qd-rotulos]'); nombres = nombres.map(function (e) { var s = document.createElement('span'); s.textContent = e[3]; ro.append(s); return { el: s, n: e[3], w: 0 }; });
    este.onerror = function (e) { if (este === hilo) sin(e.message || 'no arranca'); };
    este.onmessage = function (ev) {
      var d = ev.data; if (este !== hilo) return;
      if (d.m === 'falla') sin(d.por);
      else if (d.m === 'cuadro') coloca(d);
      else if (d.m === 'lista') { clearInterval(reloj3d); caja.classList.add('es-3d'); $('[data-qd-horas]').hidden = !horas.length; caja.classList.toggle('con-horas', !!horas.length); setTimeout(function () { if (este === hilo && plano) { $('[data-qd-mapa]').textContent = ''; plano = null; caja.classList.remove('es-plano'); } }, 700); }
    };
    este.postMessage({ m: 'abre', motor: sec.getAttribute('data-motor'), datos: sec.getAttribute('data-ciudades') + cita.c + '.bin' + sec.getAttribute('data-v'), lienzo: v, W: r.width, H: r.height, dpr: window.devicePixelRatio || 1, quieto: QUIETO.matches, nivel: forzada || '',
      origen: D.origen, punto: [x, y], h: h && h.t && P ? { s: h.s, n: h.n, t: h.t, col: h.col || '#3a2d4a' } : null, s: P && P.s, t: t, sol: cita.t == null ? null : luzDe(cita.t), der: lado(), marcas: marcas, py: lado() ? 0.6 : 0.56 }, [v]);
    if (document.hidden) duerme();
    // si tarda, mientras tanto el plano; si tarda demasiado, se queda. Con la pestaña detrás no se pinta, así que ese tiempo no cuenta
    var van = 0; reloj3d = setInterval(function () { if (document.hidden) return; van += 0.5; if (van === 4.5) plana(D, x, y); else if (van >= 25) sin('tarda demasiado'); }, 500);
  }
  // el sol de esa fecha: su declinación y cuántos minutos separan el reloj de Madrid del horario de verano (el motor cuenta con él)
  function luzDe(t) { var d = new Date(t * 6e4), n = (t * 6e4 - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5; return { dec: -23.44 * Math.cos((n + 10) * 2 * Math.PI / 365.24), mas: 120 - (t - instante(t)) }; }
  function ponHora(i) {
    cual = i; Array.prototype.forEach.call($('[data-qd-horas]').children, function (b, j) { b.setAttribute('aria-pressed', j === i); });
    if (hilo) hilo.postMessage({ m: 'hora', t: horas[i][0], ms: 1600 });
  }
  // la cámara nueva: el signo sigue a su punto; los nombres de las calles, solo con la ciudad parada
  function coloca(d) {
    vista = d; var caja = $('[data-qd-escena]'), s = $('[data-qd-signo]'), p = d.p[0], W = caja.clientWidth, H = caja.clientHeight, ancho = lado(), D = W - ancho; s.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
    // la cofradía: su medallón con el nombre, donde va (o en lo que se ve de ella)
    var g = $('[data-qd-grupo]'), c = d.va; g.classList.toggle('is-ver', !!c); $('[data-qd-signo]').classList.toggle('es-junto', !!c && Math.hypot(c[0] - p[0], c[1] - p[1]) < 46); if (c) g.style.transform = 'translate(' + c[0].toFixed(1) + 'px,' + c[1].toFixed(1) + 'px)';
    caja.classList.toggle('en-reposo', !d.sigue); if (d.sigue) return;
    var ocupa = [[p[0], p[1] - 24, 34, 40]].concat(c ? [[c[0], c[1] - 58, 62, 68]] : []), puestos = {}, n = 0;
    nombres.forEach(function (q, i) {
      var z = d.p[i + 1], w = q.w || (q.w = q.el.offsetWidth / 2 + 5), bien = n < 5 && !puestos[q.n] && z[2] > d.cerca * 2 && z[0] > w + 6 && z[0] < D - w - 6 && z[1] > 110 && z[1] < H - (horas.length ? 168 : ancho ? 50 : 110) && !ocupa.some(function (o) { return Math.abs(o[0] - z[0]) < o[2] + w && Math.abs(o[1] - z[1]) < o[3] + 11; });
      q.el.hidden = !bien; if (!bien) return; n++; puestos[q.n] = 1; ocupa.push([z[0], z[1], w, 11]); q.el.style.transform = 'translate(-50%,-50%) translate(' + z[0].toFixed(1) + 'px,' + z[1].toFixed(1) + 'px)';
    });
  }
  // girar con el dedo (de lado; hacia arriba y abajo se mueve la página), acercar y alejar
  var giro = 0, zoom = 1.5, dedo = null;
  function mira(ya) { if (hilo) hilo.postMessage({ m: 'mira', v: { rum: giro, e: zoom }, ya: ya }); }
  var escena = $('[data-qd-escena]');
  escena.addEventListener('pointerdown', function (e) { if (!vista || !hilo || e.button || e.target.closest('button, a')) return; giro = vista.rum; dedo = { x: e.clientX, g: vista.rum, id: e.pointerId, va: false }; });
  escena.addEventListener('pointermove', function (e) { if (!dedo || e.pointerId !== dedo.id) return; var dx = e.clientX - dedo.x; if (!dedo.va && Math.abs(dx) < 6) return; if (!dedo.va) { dedo.va = true; dedo.x = e.clientX; dx = 0; escena.setPointerCapture(e.pointerId); } giro = dedo.g + dx * 0.32; mira(); });
  ['pointerup', 'pointercancel'].forEach(function (n) { escena.addEventListener(n, function () { dedo = null; }); });
  Array.prototype.forEach.call(sec.querySelectorAll('[data-qd-zoom]'), function (b) { b.addEventListener('click', function () { var k = +b.getAttribute('data-qd-zoom'); if (hilo && vista) { giro = dedo ? giro : vista.rum; zoom = Math.max(0.5, Math.min(3, zoom / k)); mira(); } else if (plano) plano.zoom(k, 260); }); });
  $('[data-qd-gira]').addEventListener('click', function () { if (!vista) return; giro = (vista.sigue ? giro : vista.rum) + 45; mira(); });
  if (window.ResizeObserver) new ResizeObserver(function () { var r = escena.getBoundingClientRect(); if (hilo && r.width) hilo.postMessage({ m: 'mide', W: r.width, H: r.height, der: lado() }); }).observe(escena);
  // fuera de la vista o con la pestaña detrás no se pinta
  function duerme() { if (hilo) hilo.postMessage({ m: document.hidden ? 'para' : 'sigue' }); }

  // ---- al calendario: un .ics hecho aquí, con aviso media hora antes
  $('[data-qd-guarda]').addEventListener('click', function () {
    var u = new Date(instante(cita.t) * 6e4), z = function (d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); }, x = function (s) { return s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'); };
    var l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ocho Capitales//Quedamos aqui//ES', 'BEGIN:VEVENT', 'UID:' + cita.t + '-' + cita.c + '-' + (cita.h || 'cita') + '@ochocapitales.com', 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(u), 'DTEND:' + z(new Date(+u + 36e5)), 'SUMMARY:' + x('Quedamos ' + (herm ? 'para ver ' + herm.n : sitio.charAt(0).toLowerCase() + sitio.slice(1))), 'LOCATION:' + x(sitio.replace(/^En (la |el )?(.)/, function (q, a, b) { return b.toUpperCase(); }) + ', ' + $('[data-qd-c]').textContent), 'GEO:' + cita.la.toFixed(6) + ';' + cita.lo.toFixed(6), 'DESCRIPTION:' + x(($('[data-qd-pasa]').hidden ? '' : $('[data-qd-pasa]').textContent + '\n') + location.href), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Quedamos', 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    // las líneas de un .ics no pasan de 75 bytes: se parten con un espacio delante
    var t = l.map(function (s) { var r = '', n = 0; Array.from(s).forEach(function (c) { var b = new TextEncoder().encode(c).length; if (n + b > 73) { r += '\r\n '; n = 1; } r += c; n += b; }); return r; }).join('\r\n') + '\r\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar;charset=utf-8' })); a.download = 'quedamos.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 6e4);
  });
  $('[data-qd-otra]').addEventListener('click', function () { abrir(true); });
  addEventListener('hashchange', function () { abrir(true); });
  setInterval(function () { if (cita && !document.hidden) cuando(); }, 2e4);
  document.addEventListener('visibilitychange', function () { if (cita && !document.hidden) cuando(); duerme(); });
  // el plano usa la luz de site.js, que se ejecuta después: se espera a que estén todos
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { abrir(); }); else abrir();
})();
