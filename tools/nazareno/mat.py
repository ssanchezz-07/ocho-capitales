import bpy
D=bpy.data
def nodo(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items():
        if a in n.inputs: n.inputs[a].default_value=b
        else: setattr(n,a,b)
    return n
def img(nt,p,color=False):
    n=nt.nodes.new('ShaderNodeTexImage'); n.image=D.images.load(bpy.path.abspath('//')+'tex/'+p if 0 else __import__('os').path.abspath('tex/'+p),check_existing=True)
    n.image.colorspace_settings.name='sRGB' if color else 'Non-Color'; n.projection='BOX'; n.projection_blend=.25; return n
def base(name,color,rough=.8,**k):
    m=D.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes.get('Principled BSDF') or next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m,nt,b
def coord(nt,esc,obj=True):
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(esc,)*3; nt.links.new(tc.outputs['Object' if obj else 'UV'],mp.inputs[0]); return mp
def tex(name,t,esc,color=None,rough=None,nor=1,sheen=0,sheen_tint=(1,1,1),disp=0,mezcla=.5,tinte=None):
    m,nt,b=base(name,color or (1,1,1)); L=nt.links; mp=coord(nt,esc)
    if color is None or tinte:
        i=img(nt,t+'_Diffuse.jpg',True); L.new(mp.outputs[0],i.inputs[0]); x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(*(tinte or (1,1,1)),1); L.new(i.outputs[0],x.inputs[6]); L.new(x.outputs[2],b.inputs['Base Color'])
    if rough is None: r=img(nt,t+'_Rough.jpg'); L.new(mp.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value=rough
    h=img(nt,t+'_Displacement.jpg'); L.new(mp.outputs[0],h.inputs[0]); bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=min(1,nor); bu.inputs['Distance'].default_value=disp or .002; L.new(h.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],b.inputs['Normal'])
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Tint'].default_value=(*sheen_tint,1); return m,nt,b
def todos():
    M={}
    M['tunica'],nt,b=tex('tunica','rough_linen',2.6,(.78,.74,.66),.85,.5,.25,disp=.0012)
    b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Radius'].default_value=(.02,.014,.01)
    m,nt,b=tex('antifaz','velour_velvet',3.2,(.042,.012,.10),.66,.5,.4,(.5,.38,.85),disp=.0012); M['antifaz']=m
    at=nodo(nt,'ShaderNodeAttribute',attribute_name='po'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(at.outputs['Vector'],sp.inputs[0])
    def ma(op,a,b=None):
        n=nt.nodes.new('ShaderNodeMath'); n.operation=op
        for i,q in enumerate((a,b)):
            if q is None: continue
            if isinstance(q,(int,float)): n.inputs[i].default_value=q
            else: nt.links.new(q,n.inputs[i])
        return n.outputs[0]
    # ojos: dos óvalos algo apuntados, con su dobladillo
    x=ma('SUBTRACT',ma('ABSOLUTE',sp.outputs[0]),.0345); z=ma('ADD',ma('SUBTRACT',sp.outputs[2],1.672),ma('MULTIPLY',x,.10))
    d=ma('SQRT',ma('ADD',ma('POWER',ma('ABSOLUTE',ma('DIVIDE',x,.0165)),2.0),ma('POWER',ma('ABSOLUTE',ma('DIVIDE',z,.0090)),1.7))); d=ma('ADD',d,ma('MULTIPLY',ma('GREATER_THAN',sp.outputs[1],0),9))
    nt.links.new(ma('GREATER_THAN',d,1.0),b.inputs['Alpha'])
    M['guante'],nt,b=tex('guante','rough_linen',6,(.82,.79,.74),.8,.3,.3,disp=.0006); b.inputs['Subsurface Weight'].default_value=.1
    m,nt,b=base('cera',(.86,.74,.52),.38,Subsurface_Weight=1.0,Subsurface_Scale=.028); b.inputs['Subsurface Radius'].default_value=(1.0,.55,.25); M['cirio']=m
    M['cingulo'],nt,b=base('cingulo',(.50,.36,.13),.6)
    M['piel'],nt,b=base('piel',(.05,.03,.025),.6)
    return M
