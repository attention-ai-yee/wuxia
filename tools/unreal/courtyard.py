"""Build the supplementary geometry shared by the UE scene and the Blender lighting test.
Run with Blender --background --factory-startup --python tools/unreal/courtyard.py.
All layout coordinates here use metres in Blender's right-handed Z-up frame.
"""

from pathlib import Path
from math import sin, cos, pi, tau, radians, sqrt
import bpy, json, random, shutil, hashlib, sys
from mathutils import Vector as V, Euler

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from riverside import extend
from lantern_ferry import dusk

ART = ROOT / "unreal/Qingxi/SourceArt"
CACHE = ROOT / "dist/work/ue5"
CACHE.mkdir(parents=True, exist_ok=True)
for sub in ["Meshes", "Stage", "Textures", "Audio"]:
    (ART / sub).mkdir(exist_ok=True, parents=True)
random.seed(1037)
R = random.uniform
choice = random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
materials = {}
report = {"units": "metre", "meshes": {}, "materials": {}, "actors": [], "lights": []}
mats = report["materials"]


def linear(rgb):
    u = bytes.fromhex(rgb)
    return tuple(c / 3294.6 if c < 11 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in u) + (1.0,)


def surface(name, rgb, rough=0.64, metal=0.0, glow=0.0, tex=None, two=False):
    if name in materials:
        return materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    c = linear(rgb)
    m.diffuse_color = c
    m.roughness = rough
    m.metallic = metal
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = c
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metal
    if glow:
        bs.inputs["Emission Color"].default_value = c
        bs.inputs["Emission Strength"].default_value = glow
    if tex:
        target = ART / "Textures" / tex
        if not target.exists():
            shutil.copy2(ROOT / "art/textures" / tex, target)
        node = m.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(str(target), check_existing=True)
        node.location = (-560, 100)
        m.node_tree.links.new(node.outputs["Color"], bs.inputs["Base Color"])
    materials[name] = m
    mats[name] = dict(color=c, roughness=rough, metallic=metal, emissive=glow, texture=tex, two_sided=two)
    return m


class Batch:
    def __init__(self, name):
        self.name = name
        self.v = []
        self.f = []
        self.uv = []
        self.mats = []
        self.idx = []
        self.smooth = []

    def poly(self, pts, mat, smooth=False, uv=None):
        off = len(self.v)
        self.v.extend(pts)
        self.f.append(tuple(range(off, off + len(pts))))
        if mat not in self.mats:
            self.mats.append(mat)
        self.idx.append(self.mats.index(mat))
        self.smooth.append(smooth)
        if uv is None:
            uv = [(p[0] * 0.34 + p[2] * 0.18, p[1] * 0.34 + p[2] * 0.42) for p in pts]
        self.uv.extend(uv)

    def tube(self, path, radii, mat, n=7):
        path = [V(t) for t in path]
        if isinstance(radii, (float, int)):
            radii = [radii] * len(path)
        old = None
        basis = None
        for j, p in enumerate(path):
            along = (path[min(len(path) - 1, j + 1)] - path[max(0, j - 1)]).normalized()
            if basis is None or abs(along.dot(basis)) > 0.998:
                basis = along.orthogonal()
            basis = (basis - along * along.dot(basis)).normalized()
            lateral = along.cross(basis)
            ring = [p + radii[j] * (basis * cos(tau * i / n) + lateral * sin(tau * i / n)) for i in range(n)]
            if old:
                for i in range(n):
                    k = (i + 1) % n
                    self.poly(
                        [old[i], old[k], ring[k], ring[i]],
                        mat,
                        True,
                        [
                            (i / n, (j - 1) / 3),
                            ((i + 1) / n, (j - 1) / 3),
                            ((i + 1) / n, j / 3),
                            (i / n, j / 3),
                        ],
                    )
            old = ring

    def brick(self, x, y, z, w, d, h, mat, b=0.012, angle=0.0, uv_size=2.4):
        # Individually bevel each stone and vary the joint spacing and UV origin.
        x0 = w * 0.5
        y0 = d * 0.5
        b = min(b, w * 0.25, d * 0.25, h * 0.36)
        U = R(0.0, 3.0)
        W = R(0.0, 3.0)

        def ring(z_, inset):
            a = x0 - inset
            c = y0 - inset
            r = b
            return [
                (x + s * cos(angle) - t * sin(angle), y + s * sin(angle) + t * cos(angle), z_)
                for s, t in [
                    (-a + r, -c),
                    (a - r, -c),
                    (a, -c + r),
                    (a, c - r),
                    (a - r, c),
                    (-a + r, c),
                    (-a, c - r),
                    (-a, -c + r),
                ]
            ]

        low = ring(z - h, 0.0)
        edge = ring(z - b, 0.0)
        upper = ring(z, b)
        self.poly(upper, mat, False, [(U + (p[0] - x) / uv_size, W + (p[1] - y) / uv_size) for p in upper])
        self.poly(low[::-1], mat)
        for i in range(8):
            j = (i + 1) % 8
            self.poly([low[i], low[j], edge[j], edge[i]], mat)
            self.poly([edge[i], edge[j], upper[j], upper[i]], mat)

    def mesh(self):
        data = bpy.data.meshes.new(self.name)
        data.from_pydata(self.v, [], self.f)
        for m in self.mats:
            data.materials.append(m)
        data.update()
        data.polygons.foreach_set("material_index", self.idx)
        data.polygons.foreach_set("use_smooth", self.smooth)
        coords = data.uv_layers.new(name="UVMap")
        coords.data.foreach_set("uv", [num for ab in self.uv for num in ab])
        obj = bpy.data.objects.new(self.name, data)
        scene.collection.objects.link(obj)
        return obj


