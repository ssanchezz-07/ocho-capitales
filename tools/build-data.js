// Transforma data-raw.json (artefacto original) en portal-cofrade/data/portal.json
const fs = require('fs');
const path = require('path');
const raw = require('../data-raw.json');
const ENR = {};
for (const c of ['sevilla', 'malaga', 'granada', 'cordoba', 'cadiz', 'huelva', 'almeria', 'jaen']) ENR[c] = require('./enrich-' + c + '.js');
const AG = 'https://agrupaciondecofradias.com/hermandades/';
const IMG = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'images.json'), 'utf8'));
const ALM_MUS = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'almeria-musica-2026.json'), 'utf8'));
const GR_MARCHAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'granada-marchas.json'), 'utf8'));
// Complementos verificados (tools/sources/complementos.json): se usan al leer los titulares y al final
const COMP_FILE = path.join(__dirname, 'sources', 'complementos.json');
const COMP = fs.existsSync(COMP_FILE) ? JSON.parse(fs.readFileSync(COMP_FILE, 'utf8')) : {};
const imgOf = (k) => { const i = IMG[k]; return i ? { src: i.thumb, w: i.w, h: i.h, autor: i.autor, licencia: i.licencia, licurl: i.licurl || '', pagina: i.page, escudo: !!i.escudo } : null; };

