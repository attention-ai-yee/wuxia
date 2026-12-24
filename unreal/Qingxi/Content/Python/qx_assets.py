"""Native Unreal assets for Qingxi. Run only inside an Unreal Editor process."""

import json
import hashlib
import re
from pathlib import Path

import unreal as u
from qx_shots import FPS, expression, rest_expression
import qx_surfaces

ROOT = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
ART = ROOT / "SourceArt"
DB = json.loads((ART / "roundtrip.json").read_text(encoding="utf8"))
STAGE = json.loads((ART / "stage.json").read_text(encoding="utf8"))
EDGES = json.loads((ART / "edges.json").read_text(encoding="utf8"))
STAGE["materials"].update(EDGES["materials"])
AS = u.get_editor_subsystem(u.EditorAssetSubsystem)
TOOLS = u.AssetToolsHelpers.get_asset_tools()
MAT = u.MaterialEditingLibrary
BASE = "/Game/Qingxi"
REPORT = {
    "version": u.SystemLibrary.get_engine_version(),
    "materials": {},
    "meshes": {},
    "animations": {},
    "warnings": [],
}


def warn(msg):
    REPORT["warnings"].append(str(msg))
    u.log_warning("[Qingxi] " + str(msg))


def safe(obj, prop, value):
    try:
        obj.set_editor_property(prop, value)
        return True
    except Exception as e:
        warn("{}: {}".format(prop, e))
        return False


def path(folder, name):
    return BASE + "/" + folder + "/" + name


def asset(p):
    return AS.load_asset(p) if AS.does_asset_exist(p) else None


def save(obj):
    if not AS.save_loaded_asset(obj, False):
        raise RuntimeError("Could not save " + obj.get_path_name())


def set_properties(obj, **settings):
    for prop, value in settings.items():
        obj.set_editor_property(prop, value)
    return obj


def import_one(file, folder, expected, options=None, *, refresh=False):
    # Generated clips must be refreshed when a pose changes under the same
    # asset name. Reusing a pre-existing package would leave the old legs.
    dest = BASE + "/" + folder
    current = asset(dest + "/" + file.stem)
    if isinstance(current, expected) and not refresh:
        return current
    if not file.is_file():
        raise FileNotFoundError(str(file))
    task = set_properties(
        u.AssetImportTask(),
        filename=str(file),
        destination_path=dest,
        destination_name=file.stem,
        automated=True,
        replace_existing=refresh,
        replace_existing_settings=refresh,
        save=True,
    )
    if options is not None:
        task.set_editor_property("options", options)
        if hasattr(u, "FbxFactory"):
            task.set_editor_property("factory", u.FbxFactory())
    TOOLS.import_asset_tasks([task])
    paths = list(task.get_editor_property("imported_object_paths"))
    if refresh and not paths:
        raise RuntimeError("Failed to refresh generated asset " + file.name)
    objects = [AS.load_asset(str(p)) for p in paths]
    result = next((o for o in objects if isinstance(o, expected)), None)
    if result is None:
        result = asset(dest + "/" + file.stem)
    if not isinstance(result, expected):
        raise RuntimeError("Missing {} from {} (returned {})".format(expected, file.name, paths))
    u.log("[Qingxi] " + result.get_path_name())
    return result


