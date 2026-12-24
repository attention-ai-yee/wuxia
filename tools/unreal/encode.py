"""Only label native Movie Render Queue frames as Unreal. Keep DCC renders separate."""

import argparse
import json
import sys
import subprocess
import struct
import hashlib
from pathlib import Path

BASE = Path(__file__).resolve().parents[2]
PROJ = BASE / "unreal/Qingxi"
sys.path.insert(0, str(PROJ / "Content/Python"))
from qx_shots import END, FPS, CAMERAS


def inspect_sequence(movie):
    """Detect blank shots, frozen cameras and missing cuts in the decoded movie."""
    pixels = subprocess.check_output(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-xerror",
            "-i",
            str(movie),
            "-map",
            "0:v:0",
            "-vf",
            "scale=96:54:flags=area,format=gray",
            "-f",
            "rawvideo",
            "-",
        ]
    )
    area = 96 * 54
    if len(pixels) != END * area:
        raise ValueError("Decoded frame count mismatch")
    samples = [pixels[i : i + area] for i in range(0, len(pixels), area)]

    def mad(a, b):
        return round(sum(abs(x - y) for x, y in zip(a, b)) / area, 3)

    checks = []
    for first, stop, *_ in CAMERAS:
        group = samples[first:stop]
        means = [sum(frame) / area for frame in group]
        travel = mad(group[0], group[-1])
        cut = mad(samples[first - 1], group[0])
        if min(means) < 2.0 or max(means) > 253.0 or travel < 0.75 or cut < 1.5:
            raise ValueError(
                f"Review frames in [{first}, {stop}). Luma {min(means):.2f}-{max(means):.2f}, motion {travel}, cut {cut}"
            )
        checks.append(
            dict(
                first=first,
                last=stop - 1,
                mean_luma=round(sum(means) / len(means), 2),
                change_at_cut=cut,
                change_over_shot=travel,
            )
        )
    return checks


def encode(engine):
    if engine == "Unreal":
        record = json.loads((PROJ / "Saved/Jianyin/import.json").read_text("utf8"))
        if not record.get("ready") or not record.get("render_preset"):
            raise ValueError("Missing completed Unreal build")
        directory = (PROJ / record["render_folder"]).resolve()
        if not directory.is_relative_to((PROJ / "Saved/MovieRenders").resolve()):
            raise ValueError("Unexpected render folder")
        mask = "Qingxi_%04d.png"
        label = "Unreal Engine " + record["version"]
    elif engine == "Blender":
        directory = BASE / "dist/work/ue5/frames"
        mask = "%04d.png"
        label = "Blender Cycles lighting study"
    else:
        raise ValueError(engine)
    dest = BASE / "dist/unreal" / engine
    dest.mkdir(exist_ok=True, parents=True)
    movie = dest / ("Qingxi-" + engine + ".mp4")
    frames = hashlib.sha256()
    sizes = set()
    for i in range(END):
        file = directory / (mask % i)
        if not file.is_file():
            raise FileNotFoundError(file)
        data = file.read_bytes()
        if data[:8] != b"\x89PNG\r\n\x1a\n" or data[-8:-4] != b"IEND":
            raise ValueError("Corrupt frame " + str(file))
        sizes.add(struct.unpack(">II", data[16:24]))
        frames.update(data)
    assert len(sizes) == 1, sizes
    width, height = next(iter(sizes))
    assert width / height == 16 / 9
    music = PROJ / "SourceArt/Audio/QingxiDemo.wav"
    run = [
        "ffmpeg",
        "-nostdin",
        "-loglevel",
        "error",
        "-y",
        "-framerate",
        str(FPS),
        "-start_number",
        "0",
        "-i",
        str(directory / mask),
        "-i",
        str(music),
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-t",
        str(END / FPS),
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-threads",
        "6",
        "-crf",
        "16",
        "-c:a",
        "aac",
        "-b:a",
        "256k",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=青溪演武 / " + label,
        "-metadata",
        "comment=" + label,
        str(movie),
    ]
    subprocess.run(run, check=True)
    meta = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "stream=nb_frames,codec_name,channels,avg_frame_rate,duration,width,height",
                "-of",
                "json",
                str(movie),
            ]
        )
    )
    video, sound = meta["streams"]
    assert int(video["nb_frames"]) == END and int(video["width"]) == width and int(video["height"]) == height
    assert sound["channels"] == 2 and abs(float(sound["duration"]) - END / FPS) < 0.028
    subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-xerror",
            "-i",
            str(movie),
            "-map",
            "0:a:0",
            "-f",
            "null",
            "-",
        ],
        check=True,
    )
    shots = inspect_sequence(movie)
    meta.update(
        source=label,
        shots=shots,
        frame_digest=frames.hexdigest(),
        movie_sha256=hashlib.sha256(movie.read_bytes()).hexdigest(),
    )
    movie.with_suffix(".json").write_text(
        json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf8"
    )
    print(movie, meta)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("renderer", choices=["Unreal", "Blender"])
    encode(parser.parse_args().renderer)
