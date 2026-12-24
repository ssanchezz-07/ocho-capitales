import bpy,bmesh,math,random,sys
from mathutils import Vector as V
SEM=int(sys.argv[1]) if len(sys.argv)>1 else 4   # cada semilla, un nazareno con otros pliegues
random.seed(SEM); FA,FB=(1.3,0) if SEM==4 else (random.random()*6.28,random.uniform(-.03,.03))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; D=bpy.data
def ob(n,me): o=D.objects.new(n,me); sc.collection.objects.link(o); return o
def act(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def cap(bm,a,b,r0,r1,n=14,sx=1,sy=1,paso=.02):
    a,b=V(a),V(b); L=(b-a).length; k=max(2,int(L/paso))
    for i in range(k+1):
        t=i/k; r=r0+(r1-r0)*t; c=a.lerp(b,t)
        m=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=r)
        for v in m['verts']: v.co=V((v.co.x*sx,v.co.y*sy,v.co.z))+c
def remesh(o,vox,smooth=4):
    act(o); m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; bpy.ops.object.modifier_apply(modifier='r')
    if smooth: m=o.modifiers.new('s','SMOOTH'); m.iterations=smooth; m.factor=.5; bpy.ops.object.modifier_apply(modifier='s')
def de(n,f,vox,smooth=4):
    bm=bmesh.new(); f(bm); me=D.meshes.new(n); bm.to_mesh(me); bm.free(); o=ob(n,me); remesh(o,vox,smooth); return o
CX,CY=.13,-.36           # el cirio
HA,HB=1.13,.99           # alturas de las manos
S1,S2=(.19,0,1.43),(-.19,0,1.43)
E1,E2=(.31,-.10,1.13),(-.27,-.14,1.10)
W1,W2=(CX+.075,CY+.05,HB+.0),(CX-.085,CY+.045,HA-.01)
def cuerpo(bm):
    cap(bm,(0,.01,1.02),(0,.01,1.38),.135,.155,sx=1.12,sy=.78); cap(bm,(-.13,.01,1.44),(.13,.01,1.44),.075,.075)
    cap(bm,(0,-.012,1.36),(0,-.012,1.62),.150,.112,sy=1.0); cap(bm,(0,-.02,1.64),(0,-.01,1.73),.082,.088,sy=1.12)
    cap(bm,(.07,0,1.0),(.09,0,.05),.11,.07); cap(bm,(-.07,0,1.0),(-.09,-.03,.05),.11,.07)
    for s,e,w in((S1,E1,W1),(S2,E2,W2)): cap(bm,s,e,.066,.05); cap(bm,e,w,.05,.034)
B=de('cuerpo',cuerpo,.012)
# --- túnica
def tun(bm):
    cap(bm,(0,.01,1.06),(0,.01,1.36),.165,.175,sx=1.12,sy=.82); cap(bm,(-.13,.01,1.43),(.13,.01,1.43),.09,.09)
    cap(bm,(0,.01,1.06),(0,.01,.16),.165,.27,sx=1.08,sy=.9)
    cap(bm,(0,0,1.44),(0,0,1.50),.10,.085)
    for s,e,w in((S1,E1,W1),(S2,E2,W2)): cap(bm,s,e,.085,.092); d=(V(w)-V(e)); cap(bm,e,V(e)+d*.88,.092,.088)
T=de('tunica',tun,.017,8)
fas=[(random.random()*6.28,random.uniform(.7,1.2)) for _ in range(5)]
for v in T.data.vertices:
    c=v.co
    if c.z<1.04:
        q=min(1,(1.04-c.z)/.75); a=math.atan2(c.x,-(c.y-.01)); h=sum(p*math.sin(k*a+f+.5*math.sin(2*a+f)) for k,(f,p) in zip((7,11,16,5,21),fas))/2.4
        h=math.copysign(abs(h)**.8,h); e=1+(.05+.13*q)*h*min(1,q*4+.15); c.x*=e; c.y=(c.y-.01)*e+.01
    elif c.z<1.40 and abs(c.x)<.2 and c.y>-.17:
        q=(1-abs(c.z-1.2)/.2)*.5+.3; a=math.atan2(c.x,-(c.y-.01)); e=1+.045*q*math.sin(13*a+fas[0][0]+2*math.sin(3*a)); c.x*=e; c.y=(c.y-.01)*e+.01
bm=bmesh.new(); bm.from_mesh(T.data); kill=[]
for f in bm.faces:
    c=f.calc_center_median()
    if c.z<.035: kill.append(f)
    if c.z>1.53: kill.append(f)
    for e,w in((E1,W1),(E2,W2)):
        d=(V(w)-V(e)).normalized(); L=(V(w)-V(e)).length*.88
        if (c-V(e)).dot(d)>L+.02 and (c-V(w)).length<.2: kill.append(f)
