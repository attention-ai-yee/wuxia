"""Export Qingxi for Unreal from the current Blender masters without editing them.
Use the editor's matching asset tools to create native .uasset files. Keep
one skeletal mesh and a separate FBX for each animation.
"""

from pathlib import Path
import json
import hashlib
import sys

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
TRIAL = ROOT / "dist" / "work" / "ue5"
SAMPLE = "--sample" in sys.argv
DEST = TRIAL / "sample" if SAMPLE else ROOT / "unreal" / "Qingxi" / "SourceArt"
RIG_NAME = "Armature"
MESH_NAME = "SK_ShenXingzhou"
SCENES = {
    "hero": MESH_NAME,
    "shop": "SM_Shop",
    "inn": "SM_Inn",
    "gate": "SM_Gate",
    "lantern": "SM_Lantern",
    "bridge": "SM_Bridge",
    "stall": "SM_Stall",
    "pagoda": "SM_Pagoda",
    "pavilion": "SM_Pavilion",
    "boat": "SM_Ferry",
}
CONFIG = json.loads((ROOT / "art/manifest.json").read_text(encoding="utf-8-sig"))
REPORT = {
    "blender": bpy.app.version_string,
    "units": "cm",
    "verified_with": "Blender FBX re-import, not Unreal Editor",
    "meshes": {},
    "actions": {},
    "materials": {},
}
for d in ("Meshes", "Textures", "Animations"):
    (DEST / d).mkdir(exist_ok=True, parents=True)


def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()


def only(items):
    bpy.ops.object.select_all(action="DESELECT")
    for item in items:
        item.select_set(True)
    bpy.context.view_layer.objects.active = items[0]


def export(file, items, animate=False):
    only(items)
    assert "FINISHED" in bpy.ops.export_scene.fbx(
        filepath=str(file),
        check_existing=False,
        use_selection=True,
        object_types={"MESH", "ARMATURE"},
        apply_unit_scale=True,
        apply_scale_options="FBX_SCALE_UNITS",
        axis_forward="-Z",
        axis_up="Y",
        use_space_transform=True,
        bake_space_transform=False,
        use_mesh_modifiers=not any(item.type == "ARMATURE" for item in items),
        mesh_smooth_type="FACE",
        use_triangles=True,
        add_leaf_bones=False,
        use_armature_deform_only=False,
        armature_nodetype="NULL",
        bake_anim=animate,
        bake_anim_step=1.0,
        bake_anim_simplify_factor=0.0,
        bake_anim_use_all_bones=True,
        bake_anim_use_all_actions=False,
        bake_anim_use_nla_strips=False,
        bake_anim_force_startend_keying=True,
        path_mode="COPY",
        embed_textures=not animate,
    )
    assert file.is_file() and file.stat().st_size > 1000, file


