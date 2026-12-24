"""Zip the clean UAT archive and check every runtime file against the result."""

from pathlib import Path
import argparse, hashlib, re
from zipfile import ZipFile, ZIP_DEFLATED

OUT = Path(__file__).resolve().parents[2] / "dist/unreal"


def package(version):
    if not re.fullmatch(r"[\w-]+(?:\.[\w-]+)*", version):
        raise ValueError(version)
    source = OUT / f"Win64-{version}"
    if (source / "Windows/Qingxi.exe").exists():
        source = source / "Windows"
    for key in [
        "Qingxi.exe",
        "Qingxi/Binaries/Win64/Qingxi.exe",
        "Qingxi/Content/Paks/Qingxi-Windows.utoc",
        "Qingxi/Content/Paks/Qingxi-Windows.ucas",
        "试玩说明.txt",
        "Credits/CREDITS.txt",
        "Credits/OFL-NotoSansSC.txt",
        "Credits/OFL-MaShanZheng.txt",
    ]:
        if not (source / key).is_file():
            raise FileNotFoundError(key)
    file = OUT / f"Jianyin-UE5-{version}-Win64.zip"
    digests = {}
    with ZipFile(file.with_suffix(".zip.tmp"), "w", compression=ZIP_DEFLATED, compresslevel=5) as z:
        for p in sorted(source.rglob("*")):
            rel = p.relative_to(source)
            if not p.is_file() or "Saved" in rel.parts or p.name.startswith("Manifest_"):
                continue
            if rel.parts[0] not in (
                "Qingxi",
                "Engine",
                "Credits",
                "试玩说明.txt",
                "Qingxi.exe",
                "NOTICES.txt",
            ):
                raise ValueError(f"Not a runtime asset: {rel}")
            if (
                p.suffix.lower() in (".log", ".pdb", ".tmp", ".dmp", ".key", ".pem", ".py", ".user")
                or p.is_symlink()
            ):
                raise ValueError(str(p))
            name = "Jianyin/" + rel.as_posix()
            with p.open("rb") as f:
                digests[name] = hashlib.file_digest(f, "sha256").hexdigest()
            z.write(p, name)
    with ZipFile(file.with_suffix(".zip.tmp")) as z:
        if set(z.namelist()) != set(digests):
            raise RuntimeError("File set mismatch")
        for key, digest in digests.items():
            with z.open(key) as f:
                if hashlib.file_digest(f, "sha256").hexdigest() != digest:
                    raise ValueError(key)
    file.with_suffix(".zip.tmp").replace(file)
    with file.open("rb") as f:
        digest = hashlib.file_digest(f, "sha256").hexdigest()
    file.with_suffix(".sha256").write_text(digest + "  " + file.name + "\n", encoding="utf8")
    print(file, len(digests), "verified files", file.stat().st_size, "bytes", digest)


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("version")
    package(args.parse_args().version)