bmesh.ops.delete(bm,geom=list(set(kill)),context='FACES'); bm.to_mesh(T.data); bm.free()
act(B); c=B.modifiers.new('c','COLLISION'); B.collision.thickness_outer=.006; B.collision.cloth_friction=12
def tela(o,pin,shr,fr,masa=.25,bend=.4,self_=True):
    act(o); g=o.vertex_groups.new(name='pin')
    for v in o.data.vertices:
        w=pin(v.co)
        if w>0: g.add([v.index],w,'REPLACE')
    m=o.modifiers.new('t','CLOTH'); s=m.settings; s.quality=7; s.mass=masa; s.tension_stiffness=s.compression_stiffness=18; s.shear_stiffness=6; s.bending_stiffness=bend; s.air_damping=2; s.vertex_group_mass='pin'; s.shrink_min=shr; s.shrink_max=shr
    k=m.collision_settings; k.collision_quality=3; k.distance_min=.006; k.use_self_collision=self_; k.self_distance_min=.005
    m.point_cache.frame_start=1; m.point_cache.frame_end=fr; sc.frame_start=1; sc.frame_end=fr
    for f in range(1,fr+1): sc.frame_set(f)
    bpy.ops.object.modifier_apply(modifier='t'); sc.frame_set(1)
def pinT(c):
    if c.z>1.45: return 1
    if abs(c.z-1.05)<.018 and abs(c.x)<.25 and c.y>-.2: return 1
    return 0
tela(T,pinT,-.025,34,masa=.35,bend=6)
m=T.modifiers.new('s','SMOOTH'); m.iterations=3; m.factor=.5; act(T); bpy.ops.object.modifier_apply(modifier='s'); m=T.modifiers.new('u','SUBSURF'); m.levels=m.render_levels=1; bpy.ops.object.modifier_apply(modifier='u')
act(T); T.modifiers.new('c','COLLISION'); T.collision.thickness_outer=.006; T.collision.cloth_friction=15
# --- capirote y antifaz
bm=bmesh.new(); N=132; tip=2.43; rows=[]
prof=[(2.43,.010),(1.80,.103),(1.70,.113),(1.60,.121)]
def rad(z):
    for (z0,r0),(z1,r1) in zip(prof,prof[1:]):
        if z>=z1: return r1+(r0-r1)*(z-z1)/(z0-z1)
zs=[tip-(tip-1.60)*i/64 for i in range(65)]
lean=lambda z:max(0,(z-1.72))*.05   # un poco hacia atrás
for z in zs: rows.append([bm.verts.new((rad(z)*math.cos(2*math.pi*j/N)*1.0, rad(z)*math.sin(2*math.pi*j/N)*1.1-.012+lean(z), z)) for j in range(N)])
K=44
for i in range(1,K+1):
    t=i/K; row=[]
    for j in range(N):
        a=2*math.pi*j/N; fr=abs(math.sin(a)); lado=1-fr**1.3; front=math.sin(a)<0; L=.30+(.36 if front else .24)*fr**1.2
        ang=math.radians(24+50*lado); l=L*t; k=min(1,l/.10); ang2=ang*(.35+.65*k)
        r=.121+l*math.sin(ang2); z=1.60-l*math.cos(ang2)
        r+=(.006 if SEM==4 else .012)*k*math.sin((9 if SEM==4 else 6+SEM%4)*a+FA)*t
        row.append(bm.verts.new((r*math.cos(a),r*math.sin(a)*1.05-.012,z)))
    rows.append(row)
for a,b in zip(rows,rows[1:]):
    for j in range(N): bm.faces.new((a[j],b[j],b[(j+1)%N],a[(j+1)%N]))
