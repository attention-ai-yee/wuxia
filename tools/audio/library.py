"""Prepare the pinned CC0 one-shots, or read the compact copies under art/audio."""

from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys
from urllib.request import urlopen
from urllib.parse import quote
from functools import lru_cache

import numpy as np
from voices import BASE, WORK, SR, clock, rise, hz, rms, filt, rand, vary

ART = BASE / "art/audio"
BANK = ART / "tones"
SAMPLES = ART / "index.json"


def decode(path):
    return np.frombuffer(
        subprocess.check_output(
            [
                "ffmpeg",
                "-nostdin",
                "-loglevel",
                "error",
                "-i",
                str(path),
                "-ar",
                str(SR),
                "-ac",
                "1",
                "-f",
                "f32le",
                "-",
            ]
        ),
        dtype="<f4",
    ).astype(np.float64)


def category(path):
    for part, kind in [
        ("Solo Violin", "solo"),
        ("Violin Section", "ensemble"),
        ("Cello Section/spic", "cut"),
        ("Cello Section", "bass"),
        ("Woodwinds/Flute", "flute"),
        ("Strings/Harp", "harp"),
    ]:
        if part in path:
            return kind
    return "perc"


def tuning(y, name):
    t = re.search(r"_([A-G])(#?)([1-7])_", name)
    n = (int(t[3]) + 1) * 12 + dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[t[1]] + len(t[2])
    # The ensemble and LD flute libraries name middle C as C3. Solo
    # violin and the harp use C4. Spectral checks are in the source notes.
    return n if name.startswith(("LLVln_", "KSHarp_")) else n + 12


def prepare(repo=None):
    manifest = json.loads((ART / "vsco.json").read_text("utf8"))
    BANK.mkdir(parents=True, exist_ok=True)
    samples = {}
    for filename, sig in manifest["files"].items():
        if repo is not None:
            raw = (Path(repo) / filename).read_bytes()
        else:
            address = (
                "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/"
                + manifest["commit"]
                + "/"
                + quote(filename)
            )
            with urlopen(address, timeout=40) as resp:
                raw = resp.read()
        expected = hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest()
        if expected != sig:
            raise ValueError("Wrong upstream file: " + filename)
        source = WORK / "current.wav"
        source.write_bytes(raw)
        data = decode(source)
        kind = category(filename)
        m = np.max(abs(data))
        start = max(0, np.flatnonzero(abs(data) > m * 0.022)[0] - int(SR * 0.003))
        x = data[start:]
        end = {
            "solo": 3.95,
            "ensemble": 4.33,
            "bass": 4.8,
            "cut": 1.24,
            "harp": 3.28,
            "flute": 3.26,
            "perc": 2.93,
        }[kind]
        x = x[: round(SR * end)].copy()
        x[:33] *= np.linspace(0.0, 1.0, 33)
        x[-500:] *= np.linspace(1.0, 0.0, 500)
        x *= 0.853 / np.max(abs(x))
        key = Path(filename).stem
        out = BANK / (key + ".flac")
        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "f32le",
                "-ar",
                str(SR),
                "-ac",
                "1",
                "-i",
                "-",
                "-sample_fmt",
                "s16",
                "-compression_level",
                "8",
                str(out),
            ],
            input=x.astype("<f4").tobytes(),
            check=True,
        )
        note = tuning(x, key) if kind != "perc" else 0
        samples[key] = dict(
            kind=kind, note=note, path=filename, sha256=hashlib.sha256(out.read_bytes()).hexdigest()
        )
        print(key, note, round(len(x) / SR, 2), flush=True)
    SAMPLES.write_text(json.dumps(samples, indent=2), encoding="utf8")


@lru_cache(1)
def catalog():
    return json.loads(SAMPLES.read_text(encoding="utf8"))


@lru_cache(80)
def recorded(key):
    file = BANK / (key + ".flac")
    if hashlib.sha256(file.read_bytes()).hexdigest() != catalog()[key]["sha256"]:
        raise ValueError(key)
    source = decode(file)
    return filt(source, lo=37 if catalog()[key]["kind"] != "perc" else 24)


def select(kind, n):
    return min(
        (k for k, v in catalog().items() if v["kind"] == kind), key=lambda k: abs(n - catalog()[k]["note"])
    )


def change_speed(src, factor, seconds):
    t = clock(seconds)
    p = SR * t * factor if np.isscalar(factor) else np.cumsum(factor) - factor[0]
    return np.interp(p, np.arange(len(src)), src, left=0.0, right=0.0)


@lru_cache(1024)
def play(kind, n, seconds, variant=0, entry=0, tail=0):
    key = select(kind, n)
    src = recorded(key)
    rng = rand(n * 317 + int(seconds * 100) + variant * 387)
    attacked = kind in ("cut", "harp")
    bow = kind in ("solo", "ensemble", "bass")
    semitone = n - catalog()[key]["note"]
    sec = seconds
    if attacked:
        sec = min(seconds, len(src) / 2 ** (semitone / 12.0))
    t = clock(sec)
    scoops = entry * (1.0 - rise(t, 0.009, min(0.116, sec * 0.32))) + tail * rise(t, sec - 0.164, 0.109)
    if kind == "solo":
        scoops += 0.093 * np.sin(t * 33.61 + 0.17 * np.sin(t * 7)) * rise(t, 0.135, 0.32)
    if kind == "flute":
        scoops += 0.068 * np.sin(t * 32.05 + 0.51 * np.sin(t * 8.1)) * rise(t, 0.088, 0.3)
    shift = semitone + scoops + vary(rng, t, 9) * 0.0093 + rng.uniform(-0.017, 0.017)
    if not attacked:
        chop = int(SR * (0.023 if kind == "flute" else 0.052))
        src = src[chop:]
        if (len(src) / SR) < sec * 2 ** (semitone / 12.0) + 0.09:
            # Cross-loop a stable middle portion of the held string.
            seg = src[int(len(src) * 0.32) : int(len(src) * 0.78)]
            k = min(int(0.112 * SR), len(seg) // 6)
            blends = rise(np.arange(k), 0, k - 1)
            piece = np.r_[seg[:-k]].copy()
            piece[:k] = seg[-k:] * (1.0 - blends) + piece[:k] * blends
            src = np.r_[
                src[: int(len(src) * 0.32) + k],
                np.tile(np.roll(piece, -k), int((sec * SR * 3) / len(piece)) + 2),
            ]
    y = change_speed(src, 2 ** (shift / 12.0), sec)
    if not attacked:
        ramp = 0.035 if kind == "flute" else 0.088 if kind == "solo" else 0.187
        y *= rise(t, 0.0, min(ramp, sec * 0.24)) * (
            1 - rise(t, sec - min(sec * 0.33, ramp * 1.7), min(sec * 0.33, ramp * 1.7))
        )
        if kind == "solo":
            y = filt(y, lo=163, hi=6550)
    else:
        y *= 1.0 - rise(t, sec - 0.095, 0.09)
    measure = rms(y[: round(SR * (0.23 if attacked else sec))])
    return (y * (0.317 / max(0.019, measure))).astype(np.float32)


if __name__ == "__main__":
    prepare(sys.argv[1] if len(sys.argv) > 1 else None)
