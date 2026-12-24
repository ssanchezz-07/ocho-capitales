# Decisiones de diseño y técnicas

## 2026-12-24 · Cada capital abre con su ciudad en 3D, de noche
- **Por qué:** «Siguiente a mejorar» (Pablo). En la app, la misma escena le pareció «MARAVILLOSOSOOOO»; la web lleva la suya (`src/components/capital/ciudad-viva.tsx` de la app).
- **Qué hace:** la cámara baja sobre la ciudad y enciende los templos de la jornada. Al deslizar vuela de templo en templo; al tocar un cirio cambia de jornada; «Entrar» baja al templo y abre su ficha. Lo que ya tenía la página sigue debajo.
- **En el móvil** la vista general se ciñe a los templos del centro: con todos dentro, uno muy apartado dejaba la ciudad diminuta y con una sola foto. Se va por hora de salida; la lista de abajo sigue en su orden.
- **Sin partes vacías** (Pablo, al ver el vídeo: «me encanta pero el diseño podria ser algo mejor sin partes vacias no?»): banco de hornacinas con las hermandades del día, fotos más grandes, la jornada y el puesto junto a la capital, la ciudad más cerca, y debajo sigue la noche con el lema y las puertas a «En la calle» y «Calendario», donde había un hueco blanco.
- **Caras y encuadres** de los medallones, medidos a mano donde el automático cortaba (`site/data/caras-medallon.json`).
- **Solo templos, sin recorridos** (regla de Pablo fuera de temporada). Las luces son las calles a menos de 74 m de cada templo; no son un itinerario.
- **La imagen fija y la ciudad son el mismo cuadro:** `tools/ciudad3d-cartel.mjs` saca la imagen con el motor de la web, y el 3D empieza en esa vista (`site/data/ciudad-cartel.json`). Si cambia el motor, la noche o las ciudades, hay que volver a sacarlas.
- **El mar** se cortaba a filo donde acaba el mapa (unos 3 km): en esta cabecera se va perdiendo antes (`uBor`, en `tools/ciudad3d-motor.mjs`). Y de lejos desaparecía en Cádiz, a la misma altura que el suelo: el suelo va ahora un pelo por debajo, como en la app. Eso vale para todas las ciudades en 3D.
- **Sin 3D** (sin WebGL2 en hilos, con ahorro de datos o si el aparato no puede): queda la imagen fija y se pasan las hermandades igual. Sin JavaScript, los cirios llevan a la lista de su jornada.
- La foto de la capital y su crédito pasan a «Historia». La colgadura ya no sale en esta página.
- Código: `site/capital.mjs`, `site/assets/capital.js` y `site/assets/capital.css`.

## 2026-12-24 · «Próxima Semana Santa»: la semana a la luz de un cirio
- **Por qué:** Pablo, bajando por la página en su iPhone: «hay que pensar en diseños para que estar en estas seccion sea agradable mientras bajas y no se haga pesado». Eran seis pantallas de letra seguida sobre gris y ocho tarjetas iguales.
- **Qué hace:** la página sigue de noche después de la calle. Un cirio alumbra lo que se lee y se consume al bajar; el Domingo de Resurrección amanece. Pablo lo eligió frente a una noche por tarjeta, de lado.
- **Por jornadas, no por capitales:** cada noche junta su fecha, su luna (la fase real) y lo que ya se sabe de cada capital. El orden de las cofradías se abre al tocarlo. Lo pendiente va aparte. Los datos son los mismos (`site/data/semana-santa-2027.json`).
- **Las ocho capitales**, en foto y en fila; en pantalla ancha, en cuadrícula.
- **Gotas de cera** (Pablo: «Que le salgan y caigan gotitas de cera»): `site/assets/proxima.js`, en un lienzo del tamaño del cirio que solo se pinta mientras alguna gota se mueve.
- **Sin JavaScript, salvo la cera:** el cirio va con `animation-timeline`. Donde no lo hay, o con «reducir movimiento», se queda quieto.
- Código: `site/proxima.mjs` y `site/assets/proxima.css`.

## 2026-12-24 · El vuelo hasta la calle, también en el iPhone
- **Qué pasó:** Pablo lo probó en su iPhone nada más publicarse y vio el fundido de emergencia, no el vuelo. Se preparaba después de aparecer el botón y tardaba más que él en tocar.
- **Ahora** se descarga durante el alejamiento y se prepara en un lienzo aparte en cuanto acaba. Si se toca antes, los textos se van, la foto se acerca despacio y el vuelo sale de ahí (hasta 6 s de espera). El fundido queda solo para cuando no puede haber vuelo: sin WebGL2, con ahorro de datos o con menos de 3 GB.
- **Solo en Safari:** las barras tapaban el vuelo (el recorte negativo de la escena no crece; se recorta el lienzo) y la llegada empezaba en negro (sin prerender, se le pasa el último cuadro por `sessionStorage`).
- **Se prueba con WebKitGTK** (`webkit2gtk-driver`), que es el motor de Safari; no sustituye a un iPhone.

## 2026-12-23 · De la portada a «Próxima Semana Santa», volando hasta una calle de cada capital
- **Por qué:** las dos páginas empezaban con la misma foto y los mismos textos, y al tocar «Fechas y qué traerá cada capital» parecía que no pasaba nada. Pablo: «debe tener una transición de zoom impresionante a la dicha página».
- **Qué hace:** una sola toma a pantalla completa. Desde Andalucía en órbita se cae sobre una capital con las calles encendidas y el recorrido de una cofradía encendido, se baja a los tejados y se entra en una calle suya, entre dos filas de nazarenos y las velas de las aceras, hasta el último. «Próxima Semana Santa» empieza en ese mismo cuadro.
- **Descartado, por orden:** acabar entre las velas («Se que puedes hacerlo mejor», «No puedes hacerlo que aparezca un nazareno en una calle etc»); una foto real de un nazareno («No me gusta crea un nazareno que pegue con la estetica y haz bien los zooms transaccionales»); y un nazareno dentro del mar de velas («Me gusta mucho pero creo que se puede hacer mejor», y «puedes aprovechar un zoom que llega y recorre con transiciones dinámicas, calles en 3D que ya tenemos hecha de todos los mapas de cada capital. Y con algunos cirios, algunas velas»).
- **Qué capital:** la de tu hermandad, si has guardado alguna en Favoritos (Pablo, 24-dic: «siendo de la hermandad que seas (…) bajes hasta esa capital»). Con hermandades de varias capitales, la elegida en la web si es una de ellas y, si no, la de la última guardada. Sin hermandad, la elegida y, si no hay ninguna, una distinta cada vez, para que ninguna valga por las ocho. La otra página lee lo mismo (`oc-calle`, `QUE_CALLE` en `site/vela.mjs`), y quien entra directo también ve una distinta cada vez.
- **Las calles son de verdad** (`tools/calle-zoom/`): un tramo recto y estrecho de un recorrido publicado, con las casas y alturas de nuestras ciudades en 3D (OpenStreetMap). Las fachadas, no: es una sola, encalada, repetida a la medida de cada casa y teñida; por eso el texto alternativo no dice qué calle es. Las luces de la ciudad son un punto cada 34 m de calle, no las farolas de verdad. Los pueblos de alrededor están donde los ve la NASA; sus luces, repartidas al azar.
- **Los nazarenos son nuestros** (`tools/nazareno/`, en 3D con la tela simulada): hábito morado, cíngulo dorado, guantes negros y cirio. Sin escudo ni hermandad. Tres figuras con pliegues y posturas distintas, para que la fila no sea la misma repetida.
- **La cámara no se para en el cambio de página:** el vuelo llega aún en marcha y la otra página sigue acercándose desde donde iba (`CERCA` en `vela.js`, `--z` y `oc-acerca` en `portada.css`). La cabecera y las migas bajan juntas y luego entran los textos con su velo. En Chrome y Edge, con la escena quieta y preparada, la otra página se abre ya de antemano sin enseñarse (prerender, solo esta), para que el cambio no corte el movimiento: en el móvil de pruebas eran 0,3 s parados. Al volver, sube desde ahí.
- **Los textos** van en el cielo de la calle; en el móvil acaban en `--bajo` y la imagen baja lo que haga falta para que no pisen el capirote, sin que la llama se salga (en los de 320 px, la punta aún queda detrás del botón). **Colores apagados** en fachadas, colgaduras y túnicas: Pablo no quiere «colores de dibujo animado».
- **La red no la para:** la imagen se pide con la escena quieta (no con ahorro de datos) y la página al tocar; si tardan, se espera ahí (5 s como mucho). Un toque en cualquier sitio pasa ya a la página. La primera vez dura unos 4 s; las siguientes de la misma visita, menos de 3. Con la flecha de atrás, sube otra vez. Mientras se vuela la página no se mueve; Escape lo deja, y si la página no llega a abrirse, la portada vuelve a los 12 s.
- **Se prepara de poco en poco** con la escena quieta y a la vista (de paso mide el móvil y, si va justo, baja con menos detalle), y se suelta al salir de la vista. Sin WebGL2, con ahorro de datos, con menos de 3 GB de memoria o si aún no está listo, es un acercamiento de la imagen. Con «reducir movimiento», el enlace de siempre.
- **La cruz de guía** nunca se pinta por detrás de su paso: cuando los horarios se cruzan, el cortejo empieza en el paso. Y su línea acaba donde va la cruz, contado en la hora del paso (la misma cuenta que la app), salvo cuando los datos la ponen fuera del trazado: entonces va suelta.
## 2026-12-23 · Servitas (Cádiz): la Virgen de la foto era la primitiva, no la titular

- **Qué pasaba:** la orden tiene dos Dolorosas. La foto publicada, tomada de la web del Consejo, era la primitiva de Montes de Oca (1729): rostro muy blanco y ceño fruncido, en la hornacina de la calle Sagasta desde 1939. La que va bajo palio es la titular, anónima del XVIII.
- **Cómo se sabe:** servitascadiz.es, página «Las imágenes», rotula a la titular en la foto con el obispo tras la coronación de 2011. En esa misma página salen las dos juntas.
- **Ahora:** foto de la titular de la web de la orden, sin fotógrafo citado ni firma, entera y con crédito a la orden.
- **Descartado:** «SERVITAS DE CÁDIZ.jpg» de Commons sí es la titular, pero la sube PEPE GADEIRAS y lleva la firma «© Pepe Reyes». Puede ser la misma persona; sin confirmarlo no se usa. El motivo de `fotos-retiradas.json` queda corregido.

## 2026-12-23 · Los recorridos, por donde van de verdad (Pablo: «revisa el apartado de mapas y recorridos a fondo»)

- **Qué fallaba:** en más de 600 sitios el dibujo se salía hasta un punto mal situado y volvía sobre sus pasos. En Sevilla, las cofradías rodeaban la Catedral por la plaza del Triunfo en vez de cruzarla. En Huelva y Jaén, algunos trozos iban en recta por encima de las casas.
- **Causa:** los puntos caían en cualquier lugar de su calle y `enrutar.mjs` los unía por el camino más corto. Las cachés de OpenStreetMap incompletas dejaban además rectas a través de las manzanas.
- **Arreglo:** cada punto está en su calle o plaza, por donde la toca el recorrido. En las plazas y avenidas grandes puede quedar en el borde y no en el centro. En Sevilla (con la Nómina), Granada y Almería se ha cruzado además el dibujo con la lista oficial de calles, con los ejes de CartoCiudad donde OpenStreetMap no trae el nombre. En Córdoba, Málaga y Cádiz la fuente da menos calles y entre punto y punto manda el camino más corto.
- **Huelva y Jaén, calle a calle:** los 28 y los 22 recorridos siguen el texto oficial de 2026, el del Consejo de Huelva (`tools/itinerarios/huelva-2026-consejo.json`) y el de la guía de la Agrupación y el Ayuntamiento de Jaén (`tools/itinerarios/jaen-2026-agrupacion.json`, https://www.aytojaen.es/portal/RecursosWeb/DOCUMENTOS/1/0_35179_1.pdf). La cruz de guía y el paso van por las mismas calles, salvo donde la fuente dice otra cosa: el palio de El Abuelo por Obispo González y la salida de La Sentencia, con la cruz desde San Eufrasio y el paso desde el colegio. `afinar-jaen.py` y `enrutar.mjs` no conocen esos textos: si se regeneran, `revisar-trazados.mjs` avisa del cambio.
- **La Estrella (Jaén):** sale y entra en su casa de hermandad de la plaza de la Purísima Concepción, como dice la guía, y no en la parroquia de la Merced, que es su sede.
- **San Ildefonso (Jaén):** 25 recorridos cruzaban la basílica en recta; ahora la rodean por Ignacio Figueroa y la plaza.
- **Calles que no están en OpenStreetMap:** Río Salado (Huelva) y Nuestro Padre Jesús de la Piedad (Jaén) van con los ejes de CartoCiudad. Madreana (Huelva) no está en ninguno de los dos: se ha tomado el paso entre La Fuente y la plaza Virgen del Refugio.
- **El Prado (Huelva):** fuera el punto «Cartagenera», calle que no está en su itinerario oficial.
- **Novena revisión (Sevilla, Almería, Córdoba, Málaga y Cádiz):** Santa Genoveva va por la glorieta de Covadonga e Isabel la Católica y vuelve por Don Pelayo; Dolores de Torreblanca, por Torres Naharro, la plaza y Torrenueva; Padre Pío, por Puerto de la Mora y Calatayud. En Almería, «Virgen de la Soledad» es Hernán Cortés. La Coronación hace entera la calle Olivo. Fuera las vueltas de más de La Cena, El Rescatado, Dolores de Alcolea, La Expiración y La Borriquita de Cádiz.
- **Puntos repetidos en Córdoba:** la rejilla y la prensa nombran dos veces la misma calle en El Rescatado (plaza Cristo de Gracia) y en Dolores de Alcolea (la paralela a la carretera de Madrid): se queda el punto que lleva hora. En Lágrimas faltaba Pintora María Blanchard (19:50 en la rejilla).
- **Décima revisión:** los que bajan de Santa Escolástica a Santo Domingo (Granada) lo hacen por la plaza de los Girones y Ancha de Santo Domingo; La Redención (Huelva), por Primitivo Lázaro; La Misión (Sevilla) sale y entra por la avenida Padre García Tejero; El Calvario (Almería), por Corbeta; El Amor (Málaga), por María; Mutilado (Málaga), por San Juan y Calderón de la Barca.
- **Undécima revisión:** 23 tramos más por la calle que nombra el itinerario, entre ellos El Cerro por la Cuesta del Bacalao, el Cristo de la Corona por Entrecárceles y Francisco Bruna, la Esperanza de Triana por Pagés del Corro y Victoria, Los Estudiantes (Sevilla) por Doña María de Padilla y la Lonja, Jesús Caído (Cádiz) por dentro del Parque Genovés, la Santa Cena (Jaén) por Honorato Morente y El Cautivo (Málaga) sin la vuelta de más antes de encerrarse. El Descendimiento (Cádiz) sigue por Novena: lo dan Radio Cádiz y Andalucía Información (decisión del 27-10-2026). La Soledad (Córdoba) baja por Ángela Romero de Torres antes de Jesús Rescatado y La Viñuela: es el único orden que cumple las dos columnas de la rejilla.
- **Duodécima revisión:** en Granada, las seis hermandades cuyo itinerario dice «Cárcel Baja, Gran Vía» salen por la Cárcel Baja entera (el pasaje Diego de Siloé queda para las que lo nombran), La Canilla y Los Facundillos bajan por Colcha y La Lanzada va a la ida por la avenida de Barcelona; Humildad y Paciencia (Málaga) toma Reboul desde su principio; La Conversión (Córdoba) bordea los Jardines de Vallellano como La Cena; El Resucitado (Córdoba) vuelve por la plaza Conde de Priego; Pasión (Almería) baja Marqués de Comillas.
- **Decimotercera revisión:** el Cristo de la Corona (Sevilla) sale y entra por la Puerta del Perdón, sobre Alemanes, y no por la fachada del Sagrario; Santa Genoveva va por Isabel la Católica, Padre Pío sale directo a la Ronda y los Dolores de Torreblanca vuelven por Cedro; Los Gitanos (Granada) llegan a la Abadía por la calzada y no por los senderos, la Alhambra pisa el Paseo de los Coches y Paciencia y Penas sale por San Rafael; el Cautivo (Málaga) sale como entra y Mutilado y Clemencia hace Santa Lucía y Méndez Núñez enteras; el Rosario del Mar (Almería), por Lucano; los Dolores de Alcolea (Córdoba), por Acequia.
- **Decimocuarta revisión:** el Museo (Sevilla) rodea su plaza al salir, como dice la Nómina; Los Ferroviarios (Granada) salen directos a la avenida de la Constitución; El Prado (Huelva) entra por Fernando Alvarado y la plaza José María Labrador; La Expiración (Cádiz) vuelve por Buenos Aires.
- **El paso, nunca por delante de su cruz de guía:** en once cofradías de Huelva, Almería y Jaén las horas de la radio ponían al paso en una calle por la que la cruz aún no había pasado. En Huelva se añade la hora oficial de salida de la carrera oficial, en la plaza de la Constitución; las medias horas de la radio que contradicen a las oficiales o al orden del cortejo se quedan sin hora (`fila` vacía), sin inventar otra. Se quita el menor número posible y, a igualdad, la que más se aparta de las horas oficiales. Lo vigila `tools/itinerarios/revisar-cruz.mjs`, dentro de la red de seguridad (margen: 60 m).
- **Decimoquinta revisión, solo horas:** las entradas de Sevilla son las de la Nómina del Consejo donde la radio decía otra (de La Sed, 45 minutos, a la Quinta Angustia, 3); las salidas de Almería, las de la guía del Ayuntamiento, y El Calvario entra a las 23:45. Fuera las medias horas que obligaban a correr (más de 60 m por minuto) o que daban la misma hora a dos sitios separados: también lo vigila `revisar-cruz.mjs`. En Jaén, «Maestra (inicio)», «Maestra (final)» y «Rey Alhamar», en su esquina; en las avenidas largas de Huelva, Córdoba, Almería y Sevilla, cada punto en el trozo que toca a su hora.
- **Decimosexta revisión, cada nombre en su calle:** 24 puntos que caían en la línea buena pero a más de 55 m de la calle que nombran, movidos a ella (Jaén, Huelva, Almería, Sevilla y Granada). En La Sagrada Cena de Huelva el Consejo nombra el Paseo de Circunvalación antes que el Barrio Obrero: van en ese orden y el Barrio Obrero, sin hora.
- **Decimoséptima revisión, nombres repetidos o confundidos:** 5 puntos que caían en otra calle de nombre parecido o pegados al anterior (Fuente de la Salud y plaza de la Magdalena en Córdoba, carretera de Córdoba en Jaén, Cristóbal Colón en Huelva, plaza Montaño en Málaga) y, repasando con el mismo criterio las ocho capitales, otros 30 que se quedaban a unos pasos de la plaza o calle que nombran o parados junto al anterior.
- **Decimoctava revisión, calle y plaza del mismo nombre:** el «San Pedro» de El Prendimiento de Almería es la plaza, no la calle. En calles largas de Sevilla y Granada (Castilla, San Jacinto, Afán de Ribera, Almirante Topete, San Pablo, Elvira) el punto va hacia la mitad y no en la esquina de entrada. El Perdón de Cádiz: el paso sale a la 01:10 (programa de Canal Sur, con los itinerarios del Consejo); la guía de Radio Cádiz repite en él la 01:30 del último paso.
- **Decimonovena revisión, calles por las que se pasa dos veces:** el punto va en la pasada que cuadra con su hora (Álvarez Quintero y Placentines en Sevilla, Paseo de la Estación en Jaén), y ninguna cofradía se queda media hora parada junto al punto anterior para luego correr. Comprobado con un repaso automático de las ocho capitales. La Bofetá: la hora de La Plaza del palio, vacía (el programa trae la errata «20:26»).
- **Huelva, tras publicar (aviso de la auditoría de la app):** El Prendimiento, La Santa Cruz, El Prado y El Resucitado tenían el paso 30-58 m por delante de su cruz en momentos sueltos, por debajo del margen de 60. La causa es la rejilla a medias horas: a la misma hora nombra para la cruz y para el paso dos calles casi juntas. Se mueven 8 puntos dentro de su misma calle; ninguna hora cambia. Quedan 26 m en El Resucitado a las 08:30, en la puerta: es el redondeo de la fuente.
- **Las horas que faltan se reparten por los metros andados:** al compilar se medían en línea recta entre parada y parada, sin contar las calles de en medio, y en lo publicado el paso podía adelantar a su cruz aunque los datos estuvieran bien. Ahora `revisar-cruz.mjs --web` mira también lo compilado, y la red de seguridad lo pasa antes de publicar.
- **Cruz y paso que salen de sitios distintos, y es verdad:** en La Sentencia (Jaén) la cruz sale de San Eufrasio y el paso del colegio Jesús-María; en El Abuelo (Jaén) la Virgen va por Obispo González; en El Encuentro (Almería) la Virgen va por Reina Regente hasta el Encuentro. En las demás de Almería la radio no da la hora en que sale el palio: su línea empieza en la primera calle con hora.
- **Horas anteriores a la salida:** en Los Judíos (Huelva) la rejilla situaba la cruz de guía en el Paseo de la Independencia (20:00) y en San José (20:30) antes o a la vez de salir (20:30), y en Santa Cruz (Sevilla) en la plaza de la Alianza (20:00) antes de las 20:05. Manda la hora oficial de salida: esas filas se quedan sin hora.
- **Monte Calvario (Málaga):** la salida de las 16:00 está ahora en la puerta de la basílica. **Mutilado (Málaga):** cruza la Catedral desde el Patio de los Naranjos a Postigo de los Abades, como dice su itinerario.
- **Los Mutilados (Huelva):** fuera el punto «Rodrigo Triana», que no está en la lista del Consejo y quedaba lejos de esa calle.
- **Los Estudiantes (Jaén):** la cruz de guía sale a las 17:30, como dice la guía oficial, y no a las 17:20 del programa de Canal Sur.
- **Cristo de Burgos (Sevilla):** el palio va por Santa Ángela de la Cruz, como la cruz de guía. Fuera Doña María Coronel, que no está en la Nómina de 2026.
- **Por dentro del templo:** campo nuevo `interior: true` en el punto donde empieza el trozo; hasta el punto siguiente es una recta sin `via`. A la app le llega como posición 8 del punto, con valor 1. Sevilla (San Miguel a Palos), Granada, Córdoba, Málaga y Cádiz (entre la fachada y la puerta de Arquitecto Acero). En Cádiz, 28 cofradías bajaban además por esa calle hasta el Campo del Sur y volvían a subir; ya no.
- **Idas y vueltas reales:** once recorridos, con su motivo, en `tools/itinerarios/trazados-admitidos.json`. La comprobación mira toda vuelta de más de 22 m por la misma línea, y de más de 75 m si vuelve por el carril de al lado; las más cortas no las ve.
- **Fuentes:** Sevilla, Nómina del Consejo y guía de Radio Sevilla para las vísperas. Granada, guía de la Federación, con más calles y horas que antes (en Los Gitanos, las 19:45 son de la plaza de las Pasiegas y no de la Catedral; en el Santo Entierro la guía pone las 23:35 en la Puerta del Perdón y las 23:30 en Gran Vía; se deja la segunda). Almería, guía oficial de 2026 (https://www.turismodealmeria.org/wp-content/uploads/2026/03/semana-santa-almeria-2026.pdf).
- **Almería, listas corregidas con esa guía:** La Estrella ya no lleva Ronda, Real del Barrio Alto, Murcia ni Rambla Amatisteros, ni El Prendimiento lleva Arráez: no están en la de 2026.
- **Calles oficiales que el dibujo se saltaba, repuestas:** Doña María Coronel (Las Cigarreras), Muro de los Navarros y Guadalupe (Los Negritos), Alcuceros y Pamplona (Bellavista), avenida de las Letanías (Bendición y Esperanza), carretera de Murcia y Pagés (La Estrella de Granada), Obispo Hurtado (El Rescate de Granada) y, en Almería, la entrada en la Plaza Vieja por el arco (La Soledad), General Luque (El Calvario), la vuelta de salida por Granada, Triunfo y Murcia (El Amor), la avenida de Cabo de Gata entera en vez del paseo marítimo (El Gran Poder) y Olivo (La Coronación).
- **Sevilla:** Los Javieres sale de la iglesia del Sagrado Corazón. La Hiniesta sale y entra en Santa Marina, como dice la Nómina de 2026, aunque su sede es San Julián. Pasión y Muerte va por Condes de Bustillo. El palio de El Baratillo lleva también la puerta de San Miguel.
- **El Silencio de Granada:** sale a las 00:00 del Jueves al Viernes Santo y la guía lo pone el último del Jueves. En los datos salía a las 00:00 de la mañana del jueves. `trasMedianoche: true` en la hermandad, y `build.mjs` le suma un día (minutos 1440 a 1755).
- **Al regenerar:** `conservar-trazados.mjs` va detrás de `enrutar.mjs` y recupera lo revisado si el itinerario no ha cambiado; avisa si la cadena trae otra sede.
- **Red de seguridad:** `revisar-trazados.mjs` para la publicación si hay una ida y vuelta sin apuntar, un paso por dentro sin marcar, una recta de más de 150 m sin calle o un trazado, un lugar o una hora cambiados sin revisar, la franja de la rejilla incluida, o si desaparece un recorrido (huella en `trazados-revisados.json`).

## 2026-12-23 · Noticias: una de baloncesto en la portada

- **Qué pasó:** «El Cajasol Coto Córdoba mueve ficha…» entró porque su entradilla decía «su procesión de recuperación». Se leyó a las 7:00, antes de publicar el filtro por secciones del periódico, que ya la deja fuera.
- **Refuerzo:** más palabras de deporte y de asuntos municipales en `site/filtro-noticias.mjs`, y fuera Priego de Córdoba y San Roque, que son pueblos. De las 600 publicadas salen 43.
- **Red de seguridad:** `tools/probar-filtro-noticias.mjs` prueba el filtro con titulares reales, los que se colaron y los que no deben perderse.

## 2026-12-23 · Buscadores con IA, títulos y remates de «En la calle»
- **Buscadores con IA, abiertos.** Pablo eligió «Abrir solo la búsqueda». Salen de la lista cerrada de robots.txt OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, DuckAssistBot y MistralAI-User. Los que recogen contenido para entrenar (GPTBot, ClaudeBot, Google-Extended, CCBot…) siguen cerrados, igual que la reserva de minería de datos y la cabecera noai. El aviso legal lo dice.
- **Títulos con lo que busca la gente** (pestaña y Google; el título visible no cambia): «Semana Santa de X: hermandades y horarios», «Recorridos y templos de la Semana Santa de X» y «Hermandades de Semana Santa de las ocho capitales andaluzas». Lleva «templos» porque fuera de temporada la página enseña los templos.
- **Sitemap sin `lastmod`:** no hay de dónde sacar la fecha real del cambio de cada página, y poner la de la compilación sería falso.
- **La calidad del 3D se decide antes de enseñarlo.** Se empieza por la baja y se sube si sobra. Empezando por la media, un móvil sencillo tenía que bajar en mitad de un gesto, y ese cambio obliga a recompilar los sombreados. Si baja, ya no vuelve a subir.
- **Ningún nombre tapa la punta de un recorrido:** es lo que dice hacia dónde va.

## 2026-12-23 · «En la calle» en 3D, a la par con la app
- **Por qué:** Pablo preguntó si la ciudad en 3D salía también en los demás apartados con mapa y pidió: «Deben ir a la par y bien optimizados». Van en 3D «En la calle» y «Tu ruta de penitencia» (misma página). Las sedes y el mapa de Andalucía siguen planos, igual que en la app.
- **Cómo llega:** primero sale el plano de siempre. Cuando la página está libre, `assets/calle3d.js` baja la ciudad y la funde encima con el mismo encuadre y la misma escala; después se inclina. Si tarda más de 25 s, falla, no hay WebGL2 o hay ahorro de datos, se queda el plano y el botón «3D» se esconde. El botón cambia de vista y se recuerda.
- **Qué se ve:** lo mismo que en el plano (medallón con su nombre, por dónde va y hasta dónde llega en media hora; el recorrido entero solo al elegir una). Los medallones y los nombres son los del plano, colocados donde dice la cámara: los toques, el lector de pantalla y la lista no cambian. Las líneas van en un segundo lienzo, por encima de las casas, para que no se pierdan entre ellas.
- **Medallones con palo** hasta el punto exacto de la calle. El nombre va a un lado o encima: debajo taparía ese punto.
- **Gestos:** un dedo mueve el suelo, dos acercan y giran; con ratón, el botón derecho o Mayúsculas gira. La inclinación depende de lo cerca que se esté.
- **La luz** es la de la fecha de esa jornada, con el cambio de hora.
- **Barrios sin edificios en OpenStreetMap** (Padre Pío, Bellavista, Torreblanca, Alcolea, El Higuerón, partes de Huelva): el suelo quedaba vacío. Ahí se pintan sus calles, que salen del callejero del plano.
- **Velocidad** (móvil de 390 px simulado, CPU ×4): el plano sigue saliendo antes que la ciudad; arrastrar y pellizcar no crean tareas largas. Parada, no pinta.
- **Nombres a la vista** en los planos de recorridos y en la portada, y **«Hasta aquí a las HH:MM»** en la leyenda de «En la calle»: con solo la foto no se sabía cuál era cada una, y «Próxima media hora» obligaba a echar la cuenta. La portada encuadra donde están ahora y su próxima media hora.

## 2026-12-23 · «Quedamos aquí» y formato de los avisos
- **`/quedamos/`** abre el enlace que comparte la app con un punto de encuentro: `#c=<capital>&p=<lat>,<lon>&t=AAAA-MM-DDTHH:MM&h=<slug>&n=<quién espera>`. `n` es el nombre de quien espera, como lo usa la app; el nombre de la calle lo pone la página con los datos de OpenStreetMap.
- **La ciudad en 3D, como en la app.** La primera versión era un plano con el texto debajo; Pablo: «Puede ser mejor, ¿no?». Ahora la cámara baja hasta el punto en la ciudad de verdad, con la luz que habrá a esa hora y la cofradía donde va a esa hora, y encima va la papeleta con la hora, el sitio y cómo llegar. Se mira a lo largo de la calle, con la cofradía de frente, para que las casas no la tapen.
- **Las tres horas** (la cruz de guía, la cita y el paso) son botones: la luz y la cofradía cambian a ese momento. Salen del itinerario y se dice de qué año es. Solo salen si la cita cae en el día de esa cofradía y el punto está a menos de 45 m de su recorrido; si no, no se afirma nada.
- **El motor es el de la app** (`src/calle3d`, sin librerías): `tools/ciudad3d-motor.mjs` le quita los tipos y lo deja en `assets/ciudad3d-motor.js`. No se edita aquí. Las ciudades, con `tools/ciudad3d-web.mjs`: solo se guarda el contorno de cada edificio, y Sevilla pasa de 4,5 MB a 0,43 MB. La altura de muchos edificios es estimada y se dice.
- **Velocidad:** bajar, abrir y pintar la ciudad va en otro hilo (`assets/ciudad3d.js`). Solo se pinta cuando algo cambia; parada, no gasta. Mide el móvil y baja la calidad si va justo. Sin WebGL2, sin lienzo en otro hilo, con ahorro de datos o si falla, queda el plano de siempre. Con «reducir movimiento», la ciudad sale quieta y ya en su sitio.
- **Privacidad:** los datos van detrás de `#`, que el navegador no manda al servidor: ni el punto, ni la hora, ni el nombre salen del móvil. Por eso la ciudad se baja entera y no solo la zona del punto. El servidor sí puede deducir la capital y la cofradía, porque la página pide la ciudad de una y la foto de la otra. La página es la misma para todos y no sale en buscadores.
- **El enlace lo puede escribir cualquiera:** se valida entero, el nombre se enseña como texto (40 caracteres, sin caracteres de control) y se descarta un punto fuera del plano de su capital. `t`, `h` y `n` pueden faltar o estar mal: se enseña el punto sin ellos.
- **`/app/v1/avisos.json`** pasa al formato acordado con la app (`esquema: 1`), descrito en `site/data/app-v1.json`. Sigue vacío; un aviso mal escrito para la compilación. Quién los publica está por decidir.

## 2026-12-23 · Recorridos sin liarse: por dónde va cada una y su próxima media hora
- **Por qué:** Pablo pidió primero que los recorridos «se deben diferenciar» y «que sean visibles». Se dibujaron todos enteros, cada uno con su color y en paralelo donde comparten calle, y lo rechazó: «No me gusta, investiga cómo hacerlo para ver sin liarte». No volver a poner todos los recorridos enteros a la vez.
- **Por defecto:** el medallón de cada hermandad que está en la calle, el tramo que ocupa su cortejo y una flecha con lo que recorre en los próximos 30 minutos, todo en su color. Las que no están en la calle son un punto pequeño en su sitio. Se probó una red fina y neutra con las calles por las que pasa algo ese día: se confundía con el callejero y se quitó.
- **El recorrido entero** sale solo al elegir una, con flechas de sentido y la vuelta más fina; las demás se apagan.
- **De lejos** el cortejo es una línea limpia; los cirios y la cruz de guía aparecen al acercarse.
- **En la portada,** con la ciudad entera a la vista, solo los medallones: las líneas quedaban tapadas y asomaban puntas sueltas.
- **Encuadre:** el plano se ajusta a donde están ahora y a su próxima media hora, también al soltar la hora o al reproducir, salvo que la persona haya movido el plano.
- **En qué se basa:** las apps de cofradías enseñan cabeza y cola de cada procesión, y las de transporte dejan el detalle para cuando se toca una línea.
- **Color:** el del hábito. El que se parece demasiado a otro del mismo día se mueve hasta distinguirse (0,10 o más en OKLab en las 8 capitales). La ficha dice «Color del recorrido: su hábito» si es el mismo, y solo «Su hábito» si se ha movido. El mismo color va en el aro del medallón y en el de la foto de la lista.
- **Velocidad:** el halo de las que están en la calle no late, que obligaba a repintar en cada fotograma.
- **Móvil:** al abrir una ficha, el plano sube hasta la cabecera y el recorrido se encuadra en lo que queda a la vista. La zona de toque de los medallones no baja de 44 px.
- **Sin cambios:** las extraordinarias solas en su jornada (oro, con el recorrido entero encuadrado) y el plano de sedes fuera de temporada.
- **Cíngulo de dos colores** del nazareno: trenzado, como en los juegos de la app.

## 2026-12-23 · Planos: la ciudad de noche, con el agua profunda y con nombre (web)

- **Qué se ve ahora:** mar y ríos en azul noche con una claridad fina junto a la costa; avenidas en dorado cálido con halo; templos encendidos; calles menores más suaves y más finas al alejar; nombres del mar y de los ríos en cursiva. Vale para el plano de sedes y para el de los recorridos.
- **Dónde está:** lo usan `plano.js` y `calle.js`. Los colores y halos se declaran en CSS con `--luz`, no en el código.
- **El fondo se pinta en otro hilo** (`site/assets/plano-pintor.js`, un Worker con OffscreenCanvas; `OCPlanoLuz.Fondo` en `site.js` lo encarga y coloca). Pablo: «sin olvidar la velocidad y eficiencia, sin cuelgues ni ralentizaciones». Antes, al parar de ampliar o arrastrar, la página se detenía mientras se pintaban miles de calles (0,6-0,9 s en un móvil lento simulado, también en la web ya publicada); ahora, entre 0,06 y 0,16 s (mediana de tres). Mientras llega lo nuevo se ve la ciudad entera pintada antes con menos detalle.
- **Sin Worker, OffscreenCanvas o si el hilo falla o deja de contestar 7 s,** se pinta en la página con el mismo archivo.
- **Portada:** las colgaduras y la vela compilan sus efectos sin esperar, y las colgaduras suben una textura por fotograma.
- **Nombres del agua:** `tools/itinerarios/nombres-agua.py` los escribe en `areas.nombres`. Solo salen si caben dentro del agua y no pisan otra etiqueta. Jaén no tiene.
- **Encuadre de 13 fotos pequeñas de titulares:** `site/data/encuadres-titulares.json`; solo afecta a la ficha, no al resto de usos de la foto.
- **Descartado:** un halo de mar más saturado (se veía a bandas y artificial).

## 2026-12-23 · El mar en los planos y tres arreglos en los juegos

- **Mar:** en Cádiz, Málaga, Huelva y Almería tenía el mismo color que la tierra. `areas.mar` (hecho por el hilo de la app con la línea de costa de OpenStreetMap) es una lista de piezas: el primer anillo es el borde y los demás, huecos. Se pinta con `evenodd`. `superficies.mjs` lo conserva. En esas cuatro, «En la calle» no deja alejar ni mover la vista más allá de donde llega el mar, para que no se vea cortado en recto.
- **Juegos, marchas:** no se pregunta por una marcha cuyo título lleva el nombre de su cofradía («Al Cristo del Amor»), ni en «¿a cuál está dedicada?» ni en «Adivina la marcha». Tampoco sale como respuesta falsa, porque se descartaba sola.
- **Juegos, nazareno:** va sobre fondo claro, porque los hábitos negros no se veían.
- **Juegos, racha:** «ayer» es el día anterior del calendario, no 24 horas menos: la noche del cambio de hora se perdía la racha.

## 2026-12-23 · Repaso de toda la web con auditores independientes (Pablo: «no pares hasta que los auditores escépticos expertos digan OK»)

- **Método:** tres auditorías (diseño, contenido, técnica) sobre la web publicada; se arregla por tandas y otra ronda revisa el resultado compilado. Se compila en GitHub con una rama `prueba-red/…`, que pasa la red de seguridad y no publica nada.
- **Fechas y titulares:** 11 fechas de fundación, 6 años de imágenes y los titulares de La Misión (Sevilla) y La Redención (Huelva), con la web de la hermandad o de su Consejo. Mandan sobre la ficha de Wikipedia. Año de una imagen: el de la talla; la bendición va en la historia. Fundación: la fecha más antigua que da la hermandad y, entre paréntesis, desde cuándo es de penitencia. En `tools/sources/fichas-correcciones.json`, con tres campos nuevos: `titulares_detalle`, `titulares_anadir` y `titulares_orden`.
- **Sin tocar por falta de acuerdo entre fuentes:** la fundación de La Piedad de Cádiz (1731, 1721 o hacia 1590), el año de Jesús de Nazaret de Pino Montano (1986 o 1989) y el autor de tres marchas (Victoria del Patrocinio Gaditana, Crucifixión y Salud y Lágrimas).
- **Marchas repetidas:** `tools/sources/marchas-unidas.json` y `tools/unir-marchas.py`, después de `unificar-marchas.mjs` y `norma-marchas.py`. La dirección vieja redirige.
- **Agenda:** 23 actos de 2027, cada uno con la página que lo anuncia, en `portal-cofrade/data/eventos.json`. Sin glorias (fuera los del año jubilar de la Virgen del Mar de Almería) y sin el pregón de Almería, porque su fuente da una fecha que no cuadra.
- **Noticias (`site/filtro-noticias.mjs`):** fuera, por la sección del periódico, deportes, toros, turismo y opinión. La capital de una noticia de un medio de toda Andalucía es la de la hermandad de la que habla o ninguna, nunca una supuesta. La que abre la página tiene que ser cofrade ya en el titular.
- **erCuñao:** a quien habla de suicidio o de hacerse daño se le contesta en serio, sin personaje, con el 024 y el 112, antes que cualquier otra cosa. En el móvil solo saluda en la portada.
- **Plano, primer paso:** 18 cofradías (16 de Almería, El Amor de Sevilla y El Abuelo de Jaén) salían a la hora del palio. Sin cruz de guía en la fuente, `t.cruz` lleva el primer paso y la ficha `mi: 1`; con cruz, va en `t.mist`. La app lee el mismo formato.
- **Plano, superficies:** `dp()` dejaba en dos puntos todo contorno cerrado y ninguna plaza, parque ni templo se dibujaba. Corregido en `plano.mjs`; `superficies.mjs` rehace solo esas capas a partir de una respuesta de Overpass; rehechas las ocho capitales con los contornos que bajó la app (rama `contornos-osm-23dic` de su repositorio).
- **Fuera de los textos de la web** cualquier «según…» que cite la fuente: solo en Fuentes y créditos (regla del 9-dic).

## 2026-12-23 · Horas de salida que no cuadraban entre la ficha y el plano

- **El Perdón (Córdoba):** la ficha daba 17:40, que es la salida del final del cortejo. La cruz de guía sale a las 17:15 (rejilla oficial de la Agrupación, p. 5). El lector no recogía su columna, así que la ficha tomaba la otra. Ahora está en `itinerarios-2026.json`. En el plano, Buen Pastor pasa a 17:20 y Valladares a 17:30, que se habían copiado una fila antes.
- **Sevilla, 8 cofradías:** la ficha estaba bien (Nómina oficial del Consejo, y Radio Sevilla da lo mismo). El plano llevaba la hora del programa de Canal Sur. La salida del plano pasa a la de la Nómina: la Cena 14:00, la Redención 14:45, San Benito 16:00, el Carmen 14:45, las Siete Palabras 20:50, la Quinta Angustia 19:36, San Isidoro 19:40 y los Servitas 15:15.
- **San Benito, hasta la Campana:** las filas de Canal Sur la ponían en la calle antes de salir. Muro de los Navarros (17:00) y Orfila (18:30) van con Radio Sevilla. Juan de Mesa, Laraña y Trajano se quedan sin hora, porque ninguna otra fuente la da.
- **No son errores:**
  - Cádiz: la ficha da la cruz de guía y el plano el paso, entre 15 y 40 minutos después, en las 33 salidas.
  - Monte Calvario (Málaga): sale a las 15:00 de la ermita con el Yacente y a las 16:00 de la basílica con los tronos. Las dos horas están en el PDF de la Agrupación.

## 2026-12-23 · «Enciende la vela»: un mar de velas (Pablo: «debería ser algo que funcione para todo», «y debe ser impresionante»)

- **Qué fallaba:** la escena pasaba por un palio de Granada. Para quien es de otra ciudad, esa imagen no venía a cuento.
- **La idea:** la vela que enciendes es una entre miles, y vistas desde la órbita todas esas velas son las luces de Andalucía. Sin fotos, sin nombres y sin ninguna ciudad por delante de otra.
- **Cómo:** unas 11.000 velas, cada una donde hay una luz en la vista final (`tools/generar-velas-mar.py`), con la misma cera y la misma llama que la grande. Alrededor de la que se enciende hay más de las que tocarían, para que de cerca parezca una candelería.
- **La ola de luz (Pablo: «transición se puede hacer más impresionante»):** al principio solo arde la tuya. Prende a las vecinas, y la luz avanza en un frente irregular, con una llamarada al pasar, hasta cubrirlo todo. La cámara ya no se aleja en línea recta: gira unos 60° mientras sube. Dura lo mismo.
- **El relevo:** cada vela se encoge hasta quedarse en su luz real, así que no hay un momento en que se cambie una imagen por otra.
- **Peso:** la escena baja de unos 2,6 MB a unos 260 KB en el móvil. Se retiran la foto, los 15 mapas del vuelo y las casas de Granada (siguen en el commit 70fce22).
- **Descartado:** volver a una escena por capital.

## 2026-12-22 · «Enciende la vela», igual para todas las capitales (Pablo: «vamos a dejarlo como el principio»)

- Se probó una escena por capital y, con «Todas», las ocho seguidas. **Descartado.** Vuelve la de una sola foto (Granada) y un vuelo hasta la órbita, elijas la capital que elijas.
- Por qué costaba: no hay foto libre, nítida y de noche de las ocho. Las buenas de Almería y Huelva llevan fotógrafo y piden permiso. El intento completo está en el commit a911f80.

## 2026-12-22 · «Enciende la vela»: una sola foto y un vuelo (Pablo: «puedes coger dos imágenes mejores», «que no se note que venga de otro lado»)

- **Qué fallaba:** había que pasar de una foto de Almería a otra de Sevilla y de ahí a un mapa. Por bien que se fundieran, eran tres sitios, tres luces y tres puntos de vista.
- **Una sola foto en lugar de dos:** Nuestra Señora de la Victoria por una calle de Granada, de noche (Commons, CC BY-SA 4.0; se miraron 1.243 fotos libres). Vale desde la candelería hasta la calle entera. De cerca, los cirios se siguen pintando encima, en su sitio, con el color de los de la foto.
- **De la calle a la ciudad:** la cámara sube. La foto lleva el cielo recortado y por ese hueco se ve el vuelo, que empieza siendo solo cielo del mismo color. El corte cae en el borde de los tejados, donde de verdad lo habría.
- **De la ciudad a la órbita:** ya no son vistas encadenadas, es una cámara que se aleja sobre 15 mapas de noche centrados en la misma calle (`tools/generar-vuelo.py`), con las casas y farolas de alrededor en relieve. Mismas fuentes que antes: OpenStreetMap y NASA.
- **Descartado:** encadenar fotos con el paso recortado (se notaba que venían de otro sitio), y un vídeo ya hecho (pesa más y se ve peor en pantallas de 3x).

## 2026-12-22 · «Enciende la vela»: un solo plano, sin transiciones a la vista (Pablo: «debe ser que transicione de una imagen a otra sin notarse»)

- **Descartado:** los fundidos (se veían dos fotos a la vez) y pasar por la oscuridad (se notaba el apagón).
- **De Almería a Sevilla:** el paso va recortado (`vela-paso-molde.webp`) y no deja de verse. Cuando llena la pantalla, lo de detrás pasa a ser la avenida, en penumbra y desenfocada; al alejarse se enfoca y se ilumina, y el paso acaba siendo el de la foto de Sevilla.
- **De la avenida a la ciudad:** la foto se pierde entre las calles de Sevilla vistas desde arriba, con tres vistas nuevas en las que las farolas alumbran el suelo entre los tejados.
- **El movimiento:** una sola curva de principio a fin, sin frenazos. Unos 14 s con el encendido.

## 2026-12-22 · «Enciende la vela», con más resolución (Pablo: «me sigue faltando más resolución», «en Almería, Sevilla y Andalucía»)
- **Qué fallaba (grabación de su iPhone):** en los tres saltos se veía la imagen siguiente ampliada entre 10 y 20 veces, y por eso borrosa. Además, el lienzo iba a 2x en pantallas de 3x y las fotos eran las comprimidas de las tarjetas.
- **De la vela al paso:** los otros cirios se pintan nítidos en el sitio exacto que ocupan en la foto de Almería, sobre la foto desenfocada, hasta que la foto da de sí.
- **De la ciudad a Andalucía:** vistas nuevas con la misma cámara que la final, cada vez más abiertas (ocho, desde 700 aumentos). Las luces son farolas a lo largo de las calles reales (OpenStreetMap) y brillan lo que ahí brilla la imagen de la NASA. La vista final usa las mismas luces. Crédito en Fuentes y créditos.
- **Fotos:** desde el original de Commons (Sevilla, 2835 px; la de Almería no existe a más de 1024 px), sin ruido de color y afiladas solo donde hay dibujo.
- **Coste:** la escena pasa de unos 0,5 MB a 1,2 MB en el móvil, que se piden al llegar a ella, no al abrir la portada. Dura 2,4 s más.

## 2026-12-22 (tarde) · Fotos de seis fichas que no tenían ninguna (Pablo: «¿Qué más falta?»)
- **Con licencia libre (Commons):** Los Desamparados del Santo Ángel, Paz y Misericordia (Sevilla) y La Sentencia (Jaén).
- **De la web o el blog oficial de la hermandad, sin fotógrafo citado ni firma:** La Humildad (La Espiga), Las Maravillas (Sevilla) y Vera Cruz y Oración (Huelva). La regla del 5-nov habla de cuentas oficiales; se aplica igual a su web, como ya se hizo con la Alhambra.
- **San Jerónimo (Sevilla) sigue sin foto:** las dos de Commons las subió la misma cuenta y una lleva el logotipo de Arte Sacro, así que su autoría no está clara.
- **Enlace oficial** para las cinco de estas fichas que no lo tenían: quedan 13 sin él.

## 2026-12-22 (tarde) · Webs y perfiles oficiales de 51 fichas, y enlaces caducados (Pablo: «¿Qué más falta?»)
- **Enlaces que ya no eran de la hermandad:** los dominios antiguos del Ecce Homo (Cádiz) y de las Penas (Málaga) los han comprado webs de casinos. Ahora van a su Instagram y a cofradiadelaspenas.org. El de los Estudiantes (Jaén) había dejado de funcionar: ahora, estudiantesjaen.es.
- **Direcciones nuevas:** Prendimiento, Gitanos, Rocío y Monte Calvario (Málaga) y la Sanidad (Cádiz) cambiaron de dominio; el viejo aún redirigía.
- **51 fichas ganan enlace.** Orden: web propia, Instagram, X o Facebook. Salen de la página de la hermandad en su Agrupación o Consejo, o del perfil oficial ya anotado en el crédito de sus fotos. Si es una red social, la ficha dice «Perfil oficial».
- **Quedan 18 sin enlace.** La Agonía y el Perdón de Córdoba figuran en la Agrupación con dominios que ya no existen, y el de Cristo de Gracia no responde; el Perdón va a su Instagram.
- **Repaso:** los dominios caducan y se revenden. Conviene revisar cada pocos meses a dónde llevan los enlaces externos.

## 2026-12-22 (tarde) · Datos de cortejo en 171 fichas (Pablo: «¿Qué falta del contenido?»)
- **Qué entra:** la línea «Cortejo» de 171 fichas dice cuánta gente lleva la cofradía, con su año y su fuente en «Fuentes». Sevilla (61), recuento del Consejo de 2026; Málaga (44), Agrupación, 2026; Granada (32), Federación, 2026; Cádiz (14), recuento de 2025; Jaén (20), recuento de 2023 de Pasión en Jaén. Los textos que ya había se conservan.
- **No se comparan entre capitales:** cada una cuenta a su manera. Málaga cuenta filas y no personas; Granada junta a todos los que llevan cirio; Jaén incluye la música. Por eso cada frase dice qué cuenta, y no hay clasificación conjunta.
- **San Pablo y La Resurrección (Sevilla):** daban una cifra de la hermandad (900 y 519) distinta de la del recuento (772 y 408). Queda la del recuento.
- **Descuadres de las propias fuentes:** en Málaga las filas del Martes Santo suman 1.770 y el total publicado es 1.775; en Granada los cirios suman 10.315 y el total dice 10.313. Se usan los datos de cada cofradía.
- **Sin dato:** Huelva y Almería no publican recuento general; tampoco hay para las vísperas, ni para las cofradías de Cádiz que la fuente no cita.
- **El cuñao** contesta cuántos nazarenos o costaleros lleva una cofradía si la ficha trae la cifra (`cu` en `data/cunao/<capital>.json`), y si no, sigue diciendo que no lo tiene (pruebas J26 a J26f).

## 2026-12-22 (tarde) · Música de 12 fichas y 42 biografías de imagineros (Pablo: «¿Qué falta del contenido?»)
- **Música:** 12 de las 13 fichas que no la tenían ya dicen quién las acompaña. Siete de Córdoba y El Higuerón salen de «El Relicario Cofrade 2026» de la Fundación Cajasol; los Dolores de Alcolea y El Silencio de Huelva (sin música), de sus webs. En Granada y Málaga el dato ya estaba en la guía, sin enlazar a su ficha. Sigue sin fuente el Cristo de la Escucha (Almería).
- **Biografías:** 42 imagineros que solo tenían la lista de obras, cada uno con la página leída como fuente (`IMAG_INFO` en `tools/build-data.js`). Quedan 15 sin biografía porque no se encontró fuente fiable; Antonio del Castillo se deja fuera porque sus fechas no casan con una de las dos obras atribuidas.
- **Nombres:** Darío Fernández y Darío Fernández Parra eran la misma persona; «Infantes Reina» es Antonio Infante Reina; «Rodríguez-Casso» es Rodríguez-Caso. «Círculo de Martínez Montañés» sale del listado porque no es una persona. Las direcciones viejas redirigen.
- **Prueba J25 del cuñao:** usaba la Misericordia de Córdoba como ficha sin bandas. Ahora usa la Escucha, y la Misericordia se comprueba con su banda.

## 2026-12-22 · «Enciende la vela»: de una llama a toda Andalucía (Pablo: «continúa con esto» y «hazme otro mejor»)
- **Qué cambia:** la vela de trazo y la calle dibujada con el nazareno (aprobadas el 13-nov) dejan paso a un solo alejamiento con imágenes reales: vela de cera → paso de la Soledad (Almería) → avenida de la Constitución (Sevilla) → Andalucía de noche desde la órbita. Se quedan los textos, las frases, la cuenta atrás y el botón.
- **Primera versión, descartada:** terminaba en el paso de Almería. Pablo pidió otra mejor; además, dejaba fuera a las demás capitales.
- **También descartado:** una calle con nazarenos en 3D (parecía de videojuego), y pasar por la catedral de Jaén (en el móvil su paso sale igual de grande que el de Almería y no hay alejamiento).
- **Fotos:** las de las capitales Almería y Sevilla, que ya tenían su crédito. Si alguna se retira, hay que cambiarla también en `site/vela.mjs` y ajustar los puntos de `PLANOS` en `assets/vela.js`.
- **La vista desde la órbita** (`tools/generar-orbita.py`) proyecta en perspectiva la imagen de la NASA del globo y del mapa: 73 KB en el móvil y 77 en el ordenador. La vela y la llama, 56 KB (`tools/generar-vela.cjs` y `.py`).
- **Volver con Atrás** desde «Próxima Semana Santa»: la vela sigue encendida.
- **Velocidad:** portada en local, 95, 84, 94 y 85 (antes, 83, 95, 86 y 87).

## 2026-12-22 · El mapa de la portada, Andalucía de noche desde el espacio (Pablo: «esto también me gustaría mejorarlo»; al verlo, «eso sí me gusta más»)
- **Qué cambia:** el mapa «Bordado» (provincias de colores, cordón y catedrales) deja paso a la vista nocturna real de la NASA (Black Marble 2016), en el morado de la casa. Quedan las luces de los pueblos y los nombres de las ocho capitales.
- **Descartado por Pablo antes:** relieve en los colores de las capitales («no me convence»), maqueta 3D, orfebrería y noche de velas («raros, muy saturados»), y dos versiones sobrias con bordes de oro («son feos»).
- **Tocar:** la provincia entera elige su capital y se enciende en oro al pulsarla o al pasar el ratón.
- **Globo:** al llegar anochece y se funde con este mismo mapa. Las provincias ya no se tiñen de colores.
- **Cómo está hecho:** dos imágenes, tierra y luces (`tools/generar-mapa-noche.py`): 119 KB en el móvil y 192 KB en el ordenador. Se piden con la página ya pintada; si faltan, queda la silueta en terciopelo oscuro. Van en lienzo, así que Lighthouse no las cuenta como imagen principal.
- **Velocidad:** portada en local, sin tarjeta gráfica, entre 83 y 95 en ocho medidas (85–87 antes). El 96 que se apuntó para el PR 16 fue una medida suelta.
- `site/data/mapa-detalle.json` y su generador ya no se usan en la portada.

## 2026-12-22 · Entrada del globo renovada y la tela sin frenar la carga (Pablo: «¿cómo la mejorarías para que fuese más impresionante?»)
- **Globo definitivo (Pablo: «buena definición y luces con sentido»)** (`site/assets/globo.js`): la Tierra real de noche, con la misma imagen de la NASA que el mapa de la portada. Empieza de día y anochece de este a oeste mientras baja la cámara. Cada ciudad se enciende cuando le llega la noche.
- **Fuera:** las costas dibujadas en oro, la vela, la onda, el incienso, las pavesas y las nubes. Parecían un dibujo, y sus luces se confundían con ciudades. Las ocho luces de las capitales y los hilos de oro se quedan.
- **Cómo está hecho:** tres imágenes cada vez más finas (`globo-mundo`, `globo-europa` y `globo-zona`, 310 KB en total; antes, 155), hechas con `tools/generar-globo-noche.py`. La entrada las espera 1,5 s, y 1,2 s más si aún falta la del mundo. Si esa no llega, sale el globo de siempre, en SVG. La procedencia se cita solo en Créditos.
- **Dura lo mismo,** unos 6 s, y sale una vez por visita.
- **Un solo movimiento:** de cada capital sube un hilo de oro a su palo y suelta su colgadura (`tela.js` escucha el evento `oc-globo`).
- **Velocidad:** la tela arranca con la página ya cargada. Sin tarjeta gráfica se quedan las imágenes y el globo de siempre; si la gráfica no llega, la tela se retira y el planeta baja de resolución.

## 2026-12-22 · Escenas inmersivas: colgaduras de tela, capitales a sangre y fichas a la luz de la vela (encargo de Pablo: «usa repos y plugins de generación de webs impresionantes»)
- **Repos y plugins:** Impeccable (guías y detector) y frontend-design, solo como herramientas de trabajo: no entra código suyo en la web. GSAP, Lenis, Motion y three.js se miraron y no se usan, por peso y por la regla de no llevar librerías.
- **Qué cambia:** portada (las ocho colgaduras ondean al tocarlas y, en la primera visita, caen tras el globo; en el ordenador cuelgan de lo alto), cabecera de las ocho capitales y cabecera de las fichas. El resto de la web sigue igual.
- **Fotos verticales** (Granada, Córdoba, Huelva y Almería): en pantalla ancha van enteras a la derecha y se funden con el color de su capital; estiradas saldrían borrosas.
- **Cádiz:** el nombre caía sobre la cara del Cristo. La foto se aparta (`es-rostro`).
- **Aviso de Impeccable que no se sigue:** marca los degradados morados y la luz cálida como típicos de webs hechas con IA. El morado es la marca y la luz es la vela.

## 2026-12-22 · Contenido: bandas de 2026, horas y recorridos de Jaén, seis fichas nuevas, cambios de banda y lo aprobado para 2027, titulares y autores, y el Cristo de la Escucha en el plano (encargo de Pablo del 21-dic: «continuar con la mejora del contenido y ampliación»)
- **Bandas de 2026** (`jaen-musica.json`, `cadiz-musica.json`, nuevo, y `almeria-musica.json`): de los PDF del programa «Nazareno» de Canal Sur 2026, que dan 404 desde la nube y se leyeron en el portátil. Las fichas dicen el año (`anio_lista`). Los PDF no se suben al repo: tienen derechos.
- **Cambios de banda para 2027:** unos 25, en Sevilla, Jaén, Granada, Cádiz, Almería, Córdoba y Málaga (`acompanamientos-noticias.json`, `malaga-musical.json`), cada uno con su noticia.
- **Bandas sin enlazar:** 22 de Córdoba y Almería que la guía nombra sin pueblo llevan ahora a su ficha. Santa María del Alcor (El Viso) se une en una sola, con redirección.
- **«Lo que ya se sabe» en Próxima Semana Santa** (`site/data/semana-santa-2027.json`): Sevilla, Málaga y Córdoba. Las fuentes salen solo en el apartado de fuentes. El bloque de cada capital se quita cuando salgan sus itinerarios. El Martes Santo de Córdoba no se detalla porque las fuentes no coinciden en el orden. Cádiz no está: el Consejo publicó los horarios el 21-dic y los anuló el mismo día por erratas.
- **Itinerarios de 2027:** a 22-dic no hay ninguno oficial en ninguna capital. Se sigue enseñando el de 2026.
- **Titulares y autores:** unas 20 fichas corregidas (`fichas-correcciones.json`), con el campo nuevo `titulares_autor`, que también suma la obra al imaginero. Ya no queda ninguna ficha sin titulares ni sin hora.
- **Cristo de la Escucha (Almería):** recorrido de 1.575 m y salida a las 5:00, de Turismo de Almería, dibujado sobre calles de OpenStreetMap.
- **Sigue sin fuente válida:** los recorridos de Medinaceli (Martiricos) y Dolores de Churriana (solo prensa), y el autor de 17 titulares menores.
- **Fotos:** no se añade ninguna. Las que faltan en Sevilla ya se miraron en Commons y las descartadas están en `fotos-retiradas.json`.
- **Jaén, columnas mal leídas:** la rejilla de 2026 se había leído mezclando columnas en 11 cofradías. En las fichas había cinco horas de salida mal: Caridad y Salud (15:00, ponía 16:45), Amargura (16:50, ponía 15:00), Perdón (17:30, ponía 18:15), Vera Cruz (17:30, ponía 18:45) y Expiración (19:00, ponía 19:45). Además, «Carrera Jesús» iba a otra calle Jesús. Releídas y redibujadas. El último paso de los recorridos de Jaén es ahora `tools/itinerarios/afinar-jaen.py`: si se regeneran con `enrutar`, hay que volver a pasarlo.
- **Jaén, La Sentencia:** ficha y recorrido nuevos. Salió por primera vez el Lunes Santo de 2026. La cruz de guía sale de San Eufrasio y el paso, del Colegio Jesús y María. `calle.js` dice ahora «Sale a las 16:45 de su templo» y «Salida del paso (Col. Jesús y María)», en vez de copiar «SALIDA (…)» en mayúsculas.
- **Granada:** los Favores sale de San Cecilio y la Esperanza, de San Gil y Santa Ana. Salían de otro punto.
- **Almería, la Unidad:** recorrido dibujado.
- **Sevilla, cinco agrupaciones parroquiales de vísperas:** Paz y Misericordia, San Jerónimo, Las Maravillas, La Humildad (La Espiga) y Los Desamparados (Santo Ángel), con ficha, bandas y recorrido. No son hermandades de penitencia del Consejo, así que van en `sin_hermandad` de `cuadre-hermandades.json` y el recuento del Consejo (71) no cambia. Sus itinerarios salen de prensa cofrade de 2026 (INRI, Arte Sacro, Sevilla Actualidad), porque la guía de Canal Sur repetía los de 2025. El plano de fondo lleva 35 calles más en San Jerónimo y Sevilla Este.
- **Comprobado:** compilación (12.192 páginas), las 11 comprobaciones y la prueba de humo en navegador, sin fallos. Los planos de Sevilla (Sábado de Pasión) y Jaén (Lunes Santo) se han mirado con el reloj de prueba. Las pruebas J25 y J25b de erCuñao se adaptan porque Jaén ya tiene bandas, y son de 2026.

## 2026-12-09 · Las fuentes, solo en su apartado (regla de Pablo: «en la app ni página deben aparecer de dónde vienen las fuentes, solo en su apartado específico»)
- **Fuera de las fichas:** el enlace de la fuente de cada banda del acompañamiento y el «fuente» de «Otras salidas». Estas fuentes pasan a «Fuentes de esta ficha» (porUrl, con las etiquetas «bandas» y «otras salidas»), así que no se pierde ninguna.
- **Fuera de la agenda:** la línea «Fuente: medio», en la portada y en /calendario/. En el .ics, «Fuente: medio url» pasa a «Más información: url».
- **Fuera del plano:** «Fuente: …» bajo el itinerario (se queda solo la nota de las horas estimadas) y el «(fuente)» del color del hábito, en «En la calle» y en el plano de sedes.
- **Cuñao:** dice «según el programa publicado», «según el horario oficial», «según la web oficial de la hermandad» o «según lo publicado», sin nombrar el medio. Ya no tiene los botones «Fuente de la salida», «Fuente oficial» (hábito) ni «Fuente: …» (cortejos por jornada). Las pruebas B7-4, B7-5, B7-19 y B9-4 se adaptan a la regla.
- **Se queda, porque lo exige la licencia:** la línea «Texto basado en Wikipedia (CC BY-SA 4.0)», que también exige la red de seguridad, y la atribución de OpenStreetMap en los planos. También se quedan los créditos de las fotos y el medio de cada noticia en Noticias, porque la noticia es suya.

## 2026-12-09 · Córdoba: las dos vísperas dibujadas; Málaga: Medinaceli en su carpa y Churriana en San Antonio Abad (respuestas de Pablo del 9-dic)
- **Fuente de los recorridos:** El Relicario Cofrade 2026 (Fundación Cajasol), p. 11, una rejilla de media en media hora. Van por el método nuevo (`listas/cordoba.json`, con `rejilla: true`) y salen con 6/6 y 5/5 calles en orden, sin rectas ni retrocesos.
- **Compasión, antes Sangre de El Higuerón:** 2,1 km por Avenida Principal, Gonzalo de Saavedra, Páez Valenzuela, Ferrocarril, Cantero Juan de Ochoa y Avenida Principal. «Puente» queda como marca sin situar, porque no es una calle. Hacía falta añadir las calles de El Higuerón a la caché: `callejero-extra-cordoba.mjs` tiene ahora esa caja y réplicas de Overpass. Hay dos correcciones con su fuente: la Avenida Principal de las 21:00 es la del norte, y la salida y la entrada van en el punto de la Avenida Principal frente a la iglesia. Sin ellas, GraphHopper daba rodeos de 7 a 14 km.
- **Traslado al Sepulcro:** 3,2 km por Historiador Dozy, Santa María de Trassierra, Goya, Doña Berenguela y Escritor Torquemada. «Parr. San Fernando» no se traza como calle, porque en OSM no hay una vía con ese nombre junto a las demás.
- **El nombre de El Higuerón:** desde 2024 procesiona Nuestro Padre Jesús Nazareno de la Compasión, de Manuel Luque Bonillo, bendecido el 24-feb-2024 (Canal Sur 2026 y La Voz de Córdoba, 23-mar-2024). El Relicario 2026 la llama «Compasión», con la misma fundación (2000) y la corona del Cristo de la Sangre. No encuentro ninguna web ni red oficial que dé el nombre nuevo de la corporación, porque la cuenta @cristohigueron ya no existe. **No se cambia la ficha**. Queda anotado en la lista.
- **Medinaceli (Martiricos):** sale de una carpa en calle Poeta Bernardo de la Torre, en el punto que dio Pablo. No sale de la ermita de Santo Tomás de Aquino, que casaba por el nombre de la ficha.
- **Dolores de Churriana:** Parroquia de San Antonio Abad, OSM way 267002441. Fuentes: los comunicados del Ayuntamiento (distrito Churriana, 9-ene-2026, y Movilidad, 11-abr-2025). Su recorrido de 2025 está en ese comunicado. El de 2026 no lo he encontrado, y Churriana queda fuera del callejero en caché, así que todavía no se dibuja.
- **Verdad y Sagrario:** sale del tinglado de la calle Virgen del Rocío, en el punto que dio Pablo (su Instagram oficial, @verdadysagrario, solo dice «Grupo Parroquial»). Recorrido rehecho por el método nuevo con el comunicado municipal de 2026: 12/12 calles en orden (antes 10), salida a 0 m (antes 195 m); «Plazuela Jesús de la Verdad» no está en OSM y no se traza.

## 2026-12-09 · Seis sedes que faltaban, situadas con fuente y Catastro u OSM (respuesta de Pablo a las dudas de sedes: «investigar y usar Google Maps»)
- **Regla:** Google Maps solo sirve para comprobar que el templo está donde dice la fuente. Las coordenadas salen del Catastro (centro de la parcela, con su uso) o de OpenStreetMap. Si no hay fuente oficial (ficha de la federación o agrupación, programa, web o redes de la hermandad), no se sitúa.
- **Granada · La Concha:** Monasterio de la Concepción, Catastro 7551207VG4175B (Placeta de la Concepción 2, religioso).
- **Granada · La Lanzada:** Parroquia de los Dolores del Zaidín. Catastro, local 0131KM del edificio 6632001VG4163B (Fernando de los Ríos 11, religioso, 691 m²), en el centro de la parcela. Se descartó el punto del Plus Code de Google, porque sale de Google. Su recorrido se regenera: antes salía de un punto a 1 km, en el Zaidín este, y tenía varios puntos amontonados.
- **Jaén · El Cautivo:** Santa Isabel de Portugal, Catastro 9515102VG2891N (Plaza Santa Isabel 15, religioso). Su recorrido (cruz de guía y palio) se regenera. Antes salía de un punto estimado a 700 m. Solo cambian la salida, la entrada y los tres primeros puntos.
- **Málaga · Salesianos:** Santuario de María Auxiliadora, Catastro 3161101UF7636S. Es el centro de la parcela de 10.828 m² del colegio, así que el punto es aproximado. **No** se toca su recorrido, porque los tronos salen de la casa hermandad (calle Eduardo Domínguez Ávila 28) según la Agrupación.
- **Córdoba · La Sangre de El Higuerón:** San Isidro Labrador, OSM way 1076000518. El Catastro confirma la parcela como religiosa (7226901UG3972N). La fuente es El Relicario Cofrade 2026 (Fundación Cajasol), p. 12. Allí sale como «Compasión», con Nuestro Padre Jesús Nazareno de la Compasión: misma fundación (2000) y «corona original de Cristo de la Sangre». El nombre y el titular de la ficha no se cambian aquí: es dato de ficha.
- **Córdoba · Traslado al Sepulcro:** Parroquia de Consolación (Historiador Dozy 20), Catastro 2153702UG4925S. Fuentes: la web de la pro-hermandad y El Relicario 2026, p. 13. La ficha antigua decía «Colonia de la Paz».
- **Córdoba · Dolores de Alcolea:** al regenerar, sedes.mjs ya no la casaba por el nombre, porque Alcolea queda fuera de la caché de OSM. Se fija a mano con el mismo dato que tenía (OSM way 565860372).
- **Siguen sin situar:** Dolores de Churriana y Verdad y Sagrario (Málaga). Falta una fuente oficial. **Medinaceli (Martiricos)** ya se sitúa en Santo Tomás de Aquino, porque así lo dice ahora su ficha. La fuente de la ficha es malagaguia.com, que no es oficial: queda señalado.
- **Divino Maestro (Jaén):** sin cambios. La sede es La Merced, según la ficha. En 2026 salió del colegio, y eso está ya como «salida» de ese año.

## 2026-12-09 · Plano de sedes: la hoja se arrastra con el ratón, la leyenda ya no pisa los créditos y «Sus hermandades en el plano» lleva al plano (pendientes de la revisión del 7-dic, puntos 5 y 9)
- **Arrastrar la hoja con el ratón** (`assets/sedes.js`, `arrastrable`): los movimientos y el soltar se escuchan en la ventana, no en la cabecera. Con el dedo hay captura implícita y funcionaba. Con el ratón, en cuanto el puntero salía de la cabecera (antes de los 6 px que activan la captura), los movimientos ya no le llegaban y la hoja no se movía. Comprobado a 375×667: la hoja sube de 446 a 173 px al arrastrarla 250 px.
- **Leyenda** (`assets/sedes.css`, `.oc-sd-ley`): pasa de `bottom: 40px` a `54px`, y su alto máximo baja 14 px. A 375×667, abierta, llegaba hasta el renglón de «© colaboradores de OpenStreetMap». Ahora acaba 13 px por encima.
- **«Sus hermandades en el plano»** (Próxima Semana Santa) llevaba a la portada con un ancla. Ahora va a `/en-la-calle/<capital>/`, en las 8 capitales.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-09 · Málaga: Dolores del Puerto de la Torre ya se dibuja, y Desamparados, sin sus dos rodeos (encargo del coordinador: «descarga las calles del Puerto de la Torre de OpenStreetMap y dibuja esa víspera», rama `claude/project-thread-11kk4k`, sobre `claude/project-thread-o1xk5z`)
- **Nuevo `tools/itinerarios/callejero-extra-malaga.mjs`**, como el de Sevilla y el de Huelva. Añade a `cache/osm-malaga.json`:
  - El recuadro del Puerto de la Torre (36.733,-4.522 a 36.768,-4.465), con la misma consulta de Overpass que `geocodificar.mjs`. Se solapa unos 600 m con la caja de la ciudad. Sus vías sin nombre entran solo si quedan enteras fuera de esa caja.
  - Quince vías sueltas sin nombre de la barriada de Santa María Goretti: tres rotondas, once calzadas y un paso de peatones en Alozaina.
  - Overpass del 9-dic. El script reintenta con dos espejos (kumi.systems y mail.ru) si overpass-api.de está saturado, como pasó hoy.
  - `geocodificar.mjs` tiene un testigo nuevo, `TESTIGOS.malaga` (la parroquia, way 703306764): sin él, avisa y no escribe Málaga.
- **Dolores del Puerto de la Torre:** con el itinerario del comunicado del Ayuntamiento (27-mar-2026), sale y entra en su parroquia de Lope de Rueda 66. Son 1,8 km y no hay ningún tramo en recta ni ningún rodeo.
  - Quedan estimados la «Plaza de la Iglesia» y «Escritor Enrique Castillo», que no están en OSM con ese nombre.
- **Desamparados:** se van los dos rodeos (681 m para 144 al salir, por Antonio de Bobadilla, y 543 m para 181 en Alozaina).
  - En la caché faltaba la rotonda sin nombre que une Bobadilla con Corregidor Francisco de Molina. Los dos trozos de Alozaina solo los une un paso de peatones.
  - Probado antes de quedarme con estas quince: con todas las aceras y pasos de la barriada salía un rodeo nuevo de 548 m entre Ortega y Gasset y Juan Gris, y con solo las rotondas, otro de 1.007 m en Molina.
- **Comprobado:** se regeneró Málaga entera con la caché antigua y con la nueva. Solo cambian estas dos hermandades, y en `recorridos/malaga.json` solo entran ellas. En toda Málaga hay un tramo en recta menos (de 51 a 50) y nueve puntos sin situar menos (de 29 a 20, los del Puerto de la Torre).
- **Churriana no se añade:** Dolores de Churriana no tiene itinerario con fuente aceptada, y Pablo decidió el 7-dic dejar sus horas de prensa hasta que aparezca una.

## 2026-12-07 · Jaén: El Cautivo y La Buena Muerte, con sus dos columnas separadas, copiadas celda a celda de la p. 28 del programa «Nazareno» (encargo: «revisa las rejillas de La Buena Muerte y El Cautivo de Jaén, que parecían juntar dos columnas»; rama `claude/project-thread-o1xk5z`)

- **Fuente:** JAEN 26.pdf (Canal Sur Radio), p. 28, Miércoles Santo, la misma de antes. Página renderizada a 400 ppp y copiada a `A_MANO` de `unir.mjs`, como El Huerto, Los Estudiantes, Divino Maestro, La Estrella y La Clemencia.
- **El fallo:** el lector de rejillas leía cada fila juntando dos columnas. Salían celdas como «Núñez de Sagrado Balboa Corazón» y «Eduardo Arroyo SALIDA (inicio)», y en el caso de La Buena Muerte un «ENTRADA Bernabé TEMPLO» a media lista.
- **El Cautivo** (Parroquia de Santa Isabel):
  - Ahora lleva dos columnas: cruz de guía (Salida 16:55, venia 19:20, entrada a las 00:30) y palio (Salida 17:15, entrada a la 01:00).
  - Antes era un solo «palio» mezclado.
  - Su templo sigue sin situar, igual que antes: la salida y la entrada van estimadas.
- **La Buena Muerte** (Santa Iglesia Catedral):
  - Ahora lleva dos columnas: cruz de guía (Salida 18:45, venia 20:50, entrada 22:40) y paso de las Angustias (Salida 19:45, entrada 23:40).
  - El recorrido dibujado pasa de 185 m a 2.051 m: antes se quedaba en el entorno de la Catedral.
- **Sin cambiar:** las horas de la ficha, que salen de `horas-salida-jaen-2026.json`. Tampoco se toca ninguna otra cofradía: en `itinerarios-2026.json` y en `recorridos/jaen.json` solo entran estas dos.
## 2026-12-07 · Granada: «Alhóndiga» es la Calle Alhóndiga; cinco recorridos sin los tramos en línea recta de la plaza (encargo: «revisa las rectas de Granada: Alhóndiga, Pasiegas, Romanilla»; rama `claude/project-thread-o1xk5z`)

- **Causa:** el geocodificador casaba «Alhóndiga» con la Plaza de la Alhóndiga (way 30602004). En OSM esa plaza es un área peatonal cerrada que no comparte nodos con el callejero, así que el enrutador no encontraba camino y unía los puntos en línea recta, por encima de las manzanas.
- **Cambio:** alias «Alhóndiga» → «Calle Alhóndiga» (ways 24415911 y 29098061) en `alias-calles-granada.json`, con la razón en su `_leeme`. La Calle Alhóndiga es la que llega a la plaza y la que usan los itinerarios para ir de la Catedral a San Antón.
- **Recorridos regenerados y unidos a lo publicado (solo estos cinco):**

  | Cofradía | Fuera de calles, antes → ahora |
  |---|---|
  | El Despojado (Silencio Blanco) | 177 → 106 m |
  | El Cautivo | 252 → 169 m |
  | Jesús del Rescate | 214 → 99 m |
  | Los Salesianos | 307 → 196 m |
  | El Resucitado | 160 → 106 m |

  El Resucitado, además, ahora sale y entra en el Sagrario, que es su sede en la ficha desde 8a55032f. El recorrido publicado seguía saliendo de la sede anterior, a 1 km. Le quedan cuatro espolones de ida y vuelta (antes, dos): son del propio orden del itinerario (Carrera de la Virgen → Ganivet → Mesones).
- **No se unen:**
  - La Lanzada: su templo sigue sin situar, y al regenerarla se juntan todos los puntos del final.
  - Los Estudiantes, La Resurrección, Los Ferroviarios y Las Chías: no cambian.
- **Pasiegas, sin tocar:** la Plaza de las Pasiegas no está en la caché de OSM con ningún nombre, así que va estimada. El tramo Pasiegas → Alhóndiga de El Cautivo ya no sale recto.
- **Romanilla:** casa con la Plaza de la Romanilla (ways 585720759 y 585758279, unidas al callejero), así que no hace falta cambiarla. Su recta venía del tramo siguiente, el que llegaba a la plaza de la Alhóndiga.
## 2026-12-07 · Huelva: los once templos nuevos, unidos a su calle («punto») y con sus recorridos regenerados desde el templo (encargo: «une cada templo con su calle y regenera esos recorridos sin tramos en línea recta»; rama `claude/project-thread-o1xk5z`)
- **«punto»** (`rutas/sedes-huelva-correcciones.json`), con su `fuente_punto`: es el nodo de OSM más cercano al templo de la primera calle del itinerario oficial de 2026 del Consejo. Esa calle es también la última en todos, así que no hace falta `punto_entrada`.
  - **Sagrado Corazón** (La Sagrada Cena, Las Tres Caídas y La Victoria): Presbítero Pablo Rodríguez, way 99696410, a 32 m.
  - **San Sebastián** (Los Mutilados y Los Estudiantes): Doctor Cantero Cuadrado, way 65372776, a 13 m.
  - **Los Dolores** (La Lanzada): Presbítero Manuel López Vega, way 99716086, a 53 m.
  - **La Esperanza:** Esperanza Coronada, way 140828204, a 45 m.
  - **La Misericordia:** Rábida, way 126399871, a 22 m. El Consejo empieza por el Pasaje Cristo de la Misericordia, que no está en OSM.
  - **La Fe:** Cristo de la Fe, way 486435099, a 34 m.
  - **La Redención:** Avenida de Santa Marta, way 29326181, a 23 m. La calle Cristo de la Redención no está en OSM; Santa Marta es la primera de «El Llamador».
  - **El Cautivo:** Plaza de la Misericordia, way 487031223, a 15 m.
- **Recorridos:** `geocodificar.mjs` y `enrutar.mjs huelva` con la caché local. En `recorridos/huelva.json` solo entran estas once; ninguna otra hermandad cambiaba.
  - **Antes:** la salida y la entrada eran puntos «estimados» en la primera calle con hora, a veces a cientos de metros del templo. Por ejemplo, La Victoria salía de la Alameda Sundheim y Los Mutilados de La Fuente.
  - **Ahora:** salen y entran en su templo, por su calle. Los tramos del templo van por calles, sin rectas.
  - **Espolones de 20 m o más** (ida y vuelta por el mismo sitio): ninguno nuevo. Desaparece el de la cruz de La Esperanza.
  - **Rodeos:** ninguno, ni antes ni ahora.
  - **Metros fuera de las calles, sin cambio** en 18 de los 22 tramos.
  - **Suben en tres** (Mutilados, Victoria y Estudiantes, en la cruz) **y en el palio de La Victoria.** En todos es por un punto «estimado» de «El Llamador» que no es una calle: «Parque A. Sánchez» (120 m, la cruz de Los Mutilados) y «Barrio Obrero» (71 m, La Victoria; el mismo que ya tenía La Sagrada Cena).
    - Antes esos puntos caían amontonados en la falsa salida, y ahora van entre el templo y la calle siguiente.
- **Alias «Rodrigo Triana»** → Calle Rodrigo de Triana (`alias-calles-huelva.json`). Se quitó el 30-nov por un espolón de 105 m. Probado otra vez con Los Mutilados saliendo de San Sebastián, entra:
  - La cruz pasa de 208 a 135 m fuera de las calles, sin espolón ni rodeo.
  - No cambia ninguna otra hermandad.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Málaga: seis de las ocho vísperas, con itinerario, hora y sede del comunicado del Ayuntamiento; Medinaceli (Martiricos) y Dolores de Churriana, sin fuente aceptada (encargo: «itinerario 2026, hora de salida y sede situada de cada una»; rama `claude/project-thread-o1xk5z`)
- **Decisión de Pablo (7-dic-2026):** para las ocho vísperas sin itinerario oficial se acepta como fuente la web o las redes oficiales de cada hermandad, o los comunicados del Ayuntamiento de Málaga, la que aparezca antes. La prensa sola no vale.
- **Fuente usada:** el comunicado de Movilidad del Ayuntamiento del 27-mar-2026, «Información de movilidad para el fin de semana» (https://www.malaga.eu/visorcontenido/ANUDocumentDisplayer/179173/COMUNICADO.pdf).
  - Trae seis de las ocho, cada una con su horario («de 18:00 a 23:55 horas») y su recorrido calle a calle.
  - Se encontró revisando los comunicados de malaga.eu del 18-mar al 7-abr-2026. El de 2025 (177210) no se usa.
- **Cómo se copia:**
  - El comunicado se copia tal cual en `tools/itinerarios/malaga-2026-ayuntamiento.json`.
  - En `unir.mjs` hay un bloque nuevo, con la fuente «ayto-malaga». Cada lista lleva: «Salida» con la primera hora, las calles en orden y «Entrada» con la última hora.
  - La salida y la entrada van en la sede. Verdad y Sagrario no tiene sede situada, así que las suyas van en la calle Virgen del Rocío.
  - Las horas son el horario de la procesión que da el comunicado.
  - En `tools/sources/itinerarios-2026.json` solo entran estas seis. `unir.mjs` también cambiaba dos de Cádiz (Humillación y Piedad y El Perdón): lo publicado estaba desfasado, y esos cambios no se suben.
- **Hora de la ficha** (`complementos.json`, `visperas.nuevas`), ahora con el comunicado como `hora_fuente`:
  - Mutilado, 18:00. Desamparados, 18:00. Luz y Mar, 16:30. Dolores del Puerto de la Torre, 20:30.
  - Buen Camino (Gamarra) pasa de 10:00, que era de prensa, a 09:45.
  - Verdad y Sagrario, 17:00. No tenía hora.
- **Sedes** (`rutas/sedes-malaga-correcciones.json`):
  - **Dolores del Puerto de la Torre:** Parroquia de Nuestra Señora de los Dolores, way 703306764 de OSM.
    - La web oficial (doloresdelpuerto.com/contacto) da la calle Lope de Rueda 66, que es ese edificio. El comunicado acaba «hasta su Parroquia».
    - La ficha decía «Casa Hermandad (Puerto de la Torre)» y se corrige.
  - **Buen Camino (Gamarra):** Capilla del Colegio Gamarra. Es un punto aproximado, el centro de la parcela del colegio en Catastro.
    - El comunicado dice que sale de la «capilla del colegio Gamarra», y la web oficial da la calle Doctor Lazárraga 14.
    - Ese número no existe en Catastro. La parcela 1455101UF7615N (Doctor Lazárraga 2) es de uso cultural y tiene construcciones de enseñanza, deportivas y religiosas.
  - **Mutilado:** la Plaza de San Ignacio de Loyola (way 86575986 de OSM), que es la sede que da la ficha. Ahí empieza y acaba el comunicado.
    - La Iglesia del Sagrado Corazón está en esa plaza, pero ninguna fuente aceptada la nombra.
  - **Desamparados y Luz y Mar:** se conservan sus parroquias de OSM, ahora con el comunicado como fuente.
    - El de Desamparados nombra Santa María Goretti.
    - El de Luz y Mar empieza y acaba en Cortés el Viejo, a 17 m de la Parroquia Virgen del Camino.
  - **Verdad y Sagrario:** sin sede situada. La ficha da «Carranque (calle Virgen del Rocío)» y el comunicado solo nombra esa calle.
- **Recorridos:** regenerados con `geocodificar.mjs` y `enrutar.mjs` sobre la caché local, sin Overpass.
  - Entran cinco en `recorridos/malaga.json`: Gamarra (1,8 km), Luz y Mar (2,5 km), Verdad y Sagrario (2,2 km), Desamparados (3,6 km) y Mutilado (2,4 km). Los demás se quedan como estaban.
  - Dos alias nuevos en `alias-calles-malaga.json`: «Francisco Paula Pareja» y «Virgen de la Inmaculada».
  - Quedan estimados la Plazuela Jesús de la Verdad y el Patio de los Naranjos.
  - Hay dos rodeos en Desamparados: al salir, por Antonio de Bobadilla (681 m para 144 en recta), y en Alozaina (543 m para 181).
  - **Dolores del Puerto de la Torre no entra en el plano.** Las calles de Puerto de la Torre no están en la caché de OSM, que solo trae sus portales, y todos los puntos caían encima de la parroquia. Su itinerario queda en `itinerarios-2026.json`. Para dibujarlo hay que ampliar la caché.
- **Sin fuente aceptada:**
  - **Medinaceli (Martiricos):** el comunicado de 2026 no la trae (el de 2025 sí). No tiene web oficial conocida.
  - **Dolores de Churriana:** el comunicado de 2026 tampoco la trae. Solo se encontró prensa (malagaguia, INRI, elitinerario).
  - Las dos conservan las horas de prensa que ya tenían: 17:30 y 21:00.
- **Para Pablo:**
  - ¿Se quitan las horas de prensa de Medinaceli y Churriana, o se dejan hasta tener otra fuente?
  - ¿Se amplía la caché de OSM para Puerto de la Torre y Churriana?
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Cádiz: La Sanidad y Humillación y Piedad no tienen nada pendiente; solo faltan en `itinerarios-2026.json`, y no hace falta (encargo: «comprobar si de verdad falta algo o es solo ese archivo»; rama `claude/project-thread-o1xk5z`)
- **Qué tienen:**
  - **Recorrido** en `site/data/recorridos/cadiz.json`, del cuadernillo «Cruz de Guía» de Radio Cádiz 2026:
    - La Sanidad: p. 21, paso de misterio, 23 puntos, sale a las 16:45 del Oratorio de San Felipe Neri.
    - Humillación y Piedad: p. 6, 22 puntos, sale a las 18:55 de Santiago.
  - **Ficha y plano:** los dos se ven completos en la ficha («En la calle») y en el plano del día (`data/menu/ss/cadiz-martes-santo.json` y `cadiz-sabado-de-pasion.json`).
  - **Hora en la ficha:**
    - La Sanidad: 16:30, salida de la cruz de guía, de la tabla de Canal Sur.
    - Humillación y Piedad: 18:35, salida de la cruz de guía, Radio Cádiz p. 6.
- **Qué falta:** solo su entrada en `tools/sources/itinerarios-2026.json`, el «itinerario leído» de cada capital. Los otros 31 recorridos de Cádiz sí la tienen.
- **Por qué no importa:** en Cádiz ese archivo solo sirve para tres cosas, y ninguna cambia lo que se ve:
  - Respaldar la hora de la ficha, que estas dos ya tienen de su fuente.
  - Decir de qué parte del cortejo son las horas, que en Cádiz no se dice nunca.
  - La base de datos de `tools/db`.
- No se toca nada.

## 2026-12-07 · Sevilla: Pasión y Muerte, en su parroquia del Buen Aire (Catastro); Sevilla, con las 72 sedes en el plano (encargo: «situar los templos que faltan, con fuente oficial y OSM o Catastro»; rama `claude/project-thread-o1xk5z`)
- **Sede:** la ficha del Consejo da la Parroquia de Nuestra Señora del Buen Aire. La Guía Diocesana de la Archidiócesis la pone en el arciprestazgo de Triana-Los Remedios.
- **Dirección:** calle Virgen de Fátima, 8, en Los Remedios, junto a la calle Virgen del Buen Aire. La da la web de la hermandad; ninguna fuente oficial trae la dirección.
- **Coordenadas:** la parroquia no está en OSM como templo. Se usa Catastro:
  - La parcela 4112316TG3441S (Virgen de Fátima, 8) es una manzana de viviendas.
  - Tiene un local de **uso religioso** de 566 m² en planta baja (4112316TG3441S0003FY), que confirma la dirección.
  - El punto es el centro de la parcela (37.3778144, -6.0040405): aproximado, a pocos metros del templo.
- **Se conserva la salida de 2026** desde San Juan Bosco (Nómina de vísperas). El plano de Sevilla no se regenera.
- En `site/data/sedes/sevilla.json` solo entra ella.
- **Para Pablo:** la dirección sale de la web de la hermandad, confirmada por el uso religioso de Catastro. Si no vale, se quita la entrada y vuelve a quedar sin punto.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Córdoba: La Sangre, en Capuchinos (su sede canónica actual); El Higuerón y el Traslado al Sepulcro, sin situar (encargo: «situar los templos que faltan, con fuente oficial y OSM o Catastro»; rama `claude/project-thread-o1xk5z`)
- **La Sangre:** la ficha decía «Monasterio Cisterciense de la Inmaculada Concepción».
  - Según la ficha oficial de la Agrupación (hermandadesdecordoba.es/martes-santo/hermandad-de-la-sangre/), su sede canónica es la Iglesia Conventual del Santo Ángel (Capuchinos), desde 1996. El Císter fue su sede en los primeros años.
  - Se cambia en `tools/enrich-cordoba.js` a «Iglesia conventual del Santo Ángel (Capuchinos)», escrito igual que en La Paz.
  - `sedes.mjs` ya la casa sola con OSM: way 96268496, «Iglesia Conventual del Santo Ángel». En `site/data/sedes/cordoba.json` solo entra ella.
  - Su recorrido de 2026 ya salía de Capuchinos, así que no se regenera.
- **Sin situar:** La Sangre de El Higuerón («El Higuerón») y el Traslado al Sepulcro («Colonia de la Paz»).
  - Ninguna de las dos sale en la web de la Agrupación, y no hay otra fuente oficial que diga su templo.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.
- Córdoba queda con 42 de 44 sedes situadas.

## 2026-12-07 · Málaga: tres templos más en el plano (El Rescate, El Descendimiento y Los Viñeros); Salesianos y las vísperas, sin situar (encargo: «situar los templos que faltan, con fuente oficial y OSM o Catastro»; rama `claude/project-thread-o1xk5z`)
- **Fuente de la sede:** la ficha de cada hermandad en la web de la Agrupación y la guía «Málaga Nazarena» de la Agrupación (Guía-Malaga-Nazarena-Itinerarios-Urbanos-Cofrades.pdf).
- **Coordenadas** (`rutas/sedes-malaga-correcciones.json`):
  - **El Rescate:** Capilla del Rescate, calle Agua, 1. No está en OSM; se toma la parcela de Catastro 3856101UF7635N (uso religioso), 36.7258966, -4.4144829.
  - **El Descendimiento:** Capilla del Sagrado Descendimiento (Hospital Noble), en OSM way 700125699 (36.720064, -4.411681).
  - **Los Viñeros:** Iglesia de Santa Catalina, que en OSM es way 915846904, «Iglesia de la Aurora y Divina Providencia», con alt_name «Iglesia de Santa Catalina» (36.723015, -4.423505). Sustituye a la entrada vacía que tenía.
- En `site/data/sedes/malaga.json` solo entran estas tres. Al regenerar, `sedes.mjs` también movía El Amor y Medinaceli por una fuente de prensa; esos cambios no se suben.
- Los recorridos de Málaga salen de la casa hermandad, así que no se regeneran.
- **Sin situar:**
  - **Salesianos:** la guía da la calle Eduardo Domínguez Ávila, 26, que no existe en Catastro. El 28 es la casa hermandad (uso cultural, con construcciones religiosas). No se sitúa a ojo.
  - **Las vísperas** (Sábado de Pasión y Viernes de Dolores): su sede solo sale en prensa, sin fuente oficial.
  - **Verdad y Sagrario** sigue sin hora: no hay fuente oficial de 2026 para las vísperas.
- **Corrección:** en la entrada de Granada, las páginas del programa de Canal Sur son la 5, la 10 y la 26 (no la 4).
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.
- Málaga queda con 46 de 53 sedes situadas.

## 2026-12-07 · Granada: nueve templos más en el plano; La Lanzada y La Concha, sin situar (encargo: «situar los templos que faltan»; rama `claude/project-thread-o1xk5z`)
- **Tres, sin tocar nada:** La Sentencia, Los Dolores y El Silencio. La ficha ya dice «Iglesia Parroquial de San Pedro y San Pablo», y `sedes.mjs` los casa solo con OSM (way 120444476). El programa «Pasión» de Canal Sur 2026 da ese templo a los tres (pp. 5, 10 y 26).
- **Seis, en `rutas/sedes-granada-correcciones.json`.** Cada uno con el templo que da el programa de Canal Sur (cabecera de cada cofradía) y su edificio de OSM:
  - **El Cautivo:** «Parroquia del Sagrario (Centro)» (p. 5), la Iglesia del Sagrario (way 124069121).
    - La Federación dice que sale del Sagrario-Catedral desde 1987, y el itinerario de 2026 empieza por Pasiegas.
    - La ficha dice «Capilla junto al convento de la Encarnación; sale del Sagrario». La capilla no tiene fuente con su sitio, así que el plano pone el templo del que sale.
  - **El Trabajo:** «Parroquia del Corpus Christi (Zaidín)» (p. 10), la «Iglesia Corpus Cristi» de OSM en la calle Flandes 2 (way 123581005).
    - La Federación la da en Garellano 3, una calle que linda con esa parcela.
    - En el Catastro, la parcela 6925001VG4162F tiene construcción de uso religioso.
  - **El Rescate:** «Parroquia de Santa María Magdalena (Centro)» (p. 11), way 124062537, en Puentezuelas 20. Está pegada al «Convento del Santísimo Corpus»: de ahí el «Iglesia del Corpus Christi» de la ficha.
  - **Los Estudiantes:** «Parroquia de los Santos Justo y Pastor» (p. 20), relation 14940720. El punto es el centro de su recuadro, porque la caché no trae la geometría de las relaciones.
  - **Tres Caídas y Rosario:** «Iglesia de Santo Domingo (Realejo)» (p. 21), way 155265056. La ficha decía «Santa Isabel la Real / Santo Domingo».
  - **La Resurrección:** «Parroquia de San Miguel Arcángel (Vergeles)» (p. 38), en la calle Primavera 27 (way 130532614).
    - En el Catastro, su parcela (7531042VG4173B) es de uso religioso.
    - La otra «Iglesia Parroquial de San Miguel» de OSM, a 4 km, no es.
- **Sin situar:**
  - **La Lanzada:** «Parroquia de Ntra. Sra. de los Dolores (Zaidín)» (p. 13).
    - No está en OSM.
    - En el Catastro no aparece ninguna parcela de uso religioso donde la sitúa el mapa de la web de la hermandad (Avenida de Barcelona y Escultor López Azaustre). Esa web no da la dirección.
    - Hace falta una dirección con fuente.
  - **La Concha:** queda como estaba, a la espera de Pablo.
- **Planos de Semana Santa** regenerados con la caché local, y solo entran estas nueve. Antes salían de templos casados por palabras, y varios eran de otro barrio:
  - Los Estudiantes salía de Santo Tomás de Villanueva: de 4,8 a 2,3 km.
  - La Resurrección salía de la otra San Miguel, a 4 km: de 11,8 a 5,1 km.
  - El Rescate salía de San Francisco: de 4,6 a 3,1 km.
  - El Cautivo salía del Convento del Corpus.
- **Lo publicado se conserva:** las horas de la guía de la Federación en cada punto («hora») y el texto de la fuente («itinerario y horario») se copian de lo publicado. Solo cambian los puntos y el dibujo.
- **Rectas nuevas:** El Cautivo y El Rescate tienen dos tramos en recta nuevos en el centro (Pasiegas-Alhóndiga-San Antón y Romanilla-Alhóndiga), donde faltan uniones en la caché. Quedan apuntados.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Huelva: los once templos que faltaban, situados con la dirección de la Guía Diocesana y la parcela del Catastro (encargo: «situar los templos que faltan»; rama `claude/project-thread-o1xk5z`)
- **Por qué no salían:** ninguno de los once está en OpenStreetMap, ni en la caché (`osm-huelva.json`) ni en Nominatim.
- **Método:** el mismo que La Salud y El Prado (6-dic).
  - **Templo:** el de la ficha del Consejo.
  - **Dirección:** la Guía Diocesana de la Diócesis de Huelva (`Guia-Diocesana-23_10_26.pdf`, diocesisdehuelva.es), en el apartado de parroquias (pp. 109-119) o en el de hermandades.
  - **Coordenadas:** la parcela de esa dirección en el Catastro (servicios OVCCallejero y OVCCoordenadas), comprobando que su uso es «Religioso». El punto es el centro de la parcela.
- **Lo situado:**
  - Sagrado Corazón de Jesús (La Sagrada Cena, Las Tres Caídas, La Victoria): Presbítero Pablo Rodríguez 5, parcela 3256703PB8235N.
  - San Sebastián (Los Mutilados, Los Estudiantes): Avda. Federico Mayo 11, parcela 2459028PB8225N (la del 11 A es una vivienda).
  - Nuestra Señora de los Dolores (La Lanzada): Presbítero Manuel López Vega 16, parcela 1970009PB8217S.
  - Capilla de la Esperanza (La Esperanza): Ntra. Sra. de la Esperanza Coronada 16, parcela 1952232PB8215S, que el Catastro llama «CAPILLA DE LA ESPERANZA».
  - Capilla del Santo Cristo de la Misericordia (La Misericordia): Rábida 38, parcela 1753422PB8215S.
  - Santa María Madre de la Iglesia (La Fe): Avda. José Fariñas 14, parcela 3359407PB8235N. Es un bloque de viviendas con la iglesia en la planta baja (local religioso de 1.507 m²).
  - Cristo Sacerdote (La Redención): la Guía da «Cristo de la Redención, s.n.», calle sin números en el Catastro. La parcela 2767001PB8226N lleva el nombre «PARROQUIA CRISTO SACERDOT» y es de uso religioso. Se encontró con el servicio de coordenadas, a 76 m de donde ya se estimaba su salida.
  - Capilla del Cautivo (El Cautivo): la Guía da «Plaza de la Misericordia, s.n.», y en el Catastro la plaza no tiene números ni parcela religiosa alrededor (buscado cada 20 m). Va **aproximada**, en el centro de la plaza en OSM (way 487031223), como El Calvario en su calle.
- **Planos de Semana Santa sin regenerar.** Con las sedes nuevas, el dibujo sale y entra desde el centro de cada parcela, y salen más tramos en recta (La Lanzada, de 3 a 6; La Victoria, de 5 a 8).
  - Para no empeorarlos, `recorridos/huelva.json` no se toca.
  - Falta fijar el nodo de calle de salida y entrada («punto») de cada templo, como en La Salud y El Prado, y entonces regenerar.
  - El plano de fuera de temporada ya los enseña: 28 de 28 templos.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Jaén: dos templos más en el plano (La Buena Muerte y El Abuelo) y la hora de Divino Maestro y La Clemencia; Santa Isabel (El Cautivo), sin situar (encargo: «situar los templos que faltan»; rama `claude/project-thread-o1xk5z`)
- **Templos** (`rutas/sedes-jaen-correcciones.json`). `sedes.mjs` no los casaba por el nombre, pero están en la caché de OSM:
  - **La Buena Muerte:** «Santa Iglesia Catedral de Jaén» (ficha de cofradiasjaen.org) es la «Catedral de la Asunción» de OSM, way 298693393, la única catedral de Jaén.
  - **El Abuelo:** «Iglesia de San José de los Descalzos y Santuario de Nuestro Padre Jesús» es el «Camarín de Jesús» de OSM, way 235662334, que lleva también el nombre «Iglesia de San José».
- **El Cautivo (Parroquia de Santa Isabel de Portugal), sin situar:**
  - No está en OSM, ni en la caché ni en Nominatim.
  - Ni la ficha (cofradiasjaen.org) ni el programa «Nazareno» de Canal Sur (p. 25) dan su dirección.
  - En el Catastro no aparece ninguna parcela de uso religioso en las calles por las que sale (Sagrado Corazón de Jesús y La Alberca), buscadas con el servicio de coordenadas.
  - Hace falta una fuente oficial con la dirección (la Diócesis de Jaén, por ejemplo).
- **Planos regenerados** con la caché local, y solo entran estas dos:
  - **El Abuelo:** sus tres tramos salían y entraban a 787 m de San José, por un templo casado por palabras. Ahora salen y entran en su sede.
  - **El Cautivo:** salía y entraba en la Parroquia de San Miguel («sede» en el plano), que no es la suya. Ahora la salida y la entrada son estimadas, en su barrio.
  - **La Buena Muerte:** ya salía de la Catedral; su plano no se toca.
- **Horas de la ficha** (`tools/sources/horas-salida-jaen-2026.json`). La rejilla del programa «Nazareno» solo da la fila de media hora de su cruz de guía. La hora está en la ficha de cada cofradía del mismo programa:
  - Divino Maestro: «Salida: 16:30 h.» (p. 19).
  - La Clemencia: «Salida: 17:30 h.» (p. 20).
  - `build-data.js` ahora lee todos los `sources/horas-salida-<capital>-2026.json` (antes, solo el de Cádiz). Su texto de fuente sale del campo «detalle».
- **Visto de paso, sin tocar:** en la rejilla de La Buena Muerte y en la de El Cautivo, dos columnas se leen mezcladas en un solo tramo. Se ve en filas como «Eduardo Arroyo SALIDA (inicio)» y «ENTRADA Bernabé TEMPLO», o en un segundo «SALIDA» a media lista. Hay que separarlas como se hizo con Almería.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Málaga: las ocho fichas de vísperas siguen sin itinerario (no hay fuente oficial de 2026) (encargo: «toda hermandad con ficha, con su itinerario 2026 completo»; rama `claude/project-thread-o1xk5z`)
- **Cuáles son:**
  - Sábado de Pasión: Mutilado (Clemencia), Desamparados, Verdad y Sagrario, Luz y Mar y Buen Camino (Gamarra).
  - Viernes de Dolores: Medinaceli (Martiricos), Dolores del Puerto de la Torre y Dolores de Churriana.
- **Dónde se buscó**, en las tres fuentes oficiales que hay en local (`Itinerarios Semana Santa/2026/Málaga`), buscando sus nombres página a página. Ninguna trae a estas ocho:
  - **Horarios_ACC_SS_2026.pdf:** «Gamarra» solo sale como el Carril de Gamarra de Nueva Esperanza.
  - **Itinerario SS Málaga 2026 2.pdf** (Agrupación): «Churriana» solo sale en el nombre de una banda.
  - **MALAGA 26.pdf** (programa de Canal Sur): lo mismo.
  - La Agrupación y Canal Sur empiezan en el Domingo de Ramos.
- **En la web:**
  - Solo hay prensa y agendas (planomato, donporque) con horas sueltas: Luz y Mar a las 16:30, Gamarra a las 09:45.
  - También están los comunicados de cortes de tráfico del Ayuntamiento.
  - Ninguna es Consejo, Agrupación ni Canal Sur, y no se usan.
- **Para Pablo:** si se acepta otra fuente para las vísperas (la web de cada hermandad o los comunicados del Ayuntamiento), se pueden copiar.

## 2026-12-07 · Huelva: La Bendición con su itinerario del Consejo · Córdoba: El Higuerón y el Traslado al Sepulcro, sin itinerario oficial de 2026 (encargo: «toda hermandad con ficha, con su itinerario 2026 completo»; rama `claude/project-thread-o1xk5z`)
- **Huelva, La Bendición** (Sábado de Pasión):
  - **Fuente:** el «Horario e Itinerario Oficial 2026» del Consejo (Horario-e-itinerario-2026.pdf, p. 6; ya estaba en `huelva-2026-consejo.json`). «El Llamador» no la trae.
  - **Cómo se copia:** en `unir.mjs`, la lista de calles del Consejo va en orden y sin filas, como las listas de Málaga. La salida y la entrada van en «Templo»:
    - cruz de guía: 18:00 y 01:00;
    - paso (el último): 18:10 y 01:30.
  - **Fuente que se muestra:** una nueva, «consejo-huelva-solo», que solo nombra el horario del Consejo.
  - **Plano:** regenerado con la caché local; en `recorridos/huelva.json` solo entra ella. Todas sus calles quedan situadas (5,5 km).
    - 18 tramos quedan en recta: son calles cortas del barrio de San Rafael que se tocan, y la regla de espolones de Huelva los deja así.
    - Hay dos rodeos: de 300 m a la salida y de 419 m a la entrada, por Del Licenciado.
  - **Ficha:** ya tenía las 18:00, y no cambia.
- **Córdoba, La Sangre de El Higuerón y Traslado al Sepulcro (pro-hermandad)**, las dos del Sábado de Pasión: no hay itinerario oficial de 2026.
  - El itinerario de la Agrupación (Itinerario Córdoba 2026.pdf) trae del Sábado de Pasión solo Lágrimas y La O.
  - El programa «Paso a paso» de Canal Sur de Córdoba 2026 (canalsur.es, 1774544954810CORDOBA_26.pdf) da «Página no encontrada» desde aquí, y no hay copia local.
  - Fuera de las fuentes oficiales solo hay la web de la pro-hermandad (trasladoalsepulcro.org) y Turismo de Córdoba, que no se usan.
  - Siguen sin itinerario.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Almería: las 21 cofradías con rejilla, copiadas columna a columna (5 fichas nuevas y 16 corregidas); La Unidad y el Cristo de la Escucha, sin itinerario oficial de 2026 (encargo: «toda hermandad con ficha, con su itinerario 2026 completo»; rama `claude/project-thread-o1xk5z`)
- **Fuente:** programa «Pasión» de Canal Sur Radio, Semana Santa de Almería 2026 (ALMERIA 26.pdf, horarios de la Agrupación), la misma de antes.
  - Rejillas: pp. 11, 15, 22, 28, 36 y 41.
  - Tabla de El Resucitado: p. 42.
  - Se leen con PyMuPDF por las líneas de cada tabla y se revisan contra la página renderizada. La p. 28 se copia a mano porque sus líneas no se leen.
- **Lo publicado estaba mal leído:** el lector de columnas de 2026 tenía tres fallos.
  - **Mezclaba columnas vecinas en una celda:** «Virgen del Mar Carrera oficial», «El Salvador La Marina».
  - **Partía calles en dos puntos:** «Gregorio» / «Marañón», «Canga» / «Argüelles».
  - **Emparejaba columnas con la cofradía equivocada:**
    - Las Angustias llevaba las columnas de El Encuentro («NAZARENO» y «AMARGURA»).
    - El Santo Sepulcro llevaba media columna de la Vuelta del Sepulcro (La Soledad).
    - El Prendimiento llevaba la de su paso del medio («CAUTIVO»).
    - La Coronación llevaba la de su segundo paso.

  De ahí venían las «calles sin situar» de El Prendimiento, Los Estudiantes, La Coronación, El Amor y El Santo Sepulcro.
- **Cómo se copian:**
  - Las columnas van en `unir.mjs`, en el bloque `ALM_REJILLA`.
  - Cada columna es un paso. La cofradía lleva su primer paso como «paso» y el último como «palio». El Prendimiento lleva «PRENDIMIENTO» y «MERCED»; «CAUTIVO» va entre los dos y no se incluye.
  - Gran Poder, El Calvario, El Perdón, La Caridad y El Resucitado tienen una sola columna.
  - La fila es la hora de la rejilla. La hora exacta se toma de la que va entre paréntesis: «Sale (18:45)», «Paseo (21:15 h)».
  - Llevan «rejilla» (página y columnas), no «a_mano». Así, la hora de la ficha sigue saliendo de la fila de «Sale», como antes.
- **Columnas de las fichas nuevas:**
  - El Perdón: «PERDÓN», p. 22.
  - El Encuentro: «NAZARENO» y «AMARGURA», p. 36.
  - El Silencio: «DESCENDIMIENTO» y «CONSUELO», p. 36.
  - La Soledad: «VUELTA DEL SEPULCRO» y «SOLEDAD», p. 41. El texto de la p. 40 confirma que el primer paso es el misterio de la Vuelta del Sepulcro.
  - El Resucitado: p. 42.
- **Sin itinerario oficial de 2026:**
  - **La Unidad** (Sábado de Pasión). El programa solo trae su ficha (p. 4), sin horario. Busqué en la web de la Agrupación y en la prensa. Solo aparecen el horario de salida de Movelia (19:30) y el itinerario de 2025 de Turismo de Almería, y ninguno de los dos es fuente oficial de 2026.
  - **Cristo de la Escucha** (Madrugada). El programa trae su ficha (p. 37) sin horario, y no hay otra fuente oficial de 2026.
- **Horas de la ficha** (`build-data.js`, de la fila de «Sale» del primer paso):
  - Nuevas: El Perdón, 22:00; El Encuentro, 18:45; El Silencio, 21:00; La Soledad, 20:00; El Resucitado, 10:00. También entran La Estrella (15:00), El Amor (18:00) y El Prendimiento (18:30), que no tenían hora.
  - Corregidas:
    - Rosario del Mar, de 20:30 a 20:00: sale el paso de Las Penas.
    - Las Angustias, de 18:45 a 19:00: las 18:45 eran de El Encuentro.
    - Santo Sepulcro, de 20:00 a 19:00.
- **Sedes** (`rutas/sedes-almeria-correcciones.json`):
  - **El Encuentro:** «Iglesia de San Antonio de Padua», way 509504733. De las dos de OSM, es la que está a unos 130 m de la Plaza de España, por donde la columna «NAZARENO» sale.
  - **El Perdón:** la Parroquia de San Ildefonso, el mismo edificio que La Macarena (way 1185319467).
- **Lugares** (`geocodificar.mjs`, LUGARES_HERMANDAD; elementos de OSM y Nominatim del 7-dic):
  - «Espíritu Santo» (La Borriquita): su parroquia.
  - «La Salle» (La Coronación): el colegio La Salle Virgen del Mar, en la Rambla.
  - «UNED» (El Prendimiento y La Soledad): la UNED de la Plaza de la Administración Vieja.
- **Alias:** «Rambla» es la Avenida Federico García Lorca (`alias-calles-almeria.json`).
- **El plano:** se regenera Almería con `sedes.mjs`, `geocodificar.mjs` y `enrutar.mjs` sobre la caché de OSM local (`osm-almeria.json` del 15-oct), sin Overpass. Entran las 21.
  - **Calles sin situar:** queda una, «Las Puras», primer punto del palio de Los Estudiantes (20:30). No está en OSM ni en Nominatim.
  - **Puntos estimados:** quedan 1 a 4 por cofradía. Son calles que la caché no trae (Las Claras, Lucano, La Reina, Santiago…) y la Plaza Circular (Plaza de Emilio Pérez), que está en obras en OSM.
  - **Rodeos:** 12, la mayoría al llegar a la carrera oficial, como en lo publicado (11).
- **Dudas para Pablo:**
  - La Soledad: su columna «SOLEDAD» no trae «Sale», empieza en «Quisco Amalia» y acaba en «UNED, Se recoge», por otras calles que la Vuelta del Sepulcro. Se copia tal cual.
  - El paso del medio de El Prendimiento («CAUTIVO») no se dibuja.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Granada: ocho fichas con su itinerario y su recorrido (guía de la Federación) y cinco recorridos publicados, sin calles sin situar (encargo: «toda hermandad con ficha, con su itinerario 2026 completo»; rama `claude/project-thread-o1xk5z`)
- **Fuente:** la Guía oficial de horarios e itinerarios 2026 de la Real Federación de Hermandades y Cofradías de Granada (GUIA-HORARIOS-2026_FEDERACION.pdf, hermandadesdegranada.com), la misma que para las demás de Granada. De cada página se copian dos cosas:
  - la lista de calles del itinerario, en orden;
  - las horas de su tabla («Salida», «Carrera de la Virgen», «Ángel Ganivet», «Plaza de las Pasiegas», «Salida Puerta Perdón», «Encierro»…), cada una en el punto de esa calle.
- **Páginas:** Cristo de San Agustín (p. 22), El Nazareno (p. 36), Soledad de Ntra. Sra. (Humildad) (p. 48), Los Escolapios (p. 49), Los Ferroviarios (p. 50), Santo Entierro (p. 52), Las Chías (p. 53) y Santa María de la Alhambra (p. 56).
- **Cómo se copian:**
  - En `unir.mjs`, el bloque `GUIA_SOLO` pasa a `GUIA_LISTA`: puntos sin fila, como los itinerarios de Málaga que son una lista, con la hora en los puntos de control.
  - «Salida Puerta Perdón» va en «Cárcel Baja», la calle por la que sigue al salir de la Catedral.
  - Dos horas no entran por ir hacia atrás: Santo Entierro, «Gran Vía 23.30» (impresa tras «… 23.35»); Las Chías, «Plaza de la Universidad 00.10» (igual que la anterior).
- **Sedes** (`rutas/sedes-granada-correcciones.json`; cada una con la página de la guía y el elemento de OSM):
  - Cristo de San Agustín: Iglesia Conventual del Santo Ángel Custodio (way 1084639071).
  - Los Escolapios: Iglesia Escolapios (way 166029566).
  - Los Ferroviarios: Ermita de San Juan de Letrán (way 1467977447).
  - Santo Entierro: Iglesia de San Gil y Santa Ana (way 182781569).
  - Los Salesianos: «Iglesia de María Auxiliadora - PP. Salesianos» (p. 41). La iglesia no tiene edificio propio en OSM, así que va el recinto del Colegio Salesiano San Juan Bosco (way 154314914, Calle Almuñécar 9). GCatholic sitúa la iglesia, atendida por los salesianos, dentro de ese recinto. Sale y entra por Calle Félix Rodríguez de la Fuente, la primera y la última calle de su lista.
  - El Despojado: «Casa de Hermandad - Parr. San Emilio» (p. 12), la Parroquia de San Emilio (node 8098673802). Sale y entra por Calle Músico José Ayala Canto, la primera calle de su lista, a 154 m de la parroquia.
  - El Vía Crucis: «Casa de Hermandad - Ig. S. Juan de los Reyes» (p. 27), la Iglesia de San Juan de los Reyes (way 197139174). Antes, la ficha decía solo «Albaicín».
  - Los Gitanos: «I. Sagrado Corazón - Abadía del Sacromonte» (p. 32).
    - Su templo es la Abadía (way 24375721), donde entra («crtra. acceso a la Abadía, a su Templo»).
    - Sale de la Iglesia del Sagrado Corazón (relation 21187318, Gran Vía 30). Va como «salida» de 2026, con su «punto_entrada» en la carretera de la Abadía.
  - La Concha: «Monasterio de la Concepción» (p. 40). No tiene edificio en OSM, así que el templo se queda sin situar. En `geocodificar.mjs` (LUGARES_HERMANDAD), su salida y su entrada van en la Placeta de la Concepción, donde la guía empieza su lista.
- **Alias nuevos** (`alias-calles-granada.json`, comprobados en la caché):
  - «Ganivet»: Calle Ángel Ganivet.
  - «pje. Diego de Siloé»: Pasaje Diego de Siloé.
  - «Pº de Coches»: Paseo de los Coches.
  - «Verónica Virgen»: Calle Verónica de la Virgen.
  - «Paseo P. Manjón»: Paseo del Padre Manjón.
  - «Ancha Virgen»: Calle Ancha de la Virgen.
  - «Santo Sepulcro» (Los Gitanos): Calle Santo Sepulcro del Sacromonte.
- **Uniones** (`uniones-osm-granada.json`, nuevo): la caché solo trae vías con nombre, y en la Avenida de la Constitución faltaban los tramos que la unen a las calles de al lado. Sin ellos, Los Ferroviarios daba vueltas de más de 1 km. Se añaden tres:
  - el final de su calzada sur con Calle San Juan de Dios, en el Triunfo (6 m);
  - las dos calzadas en esa misma esquina (25 m);
  - Calle San Juan de Letrán con la calzada norte, frente a la Ermita (un corte, a 6 m).

  Con ellas, el recorrido pasa de 8.725 a 6.076 m.
- **Probado y descartado:** activar en Granada `RODEO_EN_SU_CALLE` y `EN_LA_ARISTA` de `enrutar.mjs` (hoy solo en Huelva). Quitaba unos 70 m por hermandad, pero dejaba más tramos en recta. Se queda como estaba.
- **El plano:** se regenera Granada con `sedes.mjs`, `geocodificar.mjs` y `enrutar.mjs`, sobre la caché de OSM local (`osm-granada.json`, del 15-oct) y sin Overpass. En `recorridos/granada.json`, `sedes/granada.json` e `itinerarios-2026.json` solo entran estas trece hermandades, copiadas sobre lo publicado.
  - **Calles sin situar:** ninguna en las trece. Antes había en cinco: Salesianos, 10 de 20; El Despojado, 7 de 12; Los Gitanos, 4 de 19; El Vía Crucis, 2 de 15; La Concha, 2 de 14.
  - **Puntos que quedan estimados:**
    - Salesianos: 2 («Puente Romano» y «Palacio Congresos»).
    - Vía Crucis: 1 («ESTACIONES»).
    - La Concha: 1 («Pta. del Perdón»).
    - Alhambra: 7 (las puertas del recinto de la Alhambra, sin calle en OSM).
  - **Rodeos que quedan:** tres, de unos 300 m. Salen de los vértices que elige `geocodificar.mjs`:
    - El Nazareno: de Reyes Católicos a la plaza del Carmen.
    - Santo Entierro: en Colcha.
    - Alhambra: en el Paseo de los Coches.
- **Horas en la ficha** (`build-data.js`): Cristo de San Agustín y El Nazareno, 20:30; Santo Entierro, 20:00; Las Chías, 18:15; Alhambra, 17:00.
- **Dudas para Pablo:**
  - ¿La parroquia de San Juan de Letrán de Los Ferroviarios es la Ermita de OSM?
  - La Concha: ¿se sitúa el monasterio a mano? Waymarking da la dirección Portería de la Concepción 2.
  - Salesianos: ¿vale el recinto del colegio como edificio de la iglesia?
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-07 · Jaén: El Huerto (Vera-Cruz), Los Estudiantes y Divino Maestro con su itinerario y su recorrido; La Estrella y La Clemencia, sin calles sin situar (encargo: «toda hermandad con ficha, con su itinerario 2026 completo»; rama `claude/project-thread-o1xk5z`)
- **Fuente:** programa «Nazareno» de Canal Sur Radio, Semana Santa de Jaén 2026 (JAEN 26.pdf), la misma de las demás de Jaén. Cada columna, copiada celda a celda de la página renderizada (`A_MANO` de `unir.mjs`): El Huerto, p. 12 (columnas «ORACIÓN», Basílica Menor de San Ildefonso; la p. 11 da «Salida 18:45, Venia 20:30, Entrada 23:45», las de su cruz de guía); Los Estudiantes, p. 18; Divino Maestro, p. 24. El lector de rejillas no las emparejaba: la cabecera «ORACIÓN» no se parece a «El Huerto (Vera-Cruz)», «ESTUDIANTES» no salía y «DIVINO MAESTRO» iba mezclada con «CLEMENCIA».
- **La Estrella y La Clemencia** (las «calles sin situar» de lo publicado): también a mano, de las pp. 12 y 24. El lector pegaba al palio de La Estrella el «Plaza Sta. María» de la columna vecina y partía «ENTRADA CASA / HDAD. (23:15)»; a La Clemencia le mezclaba sus dos columnas («Millán de Priego Molino Condesa», «Pza. San Bernabé Francisco Soriano») y la partía en «palio» y «paso». Ahora las dos tienen cruz de guía y palio, y ningún punto sin situar (La Estrella tenía 3; La Clemencia, 1).
- **Cómo se copian:** las celdas con dos calles («Bernardas / Puerta del Ángel», «S. Ildefonso / Cuatro Torres», «Manuel Jontoya. Ejido Alcantarilla») van como dos puntos seguidos con la misma fila, en el orden impreso; la hora entre paréntesis, como hora exacta.
- **Alias nuevos** (`alias-calles-jaen.json`, comprobados en la caché de OSM): «Molin Alcantarilla» (así impreso) → Calle Molino de Alcantarilla; «Pilar Imprenta» → Calle Pilar de la Imprenta; «Fco. Coello (Llana)» → Calle Francisco Coello.
- **Divino Maestro sale del colegio:** el programa pone «SALIDA (COLEGIO)» y «Entrada Colegio», y la ficha (cofradiasjaen.org) da como sede la Parroquia de la Merced. Va como «salida» de 2026 en `rutas/sedes-jaen-correcciones.json`: el Colegio Concertado Divino Maestro (OSM way 240792774, Calle los Peñas 12), con su punto en el vértice de Senda de los Huertos más cercano al colegio (la calle que lo tiene por el norte; la puerta exacta no la da ninguna fuente). La sede de la ficha no se toca. **Duda para Pablo:** si la sede de esta hermandad es de verdad la Merced o el colegio.
- **Horas en la ficha** (`build-data.js`): El Huerto, 18:45, y Los Estudiantes, 17:20, las de la salida de su cruz de guía. Divino Maestro se queda sin hora: su cruz sale en la fila de las 16:30 sin hora exacta.
- **El plano:** `rutas/sedes.mjs jaen`, `geocodificar.mjs jaen` y `enrutar.mjs jaen` con la caché de OSM local (`osm-jaen.json` del 1-dic, sin Overpass). En `site/data/recorridos/jaen.json` solo entran estas cinco, copiadas sobre lo publicado (al regenerar Jaén entera cambian otras, ya apuntado el 1-dic). En `itinerarios-2026.json`, igual: solo estas cinco.
  - El Huerto: cruz 2.466 m (1 punto estimado, 1 tramo en recta de 41 m), palio 2.641 m.
  - Los Estudiantes: cruz 2.944 m (2 estimados), palio 2.775 m (1 tramo en recta de 115 m, Campanas → Maestra).
  - Divino Maestro: cruz 3.765 m (4 estimados), palio 2.342 m (4 estimados, 2 rectas de 179 m: «Pza. San Ildefonso» y «Virgen Capilla» no están por su nombre en OSM, como en La Estrella).
  - La Estrella: cruz de 4.186 a 3.340 m y de 5 a 2 estimados; palio, de 3 sin situar a 0.
  - La Clemencia: de 5.975 m, 7 estimados y 4 rectas (un solo tramo mezclado) a cruz 4.132 m (1 estimado) y palio 3.922 m (1 estimado, 1 recta de 115 m).
  - El rodeo de 440 m entre Roldán y Marín y la plaza de la Constitución (la venia) es el mismo de las demás de Jaén.
- **Comprobado:** compilación (12.143 páginas) y `tools/red-seguridad.sh`, todo en orden.

## 2026-12-06 · Sevilla: la cruz de Pasión y Muerte da la vuelta por Prosperidad, Trabajo y Febo, y San Pablo sale por la peatonal de Virgen del Rosario (Pablo: «Todo investigar y hacer»)
Dos de los pendientes del plano de Sevilla del 30-nov (entrada del 30-nov «Sevilla: lo que quedaba del plano (paso 2)»: «Probado y descartado» en Pasión y Muerte y «3. San Pablo: no entra»). Rama `claude/project-thread-kum0h8`, sobre 6c113f7 de main.
- **Fuentes:**
  - **Pasión y Muerte:** la Nómina de vísperas de 2026 del Consejo. La cofradía entera va «Evangelista, Prosperidad, Trabajo, Febo…»; no hay un itinerario aparte para la cruz de guía. Así que la cruz da la misma vuelta que el paso.
  - **San Pablo:** su web (jesuscautivoyrescatado.com/cofradia/estacion-de-penitencia/): «Parroquia de San Ignacio de Loyola, Virgen del Rosario, Avda. de Pedro Romero…» y, a la vuelta, «…Avda. de Pedro Romero, Virgen del Rosario». La rejilla del Consejo de 2026 pone la salida de la cruz en Pedro Romero («Salida-P.Romero»). Google Maps da la parroquia en Av. de Pedro Romero 12. La calle no tiene nombre en Google ni en OSM: es la peatonal del lado norte de la parroquia (vía 1155299130), la única que la une con Pedro Romero. No se le pone nombre.
- **Qué cambia en el código** (commit 8161a8f):
  - `geocodificar.mjs`, LUGARES_HERMANDAD: «Febo» (cruz, 21:00) en el cruce con Evangelista, llegando por el cruce de Prosperidad con Trabajo y el de Trabajo con Febo.
  - `uniones-osm-sevilla.json`: entra la peatonal (vía 1155299130, API de OSM del 6-dic, versión 1 del 18-03-2023), como unión, nunca como calle.
  - `rutas/sedes-sevilla-correcciones.json`: San Pablo tiene «punto» en el vértice de esa peatonal junto a la parroquia (a 9 m de su borde), con su fuente.
- **Regenerado** con la caché de OSM del 27-nov (`osm-sevilla.json`, 6.459.292 bytes, y `sitios-sevilla.json`; no van a git), sin descargar nada: `rutas/sedes.mjs`, `geocodificar.mjs` y `enrutar.mjs` para Sevilla.
  - **Comprobación previa:** la misma cadena sobre 6c113f7, sin los cambios, solo cambia las extraordinarias (entraba el Amparo, una gloria, que no se sube) y la fecha de `sedes/sevilla.json`. Ninguna hermandad.
  - **Con los cambios**, frente a 6c113f7, solo cambian la cruz de guía de Pasión y Muerte y los dos tramos de San Pablo (cruz de guía y palio). Las extraordinarias se dejan como en main (vacías). En `sedes/sevilla.json` cambian la fecha y el «punto» de San Pablo.
- **Efecto** (medido con un script de la sesión que no va al repositorio. «Fuera de las calles»: los metros del dibujo a más de 6 m de cualquier vía de la caché, de las uniones o de los ENLACES; entre paréntesis, con la caché sola, sin las uniones. «Espolón»: el dibujo vuelve sobre sí mismo):
  - **Pasión y Muerte, cruz de guía:** de 2.203 a 2.559 m. Entre «Prosperidad» y «Febo» va por Prosperidad (155 m), Trabajo (232 m) y Febo (190 m): 588 m, donde antes iba por Evangelista (232 m). Fuera de las calles, 0 m antes y después. Sin espolones. Es un rodeo por el criterio del plano (588 m entre dos puntos a 232 m en recta), pero es el recorrido oficial. El paso no cambia (2.519 m).
  - **San Pablo, cruz de guía:** de 10.446 a 10.466 m; fuera de las calles, de 1.036 a 919 m (de 1.036 a 969 con la caché sola).
  - **San Pablo, palio:** de 10.286 a 10.306 m; fuera de las calles, de 931 a 814 m (de 931 a 864 con la caché sola).
  - En los dos tramos de San Pablo, la salida va de la parroquia por la peatonal (31 m) a Pedro Romero, y la entrada vuelve igual. Antes eran 59 m en recta por dentro de la manzana. Ningún espolón de 20 m o más ni rodeo nuevo: los que ya tenía (20 m en la cruz; 54 y 20 m en el palio) son de la mitad del recorrido, que no cambia.
  - **El plano de fondo** (`site/data/planos/sevilla.json`) no se regenera. `plano.mjs` necesita `cache/fondo-sevilla.json`, que no está en este PC, y sin él el fondo perdería detalle. No hace falta: la peatonal ya está dibujada en el fondo publicado (sus cuatro vértices, a menos de 0,5 m de una de sus líneas), y Prosperidad, Trabajo y Febo son calles con nombre.
- **Padre Pío, salida del palio: se queda en las 16:00** (Pablo, 6-dic: «Investiga», y decidir con lo que se encuentre). No hay hora exacta en ninguna fuente:
  - su web (hermandadpadrepio.com) no la da en 2026 (solo la llegada de los nazarenos al templo, 13:30) ni en años anteriores: en 2019 dio la salida de la cofradía (15:10), la entrada de la cruz (23:45) y la del palio (0:45), no la salida del palio;
  - la prensa (La Voz de Sevilla, Gente de Paz) solo repite la Nómina (15:10 y 1:30), y el Llamador de Canal Sur (p. 14) no la trae;
  - la rejilla oficial del Consejo pone «Salida» del palio en la fila de las 16:00 (la cruz, «Salida 15:10», va en la fila de las 15:00): sale entre las 16:00 y las 16:29. Es lo que ya da la web; no cambia ningún dato.

## 2026-12-01 · «En la calle» fuera de Semana Santa: el plano de las sedes, opción A con retoques (Pablo: «A, con los retoques (lo recomiendo). Esta»)
Pablo, con una captura de la app: «En esta seccion hay como mucha informacion y la forma en la que se muestra puede liar al que lo ve». Eligió la opción A con retoques (especificación en `EQUIPO/REDISENO-PLANO-SEDES.md` de la carpeta del equipo; manda sobre la maqueta). Rama `plano-sedes-1dic`.
**Elegido**
- **Dónde:** `/en-la-calle/<capital>/` fuera de temporada deja de ser un texto con dos botones (uno llevaba a la portada) y pasa a ser la pantalla de sedes. La escribe `pageSedes()` en `build.mjs`, la mueve `assets/sedes.js` (nuevo) con su hoja de estilos `assets/sedes.css` (nueva), y el plano lo pinta `assets/plano.js`, el mismo de la portada, con una opción nueva, `pantalla`.
- **La pantalla, en el orden de la especificación:**
  - una barra fina con volver (a la Semana Santa de la capital), «EN LA CALLE» en oro y «● SEVILLA ▾», que abre las ocho capitales con plano (elegir una es elegirla en toda la web, como el chip de la cabecera);
  - el plano casi entero, siempre de terciopelo (también con la web en claro, como «En la calle» en Semana Santa);
  - el chip «+N más lejos», de 44 px, bajo la barra;
  - la columna del pulgar, abajo a la derecha y en una sola pieza: «i», dónde estoy, «+» y «−», de 48 px;
  - la atribución de OpenStreetMap siempre a la vista, abajo a la izquierda y pegada a la hoja (sube con ella), con 44 px de zona táctil;
  - la hoja con dos alturas. Plegada: la cuenta atrás en positivo («110 DÍAS», «Los recorridos vuelven el Domingo de Ramos», «21 de marzo de 2027») y «71 hermandades en el plano · 1 aún sin ubicar». Desplegada: el buscador («Busca tu hermandad o su templo», sin tildes y también por el templo), «Semana Santa 2027 ›» y la lista ordenada sin el artículo, con medallón (la foto del titular o el nazareno de su hábito), nombre y sede. Las que aún no tienen sede comprobada van al final, con «Aún sin ubicar en el plano», y llevan a su ficha;
  - al tocar una fila (o una sede del plano), la hoja baja, el plano va a la sede, a escala de barrio y al centro de lo que queda a la vista, y se abre la hoja de sede (la de la portada: titulares, templo, casa hermandad, salida, hábito con su fuente, próximos cultos y «Ver su ficha»). Sustituye a la de la lista; al cerrarla, vuelve la lista plegada;
  - «Cómo leer el plano», detrás de la «i», en filas de letra 16: templo, casa hermandad, «Varias juntas: toca para separarlas» y, si las sedes de la capital llevan color, «El color es el de su hábito» (con «; sin hábito descrito, el de la capital» cuando alguna no lo tiene). La caja va por encima de la atribución, que no tapa nunca (en la primera versión la tapaba), y por encima de la tarjeta en la tableta; si no cabe entre la barra y la hoja, se desliza por dentro.
- **Las cifras salen de los datos:** las sedes con coordenada y las fichas de la capital (las mismas cuentas que la portada). Hoy: Sevilla 71 · 1; Málaga 47 · 6.
- **La cuenta atrás**, en hora de Madrid (la del navegador, no la de la compilación), con «Mañana» y «Hoy» al final. Con letra grande (la del navegador a 1,3 o más), o en pantallas de 340 px o menos, se queda en una línea: «110 días · Domingo de Ramos, 21 mar 2027»; si aun así no cabe, la hoja crece en alto. Nada se corta.
- **Salida extraordinaria anunciada:** una fila en oro encima de la cuenta atrás, con su tipo, su nombre, su fecha («Hoy» y «Mañana» cuando toca) y una flecha. Lleva a `?dia=<su jornada>`, que es el plano de recorridos de siempre. Si no hay ninguna, no se dice nada. Comprobado con una salida de prueba (la de la Pasión de Málaga movida al 12-dic en una compilación que no se guarda).
- **Semana Santa, igual que hoy:** en una compilación de temporada la página es la de siempre, byte a byte, y `calle.js` no cambia. Fuera, la página guarda dos `<template>`: el plano de las extraordinarias vigentes (lo que antes era esta página fuera de temporada, con `?dia=`) y el de Semana Santa entero, que `sedes.js` pone si la fecha de Madrid, o el reloj de prueba (`?reloj=`, solo en local y en las vistas previas), cae en Semana Santa. Es la misma regla que la portada y el menú. Así el plano de recorridos sale aunque la fecha llegue antes que la compilación del día.
- **Ordenador (900 px o más):** la hoja es un panel fijo a la izquierda (entre 360 y 440 px), con lo mismo y en el mismo orden, y el plano ocupa el resto. La columna del pulgar, abajo a la derecha del plano.
- **Entre 600 y 899 px (tableta):** la hoja sigue siendo hoja, con sus dos alturas, pero como tarjeta de 440 px a la izquierda, y el plano se ve a su derecha. A todo lo ancho, desplegada tapaba el plano entero y el pulgar quedaba lejos; con el panel fijo, el plano se quedaba en 200–500 px.
- **El iPhone:** la página no se desplaza (`overflow: hidden` en la raíz y `overflow: clip` en la pantalla, para que ni el foco ni el teclado la muevan por dentro). Un dedo mueve el plano y dos lo amplían. La lista se desliza por dentro sin arrastrar la página (`overscroll-behavior: contain`). La hoja se arrastra 1:1 por su cabecera (`touch-action: none`) y decide como las demás hojas (un tercio del recorrido o 0,45 px/ms). La pantalla va entre la cabecera y la barra de abajo de la web, que ya respeta la barra de Safari y la zona segura; las dos se miden con JS al cambiar el tamaño.
- **Posiciones con `translate` y `rotate`, no con `transform`:** con «reducir movimiento», la regla de `site.css` `:active { transform: none !important }` dejaba la hoja desplegada mientras se pulsaba, y el toque no llegaba al botón (salió en las pruebas).
- **«Reducir movimiento»:** la hoja, la de sede, la columna y la atribución cambian sin animación; el plano va a la sede sin vuelo.
- **Lector de pantalla y teclado:** la hoja es una sección con nombre; su cabecera es un botón que anuncia si está desplegada (`aria-expanded`); plegada, la lista queda fuera del foco (`inert`). Las filas son botones. Al abrir una sede, el foco va a su nombre (salvo si se abre sola al cargar, con `?h=<hermandad>`: nadie ha tocado nada y el anillo de foco salía sin motivo); Escape la cierra y el foco vuelve a la fila. En el HTML van la barra, la hoja, los botones y el plano, en ese orden: con el tabulador se llega a la lista antes que a cada sede del plano.
- **Una sede elegida dentro de un grupo** (varias en el mismo templo) da la cara por él, con el número en oro y su nombre debajo (solo en esta pantalla).
- **erCuñao** se esconde en esta pantalla, como en la ciudad de la portada (`.oc-en-ciudad`): tapaba la columna del pulgar y la hoja.
- **Colores del hábito en las sedes de todas las capitales:** `tools/colores-habito.mjs --sedes` escribe `site/data/colores-habito-sedes.json` con las 291 hermandades de `tools/sources/habitos-colores.json`, con la misma regla, la misma gama y la fuente oficial de cada una (`fuente_url` de `habitos.json`). En `build.mjs`, `habitoSede()`: el color de `colores-habito.json` si la hermandad está; si no, el del archivo nuevo. Sedes con color: Sevilla 69 de 71, Córdoba 39 de 41, Almería 21 de 22, Granada 13 de 14, Jaén 15 de 18, Cádiz 31 de 33 (antes 28), Huelva 15 de 15 (antes 14) y Málaga 43 de 47 (igual). Las que no tienen color descrito siguen en el de su capital.

**Descartado**
- Regenerar `colores-habito.json` entero: además de las sedes, cambiaría el color de los recorridos de Semana Santa de Sevilla, Granada, Córdoba, Almería y Jaén (y de ocho hermandades de Málaga, Cádiz y Huelva), y el plano de recorridos tiene que seguir igual. Si se quiere, es una decisión aparte.
- La píldora «Sedes | Mi colección»: va solo con el juego de las cartas encendido, y la web no lo tiene (es de la app). No se pinta.
- El botón «dónde estoy» arriba a la derecha, como en la maqueta: la especificación lo pone en la columna del pulgar.
- Toda la cabecera como un solo botón con el texto dentro: en el ordenador no se despliega. Se usa un botón transparente encima, que en el ordenador no está.
- Una página aparte para la extraordinaria: la portada, el calendario y el menú ya enlazan a `?dia=`.
- Cambiar la ciudad de la portada (`#capital`): tiene su propio diseño (el vuelo de Andalucía a la ciudad) y no entra en este encargo.

**Fuera de esta página**
- `data/calle/<capital>.json`: solo cambia `sedes`, por los colores; los recorridos, iguales. Con eso, el plano de sedes de la portada y el paquete de la app (`/app/v1/sedes/<capital>.json`, versión nueva) llevan también los colores, y en la portada la leyenda «El color es el de su hábito» pasa a ser cierta en Sevilla.
- `plano.js`: lo nuevo solo se enciende con la opción `pantalla`; en la portada solo cambia su huella `?v=` en `index.html`.
- Comparado con lo publicado: fuera de temporada cambian las 8 páginas de «En la calle» y la huella de `index.html`, y las otras 12.658 páginas salen iguales. En Semana Santa (`OC_TEMPORADA=semana-santa`), las 12.666 páginas son iguales, salvo esa huella.
- WebKit avisa en la consola de que no conoce `interactive-widget` en la etiqueta `viewport`. Lo hace en todas las páginas de la web desde antes de este cambio; no es de esta pantalla y no se toca aquí.

**Revisión 1 (NO APTO) y arreglos**
- La revisión de diseño y web dio NO APTO. El commit 3aaa968 («A MEDIAS») metió los arreglos sin probarlos: selector de capital tapado por las hojas, hoja desplegada sin lista con letra grande o pantallas bajas, columna del pulgar que desaparecía, símbolos de sedes pequeños, una red de seguridad que no paraba un plano roto y el aviso de fallo sin contraste.
- Esta ronda ha probado cada uno de esos puntos con Playwright (abajo) y **todos pasan tal como están: no ha hecho falta tocar código**. Lo único que cambia es esta entrada.

**Cómo se ha comprobado** (revisión 1, 6-dic-2026; Playwright 1.x, **solo Chromium** y sobre `dist` compilado con base `/`; WebKit no se ha vuelto a pasar. «Letra al 130 %» = `html{font-size:130%}`, que es lo que mira `sedes.js` (`is-letra-grande` desde 20,8 px))
- **Selector «● SEVILLA ▾»:** abierto, las 8 capitales se tocan (`elementFromPoint` en el centro de cada una, dentro de la pantalla) a 1440×900, 768×1024, 390×664 y 375×667, con la hoja plegada y con la hoja desplegada (al abrir el selector la hoja se pliega); el foco va a «Sevilla» (la actual).
- **Hoja desplegada, pantallas bajas y letra grande** (filas enteras y tocables a la vista / tras deslizar la hoja hasta el final): con letra normal, 390×664: 3 filas y la lista cabe sin deslizar la hoja; 375×548: 1 / 3; 300×511: 1 / 2; 260×443: 0 / 1. Con letra al 130 %: 390×664 y 375×667: 2 / 3; 375×548: 1 / 2; 300×511: 0 / 1; 260×443: 0 / 0 (las filas miden 124 px y la hoja, 212). En todas menos 390×664 con letra normal, la hoja entera se desliza (`is-hoja-entera`) y la lista de 71 filas es alcanzable, pero no hay «al menos 3 filas» a la vista; con letra al 130 % a 260×443 ni siquiera una fila entera cabe a la vez (se ve por trozos). Se deja así: se cumple la regla «o la hoja entera se desliza».
- **Columna del pulgar** (cada botón: centro tocable con `elementFromPoint`, 48×48, dentro de la pantalla): visible y sin chocar con la barra, la hoja, la atribución de OpenStreetMap ni el chip «+N más lejos» a 375×667 con letra normal, con letra al 130 %, con una salida extraordinaria anunciada y con las dos cosas juntas (en este último caso pasa a «dos por dos», 98×98). También a 390×664 al 130 % con extraordinaria (dos por dos) y a 667×375. La extraordinaria se simuló inyectando en el HTML la misma fila `.oc-sd-extra` que escribe `pageSedes()` (fecha 12-dic-2026); no hay ninguna anunciada en los datos de hoy.
- **Símbolos de las sedes:** el dibujo visible mide 20×29 px (≥ 12) y su zona de toque 44×46 (`.oc-pl-sede-cuerpo` y `.oc-pl-sede-toque`, `getBoundingClientRect`), en Sevilla y Málaga, a 390 y 1440 px, al abrir, tras acercar tres veces y tras alejar cinco. Los que se ven más pequeños en esas medidas son los que el plano esconde (`visibility: hidden`: los agrupados).
- **La red de seguridad para un plano roto:** sobre una copia de `dist` servida aparte, `node tools/prueba-humo.mjs` **falla (salida 1)** con (A) `empezar()` de `sedes.js` lanzando un error, (A′) `ponerSedes` con un dato roto, (A″) un error de sintaxis al final de `sedes.js`, y (D) `data/calle/malaga.json` cortado a 3.000 bytes: «Plano de Málaga … consola: Plano de sedes: …» y «el plano no se pinta: sale el aviso». Con la `dist` sana, pasa. (Las dos primeras pruebas se hicieron antes con un parche que no se aplicaba, porque el archivo de `dist` va minificado; no se tienen en cuenta.)
- **Aviso de fallo** (`.oc-calle-reintentar`, con la petición de `sevilla.json` abortada): blanco sobre el velo oscuro (`rgba(10,4,16,.6)` sobre el terciopelo), contraste 18,75:1 (mínimo 4,5), igual en claro y en oscuro (el plano es siempre terciopelo); el texto no toca la barra, ni la hoja (a 390×844, 375×667 al 130 %, 375×548; a 1440 y 667×375 la hoja es un panel a la izquierda y el texto queda a su derecha), ni la columna del pulgar.
- **Menores:** rótulos de calle de 12 px (con la escala del SVG) y ninguno pisado (0 solapes) a 390 y 1440, en Sevilla y Málaga, claro y oscuro, sin acercar y tras acercar; enlaces de la hoja de sede (créditos, «fuente», «templo», «Ver su ficha»): 44 px de alto o más y ≥ 48 de ancho; ningún texto por debajo de 12 px en la pantalla (plegada, desplegada, hoja de sede, «Cómo leer el plano» y el selector, a 390×844); a 667×375 la hoja (y la de sede) empieza donde acaba la barra (114 px) y no la pisa; sin errores de consola ni de JavaScript en Sevilla y Málaga, a 390 y 1440 px, en claro y en oscuro (8 escenas, con el zoom y la lista desplegada).
- Capturas (deviceScaleFactor 2) en `/mnt/project-files/plano-sedes/`: a 390×844, en claro y en oscuro, hoja plegada, desplegada, hoja de sede, «Cómo leer el plano» y selector de capitales; y a 1440×900 la hoja plegada.
- **No repetido en esta ronda** (lo comprobado el 1-dic con el primer envío no se da por bueno hasta volver a pasarlo): WebKit, los gestos con toques de verdad (arrastrar la hoja, lista, pellizco), «reducir movimiento», el plano de Semana Santa con `?reloj=` y la comparación página a página con lo publicado.
- Red de seguridad (`tools/red-seguridad.sh`): ver el commit de esta revisión (0).

**Cuenta atrás (Pablo, 6-dic: «Po claro»):** cuenta hasta el Viernes de Dolores (`TEMPORADA.desde`, 19-mar-2027), el día que vuelven los recorridos, con «Los recorridos vuelven el Viernes de Dolores». Contando hasta el Domingo de Ramos no llegaba nunca a «Mañana».

**Revisión independiente (6-dic): APTO** con menores. Arreglados antes de publicar (Pablo: «Pulir detalles y publicar»): sin JavaScript la hoja ya no baja 5.400 px (`translate:none` en el `<noscript>`); el botón de la hoja se llama «Ver lista de hermandades» / «Ocultar lista de hermandades», como lo que se ve (WCAG 2.5.3); la fecha corta lleva espacios irrompibles («21 mar 2027» no se parte). Quedan: «Cómo leer el plano» y el selector tapan la atribución mientras están abiertos a 375×667; arrastrar la hoja con el ratón;  WebKit e iPhone sin probar.

**Pendiente de confirmar**
- «Los recorridos vuelven el Domingo de Ramos» es el texto de la especificación, pero la web enseña los recorridos desde el Viernes de Dolores (`temporada.json`, 19-mar-2027).
- En «Próxima Semana Santa», «Sus hermandades en el plano» sigue llevando a la portada; podría llevar a esta pantalla.
- Límite conocido (fuera de lo pedido en la revisión 1): a 375×548 con letra al 130 % y una extraordinaria anunciada, y a 320×568 con lo mismo, la columna del pulgar no cabe ni en fila y se esconde con la hoja plegada (se prueba con la fila de la extraordinaria inyectada); a 375×667 y 390×664 sí cabe. Si importa, la salida sería encoger la fila de la extraordinaria en esas pantallas; no se ha tocado.
- Probarlo en un iPhone de verdad: el WebKit de Playwright en Windows no tiene la barra de Safari ni la zona segura.
- Capturas a Pablo y su «sí» antes de publicar (especificación).
## 2026-12-06 · Huelva, plano: revisión con Google Maps (casos a-i) y arreglos de El Prado, El Calvario, La Salud y la vuelta de El Perdón (Pablo: «Arcipreste» y «San Bartolomé»; rama `claude/project-thread-xa4wqp`, PR 11)
- **Qué se pedía**: Pablo, 6-dic: «verificar recorridos usando google maps y así no se falla en nada nunca». Se miró en Google Maps (sin iniciar sesión) cada duda que quedaba de la ronda 4 y se compararon las distancias a pie de Google con las del dibujo. Google solo sirve para comprobar: ningún dato suyo pasa a la web. Las coordenadas nuevas son del Catastro o de OpenStreetMap. Capturas en la carpeta de trabajo (`capturas-gmaps/`, fuera del repositorio).
- **Revisión, caso a caso**:
  - **a) De la carrera oficial a Palos**: Arcipreste Manuel González García existe y une la Plaza de la Constitución con Palos. Google da 90 m, igual que el dibujo. Por Gran Vía, San Salvador y Fernando el Católico, como dice el Consejo, da 450 m. **Pablo: «Arcipreste»**: se queda como está (26 tramos de 13 hermandades).
  - **b) Plaza Rogelio Buendía** (El Resucitado, 11:45): según Google está a 293 m del templo de El Resucitado y a 2,1 km a pie de la Plaza de la Merced. El punto de la Merced del dibujo está a 17 m de la plaza de Google, y la plaza toca Vázquez Limón. APTO: se queda la celda de «El Llamador». En el PDF, «rogelio_buendia» parece el título de una columna de horas, no un sitio del itinerario.
  - **c) Paseo de la Independencia y San José** (Los Judíos, palio): en Google son una sola calle. San José llega a Amado de Lázaro, y ahí empieza el Paseo de la Independencia («P.º Independencia, 1» es la esquina). De San José a Amado de Lázaro, Google da 280 m «por C. San José» y el dibujo 275. APTO: los 125 m que OSM llama Independencia son San José.
  - **d) Callejón del Santo Entierro**: Google no lo tiene. Tiene el «Cjón. San Andrés», al norte de la ermita, igual que OSM. Sin comprobar: se deja como estaba.
  - **e) Tres de Agosto y la Plaza de Quintero Báez**: en Google, Tres de Agosto acaba en Palos, a unos 40 m de la plaza. De la plaza a la Plaza de las Monjas, Google da 260 m «por C. Tres de Agosto» y el dibujo 262. APTO.
  - **f) El Perdón**: Google no tiene ninguna «Avenida Virgen de los Dolores». De la parroquia (Pl. del Cristo del Perdón 4) a Manuel Siurot, Google da 450 m por la Avenida de Diego Morón y el dibujo 421. El punto del santuario está en Obispo García Lahiguera, y Google lo da como el santuario. En la vuelta, San Bartolomé de la Torre llega a Diego Morón: son 500 m, y el dibujo iba por Río de la Plata y Nicaragua (485 m). **Pablo: «San Bartolomé»** (arreglo abajo).
  - **g) La Fuente**: a la ida ya no se baja por La Fuente. De San Pedro a Puerto por Daoiz y el Paseo de Santa Fe, Google da 300 m y el dibujo 276. A la vuelta se pasa por La Fuente porque lo dice el Consejo. APTO.
  - **h) La Salud**: Google sí tiene la parroquia de San Francisco de Asís (C. Río Guadalquivir 9). La salida estimada caía a 84 m y la entrada a 56 m. NO APTO (arreglo abajo).
  - **i) El Calvario y El Prado**: NO APTO. Google pone la capilla del Calvario en la calle Jesús del Calvario, a 151 m del templo estimado (la punta de Luca de Tena que da a Rascón). La capilla del Prado (C. Costa Rica 6) estaba a 15 m de la salida estimada, pero a 177 m de la entrada (la punta oeste de Escacena del Campo). Calle Carmen: Google la trata como calle normal (160 m por Tendaleras y Carmen hasta la Avenida de Portugal), pero no enseña obras. El Calvario pasó por ahí en 2026 (abajo): se abren Carmen y ese trozo de Tendaleras. Cabezas Rubias: la vuelta a la manzana del Consejo mide en Google unos 950 m; se queda por Cabezas Rubias.
- **Elegido** (`rutas/sedes-huelva-correcciones.json`, `geocodificar.mjs` `LUGARES_HERMANDAD`, `huelva-2026-consejo.json` «quitar»):
  - **La Salud, templo**: Parroquia de San Francisco de Asís. Sus coordenadas son las de la parcela del Catastro 4057106PB8245N («CL RIO GUADALQUIVIR 9», uso religioso, 358 m²). Sale y entra por la esquina de Río Guadalquivir con Río Turia, el nodo más cercano (a 14 m). OSM no tiene el edificio.
    - «Río Ebro» (cruz, 15:30): en la esquina de Río Ebro con el lado oeste de la Plaza de Juan XXIII, llegando por Río Turia y la plaza («Templo, Río Guadalquivir, Rio Turia, Plaza Juan XXIII, Río Júcar»). Con el templo nuevo había un espolón de 30-35 m.
    - «Río Salado» (paso, 16:00): no está en OSM. Va estimado al final de Río Júcar, porque los números 1, 2 y 3 de la calle están en el Catastro a menos de 35 m. Antes caía en medio de las manzanas.
  - **El Prado, templo**: Capilla de Nuestra Señora del Prado en su Dolor, en la parcela del Catastro 4065701PB8246N («CL COSTA RICA 6»). Su local de la planta baja es de uso religioso (54 m²). Sale y entra por la esquina de Costa Rica con Sainete, donde ya se estimaba la salida.
    - «Escacena del Campo» (paso, 23:30): en la punta este, donde llega Cabezas Rubias. Antes caía 135 m más allá, y la entrada se estimaba ahí.
  - **El Calvario, templo**: Capilla de Nuestro Padre Jesús del Calvario. El punto es aproximado: el vértice central de la calle Jesús del Calvario (OSM way 83016258). La fuente (el Consejo) da la calle, no el número. En el Catastro, ningún local de los números 1, 2, 3 y 5 es de uso religioso (el 9 y el 11 son industriales). Sale por Jesús del Calvario, Tendaleras, Carmen y la Avenida de Portugal, y entra por Rascón, Periodista Luca de Tena y Jesús del Calvario, como el Consejo.
  - **El Perdón, vuelta** (Pablo: «Por San Bartolomé y Diego Morón»):
    - Se quitan las celdas de «El Llamador» que el Consejo no nombra: «Nicaragua» (cruz, 00:30) y «Rio de la Plata» y «Nicaragua» (palio, 00:30 y 01:00). En `itinerarios-2026.json` solo cambia esa entrada, igual que la da `unir.mjs`. Ese script, sobre esta rama, también cambiaría Jaén y Cádiz: no se usa su salida entera.
    - «Av. Virgen Dolores» (01:00 la cruz, 01:30 el palio): estimado en la esquina de San Bartolomé de la Torre con Diego Morón, llegando por la punta oeste de San Bartolomé.
    - Ninguna hora nueva: se quitan celdas, no se inventan.
  - **El Calvario, Carmen y Tendaleras** (`enrutar.mjs`, `OBRAS_ANDABLES`; `uniones-osm-huelva.json`, «vias»): OSM tiene «en obras» la calle Carmen (ways 487138335 y 83016268) y el trozo de Tendaleras que llega a ella (way 1547658905), por la urbanización del antiguo Mercado del Carmen. Con el templo en su calle, la salida por Luca de Tena, Rascón y Las Bocas era un rodeo (497 m para una recta de 199). Pero El Calvario pasó por Tendaleras y Carmen el Lunes Santo de 2026:
    - el itinerario oficial del Consejo: «Templo, Jesús del Calvario, Tendaleras, Carmen, Avenida Portugal, Béjar, Gravina, Placeta, Carrera Oficial…» (https://consejohermandadeshuelva.es/horarios-e-itinerarios-del-lunes-santo-2026/);
    - la crónica de Huelva Buenas Noticias del 30-mar-2026: «transita por calles como Tendaleras, Carmen o Béjar» (https://huelvabuenasnoticias.com/2026/03/30/el-calvario-que-exhala-esperanza-silencia-las-calles-de-huelva/).
    - Esas tres vías, y solo esas (por su id), entran en el grafo del enrutado como cualquier calle. Las demás vías en obras siguen fuera, y `geocodificar.mjs` sigue sin poner puntos en ellas (`EN_OBRAS`).
    - El trozo de 29 m que une el final de Tendaleras con la esquina de Carmen es la vía 1547660991 de OSM (sin nombre, en obras), que no está en la caché porque solo trae vías con nombre. Se leyó de la API de OSM el 6-dic y va en «vias», como arista, nunca como calle.
    - Ahora la salida (cruz y palio) mide 254 m: Jesús del Calvario, Tendaleras, Carmen y la Avenida de Portugal, hasta La Placeta. La vuelta no cambia.
    - No cambia el camino de ninguna otra hermandad: comparado tramo a tramo, solo cambian la cruz y el palio de El Calvario.
- **Medido** (`criterios.cjs`, `espolones-largo.cjs` y `vueltas.cjs` de la ronda 4; red solo con nombre y, entre paréntesis, la caché completa):
  - **Fuera de las calles**:
    - Contra lo publicado: de 10.952 a 3.948 m (de 10.852 a 3.576). La rama, al empezar: 3.864 (3.492). Ningún tramo ya publicado tiene más.
    - Mejoran tres tramos: El Perdón, cruz y palio, de 180 a 164 m cada uno, sin la recta de Nicaragua a la avenida; La Salud, paso, de 152 a 124 m, con Río Salado al final de Río Júcar.
    - El Calvario, cruz y palio, pasan de 0 a 72 m cada uno. Son los metros de Carmen, que el medidor no cuenta como calle porque OSM la tiene en obras. Contando esas tres vías como calles (una copia de `criterios.cjs` con ellas): 0 m en los dos tramos, y 3.768 m en total.
  - **Espolones de 20 m o más**: 3 (230 m), los mismos de antes, sin ninguno nuevo.
  - **Rodeos nuevos**: ninguno. Contra lo publicado queda el de siempre, La Santa Cruz (387 m, por su itinerario oficial). Los dos de El Calvario (497 m) desaparecen al abrir Carmen.
  - **Rachas repetidas por calles que el itinerario no nombra dos veces**: contra lo publicado, de 23 (1.215 m) a 22 (1.215 m). Al abrir Carmen desaparece la de El Calvario por Rascón (150 m, ya en lo publicado). Nuevas frente a la rama: 3 (370 m).
    - El Perdón, cruz y palio: 175 m cada una, por Nicaragua 75, Argentina 60 y Diego Morón 40. Es el trozo de la plaza a la avenida: el Consejo dice «Plaza Cristo del Perdón, Avenida Virgen de los Dolores» a la ida y a la vuelta, y con el camino de Pablo se vuelve por ahí.
    - El Prado, cruz: 20 m de la esquina de Cabezas Rubias con Costa Rica.
  - **Las otras siete capitales**: regeneradas con el código de antes y con el de ahora, salen iguales byte a byte.
- **Comprobado**:
  - Compilación: 12.143 páginas. El plano de Huelva (`data/calle/huelva.json`) pasa de 307.211 a 311.049 B.
  - Red de seguridad, compilada como el paso de Cloudflare: «todo en orden». erCuñao, 318 de 318; juegos, 16.626 preguntas sin fallos; enlaces rotos, 0; paquete de la app, «todo cuadra»; prueba de humo, bien.

## 2026-12-01 · Huelva, plano y erCuñao: arreglos de la revisión del 1-dic, ronda 4 (mapas y datos: NO APTO; Pablo: «B»; rama `recorridos-30nov`)
- **Qué se pedía**: la revisión de mapas encontró idas y vueltas por La Fuente que ningún medidor veía (la cruz de La Redención, la de El Cautivo y la cruz y el palio de La Borriquita bajaban por La Fuente a la ida, cuando el Consejo dice «Plaza de San Pedro, Daoiz, Paseo de Santa Fe, Puerto»), y que los dos espolones del Santuario de la Cinta (El Perdón) no eran «la ida y vuelta del Consejo», sino una ida y vuelta por la Carretera de La Cinta. La de datos, que erCuñao decía «El palio no pasa por ahí» de calles que el Consejo pone para toda la cofradía. Cada cambio se probó por separado contra la rama al empezar (0b172e56) y después todos juntos.
- **Elegido, plano** (`geocodificar.mjs`, `LUGARES_HERMANDAD`; todo con el itinerario del Consejo, sin puntos nuevos):
  - **La Redención y El Cautivo, cruz**: «Puerto» donde entra el Paseo de Santa Fe (nodo de las vías 64044447 y 487137305), como ya caía en el paso de La Redención y el palio de El Cautivo. Caía en la otra punta de Puerto, en la Plaza de Quintero Báez, y el camino iba por La Fuente (185 m a la ida y otros 185 y 155 m a la vuelta).
  - **La Borriquita, cruz y palio**: «Pl. Quintero Báez» (16:30 la cruz, 17:00 el palio) en la punta de Puerto, llegando por Santa Fe; «Plaza Monjas» (17:00 y 17:30) en la esquina sur de la plaza, donde sale Vázquez López, y lo siguiente por Palacios, Rico y Hernán Cortés. Ahora va calle a calle como el Consejo («Daoiz, Paseo Santa Fe, Plaza Quintero Báez, Tres de Agosto, Plaza de las Monjas, Vázquez López, Palacio, Rico, Hernán Cortés, Rascón»); antes, La Fuente a la ida (120 m) y Espronceda y Concepción (95 m en la cruz), por donde volvía a pasar en la carrera. Opción nueva `celdas` ([tramo, fila]): el lugar solo vale en esa celda (la cruz pasa otra vez por Quintero Báez a las 20:30, de vuelta).
  - **El Perdón, «Santuario Cinta»**: la punta sur de Obispo García Lahiguera (way 130276999), en su cruce con la Avenida de la Cinta, a unos 50 m del santuario (way 715694993). Caía en la Carretera de La Cinta, 95 m al sur del santuario, y el dibujo subía por la carretera y volvía (125 m en la cruz y 105 m en el palio). Ahora va junto al santuario y sigue por Obispo García Lahiguera, la calle del Consejo. La cruz tiene 16 m más fuera de las calles (de 112 a 128, la recta de Nicaragua a la Avenida Virgen de los Dolores, igual que su palio, que en lo publicado tenía 172) y pierde una vuelta de 175 m por Nicaragua, Argentina y Diego Morón; queda Argentina, 25 m, como en el palio.
  - **La Esperanza, palio, vuelta**: «Plaza Niña» (01:30) llegando por la esquina de Alfonso XII con Esperanza Coronada: el Consejo dice «Alfonso XII, Esperanza Coronada y Templo». Bajaba por San Cristóbal, la calle de la salida (130 m).
  - **El Descendimiento, cruz**: «Plaza Monjas» (18:30) en la esquina sur, llegando por la punta de Puerto en Quintero Báez: ahora va por Quintero Báez, Tres de Agosto, Vázquez López, Coto Mora y Gobernador Alonso, como su palio y el Consejo. Iba por Méndez Núñez, Espronceda y Rico.
  - **Los Judíos, palio, vuelta**: la «Plaza Merced» (02:30) donde llega Vázquez Limón, por la esquina de Amado de Lázaro (el mismo punto que el paso de El Resucitado): el Consejo dice «Puerto, San Jose, Amado de Lázaro, Vázquez Limón, Plaza de la Merced». Iba en recta por el Paseo de la Independencia, por donde había salido (480 m).
  - **Alias**: `enrutar.mjs`, `ALIAS_OFICIAL` (nombres del Consejo que OSM escribe de otra manera): Obispo García La Higuera → Lahiguera, Camarada Juan Cerrejón → Cerrejón Limón, Plaza XII de Octubre → 12 de Octubre, Escacena de Campo → del Campo, Rio Guadaira → Río Guadaría. No cambian el dibujo (probado: el mismo archivo byte a byte); cuentan para las calles «del itinerario». Y en `alias-calles-huelva.json`, «Rio Guadaira» → Calle Río Guadaría: el punto del paso de La Salud a las 00:30 deja de ir «estimado» (no empeora nada).
  - **`callejero-extra-huelva.mjs`**: la cabecera decía que ninguna vía añadida empeoraba ninguna hermandad, y no era verdad en El Perdón (las rotondas traían los dos espolones de la Cinta). Medido otra vez con el punto nuevo, con la caché sin esas vías (salvo los testigos) y con ellas: ningún tramo empeora y 9 mejoran (fuera de las calles, de 4.868 a 3.492 m; espolones de 20 m o más, de 7 a 3).
- **Elegido, erCuñao** (`cunao.js`, `build.mjs`, `probar-cunao.mjs`):
  - «¿Pasa X por Y?» con Y solo en la columna de la cruz de guía (u otro paso): ya no dice que el palio no pasa. «El Llamador» da una calle por media hora y columna; que salga en la de la cruz y no en la del palio solo dice que a esa hora el palio iba por otro sitio. Se da la hora de esa columna y que el programa no da la del palio por ahí (pasa después).
  - Huelva: si el itinerario del Consejo nombra la calle, «pasa toda la cofradía». `build.mjs` marca esos sitios (`itiOficial`: núcleo del nombre, con los alias de «El Llamador» y del Consejo): 99 de los 124 sitios de esas columnas; los 25 que no, son sobre todo calles de la carrera oficial (Plaza de las Monjas, Concepción, Espronceda, Plus Ultra, Gran Vía), que el Consejo escribe «CARRERA OFICIAL». Sevilla (232 sitios) y Jaén (101) no tienen itinerario oficial calle a calle: solo la hora de la cruz, sin negar nada.
  - Gana el sitio que casa con más palabras de la consulta: «¿Qué cofradías pasan por Vázquez Limón en Huelva?» da Los Judíos y El Prendimiento, y no las siete de Vázquez López; lo mismo en «¿Pasan los Judíos por Vázquez Limón?».
  - `coherente()`: las horas exactas del horario oficial no se comprueban. La Santa Cruz (el paso sale 5 minutos después de la cruz) y El Calvario (palio a las 21:25, la cruz en la carrera a las 21:20) daban «no cuadran»; ahora, «3 h y 25 min» y «3 h y 35 min», con la entrada «a las», sin «estimación».
  - Pruebas: T1 exige que NO diga «no pasa por ahí»; nuevas T1b (La Santa Cruz y Mora Claros), T1c (La Esperanza y Hernán Cortés), T1d (la Macarena y la Cuesta del Rosario, sin itinerario oficial), T4b, T4c y T4d; T4 exige «Por Vázquez Limón» y que no salga Vázquez López. 318 de 318.
- **Elegido, menores de datos**: las salidas de vísperas de La Lanzada (Viernes de Dolores, p. 5) y de la Vera+Cruz con la Legión (Sábado de Pasión, p. 6) y el día de El Prado (p. 5) citan el PDF del horario oficial del Consejo, no la prensa (`complementos.json`; `portal.json` regenerado: solo cambian esos campos). De la prensa queda lo que el PDF no dice: que en La Lanzada sale la Virgen de los Dolores, en la nota. Las fichas de La Lanzada y la Vera+Cruz enlazan el PDF (antes, ninguna página). `eventos.mjs`: «cruces de guía», en plural, tampoco es un titular de prensa.
- **Probado y descartado**:
  - **Seguir el Consejo de la carrera a Palos** («CARRERA OFICIAL, San Salvador, Fernando el Católico, Palos»): «El Llamador» pone «Plaza Constitución» y media hora después «Palos». Por la Gran Vía, San Salvador y Fernando el Católico son 407 m para una recta de 90 m: un rodeo según los criterios. Se queda por Arcipreste Manuel González García (90 m), en 26 tramos de 13 hermandades (en lo publicado ya iba así Las Tres Caídas). El commit 60b54b17 decía que «el camino sigue las calles del itinerario entre cada dos puntos»: es una preferencia (sus metros cuentan 0,7), no una regla; aquí gana el camino corto.
  - **La Borriquita sin la esquina sur de las Monjas** (solo con «Rascón/Bocas» llegando por Hernán Cortés): la cruz iba como el palio, pero los dos seguían entrando por Espronceda (35 m), por donde vuelven en la carrera.
  - **El Santo Entierro**: el Consejo dice «Templo, Callejón del Santo Entierro, San Andrés»; ese callejón no está en OSM. El Callejón San Andrés (way 83016261), al norte de la ermita, podría ser él, pero ninguna fuente lo dice: se deja.
- **Medido contra lo publicado** (`criterios.cjs`, `espolon-oculto.cjs`, `vueltas.cjs` corregido y `vueltas2.cjs` del revisor; red solo con nombre y, entre paréntesis, caché completa):
  - Fuera de las calles: de 10.952 a 3.864 m (10.852 a 3.492); al empezar, 3.872 (3.476). Ningún tramo ya publicado tiene más.
  - Espolones nuevos de 20 m o más, cruzando pares de 0 m: 0 (antes 2, 230 m). Espolones de 20 m o más en total: 3 (230 m), los tres ya publicados (La Buena Muerte, cruz, Rábida; su paso, Murillo; Los Judíos, cruz, Plaza Coto Mora). Rodeos nuevos: 1, el de La Santa Cruz (abajo).
  - `vueltas.cjs` corregido: ahora cuenta los metros de cada calle y no da por buena una racha porque UNA de sus calles salga dos veces en el itinerario (así se escapaban las de La Fuente, por 5 a 10 m de la Plaza de San Pedro). Rachas nuevas con 20 m o más por calles que el itinerario no nombra dos veces: de 29 (2.645 m) a 23 (1.215 m).
  - Calles que el Consejo no nombra: de 16.075 a 15.800 m. Horas: las 159 exactas, iguales. Plano compilado (`data/calle/huelva.json`): ninguna hora hacia atrás ni salto; las otras siete capitales, iguales. 307.211 B (+477).
- **Lo que queda, caso a caso, para Pablo** (las 23 rachas de arriba; dibujos en la carpeta de trabajo):
  - **La Santa Cruz, paso: el rodeo de 387 m** (recta 147) de la salida a La Placeta, por su itinerario oficial calle a calle. Sin cambios.
  - **Idas y vueltas que dice el Consejo, con 20 a 55 m de esquinas** (no son vueltas sin explicar): El Perdón por Manuel Siurot (2 km, 30 m de la rotonda de Diego Morón); La Lanzada (1,6 km por Independencia, Colón y San José; 55 m); El Prendimiento (1,4 y 1,8 km por Colón e Independencia; 50 y 55 m); El Cautivo, palio, por Santa Marta (20 m); El Silencio y Los Judíos (palio), Concepción (20 m de esquinas); La Esperanza, palio, Esperanza Coronada y Alfonso XII (20 m en la Plaza de Isabel la Católica, la «Plaza Niña» de las 01:30 de «El Llamador»).
  - **Por calles que el Consejo no nombra, porque OSM no las tiene o no se juntan**: Los Judíos, palio, 125 m del Paseo de la Independencia entre San José y Amado de Lázaro, que en OSM no se tocan (el Consejo pasa de una a otra; antes eran 480 m); El Santo Entierro, cruz y palio, 40 m de Jesús de la Pasión y 10 de la Plaza de la Virgen de las Angustias (el Callejón del Santo Entierro no está en OSM); El Perdón, 25 m de Argentina (la Avenida Virgen de los Dolores del Perdón no tiene nombre en OSM); La Borriquita, 20 y 30 m de Palos (Tres de Agosto no llega a la Plaza de Quintero Báez en OSM), como El Descendimiento, ya publicado.
  - **Repeticiones lejanas ya conocidas**: El Calvario, Rascón 150 m (Carmen «en obras» en OSM); El Prado, paso, Cabezas Rubias 100 m (la otra opción es un rodeo de 720 m). Y en El Prado, paso, un espolón de unos 15 m en Alanís de la Sierra (21:00), por debajo del umbral, en una hermandad que no estaba publicada.
  - **La Buena Muerte, cruz: 40 m de Pérez Carasa**: es el espolón de Rábida que ya estaba en lo publicado (65 m con la medida del revisor); `vueltas.cjs` lo da por nuevo porque su centro se ha movido más de 30 m.
  - **Arcipreste Manuel González García** en 26 tramos (arriba): o eso, o un rodeo de 407 m por San Salvador y Fernando el Católico.
- **Datos que esperan el sí de Pablo**:
  - **El Resucitado, «Plaza Merced 11:45»**: esa hora exacta es de «El Llamador» (fila de las 11:30). El Consejo da la misma hora, 11:45, en la «Plaza Rogelio Buendía» (p. 20), que su itinerario no nombra y que OSM pone a 1,6 km (way 99712266), cuando a esa hora los dos dicen que el paso está en Vázquez Limón y la Plaza de la Merced. Se deja la celda de «El Llamador».
  - **La Bendición**: su ficha sigue citando 1minutohuelva.com, porque el titular que da («Cristo de la Bendición», el de la foto cedida) es de ahí; el Consejo (p. 6) escribe «Ntro. Padre Jesús de la Bendición y Nuestra Señora del Dulce Nombre de la Paz» y «Parroquia de San Rafael Arcángel». La hora ya es la del Consejo.
  - Siguen de antes: el segundo «Juan Niño» de Las Tres Caídas, fuera; la sede de La Salud, quitada; la ficha del Prado dice «Paso de palio» y «El Llamador», «PASO VIRGEN».
- **Comprobado**: las otras siete capitales salen iguales con el código de antes y el de ahora (regeneradas con la misma caché); compilación con 12.143 páginas (`news.json`, agenda y `cambios-bandas.json` sin cambios); red de seguridad con 0 (erCuñao 318 de 318, juegos 16.626 sin fallos, enlaces rotos 0, `comprobar-origen` bien, prueba de humo); `eventos.mjs`, todo OK; el plano en modo «semana-santa», en Chromium y WebKit a 390 px (La Redención, La Borriquita, El Cautivo, El Perdón, La Esperanza, El Descendimiento y Los Judíos), sin errores de página.
- **Corrección de la entrada de abajo**: la ida y vuelta de la Carretera de La Cinta no era «la del Santuario» ni «la que pone el Consejo» (es otra calle), y «ninguna ida y vuelta inmediata nueva que no diga el itinerario» no era cierto (las de La Fuente se escapaban por la regla de `vueltas.cjs`). Arreglado arriba.

## 2026-12-01 · Huelva, plano: los rodeos y espolones que quedaban, uno a uno (Pablo: «B»; rama `recorridos-30nov`, después de la entrada de abajo)
- **Qué quedaba** (entrada de abajo, «Lo que queda»): contra lo publicado, 9 rodeos nuevos y 9 espolones nuevos de 20 m o más (405 m). El encargo: arreglarlos sin inventar o, si no se puede, explicarlos caso a caso para Pablo, sin pedir una excepción global. Cada cambio se probó por separado contra la rama al empezar (be86aee1) y después todos juntos, con los criterios de siempre (ningún tramo con más metros fuera de las calles, ningún espolón de 20 m o más ni rodeo nuevo, y alguno mejor). Esta entrada sustituye al «Lo que queda» de la de abajo.
- **Elegido**:
  - **Calles en obras** (`geocodificar.mjs`, `EN_OBRAS`, para todas las capitales): un punto no se sitúa en un trozo de calle que OSM tiene «en obras» (o proyectado, abandonado…) si la calle tiene otro trozo andable. Parte de Tendaleras está en obras (way 1547658905), y el punto de las 07:30 de El Nazareno caía en su extremo, a 35 m de la red (un espolón de 20 m). El Nazareno: de 308 a 204 m fuera de las calles en la cruz y de 420 a 352 en el palio. En las otras siete capitales no cambia ningún punto: regeneradas, salen iguales byte a byte que con el código de `origin/main`.
  - **El punto de un rodeo, a donde el camino entra en su calle o sale de ella** (`enrutar.mjs`, `RODEO_EN_SU_CALLE`, solo Huelva): un punto de franja se pone en el vértice de su calle más cercano al anterior; si el par es un rodeo (más de 300 m y más del doble de la recta) y el camino empieza (o acaba) recorriendo la calle del punto, el punto pasa, por su calle, al nodo donde el camino la deja (o entra en ella), si así el par deja de ser rodeo y el de al lado no pasa a serlo. 8 puntos: «Mora Claros» (Vera Cruz y Oración y La Santa Cruz, cruz), «Rafael López» (El Nazareno, cruz y palio), «Palos» y «Palos/Palmera» (Los Estudiantes, Las Tres Caídas, Los Mutilados y La Fe). Rodeos: de 9 a 1. La hora y la calle son las mismas; cambia en qué parte de la calle va el punto.
  - **El punto en la arista** (`enrutar.mjs`, `EN_LA_ARISTA`, solo Huelva): si el dibujo llega a un punto por un nodo y sale por el mismo nodo, y el punto está en la arista siguiente (o en la anterior), se quita la vuelta; si es «estimado» y cae dentro de una manzana (una interpolación en recta), pasa a ese nodo. «Sta. Angela» (La Esperanza, cruz, 20 m) y «Virgen del Amor» (Las Tres Caídas, cruz, que no está en OSM).
  - **Las Tres Caídas, sin el segundo «Juan Niño»** (`huelva-2026-consejo.json`, «quitar»; en `itinerarios-2026.json` cambia solo esa entrada, igual que la da `unir.mjs`): «El Llamador» pone Juan Niño a las 23:30 y otra vez a la 01:00 en la cruz (00:30 y 01:30 en el palio), después de Ismael Serrano. El Consejo (p. 10) dice «Juan Niño, Pasaje García Sarmiento, Ismael Serrano, Virgen del Amor, Vicente Yáñez Pinzón, Pasaje Alonso de Palos»: pasa una vez (cuando el cortejo repite una calle, la escribe dos veces). Con esa celda, la cruz volvía 95 m por el Pasaje García Sarmiento (una vuelta que los medidores no veían, con un punto estimado en medio) y el palio iba y venía en recta (espolones de 40 y 20 m). Se quitan las dos celdas, como «Plaza Niña» en El Resucitado; ninguna lleva una hora del Consejo.
  - **`LUGARES_HERMANDAD`**, con el itinerario del Consejo: La Buena Muerte, «Palos/Tres Agosto» en la esquina de las dos calles (el nodo de las vías 65372784 y 83016260; antes iba «estimado», en la recta hacia el templo: un espolón de 30 m y 152 m fuera de las calles entre la cruz y el paso). El Resucitado, paso: «María Auxiliadora», llegando por la calle desde Baleares (antes llegaba y volvía por Canarias: 25 m); «San Sebastián», donde entra desde Fray Juan Pérez, y la «Plaza Merced», por Vázquez Limón (antes caía en la otra punta de San Sebastián y los dos pares iban en recta, 265 y 744 m, con un espolón oculto de 20 m en Menéndez Pidal). Ahora el paso va por Fray Junípero Serra, Fray Juan Pérez, San Sebastián, los Litri, Jesús de la Pasión, San Pedro, Daoiz, La Palma, Ginés Martín y Vázquez Limón: de 816 a 256 m fuera de las calles.
- **Probado y descartado**:
  - «María Auxiliadora» con una sola esquina en `llega_por`: el camino seguía siendo más corto por Canarias, con una ida y vuelta de 70 m por calles que el itinerario no nombra, y los dos pares iban en recta (272 m más fuera de las calles).
  - «San Sebastián» sin la «Plaza Merced»: cumple lo mismo, pero el camino iba por San Andrés, Alonso Barba, Plácido Bañuelos, el Paseo de Buenos Aires y Jesús Hermida, que el itinerario no nombra.
  - Quitar «Juan Niño» sin la regla del punto estimado: un espolón nuevo de 25 m en «Virgen del Amor» (el dibujo entraba y salía por el Pasaje B de Pío XII).
  - El Calvario, saliendo por Jesús del Calvario, Tendaleras, Carmen, Avenida de Portugal, Béjar y Gravina (el Consejo) con `llega_por`: Carmen y parte de Tendaleras están «en obras» en OSM, no hay camino andable, y el dibujo daba la vuelta por Luca de Tena, Rascón, Bocas y Jesús Nazareno (773 m, un rodeo). Se deja como estaba.
  - El Prado, paso, de El Granado a Alanís de la Sierra por la vuelta a la manzana del Consejo (Sanlúcar de Guadiana, Antonio Machado, Villablanca, Escacena del Campo y Sanlúcar otra vez): es un rodeo de 720 m (recta 156). Se deja por Cabezas Rubias.
- **Medido contra lo publicado** (`git show origin/main:site/data/recorridos/huelva.json`; `criterios.cjs`, `medir.cjs`, `espolon-oculto.cjs` y `espolones-largo.cjs`; con la caché de `callejero-extra-huelva.mjs` y, entre paréntesis, con la red solo con nombre):
  - Fuera de las calles: de 10.852 a 3.476 m (de 10.952 a 3.872); la rama, al empezar: 4.656 (5.052). Ningún tramo ya publicado tiene más, salvo el palio de El Perdón con la red solo con nombre (abajo).
  - Rodeos nuevos: de 9 a 1. Espolones nuevos de 20 m o más, cruzando los pares de 0 m: de 9 (405 m) a 2 (230 m), los dos del Santuario de la Cinta. Ninguno oculto.
  - Vueltas por donde ya pasó en todo el tramo, no solo entre pares seguidos (`vueltas.cjs`, nuevo: trozos de 20 m o más que el dibujo repite): ninguna ida y vuelta inmediata nueva que no diga el itinerario (la de la Carretera de La Cinta es la del Santuario). **Corregido** en la entrada de arriba (ronda 4): las de La Fuente se escapaban, y la de la Carretera de La Cinta no era la del Santuario. Las repeticiones lejanas, horas después, van abajo.
  - Plano compilado (`data/calle/huelva.json`): paradas de 30 min o más, 41 antes y después; ninguna hora hacia atrás; las 158 horas del Consejo, en su celda (y las 159 horas exactas, las mismas que antes de unir). `data/calle` de las otras siete capitales, idéntico.
  - Fidelidad (no es criterio): por calles que el itinerario no nombra, de 16.310 a 16.650 m: las rectas del palio de Las Tres Caídas y de La Buena Muerte pasan a ir por calles (Pío XII, Argantonio, Arcipreste Manuel González García).
- **Lo que queda, caso a caso, para Pablo** (dibujos del antes y el después en la carpeta de trabajo, no en el repositorio):
  - **La Santa Cruz, paso: un rodeo de 387 m** (recta 147) de la salida (19:20) a La Placeta (20:00), por Méndez Núñez, Mora Claros, Cardenal Albornoz y José Nogales: es su itinerario oficial, calle a calle, y «El Llamador» no da ninguna celda entre medias. Quitarlo exigiría inventar un punto. En lo publicado no había rodeo porque la carrera oficial caía en la Plaza de las Monjas, 220 m al este de donde empieza.
  - **El Perdón, Santuario de la Cinta: espolones de 125 m (cruz) y 105 m (palio)**: el Consejo dice «Obispo García La Higuera, Santuario de la Cinta, Obispo García La Higuera». **Corregido** en la entrada de arriba (ronda 4): iban por la Carretera de La Cinta, no por esa calle; ya no están.
  - **El Perdón, palio, fuera de las calles**: 128 m con la caché (172 en lo publicado), pero 204 m si se mide con la red solo con nombre, porque sale y entra por la explanada del templo (Plaza Cristo del Perdón), que en OSM son vías sin nombre.
  - **Repeticiones lejanas** (no son una ida y vuelta, pero el dibujo pasa dos veces por la misma calle sin que lo diga el itinerario): El Calvario sale a las 21:00 y vuelve a las 00:00 por Rascón (150 m; su salida oficial va por Carmen, «en obras» en OSM); El Prado, paso, baja a las 20:30 por Cabezas Rubias, la calle por la que vuelve a las 23:30 (100 m); El Perdón sale y vuelve por Nicaragua, Argentina y Diego Morón (175 m), las calles de OSM junto a la Avenida Virgen de los Dolores del Perdón, que no tiene nombre en OSM y que el Consejo nombra a la salida y a la vuelta; La Borriquita, palio, 20 m de Palos (Tres de Agosto no llega a la Plaza de Quintero Báez en OSM); El Resucitado, paso, 20 m en recta junto al templo (la Plaza de los Descubridores, que el Consejo nombra dos veces).
- **Comprobado**: compilación con 12.143 páginas (`news.json`, agenda y `cambios-bandas.json` sin cambios); red de seguridad con 0 (erCuñao 312 de 312, juegos 16.626 sin fallos, prueba de humo); `comprobar-origen`: `portal.json` coincide; `geocodificar.mjs` y `enrutar.mjs` de las ocho capitales con el código final y con el de `origin/main`: solo cambia Huelva.

## 2026-12-01 · Huelva, plano: unión con lo publicado, La Placeta sin idas y vueltas ocultas, rotondas sin nombre, La Salud en su barrio y el camino por las calles del itinerario entre cada dos puntos (Pablo: «B»; rama `recorridos-30nov`, revisión de mapas del 1-dic, ronda 3: NO APTO)
- **Unión con `origin/main`** (c233afd4: Sevilla, portada, `/app/v1/` y protección), con `git merge`:
  - Choques: `DECISIONS.md` (van todas las entradas, las de la rama encima); `geocodificar.mjs` (`situar()` recibe el tramo, de main, y `situarTramos()` el itinerario oficial, de la rama); `unir.mjs` (Huelva del Consejo, de la rama, y la Nómina de vísperas de Sevilla, de main; `horas_fuente` y `consejo` de las dos). `build.mjs`, `calle.js` y los archivos generados se unieron sin choque.
  - Regenerado: `unir.mjs` da lo mismo que la unión (las 3 de siempre aparte: El Resucitado de Jaén, El Perdón y Humillación y Piedad de Cádiz; `sin_emparejar` ya difería antes en la rama: 28 escritas, 30 generadas). `comprobar-origen`: `portal.json` coincide. `geocodificar.mjs` + `enrutar.mjs`: con el código final y con el de main, Almería, Cádiz, Córdoba, Granada, Jaén, Málaga y Sevilla salen iguales; solo cambia Huelva. (Sevilla regenerada trae la salida del Amparo, que main deja fuera a propósito: se deja el archivo publicado.)
  - El arreglo común de la rama (la franja ya no empuja la hora oficial, `build.mjs`, 30-nov) cambia el plano compilado de Jaén (11 hermandades) y Sevilla (3); ningún vértice se mueve, solo las horas. Medido contra la compilación de main: Jaén, horas oficiales no respetadas de 21 a 1, saltos (150 m en 0 min) de 116 a 24, minutos parados de 875 a 865 y paradas de 30 min o más de 25 a 23; Sevilla (La Paz, San Benito y Santa Cruz), saltos de 9 a 0. Lo único que crece: la parada más larga de La Amargura (60 a 80 min) y de El Cautivo de Jaén (90 a 105 min), porque su hora oficial (TEMPLO 22:10 y Soriano 20:15) ya no se empuja media hora; los datos de Jaén vienen mal leídos (rama `jaen-resucitado-1dic`). Se deja para todas: es a mejor en horas y saltos.
- **Elegido** (cada cambio probado por separado contra el anterior con los criterios: ningún tramo con más metros fuera de las calles, ningún espolón de 20 m o más ni rodeo nuevo, y alguno mejor):
  - **La Placeta** (bloqueante 1): «Plus Ultra», la celda que sigue a «C. OFICIAL» en la cruz de Los Estudiantes y el palio de La Esperanza, cae en el mismo nodo de La Placeta, y su par volvía por Bocas, Rascón, Hernán Cortés y Vázquez López (330 y 185 m que los medidores no veían). `enrutar.mjs` prefiere las calles de la carrera también en los pares que salen de una calle de la carrera justo después de «C. OFICIAL». Ahora van por Plus Ultra, Concepción y las Monjas; la cruz de Los Estudiantes va de 21:00 a 21:20 por Plus Ultra, Concepción, Espronceda y las Monjas, por delante del palio (115 a 246 m).
  - **La Salud sale de su parroquia** (`rutas/sedes-huelva-correcciones.json`): la ficha del Consejo la pone en la Parroquia de San Francisco de Asís, barriada de Pérez Cubillas; la sede que tenía era la San Francisco del centro (way 328395530), a 2 km, emparejada por las palabras del nombre. La parroquia no está en OSM: el templo queda sin punto (en el plano de sedes deja de salir, mal puesto) y la salida y la entrada se estiman en su barrio. Quita la ida y vuelta de Río Guadalquivir (155 m) y 650 m fuera de las calles. `sedes/huelva.json` se regenera: cambian también tres textos de «falta» (el nombre del templo de `portal.json`).
  - **El camino, por las calles del itinerario que hay entre los dos puntos** (`enrutar.mjs`, solo con itinerario oficial): cada punto se empareja en orden con su calle del Consejo (el emparejamiento que casa más puntos; también por el `alt_name` de OSM: «Plaza Niña» es la Plaza de Isabel la Católica, y «Santuario Cinta», «Santuario de la Cinta», por sus palabras), y solo esas calles cuentan 0,7. Antes valía cualquier calle del itinerario, también las de la vuelta. El Prendimiento (cruz) iba por Navarra, Pérez Galdós y Menéndez Pelayo y ahora va por Cristóbal Colón (menor de la ronda 3; 120 a 36 m fuera). Quita los espolones de Federico Molina (El Prado, paso, 90 m, y 532 m de rectas), Madreana (Pasión, 40 m), Berdigón (Los Judíos, 55 m) y Puerto/C. Albornoz (El Santo Entierro, 30 m).
  - **El recorte** (el punto va al nodo donde el dibujo da la vuelta): también los puntos de franja repetidos en el mismo sitio (Federico Molina en La Fe, 40 m; Rascón en El Silencio, 25 m) y los estimados desde 5 m (Cristo Redención, 25 m dos veces); las vías sin nombre no cuentan como otra calle; y no se recorta la ida y vuelta que dice el itinerario («Obispo García La Higuera, Santuario de la Cinta, Obispo García La Higuera»). En el núcleo de los nombres, «Av.» se quita como «Avda.».
  - **`callejero-extra-huelva.mjs`** (nuevo, como el de Sevilla; `TESTIGOS` en `geocodificar.mjs`): añade a la caché las 198 rotondas sin nombre de la caja de la ciudad y 15 vías sueltas, cada grupo probado aparte: la Plaza de Isabel la Católica (La Misericordia, 35 m de espolón), Adoratrices (El Resucitado), Pérez Cubillas (La Salud: un rodeo menos y 88 m menos fuera), la Cuesta de las Tres Caídas (Los Mutilados, 45 m de espolón) y la explanada del templo de El Perdón (76 m menos fuera en cada tramo). Con las rotondas, La Fe pasa de 436 y 488 m fuera de las calles a 0, y El Perdón une el Santuario de la Cinta con Río de la Plata.
  - **La Esperanza, palio** (`LUGARES_HERMANDAD`): «Rascón», llegando por el cruce de San Cristóbal con Alfonso XII, como el Consejo («Plaza Isabel la Católica, San Cristóbal, Alfonso XII, La Paz»). Quita la vuelta por Esperanza Coronada (125 m).
  - **El Calvario** (`sedeEstimada`, menor de la ronda 3): la carrera oficial no es candidata a calle junto al templo; sin candidata, la salida toma la estimación de la entrada (Luca de Tena). Antes salía de La Placeta y entraba 290 m más allá.
  - **Alias «Palacio» → Calle Palacios**: vuelto a probar con el dibujo nuevo; el paso de El Silencio pasa de 80 a 36 m fuera y nada empeora.
- **Probado y descartado**:
  - Castigar la vuelta por el camino del par anterior (×2 o ×3): quitaba espolones, pero inventaba vueltas a la manzana (El Resucitado por Jesús Hermida y Paseo de Buenos Aires) y rodeos (El Cautivo, 552 m).
  - Castigar las calles del itinerario ya pasadas: cambiaba 29 pares, con un rodeo de 415 m y 228 m más fuera en la cruz de El Prado.
  - Preferencia 0,5 en vez de 0,7: espolones nuevos en la Plaza Niña de Las Tres Caídas (30 m) y en Cristóbal Colón (El Prendimiento, 80 m).
  - Todas las vías sin nombre (4.638): 26 espolones nuevos, sobre todo por aceras y pasos de cebra. Las que no son aceras (1.899): 22. El resto de calzadas sin nombre (321): no cambian nada. Las de La Fe en Pío XII: dos rodeos de más de 1.200 m. Las aceras de El Prado: no cambian su dibujo (el punto de «Av. Federico Molina» está lejos de los soportales).
  - Dejar en recta el par de un espolón en un punto estimado: 264 m más fuera de las calles por quitar 25 m (Cristo Redención); mejor el recorte. Unir los pares de 0 m en la regla de las rectas (`ESPOLON_FUERA_ITINERARIO`): no cambia nada.
  - Dejar en recta un camino de 350 m o más por calles que el itinerario no nombra: solo tocaba El Prado, y sus dos rectas hacen un espolón de 90 m.
  - Los otros cuatro alias quitados el 30-nov, otra vez: «Sta. Angela» (espolón de 50 m en Miguel Redondo, cruz y palio de La Esperanza), «Palos/Tres Agosto» (100 y 90 m en la Plaza de la Constitución), «Cristo Tres Caídas» (rodeo de 748 m) y «Rodrigo Triana» (105 m).
- **Medido contra lo publicado** (`git show origin/main:site/data/recorridos/huelva.json`, con la caché de `callejero-extra-huelva.mjs`; `medir.cjs` y `espolon-oculto.cjs` de los auditores):
  - Fuera de las calles: de 10.852 a 4.656 m (la rama, antes de esta ronda: 7.588). Ningún tramo ya publicado tiene más; el palio de El Perdón pasa de 172 a 128 m (con la red sin las vías sin nombre, 204: la explanada de su templo cuenta como fuera).
  - Espolones nuevos de 20 m o más, contando los ocultos tras un par de 0 m: de 19 (1.270 m) a 9 (405 m). Rodeos nuevos: 9, los mismos.
  - Plano compilado (`data/calle/huelva.json`): paradas de 30 min o más de 47 a 41, carreras de más de 60 m/min de 3 a 0, ninguna hora oficial movida.
  - La lista de excepción de la ronda 2 (entrada de abajo) ya no vale: la sustituye esta.
- **Lo que queda, caso a caso** (dibujos del antes y el después en la carpeta de trabajo, no en el repositorio):
  - Los 9 rodeos van por calles del itinerario oficial y en su orden; no se pueden quitar sin inventar un punto. Mora Claros → Puerto o Cardenal Albornoz → José Nogales → La Placeta (Vera Cruz y Oración, 373 m; La Santa Cruz, 341 y 387 m), Rafael López → Puerto → Isabel II → José Nogales (El Nazareno, 437 m dos veces) y Palos → Plaza de Quintero Báez → Cuesta de las Tres Caídas (Los Estudiantes, Las Tres Caídas, Los Mutilados y La Fe, 316 m). La recta mide de 105 a 214 m porque el punto de franja está en la calle y el cortejo da la vuelta a la manzana para entrar en La Placeta.
  - Espolones que dice el itinerario: Santuario de la Cinta, en la cruz (125 m) y el palio (105 m) de El Perdón.
  - Juan Niño (40 m) e Ismael Serrano (20 m), palio de Las Tres Caídas: «El Llamador» pone Juan Niño dos veces (cruz y palio) y el Consejo una; el tramo tiene 800 m menos fuera de las calles que lo publicado.
  - Pequeños, sin arreglo sin inventar: Plaza de la Constitución (La Buena Muerte, cruz, 30 m; el punto siguiente, «Palos/Tres Agosto», es estimado), María Auxiliadora (El Resucitado, paso, 25 m, por Canarias), Menéndez Pidal (El Resucitado, 20 m, tras la Plaza de la Merced a 0 m), «Sta. Angela» (La Esperanza, cruz, 20 m, estimado) y Tendaleras (El Nazareno, cruz, 20 m: parte de la calle está «en obras» en OSM y no entra en la red).
  - Fidelidad (no es criterio): El Prado (paso) va ahora por Cerro del Andévalo, Zufre, Beas, Galaroza y Paulino González Mora (800 m por calles que su itinerario no nombra), donde antes iba en recta; su punto «Av. Federico Molina» (23:00) cae en el vértice de la avenida más cercano al anterior, lejos de los soportales de Juan Cerrejón. En total, los metros por calles que el itinerario no nombra bajan de 19.510 a 16.310.
- **Comprobado**: dos compilaciones (12.143 páginas; `news.json`, agenda y `cambios-bandas.json` sin cambios); red de seguridad con 0 (erCuñao 312 de 312, juegos 16.626 sin fallos, prueba de humo); `site/eventos.mjs`, todo OK; las 765 celdas de Huelva (fila, lugar y hora) iguales que en la rama y las 158 horas del Consejo en su sitio; plano en modo «semana-santa», Chromium y WebKit a 390 px (Los Estudiantes, La Esperanza, Vera Cruz y Oración, La Salud, El Perdón, Pino Montano y La Borriquilla de Jaén): fichas y etiquetas bien, sin errores (WebKit solo avisa de «interactive-widget»). Sin probar en un iPhone de verdad.

## 2026-11-30 · Huelva, plano: «Palos» otra vez, carrera oficial en La Placeta y el dibujo por las calles del itinerario oficial (revisión del 1-dic, ronda 2; rama `recorridos-30nov`)
- **Qué estaba mal** (auditor de mapas, NO APTO):
  1. Sin el alias «Palos», el geocodificador casaba «Palos» por nombre parcial con el Pasaje Alonso de Palos, junto a Pío XII. Está a 1,16 km de la calle Palos que nombra el itinerario oficial, y la cruz de Los Estudiantes iba 1.470 m por calles que el itinerario no nombra y volvía 380 m.
  2. La lista de la excepción de la ronda 1 no era fiel. Había 41 espolones nuevos que sumaban 3.910 m, y solo 15 estaban en la carrera oficial. Los mayores iban por calles que el itinerario no nombra: Federico Molina en el Prado, 405 m; Av. Santa Marta en El Cautivo, 225 y 130 m; San José en Pasión, 190 m; San Sebastián en El Resucitado, 140 m.
- **«Palos» vuelve** (`alias-calles-huelva.json`, Calle Palos de la Frontera):
  - Se quitó el 30-nov por un rodeo de 316 m. Pero ese rodeo va por Palos, la Plaza de Quintero Báez y la Cuesta de las Tres Caídas, que es lo que dice el itinerario. Sin el alias, el punto se iba a 1,16 km.
  - Cambian tres tramos: la cruz de Los Estudiantes, la cruz de La Borriquita y el paso de El Prendimiento.
  - La cruz de Los Estudiantes ya no se aleja del palio (medido a 390 px, en modo «semana-santa»). De 21:30 a 22:30 va a 429, 317, 224, 40 y 226 m. Antes, de 21:30 a 22:00, iba a 340, 1.007 y 1.555 m.
  - Descartado, por ahora, que el geocodificador rechace un nombre parcial que cae a más de 500 m de la recta entre sus vecinos (lo propone el auditor). Con el alias, ningún punto de Huelva casa ya así de lejos. Además, esa regla es común: cambiaría las demás capitales, y no se ha medido en ellas.
- **La carrera oficial empieza en La Placeta** (`geocodificar.mjs`, FIJOS y LUGARES de Huelva):
  - La hora de «C. OFICIAL» es la de entrada en La Placeta (según el Consejo y `portal.json`), pero el punto caía en la Plaza de las Monjas, unos 220 m al este.
  - OSM no tiene ningún sitio llamado así. Es el cruce de Plus Ultra, Bocas y Gravina (nodo compartido por las vías 82921165, 83016259 y 83016266), a 11 m de donde acaba José Nogales. Son las cuatro calles que el Consejo pone junto a «La Placeta»: «José Nogales, Placeta, Plus Ultra», «Rascón, Las Bocas, La Placeta» y «Gravina, La Placeta».
  - «Placeta» (palio de La Lanzada) deja de ser estimado.
  - Desaparecen las idas y vueltas Monjas → Placeta → Monjas: Plus Ultra, 270 y 175 m; Rascón/Bocas, 200 m dos veces; San José, 190 m.
- **El dibujo, por las calles del itinerario oficial** (`enrutar.mjs`, solo Huelva, con el texto de cada itinerario en `huelva-2026-consejo.json`):
  - El camino entre dos puntos prefiere las calles que nombra el itinerario oficial de la hermandad: sus metros cuentan 0,7 veces.
    - En el par que sale de «C. OFICIAL» cuentan también las calles de la carrera, que el itinerario no nombra. Son las que «El Llamador» pone justo después: Plaza de las Monjas (en 31 tramos), Espronceda y Concepción (en 4) y Plus Ultra (en 2).
    - Solo en ese par. En los demás, el atajo por la carrera (Méndez Núñez y Plus Ultra) le ganaba al itinerario (Isabel II y José Nogales).
  - El par que llega a «C. OFICIAL» pasa por el extremo norte de José Nogales (nodo de las vías 99818882, 99818890 y 137822211) cuando el itinerario pone «José Nogales, La Placeta». Así, La Redención, El Nazareno, La Santa Cruz y Vera Cruz y Oración llegan por Isabel II o Cardenal Albornoz y José Nogales, como dice el Consejo. Ya no vuelven por Plus Ultra (de 100 a 110 m de ida y vuelta).
  - Un punto de franja que el dibujo pasaba de largo en su propia calle va al nodo donde el dibujo da la vuelta (13 puntos). La Av. Santa Marta de El Cautivo queda en la esquina por la que se sigue hacia Adoratrices, y desaparecen también sus dos rodeos (552 y 312 m).
  - Si un punto tiene una ida y vuelta de 50 m o más por calles que el itinerario no nombra, sus dos pares se dejan en recta. Son cuatro casos:
    - Federico Molina, en el Prado: la avenida de OSM no se une con los soportales de Juan Cerrejón en la caché, que solo tiene vías con nombre.
    - San Sebastián, en El Resucitado: el dibujo iba por Magallanes.
    - Ismael Serrano, en Las Tres Caídas: iba por el Pasaje García Xalmiento.
    - Río Salado, en La Salud.
    - Con menos de 50 m no se aplica: dos rectas de cientos de metros dibujarían peor que el espolón. El de 25 m de María Auxiliadora se cambiaba por 644 m en recta.
  - El rodeo de un punto estimado (regla de la ronda 1) se mide ahora con el largo del dibujo, contando los trozos del punto a la red, como lo mide el criterio. Pasan a ir en recta:
    - Parque A. Sánchez → José María Patiño (palio de Los Mutilados): 301 m por Guillermo Poole de Arco, que el itinerario no nombra.
    - Alto Cuesta → Federico Mayo (cruz de Las Tres Caídas) y José M. Patiño → Av. Federico Mayo (cruz de Los Estudiantes), los dos desde un punto estimado.
    - A cambio, también la salida de El Perdón (cruz y palio) hasta la Av. Virgen de los Dolores, estimada.
- **La salida estimada** (`geocodificar.mjs`, `sedeEstimada`, solo Huelva):
  - Sin templo en OSM, la salida se estima ahora en la calle que el itinerario oficial pone antes, no en la del tramo que sale antes.
  - La Misericordia: Rábida («Templo, Pasaje Cristo de la Misericordia, Rábida…»), no Hernán Cortés, que va seis calles después. Con Hernán Cortés, el paso iba a Rábida y volvía (315 m).
  - Probado y descartado: elegir el tramo que llega antes a su primera calle. Arreglaba La Misericordia, pero ponía la salida de El Cautivo en Díaz del Castillo, y el dibujo iba al Pasaje del Cautivo y volvía (140 m).
- **Probado y descartado**:
  - Poner cada punto de franja en el vértice de su calle que deja menos camino entre el anterior y el siguiente. Quitaba 1.700 m fuera de las calles y el espolón de Santa Marta, pero creaba otros en los puntos de al lado: Murillo, 180 m; Plaza Constitución, 115 m dos veces; Tendaleras, 85 m. Los espolones nuevos pasaban de 3.345 a 3.730 m.
  - Preferir las calles de la carrera en todos los pares, no solo en el que sale de ella: aparecían idas y vueltas de 155 a 160 m en «C. OFICIAL» en 17 tramos.
- **Ningún otro sitio cambia**:
  - Las otras siete capitales salen iguales byte a byte con los scripts de antes y de ahora (regeneradas en una copia aparte; Sevilla no se ha tocado en la rama).
  - `huelva.json` se regenera igual byte a byte con `geocodificar.mjs huelva` y `enrutar.mjs huelva`, solo con la caché.
- **Medido contra lo publicado** (`medir.cjs` del auditor, y el largo real de cada espolón, en pasos de 5 m, con `espolones-largo.cjs`):
  - Fuera de las calles: de 10.952 a 7.844 m. Al empezar la ronda eran 6.092 m; los 1.752 m de más son las rectas nuevas.
  - Espolones de 20 m o más: de 62 (10.055 m) a 19 (990 m).
  - Espolones nuevos: de 41 (3.910 m) a 14 (670 m).
  - Rodeos: de 21 a 9.
- **Lo que queda y no cumple el criterio**, con su largo real y sus calles, para que la coordinación (o Pablo) lo acepte o no:
  - 9 rodeos. Todos van por calles que nombra el itinerario oficial, y en su orden:
    - «Palos» o «Palos/Palmera» → Cuesta Tres Caídas o Argantonio: 316 m (recta, 127). Va por Palos de la Frontera (155 m), la Plaza de Quintero Báez (55 m) y la Cuesta de las Tres Caídas (120 m). Son la cruz de Los Estudiantes y los palios de Las Tres Caídas, Los Mutilados y La Fe. El Consejo dice: «Palos, Plaza Quintero Báez, Cristo de las Tres Caídas».
    - Llegada a La Placeta por José Nogales, Vera Cruz y Oración (cruz): de Mora Claros a C. OFICIAL, 373 m (recta, 105). Va por Mora Claros, Puerto, Isabel II, Cardenal Albornoz (10 m) y José Nogales; el Consejo dice «Mora Claros, Puerto, Isabel II, José Nogales, La Placeta». Es el único de los nueve en un tramo ya publicado, que antes iba de Mora Claros a las Monjas por Concepción, fuera de su itinerario.
    - Llegada a La Placeta por José Nogales, La Santa Cruz: la cruz, 341 m (recta, 105), y el paso desde la salida, 387 m (recta, 147). Va por Méndez Núñez, Mora Claros, Cardenal Albornoz y José Nogales; el Consejo dice «Méndez Núñez, Mora Claros, Cardenal Albornoz, José Nogales, La Placeta».
    - Llegada a La Placeta por José Nogales, El Nazareno (cruz y palio): de Rafael López a C. OFICIAL, 437 m (recta, 214). Va por Rafael López, Puerto, Isabel II y José Nogales; el Consejo dice «Rafael López, Puerto, Isabel II, José Nogales, La Placeta».
  - 14 espolones nuevos (670 m).
    - Por calles del itinerario:
      - La Salud, paso, Río Guadalquivir: 155 m por Río Chanza y Río Piedras. El templo es la iglesia de San Francisco del centro, a 2 km; ya pasaba.
      - La Esperanza, palio, Plaza Niña: 125 m por Esperanza Coronada. La salida es estimada.
      - Los Mutilados, palio, Cuesta Tres Caídas: 45 m por la Plaza de Quintero Báez.
      - Los Estudiantes, cruz, Av. Federico Mayo: 40 m, al llegar al templo.
      - El Nazareno, cruz, Tendaleras: 20 m, fuera de las calles.
    - Con algún trozo que el itinerario no nombra:
      - El Prado, paso, Av. Federico Molina: 90 m. No va por ninguna calle: son las dos rectas, que salen casi en la misma dirección. La recta pisa Paulino González Mora y Zufre.
      - Los otros, todos de 40 m o menos:
        - Pasión, palio, Madreana (estimado): 40 m.
        - La Buena Muerte, cruz, Plaza Constitución: 30 m (10 de ellos por San Francisco).
        - El Santo Entierro, cruz, Puerto/C. Albornoz (estimado): 30 m por Ciudad de Aracena.
        - La Redención, cruz y paso, Cristo Redención (estimado): 25 m por Villa Mundaka.
        - El Resucitado, paso, María Auxiliadora: 25 m por Canarias.
        - Las Tres Caídas, palio, Ismael Serrano: 20 m (15 de ellos por García Alonso).
        - La Esperanza, cruz y palio, Sta. Angela (estimado) y Plaza Constitución: 20 m por San Francisco.
  - Fuera de las calles, en tramos ya publicados: el palio de El Perdón pasa de 172 a 452 m (en la ronda 1, 392 m). Es la explanada del santuario, la Av. Virgen de los Dolores, que no está en OSM, y ahora también la recta de la salida hasta ella. Los demás tramos publicados tienen menos metros fuera que antes.
  - Los tramos nuevos con más metros fuera son el paso de El Resucitado, 832 m (las dos rectas de San Sebastián), y el paso del Prado, 532 m (las de Federico Molina). En el plano, una recta de más de 150 m se ve como tramo estimado.
- **Ficha del plano** (`site/assets/calle.js`, menores de la revisión):
  - Con cruz de guía, la fila de la salida del paso dice «Salida del palio» (o «del paso»). A las 18:40, la ficha de Vera Cruz y Oración decía «Sale a las 19:10 de su templo» y debajo «19:55 Salida».
  - La ficha ya no dice «Ahora, aproximadamente, por Salida»: dice «Saliendo de su templo», como la lista (las dos usan la misma función, `porDonde`).
  - Probado en Chromium y WebKit a 390 px, a las 18:40, 19:30 y 20:00.
- **Visto y no tocado**:
  - Las paradas largas en Huelva (30 min o más sin moverse 10 m), aunque bajan con La Placeta: 47 con mi medida, frente a 66 al acabar la ronda 1. En las otras siete capitales, `data/calle` sale igual que al acabar la ronda 1.
  - El Cautivo de Jaén, 45 min parado en Soriano.
  - Los 4 puntos de Sevilla que cambian al compilar por la regla de la franja: hay que volver a medirlos después de unir con `sevilla-30nov`.
- **Aviso para la coordinación**: pasar `unir.mjs` entero cambia también El Resucitado de Jaén y, en Cádiz, El Perdón y Humillación y Piedad en `itinerarios-2026.json`. Esta rama solo ha tomado las entradas de Huelva.

## 2026-11-30 · Huelva: las horas, del Consejo (fuente oficial); erCuñao y el plano, arreglos de la revisión (ronda 1, hecha el 1-dic; rama `recorridos-30nov`)
- **Qué estaba mal** (auditor-datos y auditor-mapas, NO APTO): todas las horas de Huelva salían solo de «El Llamador» (Canal Sur Radio). El Consejo de Hermandades y Cofradías de Huelva publica su «Horario e Itinerario Oficial 2026» (`https://consejohermandadeshuelva.es/wp-content/uploads/2026/03/Horario-e-itinerario-2026.pdf`, 24 páginas), con la salida, la entrada y la salida de la carrera oficial y la entrada en el templo de la cruz de guía y del último paso. En cinco celdas las dos fuentes no coincidían, y vale la oficial. Las seis «por confirmar» tenían hora oficial, y erCuñao daba en ellas la salida del palio como la de la cofradía («El Cautivo sale a las 16:10»).
- **Las horas del Consejo** (`tools/itinerarios/huelva-2026-consejo.json`, nuevo): leídas con la capa de texto del PDF (PyMuPDF) y cotejadas a ojo con las páginas renderizadas (p. 8, 9 y 12, las de tabla descolocada en el texto). Lleva también el texto de cada itinerario oficial.
  - `unir.mjs` pone sus horas en las celdas «Salida», «C. OFICIAL» y «Templo» de «El Llamador» (la cruz de guía, con las de la cruz; el palio o el paso, con las del último paso). «El Llamador» se queda para las calles de cada media hora. En `itinerarios-2026.json`, cada hermandad lleva en «consejo» lo que cambia y en «horas_fuente» la página del Consejo. La fuente de los recorridos de Huelva pasa a ser «Horario oficial 2026 del Consejo de Hermandades y Cofradías de Huelva y, para las calles, el programa «El Llamador» de Canal Sur Radio».
  - Cambian 5 horas que no coincidían: La Borriquita, entrada del palio, de 22:15 a 22:30; La Sagrada Cena, entrada de la cruz, de 23:20 a 23:30; El Cautivo, entradas, de 00:50 a 01:05 (cruz) y de 01:35 a 01:50 (palio); La Victoria, salida del palio, de 17:15 a 17:05.
  - Se ponen 25 que «El Llamador» solo daba en la fila de media hora: las seis salidas «por confirmar» (Los Estudiantes 18:00, El Santo Entierro 19:30, El Cautivo 15:30, El Calvario 21:00, El Nazareno 04:00, El Resucitado 08:00), la del Prado (18:00) y 18 más de carrera oficial y entrada (El Perdón, entrada del palio 02:30; Pasión, 00:30 y 01:30; La Misericordia, salida del paso 20:00…). Las otras 128 celdas con hora coincidían.
  - El paso de El Resucitado ya no pasa por la «Plaza Niña» (fila de las 11:00): el itinerario oficial (p. 20) va de San Sebastián a la Plaza de la Merced por los Litris, San Pedro, La Palma y Vázquez Limón. La «Plaza Niña» (las Hermanas de la Cruz, junto a la Plaza de Isabel la Católica) queda a más de 1 km. Se quita la celda en `unir.mjs` («quitar» en el archivo del Consejo), no en la copia de «El Llamador».
  - Cotejadas también las calles: de 610 sitios de «El Llamador», 156 no están escritos igual en el texto del Consejo, casi todos por sinónimos (Gran Vía, Plaza Monjas, Plaza Constitución, Plaza Niña). Solo la «Plaza Niña» de El Resucitado contradice el itinerario. Quedan sin aclarar Río de la Plata y Nicaragua (El Perdón, junto a San Bartolomé de la Torre), Cartagenera (cruz del Prado), y La Fuente y Rodrigo Triana (Los Mutilados), que el Consejo no nombra: se dejan.
- **La ficha** (`tools/sources/orden-paso.json`): Huelva entra con su orden oficial de paso, su hora de salida (la de la cruz de guía) y su hora de carrera oficial (entrada de la cruz en La Placeta), con la fuente del Consejo. Se usa este archivo, como en Sevilla y Málaga, y no otro camino en `build-data.js`.
  - En `portal.json` solo cambian las 28 de Huelva: las seis «por confirmar» tienen hora; las demás conservan la suya, y su «hora_fuente» pasa a ser el Consejo (también el Prado y La Bendición, que venían de dos periódicos: coinciden). Todas llevan «hora_carrera» y «lugar_carrera» (La Placeta), menos las vísperas y El Resucitado, que no tienen carrera oficial.
  - El orden de paso cambia en dos jornadas: Lunes Santo, Las Tres Caídas (carrera a las 20:35) antes que El Calvario (21:20); Viernes Santo, El Descendimiento (20:00) antes que La Fe (20:35).
  - Descartado poner la «Salida de Carrera Oficial» como punto del plano: «El Llamador» no tiene esa celda y habría que inventar dónde cae.
  - Sin resolver: el Consejo da a El Resucitado «Plaza Rogelio Buendía» a las 11:30 y 11:45, a la hora en que «El Llamador» lo pone en la Plaza de la Merced; la Plaza de Rogelio Buendía de OSM está a 2 km y no sale en el itinerario oficial. No se pone.
- **erCuñao** (`site/assets/cunao.js`):
  - Sin hora de la cruz de guía, la primera hora de un itinerario con tramo «palio» o «paso» ya no se da como la salida de la hermandad: dice que la de la cruz no la tiene y que el palio sale a tal hora. Lo mismo en la recogida, la carrera, las listas por hora y el orden de paso («hora por confirmar»). Hoy no hay ningún caso (todas las de Huelva tienen hora); la prueba T8 lo comprueba quitándole la hora al Cautivo.
  - En Huelva, la salida del palio es oficial: «El palio sale a las 17:05, según el horario oficial 2026 del Consejo…», sin «hacia» ni «(es una estimación)». En las demás capitales sigue igual.
  - «¿Por dónde pasa…?»: una hora aproximada que cae antes de la exacta anterior o después de la siguiente se lleva a esa exacta, con «≈» (`datosCunao` en `site/build.mjs`). Vera Cruz y Oración: «Concepción ≈ 00:10» y «Templo 00:10» (antes, «≈ 00:30»). Cambian también, al compilar y sin tocar sus datos, Jaén (19 puntos de 9 hermandades) y Sevilla (dos puntos: La Paz, Pl. Triunfo, de «≈ 20:00» a «≈ 20:14»; San Benito, Francos, de «≈ 22:00» a «≈ 22:04»).
  - Pruebas: de 308 a 312, todas bien. T5 (El Cautivo, 15:30), T6 (La Victoria, palio a las 17:05), T7 (Vera Cruz y Oración, sin «≈ 00:30») y T8 (sin hora de la cruz). Con el `cunao.js` de antes fallan T5, T6 y T8.
- **Plano:**
  - Con la cruz fuera y el palio dentro, la ficha dice «el palio sale a las…» (dato `pa` en `data/calle/<ciudad>.json`: 18 hermandades de Huelva, 6 de Jaén y 59 de Sevilla). Antes, «el paso» siempre. Probado en Chromium y WebKit a 390 px con una copia en modo «semana-santa»: El Cautivo a las 15:50, «La cruz de guía salió a las 15:30; el palio sale a las 16:10»; La Buena Muerte, «el paso». Sin errores.
  - Fuera los alias «Puerto/C. Albornoz» y «José M. Patiño». El primero dejaba el punto en la esquina de Cardenal Albornoz con Mora Claros, y El Santo Entierro entraba en la calle y salía por donde entró: un espolón de 50 m en la cruz y otro en el palio. Sin él no hay espolones, con 100 m más fuera de las calles. El segundo traía un espolón de 50 m en Argantonio (cruz de Los Estudiantes) sin ningún metro menos fuera.
  - Probado y descartado: fijar el punto en el extremo de Cardenal Albornoz con José Nogales (sin espolón, pero el dibujo va por La Palma y San José, no por Puerto); «Barrio Obrero» → «Calle G», como dice el Consejo (2 espolones y 2 rodeos más); quitar «Palos/Palmera» (372 m más fuera de las calles y los mismos rodeos) o «F Junipero Serra» (dos rodeos más); fijar la «Plaza Constitución» en la esquina de Pérez Carasa y Berdigón (8 espolones más).
  - `enrutar.mjs`, solo Huelva: un rodeo (más de 300 m y más del doble de la recta) que sale de un punto «estimado» o llega a él se deja en recta, porque el camino hasta un punto que no es de una calle conocida es inventado. Quita los siete rodeos de «Barrio Obrero» (La Sagrada Cena, La Salud y La Victoria) y el de Virgen de la Amargura (El Nazareno).
  - **Medido contra lo publicado** (`medir.cjs` del auditor de mapas, con la caché `osm-huelva.json`): de 24 tramos a 54; fuera de las calles, de 10.952 a 6.092 m; espolones de 20 m o más, de 62 a 49; rodeos, de 21 a 6; tramos estimados, de 103 a 72. Contra la rama antes de esta ronda: fuera, de 5.528 a 6.092 m (+564: las rectas que sustituyen a los rodeos y el punto de Cardenal Albornoz); espolones, de 58 a 49; rodeos, de 14 a 6.
  - **Lo que queda y no cumple el criterio**, para que lo acepte o no la coordinación (o Pablo). *Esta lista ya no vale: la revisión del 1-dic (ronda 2) vio que no era fiel. La buena es la de la entrada de la ronda 2, arriba.*
    - 6 rodeos. Los seis van por calles del itinerario oficial que hay entre sus dos puntos: El Cautivo (cruz y palio), Pasaje del Cautivo o Díaz del Castillo → Av. Santa Marta por Díaz del Castillo y Rubén Darío (552 y 312 m; el Consejo: «Díaz del Castillo, Rubén Darío, Remo, Virgen de Montemayor, Virgen de las Angustias, Avenida Santa Marta»); «Palos/Palmera» → Cuesta Tres Caídas o Argantonio por la Plaza de Quintero Báez (Los Mutilados, Las Tres Caídas y La Fe, 316 m; el Consejo: «Palos, Plaza Quintero Báez, Cristo de las Tres Caídas»); y Parque A. Sánchez → José María Patiño (Los Mutilados, 301 m, por la Cuesta y Guillermo Poole de Arco).
    - 39 espolones nuevos por posición (de 49), casi todos en las 11 hermandades que no estaban publicadas, y la mayoría en la carrera oficial (C. OFICIAL, Plus Ultra, Concepción, Rascón/Bocas, José Nogales, Puerto/Isabel II). En tramos ya publicados: El Silencio, paso, Plaza Constitución, 50 m (la plaza de OSM no está unida a Pérez Carasa, y el camino a Palacios vuelve por la Plaza de las Monjas); Las Tres Caídas, Federico Mayo, Espronceda e Ismael Serrano; La Salud, Río Salado; La Victoria, Rascón/Bocas; La Redención, Cristo Redención (20 m).
    - El Perdón, palio: de 172 a 392 m fuera de las calles. Lo publicado llevaba «Cinta» en la Avenida de la Cinta, a 700 m del santuario; ahora el punto está junto al santuario, y lo que queda fuera es su explanada y la Av. Virgen de los Dolores, que no está en OSM.
- **Visto y no tocado:** la sede de La Salud (`site/data/sedes/huelva.json`) es la iglesia de San Francisco del centro (OSM way 328395530), y su itinerario oficial empieza en la calle Río Guadalquivir, a 2 km: la Parroquia de San Francisco de Asís de su barrio no está en la caché de OSM, y no se ha bajado nada. En Jaén, El Resucitado sigue con la rejilla de las 19:00 a las 00:30 y horas exactas de las 11:55 a las 15:15 (ya pasaba). Las paradas largas por calles repetidas en la rejilla (El Perdón en Av. Manuel Siurot, de 22:30 a 23:30) no se han tocado: el arreglo cambiaría el plano de todas las capitales.

## 2026-11-30 · Plano: «Sale a las» es la hora de la cruz de guía, la de la ficha (Vera Cruz y Oración de Huelva, «19:55»; rama `recorridos-30nov`)
- **Qué estaba mal:** la ficha, la jornada y erCuñao ya daban a Vera Cruz y Oración la salida de las 19:10 («El Llamador», p. 26, la de su cruz de guía), pero el plano decía «Sale a las 19:55». En la lista y en la ficha de «En la calle», `calle.js` tomaba la hora del primer punto del paso (`h.t.paso`), que sale después. Y la ficha en texto de erCuñao para la IA (`data/cunao/h/<hermandad>.json`) seguía a «Sale … a las 19:10» con «Recorrido …: Salida 19:55», sin decir que era el palio.
- **Medido** con la compilación (`data/calle/*.json` contra `portal.json`): con cruz de guía y paso, el «Sale a las» del plano no coincidía con la hora de la ficha en ninguna. Huelva, 0 de 21 con hora en la ficha; Jaén, 0 de 7; Sevilla, 0 de 69. Las demás capitales solo tienen un tramo y no cambian.
- **Arreglo** (`site/assets/calle.js`):
  - «Sale a las» toma la salida de la cruz de guía si sale antes que el paso (`salidaDe`). Coinciden ya con la ficha 21 de 21 en Huelva, 7 de 7 en Jaén y 60 de 69 en Sevilla. Las 9 de Sevilla que no coinciden vienen de sus datos, que aquí no se tocan: la primera hora de la cruz en el itinerario no es la de la ficha (La Cena, 13:45 frente a 14:00; San Benito, 15:30 frente a 16:00…). En 8 de las 9 queda más cerca de la ficha que antes (La Cena decía 14:21; San Benito, 17:00); en San Pablo, a la misma distancia (11:00 frente a 11:15; antes, 11:30).
  - Entre la salida de la cruz y la del paso, la ficha dice «La cruz de guía salió a las 19:10; el paso sale a las 19:55» (antes, «Sale a las 19:55 de su templo» con la cruz ya en la calle). La ficha abierta se repinta al salir la cruz.
  - Probado en Chromium y WebKit a 390 px, con una copia compilada en modo «semana-santa» (Jueves Santo de Huelva): a las 18:40, Vera Cruz y Oración «Sale a las 19:10», Los Judíos «Sale a las 20:30» y La Buena Muerte «Sale a las 19:20» (antes, 19:55, 21:20 y 19:50). Sin errores de consola.
- **erCuñao, ficha para la IA** (`site/build.mjs`): con más de un tramo en la fuente, el recorrido dice de cuál es: «Recorrido del palio (itinerario 2026…)». Cambian solo esas palabras en 107 fichas (27 de Huelva, 10 de Jaén y 70 de Sevilla; no se toca ningún archivo de datos de Sevilla, son de la compilación). Las respuestas de erCuñao ya distinguían la cruz y el palio; las 308 pruebas siguen pasando.
- **Descartado:** cambiar la salida del paso en los recorridos o quitar la fila de su salida. Es un dato de la fuente («Salida (19.55)» en la columna del palio) y sirve para dibujar el cortejo.
- **Visto y sin tocar** (arreglado el 1-dic, entrada de arriba): en «¿Por dónde pasa…?» de erCuñao, Vera Cruz y Oración lista «Concepción ≈ 00:30» y después «Templo 00:10». «El Llamador» pone Concepción en la fila de las 00:30 y la entrada en la de la 01:00 con «(00.10)». El plano ya no se lo cree (commit «Plano: una franja…»), pero erCuñao enseña la franja tal cual.

## 2026-11-30 · Agenda: titulares «X: Y», InfoCofrade del mes en curso y «Supersábado» (fallos menores de la revisión del 25-nov; rama `recorridos-30nov`)
- **Titulares de prensa sin verbo** (`site/eventos.mjs`, `pareceFrase`): también es «frase», y no nombre de un acto, lo que lleva marcas de titular de prensa. Son «todo lo que», «lo que hay que / debes…», «horarios e itinerarios», «itinerarios y horarios», «comunicado», «en directo» y «minuto a minuto»; «guía», salvo la de la cruz de guía; y los verbos de `TITULAR_PRENSA` que `VERBO` no tenía (cumple, prepara, prevén, organizan, anuncia, continúa).
  - Ya no pasan «Procesión extraordinaria: todo lo que debes saber», «Traslados: horarios e itinerarios» ni «Comunicado traslados».
  - Tampoco el «Supersábado cofrade en septiembre en Cádiz: horarios e itinerarios de las dos procesiones de hoy» (Cádiz Directo), que salía en el calendario como acto del 26-sep.
  - Con los datos de hoy, el calendario pasa de 344 a 343 actos: solo se va el «Supersábado».
  - Descartado poner «en imágenes»: la autocomprobación da por buen título «El traslado del Cautivo a la Catedral, en imágenes», cuando es el único traslado de la noticia.
  - Siete comprobaciones nuevas en `node site/eventos.mjs`, entre ellas que «Anunciación» y «cruz de guía» siguen valiendo.
  - Corregido al reanudar (30-nov, tarde): «guía» se llevaba también la advocación. «Besamanos de María Santísima de Guía» (titular de La Lanzada de Sevilla) o «Triduo a Nuestra Señora de Guía» se habrían descartado como titulares. Ahora no cuenta la «guía» que va detrás de «cruz», «señora», «santísima», «María» o «virgen» «de (la)». Hoy no había ningún acto así en la agenda: el calendario sigue con 343. Tres comprobaciones más (diez en total).
- **InfoCofrade del 25 al 30-nov** (`tools/agenda-externa.mjs`, `infocofrade()`): el mes en curso no lleva encabezado («NOVIEMBRE»), solo el día («MIÉRCOLES 25 NOVIEMBRE»), y el lector se saltaba esos días hasta «🔸DICIEMBRE🔸». Ahora el mes sale también de la línea del día («25 NOVIEMBRE», «1 DE DICIEMBRE»), y si es menor que el anterior se pasa de año.
  - Con la descarga del 25-nov (arnés del auditor de la agenda): de 299 a 345 actos. Los 46 nuevos son los del 25 al 30-nov, entre ellos el cabildo extraordinario de la Hiniesta; los demás, iguales.
  - Llega al calendario la próxima vez que pase el bot. Esta rama no lo ejecuta, porque va a la red y escribe `agenda-externa.json`.

## 2026-11-30 · erCuñao mira también la cruz de guía (y el otro paso) en «¿pasa por…?» (rama `recorridos-30nov`)
- **Antes:** erCuñao solo tenía el tramo principal de cada hermandad (el paso; si no, el palio; si no, el primero). «¿Pasan los Judíos de Huelva por Puerto?» decía «No veo», porque Puerto, Vázquez Limón y José Nogales solo están en la columna de su cruz de guía.
- **Ahora:** `datosCunao` (`site/build.mjs`) guarda en `o` los otros tramos de la fuente, solo con los sitios que no están en el principal (sin salida, entrada ni templo): `[tramo, [[hora, lugar, exacta], …]]`.
  - «¿Pasa X por …?»: si el tramo principal no pasa por ahí, se busca en los otros. La respuesta dice de quién es la hora: «Según el itinerario de 2026, la cruz de guía de los Judíos (La Merced) pasa por Puerto hacia las 01:00 (el Jueves Santo). El palio no pasa por ahí.»
  - «¿Qué cofradías pasan por …?»: entran también las que solo pasan con la cruz de guía, con «(cruz de guía)» detrás de la hora.
  - El recorrido, la duración y la línea de tiempo siguen con el tramo principal.
- **Descartado:** juntar la cruz y el paso en un solo recorrido. Sus horas son de partes distintas del cortejo, y la lista mezclaría las dos.
- **Peso:** `data/cunao/sevilla.json`, de 479 a 487 KB (67 hermandades con otro tramo, 227 sitios); Jaén, de 94 a 98 KB; Huelva, 8 KB más, junto con los itinerarios nuevos. Las demás capitales no cambian: Córdoba solo tiene la cruz de guía, y Málaga, Granada, Cádiz y Almería, un tramo.
- **Pruebas:** `probar-cunao.mjs`, de 304 a 308 casos, todos bien. Los nuevos: T1, los Judíos por Puerto; T2, una calle de su palio sigue con la hora del palio; T3, La Buena Muerte de Huelva sin «palio»; T4, «qué cofradías pasan por Vázquez Limón».
- **Visto y sin tocar** (ya pasaba): `buscarLugar` da por bueno un sitio si casa una sola palabra de dos. «¿Qué cofradías pasan por Vázquez Limón en Huelva?» trae también las de Vázquez López, con el título «Por Vázquez López pasan».

## 2026-11-30 · Huelva entera, copiada celda a celda de «El Llamador» (Pablo: «A darle caña con todo»; rama `recorridos-30nov`)
- **Qué estaba mal:** el lector (`leer-rejillas.py`) pegaba columnas en todas las páginas de «El Llamador» (`HUELVA 26.pdf`): mezclaba la cruz de guía con el paso, y a veces con la columna de la hermandad vecina («Plaza San Salida Barrio Obrero Pedro» en La Sagrada Cena; El Descendimiento llevaba la salida de La Fe). Solo las cuatro del Jueves Santo (p. 26) iban copiadas a mano desde el 25-nov. Once hermandades no tenían itinerario.
- **Cómo se ha copiado:** cada rejilla (p. 4, 9, 12, 17, 22, 26, 28, 33 y 34) se leyó con la capa de texto del PDF y las líneas de la tabla (cada palabra a la celda donde cae su centro), y se cotejó, página a página, con la página renderizada a 220-230 ppp. En seis celdas una palabra se sale de su columna (p. 12, 23:00; p. 26, 19:30; p. 33, 19:00): van como se ven en la página. La p. 26 sale celda a celda igual que la copia a mano del 25-nov. Queda en `tools/itinerarios/huelva-2026-llamador.json`, que `unir.mjs` añade a `A_MANO` (las cuatro del Jueves Santo pasan de `unir.mjs` a ese archivo).
  - Se copia tal cual, con las erratas de la fuente («Alameda Shundeim», «Hernán Crtés», «Palacio» y «Palacios») y la columna de horas de la p. 4, que salta de las 19.00 a las 20.00.
  - Tramos: «cruz de guía»; «palio» (PASO PALIO); «paso» (PASO MISTERIO, PASO CRISTO o PASO VIRGEN).
- **«palio» en La Buena Muerte:** su segunda columna es «PASO VIRGEN» y se guardaba como «palio», así que erCuñao decía «palio» de un paso sin palio. Ahora es «paso», igual que el Prado, la Soledad y El Resucitado (que rotula «PASO VIRGEN» su único paso).
- **Itinerarios:** de 16 a 27 hermandades en el plano. Entran La Borriquita, Los Mutilados, El Cautivo, El Calvario, La Lanzada, El Prendimiento, La Santa Cruz, El Nazareno, La Fe, El Resucitado y el Prado. Fuera: «LOS DOLORES» (p. 4, Parroquia de los Dolores) y La Bendición, que no está en el programa. (Corregido el 1-dic: «LOS DOLORES» es, según el Consejo, p. 5, la salida de vísperas de La Sagrada Lanzada, que sí tiene ficha; el portal la tiene como «otra salida» de La Lanzada, sin recorrido.)
- **Horas de salida de la ficha (`portal.json`)**, la de la cruz de guía, según la p. de cada jornada:
  - cambian: La Redención, de 16:20 a 16:00 (16:20 era su paso); El Perdón, de 15:45 a 15:00; Las Tres Caídas, de 15:30 a 16:45; La Salud, de 15:30 a 15:15; Pasión, de 20:00 a 19:15; El Descendimiento, de 16:45 (la de La Fe) a 17:40;
  - se ponen, porque no tenían: La Borriquita 15:45, Los Mutilados 17:45, La Lanzada 17:35, El Prendimiento 16:30, La Santa Cruz 19:15, La Fe 16:45 y la Soledad 19:45;
  - se quitan: Los Estudiantes (18:30, la fila de su palio) y El Santo Entierro (17:25, el palio de La Fe). «El Llamador» pone su «Salida» sin hora, solo en la fila (18:00 y 19:30), y la ficha queda «por confirmar»;
  - (Desde el 1-dic todas tienen la hora oficial del Consejo: ver la entrada de arriba.)
  - siguen sin hora, por lo mismo: El Cautivo (fila de las 15:30), El Calvario (21:00), El Nazareno (04:00) y El Resucitado (08:00). Cada una lleva su «pendiente» en `itinerarios-2026.json`. El Prado conserva sus 18:00 (huelvabuenasnoticias.com), que coinciden con la fila de su salida;
  - no cambia ninguna otra hora del portal.
- **`build-data.js`:** la hora de salida ya no se toma de la fila del primer punto del recorrido cuando el itinerario está copiado a mano (`a_mano`). El bloque anterior ya ha mirado esa copia y, si su salida no trae hora, es que la fuente solo da la fila de media hora. Es lo que daba 18:30 a Los Estudiantes. Medido: solo cambian esas dos de Huelva; en Sevilla, las copiadas a mano toman la hora de la Nómina del Consejo, después.
- **Plano (`geocodificar.mjs` y `enrutar.mjs`, solo Huelva):**
  - `alias-calles-huelva.json` (nuevo): 16 nombres que OSM escribe de otra manera. Cada alias se probó por separado y se quitaron los que traían un rodeo o un espolón sin 100 m menos fuera de las calles: «Palos», «Cristo Tres Caídas», «Palacio», «Sta. Angela» y «Rodrigo Triana». Siguen como «estimado».
    - Al reanudar (30-nov, tarde) se quitó también «Palos/Tres Agosto» (Calle Tres de Agosto). Medido igual con igual en las cuatro hermandades de la p. 26, que tienen los mismos puntos que lo publicado, daba a La Buena Muerte un espolón de 50 m en la Plaza de la Constitución en la cruz y otro en el paso, con solo 84 m menos fuera de las calles en cada tramo. Sin él, La Buena Muerte queda como está publicada.
  - `uniones-osm-huelva.json` (nuevo): solo esquinas, dos vértices de vías distintas a menos de 7 m sin nodo compartido en OSM, como en Sevilla. No se ha bajado nada de OSM.
    - Dos plazas sueltas: la Plaza de Isabel la Católica («Plaza Niña», 14 puntos) y la Carretera de La Cinta, por la que El Perdón llega al santuario (iba 1,4 km en recta).
    - Además, las 201 esquinas así a menos de 300 m de los recorridos cuyo camino por la red pasaba de 60 m. Probadas juntas, ningún tramo empeora.
    - Descartadas: las de la Plaza del 12 de Octubre (El Nazareno, dos rodeos de 540 y 389 m) y las de la Avenida Pío XII (La Fe, un rodeo de 1.357 m con 331 m en recta).
  - **Medido contra lo publicado** (`banco/medir-plano.cjs`, en el banco de pruebas: medidas absolutas, porque cambian todos los puntos): de 24 a 54 tramos (con 11 hermandades más; corregido el 1-dic: lo publicado tiene 24, no 23), y bajan las tres cosas.
    - Fuera de las calles: de 10.952 a 5.528 m (en los 18 tramos que ya había con el mismo nombre, de 8.424 a 1.496 m).
    - Espolones de 20 m o más: de 62 a 58 (en esos 18 tramos, de 46 a 20).
    - Rodeos (más de 300 m y más del doble de la recta): de 21 a 14 (en esos 18 tramos, de 16 a 3).
    - Puntos estimados: de 105 a 95.
    - Igual con igual solo se puede medir en las cuatro de la p. 26 (Vera Cruz y Oración, La Misericordia, La Buena Muerte y Los Judíos), que ya estaban copiadas a mano: fuera de las calles, de 860 a 388 m; espolones, 7 y 7, los mismos; ningún rodeo. En las otras 23 cambian los puntos (antes llevaban columnas mezcladas), y sus espolones y rodeos no se pueden casar uno a uno con los publicados: quedan apuntados abajo, en «Pendiente».
  - Siguen estimados porque no están en OSM o no son una calle: Barrio Obrero (es un barrio), Cristo Redención, Av. Virgen Dolores, Parque A. Sánchez, Miss Whitney, Plaza Fuentepiña, Placeta, Madreana, Alto Cuesta, Virgen del Amor, Río Salado, Río Guadaira, Virgen de la Victoria, Virgen de la Amargura, Capilla del Cautivo y Lateral Parroquia.
- **Pendiente:**
  - Las salidas sin hora exacta de seis cruces de guía. La guía municipal (huelva.es) pesa más de 10 MB y no se pudo leer. (Resuelto el 1-dic con el horario oficial del Consejo.)
  - La red de Huelva con las vías sin nombre, como en Sevilla. La Plaza de los Descubridores, donde sale El Resucitado, sigue suelta: no tiene ningún nodo de la red a menos de 15 m.
  - Sin probar en Safari de verdad. El plano no se ve fuera de temporada.
  - Los 58 espolones y 14 rodeos que quedan (medir-plano.cjs; el 1-dic, 49 y 6: ver la entrada de arriba). Casi todos los rodeos salen de dos sitios: «Barrio Obrero», que es un barrio y va estimado (7 de los 14, en La Sagrada Cena, La Salud y La Victoria, de 384 a 1.043 m), y «Palos/Palmera», que va a Palos de la Frontera porque OSM no tiene ninguna Palmera cerca (3, de 316 m). Los demás: Parque A. Sánchez → José María Patiño (301 m), el Pasaje del Cautivo y Díaz del Castillo → Av. Santa Marta (552 y 312 m) y Virgen de la Amargura → Tendaleras (375 m). Los espolones que más se repiten: José Nogales (5), Barrio Obrero (4), Federico Mayo y la carrera oficial (3 cada uno).
  - Visto y sin tocar, porque no es una hora: la ficha del Prado dice «Paso de palio», y «El Llamador» rotula su columna «PASO VIRGEN». Su texto dice que la hermandad trabaja todavía en el palio.

## 2026-11-30 · Plano: una franja ya no empuja la hora oficial (Pablo: «A darle caña con todo»; rama `recorridos-30nov`)
- **Causa:** no estaba en `geocodificar.mjs`, `enrutar.mjs` ni `calle.js`, sino en `datosCalle` (`site/build.mjs`). Cada punto toma su hora exacta o, si no la tiene, la franja de la fila de la rejilla; después, para que el tiempo no retroceda, cada punto sube hasta la hora del anterior. Cuando la franja de una calle pasa de la hora exacta del punto que la sigue, esa hora exacta sube con ella.
  - En «El Llamador» (Huelva) las filas no siempre cuadran con las horas exactas. Así, en Vera Cruz y Oración el palio entraba «00:30» (su calle anterior, Concepción, está en la fila de las 00:30) y no a las 00:10, y la cruz entraba a las 23:30 y no a las 23:15.
  - La cruz de Los Judíos sale a las 20:30, pero sus dos primeras calles van en las filas de las 20:00 y las 20:30. Las dos quedaban a las 20:30, y la cruz saltaba unos 400 m al salir.
- **Arreglo:** manda la hora exacta. Un punto sin hora exacta cuya franja no queda entre las horas exactas de sus vecinos (la anterior y la siguiente que la tengan) pierde la franja, y su hora se reparte por la distancia andada, como la de los puntos sin hora. Una franja igual a la hora exacta vecina también cuenta como choque, porque sería un salto sin tiempo. Si queda antes de la primera hora o después de la última, toma la de su vecino. La regla de «el tiempo nunca retrocede» se queda para lo demás.
- **Descartado:**
  - Quitar todas las franjas entre dos horas exactas y repartirlo todo por distancia: se pierde la información de las filas que sí cuadran.
  - Tratar la franja como «entre la fila y la media hora siguiente»: San José, en la fila de las 20:30, cabría tras la salida de las 20:30 y la cruz seguiría saltando 400 m sin tiempo.
- **Medido** contra la compilación de `origin/main`, con los mismos recorridos. Horas oficiales empujadas por una franja: de 30 a 2 (Huelva, de 4 a 0; Jaén, de 25 a 1; Córdoba, 1 y 1). Las 2 que quedan son de una hora exacta que va por delante de la anterior (Córdoba, El Perdón, «BUEN PASTOR 17:10» tras las 17:15; Jaén, Caridad y Salud, «María 17:05» tras las 17:15): son de los datos, no de las franjas.
  - Cambian 6 hermandades de Huelva, 11 de Jaén y 3 de Sevilla. Almería, Cádiz, Córdoba, Granada y Málaga quedan igual.
  - Huelva: Vera Cruz y Oración entra a las 23:15 (cruz) y a las 00:10 (palio). La cruz de Los Judíos pasa por Paseo Independencia a las 20:31 y por San José a las 20:51, sin el salto.
  - Jaén: el que más cambia es El Resucitado, que tenía las horas del palio empujadas hasta las 23:30 por franjas mal leídas (Hurtado, 14:50; Templo, 15:15). Lo demás son 5-30 min.
  - Sevilla (no se toca ningún archivo de Sevilla: es el plano que se construye): cambian 4 puntos sin hora exacta en La Paz (Pl. Triunfo, de 20:14 a 20:20), San Benito (Sierpes, de 19:25 a 19:26; Francos, de 22:04 a 22:14) y Santa Cruz (Pl. Alianza, de 20:05 a 20:15). Antes se quedaban quietos a la hora del punto anterior.

## 2026-12-01 · La ficha enseña de dónde salen la hora de salida y la de la carrera oficial (rama `fuentes-hora-1dic`)
Pregunta a Pablo: «¿Enseñamos en cada ficha de dónde salen la hora de salida y la de la carrera oficial? a) Sí: en la lista "Fuentes" de la ficha, con el rótulo "hora de salida" o "carrera oficial"». Contestó: «A». Acerca dice que «cada dato lleva su fuente, que se puede consultar desde su ficha», y hasta hoy la hora no la llevaba.
- **Lo que se ha elegido** (`pageHerm()`, en `site/build.mjs`):
  - **Solo la fuente registrada para ese dato**: `hora_fuente` y `carrera_fuente` de `portal.json`, y nunca otra. Si una hora no tiene fuente, no se pone nada (hoy las 249 la tienen).
  - **Si la dirección ya sale en la lista** con otro rótulo («pasos y cortejo», «datos de la hermandad», «día»…), se añade el rótulo a esa misma línea y no se repite el enlace. En la línea de la ficha oficial va detrás de un «;», como «pasos y cortejo»; en las demás, detrás de una coma.
  - **Si no sale**, va en una línea suya al final de la lista, con su enlace y el rótulo de siempre (`rotuloFuente()`: la web, o «(documento PDF)»).
  - **Si es un texto** (el itinerario de la Agrupación de Córdoba, los programas de Canal Sur Radio de Huelva, Almería y Jaén), va por su nombre, sin enlace, en un `<cite>` con el mismo peso que los enlaces y el color del texto (`vida.css`), al final, después de las líneas con enlace.
  - **La hora y la carrera con la misma fuente van en una sola línea**: «hora de salida, carrera oficial». Pasa en las 106 carreras (61 de Sevilla y 45 de Málaga).
  - **Las 32 fuentes que son un PDF con la página detrás** (29 de Granada y 3 de Cádiz: «https://….pdf (pág. 10: Guía oficial…)»): se enlaza la dirección y la página va en el rótulo, «hora de salida (pág. 10)». Sin partirlas, el enlace llevaba el texto dentro y no abría, y no se juntaban con la línea del mismo PDF.
  - **De paso:** los rótulos de los campos rellenados aparte decían «dia» y «hora». Ahora dicen «día» y «hora de salida» (2 fichas: El Sol, de Sevilla, y Ecce Mater Tua, de Cádiz).
  - **Los textos de Acerca** dicen ahora que la lista lleva la hora de salida y la de la carrera, y que una fuente sin enlace se cita por su nombre («Las fuentes de cada ficha» y la entrada de las ocho páginas de fuentes por capital, registrada de nuevo en `tools/sources/textos-autor.json`).
- **Resultado** (compilado hoy):
  - **Cambia la lista de 249 fichas**: Sevilla 72, Málaga 52, Córdoba 44, Granada 29, Huelva 17, Jaén 17, Almería 13 y Cádiz 5. No se quita ninguna línea.
    - En 104, el rótulo se añade a una línea que ya estaba.
    - En 61, va una línea nueva con enlace.
    - En 84, una línea nueva sin enlace: 40 de Córdoba, 15 de Huelva, 12 de Almería y 17 de Jaén.
  - **Cambian solo** las ocho páginas `acerca/fuentes/<capital>/`, `acerca/`, `vida.css` (y por eso `sw.js` y la huella `?v=` de todas las páginas) y el paquete de la app. Las fichas de hermandad no cambian: ya llevaban todas el enlace «Fuentes de esta ficha».
- **El paquete de la app (/app/v1/)**: `paqueteApp()` recoge lo que deja `pageHerm()` en `FICHA_APP`, sin regla nueva.
  - **`horaFuente`**: de 1 a 165. **`carrera.fuente`**: de 0 a 106.
  - **Las 84 fuentes sin enlace van en campos nuevos**, para no romper /v1/: `horaFuente` y `fuentes[].url` siguen siendo siempre una dirección.
    - `horaFuenteTexto`: el nombre de la fuente cuando es un texto (84). También existe `carrera.fuenteTexto`, que hoy no lleva ninguna.
    - `fuentesTexto`: las líneas sin enlace de la lista, `{ rotulo, campos }`, sin `url` (84 fichas, una línea cada una). Van al final de la lista de la web: `fuentes` y después `fuentesTexto` dan la lista de la web, en su orden.
  - La página del PDF va en `campos` («hora de salida (pág. 10)»), y `horaFuente` es la dirección sola.
  - `hermandades.json` pasa de 1.644.676 a 1.709.151 bytes, y de 354.575 a 358.189 con gzip -9. Versión `194c5b477361` → `169a17d3b6dd`. No cambia ningún otro archivo del paquete.
- **Red de seguridad** (`tools/comprobar-app-v1.mjs`): falla también si `horaFuenteTexto` o `carrera.fuenteTexto` no salen en `fuentesTexto` y en la línea sin enlace de la web como fuente de ese dato, y si una línea de `fuentesTexto` lleva `url`, no tiene rótulo ni campos, o no sale así en la web.
- **Descartado:**
  - **Poner el texto en `horaFuente`**: una app de /v1/ espera ahí una dirección.
  - **Meter las líneas sin enlace en `fuentes` con `url` vacía o sin `url`**: una app que lea `fuentes[].url` como dirección dejaría de leer el archivo entero.
  - **Enlazar el itinerario de Córdoba al PDF de la Agrupación** que ya sale en la lista («LIBRITO-DE-ITINERARIOS-Y-HORARIOS.pdf», con el rótulo «Programa oficial de horarios e itinerarios 2026»). Parece el mismo documento, pero el dato dice un texto. Lo decide quien lleve los datos.
  - **Poner las líneas nuevas arriba, junto a la ficha oficial**: cambiaría el orden de las que ya había y partiría la lista del paquete.
- **Comprobado:**
  - Con `portal.json`, las 249 horas y las 106 carreras salen una vez cada una en la lista de su ficha en la web, con su enlace (o su nombre) y su rótulo. Antes, ninguna con «hora de salida». Ningún enlace lleva espacios, y ninguna ficha repite un enlace.
  - Fuera de las páginas de fuentes, Acerca, `vida.css`, `sw.js` y el paquete, la web es idéntica a la de antes, salvo la huella `?v=` del CSS y la hora de los .ics.
  - En el paquete, ninguna ficha cambia en nada más que en sus fuentes.
  - `comprobar-app-v1.mjs` da 0 y la red de seguridad entera también. La primera vez paró en «fuentes de los textos», porque la entrada nueva de las páginas de fuentes no estaba registrada; registrada, da 0. `portal.json` no ha cambiado.
  - 9 casos provocados en copias aparte: el paquete sin tocar pasa, y los 8 demás paran (un `horaFuenteTexto` inventado o puesto en otra ficha, una línea de `fuentesTexto` con `url` o que la web no enseña, la línea sin enlace quitada de la web, «carrera oficial» quitada de la web, «hora de salida» quitada del paquete y `horaFuente` cambiado a otra dirección de la lista).
  - Capturas a 390 px de La Macarena (Sevilla), Entrada Triunfal (Córdoba, también en modo oscuro) y Pollinica (Málaga), antes y después.

## 2026-12-01 · /app/v1/: arreglos de la revisión, ronda 1 (la red no paraba una agenda vacía ni con «desde» adelantado; rama `app-v1-1dic`)
La auditoría de la web encontró que la red de seguridad no paraba una `agenda.json` vacía ni una con `desde` adelantado. `comprobar-app-v1.mjs` comparaba con /calendario/ desde el `desde` del propio archivo y nunca miraba que ese `desde` fuese ayer. Con `{desde: '9999-12-31', hasta: '9999-12-31', actos: []}`, o con `desde` en junio de 2027 y los actos recortados a juego (faltaban 6 meses de agenda), la red daba «todo en orden». Lo que decían el comentario de `red-seguridad.sh` y el mensaje para sobremesa no era lo que hacía.
- **Lo que se ha elegido** (solo cambia la comprobación; `build.mjs` y el paquete siguen igual, versión `9a3addef21e8`):
  - **`desde` tiene que ser ayer, con la hora de Madrid**, calculada como en `paqueteApp()` (`Intl.DateTimeFormat` con `Europe/Madrid`, y ayer por fecha, no restando 24 horas, para que el cambio de hora no lo mueva). Falla si es posterior a ayer, si es anterior a anteayer o si no es una fecha `AAAA-MM-DD`.
  - **Anteayer también vale, y solo anteayer.** En `publicar.yml` la red corre justo después de compilar, con la instalación del navegador en medio (hasta 25 minutos). Si la compilación empieza antes de la medianoche y la red acaba después, el `desde` bueno es el del día anterior. Ese día de margen cubre ese caso y nada más.
  - **Se compara siempre desde ayer cuando `desde` está mal**, no desde el `desde` del archivo, para decir cuántos actos de la web faltan (en el caso de la agenda vacía, los 197).
  - **Falla también si `actos` viene vacío** cuando /calendario/ tiene actos desde ayer, con su propio mensaje, aunque la cuenta de los que faltan ya lo diga.
- **Lo que se ha cerrado de paso**, porque el mismo guion de la auditoría lo dejaba pasar (casos 9, 10 y 11) y la red decía que lo miraba:
  - **Cada acto se compara con todo lo que la web enseña de él**: además de fecha, tipo, capital, título y hora, la hermandad, «Confirmado», la nota y la fuente (los medios y el primer enlace, que son los que pinta /calendario/). Antes, un acto con la nota, la fuente, la hermandad o «Confirmado» cambiados pasaba.
  - **Falla si falta `calendario/index.html`**, o si `actos` no es una lista. Antes, sin el Calendario la comparación no se hacía y la red pasaba.
  - **`horaFuente` y `carrera.fuente` se miran también en la web**: en «Fuentes y metodología» (`acerca/fuentes/<capital>/`, la sección de la ficha, adonde lleva «Fuentes de esta ficha»), un enlace a esa dirección cuyo texto diga «hora» o «carrera». Antes se miraba solo la lista `fuentes` del propio paquete, y una línea inventada solo en el paquete pasaba.
- **Descartado:**
  - Exigir `desde` igual a ayer sin margen: una compilación que cruzase la medianoche pararía la publicación sin que hubiera nada mal.
  - Más de un día de margen: ninguna compilación de `publicar.yml` lo necesita, y dejaría pasar un `desde` que no es el de la especificación (ayer).
  - Una variable de entorno para fingir la fecha en las pruebas: sería una manera de saltarse la red. Las pruebas cambian `desde` en copias aparte.
- **Comprobado:**
  - Compilada la web otra vez: el paquete da la misma versión, `9a3addef21e8`, y `news.json`, las `agenda-*.json` y `cambios-bandas.json` no cambian.
  - La red de seguridad entera da 0 («todo en orden»).
  - Con los casos 7 y 8 de la auditoría, en copias enteras de `site/dist` y la red sin la prueba de humo (`SIN_HUMO=1`), la red da 1 y para la publicación.
  - 22 casos provocados en copias aparte (los 13 de la auditoría y 9 más): 20 paran y los 2 que tienen que pasar pasan (el paquete sin tocar y `desde` en anteayer con los actos de ese día). Los nuevos: `desde` hoy, `desde` mañana, `desde` hace tres días con los actos a juego, `actos` vacío con `desde` ayer, `actos` que no es una lista, `desde` que no es una fecha, solo la hora de un acto cambiada y la página de fuentes de Cádiz quitada.

## 2026-12-01 · /app/v1/: lo que encontró la revisión de la app (la agenda, como el Calendario; las fuentes de la hora y de la carrera; las marchas sin fuentes; rama `app-v1-1dic`)
La sesión de la app revisó el paquete publicado el 1-dic (c233afd4) frente a su especificación y encontró tres cosas. Coordinación decidió cómo arreglar cada una.
- **1. `agenda.json` lleva lo mismo que /calendario/** (coordinación: que la app sin red sea fiel a la web).
  - Los actos son los que pinta `pageCalendario()`. Los deja en `CALENDARIO_APP`, como `pageCalle()` en `CALLE_APP` y `pageHerm()` en `FICHA_APP`.
  - Van desde ayer, porque las salidas cruzan la medianoche, y **sin tope**. Antes, `paqueteApp()` volvía a llamar a `agenda()` y cortaba a los 120 días: quedaban fuera actos que el Calendario sí enseña.
  - Las `extraordinarias` también van todas: las que no se han celebrado, como en el plano, que no tiene tope (`extHome(hoy, Infinity)`). Hoy no hay ninguna.
  - `desde` sigue siendo ayer. `hasta` se queda, para no cambiar la forma, y ahora es la última fecha del archivo: la de su último acto o extraordinaria, o `desde` si no hay ninguno. Después de `hasta`, el Calendario no tiene nada.
  - **Peso**, compilado hoy con los datos de la rama:
    - de 158 a 197 actos (39 más, de abril a noviembre de 2027);
    - de 42.418 a 52.120 bytes, y de 4.550 a 5.387 con gzip -9;
    - `hasta` pasa de 2027-03-31 a 2027-11-14.
  - La revisión de la app contó 232 actos y 48 que faltaban, con lo publicado. Las agendas externas de la rama `datos` cambian cada hora: la diferencia es de datos, no de regla.
  - **Red de seguridad:** `comprobar-app-v1.mjs` compara los actos de `agenda.json` con los de `#oc-eventos` de `/calendario/` desde `desde`: fecha, tipo, capital, título y hora. Comprueba también que `hasta` sea la última fecha. Probado con un acto quitado y otro inventado: falla.
  - **Descartado:** subir el tope (a 365 días, por ejemplo). Podría seguir dejando fuera algo que el Calendario enseña.
- **2. `horaFuente` y `carrera.fuente`, solo cuando la ficha los enseña.**
  - `pageHerm()` deja en `FICHA_APP` la fuente de la hora y la de la carrera solo si la lista «Fuentes» de la ficha la enseña como tal. Es decir: una línea con esa dirección que diga «hora» (o «carrera»), y que sea la fuente registrada para ese dato (`hora_fuente`, `carrera_fuente`). `paqueteApp()` las pone en `horaFuente` y en `carrera.fuente`. Son campos añadidos, compatibles con /v1/.
  - **Resultado: 1 `horaFuente` y 0 `carrera.fuente`.** El único es Ecce Mater Tua, de Cádiz (okdiario.com).
    - La ficha de la web no enseña de dónde sale la hora. Solo lo hace cuando la hora se rellenó aparte (`relleno_fuentes.hora`), que es el caso de esa ficha: su línea dice «dia, hora».
    - La carrera oficial ni siquiera sale en la ficha. Sale en el orden de paso (Calendario, Semana Santa de cada capital, Hoy), y sin fuente.
  - **En los datos sí están:**
    - Las 249 horas de salida tienen `hora_fuente`: 165 con enlace y 84 con texto. Los textos son el itinerario oficial de la Agrupación de Córdoba y los programas de Canal Sur Radio de Huelva, Almería y Jaén.
    - De las 165 con enlace, 74 salen en la lista «Fuentes»: 1 con «hora» (Ecce Mater Tua) y 73 con otro rótulo («pasos y cortejo» en 58, «datos de la hermandad» en 12…).
    - Las 106 horas de carrera (61 de Sevilla y 45 de Málaga) tienen `carrera_fuente`, que es siempre la misma que `hora_fuente`.
  - **Red de seguridad:** falla si un `horaFuente` o un `carrera.fuente` no sale en la lista «Fuentes» de su ficha como fuente de ese dato. Probado: falla.
  - **Descartado:** poner `hora_fuente` y `carrera_fuente` tal cual. No se ven en la web, así que lo impiden la regla 2 de la especificación («si un dato no se ve en la web, no va») y la de coordinación. Ya se descartó el 30-nov.
  - **Lo decide Pablo:** si la ficha tiene que enseñar la fuente de la hora y la de la carrera. Acerca dice que «cada dato lleva su fuente, que se puede consultar desde su ficha». Si la lista «Fuentes» las pone con «hora de salida» y «carrera oficial», el paquete las recoge solo, sin tocar `paqueteApp()`.
- **3. Las 34 marchas que no están en `marchas-fuentes.json`:**
  - Son justo las que solo tienen la Biblioteca Nacional como fuente: en título y compositor (y en 6, también la dedicatoria), con una partitura cada una.
  - La web las cita en «Fuentes y metodología» («Biblioteca Nacional de España» y la línea «partitura»). El paquete quita esas citas (Pablo, 13-nov: la partitura no se enseña ni se cita), así que se quedan sin ninguna.
  - No faltan por otro motivo. **No se cambia nada:** lo decide Pablo.
- **Comprobado:**
  - Dos compilaciones seguidas dan la misma versión (`9a3addef21e8`) y las mismas huellas.
  - Fuera de `app/`, la web es idéntica byte a byte a la de antes del cambio, salvo la hora de los .ics (`DTSTAMP`).
  - La red de seguridad entera da 0.
## 2026-12-01 · Marchas: «dedicada a» sin repetir y la ficha de «Lágrimas de Aniversario» (rama `marchas-dedicatorias-1dic`)
Los dos arreglos que vio la revisión de la entrada de abajo. No se toca ninguna fuente: la web sigue citando la BNE donde la cita.
- **«dedicada a a la…»:** la frase se compone con `fraseDedicatoria()` (`site/build.mjs`). El dato no cambia: solo la frase.
  - Si el texto empieza por «a» o «al» (en mayúscula o minúscula), no se pone otra «a»: «A la hija del autor» → «dedicada a la hija del autor». Detrás de la «a» o el «al» va un solo espacio: «A  la Semana Santa de Écija» (con dos en el dato) → «dedicada a la Semana Santa de Écija».
  - Si empieza por «Dedicada a/al» o «Dedicado a/al», la palabra va una sola vez: «Dedicada al Santísimo Cristo…» → «dedicada al Santísimo Cristo…».
  - Si empieza por «Ofrecida» (también entre comillas, la cita de la partitura), va tal cual, sin «dedicada a» delante.
  - La usan las tres frases de `build.mjs`: el resumen de la página de la marcha (la descripción y lo que sale al compartir), la lista del compositor y las filas del listado de marchas. El listado ya quitaba la «a» de sobra, pero no la palabra «Dedicada».
  - Lo mismo en el navegador, con las mismas reglas: `lineaDedicatoria()` en `site.js` (las filas del listado que pinta al filtrar) y `dedicadaTxt()` en `cunao.js`. Antes, erCuñao decía «Está dedicada a Al Viernes Santo». Con la cita entre comillas dice «Dedicatoria: "Ofrecida…"», porque «Está "Ofrecida…"» no se entiende.
- **Cuántas cambian:** 307 dedicatorias sin ligar. Son 296 por «a»/«al», 10 por «Dedicada» y la de «Ofrecida».
  - En la web cambian 477 páginas (comparadas con la compilación de antes, sin contar la huella `?v=` de los recursos): 308 fichas de marcha y 169 páginas de compositor. Las 308 fichas son las 307 de la dedicatoria más «Lágrimas de Aniversario».
  - En el listado de marchas cambian 12 filas: las 10 de «Dedicada», la de «Ofrecida» y la de los dos espacios («Dedicada a  la Semana Santa de Écija»). Ninguna está entre las 50 primeras de la página.
  - En erCuñao cambia la frase en 65 respuestas: las 54 de «al», las 10 de «Dedicada» y la de «Ofrecida». Otras 41 pierden el espacio de antes del punto: erCuñao lleva el texto cortado a 90 letras, y algunos se cortan detrás de un espacio.
- **Ejemplos** (antes → después):
  - Ficha (`resurexit-jacobo-ferrer-cortell`): «…de Jacobo Ferrer Cortell, dedicada a a la Junta Mayor de Hemandades…» → «…dedicada a la Junta Mayor de Hemandades…».
  - Ficha (`ha-muerto-eduardo-lopez-juarranz`): «…(1880), dedicada a Al Viernes Santo.» → «…(1880), dedicada al Viernes Santo.».
  - Ficha (`a-mi-cristo-de-santa-ana-ruben-rullo-romo`): «…dedicada a Dedicada al Santísimo Cristo de Santa Ana…» → «…dedicada al Santísimo Cristo de Santa Ana…».
  - Ficha (`soledad-complutense-manuel-camara-padilla`): «dedicada a dedicada a la Antigua, Ilustre…» → «dedicada a la Antigua, Ilustre…».
  - Ficha (`sant-vicent-en-lliria-miguel-torres-castellano`): «…de Miguel Torres Castellano, dedicada a "Ofrecida con todo mi cariño a la Cofradía…"» → «…de Miguel Torres Castellano, "Ofrecida con todo mi cariño a la Cofradía…"».
  - Compositor (Carlos Puelles Cervantes): «Banda de música · dedicada a al Pregón de la Semana Santa 2016…» → «Banda de música · dedicada al Pregón…».
  - Compositor (Rubén Rullo Romo): «dedicada a Al Nazareno de Villafranca…» → «dedicada al Nazareno de Villafranca…».
  - Listado (al filtrar «Santa Ana»): «Dedicada a Dedicada al Santísimo Cristo…» → «Dedicada al Santísimo Cristo…».
  - Listado (al filtrar «Entrando en Mas»): «Dedicada a  la Semana Santa de Écija ( Sevilla)» → «Dedicada a la Semana Santa de Écija ( Sevilla)». El espacio de dentro del paréntesis es del dato y se queda.
  - erCuñao («¿De quién es la marcha ¡Ha muerto!?»): «Está dedicada a Al Viernes Santo.» → «Está dedicada al Viernes Santo.».
  - erCuñao («Sant Vicent en Llíria»): «Está dedicada a "Ofrecida con todo mi cariño…"» → «Dedicatoria: "Ofrecida con todo mi cariño…"».
- **«Lágrimas de Aniversario»** (`lagrimas-de-aniversario-daniel-albarran-acosta`). Su ficha de Marchas de Procesión (la descripción del vídeo `aDKJqlKJrj4`) se ha vuelto a leer hoy. Viene en una sola línea: «BANDA QUE LA ESTRENÓ: BM Carmen de Villalba del Alcor (Huelva) DEDICATORIA: … TIPO: Marcha para Banda de Música UBICACIÓN GEOGRÁFICA: Cádiz MÁS DETALLES: …».
  - Tipo de marcha: «Marcha para Banda de Música UBICACIÓN GEOGRÁFICA: Cádiz MÁS DETALLES: Si puedes aportar…» → «Marcha para Banda de Música».
  - Banda que la estrenó: «BM Carmen de Villalba del Alcor (Huelva) DEDICATORIA: Cofradía de la Cañita… TIPO: …» → «BM Carmen de Villalba del Alcor (Huelva)».
  - Lugar: «Cádiz MÁS DETALLES: Si puedes aportar…» → «Cádiz».
  - **Mismo mecanismo que las dedicatorias:** van en `marchas-dedicatorias-limpias.json`, en una lista nueva, «campos», con el nombre del campo, la fuente, el «antes», el «después» y el motivo.
    - `unificar-marchas.mjs` los aplica al escribir el modelo y avisa si la fuente cambia.
    - Con el importador ya arreglado, una lectura nueva del vídeo da justo estos tres textos: la entrada no hace nada y no avisa.
    - `marchas.json` se ha cambiado con esos dos bucles copiados tal cual, porque el unificador entero sigue sin poder lanzarse aquí. Con el de antes cambia esta marcha y nada más; con el de ahora no cambia nada.
  - **`comprobar-marchas.mjs`:** da error si el tipo, la banda que la estrenó o el lugar llevan otra etiqueta de la ficha o el correo del catálogo. Con el `marchas.json` de antes salen estos 3 errores; con el de ahora, 0.
  - En el paquete de la app (`/app/v1/marchas.json`) cambia solo esta fila.
- **Visto y no tocado:**
  - **La tabla de datos de la ficha** pone el texto tal cual bajo «Dedicada a»: «Dedicada a · a la Junta Mayor…», «Dedicada a · Dedicada al Santísimo Cristo…». Es una etiqueta y su valor, no una frase. Cambiarla (por ejemplo, «Dedicatoria» como etiqueta) es una decisión de diseño.
  - **Textos que no empiezan por a quién va:**
    - 10 empiezan por «En memoria de…» o «En recuerdo de…» y salen «dedicada a En memoria de…».
    - «Noche de Viernes Santo» empieza por «Marcha Fúnebre-Triunfal dedicada a la Asociación…».
    - «Hic Sum» ya estaba apuntada abajo.
    - La regla de este encargo es solo para el principio del texto.
  - Con el importador nuevo, «Lágrimas» traería también «MÁS DETALLES» («Si puedes aportar más información…»), como otras 61 del modelo. La web no enseña ese campo.
- **Comprobado:**
  - Compilado con la orden del encargo. La web de antes se ha compilado aparte, en otra carpeta, con lo que hay en d943893f (paquete 0394d764c716). Comparadas las dos webs, solo cambian:
    - las 477 páginas de arriba (y en ellas, solo la frase de la dedicatoria, la ficha de «Lágrimas» y lo que ahora cabe en la descripción, que se corta a un largo fijo);
    - `assets/site.js`, `assets/cunao.js` y `sw.js` (por la huella);
    - en el paquete, `marchas.json` y el manifiesto (versión f546b8ce006d);
    - y la hora de los `.ics`.
  - Las 307 fichas de la dedicatoria cambian todas, y las 169 páginas de compositor que cambian son justo las que enlazan alguna de esas 307.
  - `news.json`, la agenda y `cambios-bandas.json` no cambian.
  - Las tres funciones (build, `site.js` y erCuñao), sacadas de sus archivos, dan lo mismo con las 1.915 dedicatorias sin ligar. Ninguna empieza ya por «a a», «a al», «a Dedicada» ni «a "Ofrecida».
  - El listado, filtrando en Chromium y en WebKit (a 390 px), antes y después: «Dedicada al Santísimo Cristo de Santa Ana…», «Dedicada al Viernes Santo», «Dedicada a la Semana Santa de Écija…» y la cita de «Sant Vicent en Llíria» sin «Dedicada a». Sin errores en la página.
  - erCuñao, en Chromium y en WebKit, preguntado por «¡Ha muerto!», «A mi Cristo de Santa Ana», «Sant Vicent en Llíria» y «Adiós para siempre», antes y después.
  - «Lágrimas»: la descripción del vídeo, leída hoy, dice lo de arriba. La función `campo()` de `importar-marchas.mjs`, sacada del archivo, da con ella justo «Marcha para Banda de Música», «BM Carmen de Villalba del Alcor (Huelva)» y «Cádiz». `marchas-espana.json` (la caché del importador) sigue con el texto mal partido hasta que se relea el vídeo; por eso hace falta la entrada en «campos».
  - Red de seguridad, con 0. `comprobar-origen` pasa: no ha hecho falta regenerar `portal.json`.

## 2026-12-01 · Marchas: dedicatorias limpias, cada una comparada con su fuente (Pablo: «Bueno no deja las fuentes esas en la web»; rama `marchas-dedicatorias-1dic`)
La revisión de `/app/v1/` (30-nov) vio dedicatorias con texto de la ficha del catálogo y con un «Banda» cortado al final. Pablo ha decidido que la web siga citando la Biblioteca Nacional (BNE) donde la cita. Por eso no se toca ninguna fuente: solo el texto.
- **Dónde estaba el fallo:** el texto sale de `tools/sources/marchas.json`, que escribe `tools/unificar-marchas.mjs`. Hay tres causas:
  - **BNE:** la nota de la dedicatoria llega pegada a las notas siguientes de la ficha («Duración aproximada…» o «Banda», que es la formación). El unificador quita «Dedicada» del principio. Así, dos se quedaban empezando por la fecha («en 1975 a la…»), y la web decía «Dedicada a en 1975 a la…».
  - **Patrimonio Musical:** tres textos están cortados en su propia ficha. Se ha comprobado en la página de cada una.
  - **Marchas de Procesión** (la ficha de cada vídeo en YouTube): `tools/importar-marchas.mjs` leía solo la primera línea de cada campo. Dos dedicatorias ocupan dos líneas. Una descripción viene en una sola línea, con todos los campos seguidos.
- **Buscado en todo el catálogo**, en las 6.902 dedicatorias (ligadas o no):
  - Qué se ha buscado: texto de ficha («Duración», «Instrumentación», «Signatura», «Notas:», etiquetas en mayúsculas, correos), «Banda» al final, una palabra vacía al final («de», «la»…), paréntesis sin cerrar, una última palabra que no sale en ningún otro texto y comillas sueltas.
  - Qué sale: las 13 de abajo. Las demás coincidencias están bien («al pie de la Santa Cruz», «…de Jaén»).
  - Además, 60 dedicatorias de Marchas de Procesión (la mitad, las más largas; la otra mitad, al azar) contra la descripción de hoy de su vídeo: 59 iguales, y la de «Lágrimas de Aniversario».
- **Los 13 cambios** (antes → después). La fuente de cada uno y el motivo están en `tools/sources/marchas-dedicatorias-limpias.json`.
  - **De la BNE:**
    - `resurexit-jacobo-ferrer-cortell`: «a la Junta Mayor de Hemandades de la Semana Santa de Gandía, con sincero afecto" Duración aproximada: 9 minutos y 35 segundos» → «a la Junta Mayor de Hemandades de la Semana Santa de Gandía, con sincero afecto». La dedicatoria acaba en las comillas. «Hemandades» va como en la BNE.
    - `sant-vicent-en-lliria-miguel-torres-castellano`: «"Ofrecida con todo mi cariño a la Cofradía San Vicente Ferrer de Llíria" Duración aproximada: 6 minutos y 20 segundos» → «"Ofrecida con todo mi cariño a la Cofradía San Vicente Ferrer de Llíria"».
    - `encrucijada-jose-salazar-rodriguez`: «a la Cofradía del Santísimo Cristo de la Encrucijada y María Santísima de las Lágrimas, Parroquia de San José con motivo de su cincuentenario (1950-2000) Duración aprox. 5 min., 33 seg.» → «a la Cofradía del Santísimo Cristo de la Encrucijada y María Santísima de las Lágrimas, Parroquia de San José con motivo de su cincuentenario (1950-2000)».
    - `madre-de-los-desamparados-j-albero`: «a la Cofradía de Nazarenos de Nuestro Padre Jesús de la Salud y Buen Viaje, María Santísima de los Desamparados, San Juan de Ribera y protomártir San Esteban (Iglesia de San Esteban) Banda» → lo mismo sin « Banda».
    - `m-stma-del-subterraneo-p-gamez-laserna`: «respectivamente a la Antigua Real e Ilustre y Fervorosa Hermandad Sacramental y Cofradía de Nazarenos de la Sagrada Cena, Santísimo Cristo de la Humildad y Paciencia y María Santísima del Subterráneo y, a la Real e Ilustre Hermandad del Santísimo Cristo de la Expiración (El cachorro) y María Santísima del Patrocinio Banda» → «a la Antigua Real e Ilustre y Fervorosa Hermandad Sacramental y Cofradía de Nazarenos de la Sagrada Cena, Santísimo Cristo de la Humildad y Paciencia y María Santísima del Subterráneo». La partitura trae dos obras, la marcha y «El cachorro» (saeta sevillana), «Dedicadas respectivamente» a la Cena y al Cachorro. A esta marcha le toca la primera.
    - `amparo-jose-albero-frances`: «en febrero de 1982 a la Muy Venerable Cofradía de Nuestro Padre Jesús Orando en el Huerto, Jesús Preso y María Santísima del Amparo.» → «a la Muy Venerable Cofradía de Nuestro Padre Jesús Orando en el Huerto, Jesús Preso y María Santísima del Amparo, en febrero de 1982». Son las mismas palabras, con la fecha al final y sin el punto (la web ya lo pone).
    - `i-centenario-de-las-penas-jose-albero-frances`: «en 1975 a la Hermandad y Cofradía de Nazarenos de Nuestro Padre Jesús de las Penas y María Santísima de los Dolores (Parroquia de San Vicente)» → «a la Hermandad y Cofradía de Nazarenos de Nuestro Padre Jesús de las Penas y María Santísima de los Dolores (Parroquia de San Vicente), en 1975».
  - **De Patrimonio Musical** (cortadas en su propia ficha):
    - `reina-de-la-albarizuela-martin-salas-martinez`: «Virgen de la Paz en su Mayor Aflicción (Hdad. de la Coronaci» → «Virgen de la Paz en su Mayor Aflicción».
    - `en-tu-primera-caida-ruben-ruiperez-jimenez`: «Paso del Auxilio a Nuestro Señor (Hdad. de Ntro. Padre Jesús Nazareno) de Cuenc» → «Paso del Auxilio a Nuestro Señor (Hdad. de Ntro. Padre Jesús Nazareno)».
    - `maria-inmaculada-antonio-martin-munoz`: «A la hija del autor, Inmaculada Martín, y a la Hdad. del Divino Perdón (Sevilla» → lo mismo con el paréntesis cerrado. Está ligada al Divino Perdón, así que este texto no se ve en la ficha.
  - **De Marchas de Procesión** (la descripción del vídeo):
    - `dolores-de-san-gil-jose-luis-sanchez-vega`: «A la Títular de la Hermandad Sacramental de San Gil de» → «A la Títular de la Hermandad Sacramental de San Gil de Écija (Sevilla)». «Títular» va como en la fuente.
    - `en-tu-rostro-soledad-alejandro-fargas-gavira`: «María Santísima de la Soledad de» → «María Santísima de la Soledad de Moriles y Alcaudete (Jaén)».
    - `lagrimas-de-aniversario-daniel-albarran-acosta`: «Cofradía de la Cañita de Sanlúcar de Barrameda (Cádiz) TIPO: Marcha para Banda de Música UBICACIÓN GEOGRÁFICA: Cádiz MÁS DETALLES: Si puedes aportar más información o alguna es errónea, deja un comentario bajo la descripción o escríbenos un email a contacto@marchasdeprocesion.com y lo modificaremos lo antes posible.» → «Cofradía de la Cañita de Sanlúcar de Barrameda (Cádiz)».
- **Ninguna se quita entera:** en todas se sabe dónde acaba la dedicatoria. En las dos de Patrimonio Musical cortadas a media palabra se quita solo el trozo cortado, sin completarlo: «(Hdad. de la Coronaci» y «de Cuenc» (que será Cuenca).
- **Para que no vuelva:**
  - **`unificar-marchas.mjs`** aplica `marchas-dedicatorias-limpias.json` al escribir el modelo, como `AUTOR_GRAFIA`. Si sale el texto de «antes», pone el de «después». Si ya sale el de «después», no hace nada. Si sale otro, avisa.
    - Probado aparte: con el `marchas.json` de antes da el de ahora, y con el de ahora no cambia nada.
    - El unificador entero no se puede lanzar aquí: le faltan `auditoria/patrimonio-marchas.json` y `auditoria/cyh-marchas.json`, que no están en git.
  - **`importar-marchas.mjs`:** cada campo llega ahora hasta la etiqueta siguiente, una línea en blanco o el «===».
    - Probado con 44 vídeos: 41 salen iguales que antes, y los 3 de aquí salen bien.
    - Los vídeos ya leídos no se vuelven a leer (caché), así que `marchas-espana.json` no cambia hasta que se relea un vídeo.
  - **`comprobar-marchas.mjs`** (red de seguridad) da error si una dedicatoria:
    - lleva texto de la ficha;
    - acaba en «Banda» detrás de un nombre;
    - empieza por «respectivamente» o por la fecha;
    - acaba en «de», «la»… o deja un paréntesis sin cerrar.
    Con el `marchas.json` de antes salen 12 errores: estas 13 menos «de Cuenc», que no se puede reconocer sin la fuente. Con el de ahora, 0.
- **Visto y no tocado** (no es de esta parte):
  - **«Lágrimas de Aniversario»** sigue con el tipo, el estreno y la ubicación mal partidos en la web («Tipo de marcha: Marcha para Banda de Música UBICACIÓN GEOGRÁFICA: Cádiz MÁS DETALLES…»). Lo que dice la misma ficha: tipo «Marcha para Banda de Música», estreno «BM Carmen de Villalba del Alcor (Huelva)» y ubicación «Cádiz».
  - **La web escribe «dedicada a a la…» o «dedicada a A la…»** cuando el texto empieza por «a» o «al»: en la descripción de la página de la marcha (`resumen` en `build.mjs`, hacia la línea 1664) y en la lista del compositor (hacia la línea 1609). La lista de marchas (hacia la línea 1686) ya lo hace bien. Pasa con 296 dedicatorias sin ligar, también con `amparo` e `i-centenario` después del cambio. Las 10 que empiezan por «Dedicada» salen «Dedicada a Dedicada al…».
  - **Textos que describen la obra y no son dedicatoria** (de Marchas de Procesión): «Con Aromas de Madrugá» («Adaptación a varias marchas…»), «Saeta de las Aguas» («Basado sobre un poema…»), «La Conversión de Sarah» («Inspira en la tradición oral…»), «Aparta de mí este Cáliz» («Inspirada en la escena…») y «Hic Sum» (descripción y dedicatoria juntas).
  - **Iguales que en su fuente:** el «)» de más de `maria-santisima-del-subterraneo-pedro-gamez-laserna` (Marchas de Procesión) y las comillas de `elogio-a-cristo-crucificado-pablo-toribio-gil`. No se tocan.
  - **`piedad-manuel-marvizon-carvallo`** («…y a Manuel Cabalgante») tiene 80 letras, el largo de otros textos que Patrimonio Musical corta. No se puede saber si está entera.
  - **Siguen sin ligar**, aunque nombran por su nombre una hermandad del portal en Sevilla (la BNE no da la ciudad): `madre-de-los-desamparados-j-albero` (San Esteban), `i-centenario-de-las-penas-jose-albero-frances` (Las Penas) y `m-stma-del-subterraneo-p-gamez-laserna` (La Cena). Esta última es la misma obra que `maria-santisima-del-subterraneo-pedro-gamez-laserna`, que ya está ligada a La Cena. Ligar es cosa de una revisión con fuente.
  - **No sale en la web:** la discrepancia guardada de `el-prendimiento-francisco-j-gil` («a la Semana Santa de Málaga Banda», de la BNE).
- **Comprobado:**
  - Compilado con la orden del encargo, y otra vez con el `marchas.json` de antes en otra carpeta. Entre las dos solo cambian:
    - las 12 fichas de marcha (la 13.ª, ligada, no enseña el texto);
    - 9 páginas de compositor;
    - `marchas/resto.json`, `search-marchas.json` y 8 trozos de `data/cunao/m/`;
    - en el paquete, `marchas.json`, `buscar-marchas.json` y el manifiesto (versión 0394d764c716);
    - y la hora de los `.ics`.
  - `news.json`, la agenda y `cambios-bandas.json` no cambian.
  - Red de seguridad, con 0. `comprobar-origen` pasa: no ha hecho falta regenerar `portal.json`.
  - Las fuentes de las 13 se han mirado una a una: la nota de la BNE en `marchas-bne.json`, la ficha de Patrimonio Musical en su página y la descripción del vídeo en YouTube.
## 2026-12-01 · Jaén: El Resucitado, con su rejilla de horas (de 10:00 a 15:30) y no con la de la página de al lado
En el programa «Nazareno» de Canal Sur Radio (JAEN 26.pdf, p. 43), El Resucitado comparte página con el Santo Sepulcro y la Soledad del Viernes Santo, pero tiene su propia columna de horas, de 10:00 a 15:30. La lectura del PDF (`jaen-2026.json`) le puso las filas de la rejilla del Viernes Santo (de 19:00 a 0:30) y el día «VIERNES SANTO». Con las horas oficiales de la mañana (11:55 en Bernabé Soriano, 15:15 en la entrada del palio), el plano lo daba 28 horas en la calle, y la compilación avisaba y lo quitaba del menú «Secciones».
- **Qué se cambia:**
  - en `jaen-2026.json` y en `itinerarios-2026.json`, las filas de sus dos columnas bajan 9 horas: la cruz de guía, de 10:00 (salida) a 14:30 (entrada); el palio, de 10:30 (salida) a 15:30 (entrada, a las 15:15 oficiales);
  - en la lectura del PDF, el día es «DOMINGO DE RESURRECCIÓN»;
  - los nombres que la lectura partió: «Pza.» es «Pza. Constitución» (palio, 12:30), «Pza. S.» es «Pza. S. Francisco» y «TEMPLO» es «ENTRADA TEMPLO»; «Cuatro Torres /» es «Cuatro Torres / Constitución» (palio, 11:30), en los dos archivos (desde la revisión 1: en `itinerarios-2026.json` ponía «Cuatro Torres», y no era lo que genera `unir.mjs`);
  - la primera columna es la de la cruz de guía (su cabecera dice «CRUZ DE GUÍA» y «PASO DE PALIO»): «sub» es «cruz de guía» en `jaen-2026.json`, y el tramo se llama así en `itinerarios-2026.json` y en `site/data/recorridos/jaen.json` (antes, «paso»; desde la revisión 1). Con «paso», `datosCalle` de `site/build.mjs` contaba las dos columnas como paso y se quedaba con la que sale más tarde, el palio, y el bloque «En la calle» decía «Sale El Resucitado, 10:30». Ahora, en `data/calle/jaen.json`, la cruz va de las 10:00 a las 14:30 (600 a 870) y el palio de las 10:30 a las 15:15 (630 a 915); en `data/menu/ss.json`, de 600 a 915 y sale a las 10:00 (600), como la ficha y el PDF.
  - El palio recupera «Pza. Constitución» a las 12:30, que el emparejado había perdido. Queda en el mismo punto que el final de Roldán y Marín, donde la calle desemboca en la plaza.
- **La ficha:** con la rejilla buena, la hora de salida de su ficha (`portal.json`, de `build-data.js`) pasa de las 19:00 a las 10:00 (a376ebbf), con la misma fuente. Con el tramo de la cruz de guía, `build-data.js` sigue dando las 10:00 (`portal.json` sale igual, salvo «generado», y no se toca).
- **El plano:** `geocodificar.mjs` y `enrutar.mjs` de Jaén se pasan con la caché del 15-oct, pero en `site/data/recorridos/jaen.json` solo entra El Resucitado, copiado sobre lo publicado. Al volver a generar Jaén entera cambian otras 16 hermandades (sedes y caminos corregidos después del 18-oct, que nadie ha revisado): La Borriquilla, Santa Cena, La Estrella, Caridad y Salud, La Amargura, La Clemencia, El Silencio, El Cautivo, El Perdón, La Buena Muerte, La Lanzada, La Vera Cruz (Los Civiles), La Expiración, El Gran Poder, Nuestro Padre Jesús (El Abuelo) y El Santo Sepulcro. Eso queda para otra tanda. La revisión contó 13 en una copia sin `site/data/sedes/`: allí las sedes salen estimadas, y La Borriquilla, El Gran Poder y El Santo Sepulcro quedan como en lo publicado.
- **Revisión 1 (auditor de datos: APTO con cuatro menores; arreglados aquí):**
  - **«Cuatro Torres / Constitución»** (palio, 11:30), con el nombre bueno, caía por el nombre parcial («constitucion») en la esquina sureste de la plaza de la Constitución, y Melchor Cobo (estimado a medio camino de la salida) se movía con él: idas y vueltas de 30 y 50 m y un rodeo de 389 m (53 en recta). Va con un lugar fijo de El Resucitado (`LUGARES_HERMANDAD` de `geocodificar.mjs`, solo el palio) al vértice de Calle Cuatro Torres donde estaba en lo publicado; Melchor Cobo vuelve también a su sitio. Con un alias de Jaén («Cuatro Torres / Constitución» → Calle Cuatro Torres) habría cambiado también La Lanzada al regenerar Jaén entera, con un rodeo y una ida y vuelta de 50 m nuevos; por eso, solo para El Resucitado.
  - **La plaza de San Francisco, sin rectas.** La plaza (OSM way 182711415, con el Callejón de San Francisco y el Callejón de las Flores) era una isla: la caché solo trae vías con nombre, y las aceras y pasos que la unen a las calles de alrededor no están. Con «Pza. S. Francisco» en el extremo del Callejón de San Francisco, el palio iba en recta de Colón a la plaza (110 m) y de la plaza a Hurtado (126 m); la cruz de guía, de Cerón a la plaza (27 m) y de la plaza a la entrada (298 m), ya en lo publicado. Arreglo, en tres piezas:
    - `uniones-osm-jaen.json` (nuevo; lo leen `enlaces.mjs`, `enrutar.mjs` y `geocodificar.mjs` sin tocar su código): los siete vértices de la plaza a menos de 7 m de un nodo de la red (la regla de Sevilla, 26-nov), en Campanas y Bernabé Soriano (sur), en Calle Parra y en Los Álamos (noroeste). En OSM esas esquinas las unen aceras y pasos sin nombre (vías 592464087, 593125134, 593125135 y 593125181, y el paso 1376566204; Overpass, 1-dic). Probé también solo dos de los siete (dos parejas) y la calle sin nombre que cruza la plaza (way 111690737): o no cumplían en El Resucitado o empeoraban más hermandades al regenerar.
    - «Pza. S. Francisco» (palio, 14:30): un lugar fijo de El Resucitado en el vértice de la plaza más cercano a Colón, la esquina por la que llega desde Colón y Los Álamos (por el nombre parcial caía en el extremo del Callejón de San Francisco, sin salida, y el dibujo entraba y volvía 50 m). La cruz de guía («Pz. S. Francisco», 14:00) ya caía en el vértice sur de la plaza y no cambia.
    - La entrada de El Resucitado, por Hurtado: `punto_entrada` de su templo en `site/data/sedes/jaen.json` (con `rutas/sedes-jaen-correcciones.json`, nuevo, y `sedes.mjs`, que cambia además «actualizado» y el «_leeme» del archivo, ya con estos campos). Es el extremo de Hurtado junto a la basílica (cruce con Ignacio Figueroa, a 14 m del edificio): el palio entra por Hurtado («Hurtado (14:50)», «ENTRADA TEMPLO (15:15)»). Sin él, la entrada se pegaba al final sin salida de Reja de la Capilla, al norte, y el dibujo daba la vuelta a la basílica: con la plaza unida, el último tramo de la cruz habría sido un rodeo nuevo (623 m, 298 en recta), y el del palio ya lo era en lo publicado (552 m, 258 en recta). La salida no cambia (el centro del edificio).
  - **Medido contra lo publicado** (c233afd4), con el banco de la tanda del plano adaptado a Jaén (proyección en su centro; espolones, rodeos y rectas por coordenadas, no por nombre, porque aquí cambian los nombres de los puntos), con la caché sola:
    - cruz de guía: tramos en recta, de 2 (Cerón → Pz. S. Francisco, 27 m; Pz. S. Francisco → entrada, 298 m) a 0; fuera de las calles, de 172 a 36 m; 2.087 → 2.115 m; los mismos dos rodeos (los de la venia, ya publicados) y una ida y vuelta nueva de 10 m en la plaza (por debajo de 20);
    - palio: tramos en recta, de 1 a 1 (salida → Melchor Cobo, 29 m, la de lo publicado); fuera de las calles, de 40 a 16 m; 2.822 → 2.097 m; rodeos, de 4 a 2 (se van Pza. S. → Hurtado, 555 m, y Hurtado → templo, 552 m); se va la ida y vuelta de 50 m de «Pza. S.» y no sale ninguna;
    - contra 821847a3 (la rama de antes de esta revisión): el palio pasa de 3 tramos en recta a 1 y de 76 a 16 m fuera de las calles.
  - **Al regenerar Jaén entera, la unión de la plaza** (frente a regenerarla sin ella) cambia además La Amargura, La Clemencia, El Cautivo, El Perdón y La Expiración, todas ya entre las 16 de arriba: 176 m menos fuera de las calles en total, pero La Amargura (palio, «(Venia)» 20:25) y El Perdón (palio, dos) sacan idas y vueltas nuevas de 50 m, con 84 y 92 m menos fuera de las calles. No entran en este commit; quedan apuntadas para la tanda que revise Jaén entera.
  - **Código común:** el lugar fijo toca `geocodificar.mjs`. Las otras siete capitales salen iguales byte a byte con el `geocodificar.mjs` de antes y con el de ahora (las 8 pasadas con `geocodificar.mjs` y `enrutar.mjs`, en una copia aparte con las cachés de `scratchpad/t30-union`).
- **Fuente:** las horas siguen siendo las del programa de Canal Sur.

## 2026-11-30 · Unión de la tanda del 30-nov: Sevilla, portada, /app/v1/ y protección en una rama (Pablo: «A darle caña con todo» y «Sí, reanuda»; rama `union-30nov`)
Las cuatro ramas APTO, unidas sobre lo publicado (7c19b81a, que sigue siendo `origin/main`) con `git merge --no-ff`, en este orden: `sevilla-30nov`, `portada-30nov`, `app-v1-30nov` y `proteccion-30nov`. `recorridos-30nov` no entra (no está entre las APTO): Huelva queda como en lo publicado.
- **Choques y cómo se han resuelto:**
  - `DECISIONS.md`, en las tres últimas uniones (todas añaden arriba): van todas las entradas, en el orden de unión.
  - `site/build.mjs`, al unir `app-v1-30nov`: las dos ramas añadían código justo antes de `pageCalle()`. La portada, `MENU_SS`, `menuSemanaSanta()` y `fechasJornadas()`; la app, `CALLE_APP`. Se quedan los dos, y `pageCalle()` hace las dos cosas: guarda sus datos en `CALLE_APP` y escribe `data/menu/ss/`. `menuSemanaSanta()` no toca el objeto de `datosCalle()`, así que el paquete de la app lleva lo mismo que `data/calle/`.
  - Sin choque, comprobado a mano: `site/despliegue.mjs` (la app no deja que el service worker guarde `/app/`; protección añade la cabecera COOP; las dos reglas salen en `sw.js` y `_headers`), y la minificación de protección, que coge todo `assets/*.js` y `*.css` al compilar, también los cambios de la portada en `site.js`, `vela.js`, `calle.js` y `portada.css`. Ningún archivo se sirve sin minificar: la compilación no da ningún aviso `::warning::` de `minificar.mjs`. `site.js` pasa de 154.381 a 103.465 bytes, y `sw.js` sale minificado con la regla de `/app/`.
  - Ningún archivo generado choca. Solo `sevilla-30nov` toca `site/data/recorridos/` y `site/data/sedes/`.
- **El plano, generado otra vez** (`sevilla-30nov` toca código común: `geocodificar.mjs`, `enlaces.mjs` y `unir.mjs`). Con las cachés de `t30-sevilla` y sin bajar nada:
  - `unir.mjs`: lo mismo que la rama. Contra `itinerarios-2026.json` solo cambian las «4 de siempre» (El Resucitado de Jaén, El Perdón y Humillación y Piedad de Cádiz, La Lanzada de Huelva), y con el código de lo publicado salen las mismas 4. Entre el código publicado y el de la unión cambian solo las 4 hermandades de Sevilla de la rama: Padre Pío, Divino Perdón, La Milagrosa y Cristo de la Corona.
  - `geocodificar.mjs` y `enrutar.mjs`, las ocho capitales: con el código de la unión y con el publicado, Málaga, Granada, Córdoba, Cádiz, Huelva, Almería y Jaén salen iguales byte a byte. El cambio de código no toca a las otras capitales. Sevilla cambia en las 8 hermandades de la rama, y su archivo coincide con el de la rama menos la salida extraordinaria del Amparo (8-nov). Esa salida ya entra al regenerar con el código publicado, y la rama la deja fuera a propósito. Se dejan los archivos de la rama.
  - `rutas/sedes.mjs sevilla`: igual que la rama, menos la fecha.
- **Medidas contra lo publicado** (banco de `local/banco-plano`, con los criterios de `tanda-plano/variantes.cjs`):
  - **Sevilla**, fuera de las calles: de 13.200 a 12.952 m con la caché sola, y de 12.664 a 12.384 m con las uniones como calles. Son las cifras de la rama.
  - Rodeos (más de 300 m y más del doble de la recta): de 29 a 27. Espolones de 20 m o más: de 249 a 242.
  - Con `rodeos.cjs` no sale ningún espolón nuevo. Los tramos que se alargan más de 30 m son de El Carmen Doloroso y Pasión y Muerte: ahora salen y entran en su templo, y antes se estimaban encima del punto siguiente.
  - `fuera-de-calle.cjs` solo mira los tramos que siguen existiendo, así que da de 12.928 a 12.952. El «paso» de La Milagrosa (272 m fuera) se ha partido en su cruz (68 m) y su palio (68 m), y El Carmen Doloroso suma 32 m por la pasarela del bulevar, que la caché no trae.
  - **Huelva**: sin cambios (archivo idéntico). 10.952 m fuera de las calles, 21 rodeos y 62 espolones de 20 m o más, antes y después.
  - Las copias del banco con las rutas ajustadas están en `scratchpad/t30-union-pruebas/` (no van al repositorio).
- **Comprobado:**
  - Dos compilaciones (12.143 páginas cada una).
  - El paquete `/app/v1/`: la versión (31121a0c5778) y las 27 huellas del manifiesto son iguales en las dos. Solo cambia su `fecha`: el manifiesto publicado da 404 y se escribe uno nuevo cada vez, como está previsto. Contra la compilación de la rama de la app cambian `recorridos/sevilla.json` y `sedes/sevilla.json`, que ya llevan lo de Sevilla, y `agenda.json`, por el día.
  - Los JS y CSS servidos, iguales en las dos.
  - `news.json`, la agenda y `cambios-bandas.json` no cambian.
  - Red de seguridad, con 0 (con el paso nuevo del paquete de la app: «todo cuadra»).
  - El menú «Secciones» con el reloj de prueba (el script de la rama de la portada), servido de una copia, en Chromium y WebKit a 390 px: Domingo de Ramos, Madrugá, Córdoba y fuera de temporada, sin errores en la consola. El plano de sedes de Sevilla sale con 71 sedes (El Carmen Doloroso).
- **Descartado:**
  - Dejar el `sevilla.json` regenerado, con la salida del Amparo: la rama la deja fuera a propósito.
  - Resolver a mano algún archivo generado: no ha hecho falta.

## 2026-11-30 · Sevilla: lo que quedaba del plano (paso 2): El Carmen Doloroso y Pasión y Muerte salen de su templo, y la plazuela de Santa Ana y el bulevar de la Alameda, unidos a la red (Pablo: «A darle caña con todo» y «Sí, reanuda»; rama `sevilla-30nov`)
Los cinco pendientes del plano de las tandas del 26 y 27-nov (motivos en las correcciones y en las entradas de esos días). Entran tres; San Pablo y la red con las vías sin nombre del centro se quedan fuera, con sus números.
- **Revisión 1 (auditor de mapas: NO APTO por tres tramos que no seguían la Nómina; arreglados con los puntos que propuso y probó, medidos otra vez aquí):**
  - **Pasión y Muerte iba por Luca de Tena y no por Victoria** (Nómina de vísperas: «…Pagés del Corro, Victoria, Rodrigo de Triana, Plazuela de Señora Santa Ana…»). La red sí une Victoria con Rodrigo de Triana, pero Luca de Tena era 4 m más corta. Ahora «Pagés del Corro» (paso) va a la esquina de Victoria (la misma vía 28604425), y «Pl. Santa Ana» (paso) y «Parroquia de Santa Ana» (cruz) se fijan en la plazuela, donde estaban, llegando por el cruce de Victoria con Rodrigo de Triana. Los dos tramos van por Victoria (68 m) y Rodrigo de Triana (137 m). La cruz pasa de 2.200 a 2.204 m y el paso de 2.516 a 2.521 m; sin espolones ni rodeos, y 0 m fuera de las calles.
  - **Montesión daba la vuelta a una manzana por Santa Bárbara y llegaba a la Campana por Javier Lasso de la Vega y Tarifa**, sin bajar por Jesús del Gran Poder (Nómina, p. 6: «…Trajano, Conde Barajas, Jesús del Gran Poder, plaza del Duque de la Victoria (lado oeste), CARRERA OFICIAL»). Lo que se dice más abajo («va por Trajano y Conde Barajas, como su Nómina») solo era verdad hasta Conde Barajas. «CAMPANA» vuelve a su punto de lo publicado (se había ido 13 m, a la calle Campana), llegando por dos nodos de Jesús del Gran Poder: baja por ella unos 340 m hasta la plaza del Duque. La cruz pasa de 4.173 a 4.189 m y el palio de 4.260 a 4.276 m; se va el espolón de 10 m de la Campana, no sale ningún rodeo, y fuera de las calles queda igual (32 y 32 m).
  - **El palio de La Milagrosa iba por Manuel Machado y se saltaba Arzobispo Salcedo** (paso 1; Nómina de vísperas: «…Almotamid, Arzobispo Salcedo, Alfonso XI, Gran Plaza…»). «Alfonso XI» llega ahora por los cruces de Arzobispo Salcedo con Almotamid y con Alfonso XI: Almotamid (45 m), Arzobispo Salcedo (109 m) y Alfonso XI (68 m), 24 m más. Sin espolones ni rodeos; fuera de las calles, igual (68 m).
  - Solo cambian esas tres hermandades. Fuera de las calles, el total de Sevilla sigue en 12.952 m (caché sola) y 12.384 m (con las uniones como calles). Las extraordinarias, iguales que en lo publicado.
  - **El Carmen Doloroso, cruz: con el criterio del banco tal cual, falla.** Con la caché sola pasa de 0 a 32 m fuera de las calles (y `tanda-plano/variantes.cjs`, con su umbral de +10 m, lo marcaría). Son los 52 m de la pasarela del bulevar (vía 1268431572), que la caché no trae. Se acepta porque es un paso que existe: el revisor la miró en la API de OSM (highway=footway, versión 5 del 16-01-2026, la misma geometría), y está en `site/data/planos/sevilla.json`, a 0,4 m, así que en la web se dibuja sobre ella. Contando las uniones como calles, 0 m.
  - **Las «paradas» (de 24 a 18)** salen de un `paradas.cjs` propio del banco de esta rama. Con `evaluar.cjs` del banco del plano salen de 3 a 1 en los tramos que cambian. Las dos mejoran, pero no son la misma medida.
  - **Quedan, y ya estaban en lo publicado:** la cruz de La Milagrosa sigue con el espolón de 30 m de Arzobispo Salcedo, va por Almotamid y Espinosa de los Monteros en vez de por Arzobispo Salcedo y Alfonso XI, y entre Ciudad Jardín y Antonio de Nebrija va por Francisco Buendía, Varela de Salamanca y Juan Bautista Vázquez (la Nómina pone Cardenal Rodrigo de Castro); se arreglaría con un `llega_por`, como el palio, en otra tanda. Montesión va de Correduría a la Alameda por Marco Sancho, Cruz de la Tinaja (con escalones), Joaquín Costa y Niño Perdido: en la caché, Correduría acaba en Amor de Dios, a 20 m de la Alameda. Y el palio de La Esperanza de Triana hace un zigzag de 5 y 11 m al bordear la plazuela, por debajo de cualquier umbral.
- **Cómo se ha medido.** Cada cambio por separado, contra lo publicado (7c19b81a) y contra el paso 1, con los criterios de las tandas del plano: ningún espolón nuevo de 20 m o más (salvo con 100 m menos fuera de las calles), ningún rodeo nuevo (más de 300 m y más del doble de la recta) y no más metros fuera de las calles. Banco en `scratchpad/t30-sevilla-pruebas/p2/` (no va al repositorio): `medir.cjs`, el de la tanda con una opción `--uniones` para contar como calles las vías de `uniones-osm-sevilla.json` (son vías de OSM sin nombre que la caché no trae; con la caché sola cuentan como «fuera»). Se dan las dos cifras.
- **1. El Carmen Doloroso: sede en Omnium Sanctorum**, que estaba en «templo_encontrado».
  - «punto»: el nodo de Feria frente a la fachada (a unos 10 m de su borde). «salida_por»: el cruce de Peris Mencheta con Mata y los dos extremos de Belén; «entrada_por»: los dos extremos de Guadiana. Es la Nómina oficial de 2026 (p. 4): sale por «Feria, Peris Mencheta, Mata, Belén, plaza Alameda de Hércules (bulevar), Trajano…» y entra por «…Feria, Guadiana, Peris Mencheta y Feria».
  - **El bulevar de la Alameda:** entra en las uniones la vía 1268431572, una peatonal sin nombre de 52 m que cruza el bulevar de Arias Montano a Vulcano, anclada a la red en los dos lados (Overpass, 30-nov). Sin ella, la cruz iba de Feria al punto «Leonor Dávalos» por el norte de la Alameda (601 m, entrada del 27-nov). Ahora va por Belén, baja por la Alameda y la cruza por Vulcano.
  - En el palio, «Belén» (16:00) y «Alameda de Hércules» (16:30) se quedan donde estaban en lo publicado (LUGARES_HERMANDAD). Con la sede en Feria, Belén caía en su extremo de Mata y el dibujo volvía 30 m; y con Belén fijo, la Alameda se quedaba encima de él (una parada de media hora).
  - **Efecto:** la cruz pasa de 3.777 a 4.353 m (antes salía, estimada, de Leonor Dávalos) y el palio de 4.489 a 4.342 m, con un rodeo menos. Ningún espolón nuevo. Fuera de las calles, 0 m en los dos tramos contando el paso del bulevar como calle (32 m con la caché sola, en la cruz). Tres paradas menos: la salida y la entrada estimadas encima de Leonor Dávalos y de Guadiana, y la cruz, que pasaba media hora en el mismo punto de Feria.
  - El plano de fuera de temporada pasa de 70 a 71 sedes.
- **Montesión, por el bulevar.** Con el paso del bulevar, su dibujo cambiaba: «Jesús del Gran Poder» caía en el cruce con Arias Montano, 260 m al norte, y el dibujo cruzaba el bulevar por Vulcano (antes daba la vuelta por el otro lado de la Alameda). Su Nómina (p. 6) va por «Feria, Correduría, Alameda de Hércules, Trajano, Conde Barajas, Jesús del Gran Poder…»: ahora «Jesús del Gran Poder» (cruz y palio) va al cruce con Conde Barajas, llegando por Trajano, y «Alameda de Hércules» (cruz), al cruce con Niño Perdido (caía 40 m al norte: ida y vuelta de 30 m). Después de Conde Barajas bajaba por Santa Bárbara y no por Jesús del Gran Poder: arreglado en la revisión 1, arriba. Ya no usa el paso del bulevar. Contra lo publicado: la cruz pasa de 4.632 a 4.173 m y el palio de 4.636 a 4.260 m; un rodeo menos en la cruz; se va el espolón de 30 m de la Alameda y aparece uno de 10 m en la Campana (por debajo de 20); fuera de las calles, igual (32 y 32 m).
- **2. Pasión y Muerte: sale de San Juan Bosco.** La sede canónica (el Buen Aire) no está en OSM y sigue sin «templo», así que no sale en el plano de fuera de temporada. Lo que entra es la «salida» de 2026: Parroquia de San Juan Bosco (way 427751618), según la Nómina de vísperas de 2026 del Consejo, que también da el itinerario.
  - **«cortes»** (nuevo en `uniones-osm-sevilla.json` y `enlaces.mjs`): la calle Condes Bustillo no tiene vértices frente a la iglesia (los más cercanos, a 112 y 135 m). El «punto» se pone sobre la vía, en la recta entre esos dos vértices, frente al lado de la iglesia que da a la calle (a 9 m), y entra en la red partiendo esa arista. No es una calle nueva: `enlaces.mjs` da error si el punto se aparta más de 1 m de la recta, y `enrutar.mjs` comprueba sus dos anclas como las de las demás uniones. El 27-nov se probó desde los dos vértices: espolones de 50 m.
  - «salida_por»: el cruce con Evangelista; «entrada_por»: el cruce con San Jacinto. Es la Nómina: «Condes de Bustillo, Evangelista…» y «…San Jacinto y Condes de Bustillo».
  - Cuatro puntos en un vértice de su calle en el camino, con LUGARES_HERMANDAD, que admite ya `tramos` (solo vale en esos tramos):
    - paso: «Trabajo» (21:00), a mitad de Trabajo entre Prosperidad y Febo, llegando por Prosperidad; y «Pagés del Corro» (21:30), llegando por Febo y Evangelista, en la esquina de Victoria desde la revisión 1 (arriba);
    - cruz: «Rodrigo de Triana» (23:00), en el cruce con Fabié, llegando por Pureza y Fabié; y «San Jacinto» (23:30), en el cruce con Rodrigo de Triana.
    - Con la salida nueva cambiaba el punto anterior de varias calles, y cercano() las llevaba a otro extremo. Salían espolones de 50 m en Trabajo, Pagés del Corro y San Jacinto, los mismos que el 27-nov.
  - **Efecto:** la cruz pasa de 1.401 a 2.200 m y el paso de 1.717 a 2.516 m: la salida y la entrada, que se estimaban a 146 y 609 m de su punto nuevo, ya salen de la iglesia. Fuera de las calles, de 80 a 0 m y de 64 a 0 m (con la plazuela de Santa Ana). Se van los tres espolones de lo publicado (Evangelista 50 m en el paso; Pureza 30 m y Rodrigo de Triana 50 m en la cruz), y no hay ninguno nuevo ni rodeos. Tres paradas menos.
  - **Probado y descartado:** que la cruz dé la vuelta por Prosperidad, Trabajo y Febo, como la Nómina. Serían 589 m entre dos puntos a 232 m en recta: un rodeo por el criterio. Va por Evangelista, como en lo publicado (el paso sí da la vuelta).
- **4. La plazuela de Santa Ana, unida a la red** con los tres contiguos que se quitaron el 26-nov.
  - Aquel día se quitó por dos cosas. En Pasión y Muerte, la ida y vuelta de la cruz pasaba de 55 a 165 m; ya no pasa, con lo de arriba. Y en el palio de La Esperanza de Triana salía una parada nueva: repartir() llevaba «Párroco Don Eugenio» (13:00) al cruce con Pureza, encima del punto siguiente (Pureza, 13:30).
  - Ese punto se queda donde estaba en lo publicado (LUGARES_HERMANDAD, solo en el palio). En La Esperanza de Triana solo cambia el tramo de la plazuela: de 33 m en recta a 43 m bordeando la plaza.
  - **Probado y descartado:** arreglarlo en repartir(), sin mover un punto encima del siguiente (a menos de 1, 5 o 20 m). En Sevilla solo cambia este caso, pero también cambia Córdoba y Huelva, y Huelva la lleva otra rama. Queda para otra tanda.
- **3. San Pablo: no entra.** Su web da el itinerario «Parroquia de San Ignacio de Loyola, Virgen del Rosario, Avda. de Pedro Romero…», y la Nómina, «calle Señora del Rosario». Su dirección, en la misma web, es «C/ Jesús Cautivo y Rescatado, s/n».
  - Ninguna vía de OSM se llama así (ni en la caché ni en Overpass del 30-nov), y ninguna fuente dice cuál es.
  - La peatonal sin nombre del lado norte de la parroquia (way 1155299130), que sale a Pedro Romero, es la candidata. Probada (sin commit) como unión, con el «punto» en su vértice junto a la parroquia: el plano pasa de 784 a 724 m fuera de las calles en la cruz y de 684 a 624 m en el palio (caché sola), sin espolones ni rodeos nuevos, y se va uno de 10 m en Pedro Romero.
  - Entra si Pablo, o la hermandad, confirman que sale por ahí.
- **5. La red con las vías sin nombre del centro: no entra.** Pruebas, contra lo de arriba:
  - **Todas** (10.662 vías: peatonales, aceras, caminos, calles de servicio, residenciales y sin clasificar; sin túneles ni vías privadas). Cambian 68 hermandades. Contando esas vías como calles, el total fuera de las calles baja de 10.212 a 8.904 m. Pero hay espolones nuevos en 8 hermandades (de 20 a 50 m: Bendición y Esperanza, La Paz, Padre Pío, La Milagrosa, La Estrella, La Macarena, El Cachorro y La Soledad de San Lorenzo) y 11 tramos con un rodeo nuevo, casi todos en los puentes de Triana: por ejemplo, de Reyes Católicos al Puente de Triana, 663 m con 174 en recta. Además, 11 tramos sacan más trazado fuera de las calles: el palio de La Paz, +244 m; la cruz de Las Aguas, +136 m…
  - **Solo peatonales** (5.532 caminos peatonales, sin los marcados como acera; 506 peatonales y 49 calles de coexistencia; sin túneles), como aristas a las que no se engancha ningún punto (un parche de prueba en `enrutar.mjs` y `geocodificar.mjs`, que no se queda). Cambian 65 hermandades y el total baja de 11.104 a 9.472 m. Pero hay espolones y rodeos nuevos en La Paz (de Avda. Borbolla a la Plaza de España, 629 m con 120 en recta), La Macarena, La Esperanza de Triana y La Soledad, y El Valle saca 4 y 8 m más fuera de las calles.
  - **Solo las 558 peatonales y calles de coexistencia sin nombre**, como aristas. Cambian 10 hermandades. Solo falla La Paz, con el mismo rodeo, que viene de una sola vía (la 40673684). **Sin ella cumple:** cambian 9 hermandades, sin nada nuevo y con los mismos metros fuera de las calles. Mejora poco:
    - La Estrella, 205 m menos y un rodeo menos en cada tramo;
    - Los Servitas pierde un espolón de 50 m en la plaza de Santa Isabel;
    - el palio de La Macarena, 70 m menos.
    - Para meterlo haría falta el parche de las aristas y bajar esas vías a la caché, que no está en git, con un script como `callejero-extra-sevilla.mjs`. No compensa en esta tanda.
  - **Propuesta:** meter como uniones, una a una, solo las vías que dan esas mejoras, como las islas del 26-nov.
- **Código:**
  - `enlaces.mjs`: los «cortes» de `uniones-osm-sevilla.json`.
  - `geocodificar.mjs`: LUGARES_HERMANDAD admite `tramos`, y tiene los lugares de arriba con su porqué en el comentario.
  - Sin cortes ni `tramos`, todo sale igual que antes.
- **Efecto en el plano, contra lo publicado:**
  - cambian 8 hermandades: las 4 del paso 1, más El Carmen Doloroso, Montesión, Pasión y Muerte y La Esperanza de Triana;
  - fuera de las calles, de 13.200 a 12.952 m con la caché sola, y de 12.664 a 12.384 m con las uniones como calles. Solo el paso 2: de 13.064 a 12.952 m, y de 12.528 a 12.384 m;
  - paradas (dos puntos seguidos con hora distinta a menos de 5 m), de 24 a 18;
  - ningún espolón ni rodeo nuevo, salvo los de La Milagrosa, que cambia de tramos en el paso 1 (ver esa entrada);
  - las extraordinarias quedan iguales.
- **Dibujos del antes y el después** (no van al repositorio): `scratchpad/t30-sevilla-pruebas/dibujos/carmen-antes-despues.jpg`, `montesion-…`, `pasion-…` y `esperanza-…`.

## 2026-11-30 · Sevilla: lo que quedó suelto de los recorridos el 25-nov (Pablo: «A darle caña con todo»; rama `sevilla-30nov`)
Los siete pendientes de Sevilla del Historial del 25-nov, mirados contra lo publicado (7c19b81a). Cuatro ya estaban resueltos desde el 26-nov y solo se comprueban; los otros tres se arreglan aquí.
- **Ya resueltos, comprobados:**
  - *Fuente mal atribuida en 7 tramos* (26-nov, `ORIGEN` en `unir.mjs`): Pino Montano, La Misión, Redención, La Quinta Angustia y Los Gitanos citan ya la rejilla del Consejo en `itinerarios-2026.json` y en el plano.
  - *«Caminodelos Toros»* (26-nov, Pino Montano en `A_MANO`): sale «Camino de los Toros» en la cruz y en el palio.
  - *El templo de La Sed* (26-nov): Parroquia de la Concepción (OSM way 72800137), con la historia de la hermandad como fuente; su salida y su entrada van a la sede.
  - *«San Miguel» en la carrera oficial* (26-nov, `geocodificar.mjs`): los 121 puntos con hora caen en la Puerta de San Miguel, entre la Plaza y Palos; los 6 sin hora, en la calle San Miguel, justo antes de la Campana (La Borriquita, Cristo de Burgos, El Valle, Pasión y La Sagrada Mortaja).
- **Nombres partidos en dos renglones, ahora comprobados con la geometría del PDF.** El 26-nov se unieron con una lista de pares mirados en la página (`UNIR`). `tools/itinerarios/comprobar-renglones.py` (nuevo) lo comprueba sin mirar: saca del PDF cada celda (la franja, entre los centros de las horas del margen, y la columna, entre los bordes de los rectángulos de Canal Sur o los filetes del Consejo) que tenga dos o más renglones que no sean solo una hora, y busca su texto en `itinerarios-2026.json`, en esa jornada y franja. Sale con error si alguna celda está solo a trozos.
  - Canal Sur (`SEVILLA 26.pdf`): 157 celdas de varios renglones, 121 unidas, 0 partidas. Las 36 restantes son de columnas que no se usan, porque esas hermandades van copiadas a mano o de la rejilla del Consejo (Viernes de Dolores y Sábado de Pasión, Redención, Los Javieres, Dulce Nombre).
  - Consejo, p. 2, mitad izquierda (Viernes de Dolores): 73 celdas, 47 unidas, 0 partidas. Las 26 restantes son todas de Bendición y Esperanza, que va de Canal Sur.
  - Con pdfplumber 0.11.10 (el que da `uvx --from pdfplumber`). Con la 0.11.5 algunas celdas del Consejo salen con dos renglones superpuestos letra a letra («RP ae mri óo nd Ris eta» por «Periodista Ramón Resa») y se quedan sin casar.
  - Consejo, pp. 3-18: sus celdas son de un solo renglón. La mitad derecha de la p. 2 (Sábado de Pasión) lleva otra escala de horas y va entera en `A_MANO`.
  - De paso, en Cristo de la Corona (Consejo, p. 2) el lector quitaba el «)» del último renglón: «Salida (Pta del Perdón)» y «Entrada (Pta del Perdón)» se escriben ya como están impresos (`CORREGIR`). Solo cambia el texto; los dos puntos siguen en la sede.
- **La Milagrosa: la cruz y el palio del Consejo** (`A_MANO`, rejilla del Consejo, p. 2).
  - Antes se usaba la columna única de Canal Sur (p. 14): la cruz de guía con la recogida del palio en rojo. El plano la dibujaba como un solo «paso» que entraba a las 22:40, volvía a salir por Fernández de Ribera y entraba otra vez a las 0:00, y tenía «Parque García Lorca» y «Fernández» estimados.
  - El Consejo trae sus dos columnas, «CRUZ DE GUÍA» y «PALIO». Copiadas celda a celda de la capa de texto, con la posición de cada renglón, y cotejadas con la página a 400 ppp: coinciden en todas las celdas. La cruz coincide calle a calle con la columna de Canal Sur. El palio sale a las 17:10 y la cruz entra a las 22:40, como pone la rejilla.
  - Alias nuevos (`alias-calles-sevilla.json`), cada uno comprobado en la caché, en el barrio: «Cardenal Rod. de Castro» → Calle Cardenal Rodrigo de Castro (way 30186809); «Villegas y Marmolejo» → Calle Villegas Marmolejo (way 30184169; la cruz lo escribe sin la «y»); «Parque García Lorca» y «Parque Fed. García Lorca» → Calle Federico García Lorca (way 30184173).
    - El parque Federico García Lorca (OSM way 45110558, mirado con Overpass el 30-nov) lo cierran Villegas Marmolejo, Federico García Lorca, Marqués de Nervión y Fernández de Ribera. La Nómina de vísperas pone «…Villegas Marmolejo, parque Federico García Lorca, Marqués de Nervión, Fernández de Ribera…», y la calle Federico García Lorca es el lado del parque que une las dos primeras con la tercera.
  - Tres puntos en un vértice de su calle, en el camino (`LUGARES_HERMANDAD`, como «calle», igual que San Esteban en Los Negritos):
    - «Parque García Lorca» (cruz), en el extremo de Federico García Lorca en Marqués de Nervión, llegando por el de Villegas Marmolejo. Con el alias solo caía en este último, y la cruz bajaba por Villegas Marmolejo hasta Fernández de Ribera: el otro lado del parque, sin Marqués de Nervión.
    - «Marqués de Nervión» (palio): el vértice entre Federico García Lorca y Fernández de Ribera. Caía 30 m más al norte, y el dibujo iba y volvía (espolón de 30 m).
    - «Alfonso XI» (palio): el vértice siguiente al cruce con Arzobispo Salcedo, camino de Gran Plaza. Caía en el más cercano a Almotamid, 40 m al sureste del cruce (espolón de 30 m). Desde la revisión 1 llega también por Arzobispo Salcedo, como la Nómina («Almotamid, Arzobispo Salcedo, Alfonso XI, Gran Plaza»); antes iba por Manuel Machado.
- **Horas de la Nómina de vísperas del Consejo** («Horarios e itinerarios de las hermandades de penitencia que efectúan estación en los días previos a la Semana Santa», marzo de 2026, `nomina_previas.pdf`; es la `hora_fuente` de esas fichas en `portal.json`).
  - Da para cada cofradía una «Salida» y una «Entrada». La salida es la de la cruz de guía y la entrada la del último paso: lo confirman las que la rejilla sí trae (Padre Pío 15:10, Torreblanca 16:45 y 2:15, San José Obrero 16:55 y 0:50, Pino Montano 17:45 y 2:20).
  - Se ponen, con `nomina` en `A_MANO` y `horas_fuente` en la hermandad, las que la rejilla no trae:
    - **Divino Perdón: la cruz de guía sale a las 17:30** (era el pendiente del 25-nov), y el palio entra a la 1:00;
    - Padre Pío: el palio entra a la 1:30;
    - La Milagrosa: la cruz sale a las 16:30 y el palio entra a las 0:00.
  - **Padre Pío, la hora exacta de salida del palio, sigue pendiente:** la rejilla solo da la franja de las 16:00, la Nómina solo la de la cofradía (15:10) y Canal Sur (p. 14) no la trae. Se buscó en la web: solo salen páginas que no son oficiales (planomato.com y otras), que no valen como fuente, y tampoco la dan.
- **Regeneración:** `unir.mjs` (se toman solo las cuatro hermandades de Sevilla que cambian: Padre Pío, Divino Perdón, La Milagrosa y Cristo de la Corona; las «4 de siempre» y el orden, como estaban), y la cadena del plano: `rutas/sedes.mjs`, `geocodificar.mjs` y `enrutar.mjs`. `sedes/sevilla.json` y `portal.json` no cambian (solo su fecha, que se deja). Las extraordinarias de `recorridos/sevilla.json` quedan como en lo publicado (al regenerar entra la del Amparo, del 8-nov).
- **Efecto en el plano, contra lo publicado** (banco de `local/banco-plano`, con los criterios de `tanda-plano/variantes.cjs`):
  - cambian solo esas cuatro hermandades; en Padre Pío, Divino Perdón y Cristo de la Corona, solo las horas y los dos textos de arriba (ningún punto se mueve);
  - fuera de las calles, todo Sevilla: de 13.200 a 13.064 m. La Milagrosa pasa de 272 m (su «paso») a 68 en la cruz y 68 en el palio: los últimos metros hasta el centro de la parroquia, como antes;
  - ningún espolón nuevo y ningún rodeo nuevo (camino de más de 300 m y más del doble de la recta). En la cruz de La Milagrosa sigue el espolón de 30 m de Arzobispo Salcedo, que ya estaba en lo publicado;
  - el palio de La Milagrosa es un tramo nuevo: 3.060 m, sin espolones ni rodeos;
  - dibujo del antes y el después: `scratchpad/t30-sevilla-pruebas/milagrosa-antes-despues.jpg` (no va al repositorio).
- **Probado y descartado:**
  - La Milagrosa sin alias: sus cuatro puntos estimados dejaban el total en 13.332 m (132 más que lo publicado). Con los alias de Cardenal Rodrigo de Castro y Villegas Marmolejo, en 13.216 m. Con el del parque, en 13.064 m, pero con dos espolones nuevos de 30 m en el palio y la cruz por el otro lado del parque; de ahí los tres vértices.
  - Tomar las horas de páginas que no son oficiales.
- **Pendiente, visto de paso:** 52 de las 70 sedes de Sevilla citan Wikipedia como fuente del templo en `sedes/sevilla.json` (entre ellas La Milagrosa, Padre Pío y Cristo de la Corona, cuyo templo nombra la rejilla del Consejo en su cabecera). Viene de la ficha de `portal.json` y no se toca aquí.

## 2026-11-30 · Menú «Secciones» en Semana Santa: las cofradías que están en la calle (Pablo: «A darle caña con todo»; pendiente desde el 13-nov)
- **Antes:** el bloque «En la calle» del menú solo conocía las salidas extraordinarias (`itinerarios-extraordinarios.json`); en Semana Santa habría enseñado las sedes o una extraordinaria.
- **Ahora**, en Semana Santa, enseña lo de la jornada, con el diseño C «Mosaico» de siempre (mismo bloque, mismos rótulos, el trozo de plano a la derecha):
  - **alguna en la calle:** «Ahora en la calle», «Sevilla · Domingo de Ramos», «7 cofradías» y una destacada con su sitio: «La Paz, por Tetuán». En el plano, los recorridos de las que están en la calle, un punto donde va cada una y, la destacada, con lo andado, su templo y su halo. Cada vez que se abre el menú se destaca otra. Botón «Verlas en el plano» (con una sola: «Seguirla en el plano», con su ficha abierta), que lleva a «En la calle» en esa jornada y a esa hora (`?dia=…&t=…`);
  - **aún no ha salido ninguna, o faltan por salir:** «Hoy, 13:00», «Domingo de Ramos en Sevilla», «9 cofradías; la primera, La Paz» (o «3 por salir; la próxima, …»), con todos los recorridos de la jornada;
  - **mañana:** igual, con «Mañana, …» («Esta noche, 00:00» si la jornada empieza de madrugada, como la Madrugá);
  - **la jornada que cruza la medianoche:** a las 01:00 del Viernes Santo salen a la vez el Jueves Santo y la Madrugá («Sevilla · Jueves Santo y Madrugá»). Las horas van en minutos del día de su jornada (más de 1.440 pasada la medianoche), como en «En la calle».
  - **Qué capital:** la tuya (la elegida en «Tu capital» o la de la página), si tiene algo ese día; si no, la que antes toque y, entre varias con cofradías en la calle, una distinta cada vez.
  - **Fuera de la Semana Santa, todo igual:** si hoy, ayer o mañana no es una jornada, o la temporada está en «fuera», no se pide nada nuevo y el bloque sigue con las extraordinarias o las sedes.
  - **Los recorridos son los del último itinerario publicado.** Si aún son de otro año, se dice: «(horario de 2026)»; si son del año en curso, «(según su horario)».
- **Cómo:**
  - `build.mjs`, `menuSemanaSanta` (desde `pageCalle`, con los mismos datos que el plano, `datosCalle`): `data/menu/ss.json` (por capital y jornada, cuándo está en la calle cada cofradía: 20 KB, 5 comprimido), `data/menu/ss/<capital>-<jornada>.json` (los recorridos del paso, a 5 m con Douglas-Peucker y la hora de cada punto: de 1 a 12 KB) y `data/menu/ss/<capital>.json` (el fondo: calles principales y río a 1,5 km de sus recorridos, en coordenadas relativas: Sevilla 90 KB, 42 comprimido). `menu.json` lleva la temporada, la fecha de cada jornada y su año (`ss`, menos de 1 KB).
  - «En la calle», con el criterio de `calle.js` (lo está si la cruz de guía o el paso van por su tramo): desde que sale la cruz (o el paso) hasta que entra el último paso. Se calcula al compilar, de los mismos recorridos; `calle.js` lleva una nota para cambiar los dos a la vez.
  - `site.js`: la regla de temporada (`fueraDeTemporada`) es ya una sola para el plano de la portada y para el menú; `mPos` y `mRuta` (dónde va a una hora y cómo se pinta) las usan las extraordinarias y la Semana Santa.
  - Se escriben todo el año (como `data/calle`, que ya lleva estos recorridos): 71 archivos más, 1 MB. Así no depende de que se compile justo el Viernes de Dolores.
  - Una cofradía que estaría más de 18 h en la calle es un horario mal leído y no sale en el menú; la compilación avisa. Hoy: **Jaén, El Resucitado** (Domingo de Resurrección: de 19:30 a las 23:30 del lunes), que sin esto saldría «en la calle» todo el lunes de Pascua. Hay que corregir sus horas en los recorridos (el plano tiene el mismo fallo).
- **Reloj de prueba:** `?reloj=2027-03-21T18:00` (hora de Madrid) pone el reloj del menú en esa hora, que sigue andando; se guarda en la pestaña y `?reloj=` lo quita. Una franja roja arriba lo avisa. **Solo en local (localhost, 127.0.0.1) y en las vistas previas de Cloudflare (`*.pages.dev`)**: en ochocapitales.com (y en la copia de GitHub Pages) manda siempre la hora de verdad.
- **Descartado:**
  - pedir `data/calle/<capital>.json` desde el menú (1,35 MB en Sevilla, con todo el plano) o meter las ventanas en `menu.json` (todo el año, 13 KB más en cada apertura del menú);
  - el fondo con todas las calles (de 30 a 430 KB por jornada) o un fondo por jornada (en Sevilla, de 30 a 180 KB cada una);
  - compartir `enTramo` de `calle.js` con `site.js` en el navegador: `calle.js` solo se carga en «En la calle» y `site.js` en todas las páginas;
  - simular la hora con el reloj falso de Playwright (`page.clock`): vale para las pruebas, pero no para mirarlo en un iPhone de verdad.

## 2026-11-30 · «Enciende la vela»: la vuelta con Atrás y el iPhone SE con las barras de Safari
- **Atrás (caché de ida y vuelta, bfcache):** portada → vela encendida → «Fechas y qué traerá cada capital» → «Próxima» → Atrás.
  - **Antes:** la calle de la portada seguía donde se quedó al irse (a 390×844, 3,0 s de camino por detrás de «Próxima»), con la frase de entonces, y durante la transición se veían dos calles de distinto tamaño, una encima de otra.
  - **Ahora** sigue por donde iba «Próxima» (la misma frase y la misma calle), y la transición encaja las dos escenas por abajo a la izquierda, como a la ida (`acerca`, `.oc-vela-vt`). Medido: la portada vuelve a 4.311 ms de camino, frente a 3.808 en «Próxima» medio segundo antes.
  - Las dos escenas guardan dónde van mientras andan (cada 0,2 s, con las frases, y al pararse), no solo al irse: al volver con Atrás, Chrome enseña la portada **antes** de que «Próxima» reciba su `pagehide`, y lo que se guardaba ahí llegaba tarde (lo leía la portada con el dato de la ida). Si seguía andando, a lo guardado se suma lo que ha pasado.
  - **Atrás sin esa caché** (la portada se vuelve a cargar; así vuelve el WebKit de las pruebas, y puede hacerlo Safari): antes, la vela volvía a estar apagada; ahora, si se llega de «Próxima» andando (hace menos de 15 s), la vela ya está encendida, los textos puestos y la calle sigue por donde iba.
  - Una vela que no se llegó a encender se queda apagada al volver.
- **iPhone SE con las barras de Safari (375×548):** entre la cabecera y la barra quedan 443 px (403 en «Próxima», con las migas), y la escena medía al menos 560 (520).
  - **Antes:** el suelo quedaba 117 px detrás de la barra de pestañas y los pies del nazareno, 72 (en «Próxima», 82).
  - **Ahora**, con menos de 560 px libres (ventana de menos de 666 px de alto, hasta 700 de ancho), la escena mide lo que queda libre y los textos se aprietan: van más arriba (a 24 px), la frase a 15 px, el título a 46 y la cifra a 50. Ocupan unos 300 px en vez de 388. La calle sigue empezando debajo del botón y no pasa del tamaño que tiene a 375×667. A 375×548: el suelo 1 px por encima de la barra, los pies a 38 px (en «Próxima», a 28). La calle es más pequeña (0,66 y 0,48 px por unidad, frente a 0,80 y 0,62 a 375×667).
  - De 666 px de alto para arriba no cambia nada (375×667, 390×844 y 430×932 miden lo mismo que antes).
- **Descartado:** que los textos pisen la calle en pantallas bajas (las fachadas son claras de día y el texto no se leería); que la portada bloquee el primer pintado hasta que llegue `vela.js` al volver sin caché (la portada se pintaría más tarde para todos).

## 2026-11-30 · /app/v1/: arreglos de la revisión, ronda 1 (auditoría de datos: NO APTO; rama `app-v1-30nov`)
- **El bloqueante: `hermandades.json` publicaba en `bandas` relaciones que la web no enseña, y 3 eran falsas.**
  - **Qué pasaba:** `bandas` llevaba los `bandas_slugs` de las 308 fichas. La web solo enseña esas bandas cuando la hermandad no tiene acompañamiento: `pageHerm()` (ficha y `/musica/`), `datosMenu()` y `datosCunao()`. En las 236 fichas con acompañamiento había 21 relaciones que no están en él. 18 salen en la página de la banda («Dónde sale»). Las otras 3 no salen en ninguna parte de la web y son falsas, porque `tools/build-data.js` une la banda solo por el nombre, sin la localidad:
    - El Cautivo (Huelva) y La Esperanza (Huelva) → la BCT Cristo de la Expiración **de Jaén** (su música dice la de Huelva).
    - El Nazareno (Huelva) → la BCT Nuestro Padre Jesús Nazareno **de Arahal** (su música dice «(propia)», la de Huelva).
  - **Qué se ha hecho:** `bandas` va solo en las hermandades sin acompañamiento, con la misma regla que la web: `bandas: h.acompanamiento ? undefined : …`. Con acompañamiento, la app saca las bandas de `acompanamiento.pasos[].bandas[].slug`, como la web.
  - **Medido:** ninguna hermandad lleva ya `bandas` junto a `acompanamiento` (antes, 215). De 509 relaciones quedan 53, en 31 hermandades: las que la web enseña en «Bandas en Ocho Capitales». `hermandades.json` pasa de 1.635,4 / 348,5 KB a 1.606,0 / 345,6 KB (sin comprimir / gzip -9 de Node): con acompañamiento, `bandas` repetía además todas las bandas del acompañamiento. La comprobación de la auditoría (`herm-vs-web.mjs`) da 0 diferencias (antes, 21).
  - **La red de seguridad lo vigila:** `tools/comprobar-app-v1.mjs` falla si una hermandad lleva `bandas` junto a `acompanamiento`, o una banda que no está en `bandas.json`.
  - **Sin tocar, para Marchas y la base de datos:** la causa de fondo, en `tools/build-data.js` (`bandBySlugName`, hacia la línea 431). Une `h.bandas` por el nombre en minúsculas, y con 7 nombres repetidos en varias localidades gana la última. Habría que unir por nombre y localidad, como `bandKey` unas líneas más abajo. Cambia lo que enseña la web, y no es de esta rama.
  - **Lo mismo, a la vista en la web (para Marchas):** en Cádiz, 6 relaciones de hermandades sin acompañamiento van a una banda con el nombre repetido en otra localidad. La web y la app las enseñan. 4 no salen en el «Dónde sale» de esa banda, y son las más dudosas:
    - La Borriquita → BM Nuestra Señora del Carmen (Prado del Rey);
    - Humildad y Paciencia → BCT Nuestra Señora del Rosario (Linares) y BM Nuestro Padre Jesús Nazareno (San Fernando);
    - La Columna → BCT Nuestra Señora del Rosario (Linares).
    No se han quitado de la app: la app enseña lo que enseña la web, y sin la fuente no se puede decir cuál es la buena. Se apunta para Marchas.
- **Menores arreglados:**
  - **Textos en una línea:** tres «tipo» de marchas traen un retorno de carro del catálogo (`costaleros-del-cielo-javier-perianez-vega`, `buleria-en-san-roman-jose-pavon-moreno` y `sagradas-vestiduras-antonio-velasco-rodriguez`). El autor del escudo de Montesión (Sevilla), que viene de Commons, trae saltos de línea. En el HTML no se notan, porque el navegador los junta en un espacio; en la app saldrían como saltos. `unaLinea()` los junta igual en `marchas.json` (también en el arreglo de cada banda del repertorio) y en los créditos de las fotos. «Marcha para para Banda de Música» sigue con el «para» repetido, igual que en la web: eso es del catálogo, para Marchas.
  - **La comprobación de partituras, más precisa:** antes buscaba «partitur» y «Biblioteca Nacional» en todos los textos de las marchas. Una marcha llamada «Partitura de…» (en `bandas.json` ya hay discos con ese nombre) habría parado la publicación de toda la web. Ahora mira solo donde puede ir una cita:
    - en `marchas-fuentes.json`, el rótulo, el enlace y lo que aporta cada fuente, y que cada marcha solo lleve `f` y `nota`;
    - en `marchas.json`, que solo vayan las claves de la ficha ligera (ni la lista `partituras` ni otra del catálogo) y ningún enlace a `bne.es`.
    Falla también si un texto de `marchas.json` lleva saltos de línea.
- **Medido, para que decida Pablo (la Biblioteca Nacional):** la web cita la BNE en 120 marchas; la app no la cita. Comparadas las líneas «Fuentes» de la web (`acerca/fuentes/marchas/`) con `marchas-fuentes.json`:
  - **34 marchas** se quedan en la app sin ninguna fuente de su título y su compositor.
  - **7 dedicatorias** se quedan sin fuente, porque la BNE era la única: `resurexit-jacobo-ferrer-cortell`, `sant-vicent-en-lliria-miguel-torres-castellano`, `m-stma-del-subterraneo-p-gamez-laserna`, `madre-de-los-desamparados-j-albero`, `amparo-jose-albero-frances`, `i-centenario-de-las-penas-jose-albero-frances` y `encrucijada-jose-salazar-rodriguez`.
  - Tres de esas dedicatorias arrastran además texto de la ficha del catálogo, como «Duración aproximada: 9 minutos y 35 segundos». Dos acaban en «Banda» cortado.
  - **Las salidas:** volver a citar la BNE como catálogo, sin la línea de la partitura; vaciar esos campos en la app; o citarlos como «Archivo interno». Hasta que Pablo decida, la app los enseña sin fuente.
- **Visto y dejado como está, con datos:**
  - **`agenda.json` lleva todas las URL de fuente de cada acto**, y la página del calendario enlaza solo la primera. No es un dato oculto: los `.ics` publicados (`agenda*.ics`, `build.mjs` hacia la línea 1799) llevan todas las URL en la descripción («Fuente: medio url · medio url»). Hoy ningún acto de la ventana de 120 días tiene más de una fuente.
  - **La música de Almería sin fuente en erCuñao** («… (Acompañamiento oficial 2026)», de `almeria-musica-2026.json`): está en `site/dist/data/cunao/h/*-almeria.json` por `if (h.musica) l.push('Música: ' + h.musica)` en `datosCunao()`. Sale en 17 archivos de erCuñao. Es de la web, no del paquete: ni `hermandades.json` ni el HTML de las fichas la llevan. Para coordinación.
  - **Sin tocar, porque no son del paquete:**
    - «Lágrimas de Aniversario», con texto de YouTube mal partido: es de Marchas.
    - Los posibles duplicados por versión («Cádiz Cofrade», el «Requiem» de Puelles y «Al Cielo el Rey de Triana»): los decide Marchas.
    - `http://www.pasoyesperanza.es`, que redirige a un https con el certificado mal: es el dato de la banda, y ya estaba en la web.
- **Comprobado:**
  - Compilado con la orden del encargo. Los 15.790 archivos fuera de `app/` son idénticos a la compilación anterior, salvo la hora de los `.ics` (DTSTAMP): la web no cambia.
  - En el paquete solo cambian `hermandades.json`, `marchas.json` y el manifiesto: la versión pasa de 6127edc5e994 a 4fd2327309b4.
  - `tools/comprobar-app-v1.mjs` acierta en 15 casos, 2 buenos y 13 malos:
    - da 0 con el paquete bueno, y también con una marcha «Partitura de Pasión» con lugar «Biblioteca Nacional»;
    - da 1 con cada caso malo: una fuente «Partituras de la banda», una «Biblioteca Nacional de España» sin enlace, un enlace a `datos.bne.es` con otro rótulo, una fuente que aporta «partitura», la clave `partituras` en cualquiera de los dos archivos, un enlace a `bne.es` en una dedicatoria, un retorno de carro en «tipo», `bandas` con `acompanamiento`, una banda que no existe, marchas sin `perezoso`, un `vt` fuera de rango y una noticia en `buscar.json`.
  - La red de seguridad entera da 0.

## 2026-11-30 · /app/v1/: segunda entrega (bandas, imagineros, marchas, sus fuentes y los dos índices de Buscar; rama `app-v1-30nov`)
- **Qué:** el paso 2 de 2 de `APP-V1-DATOS.md` (§1.6 y §1.7), en un commit aparte del plan mínimo (Pablo, pregunta 28). Seis archivos más en `/app/v1/`, que pasa de 22 a 28 con el manifiesto:
  - `bandas.json` e `imagineros.json`, que la app baja siempre;
  - `marchas.json`, `marchas-fuentes.json` y `buscar-marchas.json`, con `perezoso: true` en el manifiesto: la app solo los baja cuando hacen falta;
  - `buscar.json`, que la app baja siempre.
- **Cómo:** igual que el plan mínimo, de las mismas funciones de la web y después de sus filtros, sin cambiar el HTML.
  - `pageBanda()` deja en `BANDA_APP` las redes oficiales que enlaza (las de su ficha y, si no tiene Instagram en ella, el de `portal.json`), el enlace de «Texto basado en Wikipedia» de su historia y su lista «Fuentes».
  - `pageImag()` deja en `IMAG_APP` la época (`sigloImag`), la capital de su color (`capPrincipal`), el enlace de Wikipedia de la biografía, sus fuentes y, de cada obra, el detalle sin el nombre del imaginero y la foto de SU talla (nunca la principal de la hermandad).
  - `searchIndex()` deja en `BUSCAR_APP` los dos índices tal como los escribe.
  - Para que web y app salgan de la misma función, se han partido en datos y pintado, sin cambiar lo que pintan: `datoFuenteM()` y `enlaceFuente()`, `lineasFuentesM()` y `fuentesMarcha()`, `notaDedicatoriaPartes()` y `notaDedicatoria()`, y `detalleObra()` y `fotoDeObra()` dentro de `pageImag()`.
  - **Comprobado que la web no cambia:** compilada antes y después, los 15.790 archivos fuera de `app/` son idénticos byte a byte, salvo la hora de compilar de los siete `.ics` (DTSTAMP), que ya cambiaba en cada compilación.
- **Los archivos:**
  - **`bandas.json`:** `{ bandas: [...] }`, cada una con `s`, `n`, `tipo`, `localidad`, `origen` (capital de su provincia), `acompana: [{ h, c, rol, propia?, anio }]` (solo las hermandades con ficha, y «Cortejo» si no dice el paso, como la web), `redes`, `ficha: { logo, datos: [[etiqueta, texto]], historia: [párrafos], historiaWiki, fueraCapitales: [texto] }`, `repertorio: [{ s, arreglo?, propia? }]` (por título) y `fuentes: [{ url, rotulo, campos }]`.
  - **`imagineros.json`:** `{ imagineros: [...] }`, cada uno con `s`, `n`, `vida`, `escuela`, `siglo`, `c`, `bio`, `bioWiki`, `fuentes`, `ciudades` y `obras: [{ titular, h | hermandad, detalle, atrib?, foto?, credito? }]`. La foto de la obra lleva siempre su crédito (licencia o cedida), como en la ficha de la hermandad.
  - **`marchas.json` (perezoso):** `{ grabaciones: [texto], marchas: [...] }`, cada una con `s`, `t`, `a`, `as` (slug del compositor, si tiene página), `y`, `f` (formación), `ar` (arreglos), `tipo` (tipo de marcha), `h` (hermandad), `ti` (titular), `est` (contrastada, dedicada o sin-verificar), `ded` (el texto de la dedicatoria, solo si no es a una hermandad del portal, que es cuando la web lo enseña), `c`, `v` (vídeo), `vt`, `rep: [{ b, arreglo? }]` (bandas que la tocan), `es` (banda que la estrenó) y `lu` (lugar). Es lo que pidió Pablo el 13-nov («compositor, dedicatoria, año y nombre, y relacionado a la hermandad o imagen») y el 30-nov (b, «el estreno, el lugar y el titular cuando haya fuente»), más lo de la especificación.
  - **`marchas-fuentes.json` (perezoso):** `{ columnas: ["rotulo", "url", "aporta"], marchas: { slug: { f: [[rotulo, url, [lo que aporta]]], nota } } }`: las mismas líneas «Fuentes» que pinta la web (`lineasFuentesM`), con el rótulo exacto, y la nota de la dedicatoria. La línea de la fuente que solo dice de qué hermandad es la marcha va al final, con «hermandad».
  - **`buscar.json`:** `{ campos: ["t","n","s","u","c","i","f","k","w"], filas: "…" }`: `search-index.json` sin las noticias, una fila por línea y los campos separados por tabuladores (un tabulador o salto de línea dentro de un campo pasa a espacio).
  - **`buscar-marchas.json` (perezoso):** `{ campos: ["titulo","compositor","hermandad","formacion","s","c","claves"], filas: "…" }`: `search-marchas.json` tal cual, en filas con tabuladores.
- **Partituras (Pablo, 13-nov: «no se pueden enseñar partituras»; 30-nov, 31 a: la ficha de marcha va en la app, sin enseñar ni citar partituras):**
  - Fuera **las partituras de la banda** (fuente `part`), como en la web, que ya no las cita.
  - Fuera también **la Biblioteca Nacional**: la fuente `bne` («Biblioteca Nacional de España», cuyas fichas de marchas son de partituras, en `datos.bne.es`) y la lista `partituras` de la ficha, que la web enlaza con el rótulo «partitura». Son 120 marchas. La web sí las cita: se apunta para Pablo.
  - En 34 de esas marchas, la BNE (o la partitura) es la única fuente, y en la app salen sin ninguna línea «Fuentes». Es lo mismo que hace la web con los datos que salen de la partitura de la banda.
  - «Archivo interno» (Pablo, 13-nov: la fuente que se muestra cuando el dato sale de la partitura) aún no está en la web; cuando Marchas lo ponga en `lineasFuentesM()`, entrará solo en la app.
  - La red de seguridad lo vigila: falla si en `marchas.json` o `marchas-fuentes.json` aparece «partitura», «Biblioteca Nacional» o `bne.es`, en cualquier texto, clave o enlace. (Cambiado en la ronda 1: solo donde puede ir una cita; ver arriba.)
- **Dónde se aparta de la especificación, y por qué:**
  - `bandas.acompana` va sin `n` (está en `hermandades.json`) ni `fuente`, y la banda sin `localidadFuente`: la página de la banda no enseña ninguna de las dos fuentes.
  - `marchas-fuentes.json` lleva las líneas que pinta la web, no los campos, las direcciones y la tabla de fuentes en bruto: así el rótulo y el orden son los de la web y no puede colarse una fuente oculta.
  - **`vt` es una posición de `grabaciones`**, no el texto: el texto bajo «Escúchala en YouTube» (`textoGrabacion`) solo tiene 4 valores en más de 6.000 marchas, y repetirlo pesaba 337 KB sin comprimir. `grabaciones` va en orden alfabético, para que no dependa del orden de las marchas.
  - **Campos añadidos** (compatibles): en bandas, `origen`, `propia`, `redes`, `ficha.historiaWiki`, `ficha.fueraCapitales` y `fuentes`; en imagineros, `siglo`, `c`, `bioWiki`, y en cada obra `detalle` (sin el nombre del imaginero), `foto` y `credito`; en marchas, `as`, `ar`, `ti`, `vt`, `rep`, `es` y `lu`; en `buscar.json`, el campo `w` (vale 1 cuando la miniatura es una foto ancha de los titulares juntos, y la web la encuadra como un díptico: clase `is-dip`).
- **Pesos** (sin comprimir / gzip -9), frente a la tabla de la especificación:

  | Archivo | Ahora | Especificación |
  |---|---|---|
  | `bandas.json` | 357,8 / 84,6 KB | 149,3 / 16,5 KB |
  | `imagineros.json` | 232,1 / 39,7 KB | 142,2 / 24,9 KB |
  | `marchas.json` | 2.611,4 / 498,6 KB | 3.049,3 / 513,3 KB |
  | `marchas-fuentes.json` | 3.564,8 / 255,6 KB | 3.467,9 / 301,2 KB |
  | `buscar.json` | 338,9 / 72,4 KB | 337,7 / 72,2 KB |
  | `buscar-marchas.json` | 2.523,4 / 461,4 KB | 2.504,2 / 458,0 KB |
  | Paquete entero (27 y el manifiesto) | 12.869,6 / 2.066,0 KB | 12.970,6 / 2.065,0 KB |

  - **`bandas.json`** pesa más del doble porque el 12-nov había 1 ficha de banda (`bandas-fichas.json`) y hoy hay 96, con su historia (90 KB), sus datos (60 KB) y sus fuentes (78 KB).
  - **`imagineros.json`** lleva la foto y el crédito de cada obra (344 fotos), que la especificación no contaba.
  - **`marchas.json`** pesa un 14 % menos aunque lleva más campos, por `grabaciones`.
- **Comprobado:**
  - Dos compilaciones seguidas dan los 27 archivos de datos idénticos (misma `version`, 6127edc5e994). Con el manifiesto de la primera servido como «publicado» (`APP_V1_PUBLICADO`), la tercera escribe ese mismo manifiesto, byte a byte.
  - `tools/comprobar-app-v1.mjs` da 0 con el paquete bueno y 1 en cada caso malo: sin `perezoso` en las marchas, `perezoso` en bandas, falta un archivo, una fuente «Partituras de la banda», un enlace a `datos.bne.es`, «Biblioteca Nacional» en un campo, un `vt` fuera de `grabaciones`, una noticia en `buscar.json` y una fila con un campo de menos.
  - Ninguna referencia rota entre archivos (hermandades, bandas, marchas, imagineros), y `buscar-marchas.json` tiene las mismas 10.043 marchas que `marchas.json`.
  - No entra nada privado ni oculto: ni el nombre de la fuente privada `part`, ni partituras, ni los `detalles`, las `discrepancias`, las `revision`, los vídeos de más o los `alias` del catálogo de marchas, ni la fecha de revisión de las fichas de bandas, ni acompañamientos de hermandades sin ficha, ni noticias.
  - La red de seguridad entera da 0.
- **Visto al comprobar, y que también está en la web** (no se toca aquí; para Pablo y para Marchas):
  - La marcha «Lágrimas de Aniversario» (Daniel Albarrán Acosta) tiene la descripción de YouTube mal partida: su tipo, su lugar, su estreno y su dedicatoria llevan detrás el resto del texto, con la coletilla «Si puedes aportar más información…» y el correo de Marchas de Procesión.
  - La ficha de la Banda de Música Santa Cecilia (Málaga) enseña como «Contacto» un correo de Gmail, que la banda publica en su cuenta de X.
- **Descartado:**
  - Citar la Biblioteca Nacional en la app como hace la web: sus fichas de marchas son de partituras, y Pablo pidió que la partitura no se cite.
  - Repetir el texto de la grabación en cada marcha: 337 KB sin comprimir para 4 textos.
  - Volver a calcular en `paqueteApp()` lo que ya calculan `pageBanda()`, `pageImag()` y `searchIndex()`: se guarda lo que ya han calculado, como con `CALLE_APP` y `FICHA_APP`.

## 2026-11-30 · /app/v1/: el paquete de datos de la app, plan mínimo (Pablo: «A» a las preguntas 26-34; rama `app-v1-30nov`)
- **Qué es:** los datos de la web para la app, en `ochocapitales.com/app/v1/` (y `ocho-capitales.pages.dev/app/v1/`, que es el mismo despliegue), según `APP-V1-DATOS.md` del repo de la app (sobremesa, 12-nov). Este es el paso 1 de 2: el plan mínimo, con 22 archivos.
  - Los archivos: `manifest.json`, `avisos.json`, `temporada.json`, `capitales.json`, `hermandades.json`, `agenda.json`, y `recorridos/<capital>.json` y `sedes/<capital>.json` de las ocho capitales.
  - La segunda entrega irá en commits aparte: bandas, imagineros, marchas, marchas-fuentes, buscar y buscar-marchas. Las tres de marchas serán «perezoso». (Hecha: ver la entrada de arriba.)
- **Lo que decidió Pablo (30-nov):**
  - 26: en el mismo Pages que la web.
  - 27 (a): las fotos cedidas van con su crédito, igual que en la web. Son 270 créditos de fotos cedidas y 211 con licencia libre.
  - 28: lo hace coordinación.
  - 29: las noticias no van.
  - 30 (a): `avisos.json` sale vacío.
  - 31 (a): la ficha de marcha irá en la app, sin partituras (segunda entrega).
  - 32/33: la app actualiza los datos desde /app/v1/ sobre la copia que lleva dentro.
  - **34: compromiso con /v1/.** Se mantiene al menos 6 meses después de publicar /v2/, y nunca se retira ni se cambia de forma incompatible entre el Miércoles de Ceniza y el Domingo de Resurrección. Los cambios incompatibles son quitar o renombrar un campo o un archivo, cambiar su tipo, unidades o significado, el formato de las filas, o partir o juntar archivos. Esos van a /v2/, que se genera junto a /v1/ en la misma compilación.
- **Cómo:**
  - `paqueteApp()` en `site/build.mjs` se llama al final, después de `pageCalle()` y `pageHerm()`.
    - `pageCalle()` deja el objeto de `datosCalle()` en `CALLE_APP`.
    - `pageHerm()` deja en `FICHA_APP` la lista «Fuentes» y las 5 marchas de la ficha. Las saca de las mismas variables con las que pinta el HTML, sin tocarlo.
    - Todo sale de las mismas funciones de la web, después de sus filtros: `agenda()`, `hermDeEvento()`, `extHome()`, `temporada()`, `ventanaSS()`, `byDay(conSalidas())`, `credit()`/`creditPar()` (sus datos), `dipticoHtml()` (la elección de la foto) y `datosCalle()`/`sedesCiudad()`.
  - JSON minificado y determinista, sin marcas de tiempo dentro de los datos. Tres compilaciones seguidas dieron los mismos 21 archivos de datos, byte a byte.
  - No escribe nada:
    - con `PEOR_CASO` u `OC_TEMPORADA` (comprobado con las dos);
    - fuera de la raíz del dominio (la copia de GitHub Pages, con base `/ocho-capitales/`);
    - sin `SITE_URL`.
  - **El manifiesto** lleva `esquema` 1, `version`, `fecha`, `base`, `web.commit`, `cuentas` (308 / 206 / 10.043 / 172), `licencias` (OpenStreetMap, ODbL), `aviso` (null) y `archivos`.
    - `version` son los 12 primeros hex del sha256 de las líneas «nombre:sha256», ordenadas por nombre y unidas con «\n».
    - Al compilar se lee el manifiesto publicado. Si coincide en todo menos `fecha` y `web`, se escribe ese mismo, byte a byte. Si no, o si no se puede leer, se escribe uno nuevo con la hora de Madrid. Las dos cosas están probadas en local, con una copia servida: `APP_V1_PUBLICADO` cambia de dónde se lee, y es solo para probar.
  - **Avisos:** coordinación los escribe a mano en `site/data/app-v1.json` (`avisos` y el `aviso` del manifiesto), solo con aviso oficial. La compilación falla si un aviso no lleva id, titulo, texto y `fuente.url` con https.
  - **`_headers`:** una sola regla, `/app/v1/*`, con `Cache-Control: no-cache` y `X-Robots-Tag: noindex`. Ninguna otra pone `Cache-Control` ahí. El `X-Robots-Tag` se junta con el de `/*` y queda en «noai, noimageai, noindex». Hay 35 reglas de las 100 posibles.
  - **El service worker** se salta `/app/`, como `/api/`.
  - **La red de seguridad** tiene un paso nuevo, «Paquete de la app» (`tools/comprobar-app-v1.mjs`). Falla en estos casos:
    - falta el manifiesto en la raíz;
    - un archivo del manifiesto no existe;
    - su sha256 o sus bytes no coinciden, o `JSON.parse` falla;
    - la `version` no sale de las huellas;
    - sobra o falta un archivo del plan mínimo.
- **Dónde se aparta de la especificación, y por qué** (para el sobremesa):
  - **Fuera, porque la web no lo enseña** (regla 2 de la propia especificación: «si un dato no se ve en la web, no va»):
    - `horaFuente` y `carrera.fuente`, y `carrera` queda en `{ hora, lugar }`;
    - `fuentes.lema` de `capitales.json`;
    - `nota` de las ventanas de `temporada.json`.
  - **`Imagen.v`** es la huella de la foto entera (sha256 de las huellas de todos sus anchos). La de cada archivo, la que usa la web, es distinta para cada ancho, y la especificación pide un solo `v`. Solo sirve para romper cachés (Pages no mira la consulta) y cambia si cambia cualquier ancho.
  - **Los campos vacíos no van:** ni texto vacío, ni null, ni lista vacía. Hay dos excepciones: `foto` lleva siempre `{ tipo, imagenes, creditos }`, y cada acto de la agenda lleva todos sus campos.
  - **`titulares[].imaginero`** es ya el slug de `imagineros.json`, y solo cuando esa ficha existe, que es cuando la web enlaza.
  - **`fuentes[]`** es `{ url, rotulo, campos }`: el rótulo exacto de la web y lo que viene de esa dirección.
  - **Campos añadidos** (compatibles con /v1/):
    - `historiaWiki` y `pasosWiki`: el enlace de la línea «Texto basado en Wikipedia (CC BY-SA 4.0)»;
    - `musica`: el texto de música cuando no hay acompañamiento (38 fichas);
    - `paso`: el texto si no hay lista de pasos (hoy, ninguna);
    - `marchas[].g`: tiene grabación;
    - `Imagen.alt` y `Imagen.escudo`;
    - en las extraordinarias de la agenda, `hermandad` (el nombre, si no tiene ficha) y `finEstimado`.
- **Pesos** (sin comprimir / gzip -9), frente a la tabla de la especificación:

  | Archivos | Ahora | Especificación |
  |---|---|---|
  | Plan mínimo (22) | 3.240,4 / 653,4 KB | 3.320,1 / 678,9 KB |
  | `hermandades.json` | 1.635,4 / 349,2 KB | 1.629,6 / 345,0 KB |
  | `recorridos/` | 1.307,8 / 246,7 KB | 1.431,0 / 279,4 KB |
  | `sedes/` | 222,8 / 42,5 KB | 216,5 / 41,1 KB |
  | `agenda.json` | 41,7 / 4,5 KB | 7,3 / 2,8 KB |

  - **`agenda.json`** lleva los 159 actos de `agenda()` en 120 días. El prototipo solo leyó los 14 que pinta el Calendario.
  - **`recorridos/sevilla.json`** pesa un 19 % menos: los 22 commits de Sevilla desde el 12-nov han quitado rodeos (de 10.532 vértices de calle a 7.383).
  - **`recorridos/malaga.json`** ya no lleva la extraordinaria de Pasión del 14-nov, que se celebró.
  - **`sedes/sevilla.json`** pesa un 19 % más: ahora hay 70 sedes con coordenada.
- **Comprobado:**
  - Fuera de `app/`, la web generada es idéntica a la de antes del cambio, salvo `_headers`, `sw.js` y la hora de los .ics.
  - La red de seguridad entera da 0.
  - No entra nada privado: ni `titular.json`, ni correos, claves o tokens, ni URL de candidatas sin adoptar, ni la auditoría, ni fotos retiradas, ni `musica_oficial`, ni noticias.
- **Descartado:**
  - Leer el aviso del manifiesto de una variable de GitHub: el archivo deja historial y se revisa.
  - Que la copia de GitHub Pages escriba el paquete: sus rutas llevarían `/ocho-capitales/` y su `base` sería la del dominio.
  - Volver a llamar a `datosCalle()` desde el paquete: duplicaría el trabajo y los avisos. Se guarda el objeto que ya escribió `pageCalle()`.

## 2026-11-30 · Protección, segunda parte: JS y CSS minificados, prueba de humo sin pasar por el dominio y una cabecera más (Pablo: «A darle caña con todo»)
- **JS y CSS minificados al compilar** (`site/minificar.mjs`, que usa `build.mjs`). Antes, el JS se servía tal cual, con todos sus comentarios. El CSS ya perdía comentarios y espacios con tres expresiones regulares.
  - **JS:** se quitan los comentarios y los espacios. No se renombra ni se reordena nada. Los saltos de línea se quedan donde podrían importar: la regla prudente de JSMin, que no toca la inserción automática de «;» ni `return` seguido de salto.
  - **Comprobación en cada compilación:** el analizador de JavaScript que trae Node dentro (acorn, en un proceso aparte con `--expose-internals`) lee el original y el minificado, y los dos árboles de sintaxis tienen que ser idénticos. Si un archivo no da el mismo árbol, o no se puede comprobar (por ejemplo, con otra versión de Node), se sirve el original y sale un aviso. Nunca se sirve un minificado sin comprobar. Hoy dan el mismo árbol los 11 JS y `sw.js`.
  - **CSS:** el mismo recorte de antes, pero sin tocar cadenas ni `url(…)`. Quita también los espacios tras «propiedad:», tras «(», antes de «)» y antes de «!important». Comprobado con el CSSOM de Chromium: las 1.719 reglas de `site.css`, las 601 de `vida.css` y las 255 de `portada.css` son iguales a las del original, salvo espacios dentro de valores con `var()`, que no cuentan. El recorte anterior tenía esas mismas diferencias.
  - **Huellas `?v=`:** salen ahora de lo que se sirve, no del original. Si cambia el minificado, cambia la dirección. La lista del service worker usa las mismas huellas, y `sw.js` también se sirve minificado.
  - **Medido** (`site/dist`, sin comprimir → gzip → brotli):
    - JS propio: 588.784 → 407.064 bytes (−31 %); con gzip, 191.540 → 142.823 (−25 %); con brotli, 168.044 → 127.552 (−24 %);
    - CSS: 322.486 → 312.082 (−3 %);
    - todo el JS y el CSS: 964.807 → 772.683 (−20 %); con gzip, 271.817 → 222.607 (−18 %).
  - **Descartado:**
    - **esbuild o terser.** Renombran variables y dejan los archivos más pequeños, pero son una dependencia nueva, más vigilancia de Dependabot, y obligan a meter `npm ci` en el trabajo «cloudflare», que hoy compila sin instalar nada.
    - **Expresiones regulares para el JS.** No distinguen un `//` dentro de una cadena o de una expresión regular.
    - **Minificar los scripts en línea del HTML.** Ya van compactos (unos 2 KB en la portada) y sin comentarios, y cambiarlos obliga a rehacer sus hashes de la CSP.
- **Prueba de humo después de subir a Cloudflare** (`publicar.yml` y `tools/prueba-humo.mjs`):
  - **Antes:** iba a `vars.CLOUDFLARE_URL` o a `ocho-capitales.pages.dev`, y las dos acaban en ochocapitales.com, porque pages.dev redirige al dominio con un 301.
  - **Ahora:** va a la dirección propia del despliegue recién subido (`<8 cifras>.ocho-capitales.pages.dev`), que se lee de la salida de wrangler. Si no se puede leer, se prueba como antes.
  - **Noticias:** en esa dirección, la petición a R2 (datos.ochocapitales.com) la bloquearía el CORS del cubo, y la prueba fallaría y volvería atrás. Por eso, con `SIN_DOMINIO=1`, la prueba sirve las noticias con el `news.json` del propio despliegue.
  - **Comprobado en local:** con `SIN_DOMINIO`, todo bien. Sin él, y desde un origen que no está en el CORS de R2, fallan las dos Noticias (390 y 1440 px) por CORS.
  - **También:** `tools/cloudflare-decidir.mjs` mira si la web publicada lleva la configuración actual en la dirección del último despliegue de producción (de la API de Cloudflare), no en el dominio.
  - **Para qué:** es lo que pedía la nota antes de pensar en Bot Fight Mode, que **sigue sin activar**. Lo que más afecta (R2, el vigía y la app) está en el informe, fuera del repositorio.
- **Cabeceras** (`despliegue.mjs`): se añade `Cross-Origin-Opener-Policy: same-origin`. La web no usa `window.opener`, y su único `window.open` corta el opener al momento.
- **Sugerencias** (`functions/api/sugerencias.js`): un `Origin` que no es una dirección (por ejemplo, «null») se trata como origen no permitido (403).
- **Comprobado:** compilación (12.143 páginas) y red de seguridad con 0.

## 2026-11-28 · Web: el icono nuevo, el mismo que el de la app («muestra 2» del sobremesa)
- **Qué:** terciopelo oscuro con un brillo arriba a la izquierda y la estrella dorada en relieve, sin el galón circular. Pablo lo aprobó en el chat del sobremesa («Si hazlo»), y el sobremesa lo pone en la app. La web lleva el mismo.
- **De dónde:** el icono de 1024 px de la app (opaco), del lienzo del sobremesa (artifact «Cartas y sobres de Ocho Capitales», recurso 3fa81f16e7aaf9796d053e9868af8e05).
- **Cómo:**
  - `apple-touch-icon.png` (180 px), `icon-192.png` e `icon-512.png` (también el «maskable») salen de ese icono, reducidos con Lanczos y a 256 colores con difuminado. No se ven bandas, y pesan un 35 % menos que en color completo: 20, 23 y 162 KB.
  - El favicon SVG (`MARK_INNER` en `build.mjs`, solo lo usa `icon.svg`) imita el icono con degradados, con la misma estrella de siempre: a 16-32 px no se ve el relieve.
  - Las etiquetas, el manifest (también sus atajos) y la lista del service worker pasan a `?v=3`, para que los navegadores, que guardan los favicons mucho tiempo, cojan el nuevo.
  - El último tono del degradado del SVG es algo más claro que el del PNG (#0e0518), para que la esquina no se funda con la pestaña oscura (#202124). Lo vio la revisión de diseño.
- **Probado y descartado:** subir los PNG en color completo (244 KB el de 512, sin diferencia a la vista).

## 2026-11-28 · Málaga: el trono del Cristo del Santo Sepulcro es un catafalco, no una urna (corrección recibida por el formulario de Colabora; Pablo: «Revisa esto»)
- **La corrección decía:** «El trono del cristo no es una urna de madera barnizada. Es un catafalco de madera de caoba, bronce y oro…», con la web de la hermandad como fuente.
- **Comprobado y corregido** en `tools/sources/pasos-cortejo.json` (y `portal.json`, regenerado con `tools/build-data.js`):
  - es un **trono-catafalco**: la Agrupación de Cofradías dice «procesiona sobre un catafalco realizado en madera barnizada con bronces y esmaltes», y la web de la hermandad (/patrimonio/tronos-del-cristo/), que Moreno Carbonero diseñó «una especie de catafalco o túmulo que pasa a sustituir la urna». Nuestra ficha decía «en una urna», que no lo dice ninguna de las dos;
  - **caoba y bronce, con esmaltes y cartelas de plata:** la hermandad dice que los hachones son «de caoba y bronce, siguiendo la tónica general del trono», y que las cartelas son de «plata de ley y caoba»;
  - las **cabezas de varal**, de Miguel García Navas (1980), según la hermandad.
- **No se pone, porque no lo dice ninguna de las dos fuentes:** el oro; la «losa en mármol» (la hermandad habla de la «losa sepulcral», con esmaltes); la madera de limón; y que las cabezas de varal sean los doce apóstoles. Según la hermandad, los apóstoles son tallas de bronce en las capillas de los hachones.
- El correo de quien la envió no se guarda en ningún sitio del proyecto.

## 2026-11-27 · Sevilla: Los Negritos, con sede en la Capilla de los Ángeles (Pablo: «Quita el limite y dejalos hasta el 100%…»)
- **Antes:** su sede se encontró con fuente el 26-nov, pero se quedó en «templo_encontrado». Con «punto» en Recaredo (27-nov), el punto «San Esteban» de la salida hacía un espolón nuevo de 20 m: la calle tiene en OSM un trozo suelto de 20 m junto a Puerta de Carmona (way 37588748), y el punto caía en su extremo.
- **Ahora:**
  - «templo», con «punto» en la calle Recaredo frente a la capilla (a unos 14 m de su borde; la Iglesia de San Roque queda a 13 m del mismo punto), según la Nómina oficial de 2026: sale por «Recaredo, plaza de san Agustín, Puerta de Carmona, san Esteban…» y entra por «…Puerta de Carmona, Muro de los Navarros, Guadalupe y Recaredo»;
  - «San Esteban», en LUGARES_HERMANDAD (`geocodificar.mjs`), solo para Los Negritos: un vértice de la calle en el camino (way 31283635), a un tercio de ella (unos 58 m desde Puerta de Carmona), como «calle» (no como estimado, porque es una calle por la que pasa). Vale para la salida y para la entrada. LUGARES_HERMANDAD admite ya `como: 'calle'`.
- **Efecto, contra cb88e11d:** solo cambia Los Negritos; sale y entra por las calles de la Nómina; ningún espolón nuevo, un rodeo menos (el de la cruz de San Esteban a Muro de los Navarros) y los mismos metros fuera de las calles (13.200 m). El plano pasa de 69 a 70 sedes.

## 2026-11-27 · Sevilla: Bellavista, Dolores de Torreblanca y el Divino Perdón, en el plano (Pablo: «Continua hasta llegar a un punto estable…» y «Quita el limite y dejalos hasta el 100%…»)
- **Antes:** no se dibujaban. Sus barrios quedaban fuera del callejero en caché (`geocodificar.mjs`: CENTRO ± radio), y estaban en FUERA:
  - Bellavista, al sur: sus calles Guadalajara, Ávila, Logroño… casaban con las de San Juan de Aznalfarache, a 6 km;
  - Torreblanca y Parque Alcosa, al este: ninguna de sus calles estaba.
- **`tools/itinerarios/callejero-extra-sevilla.mjs`** (nuevo, como `callejero-extra-cordoba.mjs`): añade a `cache/osm-sevilla.json` dos recuadros, sur y este, con la misma consulta de Overpass y sin repetir elementos.
  - Los recuadros se solapan unos 600 m con la caja de la ciudad, para que la red quede unida.
  - También baja las vías **sin nombre** de esos barrios (paseos y peatonales, sobre todo en Parque Alcosa), pero solo las que quedan enteras fuera de la caja de la ciudad. Entran en la red, no en el índice de calles.
  - Las calles con nombre y los templos sí entran en el índice: hoy no cambia ningún otro recorrido de Sevilla, pero hay que volver a comprobarlo si cambian los recuadros.
  - La caché no está en git: **hay que pasar este script cada vez que se vuelva a bajar**, antes de `geocodificar.mjs` y `enrutar.mjs`.
- **FUERA** queda vacío (con la historia en su comentario). Sus sedes, que ya tenían fuente oficial (en «templo_encontrado»), pasan a «templo».
- **Alias nuevos** (`alias-calles-sevilla.json`), comprobados en el callejero ampliado, a menos de 900 m de la parroquia de Torreblanca: Torresquevedo → Torres Quevedo, Torres Naharro → Torrenaharro, Torredonjimeno → Torre Donjimeno, Torrecuadrada → Torre Cuadrada, Torrescarcela → Torre Carcelas, J. M. S. Román → José Muñoz San Román. Y «Ciudad de Chivas» → Avenida Ciudad de Chiva (errata del programa, Divino Perdón).
- **Torreblanca:** la parroquia está en la plaza de las Acacias, que no está unida a la red (un trozo suelto de 10 nodos). Su «punto» es uno de los dos nodos unidos más cercanos (empatados a unos 36 m; el otro, en Párroco Antonio Olmo): el de la calle Alberchigo, camino de la plaza del Platanero, el primer punto del programa. **Aproximado:** no hay itinerario oficial completo a mano.
- **Divino Perdón, la «Parroquia» del palio** (21:00), en LUGARES_HERMANDAD (`geocodificar.mjs`, lugares que solo valen para una hermandad):
  - La lista del palio es la de la cruz con una hora de retraso, y a las 20:00 la cruz va por Ciudad de Alfafar. En la esquina con Ciudad de Paterna está la Parroquia Ntra. Sra. de los Desamparados (OSM way 1388320250). Se pone en el vértice de Ciudad de Alfafar a 21 m de ella.
  - **Es una deducción**, no una fuente: va como «estimado», y el plano lo enseña como aproximado.
  - El tramo que llega a ella pasa por el cruce de la Avda. Ciudad de Chiva con Ciudad de Alfafar, donde está la cruz a las 20:00 («llega_por»). Sin él, el camino más corto, un metro más corto, se metía 150 m por Ciudad de Algemesí y Ciudad de Buñol (segunda revisión del 27-nov, NO APTO). En la «Parroquia» queda un espolón de 10 m: el vértice está 11 m más allá del de Ciudad de Paterna.
  - Sin esto (revisión del 27-nov, NO APTO), se estimaba a medio camino, dentro de una manzana, a 357 m, y a las 21:00 el palio salía por calles que no son las suyas.
- **Testigo:** si la caché de Sevilla se vuelve a bajar y no se pasa `callejero-extra-sevilla.mjs`, sus tres hermandades se quedarían con todos los puntos estimados encima de la sede, sin aviso. Ahora `geocodificar.mjs` comprueba un elemento de cada recuadro (TESTIGOS) y, si falta, avisa y no escribe Sevilla. Además, `informe-geocodificacion.json` se mezcla con el que ya hay: pasar una sola ciudad ya no borra las demás del informe.
- **Efecto:**
  - solo cambian esas tres hermandades; las demás salen idénticas;
  - se sitúan todos sus puntos (Sevilla pasa del 96 % al 100 %), salvo tres estimados: Pl. Retiro (Bellavista), Acedo (Torreblanca) y «Parroquia» (Divino Perdón);
  - ningún punto a más de 955 m de su sede;
  - fuera de las calles, por tramo: Bellavista 88 y 68 m, Torreblanca 0 y 32 m, Divino Perdón 32 y 32 m. La media del plano está en unos 90 m por tramo. En Bellavista, la salida y la entrada cruzan la manzana desde el centro del templo (no tiene «punto»: la cruz empieza en la plaza de Fernando VI y el palio en Guadalajara);
  - tienen 13 espolones de 20 a 50 m, donde un punto cae en un vértice apartado: 6 en Torreblanca (Álamo, Torres Naharro, Torrelaguna, Cedro, Torrecuadrada, Torrescarcela), 4 en Parque Alcosa (Pl. Zocodover y Pl. Obradoiro, en la cruz y en el palio) y 3 en Bellavista (Pl. Fernando VI, Almenas y Logroño). No hay otro dibujo con el que compararlos: antes no había nada;
  - el plano de fuera de temporada pasa de 66 a 69 sedes;
  - la ficha enseña los nombres del programa, como «Ciudad de Chivas»: el alias solo sirve para situar el punto.
- **`afueras.mjs`:** las calles de barrio van ya alrededor de cada sede de fuera (600 m) y también de cada punto de su recorrido (250 m), porque los recorridos llegan a 955 m de la sede. Sevilla pasa de 107 a 151 KB, con 665 calles de barrio. Las demás capitales no se han vuelto a pasar.
- **Comprobado en el plano** (vista de prueba con la temporada en «semana-santa», sin commit): las tres salen con su recorrido.

## 2026-11-27 · Sevilla: tres sedes más y El Museo, ancladas a la calle de su itinerario oficial; la Lonja de la Universidad, fija (Pablo: «Continua hasta llegar a un punto estable…» y «Quita el limite y dejalos hasta el 100%, ya es viernes no te preocupes»)
- **Por qué:** el centro de un templo se pega al nodo más cercano de la red, aunque sea de otra calle o esté a más de 100 m a través del edificio. Así se quedaron sin sede El Cerro y Los Estudiantes, entre otras (entrada del 26-nov).
- **Código** (commit f71f7f73): el «templo» de las correcciones admite ya, como la «salida» de un año (Las Cigarreras):
  - «punto»: el nodo de la calle por la que sale y entra, según su itinerario oficial;
  - «punto_entrada», si entra por otra calle;
  - «salida_por» y «entrada_por»: nodos por los que pasa el primer o el último tramo.
  - Sin esos campos, `recorridos/sevilla.json` sale idéntico al publicado.
- **Fuentes:** un workflow (8 buscadores con Sonnet y 2 revisores con Opus) y la Nómina oficial de 2026 del Consejo (hermandades-de-sevilla.org/wp-content/uploads/2026/03/Nomina_OFICIAL_Semana_Santa_2026.pdf). El programa de Canal Sur que usa el plano solo da las calles con hora; la Nómina da el itinerario completo.
- **Entran** (cada «punto», con su fuente en «fuente_punto»):
  - **El Cerro:** la calle Nuestra Señora de los Dolores, a 12 m del borde del templo (40 m de su centro). La Nómina empieza y acaba ahí. Es la esquina con Afán de Ribera, así que el primer trozo de Nuestra Señora de los Dolores no llega a dibujarse.
  - **Los Estudiantes:** la calle San Fernando, a 15 m del centro de la capilla (3 m de su borde). La Nómina sale por «lonja de la Universidad, cancela principal del Rectorado, San Fernando…» y entra por «…San Fernando, Doña María de Padilla y lonja de la Universidad». La lonja no está en la red: la entrada se dibuja por San Fernando, paralela a la lonja, y no por Doña María de Padilla (forzarla haría un espolón). Aproximado.
  - **El Museo** (ya tenía sede): la plaza del Museo, a 28 m de la capilla (un punto único en OSM). Baja de 36 a 0 m fuera de las calles en cada tramo.
  - **La Carretería:** su web dice que la capilla está «en la calle Real de la Carretería», sin número. El 15 es la dirección de la hermandad en su página de contacto, y se usa ese edificio de OSM (way 422059710, building=residential). **Suposición:** que la capilla está en ese número.
    - Su página /capilla/ dice que la capilla se levantó «haciendo esquina […] con la calle del lavadero de la Caridad», y el 15 no hace esquina (está a unos 13 m de Pavía): el error puede ser de 10 a 15 m.
    - Sale por Real de la Carretería, Toneleros, Antonia Díaz y Arfe, como la Nómina. Para eso, «salida_por» lleva los dos extremos de Toneleros; sin ellos, el camino más corto iba por Techada.
- **«Lonja de la Universidad»** pasa a LUGARES (`geocodificar.mjs`), en el mismo nodo de San Fernando. La lonja ocupa todo el frente de la fachada; se elige ese vértice por la capilla. Se estimaba a medio camino y se dibujaba en recta a través del recinto.
  - La nombran Los Estudiantes (palio) y Santa Genoveva (cruz y palio).
  - Santa Genoveva baja de 716 a 464 m fuera de las calles en la cruz, y de 960 a 628 m en el palio.
- **No entran**, y queda escrito en las correcciones («motivo_templo»; en San Pablo, «nota_punto»):
  - **El Carmen Doloroso:** con «punto» en Feria, el palio pierde un rodeo, pero la cruz iría de Feria al punto «Leonor Dávalos» del programa por el norte de la Alameda (601 m, 2,5 veces la recta), porque el bulevar de la Alameda no está bien unido en la red. Se probó también a pasar por Mata y Belén: 648 m, por el mismo sitio.
  - **Los Negritos:** con «punto» en Recaredo, el punto de San Esteban hace un espolón nuevo de 20 m en la cruz y en el palio.
  - **Pasión y Muerte:** sale de San Juan Bosco (su web), por Condes de Bustillo. La red solo tiene tres vértices en esa calle, ninguno junto al 17. Probado desde uno a cada lado del 17: salen espolones nuevos de 50 m (San Jacinto, Trabajo, Pagés del Corro) y 48 m más en recta hacia la plaza de Santa Ana.
  - **San Pablo:** su primera calle, «Señora del Rosario» o «Virgen del Rosario», no está en OSM con nombre. Hay una peatonal sin nombre junto a la parroquia, y no se le pone nombre a mano.
- **Efecto, medido contra lo publicado (343e2ee6):**
  - cambian El Cerro, Los Estudiantes, El Museo, La Carretería y Santa Genoveva;
  - fuera de las calles, de 13.604 a 12.948 m;
  - ningún espolón nuevo (`rodeos.cjs` de la revisión 05cc) y los mismos rodeos (más de 300 m y más del doble de la recta); lo que se alarga son la salida y la entrada, que antes se estimaban junto a su primera o última calle;
  - el plano de fuera de temporada pasa de 63 a 66 sedes.
- **Probado y descartado:** cómo se ha decidido, en `local/banco-plano/tanda-plano/` (`t7-variantes.cjs` y `t7-parches.json`, cada parche por separado).
- **Código, de la revisión:** `tieneSitio()` pide un «punto» de dos coordenadas; si un tramo solo tiene salida y entrada, sus «por» se suman; y `enrutar.mjs` avisa si un «por» no se usa (tramo de menos de 25 m o en un solo nodo). Hoy no cambia ningún recorrido.

## 2026-11-26 · Sevilla: Las Cigarreras, sede en Los Remedios y salida de 2026 en Los Terceros (Pablo: «Hazme caso [elcorreoweb.es, recorrido de 2025]. Este año ha salido de otro sitio por las obras, pero la sede es la otra»)
- **Sede:** Capilla de la Fábrica de Tabacos, en Los Remedios.
  - Fuente: la web de la hermandad, página «Sede canónica» (Regla 4; calle Juan Sebastián Elcano 7).
  - Mapa: OSM way 222190216, «Capilla de Las Cigarreras».
  - Es la que enseña el plano de fuera de temporada, que pasa de 62 a 63 sedes.
- **Salida de 2026:** Iglesia de Los Terceros (OSM way 180110804, el mismo edificio que la sede de La Cena).
  - Lo dan así el itinerario oficial de la hermandad («Iglesia de Los Terceros (17:00 horas)… e Iglesia de Los Terceros (00:45 horas)») y la Nómina oficial del Consejo de 2026, p. 5.
  - Según Pablo, fue por las obras de su capilla.
- **Cómo:**
  - Campo nuevo «salida» en `rutas/sedes-sevilla-correcciones.json`, con su año. `sedes.mjs` lo pasa a `site/data/sedes/sevilla.json` (descrito en su «_leeme»).
  - La «salida» lleva también un «punto»: el nodo de la calle Sol frente a la iglesia (OSM way 28026682). Por él sale y entra el recorrido, porque su itinerario oficial de 2026 sale por Sol y entra por Sol.
  - `geocodificar.mjs` hace salir y entrar el recorrido por ese punto, pero solo si su año es el de los itinerarios (`ITI.anio`).
  - **Entrada por su itinerario:** la «salida» lleva también «entrada_por», el nodo del cruce de Doña María Coronel con Bustos Tavera (OSM: ways 19804753 y 28026513).
    - Su itinerario oficial entra por «Doña María Coronel, Bustos Tavera, plaza de Los Terceros, Sol». En los puntos de la Nómina no está Bustos Tavera, y el de Doña María Coronel cae al principio de la calle, junto a la plaza del Cristo de Burgos.
    - Por eso, el camino más corto metía la entrada por Almirante Apodaca y Alhóndiga, por donde había pasado a la salida. Quien esperara la cofradía de noche habría ido a la calle equivocada.
    - `geocodificar.mjs` pone ese nodo como «por» en el punto anterior a la entrada, y `enrutar.mjs` hace pasar el camino por él. No es un punto nuevo: la web no lo enseña, solo cambia el dibujo.
    - Si el nodo deja de estar en la caché, o no hay camino, `enrutar.mjs` avisa, no escribe la ciudad y sale con error, igual que con las uniones.
- **Provisional:** según Pablo, la salida de 2026 es provisional.
  - Con los itinerarios de 2027, esta «salida» ya no vale (su año no casa), y el recorrido vuelve a salir y entrar en la sede.
  - Si ese año sale de otro sitio, hay que poner otra «salida», con su fuente.
  - Ojo: `geocodificar.mjs` lee los itinerarios de `tools/sources/itinerarios-2026.json`, con el año en el nombre; en 2027 hay que cambiarlo.
- **Probado y descartado:**
  - Salir del centro del edificio, sin «punto» (la primera versión, 852e4711, que no se publicó). El centro se pegaba a la red por el Pasaje Virgen de los Gitanos, a 22 m, y el dibujo daba la vuelta por Escuelas Pías y Juan de Mesa: 481 m la salida y 606 m la entrada, con 36 m por tramo fuera de las calles.
  - La entrada por el camino más corto, sin «entrada_por» (4da5a410, que tampoco se publicó): 290 m por Almirante Apodaca y Alhóndiga.
- **Efecto:**
  - Solo cambia Las Cigarreras: la salida y la entrada pasan de estimadas (en Almirante Apodaca) a Los Terceros. La Cena, que sale del mismo edificio, no cambia.
  - **Salida:** 165 m, todo por calles: Sol, Capataz Manuel Santiago y Alhóndiga, hasta Almirante Apodaca.
    - En el cruce de la plaza de Los Terceros pasa unos 20 m por dos tramos cortos que OSM llama Bustos Tavera y Gerona.
  - **Entrada:** 577 m, todo por calles: Doña María Coronel, Bustos Tavera, plaza de Los Terceros y Sol.
    - Son 2,15 veces la recta (268 m). Con el criterio de las tandas del plano sería un rodeo, pero es la ruta de su itinerario oficial.
    - Los 35 m entre Bustos Tavera y Sol son un tramo que OSM llama Capataz Manuel Santiago, en la plaza.
  - Ni espolones ni trazado nuevo fuera de las calles: el total de Sevilla sigue en 13.604 m.
- **Sin comprobar:** el motivo y las fechas de las obras.
  - Las páginas de la hermandad no lo dicen, y ABC Sevilla y Diario de Sevilla no se dejan leer de forma automática.
  - Sus cultos de noviembre de 2026 no estaban anunciados en Los Terceros. Según las noticias de su web, que los anuncian (no dicen si se hicieron):
    - la misa de difuntos del 5 de noviembre, en la Parroquia de Los Remedios (columnayazotes.es/noticias/solemne-misa-de-difuntos-2026);
    - el triduo a la Virgen de la Victoria (12 a 14 de noviembre) y la jura de reglas (13 de noviembre), en la capilla del Colegio Santa Ana (…/noticias/solemne-triduo-victoria-2026 y …/noticias/jura-nuevos-hermanos-2026).

## 2026-11-26 · Sevilla: la sede de San Pablo en su ficha, y por qué no se ponen todavía las sedes en su puerta (Pablo: «A», a «¿Sigo con lo que queda del plano? a) Sí, en otra subida, con su revisión»)
- **Ficha de San Pablo:** la sede pasa de «Parroquia de San Pablo (Polígono)» a «Parroquia de San Ignacio de Loyola (Polígono San Pablo)».
  - Fuente: la web de la hermandad, en su historia: «visita la Parroquia de San Ignacio de Loyola, sede canónica de nuestra Hermandad». La nota de `tools/sources/historias.json` ya avisaba del error.
  - Se cambia en `data-raw.json`, y `portal.json` se regenera con `tools/build-data.js`. No cambia nada más en el portal, salvo el campo «generado».
  - El plano no cambia, porque su sede ya estaba en `tools/itinerarios/rutas/sedes-sevilla-correcciones.json`.
- **Sedes en su puerta (pendiente de la entrada siguiente): no se puede todavía.**
  - Se buscaron en OSM (Overpass) los nodos de entrada (`entrance`) de los templos que lo necesitan: El Cerro (way 42091405), Los Estudiantes (way 120225599), San Pablo (way 117010401), El Museo (node 747809164), Omnium Sanctorum (way 303650356), la Capilla de los Ángeles (way 70012573), Santa Genoveva (way 599062209), el Mayor Dolor (way 495841025) y San José Obrero (relation 1655552).
  - Ninguno tiene puerta en OSM. Ponerla a mano sería inventarla, así que El Cerro, Los Estudiantes, El Carmen Doloroso y Los Negritos siguen sin punto, y San Pablo y El Museo con sus últimos metros fuera de las calles.
  - Hace falta mapear sus puertas en OSM o una fuente que diga por dónde sale cada cofradía. Santa Genoveva, por ejemplo, sale por un portalón a la calle Romero de Torres, según su web.
- **Probado y descartado:** anclar «Parroquia Santa Genoveva», en Bendición y Esperanza, a la esquina de su parroquia (Teatinos con Romero de Torres).
  - Sus vecinos, Avda. Teatinos (22:00) y Almirante Topete (23:00), caen unos 150 m al sur, y el dibujo subiría y volvería a bajar.
  - La causa está en dónde caen esos dos puntos.
- **Las Cigarreras:** no se ha encontrado una fuente oficial sobre de qué templo salió en 2026. Sigue pendiente de decidir.

## 2026-11-26 · Sevilla: plazas sueltas de la red, calles estimadas y cinco sedes más (Pablo: «A», a «¿Sigo con lo que queda del plano? a) Sí, en otra subida, con su revisión»)
Sigue con lo que dejó pendiente la entrada siguiente.
- **Medido contra lo publicado (4a6ea529):**
  - trazado fuera de las calles: de 16.292 m a 13.604 m (`fuera-de-calle.cjs` de la revisión);
  - tramos en recta de más de 60 m: de 219 a 191;
  - calles estimadas: de 73 a 54;
  - salidas y entradas estimadas: de 49 a 29;
  - paradas falsas en los tramos que cambian: de 7 a 4;
  - cambian 22 hermandades.
- **Cómo se ha decidido qué entra:**
  - Cada isla, cada alias y cada sede se probó por separado, en una copia aparte, contra lo publicado (`scratchpad/tanda-plano/variantes.cjs` y `sedes-variantes.cjs`).
  - Se rechazó lo que empeoraba algún tramo:
    - un espolón nuevo de 20 m o más, si no venía con una mejora de al menos 100 m menos fuera de las calles;
    - más trazado fuera de las calles;
    - un rodeo nuevo (camino de más del doble de la recta y de más de 300 m);
    - 300 m más de largo sin mejora.
  - Lo rechazado se queda como estaba, y aquí se dice por qué.
- **Plazas sueltas de la red (islas).**
  - La caché de OSM solo trae vías con nombre. Por eso 13 plazas con puntos de los itinerarios quedaban aisladas, y el dibujo pasaba en recta.
  - **`uniones-osm-sevilla.json`** (nuevo; lo leen `enrutar.mjs` y `geocodificar.mjs` desde `enlaces.mjs`, como aristas, nunca como calles):
    - «vias»: aceras, pasos de peatones y peatonales de OSM sin nombre, bajadas con Overpass. Son los caminos más cortos (≤ 300 m, sin escaleras ni carriles bici) de cada isla a la red principal.
    - «contiguos»: vértices de la plaza a menos de 7 m de un nodo de la red. Es la misma esquina, sin nodo compartido en OSM; pasa en las plazas dibujadas como un área sin ninguna vía.
    - cada unión guarda sus «anclas», los puntos que eran nodos de la caché, y las etiquetas de OSM de la vía (tres vías de la Plaza de España son pasos bajo el edificio, tunnel=building_passage). La comprobación de `enrutar.mjs` va en «Código».
  - **Entran 7:** Plaza de España, la glorieta de Covadonga, la Ronda de Padre Pío, Ramón Rueda, San Juan de la Palma, Doña Teresa Enríquez y San Román.
    - Por ejemplo, La Paz pasa de 1.060 a 532 m fuera de las calles en la cruz y de 1.020 a 636 m en el palio. Las Penas y las Siete Palabras quedan a 0.
  - **No entran 6:**
    - Santa Ana (segunda revisión del arreglo, NO APTO): con ella, en el palio de La Esperanza de Triana quedaba una parada nueva sin mejora del tramo, y la ida y vuelta de la cruz de Pasión y Muerte pasaba de 55 a 165 m. Sin ella, las dos quedan como en lo publicado;
    - el Altozano con San Jacinto. El banco de pruebas lo aceptó, pero la revisión (`wf_cc62e7ef-d1b`, NO APTO) vio que con él El Cachorro y La O iban por el Callejón de la Inquisición, que son escaleras y un túnel por los que no pasa un paso. El banco no lo vio porque esas vías tienen nombre y no cuentan como trazado fuera de las calles. Sin esa isla, El Cachorro, La O y San Gonzalo quedan como en lo publicado;
    - el puente de Isabel II (La O): un rodeo nuevo y más trazado fuera de las calles en La Estrella;
    - San Lorenzo: un espolón de 20 a 30 m;
    - los Terceros (La Cena): un rodeo nuevo;
    - la avenida de Roma (Santa Genoveva): un rodeo nuevo.
  - Quedan tres espolones nuevos, según `rodeos.cjs`:
    - Plaza de España (La Paz, cruz): 30 m, en un tramo que baja 528 m fuera de las calles;
    - Avda. Teatinos (Bendición y Esperanza): 30 m según `rodeos.cjs`, que no mide más allá de 50 m. Medido entero, el paso sube y baja Almirante Topete, unos 90 m, y su ida y vuelta total pasa de 230 a 390 m. Viene del alias «Alfonso Lasso de la Vega», que entra porque el tramo baja 360 m fuera de las calles;
    - Ramón Rueda (Pino Montano, palio): 20 m, con solo 28 m menos fuera de las calles por tramo. El banco lo midió en 10 m.
  - Se probó también a quitar de la red todas las escaleras y túneles. Se descartó: en la Encarnación y Laraña OSM une la plaza por escaleras y pasos bajo las Setas, y salían idas y vueltas de 50 m y rodeos de 500 m en 15 hermandades.
- **Calles estimadas por cómo vienen escritas:** se buscaron en la caché por su nombre completo, y se comprobó que pasan a menos de unos 450 m de sus vecinos en el itinerario.
  - **Entran 17 alias** (`alias-calles-sevilla.json`):
    - «J. L. de la Vega» → Javier Lasso de la Vega;
    - «Alcaicería» → Alcaicería de la Loza;
    - «S. Ángela de la Cruz» → Santa Ángela de la Cruz;
    - «J. de las Tres Caídas» y «Jesús Tres Caídas» → Jesús de las Tres Caídas;
    - «Miguel Mañara» → Miguel de Mañara;
    - «Amorde Dios» → Amor de Dios: el PDF lo imprime así, y es la calle que hay entre Cuna y la Campana, sus vecinos (no hay otra fuente del recorrido calle a calle);
    - «Marqués de Mina» → Marqués de la Mina;
    - «Fray Cefer. Glez.» → Fray Ceferino González;
    - «Puerta Carmona» → Puerta de Carmona;
    - «Fco Carrera Iglesias» → Francisco Carrera Iglesias «Paquili»;
    - «Joaquín Morales y T.» → Joaquín Morales y Torres;
    - «Maestro Góm. Zarzuela» → Maestro Gómez Zarzuela;
    - «Alfonso Lasso de la Vega» → Alfonso Lasso de Vega;
    - «Avda. La Plata» → Avenida de la Plata;
    - «Avda. Cid» → Avenida de El Cid;
    - «Madre María Purísima» → Plaza María Purísima de la Cruz.
  - «Barcelona» → Calle Barcelona se probó y se quitó: no cambiaba ningún punto.
  - «Párroco D. Eugenio» → Párroco Don Eugenio se quitó tras la revisión: en la cruz de La Esperanza de Triana situaba ese punto 333 m más allá y alargaba la cruz 183 m. (La parada del palio, que se escribe con el nombre entero, venía de la isla de Santa Ana.)
  - **No entran 10.** Con ellos, el dibujo empeoraba porque la red de calles está incompleta. Los puntos se quedan estimados entre sus vecinos:
    - «J. del Gran Poder», «Alameda» y «Conde de Barajas»: más trazado fuera de las calles en La Resurrección;
    - «Avda. Greco»: un rodeo de 1,8 km en San Pablo;
    - «Puñonrrostro»: más trazado fuera de las calles en San Roque;
    - «Párroco A. Gómez Villa.» y «Ntra. Sra. Dolores»: en Padre Pío;
    - «Puerta de la Carne»: cambiaba la salida estimada de El Cerro y alargaba el palio 900 m;
    - «Glorieta del Cid»: en OSM, Glorieta de San Diego, la de la estatua; más trazado fuera de las calles en Santa Genoveva;
    - el punto fijo del **Postigo del Aceite** (puerta de la muralla, OSM way 225686967): cambiaba las calles siguientes de San Gonzalo y daba un rodeo.
- **Sedes:** las buscaron cuatro agentes (workflow `wf_83da2300-6f4`), y un revisor comprobó cada fuente y cada edificio de OSM.
  - **Entran 5,** con fuente oficial:
    - Jesús Despojado: Capilla del Mayor Dolor, en la plaza de Molviedro (su web, «Sede canónica»; OSM way 495841025);
    - El Museo: Capilla de la Expiración (ficha del Consejo; OSM node 747809164);
    - San Pablo: Parroquia de San Ignacio de Loyola (su web: «sede canónica de nuestra Hermandad»; OSM way 117010401). **La ficha del portal dice «Parroquia de San Pablo», y está mal;**
    - Santa Genoveva: Parroquia de las Mercedes y Santa Genoveva (su web, «Sede canónica», avenida de los Teatinos 41; OSM way 599062209, sin nombre, en esa esquina);
    - San José Obrero: Parroquia de San José Obrero y San Francisco de Paula (su web; OSM relation 1655552).
    - Los últimos metros hasta el centro del templo quedan fuera de las calles: 52 m en San Pablo y de 12 a 24 m en El Museo.
  - **La Borriquita:** la fuente pasa a ser la ficha del Consejo («Iglesia Colegial del Divino Salvador»), en vez de Wikipedia.
  - **Encontradas, pero sin punto todavía.** Van con `templo: null` y `templo_encontrado` en las correcciones, cada una con su motivo:
    - El Cerro (Parroquia de los Dolores): la entrada sale en una recta de 430 m;
    - Los Estudiantes (Capilla de la Universidad): el centro queda dentro de la Fábrica de Tabacos, a 108 m de la calle;
    - El Carmen Doloroso (Omnium Sanctorum) y Los Negritos (Capilla de los Ángeles): un rodeo nuevo;
    - Bellavista, Torreblanca y el Divino Perdón: fuera del fondo del plano (hace falta `tools/plano/afueras.mjs`);
    - Las Cigarreras: su sede canónica es la capilla de la Fábrica de Tabacos, en Los Remedios, pero en 2026 salió del centro. Hay que decidir qué templo usar.
  - **Sin edificio en OSM:**
    - La Carretería: su web la da en la calle Real de la Carretería 15, que en OSM es un edificio residencial;
    - Pasión y Muerte: el Buen Aire. El Consejo da como sede de salida San Juan Bosco.
  - En el plano de fuera de temporada se pasa de 57 a 62 sedes.
- **Regeneración:**
  - `recorridos/sevilla.json`, con `geocodificar.mjs` y `enrutar.mjs`. Las extraordinarias se quedan como estaban.
  - Regenerado con el código final, sale idéntico. (Del banco de pruebas se quitaron después, tras las revisiones, las islas del Altozano y de Santa Ana y los alias «Barcelona» y «Párroco D. Eugenio».)
  - `informe-geocodificacion.json`: se conserva Jaén y se pone al día Sevilla. Los nombres sin situar bajan de 34 a 19. (La lista del informe se corta en 25.)
- **Otros cambios que trae, vistos en la revisión:**
  - el Pasaje Francisco Molina (un paso bajo un edificio) lo usan dos tramos más: La Borriquita, cruz, de Cuna a «Amorde Dios», y La Bofeta, palio, de Cuna a «J. L. de la Vega». Lo publicado ya pasaba por él en doce;
  - Santa Genoveva, palio: con la sede, Almirante Topete queda a 94 m del templo y el tramo siguiente sale a 30,7 m/min;
  - Los Negritos, palio: la entrada, estimada, se mueve 69 m; La Borriquita, cruz: la Campana se mueve 17 m, al punto que ya usan los demás tramos;
  - en Bendición y Esperanza, «Parroquia Santa Genoveva» sigue estimada, a 165 m de la sede nueva: se podría anclar a ella.
- **Código:**
  - `enrutar.mjs`, antes de usar las uniones, comprueba que sus anclas sigan en la caché y que todas queden en la red principal (la componente mayor del grafo). Si no, dice cuáles (la vía o el contiguo, y su isla) y no escribe la ciudad. Probado quitando de una copia de la caché un vértice de la plaza de Ramón Rueda, un nodo de la red y el extremo de una acera de Padre Pío: en los tres avisa y no escribe. La segunda revisión del arreglo vio que la primera versión de esta comprobación no lo detectaba en el lado de la plaza;
  - `geocodificar.mjs` las carga sin comprobar, porque enrutar no escribiría.
- **Revisiones:**
  - primera (`wf_cc62e7ef-d1b`), sobre 12cd2be1: NO APTO por el Callejón de la Inquisición (isla del Altozano); arreglado en f4893513;
  - segunda (agente auditor del plano), sobre f4893513: NO APTO por la comprobación de uniones, que solo miraba un lado, y por la parada de La Esperanza de Triana; arreglado después (anclas, fuera Santa Ana y el alias «Párroco D. Eugenio»).
- **Sigue pendiente:**
  - anclar las sedes a su puerta (lo piden El Cerro, Los Estudiantes y los últimos metros de las demás);
  - la red de calles completa, con las vías sin nombre (es la causa de lo rechazado);
  - corregir la sede de San Pablo en su ficha;
  - las sedes de fuera del fondo del plano;
  - lo que quedaba de la entrada siguiente.

## 2026-11-26 · Sevilla: calles que caían en un mismo punto, los Jardines de Murillo y tres sedes (Pablo: «A», a «¿Arreglo también lo que queda pendiente en el plano? a) Sí, en otra subida, con su revisión»)
Cierra lo que dejó pendiente del plano la entrada siguiente.
- **Calles en un mismo punto** (`geocodificar.mjs`, `repartir()`).
  - **La causa:** `cercano()` pone cada calle en su vértice más cercano al punto anterior. Así, una calle repetida en franjas seguidas caía siempre en el mismo vértice, y dos calles que se cruzan caían en el vértice que comparten. En el plano, el cortejo se quedaba parado media hora y luego corría.
  - **Grupo de puntos en un mismo vértice:**
    - Se reparten por un tramo que va desde ese vértice hasta el de la última calle más cercano al punto siguiente.
    - El primer punto se queda donde está; los demás van a 1/k, 2/k… del tramo.
    - Ejemplos: Ramón y Cajal en El Cerro, Argote de Molina y Álvarez Quintero en Redención, Luis Montoto en San Pablo y La Sed, Feria y Santa Ángela de la Cruz en La Macarena.
  - **Calle pegada a la anterior** (a menos de 40 m, las dos de franja): va a la mitad de su tramo. Caso: San Fernando, a 35 m de Puerta de Jerez en La Candelaria y Las Cigarreras.
  - **El tramo** va por la red de calles de `enrutar.mjs`, con las mismas vías y ENLACES. Por eso los ENLACES pasan a `enlaces.mjs`, que usan los dos scripts. Con ese cambio, `enrutar.mjs` da byte a byte lo mismo en Sevilla y en Huelva.
  - **Cada punto va al nodo del tramo de su propia calle** (a menos de 5 m de una vía con su nombre) que queda más cerca de su fracción, y solo si cumple todo esto:
    - Avanza: le queda menos camino hasta el punto siguiente que al vértice y que al punto repartido anterior, y lleva más camino andado desde el punto anterior que el vértice.
      - «Camino» se mide por la red. Si por la red no se llega, en recta, que es como lo dibuja `enrutar.mjs`. Pasa en el Altozano, un área suelta de la red, en la cruz de San Gonzalo.
    - Ningún nodo del tramo, hasta el último punto repartido, está más cerca del anterior que el vértice ni más cerca del siguiente que ese último punto.
    - El dibujo, hecho como en `enrutar.mjs`, no tiene espolones nuevos en el vértice, en el punto anterior ni en el siguiente.
  - **Además:**
    - El punto siguiente tiene que estar situado y justo detrás del grupo.
    - Una calle pegada solo se mueve si el trazado desde el punto anterior llega a ella. Caso: la plaza Diputado Ramón Rueda, de Pino Montano, es un área suelta de la red.
    - Si algo falla, el grupo entero se queda como estaba.
    - Solo se mueven puntos con hora de franja (`fila`). Nunca se mueven los de hora oficial exacta (`hora`), así que la carrera oficial no cambia.
  - **Primera revisión (agente auditor del plano, sobre 05cc936e): NO APTO.**
    - En esa versión, cada punto iba a mitad de un lado del tramo y no había condiciones de avance. (El tramo sigue acabando en el vértice de la última calle más cercano en línea recta al punto siguiente; lo que cambió es dónde va cada punto y qué se le exige.) Así, cuatro tramos se dibujaban peor que en lo publicado:
      - **Pl. San Leandro, en Redención:** se enganchaba a un área suelta de la red y el trazado salía en recta, 108 m fuera de las calles.
      - **Feria, en La Macarena:** zigzag.
      - **Castelar, en Jesús Despojado:** ida y vuelta de 34 m.
      - **Manuel Siurot, en La Misión:** ida y vuelta de 45 m.
    - La versión actual pone el punto en un nodo y añade las condiciones de arriba. Con las pruebas de la propia revisión, los cuatro ya no tienen ni recta ni ida y vuelta.
    - Por el camino también se arreglaron estos problemas, que aparecieron en versiones intermedias:
      - un espolón de 50 m en Alfareros (Pino Montano);
      - uno de 10 m en la Campana (Las Aguas);
      - una recta desde Ramón Rueda (Pino Montano);
      - puntos estimados que se salían de la calle: Madre María Purísima (La Macarena) y la Rotonda del Hospital Virgen del Rocío (Bendición y Esperanza).
  - **Medido en Sevilla, contra lo publicado** (scripts de la revisión y de la sesión):
    - **Paradas falsas:** de 73 a 18 en todo Sevilla. Una parada falsa son dos puntos seguidos a menos de 25 m, con media hora o más entre ellos, sin contar sede ni estimados.
    - **Trazado fuera de las calles:** baja de 16.408 a 16.292 m.
      - San Gonzalo baja de 556 a 236 m.
      - Solo empeoran los últimos metros hasta las tres sedes nuevas (el centro del edificio queda dentro de la manzana) y El Sol (32 m).
      - Lo de El Sol es la unión documentada de Carlos V con la glorieta de Don Juan de Austria, ahora que su paseo va junto a los jardines.
    - **Espolones nuevos:** solo uno, en Gerona, a la salida de Cristo de Burgos. Mide unos 17 m (`rodeos.cjs` lo cuenta como 10 porque mide de 10 en 10). Viene de su sede nueva, no del reparto: antes la salida se estimaba a 156 m.
    - **Ritmo máximo:** solo sube en la cruz de Las Cigarreras, de 20 a 25 m/min, entre Puerta de Jerez y los Jardines de Murillo, que ya están en su sitio.
    - **Alcance:** cambian 25 hermandades y 83 puntos cambian de sitio.
  - **Las 18 paradas que quedan:**
    - 2 al final del tramo, sin un punto siguiente situado (la entrada se estima después): Feria en El Carmen Doloroso y San Jacinto en Pasión y Muerte.
    - 3 con un punto estimado detrás: Getsemaní y Almirante Topete en Bendición y Esperanza, y Santa Ángela de la Cruz en La Macarena.
    - 3 junto a áreas sueltas de la red: el Altozano y San Jacinto, en San Gonzalo y La Esperanza de Triana.
    - 7 de grupos que no pasan las condiciones:
      - San Pablo y Rioja en Las Aguas (3);
      - Doña Francisquita en Padre Pío (2);
      - Manuel Siurot en La Misión;
      - Alfareros en Pino Montano.
    - 1 con un tramo de menos de 20 m: Pl. Magdalena y Méndez Núñez, en El Baratillo.
    - 2 donde la Campana lleva hora oficial: Pl. Duque → Campana, en El Valle y La Macarena.
  - **Solo se regenera Sevilla.**
    - La regla está en el código común. Al regenerar otras capitales, podrá mover sus puntos de franja en un mismo vértice (en lo publicado hay 5 en Huelva, 16 en Jaén y 3 en Almería) y sus calles pegadas (según la revisión, 1 en Huelva, 6 en Jaén y 3 en Almería).
    - En Granada, Córdoba, Málaga y Cádiz no cambia nada, porque esos puntos no llevan franja.
    - Huelva y Almería no están regeneradas enteras (ver «Empalmes a mano…»), y la caché de OSM de Jaén no está en esta copia: la caché no va al repositorio. Queda para cuando se regeneren.
- **«Jardines de Murillo»** (Las Cigarreras, cruz y palio):
  - En OSM es un parque (way 22747191), no una calle, y casaba con la calle Murillo, a 1 km.
  - Ahora es un punto fijo nuevo (`LUGARES`, como «calle», no en rojo): el vértice del Paseo de Catalina de Ribera (way 28113943) más cercano al centro del jardín, a 23 m. Ese centro es la media de los vértices del parque; el del recuadro quedaría a 101 m, porque el parque es largo y estrecho.
  - El paseo va por su borde este, y es el que La Candelaria nombra en el mismo tramo.
- **«Paseo Catalina de Ribera»** (alias → «Paseo de Catalina de Ribera»):
  - Antes casaba solo con el trozo corto del norte (way 67377872, «Paseo Catalina de Ribera»), y El Sol y La Candelaria lo ponían en la punta norte.
  - Ahora va por el paseo de los jardines.
- **Sedes con fuente oficial** (`rutas/sedes-sevilla-correcciones.json`; `site/data/sedes/sevilla.json` regenerado con `rutas/sedes.mjs`; de 54 a 57 templos):
  - **Los Panaderos:** Capilla de San Andrés.
    - Fuente: la página «Sede» de su web (la capilla de San Andrés, en la calle Orfila, con las imágenes titulares en su altar). El número, «Calle Orfila Nº 3», está en su página de contacto.
    - Mapa: OSM way 428744717, «Capilla de San Andrés. Hermandad de los Panaderos», con esa dirección. No estaba en la caché porque es `building=chapel` sin `amenity=place_of_worship`.
  - **Cristo de Burgos:** Parroquia de San Pedro.
    - Fuente: su web, en «Sede Canónica».
    - Mapa: OSM way 119432044, «Iglesia de San Pedro», plaza de San Pedro 1. La web da la dirección de la hermandad, plaza del Cristo de Burgos 20, junto a la iglesia. No es la de San Pedro y San Pablo, que está en otro barrio.
  - **La Sed:** Parroquia de la Concepción, en Nervión.
    - Fuente: la historia de la hermandad sacramental, en su web. Cuenta que nació en la «Parroquia de la Concepción Inmaculada», en Nervión, y habla del altar mayor de «nuestra sede canónica», aunque esa frase no nombra el templo.
    - La historia de la cofradía (misma web) cuenta que la cruz de guía sale «en la puerta de la Concepción».
    - Mapa: OSM way 72800137, «Parroquia de la Inmaculada Concepción», a 39 m de la calle Cristo de la Sed.
  - **Efecto en el plano:** la salida y la entrada dejan de ser estimadas, y **Los Panaderos y Cristo de Burgos ya no llevan empalme a mano:** se regeneran como las demás. Su problema del ancla venía de no tener sede.
  - **La Borriquita** se queda como estaba, por una corrección nueva.
    - La ficha del portal cita ahora la página archivada del Señor de la Sagrada Entrada. Esa página da «C/ Villegas 4», pero no nombra el Salvador.
    - Se deja la fuente publicada, que sí lo nombra.
    - Pendiente: una página oficial que lo diga. La web de la Hermandad del Amor no se deja leer sin navegador.
  - **Pendiente, opcional:** la casa hermandad de Los Panaderos («Calle Cervantes s/n», en la misma página de contacto).
- **Segunda revisión** (workflow `wf_bd0fefdb-024`: trazado, código y datos por separado, y un juez que comprueba): **APTO**, sin bloqueantes.
  - Lo regeneró en su copia y le salió idéntico. También comprobó que los cuatro casos del NO APTO están bien, que la carrera oficial y las horas oficiales no cambian y que las cifras de arriba son ciertas.
  - De sus mejorables, entran en esta misma subida:
    - el cierre de `geocodificar.mjs` cuando un tramo acaba en un grupo de franja (`n >= res.length`, como en la primera versión). Hoy no pasa en Sevilla, pero podía pasar al regenerar otras capitales;
    - los comentarios: la red y `trazo()` se parecen a las de `enrutar.mjs`, pero no son idénticas;
    - las fuentes y precisiones de esta entrada.
  - Quedan como pendientes:
    - poner cada sede en su puerta o en la vía más cercana, y no en el centro del edificio (los últimos metros fuera de las calles);
    - `Monticulo`, que está duplicado en `geocodificar.mjs` y `enrutar.mjs`;
    - Huelva: al regenerarla con este código, se mueven 4 puntos de 3 hermandades (La Victoria, Vera Cruz y Santo Entierro), sin más metros fuera de las calles, pero alargando algún dibujo; hay que revisarlo entonces;
    - al regenerar Sevilla desde cero entra la extraordinaria del Amparo (8-nov), que se deja fuera a mano.
- **Regeneración:**
  - `recorridos/sevilla.json`, con `geocodificar.mjs` y `enrutar.mjs`: cambian 25 hermandades, todas por lo de arriba. Las extraordinarias se quedan como estaban.
  - Regenerado con el código final, sale idéntico.
  - `informe-geocodificacion.json`: se conserva Jaén y se pone al día Sevilla. Las «Salida»/«Entrada» sin situar bajan de 30/31 a 24/25.
- **Sigue pendiente** (de la entrada siguiente):
  - Las franjas que empujan horas oficiales.
  - erCuñao solo mira un tramo.
  - «J. L.dela Vega» en `limpiaLugar`.
  - Calles abreviadas estimadas en La Resurrección y Los Gitanos.
  - Los rodeos de Santa Genoveva y Gallinato → Campamento.
  - La caché de OSM sin vías sin nombre: es la causa de las áreas sueltas que dejan tres de las 18 paradas.
  - Los puntos estimados se colocan en recta entre sus vecinos, no por la calle.

## 2026-11-26 · Sevilla: columnas del Consejo mal leídas, la «Plaza», la Puerta de San Miguel y los rodeos del plano (Pablo: «A», a «¿Arreglo también estos fallos antiguos? a) Sí, en otra subida, con su revisión»)
Cierra casi todo lo pendiente de la entrada siguiente.
- **Seis hermandades, copiadas a mano de la rejilla del Consejo** (`A_MANO` en `unir.mjs`; `wf_813fd550-e96`).
  - Cada columna se copió dos veces por separado, celda a celda:
    - una sobre la imagen a 400 ppp;
    - otra sobre la capa de texto, comprobada en recortes a 600 ppp.
  - Las dos copias coinciden en todas las celdas.
  - Las seis hermandades:
    - **Redención (p. 6).** El palio llevaba trozos de las celdas vecinas y le faltaba la Plaza de las 18:26. La cruz se tomaba de Canal Sur (p. 31), que va a la Campana por Encarnación, Aponte y Jesús del Gran Poder; el Consejo pone Pl. San Pedro, Orfila y Trajano. Se sigue al Consejo, la fuente oficial, en los dos tramos.
    - **Los Gitanos (p. 14).** La cruz traía pegotes, franjas que no existen y dos calles después de la Entrada. El palio de Canal Sur, que era el que se usaba, coincide calle a calle con el del Consejo.
    - **El Dulce Nombre y Los Javieres (p. 8).**
      - A los dos les faltaba la Plaza.
      - El Dulce Nombre llevaba texto pegado: «Argote de MolinaP.», «Cardenal» suelto.
      - El palio de Los Javieres tomaba como hora de salida la de la Campana de su cruz (20:44). Su «Salida» no tiene hora impresa.
      - Que la cruz de El Dulce Nombre pase a la misma hora que el palio de Los Javieres (21:09, 21:46, 22:11, 22:29) es lo impreso. En la carrera oficial, la cruz de una hermandad va detrás del último paso de la anterior.
    - **La Quinta Angustia (p. 12).** El paso perdía «Plaza 21:34». La cruz es igual que la de Canal Sur (p. 60).
    - **La Resurrección (p. 18).** El bloque tiene su propia escala (de 8:30 a 17:30), y el lector usó la de la izquierda. Solo se leía la cruz, y rota; ahora van la cruz y el palio.
  - **Errata en el PDF:** el palio de El Dulce Nombre pone «Plaza 20:26», entre Campana 21:49 y S. Miguel 22:51. La cruz de Los Estudiantes, que va detrás, pone «Plaza 22:26». No se corrige a mano: la Plaza va sin hora exacta, solo con su franja (22:00).
- **«Plaza» con hora en el Consejo** (`limpiarLugar`). En la rejilla del Consejo va en minúscula y con su hora en la celda. Ahora se conserva:
  - si la hora va en la celda;
  - si la columna está copiada a mano.

  Un «Plaza» suelto sin hora del lector se sigue tirando, porque es el primer renglón de un nombre partido. Hoy solo afecta a las columnas copiadas a mano: regenerando, ninguna otra hermandad cambia.
- **El Cerro (Canal Sur, p. 40, `CORREGIR`).** En la franja de las 22:30, las dos celdas dicen «Avda. Ramón y Cajal». El texto de la cruz desborda su celda, y el lector pegaba su «Cajal» a la del palio («Avda. Ramón y» / «CajalAvda. Ramón y Cajal»).
- **La Borriquita (Canal Sur, p. 22, `CORREGIR`).** En la franja de las 16:30 de la cruz, «P. SAN MIGUEL / (16,41)» va en dos renglones. El lector perdía el paréntesis y la hora se quedaba pegada al nombre: «P. SAN MIGUEL 16,41», sin hora y estimado a 235 m de la Puerta. Lo vio la revisión.
- **Puerta de San Miguel** (`geocodificar.mjs`).
  - «SAN MIGUEL» y «S. Miguel» sin la «P.» caían en la calle San Miguel, junto a la Campana. El cortejo volvía de la Plaza a la Campana y luego bajaba a Palos: unos 900 m de más en el plano, en 29 tramos de 17 hermandades.
  - Con su hora en la celda (en rojo, tras la Plaza), van a la Puerta de San Miguel de la Catedral.
  - Sin hora siguen en la calle. Es por donde pasan La Borriquita, Cristo de Burgos, El Valle, Pasión y La Sagrada Mortaja antes de la Campana.
- **Alias** (`alias-calles-sevilla.json`). Cada uno está comprobado en la caché de OSM:
  - «Páez de Ribera» → «Calle Páez de Rivera» (La Misión). Ya no arrastra hacia el norte el punto de Manuel Siurot: el tramo hasta Torcuato Luca de Tena pasa de 1 km a 400 m.
  - «Galinnato» (errata del PDF en el palio de El Cerro) → «Calle Gallinato».
  - «Card. Cervantes» y «J. Lasso Vega» (Redención, Consejo) → «Calle Cardenal Cervantes» y «Calle Javier Lasso de la Vega».
  - «Puerta de Jerez» → «Puerta Jerez», el nombre en OSM. Afecta a 6 puntos de El Cerro, La Candelaria, Las Cigarreras y El Sol, que estaban estimados hasta a 650 m.
  - «Cuesta Rosario» (Redención, Consejo) → «Calle Cuesta del Rosario».
    - `nucleo()` quita «Cuesta», y lo que queda, «rosario», casaba con la calle Rosario, junto a Tetuán, a 249 m.
    - Con la cruz copiada del Consejo, la de Redención pasaba a dar un rodeo por allí. Lo vio la revisión (`wf_678871d4-30d`), y por eso no se subió el primer commit.
    - El palio ya estaba así antes.
    - Las dos quedan en el mismo punto de la Cuesta del Rosario que otras 15 hermandades.
  - «Glorieta D. Juan de Austria» (cruz de El Sol) → «Plaza Don Juan de Austria», el nombre en OSM. En lo publicado estaba estimada a unos 550 m.
- **Torres de la Plaza de España** (palio de La Paz). `norm()` quita el paréntesis, y las dos caían en el mismo punto.
  - Ahora se buscan con el paréntesis (`FIJOS_PARENTESIS`).
  - Coordenadas: centro de los edificios «Torre Norte» (way 442264001) y «Torre Sur» (way 873304735) de OSM, según Overpass del 26-nov.
  - Van como «calle», no como carrera oficial.
- **Rodeo de El Cerro** (`ENLACES` en `enrutar.mjs`).
  - La causa: la caché de OSM solo trae vías con nombre. Faltan los tramos sin nombre que las unen, como las bocas de una glorieta, y las áreas peatonales solo se unen a la red por algunos vértices.
  - Cuatro uniones en Puerta de Jerez y el Prado, de 9 a 54 m, entre nodos de la caché: la avenida de la Constitución, San Fernando y Carlos V con Puerta Jerez y la glorieta de Don Juan de Austria.
  - De la avenida de Carlos V a la de la Constitución, El Cerro pasa de 1.731 m a 1.006 m en el plano (en recta, 959 m).
  - El arreglo de fondo es bajar la caché con las vías sin nombre. Cambiaría todos los trazados de todas las capitales.
  - Si al volver a bajar la caché falta alguno de esos nodos, `enrutar.mjs` lo avisa, no escribe el recorrido de esa ciudad y sale con error, para que la unión no se pierda sin ruido.
- **Regeneración, sin pisar lo hecho a mano:**
  - `itinerarios-2026.json`: solo las 7 hermandades y La Borriquita. `unir.mjs` cambia también las 4 de siempre, que se dejan como estaban.
  - `recorridos/sevilla.json`: cambian 25 hermandades.
    - Las 7 de las columnas, más La Borriquita.
    - Las de la Puerta de San Miguel y las de Puerta de Jerez.
    - La Misión y La Paz.
    - Santa Genoveva, solo en el trazado, por las uniones.
    - Los Panaderos y Cristo de Burgos conservan su empalme a mano. Al regenerar vuelve el problema de su ancla. Cristo de Burgos recibe solo su Puerta de San Miguel.
    - Las extraordinarias quedan como estaban (al regenerar entraba la del Amparo, del 8-nov).
  - `portal.json`: no cambia ninguna ficha.
- **Sigue pendiente:**
  - Sedes con fuente de Los Panaderos, Cristo de Burgos y La Sed.
  - Las franjas que empujan horas oficiales en el plano.
  - erCuñao solo mira un tramo.
  - `limpiaLugar` de `build.mjs` junta «J. L. de la Vega» en «J. L.dela Vega»: ya pasaba antes, en el palio de El Dulce Nombre.
  - La Resurrección y Los Gitanos tienen estimadas algunas calles abreviadas: «J. del Gran Poder», «S. Ángela de la Cruz», «Conde de Barajas», «Alameda».
  - Otros rodeos del plano por la misma causa de la caché: Santa Genoveva y Gallinato → Campamento en El Cerro.
  - Vistos en la revisión; todos ya pasaban antes o son como funciona `cercano()`:
    - Una calle repetida en franjas seguidas cae siempre en el mismo vértice: el más cercano al punto anterior. El cortejo se queda parado y luego corre. Pasa en las tres «Avda. Ramón y Cajal» de la cruz de El Cerro, de 21:30 a 22:30; antes, la de las 22:30 era un punto estimado a mitad de la avenida.
    - Una calle larga cae en el extremo más cercano al punto anterior: «San Fernando» de La Candelaria y Las Cigarreras, junto a Puerta Jerez. Habría que repartir esas apariciones a lo largo de la vía.
    - «Jardines de Murillo» en el palio de Las Cigarreras casa con la calle Murillo, a 1 km. En la cruz ya queda estimado junto a los jardines.
    - «Amorde Dios», en la cruz de La Borriquita, está así impreso (Canal Sur, p. 22) y queda estimado.
    - Redención, palio: «Argote de Molina» y «Álvarez Quintero» caen en el vértice que comparten (media hora parado). En lo publicado eran dos puntos estimados.
    - «Jardines de Murillo» en la cruz de Las Cigarreras queda estimado en la Judería, a unos 150 m de los jardines: mejor que antes (calle Murillo, a 1 km), pero no por Menéndez Pelayo.
  - Todo esto lo confirmó la segunda revisión (`wf_1e073094-bd5`, juez: «APTO»): ningún dato falso y ningún plano peor que en lo publicado.

## 2026-11-26 · Sevilla: los demás nombres partidos y la fuente de cada tramo (Pablo: «a) Sí, en otra subida, con su revisión»; rama `arreglo-huelva-sevilla-25nov`)
Son los pendientes que dejó la entrada siguiente.
- **Cotejo** (`wf_ecffa853-ba0`): se miró en la página renderizada y en la capa de texto cada uno de los 33 pares de puntos seguidos de la misma franja de Sevilla.
  - 32 son un solo nombre en dos renglones de una celda: Canal Sur, pp. 23, 31, 32, 49, 50, 51 y 81; Consejo, p. 2.
  - El otro, «J. M. S. Román» + «Entrada» (Torreblanca, palio, 1:30), son dos cosas: la calle y «- Entra 2:15». Se queda como está.
- **`UNIR` en `unir.mjs`**: con los dos renglones en mayúscula, el texto solo no distingue un nombre partido de dos calles seguidas. Por eso hay una lista de pares mirados en el PDF, que solo se unen si van seguidos y en la misma franja:
  - «Jesús del Gran Poder», 8 veces;
  - «Doña María Coronel», «Cardenal Carlos Amigo», «Cardenal Ilundain», «Avda. Manuel Siurot» y «Glorieta Covadonga»;
  - «Avda. Isabel la Católica», «Santa María la Blanca», «Paseo Cristóbal Colón», «Fray Ceferino González», «Adolfo Rodríguez Jurado», «Francisco Carrión Mejías», «Cristo de las Cinco Llagas» y «Almirante Argandoña»;
  - «Pl. España (Torre Norte)» y «(Torre Sur)», con el paréntesis impreso, que el lector perdía.
- **`CORREGIR`**: renglones que el lector perdía, mirados en la página:
  - «Avda. / Constitución» en La Paz (Canal Sur, p. 23), en la cruz a las 15:00 y en el palio a las 16:00;
  - «Jesús de la Vera / Cruz» en Siete Palabras (p. 51, palio, 22:00);
  - la hora «1:45» de la «Entrada» de Bellavista (Consejo, p. 2, en la misma celda);
  - «Santa / Margarita» en la cruz de Bellavista (Consejo, p. 2, franja 20:30). Ahí `SUELTAS` tiraba el «Santa» como rótulo; lo vio la revisión de 38bfaf38.
- **Pino Montano, a mano (`A_MANO`, Consejo, p. 2).** Lo que hacía mal el lector:
  - la rotulaba Sábado de Pasión y le daba como «paso» la columna de Bendición y Esperanza;
  - pegaba el texto espaciado («Caminodelos Toros», «Corraldel Agua»);
  - partía «Travesía Ntra. Sra. / Consolación»;
  - perdía la «Entrada 1:20» de la cruz.
  - Dos copias independientes, celda a celda, coinciden.
- **Fuente de cada tramo**: `unir.mjs` guarda de qué lectura sale cada columna (`ORIGEN`).
  - La hermandad lleva la fuente y el PDF de su tramo principal: el paso o, si no hay, el palio. Es el tramo que usa erCuñao, y su fuente es la que cita. En `fuentes` va la de cada tramo que salga de otra lectura.
  - El plano dibuja la cruz de guía y el último paso del cortejo (`site/build.mjs`, 2283-2286).
  - Pino Montano y La Misión citan ya la rejilla del Consejo.
  - Redención y La Quinta Angustia también, con la cruz de Canal Sur en `fuentes`.
  - Los Gitanos siguen con Canal Sur, con la cruz del Consejo en `fuentes`.
  - `build-data.js` toma para la hora de salida la fuente de su propio tramo. Hoy no cambia ninguna ficha, porque las cinco tienen la hora de la Nómina del Consejo.
- **Alias** (`alias-calles-sevilla.json`):
  - «Avda. Constitución» → «Avenida de la Constitución». Sin él casaba con una «Avenida Constitución» a 5 km, en el Aljarafe, y se quedaba estimada. Arregla también El Cerro, que ya estaba así.
  - «Travesía Ntra. Sra. Consolación» → «Travesía de Nuestra Señora de la Consolación».
- **Regeneración, sin pisar los empalmes a mano:**
  - `itinerarios-2026.json`: `unir.mjs` cambia 23 hermandades, estas 19 y las 4 de siempre. Se toman solo las 19.
  - `recorridos/sevilla.json`: con `geocodificar.mjs` y `enrutar.mjs` cambian 18 de estas 19 y El Cerro, por el alias. Los Gitanos no cambia, porque `fuentes` no pasa al plano. Las extraordinarias quedan como estaban.
  - Unos 30 puntos pasan de «estimado» a su calle.
  - **Dos hermandades se empalman a mano.** Al volver a ejecutar `geocodificar.mjs` reaparece el problema en las dos.
    - El problema es el mismo: el palio no tiene sede, y con el nombre unido el primer nombre reconocido es una calle larga. El ancla de `situar()` toma su primer tramo de OSM.
    - **Los Panaderos:** «Jesús del Gran» y «Poder» ya caían en el mismo punto de la calle. Al regenerar, el palio tomaba el tramo más lejano de la calle, a 953 m de la Campana, salía «dudoso» y se quedaba estimado a 107 m.
    - **Cristo de Burgos:** «Doña María» y «Coronel» caían en el cruce con Dueñas. Al regenerar pasaban dos cosas. Lo vio la revisión de 38bfaf38.
      - El punto se iba unos 90 m más allá del giro, hacia Bustos Tavera, y el cortejo daba un rodeo.
      - Feria subía 57 m, y el trazado iba y volvía.
      - El empalme deja los dos como en 9f1d563c.
    - En las dos se unen las dos mitades en su punto, con el trazado de la segunda. El arreglo de fondo es darles sede con fuente en `site/data/sedes/sevilla.json`: Capilla de San Andrés para Los Panaderos y Parroquia de San Pedro para Cristo de Burgos.
- Sigue igual: lo que ya estaba pendiente del plano (franjas que empujan horas oficiales) y de erCuñao (solo mira un tramo: el paso o, si no hay, el palio).
- **Pendiente, visto en la revisión de 38bfaf38 (`wf_d19d4d22-fe0`) y en la de 15af05de.** Todo ya estaba en 9f1d563c, salvo el rodeo de El Cerro, que trae el alias (ver abajo).
  - **Columnas del Consejo mal leídas.** Ya citan al Consejo, que es de donde salen, pero su contenido no casa con la página:
    - **Redención, palio (p. 6)**, el tramo que usa erCuñao:
      - lee «17:05 Lasso Vega» donde la página pone «17:00 J. Lasso Vega»;
      - lee «17:31 Campana»;
      - falta «Plaza 18:26»;
      - lleva pegados «Argote de MolinaPl.» y «Álvarez QuinteroSan».
    - **Los Gitanos, cruz (p. 14):**
      - siete nombres llevan trozos del palio pegados;
      - las franjas 2:25 y 5:25 no existen;
      - tiene «12:00 Juan» y «13:00 Valle» después de la Entrada.
      - La columna de Canal Sur, p. 67, está limpia.
    - Arreglo: copiarlas a mano o elegir la de Canal Sur.
  - **«Plaza» con hora en el Consejo.** `limpiarLugar` solo salva «PLAZA» en mayúsculas, así que en el Consejo se pierde la carrera oficial («Plaza 21:34»). Afecta a:
    - La Quinta Angustia, paso;
    - Los Javieres y Dulce Nombre, cruz y palio.
  - **Texto pegado de la celda vecina:**
    - Dulce Nombre: «Argote de MolinaP.» y «Argote de MolinaMig.»;
    - El Cerro: «CajalAvda. Ramón y Cajal»;
    - La Resurrección, cruz (Consejo), mucho más rota que eso:
      - horas de 9:00 a 15:00 en franjas de 13:00 a 21:30;
      - nombres como «Palos S.», «Campana J. del», «S. Miguel Plaza», «Francos Palos» o «Entrada Pl.».
  - **Otros:**
    - La Misión: «Páez de Ribera» casa con una calle «Ribera» a unos 5-6 km. Se descarta y el punto queda estimado, pero arrastra hacia el norte el punto de Manuel Siurot. Falta el alias «Calle Páez de Rivera», que existe en OSM.
    - La Paz: las dos torres de la Plaza de España caen en el mismo punto, porque `norm()` quita el paréntesis.
    - El Cerro: hasta la avenida de la Constitución, `enrutar.mjs` dibuja un rodeo de 1.730 m por la Glorieta de San Diego.
      - Lo trae el alias de esta tanda. Antes el punto era estimado y ese tramo medía 1.187 m.
      - En conjunto, de Carlos V a Arfe, pasa de 2.348 a 2.080 m.
      - Falta ver por qué el grafo no pasa por la calle San Fernando.
    - `auditar.mjs` cuenta las rectas con el `via` del punto de llegada. Debería usar el del de salida, y por eso da avisos falsos.
    - En `A_MANO`, una entrada sin `fuente` hereda la de `ORIGEN` aunque su `pdf` sea otro. Hoy solo le afecta a El Santo Entierro, y cuadra.

## 2026-11-25 · Huelva (Oración en el Huerto y Los Judíos), nombres partidos de Sevilla y foto de las Angustias de la Alhambra (Pablo: «Ya» y «La 1»; rama `arreglo-huelva-sevilla-25nov`)
Son los tres pendientes que dejó la entrada «Recorridos rotos, 2.ª tanda».
- **Huelva, «El Llamador» (`HUELVA 26.pdf`), p. 26, mirada a 500 ppp y con la capa de texto del PDF.** Las dos columnas de cada hermandad se copian celda a celda en `A_MANO` (`unir.mjs`):
  - **Vera Cruz y Oración** (cabecera «ORACIÓN EN EL HUERTO», Parroquia de la Concepción): antes salía en una sola columna, con la cruz y el palio mezclados («Mora Claros Salida», «Méndez Hernán Cortés Núñez»). Su hora era la del palio. La cruz de guía sale a las **19.10** y entra a las 23.15; el palio sale a las 19.55, pasa por la carrera oficial a las 20.45 y entra a las 00.10.
  - **Los Judíos** (Parroquia de la Merced): no tenían itinerario ni hora. La cruz de guía sale a las **20.30**, pasa por la carrera oficial a las 21.40 y entra a la 01.30; el palio sale a las 21.20, pasa por la carrera a las 22.35 y entra a las 02.30.
    - La «Salida (20.30)» de la cruz está en la fila de las 19:30 y las dos celdas siguientes van una franja por delante.
    - La hora es la buena porque cuadra con el palio: sale 50 min después, pasa por la carrera 55 min después y entra 60 min después.
    - Se copia tal cual; `build.mjs` no deja que el tiempo retroceda. Efecto en el plano: Paseo Independencia (fila 20:00) sube a las 20:30, la misma hora que San José, y la cruz salta unos 400 m de la Merced a San José al salir.
  - Con fuente de la ciudad cuando la hermandad no tenía entrada: `A_MANO` toma la de `FUENTES`.
  - En `portal.json` cambian solo esas dos horas: Vera Cruz y Oración pasa de 19:55 a 19:10; Los Judíos, de «por confirmar» a 20:30.
- **Nombres en dos renglones con el segundo en minúscula (Sevilla; Canal Sur y, en Pino Montano, la rejilla del Consejo, p. 2)**: `limpiar()` une también, en la misma fila:
  - «… de» + «la/el/los/las Mayúscula». Son 8 puntos en 7 tramos de 5 hermandades:
    - «Javier Lasso de la Vega»: Vera Cruz, San Bernardo y Soledad de San Lorenzo;
    - «Santa Ángela de la Cruz»: Carmen Doloroso, dos en el palio;
    - «Camino de los Toros»: Pino Montano.
    - Cada punto queda en la calle donde ya caía la segunda mitad, a 0 m de su calle en OSM. Desaparece el punto «estimado» de la primera mitad, que estaba a entre 31 y 185 m.
  - «…» + «de/del Mayúscula», con el corte antes del «de». Lo encontró la revisión independiente:
    - «Parque Sierra de Aroche»: Pino Montano, palio, 21:00. Antes «Parque Sierra» era un punto estimado; ahora va a la calle Parque Sierra de Aroche.
    - «Hospital San Juan de Dios»: La Sed, en la cruz (12:30) y en el palio (13:30).
      - Antes, «Hospital San Juan» casaba con la calle San Juan del centro, a 872 m de Eduardo Dato. Su salida era dudosa y no se situaba (ver «La Sed queda pendiente» más abajo).
      - Ahora casa con la calle San Juan de Dios de Nervión, junto al hospital de la avenida Eduardo Dato. La salida, estimada, va ahí, y `auditar.mjs` deja de avisar de que «acaba a 1315 m de donde sale».
      - Queda un tramo rápido: las dos filas de Eduardo Dato (13:00 y 13:30) caen en su extremo este. Hasta Jiménez Aranda, a las 14:00, hay 1073 m, porque el geocodificador pone un solo punto por calle.
  - Medido con `unir.mjs` en las 8 capitales, comparando la regla nueva con la anterior: no cambia nada más.
- **Cómo se regenera sin pisar los empalmes a mano** (ver «Empalmes a mano…» en la entrada «Recorridos rotos, 2.ª tanda»):
  - `itinerarios-2026.json`: `unir.mjs` cambia 12 hermandades, estas 8 y las 4 de siempre. Esas 4 son El Resucitado de Jaén, El Perdón de Cádiz, La Lanzada de Huelva y Humillación y Piedad de Cádiz. Se toman solo las 8 y el resto queda como estaba, también el orden.
  - `recorridos/sevilla.json`: con `geocodificar.mjs` y `enrutar.mjs`, en Sevilla cambian solo las 6 hermandades. Las extraordinarias se quedan como estaban.
  - `portal.json` no cambia por Sevilla: los nombres de calle no entran en la ficha.
  - `recorridos/huelva.json`: al regenerar cambian 12. Se toman solo las 2 de esta tanda.
  - `informe-geocodificacion.json`: Jaén se conserva y Sevilla se pone al día.
- **Foto de N.ª S.ª de las Angustias de la Alhambra (Granada)**: es la de la portada de la web oficial de la hermandad (`_DSC3667`, 1707×2560 px).
  - Sin fotógrafo citado, crédito ni firma, ni en la página ni en los datos de la foto. Crédito a la hermandad, con la regla de Pablo del 5-nov.
  - Pablo la eligió el 25-nov («La 1») frente a la de Commons (Jl FilpoC).
  - Sustituye a la de 1489acci, que estaba tomada desde arriba.
- Siguen pendientes, vistos en la revisión y que ya pasaban antes:
  - **Plano, una franja empuja una hora oficial.** Para que el tiempo no retroceda, `build.mjs` (en `datosCalle`) sube la hora oficial hasta la franja anterior.
    - En Vera Cruz y Oración sale «00:30 Templo» en lugar de 00:10, y la cruz entra a las 23:30 en lugar de las 23:15.
    - Son 34 horas oficiales empujadas en total: 4 en Huelva (dos de Vera Cruz y Oración) y 30 en el resto (Jaén 25, Sevilla 4 y Córdoba 1).
    - Arreglo propuesto: que una franja que choca con la hora oficial de un punto vecino se anule y se reparta por distancia. Eso quitaría también el salto de Los Judíos.
  - **erCuñao mira solo el tramo del paso o del palio.** «¿Pasan los Judíos por Puerto?» dice que no, porque Puerto, Vázquez Limón y José Nogales solo están en la columna de la cruz.
  - **erCuñao llama «palio» al segundo paso de La Buena Muerte de Huelva**, que va sin palio (columna «PASO VIRGEN»).
  - *(Los tres puntos siguientes, resueltos el 26-nov: ver la entrada de arriba.)*
  - **Fuente mal atribuida en 7 tramos de 5 hermandades de Sevilla.** `unir.mjs` guarda la fuente de la primera columna que lee, no la de la que elige.
    - Afecta a Pino Montano (cruz y palio), La Misión (2), Redención (palio), La Quinta Angustia (paso) y Los Gitanos (cruz).
    - Esas columnas salen de la rejilla del Consejo, pero la ficha y erCuñao citan Canal Sur.
    - Arreglo: guardar la fuente y el PDF de la columna elegida (`FUENTE_A_MANO.cgh` cuando viene de `sevilla-cgh-2026.json`).
  - **Quedan unos 30 puntos partidos en dos renglones en 15 hermandades de Sevilla.** La regla no los une porque:
    - el primer renglón acaba en «la»: «Avda. Isabel la / Católica» (Santa Genoveva) y «Santa María la / Blanca» (San Bernardo);
    - o los dos renglones van en mayúscula:
      - «Jesús del Gran / Poder», 8 veces;
      - «Travesía Ntra. Sra. / Consolación» (Pino Montano), que erCuñao enseña como dos sitios;
      - «Avda. Manuel / Siurot», «Cardenal / Ilundain» y «Adolfo Rodríguez / Jurado», entre otros.
    - Con los dos en mayúscula, el texto no basta, porque una fila puede traer dos calles. Hay que decidirlo con la geometría del PDF en el lector (renglones seguidos de la misma celda) o con alias.
    - La rama «cola» debería exigir que el renglón anterior no sea un rótulo (Salida, Entrada, C. OFICIAL) y que la columna no esté mezclada. Hoy solo une los 3 puntos buenos, comprobado en las 527 columnas leídas.
  - **Pino Montano, cruz de guía:**
    - «Caminodelos Toros» y «Corraldel Agua» salen pegados, porque el texto del Consejo viene espaciado letra a letra.
    - La entrada pierde su hora oficial, la 1:20.
  - **La Sed:** su templo está en OSM (Parroquia de la Inmaculada Concepción, vía 72800137), aunque `sedes/sevilla.json` dice que no. Falta añadirlo con su fuente, para que la salida y la entrada dejen de ser estimadas (ahora están a unos 340-357 m).

## 2026-11-25 · Agenda sin titulares de prensa también al compilar en un push (rama `arreglo-agenda-25nov`)
- Lo que el bot guardó en `agenda-externa.json` sacado de una noticia (origen «noticia») se vuelve a titular con las reglas de hoy en `site/build.mjs` (`eventosExternos`) y en lo que arrastra `tools/agenda-externa.mjs`, con `tituloGuardado` (`site/eventos.mjs`): desde la frase y el titular de `agenda-cuerpos.json` como en `eventosNoticias()`, o, si ya no están, el título guardado solo si nombra el acto y no es una oración; sin nombre limpio del acto, fuera (antes solo pasaba al correr el bot: con los datos del 25-nov salían 16 titulares, 13 frases y 3 sin verbo, como «José Manuel Carmona Meléndez, pregonero…» de vía crucis). Además, un cabildo es «Acto», no «Cultos», y la capital de InfoCofrade la dice la sede del título, no la banda que acompaña («(Sevilla-Este)» salía en Cádiz por una agrupación de Jerez; en `agenda-externa.mjs` gana también el pueblo más largo: «Sanlúcar la Mayor» es Sevilla, no Cádiz). Actos futuros: 253 → 237; sacados de noticias, 16 → 0; ninguno de agenda cofrade ni verificado se pierde.

## 2026-11-25 · «Enciende la vela» y el nazareno camino de 2027 (diseño de Pablo del 13-nov: «eso es perfecto»; rama `vela-camino-2027`)
- **Qué:** en la portada, fuera de temporada, la sección del nazareno que se dibujaba al bajar pasa a ser el prototipo aprobado (`EQUIPO/prototipos/vela-camino-2027.html`): vela apagada → «Enciende la vela» → llama → zoom a la llama → destello y paso a la llama del cirio → la cámara se aleja y el nazareno anda sin fin por una calle encalada con las colgaduras de las ocho capitales, hacia la estrella de 2027. Al echar a andar entran los textos de siempre. «Próxima Semana Santa» abre ya en la calle, sin la vela.
- **Cómo se pinta (elegido):** `site/vela.mjs` escribe la escena en capas SVG (calle, estrella, nazareno y vela) y `assets/vela.js` las lee y las pinta en un `<canvas>`. Las capas SVG son, a la vez, la escena final sin JS o con «reducir movimiento» y los datos del lienzo (un solo dibujo). Al echar a andar, cada pieza que se mueve (calle, suelo, cuerpo, zapatos, llama y estrella) pasa a su propio lienzo pintado una vez y la mueve el navegador con Web Animations (solo transform y opacidad, con los fotogramas clave del prototipo): ningún JavaScript por fotograma en el bucle sin fin.
- **Descartado:**
  - el SVG del prototipo tal cual (zoom por `viewBox` y la calle con animaciones CSS dentro del SVG): Safari repinta un SVG entero cada vez que cambia su escala (memoria «probar en Safari del iPhone»), y con la calle sin fin lo repintaría siempre;
  - andar con el lienzo grande repintado en cada fotograma: en Chromium obligaba a recolocar las capas de toda la portada en cada fotograma («Layerize» ~600 ms cada 3 s con la CPU frenada ×6);
  - mover las piezas escribiendo su `transform` desde JavaScript en cada fotograma: mismo problema en Chromium;
  - el zoom con `transform: scale` de CSS sobre capas: el encargo ya lo descartó (a 24× se quedaba pequeño en una esquina) y escalado se ve borroso.
- **Tiempos:** los del prototipo, con dos cambios para que no se note el paso de la vela al nazareno: las dos llamas se funden quietas, a la vez y del mismo tamaño, bajo el destello (0,3 s) antes de que la cámara se aleje; y el nazareno arranca poco a poco (0,9 s) en lugar de echar a andar de golpe, con la llama ya inclinada.
- **Composición:** la calle ocupa media escena (algo menos en el móvil); el nazareno, a un quinto, como pidió Pablo; los textos arriba a la izquierda, sin fondo (solo sombra del color del cielo); la estrella a la derecha (en el móvil, junto al título). La escena mide la pantalla (entre 560 y 920 px) y tiene ese alto desde el principio: CLS 0.
- **Sin la línea de fechas** («Del Viernes de Dolores… al Domingo de Resurrección…»): el encargo la cita, pero Pablo la quitó el mismo 13-nov, media hora después de escribirlo (bb260708: «Fuera las fechas junto al nazareno, están en Las jornadas»). Se queda lo que había: «Próxima Semana Santa», «Semana Santa 2027», la cuenta atrás y el botón. Si la quiere, es una línea en `escenaVela`.
- **Arreglos de la revisión (25-nov):**
  - *En el móvil la escena cabe entre la cabecera y la barra de pestañas* (antes medía la pantalla entera y, a 360×740, el suelo y los pies del nazareno quedaban detrás de la barra). En pantallas bajas (375×667) la calle mengua en lugar de subir detrás de los textos: lo más alto de su dibujo, la cruz de la espadaña, queda bajo el botón. Descartado subir el suelo con la escena del mismo alto: la calle se metía detrás del botón igual. En el ordenador no cambia nada.
  - *Por debajo de unos 400 px la estrella sube* a la altura de la frase, en el cielo de la derecha, y la frase se estrecha para dejarle hueco: a la derecha del título no cabía (a 360×740 lo pisaba 31 px). Descartado achicarla para que cupiera: a 360 px quedaba en unos 70 px y el «2027» casi no se leía.
  - *«volver arriba» no sale encima de la escena*, como ya no sale encima de un plano: en el móvil la calle llena la pantalla y lo tapaba.
  - *En «Próxima Semana Santa», `blocking="render"` solo si la escena se va a mover.* Con «reducir movimiento» ya no se pide `vela.js` ni se espera a nada. La etiqueta la escribe el script del `<head>` con `document.write`, que es lo único que la deja igual que antes (del analizador, con `defer` y `blocking`). Descartado crearla con `createElement`: no puede ser `defer`, correría antes de que exista la escena y dejaría pintar sin ella. También descartado quitar `blocking`: un fotograma de la calle quieta en su sitio de partida antes de la que llega de la portada. Medido en Chromium con red lenta simulada (150 ms, 1,6 Mb/s): primer pintado 2,43 s frente a 2,57 s antes; con «reducir movimiento», 2,25 s frente a 2,58 s. `document.write` sale en los diagnósticos de Lighthouse (peso 0, no cuenta en la nota).
  - *VoiceOver:* si el botón de la vela tenía el foco al tocarlo, el foco pasa al título (con VoiceOver el toque puede llegar como un clic de ratón y el botón, al esconderse, dejaba al lector sin sitio).
- **Arreglos de la comprobación antes de publicar (25-nov, con agenda y recorridos ya unidos):**
  - *«Próxima Semana Santa» se ve entera al llegar.* Allí la escena va debajo de la cabecera y de las migas (empieza a 85 px en el móvil y a 91 en el ordenador, lo que medía el antiguo `--naz-t`) y no las descontaba: a 390×844, 39 px del suelo quedaban detrás de la barra de pestañas, y a 1440×900 los zapatos del nazareno a 19 px del borde de la ventana, con el suelo fuera. Ahora descuenta las migas (40 px en el móvil, 46 desde 760 px) y, en el ordenador, también la cabecera; el mínimo baja lo mismo (a 375×667 la escena mide 521 px y cabe). Desde 701 px de ancho (ordenador y tableta), con la escena más baja y los textos igual de grandes (van con el alto de la ventana), la calle subía detrás del botón (a 1440×900, lo alto de la espadaña 28 px por encima de su borde de abajo): allí lo alto de la calle se queda donde en la portada con esa ventana y la calle mengua lo que haga falta. En el móvil ya lo hacía su regla (la calle no pasa de 388 px de lo alto de la escena). Por eso la calle y el nazareno de «Próxima» son más pequeños que en la portada. Cuánto, medido: un 5 % a 390×844 y 393×852, un 16 % a 360×740 y un 23 % a 375×667 y 320×568; en la tableta, un 10 % a 768×1024 y 959×1000, un 12 % a 701×800, un 14 % a 959×800 y un 16-17 % a 800×700, 900×700 y 800×600; en el ordenador, un 21 % a 1440×900, un 22 % a 1536×864, un 24,5 % a 1366×768 y, en ventanas bajas, un 29 % a 1366×657 y un 31 % a 1280×600. Mide lo mismo con la escena a su máximo (920 px): 820×1180, 1920×1080 y ventanas de más de 1011 px de alto. Descartado dejar la calle del tamaño de la portada: no cabe entre el botón y el borde (subiría detrás del botón 60 px a 1440×900 y 90 a 1366×768). Con esto, desde 701 px la holgura entre el botón y lo alto de la calle es la de la portada con la misma ventana, de 2,5 px menos a 6 más (a 1366×657 y 1280×600 la calle sube 35 y 50 px detrás del botón, y en la portada 33 y 47). En el móvil queda algo menos que en la portada (17 px frente a 37 a 390×844), nunca menos de 16.
    La primera versión de este arreglo solo corregía la calle desde 960 px: entre 701 y 959 px subía unos 24 px más detrás del botón que en la portada (959×800: 34 px, frente a 10 en la portada, tapando la cruz y lo alto de la espadaña; 701×800: 3 px, frente a 18 de holgura). Corregido con el `--vh` que tiene la portada en esa franja (sin cabecera ni barra).
    Medido en Chromium y WebKit, con las mismas cifras en los dos, a 390×844, 393×852, 375×667, 360×740, 768×1024, 820×1180, 701×800, 800×700, 900×700, 959×800, 959×1000, 1280×600, 1366×657, 1366×768, 1536×864, 1440×900 y 1920×1080: suelo entero y pies por encima de la barra o del borde (0-1 px de holgura en el suelo), también con «reducir movimiento» en los cuatro tamaños del encargo. No cabe con el mínimo de la escena (560 px menos las migas), y ya no cabía antes: a 320×568 quedan 97 px del suelo y 62 de los pies detrás de la barra (antes, 137 y 92), y a 800×600 faltan 65 px de suelo y 8 de los pies (antes, 111 y 42; con la primera versión, 1 px de los pies). La portada no cambia: las reglas solo tocan `[data-vela="proxima"]`; mismas medidas con la vela encendida y con «reducir movimiento», a 360×740, 375×667, 393×852 y 1440×900, y la escena idéntica píxel a píxel con «reducir movimiento», en los dos navegadores.
  - *La transición desde la portada lleva la calle de un tamaño al otro.* Como en «Próxima» la calle es más pequeña, la View Transition de la escena (que solo fundía la foto de la portada con la de «Próxima») enseñaba durante 0,3-0,4 s dos calles de distinto tamaño, dos nazarenos y dos estrellas con su «2027»; antes de este arreglo las dos medían igual y la calle solo se deslizaba. Ahora: el nazareno (cuerpo, zapatos y llama) y la estrella van aparte, cada pieza con su nombre, y pasan de su sitio y tamaño en la portada a los de «Próxima»; las dos fotos de la escena (cielo, calle y suelo) se encajan por abajo a la izquierda, donde empieza la calle, y la cámara se aleja: la de la portada encoge hasta el tamaño de la otra mientras se va, y la de «Próxima», debajo y entera, llega desde el tamaño de la portada. Calle, suelo y nazareno coinciden en cada fotograma; el primero es la portada tal cual y el último, «Próxima». `vela.js` guarda al salir de la portada lo que mide allí una unidad de la calle, y en «Próxima» pone las escalas y la clase `oc-vela-vt` solo durante esa transición (en `pagereveal`, que llega después de `vela.js` en Chromium y en WebKit), si viene de la portada andando y las calles no miden lo mismo; si no, la transición es la de siempre. Queda una estela de unos 13 px a los 0,2 s porque la foto de la portada está quieta y la calle nueva ya anda: también pasaba en la versión aprobada, por lo mismo. Volver atrás no cambia: la portada se carga de nuevo con la vela apagada y la calle se funde con la vela, como antes. Descartados: la calle del tamaño de la portada en «Próxima» (ver arriba) y esconder la foto de la portada (la calle saltaría de tamaño en el primer fotograma). Grabado a cámara lenta en Chromium a 1440×900, 1366×768, 959×800, 390×844 (claro y oscuro) y 375×667, y montado también a velocidad real. En el WebKit de Playwright para Windows las capturas no enseñan la página nueva mientras dura la transición, tampoco con la versión de antes: allí solo se comprobó que la transición empieza con la clase y las escalas puestas. Falta verla en un iPhone de verdad.
  - *El foco pasa al título también en Safari.* Al tocar la vela, WebKit no da el foco al botón y lo deja en `main#contenido` (`tabindex="-1"`), y la salvaguarda solo miraba `<body>`: el foco se quedaba en `main`. Ahora vale también cualquier antecesor de la sección; lo que se haya enfocado a propósito fuera de ella (probado con el logo de la cabecera) no se toca. Probado en Chromium y WebKit: toque a 390×844 y clic a 1440×900, al título; con el teclado (Intro) el foco espera en el botón y pasa al título cuando salen los textos, como antes.
- **Pendiente de Pablo:** la segunda visita (recordar en el navegador que ya encendió la vela y empezar andando). El encargo pide proponérsela antes de hacerla. Y si cubrir el iPhone SE de primera generación (320×568), donde ni la portada ni «Próxima» caben con el mínimo de la escena: habría que bajar ese mínimo o encoger más la calle.
- **Medido** (banco de pruebas con la portada y «Próxima Semana Santa» de una compilación previa, porque aquí no se pudo ejecutar `build.mjs`): Chromium sin errores, CLS 0 y a la cadencia máxima en todas las fases; con la CPU ×6, la escena sola hace el zoom a 44 fps y anda a 51 (prototipo: 22 y 32). En el WebKit de Playwright para Windows, que compone por software, la portada quieta ya va a 15-22 fps: a 390 px, andando, va igual (18-21 fps); a 1440 px baja a unos 8. Por píxel rinde 1,2 (390 px) y 2,5 veces (1440 px) lo que el prototipo, que es una caja de 560 px. Falta verla en un iPhone de verdad.

## 2026-11-25 · Recorridos rotos, 2.ª tanda: arreglos de la revisión (rama `recorridos-rotos`)
Cinco avisos de la revisión de la tanda anterior (entrada siguiente). Cada hora y cada calle sale del PDF, mirado a página renderizada.
- **Antes de publicar (25-nov, rama `arreglo-recorridos-25nov`)**: con la agenda y la vela encima, la red de seguridad paraba en dos pasos que en `origin/main` daban 0.
  - *`comprobar-origen`: `portal.json` no se había regenerado* tras cambiar `itinerarios-2026.json` (2 diferencias, las dos de Huelva). Mirado en «El Llamador» (`HUELVA 26.pdf`), p. 26: La Misericordia, cruz de guía «Salida (19.40)» y paso de Cristo «Salida» sin hora; La Buena Muerte, cruz de guía «Salida (19.20)» y paso de Virgen «Salida (19.50)». El campo `hora` es la salida oficial, la de la cruz de guía, así que 19:40 y 19:20 son las buenas: el 19:50 que había era la del paso de Virgen, y La Misericordia no tenía hora. La fuente (`A_MANO` en `unir.mjs`) ya estaba bien; solo se ejecuta `build-data.js` y cambian esas dos y nada más.
  - *erCuñao (`probar-cunao.mjs`)*: seis casos daban por buenos los datos rotos que arregló la tanda 1. Cada respuesta nueva, mirada en Canal Sur (`SEVILLA 26.pdf`): **el Cachorro**, p. 75, palio «Salida» en la franja de las 17:00 (sin hora exacta) y «Entrada (2:35)»: «El palio sale hacia las 17:00» y «unas 11 h» desde la cruz de las 15:35 (el «paso» de las 18:10 era el de otra cofradía); **la Vera Cruz**, p. 32, palio «Salida (20:25)», Campana 21:06, Plaza 21:46 (antes llevaba el palio de San Gonzalo, que sale en la franja de las 16:30); **Santa Marta**, p. 32, un solo paso, «Salida (18:42)» y entrada 22:20 (antes, la cruz y el palio de Santa Genoveva). Las tres segundas salidas cuadran con la regla del bloque 7 (después de la cruz, antes de que la cruz llegue a la Campana y al menos 10 min detrás de ella en la carrera). Se actualizan B7-7, B7-9, B7-13, B7-18 y B8-6.
  - *«Avión Cuatro Vientos» no es de los Servitas*: p. 80, es de El Sol (cruz 21:00, palio 21:30). Los Servitas la tenían porque se les había leído el palio de El Sol (de ahí los 198 caracteres menos en `itinerarios-2026.json`). Su palio de la p. 80 («Salida (16:05)», Dueñas, Santa Ángela de la Cruz… «Entrada (22:40)») coincide celda a celda con el que hay: no se perdió nada. B6-27 pregunta ahora por El Sol (sigue probando que «avión» no es fuera de tema) y B6-27b, que los Servitas no pasan por ahí. Batería: 304 de 304.
  - `comprobar-marchas` pasa de 114 a 115 avisos (no errores): en Huelva, el Jueves Santo va en el orden de la carrera oficial, y con sus horas de salida La Misericordia (19:40) y La Buena Muerte (19:20) quedan «desordenadas» tras Vera Cruz y Oración (19:55). Es esperable.
  - Vistos y sin tocar: (1) el lector parte en dos un nombre de dos renglones si el segundo empieza en minúscula («Javier Lasso de» + «la Vega»): 8 tramos de 5 hermandades de Sevilla (Vera Cruz, San Bernardo, Soledad de San Lorenzo, Carmen Doloroso con «Santa Ángela de / la Cruz» y Pino Montano con «Camino de / los Toros»); `limpiar()` de `unir.mjs` exige mayúscula para unirlos, y erCuñao ya lo enseña en el recorrido de la Vera Cruz. Arreglarlo pide volver a pasar `unir.mjs` y geocodificar Sevilla. (2) Vera Cruz y Oración de Huelva tiene la hora 19:55, que es la del paso de palio: en la p. 26 su cruz de guía sale a las 19.10, y su columna está mezclada como lo estaban La Misericordia y La Buena Muerte. (3) Los Judíos de Huelva no tienen itinerario ni hora; la p. 26 trae su cruz (20.30) y su palio (21.20).
- **Salida y entrada sin sede (`geocodificar.mjs`, `sedeEstimada`)**: sustituye a la regla de la tanda anterior («en la primera y en la última calle»). Esa regla se aplicaba tramo a tramo, y la cruz y el paso de una misma hermandad salían de sitios distintos: Santa Genoveva a 353 m, El Museo a 301 m, El Cerro recogía a 402 m, Pasión y Muerte y La Misericordia de Huelva a unos 230 m. Ahora todos los tramos de una hermandad sin sede usan un mismo punto estimado.
  - La salida va en la primera calle del tramo que sale antes (la cruz de guía) y la entrada, en la última del que entra después (el paso o el palio). Se eligió así midiendo las 51 hermandades con sede y dos tramos de Sevilla, Huelva y Almería. Para la salida, la primera calle de la cruz queda igual o más cerca del templo que la del paso en 40 de 51 (media de 174 m frente a 198 m). Para la entrada, la última calle del paso queda a 166 m de mediana y la de la cruz, a 241 m. Se descartó usar el mismo punto para salida y entrada: sería suponer que salen y entran por el mismo sitio.
  - Si esa calle cae lejos de la siguiente, es dudosa y no se sitúa ni ella ni la salida (o la entrada). «Lejos» es más de 600 m a más de 20 m/min. Ese ritmo solo lo supera el 5 % de los pasos entre dos calles seguidas de esas tres capitales; la mediana es 6,6 m/min. Solo salta en **La Sed**: «Hospital San Juan / de Dios» casaba con una calle de San Juan del centro, a 872 m de Eduardo Dato en media hora, y su salida quedaba a 2 km de su entrada. **La Sed queda pendiente**: sale sin situar hasta tener un alias para esa calle en `alias-calles-sevilla.json` o su sede («Parroquia de la Concepción») con fuente en `site/data/sedes/sevilla.json`. *(Resuelto el 25-nov, entrada de arriba: con «Hospital San Juan de Dios» unido, casa con la calle San Juan de Dios de Nervión y la salida se sitúa como estimada. Sigue faltando su templo con fuente.)*
  - Cambian 11 hermandades de Sevilla (Santa Genoveva, El Museo, El Cerro, Los Estudiantes, El Carmen Doloroso, La Sed, Los Panaderos, Cristo de Burgos, Los Negritos, La Carretería y Pasión y Muerte) y La Misericordia de Huelva. En Almería no cambia ninguna. Ya no hay ninguna hermandad de las tres capitales con la salida o la entrada de sus tramos a más de 120 m entre sí.
  - Huelva: Las Tres Caídas y Los Estudiantes tampoco tienen sede en `site/data/sedes/huelva.json`. Se dejan como estaban: en el archivo publicado vienen de una geocodificación anterior a la tanda pasada, con una sede adivinada (común a sus tramos) y columnas mal leídas. Al regenerarlas cambian más cosas que la salida, y eso hay que revisarlo aparte.
- **Sábado de Pasión de Sevilla, rejilla del Consejo, p. 2 (`A_MANO` en `unir.mjs`)**: la página tiene dos escalas de horas. La del Viernes de Dolores va a la izquierda, de 17:30 a 2:00, en 18 filas. La del Sábado de Pasión va a la derecha, de 15:00 a 1:30, en 22 filas más estrechas. El lector usó la de la izquierda para las dos jornadas: las franjas del Sábado de Pasión iban de 2 h 30 min a 30 min tarde, y había nombres partidos entre dos filas. Padre Pío, Torreblanca, Divino Perdón y San José Obrero se copian a mano, celda a celda, con la escala de la derecha. Las columnas de Canal Sur (p. 14) coinciden calle a calle con las cruces de guía del Consejo.
  - **Divino Perdón** (Alcosa en el Consejo): el «paso» era la columna de Canal Sur, que es la de la cruz de guía (con la recogida del palio en rojo), mal leída. Se quita. La cruz sale en la franja de las 17:30 y el palio a las 18:15. **Pendiente**: la hora exacta de salida de la cruz. Ningún PDF la da y no se pone la de la franja (queda en `pendiente` de su entrada en `itinerarios-2026.json`).
  - **Dolores de Torreblanca**: la «Salida 16:45» que rescataba el lector es de su cruz de guía. Está en la columna «CRUZ DE GUÍA» de Torreblanca, fila de las 16:30, y en Canal Sur es «Salida (16:45)» en su columna. Se queda.
  - **Padre Pío**: la cruz de las 15:10 es suya (columna «CRUZ DE GUÍA» de Padre Pío, fila de las 15:00; en Canal Sur, «Salida (15:10)»). Se adelantaba más de tres horas al palio porque al palio se le había leído la franja de las 18:30, y es la de las 16:00. **Pendiente**: la hora exacta de salida del palio, que no la da ningún PDF.
  - **San José Obrero**: no estaba en la revisión, pero es la misma página y el mismo fallo. Su cruz iba dos horas tarde y su «paso» era la columna de Canal Sur mal leída. Se copia igual.
- **El Santo Entierro (Sevilla)**: el lector juntó la cruz de guía y el duelo en una columna: dos «Salida», horas que retrocedían, y el plano la usaba como paso. Se copia a mano de Canal Sur, p. 81 («CRUZ DE GUÍA» y «DUELO»; el duelo va como `paso`). La rejilla del Consejo, p. 18, da las mismas calles y horas.
- **`unir.mjs`**: `A_MANO` admite `fuente` (`cgh`: la rejilla del Consejo, cuando no es el PDF de la primera lectura) y `pendiente` (lo que la fuente no da), que pasan a la hermandad en `itinerarios-2026.json`.
- **Empalmes a mano que NO se reproducen al volver a ejecutar `unir.mjs` o `geocodificar.mjs`** (los hizo esta rama con scripts sueltos de `.claude/tmp` y del directorio temporal de la sesión, que no están en el repositorio):
  - `tools/sources/itinerarios-2026.json`: tras `unir.mjs`, El Perdón de Cádiz, La Lanzada de Huelva, Humillación y Piedad de Cádiz y El Resucitado de Jaén se devolvieron a como estaban, y las hermandades, a su orden anterior (`.claude/tmp/iti-fuera-de-alcance.mjs` en la tanda 1; la misma operación en la 2). Cambian solo porque `portal-cofrade/data/portal.json` ha cambiado desde la última unión y no están revisadas. Al volver a ejecutar `unir.mjs` reaparecen: El Resucitado de Jaén desaparece, La Lanzada de Huelva y Humillación y Piedad de Cádiz se añaden y El Perdón de Cádiz cambia.
  - `site/data/recorridos/huelva.json`: solo están regeneradas La Misericordia y La Buena Muerte (tanda 1) y La Misericordia otra vez (tanda 2); el resto viene de geocodificaciones anteriores (`.claude/tmp/empalmar-rec.mjs`). Regenerar Huelva entera cambia, además, La Sagrada Cena, La Redención, El Perdón, Las Tres Caídas, La Salud, Los Estudiantes, Pasión, La Victoria, La Esperanza, Vera Cruz y Oración y El Descendimiento.
  - `site/data/recorridos/almeria.json`: solo está regenerada la del Rosario del Mar (tanda 1, por «General Castaños»). Regenerar Almería entera cambia otras diez hermandades (La Estrella, La Santa Cena, Gran Poder, La Coronación, El Calvario, El Prendimiento, La Macarena, Los Estudiantes, Las Angustias y El Santo Sepulcro) y la extraordinaria del Rosario del Mar del 14-nov.
  - `site/data/recorridos/sevilla.json`: todas las hermandades están regeneradas con el código de esta rama (regenerada en HEAD sale idéntica). Las extraordinarias se quedan como estaban: `geocodificar.mjs` las retrazaría con el método viejo y añadiría la del Amparo del 8-nov, ya celebrada.
  - En las tres ciudades, las extraordinarias se quedan como estaban por la misma razón.
  - `tools/itinerarios/informe-geocodificacion.json`: `geocodificar.mjs <ciudad>` lo reescribe solo con esa ciudad. Se conserva Jaén y se pone al día Sevilla.
- Pendientes vistos en esta tanda, sin tocar:
  - En la carrera oficial de Sevilla, «SAN MIGUEL» y «S. Miguel» (sin «P.») casan con la calle San Miguel, a unos 600 m de la Puerta de San Miguel. Pasa en unos 28 tramos (La Sed, Las Cigarreras, El Buen Fin, Los Javieres…). Hace falta un punto fijo que distinga la puerta (entre «Plaza» y «Palos») de la calle (antes de «Campana»).
  - La Milagrosa (Sevilla, Sábado de Pasión) usa la columna única de Canal Sur, cruz de guía con la recogida del palio. El Consejo, p. 2, trae sus dos columnas.
  - El lector (`leer-rejillas.py`) sigue sin saber de páginas con dos escalas de horas: si se vuelve a leer el Consejo, las hermandades de arriba siguen bien por `A_MANO`, pero cualquier otra columna de la p. 2 saldría desplazada.

## 2026-11-25 · Recorridos de Semana Santa rotos en «En la calle» (rama `recorridos-rotos`)
Lista de la sobremesa (13-nov), pendiente «Recorridos de Semana Santa rotos en la web». Cada caso se miró en los datos y, si hacía falta, en el PDF.
- **Cortejo (`calle.js`)**: va del paso al punto por el que el paso pasará cuando lleve los minutos de ventaja de la cruz, **contados por hora**: la diferencia de horas en la salida, en la entrada y en cada sitio por el que pasan los dos con hora oficial (en Sevilla, Campana, Plaza, San Miguel y Palos), repartida entre ellos. Se descartó buscar el punto más cercano a la cruz (lo que había): en las idas y vueltas caía en la vuelta. Con los datos de antes, eso pasaba en 5106 de 33 540 minutos con cortejo en Sevilla; ahora, en ninguno. Se descartó también calcular la ventaja solo con las salidas y las recogidas: en La Hiniesta daba 90 minutos y en la Campana son 46, y el cortejo pasaba por delante de la cruz.
- **Paso de otra cofradía (Sevilla)**: era la lectura de la rejilla del Consejo. El nombre va alineado a la izquierda de cada bloque y el palio salía con el nombre de la hermandad siguiente o con los dos (`unir.mjs`, `bloquesConsejo`). Ahora cada paso o palio es de la cruz de guía que tiene delante en la página. Una cruz con dos nombres es la del que no es la hermandad anterior. Dos bloques con el mismo rótulo pegado se reparten por el orden de los nombres. La primera columna de la página, si no tiene cruz delante, se descarta. Además: una columna mezclada con la vecina (segunda salida, dos entradas) pierde ante una limpia, y un paso que sale antes que su cruz de guía pierde ante otro que no. Una columna ya no salta más de una jornada ni con el nombre completo («Paz y Misericordia», del Viernes de Dolores, era el «paso» de La Paz).
- **Huelva, p. 26 del PDF de «El Llamador»**: la cabecera «CRUZ DE / GUÍA» va en dos renglones y el lector pega columnas. La Misericordia y La Buena Muerte se copian a mano, celda a celda (`A_MANO` en `unir.mjs`). Arreglar el lector y volver a leer Huelva queda pendiente. Faltaba regenerar `portal.json`: lo arregla la entrada anterior («Antes de publicar»), con sus horas de salida miradas en esta misma p. 26 (La Misericordia 19:40, La Buena Muerte 19:20).
- Con los pasos de cada cofradía en su sitio, erCuñao da ya segunda salida al Cachorro (Canal Sur, p. 75), a la Vera Cruz y a Santa Marta (p. 32), y los Servitas dejan de pasar por «Avión Cuatro Vientos», que es de El Sol (p. 80). Los casos de la batería que esperaban lo contrario se cambiaron antes de publicar (entrada anterior).
- **Geocodificación (`geocodificar.mjs`)**:
  - Usa `alias-calles-<ciudad>.json`: Almería, «General Castaños» es la calle Bailén.
  - Corregido el núcleo «de la»: «Encarnación» casaba con la calle Virgen de la Encarnación, a 1 km.
  - La sede sale de `site/data/sedes/<ciudad>.json`, con su fuente. Si ahí no consta, no se adivina: la salida y la entrada quedan como «estimado» en la primera y en la última calle, para conservar su hora.
  - Bellavista, Divino Perdón (Parque Alcosa) y Dolores de Torreblanca no se sitúan: su barrio se sale del callejero descargado y sus calles casaban con homónimas de otro sitio. Se guarda su itinerario y no salen en el plano hasta tener ese callejero.
- **`build.mjs`**: las horas de los puntos van a décimas, como las de los vértices. Antes, un vértice redondeado hacia arriba quedaba por detrás del punto siguiente (El Rescatado, La Sentencia, Zamarrilla). Con varios pasos, el del plano es el que sale más tarde (la cola del cortejo), no el último que se leyó.
- **Regeneración**: Sevilla entera (avisos de `auditar.mjs`: de 100 a 27). En Huelva y en Almería solo las hermandades arregladas: al regenerarlas enteras cambiaban otras sin revisar (sedes nuevas de `site/data/sedes` que destapan calles homónimas, como Las Angustias de Almería). Las extraordinarias se quedan como estaban, porque están trazadas con el método nuevo. Cuatro hermandades que cambiaban solo por `portal.json` se dejan como en HEAD: El Perdón de Cádiz, La Lanzada de Huelva, Humillación y Piedad de Cádiz y El Resucitado de Jaén.
- `plano.mjs` no se ejecutó: falta la caché `cache/fondo-<ciudad>.json` y los planos perderían el fondo fiel.

## 2026-11-10 · erCuñao avisa de la próxima salida extraordinaria (Pablo, vía Marketing: «el bot podría indicarlo sobre la salida extraordinaria del sábado»)
- En «¿A qué hora sale?» y «¿Cuándo sale?», después de la Semana Santa, erCuñao añade la próxima extraordinaria de esa cofradía. Lo hace con cualquiera de `itinerarios-extraordinarios.json` (a través de `data/recorridos/<capital>.json`), no solo con la Pasión. Ejemplo: «Y no hace falta esperar: este sábado 14 de noviembre tiene salida extraordinaria, a las 17:30 desde la Parroquia de los Santos Mártires, con la entrada a las 23:35, según la web oficial de la Archicofradía de la Pasión.»
- Va con un botón «Verla en la calle», que abre el plano en la pestaña de esa salida (`?dia=14 nov · Pasión`). Las listas de actos («¿Qué sale el 14 de noviembre en Málaga?») también enlazan esa pestaña, y no solo el plano de la ciudad.
- Las filas de `D.ex` (cunao.json) suman tres campos:
  - la hora de entrada, solo si la fuente la da (si no, la habría repartido el plano por la distancia y no se dice);
  - la etiqueta de la pestaña, igual que en `En la calle`;
  - la fuente en corto.
- Pasada la fecha ya no se dice. El motor lo comprueba con su fecha de hoy, porque la web compilada guarda las de ayer en adelante.
- Casos B9-1 a B9-3 en `probar-cunao`: los tres se generan con la primera extraordinaria que haya y se omiten si no queda ninguna.
- Auditoría (auditor-web APTO, con un fallo latente que ya está arreglado):
  - Con una fuente de prensa salía «según la diario Sur». Ahora «según la web oficial…» solo va con las webs oficiales, y los medios van entre comillas y con su mayúscula («según «Diario Sur»»).
  - La respuesta lleva también el botón «Fuente de la salida».
  - Caso B9-4, con una fila simulada.
- Queda para otro día: «¿Qué sale este sábado?» fuera de temporada contesta con el Sábado Santo y no con las salidas de ese sábado. Ya pasaba antes.

## 2026-11-10 · Fluidez de toda la página (noche del 9-nov, erCuñao, punto 1 del plan; no se toca el plano)
Medido con Playwright en móvil 390 con la CPU 4 veces más lenta y en PC 1440, mediana de 3 pasadas, contra la versión publicada (6f3635d). Lo que más frenaba eran las imágenes (el navegador bajaba fotos de 3x para huecos pequeños) y el salto del calendario.
- **`sizes` de las imágenes** (`build.mjs`): las miniaturas de 64 px piden 160 en vez de 480 en pantallas de 3x (`SIZES_MINI`). Al principio también se bajaron la cabecera de las capitales y las fotos de la portada (Sevilla, de 1339 a 274 KB; LCP de 1328 a 540 ms), pero el auditor-web midió que, al ir recortadas con `object-fit: cover`, se ablandaban el bordado y las fachadas (0,48 píxeles de imagen por píxel de pantalla). Se dejan como estaban: primero la nitidez. Si se quiere el ahorro sin perderla, haría falta un ancho intermedio (por ejemplo 1440) en `ANCHOS_CABECERA`, y eso supone generar más archivos de imagen (queda propuesto).
- **Calendario sin saltos**: el servidor pinta los próximos actos y el mes con el mismo marcado que `site.js`, y `.cx-mes` ya no nace oculto con JS (la regla global `[hidden]` obligó a poner `!important`). CLS de 0,149 a 0.
- **`site.js`**: los formateadores `Intl` se crean una sola vez (antes, uno por fecha) y el botón de volver arriba no hace cálculos mientras no hace falta.
- **Noticias**:
  - En el móvil, la destacada lleva un degradado más opaco detrás del texto, que ya no se transparenta.
  - En PC los filtros siguen en carrusel de una fila. Primero se pasaron a varias líneas, pero el auditor-diseno dio NO APTO: la barra fija ocupaba del 31 al 43 % de la pantalla. Ahora, por el lado que siguen, el borde se desvanece y, con ratón, sale una flecha que avanza el carrusel (`site.js`, clases `is-mas-d` e `is-mas-i`). Los temas van algo más juntos y a 1440 caben enteros. La barra mide lo mismo que antes.
  - Un solo corte entre móvil y PC, en 760 px.
- **erCuñao en PC (desde 1440 px)**: se acopla a la derecha, 452 px, y la página se aparta en vez de quedar tapada. Lo de borde a borde de la portada cuenta con el ancho que queda, y la cabecera usa los escalones de pantallas medias para que el menú no pise el buscador. Volver arriba se corre a la izquierda del panel. Por debajo de 1440 sigue siendo la ventana flotante: con 1280, la página quedaría en 828 px, más estrecha que el menú. Se cierra con su botón o con Escape.
- **Juegos en PC** (punto 8): a partir de 960 px tiene un ancho de 1040, las tarjetas van en 3 columnas y las opciones en 2.
- **Botones de juegos del bot en el móvil** (punto 8): un enlace del chat a la misma página (p. ej. «El reto de hoy» estando en Juegos) cierra la hoja y el juego arranca a la vista.
- **Nazareno de la portada**: empieza a dibujarse cuando su tramo entra por la mitad de la pantalla. Al bajar rápido ya no aparece un bloque oscuro vacío.
- **Auditoría de diseño (auditor-diseno, NO APTO; arreglado)**:
  - La barra fija de Noticias (ver arriba).
  - Al abrir o cerrar erCuñao acoplado a media página, el texto saltaba (274 px en la ficha). Ahora se guarda lo primero que se ve entero bajo la barra fija más baja (la cabecera o, en Noticias, sus filtros; se mira por debajo de la propia hoja) y se corrige el scroll tras el cambio.
    - Durante el cambio se apaga el anclado de scroll del navegador (`overflow-anchor`).
    - Al cerrar, se fija lo mismo que al abrir, porque la rejilla de Noticias cambia de columnas.
    - Comprobado en la ficha y en Noticias bajando 900, 1800 y 3000 px: 0 px de salto.
  - Las flechas del carrusel miden 44 px, y el texto de las tarjetas de Juegos va arriba.
  - Con el teclado, el chip que recibe el foco se desplaza hasta verse entero, fuera del borde desvanecido y de la flecha; en PC el carrusel va sin imán (`scroll-snap`). El desvanecido es solo de PC y el móvil queda como estaba (auditor-web, NO APTO; arreglado).
  - Volver arriba queda en el hueco entre el contenido y el panel.
  - En Juegos, las tarjetas de una fila tienen el mismo alto, y la que queda sola en la última fila la ocupa entera, también en tablet.
- **Auditoría (auditor-web, NO APTO; arreglado)**:
  - erCuñao acoplado ya no es modal: `aria-modal="false"` y el Tab sale a la página.
  - Escape lo cierra aunque el foco esté en la página.
  - Cerrar y reabrir enseguida ya no deja la página bloqueada sin panel: se cancelan los temporizadores.
  - Si se estrecha la ventana con el panel abierto, pasa a flotante, y vuelve a acoplarse al ensanchar.
  - La portada ya no sobresale 8 px de la cabecera: se descuenta la barra de scroll, porque con `scrollbar-gutter` `clientWidth` no la descuenta.
  - Sin JS, los botones «Añadir al calendario» quedan ocultos sin perder su sitio (los activa `site.js` con `is-vivo`).
  - De 6f3635d, en erCuñao:
    - «¿Cuánto dura…?» contaba desde la hora del palio como si fuera la salida. Ahora cuenta desde la cruz de guía (oficial) hasta que se recoge el palio (estimación, con su fuente).
    - Si las horas del palio o del paso no cuadran con la cruz de guía (10 cofradías: el Cachorro, el Gran Poder, La Paz…), no saca duración de ellas: dice la salida oficial y que la recogida que tiene no cuadra (reauditoría; casos B8-6 y B8-7; K7 pasa a la Macarena).
    - Una fuente que no es un programa va entre comillas («según "Horarios e itinerarios…"», no «según el Horarios»).
    - Casos B8-1 a B8-5 en `probar-cunao`; el B8-5 comprueba que toda cofradía con horas del palio lleva su fuente.
- **Descartado**: `text-wrap` (no mejora lo medido) y `content-visibility` (sigue fuera por Safari).
- **Propuesto, sin hacer**: (1) partir el CSS por tipo de página, porque site.css (180 KB) y vida.css (83 KB) bloquean el pintado y cada página usa entre el 10 y el 17 %, y es lo que más pesa en el TBT que queda; (2) un «ver más» en bandas e imaginerías de las páginas de capital (menos DOM y menos miniaturas).

## 2026-11-10 · Fichas: «Pasos y cortejo» con una sola idea y hábitos con fuente oficial (punto 5 de Pablo)
Pablo, literal: «el apartado pasos y cortejo en algunas hermandades queda raro, no se sigue la misma idea y queda pobre». Muchas fichas decían solo «Trono de Cristo y trono de Virgen.».
- **La idea común:**
  - Una línea por paso (en Málaga, trono), en el orden en que salen, con una etiqueta fija: «Paso/Trono de misterio» (escena con varias figuras), «de Cristo» (un solo Cristo), «de palio» (solo si la fuente nombra el palio) o «de la Virgen».
  - En cada línea: lo que lleva el paso (el titular y las figuras que lo acompañan, con autor y año de esas figuras) y su dato propio (autor y año del trono o paso, palio, manto, portadores), según la fuente oficial.
  - Una línea «Cortejo» solo si la fuente da algo propio de la procesión.
  - Sin superlativos ni tópicos. Lo que la fuente cuenta en futuro y ya está desfasado se cuenta en pasado o no va.
- **Fuente nueva:** `tools/sources/pasos-cortejo.json`.
  - `build-data.js` la aplica sobre «paso», que se queda como texto seguido porque lo leen erCuñao y la base de datos, y guarda `paso_fuentes`.
  - `build.mjs` pinta la lista dentro de `.oc-prose`, que ya tenía estilo de lista, así que no hace falta CSS nuevo.
  - En «Fuentes y metodología», si la fuente es la misma ficha oficial se añade «; pasos y cortejo» a su línea; si no, va en una línea propia.
  - Las fichas que no están en el archivo siguen con su texto de antes.
- **Fuentes por capital:**
  - Málaga: «Sagradas Imágenes» y «Singularidad» de cada ficha de la Agrupación.
  - Sevilla: número de pasos de la nómina oficial 2026 del Consejo y detalle de la web de cada hermandad; para las Vísperas, La Voz de Sevilla 2026.
  - Cádiz, Huelva, Almería y Jaén: la ficha de cada hermandad en su Consejo o Agrupación.
  - Córdoba: el librito oficial 2026 de la Agrupación.
  - Granada: la guía oficial 2026 de la Federación.
- **Etiquetas propias:** se admiten cuando el paso no es de un titular de la lista: «Paso de la urna» (Cristo yacente en urna, solo si la fuente habla de urna), «Paso de San Juan», «Paso de la Verónica», «Paso alegórico» (la Trinidad de Sevilla) y «Cristo a hombros» (el Vía Crucis de Córdoba, que sale sin paso).
- **Excepciones con Wikipedia como fuente del detalle** (el número de pasos sale siempre de la nómina): el Amor, la Borriquita y Santa Marta de Sevilla, porque sus webs no responden; el Divino Perdón, porque no se encontró su web; y parte de las Vísperas de Sevilla. Ahí sale el aviso «Texto basado en Wikipedia».
- **Auditoría (NO APTO, 10-nov), corregido:**
  - Descendimiento de Huelva: paso de Ángel de la Feria comprado en 2000; palio desde 1976.
  - Pino Montano: palio rojo, orfebrería plateada.
  - Fuera un superlativo en el Prendimiento de Huelva.
  - Paloma y Mediadora sin dar por hecho lo que la Agrupación cuenta en futuro.
  - Dolores del Puerto con los datos de sus tronos.
  - Luz y Mar en un solo trono.
  - «Paso», no «trono», en Jaén.
  - Las líneas que solo daban el nombre del titular en Córdoba, Granada, Almería y Huelva se completan con su ficha oficial.
  - En «Fuentes y metodología» los PDF salen como «(documento PDF)», para distinguir el programa oficial de la web de la misma entidad.
- **Descartado:**
  - Repetir en «Pasos y cortejo» la música de cada paso: ya va justo debajo, en «Música», con su fuente del año. Duplicarla era justo lo que «queda raro».
  - Citar los programas de Canal Sur 2026: sus PDF dan 404 y no están archivados. Se usaron solo como pista para saber qué buscar.
  - Deducir «a costal» o «a hombros» de la capital: solo se dice si la ficha de la hermandad lo dice.
- **Cifras (barrido del 9-nov):** Hermandades enseñaba las fichas (72 en Sevilla) y Capitales la cifra oficial (71). Ahora las dos dicen lo mismo: la cifra oficial y, si no coincide, «· N fichas» (`cifraFichas` en `build.mjs`).
- **Bandas:** la línea de la ficha original sin año ni fuente sobra cuando el acompañamiento del año ya trae esa cofradía. Era el «Jueves Santo» repetido en la banda de las Cigarreras, y había otros 4 casos. La marca de banda propia pasa a la línea que se queda.

## 2026-11-09 · Esperanza de Triana: nombres de sus titulares según la hermandad
Para el vídeo de Marketing. Los titulares pasan a llamarse «Santísimo Cristo de las Tres Caídas» (antes «Nuestro Padre Jesús de las Tres Caídas») y «Nuestra Señora de la Esperanza» (antes «María Santísima de la Esperanza de Triana»), como en la web de la hermandad (esperanzadetriana.es) y en la nómina 2026 del Consejo.
- Se corrigen con `titulares_renombrar` en `fichas-correcciones.json`, con la fuente de cada uno, y en el campo «titular» de las fotos (`imagenes.json` e `imagenes-titulares.json`), que da los pies de foto y el texto alternativo del díptico. Las autorías no cambian.
- **Autoría del Cristo, según la hermandad (fuente oficial primero):** su web dice que no se sabe a ciencia cierta la autoría «por ausencia de documentación». La atribución a Marcos Cabrera viene de 1818 y otros historiadores la tienen por anónima; la hermandad la fecha entre 1608 y 1616. Se cambia el «Atribuido a Marcos Cabrera» que venía de Wikipedia por «Anónimo, entre 1608 y 1616 (atribuido tradicionalmente a Marcos Cabrera, sin base documental según la hermandad)», con la web de la hermandad como fuente.
  - En `complementos.json` hay dos campos nuevos: `texto` (la autoría tal como la da la fuente) y `vinculo` (la obra sigue en la ficha de su imaginero, como atribución y con la nota).
  - La página del imaginero ya no quita su nombre de esa nota, y erCuñao dice «obras suyas o que se le atribuyen».
  - Los juegos no preguntan por ella como obra de Marcos Cabrera.
  - La historia de la ficha (`historias.json`) sigue diciendo «entre 1608 y 1630», que es la fecha de García de la Concha, citada también por la hermandad. Es cosa de Historias.
- Auditoría (NO APTO): la página del imaginero Marcos Cabrera seguía con el nombre viejo, porque `build-data.js` arma el índice de imagineros antes de aplicar `titulares_renombrar`. Ahora el renombrado llega también a las obras del imaginero, y con eso se arregla de paso «María Santísima titular» de la Lanzada de Huelva en la ficha de Manuel Domínguez Rodríguez. También se cambia el titular en `titulares-candidatas.json`, para que no vuelva el nombre viejo si se rehacen las fotos.
- No se tocan el Nuestro Padre Jesús de las Tres Caídas de Granada (otra hermandad) ni los textos de dedicatoria de las marchas, que citan su fuente.

## 2026-11-09 · Juegos: una pista, una respuesta (aviso de Marketing en «Adivina la marcha»)
Marketing vio que la pista «Felipe Trujillo Lira, 2013» aparecía con dos dedicatorias. Las dos son correctas, según la Federación de Granada (hermandadesdegranada.com):
- «De San Matías… al cielo» está dedicada a la Paciencia y Penas, cuya sede es San Matías;
- «Rescatado en la Magdalena» está dedicada a Jesús del Rescate, en la parroquia de la Magdalena.

Al revisarlo con una prueba nueva salieron otros casos del mismo tipo.

**Elegido**
- **«Adivina la marcha» no pregunta por una pista (compositor, año y dedicatoria) que comparten dos títulos.** Había 10: Pedro Morales Muñoz en 2000 para la Misión, las dos «Lágrimas» de Bendición y Esperanza, los dos motetes de la Santa Cruz…
- **«¿Qué hermandad es?» no pregunta por una imagen que comparten dos cofradías de la misma capital.** En Sevilla, 20 dibujos de nazareno se repiten (las túnicas negras o moradas lisas). Siguen quedando 27 distinguibles en Sevilla y 16 o más en cada capital.
- **`probar-juegos.mjs` comprueba que la misma pista no lleve a dos respuestas buenas.** Se mira el enunciado con su imagen o sus pistas. En los juegos de «¿Cuál de estas…?» cuentan también las opciones.
- **«José Luís de la Torre Castellano» pasa a «José Luis»,** porque la fuente de Granada traía a la misma persona de las dos formas y salía como dos compositores. Se ha corregido en `granada-marchas.json` y en `marchas.json`, y en `unificar-marchas.mjs` (AUTOR_GRAFIA) para que no vuelva. Los otros «Luís» del catálogo no se tocan: en gallego o portugués es correcto y no sabemos cómo firma cada uno.
- **Cruz de guía y palio (Marketing, con la Esperanza de Triana):** las horas oficiales (salida y carrera) son de la cruz de guía, y las del itinerario, de su paso o de su palio. En «¿Por dónde pasa?» salía «Salida 03:07» (el palio) y en la línea de tiempo «Salida 01:19» (la cruz de guía). Ahora cada vista lo dice: el recorrido pone «Son las horas del palio: la cruz de guía sale a las 01:19 y el palio, a las 03:07», con «Salida del palio» y «Entrada del palio»; la hora añade «Esa es la hora de la cruz de guía; el palio sale a las 03:07», y la nota de la línea de tiempo dice de qué es cada hora. Tras la auditoría (que dio NO APTO a la primera versión), con dos reglas:
  1. **`rk` (de qué son las horas del itinerario) solo cuando la fuente lo distingue.**
     - En Córdoba, «cruz de guía» (la columna CRUZ DE GUÍA del PDF oficial de la Agrupación).
     - En Sevilla, Huelva y Jaén, «palio» o «paso», si la fuente trae además un tramo de la cruz de guía y ningún tramo sale antes que la cruz de guía oficial; si sale antes, la ficha está mal leída, como Santa Marta, San Buenaventura o Pasión y Muerte.
     - En Málaga, Granada, Almería y Cádiz no hay `rk`, porque su fuente no dice de qué parte del cortejo es cada hora, y la nota queda neutra.
  2. **La segunda salida (del palio o del paso) solo si cuadra:** después de la de la cruz de guía, antes de que la cruz llegue a la carrera oficial, y con su paso por la carrera al menos 10 minutos después que el de la cruz. Así se descartan los tramos del programa de Canal Sur que son de otra hermandad: el «paso» del Cachorro es el de San Buenaventura, y el de La Paz sale después de que su cruz llegue a la Campana. Cuadra en 47 cofradías, entre ellas la Esperanza de Triana y la Macarena (49 antes de que el filtro mirase también las horas «≈»: San Pablo y San Benito salen por prudencia).
- Tras la reauditoría (APTO), dos arreglos que proponía el auditor: el filtro de tramos mal leídos mira también las horas aproximadas («≈»), y con eso salen también la Vera Cruz, la Amargura, San Isidoro, Montserrat, San Pablo y San Benito; y en erCuñao, la hermandad que casa con todas las palabras de la pregunta gana a la que solo casa con parte, aunque sea por su nombre. Así, «el Cristo de las Tres Caídas de Triana» es la Esperanza de Triana y no las Tres Caídas de Huelva. Con la batería del experto (6.828 preguntas) y las 300 preguntas «de la calle», ninguna respuesta cambia de hermandad.
- **Campana 06:32 del palio de la Esperanza de Triana (aviso de Coordinación):** no es una fila corrida. En la carrera oficial la cofradía siguiente recibe la venia en cuanto pasa el último paso de la anterior, así que el palio de Triana y la cruz de guía de los Gitanos pasan por la Campana a la misma hora: las 6:32 de la nómina 2026 del Consejo, «Venia en Campana» de los Gitanos. Lo mismo pasa con el Gran Poder y la Macarena. Para que no se confunda, el recorrido dice también cuándo llega la cruz de guía a la carrera oficial (05:06).
- **erCuñao: un compositor nombrado casi entero manda sobre una hermandad que solo casa con una palabra.** Por ejemplo, «marchas de José Luis de la Torre Castellano» ya no lleva al Puerto de la Torre.

## 2026-11-09 · Hábito de la Crucifixión (Málaga), según la propia hermandad
La hermandad escribió a Pablo (captura en las notas de Coordinación) que el hábito publicado, tomado de agrupaciondecofradias.com, estaba mal. Lo correcto, en sus palabras: en las dos secciones, túnica morada, capa negra con el escudo, capirote negro y guantes negros; los hombres de trono, túnica negra con cuello y bocamangas morados y guantes negros.
**Elegido**
- Su texto literal en `habitos.json`, con fuente «la propia hermandad (comunicación a Ocho Capitales, 9-nov-2026)» y enlace a crucifixion.es. Para esto se añade a `habitos.json` un campo opcional, `fuente_nombre`, que la ficha enseña antes del dominio.
- Una sola figura, «Ambas secciones», con túnica, capa y capirote.
- Los guantes y la ropa de los hombres de trono van solo en el texto, porque la figura no tiene esas prendas.
- `colores-habito.json`: solo cambia la fuente de esta hermandad; el color sigue siendo morado y negro.

**Descartado**
- Regenerar `colores-habito.json` entero con `tools/colores-habito.mjs`: el archivo estaba atrasado y habría metido de paso unas 30 hermandades de otras capitales que no son de esta corrección.

## 2026-11-09 · erCuñao, bloque 6: preguntas con erratas o en andaluz, y menos peso en cada página
**Elegido**
- **Fonética andaluza al comparar** (seseo y ceceo, yeísmo, la h muda): «plasa paliyero» casa con Plaza Palillero y «no me yores» con «No me llores, Soledad». Se compara la escritura tal cual **y** la fonética, y vale la más parecida: una errata como «traicóin» no se parece a «traisión» en fonética, pero sí a «traición» escrita.
- **El título de una marcha va tras la última palabra clave** («de quién es la marcha X» → X). Antes se tomaba la primera («quién es») y el título incluía «marcha», así que fallaban las erratas y hasta el título bien escrito decía «la más parecida».
- **Un lugar repetido en el itinerario con otra grafía** («San Miguel» y «P. SAN MIGUEL») da las dos horas.
- **«Por la tarde» no es un lugar**, y con una hermandad en la conversación «¿y por dónde pasa por la tarde?» es su recorrido, no la lista de la tarde.
- **Pasada de 300 preguntas «de la calle»** (escritas por un agente aparte, sin ver el código: móvil, andaluz, erratas, charla y fuera de tema). Las respuestas flojas bajaron de 40 a 27 y los «no lo sé», de 16 a 4. Lo que se añadió:
  - un **vocabulario cofrade** de 30 términos (levantá, costalero, capataz, saeta, palio, trono, carrera oficial, Madrugá, mantilla, agrupación musical…). Se mira el texto tal como lo escribe la persona, porque el corrector de erratas cambiaba «saeta» por «santa» y «tren» por «tres»;
  - respuestas para **lo que no es de cofradías** (comer, dormir, llegar, fútbol, chistes), para «¿de dónde eres?», las quejas y los consejos;
  - **las hermandades de un barrio**, por el barrio que apunta su sede o por su nombre (Triana, El Perchel, el Albaicín);
  - **la más antigua de las ocho capitales**;
  - el **total de una jornada** repartido por capitales;
  - **imagineros sin ficha** (Martínez Montañés, la Roldana), con la autoría de los titulares tal como viene;
  - **«marcha X de quién es»**, con el título delante;
  - y dos confusiones: «x q hora» se tomaba por un lugar y «Santo Domingo» por el Domingo de Ramos.
- **Juegos, «¿Qué hermandad es?»: ninguna opción mala de la misma cofradía.** La Humillación es de la Piedad (Cádiz); el Dulce Nombre, la Cañilla y la Soledad (Humildad) son una sola cofradía (Granada); también Amor y Borriquita, las Fusionadas, Columna y Resurrección (Cádiz) y la Vera Cruz de Jaén. Se agrupan en el build por el nombre oficial sin el paréntesis final, la web propia, un titular igual en la misma sede o una «(sección de …)»; `probar-juegos.mjs` lo comprueba por su cuenta y con el código anterior encontraba 7 preguntas con dos respuestas buenas.
- **La miniatura, la línea de tiempo y «Compartir» van en `assets/cunao-pinta.js`**, que se pide con el motor al acercarse al botón. `cunao-ui.js`, que va en todas las páginas, baja de 11,5 a 7,5 KB comprimido. Si el archivo nuevo no llega, erCuñao contesta igual, sin esos tres extras.

**Descartado**
- **Perseguir las 10 dudosas de Huelva de la batería del experto:** vienen de itinerarios con columnas mezcladas («Templo Plaza San Cristo de la Pedro Sangre»). Se arreglan en los datos, que ya están pendientes en el equipo de rutas.
- **Meter el código de pintar en `cunao.js`:** el motor se prueba en Node sin navegador y debe seguir siendo puro.

## 2026-11-08 · Plano: reproducir/pausar en el iPhone y fondo hasta todas las sedes (sesión «En la calle»)
**Reproducir y pausar.** Pablo: «el botón de play solo inicia pero no pausa». En el iPhone, Safari no envía el «click» si la página cambia bajo el dedo, y el plano reconstruía la lista (con fotos) en cada fotograma. **Elegido:** el botón responde a `pointerup` (el click de detrás se ignora, salvo el de teclado) y en cada fotograma solo se toca lo que cambia (lista con una fila por hermandad, ficha con firma, cortejo reutilizado). **Descartado:** `touchend` con `preventDefault` (rompe el desplazamiento y la accesibilidad) y bajar la frecuencia de repintado (el cortejo daría tirones).
**Recorrido de la extraordinaria siempre visible:** se probó y se quitó. Pablo dice que la línea dorada «va bien» al reproducir.
**Fondo del plano de sedes.** Pablo: «hay hermandades fuera del mapa… al quitar el zoom se ven zonas vacías en morado». **Elegido:** `tools/plano/afueras.mjs` amplía el fondo desde el mismo pbf hasta cubrir lo que enseña la cámara al encuadrar todas las sedes en el móvil y en el ordenador; fuera del centro, solo carreteras principales y costa (de 16 a 138 KB por capital). La cámara no sale del fondo y al abrir se ven todas las sedes. Las calles menores del centro se desvanecen en el borde de su recuadro (el 15 % del lado, 700 m como poco) para que no se vea con bordes rectos, y alejar tiene tope: 1,6 veces el encuadre de todas las sedes. **Descartado:** volver a generar el fondo completo con todas las calles hasta las afueras (pesaría varias veces más y es el terreno de las herramientas de rutas) y un degradado sin más, sin fondo de afueras (se vería morado vacío alrededor). Cuando lleguen sedes nuevas fuera del fondo, `build.mjs` avisa y se vuelve a ejecutar `node tools/plano/afueras.mjs <ciudad>`.

## 2026-11-08 · erCuñao, bloque 5: las seis mejoras que eligió Pablo («Me gusta la 1 2 4 6 7 8»)
**Elegido**
- **El recorrido en miniatura** (`data/cunao/g/<capital>.json`, que se pide solo al preguntar por un recorrido): la ida y el regreso simplificados (Douglas-Peucker), con las mismas coordenadas que el plano, y de fondo las calles principales y el río de esa zona. Se pinta en SVG, sin cargar el plano. «Síguela en el plano» abre `/en-la-calle/<capital>/?dia=…&h=<hermandad>`.
- **La salida en una línea de tiempo:** salida, carrera oficial, Catedral (si el itinerario la trae aparte) y entrada, con horas del mismo programa. Si un momento falta, no se pinta. Si las horas no van en orden, no se pinta la línea.
- **Gestos de erCuñao:** su mismo dibujo con dos variantes fijas. Cuando lo sabe, se baja las gafas; cuando no, levanta las cejas y se rasca la cabeza, una sola vez. Sin bucles, y con movimiento reducido no se mueve.
- **Compartir:** una tarjeta de 1080×1080 hecha en el navegador (canvas) con la estrella, «ochocapitales», la pregunta, la respuesta corta y su miniatura, más el enlace a la ficha. En el móvil se comparte con el menú del sistema; si no lo hay, con el enlace de WhatsApp. No lleva datos personales ni pasa por ningún servidor.
- **Preguntas según la página:** en la ficha, sobre su hermandad. En el plano y en la capital, «¿Dónde van ahora?» (solo en plena jornada) y «¿Qué sale hoy?». En Noticias, «¿Qué ha pasado hoy?» con lo último de las ocho capitales. En una banda, a quién acompaña. En una marcha, quién la compuso.
- **«¿Dónde van ahora?»** sale del itinerario: dice entre qué dos puntos va cada cofradía a esa hora y avisa de que la posición es estimada.
- **La cabecera se encoge** al bajar por una respuesta larga y vuelve al subir. Tiene histéresis para no rebotar.
- **Datos que no tiene, dichos:** el capataz (y cargos parecidos) y el tiempo. Para el tiempo remite a la AEMET.

**Descartado**
- **Cargar el plano entero (`data/calle`) para la miniatura:** pesa hasta 600 KB por capital.
- **Una imagen generada en un servidor para compartir:** el sitio es estático y la tarjeta se puede hacer en el propio móvil.

## 2026-11-08 · erCuñao «experto en todo» y juegos «mientras esperas» (sesión erCuñao, plan del domingo al martes)
Pablo (6 y 8-nov): «tiene que ser el mejor en todo, experto en todo» y «la mejora y perfección del bot, tanto en funciones como en visualización, además de meterle los juegos de espera».

**Elegido**
- **Sigue sin IA (opción 1).** La opción 2 (Workers AI) se deja para después del lanzamiento, porque no estaría terminada y auditada el lunes.
- **El bot se prueba con una batería generada desde los datos** (`site/scripts/bateria-experto.mjs`), no solo con preguntas escritas a mano. Saca miles de preguntas de todos los tipos y escribe cada una de cinco formas: normal, sin tildes, en andaluz, con erratas y como en el móvil. Las que fallan pasan a una revisión independiente. La batería fija (`probar-cunao.mjs`) es la que va en la red de seguridad.
- **Habla andaluza:**
  - un diccionario corto, solo con palabras que no admiten otra lectura: «ande», «ar», «er», «q», «kien», «izo»…;
  - variantes de pronunciación (seseo, ceceo, yeísmo, b/v, h, «-ao») que solo se aplican a las palabras desconocidas;
  - las calles se toman del texto sin corregir, porque no están en el vocabulario.
- **Artículo y concordancia** con cada nombre de hermandad: «del Cautivo», «de San Bernardo», «los Gitanos salen».
- **Cifra de hermandades:** la oficial de cada capital (`capitales[].cifra`), no el número de fichas.
- **«¿Qué sale hoy?» fuera de Semana Santa:**
  - responde con las extraordinarias que tienen itinerario y con 21 días de agenda;
  - la agenda solo admite actos verificados o de agendas cofrades, nunca titulares de prensa;
  - más allá de esos 21 días, dice que aún no tiene la agenda.
- **El bot no frena la web:** en cada página solo va la interfaz (`cunao-ui.js`, unos 11 KB). El motor y los datos se piden al acercar el dedo al botón o al abrirlo.
- **Juegos** (`/juegos/`, `assets/juegos.js`, `data/juegos.json`):
  - todas las preguntas se generan con los datos de las fichas, con semilla: el reto diario es el mismo para todos sin servidor y «Reta a un amigo» comparte la semilla por WhatsApp;
  - la racha se guarda solo en el móvil;
  - `probar-juegos.mjs` comprueba contra portal.json, por su cuenta, que cada pregunta tiene una sola respuesta buena y que es cierta;
  - en «por el nazareno», las otras opciones también tienen su hábito conocido y distinto;
  - en «por el recorrido», la forma del itinerario con la salida y la carrera oficial;
  - las fotos llevan su crédito después de responder.
- **Personaje:** erCuñao es el único protagonista. Presenta los juegos y los propone en plena jornada o cuando hay una salida ese día.

**Descartado**
- **Copiar los juegos de la competencia** (nombres, escudos, «impostor»): ni sus nombres ni sus dibujos, y nada de escudos, que tienen derechos.
- **Ranking en línea, cuentas o duelos con servidor:** piden datos personales y un servidor. Se usan la semilla y el enlace.
- **Adivinar la marcha por el audio:** los derechos son de las bandas.
- **Precargar el motor de erCuñao en todas las páginas:** eran 120 KB de JavaScript sin usar en cada visita.

## 2026-10-27 · Noticias: qué entra y cómo se presenta (oc-diseno, por orden de Pablo)
Pablo: «hay noticias que no son del ecosistema cofrade, hay que perfeccionar qué tipo de info se mete y cómo acogerla».

**Elegido.** Un solo criterio en `site/filtro-noticias.mjs`. Se aplica al leer las noticias (`fetch-news.mjs`) y al compilar (`build.mjs`, también sobre el archivo ya guardado, sin tocar `data/news.json`). Las dudosas, fuera.
1. **Webs oficiales** de hermandades, agrupaciones, consejos y federaciones: siempre dentro, salvo avisos de lotería y entradas vacías.
2. **Medios cofrades** (Mundo Cofrade, Gente de Paz, El Pespunte, ArteSacro, Kerygma…): siempre son cofrades, pero tienen que ser de una de las ocho capitales.
3. **Diócesis:** solo si hablan de cofradías.
4. **Prensa generalista y Google Noticias.** Tienen que cumplir las tres condiciones:
   - **vocabulario cofrade claro:** palabras propias, días de la Semana Santa, una advocación o el nombre de una hermandad;
   - **que sea de una de las ocho capitales:** por su nombre (no cuentan «Vélez-Málaga», «provincia de…» ni «un pueblo de…»), por la hermandad o por el canal de la capital; lo de toda Andalucía también vale;
   - **nunca política, sucesos, deporte, toros, ferias ni comercio**, aunque nombren de pasada a una hermandad.
5. **Otro pueblo o ciudad** (Jerez, Osuna, Antequera, Cartagena…) sin nombrar una capital: fuera.
6. **Temas:** salidas, cultos y traslados, coronaciones, música, patrimonio y estrenos, cabildos y cargos, pregones y carteles, agenda. Hay una fila de filtros por tema, cada noticia lleva su etiqueta y la destacada prefiere un tema importante (coronación, salida, pregón, estreno).

**Medido sobre el archivo del 26-oct (2.396 noticias):** entran 1.682 y salen 714.
- **Por qué salen:**
  - 271 son de otro pueblo o ciudad, y otras 86 lo mismo pero de medios cofrades;
  - 203 no tienen vocabulario cofrade;
  - 91 no son de ninguna capital;
  - 39 tratan de un tema ajeno;
  - 20 son avisos o páginas que no son noticias.
- **Muestras al azar, revisadas a mano:**
  - de 60 que entran, ninguna es ajena al mundo cofrade;
  - de 60 que salen, 2 cofrades de capital se perdían por fallos de las listas, ya corregidos («el Puerto» de la Torre, «archicofradía»).
- **Lo que se queda fuera a sabiendas** (por la regla de «las dudosas, fuera»): noticias cofrades de capital que no dicen de qué ciudad son y cuya hermandad tiene el mismo nombre en varias capitales. Por ejemplo, «El Santo Entierro volverá por el Postigo», o los temas de toda España como la SGAE sin mencionar Andalucía.
- Comprobación: `node site/filtro-noticias.mjs [--fuera|--dentro]`.

**Descartado:**
- «ante la duda, se queda» (el criterio del 26-oct): dejaba dentro el rugby del alcalde de Cádiz, el PP, accidentes y pueblos;
- asignar la capital por el medio (por ejemplo, Diario de Sevilla = Sevilla): metía los pueblos de la provincia.

## 2026-10-26 · Fondo del plano fiel a la ciudad (Málaga, Córdoba y Cádiz)
Pablo: «completar Málaga, Cádiz y Córdoba… con su mapa mejorado y fiel». Los recorridos ya se trazan sobre la red completa de OSM (GraphHopper), pero el fondo eran calles simplificadas: un recorrido por un callejón o una plaza que el fondo no dibujaba parecía cruzar manzanas.
- **Datos: el mismo extracto que los recorridos.** `tools/itinerarios/fondo-pbf.mjs` lee `C:\Users\pablo\Herramientas-IA\graphhopper\andalucia-latest.osm.pbf` (Geofabrik, 26-oct), el mismo con el que GraphHopper traza los recorridos. Así fondo y recorridos coinciden al metro.
  - Lo lee un lector propio, sin dependencias y sin modificar el archivo: lo usa el servidor de GraphHopper.
  - Da el mismo formato que antes en `cache/` (fuera de git).
  - Las descargas de Overpass (`fondo-osm.mjs`, primera versión) quedan como `cache/overpass-*.json`. No se usan: el `.pbf` tiene todas las capas.
- **Primera versión (descartada):** `tools/itinerarios/fondo-osm.mjs <ciudad>` descargaba de Overpass (OSM, ODbL, con permiso de Pablo):
  - en el recuadro de los recorridos: todas las vías (también peatonales, escaleras y callejones), plazas, agua, ríos, costa, playas, parques, templos y casas hermandad;
  - aparte, los edificios a 40 m de algún recorrido.
- **Fondo:** `plano.mjs` suma esas vías (los callejones conservan sus quiebros, con una tolerancia de 1,5 m) y añade las capas.
  - Debajo de las calles: agua y ríos (Guadalquivir y Guadalmedina), costa, playas, parques y plazas como superficie.
  - Encima: templos y casas hermandad como edificios, con galón de oro.
  - Fuera los jardincillos y las plazoletas diminutas (no ayudan a situarse y pesaban).
  - Lo dibujan «En la calle» (`calle.js`) y el plano de la portada (`plano.js`).
- **Peso con gzip:** Málaga 201 KB, Córdoba 277 KB y Cádiz 70 KB. El service worker los guarda tras la primera visita.
- **Comprobación de fidelidad** (`tools/itinerarios/comprobar-fondo.mjs <ciudad>` → `comprobacion-fondo-<ciudad>.json`): recorre cada recorrido cada 3 m y avisa en dos casos:
  - el tramo atraviesa un edificio sin vía por dentro;
  - el tramo pasa a más de 12 m de cualquier vía o plaza.
  - Templos, soportales, arcos con paso (la Puerta de Tierra) y la salida y la entrada no cuentan.
  - **Resultado:**
    - Córdoba: 42 de 42 recorridos limpios.
    - Málaga: 45 de 46 (un aviso en la plaza de Spínola).
    - Cádiz: 4 de 33. **Un mismo tramo de la calle Nueva, compartido por 29 recorridos, cruza en diagonal entre manzanas**: es un fallo del trazado, no del fondo, y se pasa a la sesión de rutas de Cádiz con las coordenadas del informe.

## 2026-10-26 · Recorridos con el color del hábito de su hermandad
Pablo: «que las rutas se asemejaran al color habitual de su hermandad, sin perder la línea de diseño».
- **De dónde sale el color:** `tools/colores-habito.mjs` lee el texto de `tools/sources/habitos.json`, donde cada hermandad tiene su fuente oficial, y escribe `site/data/colores-habito.json` con el color, su nombre y la fuente. Nada se escribe a mano en el código.
  - Manda el color del capirote; si es blanco o negro, el de la túnica; si los dos son neutros, ese neutro. Los botones o el cíngulo no cuentan (antes Salutación salía morada por sus botones).
  - «Color vino» cuenta como burdeos.
- **Cobertura: 99 de 232 hermandades.** Las otras 133 tienen el texto del hábito vacío, y Sevilla no está en el archivo. Esas conservan el color de la paleta: no se inventa. Pendiente: buscar sus hábitos en webs oficiales o en la guía de cada capital, con la fuente, y volver a ejecutar la herramienta.
- **Gama común:** cada color del hábito se traduce a un tono parecido en luz y saturación, que convive con el terciopelo y el oro. Por ejemplo:
  - morado #b78ee3, burdeos #d4677f, rojo #e8735a, azul #6f9de8, verde #62c08a;
  - el negro pasa a pizarra (#a9a3ba) y el blanco a marfil (#efe4c8).
  - Todos los tonos contrastan al menos 5,3:1 con el fondo del plano.
  - Si dos hermandades de la misma jornada caen en el mismo tono (muchas son moradas o negras), las siguientes se separan en luz y en algo de tono (`variar()` en `calle.js` y en `plano.js`).
- **Igual que antes:** ida continua y regreso discontinuo.
- **En la ficha de «En la calle»** hay una muestra del color con su nombre y la fuente, por ejemplo «su hábito, burdeos (fuente)».
- También se usa en el plano de la portada.

## 2026-10-26 · Laboratorio de rutas: continuidad + GraphHopper (propuesta, sin adoptar)
_Detalle y cifras en `LABORATORIO-RUTAS.md`. Pablo decide si se adopta._

**Elegido para el laboratorio**
- **GraphHopper 11.1 en local, sin Docker** (`C:\Users\pablo\Herramientas-IA\graphhopper\`), con un solo grafo de Andalucía (Geofabrik) para las 8 capitales. Sin CH ni LM, porque las rutas son cortas y así funcionan `pass_through` y los ajustes por petición.
- **Perfil «procesión»:** autovías y vías rápidas fuera; escaleras casi prohibidas (un trono no baja escaleras).
- **Emparejamiento por continuidad (Viterbi):** las candidatas por nombre aproximado se agrupan en piezas conexas, y se elige la cadena en la que cada calle toca a la siguiente. Los huecos cuestan caro; una homónima lejana se descarta con aviso.
- **Enlace recto anotado (3-40 m)** donde OSM no une dos calles seguidas de la lista. Es la misma idea que el método actual (≤ 35 m), pero visible en el informe.
- **Nominatim solo como referencia** de plazas sin calle en OSM: es aproximado y no obliga al trazado.
- **Correcciones de Pablo** en `tools/itinerarios/laboratorio/correcciones-malaga.json`, con fuente obligatoria. El proceso las respeta al regenerar.
- **Editor local** con servidor Node y plano SVG propio. No se publica.
- **Evaluador común** que compara nombres de forma exacta, para no favorecer al método nuevo.

**Descartado**
- **Docker:** no hace falta, porque ya hay Java 21.
- **Leaflet o teselas para el editor:** se mantiene la decisión del 17-oct de plano propio también en la herramienta interna.
- **Puntos de Nominatim como paso obligatorio:** producían picos de ida y vuelta.
- **Dejar `pass_through` siempre activo:** en las medias vueltas reales (calle · plaza · misma calle) GraphHopper daba un rodeo. Ahí se parte la petición para dejar girar.

## 2026-10-25 · Marchas: modelo único y verificación de dedicatorias (sesión de marchas)
**Elegido**
- **Un solo modelo** (`tools/sources/marchas.json`, generado por `tools/unificar-marchas.mjs`): cada marcha con título, compositor, año, formación, vídeo, dedicatoria (hermandad, titular, ciudad, texto) y, **por campo**, las fuentes que lo dan con su URL. `build.mjs` y la base SQLite solo leen ese fichero; las marchas de cada hermandad ya no salen de `portal.json`.
- **Estados de la dedicatoria:** «contrastada» (dos fuentes fiables de sitios distintos), «dedicada» (una fiable) y «sin verificar» (solo el foro de 2008 o Wikipedia). Fiables: ficha oficial de la Federación de Granada, Patrimonio Musical (base de datos), la ficha de Marchas de Procesión (campo DEDICATORIA) y la revisión a mano con fuente abierta (`tools/sources/marchas-revision.json`). Wikipedia queda como pista, según `ORDENES-CORRECCION.md`.
- **Se retira el enlace** marcha → hermandad cuando una fuente fiable la dedica a otra hermandad u otra ciudad y nada fiable la confirma (con motivo y enlace en `retiradas`). Si la fuente fiable nombra otra hermandad del portal, la marcha pasa a esa hermandad (p. ej. «Lágrimas y Favores» estaba en Fusionadas por el foro; Patrimonio Musical la dedica a Lágrimas y Favores).
- **Marchas del catálogo ligadas por su dedicatoria** (de 88 a 209 hermandades): solo si la dedicatoria nombra la capital (o Patrimonio Musical la sitúa allí), ningún otro municipio, y una sola hermandad del portal por su nombre («Hdad. de la Carretería») o por una frase de titular específica. Una advocación de una sola palabra corriente (Mercedes, Rosario, Ángeles, Esperanza…) no basta: puede ser una hermandad de gloria que no está en el portal. Una dedicatoria a la Virgen solo casa con un titular mariano (la «Virgen del Buen Fin» es de la Lanzada, no del Cristo del Buen Fin). «En memoria de…» no cuenta como dedicatoria a la hermandad.
- **Mismo compositor:** un apellido poco corriente en común, dos apellidos, o un apellido corriente más el mismo nombre de pila. Con «un apellido cualquiera» «La Soledad» de Eloy García López casaba con siete fichas distintas.
- **Año que no coincide** (respuesta de Pablo: «solo la oficial»): manda la fuente oficial; sin ella, el de las fuentes fiables si coinciden (Wikipedia y el foro no cuentan); si dos fiables discrepan, el año queda en blanco. La discrepancia se guarda en el modelo, no se enseña.
- **Vídeos borrados de YouTube** se marcan al importar (`caido`) y la web no los enlaza. Antes el importador los confundía con el límite 429 y se paraba.
- **Direcciones:** se repite el cálculo antiguo de los slugs para que ninguna URL publicada cambie; las de duplicados que ahora se unen redirigen (las 7.659 del sitemap, comprobadas).
- **Buscador:** las marchas salen de `search-index.json` (2,19 MB → 0,43 MB) a `search-marchas.json`, que se pide al escribir 3 letras.
- **Patrimonio Musical** sigue siendo de uso interno: se guarda solo el enlace a cada ficha, no sus textos.

- **(2026-10-26) Mismo compositor, más estricto:** si cada nombre tiene un apellido que el otro no tiene, o los nombres de pila completos son distintos, son personas distintas («Manuel López Farfán» ≠ «Manuel Miguel López Martínez»; Perfecto Artola Prats ≠ su hijo Desiderio Artola Tena). Una errata de una letra en un apellido largo no separa (Albero/Abero).
- **(2026-10-26) La misma obra en dos fichas** (tras corregir un título con su fuente) se une: título casi literal, mismo compositor, formación compatible y sin dos dedicatorias distintas. La dirección de la que desaparece redirige.
- **(2026-10-26) Revisión a mano** (`tools/sources/marchas-revision.json`): verificadores con cita literal guardada en local y revisión mía de cada veredicto. No se aplicó lo que la fuente no dice expresamente («inspirada en» no es «dedicada a») ni lo que podría ser otra obra con el mismo nombre. Un sitio web cuenta una sola vez: una revisión hecha con la ficha de Patrimonio Musical no convierte en «contrastada» una marcha que ya tenía Patrimonio Musical.
- **(2026-10-26) Años:** además de la fuente oficial, se acepta el año de una fuente fiable cuando una grabación fechada hace imposible el otro (p. ej. 1982 frente a 1985).
- **BNE:** se lee entero el tema «Marchas procesionales» (1.643 registros; Pablo autorizó el 2026-10-26 leerlo imitando a Chrome, a ritmo lento). Solo cuentan las **partituras** (música impresa o manuscrita, 312) y el compositor sale del autor del registro: el resto son discos y recopilaciones, cuyo subtítulo o banda se colaba como compositor.
- **(2026-10-26) Fuente que solo desambigua** (`solo_desambigua` en la revisión): cuando la dedicatoria la da una base fiable («Virgen de la Amargura de Jaén») y un blog cofrade la pone en la lista de una cofradía, el blog solo sirve para elegir la hermandad; no suma como segunda fuente. La ficha lo enseña en «Hermandad».
- **(2026-10-26) Advocaciones marianas de gloria** (Candelaria, Paz, Estrella, Caridad, Merced…): no se ligan solo porque la guía oficial de Semana Santa tenga una sola hermandad con ellas (esas guías no incluyen las de gloria). Sí las de Pasión (Amargura, Angustias, un Cristo).
- **(2026-10-26) Dudosas de Sevilla, Málaga y Granada:** solo se ligan cuando la fuente nombra la hermandad (el campo «Dedicatoria Hdad.» de las fichas de Patrimonio Musical, la web de la hermandad o la Federación). Si solo nombra un titular, aunque sea único entre las candidatas, no se liga: en estas ciudades hay muchas glorias y parroquias con las mismas advocaciones. Excepción razonada: «Esperanza Coronada de Málaga» o el XXV aniversario de su coronación solo puede ser la Esperanza del Perchel.
- **(2026-10-27) Sin duplicados** (Pablo: «No pueden haber marchas ni dedicatorias duplicadas»): una obra = una ficha. Misma obra = mismo título y mismo compositor aunque esté escrito de otra forma («Vicente Micó» = «José Vicente Micó Álvarez»; varios autores en otro orden), con formación igual o sin indicar; dos nombres de pila sin ninguno en común son personas distintas (Perfecto y Desiderio Artola). Las versiones para otra formación quedan en fichas aparte y se distinguen por la formación. El comprobador falla si encuentra una duplicada o una dedicatoria repetida en una hermandad. Las «3 marchas iguales» que vio Pablo en el filtro de /marchas/ eran otra cosa: el resto de la lista se pedía una vez por tecla y se añadía varias veces (arreglado en `site.js`).
- **(2026-10-27) Partituras de la banda** (Pablo: «eso se quita, no se suben partituras a la página ni app»): no se nombran en la web. Como todo dato debe tener una fuente que se pueda abrir, no se publican las marchas cuya única fuente es la partitura (17), ni el año o la dedicatoria que solo da la partitura. Sí se muestra el repertorio (qué marchas toca la banda del Paso y la Esperanza). Los datos completos siguen en `tools/sources/repertorio-paso-esperanza.json`.
- **(2026-11-02) Orden de paso = orden de carrera oficial** (coordinación: en la página Hoy el orden no casaba con las horas): se toma de `tools/sources/orden-paso.json`, de la nómina oficial de cada capital, con hora de salida y hora de carrera. El orden oficial cambia de un año a otro y **no** tiene por qué ir con la hora de salida: en la Madrugá de Sevilla el orden estaba bien y las salidas parecen desordenadas (La Macarena sale antes que El Silencio y pasa después). Por eso el comprobador compara con la hora de carrera (error) y solo avisa con la de salida. En vísperas no hay carrera oficial: por hora de salida. Descartado: ordenar todo por hora de salida, que daría un orden que no es el oficial.
- **(2026-10-27) Correcciones de ficha con fuente** (inventario H1, H6 y fechas en conflicto): van en `tools/sources/fichas-correcciones.json` (slug → campo → valor y fuente), que manda sobre la ficha original y no se pierde al regenerar. Ante dos fechas, la de la web oficial de la hermandad; si no la hay, la de su agrupación o consejo; Wikipedia solo como pista. Un año sin fuente se cambia por el que dé la fuente, o se quita. La ficha enseña la fuente de cada campo corregido o rellenado, no solo la general.
- **(2026-10-27) Imagineros, solo con fuente** (inventario I1-I5): las biografías escritas a mano en `tools/build-data.js` (IMAG_INFO) se rehicieron con sus fuentes (Wikipedia, IAPH, UNIA, EcuRed…; la RAH no se dejó leer) y la ficha las cita todas. Sin fuente no hay biografía: fuera Luisa Roldán y Alonso Cano, que no tenían. Las valoraciones sin fuente («el más influyente», «obra cumbre») se quitan. No es una persona, y no tiene ficha de imaginero: dos autores posibles («X o Y»), un solo nombre suelto o «grupo valenciano». Las direcciones que desaparecen redirigen (`tools/sources/imagineros-redirecciones.json`).
- **(2026-10-27) Marchas recién estrenadas por la banda sin fuente en internet** (Pablo: «Sin enlace»; «para marchas así indicar que pronto aparecerá enlace»): excepción a «toda fuente se puede abrir», solo para las marcadas con `publicar` en `tools/sources/repertorio-*.json`. Su fuente es la banda que la estrenó (`banda`, sin enlace), y la ficha dice «(pronto aparecerá el enlace)». La primera: «El pan de nuestra vida (Fénix)», de Alfonso López Cortés, dedicada a Jesús de la Pasión de Málaga. Las demás marchas que solo están en las partituras siguen sin publicarse.
- **(2026-10-27) Una fuente nueva suma, nunca quita** (orden del bloque 9): las dedicatorias de cofradiasyhermandades.es (campo «Marcha dedicada a» de cada ficha, fiable) se añaden a las que ya había. Un enlace publicado no se pierde al regenerar: si el cruce lo deja sin ligar, se repone con sus fuentes. Si la dedicatoria nueva choca con una que ya tiene fuente, se queda la de la fuente más fiable (oficial antes que el resto) y la otra se anota como discrepancia, sin borrar nada. Solo entran marchas nuevas de esa web si su ficha las dedica a una hermandad del portal; no se copian sus textos, solo los datos con enlace a la ficha. Una marcha que ya existe con el compositor escrito de otra forma se une a la existente (apellido corriente: tienen que compartir también un nombre de pila, «David Álvarez» = «Francisco David Álvarez Barroso»). Descartado: rehacer las dedicatorias solo con la fuente nueva (se perdían 56 enlaces publicados, sobre todo de La Estrella de Sevilla).
- **(2026-10-27) Lugares que no lo son:** «María» (municipio de Almería) no se toma nunca por lugar: es «María Santísima». Si la dedicatoria nombra otro templo o un barrio que no es de la hermandad («de Bellavista», «iglesia de San Buenaventura»), no se liga.
- **(2026-10-26) Direcciones retiradas:** el modelo acumula en `redirecciones` toda dirección publicada que deja de existir; `build.mjs` la redirige a la misma obra o al listado.

**Descartado**
- Ligar por coincidencia de una palabra de titular («Esperanza», «Dolores»): ligaba marchas a la hermandad equivocada de la misma ciudad.
- Contar foro + base de Patrimonio Musical como «contrastada»: son el mismo sitio, así que cuenta como una sola fuente fiable.
- Añadir al portal las marchas que solo están en Patrimonio Musical: se usan para verificar y ligar, no se publican sus fichas.
## 2026-10-26 · Animaciones del mapa de la portada y dos variantes con más detalle
**Animaciones** (revisadas fotograma a fotograma y midiendo cuánto dura cada fotograma con Playwright):
- **Fallo que ya estaba en la web publicada:** el muelle que mece las banderas se volvía inestable con fotogramas lentos (un móvil cargado, menos de 30 por segundo). La escala se disparaba (1,69 → −0,26 → 2,98) y la bandera temblaba sin parar.
  - Ahora el muelle se calcula en pasos fijos de 8 ms y es estable a cualquier velocidad: tras pulsar va de 0,975 a 1 sin rebote.
- **Tirones al bajar a la ciudad y al mover la hora**, porque se repintaban miles de calles en cada fotograma:
  - el plano va en dos capas: la fija (calles y recorridos) y la que se mueve (cortejos y medallones);
  - fuera los filtros SVG: las sombras y el brillo se dibujan con trazos y círculos;
  - durante el vuelo de la cámara solo se dibujan las calles principales.
  - Resultado al mover la hora en Sevilla, en un navegador sin aceleración gráfica: de 29 a 71 fotogramas en el móvil y de 23 a 59 en el escritorio.
- **Orden:** primero el hilo llega a la capital (360 ms), luego Andalucía se acerca (820 ms) y el plano aparece hacia los 700 ms. La altura crece en 420 ms: es la única animación de una propiedad de maquetación, y se queda porque solo ocurre al bajar o subir y oculta el salto de la página.

**Elegido: «Bordado»** (Pablo, 26-oct), con sus tres cambios:
- **El cordón del borde, más fino** (3 px de hilo oscuro y 1,3 px de oro a puntadas): grueso saturaba el mapa.
- **En lugar del emblema, la catedral de cada ciudad bordada a puntadas.** La propuso Pablo. Son dibujos propios y esquemáticos: la Giralda con la nave, la Manquita con su torre sin acabar, la fachada de los tres arcos de Granada, la Mezquita-Catedral con el alminar, la cúpula de Cádiz entre dos torres, la Merced de Huelva, la catedral-fortaleza de Almería con almenas y la fachada renacentista de Jaén.
  - Cada catedral va junto a su punto, en el lado contrario a su nombre: si el nombre va debajo, la catedral va encima, y en Córdoba, que lleva el nombre encima, debajo.
  - En el móvil son algo más grandes.
- **Puntos pequeños**, como un nudo de oro (10 px; 7 px en el móvil). La zona para tocarlos sigue siendo de 44 px.
- Se quitaron el azulejo, los cirios y el interruptor `?mapa=`.

Las tres propuestas que se presentaron (ya retiradas, salvo el Bordado): **Mapa con carácter: tres diseños nuevos para que elija Pablo** (`?mapa=bordado`, `?mapa=azulejo` y `?mapa=cirios`). Pablo descartó «grabado» y «relieve» porque los veía «muy simples, sin gracia». Los nuevos salen del mundo cofrade y andaluz:
- **Bordado:**
  - cada provincia es un repostero de terciopelo, con su pelo;
  - el contorno lleva un cordón de oro torcido;
  - el emblema de su capital va bordado a puntadas en el centro (palio, campana, Alhambra, arcos de la Mezquita, horquilla, cinta, Alcazaba, cruz). Son dibujos propios, sin derechos de terceros;
  - los ríos son hilo de oro.
- **Azulejo:**
  - cada provincia alicatada con estrellas de ocho puntas en el color de su capital (es la estrella del sello del portal), con cuartos de rueda en cobalto y llagas de cal;
  - el nombre de cada capital va en una placa de azulejo, como los rótulos de las calles;
  - los ríos, en cobalto vidriado.
- **Cirios:**
  - Andalucía de noche, con cada capital encendida por un cirio de luz cálida;
  - la luz es fija, sin parpadeo (DESIGN.md: nada se mueve en bucle);
  - los ríos son hilos de plata.

Variantes anteriores (descartadas): **Mapa con más detalle: dos variantes para que elija Pablo.** Se ven en la portada con `?mapa=grabado` o `?mapa=relieve`; sin ese parámetro, el mapa de siempre. El parámetro se quita al elegir.
- **Datos:** ríos (Guadalquivir, Genil, Guadalimar y Guadiana Menor) y sierras (Sierra Morena y Sierra Nevada) de **Natural Earth 1:10m, dominio público** (https://www.naturalearthdata.com/; capas `ne_10m_rivers_lake_centerlines`, `ne_10m_rivers_europe` y `ne_10m_geography_regions_polys`, descargadas con permiso de Pablo).
  - `tools/generar-mapa-detalle.mjs` los proyecta igual que las provincias (`tools/generar-mapa.mjs`) y escribe `site/data/mapa-detalle.json` (3 KB).
  - Los emblemas de las capitales salen de nuestras propias colgaduras (`assets/plates`).
  - Los rótulos «Océano Atlántico» y «Mar Mediterráneo» van en Newsreader cursiva, que ya está en el sitio.
- **A · Grabado:**
  - rayado fino de grabado y montes dibujados como en los mapas antiguos;
  - ríos en tinta clara y fronteras punteadas en oro;
  - un medallón con el emblema de cada colgadura sobre su capital y su nombre al lado.
- **B · Relieve:**
  - luz suave desde el noroeste;
  - sierras como relieve difuminado, con luz y sombra;
  - ríos en oro con su halo, y el nombre de cada capital junto a su punto.
  - Mientras la cámara se acerca, el difuminado se desactiva para no frenar la animación.

## 2026-10-25 (noche) · RETOMAR AQUÍ: encargos nuevos de Pablo para la portada
**Hecho el 26-oct (commit `c78cf21`): los puntos 1 y 2.** Las láminas han vuelto tal cual. La portada mide lo que su contenido en Andalucía y crece a la pantalla al bajar a la ciudad (420 ms). Las banderas, el mapa y la invitación caben en cualquier pantalla. Los hilos solo aparecen al elegir, y la cámara arranca cuando el hilo ha llegado a la capital (360 ms). Capturas de antes y después en `capturas-portada/` (fuera de git). Siguen pendientes los puntos 3 a 5.

## 2026-10-25 · Portada inmersiva «Del mapa a la calle», Noticias con menos ruido y colgaduras sin repetir
Contexto: Pablo quiere que la web sea «vida, inmersión y facilidad de uso», y que no se parezca a Palio App (solo Málaga), que enseña lo mismo que ya teníamos (`MARKETING/analisis-copias.md`). Crítica de impeccable con dos revisiones independientes: 22/40; el detector dio 89 avisos en la portada y 43 en Noticias.

**Elegido (por Pablo, entre tres prototipos con datos reales)**
- **«Del mapa a la calle»:** en la portada solo están las banderas (colgaduras), el mapa de Andalucía y, debajo, la agenda. Al tocar una bandera, las demás se recogen hacia arriba; la elegida queda asomando como pestaña para volver. Su hilo se dibuja hasta la capital, Andalucía se acerca a ella y aparece el plano de su ciudad con los cortejos donde irían a esa hora: una sola cámara, sin cambiar de página.
  - El cielo del lienzo cambia con la hora: tarde dorada, noche de terciopelo, Madrugá azul y amanecer. Solo cambia cuando cambia la hora; nada se mueve en bucle.
  - Jornada con flechas y hora con deslizador. Por defecto: hoy, si es jornada. Si no, la próxima salida extraordinaria de los 45 días siguientes (ahora, la Pasión de Málaga el 14-nov). Si no, la jornada con más cofradías, a la hora con más cofradías en la calle.
  - «Entrar en la calle» y cada medallón llevan a `en-la-calle/<ciudad>/?dia=…&t=…&h=…`, a la misma jornada y hora; el medallón abre además su ficha. El plano viaja entre las dos páginas (`view-transition-name: oc-plano`).
  - `/#malaga` abre la portada ya en Málaga. El botón «atrás» del navegador y Escape vuelven a Andalucía, y el foco vuelve a la bandera.
- **El plano de la portada es `site/assets/plano.js`**: el mismo dibujo propio en SVG que `calle.js` (sin Leaflet ni teselas, decisión del 17-oct), pero solo para mirar. Se carga al tocar la primera bandera, así la portada sigue ligera. Con el dedo, la página sigue desplazándose sobre el plano (con ratón se puede arrastrar); el plano completo con gestos está en «En la calle».
- **Lo que sale de la portada se mueve, no se borra:**
  - «Hoy» (cuenta atrás, jornadas por capital) y la curiosidad del día van a la página nueva `/hoy/`, y la barra inferior pasa a ser Inicio · Hoy · Noticias · Buscar · Más.
  - El calendario va a «Más» y a la cabecera.
  - El archivo (hermandades, bandas, marchas e imagineros) va a «Más», con sus cifras.
  - Las láminas «Las ocho capitales» **se quedan en la portada** entre el mapa y la agenda (Pablo, 26-oct: «ese apartado es precioso»).
  - `/en-la-calle/` deja de redirigir y pasa a ser la página para elegir ciudad.
- **Noticias:** el titular va primero y debajo una sola línea con el medio y la hora. La capital solo aparece si se ven todas. Sin extracto en el móvil y con una noticia destacada (la primera con foto de las seis primeras).
  - **La misma noticia de varios medios se agrupa** (`build.mjs`, al cargar `news.json`): sale la más reciente con «También en…» y sus enlaces. Cuentan como el mismo asunto si comparten al menos el 60 % de las palabras con contenido del titular más corto (tres palabras como mínimo) y tienen 3 días de margen como máximo. Fuera las palabras genéricas (procesión, horario, itinerario, nombres de capital…). Con las noticias de hoy: 2.312 → 1.805, en 226 grupos.
  - **Medios con dos grafías se unifican** con la más usada, prefiriendo la que no es un dominio: «diariosur.es» = «Diario Sur», «lavozdelsur.es» = «La Voz del Sur». La capital del final solo se quita si lo que queda es una palabra («101tv Sevilla» = «101TV»), para no juntar «Diario de Sevilla» con «Diario de Cádiz».
- **Las colgaduras no se repiten:** viven en la portada y en la cabecera de su capital.
  - En las noticias sin foto ya no hay miniatura: solo texto.
  - En las hojas «Más» y «Tu capital», en el buscador y en `/en-la-calle/`, cada capital es un punto de su color con su nombre.
- **Un solo estado de capital:** elegir capital en la portada, en el chip de la cabecera o en los filtros de Noticias es la misma elección. Volver a Andalucía la quita.
- **Arreglos P1/P2 de la crítica (aprobados por Pablo):**
  - Banderas como botones de 44 px con `aria-pressed`. Sin JavaScript siguen siendo enlaces.
  - Los puntos del mapa ya responden.
  - Deslizadores con `aria-valuetext` (dicen la hora, no los minutos).
  - El foco entra en la ficha de «En la calle» y vuelve al cerrarla.
  - En el móvil, el reloj sube por encima de la ficha.
  - Cruces de templos en lila tenue (el oro es del cortejo).
  - Lista por hora dentro de cada estado.
  - «Saliendo/Entrando en su templo» en lugar de «Por Salida».
  - Sin antetítulo, y la ruta de penitencia detrás de la lista.
  - Jornada por defecto: la de más cofradías, en lugar de Viernes de Dolores.
  - Día de la agenda legible (sin tracking negativo).
  - En la agenda, un pregón ya no sale como «Procesión», y el mismo acto detectado en dos capitales se queda en la que nombra su título.

**Descartado**
- **«Tu esquina»** (prototipo 2): «¿Qué pasa cerca de mí?» con minutos hasta que una cofradía pasa a tu lado. Es útil, pero depende de la ubicación. Queda como idea para «En la calle».
- **«La noche entera»** (prototipo 3): una regla para deslizar la noche que enciende Andalucía capital a capital, el «río» de la jornada y la música de cada paso. Obliga a cargar los 8 planos en la portada (unos 3 MB) o a generar un resumen al compilar; queda como idea.
- **Sonido de «la marcha que suena»:** ninguna fuente publica qué marcha suena en cada momento. Inventarlo rompe la regla de no inventar datos. Lo que sí hay, con fuente, es la banda que va tras cada paso y el repertorio dedicado.
- **Gestos completos del plano en la portada** (arrastrar con el dedo y pellizcar): atraparían el desplazamiento de la página en el móvil.
- **Miniatura con las iniciales del medio** en las noticias sin foto: repetía el mismo problema de ruido que la colgadura.

## 2026-10-26 · Filtro de noticias conectado (oc-alojamiento)
Google Noticias (20 de las 60 fuentes) entraba sin filtrar y colaba toros, ferias, Mercadona, PSOE, vacunas u obras.

**Elegido** (`site/filtro-noticias.mjs`, conectado en `site/fetch-news.mjs` para lo nuevo y lo ya guardado): ante la duda, se queda.
1. Los medios cofrades y religiosos pasan siempre (Mundo Cofrade, Gente de Paz, El Pespunte, ArteSacro, Isla Pasión, agrupaciones, federaciones, consejos, diócesis…).
2. Una palabra cofrade fuerte basta (además de las de antes: traslado, Kerygma, prioste, salida extraordinaria, hermano/a mayor, trabajadera, «Primer golpe», SGAE…).
3. Sin palabra fuerte y con un tema claramente ajeno (lista `AJENO`), fuera.
4. El resto pasa si tiene vocabulario cofrade o religioso amplio (también catedral, misa, parroquia, agrupación, cartel…) o el nombre de una hermandad.

**Medido sobre el archivo del 26-oct (1.890 de Google Noticias):** el filtro de la carpeta principal quitaba 248, con muchas cofrades dentro (traslados de Kerygma, el prioste de la Pastora, la SGAE y las marchas, la Catedral de Granada…). El nuevo quita 110, revisadas una a una: todas ajenas salvo 4 dudosas que no se pueden decidir solo por el titular («Siempre nos quedará el Amor», «Otro reconocimiento para Ramón Velázquez», «Creemos que la experiencia con la que contamos es un grado», «El veranillo eterno de San Miguel»). Lectura real: 60/60 fuentes, 121 ajenas descartadas y 9 nuevas.
Comprobación: `node site/filtro-noticias.mjs` lista lo que quitaría del archivo actual sin cambiar nada.

**Descartado:** filtrar también la prensa y las webs oficiales con este criterio (la prensa ya pasa por su propio filtro y las oficiales son cofrades).

## 2026-10-28 · Red de seguridad: ninguna actualización rompe la web (oc-alojamiento)
Pablo: «que todo funcione y compile sin errores garantizando que futuras actualizaciones no den errores».

**Elegido** (`tools/red-seguridad.sh`, en `publicar.yml` antes de cada publicación, en GitHub Pages y en Cloudflare):
- Comprobaciones antes de publicar: `comprobar-marchas` y `comprobar-origen` (0 errores), enlaces internos rotos sobre la web generada (`tools/comprobar-enlaces.mjs`: ~1 millón de enlaces en 12 s, hoy 0 rotos), límites (20.000 archivos, aviso desde 18.000; 25 MiB) y prueba de humo con Chromium (`tools/prueba-humo.mjs`: portada, Hoy, Noticias, una hermandad y una marcha sacadas de sus listados, Buscar y plano de Málaga, a 390 y 1440 px, sin errores de la propia web ni desbordes).
- Si algo falla, el trabajo queda en rojo y no se publica: sigue la versión anterior.
- En Cloudflare: se apunta el despliegue publicado (`tools/cloudflare-volver.mjs`), se sube, se repite la prueba de humo contra la web real y, si falla dos veces, vuelta automática al anterior (API de rollback de Pages). **Sin probar todavía:** necesita las claves de Cloudflare.
- `news.json` se valida antes de subir a R2 (`tools/validar-noticias.mjs`: forma, 50-1.000 noticias, fecha de menos de 3 días, 20 KB-5 MB); si no pasa, se queda el anterior.
- Ramas `prueba-red/…`: pasan todas las comprobaciones sin publicar ni guardar datos. Cada rama tiene su propio grupo de concurrencia, así que no desplaza las publicaciones de main.

**Probado en GitHub Actions** (28-oct): `prueba-red/ok` en verde (navegador 20 s + red 25 s). En `prueba-red/fallo` (un enlace roto y un error de JavaScript provocados), `construir` en rojo con los dos fallos señalados (`Enlace roto /ocho-capitales/colabora-rota/`, `Hoy a 390px y 1440px: JS: fallo provocado…`). GitHub Pages y Cloudflare no se tocaron. Ramas de prueba borradas.

**Pendiente:** Actions avisa de que `actions/checkout`, `setup-node` y las de Pages usan Node 20 (obsoleto); son las actualizaciones de Dependabot por revisar.

## 2026-10-28 · Publicar muchas veces sin esperas: noticias por R2 y web solo cuando cambia (oc-alojamiento)
Pablo: «poder actualizar la página muchas veces, sin esperas». Dominio decidido por él: **ochocapitales.com en Cloudflare Registrar** (sin comprar aún).

**Medido:** desde el 26-oct el bot ya no hace push a main (va a la rama `datos`). Lo que más publica son las sesiones: 49 ejecuciones el 26-oct y 22 el 27-oct, más 5-6 programadas al día. Que `wrangler pages deploy` cuente o no para las 500 «builds» del plan gratuito sigue sin confirmar (documentación y foros no lo aclaran).

**Elegido**
- **Noticias a R2** (depósito `ocho-capitales-datos`, dominio `datos.ochocapitales.com`):
  - cada lectura sube solo `news.json` (`wrangler r2 object put`, caché de 2 min con renovación en segundo plano) y fija el CORS (`tools/r2-cors.json`);
  - la página de Noticias lo pide ahí (`window.OC_NOTICIAS`, solo con la variable `NOTICIAS_URL`);
  - si falla, usa el `news.json` de la compilación, y solo repinta si hay noticias más nuevas que las ya pintadas;
  - probado con Playwright: R2 más nuevo, R2 caído y R2 igual, a 390 y 1440 px.
  - R2 frente a Function+KV/D1: cada petición a una Function cuenta contra las 100.000 diarias de Workers gratis; R2 detrás de la caché casi no se toca.
- **La web entera a Cloudflare solo cuando cambia** (`tools/cloudflare-decidir.mjs`):
  - no se sube si el push solo toca documentos (`.md`, `EQUIPO/`, `MARKETING/`…);
  - con R2 activo, de las ejecuciones programadas solo se sube una al día (portada, «Hoy» y agenda);
  - tope de 450 al mes (`CLOUDFLARE_TOPE_MES`) por si las subidas directas cuentan: al llegar, solo la diaria;
  - sustituye a `CLOUDFLARE_CADA_HORAS`.
- **GitHub Pages de copia;** con la variable `GITHUB_REDIRIGE_A` cada página lleva a la misma del dominio (`<meta refresh>` y canónico allí; probado en compilación).
- **erCuñao** ya no guarda en D1: lleva siempre al formulario de Colabora (todo llega al correo). Así sobran los secretos `RESUMEN_TOKEN` y `SAL` del proyecto de Pages.

**Descartado**
- Pasar ya a Workers con archivos estáticos (`wrangler deploy` con `assets`): solo si el panel muestra que las subidas directas cuentan para las 500 o nos acercamos a 20.000 archivos (hoy ~12.000). Paso 7 de la guía.
- Esperar o agrupar publicaciones (cada 2 h, etc.): contradice «sin esperas».

**Toqué de otras áreas (mínimo, sin diseño):**
- `site/assets/site.js` (bloque de Noticias, de dónde lee el JSON);
- `site/build.mjs` (una variable en el script de cabecera, la CSP y la redirección de GitHub);
- `site/assets/cunao.js` (salida de sugerencias).

## 2026-10-26 · Colabora por correo y GitHub invisible (oc-alojamiento)
Pablo: «que lo que envíen en la página se envíe a mi correo ochocapitales@gmail.com … que el consumidor no vea nada de GitHub».

**Elegido**
- **Web3Forms** como servicio de envío mientras la web esté en GitHub Pages: la clave es pública por diseño y hace de alias del correo (la dirección no aparece nunca en la página), 250 envíos al mes gratis, campo trampa `botcheck`. Pablo la crea con su correo y la pega como variable `FORMULARIO_CLAVE` (`GUIA-ALOJAMIENTO.md`, paso 0).
- **Formulario propio** en `/colabora/` (`site/assets/colabora.js`, solo se carga ahí): tipo, capital, hermandad (con lista), texto, fuente y correo de respuesta opcionales. Asunto fijo `[Ocho Capitales] Tipo · Capital · Hermandad`. Antispam: campo trampa, 3 s mínimos en la página y 5 envíos al día por navegador. Sin clave, el formulario avisa de que el envío llegará en unos días.
- El pie de cada ficha («Sugerir una corrección») y erCuñao (cuando no puede guardar) llevan al formulario con la página, el nombre, la capital o el texto ya puestos.
- **Alternativa Cloudflare** con un ajuste: variable `FORMULARIO_DESTINO=api` → el mismo formulario envía a `/api/sugerencias` (D1). El envío por correo desde Cloudflare (Email Routing) necesita el dominio en Cloudflare: se hará entonces.
- Fuera el flujo semanal `sugerencias-semanales.yml` (publicaba las sugerencias en una incidencia pública).
- User-Agent de los lectores de Nominatim con `ochocapitales@gmail.com`; `site/package.json` pasa a llamarse `ocho-capitales`.

**Descartado**
- FormSubmit: sin cuenta, pero el primer envío tiene que ir a la dirección en claro y recomienda no quitar su reCAPTCHA (otra pantalla para el público).
- `mailto:`: publica la dirección y depende del programa de correo de cada uno.

**Para oc-diseno:** el formulario usa `.oc-field`, `.oc-btn` y `.oc-note`; sus pocos estilos propios (`textarea`, mensajes de éxito y error, campo trampa) van en un `<style>` dentro de la página. Si quieres, pásalos a `site.css` / `vida.css` con el movimiento del resto.

## 2026-10-25 · Alojamiento, dominio y velocidad (sesión de infraestructura)

Medidas en `INFORME-VELOCIDAD.md`; pasos para Pablo en `GUIA-ALOJAMIENTO.md`.

**Elegido: Cloudflare Pages como web principal; GitHub Pages sigue de copia** hasta que Cloudflare lleve una semana sin fallos.

| | GitHub Pages (hoy) | Cloudflare Pages (plan gratis) |
|---|---|---|
| Caché en el navegador | `max-age=600` fijo para todo: cada 10 min se vuelve a preguntar por CSS, JS, fuentes e imágenes | La decidimos nosotros (`_headers`): CSS/JS con huella y fuentes un año `immutable`; imágenes una semana; noticias 5 min |
| Compresión | gzip | Brotli: 10-41 % menos que gzip (índice de búsqueda −29 %, plano de Sevilla −24 %, `marchas/resto.html` −41 %) |
| Cabeceras de seguridad | Solo HSTS; la CSP va en `<meta>` y no admite `frame-ancestors` | `nosniff`, `X-Frame-Options`, `frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`, COOP |
| Funciones | No hay | `/api/sugerencias` (erCuñao) con D1, ya escrito en `functions/` |
| Límites | 1 GB de sitio, 100 GB/mes de tráfico (orientativo), 10 publicaciones/hora | Tráfico ilimitado; 20.000 archivos (hoy 10.795) y 25 MiB por archivo (el mayor, 3 MB); 500 compilaciones/mes **en la integración con Git** |
| Dominio propio | Sí, con HTTPS | Sí, con HTTPS; y si el dominio está en Cloudflare, analítica gratis y redimensionado de imágenes |

- **Despliegue:** subida directa desde Actions (`wrangler pages deploy`, trabajo `cloudflare` de `publicar.yml`), no la integración con Git de Cloudflare: el sitio ya se genera en Actions con las noticias del momento y así no se gastan las 500 compilaciones al mes. La documentación de Cloudflare no dice si las subidas directas cuentan para ese límite; por si acaso, la variable `CLOUDFLARE_CADA_HORAS = 2` reduce a 12 al día (360/mes).
- **Noticias fuera de main (K1):** el bot guarda noticias y agendas en la rama `datos`, que tiene siempre **un solo commit** reescrito en cada lectura (`tools/datos-rama.sh`). main deja de crecer ~100 MB al mes y deja de recibir 24 commits automáticos al día (menos choques al hacer `pull --rebase`). Las copias de `main` se quedan fijas a 2026-10-26 y no se borran: con nueve sesiones trabajando, borrarlas habría dado conflictos a todas (y el protocolo dice que nadie toque `news.json`). En local, las del día: `node tools/traer-datos.mjs`. **Falta, con el sí de Pablo:** limpiar las versiones antiguas del historial con `git filter-repo` (reescribe la historia: todas las sesiones tendrían que volver a clonar).
- **Service worker** (`site/despliegue.mjs`): cachés con nombre fijo (antes se llamaba `oc-<fecha>` y cada publicación horaria borraba todo lo guardado para usar sin conexión); red primero con espera máxima de 2,5 s para páginas y datos (con poca cobertura se enseña la copia y se renueva detrás); recursos con huella y fuentes desde la copia sin preguntar; carcasa con las 8 colgaduras y las 2 fuentes; cachés con tope (120 páginas, 30 datos, 250 recursos); `navigationPreload`.
- **Precarga** de las fuentes Karantina y Heebo (el titular de la portada es el LCP y espera a Karantina).
- **Dominio:** empezar con `ocho-capitales.pages.dev` (gratis y ya reservado). Si se compra uno: `ochocapitales.es` (comprobado sin registrar; ~7 €/año en un registrador español, Cloudflare no vende `.es`) o `ochocapitales.com` (libre; ~10,5 $/año en Cloudflare a precio de coste). Recomendación: `.es`, por el público y el precio, con los DNS en Cloudflare (gratis).

**Descartado**
- Quedarse solo en GitHub Pages: no se puede cambiar la caché de 10 minutos ni añadir cabeceras, y no hay funciones para el buzón.
- Vercel / Netlify gratis: sus planes gratuitos limitan el tráfico mensual (Cloudflare no) y el de Vercel es solo para uso no comercial; además Cloudflare ya tiene la base D1 y el proyecto creados.
- Integración con Git de Cloudflare Pages: compilaría en sus servidores cada push (hasta 500/mes) sin las noticias frescas, que se leen en Actions.
- Guardar `news.json` como artefacto o caché de Actions: caducan (90 días / 7 días sin uso) y se perdería el archivo de noticias.
- Subdominios gratuitos de terceros (`eu.org`, `is-a.dev`, `js.org`): o tardan semanas en aprobarse, o son solo para proyectos de programación; `pages.dev` es igual de gratuito y más fiable.

**Para la sesión de portada (no lo toco: es interfaz)**
- Las miniaturas de noticias de la portada cargan la foto original del medio (300-400 KB, 1200 px) para una caja de 160×120: **~1 MB** de los 1,3 MB de la portada en móvil. Las primeras llevan `fetchpriority="high"`, que compite con el titular (el LCP real). Propuesta: quitar `fetchpriority="high"` (o dejar solo `loading="lazy"`) y, cuando haya dominio en Cloudflare, servirlas redimensionadas con `/cdn-cgi/image/width=320,format=auto/<url>` (5.000 transformaciones únicas al mes gratis).
- La portada pasa ~2,5 s de CPU en móvil lento evaluando el HTML (106 SVG en línea y un script en línea de 11 KB): TBT 700 ms. Dibujar el mapa al entrar en pantalla o simplificar los SVG repetidos lo bajaría.
- `search-index.json` incluye las 200 últimas noticias, así que cambia cada hora y se vuelve a descargar entero (424 KB gzip). Al partirlo (sesión de marchas), conviene dejar las noticias fuera: el buscador puede tomarlas de `news.json`.

## 2026-10-24 · Decisiones de Pablo sobre la auditoría integral
- **Mutilado de Málaga** (`mutilado-clemencia-malaga`): se queda como víspera del Sábado de Pasión. Sustituye a la decisión de octubre de no añadirla (`MALAGA-VERIFICACION.md`).
- **Marchas del foro de Patrimonio Musical (2008):** visibles como «sin verificar»; cada una se intenta confirmar en otra fuente y pasa a «verificada» con su fuente.
- **Fechas contradictorias entre fuentes:** se investigan en fuentes primarias; sin conclusión sólida, se muestra la más fiable con la discrepancia indicada (no se elige en silencio).
- **Portada:** solo el selector de banderas con el mapa y, debajo, la agenda. **Noticias** se rediseña con menos ruido. Las colgaduras se usan con moderación: no se repiten en listas ni tarjetas.
- **Trabajo de otra sesión** (re-lectura de marchas, `filtro-noticias.mjs`): se termina al final, con autoauditoría.

## 2026-10-23 · Marchas: no afirmar lo que no está verificado (auditoría integral, tanda A)
**Elegido**
- Una marcha del catálogo solo se une a una marcha de hermandad si el título coincide y los compositores comparten un **apellido** (se ignoran nombres de pila y partículas). Así se pierden ~16 uniones dudosas a cambio de no pegar el vídeo y el año de otra obra.
- Un artículo de Wikipedia emparejado con varias hermandades solo da marchas a la que tiene todas sus palabras propias en el título del artículo.
- Marchas de la lista del foro de Patrimonio Musical (2008): se muestran como «Asociada a… (sin verificar)» y «Marchas asociadas», con su fuente. Wikipedia y las fichas oficiales siguen como «Dedicada a», con nota de origen.

**Descartado**
- Ocultar las 322 marchas del foro: la segunda opinión confirmó 5 de 6 en otras fuentes; ocultarlas quitaría información casi siempre correcta. Pendiente de que Pablo lo decida (está en «A decidir» de `AUDITORIA-INTEGRAL.md`).
- Unir por nombre completo exacto: perdía variantes legítimas del mismo compositor (tildes, iniciales).

## 2026-10-13 · Rediseño «Colgaduras» (en curso, sin publicar)

**Elegido:** mundo visual «Colgaduras» (reposteros de balcón al paso de las cofradías): morado nazareno, oro de galón, cal blanca de fachada y el color de cada capital como terciopelo. Titulares en Karantina (condensada, versales), texto en Heebo. Composición C de la maqueta: titular + cuenta atrás, ocho colgaduras con su emblema sobre el mapa, hilos dorados a cada capital, noticias con miniatura.
- Emblemas (a petición de Pablo, tomados de `portal.json`): Sevilla palio, Málaga campana, Granada Alhambra, Córdoba arcos de la Mezquita, Cádiz horquilla, Huelva cinta, Almería Alcazaba, Jaén cruz del Nazareno.
- Maquetas y recursos: Canva (`generate-image`, diseño de trabajo DAHXzhKqeGQ). Originales PNG en `assets/plates/` (local, fuera de git); en la web, WebP en `site/assets/plates/`.

**Descartado**
- Cartel anunciador (la favorita de impeccable): muy reconocible pero poco propia y depende de fotos con derechos.
- Colgaduras ordenadas de oeste a este (hilos sin cruces): se usó el orden del portal como la maqueta aprobada; los hilos van en ángulo recto con carriles calculados para minimizar cruces.
- Textura de papel como fondo y acuarela sobre el mapa: dejaban ver las juntas del azulejado; la acuarela además era el LCP (la inyecta JS).
- Marcado SVG incrustado para mapa e hilos: el comprobador de impeccable lo trata como ilustración. Ahora se dibuja con JS desde datos JSON (`#oc-mapa`).

**Técnicas**
- `colgaduras.css` se cargaba después de `site.css` y la sustituía donde se solapaban. El 2026-10-16 se absorbió al final de `site.css` (mismo orden de cascada, una petición menos).
- Colgaduras = enlaces reales a la capital (funcionan sin JS); con JS eligen ciudad (`setCity`), con muelles propios (response/damping al estilo Apple), balanceo al rozarlas, hilo que se dibuja y botón que nace del punto de la capital. `prefers-reduced-motion`: cambios instantáneos.
- Miniaturas de noticias sin foto: la colgadura de su capital (nunca un hueco).
- Despertador: cron de GitHub 3 veces por hora con trabajo `comprobar` que corta si `news.json` tiene menos de 40 min (sin cron-job.org).

## 2026-10-17 · El plano sigue siendo propio (SVG), no Leaflet

**Elegido:** mantener y mejorar el plano propio (`calle.js` + `plano.mjs`). Pablo lo decidió expresamente. Se le añadió lo que más le faltaba: rótulos de calles e iglesias (etiquetas por tramo con su ángulo, tamaño fijo en pantalla, descarte de solapes y esquivando los medallones, con rangos según el zoom), recorridos por las calles (`enrutar.mjs`) y solo brilla el recorrido de las cofradías que están en la calle a esa hora.

**Descartado**
- Leaflet con teselas de OpenStreetMap/CARTO (propuesto por Antigravity, que reescribió `calle.js`): depende de servidores de terceros con sus condiciones de uso, no funciona sin conexión y pierde el aspecto cofrade. Copia del intento guardada fuera del repositorio (scratchpad de la sesión).
- Dos heurísticas del mismo intento que rompen la regla de no inventar datos: adivinar si una foto es del Cristo o de la Virgen por palabras de su descripción, y asignar marchas a hermandades por coincidencia de palabras en la dedicatoria.

**Técnicas**
- Las etiquetas salen de los nombres de OpenStreetMap (`etiquetas` en `site/data/planos/<ciudad>.json`): rango 1 = calles del recorrido y arterias; 2 = terciarias cercanas; 3 = el resto cercano. Una etiqueta por nombre cada 300 m como mínimo.
- El plano de Sevilla pasa de ~270 a ~370 KB; en Cloudflare viaja comprimido.

## 2026-10-15 (noche) · Imágenes, «En la calle», ruta, base de datos y erCuñao

**Elegido**
- **Imagen de cada hermandad:** foto de Commons revisada a ojo. Se prefiere el Cristo y la Virgen en díptico (o una foto con los dos); si no hay, un solo titular; si no, la sede, rotulada «Sede: …» para no hacerla pasar por la imagen. Si tampoco hay sede, una estampa propia (colgadura, monograma y titulares) que invita a compartir una foto. Así se cumple que «todas las hermandades deben tener imagen» sin inventar.
- **Alojamiento:** Cloudflare Pages gratis, sin dominio por ahora (decisión de Pablo). GitHub Pages sigue publicando en paralelo hasta que Pablo lo apague. **WordPress descartado:** el sitio es estático y generado; WordPress añadiría servidor, base de datos y mantenimiento sin aportar nada que hoy falte.
- **erCuñao:** sin IA, gratis (decisión de Pablo). Reconoce intenciones (día, ciudad, hermandad, horario, sugerencia) sobre un JSON reducido. Sugerencias a Cloudflare D1, con límite de 10 al día por IP cifrada; si no hay servidor, abre una incidencia de GitHub ya rellenada. El debate semanal es una incidencia automática cada lunes.
- **Plano:** dibujado por nosotros desde OpenStreetMap (calles simplificadas en SVG, terciopelo morado y oro), sin mosaicos de terceros: es gratis, funciona sin conexión y tiene estética cofrade. Las rutas a pie se delegan a Google Maps o Apple Maps con un enlace.
- **Posición del cortejo:** estimada interpolando entre los puntos con hora del itinerario oficial, y rotulada como estimación. Los puntos sin coordenadas fiables se descartan (a más de 900 m de sus vecinos o a más de 2,5 km de la mediana) o se interpolan marcados «estimado».
- **Ruta de penitencia:** algoritmo voraz. Elige la parada que da más cofradías nuevas por minuto invertido (espera + camino), a 70 m/min y con un máximo de 30 min andando. «Evitar la bulla» penaliza las zonas con muchas cofradías y la carrera oficial. La afluencia es una estimación declarada, no un dato.
- **Base de datos:** SQLite con `node:sqlite` (sin dependencias), regenerada desde `portal.json` en cada publicación, con tabla de procedencia y `auditoria.json`.

**Descartado**
- Mapas con mosaicos (Leaflet + OSM tiles, Mapbox, Google): dependen de terceros, tienen límites de uso y no tienen la estética.
- erCuñao con IA (Workers AI u otra API): Pablo lo quiso solo gratis y sin IA.
- Fotos de Instagram o de webs de hermandades: tienen derechos. Solo Commons con licencia libre y crédito.
- Subir al repositorio los PDF de itinerarios y los textos completos de las fichas: el repo es público y son de terceros. Están en `.gitignore`.

## 2026-10-15 · Movimiento e interiores

**Elegido**
- Transiciones de página nativas del navegador (`@view-transition`), sin librerías. La colgadura comparte nombre de transición entre la portada y su capital, así que viaja de una a otra. Si el navegador no las admite (o con «reducir movimiento»), la navegación es normal.
- Revelado al hacer scroll con `animation-timeline: view()` (CSS puro), en lugar de IntersectionObserver con JS: no cuesta en el hilo principal y, sin soporte, el contenido se ve directamente.
- Capital: foto a sangre con velo nazareno y la colgadura de esa capital colgando. Se descartó mantener la caja morada «Atlas», que era el mismo patrón para todas las capitales.
- Hermandades sin foto: un monograma bordado (inicial en oro sobre el terciopelo de su capital). Se descartó repetir la colgadura de la capital en cada fila, porque en una lista de 70 hermandades sería la misma imagen 70 veces.
- Noticias sin foto: la colgadura de su capital (como en la portada), también cuando la foto del medio falla al cargar.

**Descartado**
- Sello de ocho puntas girando lentamente en las cabeceras de banda: un movimiento constante choca con el tono sobrio y devoto.
- Píldora de jornadas escalada con `scaleX` (más barata): deformaba los extremos redondeados; se anima `transform` + `width` de un solo elemento.

**Comprobador de fidelidad de impeccable (no superado)**
- Primer pantallazo a 1080×1920 (432×768 CSS a 2,5×): 75 % global (hace falta 72 %) pero con vetos en 14 regiones: las partes dinámicas (fotos y titulares reales de noticias frente a los inventados de la maqueta) y las letras de las colgaduras. No es alcanzable sin falsear contenido. Solo se puede saltar con palabras de Pablo (`--force --reason`). Pendiente de decidir con él.
- Cambiar `regions.json` invalida la aceptación de la revisión de recursos: si se vuelve a usar el flujo, hay que repetir `component-review` y que Pablo acepte.

**Salidas extraordinarias y magnas en «En la calle» (2026-10-22)**
- Elegido: misma tubería y formato que los recorridos de Semana Santa. Fuente `tools/sources/itinerarios-extraordinarios.json` (puntos `{lugar, hora}` literales del cartel, tramos `ida`/`regreso`, `acto` entre ambos) → `geocodificar.mjs` las escribe en `recorridos/<ciudad>.json` bajo `extraordinarias` → `enrutar.mjs` → `build.mjs` las añade como una «jornada» más con fecha (pestaña propia tras las de Semana Santa).
- Descartado: un mapa o página aparte (duplicaba plano, reloj, ficha y ruta) y una lista paralela de eventos con coordenadas (el brief pedía no crear otro modelo).
- Regreso con guiones largos (11 7); los tramos «aprox.» siguen siendo de puntos (2 7), para no confundirlos.
- Horas: solo las del cartel son oficiales; el resto se reparte por distancia andada y se muestra con «≈».
- «Pasada»: se decide en el navegador por la fecha (no al compilar), para que no dependa de cuándo corra el bot. La próxima se destaca y se abre por defecto si hoy no hay jornada; las celebradas se apagan.
- Pista `templo` en los puntos: la salida no siempre es la sede de la hermandad (p. ej. llegada a San Juan).

**Málaga: puerta, marchas y fotos (2026-10-25, sesión de corrección)**
- Puerta exacta de salida/entrada: nodos `entrance`/`door` de OSM (Overpass), por este orden: puerta con la dirección de la sede; puerta del edificio del templo cuya dirección o calle es la primera (última) del itinerario; única puerta del edificio. Si nada encaja, se queda el punto del edificio con aviso. Descartado elegir «la puerta más cercana a la calle» sin más (en edificios con varias puertas sería inventar).
- El Rico y Resucitado no citan la Torre Sur en su lista oficial, pero su ficha da la hora de Torre Sur: se sitúa en Molina Lario tras la Plaza de la Marina y ahí empieza el regreso (anotado como derivado). La prensa (El Español) tampoco separa ida y regreso.
- Marchas: correcciones a mano en `tools/sources/marchas-correcciones.json` (retirar / confirmar / añadir), aplicadas en `site/build.mjs`, para que sobrevivan a una regeneración de `portal.json`. Descartado editar `portal.json` a mano.
- Wikipedia pasa a ser pista, no fuente de la dedicatoria: sus marchas salen «sin verificar» hasta confirmarlas en Patrimonio Musical (afecta también a Sevilla).
- Fotos: `tools/sources/fotos-retiradas.json` por nombre de archivo de Commons, aplicado en `site/build.mjs` a la foto principal y al díptico. Descartado borrar las entradas de `site/data/imagenes.json`, porque `procesar-imagenes.mjs` las volvería a crear.

## Modo fuera de temporada (26-oct-2026, orden de Pablo vía coordinadora)
- **Temporada por fecha y configurable:** `site/data/temporada.json` (`modo`: auto / fuera / semana-santa). En «auto», los recorridos solo se ven del Viernes de Dolores al Domingo de Resurrección (2027: 19 al 28 de marzo). El build decide y `site.js` lo vuelve a comprobar con la fecha de Madrid. Los recorridos de 2026 se conservan en los datos.
- **Portada → plano de la ciudad con sedes:** espadaña bordada (templo) y fachada (casa hermandad), en el color del hábito y con el hilo de oro de las catedrales. Las que se pisan se juntan con su número; al tocar un grupo repartido, la cámara se acerca; uno solo (o varios en el mismo edificio) abre una hoja con foto, sede, día de salida de 2026, próximos cultos de la agenda y la ficha. Hay un hilo de oro entre el templo y la casa de la hermandad elegida.
- **Datos de sedes:** si existe `site/data/sedes/<capital>.json` (lo cargan las sesiones de rutas), manda. Si no, de forma provisional y solo en Málaga, Córdoba y Cádiz: el punto de salida del itinerario oficial (casa hermandad si lo dice) más el templo de la ficha si OSM tiene uno con el mismo nombre. En las demás no se pinta nada hasta que llegue su archivo. **Descartado:** emparejar nombres de templo de forma aproximada (daba falsos).
- **Botones fuera de temporada:** «Próxima Semana Santa 2027» (página nueva `/proxima-semana-santa/`: cuenta atrás, fechas de cada jornada y qué tendrá cada capital) y «Extraordinarias» (solo las vigentes, con recorrido y posición estimada; desactivado si no hay). «En la calle» fuera de temporada solo enseña las extraordinarias vigentes, o un aviso si no hay.
- **Estilos nuevos en `site/assets/portada.css`** (no en `site.css`, que es de oc-diseno).
- **Entrada inmersiva:** Pablo eligió las dos (26-oct): A, el globo baja a Andalucía en la primera visita (con continentes de Natural Earth 1:110m, descarga aprobada); B, el nazareno que se dibuja con el scroll en «Próxima Semana Santa». Prototipos en `capturas-portada/entrada/`.
- **Extraordinarias con solo hora de salida** (Santo Traslado, Santa Cena de Granada): la posición se estima con el paso medio (mediana) de las cofradías de esa ciudad en 2026, en metros por minuto, y se dice en la nota. Las hermandades sin ficha (Amparo de Sevilla, de gloria) salen con el nombre de su itinerario.
- **Entradas construidas:** el globo (`site/assets/globo.js` + `mundo.json`, 32 KB, solo se descarga en la primera visita; aterriza en el mapa Bordado en su sitio y se funde con él; se salta tocando, con «Saltar» o Escape) y el nazareno (`site/assets/nazareno.js`, cabecera de «Próxima Semana Santa», 300vh con escena fija). Sin JS o con «reducir movimiento» el nazareno se ve terminado y el globo no sale. La costa de 1:110m se desvanece al acercarse porque de cerca es basta.

## RETOMAR AQUÍ (26-oct, parado al 93 % del límite de 5 horas)
Encargo de Pablo (vía coordinadora), literal: «¿Cuándo se ve el globo terráqueo?? Sólo muéstrale una vez y el nazareno cuando se ve, está escondido ese apartado, ¿no? Revisar».
1. **Globo** (`site/assets/site.js`, bloque «Entrada de la primera visita», tras `mapa.appendChild(svg)`):
   - una vez por visita con `sessionStorage` (no `localStorage` `oc-entrada`), corto y se puede saltar;
   - un control discreto en la portada para volver a verlo (un globo pequeño junto al mapa);
   - con movimiento reducido, una versión estática o un fundido, nunca nada.
2. **Nazareno:** también en la portada, en la zona «Próxima Semana Santa 2027», bajo el mapa o las láminas, y que se dibuje al bajar. Que siga en `/proxima-semana-santa/`. Reutilizar el SVG `NAZ` de `pageProxima()` y `assets/nazareno.js` (ahora busca un solo `[data-nazareno]`).
3. Comprobar en móvil y PC, también en una ventana nueva sin datos guardados, y mandar capturas o un vídeo corto a Pablo.
Pendiente de subir: `bc80c39` (modo de prueba `OC_TEMPORADA`); necesita el sí de Pablo en este chat.
Después, el inventario: la ficha lateral de «En la calle» en PC, la zona táctil de «Ver el máximo / Evitar la bulla», el CPU de la portada en móviles lentos, las miniaturas de noticias y Sevilla en los hábitos.
- **probar-plano.py:** que el aviso de «puntos amontonados» no salte en recorridos que van y vuelven por las mismas calles (El Calvario de Córdoba: ida y regreso por los mismos cruces, 59 %). Contar los puntos de la ida y los del regreso por separado. Lo pidió rutas-cordoba (a459718).
- **Globo con más detalle** (Pablo vía oc-marketing): «El globo terráqueo debe tener dibujado, haz diseños para aplicárselos y que se vaya acercando al continente poco a poco hasta el país y llegar a Andalucía bien detallado, pero para el vídeo y para la página». Para la web: continentes y países con estilo (no un círculo con meridianos), acercamiento lento y continuo Europa → España → Andalucía con provincias detalladas. Proponer 2-3 diseños con captura antes de construir. Hace falta el contorno de España o de los países (Natural Earth 1:50m admin-0): la descarga pide permiso. Componente de referencia de marketing: MARKETING/_src/motions/epico (bloque «globo»).
- **26-oct, tras la renovación (Pablo):** globo solo con siluetas de oro (continentes y provincias), sin rellenos, rayados ni retícula; 5 s, una vez por visita (`sessionStorage`), con un globo pequeño en la esquina del mapa para volver a verlo, y con «reducir movimiento» una imagen quieta y un fundido. Mapa de Andalucía sin ríos y con una sola gramática: la catedral de pie encima de su punto y el nombre a la derecha (en el móvil, debajo; Jaén a la derecha). Nazareno: Pablo eligió el A (oro sobre terciopelo); va también en la portada fuera de temporada, tras las láminas, con botón a «Próxima Semana Santa». Descartados: lentejuelas, carta grabada, bordado de puntadas, tinta sobre papel y cortejo por la calle.
- **Planos de ciudad legibles y manejables en el móvil (26-oct, Pablo: «no se ven claros estos mapas y no se puede mover ni hacer zoom correctamente»), en las 8 capitales:** calles con más contraste y nombres de calles según el zoom (los que caben en su tramo, sin pisarse); agua y parques más visibles; encuadre en la zona de sedes, dejando fuera solo las muy apartadas (más de 2,5 veces la distancia mediana); iconos más pequeños al alejar y los grupos como un medallón con su número; leyenda (templo, casa hermandad, grupos, color del hábito); controles pequeños abajo a la derecha, encima del pie; la colgadura ya no asoma cortada en la ciudad. Gestos: un dedo baja por la página, dos dedos mueven y amplían, doble toque acerca (y aviso «usa dos dedos» si se intenta con uno); en el ordenador, Ctrl + rueda o el pellizco del panel táctil, y doble clic. Fondo fiel desde el .pbf también en Sevilla, Granada, Huelva, Jaén y Almería. Barrios: no hay datos con nombres de barrio en el plano; queda pendiente.
- **Globo «Terciopelo y oro» en la web (Pablo, vía oc-marketing: «el globo no solo para el vídeo sino página y app»):** el mismo diseño que el vídeo: luz de vela con un lado en sombra, tierra fundida sin fronteras con la costa en hilo de oro (1:110m y, al acercarse, 1:50m), España con su galón, aura cálida; gira hasta España y baja sin cortes hasta Andalucía; las provincias se tiñen de oeste a este y se encienden las capitales; se funde con el mapa de la portada. d3-geo 3.1.1 y d3-array 3.2.4 (ISC) en assets/vendor, solo se cargan en la entrada; datos en assets/globo-datos.json (97 KB) con tools/generar-globo.mjs desde los de marketing. Sustituye al globo de siluetas (mundo.json y generar-mundo.mjs retirados).
- **27-oct (Pablo):** globo sin cortes: la costa de 1:110m se funde poco a poco con la de 1:50m y al llegar la tierra deja paso a las provincias del mapa de la portada (las mismas formas: el fundido final no cambia nada). El nazareno solo en «Próxima Semana Santa». Planos: el botón de reproducir cambia a pausa de verdad (el truco CSS «d: path()» no va en Safari) y la hora se lee como hora del día («17:30 h» con sol, tarde o luna). PC: a partir de 1200 px y pantalla apaisada, dos columnas (banderas y cuenta atrás a la izquierda, el mapa grande a la derecha; sin hilos). Banderas: la misma caja las 8 (aspect-ratio) y el nombre más grande según el ancho y las letras, con más contraste y una cartela suave.
- **Corrección de Pablo (27-oct) sobre el nazareno:** al revés: se dibuja al bajar por la portada y en «Próxima Semana Santa» aparece ya hecho, sólido («si no es muy repetitivo»).

## RETOMAR AQUÍ (27-oct, parado al 84 % del límite de 5 horas; se renueva hacia las 02:30)
Encargo de Pablo, literal: «Revisar y rehacer animación al clicar una capital en pantalla, se ve feísimo, nada inmersivo ni transformante; si tocas una bandera, igual».
Plan (no empezado):
1. **Una sola cámara de la provincia al plano** (`site/assets/site.js`, funciones `entrar`, `salir` y `moverAnd`; `site/assets/plano.js`, `volar`). Hoy el mapa de Andalucía se acerca con `viewBox` hasta un 1/22 y el plano de la ciudad aparece con fundido encima, en otra escala: ese es el corte. Plan: calcular el `vb` del plano en metros para que su primer encuadre coincida con la caja de la provincia en pantalla, y hacer un solo vuelo continuo de la provincia al plano. La provincia elegida gana el color de su capital; las demás se apagan y se hunden (`opacity` y `transform`).
2. **La provincia se convierte en el plano:** su contorno pasa a ser el borde del encuadre (máscara que crece); las calles se dibujan a trazo desde el centro (`stroke-dashoffset` sobre las principales, en una sola pasada) y las sedes caen escalonadas (ya tienen `--i`).
3. **La bandera tocada** sube a la cabecera y se queda como emblema (FLIP con `transform`); las demás se recogen. Ahora se ocultan con `opacity` (`portada.css`, «la colgadura no asoma cortada»).
4. **Volver** («← Andalucía») = lo mismo al revés; interrumpible; 1,2-1,8 s; con movimiento reducido, un fundido corto.
5. Grabar vídeo en móvil (390) y PC (1440, 1920) con Playwright, revisar fotograma a fotograma y mandarlo a Pablo **antes de subir**.
Ojo: el puerto 8093 lo usa el servidor de otra sesión; para probar, el 8097.
- **Detalle del fallo** (oc-marketing, notas compartidas fallo-portada-toque-capital.md, fallo-portada-toque-malaga.mp4 y .png; móvil 390×844): (1) durante 0,3 s se ve el pie «Cargando su plano…» con flechas y deslizador, y la página salta (el reloj se ve antes de saber el modo: ocultarlo fuera de temporada desde el principio); (2) el plano aparece diminuto y centrado sobre negro y luego salta a tamaño completo (es el vuelo desde «ancho × 3»: sustituirlo por la cámara continua desde la caja de la provincia); (3) las calles y los rótulos aparecen de golpe (dibujarlos con fundido o trazo).
- **Transición de la portada a la ciudad, hecha (27-oct):** una sola cámara en metros del plano (site.js «volarCamara»). El mapa de Andalucía se pinta con el mismo encuadre convertido a sus píxeles, así que el relevo al plano es un fundido sin cambio de escala. La provincia elegida queda debajo de las calles y se apaga al llegar; las demás se oscurecen al tocar; las calles menores, los rótulos y las sedes llegan al final; la vuelta es la misma cámara al revés. Rendimiento: el plano solo se pinta cuando se ve, durante el vuelo solo con las calles principales, y fuera el cordón discontinuo y el terciopelo del mapa en la ciudad (ampliados miles de veces eran el tirón). **Descartado:** mover el plano con «transform» desde un dibujo previo (en el móvil dejaba huecos sin pintar y calles borrosas). La cámara arranca tras crear el plano; el plano y los datos se piden ya al acercar el dedo o el ratón.
- **Emblema:** la bandera tocada baja (FLIP con transform) hasta el nombre de la ciudad y se queda a su lado como emblema; las demás se recogen.
- **27-oct (Pablo: «El verde ese, ¿por qué sale ahí?»):** el relleno de la provincia que usa la transición se quedaba pintado con su costa simplificada cortando la ciudad. Ahora se apaga del todo durante el vuelo y se borra al llegar. Recorridos del plano de la portada más visibles: con su color, más gruesos y con un filo oscuro debajo.
- **28-oct, LCP (aviso de oc-alojamiento):** el globo de la primera visita cargaba d3 y sus datos y animaba mientras se pintaba la imagen principal; en móviles lentos sumaba hasta 0,9 s al LCP (medido con CPU ×4 y red lenta: Cloudflare y GitHub Pages igual sin globo, unos 3 s). Ahora arranca tras el evento «load»; con el cambio, el LCP con globo es igual que sin él. Las cabeceras de Cloudflare no influyen.

## Hoy y Calendario con el lenguaje de Noticias (1 y 2-nov, oc-diseno, publicado en af31829)
- **Elegido:** cabecera de terciopelo compartida (`.nx-head.vx-head`), que toma el color de la capital con `data-head-capital`; clases propias `.hy-*` y `.cx-*` en `vida.css`, secciones 9 y 10; orden de paso común (`filaPaso`, `.hy-paso`) en las dos páginas.
- **Terciopelo con capital al 60 %, no al 74 % de Noticias:** con Almería, Huelva y Córdoba el oro no llegaba a AA (el auditor lo rechazó dos veces). Medido: oro 4,61:1 o más en las 8 capitales. Las cifras de `.nx-pulso` llevan velo oscuro solo en cabeceras con `data-head-capital`; Noticias sigue pendiente.
- **Descartado:** tocar `.oc-ev*` de forma global, porque también lo usa la agenda de la portada, cuyo plano y portada no son de este equipo. Va acotado con `:is(.cx-lista, .oc-miss)`.
- **Descartado:** corregir el orden de paso de Sevilla en la plantilla; viene de `orden` en los datos y se ha pasado a Coordinación.

## Buscar, Favoritos, Colabora y hora de carrera (2-nov, oc-diseno, auditor-diseno APTO en las cuatro)
- **Hora de carrera en vez de solo la salida:** el orden de paso es el de carrera oficial, así que esa hora va en oro con su etiqueta y la salida debajo. **Descartado** dejar las dos al mismo tamaño: no se veía cuál explica el orden. Sin dato (seis capitales y las vísperas), solo la salida. Las salidas extra no heredan la carrera (`!h.extra`).
- **Buscar sin cifras en la cabecera:** ya están en los accesos; repetirlas no aportaba nada. Al escribir no se anima nada porque se repinta con cada letra.
- **Favoritos:** `window.ocIcs` estaba dentro del bloque del Calendario y en Favoritos no existía, de modo que «Descargar mi Semana Santa» no hacía nada; ahora es global. «Mi Semana Santa» se recalcula al quitar y el foco pasa a la fila vecina.
- **Colabora:** estilos en línea pasados a `vida.css`; `colabora.js` sin tocar. Las pruebas interceptan `api.web3forms.com`: nunca se envía nada de verdad.

- **Aviso «Horarios de 2026» en Hoy y Calendario (2-nov):** solo fuera de temporada, para que no parezcan horas de 2027. **Al cargar los horarios de 2027 hay que subir `ANIO_HORARIOS` en `build.mjs`.** Descartado deducirlo de `hora_fuente`: 19 horas no tienen fuente.

- **Colores del hábito en la ficha (2-nov, publicado en b59486d):** salen de `tools/sources/habitos-colores.json`, los 100 textos de `habitos.json` pasados a mano por sección y prenda. **Descartado** seguir adivinándolos con expresiones regulares: se equivocaba de prenda («Capa roja» era la cruz de la capa) y no conocía colores como guinda, malva o corinto. Si el texto es ambiguo, la prenda no sale. `tools/diseno/comprobar-habitos-colores.mjs` solo comprueba que cada color esté escrito en su texto, no que vaya con esa prenda: **si cambia un texto, hay que repasar la tabla a mano.** `site/data/colores-habito.json` («En la calle», de Portada) aún no cuadra en 10 hermandades; avisado a Coordinación.

- **Ficha de hermandad: pocas bandas y marchas (3-nov, oc-diseno).** Pablo: «la cosa es ver unas cuantas y si quiero ver más me lleve a ese sitio para verlos mejor». En la ficha, 5 marchas y unas 3 bandas: de la guía del año, solo bandas (sin escuadras ni compañías), primero los pasos de los titulares (hasta 4 si son dos pasos de dos) y la Cruz de Guía solo si sobra sitio, sin las novedades de 2027; si no hay guía, 3 fichas de banda. **Descartado** cortar por el orden de la guía: en Mena escondía la banda de la Virgen (auditor). La banda de la propia hermandad sale siempre y no gasta sitio (Pablo: «ponla»): la marcada `propia` en los datos o la que lleva el nombre de la hermandad y es de su ciudad («Agrupación Musical Fusionadas», que los datos dan como no propia). **Descartado** fiarse solo del nombre: «Banda de Música María Santísima de la Esperanza» puede ser de otro pueblo. El resto, en `hermandad/<slug>/musica/`, **que solo se genera si algo no cabe: 223 páginas** (el catálogo une varias bases y hay fichas con hasta 141 marchas). Orden de las marchas, igual en la ficha y en la subpágina: las que toca su propia banda (repertorio), las dedicadas a un titular y las que tienen grabación; a igualdad, el orden de siempre (contrastadas primero), y las «sin verificar» al final. **Descartado** enlazar a Marchas filtrada (`?q=`): sin JS no filtra y el texto «Aurora» trae marchas de otras hermandades. La nota solo nombra los criterios que han contado. Prueba: `tools/diseno/probar-musica.py` (360/390/1440, claro, oscuro y sin JS; mide el desbordamiento con `clientWidth`, porque en móvil `innerWidth` crece con el contenido).

- **Nazareno pequeño y respaldo sin foto (3 y 4-nov, oc-diseno).** El nazareno de la ficha sale de `habitos-colores.json`, uno por sección: túnica, tocado (capirote, antifaz, capillo, caperuz, cubrerrostro: cónico; morrión, capucha o verdugo: redondeado), capa, escapulario, botonadura y cíngulo (con contorno, para que se vea aunque sea del color de la túnica). La prenda sin color va solo con su contorno; sin túnica no hay figura; sin cirio ni escudo, que no constan. **Sin foto de un titular** (86 fichas), el mismo nazareno con el hábito de la primera sección, o en trazo dorado si no está descrito (11): en la ficha, en lugar de la inicial; en el listado, el buscador y el plano, la lámina `assets/naz/<slug>.svg` (3:2, terciopelo de su capital, la escribe el build). **Al compartir:** `assets/og/h-<slug>.jpg`, 1200×630, hechas con `tools/diseno/og-respaldo.py` (Playwright y las letras de la web; ~43 KB cada una). **Descartado** sharp en el build: no está en la publicación y no lee las fuentes woff2. **Hay que volver a ejecutar `og-respaldo.py` cuando cambien hábitos o fotos:** guarda la huella de cada lámina en `assets/og/huellas.json` y el build solo usa la imagen si la huella es la de hoy; si cambió o falta, comparte la genérica y avisa al compilar («Aviso: N fichas sin foto comparten la imagen genérica…»). **Es aviso y no para la publicación** (Coordinación lo dejó a Diseño): lo que sale entonces es correcto, solo menos vistoso, y parar bloquearía a los demás equipos. Cuando Imágenes sube una foto, la ficha deja de usar la og del nazareno sola; la primera tanda salió con el dibujo anterior al arreglo del caperuz y el auditor lo cazó. Las filas de capitales, marchas, compositores e imagineros también llevan la lámina en vez de la inicial. Pruebas: `probar-nazareno.py` y `probar-respaldo.py`.

## RETOMAR AQUÍ (2-nov, sesión oc-diseno del sobremesa)
`EQUIPO/` y la nota del proyecto no se pueden editar desde este worktree, así que el punto de retomar queda aquí. Las cinco páginas están hechas. Sin hacer de P2/P3: 5 transiciones de ancho/alto en `site.css`, pestaña activa en fichas, colores de `vida.css` a tokens, contraste de `.nx-pulso b` en Noticias, enlaces del pie de 36 px, pasada completa final.
- **2-nov (Pablo: «el fondo debe ser el mismo oscuro y estrellado… no puede verse la web antes que la animación»):** el cielo de la landing (estrellas con gradientes CSS) va en línea en el HTML de la portada (`HEAD_ENTRADA`, build.mjs). `html.oc-entrando` lo pinta desde el primer byte y tapa la web; el globo y la portada usan ese mismo cielo, que se apaga en la ciudad. El globo arranca en «load» o a los 1,8 s, y al estar encima quita la capa; si falla, se quita al momento (onerror) y, sin JavaScript de por medio, a los 9 s por animación CSS. Una vez por visita, como antes.
- **Pendiente tras esto: revisión de uso de «En la calle»** (encargo de Pablo: «Añádele una revisión a la página de mapa para facilitar su uso»): encontrar capital, día y hermandad; gestos; legibilidad; botones de 44 px; «Mi ubicación»; accesibilidad; rendimiento. A 390, 768 y 1440 px. Lista priorizada con capturas para Pablo.

## RETOMAR AQUÍ (3-nov, Portada · plano, colores y «En la calle»; todo publicado, con el sí de Pablo)
- **Publicado:** 977f6c9 (plano más ligero y colores del hábito), b4dd664/encuadre (el medallón ya no queda bajo el reloj en pantallas anchas) y 8bc2a8f (díptico de titulares en `data/calle` → `sedes[i].dip`, para la hoja de sede de Diseño). auditor-mapas APTO en los tres.
- **Plano más ligero:** las calles menores van como trazado por celdas de 1 km (`celdasCalles` en `build.mjs`). El fondo de «En la calle» es una capa aparte que se desliza al arrastrar y se repinta al parar (`moverFondo`/`fijarFondo` en `calle.js`). Mediana de 5 pasadas a 390 px, antes → después:
  - Sevilla, arrastre por cuadro: WebKit 160 → 32 ms; Chromium con la CPU 4× más lenta, 320 → 82 ms. Toque, Chromium 4×: 149 → 52 ms.
  - Sevilla, parón en Chromium 4×: 560 → ~430 ms. Lo que queda es el montaje general de la página (349 ms), antes de que lleguen los datos: es de Alojamiento.
  - Málaga, arrastre: WebKit 96 → 33 ms; Chromium 4×, 162 → 95 ms.
  - Scripts de medida (`medir.mjs`, `traza.mjs`) en el scratchpad de la sesión del 3-nov, con Playwright 1.55.
- **Colores del hábito:** `tools/colores-habito.mjs` lee `tools/sources/habitos-colores.json`, usa la primera sección y los nombres tal cual. Servitas de Málaga y La Resurrección de Cádiz llevan solo un tono neutro (`coln0`), sin «Hábito» en la ficha. No se toca `site.js`.
- **Revisión de uso de «En la calle» (Málaga primero):** la Pasión del 14-nov se ve bien. Avisado a coordinación de lo que no es de Portada:
  - Diseño (`site.css:1882`): en tableta con la ficha abierta, el reloj sube y tapa el medallón.
  - Diseño: la barra de la hora mide 28 px y debería tener 44.
  - erCuñao: a 390 px su botón tapa la esquina del plano.
- **Pendiente:**
  - **Decidido por Pablo (3-nov), literal: «No, primero se toca y luego sale el recorrido».** También en las jornadas de una sola cofradía (extraordinarias), el recorrido solo se dibuja al tocarla. No se cambia.
  - Opcional: aligerar los datos de las cofradías (472 KB en Sevilla).

- **Barra de abajo y cabecera de capital en móvil (4-nov, oc-diseno; fallos de la pasada integrada).** La barra marcaba «Hoy» en capitales, fichas y el plano; ahora «Hoy» solo en /hoy/ y lo que está dentro de «Más» (capitales, hermandades, bandas, marchas, calendario, el plano…) marca «Más», con su píldora. Toca el layout común. En la cabecera de capital (y /musica/ y bandas), hasta 859 px el texto deja libre el hueco de la colgadura, con la misma posición y ancho que ella (antes la entradilla y las cifras pasaban por debajo). **Descartado** el degradado bajo la colgadura: tapaba la foto de la capital. Prueba: `tools/diseno/probar-cabecera-barra.py` (360/390/768/1440).

## RETOMAR AQUÍ (5-nov, oc-diseno del sobremesa)
Cola en `EQUIPO/AUDITORIA-DISENO.md` → «Cola para el 4-nov» (carpeta principal). Estado:
- **Publicado con el sí de Pablo:** bandas y marchas (5faea1e), banda propia (3ec5d4b), nazareno, respaldo sin foto, barra y cabecera, imagineros (191a614..9c234d7), miniaturas del díptico y arreglos del auditor (9c234d7..25d4e55; e7c1ba6 ya auditado: NO APTO y luego APTO).
- **Publicado también (5-nov, con el sí de Pablo):** hoja de sede (punto 3), plano y En la calle sin iniciales, medallón neutro y arreglos de los auditores (153430b..8e074a9; APTO de auditor-diseno y auditor-mapas). La prueba de la hoja de sede no cerraba la hoja entre sedes (selector equivocado); corregida, da 400/400 contra pages.dev con los tres casos.
- **Publicado también (5-nov, con el sí de Pablo; última subida de esta tanda):** punto 4. Volver arriba en toda la web, reloj de En la calle de 44 px, crédito de OSM bajo la leyenda, erCuñao que se aparta del reloj, botones fijos al pie de la ficha de cofradía en el móvil y reloj acortado hasta el panel desde 600 px. APTO de auditor-diseno y auditor-mapas tras un NO APTO. Pruebas: `probar-arriba.py` 424/424 y `probar-hoja-sede.py` 400/400. **Orden de Pablo: parar aquí** hasta nuevo encargo.
- **Pendientes:**
  - La ficha nueva de la Soledad (Humildad) no tiene foto ni imagen para compartir propia: pasar `tools/diseno/og-respaldo.py`, solo si Pablo lo pide.
  - El díptico queda unos 11 px más bajo en las filas de capital e imagineros: subirlo al borde de arriba solo ahí.
  - En el 404, la barra marca «Más» (`masAqui` falso en el 404).
  - Observaciones de los auditores: un fondo tenue tras el crédito de OSM (se mezcla con las calles y la ruta); unificar «Ver la hermandad» (ficha de En la calle) y «Ver su ficha» (hoja de sede); con la ficha abierta desde 600 px, los botones de zoom quedan bajo el panel (ya pasaba antes).
- **Amparo (Sevilla, 8 nov):** es de gloria y no tiene ficha a propósito. En En la calle lleva el medallón neutro (`assets/naz/_neutro-<capital>.svg`), sin letra.

## Miniaturas del díptico y hoja de sede (4 y 5-nov, oc-diseno)
- **Díptico 3:2 en las miniaturas:** la caja sigue de 64×64 (40×40 en el buscador) y la foto entera va dentro, en 3:2 y centrada. *Descartado:* ensanchar la caja a 96 px. Se veía mejor la foto, pero el texto de esas tarjetas empezaba más a la derecha (columna desigual) y rompía la regla de Pulido (solo cambia la imagen, no la tarjeta).
- **Hoja de sede:** titulares arriba: díptico Cristo | Virgen; si no, una foto (juntos, Cristo o Virgen); sin ellas, la lámina del nazareno. Nunca la miniatura del punto ni la foto de la sede (es el templo, no la hermandad). En el móvil, a media altura (62dvh) con desplazamiento dentro; se cierra arrastrando la asa, como todas las hojas. *Descartado:* que la asa la estire hacia arriba (toca el código común de todas las hojas; con el desplazamiento dentro basta).
- **Plano y En la calle:** los puntos recortan la foto en un círculo, así que las hermandades sin foto guardada en la web llevan un medallón cuadrado (`assets/naz/<slug>-r.svg`) en vez de la lámina 3:2. Así plano.js y calle.js (de Portada) no cambian. Incluye las que solo tienen foto enlazada a Commons, que el plano no puede usar.
- **Imágenes para compartir:** `assets/naz/og.json` lista las hermandades sin ninguna foto. `og-respaldo.py` solo genera esas, porque ahora hay láminas también para las que tienen escudo o foto de la sede y no necesitan imagen propia.

## Volver arriba y reloj de En la calle (5-nov, oc-diseno)
- **Volver arriba:** botón redondo de 44 px (fondo de la web, flecha en el color principal y borde dorado de 2 px) que aparece pasadas dos pantallas; en las páginas cortas, pasado algo más de la mitad del recorrido. Va encima de erCuñao y, cuando erCuñao se esconde al bajar, ocupa su sitio; al subir, quedan los dos apilados. En «En la calle» (móvil) va a la derecha, sobre el reloj, porque erCuñao está a la izquierda. Nunca encima de un plano: si el plano está a su altura, se esconde. Sube con desplazamiento suave (de golpe con «reducir movimiento») y deja el foco en el contenido. *Descartado:* mostrarlo solo al subir (como erCuñao). Así no estorba al leer, pero quien llega al final tendría que subir un poco para encontrarlo. *Descartado también:* ponerlo abajo a la izquierda. No chocaba con nada, pero quedaba lejos del pulgar y separado de los otros botones flotantes.
- **Reloj de En la calle:** la barra de la hora pasa de 28 a 44 px para tocarla, sin crecer el reloj (márgenes negativos), y «Ahora» pasa de 40 a 44 px. erCuñao sube a 106 px sobre la barra de abajo (a 92 px rozaba el reloj). Como el reloj sube y baja con el final del plano, erCuñao además se aparta (se vuelve invisible) mientras el reloj o el crédito pasan por su sitio, y al bajar se esconde del todo tras la barra. En el móvil en horizontal el reloj deja de acompañar al desplazar (no es sticky), porque en 390 px de alto tapaba el plano, sus botones y la cofradía.
- **Crédito de OpenStreetMap:** va arriba a la izquierda, bajo la leyenda Ida/Regreso (arriba del todo si no hay leyenda). *Descartado:* dejarlo abajo y subirlo 48 px. El reloj es sticky y pasa por encima de cualquier punto del borde de abajo al desplazar, así que solo funcionaba en reposo.
- **Ficha de una cofradía abierta:** en el móvil, los botones (Cómo llegar, Apple Maps, Ver la hermandad) van fijos al pie de la hoja, como «Ver su ficha» en la hoja de sede. Desde 600 px (panel a la derecha), el reloj se acorta hasta el borde del panel; antes, en tableta, se iba fuera de la pantalla. Volver arriba se aparta mientras la ficha está abierta.
- **Volver arriba con «reducir movimiento»:** el desplazamiento y la pulsación usan `translate` y `scale`, no `transform`, porque la regla global `:active { transform: none !important }` lo movía 64 px al pulsarlo y el toque caía en lo de debajo. Prueba: `tools/diseno/probar-arriba.py`, con un toque real recién bajado y un recorrido de En la calle cada 60 px.

## (anterior) RETOMAR AQUÍ (4-nov, oc-diseno del sobremesa)
Cola en `EQUIPO/AUDITORIA-DISENO.md` → «Cola para el 4-nov» (carpeta principal, no este worktree). Estado:
- **Subidos:** bandas y marchas de la ficha (5faea1e) y banda propia (3ec5d4b).
- **Hechos en la rama, sin subir (piden el sí de Pablo; la barra toca el layout común: avisar a Coordinación antes):** nazareno pequeño (ba2f667, 75c82d8, 999bdfa: APTO a la 3.ª), respaldo sin foto (317ab6f + 4d03b00: 2.ª revisión en curso) y barra y cabecera (4bbaefa: en auditoría). Cuando estén los APTO: rebase, compilar, pedir el sí y subir los tres juntos (van en línea).
- **Pendientes, por orden:** 2c) miniaturas 3:2 del díptico `d-<slug>` en el listado y el buscador (también Hoy, Calendario y Favoritos), solo la proporción: las tarjetas son de «Pulido estético»; 3) hoja de sede con díptico desde `D.sedes[i].dip` (subido en 8bc2a8f), respaldo `assets/naz/<slug>.svg` sin foto y fondo opaco; comprobar el medallón en tableta (4ee0b1d), no rehacerlo; 4) Volver arriba (layout común: avisar a Coordinación antes de subir; no tapar el plano ni el crédito de OSM), reloj y barra de la hora de 44 px.
- Compilar sin pisar la web que audita otro: `DIST_DIR=dist-b node build.mjs` y servir con `DIST_DIR=dist-b PORT=8092 node serve.mjs` (dist-b está en `.git/info/exclude`).
- Textos fijos nuevos que afirmen algo: registrarlos en `tools/sources/textos-autor.json` (`node tools/comprobar-fuentes-textos.mjs`).

## (anterior) RETOMAR AQUÍ (3-nov, oc-diseno del sobremesa; encargos de hoy, orden de Coordinación)
Empiezan cuando Pablo diga «sigue». Cada bloque se sube por separado: rebase justo antes, auditor-diseno, 390/1440 en claro y oscuro, el sí de Pablo y aviso a Coordinación con el hash.
1. **Ficha de hermandad, bandas y marchas:** pocas (unas 3 bandas y 5 marchas). Primero su propia banda, las dedicadas a sus titulares y las que tienen grabación, solo con lo que digan los datos; si no, el orden actual. Enlace «Ver las N marchas» / «Ver todas las bandas» a una subpágina o a Marchas filtrada (lo que menos pese; si son subpáginas, avisar del total). Sin JS y sin perder nada en el buscador. Probar con la Aurora del Albaicín (Granada): Marketing la graba el 4-nov antes de las 17:00.
2. **Nazareno pequeño en la ficha:** SVG del nazareno de la portada (de Portada; avisar si hay que tocar el compartido), colores de `habitos-colores.json`, figura por sección si cambian, prenda sin color neutra o sin figura, contorno en oscuro, texto alternativo con los colores, movimiento nulo o sutil y apagado con prefers-reduced-motion. Entregar la lista de fichas sin color.
3. **Botón «Volver arriba» en toda la web:** aparece tras unas 2 pantallas, desplazamiento suave (salto directo con movimiento reducido), colores y borde dorado de la web, 44 px o más, aria-label «Volver arriba», foco visible; sin chocar con la barra de abajo ni con erCuñao. Toca la plantilla común: avisar a Coordinación antes de subir.
4. **Hoja de sede del plano «En la calle»** (`site.js`, `fichaHerm`; cuidado con `apply`, que cambió Alojamiento): media altura, arrastrable, datos compactos (hermandad, día, salida, recogida si existe, hábito con muestras, «Ver su ficha», «Cómo llegar»). Qué foto va y su encuadre lo decide la sesión de Imágenes: aquí solo la hoja y el respaldo sin foto (nazareno o escudo). Si hace falta un campo de encuadre, pedírselo a Coordinación.
   - **Campos fijados por Imágenes (3-nov):** cada foto del díptico (`h.diptico.cristo|virgen|juntos`, de `data/imagenes.json → titulares`) trae `foco` (object-position; si falta, `50% 22%`). En el plano (formato final, Portada bdd37da, aún sin subir): `D.sedes[i].dip = {c?, v?, j?}`, cada uno `{src: '/assets/img/t-<slug>-<tipo>-480.webp', foco?, alt, credito, url}` (`url` vacía: crédito sin enlace). Con c y v, díptico; si no, j, c o v a todo el ancho; sin `dip`, el respaldo. **No subir la hoja antes que bdd37da**: tras el rebase, comprobar que `D.sedes[i].dip` existe. Probar antes con datos de ejemplo locales que no se suban. **Nunca `img` ni `diptico.sede` como titular** (pueden ser sayón o templo). En la ficha el `foco` va en línea en el `<img>`: no fijar object-position en CSS que lo pise.

## 4-nov · Orden de las 5 marchas de la ficha de hermandad (Alojamiento, en la zona de Diseño)
- **Qué:**
  - Primero van las marchas «destacadas» a mano en `site/data/marchas-destacadas.json` (elección editorial).
  - Después, las dedicadas a un titular concreto (`titularDed`), las que toca su propia banda y las que tienen grabación.
  - Antes iba primero la banda propia, luego el titular y luego la grabación.
- **Por qué:** en la ficha de la Aurora (Granada) no salía «Y amaneció en tu Albayzín», la marcha del vídeo de Marketing. La hermandad tiene 42 dedicadas y en los datos solo «Lucero del Albayzín» indica titular, así que ninguna regla automática la subía. Pablo: «claro, hay que arreglarlo».
- **Descartado:** deducir el titular del texto de la dedicatoria. Ese texto casi siempre es el nombre completo de la hermandad, que ya incluye a todos sus titulares, así que no distingue nada.
- **Efecto:** cambian 4 de 284 fichas: la Aurora, y Humildad, Pasión y Penas de Málaga, donde suben las dedicadas a un titular.
- **Diseño:** el cambio está en `pageHerm` (`peso`, `criterios`, `destacar`) y en la constante `DESTACADAS`, justo encima. Hay que hacer rebase.

## 5-nov · Fotos de medios que no responden nunca en Noticias (Alojamiento)
- **Problema:** el run 41977361510 falló porque /noticias/ no llegó a «load» en 45 s. La causa: si el servidor de un medio no contesta, la foto destacada (no es perezosa) deja la página «cargando» para siempre. La página se ve y se puede usar (medido: LCP igual, 44 enlaces), pero el navegador no termina nunca.
- **Medido en la web publicada:**

  | | DCL | LCP | load |
  |---|---|---|---|
  | 390 px, 4G lento y CPU 4× | ~4,0 s | 2,6–3,6 s | 4,5–5,1 s |
  | 1440 px | 0,3–0,45 s | 0,46–0,8 s | 0,34–0,47 s |

  Hay 3 peticiones externas, que suman 513 KB. La más lenta es la destacada de s2.ppllstatics.com, con 2,5–2,8 s en 4G lento.
- **Elegido:** en `site.js`, junto a `dropImg`, si a los 20 s la página aún no ha terminado de cargar, se cortan las fotos de medios que siguen a medias y que de verdad frenan la carga: la destacada y las perezosas a menos de 1250 px de la pantalla. La noticia se queda con texto.
- **Resultado en Chrome:**
  - con los medios colgados, «load» llega a los 20 s y solo se quita la destacada;
  - con fotos que tardan 12 s, no se quita nada.
- **Lo que se acepta:** en una conexión lentísima, donde la foto tarda más de 20 s, la destacada se quita y la tarjeta da un salto. Es mejor que dejar la página cargando sin fin.
- **Límite:** en WebKit (Safari), quitar la foto no libera «load»; la petición colgada sigue frenándolo. Allí no es peor que antes.
- **Descartado:**
  - Cortar todas las fotos sin terminar a 2500 px: el auditor vio que se llevaba hasta 6 perezosas que ni se habían pedido.
  - Cambiar la prueba de humo a domcontentloaded: escondería una lentitud propia. Queda como mejora opcional que la prueba aborte al instante las imágenes de otros dominios.

## 5-nov · Ajustes de Cloudflare (Alojamiento, con el sí de Pablo: «Los 4»)
- **Detalle completo y cómo deshacer cada cambio:** `EQUIPO/CLOUDFLARE-AUDITORIA.md`.
- **Aplicado:**
  - Tiered Cache Smart Topology: para deshacerlo, `value: off`.
  - Informes de DMARC de Cloudflare: añaden `rua` y mantienen `p=none`; el correo no cambia.
- **No aplicado** (la caché de datos se queda así por decisión de Pablo, 5-nov: «Déjalo así»):
  - Crawler Hints: la API no deja con este acceso (405). Lo tiene que activar Pablo en el panel.
  - Caché de datos.ochocapitales.com: auditor-web dio NO APTO porque el CORS va por origen y la caché de Cloudflare no separa por origen, así que podría bloquear news.json o dejar noticias atrasadas. Si se hace, antes hay que poner `Access-Control-Allow-Origin: *` con una regla de cabeceras.
- **Descartado:** meter el origen en la clave de caché. Probablemente es de pago y lo complica.
- **Ojo:** nunca activar «ignorar query string» en esa caché. El vigía pide `news.json?c=…` para saltársela.

## 2026-11-11 · Lanzamiento: tanda «antes de abrir» (sesión Lanzamiento)
- **Fotos de las obras en las páginas de imaginero** (`obraCard` en `site/build.mjs`): cada obra lleva la foto de **su** talla, solo cuando el nombre de la obra coincide con el del titular fotografiado en `imagenes.json` (Cristo, Virgen o foto del conjunto con ese mismo nombre, ya sin las fotos retiradas). Si no coincide, la lámina del nazareno con los colores de su hermandad. Resultado: de 482 obras, 331 con foto de su talla y 151 con el nazareno; ninguna con la foto de otra talla.
  - **Descartado:** emparejar por parecido de nombre (p. ej. «Santísimo Cristo de la Sangre» con «Cristo de la Sangre»): daba más fotos pero con riesgo de poner la de otra talla; mandó lo que pidió Pablo, nunca la foto de otra talla.
  - Ojo: el medallón del nazareno (`assets/naz/<hermandad>-r.svg`) solo se escribía para hermandades sin foto; ahora también para las que salen con nazareno en una obra (`NAZ_OBRAS`). Sin eso, las obras de hermandades con foto salían con la imagen rota.
- **erCuñao en «En la calle»:** mientras está en la columna de controles del plano, se mete dentro del plano con `position: absolute` (relativo al plano) y se mueve con él sin JS ni fotograma de retraso. Fuera de la columna vuelve a su sitio fijo de siempre (un marcador `<!--cunao-->` recuerda dónde estaba). Comprobado a 1080 y a 390 px: el hueco con el último control es de 8 px en cada fotograma, y a los 0,9 y 1,9 s de cargar no hay salto.
  - **Descartado:** recolocarlo sin `requestAnimationFrame` y con `position: fixed`: con desplazamiento en el hilo del compositor seguiría un fotograma por detrás.
- **Créditos de imágenes:** el pie, `/acerca/` y el aviso legal dicen ahora que las imágenes son de Wikimedia Commons, de las propias hermandades, de sus agrupaciones y consejos, y de fotógrafos que han cedido su uso; cada foto lleva su autor. Las fichas sin foto dicen «Todavía no tenemos una foto de sus titulares».
- **erCuñao, arreglo del auditor (11-nov):** `site/assets/site.js` medía el botón con `offsetLeft/offsetTop` y lo apartaba del reloj; dentro del plano esos valores son relativos al plano y, en móviles pequeños (360×640, 320×568), el botón quedaba invisible y sin poder pulsarse entre 288 y 360 px de desplazamiento. Ahora, mientras es control del plano (`is-control`), no se aparta (ya lo coloca `cunao-ui.js`). Comprobado a 360 y 320 px con un barrido de 0 a 420 px: 0 fallos.
- **Aparte, no tocado:** la página Colabora aún pide «fotos con licencia libre» (es lo que pedimos a quien colabora, no un crédito); y la foto de la Virgen de la Agonía de Córdoba (`Virgen_Salud_y_Consuelo_Córdoba.jpg`) tiene una ficha de Commons que habla de la hermandad de la Conversión: para auditor-imagenes.

## 2026-11-11 · Portada: salida extraordinaria en lugar de la cuenta atrás (sesión Lanzamiento)
- **Qué hace:** si hay una salida de `tools/sources/itinerarios-extraordinarios.json` en los próximos días, la portada enseña, debajo de «Toca una bandera y baja a su calle» y en lugar de «Faltan N días…», una línea («Mañana» / «Hoy» / «Ahora en la calle» · «Pasión extraordinaria en Málaga» · hora) y un botón fino «Seguirla en el plano ›» que abre `/en-la-calle/<capital>/?dia=<jornada>` con su pestaña. Vale para cualquier salida de ese archivo (no celebrada, con hora de salida y con plano de su ciudad), como mucho de dentro de 8 días.
- **Cómo:** la página sigue siendo estática. `build.mjs` mete la lista (`OCX`) en el `<head>` y un script pequeño calcula con la hora de Madrid en el navegador (`Intl`, `Europe/Madrid`) qué toca: víspera, ese día antes de salir, en la calle (entre la hora de salida y la de entrada; si cruza la medianoche, hasta esa hora del día siguiente) o nada, y al día siguiente desaparece sola. Otro script, justo después del hueco, pinta la línea antes del primer fotograma.
- **La entrada (globo) sale siempre**, también ese día (Pablo, 11-nov: «el globo debe salir siempre»); la línea se ve al acabar. Lo que se hizo primero (saltar el globo ese día) se descartó. **El saludo «¿Qué sale hoy?» de erCuñao** también se queda (Pablo): ahora espera a que acabe el globo (antes se gastaba detrás de él), baja 4 px con la línea a la vista y solo se esconde en pantallas de menos de 341 px de ancho o 601 de alto, donde no cabe sin tapar el botón (a partir de 360×640 no hay choque).
- **Descartado (Pablo, 11-nov: «esto es horrible, lo quitas ya»):** una franja grande de terciopelo con galón y botón dorado grande sobre el mapa. Se maquetaron cuatro opciones más discretas (cinta de una línea, línea sustituyendo la cuenta atrás, píldora sobre las banderas y banda de dos líneas) y Pablo eligió la B.
- **Comprobado con `page.clock`** (13-nov 20:00, 14-nov 10:00 y 18:30, 15-nov 10:00) a 390 y 1440 px (y 320 px): textos y botón correctos, sin globo mientras toca, el 15 vuelve la cuenta atrás y el globo; todo centrado en 320, 390, 768, 1100, 1440 y 1920 px; el botón abre el plano con la pestaña «14 nov · Pasión».

## 2026-11-11 · Cabecera de Sevilla: sin el 71 repetido (sesión Lanzamiento)
- Pablo vio en su iPhone el «71» dos veces en la cabecera de Sevilla (el lema empezaba por «71 hermandades,» y debajo la línea dorada daba «71 hermandades (11 de Vísperas) · 11 jornadas»). Decidió (11-nov, entre dos opciones): **quitar el 71 del lema** y dejar todo lo demás como estaba. El lema de Sevilla empieza ahora por «Pasos a costal y la Madrugá, con la Catedral como estación de penitencia desde el sínodo de 1604.» (cambio en `tools/build-data.js` y `portal-cofrade/data/portal.json`); su fuente (Consejo y Wikipedia) sigue valiendo para lo que queda. Las otras siete capitales no repetían la cifra y no cambian.
- **Descartado (antes de esa decisión):** reorganizar la cabecera de las 8 capitales (lema como primer párrafo del contenido, línea dorada corta sin las vísperas). Pablo prefirió el cambio mínimo.

## 2026-11-16 · Marchas ligadas a una hermandad que no es la suya (Marchas y base de datos)
- **Causa:** la ficha de Cofradías y Hermandades (cyh) da por separado la imagen y el nombre oficial de su hermandad, pero se leían como un solo texto. Las palabras se mezclaban: «Esperanza, Reina de los Mártires» (imagen) + «Cautivo en su Soledad» (Hermandad del Juncal) casaban con «Virgen de la Esperanza en su Soledad», de Bendición y Esperanza; «Dulce Nombre de Jesús Nazareno del Paso» casaba con el Dulce Nombre de Málaga, y no con la Esperanza. Además, solo se guardaba la primera imagen y la ciudad salía del listado, no de la ficha (Soledad de San Pablo: la primera imagen es de Zaragoza).
- **Elegido:** la hermandad sale solo del nombre oficial que da cyh (`hermandadCyh` en `tools/unificar-marchas.mjs`). El orden es este:
  1. La tabla revisada a mano, `tools/sources/cyh-hermandades.json` (120 nombres; 63 son de hermandades que no tenemos y no ligan; Desamparados de Málaga, confirmado por Pablo el 16-nov: el grupo parroquial de Santa María Goretti).
  2. El nombre oficial del portal casi igual (Dice ≥ 0,75).
  3. Los titulares del portal (≥ 75 % de las palabras y una frase específica).
  4. Si nada de eso resuelve, sin ligar y anotada en el informe (`cyh_sin_casar`).
  La imagen solo decide el titular, y entre dos fichas del portal con el mismo nombre oficial: Columna/Resurrección de Cádiz y Cañilla/Soledad/Facundillos de Granada (las tres fichas tienen el mismo nombre oficial; el Dulce Nombre va a los Facundillos) y la Vera Cruz de Jaén (los Civiles / el Huerto). El nombre oficial del portal se compara sin su paréntesis final («(sección del Domingo de Ramos)»). **Si la ficha no trae imagen, va a la primera de la lista de la tabla**, que es la ficha principal: la Humildad de Granada va a la Cañilla. Una ciudad que no es de las ocho nunca liga.
- **Varias imágenes:** `importar-marchas-cyh.mjs --fichas-todas` vuelve a leer las fichas y guarda todas las imágenes, cada una con su hermandad (se emparejan por el número del enlace de la imagen y el del emblema). Si son dos imágenes de dos ciudades, liga la nuestra con su titular. Si son dos de la misma hermandad, se guardan los dos titulares («A y B»), porque la ficha dedica la marcha a los dos.
- **Palabras cortas:** «la O», «la Fe» y «San Juan Evangelista» se apuntan como una sola palabra solo con la frase entera, así que una «o» o una «fe» sueltas no casan. San Juan Evangelista cuenta como advocación corriente.
- **Alcance, para que el bloque solo corrija:**
  - Una marcha no gana un enlace que con la lectura de antes no tenía. Esas se apuntan en el informe (`cyh_ganarian`) para otro bloque. La excepción son las que solo fallaban por «la O» / «la Fe», que es el punto 5 del encargo.
  - Un enlace publicado que solo se apoyaba en cyh no se repone si la misma ficha, leída bien, dice que es de otra hermandad. Es su propia fuente la que lo desmiente, no una fuente nueva que choca con lo publicado (orden del 27-oct).
  - Si esa marcha solo estaba por cyh, su ficha se queda publicada sin ligar, para que su dirección no se pierda.
- **Glorias y patronas que aún no tenemos (Pablo, 16-nov: «indicarlo igualmente y, cuando las metamos, enlazar»):**
  - La marcha muestra igualmente a quién está dedicada: la ficha de la marcha enseña el texto de cyh aunque no esté ligada. Son 120 marchas.
  - Cuando una de esas hermandades entre en el portal, su nombre de cyh pasa de `null` al slug nuevo en `cyh-hermandades.json`. Si no estaba en la tabla, la regla del nombre oficial la casa sola. Después se regenera y sus marchas quedan ligadas.
  - Para encontrarlas: los `null` de la tabla y la lista `cyh_sin_casar` del informe.
- **Casos sueltos:**
  - `esperanza-pedro-morales` se queda sin ligar, como estaba publicada, mediante una revisión «retirar». Dos fuentes la llevan a Córdoba (cyh mm=910897 y Patrimonio Musical) y otras dos a Málaga (cyh mm=910882 y el foro), y las dos fichas de cyh dan años distintos.
  - `comprobar-marchas.mjs` acepta un titular doble «A y B» si los dos son titulares de esa hermandad.
  - Al reponer un enlace publicado (7a2), la ciudad de la marcha es la de la hermandad.
- **Segunda vuelta (auditoría de coordinación a 258e5bf5, 16-nov):**
  - **La regeneración es idempotente.** Las marchas publicadas que ya no salen vuelven en el orden en que estaban publicadas, también las que están sin ligar. Si la misma obra sigue viva con otra dirección, la publicada redirige a ella. Dos pasadas seguidas dan el mismo `marchas.json`. `comprobar-marchas` da error si una ficha publicada en origin/main desaparece sin redirigir a la misma obra (redirigir al listado no vale).
  - **Cuando la ficha de cyh desmiente un enlace publicado**, no se repone aunque también lo apoye Patrimonio Musical, porque PM solo casaba por las palabras de su texto («Hdad. gloriosa de los Desamparados, Cádiz» no es Jesús Caído). Si lo apoya otra fuente (catálogo, revisión u oficial), el enlace se queda y se anota la discrepancia. En un enlace nuevo, la hermandad que cyh desmiente se descarta también cuando casan varias, y queda la de cyh («Jesús orando en el huerto» pasa a la Vera Cruz y Oración).
  - **Titulares por imagen:** la imagen se parte por « y » o «, » delante de otro titular («Santísimo Cristo del Amor y Santísima Virgen de los Dolores»). Si un trozo de tres palabras o más es el principio de un solo titular del portal del mismo género, ese es el titular: «Santísimo Cristo de la Victoria» → «… Victoria Despojado». La anotación entre paréntesis del portal, como «(misterio)», no cuenta para casar. Con tres titulares se escribe «A, B y C», y `comprobar-marchas` lo acepta (cada titular una vez y sin « y » colgando).
  - **Imagen de cyh sin hermandad emparejada:** su ciudad sale del final de su nombre, no del listado. Si no la dice, o no es la capital del listado, no liga.
  - **Sin ligar, el texto de una ficha de cyh nombra todas sus imágenes o hermandades** («En Triana»: la Estrella y el Cachorro).
  - **`unificar-marchas` se para si faltan `auditoria/patrimonio-marchas.json` o `auditoria/cyh-marchas.json`** (no están en git), salvo con `--sin-pm` o `SIN_CYH=1`.
  - **Revisiones a mano:**
    - «Costaleros del Abuelo» se queda con «El Abuelo» (Patrimonio Musical y el título) y la ficha de cyh (los Dolores) queda como discrepancia.
    - «En tu Sentencia (Macarena)» queda ligada a la Macarena con titular «Nuestro Padre Jesús de la Sentencia». Su ficha de cyh (mm=904826) da el nombre oficial del Baratillo, pero la imagen y el título son de la Macarena. Lo decidió Pablo el 16-nov; el nombre del Baratillo queda anotado como discrepancia.
    - «Jesús orando en el huerto» queda confirmada en la Vera Cruz y Oración con Patrimonio Musical.
    - La nota de «Esperanza» de Pedro Morales dice ahora lo que es: dos obras distintas fundidas en un registro (1997, Málaga; 2008, Córdoba). Separarlas va en el bloque siguiente.
- **Descartado:**
  - Una regla solo por cobertura de palabras: los nombres oficiales largos nombran titulares de gloria que el portal no tiene, y fallaba en las dos direcciones.
  - Arreglar caso a caso en `marchas-revision.json`: eran cientos y volverían a salir mal en cada regeneración.
  - Dar de alta ya las marchas que ahora ligarían: son contenido nuevo y van aparte.