def fbx_options(kind, skeleton=None):
    types = {
        "rig": u.FBXImportType.FBXIT_SKELETAL_MESH,
        "prop": u.FBXImportType.FBXIT_STATIC_MESH,
        "clip": u.FBXImportType.FBXIT_ANIMATION,
    }
    opts = set_properties(
        u.FbxImportUI(),
        automated_import_should_detect_type=False,
        import_as_skeletal=kind != "prop",
        import_materials=False,
        import_textures=False,
        import_mesh=kind != "clip",
        import_animations=kind == "clip",
        create_physics_asset=False,
    )
    opts.set_editor_property("mesh_type_to_import", types[kind])
    safe(opts, "original_import_type", types[kind])
    data = opts.get_editor_property(
        {
            "rig": "skeletal_mesh_import_data",
            "prop": "static_mesh_import_data",
            "clip": "anim_sequence_import_data",
        }[kind]
    )
    for key, val in [
        ("convert_scene", True),
        ("convert_scene_unit", True),
        ("force_front_x_axis", False),
        ("import_uniform_scale", 1.0),
    ]:
        safe(data, key, val)
    if kind == "prop":
        set_properties(
            data,
            combine_meshes=True,
            auto_generate_collision=False,
            generate_lightmap_u_vs=False,
            transform_vertex_to_absolute=True,
        )
        safe(data, "build_nanite", False)
    elif kind == "rig":
        set_properties(data, import_morph_targets=True, use_t0_as_ref_pose=False)
    else:
        assert skeleton
        opts.set_editor_property("skeleton", skeleton)
        safe(data, "import_bone_tracks", True)
        safe(data, "use_default_sample_rate", True)
        safe(data, "preserve_local_transform", True)
        safe(data, "delete_existing_morph_target_curves", False)
    return opts


def import_geometry():
    records = {}
    for group, directory in [(DB, "Meshes"), (STAGE, "Stage"), (EDGES, "Edges")]:
        for entry in group["meshes"].values():
            file = ART / directory / entry["file"]
            key = file.stem
            if hashlib.sha256(file.read_bytes()).hexdigest() != entry["sha256"]:
                raise ValueError("Export checksum mismatch for " + key)
            skinned = key.startswith("SK_")
            obj = import_one(
                file,
                "Hero/Jianghu" if skinned else "Town/Strokes" if directory=="Edges" else "Town",
                u.SkeletalMesh if skinned else u.StaticMesh,
                fbx_options("rig" if skinned else "prop"),
                refresh=directory=="Edges",
            )
            records[key] = obj
            REPORT["meshes"][key] = obj.get_path_name()
    STAGE["meshes"].update(EDGES["meshes"])
    return records


def import_motion(mesh):
    skeleton = mesh.get_editor_property("skeleton")
    if not skeleton:
        raise RuntimeError("No skeleton for Shen Xingzhou")
    clips = {}
    for name, a in sorted(DB["actions"].items(), key=lambda kv: (kv[0] != "QingxiDemo", kv[0])):
        f = ART / "Animations" / a["file"]
        if hashlib.sha256(f.read_bytes()).hexdigest() != a["sha256"]:
            raise ValueError(f.name)
        group = "Actions/Standing" if name in ("Idle","Ready","QingxiDemo") else "Actions/Jianghu"
        anim = import_one(f, group, u.AnimSequence, fbx_options("clip", skeleton),refresh=True)
        if anim.get_editor_property("skeleton") != skeleton:
            raise ValueError("Wrong skeleton for " + name)
        length = float(anim.get_play_length())
        target = (a["frames"] - 1) / a["fps"]
        if abs(target - length) > 0.069:
            raise ValueError("{} duration {} should be {}".format(name, length, target))
        clips[name] = anim
        REPORT["animations"][name] = dict(file=anim.get_path_name(), seconds=length)
    return clips


