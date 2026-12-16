import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent)); from studio import *

# Authoring space follows studio.py: X right, Y up, +Z is the front of the stele.
# Run from tools/blender/ in the formal project:  blender -b -P wayside.py
setup()

UP = V((0.0, 1.0, 0.0))


# ---------------------------------------------------------------------------
# Procedural PBR materials (no external images, no other asset generators)
# ---------------------------------------------------------------------------
def make_pbr(name, base, base2, rough=0.6, metal=0.0, glow=0.0, scale=5.0,
             detail=5.0, ramp=(0.32, 0.68), bump=0.25, bump_dist=0.01,
             stretch=(1.0, 1.0, 1.0), rough_var=0.06, distortion=0.25,
             bump_scale=3.6):
    mat = material(name, base, rough, metal, glow)
    nt = mat.node_tree
    bs = nt.nodes.get('Principled BSDF')

    tc = nt.nodes.new('ShaderNodeTexCoord')
    tc.location = (-940, 120)
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.location = (-750, 120)
    mp.inputs['Scale'].default_value = stretch
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])

    n1 = nt.nodes.new('ShaderNodeTexNoise')
    n1.location = (-550, 230)
    n1.noise_dimensions = '3D'
    n1.inputs['Scale'].default_value = scale
    n1.inputs['Detail'].default_value = detail
    if 'Roughness' in n1.inputs:
        n1.inputs['Roughness'].default_value = 0.62
    if 'Distortion' in n1.inputs:
        n1.inputs['Distortion'].default_value = distortion
    nt.links.new(mp.outputs['Vector'], n1.inputs['Vector'])

    cr = nt.nodes.new('ShaderNodeValToRGB')
    cr.location = (-340, 250)
    cr.color_ramp.elements[0].position = ramp[0]
    cr.color_ramp.elements[0].color = linear(base)
    cr.color_ramp.elements[1].position = ramp[1]
    cr.color_ramp.elements[1].color = linear(base2)
    nt.links.new(n1.outputs['Fac'], cr.inputs['Fac'])
    nt.links.new(cr.outputs['Color'], bs.inputs['Base Color'])

    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.location = (-550, -170)
    n2.noise_dimensions = '3D'
    n2.inputs['Scale'].default_value = scale * bump_scale
    n2.inputs['Detail'].default_value = max(2.0, detail - 1.0)
    if 'Roughness' in n2.inputs:
        n2.inputs['Roughness'].default_value = 0.70
    if 'Distortion' in n2.inputs:
        n2.inputs['Distortion'].default_value = distortion * 0.5
    nt.links.new(mp.outputs['Vector'], n2.inputs['Vector'])

    bp = nt.nodes.new('ShaderNodeBump')
    bp.location = (-180, -190)
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = bump_dist
    nt.links.new(n2.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bs.inputs['Normal'])

    if rough_var and rough_var > 0.0:
        mr = nt.nodes.new('ShaderNodeMapRange')
        mr.location = (-340, -370)
        mr.inputs['To Min'].default_value = clamp(rough - rough_var)
        mr.inputs['To Max'].default_value = clamp(rough + rough_var)
        nt.links.new(n1.outputs['Fac'], mr.inputs['Value'])
        nt.links.new(mr.outputs['Result'], bs.inputs['Roughness'])
    return mat


# Stele palette: blue-grey stone, deep ink panel, moss, vine, wildflowers.
ST_STONE = make_pbr('Stele_Stone', '#74898f', '#495c63', rough=0.62, scale=5.0,
                    detail=6.0, ramp=(0.28, 0.72), bump=0.36, bump_dist=0.014,
                    rough_var=0.08, distortion=0.35)
ST_LIGHT = make_pbr('Stele_StoneLight', '#a0b3b3', '#71878a', rough=0.56, scale=6.2,
                    detail=5.0, ramp=(0.30, 0.70), bump=0.28, bump_dist=0.010,
                    rough_var=0.06, distortion=0.30)
ST_PANEL = make_pbr('Stele_Inscription', '#142027', '#1f2f37', rough=0.70, scale=3.0,
                    detail=4.0, ramp=(0.34, 0.66), bump=0.10, bump_dist=0.0035,
                    rough_var=0.04, distortion=0.20)
ST_MOSS = make_pbr('Stele_Moss', '#617a43', '#2f4529', rough=0.94, scale=8.0,
                   detail=6.0, ramp=(0.26, 0.74), bump=0.58, bump_dist=0.012,
                   rough_var=0.04, distortion=0.55)
ST_VINE = make_pbr('Stele_Vine', '#66543b', '#3c3124', rough=0.82, scale=7.0,
                   detail=4.0, ramp=(0.30, 0.72), bump=0.36, bump_dist=0.005,
                   rough_var=0.08, distortion=0.45)
ST_LEAF = make_pbr('Stele_Leaf', '#527f47', '#294b2d', rough=0.50, scale=12.0,
                   detail=4.0, ramp=(0.28, 0.72), bump=0.18, bump_dist=0.0035,
                   rough_var=0.08, distortion=0.35)
ST_PETAL = make_pbr('Stele_Petal', '#ece6f2', '#c8c0dd', rough=0.44, scale=10.0,
                    detail=3.0, ramp=(0.30, 0.70), bump=0.10, bump_dist=0.0025,
                    rough_var=0.05, distortion=0.20)
ST_HEART = make_pbr('Stele_FlowerHeart', '#ffd665', '#fff0ad', rough=0.34, glow=0.85,
                    scale=14.0, detail=3.0, ramp=(0.28, 0.72), bump=0.10,
                    bump_dist=0.0018, rough_var=0.04, distortion=0.15)

# Spirit herb palette: living soil, fine stones, emerald foliage, moon petals,
# warm glowing hearts and a few jade-emissive cores.
HB_SOIL = make_pbr('Herb_Soil', '#3d2e22', '#201710', rough=0.94, scale=8.0,
                   detail=8.0, ramp=(0.26, 0.74), bump=0.62, bump_dist=0.016,
                   rough_var=0.04, distortion=0.55)
HB_PEBBLE = make_pbr('Herb_Pebble', '#95978d', '#5d635e', rough=0.82, scale=11.0,
                     detail=5.0, ramp=(0.30, 0.70), bump=0.40, bump_dist=0.006,
                     rough_var=0.08, distortion=0.30)
HB_LEAF = make_pbr('Herb_Leaf', '#2cbd7c', '#0e7b59', rough=0.36, scale=6.0,
                   detail=4.0, ramp=(0.28, 0.72), bump=0.15, bump_dist=0.0022,
                   rough_var=0.07, distortion=0.35)
HB_LEAF_DEEP = make_pbr('Herb_LeafDeep', '#0f7c64', '#084b49', rough=0.42, scale=6.5,
                        detail=4.0, ramp=(0.30, 0.70), bump=0.16, bump_dist=0.0022,
                        rough_var=0.06, distortion=0.35)
HB_VEIN = make_pbr('Herb_Vein', '#cde28c', '#8dbb5c', rough=0.48, glow=0.10, scale=12.0,
                   detail=4.0, ramp=(0.28, 0.72), bump=0.10, bump_dist=0.0018,
                   rough_var=0.05, distortion=0.25)
HB_PETAL = make_pbr('Herb_Petal', '#f8f4ff', '#d6e6ff', rough=0.38, glow=0.12, scale=9.0,
                    detail=3.0, ramp=(0.28, 0.74), bump=0.07, bump_dist=0.0014,
                    rough_var=0.05, distortion=0.20)
HB_HEART = make_pbr('Herb_Heart', '#ffe577', '#fff8d4', rough=0.30, glow=3.0, scale=12.0,
                    detail=3.0, ramp=(0.26, 0.74), bump=0.08, bump_dist=0.0012,
                    rough_var=0.04, distortion=0.15)
HB_CORE = make_pbr('Herb_CoreEmit', '#7dffd4', '#2de3b4', rough=0.22, glow=4.2, scale=14.0,
                   detail=3.0, ramp=(0.28, 0.72), bump=0.10, bump_dist=0.0012,
                   rough_var=0.04, distortion=0.15)
