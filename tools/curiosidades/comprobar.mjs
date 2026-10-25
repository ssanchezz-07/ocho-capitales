// Comprueba las curiosidades contra sus fuentes, sin publicar nada:
//  1) que pasen la validación del build (hermandad, tipo, fuente con URL, fecha en los sucesos…);
//  2) que la fuente principal responda y contenga la cita de prueba guardada en _evidencias.json (local, no se sube);
//  3) que el texto publicado no copie 8 palabras seguidas de la fuente (el repo es público).
// Uso: node tools/curiosidades/comprobar.mjs [capital] [--sin-red]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargar } from '../../site/curiosidades.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = path.join(RAIZ, 'tools', 'sources', 'curiosidades');
const D = JSON.parse(fs.readFileSync(path.join(RAIZ, 'portal-cofrade', 'data', 'portal.json'), 'utf8'));
const HERM = Object.fromEntries(D.hermandades.map((h) => [h.slug, h]));
const EVID = fs.existsSync(path.join(DIR, '_evidencias.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, '_evidencias.json'), 'utf8')) : {};
const args = process.argv.slice(2); const sinRed = args.includes('--sin-red'); const capital = args.find((a) => !a.startsWith('--'));

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[«»"“”‘’'`´]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim();
const texto = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&[a-z]+;/g, ' ');
function copiadas(propio, ajeno, n = 8) {
  const a = norm(propio).split(' '), b = ` ${norm(ajeno)} `; const out = [];
  for (let i = 0; i + n <= a.length; i++) { const g = a.slice(i, i + n).join(' '); if (b.includes(` ${g} `)) out.push(g); }
  return out;
}
async function leer(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'accept-language': 'es-ES,es;q=0.9' } });
    return { ok: r.ok, status: r.status, html: r.ok ? await r.text() : '' };
  } catch (e) { return { ok: false, status: e.name === 'AbortError' ? 'tiempo' : e.message, html: '' }; } finally { clearTimeout(t); }
}

const { lista, avisos } = cargar(DIR, HERM);
for (const a of avisos) console.log('DESCARTADA  ' + a);
const sel = lista.filter((c) => !capital || c.ciudad === capital);
let mal = 0; const filas = [];
for (const c of sel) {
  const ev = EVID[c.id] || {}; const f = c.fuentes[0];
  const problemas = [];
  if (!ev.evidencia) problemas.push('sin cita de prueba en _evidencias.json');
  if (!sinRed) {
    const r = await leer(f.url);
    if (!r.ok) problemas.push(`fuente no responde (${r.status}): revisar a mano`);
    else {
      const t = texto(r.html);
      if (ev.evidencia && !norm(t).includes(norm(ev.evidencia).slice(0, 120))) problemas.push('la cita de prueba no aparece en la fuente');
      const cp = copiadas(c.texto, t); if (cp.length) problemas.push(`copia 8+ palabras: «${cp[0]}»`);
    }
  }
  if (problemas.length) mal++;
  filas.push(`${problemas.length ? 'REVISAR' : 'ok     '}  ${c.id}  ${problemas.join(' · ')}`);
}
console.log(filas.join('\n'));
console.log(`\n${sel.length} curiosidades comprobadas${capital ? ' de ' + capital : ''}; ${mal} para revisar; ${avisos.length} descartadas por el build.`);