def publish(o):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    p = ART / "Stage" / (o.name + ".fbx")
    # These meshes are already authored in metres relative to the stage pivot.
    result = bpy.ops.export_scene.fbx(
        filepath=str(p),
        use_selection=True,
        bake_anim=False,
        object_types={"MESH"},
        apply_scale_options="FBX_SCALE_UNITS",
        apply_unit_scale=True,
        axis_forward="-Z",
        axis_up="Y",
        use_triangles=True,
        mesh_smooth_type="FACE",
        path_mode="RELATIVE",
    )
    assert "FINISHED" in result and p.stat().st_size > 300
    report["meshes"][o.name] = dict(
        file=p.name,
        materials=[m.name for m in o.data.materials],
        sha256=hashlib.sha256(p.read_bytes()).hexdigest(),
        triangles=sum(len(poly.vertices) - 2 for poly in o.data.polygons),
    )
    print("STAGE", o.name, report["meshes"][o.name]["triangles"], flush=True)


def place(name, xyz=(0.0, 0.0, 0.0), yaw=0.0, scale=1.0):
    report["actors"].append(dict(mesh=name, location=list(xyz), yaw=yaw, scale=scale))


def light(where, power, size=0.48):
    report["lights"].append(dict(location=list(where), watts=power, radius=size))


