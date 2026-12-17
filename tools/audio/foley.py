"""Original physical transients, granular ambience and tonal game cues."""

import numpy as np
from math import pi
from voices import (
    SR,
    TAU,
    render,
    clock,
    rand,
    filt,
    unit,
    air,
    rise,
    release,
    phase,
    vary,
    halo,
    wire,
    hz,
    rms,
)
from library import recorded, change_speed
from songbook import skin, gong


def put(dst, source, time, g=1.0):
    i = round(time * SR)
    l = min(len(dst) - i, len(source))
    if l > 0:
        dst[i : i + l] += g * source[:l]


def shift(t, phase0=0.0):
    return np.maximum(0.0, t - phase0)


def stereo(x, pan=0.0):
    return np.column_stack([x * np.sqrt(1.0 - pan), x * np.sqrt(1.0 + pan)])


def emit(name, x, peak=0.76, room=0.186, space=0.621):
    if x.ndim == 1:
        x = stereo(x)
    if room:
        x += halo(x, space, 0.013, 6620, 141 + len(name)) * room
    render(name, filt(x, lo=39, hi=12970), peak)


def ping(t, hz0, decay, body=1.0, rate=0.001, soft=0.001):
    # Evolving partials keep the metallic decay from sounding like a sine beep.
    out = np.zeros_like(t)
    for i, (ratio, g) in enumerate(
        [(1.0, 1.0), (1.486, 0.42), (2.145, 0.31), (3.19, 0.29), (4.718, 0.14), (6.02, 0.075)]
    ):
        if ratio * hz0 > 14100:
            continue
        a = TAU * t * hz0 * ratio
        out += (
            (np.sin(a) + 0.57 * np.sin(a * (1.0 + rate) + 0.35 * i))
            * g
            * release(t, decay / (1 + i * 0.346), soft)
        )
    return out * 0.664 * body


def pitched_impact(t, f, decay, v=0.54):
    base = phase(f * (1.0 + 1.07 * np.exp(-t * 65.0)))
    return v * (np.sin(base) + 0.23 * np.sin(base * 1.627)) * release(t, decay, 0.00055)


def whoosh(t, seed, speed=1.0, offset=0.0, grain=0.0):
    r = rand(seed)
    d = (t - offset) * speed

    def puff(k, w):
        return np.exp(-(((d - k) / w) ** 2))

    return (
        air(r, t, 172, 577) * puff(0.116, 0.054) * 0.451
        + air(r, t, 398, 1303) * puff(0.082, 0.041) * 0.555
        + air(r, t, 1042, 3749) * puff(0.062, 0.031) * 0.274
        + air(r, t, 3056, 8346) * puff(0.044, 0.018) * 0.161
        + np.sin(TAU * (1144 * d - 2230 * d * d)) * puff(0.058, 0.039) * grain
    ) * rise(d, 0, 0.025)


