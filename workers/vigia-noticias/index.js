// Ocho Capitales · vigía de las noticias (Cloudflare Worker con Cron Triggers, plan gratuito).
// Pablo: una publicación al día, a las 7:00 de España, sin fallo. Los Cron Triggers son puntuales; los de GitHub, no.
// - 7:00 de Madrid: lanza «Publicar Ocho Capitales» (workflow_dispatch).
// - 7:30: si la publicación del día no está en R2, la lanza otra vez.
// - 8:30: si sigue sin estar, avisa por correo a ochocapitales@gmail.com.
// Va en UTC y por eso tiene los disparos de invierno y de verano; cada uno mira la hora de Madrid y hace lo que le toque.
// Además lanza el «Diario de las 8» de Pablo (otro repositorio), porque su aviso programado de GitHub llega con horas de retraso:
// - 7:00: lo lanza; 7:30 y 8:30: si no hay ninguna ejecución en marcha ni terminada bien desde las 7:00, lo lanza otra vez.
//   Se mira en la API de Actions y no en la página, porque GitHub Pages sirve con caché de hasta 10 minutos.
//   Va aparte: si falla, las noticias siguen igual.
// Secreto GITHUB_TOKEN: token de GitHub con permiso Actions (Read and write) en este repositorio y en diario-de-las-8 (GUIA-ALOJAMIENTO.md).
// Sin él no lanza nada, pero siguen los avisos programados de GitHub y el correo.
import { EmailMessage } from 'cloudflare:email';

const REPO = 'ssanchezz-07/ocho-capitales', NOTICIAS = 'https://datos.ochocapitales.com/news.json';
const DIARIO_REPO = 'ssanchezz-07/diario-de-las-8';
const DE = 'info@ochocapitales.com', PARA = 'ochocapitales@gmail.com';

const partes = (ms) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map((p) => [p.type, p.value]));
const dia = (p) => `${p.year}-${p.month}-${p.day}`;

async function publicadaHoy(ahora) {
  const r = await fetch(`${NOTICIAS}?c=${ahora}`);
  if (!r.ok) return { ok: false, detalle: `R2 responde ${r.status}` };
  const act = +(await r.json()).actualizado || 0, a = partes(act);
  return { ok: dia(a) === dia(partes(ahora)) && +a.hour >= 7, detalle: `última publicación: ${new Date(act).toISOString()}` };
}

async function lanzar(env) {
  if (!env.GITHUB_TOKEN) { console.log('Sin GITHUB_TOKEN: quedan los avisos de GitHub'); return 'sin GITHUB_TOKEN'; }
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/publicar.yml/dispatches`, {
    method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { origen: 'vigia' } }),
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'ocho-capitales-vigia', 'Content-Type': 'application/json' },
  });
  console.log('Lanzado:', r.status);
  // 204 con la versión de la API 2022-11-28; las versiones nuevas responden 200 con el id de la ejecución.
  return r.status === 204 || r.status === 200 ? 'lanzada' : `GitHub respondió ${r.status}`;
}

async function correo(env, asunto, texto) {
  // asunto en ASCII y cuerpo en base64 (acentos y saltos de línea sin problemas)
  const cuerpo = btoa(String.fromCharCode(...new TextEncoder().encode(texto))).match(/.{1,76}/g).join('\r\n');
  const raw = [`From: Ocho Capitales <${DE}>`, `To: ${PARA}`, `Subject: ${asunto}`,
    `Message-ID: <${crypto.randomUUID()}@ochocapitales.com>`, `Date: ${new Date().toUTCString()}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', cuerpo, ''].join('\r\n');
  await env.CORREO.send(new EmailMessage(DE, PARA, raw));
}

const cabecerasGitHub = (env) => ({ ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}), Accept: 'application/vnd.github+json', 'User-Agent': 'ocho-capitales-vigia', 'Content-Type': 'application/json' });

