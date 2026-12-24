"""Re-open the saved maps in a fresh Unreal Editor process and inspect their native contents."""

import json, sys, traceback, math
from pathlib import Path
import unreal as u

ROOT = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
sys.path.insert(0, str(ROOT / "Content/Python"))
from qx_shots import FPS, END, CAMERAS

EVIDENCE = ROOT / "Saved/Jianyin"
source = json.loads((EVIDENCE / "import.json").read_text(encoding="utf8"))
stage = json.loads((ROOT / "SourceArt/stage.json").read_text(encoding="utf8"))
report = {"renderer": "Unreal Engine", "version": u.SystemLibrary.get_engine_version(), "levels": {}}
library = u.get_editor_subsystem(u.EditorAssetSubsystem)
levels = u.get_editor_subsystem(u.LevelEditorSubsystem)
actors = u.get_editor_subsystem(u.EditorActorSubsystem)


def require(uri, kind):
    obj = library.load_asset(uri)
    if not isinstance(obj, kind):
        raise ValueError("Expected " + kind.__name__ + ": " + uri)
    return obj


def verify_surfaces():
    ctx = u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world()
    axes = source["axes"]

    def point(x, y, z):
        return u.Vector(*[100.0 * (axes[0][i] * x + axes[1][i] * y + axes[2][i] * z) for i in range(3)])

    def trace(x, y, z0, z1):
        hit = u.SystemLibrary.line_trace_single(
            ctx,
            point(x, y, z0),
            point(x, y, z1),
            u.TraceTypeQuery.ECC_VISIBILITY,
            False,
            [],
            u.DrawDebugTrace.NONE,
            False,
        )
        if hit is None:
            raise ValueError(f"Missing collision at {(x,y)}")
        # NativeBreakFunc is exported as the struct's tuple conversion in 5.9.
        info = hit.to_tuple()
        if not info[0]:
            raise ValueError(f"Trace did not hit the surface at {(x,y)}")
        return float(info[5].z) / 100.0

    lane = [
        trace(x, y, 1.0, -0.32)
        for x in [-0.739, 0.086, 0.93]
        for y in (
            -20.0,
            -6.23,
            0.03,
            14.0,
            21.5,
            31.7,
            37.92,
            38.83,
            45.5,
            48.0,
            52.0,
            57.7,
            58.6,
            62.81,
            63.42,
            67.86,
        )
    ]
    assert -0.21 < min(lane) and max(lane) < 0.23, (min(lane), max(lane))
    roofs = [trace(x, 0.34, 10.0, 3.0) for x in [-7.74, 7.74]]
    assert abs(roofs[0] - 7.274) < 0.09 and abs(roofs[1] - 3.892) < 0.09, roofs
    report["collision"] = dict(street_probes=len(lane), roof_m=roofs)


def compare_pose(model, clip):
    """Check the sword hand, tip, feet, head and cloth against the source performance."""
    db = json.loads((ROOT / "SourceArt/roundtrip.json").read_text(encoding="utf8"))
    points = db["actions"]["QingxiDemo"]["landmarks_m"]
    report["pose"] = {}
    axes = source["axes"]
    for method in ["RAW", "COMPRESSED"]:
        opts = u.AnimPoseEvaluationOptions(
            evaluation_type=getattr(u.AnimDataEvalType, method),
            should_retarget=False,
            extract_root_motion=False,
            optional_skeletal_mesh=model,
        )
        samples = []
        for frame, expected in points.items():
            pose = u.AnimPoseExtensions.get_anim_pose_at_time(clip, int(frame) / FPS, opts)
            names = {str(k) for k in pose.get_bone_names()}
            for name, relative in expected.items():
                assert name in names, name
                desired = [100.0 * sum(relative[j] * axes[j][i] for j in range(3)) for i in range(3)]
                now = pose.get_bone_pose(name, u.AnimPoseSpaces.WORLD).translation
                measured = [now.x, now.y, now.z]
                samples.append((math.dist(desired, measured) * 10.0, frame, name, desired, measured))
        worst = max(samples)
        report["pose"][method] = dict(
            measurements=len(samples),
            max_deviation_mm=round(worst[0], 4),
            worst_joint=worst[2],
            frame=int(worst[1]),
        )
        if worst[0] > 30.0:
            raise ValueError(f"{method} joint deviation in mm: {worst}")