def edges():
    for i, (key, speed, dir_) in enumerate(
        [
            ("slash", 1.06, 1),
            ("backcut", 1.264, -1),
            ("circlecut", 0.845, 1),
            ("heavycut", 0.729, -1),
            ("incoming", 1.06, -1),
            ("pursuit", 0.924, 1),
            ("draw", 0.67, 1),
        ]
    ):
        t = clock(0.73 if key != "draw" else 1.416)
        r = rand(i + 44821)
        x = whoosh(t, i + 471, speed, grain=0.176)
        if i in (2, 3):
            x += 0.72 * whoosh(t, 376 + i, 0.892, 0.043)
            x += 0.67 * pitched_impact(shift(t, 0.069), 114, 0.064)
        if i == 4:
            x = filt(x, lo=171, hi=3480)
        if i == 5:
            x += 0.571 * whoosh(t, 8002, 0.832, 0.093, 0.197)
            x += 0.083 * ping(shift(t, 0.06), 1528, 0.186)
        if i == 6:
            x *= 0.43
            x += air(r, t, 2650, 8290) * 0.296 * release(t, 0.137, 0.037)
            x += ping(shift(t, 0.133), 993, 0.284, 0.406, 0.0005)
            x += 0.203 * air(r, t, 715, 2585) * release(t, 0.19, 0.027)
        pan = np.tanh((t - 0.074 / speed) * 27.0) * 0.67 * dir_
        emit(key, stereo(x, pan), 0.712 if i != 6 else 0.858, 0.24, 0.797)
    t = clock(1.724)
    r = rand(2685)
    steel = change_speed(recorded("Anvil_Hit1_v1_Sum"), 1.44, len(t) / SR)
    steel = steel / (np.max(abs(steel)) + 0.0002)
    crack = air(r, t, 2340, 10651) * release(t, 0.022, 0.0005) * 0.393
    thunk = air(r, t, 211, 1785) * release(t, 0.049, 0.0017)
    ching = ping(t, 1194, 0.313, 0.514, 0.003) + 0.295 * ping(t, 2061, 0.153, 0.91, 0.0017) + 0.41 * steel
    emit("deflect", ching + crack + 0.614 * pitched_impact(t, 137, 0.083), 0.875, 0.379, 1.46)
    emit(
        "brace",
        0.45 * thunk
        + 0.66 * crack
        + ping(t, 552, 0.114, 0.618, 0.009)
        + steel * 0.52
        + pitched_impact(t, 166, 0.056),
        0.774,
        0.166,
    )
    emit(
        "cue",
        ping(t, 1324, 0.082, 0.622, 0.0009) + 0.287 * ping(shift(t, 0.047), 1788, 0.064) + crack * 0.26,
        0.72,
        0.17,
    )
    emit(
        "wind",
        0.566 * whoosh(t, 581, 0.493)
        + 0.187 * ping(t, 488, 0.183)
        + 0.31 * air(r, t, 432, 797) * release(t, 0.144, 0.047),
        0.707,
        0.263,
    )
    emit(
        "reversal",
        0.3 * ping(t, 706, 0.154) + 0.267 * ping(shift(t, 0.071), 988, 0.231) + 0.42 * whoosh(t, 478, 0.61),
        0.716,
        0.29,
    )
    for j, name in enumerate(["strike", "strike_b", "weight", "wound", "final"]):
        lo = [139, 126, 89, 97, 68][j]
        thud = pitched_impact(t, lo, 0.061 if j < 2 else 0.123, 0.941)
        thud += 0.445 * air(r, t, 182, 813) * release(t, 0.048, 0.00072)
        thud += 0.87 * air(r, t, 601, 3464) * release(t, 0.014, 0.00052)
        thud += 0.197 * air(r, t, 2803, 7153) * release(t, 0.042, 0.00067)
        thud += 0.19 * whoosh(t, 8273 + j, 1.4)
        if j != 3:
            thud += 0.217 * ping(t, [1706, 1390, 1071, 0.0, 772][j], 0.158 if j != 4 else 0.371)
        if j in [2, 4]:
            put(thud, skin("rim", 2), 0.012, 0.58)
            put(thud, skin("bass", 1), 0.007, 0.757)
        if j == 4:
            put(thud, gong(123.0, 1.42), 0.046, 0.476)
            thud += 0.38 * whoosh(t, 739, 0.623, 0.026) + 0.44 * ping(shift(t, 0.059), 798, 0.363)
        emit(name, np.tanh(thud * 0.738), 0.759 if j < 2 else 0.876, 0.147 if j < 4 else 0.393, 1.42)
    x = crack + 0.46 * thunk + steel * 0.538 + ping(t, 1514, 0.209, 0.601)
    for i in range(12):
        x += ping(shift(t, 0.029 + r.random() ** 2 * 0.166), r.uniform(1412, 3071), 0.107, 0.127)
    emit("chime", x, 0.775, 0.259, 1.02)
    gather = air(r, t, 228, 1064) * np.exp(-(((t - 0.21) / 0.093) ** 2))
    gather += 0.441 * air(r, t, 758, 2951) * np.exp(-(((t - 0.272) / 0.061) ** 2))
    gather += 0.36 * ping(t, 663, 0.127) + 0.28 * ping(shift(t, 0.112), 881, 0.132)
    emit("gather", gather, 0.71, 0.18)
    # The note fan opens during the spin. Each contact has its own impact.
    fan = 0.46 * whoosh(t, 871, 0.43) + 0.557 * ping(t, 591, 0.267)
    for j, n in enumerate([50, 57, 62, 64, 66, 69, 71, 74, 78, 81]):
        put(fan, wire("fan", n, j % 3), 0.024 * j, 0.244 + j * 0.019)
    fan += 0.29 * whoosh(t, 999, 0.58, 0.302) + 0.328 * ping(shift(t, 0.35), 1094, 0.395)
    emit("ultimate", stereo(fan, 0.536 * np.sin(18 * t)), 0.855, 0.641, 1.64)


