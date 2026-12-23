// Las imágenes con las que empieza «Próxima Semana Santa», una por capital: el último cuadro del vuelo desde la portada, en la calle de esa
// capital. Lo pinta el mismo assets/vuelo.js (S.baja con s = 1), así que el vuelo y la página encajan sin fundidos. Repetir si cambian sus
// medidas, las calles (vuelo/*.bin), la fachada, los adoquines o los nazarenos (tools/calle-zoom/LEEME.md).
// Uso: node tools/generar-llegada.cjs CARPETA [capital…], y después python3 tools/calle-zoom/llegada.py CARPETA
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const [out, ...caps] = process.argv.slice(2), A = path.join(__dirname, '..', 'site', 'assets');
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(A, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<canvas></canvas>'); } if (!f.startsWith(A) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.webp') ? 'image/webp' : 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const cap of caps.length ? caps : fs.readdirSync(path.join(A, 'vuelo')).map((f) => f.replace('.bin', ''))) for (const [v, fin, w, h, W] of [['m', 'orbita-m', 412.5, 750, 1650], ['pc', 'orbita-pc', 1440, 811.636, 2640]]) {
    const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/`); await p.addScriptTag({ url: '/vuelo.js' });
    const d = await p.evaluate(async ([cap, v, fin, w, h, W]) => {
      const car = (s) => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = x; i.src = '/img/' + s + '.webp'; }), z = document.querySelector('canvas'), dpr = W / w; z.width = W; z.height = Math.round(h * dpr);
      const M = window.ocVuelo(z, v, { fin: await car(fin), naz: await car('nazarenos'), cirio: await car('vela-cirio'), llama: await car('vela-llama'), fachada: await car('fachada'), suelo: await car('adoquin') }, '/vuelo/' + cap + '.bin', '/img/velas.bin');
      while (!M.listo) { if (M.falla) throw Error('sin WebGL2: ' + M.error); M.prepara(); await new Promise((r) => setTimeout(r, 5)); }
      M.baja(v, 1, { x: 0, y: 0, w, h }, 4, dpr); return z.toDataURL('image/png');
    }, [cap, v, fin, w, h, W]);
    fs.writeFileSync(path.join(out, `calle-${cap}-${v}.png`), Buffer.from(d.split(',')[1], 'base64')); console.log(cap, v); await p.close();
  }
  await b.close(); srv.close();
})();
