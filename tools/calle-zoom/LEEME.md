# La calle de cada capital a la que vuela la portada

Al tocar «Fechas y qué traerá cada capital», la cámara cae desde la órbita sobre una capital, con el recorrido de una cofradía encendido, y entra en una calle suya (`site/assets/vuelo.js`). Casas, calles y recorridos son los de la web (`site/assets/ciudad3d/` y los planos: OpenStreetMap).

- `node busca.mjs [capital]`: tramos rectos y estrechos de los recorridos publicados, para elegir calle.
- `node hornea.mjs`: las elegidas, a `site/assets/vuelo/<capital>.bin` (muros, tejados, farolas y recorrido, en metros desde el último nazareno). La lista de calles está dentro. `ciudad.mjs` lee las ciudades en 3D.
- La fachada (Blender desde Python): en una carpeta con `fachada.py`, `../nazareno/mat.py` y `tex/` («white_plaster_rough_01», «rough_linen», «velour_velvet» y «cobblestone_floor_08», de Poly Haven, CC0), `python3 fachada.py fl.png 1536 64 luz` y `python3 fachada.py fm.png 1536 8 mascara`; después, `python3 texturas.py CARPETA`.
- Los nazarenos: `tools/nazareno/`.
- La primera foto de «Próxima Semana Santa», una por capital: `node tools/generar-llegada.cjs CARPETA` y `python3 tools/calle-zoom/llegada.py CARPETA`. Hay que repetirlas si cambia cualquiera de los anteriores.

La capital es la que se haya elegido en la web; si no hay ninguna, una distinta cada vez (`QUE_CALLE`, en `site/vela.mjs`).
