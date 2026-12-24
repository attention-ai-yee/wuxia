"""Props specific to the lantern-lit ferry landing. Units are metres."""

from math import cos, sin, pi, tau
from random import Random


def dusk(Batch, surface, publish):
    rng = Random(720)
    R = rng.uniform
    after = {"actors": [], "lights": []}

    def place(name, loc=(0.0, 0.0, 0.0), angle=0.0, scale=1.0):
        after["actors"].append(dict(mesh=name, location=list(loc), yaw=angle, scale=scale))

    def lit(loc, intensity):
        after["lights"].append(dict(location=list(loc), watts=intensity, radius=0.24))

    # Ridge, shop and jetty lights do not add any work to the daylight scene.
    for i in range(5):
        for side in (-1, 1):
            y = 40.85 + 4.78 * i
            loc = (side * 2.37, y, 1.724)
            place("SM_Lantern", loc, 11.0 * i, 0.409)
            if i % 2 == 0:
                lit((side * 2.01, y, 1.548), 20.6)
    for x, y, z in (
        (-9.641, 40.54, 0.836),
        (-7.017, 44.04, 0.915),
        (-6.61, 38.24, 1.557),
        (5.53, 30.76, 2.42),
        (-3.13, 72.5, 2.03),
        (3.13, 72.5, 2.03),
    ):
        place("SM_Lantern", (x, y, z), R(0.0, 22.0), 0.596)
        lit((x, y, z - 0.231), 23.0)
    for x, y, z in [(-11.61, 44.1, 0.34), (6.697, 51.85, 0.41), (-18.9, -32.0, 0.21)]:
        lit((x, y, z), 12.5)
    for level in (2.1, 5.64, 8.78, 11.37):
        lit((0.0, 71.61, level), 32.0)

    posts = Batch("SM_WickPosts")
    bronze = surface("LampCopper", "a36536", 0.44, 0.69)
    timber = surface("IncenseWood", "3c2820", 0.674, tex="cedar.jpg")
    for a in after["actors"]:
        x, y, z = a["location"]
        sign = 1 if x >= 0 else -1
        if 39.8 < y < 62 and abs(x) < 2.57:
            bx = x + 0.189 * sign
            posts.tube([(bx, y, 0.086), (bx, y, z + 0.328)], 0.042, timber, 9)
            posts.tube([(bx + 0.06 * sign, y, z + 0.3), (x - 0.18 * sign, y, z + 0.3)], 0.029, bronze, 8)
            posts.tube([(x, y, z + 0.3), (x, y, z + 0.018)], 0.014, bronze, 6)
        else:
            bx = x + 0.328 * sign
            posts.tube([(bx, y, -1.02), (bx, y, z + 0.519)], 0.053, timber, 9)
            posts.tube([(bx + 0.09 * sign, y, z + 0.50), (x - 0.223 * sign, y, z + 0.50)], 0.043, bronze, 9)
            posts.tube([(x, y, z + 0.5), (x, y, z + 0.027)], 0.018, bronze, 7)
    publish(posts.mesh())
    place(posts.name)

    # Tiny real octahedra keep their parallax from either shore. The material
    # offsets their centres at different phases, leaving the world mesh alone.
    motes = Batch("SM_Fireflies")
    yellow = surface("SummerSpeck", "ffe28a", 0.52, 0, 7.25)
    green = surface("SummerGlass", "b7ebc1", 0.6, 0, 4.1)
    for cx, cy, spread, n in [
        (-7.6, 35.67, 4.6, 45),
        (4.74, 33.15, 4.56, 42),
        (-3.441, 52.317, 8.0, 49),
        (6.13, 63.987, 4.31, 47),
        (-8.1, 66.856, 5.9, 29),
        (4.131, 8.868, 5.7, 41),
        (-3.66, -8.043, 6.74, 48),
        (-11.1, 44.14, 4.77, 31),
    ]:
        for _ in range(n):
            x = cx + R(-spread, spread)
            y = cy + R(-spread, spread)
            z = R(0.4, 3.9)
            size = R(0.006, 0.0165)
            tint = green if rng.random() < 0.37 else yellow
            points = [(x + size * cos(j * pi / 2), y + size * sin(j * pi / 2), z) for j in range(4)]
            for j, p in enumerate(points):
                motes.poly(((x, y, z + size), points[j - 1], p), tint)
                motes.poly(((x, y, z - size), p, points[j - 1]), tint)
    publish(motes.mesh())
    place(motes.name)

    # A distant, gently shaded moon hangs in the notch to the right of the pagoda.
    disc = Batch("SM_RiceMoon")
    glazes = [
        surface("RiceMoon" + str(i), c, 0.88, 0, g, two=True)
        for i, (c, g) in enumerate([("fff2ce", 5.47), ("ffebc8", 4.78), ("f8e5c6", 4.37)])
    ]
    center = (0.0, 0.0, 0.0)
    last = []
    for j in range(1, 19):
        r = j / 18.0
        ring = []
        for i in range(72):
            a = i * tau / 72.0
            x = cos(a) * r * 6.31
            z = sin(a) * r * 6.31
            ring.append((x, -x * 0.17 - z * 0.257, z))
        for i, c in enumerate(ring):
            pts = [last[i - 1], ring[i - 1], c, last[i]] if last else [center, ring[i - 1], c]
            pigment = (
                sin(c[0] * 1.4 + c[2] * 0.422)
                + cos(c[2] + c[0] * 0.361)
                + 0.74 * sin(c[0] * 2.86 - c[2] * 1.65)
            )
            shade = 2 if pigment > 1.82 else 1 if pigment > 0.936 or j == 18 else 0
            disc.poly(pts, glazes[shade])
        last = ring
    publish(disc.mesh())
    place(disc.name, (19.8, 150.3, 32.7))
    return after
