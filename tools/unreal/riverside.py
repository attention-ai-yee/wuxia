"""The stone quay at the end of Qingxi's market, the crossing and the temple island."""

from math import pi, sin, cos, tau
import random


def extend(Batch, surface, place, publish, light):
    rng = random.Random(64812)
    R = rng.uniform

    water = surface("JadeCurrent", "23565b", 0.137, 0.39, 0.026)
    jade = surface("Shallows", "396461", 0.163, 0.38, 0.019)
    stone = [
        surface("Basin" + str(i), c, 0.78)
        for i, c in enumerate(("374440", "4a554f", "60645a", "606e60", "2f4141"))
    ]
    moss = surface("WetMoss", "424f35", 0.914)
    base = surface("ValleySoil", "333e37", 0.921)
    cedar = surface("DockBeam", "4e382c", 0.61, tex="cedar.jpg")
    wood = surface("JettyOak", "4b3024", 0.674)
    brass = surface("BronzeRings", "815734", 0.346, 0.53)
    dust = surface("MistGranite", "576162", 0.598)
    view = Batch("SM_Harbour")

    def out(batch):
        publish(batch.mesh())
        place(batch.name)

    def rock(x, y, z, rx, ry, h):
        """An uneven, fissured stratified bank. Keep the surface at the pier flat."""
        n = rng.choice((6, 7, 8))
        basis = R(-pi, pi)
        skew = [R(-0.25, 0.25) for _ in range(n)]
        spread = [R(0.806, 1.142) for _ in range(n)]
        tilt = R(-0.14, 0.14)
        mat = rng.choice(stone)
        lower = []
        for j, (size, height) in enumerate(((0.891, -0.19), (1.0, 0.286), (0.822, 0.819), (0.627, 0.961))):
            upper = []
            for k in range(n):
                a = basis + tau * k / n + skew[k]
                r = size * spread[k] + R(-0.061, 0.061)
                upper.append(
                    (
                        x + rx * (r * cos(a) + 0.16 * height),
                        y + ry * r * sin(a),
                        z + h * (height + sin(a) * tilt + R(-0.047, 0.047)),
                    )
                )
            if lower:
                for k in range(n):
                    step = (k + 1) % n
                    view.poly((lower[k], lower[step], upper[step], upper[k]), mat)
            lower = upper
        view.poly(lower, moss if rng.random() < 0.288 else mat)

    # Shorelines are below the paving. The northern ends overlap both extremities
    # of the arch deck by 0.55 m, so the player never has to jump across a seam.
    view.brick(0.0, 6.83, -0.121, 30.0, 63.654, 1.968, base)
    view.brick(0.0, 80.4, -0.082, 39.6, 36.4, 2.58, base)
    # A dark sub-deck spans the cracks between the individual boards. This
    # preserves the visible plank spacing and keeps foot traces on the bridge.
    view.brick(0.0, 50.47, -0.057, 4.784, 24.69, 0.124, wood, 0.009)
    for edge in (-1, 1):
        for i in range(56):
            y = -25.0 + (i + 0.5) * 1.127
            rock(edge * R(14.713, 15.147), y, -1.95, R(0.72, 3.1), R(1.3, 2.68), R(1.82, 3.56))
        for i in range(38):
            y = 62.38 + i * 0.95
            rock(edge * R(17.472, 19.724), y, -1.92, R(2.22, 4.771), R(1.38, 2.456), R(1.88, 4.561))
        for i in range(23):
            d = 3.13 + 0.721 * i
            if d < 16 and not (edge == -1 and 6.2 < d < 10.74):
                rock(edge * d, 38.72, -2.1, R(0.81, 1.49), R(0.99, 1.71), R(1.87, 2.15))
            if d < 16:
                rock(edge * d, -24.85, -2.0, R(0.834, 1.45), R(0.84, 1.89), R(1.75, 2.128))
            rock(edge * d, 62.56, -1.94, R(0.81, 1.45), R(0.87, 1.89), R(1.93, 2.315))
        for i in range(7):
            x = R(22.0, 45.0) * edge
            y = R(-32.0, 86.0)
            for j in range(5):
                rock(
                    x + R(-1.56, 1.56),
                    y + R(-3.485, 3.485),
                    -1.9,
                    R(1.76, 3.723),
                    R(2.21, 4.68),
                    R(2.18, 5.456),
                )
    for i in range(11):
        x = R(-31.0, 31.0)
        for j in range(3):
            rock(x + R(-1.32, 1.32), R(-62.0, -37.0), -2.1, R(1.4, 4.52), R(2.0, 5.4), R(2.0, 5.64))

    # Extend the path under the southern arch and between the temple steps.
    for lo, rows in ((-24.948, 10), (62.247, 22)):
        for j in range(rows):
            for i in range(-3, 3):
                view.brick(
                    (i + 0.5) * 0.932,
                    lo + (j + 0.5) * 0.759,
                    R(-0.026, -0.009),
                    0.925,
                    0.75,
                    0.21,
                    rng.choice([dust, stone[2], stone[3]]),
                    0.014,
                )
    for side in (-1, 1):
        for j in range(4):
            view.brick(side * 2.518, 38.346, 0.014 - j * 0.245, 0.326, 0.761, 0.263, dust)
        for y in [37.27, 63.94, 69.78]:
            x = side * 2.795
            view.brick(x, y, 0.19, 0.73, 0.73, 0.37, stone[1], 0.048)
            view.brick(x, y, 0.73, 0.293, 0.293, 0.54, dust, 0.027)
            view.brick(x, y, 0.91, 0.536, 0.531, 0.21, dust, 0.041)
            view.brick(x, y, 1.441, 0.641, 0.643, 0.135, stone[0], 0.051)
            view.brick(x, y, 1.551, 0.288, 0.288, 0.122, dust, 0.041)
            view.brick(x, y, 1.321, 0.342, 0.342, 0.411, surface("StoneFire", "ffc974", 0.68, 0, 2.8))
            for a, b in [(-1, -1), (-1, 1), (1, -1), (1, 1)]:
                view.brick(x + a * 0.178, y + b * 0.176, 1.315, 0.063, 0.063, 0.41, stone[1], 0.011)
            light((x, y, 1.13), 38.0, 0.197)

    # A small slatted wharf, separate piles, iron rings and the tether on the bow.
    for i in range(24):
        view.brick(
            -8.45,
            37.32 + i * 0.295,
            -0.059 - min(0.46, i * 0.055),
            2.608,
            0.285,
            0.142,
            cedar,
            0.017,
            R(-0.004, 0.004),
        )
    for side in (-1, 1):
        x = -8.45 + side * 1.276
        view.brick(x, 41.0, -0.647, 0.232, 6.98, 0.292, wood, 0.026)
        for y in (38.231, 40.4, 42.8, 44.125):
            z = R(-0.06, 0.161)
            view.tube([(x, y, -2.34), (x, y, z)], 0.12, wood, 12)
            for a in [-0.13, -0.066]:
                view.tube([(x, y, z + a), (x, y, z + a + 0.033)], 0.131, brass, 14)
            view.brick(x, y, z + 0.015, 0.212, 0.21, 0.043, wood, 0.059, pi / 4.0)
    rope = [
        (-9.721 - 1.52 * t / 18, 44.125 - 0.051 * t / 18, 0.114 - 0.272 * t / 18 - 0.25 * sin(pi * t / 18))
        for t in range(19)
    ]
    view.tube(rope, 0.019, surface("Hemp", "8c724d", 0.91), 7)

    # A temple court and its short raised approach.
    view.brick(0.0, 74.3, 0.081, 13.15, 9.11, 0.47, stone[2], 0.024)
    view.brick(0.0, 69.58, 0.034, 5.88, 0.527, 0.14, dust)
    for side in (-1, 1):
        for i in range(4):
            for y in (69.88, 78.72):
                view.brick(side * (3.467 + i * 0.89), y, 0.85, 0.227, 0.242, 0.82, dust, 0.028)
                if i:
                    view.brick(side * (3.025 + i * 0.89), y, 0.721, 0.943, 0.149, 0.11, dust)
    out(view)

    # Fine near ripples have true geometry for silhouettes. Wind ripples are
    # layered by the in-engine material. All UVs remain continuous at the seams.
    river = Batch("SM_MirrorRiver")

    def lines(lo, hi, step):
        return [lo + i * (hi - lo) / round((hi - lo) / step) for i in range(round((hi - lo) / step) + 1)]

    xx = [-207.0, -124.0, -91.0, -74.0, -58.0] + lines(-46.0, 46.0, 0.591) + [58.0, 74.0, 91.0, 124.0, 207.0]
    yy = [-192.0, -113.0, -66.0] + lines(-38.0, 87.0, 0.392) + [99.0, 122.0, 157.0, 214.0]
    last = []
    for y in yy:
        row = []
        for i, x in enumerate(xx):
            z = (
                -0.928
                + 0.0127 * sin(2.43 * y + 0.756 * x + 0.351 * cos(x * 2.4))
                + 0.006 * sin(y * 6.23 - 0.93 * x)
            )
            row.append((x, y, z))
            if last and i:
                mat = jade if -15 < x < 15 and 37.6 < y < 40.22 else water
                pts = [last[i - 1], last[i], row[i], row[i - 1]]
                river.poly(pts, mat, True, [(t[0] / 6.0, t[1] / 6.0) for t in pts])
        last = row
    out(river)
    place("SM_Bridge", (0.0, 50.47, 0.016), 90.0, 1.0)
    place("SM_Pagoda", (0.0, 74.431, 0.065), -5.0, 0.977)
    place("SM_Ferry", (-11.227, 41.63, -0.974), 1.64, 1.0)
    place("SM_Ferry", (9.234, 51.41, -0.967), 72.0, 0.936)
    place("SM_Ferry", (-18.0, -30.991, -0.98), -137.0, 0.826)
    place("SM_Pavilion", (-11.197, 66.21, -0.04), 11.0, 1.13)
    for side in (-1, 1):
        for x, y in [
            (12.54, 27.63),
            (12.74, 34.77),
            (10.721, 21.63),
            (13.29, -19.22),
            (9.48, -22.576),
            (6.881, 65.87),
            (13.7, 72.3),
            (10.567, 79.8),
            (6.0, 85.4),
            (16.3, 83.6),
        ]:
            place("SM_RedMaple", (x * side, y, -0.088), R(0.0, 360.0), R(0.731, 1.33))
        for j in range(13):
            x, y = R(8.77, 14.473), R(-23.0, 34.0)
            if abs(y) < 16.8:
                x = 14.403
            place("SM_Bamboo", (x * side, y, -0.235), R(0.0, 360.0), R(0.789, 1.473))
        for j in range(12):
            x, y = R(7.24, 17.94), R(62.76, 90.0)
            if side < 0 and y < 70.0 and x < 14.7:
                continue
            place("SM_Bamboo", (x * side, y, -0.214), R(0.0, 360.0), R(0.859, 1.768))