const slugify = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[«»"'()]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const CITY_NAMES = { sevilla:'Sevilla', malaga:'Málaga', granada:'Granada', cordoba:'Córdoba', cadiz:'Cádiz', huelva:'Huelva', almeria:'Almería', jaen:'Jaén' };

// Hermandades de cada capital (revisadas el 2-nov-2026 nombre a nombre en la nómina de su consejo, federación o agrupación).
// Forma A (decisión de Pablo, 2-nov): el número grande es el total de fichas de la web y lo oficial va entre paréntesis («corto»:
// cabecera, láminas, colgaduras y buscador). En los datos clave, «texto» cuenta la nómina oficial y «fuera» nombra, con su día,
// cada hermandad con ficha que no está en ella. Ninguna ficha se quita. La cifra de bandas no se enseña (decisión de Pablo).
// Córdoba: la página de agrupadas muestra el contador «3» encima de 4 fichas (Lágrimas, Presentación, Dolores de Alcolea
// y La O); se cuentan las 4 fichas. Una corporación con dos salidas cuenta una vez: Fusionadas (Málaga), La Cañilla
// (Granada), la Resurrección y Columna (Cádiz, dos entradas en el menú del Consejo) y la Vera Cruz (Jaén, dos en el de la Agrupación). Sevilla: la lista está en las páginas por día que cuelgan de la URL de la fuente.
// 5-nov (Pablo, «que cuadren»): Málaga, 42 hermandades de la Agrupación más su titular, el Resucitado; Cádiz, 31 (la Humillación es
// un cortejo de la Piedad). «extra»: más fuentes de la fila de hermandades en los datos clave.
// 14-nov (Colabora y Pablo, «Si»): Málaga, 41 agrupadas. Servitas tiene ficha en el directorio de la Agrupación, pero es una orden
// seglar (Orden Tercera), no una hermandad agrupada. Unicaja (convenio con la Agrupación, 16-oct-2024): «las 41 hermandades que
// integran el organismo cofrade». Las 50 fichas no cambian: 41 agrupadas, Servitas y 8 de Vísperas.
const CIFRAS = {
  sevilla: { n: 71, nombre: 'hermandades', corto: '71 hermandades (11 de Vísperas)', texto: '71 de penitencia en el Consejo: 60 de Domingo de Ramos a Resurrección y 11 en las Vísperas, el Viernes de Dolores y el Sábado de Pasión', fuente: ['Consejo General de Hermandades y Cofradías', 'https://www.hermandades-de-sevilla.org/hermandades/penitencia/'], extra: ['https://lavozdesevilla.es/viernes-de-dolores-en-sevilla-seis-cofradias-en-la-calle-y-una-herramienta-para-encontrarlas/', 'https://lavozdesevilla.es/viernes-dolores-sevilla-2026/'], fuera: 'La Borriquita, que tiene ficha propia, sale con la Hermandad del Amor. Además, el Viernes de Dolores sale en Rochelambert la Agrupación Parroquial Paz y Misericordia (18:00), que no es hermandad de penitencia ni está entre las 71 del Consejo.' },
  malaga: { n: 50, nombre: 'hermandades', corto: '50 hermandades (41 de la Agrupación, Servitas y 8 de Vísperas)', texto: '41 hermandades en la Agrupación de Cofradías, contando las Fusionadas como una sola, más el Cristo Resucitado, titular de la propia Agrupación; en la calle son 44 cortejos, porque las Fusionadas salen tres días', fuente: ['Agrupación de Cofradías', 'https://agrupaciondecofradias.com/hermandades/'], extra: ['https://www.unicajabanco.com/es/sala-de-comunicacion/buscador-noticias/2024/10/nuevo-convenio-de-colaboracion-con-la-agrupacion-de-cofradias-de', 'https://agrupaciondecofradias.com/hermandades/servitas/', 'https://agrupaciondecofradias.com/hermandades/directorio/','https://agrupaciondecofradias.com/hermandades/fusionadas/', 'https://agrupaciondecofradias.com/titulares/', 'https://es.wikipedia.org/wiki/Corporaciones_no_agrupadas_de_la_Semana_Santa_de_M%C3%A1laga', 'https://malagaguia.com/agenda/viernes-de-dolores-2026-horarios-traslados-procesiones-no-agrupadas/', 'https://malagaguia.com/agenda/sabado-de-pasion-2026-horarios-de-traslados-y-procesiones/', 'https://www.elespanol.com/malaga/cultura/cofradias/20260328/horarios-recorridos-traslados-procesiones-sabado-pasion-malaga/1003744187930_0.html'], fuera: 'Servitas, que sale el Viernes Santo, es una orden seglar, no una hermandad agrupada. Además, 8 cortejos de Vísperas de corporaciones que no pertenecen a la Agrupación: Medinaceli (Martiricos), Dolores del Puerto de la Torre y Dolores de Churriana, el Viernes de Dolores; Mutilado (Clemencia), Desamparados, Verdad y Sagrario, Luz y Mar y Buen Camino (Gamarra), el Sábado de Pasión.' },
  granada: { n: 32, nombre: 'cofradías', corto: '32 cofradías (34 cortejos)', texto: '32 en la Real Federación, que forman 34 cortejos', fuente: ['Real Federación de Hermandades y Cofradías', 'https://hermandadesdegranada.com/'], fuera: 'La Cañilla sale tres veces: el Martes Santo, el Viernes Santo («Tres de la Tarde») y el Domingo de Resurrección (Facundillos).' },
  cordoba: { n: 44, nombre: 'hermandades', corto: '43 hermandades y 1 pro-hermandad (42 de la Agrupación)', texto: '42 en la Agrupación: 39 en la carrera oficial por días y 3 agrupadas que procesionan aparte (Lágrimas, Dolores de Alcolea y La O); la Presentación al Pueblo sale el Lunes Santo desde 2026', fuente: ['Agrupación de Hermandades y Cofradías', 'https://www.hermandadesdecordoba.es/hermandades-agrupadas/'], extra: ['https://www.hermandadesdecordoba.es/wp-content/uploads/2026/10/LIBRITO-DE-ITINERARIOS-Y-HORARIOS.pdf', 'https://www.hermandadesdecordoba.es/hermandades-agrupadas/hermandad-de-la-presentacion-al-pueblo/', 'https://www.hermandadesdecordoba.es/wp-content/uploads/2026/10/ITINERARIO-2026.pdf', 'https://cordopolis.eldiario.es/cordoba-hoy/local/directo-sigue-directo-sabado-pasion_6_13106270_1120926.html', 'https://es.wikipedia.org/wiki/Semana_Santa_en_C%C3%B3rdoba', 'https://es.wikipedia.org/wiki/Hermandad_de_la_Compasi%C3%B3n_(C%C3%B3rdoba)', 'https://cordopolis.eldiario.es/el-cirineo/sabado-pasion-2026-cordoba_1_13100513.html'], fuera: 'Además, la Sangre de El Higuerón, hermandad que no pertenece a la Agrupación, y la pro-hermandad del Traslado al Sepulcro, que salen el Sábado de Pasión.' },
  cadiz: { n: 31, nombre: 'hermandades', corto: '31 hermandades (30 del Consejo)', texto: '30 de penitencia en el Consejo Local, con 31 salidas: 28 de Domingo de Ramos a Resurrección y 2 en las Vísperas (Servitas y Obediencia); la Archicofradía de la Resurrección sale el Martes Santo (la Columna) y el Domingo de Resurrección', fuente: ['Consejo Local de Hermandades y Cofradías', 'https://consejocofradiascadiz.es/hermandades-y-cofradias-penitencia'], extra: ['https://consejocofradiascadiz.es/piedad', 'https://consejocofradiascadiz.es/la-palabra-del-periodista-pablo-manuel-durio-anuncia-ya-una-nueva-semana-santa', 'https://files.qualifio.com/library/prisa_noticias/emails/emisoras%20varios/cruz%20de%20gu%C3%ADa%20radio%20c%C3%A1diz%202026.pdf', 'https://semanasantacadiz.com/ecce-mater/', 'https://es.wikipedia.org/wiki/Semana_Santa_en_Cádiz'], fuera: 'Además, Ecce Mater Tua (Sábado Santo), que no figura en la nómina del Consejo. La Humillación (Sábado de Pasión) es un cortejo de la cofradía de la Piedad.' },
  huelva: { n: 28, nombre: 'hermandades', corto: '28 hermandades (27 del Consejo)', texto: '27 de penitencia en el Consejo: 26 de Domingo de Ramos a Resurrección y 1 en las Vísperas (el Prado)', fuente: ['Consejo de Hermandades y Cofradías', 'https://consejohermandadeshuelva.es/hermandades-semana-santa-huelva/'], fuera: 'Además, La Bendición, del Sábado de Pasión, que no figura en la nómina del Consejo.' },
  almeria: { n: 23, nombre: 'hermandades', corto: '23 hermandades (22 de la Agrupación)', texto: '22 de penitencia en la Agrupación: 21 de Domingo de Ramos a Resurrección y 1 el Sábado de Pasión (la Unidad)', fuente: ['Agrupación de Hermandades y Cofradías', 'https://cofradiasdealmeria.es/penitencia/'], fuera: 'Además, la salida del Cristo de la Escucha en la Madrugá, que no figura en la nómina de la Agrupación.' },
  jaen: { n: 21, nombre: 'cofradías', corto: '21 cofradías (22 cortejos)', texto: '21 de Pasión en la Agrupación, con 22 cortejos de Domingo de Ramos a Resurrección; la Sentencia sale desde 2026; la Vera Cruz sale el Domingo de Ramos (Oración en el Huerto) y el Jueves Santo («los Civiles»)', fuente: ['Agrupación de Cofradías y Hermandades', 'https://cofradiasjaen.org/'], fuera: '' },
};
// Historia de cada capital, revisada el 2-nov-2026 frase a frase contra su fuente (se quitó lo que no constaba en ella)
const INTROS = {"sevilla":{"texto":["En sus comienzos, las cofradías sevillanas hacían estación de penitencia en iglesias y conventos cercanos a su sede. El sínodo de 1604 del cardenal Fernando Niño de Guevara las obligó a hacerla en la Catedral, y de aquellas normas nace la Semana Santa actual. Siguen procesionando imágenes de Juan Martínez Montañés, Juan de Mesa o Pedro Roldán, y el Cachorro de Ruiz Gijón.","En el siglo XX tallaron para sus cofradías Antonio Castillo Lastrucci, Antonio Illanes, Luis Ortega Bru, Francisco Buiza o Luis Álvarez Duarte. El bordador Juan Manuel Rodríguez Ojeda (1853-1930) cambió con sus diseños la estética de las cofradías, y Manuel López Farfán compuso marchas como «Pasan los campanilleros» (1924).","Los pasos van a costal. En 1973 Salvador Dorado, «el Penitente», sacó el Cristo de la Buena Muerte de los Estudiantes con una cuadrilla de hermanos costaleros; desde entonces los costaleros suelen ser hermanos de sus cofradías."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Sevilla"]},"malaga":{"texto":["Tras la conquista de Málaga por los Reyes Católicos en 1487 nacieron las primeras cofradías, al amparo de las órdenes religiosas que llegaban a la ciudad. Los incendios de templos de 1931 y la Guerra Civil se llevaron buena parte de sus imágenes; para reponerlas, las cofradías acudieron a Francisco Palma Burgos, José Gabriel Martín Simón, José Navas Parejo, Antonio Castillo Lastrucci o Pío Mollar, entre otros.","La Agrupación de Cofradías se fundó en 1921. En Málaga la imagen va en un trono, que llevan a varal los hombres de trono; lo levantan y lo bajan al toque de la campana de los mayordomos.","Solo algunas cofradías hacen estación dentro de la Catedral: a las demás se lo impide el tamaño de sus tronos, que no pasan por la verja de acceso. Es muy característica la escolta de cuerpos militares y de seguridad, como la Legión y la Marina con la congregación de Mena."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Málaga"]},"granada":{"texto":["Las primeras hermandades nacieron tras la toma de Granada en 1492. En 1561 se fundó la cofradía de sangre de la Soledad, las Chías, como tercera de la ciudad, tras las de la Vera Cruz y las Angustias. El renacer moderno empezó con la procesión del Santo Entierro Magno de 1909, y en 1927 se creó la Federación de Hermandades.","En su imaginería están José y Diego de Mora, José Risueño o Torcuato Ruiz del Peral y, en el siglo XX, Eduardo Espinosa Cuadros, Antonio Barbero Gor, Miguel Zúñiga o Manuel Ramos Corona. En 1936 Federico García Lorca escribió para Unión Radio una narración sobre la Semana Santa granadina."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Granada"]},"cordoba":{"texto":["Las procesiones y las hermandades de penitencia se multiplicaron en Córdoba desde el siglo XVI, con la Contrarreforma. Tras la destrucción de arte sacro de la ocupación francesa (1808), el edicto de 1819 del obispo Pedro Antonio de Trevilla prohibió todas las procesiones salvo un Santo Entierro oficial. La costumbre resurgió desde 1849, cuando el Ayuntamiento empezó a organizar el Santo Entierro del Viernes Santo, y en 1944 el obispo Adolfo Pérez Muñoz fundó la Agrupación de Hermandades y Cofradías.","Más de 150 años después, en 2016 y 2017, las cofradías cordobesas recuperaron la estación de penitencia en la Mezquita-Catedral. Juan Martínez Cerrillo, Amadeo Ruiz Olmos, Miguel Ángel González Jurado o Antonio Bernal firman muchas de sus imágenes."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Córdoba"]},"cadiz":{"texto":["El saqueo anglo-holandés de 1596 arrasó buena parte de la ciudad y los papeles de sus hermandades, aunque se sabe que la Vera+Cruz, el Nazareno y el Santo Entierro, ligadas al convento de San Francisco, son anteriores. Su imaginería reúne la escuela gaditano-genovesa (Jacinto Pimentel, Anton Maria Maragliano, Domenico Giscardi), al flamenco Peter Sterling, a José Montes de Oca y Francisco de Villegas y, ya en el siglo XX, a Francisco Buiza, Luis Ortega Bru, Luis González Rey o Miguel Láinez Capote.","Los pasos van a hombros, de costero a costero, con un andar más pausado que el de los costaleros, y los manigueteros marcan el compás con su horquilla. Son estrechos y de cierta altura para pasar por las calles del casco antiguo. En 1892 se constituyó la primera Junta de Cofradías de Cádiz, la más antigua de Andalucía."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Cádiz"]},"huelva":{"texto":["Las primeras noticias son de 1536, sobre la Virgen de los Dolores del Santo Entierro, y la cofradía del Nazareno se fundó en 1583. En la Guerra Civil se perdieron imágenes antiguas, como las primitivas del Nazareno. La reconstrucción lleva un nombre propio: Antonio León Ortega, que tuvo taller en Huelva desde 1938 y talló gran parte de las imágenes de su Semana Santa.","La Virgen de la Cinta, patrona de la ciudad, es protectora de las hermandades. El Consejo de Hermandades (Unión de Hermandades en 1989, Consejo desde 1997) reúne a las 27 hermandades de penitencia de la ciudad, 25 de ellas en la carrera oficial."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Huelva","https://es.wikipedia.org/wiki/Antonio_León_Ortega"]},"almeria":{"texto":["En 1743 se aprobaron las constituciones de la Hermandad de Jesús Nazareno de San Francisco, y en 1772 se fundó la de la Soledad. En 1793 se documenta un vía crucis por la Almedina que dejó su nombre en calles como Cruces, Púlpito o Encuentro. Entre 1936 y 1939 desaparecieron imágenes, pasos y enseres de casi todas las cofradías.","En la posguerra se rehicieron las antiguas y nacieron otras, como el Amor, surgida del gremio de banca y bolsa, los Estudiantes, el Silencio o el Prendimiento. Hoy son 22 hermandades de penitencia, con obra de imagineros contemporáneos como Antonio Dubé de Luque, Luis Álvarez Duarte o José Antonio Navarro Arteaga."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Almería","https://cofradiasdealmeria.es/penitencia/"]},"jaen":{"texto":["Tras la conquista de Fernando III (1246) nacieron cofradías de fines piadoso-militares. Las de penitencia llegaron en el siglo XVI: la Vera-Cruz (1541), las Angustias (1551), la Soledad (1556) y el Santo Sepulcro (1580); el pleito entre estas dos últimas explica que haya dos cofradías del Santo Entierro, que se alternan la oficialidad: los años pares, el Santo Sepulcro, y los impares, la Soledad.","Firman su imaginería Salvador de Cuéllar y Sebastián de Solís en el siglo XVI, José de Mora en el XVII y José de Medina en el XVIII; tras la guerra, Jacinto Higueras, Francisco Palma Burgos o José Navas Parejo. Desde 1932 dirigió la Banda Municipal Emilio Cebrián, autor de «Nuestro Padre Jesús». La saeta se afianzó en la ciudad después de la guerra."],"fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Jaén"]}};
// Lema de cada capital (3-nov-2026): solo lo que dice su historia revisada (INTROS) o su fuente; sin tópicos ni comparaciones entre tierras.
const LEMAS = {"sevilla":{"texto":"Pasos a costal y la Madrugá, con la Catedral como estación de penitencia desde el sínodo de 1604.","fuentes":["https://www.hermandades-de-sevilla.org/hermandades/penitencia/","https://es.wikipedia.org/wiki/Semana_Santa_en_Sevilla"],"nota":"Las 71 salen solo del Consejo (60 de Domingo de Ramos a Resurrección y 11 de Vísperas, en sus páginas por día); la Wikipedia, que no da 71, respalda solo los pasos a costal, la Madrugá y el sínodo de 1604 (5-nov)"},"malaga":{"texto":"Tronos a varal, hombres de trono y el toque de la campana de los mayordomos.","fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Málaga"]},"granada":{"texto":"Cofradías nacidas tras la toma de 1492, imágenes de los Mora y de Risueño y el Santo Entierro Magno de 1909.","fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Granada"]},"cordoba":{"texto":"La estación de penitencia en la Mezquita-Catedral, recuperada en 2016 y 2017.","fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Córdoba"]},"cadiz":{"texto":"Pasos estrechos a hombros, de costero a costero, y el compás de la horquilla de los manigueteros.","fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Cádiz"]},"huelva":{"texto":"Antonio León Ortega, escultor nacido en Ayamonte, talló gran parte de las imágenes de su Semana Santa.","fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Huelva","https://es.wikipedia.org/wiki/Antonio_León_Ortega"]},"almeria":{"texto":"Un vía crucis de 1793 que dio nombre a calles de la Almedina y una Semana Santa rehecha tras la guerra.","fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Almería"]},"jaen":{"texto":"La capital del Santo Reino: «El Abuelo» en la Madrugada y dos cofradías del Santo Entierro que se alternan cada año.","fuentes":["https://es.wikipedia.org/wiki/Semana_Santa_en_Jaén"]}};
// Datos clave en la página de cada capital: las mismas cifras de CIFRAS, contadas en frases cortas y en filas separadas
// (cuántas hay, cuándo salen y lo que queda fuera de la lista oficial), para que se entienda a la primera (Pablo, 13-nov:
// «hay que dejarlo de forma mas clara para que todos lo entiendan»). La fuente sigue en «Fuentes» y en la fila «Organismo».
const CLARO = {
  sevilla: [['Hermandades', '71 hermandades de penitencia, las del Consejo.'], ['Cuándo salen', '60 de Domingo de Ramos a Domingo de Resurrección y 11 en las Vísperas: el Viernes de Dolores y el Sábado de Pasión.'], ['Además', 'La Borriquita tiene ficha propia, pero sale con la Hermandad del Amor. En las Vísperas salen también 5 agrupaciones parroquiales, que no son hermandades de penitencia ni cuentan entre las 71: Paz y Misericordia, el Viernes de Dolores, y San Jerónimo, las Maravillas, la Humildad de Sevilla Este (La Espiga) y los Desamparados del Santo Ángel, el Sábado de Pasión.']],
  malaga: [['Hermandades', '41 hermandades de la Agrupación de Cofradías (las Fusionadas cuentan como una) y el Cristo Resucitado, titular de la propia Agrupación.'], ['En la calle', '44 cortejos de la Agrupación, porque las Fusionadas salen tres días.'], ['Además', 'Servitas, que sale el Viernes Santo, es una orden seglar, no una hermandad agrupada. Y 8 cortejos de Vísperas que no son de la Agrupación. El Viernes de Dolores: Medinaceli (Martiricos), Dolores del Puerto de la Torre y Dolores de Churriana. El Sábado de Pasión: Mutilado (Clemencia), Desamparados, Verdad y Sagrario, Luz y Mar y Buen Camino (Gamarra).']],
  granada: [['Cofradías', '32 cofradías, las de la Real Federación.'], ['En la calle', '34 cortejos, porque la Cañilla sale tres veces: el Martes Santo, el Viernes Santo («Tres de la Tarde») y el Domingo de Resurrección (Facundillos).']],
  cordoba: [['Hermandades', '42 hermandades, las de la Agrupación.'], ['Cuándo salen', '39 hacen la carrera oficial, cada una en su día. Las otras 3 (Lágrimas, Dolores de Alcolea y La O) procesionan aparte. Desde 2026, la Presentación al Pueblo sale el Lunes Santo.'], ['Además', 'El Sábado de Pasión salen también la Sangre de El Higuerón, que no es de la Agrupación, y la pro-hermandad del Traslado al Sepulcro.']],
  cadiz: [['Hermandades', '30 hermandades de penitencia, las del Consejo Local.'], ['Cuándo salen', '28 de Domingo de Ramos a Domingo de Resurrección y 2 en las Vísperas (Servitas y Obediencia). Son 31 salidas, porque la Archicofradía de la Resurrección sale dos veces: el Martes Santo (la Columna) y el Domingo de Resurrección.'], ['Además', 'Ecce Mater Tua sale el Sábado Santo y no está en la lista del Consejo. La Humillación (Sábado de Pasión) es un cortejo de la cofradía de la Piedad, no una hermandad aparte.']],
  huelva: [['Hermandades', '27 hermandades de penitencia, las del Consejo.'], ['Cuándo salen', '26 de Domingo de Ramos a Domingo de Resurrección y 1 en las Vísperas (el Prado).'], ['Además', 'La Bendición sale el Sábado de Pasión y no está en la lista del Consejo.']],
  almeria: [['Hermandades', '22 hermandades de penitencia, las de la Agrupación.'], ['Cuándo salen', '21 de Domingo de Ramos a Domingo de Resurrección y 1 el Sábado de Pasión (la Unidad).'], ['Además', 'En la Madrugá sale también el Cristo de la Escucha, que no está en la lista de la Agrupación.']],
  jaen: [['Cofradías', '21 cofradías de Pasión, las de la Agrupación. La última en sumarse, en 2026, es la Sentencia.'], ['En la calle', '22 cortejos de Domingo de Ramos a Domingo de Resurrección, porque la Vera Cruz sale dos veces: el Domingo de Ramos (Oración en el Huerto) y el Jueves Santo («los Civiles»).']],
};
const datosCap = (id, datos) => {
  const k = CIFRAS[id]; if (!k) return datos;
  const filas = CLARO[id] || [[k.nombre === 'cofradías' ? 'Cofradías' : 'Hermandades', k.texto + ' (fuente: ' + k.fuente[0] + ').' + (k.fuera ? ' ' + k.fuera : '')]];
  const i = datos.findIndex((r) => /^(Hermandades|Cofradías)/.test(r[0]));
  const resto = datos.filter((r) => !/^(Hermandades|Cofradías)/.test(r[0]));
  const out = i < 0 ? [...filas, ...resto] : [...resto.slice(0, i), ...filas, ...resto.slice(i)];
  return out;
};
// Datos clave e imprescindibles revisados contra su fuente (3-nov-2026): tools/sources/capitales-textos.json manda sobre
// data-raw; la fila de hermandades lleva la fuente de CIFRAS. Cada fila y cada imprescindible guardan sus fuentes al lado.
const CAPTXT = (() => { const f = path.join(__dirname, 'sources', 'capitales-textos.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).capitales : {}; })();
const datosYClaves = (c) => {
  const t = CAPTXT[c.id]; const k = CIFRAS[c.id];
  if (!t) return { datos: datosCap(c.id, c.datos), datos_fuentes: [], claves: c.claves, claves_fuentes: [] };
  const datos = datosCap(c.id, t.datos.map((d) => [d.k, d.texto]));
  const datos_fuentes = datos.map((r) => { const d = t.datos.find((x) => x.k === r[0]); return d ? d.fuentes : k ? [k.fuente[1], ...(k.extra || [])] : []; });
  return { datos, datos_fuentes, claves: t.claves.map((x) => x.texto), claves_fuentes: t.claves.map((x) => x.fuentes) };
};

// ---------- Días normalizados ----------
const DAY_ORDER = ['Viernes de Dolores','Sábado de Pasión','Vísperas','Domingo de Ramos','Lunes Santo','Martes Santo','Miércoles Santo','Jueves Santo','Jueves Santo y Madrugada','Madrugá','Viernes Santo','Sábado Santo','Domingo de Resurrección','Hermandades agrupadas'];
const normDay = (d) => (d === 'Madrugada' ? 'Madrugá' : d);

// ---------- Imagineros ----------
const FULLNAME = {
  'buiza':'Francisco Buiza','dubé de luque':'Antonio Dubé de Luque','espinosa alfambra':'Eduardo Espinosa Alfambra',
  'zúñiga':'Miguel Zúñiga','barbero gor':'Antonio Barbero Gor','álvarez duarte':'Luis Álvarez Duarte',
  'gonzález jurado':'Miguel Ángel González Jurado','martínez cerrillo':'Juan Martínez Cerrillo','romero zafra':'Francisco Romero Zafra',
  'león ortega':'Antonio León Ortega','láinez capote':'Miguel Láinez Capote','gonzález rey':'Luis González Rey',
  'moreno daza':'Joaquín Moreno Daza','valenciano':'David Valenciano','garcía jeute':'Luis Alberto García Jeute',
  'madroñal':'Salvador Madroñal','hervás':'José María Hervás','martínez puertas':'José Martínez Puertas',
  'prados lópez':'Nicolás Prados López','miñarro':'Juan Manuel Miñarro','navarro arteaga':'José Antonio Navarro Arteaga',
  'bejarano':'Miguel Bejarano','tirao':'José Miguel Tirao','cabello':'José Antonio Cabello','rodríguez picón':'Elías Rodríguez Picón',
  'castillo lastrucci':'Antonio Castillo Lastrucci','sánchez mesa':'Domingo Sánchez-Mesa','domingo sánchez mesa':'Domingo Sánchez-Mesa','sánchez-mesa':'Domingo Sánchez-Mesa',
  'eduardo espinosa':'Eduardo Espinosa Cuadros','navas-parejo':'José Navas Parejo','gómez del castillo':'Joaquín Gómez del Castillo',
  'palma burgos':'Francisco Palma Burgos','antonio illanes':'Antonio Illanes','illanes':'Antonio Illanes',
  'castillo ariza':'Antonio Castillo Ariza','antonio castillo ariza':'Antonio Castillo Ariza','josé gabriel martín simón':'José Gabriel Martín Simón','josé martín simón':'José Gabriel Martín Simón','antonio eslava':'Antonio Eslava Rubio','antonio eslava rubio':'Antonio Eslava Rubio','pedro moreira lópez':'Pedro Moreira','josé navas-parejo':'José Navas Parejo','navas parejo':'José Navas Parejo',
  'antonio bernal redondo':'Antonio Bernal','jacinto higueras fuentes':'Jacinto Higueras','jacinto higueras cátedra':'Jacinto Higueras Cátedra','josé miguel tirao carpio':'José Miguel Tirao','juan abascal fuentes':'Juan Abascal','ramón mateu montesinos':'Ramón Mateu','antonio josé martínez rodríguez':'Antonio José Martínez','josé maría leal bernáldez':'José María Leal','josé antonio navarro arteaga':'José Antonio Navarro Arteaga','francesco maria maggio':'Francesco Maria Mayo','josé rivera garcía':'José Rivera','david valenciano larios':'David Valenciano','infantes reina':'Antonio Infante Reina','josé manuel bonilla cornejo':'José Manuel Bonilla','joaquín gómez del castillo':'Joaquín Gómez del Castillo','miguel láinez capote':'Miguel Láinez Capote','miguel josé láinez capote':'Miguel Láinez Capote','sebastián santos rojas':'Sebastián Santos','juan manuel miñarro lópez':'Juan Manuel Miñarro','luis alberto garcía jeute':'Luis Alberto García Jeute',
  'darío fernández':'Darío Fernández Parra','vicente rodríguez-casso':'Vicente Rodríguez-Caso',
  'juan abascal':'Juan Abascal','jesús de perceval':'Jesús de Perceval','antonio díaz':'Antonio Díaz','antonio bernal':'Antonio Bernal',
};
// Fichas biográficas, cada una con sus fuentes (revisadas el 27-oct: inventario I1-I4; antes estaban escritas sin fuente).
// León Ortega era de Ayamonte (Huelva), Álvarez Duarte murió en 2019 y Palma Burgos es 1918–1985. Sin fuente, no hay bio.
const IMAG_INFO = {
  'Juan de Mesa': { vida: "1583–1627", escuela: "Sevilla (Barroco)", bio: "Escultor cordobés que entró en 1606 en el taller de Martínez Montañés en Sevilla. Entre 1618 y 1620 talló el Cristo de la Conversión del Buen Ladrón, el Cristo del Amor, la Buena Muerte de los Estudiantes y el Gran Poder; murió sin terminar la Virgen de las Angustias de Córdoba.", fuentes: ["https://es.wikipedia.org/wiki/Juan_de_Mesa"] },
  'Juan Martínez Montañés': { vida: "1568–1649", escuela: "Sevilla (Barroco)", bio: "Escultor nacido en Alcalá la Real y afincado en Sevilla, donde murió en la peste de 1649. Le llamaron «el dios de la madera» y fue maestro de Juan de Mesa; su Jesús de la Pasión del Salvador es de hacia 1610-1615.", fuentes: ["https://es.wikipedia.org/wiki/Juan_Martínez_Montañés"] },
  'Pedro Roldán': { vida: "1624–1699", escuela: "Sevilla (Barroco)", bio: "Escultor nacido en Sevilla en una familia de Antequera, con un taller familiar del que salieron su hija Luisa Roldán, «la Roldana», y su nieto Pedro Duque Cornejo. Suyos son el Descendimiento de la Quinta Angustia (1660) y el Nazareno de la O (1685).", fuentes: ["https://es.wikipedia.org/wiki/Pedro_Roldán"] },
  'Francisco Antonio Gijón': { vida: "1653–c. 1720", escuela: "Sevilla (Barroco)", bio: "Escultor nacido en Utrera que trabajó en Sevilla, donde murió. Su pieza más famosa es el Cristo de la Expiración de Triana, «el Cachorro» (1682).", fuentes: ["https://es.wikipedia.org/wiki/Francisco_Antonio_Gijón"] },
  'Pedro de Mena': { vida: "1628–1688", escuela: "Granada / Málaga (Barroco)", bio: "Escultor granadino que compartió taller con Alonso Cano desde 1652, lo que cambió su manera de tallar. En 1658 se fue a Málaga para hacer la sillería del coro de la catedral, abrió allí su taller y vivió en la ciudad hasta su muerte.", fuentes: ["https://es.wikipedia.org/wiki/Pedro_de_Mena","https://es.wikipedia.org/wiki/Semana_Santa_en_Granada"] },
  'José de Mora': { vida: "1642–1724", escuela: "Granada (Barroco)", bio: "Escultor nacido en Baza, hijo del escultor Bernardo de Mora. Se formó en el taller paterno junto a Pedro de Mena y Alonso Cano, que fue quien más le marcó. Suyo es el Cristo de la Misericordia (1688) de la iglesia de San José, titular de la hermandad del Silencio de Granada.", fuentes: ["https://es.wikipedia.org/wiki/José_de_Mora","https://es.wikipedia.org/wiki/Semana_Santa_en_Granada"] },
  'Pablo de Rojas': { vida: "1549–1611", escuela: "Granada (Renacimiento-Barroco)", bio: "Escultor de Alcalá la Real asentado en Granada, al que la tradición tiene por maestro de Martínez Montañés. Se le atribuye el Jesús de la Paciencia de la iglesia de San Matías.", fuentes: ["https://es.wikipedia.org/wiki/Pablo_de_Rojas","https://es.wikipedia.org/wiki/Semana_Santa_en_Granada"] },
  'Antonio Castillo Lastrucci': { vida: "1882–1967", escuela: "Sevilla (siglo XX)", bio: "Imaginero sevillano, último discípulo directo de Antonio Susillo, con una producción enorme. Muchos de sus encargos fueron para sustituir imágenes destruidas al comienzo de la Guerra Civil o para hermandades nacidas en la posguerra.", fuentes: ["https://es.wikipedia.org/wiki/Antonio_Castillo_Lastrucci","https://www.ecured.cu/Antonio_Castillo_Lastrucci"] },
  'Mariano Benlliure': { vida: "1862–1947", escuela: "Valencia / Madrid", bio: "Escultor valenciano que murió en Madrid y de cuyo taller salieron muchas imágenes de Semana Santa. Para Málaga hizo el Nazareno del Paso (1935) y el Cristo de la Expiración (1940).", fuentes: ["https://es.wikipedia.org/wiki/Mariano_Benlliure","https://museo.depo.gal/documents/75239/143762/Dos_cuadros_para_la_Semana_Santa_Museo_de_Pontevedra.pdf"] },
  'José Capuz': { vida: "1884–1964", escuela: "Valencia / Madrid", bio: "Escultor valenciano, de una familia de escultores, que fue profesor en Madrid y murió allí. Entre 1945 y 1946 talló para la Agrupación de Cofradías de Málaga su Cristo Resucitado, bendecido y procesionado por primera vez en 1946.", fuentes: ["https://es.wikipedia.org/wiki/José_Capuz","https://repositorio.iaph.es/bitstream/11532/317238/1/INFORME_DIAGNOSTICO_RESUCITADO_M%C3%81LAGA.pdf"] },
  'Fernando Ortiz': { vida: "1717–1771", escuela: "Málaga (Barroco)", bio: "Escultor malagueño, el más importante de su ciudad en el siglo XVIII, nombrado académico de mérito de San Fernando en 1756. Talló el Señor del Huerto (1756) y la cabeza y las manos de la Dolorosa de Servitas; el Cristo del Amor y su Dolorosa figuran también en su catálogo.", fuentes: ["https://es.wikipedia.org/wiki/Fernando_Ortiz_(escultor)"] },
  'Francisco Buiza': { vida: "1922–1983", escuela: "Sevilla (siglo XX)", bio: "Imaginero nacido en Carmona y formado en Sevilla, donde tuvo por gran maestro a Sebastián Santos. Es autor de la Virgen de la Trinidad del Cautivo de Málaga (1968) y de la Sagrada Resurrección de Sevilla, entre muchas obras por toda Andalucía.", fuentes: ["https://es.wikipedia.org/wiki/Francisco_Buiza","https://es.wikipedia.org/wiki/Cofradía_del_Cautivo_(Málaga)"] },
  'Luis Álvarez Duarte': { vida: "1950–2019", escuela: "Sevilla (siglo XX-XXI)", bio: "Imaginero sevillano, en buena parte autodidacta, que pasó por los talleres de Buiza, Eslava y Barbero. Con el Cristo de la Sed (1970) y la Virgen del Patrocinio del Cachorro (1973) se hizo un nombre, y su obra está repartida por toda Andalucía.", fuentes: ["https://es.wikipedia.org/wiki/Luis_Álvarez_Duarte","https://dspace.unia.es/bitstream/handle/10334/525/17JVITI.pdf?sequence=1","https://www.ecured.cu/Luis_%C3%81lvarez_Duarte"] },
  'Francisco Palma Burgos': { vida: "1918–1985", escuela: "Málaga (siglo XX)", bio: "Escultor malagueño que aprendió el oficio de su padre, el escultor Francisco Palma García. En Málaga talló el Cristo de los Milagros de Zamarrilla (1938), su primera obra, y el nuevo Cristo de Mena (hacia 1941), que sustituyó al de Pedro de Mena quemado en 1931; también renovó la Semana Santa de Úbeda, donde murió.", fuentes: ["https://es.wikipedia.org/wiki/Francisco_Palma_Burgos","https://almudi.org/noticias-articulos-y-opinion/15185-el-cristo-de-la-buena-muerte"] },
  'Antonio León Ortega': { vida: "1907–1991", escuela: "Huelva (siglo XX)", bio: "Escultor nacido en Ayamonte y formado en Madrid, en la Escuela de Bellas Artes de San Fernando, con maestros como Benlliure y Capuz. Desde 1938 tuvo taller en Huelva y talló buena parte de las imágenes de su Semana Santa, además de obras para Ayamonte y otros pueblos de la provincia.", fuentes: ["https://es.wikipedia.org/wiki/Antonio_León_Ortega"] },
  // 22-dic: biografías que faltaban, cada una leída en su fuente. Los que no están aquí es porque no se encontró ninguna fiable.
  'Antonio Bernal': { vida: "n. 1957", escuela: "Córdoba (siglo XX-XXI)", bio: "Imaginero cordobés, titulado en Artes y Oficios en 1976. Compartió taller con Francisco Romero Zafra hasta 2001, cuando abrió el suyo. Suyos son el misterio del Dulce Nombre de Málaga, el de la Santa Cena de Jaén y el Cristo de la Conversión de Córdoba (2009).", fuentes: ["https://es.wikipedia.org/wiki/Antonio_Bernal_Redondo"] },
  'Sebastián Santos': { vida: "1895–1977", escuela: "Sevilla (siglo XX)", bio: "Imaginero nacido en Higuera de la Sierra (Huelva). Llegó a Sevilla en 1918 para hacer el servicio militar y se quedó: estudió en la Escuela de Artes y Oficios al salir del trabajo y colaboró con el ceramista Pedro Navia antes de abrir taller. Destacó por sus Dolorosas; su primera imagen para la ciudad fue la Virgen del Refugio de San Bernardo, y en 1955 hizo el Señor de la Cena.", fuentes: ["https://es.wikipedia.org/wiki/Sebastián_Santos_Rojas"] },
  'José Martínez Puertas': { vida: "1899–1967", escuela: "Almería (siglo XX)", bio: "Escultor nacido en Guadix (Granada) y fallecido en Almería. En los años cuarenta talló para la Semana Santa almeriense el Nazareno y la Virgen de la Amargura (1943) y el Señor de la Oración en el Huerto (1945).", fuentes: ["https://cofradiasyhermandades.es/fichaescultor.php?Mart%C3%ADnez+Puertas=&ee=130038"] },
  'Antonio Díaz': { vida: "1927–1999", escuela: "Granada (siglo XX)", bio: "Antonio Díaz Fernández nació en Víznar y murió en Granada. Entre sus discípulos está José Miguel Tirao. Para los Salesianos de Granada talló el Cristo de la Redención (1984) y la Virgen de la Salud (1986).", fuentes: ["https://cofradiasyhermandades.es/fichaescultor.php?D%C3%ADaz+Fern%C3%A1ndez=&ee=40021"] },
  'Fernando Castejón López': { vida: "n. 1969", escuela: "Sevilla (siglo XX-XXI)", bio: "Imaginero sevillano que entró de aprendiz en un taller con doce años, mientras estudiaba en la Escuela de Artes Aplicadas, y abrió el suyo a los diecisiete. Para Pino Montano hizo la Virgen del Amor y Jesús de Nazaret con su misterio.", fuentes: ["https://gremioartesacro.com/asociados/fernando-castejon/","https://www.fernandocastejon.com/"] },
  'Pedro Moreira': { vida: "m. 1991", escuela: "Málaga (siglo XX)", bio: "Pedro Moreira López, escultor malagueño que vivió muchos años en La Línea de la Concepción. Muy joven recibió el encargo de rehacer la Soledad de San Pablo, perdida en 1931 (bendecida en 1945); le siguieron el Coronado de Espinas de los Estudiantes (1946) y el grupo del Santo Traslado (1951).", fuentes: ["https://www.lalineacofrade.com/imagineros/pedro-moreira-lopez/","https://trasladoysoledad.es/historia/","https://cofradiaestudiantes.es/75-aniversario-de-la-bendicion-del-santo-cristo-coronado-de-espinas/"] },
  'Juan Antonio Blanco Ramos': { vida: "n. 1970", escuela: "Sevilla (siglo XX-XXI)", bio: "Escultor sevillano que empezó en 1988 como aprendiz en el taller de Jesús Santos Calero. En 1992 se graduó en Artes Aplicadas y Oficios Artísticos de Sevilla, en la especialidad de talla en madera y piedra.", fuentes: ["http://escultorjuanantonioblanco.blogspot.com/p/blog-page.html"] },
  'Marcos Cabrera': { vida: "s. XVI", escuela: "Sevilla (Renacimiento)", bio: "Escultor del siglo XVI activo en Sevilla, autor en 1575 del Cristo de la Expiración de la hermandad del Museo.", fuentes: ["https://es.wikipedia.org/wiki/Marcos_Cabrera"] },
  'Mariano Sánchez del Pino': { vida: "", escuela: "Sevilla (siglo XXI)", bio: "Imaginero sevillano que recibió su primer encargo con 17 años. Se especializó en la talla en madera en el taller de carpintería religiosa de los Hermanos Caballero y tiene su estudio en el Parque de Arte Sacro de Sevilla.", fuentes: ["https://gremioartesacro.com/asociados/mariano-sanchez-del-pino/","https://www.homofaber.com/en/artisans/mariano-snchez-del-pino-uwabt6"] },
  'Agustín de Perea': { vida: "c. 1658–1701", escuela: "Sevilla (Barroco)", bio: "Escultor nacido en Málaga hacia 1658 que trabajó y murió en Sevilla, discípulo de Pedro Roldán. Con su hijo Miguel hizo las figuras de la sillería del coro de la Cartuja de Santa María de las Cuevas.", fuentes: ["https://ceanbermudez.es/wiki/Perea,_Agust%C3%ADn_de"] },
  'Alonso Álvarez Albarrán': { vida: "m. 1640", escuela: "Sevilla (Barroco)", bio: "Escultor jerezano, también llamado Alonso Álvarez de Albarrán «el Mozo» para distinguirlo de su padre, que al parecer era carpintero. Se formó en el taller de Martínez Montañés y murió en Sevilla.", fuentes: ["https://es.wikipedia.org/wiki/Alonso_Álvarez_de_Albarrán"] },
  'Alonso Martínez': { vida: "1612–1668", escuela: "Cádiz / Sevilla (Barroco)", bio: "Escultor nacido en Villaeles de Valdavia (Palencia) que llegó de niño a Cádiz, donde se formó con Alejandro de Saavedra y fue oficial de Jacinto Pimentel. A finales de 1650 se fue a Sevilla y allí trabajó hasta su muerte. Entre sus discípulos estuvo Francisco Antonio Gijón.", fuentes: ["https://es.wikipedia.org/wiki/Alonso_Martínez_(escultor)"] },
  'Felipe Martínez': { vida: "s. XVII", escuela: "Sevilla (Barroco)", bio: "Escultor nacido en Sevilla en 1651, hijo de Alonso Martínez, de quien heredó el oficio y el taller.", fuentes: ["https://es.wikipedia.org/wiki/Alonso_Martínez_(escultor)"] },
  'Ana Rey': { vida: "n. 1981", escuela: "Cádiz (siglo XXI)", bio: "Escultora nacida en Cádiz, con taller en Chiclana de la Frontera. Estudió Conservación y Restauración en la Facultad de Bellas Artes de Sevilla y fue pionera en llevar el modelado digital en 3D a la imaginería procesional.", fuentes: ["https://www.lahornacina.com/noticiasanarey30.htm","https://www.anarey.es/"] },
  'Andrés Cabello Requena': { vida: "", escuela: "Málaga (siglo XX)", bio: "Tallista y escultor nacido en Almuñécar en 1915. Se formó en Málaga y después dio clases en la Escuela Francisco Franco. Además de imágenes talló tronos, entre ellos el de la Virgen del Gran Perdón, y tuvo por discípulo a Rafael Ruiz Liébana.", fuentes: ["https://pabellonsexitanosilustres.wordpress.com/d-andres-cabello-requena-tallista-escultor-e-imaginero/"] },
  'Rafael Ruiz Liébana': { vida: "m. 2021", escuela: "Málaga (siglo XX-XXI)", bio: "Tallista, escultor y dorador malagueño, nacido en Almería porque su familia huía de la guerra. Entró de aprendiz a los 15 años con Adrián Risueño y tuvo por maestro a Andrés Cabello. Talló los dos tronos de la Archicofradía de la Sangre y murió en 2021 con 84 años.", fuentes: ["https://diocesismalaga.es/pagina-de-inicio/2014045948/rafael-ruiz-liebana-la-persona-enferma-siempre-se-acuerda-de-dios/","https://www.gentedepaz.es/muere-rafael-ruiz-liebana-destacado-autor-de-la-semana-santa-malaguena/"] },
  'Antonio Salto Román': { vida: "", escuela: "Córdoba (siglo XX)", bio: "Imaginero cordobés, hermano de la Santa Faz y director artístico de la hermandad. Además de la Virgen de la Trinidad, talló la Verónica (1988) y las Santas Mujeres (1989) de su paso de misterio.", fuentes: ["https://www.santafaz-cordoba.es/historia/"] },
  'Emilio Navas-Parejo': { vida: "", escuela: "Granada (siglo XX)", bio: "Emilio Navas-Parejo Jiménez, escultor, hijo y discípulo de José Navas Parejo.", fuentes: ["https://www.cofradiasyhermandades.es/fichaescultor.php?ee=140003"] },
  'Fernando José Aguado': { vida: "n. 1979", escuela: "Sevilla (siglo XXI)", bio: "Fernando Aguado, escultor sevillano, dejó la carrera de Derecho por la de Bellas Artes, donde fue discípulo de Juan Manuel Miñarro y se especializó en restauración. También diseña para bordadores y orfebres.", fuentes: ["https://es.wikipedia.org/wiki/Fernando_Aguado"] },
  'Fernando Murciano Abad': { vida: "", escuela: "Sevilla (siglo XX-XXI)", bio: "Imaginero con taller en Sevilla, dedicado a la escultura sacra desde que abrió su primer estudio en 1994.", fuentes: ["https://gremioartesacro.com/asociados/fernando-murciano/"] },
  'Francisco Berlanga de Ávila': { vida: "n. 1958", escuela: "Sevilla (siglo XX-XXI)", bio: "Imaginero sevillano, hijo de un maestro carpintero. Trabajó con Carlos Bravo Nogales mientras estudiaba en la Escuela de Artes y Oficios y en 1979 entró de oficial con Francisco Buiza; a la muerte del maestro, en 1983, terminó algunos de sus encargos. La Virgen del Carmen Doloroso fue una de sus primeras obras propias.", fuentes: ["https://www.lalineacofrade.com/imagineros/francisco-berlanga-de-avila/","https://trescaidas.semanasantademerida.es/francisco-berlanga/"] },
  'Francisco Javier López del Espino': { vida: "n. 1985", escuela: "Córdoba (siglo XXI)", bio: "Escultor de Lucena que estudió talla y escultura en Córdoba y pasó tres años como ayudante en el taller de Antonio Bernal. Empezó con la imaginería y trabaja también la escultura contemporánea.", fuentes: ["http://semanasantadelucena.blogspot.com/2012/11/imaginero-lucentino-fco-javier-lopez.html","https://cordopolis.eldiario.es/cordoba-hoy/sociedad/escultor-cordobes-francisco-javier-lopez-espino-recibira-medalla-oro-bellas-artes-francia_1_9556672.html"] },
  'Francisco José Reyes Villadiego': { vida: "n. 1964", escuela: "Sevilla (siglo XX-XXI)", bio: "Escultor nacido en Salteras (Sevilla). En 2014 hizo para el Carmen Doloroso el grupo de la Virgen de las Maravillas.", fuentes: ["https://www.lahornacina.com/noticiasvilladiego.htm"] },
  'Francisco Morales': { vida: "1845–1908", escuela: "Granada (siglo XIX)", bio: "Francisco Morales González, escultor y profesor de la Escuela de Bellas Artes y Artes Industriales de Granada. Entre sus discípulos estuvieron Pablo de Loyzaga y José Navas Parejo.", fuentes: ["https://es.wikipedia.org/wiki/Francisco_Morales_González"] },
  'Israel Redondo': { vida: "n. 1980", escuela: "Sevilla (siglo XXI)", bio: "Israel Redondo Pérez, imaginero sevillano, técnico superior en talla de piedra y madera. Trabajó en el taller de Lourdes Hernández y en 2002 abrió el suyo en Sevilla Este.", fuentes: ["https://www.artesacro.org/Noticia.asp?idreg=107350"] },
  'Jerónimo Gómez de Hermosilla': { vida: "c. 1627–1719", escuela: "Málaga (Barroco)", bio: "Escultor granadino que se asentó en Málaga y trabajó allí en el último tercio del siglo XVII y los primeros años del XVIII.", fuentes: ["https://es.wikipedia.org/wiki/Jerónimo_Gómez_de_Hermosilla"] },
  'Jesús Méndez Lastrucci': { vida: "n. 1971", escuela: "Sevilla (siglo XX-XXI)", bio: "Escultor e imaginero sevillano, además de escritor, de la familia de Antonio Castillo Lastrucci. Está en el taller desde los 15 años.", fuentes: ["https://www.mendezlastrucci.com/quienes_somos.htm","https://www.elespanol.com/sevilla/20250409/jesus-mendez-lastrucci-imaginero-semana-santa-parece-vivi-pequeno-trt/1003743706163_0.html"] },
  'José Jiménez de Mesa': { vida: "1906–1981", escuela: "Granada (siglo XX)", bio: "José Jiménez Mesa, escultor granadino formado en el taller de José Navas Parejo. Encarcelado por sus ideas políticas, sobrevivió tallando muebles hasta que su tío Domingo Sánchez Mesa le dio trabajo; desde 1951 fue maestro de talla en la Escuela de Artes y Oficios. La Virgen de las Penas (1960) es su obra más conocida.", fuentes: ["http://cruzdeguiaarchivo.blogspot.com/2010/03/paciencia-y-penas-desvela-la-biografia_20.html"] },
  'José María Hervás': { vida: "1912–1996", escuela: "Valencia (siglo XX)", bio: "José María Hervás Benet, escultor nacido en Valencia y fallecido en Torrent. Para Almería hizo la Virgen del Primer Dolor y la Verónica (1952), y el Cristo de la Buena Muerte (1954).", fuentes: ["https://cofradiasyhermandades.es/fichaescultor.php?Jos%C3%A9+Mar%C3%ADa+Herv%C3%A1s+Benet=&ee=80010"] },
  'José Pires Azcárraga': { vida: "1910–1989", escuela: "Sevilla (siglo XX)", bio: "José Luis Pires Azcárraga, escultor gaditano de padre portugués que murió en Barcelona. En Sevilla talló el Cristo de las Almas de los Javieres (1945), el retablo de María Auxiliadora de los Salesianos de Triana y el primer Señor del Soberano Poder de San Gonzalo.", fuentes: ["https://es.wikipedia.org/wiki/José_Luis_Pires_Azcárraga"] },
  'Juan Vega': { vida: "n. 1985", escuela: "Málaga (siglo XXI)", bio: "Juan Vega Ortega, escultor malagueño formado en la Escuela de Arte San Telmo con Suso de Marcos y Capilla López. Tiene su taller en el barrio de la Victoria y desde 2023 es académico correspondiente de la Real Academia de Nobles Artes de Antequera.", fuentes: ["https://www.juanvegaescultor.es/es/el-autor"] },
  'Luis Antonio de los Arcos': { vida: "s. XVII", escuela: "Sevilla (Barroco)", bio: "Escultor, colaborador de Pedro Roldán. El 25 de diciembre de 1671 se casó con su hija Luisa Roldán, «la Roldana», contra la voluntad del padre, y con ella firmó obras como los patronos San Servando y San Germán de la Catedral de Cádiz (1687).", fuentes: ["https://www2.ual.es/ideimand/luisa-roldan-escultora-1652-1706/"] },
  'Manuel Cerquera': { vida: "1906–1971", escuela: "Sevilla (siglo XX)", bio: "Manuel Cerquera Becerra, imaginero nacido en Alcalá de Guadaíra, se fue de niño con su familia a Sevilla y aprendió con Enrique Pérez Comendador. La comunidad franciscana de San Buenaventura le encargó el Cristo de la Salvación en 1935, el mismo año en que hizo el Nazareno de Olivares.", fuentes: ["https://soledadsanbuenaventura.com/titulares/santisimo-cristo-de-la-salvacion","https://fuentedelsol.blogia.com/2009/081702-manuel-cerquera-becerra-en-clave-de-gubias.php"] },
  'Manuel Escamilla Cabezas': { vida: "1914–2005", escuela: "Sevilla (siglo XX)", bio: "Imaginero nacido en Estepa que se fue a Sevilla con veinte años y trabajó en talleres como el de Castillo Lastrucci. En 1960 abrió el suyo en la calle Castellar. Para la Virgen de la Cabeza partió de la cabeza de un ángel de retablo.", fuentes: ["https://devocionesdeestepa.blogspot.com/2016/03/manuel-escamilla-cabezas-imaginero.html"] },
  'Manuel Luque Bonillo': { vida: "n. 1972", escuela: "Córdoba (siglo XX-XXI)", bio: "Imaginero cordobés, alumno de Manuel Vela y aprendiz de Antonio Bernal y Francisco Romero Zafra. Su primera imagen procesional fue el Jesús de las Penas de Puente Genil.", fuentes: ["https://www.lahornacina.com/noticiasbonillo.htm","https://alhaurindelatorre.es/el-ayuntamiento-encarga-una-nueva-talla-de-san-sebastian-patron-de-alhaurin-de-la-torre/"] },
  'Miguel Cordero Romero': { vida: "n. 1986", escuela: "Sevilla (siglo XXI)", bio: "Imaginero sevillano que aprendió en el taller de Manuel Madroñal Isorna y estudió Bellas Artes en Sevilla, donde fue alumno de Juan Manuel Miñarro. Su primer encargo le llegó en 2003.", fuentes: ["https://terceracaidasanlucar.blogspot.com/2013/04/d-miguel-cordero-romero-el-elegido.html"] },
  'Rafael Barbero Medina': { vida: "1913–1990", escuela: "Sevilla (siglo XX)", bio: "Imaginero granadino afincado en Sevilla desde 1943, donde colaboró con Castillo Lastrucci y se dedicó a la enseñanza. Fue maestro de José Paz Vélez y Luis Álvarez Duarte, y tío de los hermanos Barbero Gor.", fuentes: ["https://es.wikipedia.org/wiki/Rafael_Barbero"] },
  'Salvador Gutiérrez de León': { vida: "1777–1856", escuela: "Málaga (siglo XVIII-XIX)", bio: "Escultor malagueño conocido por sus figuras de barro, abuelo del también escultor Antonio Gutiérrez de León.", fuentes: ["https://es.wikipedia.org/wiki/Salvador_Gutiérrez_de_León_(escultor)"] },
  'Sebastián Rodríguez': { vida: "s. XVII", escuela: "Sevilla (Barroco)", bio: "Escultor, discípulo de Juan de Mesa y colaborador del taller de Martínez Montañés. En 1645 talló el Cristo del Buen Fin.", fuentes: ["https://hermandadbuenfin.es/stmo-cristo-del-buen-fin/"] },
  'Suso de Marcos': { vida: "n. 1950", escuela: "Málaga (siglo XX-XXI)", bio: "Jesús López García, escultor nacido en Boimorto (A Coruña) y formado en Madrid. Llegó a Málaga en 1979 para enseñar talla en la Escuela de Artes y Oficios, donde dio clase hasta su jubilación. Trabaja a la vez la escultura conceptual y la religiosa.", fuentes: ["https://es.wikipedia.org/wiki/Suso_de_Marcos"] },
  'Vicente Rodríguez-Caso': { vida: "", escuela: "Sevilla (siglo XX)", bio: "Vicente Rodríguez-Caso Giménez de Aragón, escultor nacido en Sevilla en 1902, discípulo de Joaquín Bilbao y militar de profesión. Hermano de la Quinta Angustia, rehízo la Dolorosa del misterio y repuso más de doscientas piezas perdidas o dañadas del resto de las figuras.", fuentes: ["http://www.lahornacina.com/semblanzasrodriguezcaso.htm"] },
  'Wilfredo Tadeo Layug': { vida: "", escuela: "Filipinas (siglo XX-XXI)", bio: "Escultor filipino de Betis, en la provincia de Pampanga, conocido como Willy Layug. En 2016 recibió la medalla Pro Ecclesia et Pontifice; en 2020 hizo la Virgen del Sagrario de Málaga.", fuentes: ["https://www.gmanetwork.com/news/lifestyle/artandculture/558435/sculptor-willy-layug-receives-catholic-church-s-highest-honor/story"] },
};

const NOT_AUTHOR = /^(talleres|autor desconocido|s\.|ss\.|c\.|\d|anónim|anonim|gótic|escuela|donad|traíd|cabeza|antigu|finales|anterior|años|misterio de|el original)/i;
function parseAuthor(raw) {
  if (!raw) return null;
  if (/^atribuid[ao] al círculo de/i.test(raw.trim())) return null; // un círculo de seguidores no es una persona (22-dic)
  let s = raw.trim();
  let atrib = false;
  // «Atribuido a Atribuido a…» (complementos que ya traen el prefijo): se quita las veces que haga falta
  while (/^(atrib\.|atribuid[ao] (sin certeza )?a|círculo de)/i.test(s)) { atrib = true; s = s.replace(/^(atrib\.|atribuid[ao] (sin certeza )?a|círculo de)\s*/i, ''); }
  if (/\(atrib\.\)/.test(s)) atrib = true;
  s = s.replace(/^misterio de /i, '');
  if (NOT_AUTHOR.test(s)) return null;
  s = s.split(/,| \(| y | \/ | en urna| \d/)[0].trim();
  if (!s || /^(anónim|s\.)/i.test(s)) return null;
  // No es una persona (27-oct, inventario I5): dos autores posibles («Francisco de Ocampo o Pedro Roldán»), un solo nombre de pila
  // («Modesto y Damián Pastor» partido por la «y») o un grupo sin autor («grupo valenciano de 1918»)
  if (/ o /.test(s) || !/\s/.test(s) || /^grupo /i.test(s)) return null;
  const k = s.toLowerCase();
  if (FULLNAME[k]) s = FULLNAME[k];
  if (s === 'Martínez') return null; // ambiguo
  if (s.length < 6) return null;
  return { nombre: s, atrib };
}

// ---------- Procesado ----------
const capitales = [], hermandades = [];
const imagineros = new Map();
const bandas = new Map();
const usedSlugs = new Set();

function uniqueSlug(base) { let s = base, i = 2; while (usedSlugs.has(s)) s = base + '-' + i++; usedSlugs.add(s); return s; }

// --- parser de bandas ---
const BAND_START = '(?:AM|A\\. ?M\\.|BCT|BM|Banda|Agrupaci[oó]n|Asociaci[oó]n|Filarm[oó]nica|Capilla|Secci[oó]n|Tercio|Quinteto)';
const ABBR = [['Ntra. Sra.', 'Nuestra Señora'], ['Ntro. Padre', 'Nuestro Padre'], ['A. M.', 'AM'], ['Ntra.', 'Nuestra'], ['Ntro.', 'Nuestro']];
function expandName(n) {
  return n.replace(/^A\.? ?M\.? /, 'Agrupación Musical ').replace(/^AM /, 'Agrupación Musical ')
    .replace(/^BCT /, 'Banda de Cornetas y Tambores ').replace(/^BM /, 'Banda de Música ')
    .replace(/Ntra\. Sra\./g, 'Nuestra Señora').replace(/Ntro\./g, 'Nuestro').replace(/Ntra\./g, 'Nuestra')
    .replace(/^Banda Municipal de/, 'Banda Municipal de').replace(/\s+/g, ' ').trim();
}
function bandTipo(n) {
  if (/Cornetas y Tambores/.test(n)) return 'Banda de cornetas y tambores';
  if (/Agrupación Musical/.test(n)) return 'Agrupación musical';
  if (/Capilla/.test(n)) return 'Capilla musical';
  if (/Filarmónica|Banda de Música|Banda Municipal|Banda /.test(n)) return 'Banda de música';
  if (/Tercio/.test(n)) return 'Música militar';
  return 'Formación musical';
}
function parseBandas(m, ciudadId, hermandadNombre, hermandadSlug) {
  if (!m) return [];
  let t = m;
  for (const [a, b] of ABBR) t = t.split(a).join(b);
  const out = [];
  for (const seg of t.split(/\.\s+|\.$/).map((x) => x.trim()).filter(Boolean)) {
    let rol = '', rest = seg;
    const mm = seg.match(/^([A-Za-zÁÉÍÓÚáéíóúñ,\- ]{2,90}):\s*(.*)$/);
    if (mm) { rol = mm[1].trim(); rest = mm[2]; }
    if (!new RegExp('^' + BAND_START).test(rest)) continue;
    const parts = rest.split(new RegExp(' y (?=' + BAND_START + ')'));
    for (let p of parts) {
      p = p.replace(/§/g, '.').trim().replace(/\.$/, '');
      if (!new RegExp('^' + BAND_START).test(p)) continue;
      if (/^Quinteto|de la propia hermandad|^Capilla (musical($|;)|de viento)/i.test(p)) continue;
      const pm = p.match(/^(.*?)\s*\(([^)]+)\)\s*(.*)$/);
      let nombre = pm ? pm[1] : p, loc = pm ? pm[2] : '';
      let propia = false;
      if (/propia/i.test(loc)) { propia = true; loc = ''; }
      if (/propia/i.test(pm ? pm[3] : '')) propia = true;
      nombre = nombre.replace(/,.*$/, '').trim();
      const full = expandName(nombre);
      if (full.length < 8) continue;
      out.push({ nombre: full, loc, propia, rol, tipo: bandTipo(full) });
    }
  }
  return out;
}

for (const c of raw) {
  // cambios de estructura: mover hermandades de día o añadir nuevas (según fuentes oficiales)
  if (ENR[c.id]) {
    for (const [base, e] of Object.entries(ENR[c.id])) {
      if (!e.dia) continue;
      let found = null;
      for (const d of c.dias) {
        const i = d.hs.findIndex((x) => slugify(x.n) + '-' + c.id === base);
        if (i >= 0) { found = d.hs.splice(i, 1)[0]; break; }
      }
      if (!found) found = { n: e.n };
      let day = c.dias.find((d) => d.dia === e.dia);
      if (!day) { day = { dia: e.dia, hs: [] }; c.dias.push(day); }
      // pos: sitio en la jornada (0, la primera en salir); sin pos, al final
      if (e.pos != null) day.hs.splice(e.pos, 0, found); else day.hs.push(found);
    }
    c.dias = c.dias.filter((d) => d.hs.length);
  }
  capitales.push({
    slug: c.id, nombre: c.nombre || CITY_NAMES[c.id], color: c.color, lema: LEMAS[c.id] ? LEMAS[c.id].texto : c.lema, lema_fuentes: LEMAS[c.id] ? LEMAS[c.id].fuentes : [],
    cifra: CIFRAS[c.id] ? { n: CIFRAS[c.id].n, nombre: CIFRAS[c.id].nombre, corto: CIFRAS[c.id].corto, texto: CIFRAS[c.id].texto, fuente: CIFRAS[c.id].fuente } : null,
    intro: INTROS[c.id] ? INTROS[c.id].texto : c.intro, intro_fuentes: INTROS[c.id] ? INTROS[c.id].fuentes : [], ...datosYClaves(c),
    dias: c.dias.map((d) => normDay(d.dia)), imagen: imgOf('capital:' + c.id),
  });
  for (const dia of c.dias) {
    const diaN = normDay(dia.dia);
    dia.hs.forEach((h, idx) => {
      const base = slugify(h.n) + '-' + c.id;
      const e = ENR[c.id] && ENR[c.id][base];
      if (e) {
        if (e.s) h.s = e.s;
        if (!h.s && e.sIfEmpty) h.s = e.sIfEmpty;
        if (e.f) h.f = e.f;
        if (!h.f && e.fIfEmpty) h.f = e.fIfEmpty;
        if (e.h) h.h = e.h;
        if (e.no) h.no = e.no;
        if (e.t) h.t = e.t.map((t) => t[1] ? t[0] + ' — ' + t[1] : t[0]);
        h.src = e.url || (e.off ? AG + e.off + '/' : '');
        if (e.web) h.web = e.web;
        if (c.id === 'granada' && e.url && !e.sinMarchas) { const pk = e.url.replace(/\/$/, '').split('/').pop(); if (GR_MARCHAS[pk]) h.marchas = GR_MARCHAS[pk]; }
        if (c.id === 'almeria' && ALM_MUS[base]) { h.musOf = ALM_MUS[base]; h.m = ALM_MUS[base].map((x) => x.titular + ': ' + x.banda).join('. ') + '. (Acompañamiento oficial 2026)'; }
      } else if (ENR[c.id]) { console.warn('SIN ENRIQUECER:', base); }
      const slug = uniqueSlug(base);
      const titulares = (h.t || []).map((t) => {
        const [nom, ...rest] = t.split(' — ');
        let autorRaw = rest.join(' — ') || '', autorFuente = '';
        // Autor que falta en la ficha oficial, buscado y revisado aparte (complementos.json → titulares_autor), con su fuente
        const ta = (((COMP.hermandades || {})[slug] || {}).titulares_autor || []).find((x) => x.titular === nom.trim());
        if (!autorRaw) {
          // «texto»: la autoría tal como la da la fuente oficial cuando no es un nombre limpio («Anónimo… atribuido tradicionalmente a…»)
          if (ta && ta.texto) { autorRaw = ta.texto; autorFuente = ta.fuente; }
          else if (ta && ta.autor) { autorRaw = (ta.atribucion && !/^an[oó]nim/i.test(ta.autor) ? 'Atribuido a ' : '') + ta.autor + (ta.anio ? ', ' + ta.anio : ''); autorFuente = ta.fuente; }
        } else if (ta && ta.fuente && ta.autor && autorRaw.startsWith(ta.autor)) autorFuente = ta.fuente; // el autor ya venía, aquí solo se anota su fuente
        // «vinculo»: la obra sigue en la ficha de ese imaginero, como atribución (con la nota de «texto»), aunque la autoría sea anónima
        const a = parseAuthor(autorRaw) || (ta && ta.texto && ta.vinculo ? { nombre: ta.vinculo, atrib: true } : null);
        // obrasDe: la misma imagen ya cuenta en otra ficha de la misma cofradía (otra salida): no se repite en su imaginero
        if (a && !(e && e.obrasDe)) {
          if (!imagineros.has(a.nombre)) imagineros.set(a.nombre, { nombre: a.nombre, obras: [], ciudades: new Set() });
          const im = imagineros.get(a.nombre);
          im.obras.push({ titular: nom.trim(), hermandad: h.n, hermandad_slug: slug, ciudad: c.id, detalle: autorRaw, atrib: a.atrib });
          im.ciudades.add(c.id);
        }
        return { nombre: nom.trim(), autor: autorRaw, imaginero: a ? a.nombre : '', atrib: a ? a.atrib : false, ...(autorFuente ? { autor_fuente: autorFuente } : {}) };
      });
      const bs = parseBandas(h.m, c.id, h.n, slug);
      const bandKeys = []; // clave nombre|localidad de cada banda de la guía, para enlazar con su pueblo y no solo por el nombre
      for (const b of bs) {
        const key = (b.nombre + '|' + (b.propia ? c.id : b.loc)).toLowerCase();
        bandKeys.push(key);
        if (!bandas.has(key)) bandas.set(key, { nombre: b.nombre, tipo: b.tipo, localidad: b.propia ? CITY_NAMES[c.id] : b.loc, acompana: [] });
        bandas.get(key).acompana.push({ hermandad: h.n, hermandad_slug: slug, ciudad: c.id, rol: b.rol, propia: b.propia });
      }
      hermandades.push({
        slug, nombre: h.n, ciudad: c.id, dia: diaN, orden: idx + 1, sede: h.s || '', fundacion: h.f || '',
        titulares, paso: h.p || '', musica: h.m || '', historia: h.h || '', nombre_oficial: h.no || '', fuente_url: h.src || '', web: h.web || '', imagen: imgOf(slug), marchas: h.marchas || [], musica_oficial: h.musOf || [],
        bandas: bs.map((b) => expandName(b.nombre)), _bandKeys: bandKeys,
        ...(e && e.al ? { alias: e.al, alias_fuente: e.alFuente } : {}), // nombre popular, con su fuente (entra en el buscador)
      });
    });
  }
}

// ---------- vísperas y complementos: altas (antes de enlazar bandas); COMP se carga al principio ----------
const cap1 = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const HBY = new Map(hermandades.map((h) => [h.slug, h]));
const V = COMP.visperas || {};
for (const c of V.correcciones_dia || []) { const h = HBY.get(c.slug); if (h) { h.dia = c.dia; if (c.hora) { h.hora = c.hora; h.hora_fuente = c.hora_fuente || c.fuente; } if (c.orden) h.orden = c.orden; h.dia_fuente = c.fuente; } }
for (const s of V.salidas_extra || []) { const h = HBY.get(s.slug); if (h) (h.salidas = h.salidas || []).push({ dia: s.dia, titulares: s.titulares, hora: s.hora || '', sede: s.sede || '', nota: s.nota || '', fuente: s.fuente }); }
for (const n of V.nuevas || []) {
  const slug = slugify(n.nombre + ' ' + n.ciudad);
  if (HBY.has(slug)) continue;
  const orden = hermandades.filter((h) => h.ciudad === n.ciudad && h.dia === n.dia).length + 1;
  const h = { slug, nombre: n.nombre, ciudad: n.ciudad, dia: n.dia, orden, sede: n.sede || '', fundacion: '', titulares: (n.titulares || []).map((t) => ({ nombre: t, autor: '', imaginero: '', atrib: false })), paso: n.paso || '', musica: n.musica || '', historia: '', nombre_oficial: n.nombre_oficial || '', fuente_url: n.fuente, web: '', imagen: null, marchas: [], musica_oficial: [], bandas: [], bandas_slugs: [], hora: n.hora || '', visperas: true };
  if (n.hora) h.hora_fuente = n.hora_fuente || n.fuente;
  hermandades.push(h); HBY.set(slug, h);
}

// ---------- acompañamiento musical (Málaga Musical + noticias verificadas) ----------
// Lista de 2026 y novedades de 2027 importadas con tools/importar-malaga-musical.mjs, más acompañamientos
// confirmados por noticias (tools/sources/acompanamientos-noticias.json).
const MM_DIR = path.join(__dirname, 'sources');
// Una guía por capital: malaga-musical.json y <ciudad>-musica.json (tools/importar-*.mjs). Todas con el mismo esquema.
const MM_FILES = ['malaga-musical.json', ...fs.readdirSync(MM_DIR).filter((f) => f.endsWith('-musica.json'))].filter((f) => fs.existsSync(path.join(MM_DIR, f)));
const MN_FILE = path.join(__dirname, 'sources', 'acompanamientos-noticias.json');
const MNEWS = fs.existsSync(MN_FILE) ? JSON.parse(fs.readFileSync(MN_FILE, 'utf8')) : { items: [] };
{
  const HB = new Map(hermandades.map((h) => [h.slug, h]));
  const addBand = (b, h, rol, anio, fuente) => {
    if (b.es_banda === false) return;
    const key = (b.nombre + '|' + b.localidad).toLowerCase();
    if (!bandas.has(key)) bandas.set(key, { nombre: b.nombre, tipo: b.tipo, localidad: b.localidad, acompana: [] });
    const e = bandas.get(key);
    if (b.redes && b.redes.length) e.redes = [...new Set([...(e.redes || []), ...b.redes])];
    if (!e.acompana.some((a) => a.hermandad_slug === h.slug && a.rol === rol && a.anio === anio)) e.acompana.push({ hermandad: h.nombre, hermandad_slug: h.slug, ciudad: h.ciudad, rol, propia: false, anio, fuente });
  };
  const toPasos = (pasos) => pasos.map((p) => ({ paso: p.paso, bandas: p.bandas.map((b) => ({ nombre: b.nombre, localidad: b.es_banda === false ? '' : b.localidad, nota: b.nota || '', novedad: !!b.novedad, banda: b.es_banda !== false })) }));
  let MMAL = null;
  for (const mf of MM_FILES) {
    const MM = JSON.parse(fs.readFileSync(path.join(MM_DIR, mf), 'utf8'));
    if (mf === 'malaga-musical.json') MMAL = MM;
    const medio = String(MM.fuente || '').replace(/\s*\(.*$/, '');
    for (const c of MM.lista2026) {
      const h = c.slug && HB.get(c.slug); if (!h) continue;
      // una entrada puede traer su propia fuente (Almería: las que no están en la lista de la Agrupación, de la guía municipal)
      h.acompanamiento = { anio: MM.anio_lista, fuente: c.fuente || MM.url_lista, medio: c.medio || medio, pasos: toPasos(c.pasos) };
      for (const p of c.pasos) for (const b of p.bandas) addBand(b, h, p.paso, MM.anio_lista, c.fuente || MM.url_lista);
    }
    for (const c of MM.novedades2027) {
      const h = c.slug && HB.get(c.slug); if (!h) continue;
      h.acompanamiento = h.acompanamiento || { anio: MM.anio_lista, fuente: MM.url_lista, medio, pasos: [] };
      h.acompanamiento.novedades2027 = { fuente: MM.url_novedades, pasos: toPasos(c.pasos) };
      for (const p of c.pasos) for (const b of p.bandas) addBand(b, h, p.paso, 2027, MM.url_novedades);
    }
  }
  const MM = MMAL || { anio_lista: 2026, url_lista: '', url_novedades: '' };
  const fechaLarga = (f) => { const [a, m, d] = f.split('-').map(Number); return d + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1] + ' de ' + a; };
  for (const n of MNEWS.items) {
    const h = HB.get(n.slug); if (!h) continue;
    // sin guía de su capital, la lista del año va vacía y sin fuente (la de Málaga Musical solo vale para Málaga)
    const deMalaga = h.ciudad === 'malaga';
    h.acompanamiento = h.acompanamiento || { anio: MM.anio_lista, fuente: deMalaga ? MM.url_lista : '', pasos: [] };
    const ent = { paso: n.paso, bandas: [{ nombre: n.banda.nombre, localidad: n.banda.localidad, nota: 'anunciado el ' + fechaLarga(n.fecha), novedad: n.anio > 2026, banda: true, fuente: n.fuente, medio: n.medio }] };
    if (n.anio <= 2026) h.acompanamiento.pasos.push(ent);
    else (h.acompanamiento.novedades2027 = h.acompanamiento.novedades2027 || { fuente: deMalaga ? MM.url_novedades : n.fuente, pasos: [] }).pasos.push(ent);
    addBand({ ...n.banda, es_banda: true }, h, n.paso, n.anio, n.fuente);
  }
}

// fusionar bandas sin localidad con la homónima que sí la tiene (misma ciudad o única candidata)
const KEY_MOVIDA = new Map(); // clave de la ficha fusionada → clave de la que queda
for (const [key, b] of [...bandas.entries()]) {
  if (b.localidad) continue;
  const cands = [...bandas.entries()].filter(([k, o]) => o !== b && o.nombre === b.nombre && o.localidad);
  let target = null;
  if (cands.length === 1) target = cands[0];
  else {
    const ciu = new Set(b.acompana.map((a) => CITY_NAMES[a.ciudad]));
    const same = cands.filter(([k, o]) => ciu.has(o.localidad));
    if (same.length === 1) target = same[0];
  }
  if (target) { target[1].acompana.push(...b.acompana); bandas.delete(key); KEY_MOVIDA.set(key, target[0]); }
}
// asignar slugs a imagineros/bandas
const imgOut = [...imagineros.values()].map((im) => ({
  slug: slugify(im.nombre), nombre: im.nombre, vida: (IMAG_INFO[im.nombre] || {}).vida || '', escuela: (IMAG_INFO[im.nombre] || {}).escuela || '',
  bio: (IMAG_INFO[im.nombre] || {}).bio || '', ...((IMAG_INFO[im.nombre] || {}).fuentes ? { fuente_url: IMAG_INFO[im.nombre].fuentes[0], fuentes: IMAG_INFO[im.nombre].fuentes } : {}), ciudades: [...im.ciudades], obras: im.obras,
})).sort((a, b) => b.obras.length - a.obras.length || a.nombre.localeCompare(b.nombre, 'es'));

const norm0 = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
// Localidad buscada aparte, con su fuente, para las bandas que la guía de acompañamiento da sin pueblo (tools/sources/bandas-localidad.json).
// Su dirección cambia (lleva la localidad): la vieja va a tools/sources/bandas-redirecciones.json.
const LOCB = (() => { const f = path.join(__dirname, 'sources', 'bandas-localidad.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).bandas || {} : {}; })();
const SIN_LOC = new Set(); // nombres que tenían la localidad vacía en la guía (para enlazar sus acompañamientos)
for (const b of bandas.values()) { const x = !b.localidad && LOCB[norm0(b.nombre)]; if (x && x.localidad) { SIN_LOC.add(b.nombre); b.localidad = x.localidad; b.localidad_fuente = x.fuente; } }
const BAND_DE_CLAVE = new Map(); // clave nombre|localidad de la guía → ficha (el objeto cambia de dirección al unir)
const bandOut = [...bandas.entries()].map(([clave, b]) => {
  const base = slugify(b.nombre + (b.localidad ? ' ' + b.localidad : ''));
  const loc = norm0(b.localidad); const LOCS = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'localidades.json'), 'utf8'));
  const origen = (capitales.find((c) => norm0(c.nombre) === loc) || {}).slug || LOCS[loc] || '';
  const o = { ...b, slug: base, origen }; BAND_DE_CLAVE.set(clave, o); return o;
}).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
// Nombre con la localidad pegada al final y sin localidad («AM Nuestro Padre Jesús Despojado de Jaén», sin localidad) es la misma
// ficha que la que tiene ese nombre y esa localidad: pasa a su nombre, localidad y dirección (27-oct).
const ALIAS_BANDA = new Map(); const ALIAS_CLAVE = new Map(); // (nombre|localidad antiguos → dirección) // nombre antiguo → dirección de la ficha a la que se unió
// Solo las comprobadas a mano (cada nueva, con su redirección en tools/sources/bandas-redirecciones.json); el comprobador avisa de las demás
// (27-oct) Las 8 de Almería y Granada: el nombre oficial que dan sus fuentes de acompañamiento (cofradiasdealmeria.es…) lleva el pueblo,
// el mismo que la localidad de la otra ficha: es la misma banda.
const UNIR_BANDAS = new Set(['agrupacion musical nuestro padre jesus despojado de jaen', 'agrupacion musical dulce nombre de jesus de granada', 'agrupacion musical maria santisima de la cabeza de exfiliana', 'agrupacion musical nuestra senora del mar de huercal de almeria', 'banda de cornetas y tambores monte calvario de martos', 'banda de cornetas y tambores santa cruz de almeria', 'banda de musica los iris de instincion', 'banda de musica santa cecilia de sorbas', 'capilla musical sacra redemptio de almeria']);
{ const k = (n, l) => norm0(n) + '|' + norm0(l); const hay = new Map(bandOut.map((b) => [k(b.nombre, b.localidad), b]));
  for (const b of bandOut) { if (b.localidad || !UNIR_BANDAS.has(norm0(b.nombre))) continue; const m = b.nombre.match(/^(.*)\s+de\s+(\S.*)$/); if (!m) continue; const otra = hay.get(k(m[1], m[2])); if (otra && otra !== b) { ALIAS_BANDA.set(b.nombre.toLowerCase(), otra.slug); b.nombre = otra.nombre; b.localidad = otra.localidad; b.slug = otra.slug; b.origen = otra.origen; } } }
// La misma banda con el nombre escrito de dos maneras («Banda Sinfónica Virgen de la Trinidad» y «Banda de Música Sinfónica Virgen de la
// Trinidad», Málaga): cada pareja, comprobada con su fuente, en tools/sources/bandas-unidas.json (4-nov, Pablo: «quitar duplicidades YA»).
// La ficha que sobra pasa al nombre, la localidad y la dirección de la que queda; su dirección vieja redirige (bandas_unidas, 301).
const BANDAS_UNIDAS = {}; // dirección vieja → dirección de la ficha que queda
{ const BUJ = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'bandas-unidas.json'), 'utf8')), BUN = BUJ.unidas || [];
  const k = (n, l) => norm0(n) + '|' + norm0(l);
  // primero, el nombre oficial o la localidad buena de una ficha, con su fuente («correcciones»: la Soledad de Mena no es de un pueblo «Mena»)
  const LOCS = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'localidades.json'), 'utf8'));
  for (const x of BUJ.correcciones || []) {
    const b = bandOut.find((o) => k(o.nombre, o.localidad) === k(x.nombre, x.localidad));
    if (!b) { console.warn('bandas-unidas.json: corrección de una banda que no está: «' + x.nombre + '» en ' + x.localidad); continue; }
    const viejo = b.slug, nombreViejo = b.nombre, clave = (b.nombre + '|' + b.localidad).toLowerCase();
    if (x.nombre_oficial) b.nombre = x.nombre_oficial;
    if (x.localidad_buena) { b.localidad = x.localidad_buena; b.localidad_fuente = x.fuente; }
    b.slug = slugify(b.nombre + (b.localidad ? ' ' + b.localidad : ''));
    b.origen = (capitales.find((c) => norm0(c.nombre) === norm0(b.localidad)) || {}).slug || LOCS[norm0(b.localidad)] || '';
    if (b.slug !== viejo) BANDAS_UNIDAS[viejo] = b.slug;
    ALIAS_CLAVE.set(clave, b.slug); if (nombreViejo !== b.nombre) ALIAS_BANDA.set(nombreViejo.toLowerCase(), b.slug);
  }
  const hay = new Map(bandOut.map((b) => [k(b.nombre, b.localidad), b]));
  const usos = new Map(); for (const b of bandOut) usos.set(b.nombre.toLowerCase(), (usos.get(b.nombre.toLowerCase()) || 0) + 1);
  for (const x of BUN) {
    // todas las fichas con ese nombre y localidad (puede haber dos: la de antes y la que se le unió arriba con la localidad pegada al nombre)
    const des = bandOut.filter((b) => k(b.nombre, b.localidad) === k(x.de.nombre, x.de.localidad)), a = hay.get(k(x.a.nombre, x.a.localidad));
    if (!des.length || !a) { console.warn('bandas-unidas.json: no hay ninguna banda «' + (!des.length ? x.de.nombre + '» en ' + x.de.localidad : x.a.nombre + '» en ' + x.a.localidad)); continue; }
    for (const de of des) {
      // el nombre suelto solo lleva a la ficha que queda si ninguna banda de otro pueblo se llama igual (BCT Nuestra Señora del Rosario: Arriate y Cádiz)
      if (usos.get(de.nombre.toLowerCase()) === des.filter((d) => d.nombre === de.nombre).length) ALIAS_BANDA.set(de.nombre.toLowerCase(), a.slug);
      ALIAS_CLAVE.set((de.nombre + '|' + de.localidad).toLowerCase(), a.slug);
      if (de.slug !== a.slug) BANDAS_UNIDAS[de.slug] = a.slug;
      Object.assign(de, { nombre: a.nombre, localidad: a.localidad, slug: a.slug, origen: a.origen });
    }
  }
  // los alias de arriba que llevaban a una ficha que ahora se ha unido a otra, a la que queda
  for (const M of [ALIAS_BANDA, ALIAS_CLAVE]) for (const [n, s] of M) if (BANDAS_UNIDAS[s]) M.set(n, BANDAS_UNIDAS[s]); }
