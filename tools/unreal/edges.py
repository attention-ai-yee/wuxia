"""Sample short ribbons from the actual grip and blade joints of the stitched action."""

import json, sys, math, hashlib
import bpy
from mathutils import Vector as V
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from perform import stitch
from proportions import fit, at_rest, recover_standing
from sword_art import travel_library
from stride_links import prepare_actions
from qx_shots import CLIPS, hero

SOURCE = ROOT / "unreal/Qingxi/SourceArt"
FOLDER = SOURCE / "Edges"
FOLDER.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(
    filepath=str(ROOT / "art/blender/hero/shen_xingzhou.blend"), load_ui=False, use_scripts=False
)
scene = bpy.context.scene
rig = bpy.data.objects["ShenRig"]
fit(rig, list(bpy.data.actions), [])
at_rest(rig)
recover_standing(rig)
travel_library(rig)
prepare_actions(rig)
stitch(rig)
index = {"meshes": {}, "materials": {}, "cues": []}
brush = []
for key, tint, opacity, glow in [
    ("InkJade", (0.012, 0.169, 0.165), 0.42, 0.97),
    ("CoolEdge", (0.432, 0.873, 0.795), 0.69, 1.67),
    ("PaleGold", (1.0, 0.621, 0.217), 0.88, 2.1),
    ("BlackFibre", (0.004, 0.016, 0.021), 0.43, 0.71),
]:
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = (*tint, opacity)
    brush.append(mat)
    index["materials"][key] = dict(
        color=[*tint, 1.0],
        roughness=0.51,
        metallic=0.0,
        emissive=glow,
        texture=None,
        two_sided=True,
        alpha=opacity,
    )


def edge(t):
    scene.frame_set(int(t), subframe=t % 1.0)
    offset = V(hero(t))
    grip = rig.matrix_world @ rig.pose.bones["Grip"].head + offset
    tip = rig.matrix_world @ rig.pose.bones["BladeTip"].head + offset
    if not 1.205 < (tip - grip).length < 1.217:
        raise ValueError("blade length")
    return grip, tip


def cut(clip, n, start, end, phase0, phase1):
    points = []
    faces = []
    colors = []
    origin = V(hero(start)) + V((0.0, 0.0, 1.125))
    strong = clip in ("Finisher", "Pursuit", "Parry")
    parts = [
        (0.752, 0.956, 0),
        (0.62, 0.678, 3),
        (0.716, 0.735, 1),
        (0.964, 0.997, 2 if strong else 1),
        (1.019, 1.028, 1),
        (0.549, 0.562, 2 if strong else 0),
    ]
    for i in range(13):
        t = start + (end - start) * i / 12.0
        h, b = edge(t)
        k = phase0 + (phase1 - phase0) * i / 12.0
        taper = 0.02 + 0.98 * math.sin(math.pi * k) ** 0.85
        for j, (a, c, shade) in enumerate(parts):
            jitter = math.sin(t * 4.2 + j * 1.018) * 0.003
            for radius in (a, c):
                points.append(h.lerp(b, 1.0 - (1.0 - radius + jitter) * taper) - origin)
            if i:
                idx = len(points) - 2
                faces.append((idx - len(parts) * 2, idx + 1 - len(parts) * 2, idx + 1, idx))
                colors.append(shade)
    name = "SM_Edge_%s_%02d" % (clip, n)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    for m in brush:
        mesh.materials.append(m)
    mesh.polygons.foreach_set("material_index", colors)
    uv = mesh.uv_layers.new(name="UVMap")
    uv.data.foreach_set("uv", [v for _ in faces for v in (0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0)])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    p = FOLDER / (name + ".fbx")
    bpy.ops.export_scene.fbx(
        filepath=str(p),
        use_selection=True,
        bake_anim=False,
        object_types={"MESH"},
        apply_scale_options="FBX_SCALE_UNITS",
        apply_unit_scale=True,
        axis_forward="-Z",
        axis_up="Y",
        use_triangles=True,
        mesh_smooth_type="FACE",
    )
    assert p.stat().st_size > 2000
    index["meshes"][name] = dict(
        file=p.name, sha256=hashlib.sha256(p.read_bytes()).hexdigest(), materials=[m.name for m in brush]
    )
    index["cues"].append(dict(mesh=name, location=list(origin), on=round(start), off=round(end) + 3))


for a, b, name, _ in CLIPS:
    if name not in ["Light1", "Light2", "Light3", "Parry", "Pursuit", "Finisher"]:
        continue
    begin, stop = (
        (0.247, 0.717) if name == "Finisher" else (0.07, 0.53) if name == "Parry" else (0.174, 0.636)
    )
    parts = 6 if name in ["Light3", "Finisher"] else 4
    times = [a + (b - a) * (begin + (stop - begin) * i / parts) for i in range(parts + 1)]
    for n in range(parts):
        cut(name, n, times[n], times[n + 1], n / parts, (n + 1) / parts)
(SOURCE / "edges.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf8")
print("TRAILS", len(index["cues"]))
