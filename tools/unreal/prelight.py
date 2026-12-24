"""Independent Blender lighting study of the UE staging assets. Never labels it as UE output."""

from pathlib import Path
import bpy, sys, json, re
from mathutils import Vector as V, Matrix, Euler
from math import radians

BASE = Path(__file__).resolve().parents[2]
ART = BASE / "unreal/Qingxi/SourceArt"
CACHE = BASE / "dist/work/ue5"
DEST = BASE / "dist/unreal/Blender"
DEST.mkdir(parents=True, exist_ok=True)
FLAGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
high = "--final" in FLAGS
evening = "--evening" in FLAGS
packed = json.loads((ART / "roundtrip.json").read_text(encoding="utf8"))
stage = json.loads((ART / "stage.json").read_text(encoding="utf8"))
if evening:
    for key in ("actors", "lights"):
        stage[key] += stage["evening"][key]
bpy.ops.wm.open_mainfile(
    filepath=str(BASE / "art/blender/hero/shen_xingzhou.blend"), load_ui=False, use_scripts=False
)
scene = bpy.context.scene
rig = bpy.data.objects["ShenRig"]
for block in bpy.data.objects["Face"].data.shape_keys.key_blocks[1:]:
    block.value = 0.51 if block.name == "Resolve" else 0.095 if block.name == "Blink" else 0.0
for o in list(bpy.data.objects):
    if o.name == "Topknot":
        o.hide_render = True
scene.render.engine = "CYCLES"
devices = bpy.context.preferences.addons["cycles"].preferences
use_gpu = False
for backend in ["OPTIX", "CUDA"]:
    try:
        devices.compute_device_type = backend
        devices.refresh_devices()
        for d in devices.devices:
            d.use = d.type == backend
            if d.use:
                use_gpu = True
                print("GPU", d.name, d.type)
        if use_gpu:
            break
    except (TypeError, RuntimeError):
        pass
scene.cycles.device = "GPU" if use_gpu else "CPU"
scene.cycles.samples = 56 if high else 9
scene.cycles.max_bounces = 5 if high else 3
scene.cycles.glossy_bounces = 3
scene.cycles.volume_bounces = 0
scene.cycles.diffuse_bounces = 2
scene.cycles.use_denoising = True
scene.cycles.use_adaptive_sampling = True
scene.render.resolution_x = 2208 if high else 1280
scene.render.resolution_y = 1242 if high else 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.film_transparent = False
scene.render.use_persistent_data = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.22
world = bpy.data.worlds.new("Early mist")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.446, 0.64, 0.83, 1.0)
bg.inputs["Strength"].default_value = 0.58
if evening:
    bg.inputs["Color"].default_value = (0.084, 0.217, 0.429, 1.0)
    bg.inputs["Strength"].default_value = 0.212
colors = {}


