"""Deterministic source/filter instruments for Qingxi. No recorded samples."""

from pathlib import Path
from math import pi, sin, sqrt
from functools import lru_cache
import os
import subprocess
import wave

import numpy as np
from scipy.signal import butter, sosfilt, oaconvolve, lfilter

BASE = Path(__file__).resolve().parents[2]
OUT = BASE / "game/assets/audio"
WORK = BASE / "dist/work/a22"
SR = 44100
TAU = pi * 2
OUT.mkdir(parents=True, exist_ok=True)
WORK.mkdir(parents=True, exist_ok=True)


def clock(sec):
    return np.arange(round(SR * sec), dtype=np.float64) / SR


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12.0)


def rand(seed):
    return np.random.default_rng(seed)


def rise(t, start, length):
    v = np.clip((t - start) / max(0.00001, length), 0.0, 1.0)
    return v * v * (3.0 - 2.0 * v)


def release(t, decay, attack=0.002):
    return np.exp(-t / decay) * (-np.expm1(-t / attack))


def rms(x):
    return float(np.sqrt(np.mean(x * x) + 1e-22))


def unit(x):
    return x / rms(x)


def filt(x, lo=0, hi=0, order=2):
    if lo and hi:
        return sosfilt(butter(order, [lo, hi], btype="bandpass", fs=SR, output="sos"), x, axis=0)
    return sosfilt(
        butter(order, lo or hi, btype="highpass" if lo else "lowpass", fs=SR, output="sos"), x, axis=0
    )


def air(rng, t, lo, hi):
    return unit(filt(rng.normal(0, 1, len(t)), lo, hi))


def vary(rng, t, rate):
    n = max(4, int(rate * t[-1]) + 2)
    x = np.arange(n) / rate
    return np.interp(t, x, rng.normal(0.0, 1.0, n))


def phase(f):
    return np.cumsum(f, dtype=np.float64) * (TAU / SR)


def halo(x, sec=0.97, delay=0.018, color=6400, seed=4217, loop=False):
    """Decorrelated early reflections and diffuse, frequency-dependent tails."""
    rng = rand(seed)
    t = clock(sec)
    wet = []
    for k in range(2):
        reflection = np.zeros(len(t))
        for d, v in [(0.0, 0.27), (0.019, 0.22), (0.034, 0.215), (0.062, 0.19), (0.092, 0.149), (0.14, 0.092)]:
            reflection[round(SR * (delay + d + rng.uniform(0, 0.012)))] = v * rng.choice([1, -1])
        noise = np.zeros(len(t))
        for lo, hi, slope, gain in [(100, 638, 5.0, 0.55), (567, 2736, 6.6, 0.86), (2715, color, 10.0, 0.35)]:
            noise += air(rng, t, lo, hi) * np.exp(-slope * t / sec) * gain
        noise *= rise(t, delay, 0.02)
        ir = reflection + 0.89 * noise / np.linalg.norm(noise)
        dry = x if x.ndim == 1 else x[:, k] * 0.64 + x[:, 1 - k] * 0.36
        v = oaconvolve(dry.astype(np.float32), ir.astype(np.float32))
        if loop:
            v[: len(v) - len(x)] += v[len(x) :]
        wet.append(v[: len(x)])
    return np.column_stack(wet)


def render(name, x, peak=0.81, ogg=False, rms_db=None, loop=False):
    assert np.all(np.isfinite(x)) and np.max(np.abs(x)) > 1e-8, name
    x = x.astype(np.float64)
    x -= x.mean(axis=0)
    if not loop:
        n = min(len(x) // 8, round(SR * 0.026))
        x[-n:] *= np.linspace(1, 0, n).reshape((-1,) + (1,) * (x.ndim - 1))
        x[:13] *= np.linspace(0, 1, 13).reshape((-1,) + (1,) * (x.ndim - 1))
    else:
        # Remove tiny residual DC error at the join after processing or encoding.
        m = min(int(SR * 0.008), len(x) // 4)
        ramp = rise(np.arange(m, dtype=np.float64), 0, m - 1).reshape((-1,) + (1,) * (x.ndim - 1))
        x[-m:] += ramp * (x[0] - x[-1])
    if rms_db is not None:
        x = x * (10 ** (rms_db / 20) / rms(x))
        x = peak * np.tanh(x / peak)
    else:
        x *= peak / np.max(np.abs(x))
    dest = (WORK if ogg else OUT) / (name + ".wav")
    with wave.open(str(dest), "wb") as f:
        f.setparams((1 if x.ndim == 1 else 2, 2, SR, 0, "NONE", "not compressed"))
        f.writeframes((x * 32766).round().astype("<i2").tobytes())
    if ogg:
        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(dest),
                "-codec:a",
                "libvorbis",
                "-q:a",
                "5.6",
                "-metadata",
                "artist=Jianyin",
                "-metadata",
                "title=" + name,
                str(OUT / (name + ".ogg")),
            ],
            check=True,
        )
    print(
        "%-17s %6.2fs  peak %5.2fdB   RMS %5.2fdB"
        % (name, len(x) / SR, 20 * np.log10(np.max(abs(x))), 20 * np.log10(rms(x))),
        flush=True,
    )


def resonant(raw, frequencies, gains, qs):
    result = np.zeros_like(raw)
    for f, g, q in zip(frequencies, gains, qs):
        decay = np.exp(-pi * f / (SR * q))
        result += g * lfilter(
            [1 - decay, 0.0, decay - 1], [1.0, -2 * decay * np.cos(TAU * f / SR), decay**2], raw
        )
    return result


@lru_cache(2048)
def wire(key, n, variant=0, turn=0):
    """A pair of split partials, pick position, longitudinal modes and wood body."""
    rng = rand(907 + n * 43 + variant * 111 + int(turn * 123) + len(key) * 81)
    hard = key == "pi"
    deep = key == "qin"
    harmonic = key == "fan"
    sec = 1.48 if hard else 4.28 if deep else 3.36
    t = clock(sec)
    f = hz(n + rng.uniform(-0.031, 0.032))
    stiffness = 0.000137 if deep else 0.000072 if hard else 0.000043
    pick = rng.uniform(0.075, 0.127) if hard else rng.uniform(0.116, 0.19) if deep else rng.uniform(0.1, 0.174)
    pitch = 0.194 * np.exp(-t * 34) + 0.023 * np.exp(-t * 5.2)
    if turn:
        if turn == -1:
            pitch -= 1.93 * (1.0 - rise(t, 0.029, 0.132))
        elif turn == -2:
            pitch -= 0.31 * (1.0 - rise(t, 0.03, 0.11)) + 1.84 * rise(t, 0.282, 0.193)
        else:
            pitch += turn * rise(t, 0.087, 0.134) * (1.0 - rise(t, 0.356, 0.181))
    pitch += (
        rise(t, 0.097, 0.251) * (0.061 if turn else 0.018) * np.sin(TAU * t * 4.31 + np.sin(8 * t) * 0.181)
    )
    p = phase(f * 2 ** (pitch / 12.0))
    y = np.zeros_like(t)
    decay = 0.227 if hard else 0.801 if deep else 0.61
    for j in range(1, min(43, int(13100 / f))):
        r = j * sqrt(1 + stiffness * j * j)
        weight = (abs(sin(pi * pick * j)) + 0.065) * rng.uniform(0.78, 1.24)
        weight *= j ** (-0.87 if hard else -1.0 if deep else -1.16)
        if harmonic:
            weight *= 0.1 if j > 3 else 0.81
        if deep and j == 1:
            weight *= 1.38
        if j == 2:
            weight *= 1.18
        if j > 9:
            weight *= np.exp(-0.063 * (j - 9))
        length = decay / (0.79 + j * 0.056 + j * j * (0.0039 if hard else 0.009))
        if j > 8:
            length += 0.028
        end = min(len(t), int(SR * length * 6.25))
        tp = t[:end]
        angle = p[:end] * r + rng.uniform(-0.46, 0.46)
        sig = np.sin(angle)
        if j < 10:
            sig = sig * 0.773 + np.sin(angle * (1 + 0.00109 + rng.uniform(-0.0004, 0.00029)) + 0.8) * 0.227
        y[:end] += weight * sig * np.exp(-tp / length)
    y *= rise(t, 0, 0.0022)
    s = air(rng, t, 960, 8591) * release(t, 0.014, 0.0007) * (0.149 if hard else 0.068)
    brushed = air(rng, t, 148, 2184) * release(t, 0.042, 0.00041)
    s += 0.088 * brushed + 0.052 * air(rng, t, 2510, 5590) * release(t, 0.049)
    if turn and not hard:
        s += 0.041 * air(rng, t, 1350, 4110) * np.exp(-(((t - 0.116) / 0.063) ** 2))
    body = resonant(
        brushed,
        [108, 247, 358, 608, 936, 1796],
        [1.0, 1.27, 0.82, 0.72, 0.424, 0.212],
        [11, 18, 21, 24, 26, 21],
    )
    y += s + 0.19 * body
    y = filt(y, 48 if deep else 84, 8550 if hard else 6697)
    y /= max(0.02, rms(y[: int(SR * 0.22)]) * 2.7)
    return y.astype(np.float32)


@lru_cache(512)
def windpipe(n, seconds, variant, lower, entry, exit_):
    """Breathy xiao or brighter dizi. Portamento is in semitones, not Hz."""
    rng = rand(1023 + n * 500 + variant * 293 + round(seconds * 112))
    dur = max(0.128, seconds)
    t = clock(dur + 0.069)
    k = t / dur
    cone = rng.uniform(0.036, 0.079) if lower else rng.uniform(0.024, 0.052)
    bend_start = min(cone, dur * 0.21)
    drift = vary(rng, t, 8) * 0.027
    vibr = (
        rise(t, 0.115, 0.39)
        * (0.073 + 0.031 * lower)
        * np.sin(32.2 * t + 0.58 * np.sin(9.3 * t) + rng.uniform(0.0, 1.15))
    )
    scoop = entry * (1.0 - rise(t, 0.004, bend_start))
    if abs(entry) < 0.01:
        scoop = -0.169 * np.exp(-t * 39)
    exittime = dur * 0.8 if dur < 0.38 else dur - 0.138
    scoop += exit_ * rise(t, exittime, 0.105 if dur > 0.354 else 0.052)
    if variant == 2 and seconds > 0.71:
        scoop += 1.94 * (rise(t, 0.165, 0.018) - rise(t, 0.222, 0.021))
    p = phase(hz(n) * 2 ** ((vibr + drift + scoop) / 12.0))
    breath = air(rng, t, 460, 5960)
    modulation = 1.0 + 0.052 * vary(rng, t, 12) + 0.034 * np.sin(31.98 * t) * rise(t, 0.12, 0.27)
    a = (
        modulation
        * rise(t, 0, min(dur * 0.29, 0.069 if lower else 0.043))
        * (1.0 - rise(t, exittime, dur - exittime + 0.06))
    )
    a *= 1.0 + 0.069 * np.sin(7 * t + 0.15) - 0.082 * k
    numbers = (
        [1.0, 0.221, 0.149, 0.056, 0.024, 0.014]
        if lower
        else [1.0, 0.385, 0.303, 0.18, 0.129, 0.048, 0.045, 0.026]
    )
    y = np.zeros_like(t)
    for j, g in enumerate(numbers, 1):
        rp = p * j + rng.uniform(-0.66, 0.66) + 0.019 * j * breath
        y += np.sin(rp) * g * np.maximum(a, 0.0) ** (1 + j * 0.094)
    puff = air(rng, t, 811 if lower else 1490, 6431) * (0.115 if lower else 0.078)
    puff += air(rng, t, 176, 423) * 0.071
    body = resonant(breath, [hz(n), hz(n) * 2.0, hz(n) * 3.0], [1.0, 0.64, 0.43], [13, 15, 5])
    y += (0.5 * body + puff) * (0.91 * a + 0.48 * release(t, 0.097))
    y += air(rng, t, 3520, 8211) * 0.076 * release(t, 0.034)
    return (filt(y, 121, 7052) * 0.72).astype(np.float32)


@lru_cache(384)
def bowed(n, seconds, variant=0, solo=False):
    rng = rand(19932 + n * 21 + variant * 31 + int(seconds * 100))
    t = clock(seconds + 0.126)
    freq = hz(n)
    amp = rise(t, 0.003, min(seconds * 0.27, 0.146)) * (1.0 - rise(t, seconds - 0.14, 0.26))
    amp *= 1.0 + 0.045 * vary(rng, t, 9.0)
    shift = np.exp(-t * (22 if solo else 32)) * (-0.62 if solo else -0.097)
    shift += (
        np.sin(31 * t + 0.956 * np.sin(7 * t) + variant) * (0.172 if solo else 0.058) * rise(t, 0.064, 0.28)
    )
    shift += vary(rng, t, 12) * 0.03
    y = np.zeros_like(t)
    for detune in [-0.009, 0.016] if solo else [-0.086, -0.021, 0.051]:
        osc = phase(freq * 2 ** ((shift + detune + 0.018 * vary(rng, t, 6)) / 12))
        y += np.sin(osc) + 0.41 * np.sin(osc * 2) + 0.21 * np.sin(osc * 3)
        y += 0.73 * (2 / np.pi) * np.arctan(8 * np.tan(osc * 0.5))
    y += 0.102 * air(rng, t, 600, 7372)
    if solo:
        y = 0.46 * y + resonant(
            y, [461, 843, 1310, 2190, 3028], [0.96, 1.11, 0.885, 0.68, 0.25], [3, 6, 7, 4, 6]
        )
    else:
        y = filt(y, 45, 1642)
    return (0.253 * y * amp).astype(np.float32)
