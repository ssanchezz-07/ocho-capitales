// Ocho Capitales · minificado propio del JS y el CSS que se sirven (build.mjs), sin dependencias.
// - JS: quita comentarios y espacios. No renombra ni reordena nada: el código que corre es el mismo, letra a letra, salvo
//   los espacios. Los saltos de línea se quedan donde podrían importar (inserción automática de «;», `return` + salto…).
// - CSS: quita comentarios y espacios que no cuentan. Las cadenas ("…") y los url(…) se copian tal cual.
// Red: arbolesIguales() analiza el original y el minificado con el analizador de JavaScript que trae Node dentro (acorn) y
// compara los dos árboles. build.mjs solo sirve minificado lo que sale idéntico; si no, o si no se puede comprobar, sirve el original.

import { execFileSync } from 'node:child_process';

// ---------- JS ----------
// espacios y saltos de línea de JavaScript (los de fuera del ASCII, por su código: así no hay caracteres invisibles aquí)
const uc = (...x) => String.fromCharCode(...x);
const ESP = new RegExp('[\\t\\v\\f ' + uc(0xa0, 0x1680, 0x2000) + '-' + uc(0x200a, 0x202f, 0x205f, 0x3000, 0xfeff) + ']');
const SALTO = new RegExp('[\\n\\r' + uc(0x2028, 0x2029) + ']');
const esPal = (c) => c !== undefined && (/[A-Za-z0-9_$\\]/.test(c) || (c > '\x7f' && !ESP.test(c) && !SALTO.test(c)));
// tras estas palabras, «/» empieza una expresión regular; tras las demás (nombres, this, null…) es una división
const ANTES_DE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
const SIGNOS = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>'];

function trozos(src) {
  // tipos: pal (nombre o palabra clave), num, str, tpl (plantilla entera o su final), tplA (plantilla que sigue con ${), re, sig
  const t = []; let i = 0, salto = false, esp = false;
  const n = src.length, llaves = []; // 'b': llave normal; 't': la de ${ … } dentro de una plantilla
  const mete = (tipo, s) => { t.push({ tipo, s, salto, esp }); salto = false; esp = false; };
  const regexAqui = () => {
    const p = t[t.length - 1]; if (!p) return true;
    if (p.tipo === 'pal') return ANTES_DE_REGEX.has(p.s);
    if (p.tipo === 'num' || p.tipo === 'str' || p.tipo === 'tpl' || p.tipo === 're') return false;
    if (p.tipo === 'tplA') return true;
    return !(p.s === ')' || p.s === ']' || p.s === '++' || p.s === '--');
  };
  const plantilla = (ini) => { // desde justo después de ` o de }: hasta ` o ${
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i++; return ['tpl', src.slice(ini, i)]; }
      if (c === '$' && src[i + 1] === '{') { i += 2; llaves.push('t'); return ['tplA', src.slice(ini, i)]; }
      i++;
    }
    throw new Error('plantilla sin cerrar');
  };
  while (i < n) {
    const c = src[i];
    if (SALTO.test(c)) { salto = true; i++; continue; }
    if (ESP.test(c)) { esp = true; i++; continue; }
    if (c === '/' && src[i + 1] === '/') { i += 2; while (i < n && !SALTO.test(src[i])) i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const f = src.indexOf('*/', i + 2); if (f < 0) throw new Error('comentario sin cerrar');
      if ([...src.slice(i, f)].some((x) => SALTO.test(x))) salto = true; else esp = true;
      i = f + 2; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') j += src[j + 1] === '\r' && src[j + 2] === '\n' ? 2 : 1; else if (src[j] === '\n' || src[j] === '\r') throw new Error('cadena sin cerrar'); j++; }
      if (j >= n) throw new Error('cadena sin cerrar');
      mete('str', src.slice(i, j + 1)); i = j + 1; continue;
    }
    if (c === '`') { const ini = i++; const [tipo, s] = plantilla(ini); mete(tipo, s); continue; }
    if (c === '}' && llaves[llaves.length - 1] === 't') { llaves.pop(); const ini = i++; const [tipo, s] = plantilla(ini); mete(tipo, s); continue; }
    if (c === '/' && regexAqui()) {
      let j = i + 1, clase = false;
      while (j < n) {
        const d = src[j];
        if (d === '\\') { j += 2; continue; }
        if (SALTO.test(d)) throw new Error('expresión regular sin cerrar');
        if (clase) { if (d === ']') clase = false; } else if (d === '[') clase = true; else if (d === '/') break;
        j++;
      }
      j++; while (j < n && esPal(src[j])) j++; // banderas
      mete('re', src.slice(i, j)); i = j; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i;
      while (j < n) {
        const d = src[j];
        if (/[0-9A-Za-z_.$]/.test(d)) { j++; continue; }
        if ((d === '+' || d === '-') && /[eE]/.test(src[j - 1]) && !/^0[xX]/.test(src.slice(i, j))) { j++; continue; }
        break;
      }
      mete('num', src.slice(i, j)); i = j; continue;
    }
    if (esPal(c)) { let j = i; while (j < n && esPal(src[j])) j += src[j] === '\\' ? 2 : 1; mete('pal', src.slice(i, j)); i = j; continue; }
    let s = SIGNOS.find((o) => src.startsWith(o, i)) || c;
    if (s === '?.' && /[0-9]/.test(src[i + 2] || '')) s = '?'; // «a?.5:b» es una condición, no un ?.
    if (s === '{') llaves.push('b'); else if (s === '}') llaves.pop();
    mete('sig', s); i += s.length;
  }
  if (llaves.length) throw new Error('llaves sin cerrar');
  return t;
}