HB_MATS = (HB_SOIL, HB_PEBBLE, HB_LEAF, HB_LEAF_DEEP, HB_VEIN, HB_PETAL, HB_HEART, HB_CORE)


# ---------------------------------------------------------------------------
# General geometry helpers
# ---------------------------------------------------------------------------
def catmull(points, samples=3, closed=False):
    pts = [tuple(float(c) for c in p) for p in points]
    n = len(pts)
    dim = len(pts[0])
    out = []
    if closed:
        for i in range(n):
            p0, p1, p2, p3 = pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
            for s in range(samples):
                t = s / float(samples)
                t2 = t * t
                t3 = t2 * t
                row = []
                for k in range(dim):
                    row.append(0.5 * (2.0 * p1[k] + (-p0[k] + p2[k]) * t +
                                      (2.0 * p0[k] - 5.0 * p1[k] + 4.0 * p2[k] - p3[k]) * t2 +
                                      (-p0[k] + 3.0 * p1[k] - 3.0 * p2[k] + p3[k]) * t3))
                out.append(tuple(row))
    else:
        for i in range(n - 1):
            p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, n - 1)]
            for s in range(samples):
                t = s / float(samples)
                t2 = t * t
                t3 = t2 * t
                row = []
                for k in range(dim):
                    row.append(0.5 * (2.0 * p1[k] + (-p0[k] + p2[k]) * t +
                                      (2.0 * p0[k] - 5.0 * p1[k] + 4.0 * p2[k] - p3[k]) * t2 +
                                      (-p0[k] + 3.0 * p1[k] - 3.0 * p2[k] + p3[k]) * t3))
                out.append(tuple(row))
        out.append(pts[-1])
    return out


def round_rect_loop(hw, hd, r, cz=0.0, seg=4):
    """Closed CCW (viewed from +Y) rounded rectangle in the XZ plane."""
    n = 4 * seg
    r = min(r, hw * 0.499, hd * 0.499)
    pts = []
    for i in range(n):
        a = tau * i / n
        q = min(3, int(a / (pi * 0.5) + 1e-9))
        if q == 0:
            cx, cz0 = hw - r, hd - r
        elif q == 1:
            cx, cz0 = hw - r, -(hd - r)
        elif q == 2:
            cx, cz0 = -(hw - r), -(hd - r)
        else:
            cx, cz0 = -(hw - r), hd - r
        pts.append((cx + r * sin(a), cz + cz0 + r * cos(a)))
    return pts


def ring_y(y, hw, hd, r, cz=0.0, cx=0.0, seg=4):
    return [(cx + x, y, cz + z) for x, z in round_rect_loop(hw, hd, r, cz, seg)]


def loft_y(f, m, rings, smooth_side=True, smooth_cap=False):
    n = len(rings[0])
    idx = [[f.vertex(p) for p in ring] for ring in rings]
    for j in range(len(rings) - 1):
        A, B = idx[j], idx[j + 1]
        for i in range(n):
            k = (i + 1) % n
            f.face((A[i], A[k], B[k], B[i]), m, smooth_side)
    top, bot = rings[-1], rings[0]
    ct = (sum(p[0] for p in top) / n, top[0][1], sum(p[2] for p in top) / n)
    cb = (sum(p[0] for p in bot) / n, bot[0][1], sum(p[2] for p in bot) / n)
    ic, ib = f.vertex(ct), f.vertex(cb)
    T, B = idx[-1], idx[0]
    for i in range(n):
        k = (i + 1) % n
        f.face((ic, T[i], T[k]), m, smooth_cap)
        f.face((ib, B[k], B[i]), m, smooth_cap)


def rect_loop(hw, y0, y1, z, n=5):
    """CCW loop (viewed from +Z) around a rectangle on a constant-Z plane."""
    pts = []
    for i in range(n):
        pts.append((-hw + 2.0 * hw * i / n, y0, z))
    for i in range(n):
        pts.append((hw, y0 + (y1 - y0) * i / n, z))
    for i in range(n):
        pts.append((hw - 2.0 * hw * i / n, y1, z))
    for i in range(n):
        pts.append((-hw, y1 - (y1 - y0) * i / n, z))
    return pts


def build_frame(f, m, layers, n=5, smooth_flags=None):
    loops = [rect_loop(hw, y0, y1, z, n) for hw, y0, y1, z in layers]
    idx = [[f.vertex(p) for p in loop] for loop in loops]
    N = 4 * n
    for k in range(len(loops) - 1):
        A, B = idx[k], idx[k + 1]
        sm = smooth_flags[k] if smooth_flags else True
        for i in range(N):
            j = (i + 1) % N
            f.face((A[i], A[j], B[j], B[i]), m, sm)


def interp_hd(rings_data, y):
    if y <= rings_data[0][0]:
        return rings_data[0][2]
    for i in range(len(rings_data) - 1):
        y0, _, d0, _ = rings_data[i]
        y1, _, d1, _ = rings_data[i + 1]
        if y <= y1:
            t = (y - y0) / (y1 - y0) if y1 > y0 else 0.0
            return mix(d0, d1, t)
    return rings_data[-1][2]


def spiral(cx, cy, r_out, r_in, turns, phase, flip, steps, tube_r,
           z_eval=None, z_const=0.0, embed=0.18):
    """Tapered volute laid on a surface (z_eval) or on a flat relief plane."""
    pts, rr = [], []
    for k in range(steps + 1):
        t = k / float(steps)
        ang = phase + flip * turns * tau * t
        rad = mix(r_out, r_in, t ** 0.86)
        x = cx + rad * cos(ang)
        y = cy + rad * sin(ang)
        rt = tube_r * (0.38 + 0.62 * (max(0.0, sin(pi * t)) ** 0.45))
        z = (z_eval(x, y) if z_eval else z_const) - embed * rt
        pts.append((x, y, z))
        rr.append(rt)
    return pts, rr


def add_vine(f, m, ctrl, r0, r1, n=6, samples=2, wobble=0.06):
    pts = catmull(ctrl, samples=samples, closed=False)
    L = len(pts)
    rr = []
    for i in range(L):
        t = i / float(max(1, L - 1))
        rr.append(mix(r0, r1, t) * (1.0 + wobble * sin(t * pi * 5.0)))
    f.line(m, pts, rr, n=n, caps=True, sm=True)


def plane_basis(normal):
    N = Vector(normal).normalized()
    ref = Vector((1.0, 0.0, 0.0))
    if abs(N.dot(ref)) > 0.9:
        ref = Vector((0.0, 0.0, 1.0))
    U = ref - N * ref.dot(N)
    U.normalize()
    W = N.cross(U)
    return N, U, W


def add_blade(f, m, origin, direction, normal, length, width, thickness,
              bend=0.0, sections=(0.10, 0.34, 0.62, 0.88), profile='leaf',
              smooth=True):
    """Closed six-sided small leaf / petal. width is half-width, thickness half-thickness."""
    T = Vector(direction)
    if T.length < 1e-9:
        return
    T.normalize()
    Np = Vector(normal)
    N = Np - T * Np.dot(T)
    if N.length < 1e-7:
        N = T.orthogonal()
    N.normalize()
    S = T.cross(N)
    org = Vector(origin)

    def wf(v):
        vv = min(.999,max(.001,v))
        if profile == 'petal':
            return max(0.16, sin(pi * vv) ** 0.58)
        return max(0.05, (sin(pi * vv) ** 0.62) * (0.55 + 0.45 * vv) / 0.80)

    def center(v):
        return org + T * (length * v) + N * (bend * sin(pi * v))

    ab = [(0.0, 1.0), (-0.55, 0.48), (-1.0, 0.0), (0.0, -0.72), (1.0, 0.0), (0.55, 0.48)]
    rings = []
    for v in sections:
        c = center(v)
        w = width * wf(v)
        ring = [f.vertex(c + S * (a * w) + N * (b * thickness)) for a, b in ab]
        rings.append(ring)
    for j in range(len(rings) - 1):
        A, B = rings[j], rings[j + 1]
        for i in range(6):
            k = (i + 1) % 6
            f.face((A[i], B[i], B[k], A[k]), m, smooth)
    cb, ct = f.vertex(center(0.0)), f.vertex(center(1.0))
    for i in range(6):
        k = (i + 1) % 6
        f.face((cb, rings[0][i], rings[0][k]), m, smooth)
        f.face((ct, rings[-1][k], rings[-1][i]), m, smooth)


