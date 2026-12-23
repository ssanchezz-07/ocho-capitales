# las tres figuras en una sola lámina: la primera, grande; las otras dos, a media resolución, a su derecha
import sys
from PIL import Image
a,b,c,o=sys.argv[1:]; A,B,C=map(Image.open,(a,b,c)); w,h=A.size; L=Image.new('RGBA',(w+w//2,h)); L.paste(A,(0,0)); L.paste(B,(w,0)); L.paste(C,(w,h//2)); L.save(o,quality=86,method=6)
