# python3 junta.py n4.png n7.png n11.png nazarenos.webp: las tres figuras en una lámina, la primera al doble de tamaño (es la que queda delante)
import sys
from PIL import Image
a, b, c = [Image.open(n) for n in sys.argv[1:4]]; w, h = a.size
L = Image.new('RGBA', (w + w // 2, h)); L.paste(a, (0, 0)); L.paste(b, (w, 0)); L.paste(c, (w, h // 2)); L.save(sys.argv[4], quality=84, method=6)