def add_blossom(f, petal_mat, heart_mat, center, normal, n_petals, plen, pw, pth,
                bend, center_size, n_stamens=4, stamen_ring=0.010, stamen_size=0.0036):
    N, U, W = plane_basis(normal)
    c = Vector(center)
    for i in range(n_petals):
        ang = tau * i / n_petals + 0.05 * sin(i * 2.0)
        radial = U * cos(ang) + W * sin(ang)
        T = (radial * 0.95 + N * 0.14).normalized()
        origin = c + radial * (plen * 0.04) + N * 0.0005
        add_blade(f, petal_mat, origin, T, N, plen, pw, pth, bend=bend,
                  sections=(0.18, 0.56, 0.86), profile='petal')
    cp = c + N * 0.004
    f.orb(heart_mat, (cp.x, cp.y, cp.z),
          (center_size, center_size * 0.88, center_size), n=8, k=4)
    for i in range(n_stamens):
        ang = tau * i / max(1, n_stamens) + 0.4
        radial = U * cos(ang) + W * sin(ang)
        sp = c + N * 0.006 + radial * stamen_ring
        f.orb(heart_mat, (sp.x, sp.y, sp.z),
              (stamen_size, stamen_size, stamen_size), n=5, k=2)


class PuffSurface:
    """Pillowed stone silhouette with a beveled rim and analytic front surface."""

    def __init__(self, outline, zc, half_t, bevel, s1, bulge_f, bulge_b):
        self.outline = [(float(x), float(y)) for x, y in outline]
        self.n = len(self.outline)
        self.cx = sum(p[0] for p in self.outline) / self.n
        self.cy = sum(p[1] for p in self.outline) / self.n
        self.zc = zc
        self.half_t = half_t
        self.bevel = bevel
        self.s1 = s1
        self.bulge_f = bulge_f
        self.bulge_b = bulge_b
        self.zf0 = zc + half_t - bevel
        self.zf1 = zc + half_t
        self.zb0 = zc - half_t + bevel
        self.zb1 = zc - half_t

    def scaled(self, s):
        return [(self.cx + (x - self.cx) * s, self.cy + (y - self.cy) * s)
                for x, y in self.outline]

    def z_front(self, s):
        if s >= 1.0:
            return self.zf0
        if s >= self.s1:
            return mix(self.zf0, self.zf1, (1.0 - s) / (1.0 - self.s1))
        q = s / self.s1
        return self.zf1 + self.bulge_f * (max(0.0, 1.0 - q * q) ** 0.65)

    def z_back(self, s):
        if s >= 1.0:
            return self.zb0
        if s >= self.s1:
            return mix(self.zb0, self.zb1, (1.0 - s) / (1.0 - self.s1))
        q = s / self.s1
        return self.zb1 - self.bulge_b * (max(0.0, 1.0 - q * q) ** 0.65)

    def ray_radius(self, ang):
        dx, dy = cos(ang), sin(ang)
        best = None
        n = self.n
        for i in range(n):
            x1, y1 = self.outline[i]
            x2, y2 = self.outline[(i + 1) % n]
            ex, ey = x2 - x1, y2 - y1
            den = dx * ey - dy * ex
            if abs(den) < 1e-12:
                continue
            qx, qy = x1 - self.cx, y1 - self.cy
            t = (qx * ey - qy * ex) / den
            u = (qx * dy - qy * dx) / den
            if t > 1e-9 and -1e-7 <= u <= 1.0 + 1e-7:
                if best is None or t < best:
                    best = t
        return best if best is not None else 0.1

    def front_z(self, x, y):
        dx, dy = x - self.cx, y - self.cy
        d = sqrt(dx * dx + dy * dy)
        if d < 1e-9:
            return self.z_front(0.0)
        r = self.ray_radius(atan2(dy, dx))
        return self.z_front(d / r if r > 1e-9 else 0.0)

    def add(self, f, m):
        n = self.n
        s1 = self.s1
        s2 = s1 * 0.68
        s3 = s1 * 0.36
        # Rings are stored explicitly so front/back layers stay non-coplanar.
        back_loops = [
            (self.outline, self.zb0),
            (self.scaled(s1), self.zb1),
            (self.scaled(s2), self.z_back(s2)),
            (self.scaled(s3), self.z_back(s3)),
        ]
        front_loops = [
            (self.outline, self.zf0),
            (self.scaled(s1), self.zf1),
            (self.scaled(s2), self.z_front(s2)),
            (self.scaled(s3), self.z_front(s3)),
        ]
        B = []
        for xy, z in back_loops:
            B.append([f.vertex((x, y, z)) for x, y in xy])
        F = []
        for xy, z in front_loops:
            F.append([f.vertex((x, y, z)) for x, y in xy])
        bc = f.vertex((self.cx, self.cy, self.zb1 - self.bulge_b))
        fc = f.vertex((self.cx, self.cy, self.zf1 + self.bulge_f))

        def bridge(A, C, sm):
            for i in range(n):
                k = (i + 1) % n
                f.face((A[i], A[k], C[k], C[i]), m, sm)

        bridge(B[0], F[0], False)          # outer rim wall
        bridge(B[1], B[0], True)           # back bevel
        bridge(B[2], B[1], True)
        bridge(B[3], B[2], True)
        for i in range(n):
            k = (i + 1) % n
            f.face((bc, B[3][k], B[3][i]), m, True)   # back center fan
        bridge(F[0], F[1], True)           # front bevel
        bridge(F[1], F[2], True)
        bridge(F[2], F[3], True)
        for i in range(n):
            k = (i + 1) % n
            f.face((fc, F[3][i], F[3][k]), m, True)   # front center fan


def mirrored(pts):
    return [(-x, y, z) for x, y, z in pts]


