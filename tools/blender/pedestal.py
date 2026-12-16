"""Wrap Sculta's rigid plinth as an editable Blender collection."""
import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import setup, ROOT, save
dest=setup()
bpy.ops.import_scene.gltf(filepath=str(ROOT/'art/sculta/qingxi.glb'))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert len(meshes)==18
for o in list(bpy.context.scene.objects):
    if dest not in o.users_collection:dest.objects.link(o)
    o["source"]="art/sculta/qingxi.sculta"
ys=[(o.matrix_world@v.co).z for o in meshes for v in o.data.vertices]
print('BASE height', min(ys),max(ys))
assert abs(min(ys))<.001 and abs(max(ys)-.86)<.001
save('qingxi/pedestal.blend')
