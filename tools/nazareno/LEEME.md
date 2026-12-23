# Los nazarenos de la calle

Hechos en Blender desde Python (`pip install bpy`). Dan `site/assets/img/nazarenos.webp`, la lámina con tres figuras de cuerpo entero que `assets/vuelo.js` pone en dos filas por la calle.

1. En una carpeta de trabajo, los cuatro programas de esta y `tex/`, con los mapas Diffuse, Displacement y Rough (2K, JPG) de «rough_linen» y «velour_velvet», de Poly Haven (CC0).
2. `python3 figura.py 4`, y lo mismo con 7 y 11: modela cada figura y deja caer la tela (un minuto) → `figura4.blend`…
3. La luz de las velas de la calle y la de su cirio, sobre fondo transparente. Dice dónde queda la boca del cirio: es `NAZ` en `vuelo.js`.
   - `python3 pinta.py n4.png 2048 32 .16 4`
   - `python3 pinta.py n7.png 1024 32 -.12 7`
   - `python3 pinta.py n11.png 1024 32 .34 11`
4. `python3 junta.py n4.png n7.png n11.png nazarenos.webp` (necesita Pillow), y repetir las fotos de llegada (`tools/calle-zoom/LEEME.md`).
