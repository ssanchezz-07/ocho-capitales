# Una fachada andaluza de noche, alumbrada desde la calle por velas: cuatro tramos de 3,2 m y tres plantas de 3,5. Sale la luz ya hecha (RGB)
# y qué es pared (A), para que el vuelo la tiña de cada color. Las casas de verdad la repiten a su medida.
import bpy,math,random,os,sys
from mathutils import Vector as V
sys.path.insert(0,os.getcwd()); import mat
out,px,mu,que=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
random.seed(3); bpy.ops.wm.read_factory_settings(use_empty=True); D=bpy.data; sc=bpy.context.scene
W,HP,NT,NP=3.2,3.5,4,3; AW,AH=W*NT,HP*NP
def malla(n,vs,fs,m):
    me=D.meshes.new(n); me.from_pydata(vs,[],fs); o=D.objects.new(n,me); sc.collection.objects.link(o); o.data.materials.append(m); return o
def caja(x0,x1,y0,y1,z0,z1,m,bis=.008):   # y negativo: hacia la calle
    v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; o=malla('c',v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m)
    if bis: b=o.modifiers.new('b','BEVEL'); b.width=bis; b.segments=2
    return o
def cil(a,b,r,m,n=8):
    a,b=V(a),V(b); d=b-a; bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,vertices=n,location=(a+b)/2); o=bpy.context.object; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); o.data.materials.append(m); return o
mask=que=='mascara'
def emi(n,c,f):
    m=D.materials.new(n); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*c,1); e.inputs[1].default_value=f; o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0]); return m
if mask:
    PARED=emi('p',(1,1,1),1); N=emi('n',(0,0,0),1); PIEDRA=MADERA=HIERRO=VID=CORT=HOJA=FLOR=PERS=N
else:
    PARED,nt,b=mat.tex('pared','white_plaster_rough_01',.33,(.80,.78,.74),.9,1,disp=.006)
    PIEDRA,nt,b=mat.tex('piedra','stone_pavers',.8,(.62,.50,.36),.85,.4,disp=.003)
    MADERA,nt,b=mat.base('madera',(.085,.040,.020),.5); HIERRO,nt,b=mat.base('hierro',(.012,.012,.014),.45); PERS,nt,b=mat.base('persiana',(.05,.085,.055),.6)
    VID,nt,b=mat.base('vidrio',(.010,.012,.018),.08); CORT=emi('luz',(1,.50,.17),.34); HOJA,nt,b=mat.base('hoja',(.05,.11,.03),.6); FLOR,nt,b=mat.base('flor',(.42,.03,.05),.6)
# pared con huecos: tiras alrededor de cada vano
VAN=[]   # x0,x1,z0,z1,tipo
def vano(t,p,w,z0,z1,tipo): c=(t+.5)*W; VAN.append((c-w/2,c+w/2,p*HP+z0,p*HP+z1,tipo,p,t))
vano(0,0,1.55,0,2.75,'porton'); vano(1,0,1.15,.95,2.65,'reja'); vano(2,0,1.10,0,2.55,'puerta'); vano(3,0,1.25,.85,2.70,'reja')
for t in range(4):
    vano(t,1,1.12,.10,2.55,'balcon' if t in(0,1,3) else 'cierro'); vano(t,2,.98,.10 if t in(1,2) else .85,2.35,'balcon' if t in(1,2) else 'ventana')
