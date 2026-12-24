"""Create a self-contained, allowlisted Qingxi source package for the Unreal Editor.

The clean source archive contains the interchange assets, not any Epic binaries,
editor/launcher logs or user settings. A verified native build can be archived
separately with the content it has already created.
"""

import argparse
import hashlib
import json
import re
from zipfile import ZIP_DEFLATED, ZipFile

from verify_sources import BASE, U, SOURCE, audit, read, sha

DIST = BASE / "dist/unreal"


def files(native):
    yield BASE / "tools/unreal/preview.ps1"
    yield BASE / "tools/unreal/encode.py"
    yield BASE / "tools/unreal/performance.py"
    yield BASE / "tools/unreal/test_controls.ps1"
    yield BASE / "tools/unreal/input_stage.py"
    yield BASE / "tools/unreal/assess_play.py"
    for name in ("duel_assets.ps1","compile.ps1","spar_check.ps1","assess_duel.py","test_duel.ps1","test_startup.ps1","win64.ps1",
                 "portable.py","ui_type.py","sword_art.py","stride_links.py","proportions.py","paired_cast.py","export_scene.py"):
        yield BASE / "tools/unreal" / name
    if (DIST/"Blender/Qingxi-Swordsmen.blend").exists():
        yield DIST/"Blender/Qingxi-Swordsmen.blend"
    yield BASE / "tests/duel/RulesTests.cpp"
    yield BASE / "game/assets/fonts/OFL-NotoSansSC.txt"
    for ext in ("*.cpp","*.h","*.cs"):
        yield from sorted((U/"Source").rglob(ext))
    yield from sorted((U/"Content/Type").glob("*.ttf"))
    yield SOURCE / "Duel/duel.json"
    for ext in ("*.fbx","*.wav"):
        yield from sorted((SOURCE/"Duel").glob(ext))
    yield U / "Qingxi.uproject"
    yield U / "README.md"
    yield U / "试玩说明.txt"
    yield BASE / "game/assets/fonts/OFL-MaShanZheng.txt"
    for name in ("DefaultEngine.ini", "DefaultGame.ini", "DefaultInput.ini", "DefaultGameUserSettings.ini"):
        path = U / "Config" / name
        if path.exists():
            yield path
    yield from sorted((U / "Content/Python").glob("*.py"))
    yield U / "Content/Python/player.dsl"
    art = read(SOURCE / "roundtrip.json")
    stage = read(SOURCE / "stage.json")
    edges = read(SOURCE / "edges.json")
    for filename in [
        "roundtrip.json",
        "stage.json",
        "edges.json",
        "Audio/QingxiDemo.wav",
        "Audio/sounds.json",
        "Audio/CREDITS.txt",
        "Audio/VSCO-LICENSE.txt",
    ]:
        yield SOURCE / filename
    for key in read(SOURCE / "Audio/sounds.json"):
        yield SOURCE / "Audio" / (key + ".wav")
    for name in sorted(art["textures"].keys() | stage["textures"].keys()):
        yield SOURCE / "Textures" / name
    for directory, entries in (
        ("Stage", stage["meshes"]),
        ("Edges", edges["meshes"]),
        ("Animations", art["actions"]),
        ("Meshes", art["meshes"]),
    ):
        for obj in entries.values():
            yield SOURCE / directory / obj["file"]
    if native:
        build = read(U / "Saved/Jianyin/import.json")
        verify = read(U / "Saved/Jianyin/verified.json")
        if not build["ready"] or not verify["passed"] or build["version"] != verify["version"]:
            raise RuntimeError("Run Build and Verify on the same native project first.")
        player = read(U / "Saved/Jianyin/duel.json")
        for key, digest in player["hashes"].items():
            if sha(SOURCE/"Duel"/key)!=digest:
                raise RuntimeError("Stale duel asset: " + key)
        if not player["ready"] or player["owner_map"] != build["map"]:
            raise RuntimeError("Player maps are from a different lighting pass.")
        for key in ["map", "free_map", "moon_map", "play_map", "play_moon"]:
            if (build | player)[key] != verify["levels"][key]["path"]:
                raise RuntimeError("A new scene needs native verification")
        # Only import the current take. Older experiments stay local.
        current = {
            s.split("/")[-1].split(".")[0]
            for s in (
                build["map"],
                build["free_map"],
                build["moon_map"],
                player["play_map"],
                player["play_moon"],
                build["sequence"],
                build.get("render_preset", ""),
            )
        }
        for p in sorted((U / "Content/Qingxi").rglob("*")):
            if p.suffix not in [".uasset", ".umap", ".uexp", ".ubulk"]:
                continue
            if p.parent.name in ("Player","Hero","Actions","Edges"):
                continue
            if p.parent.name=="Jianghu" and p.stem in ("A_Idle","A_Ready","A_QingxiDemo"):
                continue
            # Keep the generation linked to the new bind pose. The original
            # large hat and old sword plane can remain in local study maps.
            if p.parent.name=="Duel" and p.name.startswith(("SK_", "A_")):
                continue
            if p.parent.name=="Town" and p.name.startswith("SM_Edge_"):
                continue
            if p.parent.name == "Scenes" and p.stem not in current:
                continue
            yield p


