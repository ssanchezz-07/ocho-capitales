/* Ocho Capitales · erCuñao: asistente SIN IA que contesta con la base de datos del portal.
   - data/cunao.json (se carga al abrir la hoja): jornadas, hermandades, titulares y autores, bandas, imagineros y resumen de recorridos.
   - data/cunao/<ciudad>.json (a demanda): itinerario completo, historia, pasos, marchas dedicadas y últimas noticias.
   El motor (crearMotor) es puro: recibe texto y devuelve una respuesta estructurada. La interfaz la pinta.
   En Node se expone con module.exports para las pruebas (scripts/probar-cunao.mjs). */
(function (raiz) {
  'use strict';

  // ================= utilidades de texto =================
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  const stem = (t) => (t.length > 5 && /[nrld]es$/.test(t) ? t.slice(0, -2) : t.length > 5 && /ces$/.test(t) ? t.slice(0, -3) + 'z' : t.length > 4 && /s$/.test(t) ? t.slice(0, -1) : t);
  const toks = (s) => norm(s).split(' ').filter(Boolean);
  const fon = (s) => String(s).replace(/ll/g, 'y').replace(/z/g, 's').replace(/c([ei])/g, 's$1').replace(/(^|\s)h/g, '$1');
  const set = (s) => new Set(s.split(/\s+/).filter(Boolean));
  function distancia(a, b, max) {
    // Damerau-Levenshtein (transposiciones incluidas) con corte temprano
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let min = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur.push(v); if (v < min) min = v;
      }
      if (min > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // lugares que vienen en mayúsculas del PDF del itinerario («CAMPANA» → «Campana»)
  const bonito = (s) => (s && s === s.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(s) ? s.toLowerCase().replace(/(^|[\s(«-])([a-záéíóúñ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(De|Del|La|Las|Los|El|Y)\b/g, (m) => m.toLowerCase()) : s);
  const lista = (l, y) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ' + (y || 'y') + ' ' + l[l.length - 1]);

  // ================= vocabulario =================
  const STOP = set('a al algo alguna alguno ahi alli aqui ante antes asi aun bueno cada como con contra cual cuales cualquier cuando cuanto cuanta cuantos cuantas de del desde dime dimelo donde dos el ella ellos en entre era es esa ese eso esta estan este esto estos estas fue ha han hasta hay la las le les lo los me mi mis mucho muy mas ni no nos o os otra otro otras otros para pero poco por porque pues que q quien quienes se sea segun ser si sin sobre son su sus tambien tan te tiene tienen toda todas todo todos tu tus u un una unas uno unos usted vale y ya yo oye oiga cunao ercunao hola buenas gracias favor porfa sabes sabe saber decir dices dice puedes puede podrias quiero quisiera necesito busco buscar conocer contar cuentame cuenta mira vamos venga hermandad hermandades cofradia cofradias procesion procesiones procesiona semana santa santo santos ciudad capital capitales ano anos proxima proximo ultimo ultimas ver veo verla verlo verlas verlos ir voy van va hacer hace hacen tengo tienes algun ningun saldra saldran sabeis va mejor');
  const GENERICO = set('nuestro nuestra padre senor senora santisimo santisima stmo sma ntro ntra nstra maria jesus cristo virgen dios hijo madre san real ilustre venerable fervorosa pontificia hdad sacramental nazareno nazarenos archicofradia primitiva');
  const CLAVE = set('hora horas ora horario horarios sale salen salir salida salidas sali entra entran entrada entrar recoge recogida recogen encierro vuelve regresa termina acaba pasa pasan pasar paso pasos trono tronos recorrido recorridos itinerario itinerarios ruta calle calles carrera oficial catedral campana tribuna sede templo iglesia parroquia capilla banda bandas musica toca tocan acompana acompanan acompanamiento cornetas tambores agrupacion musical marcha marchas suena suenan dedicada dedicadas imaginero imagineros talla tallo tallaron autor autora escultor esculpio hizo hicieron historia fundacion fundada fundo origen web pagina noticias noticia novedades cerca mapa ubicacion misterio palio costaleros costalero portadores titulares titular imagen imagenes dia dias jornada fecha falta faltan queda quedan obras obra hoy manana pasado ayer noche tarde ahora llega llegan cuantas cuantos siguiente habito habitos tunica tunicas capirote capirotes antifaz cingulo cinturon esparto capa visten vestidos color colores compuso compusieron compuesto compositor compositora compositores repertorio telefono movil whatsapp correo email interpreta interpretan primera primero primeras ultima ultimo ultimas temprano pronto antes despues partir orden nombre oficial completo agenda calendario extraordinaria extraordinarias besamanos besapies culto cultos triduo quinario septenario novena traslado concierto pregon');
  const DIA_FRASES = [
    ['viernes de dolores', 'Viernes de Dolores'], ['sabado de pasion', 'Sábado de Pasión'], ['visperas', 'Vísperas'],
    ['domingo de ramos', 'Domingo de Ramos'], ['ramos', 'Domingo de Ramos'], ['lunes santo', 'Lunes Santo'], ['lunes', 'Lunes Santo'],
    ['martes santo', 'Martes Santo'], ['martes', 'Martes Santo'], ['miercoles santo', 'Miércoles Santo'], ['miercoles', 'Miércoles Santo'],
    ['jueves santo', 'Jueves Santo'], ['jueves', 'Jueves Santo'], ['madrugada', 'Madrugá'], ['madruga', 'Madrugá'],
    ['viernes santo', 'Viernes Santo'], ['domingo de resurreccion', 'Domingo de Resurrección'], ['domingo de pascua', 'Domingo de Resurrección'], ['pascua', 'Domingo de Resurrección'],
    ['viernes', 'Viernes Santo'], ['sabado santo', 'Sábado Santo'], ['sabado', 'Sábado Santo'], ['domingo', 'Domingo de Ramos'],
  ];
  const DIA_PAL = set('viernes dolores sabado pasion visperas domingo ramos lunes martes miercoles jueves madrugada madruga resurreccion pascua');
  // grupos: una jornada «canónica» incluye las variantes que usan algunas ciudades
  const GRUPO = { 'Jueves Santo': ['Jueves Santo', 'Jueves Santo y Madrugada'], 'Madrugá': ['Madrugá', 'Jueves Santo y Madrugada'], 'Viernes de Dolores': ['Viernes de Dolores', 'Vísperas'], 'Vísperas': ['Viernes de Dolores', 'Sábado de Pasión', 'Vísperas'] };
  const grupo = (d) => GRUPO[d] || [d];
  const GENTILICIO = [['sevillan', 'sevilla'], ['malaguen', 'malaga'], ['granadin', 'granada'], ['cordobes', 'cordoba'], ['gaditan', 'cadiz'], ['onubense', 'huelva'], ['almeriense', 'almeria'], ['jiennense', 'jaen'], ['jaenero', 'jaen']];
  // sinónimos y jerga cofrade: se aplican sobre el texto normalizado antes de buscar
  const SINONIMOS = [
    [/\bhombres? de trono\b|\bportadores\b/g, 'costaleros'], [/\btronos?\b/g, 'paso'], [/\bla madruga(da)?\b/g, 'madruga'],
    [/\bque (hora|ora) es la salida\b/g, 'a que hora sale'], [/\b(hora|ora) de salida\b/g, 'a que hora sale'], [/\bora\b/g, 'hora'],
    [/\bcofrade?ria\b/g, 'cofradia'], [/\bprocesiona(n)?\b/g, 'sale$1'], [/\bq\b/g, 'que'], [/\bxq\b|\bpq\b/g, 'porque'],
    [/\bbcyt\b|\bbct\b|\bcctt\b|\bcc tt\b|\bbcct\b/g, 'banda cornetas tambores'], [/\bam\b(?= )/g, 'agrupacion musical'], [/\bbm\b|\bbb mm\b/g, 'banda de musica'], [/\bsemana mayor\b/g, 'semana santa'],
    [/\bcruz de guia\b/g, 'salida'], [/\bc oficial\b/g, 'carrera oficial'], [/\bmadrugada del viernes\b/g, 'madruga'], [/\bnazarenitos?\b/g, 'nazarenos'], [/\bmusicas\b/g, 'musica'],
    [/\bque (marchas|marcha) (suena|suenan|lleva|llevan)\b/g, 'que marchas toca'],
  ];
  // Andaluz escrito y abreviaturas: solo palabras cortas que no admiten otra lectura (las largas las arregla «corrige» con variantes)
  const ANDALUZ = { izo: 'hizo', iso: 'hizo', oy: 'hoy', ay: 'hay', ai: 'hay', ar: 'al', er: 'el', ande: 'donde', aonde: 'donde', onde: 'donde', ond: 'donde', dnd: 'donde', dond: 'donde', pa: 'para', pal: 'para el', quie: 'quien', kien: 'quien', qien: 'quien', ke: 'que', k: 'que', kual: 'cual', ql: 'cual', tb: 'tambien', tmb: 'tambien', tbn: 'tambien', aki: 'aqui', cdo: 'cuando', qdo: 'cuando', kndo: 'cuando', hra: 'hora', hr: 'hora', ola: 'hola', mu: 'muy', na: 'nada', toa: 'toda', aque: 'a que', enque: 'en que', porque: 'porque', xa: 'para', ehta: 'esta', ehte: 'este', cuantah: 'cuantas', ma: 'mas', nah: 'nada', d: 'de', dl: 'del', x: 'por', ntra: 'nuestra', ntro: 'nuestro', sra: 'senora', sr: 'senor', stmo: 'santisimo', sma: 'santisima', hdad: 'hermandad', cofr: 'cofradia', sto: 'santo', sta: 'santa', ss: 'semana santa', madruga: 'madruga', madrugao: 'madrugada', manana: 'manana', mañana: 'manana' };
  // Variantes de pronunciación: seseo y ceceo, yeísmo, b/v, h muda, «-ao» por «-ado», la «d» final que se come
  const VARIANTES = [[/y/g, 'll'], [/ll/g, 'y'], [/s/g, 'z'], [/z/g, 's'], [/s(?=[ei])/g, 'c'], [/c(?=[ei])/g, 's'], [/j/g, 'g'], [/g(?=[ei])/g, 'j'], [/b/g, 'v'], [/v/g, 'b'], [/h/g, ''], [/^(?=[aeiou])/g, 'h'], [/ao$/g, 'ado'], [/ia$/g, 'ida'], [/io$/g, 'ido'], [/a$/g, 'ada'], [/([aeiu])$/g, '$1d'], [/r$/g, 'l'], [/l$/g, 'r'], [/s$/g, ''], [/([aeiou])$/g, '$1s'], [/k/g, 'c'], [/k/g, 'qu'], [/x/g, 'ch'], [/i/g, 'y'], [/rr/g, 'r'], [/([aeiou])r(?=[aeiou])/g, '$1rr']];
  // Formación musical nombrada en la pregunta («marchas de cornetas») → código del índice de marchas
  const FORMACION = [[/\bcornetas?\b|\btambores\b/, 'CT', 'de cornetas y tambores'], [/\bagrupacion(es)? musical(es)?\b|\bagrupacion\b/, 'AM', 'de agrupación musical'], [/\bbandas? de musica\b/, 'BM', 'de banda de música'], [/\bcapillas? musical(es)?\b|\bcapilla\b/, 'CM', 'de capilla musical']];
  const NOMBRE_FORM = { BM: 'banda de música', CT: 'cornetas y tambores', AM: 'agrupación musical', CM: 'capilla musical' };
  const ARTIC = set('el la los las un una al a del de y en o');
  // apodos que no están en el nombre de la ficha (solo los que no admiten duda)
  const APODOS = [['senor de sevilla', 'el-gran-poder-sevilla'], ['los armaos', 'la-macarena-sevilla'], ['la esperanza macarena', 'la-macarena-sevilla']];
  // artículo de los nombres cortos de hermandad que no lo llevan escrito
  const SIN_ART = /^(san |santa (?!cena)|jesus|maria|nuestr[oa] |padre |montesion|montserrat|bellavista|pino montano|medinaceli|mena\b|lagrimas|ecce mater|pasion y muerte|bendicion y esperanza)/;
  const FEM = set('sangre merced paz fe luz cruz salud mar vera');
  const MASC_A = set('via dia');
  const MASC_AS = set('servitas');
  const RE_MARIANA = /^(maria|nuestra senora|ntra|virgen|santa maria|madre de dios|la virgen|dolorosa)|dolorosa|^(la )?(soledad|esperanza|amargura|angustias|dolores|piedad|estrella|paz)\b/;

  // ================= motor =================
  function crearMotor(D, op) {
    op = op || {};
    const BASE = op.base || '/';
    const azar = op.azar || ((l) => l[Math.floor(Math.random() * l.length)]);
    const minAhora = op.minAhora || (() => { if (op.horaAhora) return op.horaAhora() * 60; const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).format(new Date()).split(':'); return +f[0] * 60 + +f[1]; });
    const hoyISO = op.hoy || ((mas) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(Date.now() + (mas || 0) * 864e5)));
    const horaAhora = op.horaAhora || (() => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
    const preferida = op.preferida || (() => null), pagina = op.pagina || (() => null);
    const CIUDADES = {}; // datos por capital cargados a demanda
    const H = D.hermandades, N = H.length, POR_SLUG = new Map(H.map((h) => [h.s, h]));
    const CAPN = new Map(D.capitales.map((c) => [c[0], c[1]]));
    const nombreCiudad = (s) => CAPN.get(s) || s;
    const ctx = { herm: null, ciudad: null, dia: null, intent: null, pend: null, modo: null, imag: null, banda: null };

    // ---- índice de hermandades (IDF) ----
    const df = new Map(), IDX = [];
    const limpiaTok = (l) => l.filter((t) => t.length > 1 && !STOP.has(t) && !GENERICO.has(t)).map(stem);
    for (const h of H) {
      const sinApodo = h.n.replace(/\(.*?\)|«.*?»/g, ' ');
      const apodos = (h.n.match(/\((.*?)\)|«(.*?)»/g) || []).map((x) => norm(x)).filter((x) => x.length > 3);
      const F = new Set(limpiaTok(toks(h.n + ' ' + h.s.replace(/-/g, ' ')).filter((t) => t !== h.c)));
      const M = new Set(limpiaTok(toks(h.t.map((t) => t[0]).join(' '))));
      const W = new Set(limpiaTok(toks(h.se)));
      const full = norm(sinApodo), core = full.replace(/^(la|el|los|las) /, '');
      const frases = [full, core].concat(apodos, apodos.map((a) => a.replace(/^(la|el|los|las) /, ''))).filter((f, i, a) => f.length >= 4 && a.indexOf(f) === i);
      IDX.push({ h, F, M, W, frases, nombre: new Set([full, core]) });
      for (const t of new Set([...F, ...M, ...W])) df.set(t, (df.get(t) || 0) + 1);
    }
    const idf = (t) => Math.log(N / (df.get(t) || N));
    for (const a of APODOS) { const x = IDX.find((i) => i.h.s === a[1]); if (x) x.frases.push(a[0]); }
    // ---- imagineros y bandas ----
    const I = D.I || [], B = D.B || [];
    const PAL_BANDA = set('banda bandas cornetas tambores musica agrupacion musical asociacion sociedad filarmonica juvenil cultural nuestra senora santisimo santisima cristo padre jesus maria san santa ntra sra de del la las los y municipal');
    const mkIdx = (lista, f, quitar) => { const d = new Map(); const ix = lista.map((x) => { const s = new Set(toks(f(x)).filter((t) => t.length > 2 && !STOP.has(t) && !(quitar && quitar.has(t))).map(stem)); s.forEach((t) => d.set(t, (d.get(t) || 0) + 1)); return s; }); return { ix, d, n: lista.length }; };
    const IIX = mkIdx(I, (x) => x[1]), BIX = mkIdx(B, (x) => x[1], PAL_BANDA);
    // ---- vocabulario para corregir erratas ----
    const VOCAB = new Map(); // palabra normalizada → frecuencia
    const anota = (s) => toks(s).forEach((t) => { if (t.length >= 4) VOCAB.set(t, (VOCAB.get(t) || 0) + 1); });
    H.forEach((h) => { anota(h.n); anota(h.t.map((t) => t[0]).join(' ')); anota(h.se); });
    I.forEach((x) => anota(x[1])); B.forEach((x) => anota(x[1])); D.capitales.forEach((c) => anota(c[1]));
    [...CLAVE, ...DIA_PAL].forEach((t) => { if (t.length >= 4) VOCAB.set(t, (VOCAB.get(t) || 0) + 50); });
    // los meses, para que el corrector no los cambie por otra palabra («marzo» → «mario», «junio» → «junto»)
    'enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre'.split(' ').forEach((t) => VOCAB.set(t, 60));
    const VOC = [...VOCAB.keys()];
    const conocida = (t) => t.length < 4 || /\d/.test(t) || STOP.has(t) || GENERICO.has(t) || VOCAB.has(t) || VOCAB.has(stem(t)) || STOP.has(stem(t));
    // una o dos variantes de pronunciación que den una palabra conocida («tayo» → «tallo», «esperansa» → «esperanza», «sebiya» → «sevilla»)
    const exacta = (v) => VOCAB.has(v) || STOP.has(v) || VOCAB.has(stem(v));
    function variantes(t) {
      const out = [];
      for (const [re, x] of VARIANTES) { re.lastIndex = 0; let m; const rr = new RegExp(re.source, 'g'); while ((m = rr.exec(t))) { out.push(t.slice(0, m.index) + x.replace(/\$(\d)/g, (z, k) => m[+k] || '') + t.slice(m.index + m[0].length)); if (!m[0].length) rr.lastIndex++; } }
      return out.filter((v, i) => v !== t && out.indexOf(v) === i);
    }
    function porVariante(t) {
      if (t.length < 3 || /\d/.test(t)) return null;
      const v1 = variantes(t), peso = (v) => (VOCAB.get(v) || VOCAB.get(stem(v)) || 1);
      let ok = v1.filter(exacta);
      if (!ok.length && t.length >= 5) { const v2 = []; v1.forEach((v) => variantes(v).forEach((w) => { if (w !== t && exacta(w)) v2.push(w); })); ok = v2; }
      return ok.length ? ok.sort((a, b) => peso(b) - peso(a))[0] : null;
    }
    function corrige(t) {
      if (conocida(t)) return t;
      const pv = porVariante(t); if (pv) return pv;
      const max = t.length >= 8 ? 2 : 1; let mejor = null, md = max + 1, mf = 0;
      for (const v of VOC) {
        if (v[0] !== t[0] || Math.abs(v.length - t.length) > max) continue;
        const d = distancia(t, v, max);
        if (d < md || (d === md && VOCAB.get(v) > mf)) { md = d; mejor = v; mf = VOCAB.get(v); }
      }
      return md <= max ? mejor : t;
    }

    // ---- fechas y jornadas ----
    const ORDEN = D.dias || [];
    const masDias = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
    const fechaLarga = (iso) => new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso + 'T00:00:00Z'));
    const fechaCorta = (iso) => new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(new Date(iso + 'T00:00:00Z'));
    // «desde Basílica de…» → «desde la Basílica de…»
    const conArt = (s) => (/^(iglesia|bas[ií]lica|parroquia|capilla|ermita|catedral|casa|colegiata|real parroquia|santa iglesia|insigne)/i.test(s) ? 'la ' : /^(convento|santuario|oratorio|templo|monasterio|colegio|real santuario|antiguo)/i.test(s) ? 'el ' : '') + s;
    const diasHasta = (iso) => Math.round((Date.parse(iso) - Date.parse(hoyISO(0))) / 864e5);
    // «hoy», «mañana, domingo 15 de noviembre», «este sábado 14 de noviembre» o «el sábado 5 de diciembre»
    const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const cuandoEx = (iso) => { const n = diasHasta(iso), w = SEMANA[new Date(iso + 'T12:00:00Z').getUTCDay()]; return n <= 0 ? 'hoy, ' + w + ' ' + fechaCorta(iso) + ',' : n === 1 ? 'mañana, ' + w + ' ' + fechaCorta(iso) + ',' : (n < 7 ? 'este ' : 'el ') + w + ' ' + fechaCorta(iso); };
    const CANON = ['Viernes de Dolores', 'Sábado de Pasión', 'Domingo de Ramos', 'Lunes Santo', 'Martes Santo', 'Miércoles Santo', 'Jueves Santo', 'Madrugá', 'Viernes Santo', 'Sábado Santo', 'Domingo de Resurrección'];
    function jornadaDeFecha(iso) {
      const l = CANON.filter((d) => D.fechas[d] === iso);
      if (l.length > 1) return horaAhora() < 7 && l.indexOf('Madrugá') >= 0 ? 'Madrugá' : l.filter((d) => d !== 'Madrugá')[0];
      return l[0] || null;
    }
    // fecha de una jornada dicha como se dice: la Madrugá es «la noche del 25 al 26 de marzo»
    const diaDe = (iso) => +iso.slice(8, 10);
    function cuandoCae(d, larga) {
      const f = D.fechas[d]; if (!f) return '';
      // Cádiz y Córdoba juntan el Jueves Santo y la Madrugada: su fecha es el jueves, y la noche sigue hasta el viernes
      if (d === 'Jueves Santo y Madrugada') { const v = masDias(f, 1); return 'el ' + (larga ? fechaLarga(f) : fechaCorta(f)) + ' (y la noche del ' + diaDe(f) + ' al ' + diaDe(v) + ')'; }
      if (d === 'Madrugá') { const v = masDias(f, -1); return 'la noche del ' + diaDe(v) + (v.slice(5, 7) === f.slice(5, 7) ? '' : ' de ' + fechaCorta(v).replace(/^\d+ de /, '')) + ' al ' + (larga ? fechaLarga(f) : fechaCorta(f)); }
      return 'el ' + (larga ? fechaLarga(f) : fechaCorta(f));
    }
    const delDia = (d) => (d === 'Madrugá' ? 'de la Madrugá' : 'del ' + d);
    const art = (d) => (d === 'Madrugá' ? 'la Madrugá' : d === 'Vísperas' ? 'en las Vísperas' : d === 'Jueves Santo y Madrugada' ? 'el Jueves Santo (y la Madrugada)' : /^Hermandades/.test(d) ? 'en ' + d.toLowerCase() : 'el ' + d);
    const minutos = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); if (!m) return null; const v = +m[1] * 60 + +m[2]; return v < 360 ? v + 1440 : v; };

    // ---- enlaces ----
    const L = {
      herm: (h) => BASE + 'hermandad/' + h.s + '/', banda: (s) => BASE + 'banda/' + s + '/', imag: (s) => BASE + 'imaginero/' + s + '/', marcha: (s) => BASE + 'marcha/' + s + '/',
      capital: (c) => BASE + 'semana-santa/' + c + '/', noticias: (c) => BASE + 'noticias/?ciudad=' + c, buscar: (q) => BASE + 'buscar/?q=' + encodeURIComponent(q),
      calle: (c, d) => BASE + 'en-la-calle/' + c + '/' + (d ? '?dia=' + encodeURIComponent(diaEnCiudad(c, d)) : ''),
      seguir: (h) => BASE + 'en-la-calle/' + h.c + '/?dia=' + encodeURIComponent(diaEnCiudad(h.c, h.d)) + '&h=' + encodeURIComponent(h.s),
      // el plano de una salida extraordinaria, con su pestaña («14 nov · Pasión»); sin ella, el plano de la ciudad
      extra: (c, etq) => BASE + 'en-la-calle/' + c + '/' + (etq ? '?dia=' + encodeURIComponent(etq) : ''),
      compositor: (s) => BASE + 'compositor/' + s + '/', marchas: () => BASE + 'marchas/',
      // «Sugerir»: el formulario de Colabora con la pregunta ya escrita (y la hermandad, si la hay)
      sugerir: (q, h) => BASE + 'colabora/?texto=' + encodeURIComponent(('Pregunta a erCuñao: ' + String(q || '')).slice(0, 400)) + (h ? '&nombre=' + encodeURIComponent(h.n + ' (' + nombreCiudad(h.c) + ')') + '&capital=' + h.c : ''),
    };
    // nombre exacto de la jornada tal como lo usa esa ciudad (p. ej. «Jueves Santo y Madrugada»)
    function diaEnCiudad(c, d) { const g = grupo(d); if (H.some((h) => h.c === c && h.d === d)) return d; const o = H.find((h) => h.c === c && g.indexOf(h.d) >= 0); return o ? o.d : d; }

    // ---- respuesta ----
    function Resp() { return { partes: [], texto: '', enlaces: [], chips: [], necesita: null, accion: null, foto: null }; }
    const P = (r, x) => { r.partes.push({ t: 'p', x }); return r; };
    const LI = (r, items) => { r.partes.push({ t: 'lista', items }); return r; };
    const A = (r, l) => { l = l.filter(Boolean); if (l.length) r.partes.push({ t: 'acc', l }); return r; };
    const C = (r, l) => { r.chips = l.filter(Boolean).map((x) => (Array.isArray(x) ? x : [x, x])); return r; };
    function cerrar(r) {
      r.partes.forEach((p) => { if (p.t === 'p') p.x = p.x.replace(/\bde El /g, 'del ').replace(/\ba El /g, 'al '); });
      r.texto = r.partes.map((p) => (p.t === 'p' ? p.x : p.t === 'lista' ? p.items.map((i) => i.x + (i.sub ? ' · ' + i.sub : '')).join('\n') : p.t === 'tl' ? p.l.map((x) => x.e + ' · ' + (x.ex ? '' : '≈ ') + x.t + (x.l ? ' · ' + x.l : '')).join('\n') : '')).join('\n');
      r.enlaces = [].concat(...r.partes.filter((p) => p.t === 'acc').map((p) => p.l), ...r.partes.filter((p) => p.t === 'lista').map((p) => p.items.filter((i) => i.href).map((i) => [i.x, i.href])));
      return r;
    }
    const necesita = (c) => { const r = Resp(); r.necesita = [c]; return r; };
    const necesitaVarios = (l) => { const r = Resp(); r.necesita = l; return r; };
    // palabras de la propia pregunta que no cuentan como título de marcha
    const PAL_PREG = set('marcha marchas compuso compusieron compositor compositora autor autora quien hizo escribio escribieron toca tocan banda dedicada dedicadas cornetas tambores agrupacion musical musica capilla procesional');
    const tengoCiudad = (c) => !!CIUDADES[c];

    // ================= comprensión =================
    function entender(raw) {
      let n = norm(raw);
      // habla andaluza y abreviaturas de móvil, palabra a palabra («ande», «ar», «er», «q», «pa»)
      n = n.split(' ').map((t) => (Object.prototype.hasOwnProperty.call(ANDALUZ, t) ? ANDALUZ[t] : t)).join(' ');
      n = n.replace(/\bpor (?:que|q) hora\b/g, 'a que hora').replace(/\b(la )?roldana\b/g, 'luisa roldan');
      const rawA = n;
      for (const [re, x] of SINONIMOS) n = n.replace(re, x);
      const nLugar = n;
      // erratas: palabra a palabra contra el vocabulario del portal
      n = n.split(' ').map(corrige).join(' ');
      const e = { raw, rawA, t: n, usadas: new Set() };
      // ciudad (nombre o gentilicio)
      for (const [s, nom] of D.capitales) { const k = norm(nom); if (new RegExp('\\b' + k + '\\b').test(n)) { e.ciudad = s; e.usadas.add(k); } }
      if (!e.ciudad) for (const [g, s] of GENTILICIO) { const m = new RegExp('\\b(' + g + '\\w*)').exec(n); if (m) { e.ciudad = s; e.usadas.add(m[1]); } }
      // jornada (frase o relativa)
      let m;
      const sinFranja = n.replace(/\b(por|de) la manana\b|\besta manana\b/g, ' ');
      if (/\bpasado manana\b/.test(n)) e.diaRel = 2; else if (/\bmanana\b/.test(sinFranja)) e.diaRel = 1; else if (/\b(hoy|ahora|esta noche|esta tarde|esta manana|ahora mismo)\b/.test(n)) e.diaRel = 0; else if (/\bayer\b/.test(n)) e.diaRel = -1;
      // fecha con día y mes («el domingo 8 de noviembre»): manda sobre el nombre del día
      const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
      if ((m = /\b(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/.exec(n))) {
        const hoy = hoyISO(0), mes = Math.max(MESES.indexOf(m[2]), m[2] === 'setiembre' ? 8 : -1) + 1, d = +m[1];
        let y = +hoy.slice(0, 4); const iso = (yy) => yy + '-' + String(mes).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        if (iso(y) < hoy) y++;
        if (d >= 1 && d <= 31) { e.fechaISO = iso(y); delete e.diaRel; }
      }
      if (/\b(el|al) dia siguiente\b|\bel siguiente\b|\bdespues\b/.test(n)) e.diaSig = true;
      // sin la jornada, el texto no casa con una hermandad del mismo nombre («el Sábado de Pasión» no es la hermandad de Pasión)
      for (const [f, d] of DIA_FRASES) if ((m = new RegExp('\\b' + f + '\\b').exec(f === 'domingo' ? n.replace(/\bsanto domingo\b/g, '              ') : n))) { if (e.fechaISO && f.indexOf(' ') < 0) { e.usadas.add(f); break; } e.dia = d; f.split(' ').forEach((w) => e.usadas.add(w)); if (f.indexOf(' ') > 0) e.tSinDia = n.replace(m[0], ' ').replace(/\s+/g, ' ').trim(); break; }
      // el «domingo» a secas, con resurrección delante, es el de Pascua
      if (e.dia === 'Domingo de Ramos' && /\bresurreccion\b/.test(n) && !/\bramos\b/.test(n)) e.dia = 'Domingo de Resurrección';
      e.intent = intencion(n);
      // franja horaria: «antes de las 19:00», «después de las 8 de la tarde», «entre las 17 y las 19», «por la mañana»
      const hm = (h, mi, fr) => { let x = +h; if (x > 24 || (mi && +mi > 59)) return null; if (fr && /tarde|noche/.test(fr) && x < 12) x += 12; return x * 60 + (+mi || 0); };
      if ((m = /\bentre las? (\d{1,2})(?: (\d{2}))?(?: (?:h|horas))? y las? (\d{1,2})(?: (\d{2}))?(?: (?:h|horas))?(?: de la (manana|tarde|noche))?/.exec(n))) { e.desde = hm(m[1], m[2], m[5]); e.hasta = hm(m[3], m[4], m[5]); }
      else {
        if ((m = /\b(?:antes de|hasta) las? (\d{1,2})(?: (\d{2}))?(?: (?:h|horas))?(?: de la (manana|tarde|noche))?/.exec(n))) e.hasta = hm(m[1], m[2], m[3]);
        if ((m = /\b(?:despues de|a partir de|desde) las? (\d{1,2})(?: (\d{2}))?(?: (?:h|horas))?(?: de la (manana|tarde|noche))?/.exec(n))) e.desde = hm(m[1], m[2], m[3]);
      }
      if (e.desde == null && e.hasta == null && (m = /\b(por la|esta) (manana|tarde|noche)\b/.exec(n))) { if (m[2] === 'manana') { e.desde = 360; e.hasta = 14 * 60; } else if (m[2] === 'tarde') { e.desde = 14 * 60; e.hasta = 21 * 60; } else e.desde = 21 * 60; e.franja = m[1] + ' ' + (m[2] === 'manana' ? 'mañana' : m[2]); }
      if (e.desde != null || e.hasta != null) e.tFiltro = true;
      for (const [re, k, txt] of FORMACION) if (re.test(n)) { e.form = k; e.formTxt = txt; break; }
      e.toks = n.split(' ').filter((t) => t && !e.usadas.has(t) && !CLAVE.has(t));
      e.toksB = n.split(' ').filter((t) => t && !e.usadas.has(t));
      // segmento de lugar: «pasa por X», «llega a X»
      const pmEn = (x) => /\b(?:pasa|pasan|pasara|llega|llegan|esta|estara)\s+(?:por|a|en)\s+(?!donde\b)(.+)$/.exec(x) || /\b(?:ver(?:la|lo|las|los)?|veo)\s+(?:por|en)\s+(?!donde\b)(.+)$/.exec(x);
      // «¿a qué hora llega la Esperanza de Triana a la Campana?»: el lugar va tras el nombre, después de «a»
      const porX = (x) => /\bpor\s+(?!donde\b)((?:la |el |los |las )?(?:calle |plaza |avenida |avda )?\w+(?: \w+){0,5})$/.exec(x) || /\b(?:llega|llegan|llegara)\b.*?\sa\s+(?!que\b)((?:la |el |los |las )?\w+(?: \w+){0,4})$/.exec(x);
      const sinFr = (x) => x.replace(/\s*\b(?:por la|esta|de la|a la) (?:manana|tarde|noche|madrugada)\b/g, '').trim();
      const nL0 = sinFr(nLugar), n0 = sinFr(n);
      const pm0 = pmEn(nL0) || porX(nL0), pm = pmEn(n0) || porX(n0);
      e.lugarC = pm0 ? pm0[1] : pm ? pm[1] : null;
      if (pm) e.antesLugar = n0.slice(0, pm.index + pm[0].length - pm[1].length).trim();
      if (e.lugarC && (['hora', 'cuando', 'cerca', 'pasapor', 'agenda'].indexOf(e.intent) >= 0 || (['autor', 'imaginero', 'info', null].indexOf(e.intent) >= 0 && !/\b(quien|de quien|tallo|hizo|imaginero|autor|escultor)\b/.test(e.antesLugar || ''))) && /\b(pasa|pasan|pasara|llega|llegan)\b.*\bpor\b/.test(nLugar) && e.intent !== 'carrera' && !/\b(carrera|tribuna)\b/.test(e.lugarC || '')) e.intent = 'pasapor';
      if (pm && (e.intent === 'pasapor' || e.intent === 'hora' || e.intent === 'cerca')) { e.lugar = pm0 ? pm0[1] : pm[1]; if (e.intent !== 'pasapor') e.intent = 'pasapor'; }
      return e;
    }
    function intencion(n) {
      const T = (re) => re.test(n);
      // el tiempo (la lluvia): no lo sabe, y lo dice («hará» se corrige a «hora»: por eso «que tiempo hora»)
      if (T(/\b(que tiempo (hace|hara|hora|va a hacer)|el tiempo (que hara|que hora|para)|va a llover|lluvia|llueve|llovera|lloviendo|prevision del tiempo|meteorolog\w*|aemet)\b/)) return 'tiempo';
      if (T(/^(hola|buenas|buenos dias|buenas tardes|buenas noches|que pasa|que tal|ey|hey|saludos|ole)\b/) && n.split(' ').length < 5) return 'hola';
      if (T(/\b(gracias|grasias|genial|perfecto|estupendo|ole tu|muy bien)\b/) && n.split(' ').length < 6) return 'gracias';
      if (T(/\b(juego|juegos|jugar|juguemos|partida|partidita|trivial|reto (de hoy|diario)|me aburro|aburrido|que hago mientras|mientras espero|echamos una)\b/) && !T(/\b(sale|salen|hora)\b/)) return 'juegos';
      if (T(/\b(quien eres|que eres|como te llamas|eres una? (ia|robot|bot|maquina))\b/)) return 'quien';
      if (T(/\b(que sabes( hacer)?|que puedes hacer|ayuda|ayudame|como funciona|que te puedo preguntar)\b/) || (T(/\binstrucciones\b/) && n.split(' ').length <= 3)) return 'ayuda';
      if (T(/\b(error|errores|equivocad\w*|sugerencia|sugerir|corregir|avisar de|aviso|un dato (esta )?mal|esta mal|falta (un|una|informacion|algo|el|la)\b|tengo una idea|enviar una sugerencia)/) && !T(/cuanto falta/)) return 'sugerencia';
      if (T(/\bquien (lo |la |los |las |le )?(tallo|talla|esculpio|realizo|labro)\b|\b(quien es|cual es) el (imaginero|escultor|autor) del?\b|\bde quien es (la imagen|el cristo|la virgen)\b/)) return 'autor';
      if (T(/\b(carrera oficial|tribuna)\b/) && T(/\b(llega|llegan|pasa|pasan|entra|entran|hora|cuando)\b/)) return 'carrera';
      if (T(/\b(extraordinari\w*|besamanos|besapies|via ?crucis|triduo|quinario|septenario|novena|traslados?|conciertos?|pregon|cartel|agenda|esta semana|este mes|proxim[oa]s? (dias|semanas|actos|cultos|salidas|procesiones)|cultos?)\b/) && !T(/\b(fin de semana|finde)\b/)) return 'agenda';
      if (T(/\b(cuanto|cuantos dias|cuantas semanas) (falta|faltan|queda|quedan)\b|\bcuenta atras\b|\bcuando (es|empieza|cae|sera|son|llega)\b(?!.*\b(sale|salen|pasa|entra)\b)|\bque (fecha|dia) (es|cae|empieza)\b|\ben que fecha\b/)) return 'falta';
      if (T(/\b(fin de semana|finde)\b/)) return 'finde';
      if (T(/\b(una|otra|alguna) curiosidad\b|\bdato curioso\b|\bsorprendeme\b|\bcuentame algo\b/)) return 'curiosidad';
      if (T(/\bmas (antigua|antiguas|antiguo|vieja|viejas)\b|\bla primera (en fundarse|fundada)\b/)) return 'antigua';
      if (T(/\bcuant[oa]s (nazarenos|costaleros|hermanos|penitentes|musicos|cirios|personas|kilos|metros|varales)\b|\b(numero|cantidad) de (nazarenos|costaleros|hermanos|penitentes)\b|\bcuanto (pesa|mide|cuesta)\b|\b(telefono|telefonos|movil|whatsapp|correo|email|e mail)\b|\b(quien es|quienes son|como se llama|como se llaman|nombre del?|quien lleva|quien manda)\b.*\b(capataz|capataces|contraguia|contraguias|mayordomo|hermano mayor|vestidor|vestidora|camarera|diputado mayor)\b/)) return 'sinDato';
      if (T(/\bcuant[oa] (dura|tarda|esta en la calle)\b|\bcuantas horas\b|\bcuanto tiempo\b|\bduracion\b/)) return 'duracion';
      if (T(/\b(noticias?|novedad(es)?|actualidad|ultima hora|que se sabe|que ha pasado hoy|que ha pasado esta semana|que hay de nuevo)\b/) && !/\bpasado manana\b/.test(n)) return 'noticias';
      if (T(/\bnombre (oficial|completo|entero|largo)\b|\bcomo se llama (oficialmente|entera|completa|de verdad)\b|\btitulo (oficial|completo)\b/)) return 'oficial';
      if (T(/\b(compuso|compusieron|ha compuesto|han compuesto|compositor\w*|escribio la marcha)\b|\bmarcha\b.*\b(autor|quien (la |lo )?(hizo|escribio))\b|\b(autor|quien (la |lo )?(hizo|escribio)) de la marcha\b|\bde quien es la marcha\b|\bmarcha\b.+\b(de quien es|quien (la |lo )?(compuso|hizo|escribio))$/)) return 'compositor';
      if (T(/\bmarchas?\b.*\b(toca|tocan|tocaba|tocara|interpreta\w*)\b|\brepertorio\b|^(y )?que (toca|tocan)\b/)) return 'repertorio';
      if (T(/\b(habito|habitos|tunica|tunicas|capirote|capirotes|antifaz|antifaces|cingulo|cinturon|esparto|como (visten|van vestidos|se visten|van los nazarenos)|nazarenos? (visten|llevan|van)|de que color|color(es)? de (la|las|los|el|su|sus)? ?(tunica|habito|nazareno|capirote))\b/)) return 'habito';
      if (T(/\b(orden de (paso|salida)|en que orden|en que (lugar|puesto|posicion) (sale|va)|(la |el |cual es la |cual es el |quien es la |quien sale )?(primera|primero|ultima|ultimo) (cofradia|hermandad|procesion|que sale|en salir|en entrar|en recogerse|de la semana|del dia)|cual sale (antes|primero|despues|ultima|ultimo|mas tarde|mas temprano)|sale (mas tarde|mas temprano|mas pronto)|quien (abre|cierra) la semana)\b/)) return 'orden';
      if (T(/\b(cuant[ao]s) (hermandades|hermandad|cofradias|salen|hay|tiene|procesiones|pasos salen)\b|\bnumero de (hermandades|cofradias)\b/)) return 'cuantas';
      if (T(/\b(quien es|quien era|quien fue|biografia|obras de|que obras|obra de|que (ha )?(tallado|hecho)|que hizo|que tallo)\b/) && !T(/\bquien (lo |la |le )?(tallo|hizo|esculpio)\b/)) return 'imaginero';
      if (T(/\b(quien (lo |la |los |las |le )?(tallo|hizo|talla|esculpio|realizo|labro)|autor|autora|imaginer\w*|escultor\w*|tallad\w*|talla de|tallo|de quien es)\b/)) return 'autor';
      if (T(/\bmarchas?\b|\bdedicad\w*\b|\bque (suena|suenan)\b/)) return 'marchas';
      if (T(/\b(banda|bandas|musica|acompan\w*|toca|tocan|cornetas|tambores|agrupacion musical|capilla musical|banda de musica)\b/)) return 'banda';
      if (T(/^(y )?(por )?donde (pasa|pasan|pasara|pasaran|va a pasar|discurre)\b(?!.*\b(por|ahora)\b)/)) return 'recorrido';
      if (T(/\b(cerca de mi|cerca|donde (la |lo |las |los )?(puedo )?(ver|veo|verla|verlo|pillo|pillarla)|por donde va|donde va|por donde van|donde van|donde andan|donde estan ahora|donde esta ahora|mapa|en la calle|ubicacion|localiza\w*|en directo|en vivo)\b/)) return 'cerca';
      if (T(/\b(recorrido|recorridos|itinerario|itinerarios|ruta|por donde (pasa|pasara|discurre|transcurre|va a pasar|pasan)|que calles|por que calles)\b/)) return 'recorrido';
      if (T(/\b(carrera oficial|catedral|estacion de penitencia|tribuna)\b/)) return 'carrera';
      if (T(/\b(pasa|pasan|pasara|llega|llegan)\b.*\b(por|a)\b(?! donde)|\bcuando (pasa|llega|esta) (por|en)\b/)) return 'pasapor';
      if (T(/\bla campana\b/)) return 'carrera';
      if (T(/\b(entra|entran|entrada|recogida|se recoge|recoge|encierro|vuelve|regresa|termina|acaba)\b/)) return 'entrada';
      if (T(/\b(que dia sale|que dia salen|que jornada|cuando sale|cuando salen|que dia procesiona)\b/)) return 'cuando';
      if (T(/\b(a que hora|que hora|hora|horario|horas)\b/)) return 'hora';
      if (T(/\b(sede|donde (esta|tiene|se encuentra|reside|para)|templo|iglesia|parroquia|capilla|basilica|de donde sale|desde donde sale|donde sale)\b/)) return 'sede';
      if (T(/\b(historia|fundad\w*|fundacion|se fundo|antigu\w*|origen|curiosidad\w*|anecdota)\b/)) return 'historia';
      if (T(/\b(cuantos pasos|que pasos|misterio|palio|paso|pasos|costaler\w*|varal\w*)\b/)) return 'pasos';
      if (T(/\b(web|pagina|internet|contacto)\b/)) return 'web';
      if (T(/\b(titulares|titular|que imagenes|imagenes|que (cristo|virgen|cristos|virgenes)|quien sale)\b/)) return 'titulares';
      if (T(/\b(que (sale|salen|hay|procesiona)|quienes salen|quien sale|salen|cofradias|hermandades|procesiones|programa)\b/)) return 'lista';
      return null;
    }
    // hermandades candidatas con su puntuación
    function buscarHerm(e, opts) {
      opts = opts || {};
      const q = (opts.toks || e.toks).filter((t) => t.length > 1 && !STOP.has(t) && !GENERICO.has(t)).map(stem);
      const dias = e.dia ? grupo(e.dia) : null;
      const puntua = (filtroCiudad) => {
        const out = [];
        for (const x of IDX) {
          if (filtroCiudad && x.h.c !== filtroCiudad) continue;
          let s = 0, frase = null; const usadas = [];
          for (const t of new Set(q)) { const w = x.F.has(t) ? 1 : x.M.has(t) ? 0.7 : x.W.has(t) ? 0.35 : 0; if (w) { s += w * idf(t); usadas.push(t); } }
          for (const f of x.frases) if (new RegExp('(^| )' + f + '( |$)').test(e.tSinDia != null ? e.tSinDia : e.t)) { s += f.indexOf(' ') > 0 && APODOS.some((a) => a[0] === f) ? 8 : x.nombre.has(f) ? 5 : 4; frase = f; break; }
          if (s <= 0) continue;
          // la que casa con todas las palabras de la pregunta («el Cristo de las Tres Caídas de Triana»: su titular y su nombre) gana a
          // la que solo casa con parte, aunque sea por su nombre (las Tres Caídas de Huelva)
          const qs = [...new Set(q)]; if (qs.length >= 3 && usadas.length === qs.length) s += 5;
          if (dias && (dias.indexOf(x.h.d) >= 0 || (x.h.x || []).some((v) => dias.indexOf(v[0]) >= 0))) s += 1;
          if (!filtroCiudad && ctx.ciudad === x.h.c) s += 0.4;
          else if (!filtroCiudad && pagina() === x.h.c) s += 0.3;
          out.push({ h: x.h, s, usadas, frase });
        }
        return out.filter((r) => r.s >= 2.2).sort((a, b) => b.s - a.s);
      };
      let res = e.ciudad ? puntua(e.ciudad) : puntua(null);
      if (!res.length && e.ciudad) {
        const deC = IDX.filter((x) => x.h.c === e.ciudad), cn = norm(nombreCiudad(e.ciudad));
        const pal = [...new Set((e.tSinDia != null ? e.tSinDia : e.t).split(' ').filter((t) => t.length > 3 && !STOP.has(t) && t !== cn).map(stem))];
        for (const nomT of [(x) => new Set(toks(x.h.n).map(stem)), (x) => new Set(toks(x.h.n + ' ' + x.h.t.map((t) => t[0]).join(' ')).map(stem))]) {
          const enNombres = new Set(); deC.forEach((x) => nomT(x).forEach((t) => enNombres.add(t)));
          const q2 = pal.filter((t) => enNombres.has(t)); if (!q2.length) continue;
          const hit = deC.filter((x) => { const n_ = nomT(x); return q2.every((t) => n_.has(t)); });
          if (hit.length) { res = hit.map((x) => ({ h: x.h, s: 2.2 + (nomT(x).size === q2.length ? 1 : 0), usadas: q2, frase: null })).sort((a, b) => b.s - a.s); break; }
        }
      }
      if (!res.length && e.ciudad) { const f = puntua(null); return { lista: [], fuera: f.length ? f.filter((x) => x.s >= f[0].s - 0.9).slice(0, 4) : null }; }
      if (!res.length) return { lista: [] };
      const top = res[0].s, cerca = res.filter((r) => r.s >= top - 0.9);
      if (cerca.length > 1 && !e.ciudad) {
        // empate entre ciudades: manda la del contexto o la preferida del visitante
        for (const c of [ctx.ciudad, pagina(), preferida()]) { const en = cerca.filter((r) => r.h.c === c); if (c && en.length === 1) return { lista: res, elegida: en[0] }; }
      }
      return { lista: res, elegida: cerca.length === 1 ? res[0] : null, dudas: cerca.length > 1 ? cerca.slice(0, 8) : null };
    }
    function buscarEn(ix, e, minimo) {
      const q = (ix === BIX && e.toksB ? e.toksB : e.toks).filter((t) => t.length > 2 && !STOP.has(t)).map(stem);
      const res = ix.ix.map((s, i) => { let p = 0, k = 0; for (const t of new Set(q)) if (s.has(t)) { p += Math.log(ix.n / ix.d.get(t)) + 1; k++; } return { i, p, k }; }).filter((r) => r.k && r.p >= minimo).sort((a, b) => b.p - a.p || b.k - a.k || ix.ix[a.i].size - ix.ix[b.i].size);
      return res;
    }

    // ================= respuestas =================
    const PREF = ['', '', 'Apunta, cuñao: ', 'Esa me la sé: ', 'Facilito: '];
    const horaTxt = (t, exacta) => (exacta ? 'a las ' : 'hacia las ') + t;
    // Sin hora oficial, la primera hora del itinerario es la salida de la cofradía solo si el itinerario no trae aparte la cruz de
    // guía: con h.rk «palio» o «paso», es la salida de ese paso, y la cruz de guía sale antes. No se da como la hora de salida de la
    // hermandad (revisión del 30-nov: en Huelva, «El Cautivo sale a las 16:10» era la salida del palio; la cruz sale a las 15:30).
    const pasoAparte = (h) => !h.h && !!h.r && !!h.rk && h.rk !== 'cruz de guía';
    const elPaso = (h) => (h.rk === 'palio' ? 'el palio' : 'el paso');
    function salidaTxt(h) {
      if (h.h) return horaTxt(h.h, true);
      if (h.r && !pasoAparte(h)) return horaTxt(h.r[0], h.r[1]);
      return '';
    }
    // La salida en una línea de tiempo: salida, carrera oficial, Catedral (si el itinerario la trae aparte) y entrada, con su
    // hora y del mismo programa. Lo que falta no se pinta; si las horas no cuadran (la entrada antes que la salida), no se pinta nada.
    // «Iglesia de San Agustín (Centro Histórico)» → «San Agustín»: lo justo para la línea de tiempo
    const lugarCorto = (t) => String(t || '').split(';')[0].replace(/\s*\([^)]*\)/g, '').replace(/^((real|santa|insigne|pontificia|antigua) )*(iglesia|parroquia|bas[ií]lica( menor)?|capilla|ermita|convento|santuario|colegiata|monasterio|oratorio|templo)( parroquial| conventual)?( de los| de las| de la| del| de) /i, '').trim();
    // de qué es cada hora. h.rk solo existe si la fuente lo distingue (Córdoba: cruz de guía; Sevilla, Huelva y Jaén: palio o paso con
    // un tramo aparte de la cruz de guía). La segunda salida (del palio o del paso) solo se da si cuadra con la de la cruz de guía:
    // después de ella, antes de que la cruz llegue a la carrera oficial, y con su paso por la carrera después del de la cruz (si no,
    // el tramo de la fuente puede ser de otra hermandad, como pasa en algunos del programa de Canal Sur).
    const relH = (h, t) => { const a = minutos(h.h), b = minutos(t); return a == null || b == null ? null : (b - a + 1440) % 1440; };
    // Las horas exactas del horario oficial (Huelva: el Consejo da la salida de la cruz de guía y la del último paso) no se comprueban: son
    // de la fuente oficial y de esa hermandad. Con la regla de arriba, La Santa Cruz (paso cinco minutos después que la cruz) y El Calvario
    // (palio a las 21:25, la cruz en la carrera a las 21:20) salían como «no cuadran» (revisión de datos del 1-dic, ronda 4).
    const horasOficiales = (h) => !!(h.r && h.r[1] && /^Horario oficial /.test(h.rf || ''));
    function coherente(h) {
      if (!h.rk || h.rk === 'cruz de guía' || !h.h || !h.r) return false;
      if (horasOficiales(h)) return true;
      const s = relH(h, h.r[0]), c = h.hc ? relH(h, h.hc) : null;
      if (s == null || s < 10 || (c != null ? s >= c : s > 300)) return false;
      if (c != null && h.r[5]) { const pc = relH(h, h.r[5]); if (pc == null || pc < c + 10) return false; }
      return true;
    }
    // «según el programa de Canal Sur»; si la fuente no es un programa, entre comillas: «según "Horarios e itinerarios…"» (auditoría del 10-nov)
    // (Huelva, desde el 1-dic: «Horario oficial 2026 del Consejo…» → «según el horario oficial 2026 del Consejo…»)
    // sin nombrar la fuente (regla de Pablo, 9-dic-2026): se dice de qué tipo es, no de quién
    const segun = (fu) => (!fu ? '' : /^Horario oficial /.test(fu) ? 'según el horario oficial' : 'según el programa publicado');
    // lo mismo para las extraordinarias: «según la web oficial de la Archicofradía…»; un medio, tal cual: «según «Diario Sur»»
    const segunEx = (fu) => (!fu ? '' : /^web oficial /i.test(fu) ? 'según la web oficial de la hermandad' : 'según lo publicado');
    const deItin = (h) => (h.rk === 'cruz de guía' ? 'cruz de guía' : coherente(h) ? h.rk : null);
    function lineaTiempo(h) {
      const r_ = h.r || [], l = [];
      const sal = h.h ? [h.h, 1, 'cruz de guía'] : r_[0] ? [r_[0], r_[1], deItin(h)] : null; if (!sal) return null;
      l.push({ e: 'Salida', t: sal[0], ex: !!sal[1], l: lugarCorto(h.se), de: sal[2] });
      const co = h.hc ? [h.hc, 1, h.lc || '', 'cruz de guía'] : r_[4] && r_[5] ? [r_[5], r_[6], r_[4], deItin(h)] : null; if (co) { const lc = lugarCorto(bonito(co[2] || '')).replace(/^carrera( oficial)?[\s:,-]*/i, ''); l.push({ e: 'Carrera oficial', t: co[0], ex: !!co[1], l: lc, de: co[3] }); }
      if (r_[7] && r_[8] && !(h.lc && /catedral/i.test(h.lc))) l.push({ e: 'Catedral', t: r_[8], ex: !!r_[9], l: '', de: deItin(h) });
      if (r_[2]) l.push({ e: 'Entrada', t: r_[2], ex: !!r_[3], l: '', de: deItin(h) });
      if (l.length < 2 || l.some((x) => minutos(x.t) == null)) return null;
      const ini = minutos(l[0].t); l.forEach((x) => { x.m = minutos(x.t) < ini ? minutos(x.t) + 1440 : minutos(x.t); });
      for (let i = 1; i < l.length; i++) if (l[i].m < l[i - 1].m) return null;
      if (l[l.length - 1].m - l[0].m > 20 * 60) return null;
      // la nota dice de qué es cada hora («Salida y carrera oficial: la cruz de guía; entrada: el palio»), para no confundirlas con las del recorrido
      // (solo si se sabe de qué es cada una: con h.rk y, si mezcla cruz de guía y palio, con las dos salidas coherentes; si no, neutra)
      const sabe = h.rk && l.every((x) => x.de);
      const grupos = []; if (sabe) l.forEach((x) => { const g = grupos.find((y) => y.de === x.de); if (g) g.e.push(x.e.toLowerCase()); else grupos.push({ de: x.de, e: [x.e.toLowerCase()] }); });
      const deDe = (d) => (d === 'cruz de guía' ? 'de la cruz de guía' : 'del ' + d);
      const deTxt = !sabe ? 'Horas del programa de ' + (D.anio - 1) : grupos.length === 1 ? 'Horas ' + deDe(grupos[0].de) + ', del programa de ' + (D.anio - 1) : grupos.map((g, i) => (i ? lista(g.e) : cap1(lista(g.e))) + ', ' + deDe(g.de)).join('; ') + '. Programa de ' + (D.anio - 1);
      return { t: 'tl', l: l.map((x) => ({ e: x.e, t: x.t, ex: x.ex, l: x.l })), nota: deTxt + (l.some((x) => !x.ex) ? '; «≈», aproximada' : '') + '.' };
    }
    function chipsHerm(h, actual) {
      const c = [['¿Por dónde pasa?', 'recorrido'], ['¿Qué banda lleva?', 'banda'], ['¿Quién talló sus imágenes?', 'autor'], ['¿Dónde la veo?', 'cerca'], ['¿A qué hora sale?', 'hora'], ['¿Y su historia?', 'historia']]
        .filter((x) => x[1] !== actual && !(x[1] === 'banda' && !h.b && !h.mu) && !((x[1] === 'recorrido' || x[1] === 'cerca') && !h.r)).slice(0, 3).map((x) => x[0]);
      return c;
    }
    // Nombre con su artículo y su preposición: «del Cautivo», «de la Esperanza de Triana», «al Cachorro», «de San Bernardo»
    function articulo(h) {
      const m = /^(El|La|Los|Las) /.exec(h.n); if (m) return [m[1].toLowerCase(), h.n.slice(m[0].length)];
      const k = norm(h.n); if (SIN_ART.test(k) || h.s === 'pasion-sevilla') return ['', h.n];
      const w = k.split(' '), p = /^(dos|tres|cuatro|cinco|siete)$/.test(w[0]) && w[1] ? w[1] : w[0];
      if (/s$/.test(p) && !/^(jesus|cristus)$/.test(p)) return [/as$/.test(p) && !MASC_AS.has(p) ? 'las' : 'los', h.n];
      return [(/(a|ion|dad|tud|umbre)$/.test(p) || FEM.has(p)) && !MASC_A.has(p) ? 'la' : 'el', h.n];
    }
    function nom(h, prep) {
      const [a, n] = articulo(h), P_ = (prep || '').toLowerCase();
      const t = P_ === 'de' && a === 'el' ? 'del ' + n : P_ === 'a' && a === 'el' ? 'al ' + n : (P_ ? P_ + ' ' : '') + (a ? a + ' ' : '') + n;
      return prep && prep[0] !== prep[0].toLowerCase() ? cap1(t) : t;
    }
    function cabecera(h, prep) { return nom(h, prep) + ' (' + nombreCiudad(h.c) + ')'; }
    const Cab = (h) => cap1(cabecera(h));
    // el verbo concuerda con el nombre: «el Cautivo sale», «los Gitanos salen»
    const V = (h, sing, plur) => (/^l[oa]s$/.test(articulo(h)[0]) ? plur : sing);
    // «Apunta, cuñao: el Cautivo…» (tras los dos puntos, en minúscula)
    const conPref = (h) => { const p = azar(PREF); return p ? p + cabecera(h) : Cab(h); };
    function enlacesHerm(h, conMapa) {
      return [['Ver la ficha', L.herm(h)], conMapa && D.mapa.indexOf(h.c) >= 0 && h.r ? ['Verla en el mapa', L.calle(h.c, h.d)] : null];
    }
    // «¿cuántos nazarenos (o costaleros) lleva?»: se contesta con la cifra de la ficha, si la tiene
    const RE_CUANTOS = /\b(cuant[oa]s|numero de|cantidad de) (nazarenos|penitentes|cirios|personas|costaleros)\b/;
    function respHerm(h, intent, e) {
      const r = Resp(), c = nombreCiudad(h.c);
      const catedral = intent === 'carrera' && /\b(catedral|sicb|s i c b|estacion de penitencia)\b/.test((e && e.t) || '');
      const req = ['recorrido', 'pasapor', 'historia', 'pasos', 'marchas', 'habito', 'oficial', 'agenda'].indexOf(intent) >= 0 || catedral || (intent === 'sinDato' && RE_CUANTOS.test((e && e.t) || ''));
      if (req && !tengoCiudad(h.c)) return necesita(h.c);
      const CD = CIUDADES[h.c];
      ctx.herm = h.s; ctx.ciudad = h.c; ctx.intent = intent; ctx.pend = null;
      r.ia = { h: [h.s] };
      // la tarjeta de la respuesta: su miniatura (la misma de la web), su nombre y su ficha
      if (h.im) r.foto = { src: h.im, foco: h.fo || '', dip: !!h.iw, nombre: h.n, sub: c + ' · ' + h.d, href: L.herm(h) };
      const sal = salidaTxt(h);
      const mismoDia = () => H.filter((x) => x.c === h.c && x.d === h.d).sort((a, b) => (a.o || 99) - (b.o || 99));
      switch (intent) {
        case 'habito': {
          const ha = (CD.ha || {})[h.s] || ['', ''], fu = null; // sin enlace a la fuente: va en la ficha (regla de Pablo, 9-dic-2026)
          if (ha[0]) { P(r, 'Hábito de los nazarenos ' + cabecera(h, 'de') + ':'); P(r, ha[0]); }
          else { P(r, 'Del hábito ' + cabecera(h, 'de') + ' no tengo la descripción oficial, y no me la voy a inventar.' + (fu ? ' Viene en la fuente oficial de la hermandad, que te dejo aquí.' : '') + ' Si la conoces, mándamela con su fuente.'); r.flojo = true; A(r, [fu, ['Ver la ficha', L.herm(h)], ['Sugerir', L.sugerir(e.raw || '', h)]]); break; }
          A(r, [['Ver la ficha', L.herm(h)], fu]); break;
        }
        case 'oficial': {
          const on = (CD.on || {})[h.s];
          P(r, on ? 'El nombre oficial ' + cabecera(h, 'de') + ' es: ' + on + '.' : '' + cabecera(h, 'De') + ' no tengo el nombre oficial completo.');
          A(r, [['Ver la ficha', L.herm(h)]]); break;
        }
        case 'duracion': {
          if (h.r) {
            // si las horas del recorrido son del palio (o del paso), no se dan como la salida de la cofradía (auditoría del 10-nov):
            // con las dos salidas coherentes, se cuenta desde la cruz de guía (oficial) hasta que se recoge el palio (estimación)
            const co = coherente(h), k = h.rk && h.rk !== 'cruz de guía' ? h.rk : null;
            const ini = minutos(co ? h.h : h.r[0]); let fin = minutos(h.r[2]); if (fin < ini) fin += 1440; const d = fin - ini;
            const dur = ' unas ' + Math.floor(d / 60) + ' h' + (d % 60 ? ' y ' + (d % 60) + ' min' : '') + ' en la calle';
            // (con la entrada exacta del horario oficial, sin «hacia» ni «estimación»)
            const ofiE = horasOficiales(h) && !!h.r[3];
            if (d > 0 && co) P(r, Cab(h) + V(h, ' está', ' están') + dur + ': la cruz de guía sale a las ' + h.h + ' (hora oficial) y ' + (k === 'palio' ? 'el palio' : 'el paso') + ' se recoge ' + (ofiE ? 'a las ' : 'hacia las ') + h.r[2] + ', ' + (segun(h.rf) || 'según los programas de los medios') + (ofiE ? '.' : ' (es una estimación).'));
            // horas del palio que no cuadran con la cruz de guía (el tramo puede ser de otra hermandad): no se saca duración de ellas
            else if (k) { P(r, cap1(cabecera(h, 'de')) + ' no te puedo decir cuánto está en la calle: ' + (h.h ? 'la salida oficial, la de la cruz de guía, es a las ' + h.h + ', y las horas de recogida que tengo son ' + (k === 'palio' ? 'del palio' : 'del paso') + ' y no cuadran con ella.' : 'las horas que tengo son ' + (k === 'palio' ? 'del palio' : 'del paso') + ' y no sé a qué hora sale la cruz de guía.')); r.flojo = true; }
            else if (d > 0) P(r, Cab(h) + V(h, ' está', ' están') + dur + ': ' + V(h, 'sale ', 'salen ') + horaTxt(h.r[0], h.r[1]) + V(h, ' y se recoge ', ' y se recogen ') + horaTxt(h.r[2], h.r[3]) + ' (itinerario ' + (D.anio - 1) + ').');
            else P(r, 'Con el itinerario que tengo no me salen las cuentas de cuánto está en la calle ' + cabecera(h) + '.');
          } else { P(r, 'No tengo la hora de recogida ' + cabecera(h, 'de') + ', así que no sé cuánto está en la calle.' + (sal ? ' Sale ' + art(h.d) + ' ' + sal + '.' : '')); r.flojo = true; }
          A(r, enlacesHerm(h, true)); break;
        }
        case 'orden': {
          const l = mismoDia(), i = l.indexOf(h);
          P(r, Cab(h) + V(h, ' es', ' son') + ' la ' + (i + 1) + '.ª de las ' + l.length + ' cofradías ' + delDia(h.d) + ' en ' + c + ', en el orden de paso de la jornada' + (sal ? '. Sale ' + sal : '') + '.');
          if (i > 0) P(r, 'Antes sale ' + l[i - 1].n + (l[i - 1].h ? ' (' + l[i - 1].h + ')' : '') + '.');
          if (i < l.length - 1) P(r, 'Después sale ' + l[i + 1].n + (l[i + 1].h ? ' (' + l[i + 1].h + ')' : '') + '.');
          A(r, enlacesHerm(h, true)); break;
        }
        case 'sinDato': {
          if (/\b(telefono|telefonos|movil|whatsapp|correo|email|e mail)\b/.test(e.t || '')) { P(r, 'El teléfono y el correo ' + cabecera(h, 'de') + ' no los tengo, cuñao.' + (h.w ? ' Lo que sí tengo es su web oficial, donde suelen venir:' : '')); A(r, [h.w ? [h.w.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), h.w] : null, ['Ver la ficha', L.herm(h)]]); break; }
          const cq = (e.t || '').match(RE_CUANTOS), cu = cq && (CD.cu || {})[h.s];
          if (cu && cq[2] === 'costaleros' && cu[1].length) { P(r, 'Los que llevan los pasos ' + cabecera(h, 'de') + ':'); LI(r, cu[1].map((x) => ({ x }))); A(r, [['Ver la ficha', L.herm(h)]]); break; }
          if (cu && cq[2] !== 'costaleros' && cu[0]) { P(r, 'Del cortejo ' + cabecera(h, 'de') + ' tengo esto: ' + cu[0]); A(r, [['Ver la ficha', L.herm(h)]]); break; }
          P(r, 'Ese dato ' + cabecera(h, 'de') + ' no lo tengo, cuñao, y no me lo voy a inventar. Si lo sabes con su fuente, mándamelo y lo añadimos.');
          r.flojo = true; A(r, [['Ver la ficha', L.herm(h)], ['Sugerir', L.sugerir(e.raw || '', h)]]); break;
        }
        case 'agenda': {
          const ag = (CD.ag || []).filter((x) => x[4] === h.s);
          if (ag.length) { P(r, 'Lo próximo que tengo ' + cabecera(h, 'de') + ':'); LI(r, ag.slice(0, 8).map((x) => ({ x: x[3], sub: fechaCorta(x[0]) + (x[1] ? ' · ' + x[1] : '') }))); }
          else { P(r, 'No tengo actos próximos ' + cabecera(h, 'de') + ' en la agenda.'); r.flojo = true; }
          A(r, [['Ver el calendario', BASE + 'calendario/'], ['Ver la ficha', L.herm(h)]]); break;
        }
        case 'hora': case 'cuando': {
          P(r, conPref(h) + V(h, ' sale ', ' salen ') + art(h.d) + (sal ? ' ' + sal : '') + (h.se ? ' desde ' + conArt(h.se) : '') + '.');
          if (!sal && pasoAparte(h)) P(r, 'La hora de salida de la cruz de guía aún no la tengo, y no me la voy a inventar. ' + cap1(elPaso(h)) + ' sale ' + horaTxt(h.r[0], h.r[1]) + (h.rf ? ', ' + segun(h.rf) : '') + '.');
          else if (!sal) P(r, 'La hora de salida aún no la tengo, y no me la voy a inventar.');
          else if (!h.h && h.r) P(r, 'La hora sale del itinerario de ' + (D.anio - 1) + '; cuando se publique el de ' + D.anio + ' se actualiza.');
          // la salida del palio (o del paso) no la da la fuente oficial (la nómina del Consejo solo trae la de la cruz de guía), pero sí los
          // programas de los medios: se da como estimación y con su fuente (Pablo, 9-nov: «que no sea oficial no quiere decir que esté mal»).
          // En Huelva sí la da el Consejo (horario oficial, 1-dic): con su hora exacta, ni «hacia» ni «estimación».
          if (coherente(h)) { const fu = h.rf || '', ofi = !!h.r[1] && /^Horario oficial /.test(fu); P(r, 'Esa es la hora oficial, la de la cruz de guía. ' + (deItin(h) === 'palio' ? 'El palio' : 'El paso') + ' sale ' + (ofi ? 'a las ' : 'hacia las ') + h.r[0] + ', ' + (segun(fu) || 'según los programas de los medios') + (ofi ? '.' : ' (es una estimación).')); }
          if (sal) { const tl = lineaTiempo(h); if (tl) r.partes.push(tl); }
          (h.x || []).forEach((x) => P(r, 'Además, ' + art(x[0]) + ' sale ' + (x[3] || 'una imagen') + (x[1] ? ' a las ' + x[1] : '') + (x[2] ? ' desde ' + conArt(x[2]) : '') + '.'));
          if (D.fechas[h.d]) P(r, cap1(art(h.d)) + ' de ' + D.anio + (h.d === 'Madrugá' ? ' es ' : ' cae ') + cuandoCae(h.d) + '.');
          // su próxima salida extraordinaria (itinerarios-extraordinarios.json), con sus horas y el plano de esa salida; pasada la
          // fecha ya no se dice (Pablo, 10-nov: «el bot podría indicarlo sobre la salida extraordinaria del sábado»)
          const exH = (D.ex || []).filter((x) => x[4] === h.s && x[0] >= hoyISO(0));
          exH.forEach((x) => P(r, 'Y no hace falta esperar: ' + cuandoEx(x[0]) + ' tiene ' + (/^salida extraordinaria\b/i.test(x[3]) ? 'salida extraordinaria' : '«' + x[3] + '»') + (x[1] ? ', a las ' + x[1] : '') + (x[5] ? ' desde ' + conArt(x[5]) : '') + (x[8] ? ', con la entrada a las ' + x[8] : '') + (x[10] ? ', ' + segunEx(x[10]) : '') + '.'));
          // la fuente, que se pueda abrir (va después de los enlaces de la ficha: no quita sitio a «Verla en la calle»)
          A(r, exH.map((x) => ['Verla en la calle', L.extra(x[2], x[9])]).concat(enlacesHerm(h, true))); break;
        }
        case 'sede': {
          P(r, h.se ? 'La sede ' + cabecera(h, 'de') + ' es ' + conArt(h.se) + '. De allí ' + V(h, 'sale ', 'salen ') + art(h.d) + (sal ? ' ' + sal : '') + '.' : 'No tengo apuntada la sede ' + cabecera(h, 'de') + '.');
          A(r, enlacesHerm(h, false)); break;
        }
        case 'autor': {
          const tSin = toks(e.t).filter((w) => !new Set(toks(h.n)).has(w)).join(' ');
          const sel = /\b(virgen|dolorosa|palio|maria|senora|ella)\b/.test(tSin) ? 'v' : /\b(cristo|senor|jesus|nazareno|crucificado|misterio)\b/.test(tSin) ? 'c' : null;
          const nomH = new Set(toks(h.n)), qT = new Set(toks(e.t).filter((w) => w.length > 3 && !nomH.has(w) && !STOP.has(w) && !CLAVE.has(w)));
          const porNombre = h.t.map((t) => [t, toks(t[0]).filter((w) => qT.has(w) && !GENERICO.has(w)).length]).sort((a, b) => b[1] - a[1]);
          let ts = porNombre.length && porNombre[0][1] >= 1 && (porNombre.length < 2 || porNombre[0][1] > porNombre[1][1]) ? [porNombre[0][0]] : h.t.filter((t) => !sel || (sel === 'v') === RE_MARIANA.test(norm(t[0])));
          if (!ts.length) ts = h.t;
          if (!ts.length) { P(r, 'No tengo apuntados los titulares ' + cabecera(h, 'de') + '.'); A(r, [['Ver la ficha', L.herm(h)]]); break; }
          P(r, (ts.length === 1 ? 'La imagen ' : 'Las imágenes ') + cabecera(h, 'de') + ':');
          LI(r, ts.map((t) => ({ x: t[0], sub: t[1] || 'autor sin documentar en mis datos', href: t[2] >= 0 && I[t[2]] ? L.imag(I[t[2]][0]) : '' })));
          const im = ts.find((t) => t[2] >= 0); if (im) ctx.imag = im[2];
          A(r, [['Ver la ficha', L.herm(h)], im ? ['Más de ' + I[im[2]][1], L.imag(I[im[2]][0])] : null]); break;
        }
        case 'banda': {
          if (h.b && h.b.length) {
            const pasos = h.b.filter((p) => p[1].length);
            if (pasos.length === 1 && !pasos[0][0]) P(r, cap1(cabecera(h, 'a')) + ' le pone música: ' + lista(pasos[0][1].map((i) => B[i][1])) + '.');
            else { P(r, 'La música ' + cabecera(h, 'de') + (h.ba ? ', acompañamientos de ' + h.ba : '') + ':'); LI(r, pasos.map((p) => ({ x: p[0] || 'Acompañamiento', sub: p[1].map((i) => B[i][1]).join(' · ') }))); }
            const con = [].concat(...pasos.map((p) => p[1])).filter((i) => B[i][0]);
            if (con.length) ctx.banda = con[0];
            A(r, [['Ver la ficha', L.herm(h)], con.length ? ['Ver ' + (B[con[0]][1].length > 34 ? 'la banda' : B[con[0]][1]), L.banda(B[con[0]][0])] : null]);
          } else if (h.mu) { P(r, '' + cabecera(h, 'De') + ' tengo apuntado esto: ' + h.mu); A(r, [['Ver la ficha', L.herm(h)]]); }
          else { P(r, 'No tengo el acompañamiento musical ' + cabecera(h, 'de') + '. Si lo sabes, cuéntamelo y lo añadimos.'); r.flojo = true; A(r, [['Ver la ficha', L.herm(h)], ['Sugerir', L.sugerir(e.raw || '', h)]]); C(r, chipsHerm(h, intent)); return cerrar(r); }
          break;
        }
        case 'marchas': {
          const todas = (CD.m || {})[h.s] || [], m = e.form ? todas.filter((x) => x[4] === e.form) : todas;
          if (e.form && todas.length && !m.length) P(r, 'De ' + e.formTxt.replace(/^de /, '') + ' no tengo ninguna dedicada ' + cabecera(h, 'a') + '; de otras formaciones, ' + todas.length + '.');
          if (m.length) {
            P(r, 'Marchas ' + (e.form ? e.formTxt + ' ' : '') + 'dedicadas ' + cabecera(h, 'a') + ' (' + m.length + '):');
            LI(r, m.slice(0, 8).map((x) => ({ x: '«' + x[0] + '»', sub: [x[1], x[2]].filter(Boolean).join(', '), href: x[3] ? L.marcha(x[3]) : '' })));
            if (m.length > 8) P(r, 'Y ' + (m.length - 8) + ' más en su ficha.');
          } else if (todas.length) { /* ya dicho: hay, pero de otra formación */ }
          else if (h.mu && /«/.test(h.mu)) P(r, 'Marchas dedicadas no tengo, pero de su música sé esto: ' + h.mu);
          else { P(r, 'No tengo marchas dedicadas ' + cabecera(h, 'a') + ' en mis datos. Si conoces alguna, mándamela.'); r.flojo = true; A(r, [['Ver la ficha', L.herm(h)], ['Sugerir', L.sugerir(e.raw || '', h)]]); break; }
          A(r, [['Ver la ficha', L.herm(h)]]); break;
        }
        case 'recorrido': {
          const R = CD.r[h.s];
          if (!R) { P(r, 'El itinerario ' + cabecera(h, 'de') + ' no lo tengo todavía. Sale ' + art(h.d) + (sal ? ' ' + sal : '') + (h.se ? ' desde ' + conArt(h.se) : '') + '.'); A(r, [['Ver la ficha', L.herm(h)]]); break; }
          // de qué son las horas del recorrido, solo si la fuente lo dice (h.rk); las dos salidas, solo si cuadran (coherente)
          const dosSal = coherente(h) && R.k === h.rk, kR = dosSal ? h.rk : null;
          P(r, 'Recorrido ' + cabecera(h, 'de') + ', ' + art(h.d) + ' (itinerario ' + (CD.anio || '') + (dosSal ? '). Son las horas del ' + kR + (R.f ? ' ' + segun(R.f) : '') + '; la salida oficial, la de la cruz de guía, es a las ' + h.h + (h.hc ? ' (y llega a la carrera oficial a las ' + h.hc + ')' : '') + ':' :(h.rk ? ', horas ' + (h.rk === 'cruz de guía' ? 'de la cruz de guía' : 'del ' + h.rk) : '') + '):'));
          const rr = resumirRuta(R.p);
          LI(r, rr.map((p, i) => ({ x: (kR && (i === 0 || i === rr.length - 1) && /^(salida|entrada)$/i.test(p[1] || '') ? bonito(p[1]) + ' del ' + kR : bonito(p[1])) || '—', sub: (p[2] ? '' : '≈ ') + p[0] })));
          P(r, rr.some((p) => !p[2]) ? '«≈» es hora aproximada (franja de media hora). Puede ir adelantada o retrasada.' : 'Son las horas del programa: el cortejo puede ir adelantado o retrasado.');
          if (D.mapa.indexOf(h.c) >= 0) r.mapa = { c: h.c, s: h.s, et: 'Recorrido ' + nom(h, 'de') + ' en miniatura' };
          A(r, [D.mapa.indexOf(h.c) < 0 || D.fuera ? ['Verla en el mapa', L.calle(h.c, h.d)] : ['Síguela en el plano', L.seguir(h)], ['Ver la ficha', L.herm(h)]]); break;
        }
        case 'pasapor': {
          const R = CD.r[h.s];
          if (!R) { P(r, 'No tengo el itinerario ' + cabecera(h, 'de') + ', así que no sé decirte por dónde pasa.'); break; }
          // el tramo principal, sus calles sin hora y los otros tramos de la fuente (la cruz de guía, el otro paso); gana el sitio que
          // casa con más palabras de la consulta: «¿Pasan los Judíos por Vázquez Limón?» no es su Vázquez López (revisión del 1-dic, ronda 4)
          let hits = buscarLugar(R.p, e.lugar || '', h), sinHora = buscarLugar((R.c || []).map((l) => ['', l, 0, 0]), e.lugar || '', h);
          let otro = (R.o || []).map(([k2, l2]) => [k2, buscarLugar(l2.map((x) => [x[0], x[1], x[2], 0, x[3] || 0]), e.lugar || '', h)]).filter((x) => x[1].length).sort((a, b) => b[1].s - a[1].s)[0] || null;
          const tope = Math.max(hits.length ? hits.s : 0, sinHora.length ? sinHora.s : 0, otro ? otro[1].s : 0);
          if (hits.length && hits.s < tope - 0.5) hits = [];
          if (sinHora.length && sinHora.s < tope - 0.5) sinHora = [];
          if (otro && (otro[1].s < tope - 0.5 || hits.length || sinHora.length)) otro = null;
          if (otro) {
            // Solo está en otra columna de la fuente. «El Llamador» da una calle por media hora y columna: que una calle salga en la de la
            // cruz de guía y no en la del palio no quiere decir que el palio no pase por ella, sino que a esa hora iba por otro sitio. Si el
            // itinerario oficial de la hermandad la nombra (Huelva: el del Consejo), pasa toda la cofradía. Antes se decía «El palio no pasa
            // por ahí», que ninguna fuente dice (revisión de datos del 1-dic, ronda 4).
            const [k2, l2] = otro, x = l2[0], quien = k2 === 'cruz de guía' ? 'la cruz de guía' : 'el ' + k2, prin = R.k === 'cruz de guía' ? 'la cruz de guía' : 'el ' + R.k;
            const deQuien = k2 === 'cruz de guía' ? 'de la cruz de guía' : 'del ' + k2, cuando = x[0] ? ' ' + horaTxt(x[0], x[2]) : '';
            const resto = 'el programa no da a qué hora pasa ' + prin + ' por ahí' + (k2 === 'cruz de guía' ? ' (pasa después)' : '') + '.';
            if (x[4]) P(r, 'Según el itinerario oficial de ' + (CD.anio || '') + ', ' + nom(h) + V(h, ' pasa', ' pasan') + ' por ' + bonito(x[1]) + ' (' + art(h.d) + '): toda la cofradía. ' + cap1(quien) + ' pasa' + (cuando || ' por ahí') + '; ' + resto);
            else P(r, 'Según el itinerario de ' + (CD.anio || '') + ', ' + quien + ' ' + nom(h, 'de') + ' pasa por ' + bonito(x[1]) + cuando + ' (' + art(h.d) + '). Esa es la hora ' + deQuien + '; ' + resto);
          } else if (sinHora.length) {
            P(r, 'Según el itinerario de ' + (CD.anio || '') + ', ' + nom(h) + V(h, ' pasa', ' pasan') + ' por ' + bonito(sinHora[0][1]) + ' (' + art(h.d) + '). La hora de ese punto no está publicada.');
          } else if (hits.length) {
            P(r, 'Según el itinerario de ' + (CD.anio || '') + ', ' + nom(h) + V(h, ' pasa', ' pasan') + ' por ' + bonito(hits[0][1]) + ' ' + horaTxt(hits[0][0], hits[0][2]) + (hits.length > 1 ? V(h, ' y vuelve a pasar ', ' y vuelven a pasar ') + hits.slice(1, 3).map((x) => horaTxt(x[0], x[2])).join(' y ') : '') + ' (' + art(h.d) + (R.k && R.k !== 'paso' ? ', hora del ' + R.k : '') + ').');
          } else {
            P(r, 'No veo «' + (e.lugar || 'ese sitio') + '» en el itinerario ' + cabecera(h, 'de') + '. Pasa por: ' + lista(resumirRuta(R.p).map((p) => bonito(p[1])).filter(Boolean).slice(0, 8)) + '.');
          }
          if (D.mapa.indexOf(h.c) >= 0) r.mapa = { c: h.c, s: h.s, et: 'Recorrido ' + nom(h, 'de') + ' en miniatura' };
          A(r, [D.mapa.indexOf(h.c) >= 0 && !D.fuera ? ['Síguela en el plano', L.seguir(h)] : ['Verla en el mapa', L.calle(h.c, h.d)]]); break;
        }
        case 'carrera': {
          if (h.hc) P(r, Cab(h) + V(h, ' llega', ' llegan') + ' a la carrera oficial' + (h.lc ? ' (' + bonito(h.lc) + ')' : '') + ' a las ' + h.hc + ', ' + art(h.d) + ', según el horario oficial de ' + (D.anio - 1) + '.');
          else if (h.r && h.r[4]) P(r, cap1(nom(h)) + V(h, ' llega', ' llegan') + ' a ' + bonito(h.r[4]) + ' ' + horaTxt(h.r[5], h.r[6]) + ' (' + art(h.d) + ', itinerario ' + (D.anio - 1) + ').');
          else if (h.r) P(r, 'En el itinerario ' + cabecera(h, 'de') + ' no tengo marcado el paso por carrera oficial. ' + (sal ? 'Sale ' + sal + V(h, ' y se recoge ', ' y se recogen ') : cap1(elPaso(h)) + ' sale ' + horaTxt(h.r[0], h.r[1]) + ' y se recoge ') + horaTxt(h.r[2], h.r[3]) + '.');
          else P(r, 'No tengo el itinerario ' + cabecera(h, 'de') + ', así que no sé a qué hora llega a la carrera oficial.');
          // la estación de penitencia en la Catedral, si el itinerario la trae aparte de la carrera oficial (Málaga)
          if (catedral && CD && CD.r[h.s]) { const pc = CD.r[h.s].p.find((x) => /catedral|s\.? ?i\.? ?c\.? ?b|estaci[oó]n de penitencia/i.test(x[1] || '')); if (pc && !(h.lc && /catedral/i.test(h.lc))) P(r, 'Y ' + V(h, 'pasa', 'pasan') + ' por ' + bonito(pc[1]) + ' ' + horaTxt(pc[0], pc[2]) + ' (itinerario ' + (CD.anio || '') + ').'); }
          A(r, enlacesHerm(h, true)); break;
        }
        case 'entrada': {
          if (h.r) P(r, Cab(h) + V(h, ' se recoge ', ' se recogen ') + horaTxt(h.r[2], h.r[3]) + ', ' + art(h.d) + (minutos(h.r[2]) > 1440 ? ' (ya de madrugada)' : '') + '. ' + (sal ? V(h, 'Sale ', 'Salen ') + sal : cap1(elPaso(h)) + ' sale ' + horaTxt(h.r[0], h.r[1])) + '.');
          else P(r, 'La hora de entrada ' + cabecera(h, 'de') + ' no la tengo. Sale ' + art(h.d) + (sal ? ' ' + sal : '') + '.');
          A(r, enlacesHerm(h, true)); break;
        }
        case 'cerca': {
          if (D.mapa.indexOf(h.c) >= 0 && h.r) { P(r, Cab(h) + V(h, ' sale ', ' salen ') + art(h.d) + (sal ? ' ' + sal : '') + (h.se ? ' desde ' + conArt(h.se) : '') + '.'); P(r, 'En «En la calle» de ' + c + ' te marco dónde va a cada hora (es una estimación por el horario) y cómo llegar.'); A(r, [['Abrir el mapa', L.calle(h.c, h.d)], ['Ver la ficha', L.herm(h)]]); }
          else { P(r, '' + cabecera(h, 'De') + ' no tengo el recorrido en el mapa. Sale ' + art(h.d) + (sal ? ' ' + sal : '') + (h.se ? ' desde ' + conArt(h.se) : '') + '.'); A(r, [['Ver la ficha', L.herm(h)]]); }
          break;
        }
        case 'historia': {
          const hi = (CD.hi || {})[h.s];
          if (h.f) P(r, Cab(h) + '. Fundación: ' + h.f + '.');
          if (hi) { const c1 = resumen(hi, 520); P(r, c1); if (c1.length < hi.length) P(r, 'Lo demás, en su ficha.'); }
          if (!h.f && !hi) P(r, 'De la historia ' + cabecera(h, 'de') + ' no tengo nada apuntado todavía.');
          A(r, [['Ver la ficha', L.herm(h)], h.w ? ['Su web', h.w] : null]); break;
        }
        case 'pasos': {
          const pa = (CD.pa || {})[h.s];
          P(r, pa ? Cab(h) + ': ' + pa : 'De los pasos ' + cabecera(h, 'de') + ' no tengo descripción.');
          A(r, [['Ver la ficha', L.herm(h)]]); break;
        }
        case 'web': {
          if (h.w) { P(r, 'La web ' + cabecera(h, 'de') + ':'); A(r, [[h.w.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), h.w], ['Ver la ficha', L.herm(h)]]); }
          else { P(r, 'No tengo la web ' + cabecera(h, 'de') + '.'); A(r, [['Ver la ficha', L.herm(h)]]); }
          break;
        }
        case 'titulares': {
          P(r, h.t.length ? 'Titulares ' + cabecera(h, 'de') + ': ' + lista(h.t.map((t) => t[0])) + '.' : 'No tengo los titulares ' + cabecera(h, 'de') + '.');
          A(r, [['Ver la ficha', L.herm(h)]]); break;
        }
        default: {
          ctx.intent = 'info';
          // pregunta que no he entendido sobre una hermandad que sí conozco («¿por qué le llaman el Abuelo?»): respuesta floja
          if (e && e.intent == null && e.toks) { const x = IDX.find((i) => i.h.s === h.s), nom = new Set([...x.F, ...x.M, ...x.W]); if (e.toks.filter((t) => t.length > 3 && !STOP.has(t) && !GENERICO.has(t) && !nom.has(stem(t)) && t !== h.c).length >= 2) r.flojo = true; }
          P(r, conPref(h) + V(h, ' sale ', ' salen ') + art(h.d) + (sal ? ' ' + sal : '') + (h.se ? ', desde ' + conArt(h.se) : '') + '.');
          if (h.t.length) P(r, 'Titulares: ' + lista(h.t.map((t) => t[0])) + '.');
          A(r, enlacesHerm(h, true).concat([h.w ? ['Su web', h.w] : null]));
        }
      }
      C(r, chipsHerm(h, intent));
      return cerrar(r);
    }
    // un texto largo se corta en el primer párrafo o en una frase entera, nunca a media palabra
    function resumen(t, max) {
      t = String(t || '').trim(); const par = t.split(/\n\s*\n/)[0];
      if (par.length <= max) return par;
      const fr = par.match(/[^.!?]+[.!?]+(\s|$)/g) || [par]; let o = '';
      for (const f of fr) { if ((o + f).length > max && o) break; o += f; }
      return o.trim();
    }
    // ruta resumida: salida, puntos intermedios repartidos, carrera oficial y entrada (máx. 12)
    function resumirRuta(p) {
      const ok = p.filter((x, i) => x[1] || i === 0 || i === p.length - 1);
      if (ok.length <= 12) return ok;
      const keep = new Set([0, ok.length - 1]); ok.forEach((x, i) => { if (x[3]) keep.add(i); });
      const paso = (ok.length - 1) / (12 - keep.size + 1);
      for (let k = paso; keep.size < 12 && k < ok.length - 1; k += paso) keep.add(Math.round(k));
      return [...keep].sort((a, b) => a - b).map((i) => ok[i]);
    }
    function buscarLugar(p, lugar, h) {
      const nombreH = new Set(toks(h ? h.n + ' ' + h.t.map((t) => t[0]).join(' ') : ''));
      let q = toks(lugar).filter((t) => t.length > 2 && !STOP.has(t) && !CLAVE.has(t) || t === 'campana' || t === 'catedral' || t === 'tribuna').filter((t) => !nombreH.has(t) || /^(campana|catedral|tribuna)$/.test(t)).map(stem);
      if (!q.length) q = toks(lugar).filter((t) => t.length > 3 && !STOP.has(t) && !nombreH.has(t) && /^(templo|iglesia|parroquia|capilla|basilica|ermita|convento|plaza|puerta)$/.test(t));
      if (!q.length) return [];
      const GEN_L = /^(plaza|pza|pl|calle|avenida|avda|paseo|puerta|ronda|carrera|oficial|templo|iglesia|parroquia)$/, qe = q.filter((t) => !GEN_L.test(t)), qq = qe.length ? qe : q, frase = q.join(' ');
      let best = 0; const res = [];
      p.forEach((x) => {
        const lt = toks(x[1]).map(stem), ltF = lt.filter((t) => t.length > 2 && !STOP.has(t)); let s = ltF.join(' ') === frase ? 0.5 : 0;
        qq.forEach((t) => { if (lt.indexOf(t) >= 0 || lt.some((w) => fon(w) === fon(t))) s += 1; else if (t.length >= 5 && lt.some((w) => w.length >= 4 && (distancia(t, w, 1) <= 1 || distancia(fon(t), fon(w), 1) <= 1))) s += 0.8; });
        if (qe.length && q.length > qe.length) q.filter((t) => GEN_L.test(t)).forEach((t) => { if (lt.indexOf(t) >= 0) s += 0.1; });
        if (s > best) { best = s; res.length = 0; }
        if (s && s === best) res.push(x);
      });
      const out = best >= Math.min(1, qq.length * 0.6) ? res : [];
      out.s = best; // (respPasanPor y «pasapor» prefieren el sitio que casa con más palabras de la consulta)
      return out;
    }
    function respDia(dia, ciudad) {
      const r = Resp(), g = grupo(dia);
      const lista_ = [];
      H.forEach((h) => {
        if (ciudad && h.c !== ciudad) return;
        if (g.indexOf(h.d) >= 0) lista_.push({ h, hora: h.h || (h.r && !pasoAparte(h) ? h.r[0] : ''), exacta: !!h.h || (h.r && h.r[1]) });
        (h.x || []).forEach((x) => { if (g.indexOf(x[0]) >= 0) lista_.push({ h, hora: x[1], exacta: true, extra: x[3] }); });
      });
      ctx.dia = dia; if (ciudad) ctx.ciudad = ciudad; ctx.intent = 'lista'; ctx.herm = null;
      if (!lista_.length) { P(r, (ciudad ? 'En ' + nombreCiudad(ciudad) : 'Ese día') + ' no sale ninguna cofradía ' + art(dia) + ', que yo tenga apuntada.'); C(r, chipsDia(dia, ciudad)); return cerrar(r); }
      const diaDe = (x) => (x.extra != null ? (x.h.x || []).find((v) => g.indexOf(v[0]) >= 0)[0] : x.h.d);
      lista_.sort((a, b) => (a.h.c > b.h.c ? 1 : a.h.c < b.h.c ? -1 : 0) || (dia === 'Vísperas' ? ordDia(diaDe(a)) - ordDia(diaDe(b)) : 0) || (minutos(a.hora) || 9999) - (minutos(b.hora) || 9999) || (a.h.o || 0) - (b.h.o || 0));
      const dd = ciudad && dia !== 'Vísperas' ? diaEnCiudad(ciudad, dia) : dia;
      P(r, cap1(art(dd)) + (ciudad ? ' en ' + nombreCiudad(ciudad) : '') + ' sale' + (lista_.length === 1 ? ' 1 cofradía' : 'n ' + lista_.length + ' cofradías') + (dd === 'Vísperas' && D.fechas['Sábado de Pasión'] ? ' (' + +D.fechas['Viernes de Dolores'].slice(8) + ' y ' + fechaLarga(D.fechas['Sábado de Pasión']) + ')' : D.fechas[dd] ? ' (' + cuandoCae(dd, true).replace(/^el /, '').replace(' (y la noche', ', y la noche').replace(/\)$/, '') + ')' : '') + ':');
      LI(r, lista_.slice(0, 40).map((x) => ({ x: x.h.n + (x.extra ? ' (' + x.extra + ')' : ''), href: L.herm(x.h), sub: (ciudad ? '' : nombreCiudad(x.h.c) + ' · ') + (dia === 'Vísperas' ? (diaDe(x) === 'Sábado de Pasión' ? 'sábado · ' : 'viernes · ') : '') + (x.hora ? (x.exacta ? '' : '≈ ') + x.hora : 'hora por confirmar') })));
      if (lista_.some((x) => x.hora)) P(r, 'Horas del último programa publicado (' + (D.anio - 1) + ').');
      if (ciudad && D.mapa.indexOf(ciudad) >= 0) A(r, [['Verlas en el mapa', L.calle(ciudad, dia === 'Vísperas' ? (diaDe(lista_[0]) === 'Vísperas' ? 'Viernes de Dolores' : diaDe(lista_[0])) : dia)]]);
      C(r, chipsDia(dia, ciudad));
      return cerrar(r);
    }
    function chipsDia(dia, ciudad) {
      const i = CANON.indexOf(dia), sig = CANON[i + 1];
      if (D.juegos && dia === jornadaDeFecha(hoyISO(0))) return ['¿Echamos una partida mientras esperas?', ciudad ? 'Noticias de ' + nombreCiudad(ciudad) : null, sig ? '¿Y ' + art(sig).replace(/^en las /, 'las ') + '?' : null];
      return [sig ? '¿Y ' + art(sig).replace(/^en las /, 'las ') + '?' : null, ciudad ? '¿Cuántas hermandades tiene ' + nombreCiudad(ciudad) + '?' : null, ciudad ? 'Noticias de ' + nombreCiudad(ciudad) : '¿Cuánto falta para la Semana Santa?'];
    }
    function preguntaCiudad(r, dia, intent) {
      ctx.dia = dia || ctx.dia; ctx.intent = intent || ctx.intent;
      const cuenta = (c) => (dia ? H.filter((h) => h.c === c && grupo(dia).indexOf(h.d) >= 0).length : null);
      C(r, D.capitales.map((c) => [c[1] + (dia ? ' (' + cuenta(c[0]) + ')' : ''), '@c:' + c[0]]));
      return cerrar(r);
    }
    // Domingo de Resurrección de un año (calendario gregoriano, algoritmo de Meeus/Butcher)
    function pascuaDe(y) {
      const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
      const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
      return new Date(Date.UTC(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1)).toISOString().slice(0, 10);
    }
    function respFalta(e) {
      const r = Resp(), ramos = D.fechas['Domingo de Ramos'], pascua = D.fechas['Domingo de Resurrección'];
      // otro año («¿Cuándo es la Semana Santa de 2028?»): se calcula su Pascua
      const y = /\b(1[6-9]\d\d|2\d\d\d)\b/.exec(e.t);
      if (y && +y[1] !== D.anio) {
        const pa = pascuaDe(+y[1]), ra = masDias(pa, -7), pasada = Date.parse(pa) < Date.parse(hoyISO(0));
        P(r, 'En ' + y[1] + ' el Domingo de Ramos ' + (pasada ? 'cayó' : 'cae') + ' el ' + fechaLarga(ra) + ' y el Domingo de Resurrección el ' + fechaLarga(pa) + '. Lo saco de la fecha de la Pascua de ese año.');
        C(r, ['¿Cuánto falta para la Semana Santa?']);
        return cerrar(r);
      }
      if (e.dia && e.dia !== 'Domingo de Ramos') {
        const f = D.fechas[e.dia], n = diasHasta(f);
        P(r, cap1(art(e.dia)) + ' de ' + D.anio + (e.dia === 'Madrugá' ? ' es ' : ' cae ') + cuandoCae(e.dia) + (n > 0 ? '. Quedan ' + n + (n === 1 ? ' día.' : ' días.') : n === 0 ? '. ¡Es hoy!' : '.'));
      } else {
        const n = diasHasta(ramos), fin = diasHasta(pascua);
        if (n > 0) P(r, 'Faltan ' + n + (n === 1 ? ' día' : ' días') + ' para el Domingo de Ramos: el ' + fechaLarga(ramos) + '. La Semana Santa de ' + D.anio + ' acaba el Domingo de Resurrección, ' + fechaLarga(pascua) + '. Ve planchando la túnica.');
        else if (fin >= 0) P(r, '¡Que estamos en plena Semana Santa, cuñao! Hoy es ' + (jornadaDeFecha(hoyISO(0)) || 'día de vísperas') + '.');
        else P(r, 'La próxima Semana Santa empieza el ' + fechaLarga(ramos) + '.');
      }
      C(r, ['¿Qué sale el Domingo de Ramos?', '¿Qué sale hoy?']);
      return cerrar(r);
    }
    // ---- actos fuera de Semana Santa: extraordinarias con itinerario (D.ex) y la agenda de 21 días (cunao/agenda.json) ----
    const TIPO_TXT = { magna: 'magna', extraordinaria: 'extraordinaria', procesion: 'procesión', traslado: 'traslado', coronacion: 'coronación', 'via-crucis': 'vía crucis', culto: 'culto', acto: 'acto', besamanos: 'besamanos' };
    const SALIDA = set('magna extraordinaria procesion traslado coronacion via-crucis');
    const GEN_T = set('procesion procesional extraordinaria salida traslado coronacion canonica hermandad cofradia nuestra senora nuestro padre jesus maria santisima virgen cristo');
    const sigT = (t) => new Set(toks(t).filter((w) => w.length > 3 && !GEN_T.has(w) && !STOP.has(w)));
    const mismoTitulo = (a, b) => { const x = sigT(a), y = sigT(b); let n = 0; x.forEach((w) => { if (y.has(w)) n++; }); return n >= 2 || (n >= 1 && Math.min(x.size, y.size) <= 2); };
    // agenda.json: { h: hasta qué día llega, l: [fecha, hora, tipo, título, hermandad, capital, fuente] }
    const agendaL = () => { const a = CIUDADES.agenda; return Array.isArray(a) ? a : (a && a.l) || []; };
    const agendaHasta = () => { const a = CIUDADES.agenda; return a && a.h ? a.h : '9999'; };
    function actosDe(isos, ciudad) {
      const ag = agendaL(), out = [];
      (D.ex || []).forEach((x) => { if (isos.indexOf(x[0]) >= 0 && (!ciudad || x[2] === ciudad)) out.push({ f: x[0], h: x[1], c: x[2], t: x[3], herm: POR_SLUG.get(x[4]) || null, sal: true, mapa: x[7], fu: x[6], sede: x[5], etq: x[9] || '' }); });
      ag.forEach((x) => {
        if (isos.indexOf(x[0]) < 0 || (ciudad && x[5] !== ciudad)) return;
        const herm = POR_SLUG.get(x[4]) || null, sal = SALIDA.has(x[2]);
        // la misma salida que ya está con su itinerario no se repite
        if (sal && out.some((o) => o.mapa && o.f === x[0] && o.c === x[5] && ((herm && o.herm && o.herm === herm) || mismoTitulo(o.t, x[3])))) return;
        out.push({ f: x[0], h: x[1], c: x[5], t: x[3], herm, sal, tipo: x[2], fu: x[6] });
      });
      return out.sort((a, b) => a.f.localeCompare(b.f) || (b.sal ? 1 : 0) - (a.sal ? 1 : 0) || (a.h || '99').localeCompare(b.h || '99'));
    }
    const itemActo = (a, conFecha, ciudad) => ({ x: a.h ? a.t.replace(/,? a las \d{1,2}[:.]\d{2}( horas| h)?/i, '') : a.t, href: a.mapa ? L.extra(a.c, a.etq) : a.herm ? L.herm(a.herm) : a.fu || '', ext: !a.mapa && !a.herm && !!a.fu, sub: [conFecha ? fechaCorta(a.f) : '', ciudad ? '' : nombreCiudad(a.c), a.h ? a.h : '', a.mapa ? 'en el plano' : a.tipo && !a.sal ? TIPO_TXT[a.tipo] || '' : ''].filter(Boolean).join(' · ') });
    function respActos(iso, ciudad, e) {
      if (!CIUDADES.agenda) return necesitaVarios(['agenda']);
      const r = Resp(), hoy = iso === hoyISO(0), n = diasHasta(D.fechas['Domingo de Ramos']);
      const quando = hoy ? 'Hoy' : iso === hoyISO(1) ? 'Mañana' : 'El ' + fechaLarga(iso), donde = ciudad ? ' en ' + nombreCiudad(ciudad) : '';
      const l = actosDe([iso], ciudad), sal = l.filter((a) => a.sal), cul = l.filter((a) => !a.sal);
      if (!l.length && iso > agendaHasta()) {
        const r2 = Resp(); P(r2, (hoy ? 'Para hoy' : 'Para el ' + fechaLarga(iso)) + ' todavía no tengo la agenda cerrada, cuñao: las salidas y los cultos los voy apuntando conforme se anuncian. Mira el calendario, que se va completando.');
        if (n > 0) P(r2, 'El Domingo de Ramos es el ' + fechaLarga(D.fechas['Domingo de Ramos']) + '.');
        A(r2, [['Ver el calendario', BASE + 'calendario/']]); C(r2, [hoy ? (D.juegos ? '¿Echamos una partida mientras esperas?' : null) : '¿Qué sale hoy?', '¿Cuánto falta para la Semana Santa?']); r2.flojo = true; return cerrar(r2);
      }
      ctx.intent = 'lista'; ctx.dia = null; if (ciudad) ctx.ciudad = ciudad;
      if (sal.length) { P(r, quando + donde + ' no es Semana Santa, pero hay ' + (sal.length === 1 ? 'una salida' : sal.length + ' salidas') + ', cuñao:'); LI(r, sal.slice(0, 8).map((a) => itemActo(a, false, ciudad))); }
      else P(r, quando + donde + ' no sale ninguna cofradía, que yo tenga apuntada.');
      if (cul.length) { P(r, (sal.length ? 'Y de cultos' : 'Cultos') + (hoy ? ' de hoy' : ' de ese día') + ':'); LI(r, cul.slice(0, 6).map((a) => itemActo(a, false, ciudad))); if (cul.length > 6) P(r, 'Y ' + (cul.length - 6) + ' más en el calendario.'); }
      if (!sal.length) {
        // lo próximo: la primera salida de los próximos días
        const prox = actosDe(Array.from({ length: 21 }, (_, i) => masDias(iso, i + 1)), ciudad).filter((a) => a.sal)[0];
        if (prox) P(r, 'Lo próximo' + donde + ': ' + prox.t + (ciudad ? '' : ' (' + nombreCiudad(prox.c) + ')') + ', el ' + fechaCorta(prox.f) + (prox.h ? ' a las ' + prox.h : '') + '.');
      }
      if (n > 0) P(r, 'Para el Domingo de Ramos faltan ' + n + ' días: es el ' + fechaLarga(D.fechas['Domingo de Ramos']) + '.');
      A(r, [['Ver el calendario', BASE + 'calendario/']]);
      C(r, [hoy ? '¿Y mañana?' : null, sal.length && hoy && D.juegos ? '¿Echamos una partida mientras esperas?' : '¿Qué hay este fin de semana?', '¿Cuánto falta para la Semana Santa?']);
      return cerrar(r);
    }
    // «este fin de semana»: el sábado y el domingo que vienen (o este, si ya es fin de semana)
    function respFinde(e) {
      const r = Resp(), hoy = hoyISO(0), wd = new Date(hoy + 'T12:00:00Z').getUTCDay();
      const dias = wd === 0 ? [hoy] : wd === 6 ? [hoy, masDias(hoy, 1)] : [masDias(hoy, 6 - wd), masDias(hoy, 7 - wd)];
      const jornadas = dias.map((iso) => jornadaDeFecha(iso)).filter(Boolean);
      const c = e.ciudad || ctx.ciudad || pagina() || preferida();
      if (jornadas.length) {
        P(r, 'Este fin de semana es ' + jornadas.map((d) => art(d)).join(' y ') + '.');
        if (c) return respDia(jornadas[0], c);
        return preguntaCiudad(r, jornadas[0], 'lista');
      }
      if (!CIUDADES.agenda) return necesitaVarios(['agenda']);
      const cd = e.ciudad || null, l = actosDe(dias, cd), sal = l.filter((a) => a.sal), cul = l.filter((a) => !a.sal);
      P(r, 'Este fin de semana (' + dias.map((iso) => fechaCorta(iso)).join(' y ') + ') no es Semana Santa: empieza el ' + fechaLarga(D.fechas['Domingo de Ramos']) + '.' + (sal.length ? ' Pero salir, salen:' : cul.length ? '' : ' Y salidas extraordinarias' + (cd ? ' en ' + nombreCiudad(cd) : '') + ' no tengo apuntada ninguna.'));
      if (sal.length) LI(r, sal.slice(0, 10).map((a) => itemActo(a, dias.length > 1, cd)));
      if (cul.length) { P(r, 'Cultos que tengo apuntados:'); LI(r, cul.slice(0, 8).map((a) => itemActo(a, dias.length > 1, cd))); if (cul.length > 8) P(r, 'Y ' + (cul.length - 8) + ' más en el calendario.'); }
      A(r, [['Ver el calendario', BASE + 'calendario/']]);
      C(r, ['¿Cuánto falta para la Semana Santa?', 'Dime una curiosidad']);
      return cerrar(r);
    }
    // la curiosidad del día (la misma de la página «Hoy»); si se pide otra, la siguiente
    function respCuriosidad() {
      const r = Resp(), L_ = D.cu || [];
      if (!L_.length) { P(r, 'Ahora mismo no tengo curiosidades a mano.'); return cerrar(r); }
      const dia = Math.floor(Date.parse(hoyISO(0) + 'T00:00:00Z') / 864e5);
      ctx.cur = ctx.cur == null ? (dia * 7919) % L_.length : (ctx.cur + 1) % L_.length;
      const k = L_[ctx.cur]; ctx.intent = 'curiosidad';
      P(r, k[0]); A(r, [[k[2], k[1]]]); C(r, ['Otra curiosidad']);
      return cerrar(r);
    }
    // la más antigua de una capital, por el año de fundación que dan las fichas (solo las que traen año)
    function respAntigua(c) {
      const r = Resp(); if (c) ctx.ciudad = c; ctx.intent = 'antigua';
      // solo las fichas cuya fundación empieza por el año: «Siglo XVI (…reorganizada en 1921)» no se compara por 1921
      const l = H.filter((h) => (!c || h.c === c) && /^\s*\d{4}\b/.test(h.f || '')).map((h) => ({ h, y: +/^\s*(\d{4})\b/.exec(h.f)[1] })).sort((a, b) => a.y - b.y);
      if (!c && l.length) {
        P(r, 'Por el año de fundación que dan sus fichas, la más antigua de las ocho capitales es ' + nom(l[0].h) + ' (' + nombreCiudad(l[0].h.c) + ', ' + l[0].y + '). Las siguientes:');
        LI(r, l.slice(1, 6).map((x) => ({ x: x.h.n + ' (' + nombreCiudad(x.h.c) + ')', href: L.herm(x.h), sub: String(x.y) })));
        P(r, 'Cuento solo las fichas que traen el año de fundación (' + l.length + ' de ' + H.length + ').');
        A(r, [['Ver ' + nom(l[0].h), L.herm(l[0].h)]]); return cerrar(r);
      }
      if (!l.length) { P(r, 'De ' + nombreCiudad(c) + ' no tengo años de fundación con los que compararlas.'); return cerrar(r); }
      P(r, 'Por el año de fundación que dan sus fichas, la más antigua de ' + nombreCiudad(c) + ' es ' + nom(l[0].h) + ' (' + l[0].y + '). Las siguientes:');
      LI(r, l.slice(1, 5).map((x) => ({ x: x.h.n, href: L.herm(x.h), sub: String(x.y) })));
      const total = H.filter((h) => h.c === c).length;
      if (l.length < total) P(r, 'Cuento ' + l.length + ' de ' + total + ': las demás no traen año en su ficha.');
      A(r, [['Ver ' + nom(l[0].h), L.herm(l[0].h)]]);
      return cerrar(r);
    }
    // autor sin ficha de imaginero: los titulares cuya autoría lo nombra, tal como viene en la ficha («atribuida al círculo de…»)
    function porAutoria(e) {
      const q = toks(e.rawA || e.t).filter((t) => t.length >= 5 && !STOP.has(t) && !CLAVE.has(t) && !PAL_PREG.has(t) && !/^(obras?|imagenes|imagen|tallas?|hizo|tallo|escultor\w*|imaginer\w*|cuantas|tiene|hechas)$/.test(t));
      if (!q.length) return null;
      const l = []; H.forEach((h) => h.t.forEach((t) => { const a = norm(t[1] || ''); if (q.every((w) => a.indexOf(w) >= 0)) l.push({ h, t }); }));
      if (!l.length) return null;
      const r = Resp(); ctx.intent = 'autor';
      P(r, 'No tengo ficha de ese imaginero, cuñao, pero ' + (l.length === 1 ? 'lo nombra la autoría de este titular' : 'lo nombran las autorías de estos ' + l.length + ' titulares') + ':');
      LI(r, l.slice(0, 10).map((x) => ({ x: x.t[0], href: L.herm(x.h), sub: x.h.n + ' (' + nombreCiudad(x.h.c) + ') · ' + x.t[1] })));
      return cerrar(r);
    }
    function respImag(i) {
      const r = Resp(), x = I[i];
      const obras = []; H.forEach((h) => h.t.forEach((t) => { if (t[2] === i) obras.push({ h, t }); }));
      ctx.imag = i; ctx.intent = 'imaginero';
      const cab = x[1] + (x[2] ? ' (' + x[2] + ')' : '') + (x[3] ? ', escuela ' + x[3] : '') + '.';
      if (x[4]) { P(r, cab); P(r, x[4]); }
      const atribs = obras.some((o) => /atrib|^an[oó]nim/i.test(o.t[1] || ''));
      P(r, (x[4] ? '' : cab + ' ') + 'En el portal tengo ' + obras.length + (obras.length === 1 ? (atribs ? ' obra suya o que se le atribuye, que procesiona' : ' obra suya que procesiona') : (atribs ? ' obras suyas o que se le atribuyen, que procesionan' : ' obras suyas que procesionan')) + (obras.length ? ':' : '.'));
      // una obra anónima con atribución tradicional se dice así, con la nota de su fuente, no como obra suya sin más
      if (obras.length) LI(r, obras.slice(0, 8).map((o) => ({ x: o.t[0], href: L.herm(o.h), sub: o.h.n + ' · ' + nombreCiudad(o.h.c) + (/^an[oó]nim/i.test(o.t[1] || '') ? ' · ' + o.t[1] : o.t[1] && /\d{4}/.test(o.t[1]) ? ' · ' + /\d{4}/.exec(o.t[1])[0] : '') })));
      if (obras.length > 8) P(r, 'Y ' + (obras.length - 8) + ' más en su ficha.');
      A(r, [['Ver su ficha', L.imag(x[0])]]);
      C(r, ['¿Qué sale hoy?', '¿Quién talló el Cachorro?']);
      return cerrar(r);
    }
    function respBanda(i) {
      const r = Resp(), x = B[i], acomp = [];
      H.forEach((h) => (h.b || []).forEach((p) => { if (p[1].indexOf(i) >= 0) acomp.push({ h, paso: p[0] }); }));
      ctx.banda = i; ctx.intent = 'bandaInv';
      P(r, x[1] + (x[3] ? ' (' + x[3] + ')' : '') + (acomp.length ? ' acompaña a:' : ': no tengo a quién acompaña.'));
      if (acomp.length) LI(r, acomp.slice(0, 12).map((a) => ({ x: a.h.n, href: L.herm(a.h), sub: [nombreCiudad(a.h.c), a.paso, a.h.d].filter(Boolean).join(' · ') })));
      if (x[0]) A(r, [['Ver la banda', L.banda(x[0])]]);
      return cerrar(r);
    }
    function respDudas(dudas, intent, e) {
      const r = Resp();
      ctx.pend = { intent, lugar: e.lugar || null };
      const mismas = dudas.every((d) => norm(d.h.n).replace(/^(el|la|los|las) /, '') === norm(dudas[0].h.n).replace(/^(el|la|los|las) /, ''));
      // «cofradías» siempre en femenino: «¿Cuál de ellas?» vale para el Cautivo y para la Esperanza
      P(r, mismas ? 'Tengo ' + dudas.length + ' cofradías que se llaman «' + (dudas[0].h.n.replace(/^(El|La|Los|Las) /, '').length > 2 ? dudas[0].h.n.replace(/^(El|La|Los|Las) /, '') : dudas[0].h.n) + '», cuñao. ¿De qué capital?' : 'Tengo ' + dudas.length + ' cofradías que encajan, cuñao. ¿Cuál de ellas?');
      C(r, dudas.map((d) => [mismas ? nombreCiudad(d.h.c) + ' · ' + d.h.d : d.h.n + ' (' + nombreCiudad(d.h.c) + ' · ' + d.h.d + ')', '@h:' + d.h.s]));
      return cerrar(r);
    }
    function respNoticias(c) {
      if (!tengoCiudad(c)) return necesita(c);
      const r = Resp(), no = CIUDADES[c].no || [];
      ctx.ciudad = c; ctx.intent = 'noticias';
      if (!no.length) P(r, 'No tengo noticias recientes de ' + nombreCiudad(c) + '.');
      else {
        P(r, 'Lo último de ' + nombreCiudad(c) + ':');
        LI(r, no.map((n) => ({ x: n[0], href: n[1], ext: true, sub: n[2] + (n[3] ? ' · ' + new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).format(new Date(n[3])) : '') })));
      }
      A(r, [['Todas las noticias de ' + nombreCiudad(c), L.noticias(c)]]);
      return cerrar(r);
    }
    function respCuantas(c, dia) {
      const r = Resp();
      const CI = D.ci || {};
      if (!c && dia) {
        const g = grupo(dia), por = D.capitales.map(([s_, nm]) => [nm, H.filter((h) => h.c === s_ && g.indexOf(h.d) >= 0).length]).filter((x) => x[1]);
        const tot = por.reduce((a, x) => a + x[1], 0);
        P(r, cap1(art(dia)) + ' salen ' + tot + ' cofradías en las ocho capitales:');
        LI(r, por.map(([nm, k]) => ({ x: nm, sub: String(k) })));
        ctx.dia = dia; return preguntaCiudad(r, dia, 'dia');
      }
      if (!c) {
        const tot = D.capitales.reduce((a, x) => a + (CI[x[0]] ? CI[x[0]][0] : 0), 0);
        P(r, tot ? 'Sumando la cifra de cada capital, con las de Vísperas, son ' + tot + ' hermandades y cofradías. ¿De cuál quieres el detalle?' : 'Tengo las ' + N + ' fichas de las ocho capitales. ¿De cuál quieres el detalle?');
        return preguntaCiudad(r, null, 'cuantas');
      }
      const hs = H.filter((h) => h.c === c);
      ctx.ciudad = c; ctx.intent = 'cuantas';
      if (dia) { const n = hs.filter((h) => grupo(dia).indexOf(h.d) >= 0).length; P(r, cap1(art(dia)) + ' en ' + nombreCiudad(c) + ' salen ' + n + (n === 1 ? ' cofradía.' : ' cofradías.')); C(r, [cap1(art(dia).replace(/^en las /, 'las ')) + ' en ' + nombreCiudad(c)]); return cerrar(r); }
      // la cifra oficial de la capital (Consejo, Agrupación, Federación…), no el número de fichas: hay cortejos que tienen ficha propia
      const ci = (D.ci || {})[c];
      if (ci) { P(r, nombreCiudad(c) + ' tiene ' + (ci[2] || ci[0] + ' ' + ci[1]) + '.'); if (ci[3] && ci[3].length > 70) P(r, cap1(ci[3]) + '.'); }
      else P(r, 'De ' + nombreCiudad(c) + ' no tengo la cifra oficial; en el portal hay ' + hs.length + ' fichas.');
      const por = ORDEN.map((d) => [d, hs.filter((h) => h.d === d).length]).filter((x) => x[1]);
      P(r, 'Cortejos por jornada, según las fichas del portal:');
      LI(r, por.map((x) => ({ x: x[0], sub: String(x[1]) })));
      A(r, [['Semana Santa de ' + nombreCiudad(c), L.capital(c)]]);
      C(r, ['¿Qué sale el Domingo de Ramos en ' + nombreCiudad(c) + '?', 'Noticias de ' + nombreCiudad(c)]);
      return cerrar(r);
    }
    function respPasanPor(c, e) {
      if (!tengoCiudad(c)) return necesita(c);
      const r = Resp(), CD = CIUDADES[c], g = e.dia ? grupo(e.dia) : null, hits = [];
      for (const [s, R] of Object.entries(CD.r || {})) {
        const h = POR_SLUG.get(s); if (!h || (g && g.indexOf(h.d) < 0)) continue;
        const l = buscarLugar(R.p, e.lugar || '', null), c_ = buscarLugar((R.c || []).map((x) => ['', x, 0, 0]), e.lugar || '', null);
        // o solo su cruz de guía (u otro tramo de la fuente): se dice de cuál es la hora (y si la calle es del itinerario oficial)
        const o_ = (R.o || []).map(([k2, l2]) => [k2, buscarLugar(l2.map((x) => [x[0], x[1], x[2], 0, x[3] || 0]), e.lugar || '', null)]).filter((x) => x[1].length).sort((a, b) => b[1].s - a[1].s)[0];
        // (de los tres, el que casa con más palabras: Vázquez Limón, no Vázquez López)
        const top = Math.max(l.length ? l.s : 0, c_.length ? c_.s : 0, o_ ? o_[1].s : 0);
        if (l.length && l.s >= top - 0.5) hits.push({ h, p: l[0], s: l.s });
        else if (c_.length && c_.s >= top - 0.5) hits.push({ h, p: c_[0], s: c_.s }); // calle sin hora publicada: pasa, pero sin hora
        else if (o_) hits.push({ h, p: o_[1][0], k: o_[0], s: o_[1].s });
      }
      // si alguna cofradía pasa por un sitio que casa con todas las palabras de la consulta, fuera las que casan con menos: «¿Qué
      // cofradías pasan por Vázquez Limón en Huelva?» daba siete de Vázquez López (revisión de datos del 1-dic, ronda 4)
      { const top = Math.max(0, ...hits.map((x) => x.s || 0)); for (let i = hits.length - 1; i >= 0; i--) if ((hits[i].s || 0) < top - 0.5) hits.splice(i, 1); }
      ctx.ciudad = c; ctx.intent = 'pasapor';
      if (!hits.length) { P(r, 'No encuentro «' + (e.lugar || '') + '» en los itinerarios de ' + nombreCiudad(c) + (e.dia ? ' ' + art(e.dia) : '') + ' que tengo.'); return cerrar(r); }
      hits.sort((a, b) => CANON.indexOf(a.h.d) - CANON.indexOf(b.h.d) || (minutos(a.p[0]) || 9999) - (minutos(b.p[0]) || 9999));
      P(r, 'Por ' + bonito(hits[0].p[1]) + (e.dia ? ' ' + art(e.dia) : '') + ' pasan (itinerarios ' + (CD.anio || '') + '):');
      LI(r, hits.slice(0, 20).map((x) => ({ x: x.h.n, href: L.herm(x.h), sub: (e.dia ? '' : x.h.d + ' · ') + (x.p[0] ? (x.p[2] ? '' : '≈ ') + x.p[0] : 'hora sin publicar') + (x.k ? ' (' + x.k + (x.p[4] ? '; pasa toda la cofradía, según el itinerario oficial' : '') + ')' : '') })));
      if (D.mapa.indexOf(c) >= 0) A(r, [['Verlo en el mapa', L.calle(c, e.dia || hits[0].h.d)]]);
      return cerrar(r);
    }
    function enLaCalleAhora(c, d0) {
      const CD = CIUDADES[c] || {}, R_ = CD.r || {}, m0 = minAhora(), ahora = m0 < 360 ? m0 + 1440 : m0;
      const hs = H.filter((h) => h.c === c && grupo(d0).indexOf(h.d) >= 0 && (R_[h.s] || h.h)).sort((a, b) => (a.o || 99) - (b.o || 99));
      if (!hs.length) return null;
      // en la calle con posición (según su itinerario), en la calle sin posición fiable (solo su salida oficial), por salir y recogidas
      const calle = [], sinSitio = [], antes = [], recogidas = [];
      const sitio = (p, i, paso) => { for (let k = i; k >= 0 && k < p.length; k += paso) if (p[k][1]) return bonito(p[k][1]); return ''; };
      hs.forEach((h) => {
        const of = h.h ? minutos(h.h) : null;
        const p = R_[h.s] ? R_[h.s].p : null, t = p ? p.map((x) => minutos(x[0])) : null;
        if (t && t.some((x) => x == null)) return;
        if (t) for (let i = 1; i < t.length; i++) if (t[i] < t[i - 1]) t[i] += 1440;
        // la salida oficial manda: sin itinerario, o si no empieza a su hora (±30 min), no se dice por dónde va;
        // si ya ha salido y no ha llegado su hora de entrada (o no se sabe), está en la calle, sin tramo
        if (!t || (of != null && Math.abs(of - t[0]) >= 30)) {
          if (of == null) return;
          if (ahora < of) { antes.push([h, h.h, of, 1]); return; }
          let fin = h.r && h.r[2] ? minutos(h.r[2]) : t ? t[t.length - 1] : null; if (fin != null && fin < of) fin += 1440;
          if (fin != null && ahora > fin) recogidas.push(h); else sinSitio.push({ h, fin });
          return;
        }
        if (ahora < (of != null ? Math.min(of, t[0]) : t[0])) antes.push(of != null ? [h, h.h, of, 1] : [h, p[0][0], t[0], p[0][2]]);
        else if (ahora > t[t.length - 1]) recogidas.push(h);
        else { let i = 0; while (i + 1 < t.length && t[i + 1] <= ahora) i++; calle.push({ h, de: sitio(p, i, -1), a: i + 1 < p.length ? sitio(p, i + 1, 1) : '' }); }
      });
      antes.sort((a, b) => a[2] - b[2]);
      const r = Resp(), hh = String(Math.floor(m0 / 60)).padStart(2, '0') + ':' + String(m0 % 60).padStart(2, '0');
      if (calle.length || sinSitio.length) {
        P(r, 'Ahora mismo (' + hh + '), ' + art(d0) + ' en ' + nombreCiudad(c) + (calle.length ? ', según el itinerario de ' + (CD.anio || D.anio - 1) + ' (posición estimada: puede ir adelantada o retrasada):' : ', ya han salido:'));
        LI(r, calle.map((x) => ({ x: x.h.n, href: L.seguir(x.h), sub: x.a && x.de && x.a !== x.de ? 'entre ' + x.de + ' y ' + x.a : x.de ? 'por ' + x.de : 'en la calle' }))
          .concat(sinSitio.map((x) => ({ x: x.h.n, href: L.seguir(x.h), sub: 'salió a las ' + x.h.h + (x.fin == null ? '' : '; su posición, en el plano') }))));
        if (antes.length) P(r, 'Aún por salir: ' + lista(antes.map((x) => x[0].n + ' (' + x[1] + ')')) + '.');
      } else if (antes.length) P(r, 'Ahora mismo (' + hh + ') no hay ninguna en la calle en ' + nombreCiudad(c) + '. La próxima en salir ' + art(d0) + ': ' + cabecera(antes[0][0]) + ', ' + horaTxt(antes[0][1], antes[0][3]) + '.');
      else P(r, 'A estas horas (' + hh + ') ya se han recogido todas las de ' + art(d0) + ' en ' + nombreCiudad(c) + ', según el itinerario.');
      A(r, [['Verlas en el plano', L.calle(c, d0)]]);
      return cerrar(r);
    }
    // lo último de las ocho capitales (Noticias, sin capital elegida): «¿qué ha pasado hoy?»
    function respNoticiasTodas(soloHoy) {
      const r = Resp(), nt = D.nt || []; ctx.intent = 'noticias';
      const dia = (ts) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(ts));
      const deHoy = nt.filter((n) => dia(n[3]) === hoyISO(0)), l = soloHoy && deHoy.length ? deHoy : nt;
      P(r, soloHoy ? (deHoy.length ? 'Lo de hoy en las ocho capitales:' : 'De hoy todavía no tengo noticias. Lo último que tengo:') : 'Lo último de las ocho capitales:');
      LI(r, l.map((n) => ({ x: n[0], href: n[1], ext: true, sub: (n[4] ? nombreCiudad(n[4]) + ' · ' : '') + n[2] + (n[3] ? ' · ' + new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }).format(new Date(n[3])) : '') })));
      A(r, [['Todas las noticias', BASE + 'noticias/']]);
      return cerrar(r);
    }
    // sugerencias según la página: la ficha de una hermandad, el plano o la capital, Noticias, una banda o una marcha
    function chipsPagina(p) {
      p = p || {}; let l = null;
      const jugar = D.juegos ? ['¿Echamos una partida?', '¿Echamos una partida?'] : null;
      if (p.tipo === 'herm') {
        const h = POR_SLUG.get(p.slug); if (!h) return null;
        const n = nom(h) + ' de ' + nombreCiudad(h.c);
        l = [['¿A qué hora sale?', '¿A qué hora sale ' + n + '?'], h.r ? ['¿Por dónde pasa?', '¿Por dónde pasa ' + n + '?'] : null, h.nm ? ['¿Qué marchas tiene?', 'Marchas dedicadas ' + nom(h, 'a') + ' de ' + nombreCiudad(h.c)] : null, ['¿Quién talló sus imágenes?', '¿Quién talló las imágenes ' + nom(h, 'de') + ' de ' + nombreCiudad(h.c) + '?']];
      } else if ((p.tipo === 'calle' || p.tipo === 'capital') && p.c && D.capitales.some((x) => x[0] === p.c)) {
        const C_ = nombreCiudad(p.c), d0 = jornadaDeFecha(hoyISO(0)), hoy = d0 && H.some((h) => h.c === p.c && grupo(d0).indexOf(h.d) >= 0);
        l = [hoy && D.mapa.indexOf(p.c) >= 0 ? ['¿Dónde van ahora?', '¿Dónde van ahora las cofradías de ' + C_ + '?'] : null, ['¿Qué sale hoy?', '¿Qué sale hoy en ' + C_ + '?'], ['¿Cuántas cofradías tiene?', '¿Cuántas cofradías tiene ' + C_ + '?'], jugar];
      } else if (p.tipo === 'noticias') {
        l = [(D.nt || []).length ? ['¿Qué ha pasado hoy?', '¿Qué ha pasado hoy?'] : null, p.c ? ['Noticias de ' + nombreCiudad(p.c), 'Noticias de ' + nombreCiudad(p.c)] : null, ['¿Qué sale hoy?', '¿Qué sale hoy?'], jugar];
      } else if (p.tipo === 'banda') {
        const b = B.find((x) => x[0] && x[0] === p.slug); if (!b) return null;
        l = [['¿A quién acompaña?', '¿A quién acompaña ' + (/^(banda|agrupaci|capilla|asociaci|escolan|coral|unidad|sociedad)/i.test(b[1]) ? 'la ' : '') + b[1] + '?'], ['¿Qué sale hoy?', '¿Qué sale hoy?'], jugar];
      } else if (p.tipo === 'marcha' && p.titulo) {
        l = [['¿Quién la compuso?', '¿Quién compuso «' + String(p.titulo).replace(/[«»"]/g, '').slice(0, 80) + '»?'], ['¿Qué sale hoy?', '¿Qué sale hoy?'], jugar];
      }
      return l ? l.filter(Boolean) : null;
    }
    function respCerca(c, dia) {
      const r = Resp();
      if (D.mapa.indexOf(c) < 0) { P(r, 'De ' + nombreCiudad(c) + ' todavía no tengo el mapa de recorridos.'); A(r, [['Semana Santa de ' + nombreCiudad(c), L.capital(c)]]); return cerrar(r); }
      ctx.ciudad = c; ctx.intent = 'cerca';
      const d0 = jornadaDeFecha(hoyISO(0));
      if (d0 && H.some((h) => h.c === c && grupo(d0).indexOf(h.d) >= 0) && (!dia || grupo(dia).indexOf(d0) >= 0)) {
        if (!tengoCiudad(c)) return necesita(c);
        const a = enLaCalleAhora(c, d0); if (a) return a;
      }
      P(r, 'En «En la calle» de ' + nombreCiudad(c) + ' ves dónde va cada cofradía' + (dia ? ' ' + art(dia) : '') + ' a cada hora (posición estimada) y cuál te pilla más cerca. El permiso de ubicación lo pide el mapa, no yo.');
      A(r, [['Abrir el mapa', L.calle(c, dia)]]);
      return cerrar(r);
    }
    // ---- listas con filtros: capital, jornada, franja horaria y orden («¿qué sale en Málaga el Jueves Santo antes de las 19:00?», «¿cuál es la primera de Jaén?») ----
    const enFranja = (t, e) => { let v = minutos(t); if (v == null) return false; const a = e.desde == null ? null : (e.desde < 360 ? e.desde + 1440 : e.desde), b = e.hasta == null ? null : (e.hasta < 360 ? e.hasta + 1440 : e.hasta); return (a == null || v >= a) && (b == null || v < b || (e.hasta === b && v === b && false)); };
    const franjaTxt = (e) => { const f = (x) => { const v = x % 1440; return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); }; return e.franja || (e.desde != null && e.hasta != null ? 'entre las ' + f(e.desde) + ' y las ' + f(e.hasta) : e.hasta != null ? 'antes de las ' + f(e.hasta) : 'desde las ' + f(e.desde)); };
    function salidasDe(ciudad, dia) {
      const g = dia ? grupo(dia) : null, l = [];
      H.forEach((h) => {
        if (ciudad && h.c !== ciudad) return;
        if (!g || g.indexOf(h.d) >= 0) l.push({ h, d: h.d, hora: h.h || (h.r && !pasoAparte(h) ? h.r[0] : ''), exacta: !!h.h || !!(h.r && h.r[1]) });
        (h.x || []).forEach((x) => { if (!g || g.indexOf(x[0]) >= 0) l.push({ h, d: x[0], hora: x[1], exacta: true, extra: x[3] }); });
      });
      return l;
    }
    const ordDia = (d) => { const i = CANON.indexOf(GRUPO_INV[d] || d); return i < 0 ? 99 : i; };
    const GRUPO_INV = { 'Jueves Santo y Madrugada': 'Jueves Santo', 'Vísperas': 'Viernes de Dolores' };
    function respFiltro(e, ciudad, dia) {
      const r = Resp(); let l = salidasDe(ciudad, dia).filter((x) => enFranja(x.hora, e));
      const sinHora = salidasDe(ciudad, dia).filter((x) => !x.hora).length;
      ctx.dia = dia || ctx.dia; if (ciudad) ctx.ciudad = ciudad; ctx.intent = 'lista'; ctx.herm = null;
      const donde = (dia ? art(dia) : 'en toda la Semana Santa') + (ciudad ? ' en ' + nombreCiudad(ciudad) : ' en las ocho capitales');
      l.sort((a, b) => ordDia(a.d) - ordDia(b.d) || (minutos(a.hora) || 9999) - (minutos(b.hora) || 9999));
      if (!l.length) P(r, cap1(donde) + ' no sale ninguna cofradía ' + franjaTxt(e) + ', que yo tenga apuntada.');
      else {
        P(r, cap1(donde) + ', ' + franjaTxt(e) + ', sale' + (l.length === 1 ? ' 1 cofradía' : 'n ' + l.length + ' cofradías') + ' (hora de salida):');
        LI(r, l.slice(0, 40).map((x) => ({ x: x.h.n + (x.extra ? ' (' + x.extra + ')' : ''), href: L.herm(x.h), sub: (ciudad ? '' : nombreCiudad(x.h.c) + ' · ') + (dia ? '' : x.d + ' · ') + (x.exacta ? '' : '≈ ') + x.hora })));
      }
      if (sinHora) P(r, sinHora === 1 ? 'Hay 1 más sin hora publicada que no entra en la cuenta.' : 'Hay ' + sinHora + ' más sin hora publicada que no entran en la cuenta.');
      P(r, 'Horas del último programa publicado (' + (D.anio - 1) + ').');
      if (ciudad && dia && D.mapa.indexOf(ciudad) >= 0) A(r, [['Verlas en el mapa', L.calle(ciudad, dia)]]);
      C(r, dia ? chipsDia(dia, ciudad) : []);
      return cerrar(r);
    }
    function respOrden(e, ciudad, dia) {
      const r = Resp(), ultima = /\b(ultima|ultimo|mas tarde|cierra)\b/.test(e.t), porOrden = /\borden\b/.test(e.t), entrada = /\b(recoge\w*|entra\w*|encierro|recogida)\b/.test(e.t);
      if (entrada && !porOrden) {
        const l = H.filter((h) => h.c === ciudad && (!dia || grupo(dia).indexOf(h.d) >= 0) && h.r && h.r[2]).map((h) => ({ h, t: h.r[2], ex: h.r[3], v: minutos(h.r[2]) + (minutos(h.r[2]) < minutos(h.r[0]) ? 1440 : 0) }));
        if (!l.length) { P(r, 'No tengo horas de recogida ' + (dia ? art(dia) + ' ' : '') + 'en ' + nombreCiudad(ciudad) + ' para compararlas.'); return cerrar(r); }
        if (!dia) { const ds = l.map((x) => ordDia(x.h.d)); const obj = ultima ? Math.max(...ds) : Math.min(...ds); for (let i = l.length - 1; i >= 0; i--) if (ordDia(l[i].h.d) !== obj) l.splice(i, 1); }
        l.sort((a, b) => a.v - b.v);
        const x = ultima ? l[l.length - 1] : l[0];
        P(r, (ultima ? 'La última en recogerse ' : 'La primera en recogerse ') + (dia ? art(dia) : 'en la Semana Santa') + ' de ' + nombreCiudad(ciudad) + ' es ' + nom(x.h) + ', ' + (dia ? '' : art(x.h.d) + ' ') + horaTxt(x.t, x.ex) + (minutos(x.t) > 1440 ? ' (ya de madrugada)' : '') + ', según los itinerarios de ' + (D.anio - 1) + '.');
        P(r, 'Cuento solo las que tienen itinerario con hora de entrada (' + l.length + ').');
        A(r, [['Ver ' + nom(x.h), L.herm(x.h)]]); ctx.herm = x.h.s;
        return cerrar(r);
      }
      ctx.ciudad = ciudad; ctx.dia = dia || ctx.dia; ctx.intent = 'orden'; ctx.herm = null;
      if (porOrden && dia) {
        const l = H.filter((h) => h.c === ciudad && grupo(dia).indexOf(h.d) >= 0).sort((a, b) => (a.o || 99) - (b.o || 99));
        if (!l.length) { P(r, 'En ' + nombreCiudad(ciudad) + ' no sale ninguna cofradía ' + art(dia) + ', que yo tenga apuntada.'); return cerrar(r); }
        P(r, 'Orden de paso ' + delDia(dia) + ' en ' + nombreCiudad(ciudad) + ', con su hora de salida:');
        LI(r, l.map((h, i) => ({ x: (i + 1) + '. ' + h.n, href: L.herm(h), sub: h.h || (h.r && !pasoAparte(h) ? (h.r[1] ? '' : '≈ ') + h.r[0] : 'hora por confirmar') })));
        C(r, chipsDia(dia, ciudad)); return cerrar(r);
      }
      // primera o última: por hora de salida dentro de la jornada; sin jornada, la primera jornada (o la última) con salidas
      let l = salidasDe(ciudad, dia).filter((x) => x.hora && !x.extra);
      if (!dia && l.length) { const ds = l.map((x) => ordDia(x.d)); const objetivo = ultima ? Math.max(...ds) : Math.min(...ds); l = l.filter((x) => ordDia(x.d) === objetivo); }
      l.sort((a, b) => (minutos(a.hora) || 9999) - (minutos(b.hora) || 9999));
      if (!l.length) { P(r, 'No tengo horas de salida ' + (dia ? art(dia) + ' ' : '') + 'en ' + nombreCiudad(ciudad) + ' para compararlas.'); return cerrar(r); }
      const x = ultima ? l[l.length - 1] : l[0];
      P(r, (ultima ? 'La última en salir ' : 'La primera en salir ') + (dia ? art(dia) : 'en la Semana Santa') + ' de ' + nombreCiudad(ciudad) + ' es ' + nom(x.h) + ', ' + (dia ? '' : art(x.d) + ' ') + (x.exacta ? 'a las ' : 'hacia las ') + x.hora + (x.h.se ? ' desde ' + conArt(x.h.se) : '') + '.');
      if (ultima && x.h.r && x.h.r[2]) P(r, 'Ojo: la cofradía que más tarde se recoge puede ser otra; esto es por la hora de salida.');
      A(r, [['Ver ' + nom(x.h), L.herm(x.h)]]);
      ctx.herm = x.h.s;
      C(r, [dia ? 'Orden de paso ' + delDia(dia) + ' en ' + nombreCiudad(ciudad) : '¿Qué sale el ' + (x.d === 'Madrugá' ? 'Domingo de Ramos' : x.d) + ' en ' + nombreCiudad(ciudad) + '?']);
      return cerrar(r);
    }
    // ---- agenda de los próximos 90 días de una capital ----
    function respAgenda(e, c) {
      if (!tengoCiudad(c)) return necesita(c);
      const r = Resp(), ag = CIUDADES[c].ag || [], n = e.t;
      ctx.ciudad = c; ctx.intent = 'agenda';
      const TIPO = [[/extraordinari|salida|procesion/, ['extraordinaria', 'magna', 'procesion', 'coronacion', 'traslado']], [/besamanos|besapies/, ['besamanos']], [/via ?crucis/, ['via-crucis']], [/cultos?|triduo|quinario|septenario|novena/, ['culto', 'acto', 'besamanos']], [/concierto/, ['concierto']], [/pregon|cartel/, ['pregon', 'cartel']], [/traslado/, ['traslado']]];
      const t = TIPO.find((x) => x[0].test(n)), l = t ? ag.filter((x) => t[1].indexOf(x[2]) >= 0) : ag;
      if (!l.length) { P(r, 'En la agenda de ' + nombreCiudad(c) + ' no tengo ' + (t ? 'nada de eso' : 'actos') + ' en los próximos tres meses.'); A(r, [['Ver el calendario', BASE + 'calendario/']]); r.flojo = true; return cerrar(r); }
      P(r, 'Lo próximo en ' + nombreCiudad(c) + (t ? '' : ' (cultos, salidas y actos)') + ':');
      LI(r, l.slice(0, 10).map((x) => { const h = x[4] && POR_SLUG.get(x[4]); return { x: x[3], href: h ? L.herm(h) : '', sub: fechaCorta(x[0]) + (x[1] ? ' · ' + x[1] : '') }; }));
      if (l.length > 10) P(r, 'Y ' + (l.length - 10) + ' más en el calendario.');
      A(r, [['Ver el calendario', BASE + 'calendario/']]);
      return cerrar(r);
    }
    // ---- marchas: catálogo completo en trozos (m/autores y m/<inicial>) ----
    const MD = {};
    const tokM = (s) => toks(s).filter((t) => !ARTIC.has(t));
    let AUIX = null;
    function autoresIdx() {
      if (AUIX) return AUIX;
      const A_ = MD['m/autores'], df_ = new Map();
      const ix = A_.map((a) => { const s = new Set(toks(a[0]).filter((t) => t.length > 2 && !ARTIC.has(t))); s.forEach((t) => df_.set(t, (df_.get(t) || 0) + 1)); return s; });
      AUIX = { ix, d: df_, n: A_.length }; return AUIX;
    }
    // autores nombrados en la pregunta (apellidos poco comunes pesan más; hace falta casi el nombre entero o un apellido raro)
    function buscarAutor(e) {
      const cn = e.ciudad ? norm(nombreCiudad(e.ciudad)) : '';
      const q = [...new Set(toks(e.rawA || e.raw || '').concat(toks(e.t)))].filter((t) => t.length > 2 && !STOP.has(t) && !CLAVE.has(t) && !PAL_PREG.has(t) && t !== cn);
      if (!q.length) return [];
      const X = autoresIdx(), A_ = MD['m/autores'];
      return X.ix.map((s, i) => { let p = 0, k = 0; for (const t of q) if (s.has(t)) { p += Math.log(X.n / X.d.get(t)); k++; } return { i, p, k, cubre: k / s.size, qcov: k / q.length }; })
        .filter((x) => x.k && x.qcov >= 0.5 && (x.cubre >= 0.66 || (x.k >= 2 && x.p >= 9) || (x.k === 1 && x.p >= 6.5 && A_[x.i][1])))
        .sort((a, b) => b.qcov - a.qcov || b.k - a.k || (A_[b.i][3] || 0) - (A_[a.i][3] || 0) || b.cubre - a.cubre);
    }
    const TROZOS_FALTAN = (ks) => ks.filter((k) => !MD['m/' + k]);
    // trozos que pueden tener el título: la inicial de cada palabra de la pregunta (sin las de la propia pregunta)
    function trozosPregunta(e) {
      const ws = tokM(e.rawA || e.raw || e.t).filter((t) => !/^(quien|que|cual|de|la|el|es|compuso|compusieron|compositor|autor|toca|tocan|banda)$/.test(t));
      return [...new Set(ws.map((w) => (/[a-z]/.test(w[0]) ? w[0] : '0')))].slice(0, 12);
    }
    // primero tal como lo ha escrito; si no sale, con las erratas ya corregidas («Soeldad» → «Soledad»)
    function buscarTitulo(e) {
      const r = buscarTitulo1(e);
      if (r.some((x) => x.exacto) || !e.rawA || e.rawA === e.t) return r;
      const r2 = buscarTitulo1(Object.assign({}, e, { rawA: e.t }));
      return r2.some((x) => x.exacto) || !r.length ? r2 : r;
    }
    // el título que se pide: «marcha X de quién es» → X; si no, lo que va tras la última palabra clave («de quién es la marcha X» → X)
    const fraseTitulo = (q) => { const t = /\bmarcha (.+?) (?:de quien es|quien (?:la |lo )?(?:compuso|hizo|escribio))$/.exec(q); return t ? [t[0], t[1]] : /^.*\b(?:marcha|compuso|compusieron|autor de|quien es)\s+(.+)$/.exec(q); };
    function buscarTitulo1(e) {
      const qt = new Set(tokM(e.rawA || e.raw || e.t)), qs = ' ' + tokM(e.rawA || e.raw || e.t).join(' ') + ' ';
      const deLaPregunta = (t) => { const c = corrige(t); return PAL_PREG.has(t) || STOP.has(t) || CLAVE.has(t) || PAL_PREG.has(c) || CLAVE.has(c) || STOP.has(c); };
      const sig = [...qt].filter((t) => !deLaPregunta(t) && !(e.ciudad && t === norm(nombreCiudad(e.ciudad))));
      const res = [];
      // lo que va tras «compuso», «la marcha» o «de quién es»: el título que se pide
      const mq = fraseTitulo(tokM(e.rawA || e.raw || e.t).join(' ')), fraseQ = mq ? mq[1].split(' ').filter((w) => w.length > 2 && !(e.ciudad && w === norm(nombreCiudad(e.ciudad)))) : [];
      for (const k of trozosPregunta(e)) for (const m of MD['m/' + k] || []) {
        const ttE = tokM(m[0]), ttS = tokM(m[0].replace(/\(.*?\)/g, ' ')), entero = ttE.length > ttS.length && qs.indexOf(' ' + ttE.join(' ') + ' ') >= 0;
        const tt = entero ? ttE : ttS; if (!tt.length) continue;
        const dentro = qs.indexOf(' ' + tt.join(' ') + ' ') >= 0;
        const k_ = tt.filter((t) => qt.has(t)).length;
        if (!dentro && k_ < tt.length) continue;
        const cubre = sig.length ? sig.filter((t) => tt.indexOf(t) >= 0).length / sig.length : 1;
        if (cubre < 0.6) continue;
        res.push({ m, p: (dentro ? 10 : 0) + tt.length + cubre, exacto: cubre === 1 && k_ === tt.length && (!fraseQ.length || fraseQ.every((w) => tt.indexOf(w) >= 0)) });
      }
      // con una errata en el título («Soeldad de San Jerónimo»): el título más parecido a lo que va tras «marcha» o «compuso», a una o dos letras
      if (!res.length) {
        const m0 = fraseTitulo(tokM(e.rawA || e.raw || e.t).join(' '));
        const filtra = (l) => l.filter((w) => (!deLaPregunta(w) || w.length > 3) && !(e.ciudad && w === norm(nombreCiudad(e.ciudad))));
        const frase = m0 ? filtra(m0[1].split(' ')).join(' ') : '', fF = fon(frase), m1 = fraseTitulo(toks(e.rawA || e.raw || e.t).join(' ')), fF0 = m1 ? fon(m1[1].split(' ').filter((w) => !(e.ciudad && w === norm(nombreCiudad(e.ciudad)))).join(' ')) : '';
        if (frase.length >= 6) {
          const max = Math.max(1, Math.min(2, Math.floor(frase.length / 8)));
          for (const k of trozosPregunta(e)) for (const m of MD['m/' + k] || []) {
            const tt = filtra(tokM(m[0].replace(/\(.*?\)/g, ' '))).join(' '), tF = fon(tt);
            if (Math.abs(tF.length - fF.length) <= max || Math.abs(tt.length - frase.length) <= max) { const d = Math.min(distancia(tt, frase, max), distancia(tF, fF, max)); if (d <= max) { const ex = fon(toks(m[0].replace(/\(.*?\)/g, ' ')).join(' ')) === fF0; /* el título entero, con sus artículos: «La Esperanza» no es «esperanza» */ res.push({ m, p: 10 - d + (ex ? 0.5 : 0), exacto: ex }); } }
          }
        }
      }
      res.sort((a, b) => b.p - a.p);
      const top = res.length ? res[0].p : 0;
      return res.filter((x) => x.p === top);
    }
    const autorDe = (m) => (MD['m/autores'][m[1]] || [''])[0];
    const formDe = (m) => (m[3] ? NOMBRE_FORM[m[3]] : '');
    // La dedicatoria sin hermandad, sin repetir lo que el texto ya trae, como fraseDedicatoria() de build.mjs (1-dic-2026): «Al Viernes
    // Santo» → «dedicada al Viernes Santo», «Dedicada al Santísimo…» → la palabra una vez; entre comillas («"Ofrecida con…"»), la cita tal cual
    const dedicadaTxt = (m) => {
      if (!m[4]) return ''; const h = POR_SLUG.get(m[4]); if (h) return 'dedicada ' + cabecera(h, 'a');
      const t = m[4].trim(); if (/^["«“]?ofrecid[ao]\s/i.test(t)) return /^["«“]/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
      const sin = t.replace(/^dedicad[ao]\s+/i, ''); if (sin !== t) return 'dedicada ' + sin;
      if (/^(en|por|con) /i.test(t) || /^(marcha|pieza|obra|composición|himno|homenaje|inspirad[ao]|compuest[ao]|escrit[ao])\s+(a\s|en\s|para\s|por\s|al?\s|de\s|conmemorativ|inspirad|dedicad|compuest|escrit|encargad|que\s)/i.test(t)) return 'dedicada: «' + t.replace(/\bde el\b/g, 'del') + '»';
      const prep = t.match(/^(al?)\s+/i); // con un solo espacio detrás: «A  la Semana Santa…» → «dedicada a la Semana Santa…»
      return prep ? 'dedicada ' + prep[1].toLowerCase() + ' ' + t.slice(prep[0].length) : 'dedicada a ' + t;
    };
    function respMarchaTitulo(l) {
      const r = Resp(); ctx.intent = 'compositor';
      if (l.length === 1) {
        const m = l[0].m, a = autorDe(m);
        if (!l[0].exacto) P(r, 'Con ese título exacto no la tengo, cuñao. La más parecida:');
        P(r, '«' + m[0] + '» es de ' + (a || 'autor desconocido en mis datos') + (m[2] ? ', de ' + m[2] : '') + (formDe(m) ? ', para ' + formDe(m) : '') + '.' + (dedicadaTxt(m) ? (/^["«“]/.test(dedicadaTxt(m)) ? ' Dedicatoria: ' : ' Está ') + dedicadaTxt(m) + '.' : ''));
        const au = MD['m/autores'][m[1]];
        A(r, [['Ver la marcha', L.marcha(m[5])], au && au[1] ? ['Más de ' + au[0], L.compositor(au[1])] : null]);
        return cerrar(r);
      }
      P(r, l.some((x) => x.exacto) ? 'Tengo ' + l.length + ' marchas que se llaman así:' : 'Con ese título exacto no la tengo, cuñao. Las más parecidas:');
      LI(r, l.slice(0, 8).map((x) => ({ x: '«' + x.m[0] + '»', href: L.marcha(x.m[5]), sub: [autorDe(x.m), x.m[2], formDe(x.m)].filter(Boolean).join(' · ') })));
      if (l.length > 8) P(r, 'Y ' + (l.length - 8) + ' más en el buscador de marchas.');
      A(r, [['Buscar en Marchas', L.marchas()]]);
      return cerrar(r);
    }
    function respMarchasAutor(i, e) {
      const r = Resp(), au = MD['m/autores'][i];
      let l = []; for (const k of au[2]) (MD['m/' + k] || []).forEach((m) => { if (m[1] === i) l.push(m); });
      const total = l.length; if (e.form) l = l.filter((m) => m[3] === e.form);
      l.sort((a, b) => (+b[2] || 0) - (+a[2] || 0) || a[0].localeCompare(b[0], 'es'));
      ctx.intent = 'marchasAutor';
      if (!l.length) P(r, 'De ' + au[0] + ' tengo ' + total + (total === 1 ? ' marcha' : ' marchas') + ', pero ninguna ' + e.formTxt + '.');
      else {
        P(r, 'De ' + au[0] + ' tengo ' + l.length + (l.length === 1 ? ' marcha' : ' marchas') + (e.form ? ' ' + e.formTxt : '') + (l.length > 10 ? '. Las más recientes:' : ':'));
        LI(r, l.slice(0, 10).map((m) => ({ x: '«' + m[0] + '»', href: L.marcha(m[5]), sub: [m[2], formDe(m), dedicadaTxt(m)].filter(Boolean).join(' · ') })));
      }
      A(r, [au[1] ? ['Ver todas en su ficha', L.compositor(au[1])] : ['Buscar en Marchas', L.marchas()]]);
      return cerrar(r);
    }
    function respRepertorio(i, e) {
      const r = Resp(), b = B[i], rp = (D.rp || {})[i] || [];
      ctx.banda = i; ctx.intent = 'repertorio';
      const tipo = b[2] ? ' (' + b[2].toLowerCase() + (b[3] ? ', ' + b[3] : '') + ')' : b[3] ? ' (' + b[3] + ')' : '';
      if (rp.length) {
        P(r, 'Del repertorio de ' + b[1] + tipo + ' tengo ' + rp.length + (rp.length === 1 ? ' marcha publicada:' : ' marchas publicadas:'));
        LI(r, rp.slice(0, 12).map((x) => ({ x: '«' + x[0] + '»', href: L.marcha(x[3]), sub: [x[1], x[2]].filter(Boolean).join(', ') })));
        if (rp.length > 12) P(r, 'Y ' + (rp.length - 12) + ' más en su ficha.');
        if (e.form && b[2] && !new RegExp(NOMBRE_FORM[e.form].split(' ')[0], 'i').test(b[2])) P(r, 'Ojo: es ' + b[2].toLowerCase() + ', no ' + NOMBRE_FORM[e.form] + '.');
      } else {
        const acomp = []; H.forEach((h) => (h.b || []).forEach((p) => { if (p[1].indexOf(i) >= 0) acomp.push(h); }));
        P(r, 'El repertorio completo de ' + b[1] + tipo + ' no lo tengo publicado, y no me lo voy a inventar.' + (acomp.length ? ' Lo que sí sé es a quién acompaña: ' + lista(acomp.slice(0, 6).map((h) => cabecera(h))) + (acomp.length > 6 ? ' y ' + (acomp.length - 6) + ' más' : '') + '.' : ''));
        r.flojo = true;
      }
      A(r, [b[0] ? ['Ver la banda', L.banda(b[0])] : null, rp.length ? null : ['Sugerir', L.sugerir(e.raw || '')]]);
      return cerrar(r);
    }
    // F1: con la ciudad dicha y sin esa hermandad en ella, se dice y se ofrecen las de otras capitales
    function respFuera(l, e, intent) {
      const r = Resp(), c = nombreCiudad(e.ciudad);
      ctx.pend = { intent: intent && intent !== 'lista' ? intent : 'info', lugar: e.lugar || null };
      P(r, 'En ' + c + ' no tengo ninguna cofradía que se llame así, cuñao. ' + (l.length === 1 ? 'La que conozco con ese nombre es ' + cabecera(l[0].h) + '. ¿Es esa?' : 'Las que conozco con ese nombre son de otras capitales. ¿Es alguna de estas?'));
      C(r, l.map((x) => [cabecera(x.h), '@h:' + x.h.s]));
      A(r, [['Semana Santa de ' + c, L.capital(e.ciudad)]]); r.flojo = true;
      return cerrar(r);
    }
    const RE_FORM = { CT: /cornetas/i, AM: /agrupaci/i, BM: /banda de m[uú]sica|^banda municipal|filarm/i, CM: /capilla/i };
    // F5: cofradías que llevan una formación (por su acompañamiento musical publicado)
    function respConForm(c, form, dia) {
      const r = Resp(), g = dia ? grupo(dia) : null;
      const base = H.filter((h) => (!c || h.c === c) && (!g || g.indexOf(h.d) >= 0)), conMusica = base.filter((h) => h.b && h.b.length);
      const l = conMusica.map((h) => ({ h, bs: [...new Set([].concat(...h.b.map((p) => p[1])))].filter((i) => RE_FORM[form].test(B[i][2] || B[i][1])) })).filter((x) => x.bs.length);
      const donde = (c ? ' de ' + nombreCiudad(c) : '') + (dia ? ' ' + art(dia) : '');
      ctx.intent = 'banda'; if (c) ctx.ciudad = c;
      if (!l.length) P(r, 'No tengo ninguna cofradía' + donde + ' con ' + NOMBRE_FORM[form] + ' en el acompañamiento musical que tengo publicado' + (base.length ? ' (tengo la música de ' + conMusica.length + ' de ' + base.length + ').' : '.'));
      else { P(r, 'Cofradías' + donde + ' con ' + NOMBRE_FORM[form] + ' (según su acompañamiento publicado):'); LI(r, l.slice(0, 30).map((x) => ({ x: x.h.n, href: L.herm(x.h), sub: (c ? '' : nombreCiudad(x.h.c) + ' · ') + B[x.bs[0]][1] }))); if (l.length > 30) P(r, 'Y ' + (l.length - 30) + ' más.'); }
      if (!l.length) { A(r, [['Sugerir', L.sugerir('Música de las cofradías' + donde)]]); r.flojo = true; }
      return cerrar(r);
    }
    // F5: «¿qué marchas tocan en Jaén el Viernes Santo?»: no hay repertorio por día; sí quién acompaña a cada cofradía
    function respMusica(c, dia) {
      const r = Resp(), g = dia ? grupo(dia) : null;
      if (!c && !dia) { P(r, '¿De qué capital?'); ctx.intent = 'cuantas'; return preguntaCiudad(r, null, 'lista'); }
      const l = H.filter((h) => (!c || h.c === c) && (!g || g.indexOf(h.d) >= 0)).sort((a, b) => CANON.indexOf(a.d) - CANON.indexOf(b.d) || (a.o || 99) - (b.o || 99));
      const donde = (c ? 'en ' + nombreCiudad(c) : 'en las ocho capitales') + (dia ? ' ' + art(dia) : '');
      P(r, 'Qué marchas suenan ' + donde + ' no lo sé, cuñao: eso lo decide cada banda sobre la marcha. Lo que tengo es quién acompaña a cada cofradía:');
      LI(r, l.slice(0, 30).map((h) => { const bs = h.b ? [...new Set([].concat(...h.b.map((p) => p[1])))].map((i) => B[i][1]) : []; return { x: h.n, href: L.herm(h), sub: (c ? '' : nombreCiudad(h.c) + ' · ') + (dia ? '' : h.d + ' · ') + (bs.length ? bs.slice(0, 2).join(' · ') : 'sin música en mis datos') }; }));
      P(r, 'Y en la ficha de cada una, las marchas que tiene dedicadas.');
      ctx.intent = 'banda'; if (c) ctx.ciudad = c; if (dia) ctx.dia = dia;
      return cerrar(r);
    }
    const HOLA = ['¿Qué pasa, cuñao? Pregúntame lo que quieras, que de esto sé más que nadie.', 'Aquí estoy, como siempre que hace falta. ¿Qué cofradía buscamos?', 'Dime, que llevo cuarenta Semanas Santas en el cuerpo.'];
    // ================= vocabulario cofrade («¿qué es una levantá?») =================
    // definiciones generales y neutras: sin superlativos ni comparaciones entre ciudades (cada tierra tiene su forma)
    const GLOSARIO = [
      [/levanta|levantada|levantas/, 'La levantá es el momento en que el paso se alza del suelo, a la orden del capataz y al golpe del llamador.'],
      [/costalero|costaleros/, 'El costalero carga el paso desde dentro, debajo de las trabajaderas, con el costal (una tela enrollada) protegiéndole la nuca. No ve la calle: anda a la voz del capataz. Así se llevan los pasos en Sevilla y en muchos otros sitios.'],
      [/hombres? de trono|portadores?/, 'En Málaga los tronos se llevan por fuera, a hombros, con varales: quienes los llevan son los hombres de trono. Los guía el mayordomo de trono, con la campana.'],
      [/varal|varales/, 'Los varales son las barras verticales que sostienen el techo del palio. En Málaga también se llaman varales las barras largas con las que se lleva el trono a hombros.'],
      [/capataz|capataces/, 'El capataz manda el paso desde fuera: da las órdenes a los costaleros con la voz y con el llamador, y decide cada levantá, cada parada y cada revirá.'],
      [/llamador/, 'El llamador es la aldaba del frontal del paso. El capataz lo golpea para avisar a los costaleros de que viene una levantá o una parada.'],
      [/chicota|chicotas/, 'Una chicotá es el tramo que anda el paso entre una levantá y la siguiente parada.'],
      [/revira|reviras/, 'La revirá es el giro del paso para tomar una esquina o cambiar de calle.'],
      [/saeta|saetas/, 'La saeta es un cante flamenco, sin acompañamiento, que se le canta a una imagen a su paso, a menudo desde un balcón.'],
      [/nazareno|nazarenos/, 'El nazareno es el hermano que acompaña a su cofradía con túnica y antifaz (muchas veces con capirote), llevando un cirio, una cruz o una insignia.'],
      [/penitente|penitentes/, 'Penitente es quien hace la estación de penitencia ofreciéndola como sacrificio; en muchas cofradías se llama así a los nazarenos que llevan una cruz al hombro en vez de cirio.'],
      [/capirote|capirotes|antifaz/, 'El capirote es el cono que va bajo el antifaz del nazareno y le da la forma alta y puntiaguda; el antifaz es la tela que le cubre la cara.'],
      [/palio|palios|paso de palio/, 'El palio es el techo de tela, sostenido por varales, que cubre a la Virgen en su paso. Por eso se habla del «paso de palio».'],
      [/paso de misterio|misterio|misterios/, 'Un paso de misterio representa una escena de la Pasión con varias figuras (el Prendimiento, la Sentencia, la Cena…).'],
      [/paso|pasos/, 'El paso es la plataforma sobre la que va la imagen por la calle. Según el sitio, lo llevan costaleros por dentro o, como en Málaga, donde se llama trono, a hombros y por fuera, con varales.'],
      [/trono|tronos/, 'En Málaga el paso se llama trono y se lleva por fuera, a hombros, con varales.'],
      [/carrera oficial/, 'La carrera oficial es el tramo de calles, con sillas y palcos, que recorren en un orden fijado las cofradías de cada jornada. Pregúntame «¿a qué hora pasa la Macarena por la carrera oficial?» y te digo la hora.'],
      [/estacion de penitencia/, 'La estación de penitencia es el camino de la cofradía desde su templo hasta la catedral (u otro templo) y la vuelta, hecho como penitencia.'],
      [/madruga|madrugada/, 'La Madrugá es la noche del Jueves al Viernes Santo, cuando salen las cofradías de madrugada. Pregúntame «¿qué sale la Madrugá en Sevilla?» y te digo cuáles.'],
      [/cruz de guia/, 'La cruz de guía abre el cortejo: es lo primero que ves de una cofradía.'],
      [/hermano mayor/, 'El hermano mayor preside la hermandad: lo eligen los hermanos en cabildo por un tiempo y la representa.'],
      [/pregon|pregonero/, 'El pregón anuncia la Semana Santa en los días previos: un pregonero lee un texto ante la ciudad. Cada capital tiene el suyo.'],
      [/mantilla|mantillas|peineta|mantillas y peinetas/, 'Las mantillas son las mujeres que van de negro, con peineta y mantilla, en señal de luto, sobre todo el Jueves Santo; algunas acompañan a su cofradía en el cortejo.'],
      [/agrupacion musical|agrupaciones musicales/, 'Una agrupación musical es una formación de viento-metal (trompetas, fliscornos, bombardinos…) y percusión, con un sonido distinto al de la banda de cornetas y al de la banda de música. Muchas acompañan a pasos de misterio.'],
      [/banda de cornetas|cornetas y tambores/, 'La banda de cornetas y tambores toca con cornetas y percusión; muchas van detrás de los pasos de Cristo.'],
      [/banda de musica/, 'La banda de música lleva viento-madera, viento-metal y percusión; muchas van detrás del palio.'],
      [/hermandad|cofradia|diferencia entre hermandad y cofradia/, 'Una hermandad es una asociación de fieles; la cofradía es la que sale a la calle en estación de penitencia. En la práctica se usan casi igual, y muchas se llaman las dos cosas.'],
      [/visperas/, 'Las Vísperas son los días antes del Domingo de Ramos (el Viernes de Dolores y el Sábado de Pasión), con cofradías que salen antes de la Semana Santa.'],
      [/bulla|bullas/, 'La bulla es el gentío en la calle alrededor de una cofradía. Consejo de cuñao: si hay bulla, no cortes el cortejo y ten paciencia.'],
      [/cirio|cirios/, 'El cirio es la vela larga que llevan los nazarenos en el cortejo.'],
      [/semana santa/, 'La Semana Santa va del Domingo de Ramos al Domingo de Resurrección: recuerda la Pasión, Muerte y Resurrección de Cristo, y en Andalucía se vive en la calle con las cofradías.'],
    ];
    function glosario(t) {
      const m = /^(?:y )?(?:que|q) (?:es|son|significa|quiere decir|se llama)(?: un| una| el| la| los| las| lo de)? (.+?)(?: (?:de|en) (?:la )?semana santa| cofrade| en las cofradias)?$/.exec(t) || /^(?:que|q) (?:significa|quiere decir) (.+)$/.exec(t) || /^(?:cual es la )?diferencia entre (hermandad y cofradia)$/.exec(t);
      if (!m) return null;
      const w = m[1].replace(/^(un|una|el|la|los|las) /, '').trim();
      const g = GLOSARIO.find(([re]) => new RegExp('^(' + re.source + ')$').test(w));
      if (!g) return null;
      const r = Resp(); ctx.intent = 'glosario'; P(r, g[1]); return cerrar(r);
    }
    // ================= hermandades de un barrio («¿qué hermandades hay en Triana?») =================
    // el barrio que apunta su sede entre paréntesis («Parroquia de San Pablo (La Trinidad)»), limpio: ni calles, ni notas, ni el
    // nombre de una hermandad («La Victoria» de Huelva es una hermandad, no un barrio). Con día, formación u hora, no: va la lista normal.
    let BARRIOS = null;
    function barrios() {
      if (BARRIOS) return BARRIOS;
      const CAPS_ = new Set(D.capitales.map((c) => norm(c[1]))), NOMS = new Set(H.map((h) => norm(h.n).replace(/^(el|la|los|las) /, '')));
      BARRIOS = new Map();
      H.forEach((h) => {
        const m = /\(([^)]+)\)\s*$/.exec(h.se || ''); if (!m || /\d/.test(m[1])) return;
        const b = norm(m[1]), b0 = b.replace(/^(el|la|los|las) /, '');
        if (b.length < 4 || b.split(' ').length > 4 || CAPS_.has(b) || NOMS.has(b0) || /^(calle|c |sale|sede|parroquia|junto|antigu|iglesia|capilla|templo|casa|plaza|avenida|av |feria|en |de |del |desde)/.test(b)) return;
        if (!BARRIOS.has(b)) BARRIOS.set(b, { txt: m[1], cs: new Set() }); BARRIOS.get(b).cs.add(h.c);
      });
      return BARRIOS;
    }
    function porBarrio(e) {
      if (e.intent === 'cuantas' || e.dia || e.form || e.tFiltro || !/\b(hermandades|cofradias|procesiones)\b/.test(e.t) || !/\b(barrio|hay en|tiene|de|del)\b/.test(e.t)) return null;
      // «del Perchel» vale por «El Perchel»
      const B = barrios(), b = [...B.keys()].filter((k) => new RegExp('\\b' + k.replace(/^(el|la|los|las) /, '(?:$1 )?') + '\\b').test(e.t)).sort((x, y) => y.length - x.length)[0];
      if (!b) return null;
      const l = H.filter((h) => (!e.ciudad || h.c === e.ciudad) && (norm(h.se || '').indexOf(b) >= 0 || new RegExp('\\b' + b + '\\b').test(norm(h.n))));
      if (!l.length) return null;
      const cs = [...new Set(l.map((h) => h.c))], varias = cs.length > 1;
      const r = Resp(); ctx.intent = 'barrio'; if (!varias) ctx.ciudad = cs[0];
      P(r, 'En el barrio de ' + B.get(b).txt + (varias ? ' (lo tengo en ' + lista(cs.map(nombreCiudad)) + ')' : ', en ' + nombreCiudad(cs[0]) + ',') + ' tengo ' + l.length + (l.length === 1 ? ' cofradía' : ' cofradías') + ', por el barrio de su sede o su nombre:');
      LI(r, l.slice(0, 14).map((h) => ({ x: h.n + (varias ? ' (' + nombreCiudad(h.c) + ')' : ''), href: L.herm(h), sub: h.d + (h.h ? ' · ' + h.h : '') })));
      return cerrar(r);
    }
    // ================= charla y lo que no es de cofradías =================
    // solo cuando la pregunta no trae nada cofrade (ni sale, ni pasa, ni hora, ni compuso, ni marcha…)
    const COFRADE = /\b(cofrad\w*|hermandad\w*|procesion\w*|sale|salen|salida|pasa|pasan|llega|llegan|hora|horario|entra|recoge|paso|pasos|trono|tronos|nazaren\w*|virgen|cristo|marchas?|compuso|compusieron|banda|recorrido|itinerario|imaginero|tallo)\b/;
    function fueraDeTema(t, e) {
      const r = Resp();
      if (/\b(de donde eres|eres de (sevilla|malaga|granada|cordoba|cadiz|huelva|almeria|jaen))\b/.test(t)) { P(r, 'Yo soy de las ocho, cuñao: de cada capital lo mismo, que con esto no se juega.'); return cerrar(r); }
      if (/\b(mierda|inutil|no sirves|no sabes nada|vaya respuesta|malisim\w*|que malo)\b/.test(t)) { P(r, 'Perdona, cuñao, a veces me lío. Dímelo de otra forma (la hermandad, la capital o el día) y, si me falta algo, avísame y lo añadimos.'); A(r, [['Avisar de un error', L.sugerir(t)]]); r.flojo = true; return cerrar(r); }
      // el consejo general, solo si no dice ni día ni capital («¿qué me recomiendas ver el Jueves Santo en Sevilla?» va a la lista)
      if (/\b(recomiendas?|recomienda(me)?|recomendacion\w*|que me aconsejas|que no me puedo perder|imprescindible\w*|guiri|primera vez)\b/.test(t) && !(e && (e.dia || e.ciudad)) && !/\b(sale|salen|hora|pasa|banda|marcha)\b/.test(t)) {
        P(r, 'Mi consejo: elige capital y día, mira qué sale y a qué hora, y ponte en una esquina de su recorrido un rato antes. Dime, por ejemplo, «¿qué sale el Jueves Santo en Málaga?» y te lo digo.');
        A(r, [['Qué hay hoy', BASE + 'hoy/'], ['El calendario', BASE + 'calendario/']]); return cerrar(r);
      }
      if (COFRADE.test(t) || /«|"/.test(t)) return null;
      if (/\b(chiste|chistes|algo gracioso)\b/.test(t)) { P(r, 'Chistes, pocos, que estoy de servicio. Pero el de siempre: «¿A qué hora sale?», «A su hora, cuñao, que esto no es el autobús».'); return cerrar(r); }
      if (/\b(comer|comida|restaurante\w*|tapear|bares|hotel\w*|hostal\w*|alojamiento|dormir|apartamento\w*|tren|trenes|(el|en) ave|autobus\w*|aparcar|aparcamiento|parking|vuelos?|avion|taxi)\b/.test(t)) { P(r, 'De comer, dormir o llegar no sé, cuñao: lo mío son las cofradías. Eso, mejor en la oficina de turismo de la ciudad. Lo que sí te digo es qué sale cada día, a qué hora y por dónde pasa.'); r.flojo = true; return cerrar(r); }
      if (/\b(betis|sevilla fc|futbol|mundial|liga|champions|partido)\b/.test(t)) { P(r, 'De fútbol no hablo, cuñao, que en Cuaresma hay paz. Pregúntame de cofradías.'); r.flojo = true; return cerrar(r); }
      return null;
    }
    const NOSE = ['Eso no lo sé ni yo, y mira que sé de todo. Prueba con el nombre de la hermandad, su titular, el día o la ciudad.', 'Uy, esa no me suena. ¿Me la dices de otra forma? Por ejemplo: «¿A qué hora sale el Cautivo de Málaga?».', 'Me has pillado. Y antes de inventarme nada, prefiero decírtelo.'];
    const GRACIAS = ['A mandar. Y llévate agua, que luego to\' son prisas.', 'Para eso estamos, cuñao.', 'Nada, hombre. Y ponte en la sombra, que el sol engaña.'];
    const SUGS_INICIO = ['¿Qué sale hoy?', '¿A qué hora sale la Macarena de Sevilla?', 'Jueves Santo en Málaga', '¿Cuánto falta para la Semana Santa?'];

    // ================= decisión =================
    // en la ficha de una hermandad, la conversación empieza hablando de ella («¿qué banda lleva?»)
    let paginaVista = false;
    // Quien habla de suicidio o de hacerse daño, en primera persona. Mejor pecar de prudente; solo se libra «morirme de risa».
    const PELIGRO = /\b(suicidarme|matarme|autolesionarme|me (quiero|voy a|quisiera|gustaria) (suicidar|matar|morir)|(quiero|kiero|quisiera|deseo|me gustaria|ganas de) (morir|morirme|suicidar\w*|matarme|desaparecer para siempre)|(pienso|pensando|pensado|pienso mucho) en (el suicidio|suicid\w*|matar\w*|morir\w*|quitarme)|no (quiero|kiero|puedo) (seguir )?(vivir|viviendo)|no (tengo|encuentro|veo) (ganas|motivos|razones|sentido) (de|para|a) (seguir )?(vivir|viviendo|la vida|mi vida)|quitar(me)? la vida|(acabar|terminar) con mi vida|hacerme dano|cortarme las venas|(preferiria|ojala|quisiera) (estar muert[oa]|me muriera|no despertar\w*)|no (vale|merece) la pena (seguir )?(vivir|viviendo))\b/;
    const enPeligro = (raw) => { const t = norm(raw); return PELIGRO.test(t) && !/\b(morir(me)?|matarme) de (la )?(risa|gusto)\b/.test(t); };
    function responder(raw) {
      if (!paginaVista) { paginaVista = true; const hp = op.paginaHerm && POR_SLUG.get(op.paginaHerm()); if (hp && !ctx.herm) { ctx.herm = hp.s; ctx.ciudad = hp.c; } }
      raw = Array.from(String(raw || '')).filter((ch) => !(ch.length === 1 && ch.charCodeAt(0) >= 0xd800 && ch.charCodeAt(0) <= 0xdfff)).join('').trim();
      // botones de desambiguación
      let m;
      if ((m = /^@h:(.+)$/.exec(raw))) { const h = POR_SLUG.get(m[1]); if (h) { const p = ctx.pend || {}; return respHerm(h, p.intent || 'info', { t: '', lugar: p.lugar, toks: [] }); } }
      if ((m = /^@c:(.+)$/.exec(raw))) {
        const c = m[1]; const it = ctx.intent;
        if (it === 'cuantas') return respCuantas(c, ctx.dia);
        if (it === 'antigua') return respAntigua(c);
        if (it === 'noticias') return respNoticias(c);
        if (it === 'cerca') return respCerca(c, ctx.dia);
        if (it === 'pasapor' && ctx.pend && ctx.pend.lugar) return respPasanPor(c, { lugar: ctx.pend.lugar, dia: ctx.dia });
        if (it === 'filtro' && ctx.pend && ctx.pend.filtro) return respFiltro(ctx.pend.filtro, c, ctx.dia);
        if (it === 'orden' && ctx.pend && ctx.pend.orden) return respOrden(ctx.pend.orden, c, ctx.dia);
        if (it === 'agenda') return respAgenda(ctx.pend && ctx.pend.agenda || { t: '' }, c);
        return respDia(ctx.dia || 'Domingo de Ramos', c);
      }
      const r0 = Resp();
      if (enPeligro(raw)) { // antes que nada, y sin personaje: ni bromas, ni chips, ni «eso no lo sé»
        ctx.modo = null; ctx.pend = null;
        P(r0, 'Esto es más importante que cualquier cofradía. Si estás pensando en hacerte daño o en quitarte la vida, llama ahora al 024: es gratis, confidencial y atienden a cualquier hora, todos los días.');
        P(r0, 'Si estás en peligro ahora mismo, llama al 112. Y si puedes, cuéntaselo a alguien de confianza y no te quedes a solas.');
        A(r0, [['Llamar al 024', 'tel:024'], ['Llamar al 112', 'tel:112']]); r0.flojo = true; r0.serio = true; return cerrar(r0);
      }
      if (ctx.modo === 'sugerencia') {
        const n0 = norm(raw);
        if (/^(un dato esta mal|falta informacion|tengo una idea|enviar una sugerencia)$/.test(n0)) { P(r0, 'Venga, cuéntamelo: qué está mal o qué falta, y de qué hermandad o página.'); return cerrar(r0); }
        if (n0.length > 3) { ctx.modo = null; r0.accion = { tipo: 'sugerencia', texto: raw, hermandad: ctx.herm || '' }; return cerrar(r0); }
      }
      const e = entender(raw);
      let intent = e.intent;
      { const g = glosario(e.rawA) || glosario(e.t) || fueraDeTema(e.rawA, e) || fueraDeTema(e.t, e) || porBarrio(e); if (g) return g; } // primero tal como lo escribe (el corrector cambia «saeta» por «santa»)
      if (intent === 'tiempo') { const r = Resp(); P(r, 'Del tiempo no sé nada, cuñao: no me la juego. Si llueve, cada hermandad decide ese mismo día si sale. La previsión, mírala en la AEMET, que es la oficial.'); A(r, [['Previsión de la AEMET', 'https://www.aemet.es/es/eltiempo/prediccion/municipios']]); r.flojo = true; return cerrar(r); }
      switch (intent) {
        case 'hola': P(r0, azar(HOLA)); C(r0, SUGS_INICIO.slice(0, 3)); return cerrar(r0);
        case 'gracias': P(r0, azar(GRACIAS)); return cerrar(r0);
        case 'juegos': if (!D.juegos) break;
          P(r0, azar(['¿Echamos una partida mientras esperas? Que la bulla tiene sus tiempos muertos y yo no.', 'Venga, una partidita. Todo sale de las fichas de la web, así que si fallas, aprendes.', 'Aquí se viene a aprender jugando, cuñao. Elige.']));
          A(r0, [['El reto de hoy', BASE + 'juegos/#j=reto'], ['El Trivial de las Ocho', BASE + 'juegos/#j=trivial'], ['¿Qué hermandad es?', BASE + 'juegos/#j=adivina'], ['Todos los juegos', BASE + 'juegos/']]);
          return cerrar(r0);
        case 'quien': P(r0, 'Soy erCuñao: el que sabe dónde va cada cofradía, a qué hora sale, quién talló sus imágenes y qué banda lleva detrás. No soy una inteligencia artificial: contesto con los datos del portal, y si algo no lo sé, te lo digo.'); C(r0, SUGS_INICIO.slice(0, 3)); return cerrar(r0);
        case 'ayuda':
          P(r0, 'Pregúntame cosas como:');
          LI(r0, ['¿Qué sale hoy en Sevilla? / ¿Y el martes?', '¿A qué hora sale la Esperanza de Triana?', '¿Por dónde pasa el Cautivo de Málaga?', '¿Cuándo pasa la Macarena por la Campana?', '¿Quién talló el Cristo del Cachorro?', '¿Qué banda lleva la Paloma?', '¿Quién es Juan de Mesa?', '¿Cuántas hermandades tiene Jaén?', '¿Cuánto falta para la Semana Santa?', 'Noticias de Granada', D.juegos ? '¿Echamos una partida?' : null].filter(Boolean).map((x) => ({ x })));
          C(r0, ['¿Qué sale hoy?', 'Noticias de Sevilla']); return cerrar(r0);
        case 'sugerencia':
          ctx.modo = 'sugerencia';
          P(r0, 'Venga, cuéntamelo con detalle: qué está mal o qué falta, y de qué hermandad o página. Lo leemos todo y lo revisamos con su fuente.');
          C(r0, ['Un dato está mal', 'Falta información', 'Tengo una idea']); return cerrar(r0);
      }
      // «¿y …?» sin pregunta propia hereda la anterior
      const sigue = /^y\b/.test(e.t) || e.t.split(' ').length <= 3;
      if (!intent && sigue && ctx.intent && ctx.intent !== 'info') intent = ctx.intent;
      // jornada a partir de «hoy», «mañana», «el día siguiente»
      let dia = e.dia || null;
      if (!dia && e.diaRel != null) { dia = jornadaDeFecha(hoyISO(e.diaRel)); e.fueraDeFecha = !dia; }
      if (!dia && e.fechaISO) { dia = jornadaDeFecha(e.fechaISO); e.fueraDeFecha = !dia; }
      if (!dia && e.diaSig && ctx.dia) dia = CANON[CANON.indexOf(ctx.dia) + 1] || null;
      if (!dia && e.tFiltro && sigue && ctx.dia && ctx.intent === 'lista') dia = ctx.dia;
      e.dia = dia;

      if (intent === 'falta' && e.toks.every((t) => /^\d{4}$/.test(t))) return respFalta(e);
      // imaginero con nombre y apellidos antes que las palabras sueltas de los titulares («¿De dónde era Antonio León Ortega?»)
      if (intent !== 'autor' && intent !== 'pasapor') {
        const im = I.map((x, i) => [i, norm(x[1])]).filter((x) => x[1].indexOf(' ') > 0 && new RegExp('(^| )' + x[1] + '( |$)').test(e.t)).sort((a, b) => b[1].length - a[1].length)[0];
        if (im) return respImag(im[0]);
      }
      if (intent === 'finde') return respFinde(e);
      if (intent === 'curiosidad') return respCuriosidad();
      if (intent === 'antigua') {
        const c = e.ciudad || ctx.ciudad || pagina() || preferida();
        if (!e.ciudad && /\b(andalucia|de todas|las ocho|las 8|de toda|del mundo|de espana)\b/.test(e.t)) return respAntigua(null);
        if (c) return respAntigua(c);
        const r = Resp(); P(r, '¿De qué capital?'); ctx.intent = 'antigua'; return preguntaCiudad(r, null, 'antigua');
      }
      // hermandad
      let bh = buscarHerm(e);
      // con «pasa por…», la hermandad se busca antes del lugar: el lugar puede llevar el nombre de otra («J. del Gran Poder», «Puerta del Perdón»)
      if (intent === 'pasapor' && e.lugar && e.antesLugar) {
        const ta = new Set(e.antesLugar.split(' ')), b2 = buscarHerm(Object.assign({}, e, { t: e.antesLugar, tSinDia: null, toks: e.toks.filter((t) => ta.has(t)) }));
        if (b2.elegida || b2.dudas) bh = b2;
      }
      // si el nombre que casa ya lleva una palabra de intención («El Vía Crucis», «La Cena»), la intención sale del resto de la pregunta
      // «el Traslado de Córdoba»: la palabra de agenda es el nombre de la hermandad, no una pregunta por su agenda
      if (intent === 'agenda' && bh.elegida && !bh.elegida.frase) { const nt = new Set(toks(bh.elegida.h.n)); const resto = e.t.split(' ').filter((w) => !nt.has(w)).join(' '); if (intencion(resto) !== 'agenda') intent = intencion(resto); }
      if (bh.elegida && bh.elegida.frase && intencion(bh.elegida.frase) && intent !== 'pasapor') { intent = intencion((' ' + e.t + ' ').replace(' ' + bh.elegida.frase + ' ', ' ').trim()); if (intent === 'pasapor' && !e.lugar) e.lugar = e.lugarC; }
      // «pasa por X»: si la hermandad solo sale de las palabras del lugar, es una búsqueda de lugar
      if (intent === 'pasapor' && e.lugar && /\b(carrera|tribuna)\b/.test(e.lugar) && !/\b(catedral|sicb|s i c b)\b/.test(e.lugar)) { intent = 'carrera'; e.lugar = null; }
      // «¿cuándo pasa la Macarena por la Campana?»: con varias Macarenas, manda la que tiene esa calle en su itinerario
      if (intent === 'pasapor' && bh.dudas && e.lugar) {
        const cs = [...new Set(bh.dudas.map((d) => d.h.c))].filter((c) => !tengoCiudad(c));
        if (cs.length) return necesitaVarios(cs);
        const con = bh.dudas.filter((d) => { const R = CIUDADES[d.h.c].r[d.h.s]; if (!R) return false; const lu = toks(e.lugar).filter((t) => !d.usadas.includes(stem(t))).join(' '); return lu && (buscarLugar(R.p, lu, d.h).length || buscarLugar((R.c || []).map((l) => ['', l, 0, 0]), lu, d.h).length); });
        if (con.length === 1) { bh.elegida = con[0]; bh.dudas = null; }
      }
      if (intent === 'pasapor' && bh.lista.length && e.lugar) {
        // el lugar es lo que queda tras quitar el nombre de la hermandad («por la Campana la Macarena» → «Campana»)
        const x = bh.elegida || bh.lista[0];
        const quitar = new Set(x.usadas);
        IDX.find((i) => i.h.s === x.h.s).frases.forEach((f) => f.split(' ').forEach((w) => quitar.add(stem(w))));
        const resto = toks(e.lugar).filter((t) => !quitar.has(stem(t)) && !STOP.has(t) && !(e.ciudad && t === norm(nombreCiudad(e.ciudad))) && !e.usadas.has(t));
        // las hermandades van antes que las calles: si el «lugar» es justo el nombre de una cofradía («pasa por la Esperanza de Triana»), se habla de ella
        if (!resto.length && x.frase) { intent = 'recorrido'; e.lugar = null; }
        else if (!resto.length) { bh.lista = []; bh.elegida = null; bh.dudas = null; }
        else e.lugar = resto.join(' ');
      }
      // repertorio de una banda («¿qué marchas de cornetas toca Tres Caídas?»)
      if (intent === 'repertorio' || (intent === 'marchas' && /\b(toca|tocan|tocaba|interpreta\w*)\b/.test(e.t))) {
        const bb = buscarEn(BIX, e, 3);
        const soloNombre = bb.length && bh.elegida && bh.elegida.frase && !/\b(banda|agrupacion|cornetas|tambores|capilla|filarmonica|musica de)\b/.test(e.t);
        if (soloNombre) return respHerm(bh.elegida.h, 'marchas', e);
        if (bb.length) return respRepertorio(bb[0].i, e);
        if (ctx.banda != null && !bh.elegida && !e.toks.filter((t) => t.length > 2).length) return respRepertorio(ctx.banda, e);
        if (intent === 'repertorio' && !bh.elegida && (e.ciudad || e.dia) && !/\b(banda|agrupacion|capilla|filarmonica)\b/.test(e.t)) return respMusica(e.ciudad || ctx.ciudad, e.dia);
        if (intent === 'repertorio' && !bh.elegida) {
          const r = Resp(); ctx.intent = 'repertorio';
          P(r, 'Esa banda no la encuentro entre las que tengo, cuñao. Dímela con su nombre completo (por ejemplo, «Tres Caídas de Triana»); y si falta, mándamela con su fuente.');
          A(r, [['Ver las bandas', BASE + 'bandas/'], ['Sugerir', L.sugerir(raw)]]); r.flojo = true;
          return cerrar(r);
        }
      }
      // un compositor nombrado casi entero («marchas de José Luis de la Torre Castellano», «de Juan Luís del Valle Pérez») manda sobre la
      // hermandad que solo casa con una de sus palabras («el Puerto de la Torre», «el Valle»)
      if ((intent == null || intent === 'marchas' || intent === 'compositor') && !e.dia && e.toks.filter((t) => t.length > 2).length >= 3) {
        if (!MD['m/autores']) return necesitaVarios(['m/autores']);
        const au = buscarAutor(e), top = bh.elegida || bh.lista[0];
        if (au.length && au[0].k >= 3 && au[0].cubre >= 0.66 && (!top || au[0].k > (top.usadas || []).length)) { const f2 = TROZOS_FALTAN(MD['m/autores'][au[0].i][2].split('')); if (f2.length) return necesitaVarios(f2.map((k) => 'm/' + k)); return respMarchasAutor(au[0].i, e); }
      }
      // un título de marcha entero («Soberana y Jaenera») manda sobre una hermandad que solo casa con parte de la pregunta
      if ((intent == null || intent === 'marchas') && !e.dia) {
        const top = bh.elegida || bh.lista[0], cn = e.ciudad ? norm(nombreCiudad(e.ciudad)) : '';
        const sig = [...new Set(tokM(e.rawA || e.raw || e.t))].filter((t) => t.length > 2 && !PAL_PREG.has(t) && !STOP.has(t) && !CLAVE.has(t) && t !== cn);
        if (sig.length >= 2 && (!top || (!top.frase && sig.some((t) => top.usadas.indexOf(stem(t)) < 0)))) {
          const falta = TROZOS_FALTAN(trozosPregunta(e).slice(0, 4));
          if (!MD['m/autores'] || falta.length) return necesitaVarios((MD['m/autores'] ? [] : ['m/autores']).concat(falta.map((k) => 'm/' + k)));
          const t = buscarTitulo(e).filter((x) => x.exacto);
          if (t.length) return respMarchaTitulo(t);
        }
      }
      // marchas del catálogo entero: título («¿quién compuso Amarguras?») o compositor («marchas de Abel Moreno»)
      const marchaGlobal = intent === 'compositor' || (intent === 'marchas' && !bh.elegida && !bh.dudas && !(ctx.herm && sigue && !e.toks.filter((t) => t.length > 2).length));
      if (marchaGlobal) {
        if (!MD['m/autores']) return necesitaVarios(['m/autores']);
        const falta = TROZOS_FALTAN(trozosPregunta(e));
        const au = buscarAutor(e);
        if (intent === 'compositor' || !au.length) {
          if (falta.length) return necesitaVarios(falta.map((k) => 'm/' + k));
          const t = buscarTitulo(e).filter((x) => /«|"/.test(e.raw || '') || tokM(x.m[0]).some((w) => !PAL_PREG.has(w) && !STOP.has(w)));
          if (t.length) return respMarchaTitulo(t);
        }
        if (au.length && !(intent === 'compositor' && /\b(compuso|compusieron|de quien es|autor de|quien escribio)\b/.test(e.t))) {
          const f2 = TROZOS_FALTAN(MD['m/autores'][au[0].i][2].split(''));
          if (f2.length) return necesitaVarios(f2.map((k) => 'm/' + k));
          return respMarchasAutor(au[0].i, e);
        }
        // «¿quién compuso las marchas de la Estrella?»: si hay hermandad, sus marchas dedicadas
        if (!bh.elegida) {
          const r = Resp(); ctx.intent = 'compositor';
          P(r, 'Esa marcha no la encuentro en el catálogo de Marchas, cuñao. Prueba con el título exacto o con el nombre del compositor; y si falta, mándamela con su fuente.');
          A(r, [['Buscar en Marchas', L.marchas()], ['Sugerir', L.sugerir(raw)]]); r.flojo = true;
          return cerrar(r);
        }
        intent = 'marchas';
      }
      // «¿qué cofradías de Jaén llevan cornetas y tambores?»
      if ((intent === 'banda' || intent === 'repertorio' || intent === 'lista') && e.form && /\b(que|cuales|quienes) (cofradias|hermandades|procesiones|pasos)\b|\bquien(es)? (lleva|llevan)\b|\b(cofradias|hermandades) (que|con) (lleva|llevan)\b/.test(e.t)) return respConForm(e.ciudad || ctx.ciudad || null, e.form, e.dia);
      // banda «¿a quién acompaña…?»
      const inversa = /\b(a quien|a quienes|a que (hermandad|cofradia)\w*|con quien|que hermandades|que cofradias|donde toca|a cuales)\b/.test(e.t) && (intent === 'banda' || /\b(banda|agrupacion|cornetas|tambores|musica)\b/.test(e.t));
      if (inversa) {
        const bb = buscarEn(BIX, e, 3);
        if (bb.length) return respBanda(bb[0].i);
      }
      // imaginero
      const imagTxt = intent === 'imaginero' || (intent === 'autor' && !bh.lista.length);
      if (imagTxt || !bh.lista.length) {
        const ii = buscarEn(IIX, e, imagTxt ? 2.5 : 5);
        if (!ii.length && imagTxt) { const rt = porAutoria(e); if (rt) return rt; }
        if (ii.length && (imagTxt || ii[0].k >= 2)) {
          const top = ii[0].p, dudas = ii.filter((x) => x.p >= top - 0.5);
          if (dudas.length > 1 && dudas[0].k === dudas[1].k) { const rt = porAutoria(e); if (rt) return rt; }
          if (dudas.length > 1 && dudas[0].k === dudas[1].k) { const r = Resp(); P(r, '¿Qué imaginero, cuñao?'); C(r, dudas.slice(0, 6).map((d) => [I[d.i][1], 'Quién es ' + I[d.i][1]])); return cerrar(r); }
          return respImag(ii[0].i);
        }
        if (intent === 'imaginero' && ctx.imag != null && !e.toks.length) return respImag(ctx.imag);
      }
      const necesitaHerm = ['hora', 'cuando', 'sede', 'autor', 'banda', 'marchas', 'recorrido', 'pasapor', 'carrera', 'entrada', 'historia', 'pasos', 'web', 'titulares', 'habito', 'oficial', 'duracion', 'orden', 'sinDato', 'agenda'];
      // «¿cuál es la primera de Jaén?» o «¿qué sale el jueves antes de las 19:00?»: lista, no una hermandad suelta
      if (bh.fuera && (intent == null || intent === 'info' || necesitaHerm.indexOf(intent) >= 0)) return respFuera(bh.fuera, e, intent);
      const deUna = e.franja && ['recorrido', 'pasapor', 'carrera', 'entrada'].indexOf(intent) >= 0 && (bh.elegida || (ctx.herm && sigue));
      const listaFiltrada = (intent === 'orden' || e.tFiltro) && !deUna && !e.fueraDeFecha && !(bh.elegida && bh.elegida.s >= 4);
      if (bh.elegida && !listaFiltrada) return respHerm(bh.elegida.h, intent && intent !== 'lista' && intent !== 'cuantas' && intent !== 'falta' ? intent : (intent === 'lista' && !dia ? 'hora' : 'info'), e);
      if (listaFiltrada) {
        const c = e.ciudad || ctx.ciudad || pagina() || preferida();
        if (intent === 'orden') {
          if (c) return respOrden(e, c, dia);
          const r = Resp(); P(r, '¿De qué capital?'); ctx.pend = { orden: { t: e.t } }; ctx.dia = dia; return preguntaCiudad(r, dia, 'orden');
        }
        if (c || dia) return respFiltro(e, c, dia);
        const r = Resp(); P(r, '¿De qué capital?'); ctx.pend = { filtro: { desde: e.desde, hasta: e.hasta, franja: e.franja } }; ctx.dia = dia; return preguntaCiudad(r, dia, 'filtro');
      }
      if (bh.dudas) return respDudas(bh.dudas, intent && necesitaHerm.indexOf(intent) >= 0 || intent === 'cerca' ? intent : 'info', e);
      if (intent === 'falta') return respFalta(e);
      if (intent === 'agenda' && !(ctx.herm && sigue)) {
        const c = e.ciudad || ctx.ciudad || pagina() || preferida();
        if (c) return respAgenda(e, c);
        const r = Resp(); P(r, '¿De qué capital quieres la agenda?'); ctx.pend = { agenda: { t: e.t } }; return preguntaCiudad(r, null, 'agenda');
      }
      if (intent === 'sinDato' && !ctx.herm) { const r = Resp(); P(r, 'Ese dato no lo tengo, cuñao, y no me lo voy a inventar. Si lo sabes con su fuente, mándamelo.'); A(r, [['Sugerir', L.sugerir(raw)]]); r.flojo = true; return cerrar(r); }
      if (intent === 'noticias') {
        const c = e.ciudad || ctx.ciudad || pagina() || preferida();
        if (c) return respNoticias(c);
        if ((D.nt || []).length) return respNoticiasTodas(/\b(hoy|ahora)\b/.test(e.t || ''));
        const r = Resp(); P(r, '¿Noticias de qué capital?'); ctx.intent = 'noticias'; return preguntaCiudad(r, null, 'noticias');
      }
      // banda nombrada sin hermandad: a quién acompaña
      if (intent === 'banda' && !ctx.herm || (intent === 'banda' && e.toks.length >= 2)) { const bb = buscarEn(BIX, e, 4); if (bb.length) return respBanda(bb[0].i); }
      // pregunta sobre «ella» (la última hermandad)
      if (intent && necesitaHerm.indexOf(intent) >= 0 && ctx.herm && !e.ciudad && !(dia && intent === 'hora')) {
        if (intent === 'pasapor' && !e.lugar) e.lugar = e.toks.join(' ');
        return respHerm(POR_SLUG.get(ctx.herm), intent, e);
      }
      if (intent === 'cerca' && ctx.herm && !e.ciudad && !dia) return respHerm(POR_SLUG.get(ctx.herm), 'cerca', e);
      const ciudad = e.ciudad || (sigue || dia || intent ? ctx.ciudad : null);
      if (intent === 'cuantas') return respCuantas(e.ciudad || ctx.ciudad, dia);
      if (intent === 'pasapor' && e.lugar) {
        const c = ciudad || pagina() || preferida();
        if (c) return respPasanPor(c, e);
        const r = Resp(); P(r, '¿En qué ciudad está ese sitio?'); ctx.pend = { lugar: e.lugar }; ctx.dia = dia; return preguntaCiudad(r, null, 'pasapor');
      }
      if (intent === 'cerca') {
        const c = ciudad || pagina() || preferida(), d = dia || jornadaDeFecha(hoyISO(0));
        if (c) return respCerca(c, d);
        const r = Resp(); P(r, '¿En qué ciudad estás?'); return preguntaCiudad(r, d, 'cerca');
      }
      if (dia || e.fueraDeFecha) {
        // fuera de Semana Santa: salidas extraordinarias, vía crucis y cultos de ese día (o lo próximo que haya)
        if (!dia) return respActos(e.fechaISO || hoyISO(e.diaRel || 0), e.ciudad || null, e);
        const c = ciudad || pagina() || preferida();
        if (!c) { const r = Resp(); P(r, '¿De qué capital? Que ' + art(dia) + ' sale mucha gente en las ocho.'); return preguntaCiudad(r, dia, 'lista'); }
        return respDia(dia, c);
      }
      if (e.ciudad) {
        if (ctx.dia && sigue && (ctx.intent === 'lista')) return respDia(ctx.dia, e.ciudad);
        const r = Resp(), c = e.ciudad; ctx.ciudad = c; ctx.intent = null;
        const ci = (D.ci || {})[c];
        P(r, nombreCiudad(c) + (ci ? ': ' + (ci[2] || ci[0] + ' ' + ci[1]) + ', y de todas tengo ficha' : ': tengo ' + H.filter((h) => h.c === c).length + ' fichas') + '. ¿Qué quieres saber?');
        A(r, [['Semana Santa de ' + nombreCiudad(c), L.capital(c)]]);
        C(r, ['¿Qué sale hoy en ' + nombreCiudad(c) + '?', 'Domingo de Ramos en ' + nombreCiudad(c), 'Noticias de ' + nombreCiudad(c)]);
        return cerrar(r);
      }
      if (/\b(obras?|tallas?|imagenes|esculturas?|hizo|tallo|esculpio|imaginero|escultor\w*)\b/.test(e.t)) { const rt = porAutoria(e); if (rt) return rt; }
      if (intent && necesitaHerm.indexOf(intent) >= 0) { const r = Resp(); P(r, '¿De qué cofradía me hablas? Dime su nombre, su titular o su apodo.'); r.flojo = true; return cerrar(r); }
      const r = Resp();
      P(r, azar(NOSE));
      A(r, [['Buscarlo en el portal', L.buscar(raw)], ['Sugerir', L.sugerir(raw)]]);
      C(r, ['¿Qué sabes hacer?']);
      r.flojo = true; r.nose = true;
      return cerrar(r);
    }
    return {
      responder, ctx, SUGS_INICIO, HOLA: () => azar(HOLA), chipsPagina,
      cargarCiudad: (c, datos) => { if (/^m\//.test(c)) MD[c] = datos; else CIUDADES[c] = datos; },
      cargarDatos: (c, datos) => { if (/^m\//.test(c)) MD[c] = datos; else CIUDADES[c] = datos; },
      tieneCiudad: tengoCiudad,
      _interno: { norm, stem, distancia, entender, buscarHerm, corrige },
    };
  }

  // ================= Node (pruebas) =================
  if (typeof module === 'object' && module && module.exports) { module.exports = { crearMotor, norm }; }
  // en el navegador, la interfaz (cunao-ui.js) lo pide al abrir la hoja
  if (typeof window !== 'undefined') { window.OC_CUNAO_MOTOR = { crearMotor }; try { window.dispatchEvent(new Event('oc-cunao-motor')); } catch (e) { } }
})(this);