def lane():
    p = Batch("SM_SlateLane")
    mud = surface("DarkMortar", "222c2e", 0.65)
    stones = [surface("RiverStone" + str(j), "48565c", 0.27 + j * 0.058, tex="paving.jpg") for j in range(5)]
    edge = surface("Kerb", "495250", 0.44)
    p.brick(0, 6, -0.065, 30, 62, 0.31, mud)
    for row in range(-32, 73):
        y = row * 0.535
        x = -5.52 + (0.38 if row % 2 else 0.0)
        while x < 5.5:
            w = choice([0.863, 1.13, 1.18, 1.43])
            p.brick(
                x + w * 0.5,
                y,
                R(-0.008, 0.004),
                w - 0.012,
                0.525,
                0.12,
                choice(stones),
                R(0.005, 0.013),
                R(-0.002, 0.002),
            )
            x += w
    for side in [-1, 1]:
        for i in range(-17, 38):
            p.brick(side * 4.33, i + 0.5, 0.046, 0.235, 0.985, 0.16, edge)
            for j in [0, 1]:
                p.brick(
                    side * (4.845 + j * 0.742), i + 0.5, 0.069, 0.735, 0.992, 0.178, choice(stones), 0.007
                )
    publish(p.mesh())
    place(p.name)
    water = surface("PooledRain", "43525a", 0.073, 0.41)
    q = Batch("SM_WetPatches")
    for j in range(57):
        x = R(-3.83, 3.83)
        y = R(-10.0, 26.0)
        size = R(0.078, 0.69)
        pts = []
        for i in range(55):
            a = i / 55.0 * tau
            r = size * (1.0 + 0.34 * sin(3.0 * a + 0.51 * j) + 0.15 * cos(a * 7.0 + j) + R(-0.05, 0.05))
            pts.append((x + r * cos(a), y + 0.37 * r * sin(a), 0.0052))
        q.poly(pts, water)
    publish(q.mesh())
    place(q.name)


def maple_leaf(p, center, size, rot, m, detail=False):
    q = Euler(rot, "XYZ").to_quaternion()
    core = V(center)
    # Five sharply tapered lobes folded along the midrib.
    outline = [
        (-0.18, -0.13),
        (-0.86, 0.006),
        (-0.42, 0.19),
        (-0.664, 0.68),
        (-0.191, 0.466),
        (0.0, 1.094),
        (0.17, 0.487),
        (0.681, 0.72),
        (0.415, 0.153),
        (0.86, 0.062),
        (0.211, -0.16),
        (0, -0.07),
    ]
    pts = [core + q @ V((x * size, y * size, abs(x) * size * 0.218)) for x, y in outline]
    if detail:
        for i, b in enumerate(pts):
            c = pts[(i + 1) % len(pts)]
            p.poly([core, c, b], m)
    else:
        p.poly([pts[0], pts[8], pts[7], pts[6], pts[5], pts[4], pts[3], pts[2], pts[1]], m)