// La misma banda (mismo nombre y misma localidad) que acompaña en varias capitales es una sola ficha: se juntan sus
// acompañamientos (y sus redes). Antes salía partida en dos («…-jaen» y «…-jaen-2», la Agrupación Musical Jesús Despojado).
{ const porSlug = new Map(); for (const b of bandOut) { const p = porSlug.get(b.slug); if (p) { p.acompana.push(...(b.acompana || [])); if (b.redes) p.redes = [...new Set([...(p.redes || []), ...b.redes])]; if (!p.localidad_fuente && b.localidad_fuente) p.localidad_fuente = b.localidad_fuente; if (b.nombre !== p.nombre) { ALIAS_BANDA.set(b.nombre.toLowerCase(), p.slug); ALIAS_CLAVE.set((b.nombre + '|' + b.localidad).toLowerCase(), p.slug); } } else porSlug.set(b.slug, b); } bandOut.splice(0, bandOut.length, ...porSlug.values()); }
// el acompañamiento de la guía sigue nombrándolas sin localidad: se enlaza con su ficha nueva
for (const n of SIN_LOC) { const b = bandOut.find((x) => x.nombre === n && x.localidad_fuente); if (b) ALIAS_CLAVE.set((n + '|').toLowerCase(), b.slug); }
for (const b of bandOut) { const vis = new Map(); for (const a of b.acompana || []) { const kk = a.hermandad_slug + '|' + (a.rol || ''); const p = vis.get(kk); if (!p || (!p.fuente && a.fuente)) vis.set(kk, a); } b.acompana = [...vis.values()]; }
// La misma cofradía dos veces en una banda (barrido del 9-nov: «Jueves Santo» repetido en la de las Cigarreras): la línea de la ficha
// original, sin año ni fuente, sobra cuando el acompañamiento del año ya la trae con su paso y su fuente. Si la que sobra decía que
// es la banda propia de la hermandad, esa marca pasa a la que se queda.
for (const b of bandOut) {
  const sobra = (a) => !a.anio && (b.acompana || []).some((o) => o !== a && o.anio && o.hermandad_slug === a.hermandad_slug);
  for (const a of b.acompana || []) if (sobra(a) && a.propia) for (const o of b.acompana) if (o.anio && o.hermandad_slug === a.hermandad_slug) o.propia = true;
  b.acompana = (b.acompana || []).filter((a) => !sobra(a));
}
// ids de banda por hermandad
const bandBySlugName = new Map(bandOut.map((b) => [b.nombre.toLowerCase(), b.slug]));
for (const [n, sl] of ALIAS_BANDA) bandBySlugName.set(n, sl);
// Con la localidad que da la guía entre paréntesis (6-dic): «BM Ntro. Padre Jesús Nazareno (Rota)» es la de Rota y no otra con el
// mismo nombre (San Fernando, Almogía). Solo si la guía no trae la banda con su clave se busca por el nombre.
const slugDeClave = (k) => { const seen = new Set(); while (KEY_MOVIDA.has(k) && !seen.has(k)) { seen.add(k); k = KEY_MOVIDA.get(k); } const b = BAND_DE_CLAVE.get(k); return b ? b.slug : ''; };
for (const h of hermandades) {
  const ks = h._bandKeys || []; delete h._bandKeys;
  h.bandas_slugs = h.bandas.map((n, i) => (ks[i] && slugDeClave(ks[i])) || bandBySlugName.get(n.toLowerCase())).filter(Boolean);
}