# ---------------------------------------------------------------------------
# INSCRIPTION: curved-crown blue-grey stone stele with a reserved flat panel
# ---------------------------------------------------------------------------
def build_stele():
    f = Form('Inscription')

    # Three sculpted base tiers, each an ogee/ogee-like rounded-rect loft.
    tier1 = [
        (0.000, 0.690, 0.400, 0.110),
        (0.028, 0.690, 0.400, 0.110),
        (0.058, 0.681, 0.391, 0.104),
        (0.086, 0.655, 0.365, 0.096),
        (0.104, 0.638, 0.349, 0.090),
        (0.118, 0.610, 0.330, 0.086),
    ]
    tier2 = [
        (0.118, 0.604, 0.336, 0.086),
        (0.132, 0.617, 0.348, 0.088),
        (0.158, 0.611, 0.342, 0.086),
        (0.205, 0.572, 0.312, 0.080),
        (0.235, 0.550, 0.295, 0.078),
        (0.252, 0.520, 0.272, 0.075),
    ]
    tier3 = [
        (0.252, 0.514, 0.272, 0.075),
        (0.272, 0.534, 0.292, 0.078),
        (0.300, 0.528, 0.286, 0.077),
        (0.330, 0.506, 0.270, 0.073),
        (0.353, 0.483, 0.255, 0.070),
        (0.372, 0.455, 0.235, 0.066),
    ]
    for td in (tier1, tier2, tier3):
        rings = [ring_y(y, hw, hd, r, cz=0.0, seg=4) for y, hw, hd, r in td]
        loft_y(f, ST_STONE, rings, smooth_side=True, smooth_cap=False)

    # Upright body: flat front plane at z = -0.020 + 0.195 = 0.175.
    body = [
        (0.330, 0.500, 0.195, 0.080),
        (0.400, 0.530, 0.195, 0.085),
        (0.440, 0.538, 0.195, 0.085),
        (0.700, 0.546, 0.195, 0.085),
        (1.720, 0.546, 0.195, 0.085),
        (1.900, 0.542, 0.195, 0.085),
        (1.992, 0.534, 0.195, 0.085),
        (2.010, 0.528, 0.195, 0.085),
        (2.040, 0.488, 0.190, 0.088),
        (2.062, 0.430, 0.180, 0.085),
    ]
    rings = [ring_y(y, hw, hd, r, cz=-0.020, seg=4) for y, hw, hd, r in body]
    loft_y(f, ST_STONE, rings, smooth_side=True, smooth_cap=False)

    # Carved cloud reliefs on the second tier front (conforming to its bulge).
    def base_front_z(x, y):
        return interp_hd(tier2, y)

    pts, rr = spiral(0.372, 0.168, 0.034, 0.009, 1.25, 0.45, 1, 18, 0.0115,
                     z_eval=base_front_z)
    f.line(ST_LIGHT, pts, rr, n=5, caps=True, sm=True)
    f.line(ST_LIGHT, mirrored(pts), rr, n=5, caps=True, sm=True)
    pts, rr = spiral(0.0, 0.168, 0.032, 0.008, 1.25, -0.65, 1, 18, 0.0115,
                     z_eval=base_front_z)
    f.line(ST_LIGHT, pts, rr, n=5, caps=True, sm=True)

    # Layered carved frame around the reserved inscription panel.
    frame_layers = [
        (0.448, 0.292, 1.996, 0.168),
        (0.448, 0.292, 1.996, 0.242),
        (0.438, 0.302, 1.986, 0.259),
        (0.414, 0.326, 1.962, 0.271),
        (0.391, 0.349, 1.939, 0.282),
        (0.363, 0.376, 1.913, 0.277),
        (0.344, 0.400, 1.900, 0.264),
        (0.344, 0.400, 1.900, 0.224),
    ]
    build_frame(f, ST_STONE, frame_layers, n=5,
                smooth_flags=[False, True, True, True, True, True, False])

    # Reserved inscription face: EXACTLY x in [-.344,.344], y in [.4,1.90], z=.224.
    def panel_fn(u, v):
        return (-0.344 + 0.688 * u, 0.400 + 1.500 * v, 0.224)

    f.grid(ST_PANEL, 1, 1, panel_fn, sm=False)

    # Low-relief cloud scrolls along the left / right / top / bottom frame borders.
    for idx, (yy, RR) in enumerate(zip((0.52, 0.93, 1.34, 1.76),
                                      (0.0225, 0.0205, 0.0225, 0.0205))):
        fl = 1 if idx % 2 == 0 else -1
        pts, rr = spiral(0.387, yy, RR, 0.006, 1.25, -0.25 + idx * 1.05, fl,
                         18, 0.0115, z_const=0.2775)
        f.line(ST_LIGHT, pts, rr, n=5, caps=True, sm=True)
        f.line(ST_LIGHT, mirrored(pts), rr, n=5, caps=True, sm=True)
    for xx, cy, RR, ph, fl, tr, st in [
        (-0.21, 1.942, 0.019, -0.50, 1, 0.0105, 16),
        (0.00, 1.942, 0.019, 0.75, 1, 0.0105, 16),
        (0.21, 1.942, 0.019, -0.50, -1, 0.0105, 16),
        (-0.21, 0.366, 0.018, 0.40, 1, 0.0100, 16),
        (0.00, 0.366, 0.018, -0.70, 1, 0.0100, 16),
        (0.21, 0.366, 0.018, 0.40, -1, 0.0100, 16),
    ]:
        pts, rr = spiral(xx, cy, RR, 0.005, 1.25, ph, fl, st, tr, z_const=0.2775)
        f.line(ST_LIGHT, pts, rr, n=5, caps=True, sm=True)

    # Curved classical crown: pillowed ruyi-arch + two cloud-volute lobes.
    half = [
        (0.000, 1.930), (0.300, 1.930), (0.438, 1.949), (0.472, 1.994),
        (0.468, 2.052), (0.430, 2.106), (0.360, 2.149), (0.250, 2.187),
        (0.120, 2.220), (0.000, 2.230),
    ]
    ctrl = half + [(-x, y) for x, y in reversed(half[1:-1])]
    cap_outline = catmull(ctrl, samples=4, closed=True)
    cap = PuffSurface(cap_outline, zc=-0.035, half_t=0.240, bevel=0.050,
                      s1=0.91, bulge_f=0.032, bulge_b=0.026)
    cap.add(f, ST_STONE)

    def blob_outline(cx, cy, rx, ry, n=28, amp=0.05, off=0.4):
        out = []
        for i in range(n):
            th = tau * i / n
            k = 1.0 + amp * cos(3.0 * th + off) + 0.35 * amp * cos(5.0 * th - 0.9)
            out.append((cx + rx * k * cos(th), cy + ry * k * sin(th)))
        return out

    right_outline = blob_outline(0.550, 2.035, 0.122, 0.117)
    left_outline = [(-x, y) for x, y in reversed(right_outline)]
    blob_r = PuffSurface(right_outline, zc=-0.030, half_t=0.225, bevel=0.045,
                         s1=0.86, bulge_f=0.030, bulge_b=0.025)
    blob_l = PuffSurface(left_outline, zc=-0.030, half_t=0.225, bevel=0.045,
                         s1=0.86, bulge_f=0.030, bulge_b=0.025)
    blob_r.add(f, ST_STONE)
    blob_l.add(f, ST_STONE)

    # Large cloud-head volute on each crown lobe.
    pts, rr = spiral(0.550, 2.035, 0.078, 0.014, 1.35, 0.75, 1, 24, 0.019,
                     z_eval=blob_r.front_z, embed=0.20)
    f.line(ST_LIGHT, pts, rr, n=6, caps=True, sm=True)
    f.line(ST_LIGHT, mirrored(pts), rr, n=6, caps=True, sm=True)

    # Ruyi scroll pair + pearl + upper cloud curls on the crown front.
    pts, rr = spiral(0.112, 2.078, 0.062, 0.012, 1.25, -0.55, 1, 20, 0.0165,
                     z_eval=cap.front_z, embed=0.20)
    f.line(ST_LIGHT, pts, rr, n=6, caps=True, sm=True)
    f.line(ST_LIGHT, mirrored(pts), rr, n=6, caps=True, sm=True)
    pts, rr = spiral(0.258, 2.118, 0.045, 0.010, 1.15, 0.35, 1, 16, 0.014,
                     z_eval=cap.front_z, embed=0.20)
    f.line(ST_LIGHT, pts, rr, n=6, caps=True, sm=True)
    f.line(ST_LIGHT, mirrored(pts), rr, n=6, caps=True, sm=True)
    pz = cap.front_z(0.0, 2.075)
    f.orb(ST_LIGHT, (0.0, 2.075, pz - 0.010), (0.050, 0.066, 0.040), n=10, k=6)

    # Moss patches (soft, flattened, partly embedded; all inside the 1.38 x 0.80 box).
    moss_patches = [
        ((-0.572, 0.116, 0.292), (0.075, 0.024, 0.060)),
        ((0.582, 0.115, 0.270), (0.065, 0.022, 0.058)),
        ((-0.602, 0.130, -0.060), (0.060, 0.026, 0.055)),
        ((0.430, 0.114, -0.305), (0.070, 0.024, 0.048)),
        ((-0.215, 0.120, 0.335), (0.050, 0.018, 0.040)),
        ((-0.505, 0.263, -0.070), (0.050, 0.020, 0.050)),
        ((-0.430, 0.386, 0.118), (0.060, 0.026, 0.052)),
        ((0.452, 0.380, 0.102), (0.055, 0.024, 0.055)),
        ((-0.539, 0.720, 0.085), (0.024, 0.095, 0.058)),
        ((0.540, 0.470, -0.115), (0.024, 0.085, 0.060)),
        ((-0.539, 1.560, -0.040), (0.022, 0.105, 0.052)),
        ((0.540, 1.260, 0.080), (0.021, 0.080, 0.048)),
    ]
    for pos, size in moss_patches:
        f.orb(ST_MOSS, pos, size, n=8, k=4)

    # Two main vines: one climbing the left front edge, one wrapping right -> back.
    vine_left = [
        (-0.604, 0.112, 0.328), (-0.589, 0.160, 0.318), (-0.541, 0.216, 0.283),
        (-0.511, 0.274, 0.269), (-0.486, 0.330, 0.247), (-0.503, 0.388, 0.150),
        (-0.524, 0.462, 0.116), (-0.542, 0.565, 0.088), (-0.550, 0.720, 0.058),
        (-0.550, 0.900, 0.028), (-0.550, 1.090, 0.002), (-0.548, 1.280, -0.022),
        (-0.542, 1.470, -0.046), (-0.530, 1.650, -0.066), (-0.512, 1.810, -0.085),
        (-0.488, 1.935, -0.104),
    ]
    vine_right = [
        (0.606, 0.112, 0.320), (0.588, 0.166, 0.308), (0.534, 0.228, 0.278),
        (0.506, 0.300, 0.263), (0.503, 0.388, 0.150), (0.521, 0.480, 0.121),
        (0.548, 0.610, 0.072), (0.551, 0.800, 0.035), (0.551, 1.000, -0.010),
        (0.548, 1.200, -0.070), (0.532, 1.380, -0.160), (0.480, 1.530, -0.212),
        (0.350, 1.700, -0.222), (0.180, 1.860, -0.228), (0.040, 1.960, -0.225),
    ]
    add_vine(f, ST_VINE, vine_left, 0.017, 0.010, n=6, samples=2)
    add_vine(f, ST_VINE, vine_right, 0.017, 0.010, n=6, samples=2)

    branches = [
        ([(-0.551, 0.660, 0.070), (-0.566, 0.780, 0.095), (-0.570, 0.920, 0.120),
          (-0.558, 1.060, 0.140)], 0.009, 0.005),
        ([(-0.549, 1.300, -0.015), (-0.563, 1.420, 0.015), (-0.565, 1.560, 0.040),
          (-0.552, 1.700, 0.060)], 0.008, 0.005),
        ([(0.549, 0.620, 0.070), (0.566, 0.740, 0.100), (0.567, 0.880, 0.128),
          (0.548, 1.000, 0.150)], 0.009, 0.005),
        ([(0.470, 1.550, -0.214), (0.420, 1.660, -0.232), (0.360, 1.770, -0.234),
          (0.290, 1.860, -0.232)], 0.008, 0.005),
        ([(0.551, 1.020, -0.005), (0.566, 1.140, 0.020), (0.566, 1.280, 0.045),
          (0.548, 1.400, 0.065)], 0.008, 0.005),
    ]
    for ctrl, r0, r1 in branches:
        add_vine(f, ST_VINE, ctrl, r0, r1, n=5, samples=2)

    # Vine leaves: origin, direction, face normal, length, half-width, half-thickness, bend.
    vine_leaves = [
        # left front vine
        ((-0.529, 0.245, 0.275), (-0.55, 0.55, 0.62), (0.12, 0.35, 0.95), 0.085, 0.036, 0.0065, 0.010),
        ((-0.507, 0.405, 0.143), (-0.80, 0.55, 0.22), (0.15, 0.32, 0.95), 0.090, 0.038, 0.0065, 0.011),
        ((-0.546, 0.600, 0.080), (-0.82, 0.50, 0.25), (0.18, 0.32, 0.95), 0.085, 0.035, 0.0060, 0.010),
        ((-0.550, 0.800, 0.045), (-0.55, 0.70, 0.45), (0.25, 0.25, 0.95), 0.090, 0.036, 0.0065, 0.011),
        ((-0.550, 1.020, 0.012), (-0.80, 0.45, 0.35), (0.18, 0.30, 0.95), 0.080, 0.033, 0.0060, 0.010),
        ((-0.549, 1.200, -0.012), (-0.55, 0.65, -0.52), (0.15, 0.35, 0.90), 0.078, 0.032, 0.0055, 0.010),
        ((-0.544, 1.440, -0.043), (-0.80, 0.50, 0.12), (0.12, 0.30, 0.95), 0.080, 0.033, 0.0060, 0.010),
        ((-0.531, 1.650, -0.065), (-0.65, 0.65, -0.35), (0.15, 0.35, 0.90), 0.075, 0.031, 0.0055, 0.009),
        # left branch A
        ((-0.566, 0.790, 0.096), (-0.45, 0.65, 0.60), (0.18, 0.35, 0.92), 0.072, 0.031, 0.0055, 0.009),
        ((-0.566, 0.930, 0.125), (-0.15, 0.75, 0.64), (0.15, 0.35, 0.92), 0.068, 0.029, 0.0055, 0.009),
        ((-0.558, 1.060, 0.140), (0.10, 0.78, 0.62), (0.20, 0.40, 0.90), 0.065, 0.027, 0.0050, 0.008),
        # left branch B
        ((-0.562, 1.440, 0.018), (-0.40, 0.75, 0.50), (0.18, 0.35, 0.92), 0.070, 0.029, 0.0055, 0.009),
        ((-0.560, 1.580, 0.044), (-0.25, 0.80, 0.50), (0.20, 0.40, 0.90), 0.068, 0.028, 0.0055, 0.009),
        ((-0.552, 1.700, 0.060), (0.00, 0.85, 0.45), (0.25, 0.40, 0.88), 0.062, 0.026, 0.0050, 0.008),
        # right front vine
        ((0.526, 0.245, 0.272), (0.55, 0.55, 0.62), (-0.12, 0.35, 0.95), 0.085, 0.036, 0.0065, 0.010),
        ((0.506, 0.405, 0.142), (0.80, 0.55, 0.22), (-0.15, 0.32, 0.95), 0.090, 0.038, 0.0065, 0.011),
        ((0.548, 0.610, 0.072), (0.82, 0.50, 0.25), (-0.18, 0.32, 0.95), 0.085, 0.035, 0.0060, 0.010),
        ((0.551, 0.800, 0.035), (0.55, 0.72, 0.40), (-0.25, 0.25, 0.95), 0.085, 0.035, 0.0065, 0.011),
        ((0.551, 1.000, -0.010), (0.80, 0.45, 0.30), (-0.18, 0.30, 0.95), 0.080, 0.033, 0.0060, 0.010),
        ((0.548, 1.200, -0.070), (0.55, 0.70, -0.40), (-0.15, 0.35, 0.90), 0.075, 0.031, 0.0055, 0.009),
        ((0.532, 1.380, -0.160), (0.75, 0.45, -0.45), (-0.15, 0.40, 0.88), 0.072, 0.030, 0.0055, 0.009),
        # right branch C
        ((0.566, 0.760, 0.100), (0.45, 0.65, 0.60), (-0.18, 0.35, 0.92), 0.072, 0.031, 0.0055, 0.009),
        ((0.565, 0.900, 0.127), (0.20, 0.75, 0.63), (-0.15, 0.35, 0.92), 0.068, 0.029, 0.0055, 0.009),
        ((0.548, 1.000, 0.150), (-0.05, 0.78, 0.60), (-0.20, 0.40, 0.90), 0.065, 0.027, 0.0050, 0.008),
        # right branch E
        ((0.566, 1.140, 0.020), (0.55, 0.70, 0.45), (-0.18, 0.35, 0.92), 0.070, 0.029, 0.0055, 0.009),
        ((0.566, 1.280, 0.045), (0.55, 0.75, 0.30), (-0.15, 0.35, 0.92), 0.068, 0.028, 0.0055, 0.009),
        ((0.548, 1.400, 0.065), (0.25, 0.80, 0.40), (-0.20, 0.40, 0.90), 0.064, 0.026, 0.0050, 0.008),
        # back leaves for all-round viewing
        ((0.480, 1.530, -0.214), (0.20, 0.65, -0.70), (0.10, 0.35, -0.95), 0.072, 0.030, 0.0055, 0.009),
        ((0.420, 1.660, -0.225), (-0.20, 0.70, -0.68), (0.10, 0.35, -0.95), 0.070, 0.029, 0.0055, 0.009),
        ((0.300, 1.800, -0.228), (-0.30, 0.80, -0.50), (0.05, 0.40, -0.92), 0.068, 0.028, 0.0055, 0.009),
        ((0.180, 1.860, -0.228), (-0.35, 0.80, -0.45), (0.05, 0.40, -0.92), 0.065, 0.027, 0.0050, 0.008),
        ((0.040, 1.960, -0.225), (-0.30, 0.80, -0.50), (0.05, 0.45, -0.90), 0.060, 0.026, 0.0050, 0.008),
        ((0.551, 0.900, 0.008), (0.30, 0.75, -0.55), (0.10, 0.35, -0.95), 0.078, 0.032, 0.0060, 0.010),
    ]
    for org, d, nrm, ln, wd, th, bd in vine_leaves:
        add_blade(f, ST_LEAF, org, d, nrm, ln, wd, th, bend=bd,
                  sections=(0.10, 0.34, 0.62, 0.88), profile='leaf')

    # Wildflowers rooted on the base ledges.
    flower_stems = [
        ([(-0.575, 0.116, 0.336), (-0.588, 0.162, 0.341),
          (-0.599, 0.190, 0.343), (-0.604, 0.212, 0.343)], 0.0048, 0.0030),
        ([(0.574, 0.116, 0.314), (0.587, 0.160, 0.321),
          (0.593, 0.188, 0.325), (0.598, 0.206, 0.330)], 0.0046, 0.0028),
        ([(-0.596, 0.116, -0.100), (-0.614, 0.155, -0.110),
          (-0.624, 0.180, -0.118), (-0.628, 0.192, -0.120)], 0.0044, 0.0028),
        ([(0.570, 0.116, -0.288), (0.588, 0.150, -0.296),
          (0.600, 0.176, -0.302), (0.605, 0.196, -0.305)], 0.0042, 0.0026),
    ]
    for ctrl, r0, r1 in flower_stems:
        add_vine(f, ST_VINE, ctrl, r0, r1, n=5, samples=2, wobble=0.04)

    add_blossom(f, ST_PETAL, ST_HEART, (-0.604, 0.214, 0.343), (0.10, 0.45, 0.88),
                5, 0.030, 0.0125, 0.0030, 0.0045, 0.0125, 4, 0.0095, 0.0038)
    add_blossom(f, ST_PETAL, ST_HEART, (0.598, 0.208, 0.330), (-0.10, 0.50, 0.86),
                5, 0.027, 0.0115, 0.0028, 0.0040, 0.0115, 4, 0.0088, 0.0034)
    add_blossom(f, ST_PETAL, ST_HEART, (-0.628, 0.194, -0.120), (-0.55, 0.50, 0.65),
                5, 0.026, 0.0110, 0.0026, 0.0038, 0.0108, 4, 0.0082, 0.0032)
    add_blossom(f, ST_PETAL, ST_HEART, (0.605, 0.198, -0.305), (0.35, 0.55, -0.75),
                5, 0.025, 0.0105, 0.0025, 0.0036, 0.0102, 4, 0.0078, 0.0030)

    base_leaves = [
        ((-0.566, 0.124, 0.330), (-0.75, 0.25, 0.60), (0.10, 0.60, 0.80), 0.062, 0.024, 0.0050, 0.006),
        ((-0.555, 0.122, 0.320), (-0.45, 0.35, 0.82), (0.20, 0.60, 0.75), 0.050, 0.020, 0.0045, 0.005),
        ((0.575, 0.124, 0.310), (0.68, 0.32, 0.65), (-0.10, 0.55, 0.83), 0.060, 0.023, 0.0050, 0.006),
        ((-0.590, 0.122, -0.080), (-0.70, 0.30, -0.45), (-0.20, 0.60, 0.75), 0.055, 0.021, 0.0048, 0.005),
        ((0.575, 0.122, 0.280), (0.60, 0.40, 0.55), (-0.20, 0.60, 0.75), 0.052, 0.021, 0.0048, 0.005),
    ]
    for org, d, nrm, ln, wd, th, bd in base_leaves:
        add_blade(f, ST_LEAF, org, d, nrm, ln, wd, th, bend=bd,
                  sections=(0.10, 0.34, 0.62, 0.88), profile='leaf')
    return f