def trees():
    bark = surface("RedPineBark", "362a24", 0.83, tex="bark.jpg")
    edge = surface("BarkTips", "301d16", 0.73)
    leaves = [
        surface("Maple" + str(j), c, R(0.39, 0.62), 0.0, 0.036, None, True)
        for j, c in enumerate(
            ["701e12", "982812", "ad2b19", "bd3e1b", "e05221", "e88934", "a5371a", "96300f"]
        )
    ]
    p = Batch("SM_RedMaple")
    trunk = [
        (0.0, 0.0, -0.15),
        (0.071, -0.082, 0.41),
        (0.172, -0.141, 1.28),
        (0.106, 0.019, 2.01),
        (-0.136, 0.008, 2.82),
        (-0.489, 0.009, 3.44),
        (-0.632, 0.32, 4.06),
        (-0.793, 0.416, 4.62),
    ]
    p.tube(trunk, [0.327, 0.258, 0.224, 0.191, 0.152, 0.136, 0.093, 0.019], bark, 13)
    for n in range(7):
        a = tau * n / 7
        p.tube(
            [
                (0.039, 0.016, 0.41),
                (0.35 * cos(a), 0.34 * sin(a), 0.081),
                (0.71 * cos(a), 0.69 * sin(a), -0.05),
            ],
            [0.148, 0.08, 0.02],
            bark,
            6,
        )
    for j in range(11):
        a = 2.4 * j + 0.16
        base = V(trunk[min(6, 3 + j // 3)])
        f = V((cos(a), sin(a), 0.0))
        side = V((-sin(a), cos(a), 0.0))
        segs = [base]
        for i in range(1, 5):
            k = i * 0.25
            segs.append(
                base
                + f * k * (3.39 - j * 0.176)
                + side * R(-0.29, 0.29)
                + V((0.0, 0.0, k * (1.1 + 0.147 * j) + 0.37 * sin(k * pi) + R(-0.19, 0.19)))
            )
        p.tube(segs, [0.121, 0.092, 0.059, 0.029, 0.009], bark, 8)
        for t in range(7):
            origin = segs[1 + t % 4]
            reach = f * R(0.24, 0.97) + side * R(0.29, 1.14) * (-1 if t % 2 else 1.0)
            end = origin + reach + V((0.0, 0.0, R(0.26, 0.94)))
            p.tube([origin, origin + reach * 0.62 + V((0, 0, 0.41)), end], [0.048, 0.025, 0.006], edge, 6)
            for n in range(3):
                up = V((R(-0.55, 0.46), R(-0.49, 0.42), R(-0.16, 0.41)))
                point = end + up
                p.tube([end, point], [0.018, 0.002], edge, 4)
                for i in range(23):
                    a0 = R(0.0, tau)
                    rad = sqrt(R(0.0, 1.0)) * 0.573
                    pos = point + V((rad * cos(a0), rad * sin(a0), R(-0.154, 0.166) - 0.25 * rad))
                    m = choice(leaves)
                    maple_leaf(p, pos, R(0.083, 0.19), (R(-0.82, 0.95), R(-1.0, 1.0), a0), m)
    publish(p.mesh())
    for loc, rotation, sc in [
        ((-4.239, 4.82, 0.0), 53, 1.0),
        ((4.4, 7.52, 0.0), 144, 0.86),
        ((4.11, -5.0, 0.0), 210, 1.09),
        ((-3.87, -9.25, 0.0), 315, 0.84),
        ((-5.86, 18.32, 0.0), 3, 1.27),
        ((6.046, 19.75, 0.0), 113, 1.18),
        ((-6.23, 30.0, 0.0), 280, 1.26),
        ((11.8, -17.0, 0.0), 25, 1.7),
    ]:
        place(p.name, loc, rotation, sc)
    scatter = Batch("SM_FallenLeaves")
    for i in range(1434):
        x = R(-4.184, 4.184)
        y = R(-10.0, 23.0)
        if i < 1038:
            x = choice([-1, 1]) * R(2.71, 4.273)
        z = 0.011 + R(0.0, 0.006)
        maple_leaf(
            scatter,
            (x, y, z),
            R(0.026, 0.088),
            (R(-0.12, 0.12), R(-0.08, 0.08), R(-pi, pi)),
            choice(leaves),
            True,
        )
    publish(scatter.mesh())
    place(scatter.name)
    flurry = Batch("SM_Breeze")
    for i in range(153):
        maple_leaf(
            flurry,
            (R(-5.0, 5.0), R(-6.0, 24.0), R(0.5, 5.42)),
            R(0.03, 0.076),
            (R(-pi, pi), R(-pi, pi), R(-pi, pi)),
            choice(leaves),
            True,
        )
    publish(flurry.mesh())
    place(flurry.name)


def bamboo():
    p = Batch("SM_Bamboo")
    foliage = [
        surface("JadeLeaf" + str(j), c, 0.55, 0, 0.03, None, True)
        for j, c in enumerate(["223e31", "45553e", "5c713d", "8c844a", "28473c"])
    ]
    shaft = surface("Cane", "44543a")
    node = surface("BambooNode", "69794d")
    for j in range(19):
        org = V((R(-0.88, 0.81), R(-0.78, 0.787), -0.19))
        up = V((R(-0.216, 0.216), R(-0.18, 0.18), 1.0))
        top = R(3.38, 7.72)
        n = int(top / 0.442)
        w = R(0.024, 0.063)
        for i in range(n):
            a, b = org + up * (top * i / n), org + up * (top * (i + 1) / n)
            radius = w * (1.0 - 0.617 * i / n)
            p.tube([a, b], [radius, radius * 0.98], shaft, 7)
            p.tube([b - up * 0.021, b + up * 0.011], radius * 1.21, node, 7)
            if i < n * 0.24 or R(0, 1) < 0.48:
                continue
            for side in [-1, 1]:
                direction = V((R(0.39, 1.17) * side, R(-0.82, 0.9), R(0.194, 1.03)))
                end = b + direction
                p.tube([b, b + direction * 0.4 + up * 0.114, end], [0.015, 0.008, 0.002], shaft, 5)
                for k in range(12):
                    base = b + direction * R(0.35, 1.08)
                    vec = V((R(0.14, 0.45) * side, R(-0.29, 0.33), R(-0.27, 0.13)))
                    across = V((-0.05 * vec.y, 0.07 * vec.x, R(-0.026, 0.021)))
                    mid = base + vec * 0.48 + V((0.0, 0.0, 0.031))
                    p.poly([base, mid - across, base + vec, mid + across], choice(foliage))
    publish(p.mesh())
    for side in [-1.0, 1.0]:
        for y in [-16.0, -14.0, -7.3, -5.6, 5.5, 16.17, 18.85, 20.43, 22.7, 24.35, 26.0, 28.1, 32.0]:
            x = 7.3 if y < 15.0 else 6.481
            angle, scale = R(0.0, 360.0), R(0.7, 1.416)
            # Keep tall bamboo behind solid buildings. Only short clumps fit
            # in the narrow alleys where the chase camera crosses the eaves.
            if y in (-14.0, -7.3):
                x = 14.41
            elif y in (-5.6, 5.5):
                x = 6.685
                scale = 0.392
            place(p.name, (side * x, y, -0.12 if y < 16.0 else -0.3), angle, scale)


def skyline():
    # Broad, fluted granite faces below a broken line of wind-bent pines.
    # Work in a private random stream to keep changes to the ridges from
    # moving the lights or paving in the street.
    from mathutils.noise import fractal

    rng = random.Random(819)
    uni = rng.uniform
    p = Batch("SM_JadeRange")
    cliff = [
        surface("Karst" + str(i), h, 0.91, 0, 0.018, None, True)
        for i, h in enumerate(("223439", "2b4244", "36474b", "45595a", "566966", "63736e"))
    ]
    pine = [
        surface("PineNeedles" + str(i), h, 0.911, 0, 0.012, None, True)
        for i, h in enumerate(("142b2d", "193738", "244040", "344e4a", "3b5752"))
    ]

    def crown(origin, width, rise, pigment):
        ring = []
        center = origin + V((0.0, 0.0, rise * 1.21))
        for k in range(9):
            a = tau * k / 9
            r = width * uni(0.647, 1.19)
            ring.append(origin + V((r * cos(a), 0.792 * r * sin(a), rise * uni(-0.26, 0.56))))
        for k, t in enumerate(ring):
            p.poly((ring[k - 1], t, center), pigment)

    def cypress(pt, h, layer):
        drift = V((uni(-0.21, 0.18), uni(-0.15, 0.054), 0)) * h
        low = pt + V((0, 0, -h * 0.28))
        trunk = pt + V((0, 0, 0.526 * h)) + drift * 0.54
        top = pt + V((0, 0, h)) + drift
        p.tube([low, trunk, top], [h * 0.059, h * 0.046, 0.022], pine[layer], 4)
        for j in range(3):
            a = j * 2.372 + drift.x * 5.0
            end = trunk.lerp(top, j * 0.332) + V((cos(a), sin(a), 0.34)) * h * (0.36 - j * 0.065)
            p.tube([trunk, end], [0.027 * h, 0.008 * h], pine[layer], 3)
            crown(end, (0.381 - j * 0.065) * h, h * 0.187, pine[layer + (j % 2)])
        crown(top, h * 0.34, h * 0.22, pine[layer + 1])

    for j in range(62):
        angle = (j % 23) * tau / 23.0 + uni(-0.13, 0.13)
        layer = j // 23
        radius = 59.0 + 41.0 * layer + uni(-2.0, 28.0)
        if sin(angle) > 0.846:
            radius += 63.0
        center = V((radius * cos(angle), radius * sin(angle), -4.1))
        h = uni(9.0, 31.0) + 8.7 * layer
        base = uni(10.0, 24.0)
        slices = 47
        old = []
        bend = uni(-0.37, 0.64)
        hue = 2 * layer
        aspect = uni(0.59, 1.27)

        # Jagged rock striations are strongly correlated along the vertical.
        def rock(v, t):
            a = tau * v
            q = V((1.76 * cos(a), 1.76 * sin(a), j * 6.0 + t * 1.29))
            n = fractal(q, 0.648, 2.2, 4)
            foot = 1.0 - 0.49 * min(1.0, t / 0.31) ** 0.8
            shoulder = (1.0 - t**3.3) ** 0.42
            ridge = 0.137 * sin(5 * a + j) + 0.095 * cos(9 * a - j * 3) + 0.058 * sin(15 * a + 2.0 * t)
            r = base * foot * shoulder * (0.956 + ridge + 0.625 * n)
            vertical = fractal(V((1.88 * cos(a) + j, 1.88 * sin(a), 0.633 * t)), 0.69, 1.97, 3)
            dz = (n * 0.021 + vertical * 0.096) * sin(t * pi * 0.98)
            alt = h * (t + dz)
            return center + V((cos(a) * r + bend * (t**1.21) * base, sin(a) * r * aspect, alt))

        for k in range(25):
            t = k / 24.0
            ring = [rock(i / slices, t) for i in range(slices)]
            if old:
                for i in range(slices):
                    step = (i + 1) % slices
                    tint = int(t * 0.73 + uni(0.0, 0.473))
                    face = cliff[hue + tint]
                    if k == 24:
                        p.poly((old[i], old[step], ring[i]), face)
                    else:
                        p.poly((old[i], old[step], ring[step], ring[i]), face)
            old = ring
            if k in (3, 5, 7, 17, 20, 22, 23):
                count = 5 if k < 10 else 2
                for _ in range(count):
                    ix = rng.randrange(slices)
                    pt = ring[ix]
                    size = uni(1.57, 4.618) if k < 17 else uni(0.975, 3.29)
                    if pt.z < -0.91:
                        continue
                    cypress(pt, size, min(3, layer + int(uni(0.0, 1.0) > 0.788)))
        cypress(old[0], uni(1.31, 2.96), layer)
    publish(p.mesh())
    place(p.name)


def street():
    p = Batch("SM_Signboards")
    gold = surface("RaisedCharacters", "e3ac55", 0.384, 0.53, 0.16)
    ink = surface("SignInk", "202527", 0.44)
    cord = surface("Cord", "5d3827", 0.87)
    timber = surface("Darkwood", "68361c", 0.61, tex="cedar.jpg")
    font = bpy.data.fonts.load(str(ROOT / "game/assets/fonts/brush.ttf"))
    glyphs = []

    def letters(text, loc, angle, size):
        data = bpy.data.curves.new(name="Sign", type="FONT")
        data.body = text
        data.align_x = "CENTER"
        data.align_y = "CENTER"
        data.font = font
        data.size = size
        data.extrude = 0.0085
        data.bevel_depth = 0.001
        data.bevel_resolution = 0
        data.resolution_u = 3
        o = bpy.data.objects.new("Sign", data)
        scene.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (pi / 2, 0.0, radians(angle))
        data.materials.append(gold)
        glyphs.append(o)

    def lantern(pos, sc):
        place("SM_Lantern", pos, 0, sc)
        light((pos[0], pos[1], pos[2] - 0.14), 52.0 * sc, 0.26)

    for s in [-1, 1]:
        for i, (y, label) in enumerate(
            zip(
                [-10.65, 0.0, 10.73],
                ["布 庄", "青 溪 客 栈", "墨 香 斋"] if s < 0 else ["酒 肆", "百 草 堂", "听 雨 茶 社"],
            )
        ):
            inn = (s < 0 and i == 1) or (s > 0 and i != 1)
            place("SM_Inn" if inn else "SM_Shop", (s * 9.91, y, 0.0), -s * 90.0)
            p.brick(s * 6.566, y, 3.292, 0.17, 3.113, 0.852, ink, 0.03)
            for side in [-1, 1]:
                p.brick(6.458 * s, y + 1.471 * side, 3.245, 0.048, 0.049, 0.744, gold, 0.004)
                p.brick(6.458 * s, y, 2.892 + 0.369 * side, 0.048, 3.025, 0.041, gold, 0.004)
                lantern((s * 6.515, y + 2.65 * side, 2.489), 0.73)
                if inn:
                    lantern((s * 6.363, y + 1.45 * side, 5.81), 0.619)
            letters(label, (s * 6.415, y, 2.881), -90.0 * s, 0.575)
    place("SM_Gate", (0, 21.5, 0.0), 0.0, 1.0)
    letters("青 溪 镇", (0.0, 21.024, 5.561), 0.0, 0.727)
    for s in [-1, 1]:
        lantern((s * 1.77, 21.0, 4.346), 0.888)
        lantern((s * 4.22, 21.0, 3.293), 0.756)
    for y in [-6.5, 9.17, 17.16]:
        line = []
        for i in range(53):
            x = -6.7 + 13.4 * i / 52.0
            line.append((x, y + 0.411 * sin(x * 0.31), 4.455 + 0.0357 * x * x))
        p.tube(line, 0.012, cord, 6)
        for i in range(4, 49, 7):
            loc = line[i]
            place("SM_Lantern", (loc[0], loc[1], loc[2] - 0.416), 0.0, 0.584)
    for s in [-1, 1]:
        for y in [-3.367, 3.715, 8.118, 14.62]:
            pole = s * 4.89
            p.tube([(pole, y, 0.05), (pole, y, 3.75)], 0.046, timber, 9)
            p.tube([(pole + s * 0.21, y, 3.46), (pole - s * 0.933, y, 3.46)], 0.032, timber, 8)
            lantern((pole - s * 0.64, y, 3.047), 0.57)
            p.brick(pole, y, 0.26, 0.29, 0.29, 0.31, ink)
            p.tube([(pole, y, 2.87), (pole - s * 0.57, y, 3.46)], 0.022, gold, 6)
    for i, x in enumerate([-4.14, 4.78, -4.92]):
        place("SM_Stall", (x, [-5.65, -1.91, 8.27][i], 0.052), [93, -85, 94][i], 0.78)
    place("SM_Pavilion", (8.41, 32.61, -0.065), -15.0, 1.0)
    place("SM_Gate", (0, -19.1, 0.0), 180.0, 1.0)
    letters("青 溪 镇", (0.0, -18.625, 5.561), 180.0, 0.641)
    obj = p.mesh()
    bpy.ops.object.select_all(action="DESELECT")
    for o in glyphs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = glyphs[0]
    bpy.ops.object.convert(target="MESH")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    publish(obj)
    place(obj.name)


def calibrate():
    for axis, coords in [("East", (3.0, 0.0, 0.0)), ("North", (0.0, 3.0, 0.0)), ("Up", (0.0, 0.0, 3.0))]:
        m = Batch("SM_Check" + axis)
        m.brick(*coords[:2], coords[2] + 0.1, 0.2, 0.2, 0.2, surface("Calibration", "eeeeee"))
        publish(m.mesh())


lane()
trees()
bamboo()
skyline()
street()
extend(Batch, surface, place, publish, light)
report["evening"] = dusk(Batch, surface, publish)
calibrate()
report["textures"] = {
    filename: hashlib.sha256((ART / "Textures" / filename).read_bytes()).hexdigest()
    for filename in sorted({d["texture"] for d in mats.values() if d.get("texture")})
}
(ART / "stage.json").write_text(json.dumps(report, indent=2), encoding="utf8")
bpy.ops.wm.save_as_mainfile(filepath=str(CACHE / "courtyard.blend"), compress=True)
print("STAGE COMPLETE", len(report["actors"]), len(report["lights"]))