def material(key, attrs):
    if key in colors:
        return colors[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    tree = m.node_tree
    bs = tree.nodes.get("Principled BSDF")
    c = attrs["color"]
    bs.inputs["Base Color"].default_value = c
    bs.inputs["Metallic"].default_value = attrs["metallic"]
    bs.inputs["Roughness"].default_value = attrs["roughness"]
    if attrs.get("emissive", 0) > 0:
        bs.inputs["Emission Color"].default_value = c
        factor = 0.36 if "Vermilion" in key else 1.68 if "Amber rice" in key else 1.0
        if evening and "Paper" in key:
            factor *= 1.68
        bs.inputs["Emission Strength"].default_value = attrs["emissive"] * factor
    if attrs.get("texture"):
        bitmap = tree.nodes.new("ShaderNodeTexImage")
        bitmap.image = bpy.data.images.load(str(ART / "Textures" / attrs["texture"]), check_existing=True)
        bitmap.location = (-670, 100)
        base = bitmap.outputs["Color"]
        if "RiverStone" in key:
            mod = tree.nodes.new("ShaderNodeMixRGB")
            mod.blend_type = "MULTIPLY"
            mod.inputs[0].default_value = 1.0
            mod.inputs[2].default_value = (0.37, 0.42, 0.47, 1.0)
            tree.links.new(base, mod.inputs[1])
            base = mod.outputs[0]
        tree.links.new(base, bs.inputs["Base Color"])
        if "RiverStone" in key or "Bark" in key or "Cedar" in key:
            bump = tree.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = 0.42
            bump.inputs["Distance"].default_value = 0.018 if "RiverStone" in key else 0.042
            tree.links.new(bitmap.outputs["Color"], bump.inputs["Height"])
            tree.links.new(bump.outputs[0], bs.inputs["Normal"])
    if key.startswith("Maple") or key.startswith("JadeLeaf"):
        translucency = tree.nodes.new("ShaderNodeBsdfTranslucent")
        translucency.inputs["Color"].default_value = c
        mix = tree.nodes.new("ShaderNodeMixShader")
        mix.inputs[0].default_value = 0.35
        tree.links.new(bs.outputs[0], mix.inputs[1])
        tree.links.new(translucency.outputs[0], mix.inputs[2])
        tree.links.new(mix.outputs[0], tree.nodes.get("Material Output").inputs[0])
    colors[key] = m
    return m


def import_mesh(name):
    section = "Stage" if name in stage["meshes"] else "Meshes"
    path = ART / section / (name + ".fbx")
    bpy.ops.import_scene.fbx(filepath=str(path), use_anim=False, use_image_search=False)
    objects = [o for o in bpy.context.selected_objects if o.type == "MESH"]
    assert len(objects) == 1, (path, len(objects))
    obj = objects[0]
    obj.data.transform(obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    for slot in obj.material_slots:
        label = re.sub(r"\.[0-9]{3}$", "", slot.name)
        raw = (
            stage["materials"].get(label)
            if section == "Stage"
            else packed["materials"].get(name + "." + label)
        )
        if raw:
            slot.material = material(label if section == "Stage" else name + "." + label, raw)
        else:
            print("MATERIAL SKIP", name, slot.name)
    return obj


sources = {}
for item in stage["actors"]:
    name = item["mesh"]
    if name not in sources:
        sources[name] = import_mesh(name)
        obj = sources[name]
    else:
        obj = sources[name].copy()
        scene.collection.objects.link(obj)
    obj.rotation_euler = Euler((0, 0, radians(item["yaw"])))
    obj.scale = (item["scale"],) * 3
    obj.location = item["location"]
    if name in ("SM_RiceMoon", "SM_Fireflies"):
        obj.visible_shadow = False
    if name == "SM_Breeze":
        obj.location.z = 1.18
        obj.keyframe_insert(data_path="location", frame=0)
        obj.location.z = -0.83
        obj.location.x = 1.4
        obj.keyframe_insert(data_path="location", frame=480)
print("PLACEMENTS", len(stage["actors"]), flush=True)


def make_light(name, typ, where, shade, power, size=1.0, target=(0, 0, 1.12)):
    data = bpy.data.lights.new(name, typ)
    data.color = shade
    data.energy = power
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = where
    if typ == "POINT":
        data.shadow_soft_size = size
    else:
        o.rotation_euler = (V(target) - V(where)).to_track_quat("-Z", "Y").to_euler()
        if typ == "AREA":
            data.shape = "DISK"
            data.size = size
        if typ == "SUN":
            data.angle = radians(size)
    return o


if evening:
    make_light("Highland moon", "SUN", (19.8, 115.0, 32.7), (0.26, 0.572, 1.0), 1.36, 3.2)
    make_light(
        "Jetty light", "AREA", (-3.31, 34.6, 2.93), (1.0, 0.37, 0.14), 148.0, 2.0, target=(0.0, 36.0, 1.1)
    )
    make_light(
        "Moon bounce", "AREA", (2.24, 38.7, 3.07), (0.26, 0.56, 1.0), 197.0, 2.0, target=(0.0, 36.0, 1.1)
    )
    rig.location = (0.0, 36.0, 0.008)
else:
    make_light("Autumn sunlight", "SUN", (5.4, 17.2, 13.8), (1.0, 0.71, 0.435), 5.8, 4.1)
    make_light("Silk collar", "AREA", (-3.5, -2.0, 4.4), (1.0, 0.752, 0.55), 197.0, 3.1)
    make_light(
        "Shade under hat",
        "AREA",
        (-0.8, 2.34, 1.49),
        (1.0, 0.784, 0.528),
        36.0,
        1.58,
        target=(0.0, 0.0, 1.61),
    )
    make_light("Sword rim", "AREA", (2.71, 2.23, 3.66), (0.53, 0.773, 1.0), 338.0, 2.1)
for n, item in enumerate(stage["lights"]):
    make_light(
        "Lantern_%02d" % n,
        "POINT",
        item["location"],
        (1.0, 0.212, 0.034),
        item["watts"] * 0.46,
        item["radius"],
    )
bpy.ops.mesh.primitive_cube_add(size=2.0, location=(0, 5, 28))
fog = bpy.context.object
fog.name = "Valley mist"
fog.scale = (90, 105, 31.0)
mat = bpy.data.materials.new("Valley air")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.remove(nt.nodes.get("Principled BSDF"))
scatter = nt.nodes.new("ShaderNodeVolumeScatter")
scatter.inputs["Density"].default_value = 0.0094
scatter.inputs["Anisotropy"].default_value = 0.34
scatter.inputs["Color"].default_value = (0.79, 0.867, 0.942, 1.0)
nt.links.new(scatter.outputs[0], nt.nodes.get("Material Output").inputs["Volume"])
fog.data.materials.append(mat)
camdata = bpy.data.cameras.new("Qingxi camera")
cam = bpy.data.objects.new("Qingxi camera", camdata)
scene.collection.objects.link(cam)
scene.camera = cam
camdata.sensor_width = 36.0
camdata.dof.use_dof = True
camdata.dof.aperture_blades = 7


def shot(label, motion, frame, eye, at, lens, iris=3.2, turn=0.0, focus=(0, 0, 1.22)):
    clip = bpy.data.actions[motion]
    rig.animation_data.action = clip
    rig.animation_data.action_slot = clip.slots[0]
    rig.rotation_euler = Euler((0, 0, radians(turn)))
    scene.frame_set(frame)
    cam.location = eye
    cam.rotation_euler = (V(at) - V(eye)).to_track_quat("-Z", "Y").to_euler()
    camdata.lens = lens
    camdata.dof.aperture_fstop = iris
    camdata.dof.focus_distance = (V(eye) - V(focus)).length
    scene.render.filepath = str(DEST / ((label if high else "look-" + label) + ".png"))
    print("SHOT", label, flush=True)
    bpy.ops.render.render(write_still=True)


shots = [
    ("Quay", "Idle", 18, (-8.37, 35.95, 1.9), (-6.388, 53.9, 3.771), 26.0, 9.0, 0.0, (0.0, 48.0, 1.11)),
    ("River", "Idle", 18, (24.64, 59.53, 5.9), (-0.84, 36.246, 2.71), 33.0, 8.0, 0.0, (0.0, 47.3, 1.0)),
    ("Crossing", "Idle", 18, (1.02, 32.451, 1.778), (-0.45, 59.6, 4.383), 34.0, 8.0, 0.0, (0.0, 53.4, 1.5)),
    ("Roofs", "Idle", 16, (-5.47, -22.0, 17.8), (2.4, 7.8, 1.1), 35.5, 8.0, 0.0, (0.0, 0.0, 2.0)),
    ("Qingxi", "Idle", 17, (-1.95, -5.785, 1.49), (0.184, 1.42, 1.19), 45.0, 4.0, -8.0),
    ("Draw", "Light1", 11, (2.55, 3.36, 1.17), (-0.165, 0.361, 1.01), 37.0, 3.25, 12.0),
    ("Shen", "Ready", 36, (-1.872, 2.487, 1.37), (0.13, 0.023, 1.337), 64.0, 2.75, 12.0, (0.0, 0.089, 1.557)),
    ("Gate", "Ready", 10, (1.28, -7.42, 1.048), (-0.213, 4.8, 1.986), 34.0, 6.3, 0.0),
]
if evening:
    shots = [
        ("Moon", "Ready", 19, (-1.57, 30.14, 1.31), (0.43, 38.81, 1.789), 33.0, 7.1, 0.0, (0.0, 36.0, 1.38)),
        (
            "Ferry",
            "Ready",
            19,
            (-12.31, 35.47, 1.93),
            (-6.278, 53.844, 3.841),
            26.0,
            8.0,
            0.0,
            (-6.0, 48.0, 1.4),
        ),
        ("Lamps", "Ready", 20, (-1.7, 18.5, 2.1), (0.235, 1.02, 1.9), 35.0, 5.6, 0.0, (0.0, 8.0, 2.41)),
    ]
for config in shots:
    if not FLAGS or config[0] in FLAGS or "--all" in FLAGS:
        shot(*config)
print("PRELIGHT COMPLETE")


def render_rehearsal():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from perform import stitch
    from qx_shots import FPS, END, CAMERAS, hero, camera

    scene.render.fps = FPS
    scene.render.fps_base = 1.0
    clip = stitch(rig)
    rig.animation_data.action = clip
    rig.animation_data.action_slot = clip.slots[0]
    sample = "--contact" in FLAGS
    target = CACHE / ("poses" if sample else "frames")
    target.mkdir(parents=True, exist_ok=True)
    scene.render.resolution_x = 896 if sample else 1536
    scene.render.resolution_y = 504 if sample else 864
    scene.render.image_settings.file_format = "PNG"
    scene.cycles.samples = 6 if sample else 14
    scene.render.fps = FPS
    scene.render.use_motion_blur = not sample
    scene.render.motion_blur_shutter = 0.267
    if sample:
        selected = [0, 36, 71, 72, 107, 139, 146, 172, 201, 218, 247, 262, 285, 312, 331, 342, 362, 378, 413]
    else:
        selected = range(END)
        # Cameras and actor travel are shared with Unreal. Key their transforms
        # so the shutter also integrates the moving view and the walk, even
        # when batch-rendering individual frames.
        cam.rotation_mode = "QUATERNION"
        prev = None
        for tick in selected:
            a = next(sh for sh in CAMERAS if sh[0] <= tick < sh[1])
            eye, at, lens, iris = camera(a, tick)
            rig.location = hero(tick)
            rig.keyframe_insert(data_path="location", frame=tick)
            cam.location = eye
            q = (V(at) - V(eye)).to_track_quat("-Z", "Y")
            if prev and prev.dot(q) < 0:
                q.negate()
            cam.rotation_quaternion = q
            prev = q.copy()
            cam.keyframe_insert(data_path="location", frame=tick)
            cam.keyframe_insert(data_path="rotation_quaternion", frame=tick)

    for frame in selected:
        dest = target / ("%04d.png" % frame)
        if not sample and dest.exists() and dest.stat().st_size > 20000:
            continue
        cuts = [shot[0] for shot in CAMERAS]
        scene.render.use_motion_blur = not sample and not any(abs(frame - c) < 2 for c in cuts)
        scene.frame_set(frame)
        rig.location = hero(frame)
        rig.rotation_euler = Euler((0.0, 0.0, 0.0))
        shot = next(item for item in CAMERAS if item[0] <= frame < item[1])
        eye, at, lens, iris = camera(shot, frame)
        cam.location = eye
        if sample:
            cam.rotation_euler = (V(at) - V(eye)).to_track_quat("-Z", "Y").to_euler()
        camdata.lens = lens
        camdata.dof.aperture_fstop = iris
        focus = V(hero(frame)) + V((0.0, 0.039, 1.574 if shot[0] == 72 else 1.23))
        camdata.dof.focus_distance = (V(eye) - focus).length
        scene.render.filepath = str(dest)
        bpy.ops.render.render(write_still=True)
        print("FRAME", frame, flush=True)
    print("REHEARSAL COMPLETE", len(selected), flush=True)


if "--film" in FLAGS or "--contact" in FLAGS:
    render_rehearsal()