# ---------------------------------------------------------------------------
# SPIRIT HERB: emerald fairy herb, flowers, glowing jade cores, soil + pebbles
# ---------------------------------------------------------------------------
def add_herb_leaf(f, leaf_mat, vein_mat, phi, r0, out, h1, h2, h3, width,
                  roll=0.0, y0=0.078):
    D = V((cos(phi), 0.0, sin(phi)))
    S_h = V((-sin(phi), 0.0, cos(phi)))
    P0 = V((r0 * cos(phi), y0, r0 * sin(phi)))
    P1 = P0 + D * (out * 0.18) + V((0.0, h1, 0.0))
    P2 = P0 + D * (out * 0.72) + V((0.0, h2, 0.0))
    P3 = P0 + D * out + V((0.0, h3, 0.0))

    def center(v):
        w = 1.0 - v
        return P0 * (w * w * w) + P1 * (3.0 * w * w * v) + P2 * (3.0 * w * v * v) + P3 * (v * v * v)

    def tangent(v):
        w = 1.0 - v
        d = (P1 - P0) * (3.0 * w * w) + (P2 - P1) * (6.0 * w * v) + (P3 - P2) * (3.0 * v * v)
        if d.length < 1e-8:
            d = P3 - P0
        return d.normalized()

    def frame(v):
        Tv = tangent(v)
        pref = V((0.0, 0.86, 0.0)) + D * 0.32 + S_h * roll
        Nv = pref - Tv * pref.dot(Tv)
        if Nv.length < 1e-5:
            Nv = Tv.orthogonal()
        Nv.normalize()
        Sv = Tv.cross(Nv)
        return center(v), Tv, Nv, Sv

    def prof(v):
        return max(0.035, sin(pi * clamp(0.03 + 0.94 * v)) ** 0.78)

    def half_th(v):
        return 0.0038 + 0.0022 * prof(v)

    def surf(v, a, lift=0.0):
        Cv, _, Nv, Sv = frame(v)
        bt = max(0.0, 1.0 - min(1.0, abs(a)) ** 1.35) * half_th(v)
        return Cv + Sv * (a * width * prof(v)) + Nv * (bt + lift)

    ring_ab = [
        (0.0, 1.0), (-0.55, 0.50), (-1.0, 0.0), (-0.55, -0.62),
        (0.0, -0.78), (0.55, -0.62), (1.0, 0.0), (0.55, 0.50),
    ]
    vs = [0.06, 0.20, 0.37, 0.55, 0.73, 0.89]
    rings = []
    for v in vs:
        Cv, _, Nv, Sv = frame(v)
        w = width * prof(v)
        th = half_th(v)
        rings.append([f.vertex(Cv + Sv * (a * w) + Nv * (b * th)) for a, b in ring_ab])
    for j in range(len(rings) - 1):
        A, B = rings[j], rings[j + 1]
        for i in range(8):
            k = (i + 1) % 8
            f.face((A[i], B[i], B[k], A[k]), leaf_mat, True)
    cb = f.vertex(center(0.0))
    ct = f.vertex(center(1.0))
    for i in range(8):
        k = (i + 1) % 8
        f.face((cb, rings[0][i], rings[0][k]), leaf_mat, True)
        f.face((ct, rings[-1][k], rings[-1][i]), leaf_mat, True)

    # Midrib ribbon.
    def center_vein(u, v):
        vv = mix(0.065, 0.91, v)
        Cv, _, Nv, Sv = frame(vv)
        p = surf(vv, 0.0, 0.0030)
        hw_ = 0.0048 * (0.45 + 0.55 * prof(vv))
        return p + Sv * ((u - 0.5) * 2.0 * hw_)

    f.grid(vein_mat, 1, 6, center_vein, sm=True)

    # Three pairs of raised lateral veins.
    for v0 in (0.23, 0.41, 0.59):
        for side in (-1, 1):
            vlen = 0.16

            def side_vein(u, v, v0=v0, side=side, vlen=vlen):
                vv = v0 + vlen * v
                aa = side * (0.10 + 0.72 * v)
                Cv, _, Nv, Sv = frame(vv)
                p = surf(vv, aa, 0.0039)
                hw_ = 0.0038 * (1.0 - 0.72 * v) * (0.60 + 0.40 * prof(vv))
                return p + Sv * ((u - 0.5) * 2.0 * hw_)

            f.grid(vein_mat, 1, 3, side_vein, sm=True)


