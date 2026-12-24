// Ocho Capitales: piezas de alojamiento que genera build.mjs y que no tocan el diseño.
// - sw.js: service worker (abre al instante con poca cobertura y funciona sin conexión).
// - _headers y _redirects: caché y seguridad en Cloudflare Pages (GitHub Pages los ignora).
// - Límites de Cloudflare Pages (plan gratuito): 20.000 archivos y 25 MiB por archivo.
// Uso suelto: node despliegue.mjs [carpeta]   → comprueba los límites de esa carpeta (por defecto dist) y sale con error si se pasa.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const LIMITES = { archivos: 20000, aviso: 18000, bytes: 25 * 1024 * 1024 };

// ---------- service worker ----------
// Cachés con nombre fijo: una publicación nueva (cada hora, por las noticias) ya no borra las páginas guardadas.
// La versión solo cambia cuando cambian el CSS, el JS o las fuentes (la «carcasa» que se guarda al instalar).
export function escribeSw({ DIST, BASE, carcasa }) {
  const v = createHash('sha256').update(JSON.stringify(carcasa)).digest('hex').slice(0, 10);
  const sw = `// Ocho Capitales: caché para usar el portal sin cobertura (en la calle, entre bullas). Generado por despliegue.mjs.
const BASE = ${JSON.stringify(BASE)}, CARCASA = 'oc-carcasa-${v}', PAGINAS = 'oc-paginas', DATOS = 'oc-datos', RECURSOS = 'oc-recursos';
const LISTA = ${JSON.stringify(carcasa)};
const MAX = { [PAGINAS]: 120, [DATOS]: 30, [RECURSOS]: 250 }, ESPERA = 2500;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CARCASA).then((c) => c.addAll(LISTA)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const vivas = [CARCASA, PAGINAS, DATOS, RECURSOS];
    for (const k of await caches.keys()) if (k.startsWith('oc-') && !vivas.includes(k)) await caches.delete(k);
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});
// Guarda una copia y recorta la caché a su máximo (se van las más antiguas)
function guarda(nombre, r, res) {
  if (!res || !res.ok || res.type === 'opaque' || res.redirected) return; // una redirigida no vale para servir una navegación sin red
  const cp = res.clone();
  caches.open(nombre).then((c) => c.put(r, cp).then(() => c.keys()).then((ks) => Promise.all(ks.slice(0, Math.max(0, ks.length - MAX[nombre])).map((k) => c.delete(k))))).catch(() => {});
}
// Red primero, pero si la red tarda más de ESPERA ms y hay copia, se enseña la copia (y la red la renueva para la próxima vez)
function redPrimero(e, nombre, reserva) {
  const r = e.request;
  const red = Promise.resolve(e.preloadResponse).then((p) => p || fetch(r)).then((res) => { guarda(nombre, r, res); return res; });
  e.waitUntil(red.then(() => {}, () => {}));
  const copia = caches.open(nombre).then((c) => c.match(r)).then((m) => m || (nombre === PAGINAS ? caches.match(r).then((x) => x || caches.match(r, { ignoreSearch: true })) : undefined)); // «marchas/?ciudad=cadiz» sin red: vale la copia de «marchas/», que filtra ella sola
  return new Promise((ok) => {
    let hecho = false; const da = (x) => { if (!hecho && x) { hecho = true; ok(x); } };
    const t = setTimeout(() => copia.then(da), ESPERA);
    red.then((res) => { clearTimeout(t); da(res); }, () => { clearTimeout(t); copia.then((m) => m || (reserva ? caches.match(reserva) : undefined)).then((m) => { da(m); if (!hecho) { hecho = true; ok(Response.error()); } }); });
  });
}
// Precarga para Safari (no tiene speculationrules): al apoyar el dedo en un enlace, la página pide aquí la siguiente
// (cabecera X-OC-Precarga). Si se navega a ella en los 15 s siguientes, se sirve esa misma respuesta sin volver a esperar a la red.
// Lo precargado no se guarda en la caché de páginas hasta que se visita de verdad (no desplaza a las visitadas).
const RECIEN = new Map(), VIGENCIA = 15000;
function precarga(e, url) {
  const k = url.href.split('#')[0];
  if (!RECIEN.has(k)) {
    const entrada = { t: Date.now(), p: fetch(k, { credentials: 'same-origin' }) };
    RECIEN.set(k, entrada);
    const quita = () => { if (RECIEN.get(k) === entrada) RECIEN.delete(k); };
    entrada.p.catch(quita); setTimeout(quita, VIGENCIA);
    e.waitUntil(entrada.p.then(() => {}, () => {}));
  }
  return new Response(null, { status: 204 });
}
// Navegación a una página precargada: su respuesta si llega bien y a tiempo; si no (error, redirigida o más de ESPERA ms), lo de siempre
function dePrecarga(e, pre) {
  const r = e.request;
  const tarde = new Promise((_, no) => setTimeout(() => no(new Error('tarde')), ESPERA));
  return Promise.race([pre.p.then((res) => { if (!res.ok || res.redirected) throw new Error(String(res.status)); return res; }), tarde])
    .then((res) => { guarda(PAGINAS, r, res); return res; })
    .catch(() => redPrimero(e, PAGINAS, BASE + 'offline/'));
}
// La primera página de cada visitante se abrió sin pasar por aquí: site.js pide guardarla con sus estilos y sus primeras fotos
self.addEventListener('message', (e) => {
  const d = e.data || {}; if (typeof d.pagina !== 'string' || !e.source || e.source.url.split('#')[0] !== d.pagina) return;
  const propia = (x) => { try { const u = new URL(x); return u.origin === location.origin && u.pathname.startsWith(BASE); } catch (_) { return false; } };
  const mete = (nombre, x) => caches.match(x).then((m) => m || fetch(x).then((res) => guarda(nombre, new Request(x), res))).catch(() => {});
  e.waitUntil(Promise.all([mete(PAGINAS, d.pagina), ...(Array.isArray(d.recursos) ? d.recursos : []).slice(0, 20).filter((x) => propia(x) && new URL(x).pathname.startsWith(BASE + 'assets/')).map((x) => mete(RECURSOS, x))]));
});
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url); if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  if (url.pathname.startsWith(BASE + 'api/')) return;
  if (url.pathname.startsWith(BASE + 'app/')) return; // el paquete de la app (/app/v1/): solo lo pide la app, no se guarda aquí
  if (r.headers.get('X-OC-Precarga')) { e.respondWith(precarga(e, url)); return; }
  const pre = r.mode === 'navigate' && RECIEN.get(url.href.split('#')[0]);
  if (pre && Date.now() - pre.t < VIGENCIA) {
    RECIEN.delete(url.href.split('#')[0]);
    e.respondWith(dePrecarga(e, pre));
    return;
  }
  if (r.mode === 'navigate') {
    // páginas: al día si hay red; con poca cobertura, la última copia; sin nada, la página de reserva
    e.respondWith(redPrimero(e, PAGINAS, BASE + 'offline/'));
  } else if (/\\.(?:json|ics)$/.test(url.pathname)) {
    // datos (noticias, buscador, planos, calendarios): igual que las páginas
    e.respondWith(redPrimero(e, DATOS));
  } else if (url.pathname.startsWith(BASE + 'assets/')) {
    // recursos con huella (?v=) y fuentes: no cambian nunca, la copia vale siempre.
    // Imágenes y demás: la copia al instante y se renueva en segundo plano.
    const fijo = url.searchParams.has('v') || url.pathname.startsWith(BASE + 'assets/fonts/');
    e.respondWith(caches.match(r).then((m) => {
      if (m && fijo) return m;
      const red = fetch(r).then((res) => { guarda(RECURSOS, r, res); return res; });
      if (m) { e.waitUntil(red.catch(() => {})); return m; }
      return red;
    }));
  }
});
`;
  fs.writeFileSync(path.join(DIST, 'sw.js'), sw);
}

