// La imagen fija de la cabecera de cada capital: su ciudad de noche desde arriba, pintada con el mismo motor que después la mueve
// (assets/ciudad3d.js). Las vistas están en site/data/ciudad-cartel.json: [x, y, escala, rumbo, ancho, alto] para móvil (m) y ordenador (pc).
//   PLAYWRIGHT_DIR=/opt/node-tools node tools/ciudad3d-cartel.mjs <web ya compilada y servida> [capital…]
// Escribe site/assets/img/ciudad-<capital>-{m,pc}.webp. Repetir si cambian la ciudad, el motor o la luz de la noche.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR || '.', 'x.js'))('playwright');
const [web, ...cuales] = process.argv.slice(2), RAIZ = new URL('../site/', import.meta.url).pathname, V = JSON.parse(fs.readFileSync(RAIZ + 'data/ciudad-cartel.json', 'utf8'));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all((cuales.length ? cuales : Object.keys(V)).flatMap((c) => ['m', 'pc'].map(async (k) => {
  const [x, y, e, rum, W, H] = V[c][k], dpr = k === 'm' ? 2 : 4 / 3, p = await (await b.newContext({ viewport: { width: W + 40, height: H }, deviceScaleFactor: dpr })).newPage();
  await p.route('**/assets/capital.js*', (r) => r.fulfill({ body: '', contentType: 'text/javascript' })); // solo hace falta su dirección
  await p.goto(`${web.replace(/\/$/, '')}/semana-santa/${c}/`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(({ v, W, H, dpr }) => new Promise((si, no) => {
    const d = document.querySelector('.cv').dataset, l = document.createElement('canvas'), h = new Worker(d.hilo), o = l.transferControlToOffscreen();
    document.body.replaceChildren(l); l.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px;z-index:999`; setTimeout(() => no(new Error('tarda')), 100000);
    h.onmessage = (ev) => { if (ev.data.m === 'falla') no(new Error(ev.data.por)); if (ev.data.m === 'lista') setTimeout(si, 800); };
    h.postMessage({ m: 'abre', motor: d.motor, datos: d.bin, lienzo: o, W, H, dpr, quieto: true, nivel: 'alta', origen: [0, 0], punto: [v.x, v.y], v, hs: [], luces: [], t: 1290, marcas: [] }, [o]);
  }), { v: { x, y, e, rum, inc: 4, py: 0.5 }, W, H, dpr });
  const corte = { clip: { x: 0, y: 0, width: W, height: H } }; // sin la barra de desplazamiento
  let png = await p.screenshot(corte); for (let n = 0; n < 5 && png.length < 200000; n++) { await p.waitForTimeout(500); png = await p.screenshot(corte); } // a veces la captura llega antes que el lienzo
  if (png.length < 200000) throw new Error(`${c} ${k}: ha salido en blanco`);
  const f = `${RAIZ}assets/img/ciudad-${c}-${k}.webp`, t = `${process.env.TMPDIR || '/tmp'}/cartel-${c}-${k}.png`;
  fs.writeFileSync(t, png); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', t, '-c:v', 'libwebp', '-quality', '72', '-compression_level', '6', f]); fs.rmSync(t);
  console.log(c, k, (fs.statSync(f).size / 1024).toFixed(0) + ' KB'); await p.context().close();
})));
await b.close();