def animate_face(mesh, animation, clip):
    """Animate the imported targets directly in the performance and idle clips.

    The name prefix can come from either the FBX shape stack or the mesh.
    Match only unambiguous suffixes, then verify the baked keys on reload.
    """
    curves = u.AnimationLibrary
    skel = mesh.get_editor_property("skeleton")
    targets = list(map(str, mesh.get_all_morph_target_names()))
    end = DB["actions"][clip]["frames"] - 1
    samples = [
        expression(i) if clip == "QingxiDemo" else rest_expression(i, end, clip == "Ready")
        for i in range(end + 1)
    ]
    moments = [i / FPS for i in range(end + 1)]
    curves_report = {}
    if clip == "QingxiDemo":
        REPORT["face"] = curves_report
    else:
        REPORT.setdefault("rest_faces", {})[clip] = curves_report
    for name in samples[0]:
        matches = [t for t in targets if token(t).endswith(token(name))]
        if len(matches) != 1:
            raise RuntimeError(f"Expected one {name} in {targets}")
        actual = matches[0]
        if curves.does_curve_exist(animation, actual, u.RawCurveTrackTypes.RCT_FLOAT):
            curves.remove_curve(animation, actual, False)
        curves.add_curve(animation, actual, u.RawCurveTrackTypes.RCT_FLOAT, False)
        if actual not in map(str, curves.get_curve_meta_data_names(skel)):
            curves.add_curve_meta_data(skel, actual, False)
        if not curves.get_curve_meta_data_morph_target(skel, actual):
            flag = getattr(curves, "set_curve_meta_data_morph_target", None)
            if flag:
                flag(skel, actual, True)
        values = [sample[name] for sample in samples]
        curves.add_float_curve_keys(animation, actual, moments, values)
        curves_report[name] = dict(
            name=actual, peak=max(values), morph=curves.get_curve_meta_data_morph_target(skel, actual)
        )
    save(skel)
    save(animation)


def master(textured, two_sided, texture, thin=False, variant=""):
    name = "M_Qingxi_" + ("Weave" if textured else "Solid") + ("_Leaf" if two_sided else "")
    if thin:
        name = "M_Qingxi_Edge"
    if variant:
        name += "_" + variant
    existing = asset(path("Materials", name))
    if existing:
        if not thin and MAT.set_material_usage(existing, u.MaterialUsage.MATUSAGE_NANITE):
            save(existing)
        return existing
    m = TOOLS.create_asset(name, BASE + "/Materials", u.Material, u.MaterialFactoryNew())
    if not m:
        raise RuntimeError("Cannot create " + name)
    m.set_editor_property("two_sided", two_sided)
    MAT.set_material_usage(m, u.MaterialUsage.MATUSAGE_SKELETAL_MESH)
    if not thin:
        MAT.set_material_usage(m, u.MaterialUsage.MATUSAGE_NANITE)

    def expression(cls, x, y):
        return MAT.create_material_expression(m, cls, x, y)

    def param(name, default, y):
        cls = (
            u.MaterialExpressionScalarParameter
            if isinstance(default, float)
            else u.MaterialExpressionVectorParameter
        )
        o = expression(cls, -875, y)
        set_properties(o, parameter_name=name, default_value=default)
        return o

    def multiply(a, b, x, y):
        node = expression(u.MaterialExpressionMultiply, x, y)
        if not MAT.connect_material_expressions(a, "", node, "A") or not MAT.connect_material_expressions(
            b, "", node, "B"
        ):
            raise RuntimeError("Broken material connection: " + name)
        return node

    def output(node, slot):
        if not MAT.connect_material_property(node, "", slot):
            raise RuntimeError("Connecting " + str(slot))

    base = param("Shade", u.LinearColor(1.0, 1.0, 1.0, 1.0), -440)
    sampler = None
    if textured:
        sampler = expression(u.MaterialExpressionTextureSampleParameter2D, -875, -740)
        set_properties(sampler, parameter_name="Pattern", texture=texture)
        base = multiply(sampler, base, -455, -419)
    if thin:
        m.set_editor_property("blend_mode", u.BlendMode.BLEND_TRANSLUCENT)
        m.set_editor_property("shading_model", u.MaterialShadingModel.MSM_UNLIT)
        output(param("Density", 0.62, -52), u.MaterialProperty.MP_OPACITY)
    else:
        output(base, u.MaterialProperty.MP_BASE_COLOR)
        output(param("Matte", 0.56, -86), u.MaterialProperty.MP_ROUGHNESS)
        output(param("Metal", 0.0, 124), u.MaterialProperty.MP_METALLIC)
    output(multiply(base, param("Glow", 0.0, 340), -242, 250), u.MaterialProperty.MP_EMISSIVE_COLOR)
    if variant:
        qx_surfaces.detail(u, MAT, expression, param("Strength", 0.01, 1115), output, variant, sampler)
    MAT.recompile_material(m)
    save(m)
    return m