def y_extent_after_rot(size, rot):
    q = Euler(rot, 'XYZ').to_quaternion()
    ex = (q @ V((1.0, 0.0, 0.0))).y * size[0]
    ey = (q @ V((0.0, 1.0, 0.0))).y * size[1]
    ez = (q @ V((0.0, 0.0, 1.0))).y * size[2]
    return sqrt(ex * ex + ey * ey + ez * ez)


def fit_height(f, target):
    """Normalize authoring Y (Blender coords index 2) to [0, target] exactly."""
    ys = [p[2] for p in f.v]
    lo, hi = min(ys), max(ys)
    if hi - lo < 1e-9:
        return
    sy = target / (hi - lo)
    for i, p in enumerate(f.v):
        f.v[i] = (p[0], p[1], (p[2] - lo) * sy)


def build_herb():
    f = Form('SpiritHerb')
    rng = random.Random(73129)
    soil, pebble, leaf_m, leaf_deep, vein_m, petal_m, heart_m, core_m = HB_MATS

    # --- Irregular mound, flat at y=0, lumpy top, closed bottom at ground ---
    N = 18
    tlevels = [0.22, 0.46, 0.70, 0.88, 1.0]

    def mound_R(th):
        return 0.268 + 0.028 * sin(3.0 * th + 0.4) + 0.016 * cos(5.0 * th + 1.1) + 0.010 * sin(7.0 * th + 2.0)

    def mound_H(t, th):
        if t >= 1.0:
            return 0.0
        if t <= 0.0:
            return 0.082
        base = 0.082 * (cos(t * pi * 0.5) ** 1.25)
        lump = sin(pi * t) * (0.016 * sin(3.0 * th + 1.2 + 2.5 * t) +
                              0.009 * cos(5.0 * th - 0.7 + 4.0 * t))
        return max(0.0, base + lump)

    ctop = f.vertex((0.0, mound_H(0.0, 0.0), 0.0))
    mrings = []
    for t in tlevels:
        ring = []
        for i in range(N):
            th = tau * i / N
            rr = t * mound_R(th)
            ring.append(f.vertex((rr * sin(th), mound_H(t, th), rr * cos(th))))
        mrings.append(ring)
    cbot = f.vertex((0.0, 0.0, 0.0))
    for i in range(N):
        k = (i + 1) % N
        f.face((ctop, mrings[0][i], mrings[0][k]), soil, True)
        f.face((cbot, mrings[-1][k], mrings[-1][i]), soil, False)
        for j in range(len(tlevels) - 1):
            f.face((mrings[j][i], mrings[j + 1][i], mrings[j + 1][k], mrings[j][k]),
                   soil, True)

    # --- Fine stones, half embedded, never below y=0 ---
    pebble_specs = [
        (0.15, 0.82, 0.050, 0.024, 0.036),
        (-0.55, 0.78, 0.038, 0.019, 0.032),
        (0.62, 0.70, 0.032, 0.018, 0.026),
        (1.25, 0.88, 0.046, 0.021, 0.034),
        (1.85, 0.74, 0.026, 0.015, 0.030),
        (2.45, 0.84, 0.042, 0.021, 0.030),
        (3.05, 0.76, 0.030, 0.016, 0.024),
        (3.60, 0.86, 0.048, 0.024, 0.034),
        (4.15, 0.72, 0.032, 0.018, 0.026),
        (4.80, 0.82, 0.042, 0.021, 0.030),
        (5.35, 0.76, 0.028, 0.016, 0.024),
        (5.95, 0.86, 0.036, 0.019, 0.030),
        (0.95, 0.40, 0.022, 0.012, 0.018),
        (4.45, 0.38, 0.020, 0.011, 0.018),
    ]
    for th, t, sx, sy, sz in pebble_specs:
        rr = t * mound_R(th)
        px, pz = rr * sin(th), rr * cos(th)
        hh = mound_H(t, th)
        size = (sx, sy, sz)
        rot = (rng.uniform(-0.18, 0.18), rng.uniform(-pi, pi), rng.uniform(-0.18, 0.18))
        yext = y_extent_after_rot(size, rot)
        cy = max(hh + 0.24 * sy, yext + 0.003)
        f.orb(pebble, (px, cy, pz), size, n=7, k=4, rot=rot)

    # --- Clustered arching emerald leaves with real geometric veins ---
    # phi, r0, out, h1, h2, h3, half-width, material, roll, y0
    leaves = [
        (1.20, 0.020, 0.090, 0.270, 0.470, 0.502, 0.034, leaf_m, 0.28, 0.078),
        (1.95, 0.025, 0.165, 0.240, 0.430, 0.335, 0.042, leaf_deep, -0.22, 0.078),
        (0.45, 0.026, 0.185, 0.220, 0.395, 0.285, 0.044, leaf_m, 0.20, 0.078),
        (2.75, 0.028, 0.180, 0.200, 0.355, 0.240, 0.042, leaf_deep, -0.18, 0.078),
        (1.55, 0.018, 0.155, 0.250, 0.405, 0.310, 0.033, leaf_m, 0.10, 0.078),
        (0.05, 0.030, 0.195, 0.200, 0.365, 0.265, 0.040, leaf_deep, 0.25, 0.078),
        (3.30, 0.030, 0.185, 0.200, 0.375, 0.285, 0.041, leaf_m, -0.25, 0.078),
        (4.15, 0.028, 0.170, 0.180, 0.335, 0.255, 0.040, leaf_m, 0.20, 0.078),
        (5.05, 0.026, 0.180, 0.170, 0.315, 0.225, 0.038, leaf_deep, -0.20, 0.078),
        (5.85, 0.028, 0.175, 0.190, 0.360, 0.285, 0.039, leaf_m, 0.20, 0.078),
        (1.78, 0.012, 0.065, 0.240, 0.360, 0.290, 0.027, leaf_m, 0.12, 0.078),
        (1.05, 0.012, 0.070, 0.220, 0.340, 0.270, 0.025, leaf_deep, 0.10, 0.078),
        (0.78, 0.055, 0.185, 0.130, 0.245, 0.185, 0.039, leaf_m, 0.18, 0.074),
    ]
    for phi, r0, out, h1, h2, h3, wd, lm, roll, y0 in leaves:
        add_herb_leaf(f, lm, vein_m, phi, r0, out, h1, h2, h3, wd, roll=roll, y0=y0)

    # --- A few self-emissive jade leaf cores nestled at the heart of the rosette ---
    cores = [
        ((0.000, 0.095, 0.010), (0.12, 0.97, 0.18), (0.40, 0.10, 0.90), 0.105, 0.016, 0.0055, 0.0040),
        ((-0.030, 0.090, 0.020), (-0.42, 0.88, 0.22), (-0.30, 0.15, 0.90), 0.090, 0.015, 0.0050, 0.0035),
        ((0.034, 0.090, -0.004), (0.52, 0.84, -0.14), (0.30, 0.20, 0.90), 0.084, 0.014, 0.0050, 0.0035),
        ((0.004, 0.086, -0.034), (0.06, 0.84, -0.52), (0.00, 0.25, 0.95), 0.078, 0.014, 0.0048, 0.0030),
        ((-0.026, 0.092, 0.030), (-0.28, 0.90, 0.34), (-0.10, 0.15, 0.95), 0.082, 0.014, 0.0048, 0.0030),
    ]
    for org, d, nrm, ln, wd, th, bd in cores:
        add_blade(f, core_m, org, d, nrm, ln, wd, th, bend=bd,
                  sections=(0.12, 0.40, 0.70, 0.92), profile='leaf')
    for pos, size in [((0.048, 0.140, 0.040), (0.011, 0.012, 0.011)),
                      ((-0.048, 0.128, 0.036), (0.010, 0.011, 0.010)),
                      ((0.018, 0.118, 0.062), (0.012, 0.010, 0.012))]:
        f.orb(core_m, pos, size, n=7, k=4)

    # --- Thin branches / flower stalks / two slender twigs ---
    stems = [
        ([(0.018, 0.078, 0.006), (0.016, 0.185, 0.000), (0.004, 0.300, 0.002),
          (0.010, 0.420, 0.010), (0.012, 0.538, 0.010)], 0.0068, 0.0032, 6),
        ([(0.006, 0.312, 0.003), (0.040, 0.355, 0.010), (0.075, 0.405, 0.020),
          (0.100, 0.462, 0.024)], 0.0048, 0.0028, 5),
        ([(-0.020, 0.080, -0.008), (-0.040, 0.190, -0.025), (-0.065, 0.300, -0.034),
          (-0.082, 0.414, -0.036)], 0.0056, 0.0028, 5),
        ([(0.000, 0.080, 0.035), (-0.030, 0.150, 0.050), (-0.065, 0.230, 0.075),
          (-0.092, 0.309, 0.084)], 0.0050, 0.0026, 5),
        ([(0.008, 0.382, 0.008), (0.040, 0.445, 0.000), (0.068, 0.490, -0.012),
          (0.080, 0.516, -0.018)], 0.0040, 0.0022, 5),
        ([(0.010, 0.360, 0.006), (0.060, 0.390, -0.035), (0.105, 0.415, -0.060),
          (0.135, 0.408, -0.070)], 0.0032, 0.0018, 4),
        ([(-0.052, 0.232, -0.032), (-0.100, 0.255, -0.060), (-0.140, 0.295, -0.070),
          (-0.165, 0.330, -0.060)], 0.0028, 0.0016, 4),
    ]
    for ctrl, r0, r1, n in stems:
        add_vine(f, vein_m, ctrl, r0, r1, n=n, samples=2, wobble=0.05)

    # --- Four moon-petal blossoms with bright warm centres ---
    add_blossom(f, petal_m, heart_m, (0.014, 0.545, 0.020), (0.12, 0.56, 0.82),
                6, 0.031, 0.014, 0.0032, 0.0045, 0.0115, 4, 0.0095, 0.0036)
    add_blossom(f, petal_m, heart_m, (0.105, 0.468, 0.030), (0.42, 0.52, 0.74),
                6, 0.029, 0.013, 0.0030, 0.0042, 0.0105, 4, 0.0090, 0.0033)
    add_blossom(f, petal_m, heart_m, (-0.085, 0.420, -0.030), (-0.32, 0.50, 0.80),
                6, 0.027, 0.012, 0.0028, 0.0040, 0.0100, 4, 0.0085, 0.0031)
    add_blossom(f, petal_m, heart_m, (-0.095, 0.315, 0.090), (-0.15, 0.62, 0.77),
                5, 0.024, 0.011, 0.0026, 0.0035, 0.0090, 4, 0.0078, 0.0029)

    # Closed side bud wrapped from three petals, with a heart-coloured tip peep.
    bud_base = V((0.080, 0.514, -0.018))
    bud_axis = V((0.28, 0.80, -0.26)).normalized()
    bu = bud_axis.cross(V((0.0, 0.0, 1.0)))
    if bu.length < 1e-5:
        bu = bud_axis.orthogonal()
    bu.normalize()
    bw = bud_axis.cross(bu)
    for kk in range(3):
        ang = tau * kk / 3.0 + 0.3
        radial = bu * cos(ang) + bw * sin(ang)
        dd = (bud_axis * 0.97 + radial * 0.22).normalized()
        add_blade(f, petal_m, bud_base + radial * 0.002, dd, radial, 0.027, 0.013, 0.0038,
                  bend=0.003, sections=(0.18, 0.55, 0.86), profile='petal')
    tip = bud_base + bud_axis * 0.024
    f.orb(heart_m, (tip.x, tip.y, tip.z), (0.005, 0.005, 0.005), n=5, k=3)

    # Small stem leaves.
    stem_leaves = [
        ((0.012, 0.255, 0.002), (0.55, 0.35, 0.55), (0.10, 0.40, 0.90), 0.055, 0.017),
        ((0.002, 0.335, 0.002), (-0.50, 0.55, 0.45), (-0.20, 0.40, 0.90), 0.050, 0.016),
        ((-0.043, 0.200, -0.027), (-0.45, 0.50, 0.55), (-0.20, 0.40, 0.90), 0.050, 0.015),
        ((-0.068, 0.240, 0.077), (-0.50, 0.35, 0.60), (-0.10, 0.40, 0.90), 0.048, 0.015),
        ((0.133, 0.409, -0.068), (0.55, 0.45, 0.15), (0.10, 0.60, 0.70), 0.045, 0.015),
        ((-0.163, 0.330, -0.058), (-0.55, 0.50, 0.05), (-0.10, 0.50, 0.80), 0.044, 0.014),
    ]
    for org, d, nrm, ln, wd in stem_leaves:
        add_blade(f, leaf_m, org, d, nrm, ln, wd, 0.0030, bend=0.003,
                  sections=(0.10, 0.36, 0.64, 0.88), profile='leaf')

    fit_height(f, 0.58)
    return f