def verify_playable(model):
    filename = EVIDENCE / "duel.json"
    if not filename.exists():
        return
    play = json.loads(filename.read_text(encoding="utf8"))
    assert play["ready"] and play["owner_map"] == source["map"]
    master = require(play["master"],u.SkeletalMesh)
    brow = require("/Game/Qingxi/Duel/MI_Guhong_brow",u.MaterialInstanceConstant)
    assert u.MaterialEditingLibrary.has_material_usage(brow,u.MaterialUsage.MATUSAGE_MORPH_TARGETS)
    skeleton = model.get_editor_property("skeleton")
    assert master.get_editor_property("skeleton") == skeleton
    for body in (model,master):
        slots = [str(s.get_editor_property("material_slot_name")) for s in body.get_editor_property("materials")]
        assert "BambooPlait" not in slots and "Hair" in slots
    assert len(master.get_editor_property("materials")) >= 25
    for slot in master.get_editor_property("materials"):
        assert isinstance(slot.get_editor_property("material_interface"),u.MaterialInstanceConstant)
    require(play["effects"],u.Material)
    for name,uri in play["clips"].items():
        clip = require(uri,u.AnimSequence)
        link = name.startswith(('Depart','Gather','Pivot'))
        assert clip.get_play_length()>(.28 if link else .40) and clip.get_editor_property("skeleton")==skeleton
    assert len(play["clips"])==17 and len(play["sounds"])>=20
    for name in play["sounds"]:
        require("/Game/Qingxi/Duel/"+name,u.SoundWave)
    for key in ["play_map", "play_moon"]:
        path = play[key]
        assert path.startswith("/Game/Qingxi/Scenes/L_Spar")
        if not levels.load_level(path):
            raise RuntimeError("Cannot open " + path)
        objects = actors.get_all_level_actors()
        starts = [o for o in objects if isinstance(o,u.PlayerStart)]
        assert len(starts)==1 and not any(isinstance(o,(u.Character,u.SkeletalMeshActor)) for o in objects)
        world = u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world()
        mode = world.get_world_settings().get_editor_property("default_game_mode")
        assert mode == u.load_class(None,"/Script/Qingxi.QingxiMode")
        cdo = u.get_default_object(mode)
        for attr,expected in [("default_pawn_class","SwordFighter"),("player_controller_class","SwordPlayer"),("hud_class","SwordHUD")]:
            assert cdo.get_editor_property(attr) == u.load_class(None,"/Script/Qingxi."+expected)
        assert len([o for o in objects if isinstance(o,u.AmbientSound)]) == 3
        verify_surfaces()
        report["levels"][key] = dict(path=path,actors=len(objects),mode=mode.get_name(),
                                    spawn_cm=[round(s,2) for s in starts[0].get_actor_location().to_tuple()],
                                    clips=len(play["clips"]),sounds=len(play["sounds"]))


def verify_leg_lines(model,name,clip):
    """Check compressed rotations of the actual three leg joints, in degrees."""
    opts = u.AnimPoseEvaluationOptions(
        evaluation_type=u.AnimDataEvalType.COMPRESSED, should_retarget=False,
        extract_root_motion=False, optional_skeletal_mesh=model)
    n=round(clip.get_play_length()*30.)
    frames=range(n+1) if name in ('Idle','Ready','Guard') else [n]
    peak=0.
    for frame in frames:
        pose=u.AnimPoseExtensions.get_anim_pose_at_time(clip, min(frame/30.,clip.get_play_length()),opts)
        for side in ('L','R'):
            a,b,c=[pose.get_bone_pose(j+side,u.AnimPoseSpaces.WORLD).translation.to_tuple()
                   for j in ('Thigh','Shin','Foot')]
            thigh=math.dist(a,b)
            shin=math.dist(b,c)
            assert 42 < thigh < 53 and 42 < shin < 53, (name,side,thigh,shin)
            dot=(math.dist(a,c)**2-thigh**2-shin**2)/(2.*thigh*shin)
            angle=math.degrees(math.acos(max(-1.,min(1.,dot))))
            peak=max(peak,angle)
    assert peak<.12, (name,peak)
    report.setdefault("knees",{})[name]={"samples":len(frames)*2,"max_angle_deg":round(peak,4)}


