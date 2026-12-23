# Los nazarenos de «Enciende la vela»

Hechos en Blender desde Python (`pip install bpy`). Dan `site/assets/img/nazareno.webp`, la lámina con tres figuras que `assets/vela-mar.js` pone entre las velas.

1. En una carpeta de trabajo, los cuatro programas de esta y `tex/`, con los mapas Diffuse, Displacement y Rough (2K, JPG) de «rough_linen» y «velour_velvet», de Poly Haven (CC0).
2. `python3 figura.py 4`, y lo mismo con 7 y 11: modela cada figura y deja caer la tela (un minuto) → `figura4.blend`…
3. La luz del mar de velas y la de su cirio, sobre fondo transparente. Dice dónde queda la boca del cirio: es `NAZ` en `vela-mar.js`.
   - `python3 pinta.py n4.png 2048 128 .16 4`
   - `python3 pinta.py n7.png 1024 96 -.12 7`
   - `python3 pinta.py n11.png 1024 96 .34 11`
4. `python3 junta.py n4.png n7.png n11.png nazareno.webp` (necesita Pillow), y repetir `tools/generar-llegada.cjs`.
