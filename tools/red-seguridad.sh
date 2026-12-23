#!/usr/bin/env bash
# Ocho Capitales · red de seguridad antes de publicar (GitHub Actions; también en local con Git Bash).
# Si cualquier comprobación falla, sale con error y el flujo NO publica: se queda la versión anterior.
#   1. Datos: marchas (tools/comprobar-marchas.mjs) y origen único de portal.json (tools/comprobar-origen.mjs), 0 errores;
#      que las fichas de cada capital cuadren con su cifra oficial, con los cortejos de otra hermandad y las fichas sin hermandad
#      (sin_hermandad) apuntados con su motivo y su fuente (tools/comprobar-cuadre-hermandades.mjs, tools/sources/cuadre-hermandades.json);
#      y que cada texto de autor tenga su fuente registrada (tools/comprobar-fuentes-textos.mjs). Y que ningún
#      recorrido vaya y vuelva por el mismo sitio sin motivo ni rodee la Catedral por fuera (tools/itinerarios/revisar-trazados.mjs),
#      ni que las horas pongan al paso por delante de su cruz de guía (tools/itinerarios/revisar-cruz.mjs),
#      ni en los datos ni en lo publicado.
#   2. Enlaces internos rotos en la web generada (tools/comprobar-enlaces.mjs), y que cada ficha lleve a su apartado de fuentes
#      en «Fuentes y metodología», con alguna fuente dentro (tools/comprobar-fuentes-fichas.mjs).
#   3. Límites de Cloudflare Pages: menos de 20.000 archivos (aviso desde 18.000) y ninguno de más de 25 MiB.
#   3a. Paquete de la app (/app/v1/): cada archivo del manifiesto existe, su sha256 y sus bytes coinciden y JSON.parse no falla
#       (tools/comprobar-app-v1.mjs). En la raíz del dominio, si falta el manifiesto, también falla. Y de la segunda entrega: que
#       estén sus seis archivos, que solo las marchas, sus fuentes y su buscador sean «perezoso», que las marchas no citen ni enlacen
#       ninguna partitura y que buscar.json no lleve noticias. Y que agenda.json empiece ayer (hora de Madrid; anteayer, si la
#       compilación cruzó la medianoche) y lleve los mismos actos que /calendario/ desde ahí, tal como los enseña; y las fuentes de
#       hora y de carrera de hermandades.json, solo las que la ficha enseña como tales (en el paquete y en «Fuentes y metodología»).
#   3b. erCuñao: la batería de preguntas reales (site/scripts/probar-cunao.mjs) contesta con datos del portal, sin fallos.
#   3c. Juegos: cada pregunta generada tiene una sola respuesta buena y es cierta según portal.json (site/scripts/probar-juegos.mjs).
#   4. Prueba de humo con un navegador de verdad (tools/prueba-humo.mjs), servida en local.
# Uso: bash tools/red-seguridad.sh <carpeta de la web> <base, «/» o «/ocho-capitales/»>
# Necesita Playwright en PLAYWRIGHT_DIR (el flujo lo instala aparte) o en el proyecto.
set -uo pipefail
DIST="${1:-site/dist}"; BASE="${2:-/}"; PUERTO="${PUERTO:-8080}"
export MSYS_NO_PATHCONV=1
fallo=0
paso() { echo "::group::$1"; }
fin() { if [ "$1" -ne 0 ]; then echo "::error::Red de seguridad: falla «$2»"; fallo=1; fi; echo "::endgroup::"; }

paso "Datos: marchas";            node tools/comprobar-marchas.mjs;                 fin $? "comprobar-marchas"
paso "Datos: origen de portal";   node tools/comprobar-origen.mjs;                  fin $? "comprobar-origen"
paso "Cuadre de hermandades";   node tools/comprobar-cuadre-hermandades.mjs;     fin $? "cuadre de hermandades"
paso "Fuentes de los textos";    node tools/comprobar-fuentes-textos.mjs;          fin $? "fuentes de los textos"
paso "Trazados de los recorridos"; node tools/itinerarios/revisar-trazados.mjs;   fin $? "trazados de los recorridos"
paso "Orden del cortejo";       node tools/itinerarios/revisar-cruz.mjs --web "$DIST";       fin $? "el paso, por delante de su cruz de guía"
paso "Filtro de las noticias";     node tools/probar-filtro-noticias.mjs;            fin $? "filtro de las noticias"
paso "Enlaces internos";          node tools/comprobar-enlaces.mjs "$DIST" "$BASE"; fin $? "enlaces internos"
paso "Fuentes de las fichas";   node tools/comprobar-fuentes-fichas.mjs "$DIST" "$BASE"; fin $? "fuentes de las fichas"
paso "Límites de Cloudflare";     node site/despliegue.mjs "$DIST";                 fin $? "límites de archivos"
paso "Paquete de la app";         node tools/comprobar-app-v1.mjs "$DIST" "$BASE";  fin $? "paquete de la app (/app/v1/)"
paso "erCuñao: batería";        node site/scripts/probar-cunao.mjs;               fin $? "erCuñao (preguntas)"
paso "Juegos: batería";        node site/scripts/probar-juegos.mjs;              fin $? "juegos (una sola respuesta buena y cierta)"

if [ -n "${SIN_HUMO:-}" ]; then echo "Prueba de humo omitida (cada página redirige al dominio)"; else
paso "Prueba de humo"
# site/serve.mjs sirve site/<DIST_DIR> con la misma base que tendrá publicada
DIST_DIR="$(basename "$DIST")" BASE_PATH="$BASE" PORT="$PUERTO" node site/serve.mjs > /dev/null 2>&1 &
SERVIDOR=$!
curl -s -o /dev/null --retry 30 --retry-connrefused --retry-delay 1 "http://localhost:$PUERTO$BASE"
node tools/prueba-humo.mjs "http://localhost:$PUERTO$BASE"; r=$?
kill "$SERVIDOR" 2>/dev/null
fin $r "prueba de humo"
fi

if [ "$fallo" -ne 0 ]; then echo "::error::La web NO se publica: se queda la versión anterior. Mira arriba qué ha fallado."; exit 1; fi
echo "Red de seguridad: todo en orden"