def movement():
    r = rand(80474)
    t = clock(1.39)
    cloth = air(r, t, 916, 6538) * release(t, 0.101, 0.012)
    emit(
        "jump",
        0.35 * cloth + 0.426 * whoosh(t, 137, 0.752) + 0.31 * pitched_impact(t, 169, 0.035),
        0.687,
        0.133,
    )
    emit(
        "air_step",
        0.49 * whoosh(t, 151, 0.618)
        + 0.274 * ping(t, 1056, 0.142)
        + 0.13 * ping(shift(t, 0.064), 1395, 0.215),
        0.711,
        0.414,
        1.17,
    )
    emit(
        "dash",
        whoosh(t, 872, 0.702) + 0.355 * cloth + 0.38 * air(r, t, 114, 411) * release(t, 0.071, 0.018),
        0.775,
        0.165,
    )
    emit(
        "evade",
        ping(t, 739, 0.27, 0.478) + ping(shift(t, 0.072), 1109, 0.29, 0.327) + 0.736 * whoosh(t, 918, 0.568),
        0.731,
        0.356,
        1.266,
    )
    emit("cloth", 0.72 * cloth + 0.318 * air(r, t, 302, 867) * release(t, 0.133, 0.019), 0.637, 0.06)
    emit(
        "land",
        pitched_impact(t, 77, 0.087, 0.998)
        + air(r, t, 171, 644) * release(t, 0.078, 0.003) * 0.618
        + 0.429 * cloth,
        0.838,
        0.167,
    )
    t = clock(0.572)
    for material in ["step", "wood", "tile", "soil", "snow", "water"]:
        for i in range(3):
            tap = shift(t, r.uniform(0.028, 0.069))
            noise = air(r, t, 184, 864)
            scrape = air(r, t, 1557, 6660) * (0.326 + 0.67 * vary(r, t, 65))
            body = air(r, t, 57, 227)
            a = release(t, 0.031, 0.0035) + 0.45 * release(tap, 0.051, 0.006)
            x = noise * a * 0.659 + body * a * 0.842 + scrape * release(t, 0.041, 0.011) * 0.281
            if material == "step":
                x += scrape * 0.541 * release(tap, 0.048, 0.007) + air(r, t, 762, 2229) * a * 0.29
            elif material == "tile":
                x += (
                    0.271 * ping(t, 642 + 24 * i, 0.064)
                    + 0.305 * ping(tap, 1217 + 42 * i, 0.107)
                    + scrape * a * 0.472
                )
                for _ in range(4):
                    x += ping(shift(t, r.uniform(0.054, 0.147)), r.uniform(1300, 2780), 0.042, 0.109)
            elif material == "wood":
                x += pitched_impact(t, 119 + 7 * i, 0.061, 0.723) + 0.37 * ping(t, 321 + 5 * i, 0.076, 0.881)
                x += 0.44 * air(r, t, 198, 499) * release(t, 0.094)
            elif material in ("soil", "snow"):
                x *= 0.69 if material == "soil" else 0.38
                x += 0.83 * scrape * release(t, 0.081, 0.012)
                x += 0.42 * air(r, t, 740, 1471) * release(tap, 0.04, 0.005)
                if material == "snow":
                    x += 0.343 * air(r, t, 1752, 2436) * np.exp(-(((t - 0.086) / 0.045) ** 2))
            else:
                x = 0.44 * x + 0.741 * air(r, t, 763, 4277) * release(t, 0.117, 0.049)
                for _ in range(22):
                    delay = r.uniform(0.004, 0.278)
                    y = shift(t, delay)
                    x += (
                        r.uniform(0.067, 0.189)
                        * np.sin(TAU * y * r.uniform(372, 1916) * (1.0 + y * 2.6))
                        * release(y, 0.018, 0.002)
                    )
            emit(material + ["", "_b", "_c"][i], x, 0.658, 0.119, 0.453)


