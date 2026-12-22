// app.ochocapitales.com · la página de descarga. Los archivos salen de public/; aquí solo va lo que depende de las tiendas:
//  /descargar  lleva a la tienda del móvil que lo abre (para el QR, TikTok y los carteles); en un ordenador, a la página.
//  /config.js  las direcciones de las tiendas, que se ponen en wrangler.toml y en ningún sitio más.
const CAB = {
  'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const tienda = (v, sitio) => { try { const u = new URL(v); return u.protocol === 'https:' && u.hostname === sitio ? u.href : ''; } catch { return ''; } };

export default {
  async fetch(req, env) {
    const url = new URL(req.url), ua = req.headers.get('user-agent') || '';
    const ios = tienda(env.IOS_URL, 'apps.apple.com'), android = tienda(env.ANDROID_URL, 'play.google.com');
    if (url.pathname === '/descargar' || url.pathname === '/descargar/') {
      const a = /iPhone|iPad|iPod/.test(ua) ? ios : /Android/.test(ua) ? android : '';
      return new Response(null, { status: 302, headers: { ...CAB, location: a || '/#descargar', 'cache-control': 'no-store', vary: 'user-agent' } });
    }
    if (url.pathname === '/config.js') return new Response(`window.OC_APP = ${JSON.stringify({ ios, android })};\n`, { headers: { ...CAB, 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    let r = await env.ASSETS.fetch(req);
    r = new Response(r.body, r); for (const k in CAB) r.headers.set(k, CAB[k]);
    // el aviso de Safari «Abrir en la App Store», cuando haya número de app
    const id = ios.match(/\/id(\d+)/)?.[1];
    if (id && (r.headers.get('content-type') || '').includes('text/html')) return new HTMLRewriter().on('head', { element(e) { e.append(`<meta name="apple-itunes-app" content="app-id=${id}">`, { html: true }); } }).transform(r);
    return r;
  },
};
