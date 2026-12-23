# De los PNG de tools/generar-llegada.cjs a site/assets/img/: calle-<capital>-m (1650 px), -m-900 y -pc (2640 px), en WebP.
# Uso: python3 tools/calle-zoom/llegada.py CARPETA
import glob, os, sys
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site', 'assets', 'img')
for f in sorted(glob.glob(os.path.join(sys.argv[1], 'calle-*-*.png'))):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB')
    im.save(os.path.join(D, n + '.webp'), quality=66, method=6)
    if n.endswith('-m'): im.resize((900, round(im.height * 900 / im.width)), Image.LANCZOS).save(os.path.join(D, n + '-900.webp'), quality=72, method=6)