def air_loop(key, seconds, seed):
    # The seam is the overlap of independent segments of the same recording.
    rng = rand(seed)
    overlap = round(SR * 1.61)
    t = clock(seconds + overlap / SR)

    def stream(low, high, correlation):
        mid = air(rng, t, low, high)
        return np.stack(
            [mid * correlation + (1.0 - correlation) * air(rng, t, low, high) for _ in range(2)], axis=1
        )

    s = np.zeros((len(t), 2))
    if key == "breeze":
        s += stream(73, 237, 0.69) * (0.126 + 0.035 * np.sin(0.69 * t) + 0.031 * np.sin(0.41 * t))[:, None]
        s += stream(316, 1049, 0.513) * (0.048 + 0.018 * np.sin(0.703 * t))[:, None]
        s += stream(1319, 6472, 0.41) * (0.018 + 0.011 * np.sin(0.778 * t) + 0.005 * vary(rng, t, 4))[:, None]
        for _ in range(96):
            j = rng.uniform(0, seconds)
            h = clock(rng.uniform(0.162, 1.45))
            swish = air(rng, h, 1162, 8991) * np.maximum(0.0, np.sin(h * pi / h[-1])) ** 1.55
            put(s, stereo(swish, rng.uniform(-0.9, 0.9)), j, rng.uniform(0.008, 0.057))
    elif key == "brook":
        s += (
            0.123 * stream(139, 648, 0.64)
            + 0.113 * stream(689, 2697, 0.436)
            + 0.059 * stream(2458, 8694, 0.36)
        )
        s *= 1.0 + (0.071 * np.sin(t * 0.98) + 0.106 * vary(rng, t, 4.1))[:, None]
        for _ in range(round(215 * seconds)):
            h = clock(0.058)
            f = rng.uniform(263, 4885)
            air_drop = np.sin(TAU * h * f * (1.0 + h * rng.uniform(2.09, 10.23))) * release(
                h, rng.uniform(0.004, 0.021), 0.0009
            )
            put(
                s,
                stereo(air_drop, rng.uniform(-0.8, 0.8)),
                rng.uniform(0, seconds + 0.75),
                rng.uniform(0.03, 0.186),
            )
    elif key == "crickets":
        s += 0.172 * stream(220, 817, 0.45) + 0.077 * stream(1850, 4690, 0.51)
        for idx in range(42):
            h = clock(1.01)
            f = rng.uniform(2938, 3887)
            y = np.zeros_like(h)
            for chirr in range(int(rng.integers(2, 6))):
                x = shift(h, chirr * 0.086)
                trill = 0.52 + 0.48 * np.sin(TAU * x * 61.0)
                y += np.sin(TAU * x * f * (1.0 + 0.169 * x)) * trill * release(x, 0.024, 0.004)
            y *= 1 - rise(h, 0.526, 0.224)
            put(s, stereo(y, rng.uniform(-0.967, 0.967)), rng.uniform(0.1, seconds), rng.uniform(0.209, 0.723))
    elif key == "summit_wind":
        pressure = 0.51 + 0.15 * np.sin(1.06 * t) + 0.148 * np.sin(0.631 * t) + 0.069 * vary(rng, t, 2.0)
        s += stream(42, 241, 0.774) * pressure[:, None] + 0.138 * stream(190, 1673, 0.315) * pressure[:, None]
        s += stream(859, 1273, 0.29) * (0.028 + 0.008 * np.sin(0.63 * t))[:, None]
        for j in [2.6, 8.9, 14.76, 21.41]:
            h = clock(3.7)
            a = phase(173 + 21 * np.sin(1.6 * h) + rng.uniform(-36, 64))
            gust = np.sin(h * pi / h[-1]) ** 3 * (0.52 + 0.41 * np.sin(a)) * air(rng, h, 145, 317)
            put(s, stereo(gust, rng.uniform(-0.54, 0.54)), j, 0.161)
    elif key == "gliding":
        s += (
            0.43 * stream(138, 491, 0.544)
            + 0.164 * stream(553, 1676, 0.42)
            + 0.052 * stream(2173, 8992, 0.373)
        )
        s *= (1.0 + 0.09 * vary(rng, t, 3.8) + 0.113 * np.sin(8.119 * t))[:, None]
    blend = rise(np.arange(overlap), 0, overlap - 1)[:, None] * pi * 0.5
    s[:overlap] = s[:overlap] * np.sin(blend) + s[-overlap:] * np.cos(blend)
    return s[:-overlap]


