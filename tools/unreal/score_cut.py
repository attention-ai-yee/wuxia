"""Assemble a 13.8 second stereo cue from the game's own stems and effects."""

from pathlib import Path
import math, sys, subprocess, wave, shutil, hashlib, json
import numpy as np

BASE = Path(__file__).resolve().parents[2]
U = BASE / "unreal/Qingxi"
sys.path.insert(0, str(U / "Content/Python"))
from qx_shots import FPS, END

DEST = U / "SourceArt/Audio"
AUDIO = BASE / "game/assets/audio"
DEST.mkdir(parents=True, exist_ok=True)
SR = 48000
samples = round(END * SR / FPS)
mix = np.zeros((samples, 2), np.float64)


def stem(name, seconds=0.0):
    path = next(p for ext in (".wav", ".ogg") if (p := AUDIO / (name + ext)).exists())
    command = [
        "ffmpeg",
        "-nostdin",
        "-v",
        "error",
        "-ss",
        str(seconds),
        "-i",
        str(path),
        "-vn",
        "-f",
        "f32le",
        "-ar",
        str(SR),
        "-ac",
        "2",
        "-",
    ]
    return np.frombuffer(subprocess.check_output(command), dtype="<f4").reshape(-1, 2)


def cue(frame, name, level, pan=0.0, skip=0.0):
    sound = stem(name, skip)
    first = round(frame * SR / FPS)
    size = min(len(sound), len(mix) - first)
    mix[first : first + size] += sound[:size] * np.array([math.sqrt(1.0 - pan), math.sqrt(1.0 + pan)]) * level


cue(0, "valley", 0.739, 0.0, 0.24)
cue(0, "breeze", 0.244, 0.0, 0.1)
cue(0, "brook", 0.097, 0.43)
cue(16, "bird_b", 0.107, -0.46)
cue(80, "chimes", 0.158, 0.57)
for j, frame in enumerate(range(0, 72, 12)):
    cue(frame, "step" + ("", "_b", "_c")[j % 3], 0.161, (-1) ** j * 0.103)
    if j % 2:
        cue(frame, "cloth", 0.086, 0.14)
for frame, name, volume, pan in [
    (65, "draw", 0.334, 0.13),
    (122, "cloth", 0.193, -0.22),
    (147, "slash", 0.523, -0.19),
    (169, "backcut", 0.475, 0.18),
    (194, "circlecut", 0.589, -0.18),
    (213, "step_c", 0.187, 0.21),
    (226, "cloth", 0.163, -0.23),
    (241, "deflect", 0.413, 0.06),
    (253, "dash", 0.512, 0.33),
    (264, "step_b", 0.291, 0.34),
    (272, "pursuit", 0.527, 0.22),
    (282, "slash", 0.391, -0.24),
    (301, "step", 0.18, 0.15),
    (319, "gather", 0.343, -0.28),
    (337, "heavycut", 0.63, -0.07),
    (343, "wind", 0.32, 0.19),
    (355, "step_c", 0.23, -0.16),
    (367, "cloth", 0.165, 0.23),
    (372, "chimes_b", 0.135, -0.3),
]:
    cue(frame, name, volume, pan)
t = np.arange(samples) / SR
mix *= np.clip(t / 0.107, 0.0, 1.0)[:, None]
mix *= np.clip((END / FPS - t) / 0.684, 0.0, 1.0)[:, None]
mix = np.tanh(mix * 1.18)
mix *= min(1.0, 0.873 / np.max(np.abs(mix)))
out = DEST / "QingxiDemo.wav"
with wave.open(str(out), "wb") as f:
    f.setparams((2, 2, SR, 0, "NONE", "not compressed"))
    f.writeframes(np.round(mix * 32767.0).astype("<i2").tobytes())
for name in ["CREDITS.txt", "VSCO-LICENSE.txt"]:
    shutil.copy2(BASE / "art/audio" / name, DEST / name)
assert len(mix) == samples and np.isfinite(mix).all()
print(out, END / FPS, "sec", round(20.0 * np.log10(np.max(np.abs(mix))), 2), "dBFS")

# Keep the uncut piece at its original musical loop point. The ambience,
# birds, and water have different periods to avoid obvious repeating cues.
inventory = {}


def write_sound(name, data):
    data = np.array(data, dtype=np.float64)
    if data.ndim == 1:
        data = data[:, None]
    assert np.isfinite(data).all() and 0.001 < np.max(np.abs(data)) < 1.8
    data *= min(1.0, 0.92 / np.max(np.abs(data)))
    filename = DEST / (name + ".wav")
    with wave.open(str(filename), "wb") as f:
        f.setparams((data.shape[1], 2, SR, 0, "NONE", "not compressed"))
        f.writeframes(np.round(data * 32767.0).astype("<i2").tobytes())
    inventory[name] = dict(
        frames=len(data), channels=data.shape[1], sha256=hashlib.sha256(filename.read_bytes()).hexdigest()
    )


write_sound("QX_Valley", stem("valley"))
write_sound("QX_Moon", stem("highlands"))
write_sound("QX_Stream", stem("brook").mean(axis=1))
night = np.tile(stem("crickets"), (2, 1)) * 0.36
for start, source, gain in [(3.4, "temple", 0.197), (20.17, "chimes_b", 0.096), (35.721, "bird_c", 0.083)]:
    i = round(start * SR)
    part = stem(source)
    night[i : i + len(part)] += part * gain
write_sound("QX_NightAir", night)
air = np.tile(stem("breeze"), (3, 1)) * 0.58
for when, name, gain, pan in [
    (1.64, "bird_b", 0.184, -0.63),
    (4.7, "chimes", 0.132, 0.66),
    (13.12, "bird_c", 0.184, 0.73),
    (14.7, "bird", 0.124, 0.82),
    (24.8, "chimes_b", 0.143, -0.52),
    (30.4, "bird", 0.123, -0.39),
    (44.3, "bird_b", 0.162, 0.67),
    (49.52, "chimes", 0.104, 0.43),
    (57.63, "bird_c", 0.147, -0.71),
]:
    start = round(when * SR)
    layer = stem(name)
    air[start : start + len(layer)] += layer * gain * np.array([math.sqrt(1.0 - pan), math.sqrt(1.0 + pan)])
write_sound("QX_Air", air)
for name in (
    "step",
    "step_b",
    "step_c",
    "jump",
    "air_step",
    "land",
    "cloth",
    "draw",
    "slash",
    "backcut",
    "circlecut",
    "deflect",
    "brace",
    "dash",
    "heavycut",
    "ultimate",
    "gather",
):
    write_sound("QX_" + name, stem(name))
print("Exploration music, river, wind and 17 action cues")
(DEST / "sounds.json").write_text(json.dumps(inventory, indent=2) + "\n", encoding="utf8")
