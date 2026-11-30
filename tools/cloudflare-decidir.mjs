// Ocho Capitales: decide si el trabajo «cloudflare» de publicar.yml sube la web a Cloudflare Pages (escribe seguir=si|no).
// La web estática solo se vuelve a subir cuando cambia de verdad; las noticias frescas van aparte (R2, cada hora).
// - Sin los secretos de Cloudflare: no.
// - A mano (workflow_dispatch): sí.
// - Push: sí, salvo que solo cambien documentos (.md, EQUIPO/, MARKETING/…), que no salen en la web.
// - Programado: solo llega hasta aquí la lectura de las 7:00 (tools/noticias-hoy.mjs): se publica (portada, «Hoy» y agenda al día).
// - Tope: si este mes ya van TOPE despliegues (por defecto 450 de los 500 del plan gratuito, por si las subidas directas
//   cuentan), solo el diario. Si la API de Cloudflare no responde, se publica (no se bloquea por no poder contar).
import fs from 'node:fs';

const E = process.env;
const salida = (seguir, motivo) => {
  console.log(`Cloudflare: ${seguir ? 'se publica' : 'no se publica'} (${motivo})`);
  if (E.GITHUB_OUTPUT) fs.appendFileSync(E.GITHUB_OUTPUT, `seguir=${seguir ? 'si' : 'no'}\n`);
  process.exit(0);
};
const DOCS = [/\.(md|txt)$/i, /^EQUIPO\//, /^MARKETING\//, /^auditoria\//, /^graphify-out\//, /^\.claude\//, /^workers\//];

async function despliegues() {
  // despliegues de este mes y horas desde el último
  const inicio = new Date(); inicio.setUTCDate(1); inicio.setUTCHours(0, 0, 0, 0);
  let n = 0, ultimo = 0, url = '';
  for (let p = 1; p <= 30; p++) {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${E.CUENTA}/pages/projects/${E.PROYECTO || 'ocho-capitales'}/deployments?per_page=25&page=${p}`, { headers: { Authorization: 'Bearer ' + E.TOKEN } });
    if (!r.ok) throw new Error('API ' + r.status);
    const j = await r.json(); const lista = j.result || [];
    for (const d of lista) {
      const t = Date.parse(d.created_on); ultimo = Math.max(ultimo, t); if (t >= inicio) n++;
      // la dirección propia del despliegue publicado (la lista viene de más nuevo a más viejo)
      if (!url && d.environment === 'production' && d.latest_stage && d.latest_stage.status === 'success' && d.url) url = d.url;
    }
    if (lista.length < 25 || lista.some((d) => Date.parse(d.created_on) < inicio)) break;
  }
  return { n, horas: ultimo ? (Date.now() - ultimo) / 36e5 : Infinity, url };
}

async function soloDocumentos() {
  if (!E.ANTES || /^0+$/.test(E.ANTES) || !E.DESPUES) return false;
  try {
    const r = await fetch(`https://api.github.com/repos/${E.REPO}/compare/${E.ANTES}...${E.DESPUES}`, { headers: { Accept: 'application/vnd.github+json', ...(E.GH_TOKEN ? { Authorization: 'Bearer ' + E.GH_TOKEN } : {}) } });
    if (!r.ok) return false;
    const archivos = ((await r.json()).files || []).map((f) => f.filename);
    if (!archivos.length || archivos.length >= 300) return false;
    return archivos.every((f) => DOCS.some((re) => re.test(f)));
  } catch { return false; }
}

if (!E.TOKEN || !E.CUENTA) salida(false, 'faltan los secretos CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID');
if (E.EVENTO === 'workflow_dispatch' && E.ORIGEN !== 'vigia') salida(true, 'lanzado a mano');
const TOPE = +E.TOPE || 450;
let d = { n: 0, horas: Infinity, url: '' };
try { d = await despliegues(); console.log(`Este mes: ${d.n} despliegues; el último hace ${d.horas === Infinity ? '—' : d.horas.toFixed(1) + ' h'}`); }
catch (e) { console.log('::warning::No se pudieron contar los despliegues de Cloudflare: ' + e.message); }
const diario = d.horas >= 20;
// Si se cambió una variable de GitHub (p. ej. NOTICIAS_URL), la web publicada aún no la lleva: hay que volver a publicar.
// Se mira en la dirección propia del despliegue publicado (<hash>.ocho-capitales.pages.dev, de la API de Cloudflare), no en el
// dominio: así no depende de lo que haga Cloudflare con el dominio (Bot Fight Mode, reglas). Sin la API, en WEB_URL, como antes.
async function configuracionAlDia() {
  try {
    const html = await (await fetch((d.url || E.WEB_URL || 'https://ocho-capitales.pages.dev').replace(/\/?$/, '/') + 'noticias/')).text();
    return E.NOTICIAS_URL ? html.includes('OC_NOTICIAS=' + JSON.stringify(E.NOTICIAS_URL)) : !html.includes('OC_NOTICIAS=');
  } catch { return true; }
}
if (d.n < TOPE && !(await configuracionAlDia())) salida(true, 'la web publicada no lleva la configuración actual (variables de GitHub)');
if (E.EVENTO === 'schedule' || E.ORIGEN === 'vigia') {
  salida(d.n < TOPE || diario, d.n < TOPE ? 'el de cada día' : `tope de ${TOPE} al mes`);
}
if (await soloDocumentos()) salida(false, 'solo cambian documentos que no salen en la web');
if (d.n >= TOPE && !diario) { console.log(`::warning::Cloudflare: ${d.n} despliegues este mes (tope ${TOPE}); este cambio saldrá con el despliegue diario`); salida(false, 'tope del mes'); }
salida(true, 'cambio en la web');