// ---------- cabeceras y redirecciones de Cloudflare Pages ----------
// Las reglas de caché no se solapan: si dos reglas ponen la misma cabecera, Cloudflare junta los valores con comas.
export function escribeCabeceras({ DIST, BASE, SITE, redirecciones = [] }) {
  const b = BASE;
  const fijo = 'public, max-age=31536000, immutable';
  const reglas = [
    [b + '*', [
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'X-Frame-Options: DENY',
      "Content-Security-Policy: frame-ancestors 'none'",
      // la ventana de la web no comparte grupo con las que abre ni con las que la abren (los enlaces externos ya van sin opener)
      'Cross-Origin-Opener-Policy: same-origin',
      'Permissions-Policy: camera=(), microphone=(), payment=(), usb=()',
      // includeSubDomains (6-dic-2026, Pablo: «investigar y hacer»): www y datos ya van solo por HTTPS con el proxy de Cloudflare.
      // Sin preload a propósito: entrar en la lista de los navegadores casi no tiene vuelta atrás.
      'Strict-Transport-Security: max-age=31536000; includeSubDomains',
      // contenido reservado: ni minería de textos y datos ni entrenamiento de IA (Google y Bing ignoran «noai» y siguen indexando)
      'tdm-reservation: 1',
      'X-Robots-Tag: noai, noimageai',
    ]],
    // siempre se piden con ?v=<huella> (build.mjs): una versión nueva es otra URL
    // todo lo que se pide con ?v=<huella> (HUELLA en build.mjs): si cambia, cambia la dirección. Antes vida.css, portada.css y los
    // del globo iban con max-age=0: en cada visita, una ida y vuelta para preguntar si habían cambiado (vida.css, además, frena el pintado)
    ...['site.css', 'site.js', 'calle.js', 'plano.js', 'plano-pintor.js', 'sedes.js', 'sedes.css', 'cunao.js', 'cunao-ui.js', 'cunao-pinta.js', 'juegos.js', 'colabora.js', 'vida.css', 'portada.css', 'noticias.js', 'vela.js', 'vela-mar.js', 'vuelo.js', 'tela.js', 'impacto.css', 'globo.js', 'globo-datos.json']
      .map((f) => [b + 'assets/' + f, ['Cache-Control: ' + fijo]]),
    [b + 'assets/vendor/*', ['Cache-Control: ' + fijo]],
    [b + 'assets/fonts/*', ['Cache-Control: ' + fijo]],
    [b + 'assets/ciudad3d/*', ['Cache-Control: ' + fijo]], // se piden con ?v=<huella>
    [b + 'assets/vuelo/*', ['Cache-Control: ' + fijo]], // igual
    // imágenes con nombre fijo: una semana, y renovación en segundo plano durante un mes
    // fotos de assets/img: todas se piden con ?v=<huella> (localUrl y los logos de banda), así que pueden guardarse un año como el
    // CSS y el JS (PageSpeed, 14-nov). La única sin huella es la textura img/grano.png de vida.css, que no cambia.
    [b + 'assets/img/*', ['Cache-Control: ' + fijo]],
    [b + 'assets/og/*', ['Cache-Control: public, max-age=604800, stale-while-revalidate=2592000']],
    [b + 'assets/plates/*', ['Cache-Control: public, max-age=604800, stale-while-revalidate=2592000']],
    ...['og.png', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'].map((f) => [b + 'assets/' + f, ['Cache-Control: public, max-age=86400, stale-while-revalidate=604800']]),
    // noticias: se leen cada hora; 5 minutos de caché y la copia vale mientras llega la nueva
    [b + 'news.json', ['Cache-Control: public, max-age=300, stale-while-revalidate=3600']],
    [b + 'search-index.json', ['Cache-Control: public, max-age=3600, stale-while-revalidate=86400']],
    [b + 'search-marchas.json', ['Cache-Control: public, max-age=3600, stale-while-revalidate=86400']],
    [b + 'marchas/resto.json', ['Cache-Control: public, max-age=3600, stale-while-revalidate=86400']],
    [b + 'data/*', ['Cache-Control: public, max-age=3600, stale-while-revalidate=86400']],
    [b + 'manifest.webmanifest', ['Cache-Control: public, max-age=86400']],
    // el service worker se comprueba siempre: así llega enseguida cualquier arreglo
    [b + 'sw.js', ['Cache-Control: no-cache']],
    // el paquete de datos de la app (build.mjs, paqueteApp): se revalida siempre (la app pide el manifiesto con If-None-Match y solo
    // baja lo que cambia) y fuera de los buscadores. Una sola regla: ninguna otra pone Cache-Control en /app/; el X-Robots-Tag se
    // junta con el de /* («noai, noimageai, noindex»)
    [b + 'app/v1/*', ['Cache-Control: no-cache', 'X-Robots-Tag: noindex']],
    // vistas previas de cada despliegue (<hash>.ocho-capitales.pages.dev): fuera de Google
    ['https://:hash.ocho-capitales.pages.dev/*', ['X-Robots-Tag: noindex']],
  ];
  // con dominio propio, la dirección pages.dev tampoco se indexa (el canónico es el dominio)
  if (SITE && !/\.pages\.dev$/.test(new URL(SITE).hostname)) reglas.push(['https://ocho-capitales.pages.dev/*', ['X-Robots-Tag: noindex']]);
  fs.writeFileSync(path.join(DIST, '_headers'), '# Generado por site/despliegue.mjs (Cloudflare Pages). Máximo 100 reglas.\n' + reglas.map(([p, hs]) => p + '\n' + hs.map((h) => '  ' + h).join('\n')).join('\n\n') + '\n');
  // enlaces copiados de GitHub Pages (…/ocho-capitales/…) en el dominio nuevo
  // y las fichas unidas con otra (bandas con dos fichas, build.mjs): la dirección vieja, con y sin barra final, a la que queda
  if (b === '/') fs.writeFileSync(path.join(DIST, '_redirects'), '# Generado por site/despliegue.mjs\n/ocho-capitales/* /:splat 301\n/ocho-capitales /  301\n'
    // el par puede llevar su código: 302 si la redirección puede dejar de serlo (la página de música de una hermandad); si no, 301
    + redirecciones.flatMap(([de, a, cod = 301]) => [`${de} ${a} ${cod}`, `${de.replace(/\/$/, '')} ${a} ${cod}`]).join('\n') + (redirecciones.length ? '\n' : ''));
}

// ---------- límites ----------
export function comprobarLimites(DIST) {
  let archivos = 0, total = 0; const grandes = [];
  const anda = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) anda(p); else { const s = fs.statSync(p).size; archivos++; total += s; if (s > LIMITES.bytes) grandes.push([path.relative(DIST, p), s]); } } };
  anda(DIST);
  const errores = [];
  if (archivos > LIMITES.archivos) errores.push(`${archivos} archivos (límite de Cloudflare Pages gratis: ${LIMITES.archivos})`);
  for (const [p, s] of grandes) errores.push(`${p} pesa ${(s / 1048576).toFixed(1)} MiB (límite: 25 MiB)`);
  const aviso = archivos > LIMITES.aviso ? `${archivos} archivos: cerca del límite de ${LIMITES.archivos}` : '';
  return { archivos, total, errores, aviso };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist'));
  const r = comprobarLimites(dir);
  console.log(`Límites de Cloudflare Pages: ${r.archivos} archivos, ${(r.total / 1048576).toFixed(0)} MB en ${dir}`);
  if (r.aviso) console.log('::warning::' + r.aviso);
  for (const e of r.errores) console.log('::error::' + e);
  process.exit(r.errores.length ? 1 : 0);
}
