# las tres figuras en una sola lámina: la primera, grande; las otras dos, a media resolución, a su derecha. Lo de más abajo queda bajo el
# suelo y no se ve: se quita, para que una no asome por el borde de la otra al reducirse
import sys
from PIL import Image
a,b,c,o=sys.argv[1:]; A,B,C=map(Image.open,(a,b,c)); w,h=A.size
for i in(A,B,C): i.paste((0,0,0,0),(0,round(i.height*.89),i.width,i.height))
L=Image.new('RGBA',(w+w//2,h)); L.paste(A,(0,0)); L.paste(B,(w,0)); L.paste(C,(w,h//2)); L.save(o,quality=86,method=6)
