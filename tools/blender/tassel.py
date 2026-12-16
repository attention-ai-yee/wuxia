"""P0 art direction change. Apply once to the lantern source only."""
import bpy
from pathlib import Path
p=Path(__file__).resolve().parents[2]/'art/blender/props/lantern.blend'
bpy.ops.wm.open_mainfile(filepath=str(p),load_ui=False)
obj=bpy.data.objects['Tassel']
if 'p0_length' not in obj:
    for v in obj.data.vertices:
        if v.co.z<-.61:v.co.z=-.61+(v.co.z+.61)*1.65
    obj['p0_length']=1.65
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True)