// ¿Puede importar el salto de línea entre a y b? Regla prudente (la de JSMin): se deja si a puede terminar una
// sentencia y b puede empezar otra. Así no cambia ni la inserción automática de «;» ni `return`/`break` + salto.
const terminaSentencia = (a) => ['pal', 'num', 'str', 'tpl', 're'].includes(a.tipo) || [')', ']', '}', '++', '--'].includes(a.s);
const empiezaSentencia = (b) => ['pal', 'num', 'str', 'tpl', 'tplA', 're'].includes(b.tipo) || '([{+-!~#@'.includes(b.s[0]);
// ¿Hace falta un espacio para que no se peguen? (dos nombres, «+ +», «/ /», «<!--»…)
function hayQueSeparar(a, b) {
  const fa = a.s[a.s.length - 1], ib = b.s[0];
  if (esPal(fa) && esPal(ib)) return true;
  if (a.tipo === 're' && esPal(ib)) return true; // /x/ in y: sin espacio, «in» serían banderas
  if (a.tipo === 'num' && ib === '.') return true; // 1 .toFixed()
  if ((fa === '+' || fa === '-') && ib === fa) return true; // a + +b, a - --b
  if (fa === '/' && (ib === '/' || ib === '*')) return true; // no abrir un comentario
  if (fa === '<' && ib === '!') return true; // <!-- (comentario HTML en un script)
  if (fa === '-' && ib === '>') return true; // -->
  return false;
}

export function minificaJs(src) {
  const t = trozos(src);
  let out = '';
  for (let k = 0; k < t.length; k++) {
    const a = t[k - 1], b = t[k];
    if (a) {
      if (b.salto && terminaSentencia(a) && empiezaSentencia(b)) out += '\n';
      else if ((b.salto || b.esp) && hayQueSeparar(a, b)) out += ' ';
    }
    out += b.s;
  }
  return out;
}

