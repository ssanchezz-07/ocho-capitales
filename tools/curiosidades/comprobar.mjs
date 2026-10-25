// Comprueba las curiosidades contra sus fuentes, sin publicar nada:
//  1) que pasen la validación del build (hermandad, tipo, fuente con URL, fecha en los sucesos…);
//  2) que la fuente principal responda y contenga la cita de prueba guardada en _evidencias.json (local, no se sube);
//  3) que el texto publicado no copie 8 palabras seguidas de la fuente (el repo es público).
// Uso: node tools/curiosidades/comprobar.mjs [capital] [--sin-red]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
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
    if (r.ok && (/application\/pdf/.test(r.headers.get('content-type') || '') || /\.pdf($|\?)/i.test(url))) {
      // PDF: se pasa a texto con pdftotext (Git para Windows lo trae); sin él, queda para revisar a mano
      const tmp = path.join(os.tmpdir(), 'curio-' + Date.now() + '.pdf'); fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
      const p = spawnSync('pdftotext', ['-enc', 'UTF-8', tmp, '-'], { encoding: 'utf8' }); fs.rmSync(tmp, { force: true });
      return p.status === 0 ? { ok: true, pdf: true, html: p.stdout } : { ok: false, status: 'PDF sin pdftotext', html: '' };
    }
    return { ok: r.ok, status: r.status, html: r.ok ? await r.text() : '' };
  } catch (e) { return { ok: false, status: e.name === 'AbortError' ? 'tiempo' : e.message, html: '' }; } finally { clearTimeout(t); }
}

const { lista, avisos } = cargar(DIR, HERM);
for (const a of avisos) console.log('DESCARTADA  ' + a);
const sel = lista.filter((c) => !capital || c.ciudad === capital);
let mal = 0; const filas = [];
for (const c of sel) {
  const ev = EVID[c.id] || {};
  const problemas = [];
  if (!ev.evidencia) problemas.push('sin cita de prueba en _evidencias.json');
  if (!sinRed) {
    // Se leen todas las fuentes: la cita tiene que estar en alguna y el texto no puede copiar de ninguna
    const leidas = [];
    for (const f of c.fuentes) {
      const r = await leer(f.url);
      if (r.ok) leidas.push(norm(r.pdf ? r.html : texto(r.html)));
      else if (!ev.revisado) problemas.push(`no responde (${r.status}) ${f.url}`);
    }
    // La cita puede venir recortada con «[...]»: cada trozo de 3 palabras o más tiene que estar en la misma página
    const trozos = String(ev.evidencia || '').split(/\[\s*(?:\.\.\.|…)\s*\]|\.\.\.|…/).map(norm).filter((x) => x.split(' ').length >= 3);
    if (trozos.length && !ev.revisado && !leidas.some((t) => trozos.every((x) => t.includes(x)))) problemas.push(leidas.length ? 'la cita de prueba no aparece en ninguna fuente' : 'ninguna fuente se pudo leer: revisar a mano');
    for (const t of leidas) { const cp = ev.copia_ok ? [] : copiadas(c.texto, t); if (cp.length) { problemas.push(`copia 8+ palabras: «${cp[0]}»`); break; } }
  }
  if (problemas.length) mal++;
  filas.push(`${problemas.length ? 'REVISAR' : 'ok     '}  ${c.id}  ${problemas.join(' · ')}`);
}
console.log(filas.join('\n'));
console.log(`\n${sel.length} curiosidades comprobadas${capital ? ' de ' + capital : ''}; ${mal} para revisar; ${avisos.length} descartadas por el build.`);