uv=bm.loops.layers.uv.new('u')
bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=D.meshes.new('antifaz'); bm.to_mesh(me); bm.free(); A=ob('antifaz',me)
# marca de los ojos, antes de que caiga la tela
at=me.attributes.new('po','FLOAT_VECTOR','POINT')
for v in me.vertices: at.data[v.index].vector=v.co
tela(A,lambda c:1 if c.z>1.63 else max(0,(c.z-1.555)/.075)*.75,0,44,masa=.3,bend=11)
m=A.modifiers.new('s','SMOOTH'); m.iterations=2; m.factor=.4; act(A); bpy.ops.object.modifier_apply(modifier='s'); m=A.modifiers.new('u','SUBSURF'); m.levels=m.render_levels=1; bpy.ops.object.modifier_apply(modifier='u')
m=A.modifiers.new('g','SOLIDIFY'); m.thickness=.0025; m.offset=0
# --- manos con guante
def mano(cx,cy,z,lado,name):
    R=.0315+.0115
    def f(bm):
        # palma por el lado de fuera, dedos que rodean el cirio
        w=V((cx+lado*.085,cy+.055,z-.004)); p=V((cx+lado*.046,cy+.012,z))
        cap(bm,w+V((lado*.03,.02,-.004)),w,.031,.03,paso=.006); cap(bm,w,p,.03,.027,sx=1,paso=.006)
        for i in range(4):
            zz=z+.033-.0212*i; r=(.0106,.0112,.0108,.0096)[i]; pr=None   # tres falanges rectas y los nudillos marcados
            for k,g in enumerate((-22,48,118,190 if i<3 else 172)):
                a=math.radians(g+(0,4,-3,2)[i]); e=R+(.004 if k<3 else -.002); q=V((cx+lado*math.cos(a)*e,cy-math.sin(a)*e,zz-.009*math.sin(a)-.004*math.cos(a)))
                if pr is not None: cap(bm,pr,q,r*(1.0 if k>1 else 1.05),r*.93,paso=.003); cap(bm,q,q+V((0,0,.0002)),r*1.06,r*1.06)
                pr=q
            cap(bm,p+V((0,0,zz-z)),V((cx+lado*R,cy,zz)),.0125,.0112,paso=.004)
        q0=p+V((-.0*lado,.02,.028)); q1=V((cx+lado*.012,cy+R+.004,z+.05)); q2=V((cx-lado*.018,cy+R*.75,z+.058)); cap(bm,q0,q1,.0145,.0125,paso=.004); cap(bm,q1,q2,.0125,.0105,paso=.004)
    return de(name,f,.0022,7)
M1=mano(CX,CY,HB,1,'mano1'); M2=mano(CX,CY,HA,-1,'mano2')
# --- cirio
bm=bmesh.new(); n=48; H=1.36; pr=[(0,0),(.0315,0),(.0315,.5),(.0312,1.0),(.0312,H-.05),(.0318,H-.012),(.0310,H-.001),(.0286,H+.002),(.0230,H-.005),(.014,H-.012),(0,H-.014)]
P2=[]
for (r0,z0),(r1,z1) in zip(pr,pr[1:]):
    k=max(1,int(abs(z1-z0)/.01))
    for i in range(k): P2.append((r0+(r1-r0)*i/k,z0+(z1-z0)*i/k))
P2.append(pr[-1]); rw=[]
gotas=[(random.random()*6.28,random.uniform(.03,.16),random.uniform(.12,.2)) for _ in range(7)]
for r,z in P2:
    row=[]
    for j in range(n):
        a=6.2832*j/n; rr=r
        if r>.024:
            for ga,gl,gw in gotas:
                da=abs((a-ga+3.1416)%6.2832-3.1416); top=H-z
                if top<gl: rr+=.0035*math.exp(-(da/gw)**2)*(1 if top<gl*.8 else 1.3*max(0,(gl-top)/(gl*.2)))
        row.append(bm.verts.new((CX+rr*math.cos(a),CY+rr*math.sin(a),z+(.003*math.sin(a+1) if z>H-.03 else 0))))
    rw.append(row)
for a,b in zip(rw,rw[1:]):
    for j in range(n): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
me=D.meshes.new('cirio'); bm.to_mesh(me); bm.free(); ob('cirio',me)
# --- cíngulo: alrededor de la cintura de la túnica
bm=bmesh.new(); bm.from_mesh(T.data); an=[]
for k in range(60):
    a=6.2832*k/60; d=V((math.cos(a),math.sin(a),0)); m=0
    for v in bm.verts:
        if abs(v.co.z-1.05)<.02 and abs(v.co.x)<.26 and v.co.y>-.19:
            q=V((v.co.x,v.co.y-.01,0)); 
            if q.length>0 and q.normalized().dot(d)>.99: m=max(m,q.length)
    an.append((d,m or .15))
bm.free(); cu=D.curves.new('cingulo','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.0085; cu.bevel_resolution=3
for dz in(-.012,.006):
    s=cu.splines.new('NURBS'); s.points.add(59); s.use_cyclic_u=True
    for p,(d,m) in zip(s.points,an): p.co=(d.x*(m+.006),d.y*(m+.006)+.01,1.05+dz,1)
for x,l in((-.10,.62),(-.075,.54)):
    s=cu.splines.new('NURBS'); s.points.add(7); s.use_endpoint_u=True
    for i,p in enumerate(s.points): p.co=(x+.012*math.sin(i*.9),-.155-.045*(i/7)-.012,1.05-l*i/7,1)
ob('cingulo',cu)
for o in (T,A,M1,M2): act(o); bpy.ops.object.shade_smooth()
D.objects.remove(B)
bpy.ops.wm.save_as_mainfile(filepath='figura%d.blend'%SEM)