xs=sorted({0,AW,*[v[0] for v in VAN],*[v[1] for v in VAN]}); zs=sorted({0,AH,*[v[2] for v in VAN],*[v[3] for v in VAN]})
for i in range(len(xs)-1):
    for j in range(len(zs)-1):
        cx,cz=(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2
        if any(a<cx<b and c<cz<d for a,b,c,d,*_ in VAN): continue
        malla('m',[(xs[i],0,zs[j]),(xs[i+1],0,zs[j]),(xs[i+1],0,zs[j+1]),(xs[i],0,zs[j+1])],[(0,1,2,3)],PARED)
for x0,x1,z0,z1,tipo,p,t in VAN:
    f=.26   # hondura del vano
    for q in([(x0,0,z0),(x0,f,z0),(x0,f,z1),(x0,0,z1)],[(x1,0,z0),(x1,0,z1),(x1,f,z1),(x1,f,z0)],[(x0,0,z1),(x0,f,z1),(x1,f,z1),(x1,0,z1)],[(x0,0,z0),(x1,0,z0),(x1,f,z0),(x0,f,z0)]): malla('j',q,[(0,1,2,3)],PARED)
    r=.15 # recercado
    if tipo!='cierro' or 1:
        for a,b,c,d in((x0-r,x0,z0,z1),(x1,x1+r,z0,z1),(x0-r,x1+r,z1,z1+r)): caja(a,b,-.035,.02,c,d,PIEDRA,.01)
    if tipo in('porton','puerta'):
        caja(x0,x1,f-.05,f,z0,z1,MADERA); n=2
        for k in range(n):
            a=x0+(x1-x0)*k/n+.05; b=x0+(x1-x0)*(k+1)/n-.05; zc=z0+.12
            for h in(.62,.62,.72): caja(a+.05,b-.05,f-.085,f-.04,zc,min(z1-.06,zc+h),MADERA,.02); zc+=h+.1
        caja((x0+x1)/2-.02,(x0+x1)/2+.02,f-.09,f-.04,z0,z1,MADERA); bpy.ops.mesh.primitive_uv_sphere_add(radius=.035,location=((x0+x1)/2-.1,f-.12,z0+1.2)); bpy.context.object.data.materials.append(PIEDRA if not mask else N)
        caja(x0-.2,x1+.2,-.16,.05,z0-.02,z0+.10,PIEDRA)
        continue
    luz=(t*7+p*5)%4==1
    malla('v',[(x0,f-.02,z0),(x1,f-.02,z0),(x1,f-.02,z1),(x0,f-.02,z1)],[(0,1,2,3)],CORT if luz and not mask else VID)
    for a in(x0+.03,(x0+x1)/2,x1-.03): caja(a-.028,a+.028,f-.07,f-.02,z0,z1,MADERA)
    for z in(z0+.03,z0+(z1-z0)*.36,z0+(z1-z0)*.70,z1-.03): caja(x0,x1,f-.065,f-.02,z-.02,z+.02,MADERA)
    if not luz and (t+p)%2: # persiana de tablillas a medio echar
        z=z1
        while z>z0+(z1-z0)*(.25+.3*((t*3+p)%3)): z-=.045; o=caja(x0+.02,x1-.02,f-.13,f-.10,z,z+.036,PERS,.004)
    if tipo=='reja':
        y=-.16; caja(x0-.18,x1+.18,-.22,.02,z0-.16,z0-.06,PIEDRA); caja(x0-.18,x1+.18,-.22,.02,z1+.12,z1+.2,PIEDRA)
        k=x0-.10
        while k<=x1+.101: cil((k,y,z0-.06),(k,y,z1+.12),.009,HIERRO,6); k+=(x1-x0+.2)/11
        for z in(z0+.12,z0+.75,z1-.1): caja(x0-.11,x1+.11,y-.008,y+.008,z-.014,z+.014,HIERRO,0)
    hay=set(D.objects)
    if tipo in('balcon','cierro'):
        y=-.55 if p==1 else -.38; a,b=x0-.30,x1+.30; caja(a,b,y,.02,z0-.17,z0-.05,PIEDRA,.02); caja(a+.05,b-.05,y+.06,.02,z0-.24,z0-.17,PIEDRA,.02)
        zt=z0+.95; pts=[(a+.03,.0),(a+.03,y+.03),(b-.03,y+.03),(b-.03,.0)]
        for (u0,w0),(u1,w1) in zip(pts,pts[1:]):
            L=math.hypot(u1-u0,w1-w0); n=max(2,round(L/.105))
            for k in range(n+1): u=u0+(u1-u0)*k/n; w=w0+(w1-w0)*k/n; cil((u,w,z0-.05),(u,w,zt),.0075,HIERRO,6)
            for z in(z0+.03,zt-.12,zt): cil((u0,w0,z),(u1,w1,z),.013,HIERRO,6)
        if tipo=='balcon' and t!=0:
            for k in range(3):
                mx=a+.2+(b-a-.4)*k/2; bpy.ops.mesh.primitive_cone_add(vertices=14,radius1=.07,radius2=.10,depth=.16,location=(mx,y-.06,z0+.62)); bpy.context.object.data.materials.append(PIEDRA)
                for _ in range(34): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.02,.045),location=(mx+random.gauss(0,.09),y-.08+random.gauss(0,.05),z0+.72+random.gauss(-.02,.08))); bpy.context.object.data.materials.append(FLOR if random.random()<.3 else HOJA)
        if tipo=='cierro':  # mirador de hierro y cristal
            for k in range(6): u=a+.03+(b-a-.06)*k/5; cil((u,y+.03,zt),(u,y+.03,z1+.12),.012,HIERRO,6)
            for z in(z0+1.5,z1+.1): cil((a,y+.03,z),(b,y+.03,z),.016,HIERRO,6)
            caja(a-.04,b+.04,y-.04,.02,z1+.12,z1+.22,PIEDRA,.02)
    if tipo=='balcon':
        for o in set(D.objects)-hay: o.visible_camera=False
