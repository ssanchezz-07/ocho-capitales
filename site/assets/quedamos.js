/* Ocho Capitales · «Quedamos aquí»: abre el enlace que comparte la app con un punto de encuentro (la página la escribe build.mjs, pageQuedamos).
   /quedamos/#c=<capital>&p=<lat>,<lon>&t=AAAA-MM-DDTHH:MM&h=<hermandad>&n=<nombre del sitio>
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
    var el = $('[data-qd-t]'), f = $('[data-qd-falta]'); el.hidden = f.hidden = !cita || cita.t == null; if (el.hidden) return;
    var d = new Date(cita.t * 6e4), u = Math.floor(Date.now() / 6e4), a = reloj(u), dias = Math.floor(cita.t / 1440) - Math.floor(a / 1440), m = instante(cita.t) - u, h = Math.floor(m / 60), r = m % 60;
    el.textContent = DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + (d.getUTCFullYear() !== new Date(a * 6e4).getUTCFullYear() ? ' de ' + d.getUTCFullYear() : '') + ', a las ' + ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2);
    f.textContent = m < 0 ? 'Esta hora ya ha pasado' : m === 0 ? 'Es ahora' : m < 720 || dias === 0 ? 'Dentro de ' + (h ? h + ' h' + (r ? ' ' + r + ' min' : '') : r + ' min') : dias === 1 ? 'Es mañana' : 'Faltan ' + dias + ' días';
    f.classList.toggle('is-pasada', m < 0);
  }
  function nada(enlace, fuera, foco) {
    cita = null; $('[data-qd-cita]').hidden = true; $('[data-qd-espera]').hidden = true; $('[data-qd-nada]').hidden = false; $('[data-qd-mal]').hidden = !enlace || !!fuera; $('[data-qd-fuera]').hidden = !fuera; $('[data-qd-sin]').hidden = !!enlace; document.title = titulo;
    if (foco === true && enlace) { var p = $(fuera ? '[data-qd-fuera]' : '[data-qd-mal]'); p.tabIndex = -1; p.focus({ preventScroll: true }); }
  }
  function pedir(c) {
    if (!planos[c]) { planos[c] = fetch(sec.getAttribute('data-quedamos') + c + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); planos[c].catch(function () { planos[c] = null; }); }
    return planos[c];
  }
  // «foco»: al reintentar o al cambiar de enlace, el foco va al sitio nuevo y el lector de pantalla lo dice
  function abrir(foco) {
    var q = leer(), mio = ++turno; if (!q) return nada(location.hash.length > 1, false, foco);
    $('[data-qd-nada]').hidden = true; $('[data-qd-fallo]').hidden = true; $('[data-qd-espera]').hidden = false;
    pedir(q.c).then(function (D) {
      if (mio !== turno) return;
      var x = (q.lo - D.origen[1]) * D.kx, y = (D.origen[0] - q.la) * D.ky, L = D.lim || D.limCentro;
      if (x < L[0] || y < L[1] || x > L[2] || y > L[3]) return nada(true, true, foco); // fuera del plano de su capital
      cita = q; pintar(D, x, y); if (foco === true) $('[data-qd-n]').focus({ preventScroll: true });
    }).catch(function (e) {
      if (mio !== turno) return; if (window.console) console.error('Quedamos aquí: ' + (e && e.message || e));
      $('[data-qd-espera]').hidden = true; $('[data-qd-cita]').hidden = true; $('[data-qd-fallo]').hidden = false; if (foco === true) $('[data-qd-otra]').focus();
    });
  }
  function pintar(D, x, y) {
    var h = cita.h && (D.sedes || []).concat(D.hermandades || []).filter(function (z) { return z.s === cita.h; })[0], sitio = cita.n || 'El punto marcado en el plano', ll = cita.la.toFixed(6) + ',' + cita.lo.toFixed(6);
    $('[data-qd-espera]').hidden = true; $('[data-qd-cita]').hidden = false;
    $('[data-qd-n]').textContent = sitio; $('[data-qd-c]').textContent = D.nombre; cuando();
    document.title = 'Quedamos aquí: ' + (cita.n || D.nombre);
    var fila = $('[data-qd-h]'); fila.hidden = !h;
    if (h) { fila.href = BASE + 'hermandad/' + h.s + '/'; $('[data-qd-hn]').textContent = h.n; var im = $('[data-qd-hi]'); im.hidden = !h.img; if (h.img) { im.src = h.img; im.style.objectPosition = h.f || ''; } }
    $('[data-qd-google]').href = 'https://www.google.com/maps/dir/?api=1&destination=' + ll + '&travelmode=walking';
    $('[data-qd-apple]').href = 'https://maps.apple.com/?daddr=' + ll + '&dirflg=w';
    var p = $('[data-qd-plano]'); p.href = BASE + 'en-la-calle/' + cita.c + '/'; p.firstChild.textContent = 'Plano de ' + D.nombre;
    var caja = $('[data-qd-mapa]'); if (plano) caja.textContent = '';
    plano = window.OCPlano.Plano(caja, D, { color: D.color });
    plano.svg.setAttribute('aria-label', 'Plano de ' + D.nombre + ' con el punto de encuentro: ' + sitio);
    plano.yo(x, y, true); plano.volar(plano.caja([x - 260, x + 260], [y - 260, y + 260], { arriba: 48, abajo: 24, izq: 16, der: 16 }), 0);
  }
  Array.prototype.forEach.call(sec.querySelectorAll('[data-qd-zoom]'), function (b) { b.addEventListener('click', function () { if (plano) plano.zoom(+b.getAttribute('data-qd-zoom'), 260); }); });
  $('[data-qd-otra]').addEventListener('click', function () { abrir(true); });
  addEventListener('hashchange', function () { abrir(true); });
  setInterval(function () { if (cita && !document.hidden) cuando(); }, 2e4);
  document.addEventListener('visibilitychange', function () { if (cita && !document.hidden) cuando(); });
  // el plano usa la luz de site.js, que se ejecuta después: se espera a que estén todos
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { abrir(); }); else abrir();
})();
