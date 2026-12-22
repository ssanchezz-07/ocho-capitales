// Ocho Capitales · «Enciende la vela» (portada fuera de temporada) y la escena de «Próxima Semana Santa». Ver site/vela.mjs.
//
// Portada: vela apagada y a oscuras → al tocarla prende la llama y la cera se ilumina por dentro → la cámara se aleja: la vela es una de la
// candelería de un palio, que va de noche por una calle de la capital elegida (una sola foto) → la cámara sube por encima de los tejados y por detrás
// asoma la ciudad (assets/vela-vuelo.js), que se aleja hasta Andalucía entera desde la órbita → entran los textos. No hay cambio de imagen:
// lo único que se sustituye es el cielo de la foto, recortado por el borde de los tejados, por otro del mismo color. Los lienzos solo
// existen mientras hay movimiento; al acabar queda la vista final, en el mismo sitio exacto.
// Sin capital elegida, alrededor de la vela van pasando los palios de las ocho, y la cámara sube desde el último, que cambia en cada visita.
// Dura lo mismo. Si se elige otra capital, la vela se apaga y espera, ya con la nueva.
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
  // CIRIO: con qué se pintan las otras velas. De cerca, la foto no da para verlas nítidas, así que se pintan encima, en su sitio exacto, hasta
  // que la foto basta
  var CIRIO = { w: 286, h: 1780, x: 143.4, y: 49.8, ancho: 240 };
  // CAPS: la foto de cada capital, en sus píxeles. w, h: tamaño. vela: la que se enciende (centro, borde de arriba, ancho). centro: qué columna
  // queda en medio en el móvil. medio: qué fila, en el ordenador. arriba, corte: qué filas trae la copia con el cielo recortado. giro: lo que
  // está inclinada la cámara, en radianes. otras: las demás velas, de atrás adelante; con un 0 detrás, las que están apagadas
  var CAPS = {
    almeria: { sitio: 'Almería', w: 1920, h: 1946, vela: [1012, 1456, 21], centro: 850, medio: 1346, arriba: -360, corte: 1261, otras: [[720, 1430, 21], [747, 1463, 20], [784, 1424, 20], [843, 1430, 20], [826, 1473, 20], [903, 1439, 21], [888, 1473, 20], [949, 1478, 20], [982, 1521, 21], [1037, 1496, 20], [1067, 1453, 22], [1104, 1483, 20], [1128, 1448, 24], [1157, 1489, 21], [1187, 1462, 25], [1211, 1490, 18], [1231, 1486, 20], [1253, 1544, 20], [915, 1563, 20], [937, 1558, 20], [1023, 1565, 20], [1090, 1573, 20], [1172, 1573, 20], [880, 1598, 20], [955, 1608, 22], [835, 1593, 22], [995, 1600, 20], [1037, 1641, 20], [1215, 1608, 22], [1247, 1591, 20], [1182, 1648, 20], [1142, 1618, 20], [1280, 1608, 20], [1298, 1576, 19], [1313, 1613, 20], [1320, 1653, 18], [1352, 1623, 18]] },
    cadiz: { sitio: 'Cádiz', w: 1920, h: 2860, vela: [1020, 1685, 26], centro: 1080, medio: 1800, arriba: -360, corte: 2206, otras: [[1370, 1455, 20], [1525, 1500, 21], [907, 1521, 19], [1475, 1524, 22], [1379, 1533, 22], [1248, 1541, 19], [1298, 1544, 21], [1415, 1550, 21], [1504, 1552, 22], [1212, 1557, 21], [1561, 1562, 21], [1337, 1563, 23], [1257, 1572, 22], [990, 1581, 25], [1464, 1585, 20], [1375, 1587, 24], [835, 1591, 19], [1286, 1591, 24], [1513, 1595, 26], [737, 1598, 19], [908, 1598, 20], [756, 1608, 17], [1177, 1609, 23], [1206, 1611, 21], [917, 1621, 21], [993, 1627, 24], [1430, 1632, 26], [702, 1637, 22], [847, 1637, 20], [772, 1644, 21], [1332, 1644, 26], [932, 1649, 21], [1248, 1649, 28], [1123, 1655, 24], [708, 1669, 24], [853, 1671, 22], [781, 1672, 22], [1157, 1673, 24], [619, 1688, 21], [960, 1696, 23], [637, 1697, 24], [715, 1710, 23], [877, 1712, 19], [791, 1730, 24]] },
    cordoba: { sitio: 'Córdoba', w: 1920, h: 1920, vela: [936, 657, 16], centro: 1015, medio: 640, arriba: -360, corte: 282, otras: [[863, 619, 15], [785, 659, 15], [823, 683, 16], [893, 683, 15], [957, 697, 15], [762, 723, 14], [800, 740, 14], [850, 718, 14], [913, 720, 15], [872, 750, 15], [823, 768, 15], [927, 762, 14], [766, 787, 14], [828, 793, 15], [895, 795, 16], [967, 782, 16], [940, 805, 14], [757, 820, 14], [793, 822, 13], [860, 822, 15], [920, 832, 15], [780, 845, 15], [830, 847, 16], [880, 848, 16], [957, 853, 15], [855, 885, 14], [900, 883, 15], [938, 890, 15], [1191, 616, 15], [1115, 658, 16], [1270, 657, 16], [1151, 683, 15], [1086, 700, 16], [1125, 722, 15], [1186, 720, 15], [1064, 748, 16], [1150, 750, 16], [1094, 768, 15], [1205, 768, 14], [1047, 793, 14], [1117, 798, 16], [1180, 797, 16], [1065, 813, 15], [1143, 828, 16], [1203, 828, 14], [1077, 838, 16], [1112, 843, 15], [1040, 850, 15], [1162, 850, 15], [1043, 883, 14], [1080, 885, 14], [1127, 883, 15], [1185, 885, 15]] },
    granada: { sitio: 'Granada', w: 1920, h: 2881, vela: [774, 1603, 35], centro: 948, medio: 1190, arriba: -1000, corte: 640, otras: [[764, 1318, 30], [1097, 1323, 28], [815, 1400, 28], [1082, 1405, 30], [707, 1423, 30], [595, 1428, 32], [1191, 1433, 32], [1217, 1460, 28], [1116, 1483, 30], [685, 1498, 31], [536, 1510, 28], [1290, 1518, 28], [860, 1520, 30], [1197, 1525, 30],
      [1055, 1530, 26], [630, 1533, 32], [1116, 1543, 30], [722, 1550, 31], [816, 1558, 30], [593, 1608, 30], [1072, 1610, 30], [1156, 1610, 30], [1257, 1613, 30], [685, 1618, 33], [1114, 1658, 30], [1212, 1658, 32], [632, 1665, 30], [728, 1665, 32], [824, 1670, 31],
      [530, 1693, 32], [875, 1715, 30], [1264, 1730, 28], [582, 1733, 31], [1170, 1733, 28], [1072, 1735, 30]] },
    huelva: { sitio: 'Huelva', w: 1920, h: 2158, vela: [715, 1382, 100], centro: 620, medio: 900, arriba: -360, corte: 400, otras: [] },
    jaen: { sitio: 'Jaén', w: 1920, h: 2880, vela: [985, 1516, 26], centro: 960, medio: 1350, arriba: -360, corte: 1471, otras: [[1265, 1472, 27], [1165, 1498, 26], [1318, 1508, 26], [1429, 1490, 26], [797, 1554, 26], [814, 1545, 22], [912, 1532, 24], [888, 1526, 28], [718, 1562, 28], [1226, 1527, 28], [1210, 1553, 28], [1300, 1540, 28], [1122, 1543, 27], [1112, 1567, 26], [890, 1568, 28], [812, 1594, 26], [647, 1617, 27], [645, 1644, 27], [735, 1610, 22], [721, 1628, 26], [783, 1626, 27], [857, 1605, 26], [862, 1650, 27], [1038, 1577, 28], [1035, 1638, 28], [1120, 1627, 26], [1230, 1620, 28], [1277, 1615, 28], [1315, 1602, 27], [587, 1657, 24], [606, 1710, 24], [803, 1660, 27], [822, 1670, 22], [950, 1668, 30], [1190, 1667, 28], [408, 1710, 26], [478, 1718, 32], [547, 1711, 24], [677, 1704, 28], [667, 1733, 24], [750, 1690, 28], [728, 1698, 28], [1030, 1702, 28], [1055, 1700, 28], [986, 1714, 28], [1106, 1704, 28], [1135, 1697, 24], [1205, 1735, 30], [533, 1748, 28], [594, 1762, 28], [926, 1763, 30], [1285, 1765, 30], [483, 1781, 27], [433, 1810, 26], [648, 1797, 27], [702, 1818, 26], [855, 1806, 28], [375, 1840, 26]] },
    malaga: { sitio: 'Málaga', w: 1280, h: 1707, vela: [516, 1315, 10], centro: 540, medio: 1230, arriba: -360, corte: 964, otras: [[485, 1316, 9], [456, 1312, 9, 0], [445, 1332, 9], [476, 1333, 9], [499, 1333, 9], [526, 1333, 9], [466, 1360, 8], [511, 1360, 9], [534, 1360, 8], [490, 1361, 8, 0], [479, 1383, 8], [504, 1388, 9], [526, 1390, 8], [548, 1388, 9], [469, 1404, 9], [493, 1402, 9], [519, 1404, 9], [543, 1404, 9], [485, 1428, 9], [536, 1433, 9], [508, 1430, 8, 0], [557, 1431, 8, 0], [548, 1450, 9], [525, 1447, 8, 0], [573, 1445, 9]] },
    sevilla: { sitio: 'Sevilla', w: 2560, h: 2315, vela: [866, 1731, 19], centro: 960, medio: 1515, arriba: -360, corte: 2137, giro: .29, otras: [[580, 1690, 19], [618, 1701, 19], [677, 1703, 19], [737, 1692, 20], [806, 1700, 19], [650, 1727, 17], [698, 1727, 18], [620, 1745, 18], [806, 1738, 18], [858, 1753, 19], [828, 1768, 18], [790, 1772, 19], [737, 1770, 17], [677, 1768, 19], [623, 1773, 17], [490, 1783, 17], [587, 1800, 20], [530, 1795, 15], [428, 1813, 18], [675, 1815, 19], [805, 1793, 20], [842, 1783, 20], [730, 1830, 19], [522, 1845, 20], [780, 1845, 20], [607, 1850, 20], [675, 1860, 19], [712, 1888, 18], [1012, 1840, 17], [1040, 1835, 18], [970, 1883, 19], [1027, 1895, 20], [990, 1945, 17], [1035, 1955, 18], [950, 1955, 17]] }
  };
  var vertical = matchMedia('(max-aspect-ratio: 3/4)').matches;
  // Tiempos en ms desde que se enciende. zoom y vuelo: curvas de [ms, valor, velocidad por segundo] que pasan por cada punto sin pararse
  // (Hermite). zoom: de la vela (0) a la calle entera (1). vuelo: logaritmo de lo lejos que está la cámara (0, en la órbita)
  var T = { prende: 900, luz: 1500, sale: 1500, zoom: [[1500, 0, 0], [4700, .74, .16], [7700, 1, 0]], sube: 6300, fuera: 9000, vuelo: [[6300, -9.35, .1], [9000, -8.1, 1.25], [14400, 0, 0]], rotulo: [5000, 7300], texto: 13000 }, FIN = 14400;
  // con las ocho: enseguida se ve un paso entero, y mientras la cámara se sigue alejando pasan los demás; cortes: cuándo entra cada uno
  var T1 = T, T8 = { prende: 900, luz: 1500, sale: 1500, zoom: [[1500, 0, 0], [3000, .6, .2], [6800, .95, .06], [8700, 1, 0]], sube: 7300, fuera: 9800, vuelo: [[7300, -9.35, .1], [9800, -8.1, 1.35], [14400, 0, 0]], rotulo: [2500, 8300], texto: 13000, cortes: [3000, 3560, 4120, 4680, 5240, 5800, 6360] }, PASA = 300;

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
  }
  function vigila() {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; if (visible) pide(); ritmo(); }, { rootMargin: '80px 0px' }).observe(esc);
    else { visible = true; pide(); ritmo(); }
    document.addEventListener('visibilitychange', ritmo);
  }

  // ---------- imágenes: se piden al llegar la escena ----------
  // fotos: las que salen, en orden; la última es la de la ciudad desde la que se sube, y la única que se pide en grande
  var luz = null, llama = null, viva = null, cirio = null, fotos = null, tejados = null, vuelo = null, suelos = null, P0 = null, HU = {}, elegida = null;
  var carga = function (d) { var i = new Image(); i.decoding = 'async'; i.src = d; return i; }, dato = function (d) { return cera.getAttribute('data-' + d); }, dir = function (n, k) { return dato('dir') + n + '?v=' + HU[k]; };
  if (portada) dato('caps').split(' ').forEach(function (x) { x = x.split(':'); HU[x[0]] = x[1]; });
  function capital() { var k = raiz.dataset.city || ''; return CAPS[k] ? k : ''; }
  function pide() {
    if (!portada || fotos || acabada) return;
    var k = elegida = capital(), S = [k];
    if (!k) { // las ocho: cada visita acaba en la siguiente
      S = Object.keys(HU); var n = 0; try { n = +localStorage.getItem('oc-vela-n') || 0; } catch (e) {}
      n = n % 8; S = S.slice(n).concat(S.slice(0, n));
    }
    T = k ? T1 : T8;
    if (!luz) { luz = carga(dato('luz')); llama = carga(dato('llama')); cirio = carga(dato('cirio')); foto.loading = 'eager'; var s = document.createElement('script'); s.src = dato('vuelo'); s.onerror = function () { vuelo = { falla: true }; }; s.onload = function () { if (encendida) despega(); }; document.head.appendChild(s); }
    fotos = S.map(function (x, i) { return { P: CAPS[x], im: carga(dir('vela-' + x + (i < S.length - 1 ? '-m' : '') + '.webp', x)), lejos: null }; });
    k = S[S.length - 1]; P0 = CAPS[k]; tejados = carga(dir('vela-' + k + '-tejados.webp', k));
    suelos = { casas: dir('vuelo-' + k + '.bin', k), dirs: [] }; for (var j = 0; j < 15; j++) suelos.dirs.push(dir('vuelo-' + k + '-' + (j < 10 ? '0' : '') + j + '.webp', k));
    suelos.ims = suelos.dirs.map(carga);
  }
  function despega() { if (!vuelo && window.ocVuelo) try { vuelo = window.ocVuelo(aire, suelos.dirs, suelos.casas); } catch (e) { vuelo = { falla: true }; } }
  function imagenes() { return fotos.map(function (f) { return f.im; }).concat(tejados, cirio, llama); }
  var lista = function (i) { return i && i.complete && i.naturalWidth > 0; };
  function copia(de, w, h) { var q = document.createElement('canvas'); q.width = Math.round(w); q.height = Math.round(h); var x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(de, 0, 0, q.width, q.height); return q; }
  // lejos: la foto desenfocada, para cuando está tan ampliada que no da más. Devuelve si queda algo por hacer
  function prepara() {
    for (var i = 0; i < fotos.length; i++) { // de las que se ven de cerca: la primera y la última
      var f = fotos[i]; if (f.lejos || !lista(f.im) || (i && i < fotos.length - 1)) continue;
      f.lejos = f.im; [960, 480, 240, 480, 960].forEach(function (a) { f.lejos = copia(f.lejos, a, a * f.P.h / f.P.w); }); return true;
    }
    for (i = 1; i < fotos.length - 1; i++) if (!fotos[i].hecha && lista(fotos[i].im)) { fotos[i].hecha = true; fotos[i].im = copia(fotos[i].im, fotos[i].im.naturalWidth, fotos[i].im.naturalHeight); fotos[i].im.complete = true; fotos[i].im.naturalWidth = fotos[i].im.width; return true; } // ya descomprimidas: entran sin tirón
    return !!(vuelo && vuelo.prepara && vuelo.prepara());
  }

  // ---------- medidas ----------
  // V: la vela en la pantalla. E: el recorrido de la última foto (cada una tiene el suyo): aumento y esquina al empezar y con la calle entera a
  // la vista. F: la vista final
  var W = 0, H = 0, dpr = 1, dprA = 1, V = null, E = null, F = null, fondo = '#080512', brio = 1, lentos = 0;
  function mide() {
    var r = esc.getBoundingClientRect(), f = foto.getBoundingClientRect(), v = cera.getBoundingClientRect(), kv = v.width / CERA.w;
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, Math.sqrt(3.2e6 / (W * H)))); dprA = Math.max(.6, Math.min(dpr, 2.5, Math.max(1, Math.sqrt(2.4e6 / (W * H)))) * brio); // a la resolución de la pantalla
    if (v.width) V = { x: v.left - r.left + CERA.x * kv, y: v.top - r.top + CERA.y * kv, ancho: CERA.ancho * kv };
    F = { x: f.left - r.left, y: f.top - r.top, w: f.width, h: f.height };
    fotos.forEach(function (f) {
      var P = f.P, e = Math.max(W / P.w, H / P.h) * 1.002; // la calle entera, o todo lo que cabe: siempre con el palio de arriba abajo
      E = f.E = { e0: V.ancho / P.vela[2], e1: e, x1: Math.min(0, Math.max(W - P.w * e, W / 2 - P.centro * e)), y1: Math.min(0, Math.max(H - P.h * e, H * .5 - P.medio * e)), e2: Math.max(W / P.w * 1.002, e * .72) };
    });
    fondo = getComputedStyle(esc).backgroundColor;
    [[lienzo, dpr], [aire, dprA]].forEach(function (z) { var w = Math.round(W * z[1]), h = Math.round(H * z[1]); if (z[0].width !== w || z[0].height !== h) { z[0].width = w; z[0].height = h; } });
  }

  // ---------- pintar ----------
  // la llama, por franjas: la base quieta y la punta que cabecea; los senos no son múltiplos y no se nota que se repita
  function otraLlama(x, y, ancho, i, g) { // la misma llama, más o menos alta y de un lado o del otro
    var k = ancho * LLAMA.k / LLAMA.alto * (1 + .3 * Math.sin(i * 2.4)), s = i % 2 ? 1 : -1; c.save(); c.translate(x, y); if (g) c.rotate(g * .7); c.scale(s, 1); c.drawImage(viva, -LLAMA.x * k, -LLAMA.y * k, LLAMA.w * k, LLAMA.h * k); c.restore();
  }
  function pintaCirio(x, y, ancho, g) { var q = ancho / CIRIO.ancho; if (g) { c.save(); c.translate(x, y); c.rotate(g); c.translate(-x, -y); } c.drawImage(cirio, x - CIRIO.x * q, y - CIRIO.y * q, CIRIO.w * q, CIRIO.h * q); if (g) c.restore(); }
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
  function pinta(P, im, x, y, e, y0, y1, a, q0) { // las filas y0..y1 de la foto; q0: la fila en que empieza la imagen
    if (a <= .003) return; var q = (im.naturalWidth || im.width) / P.w; q0 = q0 || 0;
    var a0 = Math.max(0, -x / e), b0 = Math.max(y0, -y / e), a1 = Math.min(P.w, (W - x) / e), b1 = Math.min(y1, (H - y) / e); if (a1 <= a0 || b1 <= b0) return;
    c.globalAlpha = a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(im, a0 * q, (b0 - q0) * q, (a1 - a0) * q, (b1 - b0) * q, x + a0 * e, y + b0 * e, (a1 - a0) * e, (b1 - b0) * e);
  }
  var rotulo = $('.oc-vela-sitio'), rN = '', vacio = false;
  // dónde está cada foto en este momento. La última va por su camino; las demás la siguen con su vela donde está la de ella, sin dejar huecos
  function coloca(f, z, guia) {
    var P = f.P, E = f.E, e = E.e0 * Math.pow(E.e1 / E.e0, z), w = Math.pow(Math.max(0, (e / E.e1 - 1) / (E.e0 / E.e1 - 1)), .5), vx = E.x1 + P.vela[0] * E.e1, vy = E.y1 + P.vela[1] * E.e1, x = vx + (V.x - vx) * w, y = vy + (V.y - vy) * w;
    if (guia) { x = guia.x; y = guia.y; }
    var X = x - P.vela[0] * e, Y = y - P.vela[1] * e; if (guia && w < .3) { var r = ss(.3, .1, w); X += (Math.min(0, Math.max(W - P.w * e, X)) - X) * r; Y += (Math.min(0, Math.max(H - P.h * e, Y)) - Y) * r; }
    return { P: P, f: f, e: e, X: X, Y: Y, x: X + P.vela[0] * e, y: Y + P.vela[1] * e, ancho: P.vela[2] * e, e1: E.e1, e0: E.e0 };
  }
  function dibuja(tv) {
    var P = P0, z = curva(T.zoom, tv), q = coloca(fotos[fotos.length - 1], z), palio = q.f.im, sube = cl((tv - T.sube) / (T.fuera - T.sube)), arriba = tv > T.sube - 260;
    if (arriba) { if (!vacio) sec.classList.add('is-vuelo'); // la cámara sube: la calle se queda abajo, cada vez más deprisa, y sigue alejándose
      var e = q.e, s = Math.pow(sube, 2.1), e2 = e * Math.pow(E.e2 / E.e1, ss(0, 1, sube)), cy = H * .62, cx = W / 2 + (E.x1 + P.w * E.e1 / 2 - W / 2) * (1 - ss(0, 1, sube));
      q.X = Math.min(0, Math.max(W - P.w * e2, cx - (cx - q.X) / e * e2)); q.Y = cy - (cy - q.Y) / e * e2; q.e = e2; q.Y += (H - P.arriba * e2 - q.Y) * s;
      vuelo.pinta(vertical ? 'm' : 'pc', Math.exp(curva(T.vuelo, tv)), (vertical ? .05 : .27) * (1 - ss(T.sube + 900, T.fuera + 2400, tv)), F, dprA);
    }
    velo.style.opacity = ss(T.texto - 900, FIN - 200, tv).toFixed(3);
    var n = 0, C = T.cortes || []; while (n < C.length && tv > C[n]) n++; // n: la foto que toca
    var nom = tv > T.rotulo[0] && tv < T.rotulo[1] ? fotos[n].P.sitio : ''; if (nom !== rN) { if (nom) rotulo.textContent = nom; rotulo.style.opacity = nom ? 1 : 0; rN = nom; }
    if (sube >= 1) { if (!vacio) { vacio = true; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lienzo.width, lienzo.height); } return; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    if (arriba) { // el cielo de la foto se va y queda el del vuelo, que es del mismo color; lo demás no se toca
      c.clearRect(0, 0, W, H); pinta(P, palio, q.X, q.Y, q.e, 0, P.corte + 1, 1 - ss(T.sube - 240, T.sube + 260, tv)); pinta(P, tejados, q.X, q.Y, q.e, P.arriba, P.corte, 1, P.arriba); pinta(P, palio, q.X, q.Y, q.e, P.corte - .5, P.h, 1); return;
    }
    c.fillStyle = fondo; c.fillRect(0, 0, W, H);
    var entra = n ? ss(C[n - 1], C[n - 1] + PASA, tv) : 1, D = []; // dos a la vez solo mientras una da paso a la otra
    if (entra < 1) D.push([n - 1 === fotos.length - 1 ? q : coloca(fotos[n - 1], z, q), 1]); D.push([n === fotos.length - 1 ? q : coloca(fotos[n], z, q), entra]);
    var aB = ss(.004, .17, z), vida = tv < 0 ? 0 : cl(tv / T.prende), brota = vida < 1 ? 1 - Math.pow(1 - vida, 3) * Math.cos(vida * 7) : 1;
    pintaLlama(-1e4, 0, q.ancho, tv, brota, .01); // deja lista la llama de este instante
    D.forEach(function (d) {
      var o = d[0], im = o.f.im, lejos = o.f.lejos, nitido = lejos ? ss(3.4, 1.3, o.e) : 1;
      if (aB > 0 && lista(im)) {
        if (nitido < 1) pinta(o.P, lejos, o.X, o.Y, o.e, 0, o.P.h, d[1]); pinta(o.P, im, o.X, o.Y, o.e, 0, o.P.h, nitido * d[1]);
        // de cerca mandan las velas y lo de atrás queda en penumbra; al alejarse, la noche se va abriendo
        c.globalAlpha = .62 * d[1] * ss(Math.log(Math.max(.5, o.e1 * 1.12)), Math.log(o.e0 * .8), Math.log(o.e)); c.fillStyle = '#0c0709'; c.fillRect(0, 0, W, H);
      }
      o.cerca = ss(Math.max(.72, o.e1 * 1.3), Math.max(1.5, o.e1 * 2.1), o.e) * d[1]; o.llamas = ss(Math.max(.42, o.e1 * 1.12), Math.max(.8, o.e1 * 1.5), o.e) * d[1];
      if (z > 0 && o.llamas > .003 && lista(cirio) && viva) o.P.otras.forEach(function (v, i) {
        var ox = o.X + v[0] * o.e, oy = o.Y + v[1] * o.e, oa = v[2] * o.e; if (ox < -oa * 2 || ox > W + oa * 2 || oy > H + oa * 2) return;
        c.globalAlpha = o.cerca; if (o.cerca > .003) pintaCirio(ox, oy - oa * .05, oa, o.P.giro); c.globalAlpha = o.llamas; if (v[3] !== 0) otraLlama(ox, oy, oa, i, o.P.giro);
      });
    });
    var o = D[D.length - 1][0]; if (o.llamas <= 0) return; // ya basta la foto
    var x = o.x, y = o.y, ancho = o.ancho, L = tv < 0 ? 0 : ss(100, T.luz, tv) * (1 + .03 * Math.sin(tv * .0137) + .02 * Math.sin(tv * .031)), va = ss(22, 40, ancho), k = ancho / CERA.ancho, r = [x - CERA.x * k, y - CERA.y * k, CERA.w * k, CERA.h * k], otra = ss(.01, .09, z), g = (o.P.giro || 0) * ss(.05, .4, z);
    if (aB < 1) { c.globalAlpha = 1 - aB; c.fillStyle = fondo; c.fillRect(0, 0, W, H); } // al principio solo se ve la suya; las demás salen de la oscuridad
    resplandor(x, y - ancho * .3, ancho * 3.4, cl(L) * va);
    if (va > 0 && otra < 1) {
      if (lista(cera)) { c.globalAlpha = va; c.drawImage(cera, r[0], r[1], r[2], r[3]); }
      if (lista(luz) && L > 0) { c.globalAlpha = va * cl(L); c.drawImage(luz, r[0], r[1], r[2], r[3]); }
    }
    if (otra * o.cerca > .003 && lista(cirio)) { c.globalAlpha = otra * o.cerca; pintaCirio(x, y, ancho, g); }
    if (o.llamas > .003) { c.save(); c.translate(x, y); c.rotate(g * .7); pintaLlama(ancho * .012, ancho * .03, ancho, tv, brota, o.llamas); c.restore(); }
  }

  // ---------- encendido ----------
  var encendida = !portada, reloj = 0, ultimo = 0, raf = 0;
  function bucle(ahora) {
    raf = 0; if (acabada) return; if (!visible || document.hidden) { ultimo = 0; return; }
    var dt = ultimo ? ahora - ultimo : 16; reloj += Math.min(dt, 64); ultimo = ahora;
    // un móvil modesto que no llega a 25 imágenes por segundo en el vuelo: antes menos nítido que a tirones
    if (reloj > T.sube) { lentos = dt > 40 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 7 && brio > .3) { lentos = 0; brio *= .7; mide(); } }
    // con red lenta, la vela espera encendida a que llegue todo; si algo falla, se va directo al final
    if (reloj > T.sale && reloj < T.sale + 200) { var M = imagenes(); if (!M.every(function (i) { return i.complete; }) || !vuelo || !(vuelo.listo || vuelo.falla)) reloj = T.sale; else if (!M.every(lista)) { termina(); return; } }
    if (vuelo && vuelo.falla && reloj > T.sube - 300) { termina(); return; } // sin WebGL: de la calle, a la vista final
    if (reloj >= T.texto) textos();
    if (reloj >= FIN) { termina(); return; }
    // mientras prende la vela se prepara todo, de poco en poco, para no dar tirones después
    prepara(); dibuja(reloj); raf = requestAnimationFrame(bucle);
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
    if (fotos && elegida === '') try { localStorage.setItem('oc-vela-n', ((+localStorage.getItem('oc-vela-n') || 0) + 1) % 8); } catch (e) {}
    adios = setTimeout(suelta, 900); // ya retirados, se suelta su memoria
    if (rotulo) rotulo.style.opacity = 0; rN = '';
    ritmo();
  }
  var adios = 0;
  function suelta() { clearTimeout(adios); if (vuelo && vuelo.suelta) vuelo.suelta(); [lienzo, aire].forEach(function (l) { if (l) { l.width = l.height = 1; l.style.display = 'none'; } }); fotos = tejados = vuelo = suelos = null; }
  // se elige otra capital: la vela vuelve a estar apagada, ya con la nueva
  function cambia() {
    if (capital() === elegida || (elegida === null && !encendida)) return;
    if (raf) { cancelAnimationFrame(raf); raf = 0; } suelta(); clearInterval(tic); tic = 0;
    var l = aire.cloneNode(false); aire.replaceWith(l); aire = l; // un lienzo de WebGL soltado no se puede volver a usar
    [lienzo, aire].forEach(function (x) { x.style.display = ''; }); velo.style.opacity = ''; rotulo.style.opacity = 0; rN = ''; vacio = false; brio = 1; lentos = 0;
    encendida = acabada = false; reloj = ultimo = 0; boton.hidden = false; elegida = null;
    sec.classList.remove('is-encendida', 'is-vuelo', 'is-texto', 'is-final', 'is-viva', 'is-ya'); if (visible) pide();
  }
  function enciende(ev) {
    if (encendida) return; encendida = true; pide(); despega();
    try { mide(); dibuja(0); } catch (e) { termina(); return; }
    sec.classList.add('is-encendida');
    // con el dedo o el ratón el botón se va; con el teclado (detail 0) guarda el foco hasta que aparecen los textos. Con VoiceOver
    // el foco puede estar en el botón o suelto en un antecesor: pasa ya al título para que el lector no se quede sin sitio
    if (!ev || ev.detail !== 0) {
      var ae = document.activeElement;
      if (ae === boton || (ev && boton.contains(ev.target) && (!ae || ae.contains(sec)))) $('#vela-t').focus({ preventScroll: true });
      setTimeout(function () { boton.hidden = encendida; }, 550);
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
    if ('MutationObserver' in window) new MutationObserver(cambia).observe(raiz, { attributes: true, attributeFilter: ['data-city'] });
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (encendida && !acabada) mide(); }).observe(esc);
  }
  vigila();
})();