# zócalo, impostas y cornisa
ZOC=N if mask else mat.tex('zoc','white_plaster_rough_01',.5,(.30,.17,.085),.8,1,disp=.004)[0]
for a,c in((0,VAN[0][0]-.15),(VAN[0][1]+.15,VAN[2][0]-.15),(VAN[2][1]+.15,AW)): caja(a,c,-.03,.02,-.05,.78,ZOC,.01)
caja(-.1,AW+.1,-.07,.02,HP-.13,HP-.02,PIEDRA,.015); caja(-.1,AW+.1,-.05,.02,2*HP-.12,2*HP-.03,PIEDRA,.015)
for k,(y,z0,z1) in enumerate(((-.08,AH-.42,AH-.32),(-.16,AH-.32,AH-.20),(-.27,AH-.20,AH-.04))): caja(-.1,AW+.1,y,.02,z0,z1,PIEDRA,.015)
if not mask:
    suelo=malla('s',[(-6,-9,-.02),(AW+6,-9,-.02),(AW+6,.02,-.02),(-6,.02,-.02)],[(0,1,2,3)],mat.base('suelo',(.10,.085,.075),.5)[0])
    w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.030,.036,.085,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
    def tira(y,z,ly,e,c=(1,.56,.24)): 
        l=D.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=AW+8; l.size_y=ly; l.energy=e; l.color=c; o=D.objects.new('l',l); o.location=(AW/2,y,z); o.rotation_euler=(math.radians(100),0,0); sc.collection.objects.link(o)
    tira(-.75,.30,.25,60); tira(-2.4,1.35,.3,170)      # las velas al pie de la pared y los cirios de la fila
c=D.cameras.new('c'); co=D.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; c.type='ORTHO'; c.ortho_scale=max(AW,AH); co.location=(AW/2,-8,AH/2); co.rotation_euler=(math.pi/2,0,0)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=mu; cy.use_adaptive_sampling=True; cy.use_denoising=not mask; cy.max_bounces=4; cy.sample_clamp_indirect=3
sc.render.resolution_x=px; sc.render.resolution_y=round(px*AH/AW); sc.view_settings.view_transform='Standard' if mask else 'AgX'; sc.view_settings.look='None' if mask else 'AgX - Medium High Contrast'; sc.view_settings.exposure=float(os.environ.get('EXP','0.6')) if not mask else 0
sc.render.image_settings.file_format='PNG'; sc.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