// enlazar el acompañamiento de cada hermandad con la ficha de cada banda
const bandKey = new Map(bandOut.map((b) => [(b.nombre + '|' + b.localidad).toLowerCase(), b.slug]));
for (const [k, sl] of ALIAS_CLAVE) if (!bandKey.has(k)) bandKey.set(k, sl);
// La guía la nombra sin pueblo y su ficha se fundió arriba con la homónima que sí lo tiene (22-dic): se enlaza con la que queda; por el
// nombre suelto, solo si no hay otra banda que se llame igual en otro sitio.
const slugSinPueblo = (nombre) => { const n = nombre.toLowerCase(), igual = bandOut.filter((b) => b.nombre.toLowerCase() === n); return slugDeClave(n + '|') || ALIAS_BANDA.get(n) || (igual.length === 1 ? igual[0].slug : ''); };
for (const h of hermandades) if (h.acompanamiento) {
  const link = (pasos) => pasos.forEach((p) => p.bandas.forEach((b) => { if (b.banda) b.slug = bandKey.get((b.nombre + '|' + b.localidad).toLowerCase()) || (b.localidad ? '' : slugSinPueblo(b.nombre)); }));
  link(h.acompanamiento.pasos); if (h.acompanamiento.novedades2027) link(h.acompanamiento.novedades2027.pasos);
  const sl = new Set(h.bandas_slugs || []), nm = new Set(h.bandas || []);
  for (const p of h.acompanamiento.pasos) for (const b of p.bandas) if (b.slug) { sl.add(b.slug); nm.add(b.nombre); }
  h.bandas_slugs = [...sl]; h.bandas = [...nm];
}