// ¿Hay una ejecución del Diario en marcha (de las últimas 6 horas), o una terminada bien desde las 6:55 de hoy?
// Se cuenta desde la hora del disparo, así que vale también los días del cambio de hora.
async function estadoDiario(env, ahora) {
  const p = partes(ahora), desde = ahora - (((+p.hour - 7) * 60 + +p.minute) + 5) * 60000;
  const ventana = new Date(ahora - 6 * 3600000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const r = await fetch(`https://api.github.com/repos/${DIARIO_REPO}/actions/workflows/diario.yml/runs?per_page=30&created=${encodeURIComponent('>=' + ventana)}`, { headers: cabecerasGitHub(env) });
  if (!r.ok) return { enMarcha: false, hecho: false, detalle: `GitHub responde ${r.status}` };
  const runs = (await r.json()).workflow_runs || [];
  return {
    enMarcha: runs.some((x) => x.status !== 'completed'),
    hecho: runs.some((x) => x.status === 'completed' && x.conclusion === 'success' && Date.parse(x.created_at) >= desde),
    detalle: `${runs.length} ejecuciones hoy`,
  };
}

async function lanzarDiario(env) {
  if (!env.GITHUB_TOKEN) { console.log('Diario: sin GITHUB_TOKEN'); return 'sin GITHUB_TOKEN'; }
  const r = await fetch(`https://api.github.com/repos/${DIARIO_REPO}/actions/workflows/diario.yml/dispatches`, {
    method: 'POST', body: JSON.stringify({ ref: 'main' }), headers: cabecerasGitHub(env),
  });
  console.log('Diario lanzado:', r.status);
  return r.status === 204 || r.status === 200 ? 'lanzada' : `GitHub respondió ${r.status}`;
}

async function diario(env, ahora, hm) {
  let e; try { e = await estadoDiario(env, ahora); } catch (err) { e = { enMarcha: false, hecho: false, detalle: String(err) }; }
  console.log(hm, 'Diario:', e);
  if (e.enMarcha || e.hecho) return;
  const r = await lanzarDiario(env);
  // Un correo al día como mucho, y solo si a las 7:00 GitHub dice que el token no tiene acceso al Diario (403/404).
  // Un 401 (token caducado) ya lo avisa el correo de las noticias.
  if (hm === '07:00' && /GitHub respondió 40[34]/.test(r)) await correo(env, '[Diario de las 8] El vigia no puede lanzar el Diario', `${r}. El token de GitHub del vigía necesita acceso a ${DIARIO_REPO} con Actions: Read and write (GUIA-ALOJAMIENTO.md).`);
}

const aviso = (detalle) => `A las 8:30 no está la publicación de las 7:00.\n${detalle}\n\nLa web sigue con las noticias anteriores. GitHub lo sigue reintentando durante la mañana.\nMira: https://github.com/${REPO}/actions\nReenvía este correo a la sesión de alojamiento.`;

export default {
  // Prueba del correo: solo con la variable PRUEBA_CORREO y workers.dev activados a mano; en uso normal, no responde.
  async fetch(req, env) {
    if (!env.PRUEBA_CORREO || new URL(req.url).searchParams.get('clave') !== env.PRUEBA_CORREO) return new Response('no', { status: 404 });
    try { await correo(env, '[Ocho Capitales] Prueba del vigia de noticias', 'PRUEBA (no hay que hacer nada).\n\n' + aviso('última publicación: de prueba')); return new Response('enviado'); } catch (e) { return new Response('error: ' + String(e), { status: 500 }); }
  },
  async scheduled(evento, env, ctx) {
    const ahora = evento.scheduledTime, p = partes(ahora), hm = `${p.hour}:${p.minute}`;
    if (!['07:00', '07:30', '08:30'].includes(hm)) return;
    // Las noticias y el Diario van por separado: un fallo en uno no para al otro.
    const res = await Promise.allSettled([noticias(env, ahora, hm), diario(env, ahora, hm)]);
    // Cuando ya han terminado los dos, un error de cualquiera vuelve a salir como fallo de la invocación (como antes).
    const mal = res.filter((r) => r.status === 'rejected');
    if (mal.length) throw new AggregateError(mal.map((r) => r.reason), 'vigía');
  },
};

// Lo de siempre del vigía, sin cambios: lanza, reintenta y avisa de las noticias de Ocho Capitales.
async function noticias(env, ahora, hm) {
  const lanza = async () => { const r = await lanzar(env); if (r !== 'lanzada' && r !== 'sin GITHUB_TOKEN') await correo(env, '[Ocho Capitales] El vigia no puede lanzar las noticias', `${r}. Puede que el token de GitHub haya caducado (GUIA-ALOJAMIENTO.md).`); };
  if (hm === '07:00') { await lanza(); return; }
  let estado; try { estado = await publicadaHoy(ahora); } catch (e) { estado = { ok: false, detalle: String(e) }; }
  console.log(hm, estado);
  if (estado.ok) return;
  if (hm === '07:30') { await lanza(); return; }
  await correo(env, '[Ocho Capitales] Las noticias de hoy no se han publicado', aviso(estado.detalle));
}
