// Las dos imágenes con las que empieza «Próxima Semana Santa»: el último cuadro del vuelo desde la portada, ante el nazareno. Lo pinta el
// mismo assets/vela-mar.js (S.baja con s = 1), así que el vuelo y la página encajan sin fundidos. Repetir si cambian sus medidas, las velas o
// el nazareno (tools/nazareno/).
// Uso: node tools/generar-llegada.cjs CARPETA, y después, a WebP con calidad 74 en site/assets/img/ (abajo-m y abajo-pc), y abajo-m-900, la de móvil a 900 px de ancho y calidad 78
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const out = process.argv[2], A = path.join(__dirname, '..', 'site', 'assets');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(A, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<canvas></canvas>'); } if (!f.startsWith(A) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.webp') ? 'image/webp' : 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [v, fin, w, h, W] of [['m', 'orbita-m', 412.5, 750, 1650], ['pc', 'orbita-pc', 1440, 811.636, 2640]]) {
    const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/`); await p.addScriptTag({ url: '/vela-mar.js' });
    const d = await p.evaluate(async ([v, fin, w, h, W]) => {
      const car = (s) => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = x; i.src = '/img/' + s + '.webp'; }), z = document.querySelector('canvas'), dpr = W / w; z.width = W; z.height = Math.round(h * dpr);
      const M = window.ocMar(z, { cirio: await car('vela-cirio'), llama: await car('vela-llama'), fin: await car(fin) }, '/img/velas.bin');
      while (!M.listo) { if (M.falla) throw Error('sin WebGL2: ' + M.error); M.prepara(v); await new Promise((r) => setTimeout(r, 5)); }
      M.naz(await car('nazareno')); M.baja(v, 1, { x: 0, y: 0, w, h }, 3, dpr); M.baja(v, 1, { x: 0, y: 0, w, h }, 4, dpr); return z.toDataURL('image/png');
    }, [v, fin, w, h, W]);
    fs.writeFileSync(path.join(out, `abajo-${v}.png`), Buffer.from(d.split(',')[1], 'base64')); console.log(v); await p.close();
  }
  await b.close(); srv.close();
})();
