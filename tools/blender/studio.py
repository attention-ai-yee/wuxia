"""Tools for creating editable quad surfaces. Authoring coordinates are X right, Y up, Z back."""
import bpy, math, random, sys, json
from math import pi,sin,cos,sqrt,exp,atan2,tau
from mathutils import Vector, Quaternion, Euler
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
V=Vector
def xyz(p):return (p[0],-p[2],p[1])
def linear(col):
    c=bytes.fromhex(col.strip('#'))
    return tuple((v/255/12.92 if v<11 else ((v/255+.055)/1.055)**2.4) for v in c)+(1,)
def mix(a,b,t):return a+(b-a)*t
def clamp(t):return max(0,min(1,t))
def smooth(t):
    t=clamp(t)
    return t*t*(3-2*t)
def setup():
    global collection
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    collection=bpy.data.collections.new("EXPORT")
    bpy.context.scene.collection.children.link(collection)
    bpy.context.scene.render.fps=30
    bpy.context.scene.unit_settings.system='METRIC'
    bpy.context.scene.view_settings.view_transform='AgX'
    random.seed(36384)
    return collection
def material(name,color,rough=.6,metal=0,glow=0,texture=None):
    if bpy.data.materials.get(name):return bpy.data.materials[name]
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.diffuse_color=linear(color)
    mat.roughness=rough
    mat.metallic=metal
    bs=mat.node_tree.nodes.get("Principled BSDF")
    for key,value in [('Base Color',linear(color)),('Roughness',rough),('Metallic',metal)]:
        bs.inputs[key].default_value=value
    if glow:
        bs.inputs['Emission Color'].default_value=linear(color)
        bs.inputs['Emission Strength'].default_value=glow
    if texture:
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=bpy.data.images.load(str(ROOT/'art/textures'/texture),check_existing=True)
        node.location=(-520,180)
        mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
    return mat
class Form:
    def __init__(self,name,bone=None):
        self.name=name; self.v=[];self.f=[];self.uv=[];self.fr=[];self.mats=[];self.weights=[]
        self.bone=bone
    def vertex(self,p,uv=(0,0),w=None):
        self.v.append(xyz(p))
        self.uv.append(uv)
        w=w or self.bone
        self.weights.append({w:1.0} if type(w)==str else w)
        return len(self.v)-1
    def face(self,ids,m,sm=True):
        if m not in self.mats:self.mats.append(m)
        self.f.append(ids);self.fr.append((self.mats.index(m),sm))
    def grid(self,m,n,k,fn,bone=None,uv=None,flip=False,sm=True):
        off=len(self.v)
        for j in range(k+1):
            for i in range(n+1):
                u=i/n;v=j/k
                p=fn(u,v)
                w=bone(u,v) if callable(bone) else bone
                q=self.vertex(p,uv(u,v) if uv else (u,1-v),w)
                if i*j:
                    ids=(q-n-2,q-n-1,q,q-1)
                    self.face(ids[::-1] if flip else ids,m,sm)
        return off
    def profile(self,m,rows,n=40,bone=None,folds=0):
        # Rows: height, width, depth, centre Z, centre X, fold depth
        def fn(u,v):
            row=rows[round(v*(len(rows)-1))]; y,w,d,z,x,f=(list(row)+[0]*6)[:6];t=u*tau
            a=1+f*(sin(t*folds+2*y)+.34*cos((folds+3)*t-y*4))
            return x+sin(t)*w*a,y,z+cos(t)*d*a
        return self.grid(m,n,len(rows)-1,fn,bone,uv=lambda u,v:(u,v))
    def orb(self,m,c,size,n=10,k=7,bone=None,rot=None):
        if type(size)!=tuple:size=(size,size,size)
        q=Euler(rot,'XYZ').to_quaternion() if rot else Quaternion()
        def fn(u,v):
            a=tau*u;b=(v-.5)*(pi-.001)
            return V(c)+q@V((sin(a)*cos(b)*size[0],sin(b)*size[1],cos(a)*cos(b)*size[2]))
        self.grid(m,n,k,fn,bone)
    def line(self,m,points,r,n=8,bone=None,caps=True,sm=True):
        pts=[V(p) for p in points]
        if type(r) in (int,float):r=[r]*len(pts)
        if len(r)==2 and len(pts)>2:r=[mix(r[0],r[1],i/(len(pts)-1)) for i in range(len(pts))]
        a=None;start=len(self.v)
        for j,p in enumerate(pts):
            t=(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)]).normalized()
            if not a or abs(a.dot(t))>.998:a=t.orthogonal().normalized()
            a=(a-t*a.dot(t)).normalized();b=t.cross(a)
            for i in range(n):
                d=tau*i/n
                w=bone(i/n,j/(len(pts)-1)) if callable(bone) else bone
                vi=self.vertex(p+(a*cos(d)+b*sin(d))*r[j],(i/n,j/(len(pts)-1)),w)
                if j:
                    vj=vi+1 if i<n-1 else vi-n+1
                    self.face((vi-n,vj-n,vj,vi),m,sm)
        if caps:
            self.face(list(reversed(range(start,start+n))),m,False)
            self.face(list(range(len(self.v)-n,len(self.v))),m,False)
    def hoop(self,m,c,r,t,n=36,axes=(1,1),bone=None,vertical=False):
        p=[(r*axes[0]*sin(tau*i/n),0,r*axes[1]*cos(tau*i/n)) for i in range(n+1)]
        self.line(m,[V(c)+V((x,z,0) if vertical else (x,0,z)) for x,y,z in p],t,5,bone,False)
    def block(self,m,c,size,rot=None,bone=None,tile=1):
        q=Euler(rot,'XYZ').to_quaternion() if rot else Quaternion()
        for i in range(3):
            j=(i+1)%3;k=(i+2)%3
            for s in (-1,1):
                ids=[]
                for u,v in [(0,0),(1,0),(1,1),(0,1)]:
                    p=V((0,0,0))
                    p[i]=s*size[i]/2;p[j]=(u-.5)*size[j];p[k]=(v-.5)*size[k]
                    uv=(u*size[j]/tile,v*size[k]/tile)
                    if size[j]<size[k]:uv=uv[::-1]
                    ids.append(self.vertex(V(c)+q@p,uv,bone))
                self.face(ids if s>0 else ids[::-1],m,False)
    def make(self,arm=None,bevel=0):
        mesh=bpy.data.meshes.new(self.name+'Mesh')
        mesh.from_pydata(self.v,[],self.f)
        for m in self.mats:mesh.materials.append(m)
        mesh.update()
        uv=mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv',[a for l in mesh.loops for a in self.uv[l.vertex_index]])
        mesh.polygons.foreach_set('material_index',[m for m,s in self.fr])
        mesh.polygons.foreach_set('use_smooth',[s for m,s in self.fr])
        obj=bpy.data.objects.new(self.name,mesh);collection.objects.link(obj)
        if arm:
            groups={}
            for i,w in enumerate(self.weights):
                if not w:raise ValueError((self.name,i))
                total=sum(w.values())
                for key,q in w.items():
                    assert key in arm.data.bones, key
                    if key not in groups:groups[key]=obj.vertex_groups.new(name=key)
                    if q>0.00001:groups[key].add([i],q/total,'REPLACE')
            obj.parent=arm
            mod=obj.modifiers.new('Deformation','ARMATURE');mod.object=arm
        if bevel:
            mod=obj.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=2;mod.limit_method='ANGLE';mod.angle_limit=.82
        return obj
def save(path):
    path=ROOT/'art/blender'/path
    path.parent.mkdir(parents=True,exist_ok=True)
    bpy.context.view_layer.update()
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)