def token(name):
    return re.sub("[^a-zA-Z0-9]", "", str(name)).lower()


def materials():
    textures = {}
    for filename in sorted((ART / "Textures").glob("*.jpg")):
        textures[filename.name] = import_one(filename, "Textures", u.Texture2D)
    presets = {}
    unique = {}
    entries = list(DB["materials"].items()) + [("stage." + k, v) for k, v in STAGE["materials"].items()]
    for ident, spec in entries:
        obj, label = ident.split(".", 1)
        signature = (label, json.dumps(spec, sort_keys=True))
        if signature not in unique:
            tex = textures.get(spec.get("texture"))
            two = spec.get("two_sided", False)
            if obj == "SK_ShenXingzhou" and label in (
                "Cinnabar",
                "Satin",
                "DeepCrimson",
                "BlackSilk",
                "Lining",
                "BambooPlait",
                "CraneEmbroidery",
                "Damascene",
                "Hair",
                "HairHighlight",
                "Stitch",
                "InkSilk",
                "GuardSilk",
                "Brocade",
            ):
                two = True
            col = spec["color"] if tex is None else [1.0, 1.0, 1.0, 1.0]
            if label.startswith("RiverStone"):
                col = [0.37, 0.42, 0.47, 1.0]
            strength = spec["emissive"]
            if "Vermilion" in label:
                strength *= 0.36
            if "Amber rice" in label:
                strength *= 1.68
            variant, bias = qx_surfaces.style(label, spec)
            owner = master(tex is not None, two, tex, "alpha" in spec, variant)
            name = (
                "MI_"
                + re.sub("[^a-zA-Z0-9]", "_", label)
                + "_"
                + hashlib.sha256(signature[1].encode()).hexdigest()[:7]
            )
            mi = asset(path("Materials", name))
            if not mi:
                mi = TOOLS.create_asset(
                    name,
                    BASE + "/Materials",
                    u.MaterialInstanceConstant,
                    u.MaterialInstanceConstantFactoryNew(),
                )
            if not mi:
                raise RuntimeError("Cannot create " + name)
            MAT.set_material_instance_parent(mi, owner)
            MAT.set_material_instance_vector_parameter_value(mi, "Shade", u.LinearColor(*col))
            if tex:
                MAT.set_material_instance_texture_parameter_value(mi, "Pattern", tex)
            settings = [("Glow", strength)]
            if variant:
                settings.append(("Strength", bias))
            if "alpha" in spec:
                settings.append(("Density", spec["alpha"]))
            else:
                settings.extend([("Matte", spec["roughness"]), ("Metal", spec["metallic"])])
            for param, value in settings:
                MAT.set_material_instance_scalar_parameter_value(mi, param, float(value))
            MAT.update_material_instance(mi)
            save(mi)
            unique[signature] = mi
        presets[(obj, token(label))] = unique[signature]
        REPORT["materials"][ident] = unique[signature].get_path_name()
    return presets


def assign_materials(meshes, presets):
    for ident, mesh in meshes.items():
        prop = "materials" if ident.startswith("SK_") else "static_materials"
        slots = list(mesh.get_editor_property(prop))
        if not slots:
            raise RuntimeError("No material slots: " + ident)
        expected = STAGE["meshes"].get(ident, {}).get("materials") or [
            k.split(".", 1)[1] for k in DB["materials"] if k.startswith(ident + ".")
        ]
        for i, slot in enumerate(slots):
            name = token(slot.get_editor_property("material_slot_name"))
            group = "stage" if ident in STAGE["meshes"] else ident
            material = presets.get((group, name))
            if not material and i < len(expected):
                material = presets.get((group, token(expected[i])))
                warn("Using slot order for {} material {} ({})".format(ident, name, i))
            if not material:
                raise ValueError("Unmapped {} slot {}".format(ident, name))
            slot.set_editor_property("material_interface", material)
        mesh.set_editor_property(prop, slots)
        save(mesh)
