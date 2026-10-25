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

## Estado
| Paso | Estado |
|---|---|
| Modelo de datos y web (ficha, `/curiosidades/`, glosario, curiosidad del día) | hecho, a falta de datos y crítica de diseño |
| Lote Málaga (53) | investigando |
| Lote Sevilla (72) | pendiente |
| Otras 6 capitales | pendiente |
| Crítica de diseño (`impeccable`, `design:ux-copy`) | pendiente |
| Revisión de 15 al azar por subagente | pendiente |
| Subida a `main` | pendiente del sí de Pablo |

## Punto exacto para retomar
(se rellena si hay que parar)