def assemble(native):
    source = audit()
    key = "Qingxi-Native" if native else "Qingxi-Import"
    DIST.mkdir(exist_ok=True, parents=True)
    archive = DIST / (key + ".zip")
    temp = archive.with_suffix(".zip.tmp")
    checks = {}

    def record(dest, rel, data):
        if rel in checks:
            raise ValueError("Name collision: " + rel)
        dest.writestr(rel, data)
        checks[rel] = hashlib.sha256(data).hexdigest()

    with ZipFile(temp, "w", compression=ZIP_DEFLATED, compresslevel=6) as z:
        for p in files(native):
            if p.is_symlink() or not p.resolve().is_relative_to(BASE.resolve()) or ".." in p.parts:
                raise ValueError(str(p))
            name = p.relative_to(BASE).as_posix()
            data = p.read_bytes()
            if p.suffix == ".ini":
                data = re.sub(rb"(?ms)^\[/Script/AndroidFileServerEditor\.[^\[]*", b"", data)
                if re.search(rb"(?im)^\s*(?:securitytoken|password|apikey|secretkey)\s*=\s*\S", data):
                    raise ValueError("Refusing to package local credentials in " + name)
            if not native and p.name == "DefaultEngine.ini":
                data = re.sub(
                    rb"(?m)^(EditorStartupMap|GameDefaultMap)=/Game/Qingxi/Scenes/L_(?:Spar|Qingxi)_\d+\r?$",
                    rb"\1=/Engine/Maps/Entry",
                    data,
                )
            if not native and p.name == "DefaultInput.ini":
                data = re.sub(rb"(?sm)^; BEGIN Qingxi preview\r?\n.*?^; END Qingxi preview\r?\n?", b"", data)
                data = re.sub(rb"(?sm)^; BEGIN Qingxi travel\r?\n.*?^; END Qingxi travel\r?\n?", b"", data)
                if not data.strip():
                    continue
            record(z, name, data)
        if native:
            # Do not include full build logs or absolute paths from the machine.
            build = read(U / "Saved/Jianyin/import.json")
            clean = {
                k: v
                for k, v in build.items()
                if k
                in (
                    "version",
                    "ready",
                    "map",
                    "free_map",
                    "moon_map",
                    "sequence",
                    "frames",
                    "cameras",
                    "render_preset",
                    "render_folder",
                    "meshes",
                    "materials",
                    "animations",
                    "sound",
                    "face",
                    "rest_faces",
                    "exploration_audio",
                    "axes",
                    "collidable",
                    "nanite",
                )
            }
            record(z, "unreal/Qingxi/Saved/Jianyin/import.json", json.dumps(clean, indent=2).encode())
            record(
                z, "unreal/Qingxi/Saved/Jianyin/duel.json", (U / "Saved/Jianyin/duel.json").read_bytes()
            )
            record(
                z,
                "unreal/Qingxi/Saved/Jianyin/verified.json",
                (U / "Saved/Jianyin/verified.json").read_bytes(),
            )
        record(z, "sources.json", json.dumps(source, indent=2).encode())
        z.writestr("SHA256SUMS.txt", "".join(f"{v}  {name}\n" for name, v in sorted(checks.items())))
    with ZipFile(temp, "r") as z:
        if set(z.namelist()) != set(checks) | {"SHA256SUMS.txt"}:
            raise RuntimeError("Unexpected archive entry")
        for name, digest in checks.items():
            if hashlib.sha256(z.read(name)).hexdigest() != digest:
                raise ValueError("Failed archive round trip: " + name)
    temp.replace(archive)
    digest = sha(archive)
    archive.with_suffix(".sha256").write_text(digest + "  " + archive.name + "\n", encoding="utf8")
    print(archive, archive.stat().st_size, "bytes", len(checks), "files", digest)


if __name__ == "__main__":
    arg = argparse.ArgumentParser()
    arg.add_argument("--native", action="store_true")
    assemble(arg.parse_args().native)