def reload_fbx(file, native=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30
    read = bpy.ops.wm.fbx_import if native else bpy.ops.import_scene.fbx
    assert "FINISHED" in read(filepath=str(file), use_anim=True, anim_offset=0.0)
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    rigs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    return meshes, rigs


def set_action(arm, action):
    data = arm.animation_data_create()
    data.action = action
    if action:
        data.action_slot = action.slots[0]
    for pb in arm.pose.bones:
        pb.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()


def sample(arm, frame):
    bpy.context.scene.frame_set(frame)
    scale = bpy.context.scene.unit_settings.scale_length
    return {b.name: arm.matrix_world @ b.head * scale for b in arm.pose.bones}


def skeleton(arm):
    return {b.name: b.parent.name if b.parent else "" for b in arm.data.bones}


def size(obj):
    bpy.context.view_layer.update()
    points = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    scale = bpy.context.scene.unit_settings.scale_length
    return [scale * (max(pt[i] for pt in points) - min(pt[i] for pt in points)) for i in range(3)]


def shape_mm(obj):
    """Maximum actual displacement, independent of the coordinate units of a scene."""
    world = obj.matrix_world.to_3x3()
    to_mm = bpy.context.scene.unit_settings.scale_length * 1000.0
    blocks = obj.data.shape_keys.key_blocks
    return {
        b.name: round(
            to_mm * max((world @ (new.co - old.co)).length for new, old in zip(b.data, b.relative_key.data)),
            5,
        )
        for b in blocks[1:]
    }


def extract_images():
    for image in bpy.data.images:
        if not image.packed_file:
            continue
        p = DEST / "Textures" / Path(image.filepath).name
        if p.exists() and p.read_bytes() != image.packed_file.data:
            raise RuntimeError("Two textures share a name: " + str(p))
        p.write_bytes(image.packed_file.data)


def convert(key):
    asset = ROOT / "art" / "blender" / CONFIG[key]["source"]
    src_hash = digest(asset)
    bpy.ops.wm.open_mainfile(filepath=str(asset), load_ui=False, use_scripts=False)
    objects = list(bpy.data.collections["EXPORT"].all_objects)
    meshes = [m for m in objects if m.type == "MESH"]
    extract_images()
    scene = bpy.context.scene
    assert scene.unit_settings.scale_length == 1.0
    rig = next((m for m in objects if m.type == "ARMATURE"), None)
    acts = {}
    names = {}
    linked = set()
    if rig:
        sys.path.insert(0,str(Path(__file__).resolve().parent))
        from proportions import fit, at_rest, recover_standing
        from sword_art import travel_library
        from stride_links import prepare_actions
        meshes = [piece for piece in meshes if piece.name != "RainHat"]
        assert "Topknot" in {piece.name for piece in meshes}
        fit(rig, list(bpy.data.actions), meshes)
        at_rest(rig)
        recover_standing(rig)
        travel_library(rig)
        prepare_actions(rig)
        REPORT["parts"] = [piece.name for piece in meshes]
        # The Godot runtime drives the morphs every frame. Clear their saved
        # inspection values before export so opposing expressions do not stack.
        for keyblock in bpy.data.objects["Face"].data.shape_keys.key_blocks[1:]:
            keyblock.value = 0.0
        assert scene.render.fps == 30 and scene.render.fps_base == 1.0
        names = skeleton(rig)
        linked = {b.name for b in rig.data.bones if b.use_connect}
        assert len(names) == 37 and [n for n in names if not names[n]] == ["Root"]
        if not SAMPLE:
            sys.path.insert(0, str(Path(__file__).resolve().parent))
            from perform import stitch

            stitch(rig)
        selected = [a for a in bpy.data.actions if not SAMPLE or a.name in ("Light1", "Run", "DoubleJump")]
        for action in selected:
            set_action(rig, action)
            start, end = map(int, action.frame_range)
            acts[action.name] = {tick: sample(rig, tick) for tick in range(start, end + 1)}
        set_action(rig, None)
        rig.data.pose_position = "REST"
        rig.name = RIG_NAME
    only(meshes)
    bpy.ops.object.join()
    mesh = bpy.context.view_layer.objects.active
    mesh.name = SCENES[key]
    mesh.data.name = mesh.name
    # Baking the rest scale into the data keeps the armature and root bone
    # at unit scale. Pose translations in Blender are expressed in scene units.
    expected = size(mesh)
    face = shape_mm(mesh) if rig else {}
    for slot in mesh.material_slots:
        material = slot.material
        if not material:
            continue
        tree = material.node_tree
        bs = tree.nodes.get("Principled BSDF") if tree else None
        tint = list(bs.inputs["Base Color"].default_value if bs else material.diffuse_color)
        tex = None
        strength = 0.0
        if bs:
            for link in bs.inputs["Base Color"].links:
                node = link.from_node
                if node.type == "TEX_IMAGE" and node.image:
                    tex = Path(node.image.filepath).name
                if node.type == "VALTORGB":
                    tint = list(node.color_ramp.evaluate(0.49))
            strength = bs.inputs["Emission Strength"].default_value
            if strength > 0.0 and sum(bs.inputs["Emission Color"].default_value[:3]) < 0.001:
                strength = 0.0
        REPORT["materials"][mesh.name + "." + slot.name] = dict(
            color=tint,
            texture=tex,
            emissive=strength,
            metallic=bs.inputs["Metallic"].default_value if bs else material.metallic,
            roughness=bs.inputs["Roughness"].default_value if bs else material.roughness,
        )
    factor = 100.0
    scene.unit_settings.scale_length = 0.01
    mesh.data.transform(Matrix.Scale(factor, 4), shape_keys=True)
    mesh.location *= factor
    if rig:
        rig.data.transform(Matrix.Scale(factor, 4))
        for clip in selected:
            for layer in clip.layers:
                for strip in layer.strips:
                    for bag in strip.channelbags:
                        for f in bag.fcurves:
                            if f.data_path.endswith(".location"):
                                for pt in f.keyframe_points:
                                    pt.co.y *= factor
                                    pt.handle_left.y *= factor
                                    pt.handle_right.y *= factor
                                f.update()
    if rig:
        rig.data.pose_position = "POSE"
        set_action(rig, None)
        scene.frame_set(0)
        bpy.context.view_layer.update()
        assert (rig.pose.bones["Pelvis"].head - rig.data.bones["Pelvis"].head_local).length < 0.0001
    tri = sum(len(p.vertices) - 2 for p in mesh.data.polygons)
    uv = len(mesh.data.uv_layers)
    assert uv > 0
    file = DEST / "Meshes" / (mesh.name + ".fbx")
    export(file, [mesh, rig] if rig else [mesh])
    if rig:
        rig.data.pose_position = "POSE"
        for action in selected:
            set_action(rig, action)
            scene.frame_start, scene.frame_end = map(int, action.frame_range)
            scene.frame_set(scene.frame_start)
            export(DEST / "Animations" / ("A_" + action.name + ".fbx"), [rig], True)
    imported, arms = reload_fbx(file)
    assert len(imported) == 1 and len(arms) == int(bool(names)), (key, len(imported), len(arms))
    obj = imported[0]
    assert not names or skeleton(arms[0]) == names
    triangles = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    extent = size(obj)
    materials = len(obj.data.materials)
    worst = max(abs(a - b) for a, b in zip(extent, expected))
    print("MESH", key, triangles, tri, extent, expected, "Error", worst, flush=True)
    assert triangles == tri and materials > 0 and len(obj.data.uv_layers) == uv
    assert worst < 0.003, (key, extent, expected)
    if names:
        assert obj.find_armature() == arms[0] and all(v.groups for v in obj.data.vertices)
        measured = shape_mm(obj)
        print("SHAPES mm", face, measured, flush=True)
        assert face.keys() == measured.keys() and len(face) == 5
        assert all(abs(face[k] - measured[k]) < 0.01 for k in face), (face, measured)
    REPORT["meshes"][key] = dict(
        file=file.name,
        sha256=digest(file),
        source_sha256=src_hash,
        triangles=triangles,
        materials=materials,
        bones=len(names),
        shape_displacement_mm=face,
        size_m=[round(t, 5) for t in extent],
    )
    for name, poses in acts.items():
        anim = DEST / "Animations" / ("A_" + name + ".fbx")
        results = {}
        for native in (False, True):
            imported, arms = reload_fbx(anim, native)
            assert not imported and len(arms) == 1 and len(bpy.data.actions) == 1, (
                name,
                len(imported),
                len(arms),
                len(bpy.data.actions),
            )
            a = arms[0]
            assert skeleton(a) == names
            clip = bpy.data.actions[0]
            first, last = map(round, clip.frame_range)
            assert last - first == len(poses) - 1, (name, first, last, len(poses))

            def compare():
                largest = 0.0
                for tick, expect in enumerate(poses.values(), start=first):
                    found = sample(a, tick)
                    largest = max(largest, max((found[n] - v).length for n, v in expect.items()))
                return largest * 1000.0

            delta = compare()
            importer = "native" if native else "legacy"
            results[importer + "_default_mm"] = round(delta, 5)
            # Re-import infers connected joints from the start frame.
            # If an animated joint gets locked this hides its translation
            # keys. Restore the source linkage in the readback scene only.
            locked = [b.name for b in a.data.bones if b.use_connect and b.name not in linked]
            if locked:
                bpy.context.view_layer.objects.active = a
                bpy.ops.object.mode_set(mode="EDIT")
                for k in locked:
                    a.data.edit_bones[k].use_connect = False
                bpy.ops.object.mode_set(mode="OBJECT")
                delta = compare()
            results[importer + "_source_links_mm"] = round(delta, 5)
            assert delta < 3.0, (name, native, delta)
        print("CLIP", name, first, last, results, flush=True)
        REPORT["actions"][name] = dict(
            file=anim.name, sha256=digest(anim), fps=30, frames=len(poses), max_joint_delta=results
        )
        if name == "QingxiDemo":
            # Reference positions are in actor space. Sequencer contributes
            # the separate ground displacement only after animation evaluation.
            bones = ("Head", "Pelvis", "Grip", "BladeTip", "FootL", "FootR", "Silk5")
            frames = (0, 42, 86, 119, 147, 172, 199, 235, 244, 259, 279, 316, 339, 351, 409)
            REPORT["actions"][name]["landmarks_m"] = {
                frame: {joint: [round(coord, 6) for coord in poses[frame][joint]] for joint in bones}
                for frame in frames
            }
    assert digest(asset) == src_hash, key


if __name__ == "__main__":
    keys = list(SCENES)
    if "--hero-only" in sys.argv:
        keys = ["hero"]
        REPORT = json.loads((DEST / "roundtrip.json").read_text(encoding="utf8"))
        REPORT["materials"] = {k:v for k,v in REPORT["materials"].items() if not k.startswith(MESH_NAME+".")}
        REPORT["actions"] = {}
    for key in keys:
        convert(key)
        (DEST / "roundtrip.json").write_text(
            json.dumps(REPORT, indent=2, ensure_ascii=False) + "\n", encoding="utf8"
        )
    REPORT["textures"] = {
        filename: digest(DEST / "Textures" / filename)
        for filename in sorted({m["texture"] for m in REPORT["materials"].values() if m.get("texture")})
    }
    (DEST / "roundtrip.json").write_text(json.dumps(REPORT, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print("DONE", len(REPORT["meshes"]), len(REPORT["actions"]), len(REPORT["textures"]))
