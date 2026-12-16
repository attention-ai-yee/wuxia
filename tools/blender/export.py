"""Export existing authored scenes without modifying their source files."""
from pathlib import Path
import sys, argparse, hashlib, json
import bpy
ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--id', required=True)
a=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
cfg=json.loads((ROOT/'art/manifest.json').read_text(encoding='utf-8-sig'))
def portable_ramps():
    """Use representative PBR values in the temporary export scene only.
    A procedural Color Ramp connected straight to Principled has no glTF
    equivalent. Leaving Blender to export the live links drops all pigment.
    """
    for mat in bpy.data.materials:
        tree = mat.node_tree
        if not tree:
            continue
        bs = tree.nodes.get('Principled BSDF')
        if not bs:
            continue
        tint = bs.inputs['Base Color']
        if not tint.links or tint.links[0].from_node.type != 'VALTORGB':
            continue
        color = tint.links[0].from_node.color_ramp.evaluate(.49)
        for key in ['Base Color', 'Roughness', 'Normal']:
            socket = bs.inputs[key]
            for link in list(socket.links):
                tree.links.remove(link)
        tint.default_value = color
        bs.inputs['Roughness'].default_value = mat.roughness


def export(name, spec):
    src=ROOT/'art/blender'/spec['source']
    dest=ROOT/'game/assets'/spec['asset']
    assert src.is_file(),src
    bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False)
    if spec.get("portable_ramps"):
        portable_ramps()
    collection=bpy.data.collections.get("EXPORT")
    assert collection and collection.all_objects[:],name
    bpy.ops.object.select_all(action='DESELECT')
    for obj in collection.all_objects:
        if obj.type in ('ARMATURE','MESH','EMPTY','CURVE'):obj.select_set(True)
    bpy.context.scene.frame_set(1)
    dest.parent.mkdir(parents=True,exist_ok=True)
    ok=bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,
        export_apply=True,export_yup=True,export_texcoords=True,export_materials='EXPORT',
        export_image_format='AUTO',export_skins=True,export_animations=spec.get('rig',False),
        export_animation_mode='ACTIONS',export_force_sampling=True,export_frame_range=False,
        export_extras=True,export_rest_position_armature=True,export_def_bones=False)
    assert 'FINISHED' in ok and dest.stat().st_size>500
    print('EXPORTED',name,dest,dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
if a.id=='all':
    for name, spec in cfg.items(): export(name,spec)
else: export(a.id,cfg[a.id])

