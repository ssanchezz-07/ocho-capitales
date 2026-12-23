import bpy,sys,os,math
from mathutils import Vector as V, Matrix as Mx
sys.path.insert(0,os.getcwd()); import mat
out,px,mu,giro,var=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
bpy.ops.wm.open_mainfile(filepath='figura'+var+'.blend'); D=bpy.data; sc=bpy.context.scene; M=mat.todos(); MM=dict(mano1='guante',mano2='guante')
T=Mx.Rotation(giro,4,'Z')@Mx.Diagonal((-1,1,1,1))
P=['tunica','antifaz','mano1','mano2','cirio','cingulo']
for n in P: o=D.objects[n]; o.data.materials.clear(); o.data.materials.append(M[MM.get(n,n)]); o.matrix_world=T
b=next(n for n in M['antifaz'].node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.036,.017,.105,1); b.inputs['Sheen Weight'].default_value=.35; b.inputs['Sheen Tint'].default_value=(.45,.38,.80,1)
# el mar de velas: luz cálida que viene de todo el horizonte y de abajo; arriba, la noche
w=D.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; L=nt.links; bg=nt.nodes['Background']
g=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'],sp.inputs[0]); r=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; mp.inputs[2].default_value=1; L.new(sp.outputs[2],mp.inputs[0]); L.new(mp.outputs[0],r.inputs[0])
e=r.color_ramp.elements; e[0].position=0; e[0].color=(.10,.045,.018,1); e[1].position=1; e[1].color=(.006,.007,.022,1)
for p,c in((.40,(.30,.15,.055,1)),(.495,(1.5,.80,.33,1)),(.525,(.9,.42,.15,1)),(.58,(.05,.03,.035,1))): q=e.new(p); q.color=c
L.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=float(os.environ.get('MAR','1.2'))
# su llama
F=T@V((.13,-.36,1.40)); l=D.lights.new('v','POINT'); l.energy=float(os.environ.get('LLAMA','5')); l.color=(1,.68,.40); l.shadow_soft_size=.02; o=D.objects.new('v',l); o.location=F; sc.collection.objects.link(o)
Z0,Z1,AN=.62,2.50,.94; c=D.cameras.new('c'); co=D.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; d=6.5; cz=1.46; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.lens=36*d/(Z1-Z0); co.location=(-.02,-d,cz); co.rotation_euler=(math.pi/2,0,0); c.shift_y=((Z0+Z1)/2-cz)/(Z1-Z0)
sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=mu; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.015; cy.use_denoising=True; cy.max_bounces=5; cy.sample_clamp_indirect=3
sc.render.film_transparent=True; sc.render.resolution_x=round(px*AN/(Z1-Z0)); sc.render.resolution_y=px; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(os.environ.get('EXP','.5'))
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=os.path.abspath(out)
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update(); q=wc(sc,co,T@V((.13,-.36,1.36))); print('CIRIO',round(q.x,4),round(1-q.y,4),'m',Z1-Z0,AN)
bpy.ops.render.render(write_still=True)