def check():
    assert source.get("ready") and len(source["animations"]) == 38
    model = require(source["meshes"]["SK_ShenXingzhou"], u.SkeletalMesh)
    skeleton = model.get_editor_property("skeleton")
    assert skeleton is not None
    for name, info in source["animations"].items():
        clip = require(info["file"], u.AnimSequence)
        assert clip.get_editor_property("skeleton") == skeleton, name
        if name in ("Idle","Ready","Guard","Heavy","Finisher","Pursuit","Ultimate","Parry","Hurt","Land") or name.startswith(("Light","Dodge")):
            verify_leg_lines(model,name,clip)
        if name == "QingxiDemo":
            assert abs(clip.get_play_length() - END / FPS) < 0.05
            compare_pose(model, clip)
            shapes = list(map(str, model.get_all_morph_target_names()))
            assert len(source["face"]) == 5
            report["face"] = {}
            for shape, params in source["face"].items():
                channel = params["name"]
                assert channel in shapes
                times, values = u.AnimationLibrary.get_float_keys(clip, channel)
                assert len(times) >= 3 and abs(max(values) - params["peak"]) < 0.002, channel
                report["face"][shape] = dict(target=channel, keys=len(times), peak=max(values))
    seq = require(source["sequence"], u.LevelSequence)
    assert seq.get_playback_start() == 0 and seq.get_playback_end() == END
    cuts = seq.find_tracks_by_type(u.MovieSceneCameraCutTrack)
    assert len(cuts) == 1 and len(cuts[0].get_sections()) == len(CAMERAS)
    report["sequence"] = dict(frames=END, cameras=len(CAMERAS), actions=len(source["animations"]))
    for slot, uri in source["materials"].items():
        material = require(uri, u.MaterialInstanceConstant)
        assert material.get_editor_property("parent") is not None, slot
    report["materials"] = len(source["materials"])
    for uri in source["exploration_audio"].values():
        require(uri, u.SoundWave)
    assert len(source["exploration_audio"]) == 22
    for mode in ("free_map", "moon_map", "map"):
        path = source[mode]
        assert path.startswith("/Game/Qingxi/Scenes/")
        if not levels.load_level(path):
            raise RuntimeError("Could not load " + path)
        objects = actors.get_all_level_actors()
        principals = [a for a in objects if isinstance(a, u.SkeletalMeshActor)]
        assert len(principals) == 1
        principal = principals[0]
        mesh = principal.get_component_by_class(u.SkeletalMeshComponent)
        assert mesh.get_skeletal_mesh_asset() == model
        assert mesh.get_num_materials() > 20
        for i in range(mesh.get_num_materials()):
            assert isinstance(mesh.get_material(i), u.MaterialInstanceConstant), i
        _, extent = principal.get_actor_bounds(False)
        assert 55.0 < extent.z < 170.0, str(extent)
        cameras = [x for x in objects if isinstance(x, u.CineCameraActor)]
        props = [x for x in objects if isinstance(x, u.StaticMeshActor)]
        assert len(props) >= len(stage["actors"])
        assert any(isinstance(a, u.SkyAtmosphere) for a in objects)
        assert any(isinstance(a, u.DirectionalLight) for a in objects)
        if mode == "map":
            assert len(cameras) == len(CAMERAS)
            active = [x for x in objects if isinstance(x, u.LevelSequenceActor)]
            assert len(active) == 1 and active[0].get_sequence() == seq
            assert active[0].get_editor_property("playback_settings").get_editor_property("auto_play")
        else:
            assert any(isinstance(a, u.PlayerStart) for a in objects)
            verify_surfaces()
            ambience = [
                a.get_component_by_class(u.AudioComponent) for a in objects if isinstance(a, u.AmbientSound)
            ]
            assert len(ambience) == 3
            assert all(
                c.get_editor_property("auto_activate")
                and c.get_editor_property("sound").get_editor_property("looping")
                for c in ambience
            )
            assert len([c for c in ambience if c.get_editor_property("override_attenuation")]) == 1
            names = {c.get_editor_property("sound").get_name() for c in ambience}
            score = {"QX_Moon", "QX_NightAir"} if mode == "moon_map" else {"QX_Valley", "QX_Air"}
            assert names == score | {"QX_Stream"}, names
            if mode == "moon_map":
                assert len(props) >= len(stage["actors"]) + len(stage["evening"]["actors"])
                assert any(a.get_actor_label().startswith("RiceMoon") for a in props)
        report["levels"][mode] = dict(
            path=path,
            actors=len(objects),
            static_meshes=len(props),
            cameras=len(cameras),
            hero_height_span_cm=round(extent.z * 2.0, 3),
        )
    verify_playable(model)
    report["passed"] = True


try:
    check()
except Exception:
    report["passed"] = False
    report["failure"] = traceback.format_exc()
    u.log_error(report["failure"])
    raise
finally:
    (EVIDENCE / "verified.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )
