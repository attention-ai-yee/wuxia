"""Original Qingxi motifs and arrangements, in quarter-note units. Four beats per bar.
A score is mixed into a ring: note tails, early reflections and reverbs wrap
across its downbeat. No silent padding or chopped-off end between iterations.
"""

import numpy as np
from functools import lru_cache
from math import pi, sin
from voices import (
    clock,
    SR,
    TAU,
    release,
    rand,
    rms,
    render,
    air,
    filt,
    halo,
    wire,
    windpipe,
    bowed,
    rise,
    WORK,
)
from library import recorded, play, change_speed


@lru_cache(64)
def skin(kind, level=1):
    take = ["pp", "mf", "f"][level]
    mapping = {
        "drum": "EthnicLargeMallet_hit_" + take + "_1",
        "rim": "EthnicLargeSticks_hit_" + take + "_1",
        "bass": "BDrumNewhit_v" + str(6 if level > 1 else 4) + "_rr1_Sum",
        "wood": "claves_mf" if level >= 1 else "claves_mp",
        "iron": "Anvil_Hit1_v1_Sum",
    }
    src = recorded(mapping[kind])
    f = {"drum": 73, "rim": 124, "bass": 49, "wood": 914, "iron": 1431}[kind]
    t = clock({"drum": 1.7, "rim": 1.15, "bass": 2.53, "wood": 0.38, "iron": 1.8}[kind])
    y = change_speed(
        src, {"drum": 0.854, "rim": 1.094, "bass": 0.969, "wood": 0.744, "iron": 0.68}[kind], len(t) / SR
    )
    y = y * (0.251 / max(0.002, rms(y[: int(SR * 0.105)])))
    if kind in ("drum", "rim", "bass"):
        pitch = f * (1.0 + 0.72 * np.exp(-t * 54) + 0.04 * np.exp(-t * 18))
        p = np.cumsum(pitch) * (TAU / SR)
        y += 0.476 * np.sin(p) * release(t, 0.264 if kind != "rim" else 0.143)
        r = rand(1235 + level + int(f))
        y += 0.174 * air(r, t, 184, 1226) * release(t, 0.074, 0.0014)
        y += 0.227 * air(r, t, 1322, 4850) * release(t, 0.014, 0.0006)
        y += 0.18 * np.sin(p * 3.31) * release(t, 0.091, 0.0014)
    if kind == "wood":
        y = (
            filt(y, lo=175, hi=2047) * 0.039
            + 0.71 * np.sin(347 * TAU * t) * release(t, 0.023, 0.0007)
            + 0.387 * np.sin(545 * TAU * t) * release(t, 0.024, 0.0008)
        )
        y += 0.274 * air(rand(311), t, 1921, 4753) * release(t, 0.014, 0.001)
    if kind in ("drum", "rim", "bass"):
        for w, ratio, sec in [(0.223, 1.59, 0.169), (0.16, 2.14, 0.157), (0.089, 3.19, 0.089)]:
            y += w * np.sin(p * ratio) * release(t, sec)
    y *= 1.0 - rise(t, t[-1] - 0.17, 0.17)
    return (y * 0.34 / max(0.013, rms(y[: round(SR * 0.198)]))).astype(np.float32)


def gong(freq=102.0, length=4.4):
    t = clock(length)
    v = np.zeros_like(t)
    rng = rand(int(freq * 941))
    for i, band in enumerate(
        [1.0, 1.043, 1.401, 1.894, 2.3, 2.96, 3.52, 4.01, 4.431, 5.21, 6.83, 7.323, 9.71, 11.77, 16.21]
    ):
        fade = 0.94 / (1.0 + i * 0.213)
        p = freq * band * t * TAU
        v += (
            (np.sin(p + np.sin(p * 0.004) * 1.256 + 0.17 * i) + np.sin(p * 1.0044 + 0.429 * i))
            * (0.194 / (0.961 + i * 0.135))
            * release(t, fade, 0.007 + 0.003 * i)
        )
    return v + 0.139 * air(rng, t, 210, 4310) * release(t, 0.24, 0.027)


class Song:
    def __init__(self, name, bpm, bars, seed):
        self.name = name
        self.bpm = bpm
        self.q = 60.0 / bpm
        self.bars = bars
        self.r = rand(seed)
        self.n = round(SR * bars * 4 * self.q)
        self.master = np.zeros((self.n, 2), np.float32)
        self.send = np.zeros_like(self.master)

    def add(self, at, y, g, pan=0.0, room=0.34, delay=0.0):
        assert len(y) < self.n
        i = round((at * self.q + delay) * SR) % self.n
        parts = [(i, y[: self.n - i]), (0, y[self.n - i :])]
        for a, src in parts:
            if not len(src):
                continue
            for k in [0, 1]:
                v = src * g * np.sqrt(0.5 + (k - 0.5) * pan)
                self.master[a : a + len(src), k] += v
                self.send[a : a + len(src), k] += v * room

    def pluck(self, at, n, g=0.68, kind="zheng", turn=0, pan=None):
        pan = pan if pan != None else dict(qin=-0.26, pi=0.37, zheng=0.169, fan=0.45)[kind]
        k = int(self.r.integers(0, 3))
        delay = self.r.normal(0, 0.007 if kind != "pi" else 0.0044)
        w = g * self.r.uniform(0.89, 1.089)
        self.add(at, wire(kind, n, k, turn), w * 0.818, pan, 0.414, delay)
        if n < 83 and kind != "pi":
            self.add(
                at,
                play("harp", n, 2.91, k, 0.0),
                w * (0.276 if not turn else 0.112),
                pan - 0.112,
                0.481,
                delay + 0.0021,
            )

    def roll(self, at, line, length, g=0.458, kind="zheng", pan=0.19):
        for i, n in enumerate(line):
            k = i / (len(line) - 1)
            self.pluck(
                at + length * (1.0 - (1.0 - k) ** 1.27),
                n,
                g * (0.67 + 0.33 * k),
                kind,
                pan=pan + 0.28 * (k - 0.5),
            )

    def tremolo(self, at, n, beats, vol, kind="pi"):
        count = max(3, round(beats * self.q * 10.4))
        for i in range(count):
            f = i / count
            self.pluck(
                at + beats * f, n, vol * (0.44 + 0.55 * sin(f * pi)) * (0.85 if i % 2 else 1.0), kind, pan=0.36
            )

    def lead(self, at, part, kind="xiao", volume=0.55, pan=-0.09):
        # Tuples give offset, MIDI note, duration, optional entry and exit in
        # semitones and dynamic. Grace tones are allowed to overlap a note.
        for entry in part:
            pos, n, beats = entry[:3]
            d = list(entry[3:]) + [0, 0, 1]
            start = d[0]
            end = entry[4] if len(entry) > 4 else 0.0
            vol = entry[5] if len(entry) > 5 else 1.0
            k = int(self.r.integers(0, 4))
            delay = self.r.normal(0.0, 0.009)
            sec = round(beats * self.q, 4)
            level = volume * vol * self.r.uniform(0.92, 1.054)
            if kind in ["xiao", "di"]:
                # A reed edge over a live, unlooped flute tone.
                low = kind == "xiao"
                self.add(
                    at + pos, play("flute", n, sec + 0.08, k, start, end), level * 0.846, pan, 0.39, delay
                )
                self.add(
                    at + pos,
                    windpipe(n, sec, k, low, start, end),
                    level * (0.325 if low else 0.427),
                    pan + 0.03,
                    0.44,
                    delay + 0.0064,
                )
            elif kind == "hu":
                self.add(
                    at + pos, play("solo", n, sec + 0.098, k, start, end), level * 0.883, pan, 0.51, delay
                )
                self.add(at + pos, bowed(n, sec, k, True), level * 0.122, pan, 0.36, delay + 0.017)
            else:
                self.pluck(at + pos, n, level, kind, int(start), pan=pan)

    def string(self, at, n, duration, g=0.16, kind="bass"):
        k = int(self.r.integers(0, 2))
        pan = {"bass": 0.19, "ensemble": -0.344, "cut": 0.059, "solo": 0.01}[kind]
        self.add(
            at,
            play(kind, n, round(self.q * duration + 0.087, 3), k),
            g,
            pan,
            0.392 if kind != "cut" else 0.181,
            self.r.uniform(-0.02, 0.0),
        )

    def drum(self, at, kind, gain, pan=0.0):
        pick = 0 if gain < 0.29 else 1 if gain < 0.72 else 2
        kindvol = {"drum": 1.81, "rim": 1.25, "bass": 1.29, "wood": 0.185, "iron": 0.389}[kind]
        self.add(
            at,
            skin(kind, pick),
            gain * kindvol * self.r.uniform(0.916, 1.073),
            pan,
            0.184 if kind != "iron" else 0.615,
            self.r.normal(0, 0.004),
        )

    def master_track(self, live=False):
        mix = self.master
        sec = 1.61 if live else 2.71
        wet = halo(self.send, sec, 0.028, 6100, 6222 if not live else 11313, loop=True)
        mix += wet * 0.898
        for j, d in enumerate([0.49, 0.773, 1.14]):
            mix += np.roll(self.send[:, ::-1], round(SR * self.q * d), axis=0) * (0.307 / (j + 1))
        mix = filt(mix, lo=34 if live else 45, hi=13500)
        # Wideband, slow gain riding. Quiet answers remain quieter and attacks
        # retain their sharp, uncompressed edge.
        win = 2205
        length = (len(mix) // win) * win
        strength = np.sqrt(np.mean(mix[:length].reshape(-1, win, 2) ** 2, axis=(1, 2)))
        avg = np.sqrt(sum(np.roll(strength, i) ** 2 for i in range(-3, 11)) / 14.0)
        curve = np.clip((0.153 / np.maximum(0.057, avg)) ** 0.417, 0.47, 1.44)
        at = np.arange(len(avg)) * win
        interp = np.interp(np.arange(len(mix)), at, curve, period=len(mix))
        mix *= interp[:, None]
        render(self.name, mix, 0.914, ogg=True, rms_db=-16.56 if live else -18.33, loop=True)


# Shared signature. The opening 5-6-2'-1'-6-5 contour is restated in the
# temple, night and duel variations at different tempi and registrations.
RIVER = [
    [
        (0, 69, 1.1, -1.53),
        (1.17, 71, 0.38),
        (1.56, 76, 0.75, -1.5),
        (2.34, 74, 1.16),
        (3.58, 71, 0.3),
        (3.91, 69, 1.49, 0.37, -0.29),
        (5.68, 66, 0.41),
        (6.13, 64, 0.56),
        (6.71, 62, 0.92, 0.1, -0.666),
    ],
    [
        (0, 64, 0.67),
        (0.72, 66, 0.31),
        (1.07, 69, 1.02, -0.51),
        (2.16, 71, 1.43),
        (4.01, 74, 0.65, -1.0),
        (4.69, 71, 0.31),
        (5.04, 69, 0.81),
        (5.98, 64, 1.62, 0.07, -1.47),
    ],
    [
        (0.0, 66, 1.21, -0.58),
        (1.34, 69, 0.54),
        (1.94, 71, 0.66),
        (2.66, 76, 0.28),
        (2.988, 74, 0.751),
        (4.09, 78, 1.33, -1.7),
        (5.51, 76, 0.35),
        (5.927, 74, 1.61, 0.16, -0.47),
    ],
    [
        (0, 71, 0.92),
        (0.94, 69, 0.33),
        (1.33, 66, 0.74, -0.47),
        (2.15, 64, 0.26),
        (2.49, 66, 0.78),
        (3.63, 64, 0.33),
        (4.06, 62, 2.35, -0.636, -1.0),
    ],
]
BASS = [
    (38, 45, 50, 54),
    (35, 42, 47, 50),
    (31, 38, 43, 47),
    (33, 40, 45, 52),
    (35, 42, 47, 54),
    (30, 37, 42, 49),
    (31, 38, 43, 50),
    (33, 40, 45, 49),
]


def valley():
    p = Song("valley", 76, 32, 9432)
    p.pluck(0.0, 38, 1.01, "qin")
    p.pluck(0.443, 57, 0.633, "qin", -1)
    p.pluck(0.947, 62, 0.706, "qin")
    p.roll(1.62, [54, 57, 62, 64, 66, 69], 0.606, 0.383)
    p.pluck(2.283, 69, 0.69, "zheng", 2)
    p.pluck(3.46, 66, 0.43)
    p.pluck(4.0, 47, 0.712, "qin")
    p.pluck(4.63, 62, 0.491, "fan")
    p.lead(5.0, RIVER[0], "xiao", 0.493)
    p.add(2.38, gong(146.0, 4.28), 0.158, 0.29, 0.56)
    p.lead(13.0, RIVER[1], "xiao", 0.47)
    p.lead(24.0, RIVER[2], "di", 0.422, -0.036)
    p.lead(32.0, RIVER[3], "di", 0.47, -0.064)
    for j in range(2, 32):
        a = 4.0 * j
        if j in [10, 11, 21, 31]:
            continue
        base, fifth, root, high = BASS[j % 8]
        if j in [9, 30]:
            base, fifth, root, high = BASS[0]
        p.pluck(a, root, 0.539, "qin")
        p.pluck(a + 1.04, fifth + 12, 0.328)
        p.pluck(a + 1.594, high + 12, 0.229, "fan")
        if j % 3 != 2:
            p.pluck(a + 2.477, root + 12, 0.331, "zheng", 2 if j % 4 == 3 else 0)
            p.pluck(a + 3.36, fifth + 12, 0.214)
        p.string(a - 0.023, base + 12 if j % 4 == 3 else base, 3.931, 0.182 if j < 8 else 0.199)
        if 6 <= j < 23:
            p.string(a - 0.18, high + 12, 4.34, 0.097 + (j % 3) * 0.016, "ensemble")
        if 12 <= j < 20:
            if j % 2 == 0:
                p.drum(a, "drum", 0.24)
            p.drum(a + 2.44, "wood", 0.22, 0.27)
            p.drum(a + 3.51, "rim", 0.128, -0.22)
    for pos, n in [
        (8.84, 81),
        (15.5, 74),
        (21, 69),
        (21.87, 66),
        (22.31, 64),
        (22.72, 62),
        (23.03, 57),
        (28.2, 76),
        (31.53, 66),
        (35.3, 71),
        (38.52, 57),
        (39, 62),
        (39.66, 64),
        (40.19, 66),
        (40.74, 69),
    ]:
        p.pluck(pos, n, 0.34, "fan", 2 if n == 69 else 0)
    p.pluck(42.0, 57, 0.41, "qin", -2)
    p.roll(43.18, [86, 83, 81, 78, 76, 74, 71, 69], 0.69, 0.26)
    p.lead(44, RIVER[0], "hu", 0.522, 0.13)
    p.lead(52, RIVER[2], "hu", 0.57, 0.13)
    p.lead(60, RIVER[1], "di", 0.478, -0.227)
    p.lead(68, RIVER[3], "hu", 0.496, 0.141)
    p.lead(
        76,
        [
            (0.0, 71, 0.48),
            (0.52, 74, 0.5),
            (1.1, 78, 0.98, -0.79),
            (2.2, 76, 0.48),
            (2.73, 74, 0.52),
            (3.46, 71, 0.36),
            (4.02, 69, 2.66, -0.719, -0.84),
        ],
        "di",
        0.431,
    )
    p.roll(83, [50, 54, 57, 62, 64, 66, 69, 71, 74], 0.815, 0.346)
    for i in range(4):
        p.lead(84 + i * 8, RIVER[(i + 1) % 4], "zheng", 0.565, 0.173)
    p.lead(87.0, [(0, 62, 2.3), (2.6, 57, 1.76, -1), (5.0, 59, 1.23), (6.64, 64, 2.4)], "xiao", 0.317)
    p.lead(100.0, RIVER[3], "xiao", 0.41)
    p.lead(112.0, RIVER[0], "xiao", 0.387)
    p.roll(121.0, [71, 69, 66, 64, 62, 57, 54], 0.586, 0.273)
    p.pluck(122, 50, 0.452, "qin", -2)
    p.pluck(123.057, 57, 0.258, "fan")
    p.pluck(124.666, 62, 0.297, "fan")
    p.master_track()


def highlands():
    """A free, low-register answer to the street theme for night and snow."""
    p = Song("highlands", 57, 24, 3840)
    for measure in [0, 2, 4, 5, 6, 7, 8, 10, 11, 13, 14, 16, 17, 19, 20, 22]:
        at = measure * 4
        root = [35, 35, 31, 33, 38, 31, 33, 35][measure % 8]
        p.string(at, root, 5.01 if measure % 2 == 0 else 3.667, 0.203)
        p.pluck(at + 0.08, root + 12, 0.633, "qin", 0)
        p.pluck(at + p.r.uniform(0.676, 1.823), root + 19, 0.281, "fan", 0)
        if measure % 4 == 0:
            p.string(at + 0.5, root + 31, 5.67, 0.081, "ensemble")
            p.add(at + 0.14, gong(121.353, 5.6), 0.103, -0.39, 0.73)
    phrases = [
        [(0, 64, 1.51, -1.31), (1.62, 62, 0.54), (2.46, 59, 2.21, 0.13, -0.76), (5.153, 57, 1.06)],
        [
            (0, 59, 0.56, 0.72),
            (0.651, 62, 0.38),
            (1.087, 64, 1.01),
            (2.342, 66, 2.02, -1.33),
            (4.54, 64, 0.612),
            (5.3, 62, 1.61, 0.32, -1.65),
        ],
        [
            (0.0, 69, 0.72),
            (0.856, 66, 1.112),
            (2.14, 64, 0.327),
            (2.527, 62, 1.15),
            (3.744, 59, 2.856, -0.182, -1.63),
        ],
        [(0.0, 54, 1.51), (1.84, 57, 0.514), (2.56, 59, 2.09, -0.48), (5.1, 62, 1.232, -1.51)],
    ]
    p.pluck(0.87, 54, 0.549, "qin", 2)
    p.pluck(1.82, 59, 0.592, "qin", -1)
    p.lead(2.94, phrases[0], "xiao", 0.477, -0.178)
    p.lead(11.76, phrases[1], "xiao", 0.493)
    p.roll(18.0, [71, 69, 66, 64, 62, 59, 54], 0.861, 0.211, "fan")
    p.lead(21.0, phrases[2], "hu", 0.396, 0.186)
    p.lead(30.87, phrases[3], "qin", 0.57, 0.009)
    p.lead(38.0, phrases[1], "hu", 0.438, 0.12)
    p.lead(47.0, RIVER[3], "xiao", 0.455)
    p.lead(58.0, phrases[0], "qin", 0.63, -0.19)
    p.roll(63.0, [47, 54, 57, 59, 62], 0.695, 0.317, "zheng")
    p.lead(66.0, RIVER[1], "hu", 0.401, 0.128)
    p.lead(74.0, phrases[2], "xiao", 0.51)
    p.lead(82.0, phrases[3], "xiao", 0.421)
    p.pluck(90.0, 59, 0.46, "qin", -2)
    p.pluck(92.0, 54, 0.379, "fan")
    p.pluck(93.311, 47, 0.226, "qin")
    p.master_track()


def bamboo():
    """Faster, articulated phrases for the green valleys and the ferry."""
    p = Song("bamboo", 91, 32, 3)
    rootline = [43, 38, 40, 35, 36, 43, 33, 38]
    birds = [
        [
            (0, 74, 0.471, -1.0),
            (0.527, 76, 0.188),
            (0.783, 79, 1.028),
            (2.0, 81, 0.34),
            (2.385, 79, 0.372),
            (2.811, 76, 0.837),
            (3.94, 74, 1.71, 0.47, -0.47),
        ],
        [
            (0, 71, 0.58, -1.0),
            (0.62, 74, 0.312),
            (1.027, 76, 0.609),
            (1.827, 74, 0.18),
            (2.08, 71, 1.07),
            (3.317, 69, 0.62),
            (4.02, 67, 1.802, -0.86, -0.56),
        ],
        [
            (0.0, 67, 0.427),
            (0.54, 69, 0.415),
            (1.08, 71, 0.88, -0.763),
            (2.0, 74, 1.07),
            (3.311, 71, 0.304),
            (3.818, 69, 1.265),
            (5.146, 67, 0.71),
        ],
        [
            (0.0, 64, 0.726, -0.61),
            (0.8, 67, 0.756),
            (1.824, 69, 0.303),
            (2.225, 67, 0.692),
            (3.583, 64, 0.239),
            (4.064, 62, 2.51, -0.445, -1.41),
        ],
    ]
    for j in range(32):
        a = 4.0 * j
        root = rootline[j % 8]
        if j in (7, 15, 23, 31):
            p.pluck(a + 1.25, root + 12, 0.429, "qin", -1)
            continue
        p.pluck(a, root + 12, 0.535, "qin")
        if j % 2 == 0:
            p.string(a - 0.06, root, 3.744, 0.181)
        if j % 4 in (0, 2):
            p.drum(a + 1.03, "wood", 0.174, -0.37)
            p.drum(a + 3.044, "wood", 0.154, 0.32)
        for off, delta in [(1.21, 19), (1.7, 24), (2.53, 19), (3.41, 12)]:
            p.pluck(a + off, root + delta, 0.268 if j % 3 else 0.196, "pi", 0, 0.358)
        if j % 4 == 1:
            p.tremolo(a + 2.781, root + 24, 1.119, 0.302)
    for pos, m, kind in [
        (1.4, 0, "di"),
        (9.23, 1, "di"),
        (17.32, 2, "di"),
        (25.22, 3, "pi"),
        (33.0, 0, "zheng"),
        (41.0, 1, "zheng"),
        (49.3, 2, "xiao"),
        (57.2, 3, "xiao"),
        (65.32, 1, "hu"),
        (73.35, 3, "hu"),
        (81.6, 0, "di"),
        (89.24, 1, "di"),
        (97.17, 3, "zheng"),
        (105.6, 2, "xiao"),
        (113.07, 3, "xiao"),
    ]:
        p.lead(
            pos, birds[m], kind, 0.414 if kind in ("di", "xiao") else 0.436 if kind == "hu" else 0.58, -0.15
        )
        p.pluck(pos + 6.23, [79, 76, 74, 71][m], 0.28, "fan")
    for beat in [0.39, 31.12, 63.11, 95.272, 122.44]:
        p.roll(beat, [55, 59, 62, 64, 67, 69, 71, 74], 0.633, 0.271)
    p.pluck(124, 55, 0.52, "qin", -2)
    p.master_track()


def duel(master=False):
    """The bandits play off-beat accents. The snow-peak challenge begins
    with an answering low string, antiphonal rolls and a minor-mode quote."""
    p = Song("summit" if master else "encounter", 118 if master else 134, 32, 88 if master else 638)
    deep = (
        [35, 35, 31, 33, 35, 31, 33, 30, 35, 38, 40, 33, 31, 35, 33, 30]
        if master
        else [38, 38, 36, 33, 38, 41, 36, 38, 34, 36, 38, 38, 31, 33, 36, 33]
    )
    shades = [(0, 1.03), (1.48, 0.412), (2.04, 0.745), (3.177, 0.267), (3.53, 0.58)]
    patterns = [
        (0.0, 0.746, 1.48, 2.03, 2.72, 3.51),
        (0.047, 0.52, 1.728, 2.0, 2.51, 3.249),
        (0.0, 1.0, 1.519, 1.762, 2.71, 3.502),
        (0.0, 0.754, 1.5, 2.246, 3.08, 3.29, 3.56, 3.792),
    ]
    # Breath before the first challenge. A player hears the main pulse
    # within a half-second, even when an encounter ends after three cuts.
    p.drum(0.0, "drum", 0.961)
    p.drum(0.036, "rim", 0.71, -0.36)
    p.add(0.0, gong(124.0 if master else 145.0), 0.334, 0.123, 0.513)
    p.roll(
        0.11,
        [47, 54, 57, 59, 62, 64, 66, 71] if master else [50, 53, 57, 60, 65, 67, 69, 72],
        0.424,
        0.412,
        "pi",
        -0.277,
    )
    for j in range(32):
        at = j * 4
        n = deep[j % len(deep)]
        gap = j in [7, 15, 23, 31]
        if j != 0:
            p.drum(at, "drum", 0.841 if j % 4 == 0 else 0.56)
        if j % 2 == 0:
            p.drum(at, "bass", 0.651)
            p.drum(at + 0.523, "wood", 0.4, 0.39)
        if not gap:
            p.string(at, n, 3.819, 0.279 if master else 0.235)
            p.string(at + 0.16, n + 19, 3.765, 0.137, "ensemble")
            if j % 4 == 0:
                p.string(at + 0.282, n + 24, 5.854, 0.134, "ensemble")
        for i, v in enumerate(patterns[j % 4]):
            if (j == 0 and v < 0.6) or (gap and 1.0 < v < 2.61):
                continue
            accent = 1 if i % 3 == 0 else 0.673
            p.string(at + v, n + [0, 12, 7, 0, 7, 12, 19, 7][i], 0.746, 0.554 * accent, "cut")
            if master or i % 2 == 0:
                p.pluck(
                    at + v + 0.034, n + [24, 19, 24, 31, 19, 31, 24, 31][i], 0.338 * accent, "pi", pan=-0.338
                )
        if gap:
            for q in range(7):
                p.drum(at + 2.59 + q * 0.175, "rim", 0.31 + 0.061 * q, 0.386 if q % 2 else -0.371)
            p.add(at + 3.858, gong(109.0 if master else 87.0), 0.221, -0.276, 0.451)
            continue
        if j % 4 != 1:
            p.drum(at + 1.488, "rim", 0.437, -0.39)
        p.drum(at + 2.01, "drum", 0.652 if j % 3 == 2 else 0.528)
        p.drum(at + 3.51, "rim", 0.476, 0.337)
        if j % 4 in [0, 3]:
            for offset, power in [
                (0.682, 0.32),
                (0.829, 0.43),
                (1.038, 0.72),
                (2.723, 0.38),
                (2.89, 0.34),
                (3.0, 0.67),
            ]:
                p.drum(
                    at + offset,
                    "rim" if offset < 1.0 or offset == 2.89 else "drum",
                    power,
                    0.255 if offset < 1.0 else -0.31,
                )
        if j % 2:
            p.drum(at + 1.04, "wood", 0.381, 0.418)
            p.drum(at + 3.25, "drum", 0.219, -0.157)
        if j % 4 == 2:
            p.drum(at + 2.777, "iron", 0.204, -0.31)
        if j >= 16 and j < 24:
            p.tremolo(at + 0.12, n + 24, 1.74, 0.419)
            p.pluck(at + 2.088, n + 12, 0.516, "qin")
    if master:
        part = [
            [
                (0, 71, 1.36, -1.716),
                (1.48, 69, 0.391),
                (2.04, 66, 1.22),
                (3.49, 64, 0.41),
                (3.98, 62, 1.11),
                (5.1, 64, 0.368),
                (5.536, 66, 1.811, -1.3, -1.11),
            ],
            [
                (0, 59, 1.41, -0.47),
                (1.53, 62, 0.375),
                (2, 64, 1.102),
                (3.21, 66, 0.37),
                (3.92, 69, 0.871),
                (4.91, 66, 0.361),
                (5.34, 62, 1.876),
            ],
            [
                (0, 71, 0.77),
                (0.923, 74, 1.19),
                (2.205, 76, 0.59),
                (2.914, 78, 1.28, -0.78),
                (4.435, 76, 0.517),
                (5.027, 74, 0.764),
                (6.03, 71, 1.21, -0.161, -0.38),
            ],
            [
                (0, 69, 0.57),
                (0.74, 71, 0.469),
                (1.56, 66, 0.97),
                (2.67, 64, 0.477),
                (3.45, 62, 0.56),
                (4.13, 59, 2.364, -1.255, -0.318),
            ],
        ]
    else:
        part = [
            [
                (0, 69, 0.74),
                (0.8, 72, 0.44),
                (1.34, 74, 0.582),
                (2.07, 77, 0.39),
                (2.54, 74, 0.412),
                (3.0, 72, 1.173, -0.51),
                (4.55, 69, 0.276),
                (4.912, 67, 0.61),
                (5.71, 65, 1.475, -0.756),
            ],
            [
                (0, 62, 1.01),
                (1.08, 65, 0.346),
                (1.528, 67, 0.724),
                (2.37, 69, 0.316),
                (2.815, 72, 1.106),
                (4.022, 69, 0.39),
                (4.48, 67, 0.51),
                (5.05, 65, 0.357),
                (5.581, 62, 1.67, 0.1, -0.627),
            ],
            [
                (0, 77, 0.524),
                (0.761, 79, 0.536),
                (1.523, 81, 1.124, -1.27),
                (2.779, 79, 0.458),
                (3.49, 77, 1.095),
                (4.72, 74, 0.631),
                (5.563, 72, 1.721, -0.371, -0.94),
            ],
            [
                (0, 65, 1.218),
                (1.49, 67, 0.467),
                (2.044, 69, 0.64),
                (2.83, 72, 0.479),
                (3.62, 69, 0.294),
                (4.09, 67, 1.225),
                (5.567, 62, 1.56, -0.88),
            ],
        ]
    for j, k in enumerate([0, 1, 2, 3, 1, 0, 3, 2, 0, 1, 2, 3, 2, 0, 1, 3]):
        at = j * 8.0 + 0.38
        kind = ["hu", "pi", "di", "hu"][j % 4] if master else ["pi", "hu", "di", "hu"][j % 4]
        p.lead(at, part[k], kind, 0.587 if kind == "pi" else 0.524 if kind == "hu" else 0.399, 0.157)
        if j % 2 == 0:
            p.tremolo(at + 5.927, part[k][-1][1], 1.588, 0.559)
        if j % 4 == 0:
            p.pluck(at + 1.563, 47 if master else 50, 0.655, "qin", -2)
        if j % 4 == 3:
            p.roll(
                at + 6.365,
                [78, 76, 74, 71, 69, 66, 64, 62] if master else [81, 79, 77, 74, 72, 69, 67, 65],
                0.778,
                0.452,
            )
    p.master_track(True)
