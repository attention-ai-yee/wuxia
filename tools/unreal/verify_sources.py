"""Verify the inputs to the Qingxi UE5 importer without loading Unreal Engine."""

from pathlib import Path
import hashlib
import json
import math
import sys
import wave

BASE = Path(__file__).resolve().parents[2]
U = BASE / "unreal" / "Qingxi"
SOURCE = U / "SourceArt"
SCRIPTS = U / "Content/Python"
sys.path.insert(0, str(SCRIPTS))
from qx_shots import CAMERAS, CLIPS, FPS, END, hero, camera, expression, flurry, rest_expression


def read(path):
    return json.loads(path.read_text("utf-8-sig"))


def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def audit():
    desc = read(U / "Qingxi.uproject")
    assert any(m["Name"]=="Qingxi" and m["Type"]=="Runtime" for m in desc["Modules"])
    duel = read(SOURCE / "Duel/duel.json")
    assert duel["hero"] == sha(BASE / 'art/blender/hero/shen_xingzhou.blend')
    assert duel["costume"] == sha(BASE / 'art/blender/qingxi/finery.blend')
    assert len(duel["actions"])==11
    assert set(duel['transitions'])=={p+s for p in ('Depart','Gather','Pivot') for s in 'LR'}
    for row in [duel["master"], *duel["actions"].values(), *duel["transitions"].values()]:
        assert row["sha256"] == sha(SOURCE / "Duel" / row["file"])
    for row in duel["actions"].values():
        assert row["slip_mm"] < 6 and row["seam_mm"] < .5 and row["head_travel_cm"] < 9
    assert all((U / 'Content/Type' / name).stat().st_size > 500000 for name in ('brush.ttf','noto.ttf'))
    for wav in (SOURCE / "Duel").glob('JY_*.wav'):
        with wave.open(str(wav)) as f:
            assert f.getnframes() > 512 and f.getframerate()>=22050
    assert {
        "PythonScriptPlugin",
        "SequencerScripting",
        "EditorScriptingUtilities",
        "MovieRenderPipeline",
    } <= {p["Name"] for p in desc["Plugins"] if p["Enabled"]}
    for p in SCRIPTS.glob("*.py"):
        compile(p.read_text("utf8"), str(p), "exec")
    library = read(SOURCE / "roundtrip.json")
    assert "RainHat" not in library["parts"] and "Topknot" in library["parts"]
    assert "SK_ShenXingzhou.BambooPlait" not in library["materials"]
    stage = read(SOURCE / "stage.json")
    edges = read(SOURCE / "edges.json")
    for cue in edges["cues"]:
        assert 0 < cue["on"] < cue["off"] < END and cue["mesh"] in edges["meshes"]
        assert len(cue["location"]) == 3 and all(math.isfinite(v) for v in cue["location"])
    assert len(edges["cues"]) == len(edges["meshes"]) == 28
    manifest = read(BASE / "art/manifest.json")
    clips = library["actions"]
    default_rig = library["meshes"]["hero"]
    assert default_rig["bones"] == 37
    shapes = default_rig["shape_displacement_mm"]
    assert 10 < shapes["Blink"] < 15 and all(3.0 < x < 16.0 for x in shapes.values())
    assert set(expression(0)) == set(shapes)
    readings = [expression(i) for i in range(END + 1)]
    for i, pose in enumerate(readings):
        assert not (pose["GlanceL"] and pose["GlanceR"])
        assert all(0.0 <= amount <= 1.0 for amount in pose.values())
        assert all(math.isfinite(v) for v in flurry(i))
    assert all(max(pose[k] for pose in readings) > 0.1 for k in shapes)
    for clip in ("Idle", "Ready"):
        last = clips[clip]["frames"] - 1
        changes = [rest_expression(i, last, clip == "Ready") for i in range(last + 1)]
        assert all(abs(changes[0][k] - changes[-1][k]) < 1e-5 for k in changes[0])
        assert max(d["Blink"] for d in changes) == 1.0
    assert 1.74 < default_rig["size_m"][2] < 2.08
    assert len(clips) == 38 and all(c[2] in clips for c in CLIPS)
    for name, item in library["meshes"].items():
        assert sha(BASE / "art/blender" / manifest[name]["source"]) == item["source_sha256"], name
    for data, sub in [
        (stage["meshes"], "Stage"),
        (edges["meshes"], "Edges"),
        (library["meshes"], "Meshes"),
        (clips, "Animations"),
    ]:
        for name, spec in data.items():
            path = SOURCE / sub / spec["file"]
            assert path.read_bytes()[:18] == b"Kaydara FBX Binary", path
            assert sha(path) == spec["sha256"], path
    for key, digest in [*library["textures"].items(), *stage["textures"].items()]:
        assert sha(SOURCE / "Textures" / key) == digest, key
    for item in [*library["materials"].values(), *stage["materials"].values()]:
        path = item.get("texture")
        if path:
            assert (SOURCE / "Textures" / path).is_file(), path
        assert all(math.isfinite(c) for c in item["color"])
    props = {Path(m["file"]).stem for m in library["meshes"].values()} | set(stage["meshes"])
    areas = stage["actors"] + stage["evening"]["actors"]
    for item in areas:
        assert item["mesh"] in props
        assert len(item["location"]) == 3 and 0.01 < item["scale"] < 10.0
        assert all(math.isfinite(f) for f in item["location"])
    assert {key for key in stage["meshes"] if "Check" not in key} <= {item["mesh"] for item in areas}
    for sequence in [CAMERAS, CLIPS]:
        assert sequence[0][0] == 0 and sequence[-1][1] == END
        assert all(prev[1] == nxt[0] for prev, nxt in zip(sequence, sequence[1:]))
    for shot in CAMERAS:
        for frame in range(*shot[:2]):
            eye, at, lens, iris = camera(shot, frame)
            assert math.dist(eye, at) > 1.0 and math.dist(eye, hero(frame)) > 1.55
            assert eye[2] > 0.5 and 18 <= lens <= 120 and iris >= 1.0
    assert clips["QingxiDemo"]["frames"] == END + 1
    landmarks = clips["QingxiDemo"]["landmarks_m"]
    assert len(landmarks) >= 15
    for frame, refs in landmarks.items():
        assert 0 <= int(frame) < END
        assert 1.205 < math.dist(refs["Grip"], refs["BladeTip"]) < 1.217
        assert all(len(p) == 3 and all(math.isfinite(v) for v in p) for p in refs.values())
    with wave.open(str(SOURCE / "Audio/QingxiDemo.wav")) as f:
        assert f.getnchannels() == 2 and f.getsampwidth() == 2 and f.getframerate() == 48000
        assert f.getnframes() * FPS == END * f.getframerate()
    sounds = read(SOURCE / "Audio/sounds.json")
    assert len(sounds) == 22 and {"QX_Valley", "QX_Stream", "QX_Air", "QX_Moon", "QX_NightAir"} <= set(sounds)
    for sound, data in sounds.items():
        path = SOURCE / "Audio" / (sound + ".wav")
        assert sha(path) == data["sha256"]
        with wave.open(str(path)) as f:
            assert f.getnchannels() == data["channels"] and f.getframerate() == 48000
            assert f.getnframes() == data["frames"]
    errors = {
        name: max(c["max_joint_delta"][name + "_source_links_mm"] for c in clips.values())
        for name in ("native", "legacy")
    }
    assert max(errors.values()) < 0.5, errors
    return dict(
        check="Authoring assets and timing, independent of the engine",
        hero_triangles=default_rig["triangles"],
        facial_motion_mm=shapes,
        bones=37,
        source_actions=len(clips) - 1,
        sword_practice_actions=len(duel["actions"]),
        movement_transitions=len(duel["transitions"]),
        master_triangles=duel["master"]["triangles"],
        sword_foot_drift_mm=max(x['slip_mm'] for x in duel["actions"].values()),
        film_frames=END,
        frame_rate=FPS,
        camera_cuts=len(CAMERAS),
        seconds=END / FPS,
        sword_segments=len(edges["cues"]),
        environmental_and_action_sounds=len(sounds),
        stage_actors=len(stage["actors"]),
        evening_only_actors=len(stage["evening"]["actors"]),
        lantern_lights=len(stage["lights"]),
        skeletal_and_static_meshes=len(library["meshes"]),
        supplementary_sets=len(stage["meshes"]) - 3,
        textures=len(library["textures"].keys() | stage["textures"].keys()),
        fbx_round_trip_delta_mm=errors,
    )


if __name__ == "__main__":
    result = audit()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    out = BASE / "dist/unreal"
    out.mkdir(exist_ok=True, parents=True)
    (out / "sources.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf8")