# ---------------------------------------------------------------------------
# Build, audit and save
# ---------------------------------------------------------------------------
stele = build_stele().make()
herb = build_herb().make()


def mesh_audit(obj):
    me = obj.data
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.z for v in me.vertices]       # authoring Y (up)
    zs = [-v.co.y for v in me.vertices]      # authoring Z (front)
    tris = sum(len(p.vertices) - 2 for p in me.polygons)
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs),
            tris, len(me.materials))


for obj in (stele, herb):
    x0, x1, y0, y1, z0, z1, tris, nmats = mesh_audit(obj)
    print('[wayside] %s: x %.3f..%.3f (w %.3f), y %.3f..%.3f (h %.3f), z %.3f..%.3f (d %.3f), tris %d, mats %d'
          % (obj.name, x0, x1, x1 - x0, y0, y1, y1 - y0, z0, z1, z1 - z0, tris, nmats))

# Panel planarity self-check (material index of the reserved ink face).
stele_mesh = stele.data
panel_slot = None
for i, mt in enumerate(stele_mesh.materials):
    if mt and mt.name == ST_PANEL.name:
        panel_slot = i
        break
if panel_slot is not None:
    pv = set()
    for poly in stele_mesh.polygons:
        if poly.material_index == panel_slot:
            for vi in poly.vertices:
                pv.add(vi)
    pxs = [stele_mesh.vertices[i].co.x for i in pv]
    pys = [stele_mesh.vertices[i].co.z for i in pv]
    pzs = [-stele_mesh.vertices[i].co.y for i in pv]
    print('[wayside] Inscription panel: x %.3f..%.3f, y %.3f..%.3f, z %.3f..%.3f, verts %d'
          % (min(pxs), max(pxs), min(pys), max(pys), min(pzs), max(pzs), len(pv)))

save('qingxi/wayside.blend')
