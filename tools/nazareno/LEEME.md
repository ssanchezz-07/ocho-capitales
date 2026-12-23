# El nazareno de «Enciende la vela»

Hecho en Blender desde Python (`pip install bpy`). Da `site/assets/img/nazareno.webp`, la lámina que `assets/vela-mar.js` pone entre las velas.

1. En una carpeta de trabajo, `tex/` con los mapas Diffuse, Displacement, Rough y nor_gl (2K, JPG) de «rough_linen» y «velour_velvet», de Poly Haven (CC0).
2. `python3 figura.py`: modela la figura y deja caer la tela (un minuto) → `figura.blend`.
3. `python3 pinta.py nazareno.png 2048 160 .16 a`: la luz del mar de velas y la de su cirio, sobre fondo transparente. Dice dónde queda la boca del cirio: es `NAZ` en `vela-mar.js`.
4. A WebP con calidad 86, y repetir `tools/generar-llegada.cjs`.
