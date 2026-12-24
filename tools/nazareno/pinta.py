import bpy,sys,os,math
from mathutils import Vector as V, Matrix as Mx
sys.path.insert(0,os.getcwd()); import mat
out,px,mu,giro,var=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
bpy.ops.wm.open_mainfile(filepath='figura'+var+'.blend'); D=bpy.data; sc=bpy.context.scene; M=mat.todos(); MM=dict(mano1='guante',mano2='guante',cuerpo='piel')
T=Mx.Rotation(giro,4,'Z')@Mx.Diagonal((-1,1,1,1))
P=['tunica','antifaz','mano1','mano2','cirio','cingulo']
for n in P: o=D.objects[n]; o.data.materials.clear(); o.data.materials.append(M[MM.get(n,n)]); o.matrix_world=T
b=next(n for n in M['antifaz'].node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.036,.017,.105,1); b.inputs['Sheen Weight'].default_value=.35; b.inputs['Sheen Tint'].default_value=(.45,.38,.80,1)
# el mar de velas: luz cálida que viene de todo el horizonte y de abajo; arriba, la noche
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; L=nt.links; bg=nt.nodes['Background']
g=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'],sp.inputs[0]); r=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; mp.inputs[2].default_value=1; L.new(sp.outputs[2],mp.inputs[0]); L.new(mp.outputs[0],r.inputs[0])
e=r.color_ramp.elements; e[0].position=0; e[0].color=(.05,.022,.010,1); e[1].position=1; e[1].color=(.020,.024,.060,1)
for p,c in((.46,(.16,.075,.03,1)),(.52,(.30,.15,.065,1)),(.62,(.035,.028,.05,1))): q=e.new(p); q.color=c
def tira(x,y,z,lx,ly,w,rx,ry):
    a=D.lights.new('a','AREA'); a.shape='RECTANGLE'; a.size=lx; a.size_y=ly; a.energy=w; a.color=(1,.60,.28); o=D.objects.new('a',a); o.location=(x,y,z); o.rotation_euler=(rx,ry,0); sc.collection.objects.link(o)
TI=float('1.7')
for lado in(-1,1):
    tira(lado*2.0,-1.2,.35,.5,5,26*TI,0,lado*math.radians(115))    # las velas del suelo
    tira(lado*1.6,2.2,1.5,.6,2.5,30*TI,0,lado*math.radians(80))     # los cirios de los que van detrás: perfilan
L.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=float(os.environ.get('MAR','1.2'))
# la cera solo se trasluce junto a la llama: hacia abajo, más oscura
VELA=M['cirio']; nt2=VELA.node_tree; bb=next(n for n in nt2.nodes if n.type=='BSDF_PRINCIPLED'); ge=nt2.nodes.new('ShaderNodeNewGeometry'); sx=nt2.nodes.new('ShaderNodeSeparateXYZ'); nt2.links.new(ge.outputs['Position'],sx.inputs[0]); mr=nt2.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.75; mr.inputs[2].default_value=1.32; nt2.links.new(sx.outputs[2],mr.inputs[0]); mz=nt2.nodes.new('ShaderNodeMix'); mz.data_type='RGBA'; mz.inputs[6].default_value=(.60,.47,.31,1); mz.inputs[7].default_value=(.86,.74,.52,1); nt2.links.new(mr.outputs[0],mz.inputs[0]); nt2.links.new(mz.outputs[2],bb.inputs['Base Color'])
# su llama
F=T@V((.13,-.36,1.40)); l=D.lights.new('v','POINT'); l.energy=float(os.environ.get('LLAMA','2.6')); l.color=(1,.68,.40); l.shadow_soft_size=.02; o=D.objects.new('v',l); o.location=F; sc.collection.objects.link(o)
Z0,Z1,AN=-.03,2.49,1.02; c=D.cameras.new('c'); co=D.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; d=6.5; cz=1.46; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=36*d/(Z1-Z0); co.location=(-.02,-d,cz); co.rotation_euler=(math.pi/2,0,0); c.shift_y=((Z0+Z1)/2-cz)/(Z1-Z0)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=mu; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.015; cy.use_denoising=True; cy.max_bounces=5; cy.sample_clamp_indirect=3
sc.render.film_transparent=True; sc.render.resolution_x=round(px*AN/(Z1-Z0)); sc.render.resolution_y=px; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float('.6')
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=os.path.abspath(out)
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update(); q=wc(sc,co,T@V((.13,-.36,1.36))); print('CIRIO',round(q.x,4),round(1-q.y,4),'m',Z1-Z0,AN)
bpy.ops.render.render(write_still=True)
