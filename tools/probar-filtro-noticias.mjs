// Ocho Capitales · prueba del filtro de noticias (site/filtro-noticias.mjs) con titulares reales que se colaron o que no deben perderse.
// Uso: node tools/probar-filtro-noticias.mjs   → código 1 si alguno cae del lado que no es
import { clasificar } from '../site/filtro-noticias.mjs';

const n = (titulo, x = {}) => ({ titulo, extracto: '', fuente: 'ABC', tipo: 'prensa', ciudades: [], url: 'https://ejemplo.es/a/b.html', ...x });
const CORDOBA = { fuente: 'El Día de Córdoba', ciudades: ['cordoba'] };
const lesion = 'El de Lagos, que sigue con su procesión de recuperación de su lesión, sella su continuidad con la entidad blanquiverde para la próxima temporada';
const FUERA = [
  // 23-dic-2026: baloncesto con foto grande en la portada de Noticias, por «procesión» en sentido figurado
  n('El Cajasol Coto Córdoba mueve ficha y renueva a Mike Nuga hasta 2028', { ...CORDOBA, extracto: lesion, url: 'https://www.eldiadecordoba.es/deportes/cajasol-coto-cordoba-mueve-ficha_0_1.html' }),
  // la misma sin la sección en la dirección, y con la dirección de deportes pero sin palabras de deporte
  n('El Cajasol Coto Córdoba mueve ficha y renueva a Mike Nuga hasta 2028', { ...CORDOBA, extracto: lesion }),
  n('Procesión de bajas en el equipo de Córdoba', { ...CORDOBA, url: 'https://www.eldiadecordoba.es/deportes/procesion-bajas_0_2.html' }),
  n('El besamanos del delantero centro del Málaga', { ciudades: ['malaga'] }),
  n('Más de 3.200 hogares de Dos Hermanas reciben el Ingreso Mínimo Vital', { extracto: 'El municipio nazareno registra 230 prestaciones. El mapa en Sevilla', ciudades: ['sevilla'] }),
  n('Las obras para crear 10 kilómetros de rutas verdes en Granada arrancarán en Semana Santa', { ciudades: ['granada'] }),
  n('Los mejores planes para esta Semana Santa de 2026 en Sevilla', { tipo: 'agregador', fuente: 'Sevilla Secreta', ciudades: ['sevilla'] }),
  n('Distinciones honoríficas 2027 de la Agrupación de Cofradías de Priego de Córdoba', { tipo: 'agregador', fuente: 'Periódico Adarve', ciudades: ['cordoba'] }),
  n('El pregón de la Semana Santa de San Roque 2027', { tipo: 'agregador', fuente: 'Portal de Cádiz', ciudades: ['cadiz'] }),
  n('TikTok · COFRADES EN EL MUNDO OFICIAL', { tipo: 'agregador', fuente: 'Howl.Link', ciudades: ['sevilla'] }),
];
const DENTRO = [
  n('La Macarena restaura el bordado del faldón delantero del palio en Sevilla', { ciudades: ['sevilla'] }),
  n('La Quinta Angustia de Córdoba saldrá en vísperas de Semana Santa', CORDOBA),
  n('La hermandad de San Roque de Sevilla estrena manto', { ciudades: ['sevilla'] }),
  n('Cambio de capataz y de banda para el paso de la Soledad de Santo Entierro', { fuente: 'Diario de Cádiz', ciudades: ['cadiz'] }),
  n('Noel Baltanás, único candidato a hermano mayor de la cofradía de las Penas de Córdoba', { ciudades: ['cordoba'] }),
  n('Un simulador permite dirigir tronos de la Semana Santa de Málaga por la calle Carretería', { fuente: 'Málaga Hoy', ciudades: ['malaga'] }),
  n('Las cofradías de Jaén, pendientes de las obras de la plaza de la Constitución', { fuente: 'COPE', tipo: 'agregador', ciudades: ['jaen'] }),
];
let mal = 0;
for (const [lista, debe] of [[FUERA, false], [DENTRO, true]]) for (const x of lista) {
  const c = clasificar(x);
  if (c.entra !== debe) { mal++; console.log(`::error::${debe ? 'se pierde' : 'se cuela'}: «${x.titulo}» (${c.motivo})`); }
}
console.log(`Filtro de noticias: ${FUERA.length + DENTRO.length} titulares, ${mal} mal`);
process.exit(mal ? 1 : 0);