// ---------- comprobación: el mismo árbol de sintaxis ----------
// Se hace en un proceso aparte con --expose-internals, que da acceso al acorn que Node lleva dentro (lo usa su consola).
// Devuelve, para cada par [original, minificado], 'igual', 'distinto' o 'error: …'; null si no se puede comprobar.
const HIJO = `
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
const limpia = (x) => { if (Array.isArray(x)) return x.map(limpia); if (typeof x === 'bigint') return 'n' + x; if (x instanceof RegExp) return String(x);
  if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x)) if (k !== 'start' && k !== 'end' && k !== 'loc' && k !== 'range') o[k] = limpia(x[k]); return o; } return x; };
const arbol = (s) => JSON.stringify(limpia(acorn.parse(s, { ecmaVersion: 'latest', sourceType: 'script' })));
let e = ''; process.stdin.setEncoding('utf8'); process.stdin.on('data', (d) => { e += d; }).on('end', () => {
  process.stdout.write(JSON.stringify(JSON.parse(e).map(([a, b]) => { try { return arbol(a) === arbol(b) ? 'igual' : 'distinto'; } catch (x) { return 'error: ' + x.message; } })));
});`;
export function arbolesIguales(pares) {
  try { return JSON.parse(execFileSync(process.execPath, ['--expose-internals', '-e', HIJO], { input: JSON.stringify(pares), maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'ignore'] }).toString('utf8')); }
  catch { return null; }
}

// Lo que se sirve de varios JS ([[nombre, código]]): el minificado si da el mismo árbol; si no, el original, con el motivo.
export function minificaJsComprobado(archivos) {
  const res = archivos.map(([nombre, o]) => { try { return { nombre, o, m: minificaJs(o), motivo: '' }; } catch (e) { return { nombre, o, m: null, motivo: 'no se pudo minificar: ' + e.message }; } });
  const probar = res.filter((x) => x.m !== null);
  const r = probar.length ? arbolesIguales(probar.map((x) => [x.o, x.m])) : [];
  probar.forEach((x, i) => { if (!r) x.motivo = 'sin el analizador de Node para comprobarlo'; else if (r[i] !== 'igual') x.motivo = 'el árbol de sintaxis no es el mismo (' + r[i] + ')'; });
  return res.map(({ nombre, o, m, motivo }) => ({ nombre, codigo: motivo ? o : m, motivo }));
}

// ---------- CSS ----------
// Sin espacios junto a { } ; , > ~ ( ) ! ni tras «propiedad:». Se dejan los que cuentan: «a b» (descendiente), «a :hover»,
// «and (» en @media y los de calc() alrededor de + y -.
export function minificaCss(src) {
  const t = []; let i = 0; const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') { const f = src.indexOf('*/', i + 2); i = f < 0 ? n : f + 2; continue; }
    if (/\s/.test(c)) { if (t[t.length - 1] !== ' ') t.push(' '); i++; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && src[j] !== c) j += src[j] === '\\' ? 2 : 1; t.push(src.slice(i, j + 1)); i = j + 1; continue; }
    if (c === '\\') { t.push(src.slice(i, i + 2)); i += 2; continue; }
    if (/^url\(\s*[^"'\s)]/i.test(src.slice(i, i + 6))) { const f = src.indexOf(')', i), fin = f < 0 ? n : f + 1; t.push(src.slice(i, fin)); i = fin; continue; }
    t.push(c); i++;
  }
  // espacios: fuera los del principio y el final, y los que tocan un signo que no los necesita
  const PEGA_ANTES = new Set(['{', '}', ';', ',', '>', '~', ')', '!']), PEGA_DESPUES = new Set(['{', '}', ';', ',', '>', '~', '(']);
  let out = '', ultimo = '';
  for (let k = 0; k < t.length; k++) {
    const x = t[k];
    if (x !== ' ') { if (x === '}' && ultimo === ';') out = out.slice(0, -1); out += x; ultimo = x; continue; } // «;}» → «}»
    const antes = out[out.length - 1], despues = t[k + 1];
    if (antes === undefined || despues === undefined) continue;
    if (PEGA_DESPUES.has(antes) || PEGA_ANTES.has(despues)) continue;
    // «color: red» → «color:red», solo si lo de antes de «:» es un nombre de propiedad (no «a :hover» ni «li :first-child»)
    if (antes === ':' && despues !== ';' && despues !== '}' && /(?:^|[{;(])\s*-{0,2}[A-Za-z][\w-]*:$/.test(out.slice(-80))) continue;
    out += ' ';
  }
  return out;
}