def ambience():
    for i, (name, seconds, vol) in enumerate(
        [
            ("breeze", 22.0, -23.7),
            ("brook", 17.0, -23.6),
            ("crickets", 24.0, -24.6),
            ("summit_wind", 26.0, -23.8),
            ("gliding", 4.0, -21.2),
        ]
    ):
        render(name, air_loop(name, seconds, 214 + i), 0.79, True, rms_db=vol, loop=True)
    r = rand(2267)
    for i in range(3):
        t = clock(1.94)
        y = np.zeros_like(t)
        for j in range([4, 3, 2][i]):
            at = j * [0.176, 0.241, 0.379][i]
            h = shift(t, at)
            freq = [2624, 1891, 1342][i] + r.uniform(-220, 280)
            shape = [0.085, 0.128, 0.2][i]
            tr = phase(
                freq
                + np.sin(24 * h) * 441
                + np.sin(h * 97.0) * 38
                - 498 * rise(h, shape * 0.511, shape * 0.461)
            )
            y += (
                (np.sin(tr) + 0.094 * np.sin(tr * 2))
                * rise(h, 0.0, 0.017)
                * (1.0 - rise(h, shape * 0.579, shape * 0.51))
            )
        emit(["bird", "bird_b", "bird_c"][i], y, 0.485, 0.834, 1.72)
    t = clock(6.5)
    temple = np.zeros_like(t)
    for freq, volume, duration in [
        (98, 0.46, 1.81),
        (99, 0.33, 1.66),
        (197, 0.297, 1.69),
        (325, 0.216, 1.76),
        (394.3, 0.226, 1.031),
        (518, 0.141, 0.93),
        (651, 0.084, 0.618),
        (852, 0.097, 0.714),
        (1481, 0.04, 0.41),
    ]:
        temple += np.sin(TAU * t * freq) * release(t, duration, 0.006)
    emit("temple", temple + 0.1 * air(r, t, 216, 923) * release(t, 0.08), 0.774, 0.86, 3.8)
    for i in range(2):
        y = np.zeros_like(t)
        for j, n in enumerate([[86, 93, 88, 98], [81, 90, 93]][i]):
            at = [0, 0.274, 0.636, 1.149][j] + 0.059 * r.random()
            y += ping(shift(t, at), hz(n), 0.44, 0.48, 0.0027, 0.0018) * (1.0 - 0.159 * j)
        emit("chimes" if i == 0 else "chimes_b", y[: int(3.4 * SR)], 0.599, 0.641, 2.1)
    y = np.zeros_like(t)
    for j in range(7):
        at = [0, 0.264, 0.491, 1.44, 1.967, 2.236, 2.417][j]
        put(y, skin("wood", j % 3), at, 0.216 if j % 2 else 0.458)
        y += ping(shift(t, at + 0.016), r.uniform(1352, 2516), 0.064, 0.17)
    emit("courtyard", filt(y[: int(3.326 * SR)], hi=3960), 0.543, 0.766, 1.66)


def foley_ui():
    r = rand(4822)
    t = clock(2.71)
    for i, n in enumerate([62, 69, 74]):
        emit("string" + str(i + 1), wire("zheng", n, i)[: len(t)].astype(np.float64), 0.672, 0.4, 1.74)
    sel = wire("fan", 74, 1)[: round(SR * 0.545)].astype(np.float64)
    sel *= np.exp(-np.arange(len(sel)) / SR * 8.46)
    put(sel, skin("wood", 0), 0.001, 0.061)
    emit("ui", sel, 0.428, 0.115, 0.546)
    for label, line in [
        ("good", [50, 57, 62, 66, 69, 74]),
        ("learn", [47, 54, 59, 66, 71, 78]),
        ("farewell", [59, 57, 50]),
    ]:
        y = np.zeros_like(t)
        for i, n in enumerate(line):
            put(
                y,
                wire("fan" if i > 2 else "qin", n, i % 3),
                0.041 + 0.075 * i + 0.011 * i * i,
                0.347 if i == 0 else 0.286,
            )
        y += 0.23 * ping(shift(t, 0.24), hz(line[-1]) * 2, 0.413, 0.538, 0.00071)
        emit(label, y, 0.63, 0.425, 1.67)
    t = clock(0.984)
    swish = air(r, t, 893, 7332) * release(t, 0.073, 0.023) * (0.81 + 0.62 * vary(r, t, 81))
    emit("page", swish + 0.329 * whoosh(t, 119, 0.994, 0.064), 0.492, 0.129)
    y = np.zeros_like(t)
    for i in range(6):
        y += ping(shift(t, 0.038 * i + 0.024 * r.random()), r.uniform(1113, 2456), 0.082, 0.346, 0.003)
    emit("coins", y + 0.138 * swish, 0.643, 0.244)
    emit("herb", swish + 0.18 * ping(shift(t, 0.098), 1213, 0.164), 0.518, 0.133)
    x = 0.19 * swish + 0.77 * pitched_impact(t, 113, 0.079)
    x += 0.35 * ping(shift(t, 0.055), 786, 0.112) + 0.41 * pitched_impact(shift(t, 0.178), 137, 0.092)
    emit("casket", x, 0.623, 0.169)
    bubbly = 0.187 * air(r, t, 451, 1631) * release(t, 0.106, 0.011)
    for j in range(9):
        b = shift(t, 0.052 + j * 0.029)
        bubbly += np.sin(TAU * b * r.uniform(256, 654) * (1.0 + b * 4.6)) * release(b, 0.021, 0.003) * 0.41
    emit("heal", bubbly + 0.29 * ping(shift(t, 0.243), 887, 0.161), 0.64, 0.276)
