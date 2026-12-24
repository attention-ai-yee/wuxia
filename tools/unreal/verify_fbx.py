"""Cross-check the meshes and material references in the interchange bundle."""

from pathlib import Path
import bpy, hashlib, json, re
from math import radians
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "unreal/Qingxi/SourceArt"
doc = json.loads((SRC / "roundtrip.json").read_text("utf8"))
scenery = json.loads((SRC / "stage.json").read_text("utf8"))
edges = json.loads((SRC / "edges.json").read_text("utf8"))
audit = {}
surfaces = {}


def key(text):
    return re.sub("[^a-z0-9]", "", text.lower())


def inspect(folder, name, manifest):
    file = SRC / folder / manifest["file"]
    assert hashlib.sha256(file.read_bytes()).hexdigest() == manifest["sha256"], file.name
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(file), use_anim=False, use_image_search=False)
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    assert len(objs) == 1, (name, len(objs))
    obj = objs[0]
    pts = [obj.matrix_world @ V(c) for c in obj.bound_box]
    span = [max(p[i] for p in pts) - min(p[i] for p in pts) for i in range(3)]
    mid = [sum(v[i] for v in pts) / 8.0 for i in range(3)]
    triangles = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    assert triangles > 0 and obj.data.uv_layers
    if "triangles" in manifest:
        assert manifest["triangles"] == triangles, (name, manifest["triangles"], triangles)
    if folder == "Meshes":
        names = {key(n.split(".", 1)[1]) for n in doc["materials"] if n.startswith(file.stem + ".")}
    else:
        names = {key(x) for x in manifest["materials"]}
    seen = [key(s.name) for s in obj.material_slots]
    assert set(seen) <= names, (name, seen, names)
    item = dict(bounds_m=[round(f, 5) for f in span], materials=len(seen), triangles=triangles)
    if manifest.get("bones"):
        rig = obj.find_armature()
        assert rig and len(rig.data.bones) == 37
        assert all(v.groups for v in obj.data.vertices)
        keys = [k.name for k in obj.data.shape_keys.key_blocks] if obj.data.shape_keys else []
        item["shapes"] = keys
        print("HERO", span, keys, flush=True)
        assert set(keys) >= {"Blink", "Resolve", "GlanceL", "GlanceR", "Wince"}
    if name.startswith("SM_Check"):
        i = ["SM_CheckEast", "SM_CheckNorth", "SM_CheckUp"].index(name)
        assert abs(mid[i] - 3.0) < 0.0001 and abs(sum(mid) - 3.0) < 0.0002
    audit[name] = item
    if file.stem in (
        "SM_SlateLane",
        "SM_Harbour",
        "SM_Bridge",
        "SM_Inn",
        "SM_Shop",
        "SM_Gate",
        "SM_Ferry",
        "SM_MirrorRiver",
    ):
        vertices = [obj.matrix_world @ vert.co for vert in obj.data.vertices]
        triangles = [tuple(face.vertices) for face in obj.data.polygons]
        surfaces[file.stem] = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)


def test_travel():
    # Probe in Blender metres using the actual transformed triangle meshes.
    # This catches gaps and broken placements. Unreal's own collision queries
    # are checked separately when the level is loaded.
    instances = []
    for a in scenery["actors"]:
        if a["mesh"] not in surfaces:
            continue
        transform = (
            Matrix.Translation(a["location"])
            @ Matrix.Rotation(radians(a["yaw"]), 4, "Z")
            @ Matrix.Scale(a["scale"], 4)
        )
        instances.append((a["mesh"], transform, transform.inverted()))

    def highest(x, y, z, allow):
        best = (-100.0, None)
        for name, world, inv in instances:
            if name not in allow:
                continue
            point = surfaces[name].ray_cast(inv @ V((x, y, z)), V((0.0, 0.0, -1.0)))[0]
            if point is not None and (world @ point).z > best[0]:
                best = ((world @ point).z, name)
        return best

    road = ("SM_Harbour", "SM_SlateLane", "SM_Bridge", "SM_Gate")
    paths = []
    for x in [-0.739, 0.086, 0.93]:
        values = [highest(x, -22 + i * 0.1, 1.0, road)[0] for i in range(910)]
        assert min(values) > -0.2 and max(values) < 0.23, (x, min(values), max(values))
        assert max(abs(a - b) for a, b in zip(values, values[1:])) < 0.18
        paths.append([round(min(values), 4), round(max(values), 4)])
    roofs = {}
    for x in (-7.74, 7.74):
        z, name = highest(x, 0.34, 10.0, ["SM_Shop", "SM_Inn"])
        assert (6.7 < z < 8.71) if x < 0 else (3.33 < z < 5.2), (z, name)
        roofs[name] = round(z, 3)
    for a in scenery["actors"]:
        if a["mesh"] != "SM_Ferry":
            continue
        x, y, z = a["location"]
        surface = highest(x, y, 1.0, ["SM_MirrorRiver"])[0]
        assert -0.12 < surface - z < 0.16, (surface, z)
    proof = dict(street_to_temple_m=90.9, samples=2730, ranges_m=paths, roof_heights_m=roofs)
    (ROOT / "dist/unreal/terrain.json").write_text(json.dumps(proof, indent=2) + "\n", encoding="utf8")
    print("SURFACES", proof, flush=True)


for directory, info in [("Meshes", doc), ("Stage", scenery), ("Edges", edges)]:
    for name, mesh in info["meshes"].items():
        inspect(directory, name, mesh)
test_travel()
(ROOT / "dist/unreal/fbx-checks.json").write_text(json.dumps(audit, indent=2) + "\n", encoding="utf8")
print("FBX CHECKS", len(audit), flush=True)
