// Las dos fotos con las que empieza «Próxima Semana Santa» (site/assets/img/llegada-m.webp y llegada-pc.webp): el último fotograma de la
// bajada de la portada (LLEGA y S.baja, en site/assets/vela-mar.js). Si se toca esa cámara, hay que volver a hacerlas o se notará el cambio de página.
// Uso, desde la raíz: node tools/generar-llegada.mjs CARPETA  (deja llegada-m.png y llegada-pc.png)
// y después, con cada una: ffmpeg -i llegada-m.png -c:v libwebp -quality 74 -compression_level 6 site/assets/img/llegada-m.webp
import fs from 'node:fs';
import { createRequire } from 'node:module';
const out = process.argv[2] || '.', { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage();
await p.route('http://llegada.test/**', (r) => { const f = 'site/assets/' + new URL(r.request().url()).pathname.slice(1); return fs.existsSync(f) && !f.endsWith('/') ? r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.webp') ? 'image/webp' : 'application/octet-stream' }) : r.fulfill({ body: '<!doctype html>', contentType: 'text/html' }); });
await p.goto('http://llegada.test/'); await p.addScriptTag({ url: '/vela-mar.js' });
for (const [v, w, h, dpr] of [['m', 390, 709, 3], ['pc', 1440, 812, 1.6]]) {
  const url = await p.evaluate(async ([v, w, h, dpr]) => {
    const im = async (n) => { const i = new Image(); i.src = '/img/' + n; await i.decode(); return i; }, c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr;
    const M = window.ocMar(c, { cirio: await im('vela-cirio.webp'), llama: await im('vela-llama.webp'), fin: await im(`orbita-${v}.webp`) }, '/img/velas.bin');
    while (!M.listo) { if (M.falla) throw Error(M.error || 'sin WebGL2'); M.prepara(v); await new Promise((r) => setTimeout(r, 4)); }
    M.baja(v, 1, { x: 0, y: 0, w, h }, dpr, 10); return c.toDataURL('image/png');
  }, [v, w, h, dpr]);
  fs.writeFileSync(`${out}/llegada-${v}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log(`${out}/llegada-${v}.png`);
}
await b.close();
