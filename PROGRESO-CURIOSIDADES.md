# Progreso · Curiosidades, símbolos y leyendas

Órdenes: `ORDENES-CURIOSIDADES.md` (carpeta original, fuera de git). Decisiones: `DECISIONS.md` (2026-10-25).
Rama: `claude/curiosidades-cee85c` (worktree propio). **No subir a `main` sin el sí expreso de Pablo.**

## Cómo se trabaja
1. Investigar un lote (encargo en el scratchpad de la sesión; copia del brief más abajo, en «Criterios»).
2. `node tools/curiosidades/importar.mjs lote.json` → escribe `tools/sources/curiosidades/<capital>.json` y la cita de prueba en `_evidencias.json` (local).
3. `node tools/curiosidades/comprobar.mjs <capital>` → fuente viva, cita presente, sin copia de 8 palabras.
4. `node site/build.mjs` (avisa de las descartadas) y comprobar a 390 y 1440 px.

## Criterios
- Tipos: `simbolo` (propio de la hermandad), `leyenda` (redactada como tradición), `suceso` (con fecha).
- Fuentes: web oficial → agrupación/consejo → prensa → Wikipedia solo como pista.
- Texto con palabras propias, 2-4 frases; `resumen` de una frase para la portada en las `destacada`.

## Estado (2026-10-25, 23:10: pausa ordenada por Pablo por el límite de 5 horas)
| Paso | Estado |
|---|---|
| Modelo de datos y web (ficha, `/curiosidades/`, glosario, curiosidad del día) | hecho; visto a 1440 px (ficha de Zamarrilla, listado, glosario) |
| Glosario | 33 símbolos con fuente (`glosario.json`) |
| Lote Málaga (53) | **hecho**: 119 curiosidades, comprobadas contra su fuente con `comprobar.mjs` (2 PDF cotejados a mano). 1 pendiente sin publicar (`verdad-y-sagrario-virgen-filipina`: el Inquirer da 403). Sin nada: Luz y Mar, Dolores de Churriana, Dolores del Puerto de la Torre, Desamparados, Medinaceli (Martiricos) (no hay fuente) |
| Lote Sevilla (72) | **lote 4 de 5 importado** (38 curiosidades, 14 hermandades) **sin pasar aún `comprobar.mjs`**. Lotes 1, 2, 3 y 5: los subagentes recibieron la orden de guardar lo que tuvieran; mirar si existen `curio-sevilla-{1,2,3,5}.json` en el scratchpad de la sesión y, si no, relanzarlos con `tools/curiosidades/ENCARGO-INVESTIGACION.md` |
| Otras 6 capitales | pendiente |
| Crítica de diseño (`impeccable`, `design:ux-copy`) | pendiente |
| Revisión de 15 al azar por subagente | pendiente |
| Subida a `main` | pendiente del sí de Pablo |

## Punto exacto para retomar
1. Listado `/curiosidades/`: a 1440 px sale en la rejilla de 3 columnas de los directorios y los textos largos quedan apretados. Cambio pensado (no aplicado): en `site/assets/site.css`, antes de `.oc-curiosidades-lista .oc-curiosidad.is-fila`, añadir `.oc-entries.oc-curiosidades-lista { grid-template-columns: minmax(0, 1fr); max-width: 820px; }`.
2. Integrar los lotes 1, 2, 3 y 5 de Sevilla (o relanzarlos). Listas: `node -e` que reparte `D.hermandades` de Sevilla en 5 por `i % 5` (mismo criterio que Málaga en 4). Luego `node tools/curiosidades/comprobar.mjs sevilla` y corregir lo que marque (copias de 8 palabras: reescribir; nombres propios: `copia_ok` en `_evidencias.json`; fuentes que no responden: cotejar a mano y poner `revisado`, o marcar `pendiente`).
3. Otras 6 capitales con el mismo encargo (Granada, Córdoba, Cádiz, Huelva, Almería, Jaén; la guía de Huelva trae hábitos y estrenos).
4. Crítica de diseño y textos, revisión de 15 al azar, comprobación a 390 px, avisar a Pablo y pedir su sí para subir.
- Servidor de prueba de esta rama: `.claude/launch.json` → «curiosidades» (puerto libre que asigne el panel).