// ---------- complementos verificados (tools/sources/complementos.json) ----------
// Datos buscados en fuentes abiertas y revisados a mano. Solo rellenan campos vacíos; las correcciones de día
// y las nuevas cofradías de vísperas llevan su fuente. Ver tools/buscar-complementos.mjs.
for (const im of imgOut) {
  const x = (COMP.imagineros || {})[im.nombre];
  if (!x || x.rechazado || im.bio) continue;
  // Biografía breve redactada desde Wikipedia, la RAH u otra fuente (revisada aparte), con su fuente
  if (x.bio_relleno && x.bio_relleno.valor) { im.bio = x.bio_relleno.valor; if (!im.vida && x.bio_relleno.vida) im.vida = x.bio_relleno.vida; im.fuente_url = x.bio_relleno.fuentes[0]; continue; }
  const oficio = /imaginer/i.test(x.descripcion) ? 'Escultor e imaginero' : /escultor/i.test(x.descripcion) ? 'Escultor' : 'Escultor';
  if (!im.vida) im.vida = x.nacimiento && x.muerte ? `${x.nacimiento}–${x.muerte}` : x.nacimiento ? `n. ${x.nacimiento}` : '';
  im.bio = `${oficio}${x.lugar ? ' nacido en ' + x.lugar : ''}${x.nacimiento ? (x.muerte ? ` (${x.nacimiento}–${x.muerte})` : ` en ${x.nacimiento}`) : ''}.`.replace(' nacido en ' + x.lugar + ' en ', ' nacido en ' + x.lugar + ' en ');
  im.fuente_url = x.wikipedia || x.wikidata;
}
for (const [slug, x] of Object.entries(COMP.hermandades || {})) {
  const h = HBY.get(slug); if (!h) continue;
  if (!h.web && x.web_oficial && x.web_oficial.url) { h.web = x.web_oficial.url; h.web_fuente = x.web_oficial.fuente; }
  const w = x.sevilla_wd;
  if (w) { if (!h.web && w.web) { h.web = w.web; h.web_fuente = w.wikidata; } if (!h.fundacion && w.fundacion) h.fundacion = w.fundacion; if (!h.nombre_oficial && w.nombre_oficial) h.nombre_oficial = w.nombre_oficial; }
  // La web oficial cambió de direcciones (p. ej. la Agrupación de Córdoba en 2026): se enlaza la ficha vigente
  if (x.fuente_actual && x.fuente_actual.url) h.fuente_url = x.fuente_actual.url;
  // Huecos rellenados a mano desde la ficha oficial o Wikipedia (tools/leer-fichas.mjs): resumen propio con su fuente.
  for (const [k, v] of Object.entries(x.relleno || {})) {
    if (!v || !v.valor || (h[k] && String(h[k]).trim())) continue;
    h[k] = v.valor; (h.relleno_fuentes = h.relleno_fuentes || {})[k] = v.fuente;
  }
}
// Una «web oficial» compartida por más de dos hermandades no es de ninguna (p. ej. el enlace del pie de una federación): se descarta.
{
  const cuenta = {}; for (const h of hermandades) if (h.web) { const k = h.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); cuenta[k] = (cuenta[k] || 0) + 1; }
  for (const h of hermandades) if (h.web && cuenta[h.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')] > 2) { h.web = ''; delete h.web_fuente; }
}
// Hora de salida del último itinerario oficial leído (tools/itinerarios), si la ficha no la trae
{
  const ITF = path.join(__dirname, 'sources', 'itinerarios-2026.json');
  if (fs.existsSync(ITF)) {
    const IT = JSON.parse(fs.readFileSync(ITF, 'utf8')).hermandades;
    for (const h of hermandades) {
      const e = IT[h.slug]; if (!e || h.hora_fuente) continue;
      const kt = e.tramos['cruz de guía'] ? 'cruz de guía' : e.tramos.paso ? 'paso' : Object.keys(e.tramos)[0];
      const pts = (kt && e.tramos[kt]) || [];
      const s = pts.find((p) => p.hora && /salida/i.test(p.lugar)) || pts.find((p) => p.hora);
      // Sin hora, la toma; con hora sin fuente, solo la respalda si coincide con la salida del itinerario
      // (la fuente, la de ese tramo: puede venir de otra lectura que el tramo principal, en «fuentes»)
      if (s && s === pts.find((p) => p.hora) && /salida/i.test(s.lugar) && (!h.hora || h.hora === s.hora)) { h.hora = s.hora; h.hora_fuente = (e.fuentes && e.fuentes[kt] && e.fuentes[kt].fuente) || e.fuente; }
    }
  }
}
// Lo mismo con los recorridos geolocalizados (site/data/recorridos/<ciudad>.json): la hora del punto «SALIDA» del itinerario oficial.
// No con los itinerarios copiados a mano de la rejilla («a_mano» en itinerarios-2026.json): el bloque de arriba ya los ha mirado y, si
// su salida no trae hora, es que la fuente solo da la fila de media hora. Esa fila no se da como hora de salida (30-nov). (En Huelva,
// desde el 1-dic, todas las salidas llevan la hora del Consejo, y la hora de la ficha la pone orden-paso.json, abajo.)
{
  const RD = path.join(__dirname, '..', 'site', 'data', 'recorridos');
  const ITF = path.join(__dirname, 'sources', 'itinerarios-2026.json');
  const AM = fs.existsSync(ITF) ? JSON.parse(fs.readFileSync(ITF, 'utf8')).hermandades : {};
  if (fs.existsSync(RD)) {
    const REC = {};
    for (const f of fs.readdirSync(RD)) { try { Object.assign(REC, JSON.parse(fs.readFileSync(path.join(RD, f), 'utf8')).hermandades); } catch (e) { } }
    for (const h of hermandades) {
      const e = REC[h.slug]; if (!e || h.hora || (AM[h.slug] && AM[h.slug].a_mano)) continue;
      const pts = e.tramos['cruz de guía'] || e.tramos.paso || Object.values(e.tramos)[0] || [];
      const s = pts[0];
      const t = s && (s.hora || s.fila);
      if (t && /^\d{1,2}:\d{2}$/.test(t) && /^\(?(salida|sale)/i.test(s.lugar || '')) { h.hora = t; h.hora_fuente = e.fuente; }
    }
  }
}
// Cádiz: hora de salida de la cruz de guía leída a mano de la tabla de horarios del programa de Canal Sur (itinerarios del Consejo),
// para las fichas que siguen sin hora (7-dic-2026). Sus recorridos traen la hora del paso, no la de la salida de la cofradía.
// Jaén (7-dic-2026): lo mismo con la «Salida: hh:mm h.» de la ficha de cada cofradía en el programa «Nazareno» de Canal Sur, para
// las dos cuya rejilla no trae la hora de salida de la cruz de guía. Un archivo por capital: sources/horas-salida-<capital>-2026.json.
for (const nf of fs.readdirSync(path.join(__dirname, 'sources')).filter((x) => /^horas-salida-[a-z]+-2026\.json$/.test(x)).sort()) {
  const HS = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', nf), 'utf8'));
  for (const h of hermandades) {
    const t = HS.horas[h.slug]; if (!t || h.hora) continue;
    h.hora = t; h.hora_fuente = (HS.fuentes || {})[h.slug] || `${HS.fuente} (${(HS.detalle || 'tabla de horarios: salida de la cruz de guía, {h}').replace('{h}', t)})`;
  }
}
// En las vísperas el orden de paso sigue la hora de salida publicada.
const mins = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
for (const dia of ['Viernes de Dolores', 'Sábado de Pasión']) for (const ciudad of new Set(hermandades.map((h) => h.ciudad))) {
  const list = hermandades.filter((h) => h.ciudad === ciudad && h.dia === dia);
  // solo donde hay cofradías de vísperas añadidas; las que no tienen hora confirmada van al final
  if (list.some((h) => h.visperas)) list.sort((x, y) => (mins(x.hora) ?? 9999) - (mins(y.hora) ?? 9999)).forEach((h, i) => { h.orden = i + 1; });
}
// Marchas dedicadas según la sección de marchas del artículo de Wikipedia de cada hermandad (tools/importar-marchas-wikipedia.mjs)
// y, para Málaga, del listado del foro de Patrimonio Musical (tools/importar-marchas-malaga.mjs)
for (const f of ['marchas-hermandades-wikipedia.json', 'marchas-malaga.json']) {
  const WM_FILE = path.join(__dirname, 'sources', f);
  if (!fs.existsSync(WM_FILE)) continue;
  const WM = JSON.parse(fs.readFileSync(WM_FILE, 'utf8'));
  // Un mismo artículo emparejado con varias hermandades (búsqueda en Wikipedia demasiado laxa: «Dolores de San Juan» → artículo
  // de los Dolores del Puente) solo vale para la que tiene todas sus palabras propias en el título del artículo.
  const porUrl = {}; for (const [s, v] of Object.entries(WM)) if (v && v.fuente_url) (porUrl[v.fuente_url] ||= []).push(s);
  const propias = (h) => norm0(h.nombre).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !['hermandad', 'cofradia', 'nuestra', 'nuestro', 'senora', 'santisimo', 'santisima', 'maria', 'jesus', 'cristo'].includes(w));
  const encaja = (h, url) => { const t = norm0(decodeURIComponent(url.split('/wiki/')[1] || '')).replace(/_/g, ' '); return propias(h).every((w) => t.includes(w)); };
  for (const h of hermandades) {
    const wm = WM[h.slug];
    if (wm && /wikipedia\.org\/wiki\//.test(wm.fuente_url || '') && porUrl[wm.fuente_url].length > 1 && !encaja(h, wm.fuente_url)) { if ((wm.marchas || []).length) console.warn('Marchas descartadas (artículo de otra hermandad):', h.slug, '←', decodeURIComponent(wm.fuente_url)); continue; }
    if (wm && wm.marchas && wm.marchas.length && !(h.marchas || []).length) { h.marchas = wm.marchas.map((m) => ({ titulo: m.titulo, autor: m.autor, anio: m.anio || '', tipo: '' })); h.marchas_fuente = wm.fuente_url; }
  }
}
// Correcciones de ficha con fuente (tools/sources/fichas-correcciones.json): mandan sobre la ficha original y guardan su fuente
{
  const f = path.join(__dirname, 'sources', 'fichas-correcciones.json');
  const FC = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).fichas : {};
  for (const [slug, campos] of Object.entries(FC)) {
    const h = hermandades.find((x) => x.slug === slug); if (!h) { console.warn('Corrección de una ficha que no está:', slug); continue; }
    for (const [campo, c] of Object.entries(campos).sort(([a], [b]) => (a === 'titulares_autor') - (b === 'titulares_autor'))) { // los autores, al final: con los nombres ya puestos
      // el nombre nuevo también en las obras de su imaginero (el índice de imagineros se arma antes, con el nombre original)
      if (campo === 'titulares_renombrar') { for (const [viejo, n] of Object.entries(c)) { const t = h.titulares.find((x) => x.nombre === viejo); if (t) { t.nombre = n.nombre; t.nombre_fuente = n.fuente; } for (const im of imgOut) for (const o of im.obras || []) if (o.hermandad_slug === slug && o.titular === viejo) o.titular = n.nombre; } continue; }
      // autor de un titular que la ficha no traía (22-dic): también entra en las obras de su imaginero, con ficha nueva si no la tenía
      if (campo === 'titulares_autor') {
        for (const [nombre, x] of Object.entries(c)) {
          const t = h.titulares.find((y) => y.nombre === nombre); if (!t) { console.warn('titulares_autor: no está', slug, nombre); continue; }
          if (t.autor) continue;
          t.autor = x.autor; t.imaginero = x.imaginero || ''; t.atrib = !!x.atrib; t.autor_fuente = x.fuente;
          if (!t.imaginero) continue;
          let im = imgOut.find((y) => y.nombre === t.imaginero);
          if (!im) { const inf = IMAG_INFO[t.imaginero] || {}; im = { slug: slugify(t.imaginero), nombre: t.imaginero, vida: inf.vida || '', escuela: inf.escuela || '', bio: inf.bio || '', ...(inf.fuentes ? { fuente_url: inf.fuentes[0], fuentes: inf.fuentes } : {}), ciudades: [], obras: [] }; imgOut.push(im); }
          if (!im.ciudades.includes(h.ciudad)) im.ciudades.push(h.ciudad);
          im.obras.push({ titular: t.nombre, hermandad: h.nombre, hermandad_slug: slug, ciudad: h.ciudad, detalle: t.autor, atrib: t.atrib });
        }
        imgOut.sort((x, y) => y.obras.length - x.obras.length || x.nombre.localeCompare(y.nombre, 'es'));
        continue;
      }
      // autor o año equivocados de un titular (23-dic): también en la obra de su imaginero
      if (campo === 'titulares_detalle') {
        for (const [nombre, x] of Object.entries(c)) {
          const t = h.titulares.find((y) => y.nombre === nombre); if (!t) { console.warn('titulares_detalle: no está', slug, nombre); continue; }
          t.autor = x.autor; t.autor_fuente = x.fuente; if ('atrib' in x) t.atrib = x.atrib;
          for (const im of imgOut) for (const o of im.obras || []) if (o.hermandad_slug === slug && o.titular === nombre) { o.detalle = x.autor; if ('atrib' in x) o.atrib = x.atrib; }
        }
        continue;
      }
      if (campo === 'titulares_anadir') {
        for (const x of c) {
          if (h.titulares.some((y) => y.nombre === x.nombre)) continue;
          h.titulares.push({ nombre: x.nombre, autor: x.autor || '', imaginero: x.imaginero || '', atrib: !!x.atrib, nombre_fuente: x.fuente });
          const im = x.imaginero && imgOut.find((y) => y.nombre === x.imaginero); if (x.imaginero && !im) console.warn('titulares_anadir: sin ficha de', x.imaginero);
          if (im) { if (!im.ciudades.includes(h.ciudad)) im.ciudades.push(h.ciudad); im.obras.push({ titular: x.nombre, hermandad: h.nombre, hermandad_slug: slug, ciudad: h.ciudad, detalle: x.autor, atrib: !!x.atrib }); }
        }
        continue;
      }
      if (campo === 'titulares_orden') { const p = (t) => (c.indexOf(t.nombre) + 1) || 99; h.titulares.sort((x, y) => p(x) - p(y)); continue; }
      if (campo === 'titulares') { if (!h.titulares.length) { h.titulares = c.valor.map((n) => ({ nombre: n, autor: '', imaginero: '', atrib: false, nombre_fuente: c.fuente })); } continue; }
      h[campo] = c.valor;
      if (c.fuente && campo !== 'fuente_url') (h.relleno_fuentes = h.relleno_fuentes || {})[campo] = c.fuente;
    }
  }
}
// «Pasos y cortejo» con la misma idea en todas las fichas (tools/sources/pasos-cortejo.json, sesión Fichas, 9-nov): una línea por
// paso o trono con lo que lleva y su dato propio, y el cortejo si la fuente oficial lo da. Manda sobre «paso», que se queda como
// texto seguido (lo leen erCuñao y la base de datos); paso_fuentes va a «Fuentes y metodología».
{
  const f = path.join(__dirname, 'sources', 'pasos-cortejo.json');
  const PC = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).fichas : {};
  for (const [slug, x] of Object.entries(PC)) {
    const h = hermandades.find((y) => y.slug === slug); if (!h) { console.warn('pasos-cortejo.json: no está la ficha', slug); continue; }
    if (!(x.pasos || []).length || !(x.fuentes || []).length) { console.warn('pasos-cortejo.json: sin pasos o sin fuente', slug); continue; }
    h.pasos = x.pasos.map(([nombre, texto]) => ({ nombre, texto }));
    if (x.cortejo) h.cortejo = x.cortejo; else delete h.cortejo;
    h.paso = [...h.pasos.map((p) => `${p.nombre}: ${p.texto}`), ...(x.cortejo ? ['Cortejo: ' + x.cortejo] : [])].join(' ');
    h.paso_fuentes = x.fuentes;
    if (h.relleno_fuentes) delete h.relleno_fuentes.paso;
  }
}
// Historias de hermandad revisadas contra su fuente (tools/sources/historias.json, fase 3 de PROGRESO-HISTORIAS.md): mandan sobre
// la reseña original. Cada historia guarda sus fuentes (se enlazan debajo de «Historia»). «pendiente»: no hay fuente abierta que la complete.
{
  const f = path.join(__dirname, 'sources', 'historias.json');
  const HI = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).historias : {};
  for (const [slug, x] of Object.entries(HI)) {
    const h = hermandades.find((y) => y.slug === slug); if (!h) { console.warn('historias.json: no está la ficha', slug); continue; }
    // la historia revisada sustituye al relleno: su fuente ya no es la de la historia (9-dic-2026, fuera Wikipedia)
    if (x.texto) { h.historia = x.texto; h.historia_fuentes = x.fuentes; if (h.relleno_fuentes) delete h.relleno_fuentes.historia; } else if (x.estado === 'pendiente') h.historia_pendiente = true;
  }
  // Sin revisar: la reseña salió de la ficha enlazada (o del relleno con su fuente)
  for (const h of hermandades) if (h.historia && !h.historia_fuentes) { const u = (h.relleno_fuentes || {}).historia || h.fuente_url; h.historia_fuentes = u ? [u] : []; }
}
// Orden oficial de paso (tools/sources/orden-paso.json), con la hora de salida y la de carrera oficial. Va después de las correcciones de
// ficha, que pueden cambiar el día. Las que no están en la lista de su jornada quedan detrás. Sin orden oficial, el de la ficha; en las
// vísperas no hay carrera oficial: por hora de salida. El orden queda sin repetidos (1, 2, 3…) en cada jornada.
{
  const f = path.join(__dirname, 'sources', 'orden-paso.json');
  const OP = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).jornadas : {};
  const porJ = new Map(); for (const h of hermandades) { const k = h.ciudad + '|' + h.dia; (porJ.get(k) || porJ.set(k, []).get(k)).push(h); }
  for (const [k, l] of porJ) {
    const of = OP[k];
    if (of) {
      for (const e of of.orden) if (!l.some((h) => h.slug === e.hermandad)) console.warn('orden-paso: no está en', k, e.hermandad);
      for (const h of l) {
        const i = of.orden.findIndex((e) => e.hermandad === h.slug);
        h.orden = i >= 0 ? i + 1 : 1000 + h.orden;
        if (i < 0) continue;
        const e = of.orden[i];
        if (e.salida) { h.hora = e.salida; h.hora_fuente = of.fuente; }
        if (e.carrera) { h.hora_carrera = e.carrera; h.lugar_carrera = of.carrera; h.carrera_fuente = of.fuente; }
      }
    } else if (/^(Viernes de Dolores|Sábado de Pasión)$/.test(k.split('|')[1])) {
      l.sort((a, b) => (mins(a.hora) ?? 9999) - (mins(b.hora) ?? 9999)).forEach((h, i) => { h.orden = i + 1; });
    }
    l.sort((a, b) => a.orden - b.orden).forEach((h, i) => { h.orden = i + 1; });
  }
}
// «Acompañamiento» con el mismo nombre de paso que «Pasos y cortejo»: las guías llaman «Misterio» al paso de un Cristo solo o al de una
// dolorosa (auditoría de contenido, 23-dic). Solo si la ficha tiene un único paso de ese tipo; si hay duda, se queda el de la guía.
for (const h of hermandades) {
  const ps = (h.pasos || []).map((p) => p.nombre); if (!ps.length) continue;
  for (const g of [h.acompanamiento, h.acompanamiento && h.acompanamiento.novedades2027]) {
    if (!g || !g.pasos) continue;
    for (const p of g.pasos) { const n = ps.find((x) => x.toLowerCase() === p.paso.toLowerCase()); if (n) p.paso = n; }
    const libres = ps.filter((n) => !g.pasos.some((p) => p.paso === n)); // los que la guía no nombra ya igual
    const deV = libres.filter((n) => /palio|de la Virgen/i.test(n)), deC = libres.filter((n) => !/palio|de la Virgen/i.test(n));
    const sinCasar = (p) => !ps.includes(p.paso);
    const esC = (p) => sinCasar(p) && /^(paso de )?(misterio|cristo|señor)$/i.test(p.paso), esV = (p) => sinCasar(p) && /^(paso de )?(palio|virgen)$/i.test(p.paso);
    const gc = g.pasos.filter(esC), gv = g.pasos.filter(esV);
    if (gc.length === 1 && deC.length === 1) gc[0].paso = deC[0];
    else if (gc.length === 1 && !deC.length && ps.length === 1 && !gv.length) gc[0].paso = ps[0];
    if (gv.length === 1 && deV.length === 1) gv[0].paso = deV[0];
  }
}
// Un templo, un nombre: tabla en tools/sources/templos.json (la comparten las fichas, las sedes y el plano)
const TEMPLOS = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'templos.json'), 'utf8'));
for (const h of hermandades) { const t = (TEMPLOS[h.ciudad] || {})[h.sede]; if (t) h.sede = t; }
const out = { version: 1, generado: new Date().toISOString(), dias_orden: DAY_ORDER, capitales, hermandades, imagineros: imgOut, bandas: bandOut, bandas_unidas: BANDAS_UNIDAS };
const dest = path.join(__dirname, '..', 'portal-cofrade', 'data');
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(process.env.PORTAL_OUT || path.join(dest, 'portal.json'), JSON.stringify(out)); // PORTAL_OUT: para comprobar sin tocar el publicado (tools/comprobar-origen.mjs)
console.log('capitales', capitales.length, 'hermandades', hermandades.length, 'imagineros', imgOut.length, 'bandas', bandOut.length);
console.log('imagineros top:', imgOut.slice(0, 12).map((i) => i.nombre + '(' + i.obras.length + ')').join(', '));
console.log('imagineros con 1 obra:', imgOut.filter((i) => i.obras.length === 1).length);
console.log('BANDAS:\n' + bandOut.map((b) => `${b.nombre} [${b.tipo}] ${b.localidad} -> ${b.acompana.map((a) => a.hermandad + '/' + a.ciudad).join('; ')}`).join('\n'));
