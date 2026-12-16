"""Static props for Sword Hidden in a Thousand Mountains 2.1.

Builds two independent, editable, quad-based assets at the origin:
  Keepsake - vermilion lacquer chest with brass cloud inlay, 1.12 x 0.76 x 0.79 m
  Cushion  - rattan meditation cushion with indigo border, red pad and gold knot,
             radius 0.58 m, height 0.21 m

Authoring coordinates follow studio.py: X right, Y up, +Z front.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *


# ---------------------------------------------------------------------------
# Shared geometry helpers
# ---------------------------------------------------------------------------

def spow(v, e):
    if v > 0.0:
        return v ** e
    if v < 0.0:
        return -((-v) ** e)
    return 0.0


def sp_point(rx, rz, y, t, e, cx=0.0, cz=0.0):
    """Point on a superellipse in the XZ plane, t=0 at front (+Z)."""
    return Vector((cx + rx * spow(sin(t), e), y, cz + rz * spow(cos(t), e)))


def profile_at(rows, y):
    """Linear interpolation of (y, rx, rz) rows, clamped at both ends."""
    if y <= rows[0][0]:
        return rows[0][1], rows[0][2]
    for a, b in zip(rows, rows[1:]):
        if y <= b[0]:
            d = b[0] - a[0]
            f = 0.0 if abs(d) < 1e-12 else (y - a[0]) / d
            return a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f
    return rows[-1][1], rows[-1][2]


def prof_r(rows, y):
    """Linear interpolation of (y, radius) rows."""
    if y <= rows[0][0]:
        return rows[0][1]
    for a, b in zip(rows, rows[1:]):
        if y <= b[0]:
            d = b[0] - a[0]
            f = 0.0 if abs(d) < 1e-12 else (y - a[0]) / d
            return a[1] + (b[1] - a[1]) * f
    return rows[-1][1]


def front_z(x, rx, rz, e):
    """Front (+Z) surface depth of a superellipse plan at a given X."""
    u = abs(x) / rx
    if u >= 1.0:
        return 0.0
    s = u ** (1.0 / e) if u > 0.0 else 0.0
    c = sqrt(max(0.0, 1.0 - s * s))
    return rz * (c ** e)


def plan_normal(x, z, rx, rz, e):
    """Outward XZ normal of a superellipse."""
    p = 2.0 / e - 1.0
    nx = 0.0 if abs(x) < 1e-9 else (1.0 if x > 0.0 else -1.0) * (abs(x) / rx) ** p / rx
    nz = 0.0 if abs(z) < 1e-9 else (1.0 if z > 0.0 else -1.0) * (abs(z) / rz) ** p / rz
    n = Vector((nx, 0.0, nz))
    if n.length < 1e-9:
        return Vector((0.0, 0.0, 1.0))
    return n.normalized()


def circ_ring(r, y, n=56, cx=0.0, cz=0.0):
    """Closed circular ring in the XZ plane, un-repeated, t=0 at front."""
    return [Vector((cx + r * sin(tau * i / n), y, cz + r * cos(tau * i / n))) for i in range(n)]


def circle3(c, u, v, rx, ry, n, phase=0.0):
    c = Vector(c)
    u = Vector(u)
    v = Vector(v)
    return [c + u * (rx * cos(phase + tau * i / n)) + v * (ry * sin(phase + tau * i / n)) for i in range(n)]


def loft_rings(fm, rings, mats, mat_fn=None, smooth=True, cap_bottom=False, cap_top=False,
               cap_bottom_mat=None, cap_top_mat=None, flip=False):
    """Loft a list of explicit closed rings. Rings must run bottom/outside to top/inside."""
    nb = len(rings) - 1
    n = len(rings[0])
    ids = []
    for j, ring in enumerate(rings):
        row = []
        for i, p in enumerate(ring):
            if not isinstance(p, Vector):
                p = Vector(p)
            row.append(fm.vertex((p.x, p.y, p.z), (i / n, j / nb)))
        ids.append(row)
    for j in range(nb):
        for i in range(n):
            i2 = (i + 1) % n
            if mat_fn is not None:
                m = mat_fn(i, j)
            elif isinstance(mats, (list, tuple)):
                m = mats[j]
            else:
                m = mats
            quad = (ids[j][i], ids[j][i2], ids[j + 1][i2], ids[j + 1][i])
            fm.face(quad[::-1] if flip else quad, m, smooth)
    if cap_bottom:
        m = cap_bottom_mat if cap_bottom_mat is not None else (mats[0] if isinstance(mats, (list, tuple)) else mats)
        fm.face(list(reversed(ids[0])), m, False)
    if cap_top:
        m = cap_top_mat if cap_top_mat is not None else (mats[-1] if isinstance(mats, (list, tuple)) else mats)
        fm.face(list(ids[-1]), m, False)
    return ids


def make_loft(fm, rows, mats, n=48, e=0.4, cx=0.0, cz=0.0, cap_bottom=False, cap_top=False,
              cap_bottom_mat=None, cap_top_mat=None, smooth=True):
    """Loft horizontal superellipse rows: each row is (y, rx, rz[, exponent])."""
    rings = []
    for row in rows:
        y, rx, rz = row[0], row[1], row[2]
        ee = row[3] if len(row) > 3 else e
        rings.append([sp_point(rx, rz, y, tau * i / n, ee, cx, cz) for i in range(n)])
    return loft_rings(fm, rings, mats, smooth=smooth, cap_bottom=cap_bottom, cap_top=cap_top,
                      cap_bottom_mat=cap_bottom_mat, cap_top_mat=cap_top_mat)


def add_tube(fm, mat, pts, r, sides=6, closed=False, caps=None, smooth=True):
    path = [Vector(p) for p in pts]
    if closed:
        if (path[0] - path[-1]).length > 1e-8:
            path = path + [path[0]]
        use_caps = False
    else:
        use_caps = True if caps is None else caps
    fm.line(mat, path, r, sides, None, use_caps, smooth)


def emboss(fm, mat, c, u, v, nrm, rx, ry, h, seg=14,
           levels=((1.0, 0.0), (0.68, 0.75)), shape=None, smooth=True):
    """Low raised boss in the plane (u, v) with outward normal nrm, u x v = nrm."""
    c = Vector(c)
    u = Vector(u).normalized()
    v = Vector(v).normalized()
    nrm = Vector(nrm).normalized()
    rings = []
    for s, hf in levels:
        ids = []
        for i in range(seg):
            t = tau * i / seg
            rr = shape(t) if shape is not None else 1.0
            p = c + u * (rx * s * rr * cos(t)) + v * (ry * s * rr * sin(t)) + nrm * (h * hf)
            ids.append(fm.vertex((p.x, p.y, p.z), (0.5 + 0.5 * s * rr * cos(t), 0.5 + 0.5 * s * rr * sin(t))))
        rings.append(ids)
    for k in range(len(rings) - 1):
        a = rings[k]
        b = rings[k + 1]
        for i in range(seg):
            i2 = (i + 1) % seg
            fm.face((a[i], a[i2], b[i2], b[i]), mat, smooth)
    cp = c + nrm * h
    ci = fm.vertex((cp.x, cp.y, cp.z), (0.5, 0.5))
    last = rings[-1]
    for i in range(seg):
        i2 = (i + 1) % seg
        fm.face((last[i], last[i2], ci), mat, smooth)


def rivet(fm, mat, c, nrm, r=0.008, h=0.004, seg=8):
    n = Vector(nrm).normalized()
    ref = Vector((0.0, 1.0, 0.0)) if abs(n.y) < 0.85 else Vector((1.0, 0.0, 0.0))
    u = (ref - n * ref.dot(n)).normalized()
    v = n.cross(u)
    emboss(fm, mat, c, u, v, n, r, r, h, seg=seg, levels=((1.0, 0.0), (0.55, 0.80)))


def flat_ring(fm, mat, c, u, v, nrm, R, r, thick, seg=24):
    """Flat annulus with a rectangular rim, u x v = nrm."""
    c = Vector(c)
    u = Vector(u).normalized()
    v = Vector(v).normalized()
    nrm = Vector(nrm).normalized()
    fo, fi, bo, bi = [], [], [], []
    for i in range(seg):
        a = tau * i / seg
        d = u * cos(a) + v * sin(a)
        pf = c + d * R + nrm * (thick * 0.5)
        pfi = c + d * r + nrm * (thick * 0.5)
        pb = c + d * R - nrm * (thick * 0.5)
        pbi = c + d * r - nrm * (thick * 0.5)
        fo.append(fm.vertex((pf.x, pf.y, pf.z), (0.5 + 0.5 * cos(a), 0.5 + 0.5 * sin(a))))
        fi.append(fm.vertex((pfi.x, pfi.y, pfi.z), (0.5 + 0.5 * (r / R) * cos(a), 0.5 + 0.5 * (r / R) * sin(a))))
        bo.append(fm.vertex((pb.x, pb.y, pb.z), (0.5 - 0.5 * cos(a), 0.5 + 0.5 * sin(a))))
        bi.append(fm.vertex((pbi.x, pbi.y, pbi.z), (0.5 - 0.5 * (r / R) * cos(a), 0.5 + 0.5 * (r / R) * sin(a))))
    for i in range(seg):
        j = (i + 1) % seg
        fm.face((fi[i], fo[i], fo[j], fi[j]), mat, True)
        fm.face((bi[i], bi[j], bo[j], bo[i]), mat, True)
        fm.face((fo[i], bo[i], bo[j], fo[j]), mat, True)
        fm.face((fi[i], fi[j], bi[j], bi[i]), mat, True)


def loft_z(fm, rows, mat, n=24, e=0.6, cx=0.0, cy=0.0, cap_back=False, cap_front=False):
    """Loft superellipse XY rings along Z. Rows are (z, rx, ry)."""
    rings = []
    nb = len(rows) - 1
    for j, (z, rx, ry) in enumerate(rows):
        ids = []
        for i in range(n):
            t = tau * i / n
            x = cx + rx * spow(cos(t), e)
            y = cy + ry * spow(sin(t), e)
            ids.append(fm.vertex((x, y, z), (i / n, j / nb)))
        rings.append(ids)
    for j in range(nb):
        for i in range(n):
            i2 = (i + 1) % n
            fm.face((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]), mat, True)
    if cap_back:
        fm.face(list(reversed(rings[0])), mat, False)
    if cap_front:
        fm.face(list(rings[-1]), mat, False)


# ---------------------------------------------------------------------------
# Scene setup and materials
# ---------------------------------------------------------------------------

setup()

# Keepsake palette (7 materials, procedural only)
KS_L = material('KS_Lacquer', '#9E1F1A', rough=0.26)
KS_D = material('KS_LacquerDeep', '#561013', rough=0.38)
KS_B = material('KS_Brass', '#C89B52', rough=0.30, metal=0.82)
KS_Z = material('KS_Bronze', '#6F532F', rough=0.46, metal=0.72)
KS_J = material('KS_Jade', '#75B39A', rough=0.20)
KS_C = material('KS_Cord', '#244A55', rough=0.78)
KS_S = material('KS_Silk', '#B1322B', rough=0.62)

# Cushion palette (7 materials, procedural only)
CS_R = material('CS_Rattan', '#B98749', rough=0.58)
CS_D = material('CS_RattanDark', '#6C4927', rough=0.68)
CS_I = material('CS_Indigo', '#1C3658', rough=0.82)
CS_K = material('CS_Sky', '#6D96BA', rough=0.72)
CS_C = material('CS_Crimson', '#96212F', rough=0.86)
CS_G = material('CS_GoldThread', '#D2A64D', rough=0.34, metal=0.55)
CS_M = material('CS_Cream', '#E5D4AC', rough=0.76)


# ===========================================================================
# ASSET 1: Keepsake
# ===========================================================================
ks = Form('Keepsake')

E_BODY = 0.40
BODY_ROWS = [
    (0.118, 0.505, 0.329),
    (0.146, 0.526, 0.346),
    (0.205, 0.536, 0.354),
    (0.305, 0.533, 0.351),
    (0.400, 0.522, 0.343),
    (0.447, 0.515, 0.337),
]
SKIRT_ROWS = [
    (0.436, 0.518, 0.341),
    (0.447, 0.532, 0.362),
    (0.460, 0.540, 0.367),
    (0.471, 0.536, 0.363),
]
LID_X = 0.532
ARCH_RZ = 0.360
ARCH_RY = 0.278
ARCH_Y0 = 0.470


def body_front(x, y):
    rx, rz = profile_at(BODY_ROWS, y)
    return front_z(x, rx, rz, E_BODY)


def skirt_front(x, y):
    yy = max(SKIRT_ROWS[0][0], min(SKIRT_ROWS[-1][0], y))
    rx, rz = profile_at(SKIRT_ROWS, yy)
    return front_z(x, rx, rz, E_BODY)


def arch_p(x, phi, off=0.0):
    return Vector((x, ARCH_Y0 + (ARCH_RY + off) * cos(phi), (ARCH_RZ + off) * sin(phi)))


def arch_n(phi):
    return Vector((0.0, cos(phi), sin(phi)))


def arch_y(z):
    q = max(-1.0, min(1.0, z / ARCH_RZ))
    return ARCH_Y0 + ARCH_RY * sqrt(max(0.0, 1.0 - q * q))


def ridge_top_y(z):
    s = max(-1.0, min(1.0, z / (ARCH_RZ + 0.004)))
    return ARCH_Y0 + (ARCH_RY + 0.004) * sqrt(max(0.0, 1.0 - s * s))


# --- Feet with bronze shoe ferrules ----------------------------------------
for cx in (-0.43, 0.43):
    for cz in (-0.265, 0.265):
        make_loft(ks, [(0.000, 0.070, 0.068), (0.010, 0.084, 0.082), (0.024, 0.082, 0.080)],
                  KS_Z, n=14, e=0.72, cx=cx, cz=cz, cap_bottom=True)
        make_loft(ks, [(0.022, 0.080, 0.078), (0.044, 0.072, 0.070), (0.070, 0.060, 0.058), (0.086, 0.052, 0.052)],
                  KS_D, n=14, e=0.72, cx=cx, cz=cz)

# --- Stepped plinth with a brass belt --------------------------------------
BASE_ROWS = [
    (0.052, 0.500, 0.322),
    (0.060, 0.536, 0.356),
    (0.080, 0.560, 0.380),
    (0.100, 0.560, 0.380),
    (0.110, 0.542, 0.362),
    (0.126, 0.520, 0.342),
    (0.138, 0.505, 0.328),
]
make_loft(ks, BASE_ROWS, [KS_D, KS_L, KS_B, KS_Z, KS_L, KS_D], n=48, e=0.42, cap_bottom=True)
for x in (-0.44, -0.28, 0.28, 0.44):
    z = front_z(x, 0.560, 0.380, 0.42) - 0.001
    rivet(ks, KS_Z, (x, 0.090, z), (0.0, 0.0, 1.0), r=0.0085, h=0.0045, seg=8)

# --- Lacquered lower case ---------------------------------------------------
make_loft(ks, BODY_ROWS, [KS_D, KS_L, KS_L, KS_L, KS_D], n=56, e=E_BODY)

# Bronze-and-brass waist band just below the lid seam
waist = []
for y, off in ((0.396, 0.003), (0.404, 0.010), (0.424, 0.010), (0.432, 0.003)):
    rx, rz = profile_at(BODY_ROWS, y)
    waist.append((y, rx + off, rz + off))
make_loft(ks, waist, [KS_Z, KS_B, KS_Z], n=56, e=E_BODY)

# Lower bead moulding
lower = []
for y, off in ((0.136, 0.003), (0.144, 0.010), (0.152, 0.003)):
    rx, rz = profile_at(BODY_ROWS, y)
    lower.append((y, rx + off, rz + off))
make_loft(ks, lower, [KS_Z, KS_B], n=56, e=E_BODY)

# Flared skirt under the lid
make_loft(ks, SKIRT_ROWS, [KS_D, KS_L, KS_D], n=56, e=E_BODY)

# --- Curved barrel lid ------------------------------------------------------
def lid_fn(u, v):
    phi = -pi * 0.5 + pi * u
    x = (2.0 * v - 1.0) * LID_X
    p = arch_p(x, phi, 0.0)
    return (p.x, p.y, p.z)


ks.grid(KS_L, 18, 28, lid_fn, uv=lambda u, v: (u * 2.0, v * 2.0))

# Arch-shaped end boards
for side, do_flip in ((-1, False), (1, True)):
    def end_fn(u, v, side=side):
        z = (2.0 * u - 1.0) * ARCH_RZ
        yb = ARCH_Y0 - 0.006
        yt = arch_y(z)
        y = yb + (yt - yb) * v
        return (side * LID_X, y, z)
    ks.grid(KS_D, 14, 4, end_fn, uv=lambda u, v: (u * 1.45, v * 0.6), flip=do_flip)

# Bronze D-shaped rim around each end board
for side in (-1, 1):
    xb = side * (LID_X + 0.003)
    pts = [arch_p(xb, -pi * 0.5 + pi * i / 14.0, 0.004) for i in range(15)]
    for zz, yy in ((0.340, 0.462), (0.0, 0.461), (-0.340, 0.462)):
        pts.append(Vector((xb, yy, zz)))
    add_tube(ks, KS_Z, pts, 0.006, sides=5, closed=True)

# Brass banding along both ends of the barrel lid
for side in (-1, 1):
    xa, xb2 = sorted((side * 0.490, side * 0.538))
    def band_fn(u, v, xa=xa, xb2=xb2):
        phi = -pi * 0.5 + pi * u
        x = xa + (xb2 - xa) * v
        p = arch_p(x, phi, 0.004)
        return (p.x, p.y, p.z)
    ks.grid(KS_B, 16, 2, band_fn, uv=lambda u, v: (u * 2.0, v * 0.15))

# Rivets along the lid end bands
for side in (-1, 1):
    x = side * 0.514
    for phi in (-1.05, -0.52, 0.0, 0.52, 1.05):
        p = arch_p(x, phi, 0.003)
        rivet(ks, KS_Z, (p.x, p.y, p.z), arch_n(phi), r=0.0085, h=0.0045, seg=8)

# Cloud-head plaques on the lid end boards
for side in (-1, 1):
    if side > 0:
        nrm = Vector((1.0, 0.0, 0.0))
        ua = Vector((0.0, 1.0, 0.0))
        va = Vector((0.0, 0.0, 1.0))
    else:
        nrm = Vector((-1.0, 0.0, 0.0))
        ua = Vector((0.0, 1.0, 0.0))
        va = Vector((0.0, 0.0, -1.0))
    emboss(ks, KS_Z, (side * LID_X, 0.610, 0.0), ua, va, nrm, 0.045, 0.068, 0.006,
           seg=14, levels=((1.0, 0.0), (0.78, 0.75)))
    emboss(ks, KS_B, (side * (LID_X + 0.002), 0.622, 0.0), ua, va, nrm, 0.031, 0.047, 0.010,
           seg=14, levels=((1.0, 0.0), (0.70, 0.75)))
    for dz in (-0.044, 0.044):
        emboss(ks, KS_B, (side * (LID_X + 0.002), 0.604, dz), ua, va, nrm, 0.024, 0.029, 0.009,
               seg=14, levels=((1.0, 0.0), (0.68, 0.78)))

# --- Ridge band and cloud finial -------------------------------------------
RIDGE_A = 0.17


def ridge_fn(u, v):
    phi = -RIDGE_A + 2.0 * RIDGE_A * u
    x = (2.0 * v - 1.0) * LID_X
    p = arch_p(x, phi, 0.004)
    return (p.x, p.y, p.z)


ks.grid(KS_B, 6, 16, ridge_fn, uv=lambda u, v: (u * 0.68, v * 2.1))

for a in (-RIDGE_A, RIDGE_A):
    pts = [arch_p(-LID_X + 2.0 * LID_X * i / 12.0, a, 0.007) for i in range(13)]
    add_tube(ks, KS_Z, pts, 0.0045, sides=5, caps=True)

# Cloud finial crest, top at exactly 0.790 m
emboss(ks, KS_B, (0.0, 0.750, 0.0), (1, 0, 0), (0, 0, -1), (0, 1, 0), 0.060, 0.056, 0.040,
       seg=16, levels=((1.0, 0.0), (0.85, 0.50), (0.58, 0.86), (0.28, 1.0)))
for sx in (-1, 1):
    emboss(ks, KS_B, (sx * 0.074, 0.749, 0.0), (1, 0, 0), (0, 0, -1), (0, 1, 0), 0.044, 0.050, 0.026,
           seg=14, levels=((1.0, 0.0), (0.80, 0.62), (0.45, 0.95)))

for sx in (-1, 1):
    raw = [(0.105, 0.000), (0.150, 0.020), (0.195, 0.012), (0.220, -0.010),
           (0.205, -0.034), (0.180, -0.026), (0.176, -0.010)]
    pts = [Vector((sx * x, ridge_top_y(z) + 0.005, z)) for x, z in raw]
    add_tube(ks, KS_B, pts, 0.0085, sides=6, caps=True)

# --- Scalloped cloud-head corner mounts ------------------------------------
CAP_SECTORS = [(0.58, 1.20), (pi - 1.20, pi - 0.58), (pi + 0.58, pi + 1.20), (-1.20, -0.58)]
for t0, t1 in CAP_SECTORS:
    def cap_fn(u, v, t0=t0, t1=t1):
        t = t0 + (t1 - t0) * u
        yl = 0.136 + 0.020 * (2.0 * u - 1.0) ** 2
        y = yl + (0.399 - yl) * v
        rx, rz = profile_at(BODY_ROWS, y)
        p = sp_point(rx + 0.007, rz + 0.007, y, t, E_BODY)
        return (p.x, p.y, p.z)

    ks.grid(KS_B, 8, 3, cap_fn, uv=lambda u, v: (u * 0.55, v * 0.9))

    bpts = []
    for i in range(9):
        u = i / 8.0
        t = t0 + (t1 - t0) * u
        yl = 0.136 + 0.020 * (2.0 * u - 1.0) ** 2
        rx, rz = profile_at(BODY_ROWS, yl)
        bpts.append(sp_point(rx + 0.011, rz + 0.011, yl + 0.001, t, E_BODY))
    add_tube(ks, KS_Z, bpts, 0.006, sides=5, caps=True)

    for u in (0.28, 0.72):
        t = t0 + (t1 - t0) * u
        yl = 0.136 + 0.020 * (2.0 * u - 1.0) ** 2
        y = yl + (0.399 - yl) * 0.62
        rx, rz = profile_at(BODY_ROWS, y)
        p = sp_point(rx + 0.006, rz + 0.006, y, t, E_BODY)
        nrm = plan_normal(p.x, p.z, rx + 0.006, rz + 0.006, E_BODY)
        rivet(ks, KS_Z, p, nrm, r=0.0080, h=0.0045, seg=8)

# --- Border pinstripes on front and back -----------------------------------
def panel_loop(zsign):
    cx, cy = 0.0, 0.277
    rx, ry = 0.405, 0.115
    ee = 0.32
    n = 40
    pts = []
    for i in range(n):
        t = tau * i / n
        x = cx + rx * spow(sin(t), ee)
        y = cy + ry * spow(cos(t), ee)
        z = zsign * (body_front(x, y) + 0.004)
        pts.append(Vector((x, y, z)))
    add_tube(ks, KS_B, pts, 0.0045, sides=5, closed=True)


panel_loop(1.0)
panel_loop(-1.0)

# Small cloud hooks in the four corners of the front field
HOOK = [(0.326, 0.345), (0.352, 0.352), (0.372, 0.339), (0.367, 0.319),
        (0.349, 0.314), (0.338, 0.327), (0.346, 0.337)]
for sx in (-1, 1):
    for sy in (-1, 1):
        pts = []
        for hx, hy in HOOK:
            x = sx * hx
            y = 0.277 + sy * (hy - 0.277)
            pts.append(Vector((x, y, body_front(x, y) + 0.005)))
        add_tube(ks, KS_B, pts, 0.0055, sides=5, caps=True)

# --- Inlaid brass cloud motif on the front field ---------------------------
def body_off(x, y, off):
    return body_front(x, y) + off


# Dark bronze backing
emboss(ks, KS_Z, (0.0, 0.274, body_off(0.0, 0.274, -0.001)), (1, 0, 0), (0, 1, 0), (0, 0, 1),
       0.046, 0.036, 0.007, seg=14, levels=((1.0, 0.0), (0.78, 0.72)))
for sx in (-1, 1):
    emboss(ks, KS_Z, (sx * 0.057, 0.263, body_off(sx * 0.057, 0.263, -0.001)), (1, 0, 0), (0, 1, 0), (0, 0, 1),
           0.038, 0.029, 0.007, seg=14, levels=((1.0, 0.0), (0.78, 0.72)))

# Brass cloud lobes
emboss(ks, KS_B, (0.0, 0.274, body_off(0.0, 0.274, 0.002)), (1, 0, 0), (0, 1, 0), (0, 0, 1),
       0.034, 0.027, 0.008, seg=14, levels=((1.0, 0.0), (0.72, 0.78)))
for sx in (-1, 1):
    emboss(ks, KS_B, (sx * 0.057, 0.264, body_off(sx * 0.057, 0.264, 0.0015)), (1, 0, 0), (0, 1, 0), (0, 0, 1),
           0.029, 0.021, 0.006, seg=14, levels=((1.0, 0.0), (0.70, 0.78)))

UP_PATH = [(0.090, 0.279), (0.122, 0.297), (0.156, 0.304), (0.184, 0.298), (0.201, 0.281),
           (0.198, 0.263), (0.183, 0.252), (0.166, 0.256), (0.160, 0.269), (0.169, 0.279), (0.182, 0.276)]
LO_PATH = [(0.086, 0.264), (0.120, 0.250), (0.154, 0.236), (0.187, 0.220), (0.219, 0.213),
           (0.246, 0.223), (0.258, 0.242), (0.251, 0.257), (0.237, 0.256), (0.232, 0.244)]
for sx in (-1, 1):
    for path in (UP_PATH, LO_PATH):
        pts = [Vector((sx * x, y, body_off(sx * x, y, 0.005))) for x, y in path]
        add_tube(ks, KS_B, pts, 0.0063, sides=5, caps=True)
    for px, py in ((0.268, 0.290), (0.237, 0.208)):
        rivet(ks, KS_B, (sx * px, py, body_off(sx * px, py, -0.001)), (0.0, 0.0, 1.0),
              r=0.0088, h=0.0045, seg=8)

# --- Brass hinges straddling the lid seam ----------------------------------
for sx in (-1, 1):
    xh = sx * 0.33

    # Lower leaf mounted on the flared skirt
    yl = 0.454
    zl = skirt_front(xh, yl) - 0.001
    emboss(ks, KS_B, (xh, yl, zl), (1, 0, 0), (0, 1, 0), (0, 0, 1), 0.031, 0.018, 0.010,
           seg=14, levels=((1.0, 0.0), (0.86, 0.72), (0.60, 0.95)))
    rivet(ks, KS_Z, (xh, yl, zl + 0.0086), (0.0, 0.0, 1.0), r=0.0062, h=0.0030, seg=8)

    # Upper leaf tilted onto the arch of the lid
    phi = 1.45
    nrm = arch_n(phi)
    vd = Vector((0.0, nrm.z, -nrm.y))
    cu_lid = arch_p(xh, phi, -0.003)
    emboss(ks, KS_B, cu_lid, (1, 0, 0), vd, nrm, 0.030, 0.028, 0.009,
           seg=14, levels=((1.0, 0.0), (0.86, 0.72), (0.60, 0.95)))
    pr = cu_lid + vd * 0.012 + nrm * 0.0080
    rivet(ks, KS_Z, pr, nrm, r=0.0060, h=0.0030, seg=8)

    # Hinge barrel bridging the seam
    bz = 0.3675
    bpts = [(xh, 0.449, bz - 0.001), (xh, 0.456, bz), (xh, 0.467, bz),
            (xh, 0.475, bz - 0.003), (xh, 0.480, bz - 0.006)]
    add_tube(ks, KS_Z, bpts, [0.009, 0.0115, 0.0115, 0.0105, 0.008], sides=8, caps=True)

# --- Side carrying handles --------------------------------------------------
rx_h, rz_h = profile_at(BODY_ROWS, 0.322)
for side in (-1, 1):
    nrm = Vector((side, 0.0, 0.0))
    ua = Vector((0.0, 1.0, 0.0))
    va = Vector((0.0, 0.0, 1.0 if side > 0 else -1.0))
    emboss(ks, KS_B, (side * (rx_h - 0.002), 0.322, 0.0), ua, va, nrm, 0.042, 0.055, 0.011,
           seg=16, levels=((1.0, 0.0), (0.86, 0.70), (0.58, 0.94)))

    cx = side * 0.548
    ring = circle3((cx, 0.298, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0), 0.046, 0.042, 22)
    add_tube(ks, KS_B, ring, 0.0063, sides=6, closed=True)

    lug = [(cx, 0.342, -0.020), (cx, 0.342, 0.0), (cx, 0.342, 0.020)]
    add_tube(ks, KS_Z, lug, [0.0075, 0.0105, 0.0075], sides=8, caps=True)

    for zz in (-0.040, 0.040):
        rivet(ks, KS_Z, (side * (rx_h + 0.0055), 0.322, zz), nrm, r=0.0068, h=0.0032, seg=8)

# --- Jade pendant, braided cord and silk tassel on the right handle --------
cx = 0.548

cord_loop = circle3((cx, 0.2515, 0.0), (1.0, 0.0, 0.0), (0.0, 1.0, 0.0), 0.0110, 0.0130, 12)
add_tube(ks, KS_C, cord_loop, 0.0030, sides=5, closed=True)

for s in (0, 1):
    pts = []
    for k in range(8):
        f = k / 7.0
        ang = tau * 1.35 * f + s * pi
        pts.append((cx + 0.0042 * cos(ang), 0.251 - 0.027 * f, 0.0042 * sin(ang)))
    add_tube(ks, KS_C, pts, 0.0028, sides=5, caps=True)

# Jade bi disc
flat_ring(ks, KS_J, (cx, 0.203, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0),
          0.027, 0.0105, 0.008, seg=24)

# Gold ferrule between pendant and tassel
emboss(ks, KS_B, (cx + 0.003, 0.174, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0),
       0.008, 0.009, 0.005, seg=10, levels=((1.0, 0.0), (0.72, 0.75)))

# Fluted silk tassel
tassel_rings = []
for yy, rr in ((0.118, 0.0102), (0.142, 0.0096), (0.170, 0.0052)):
    ring = []
    for i in range(14):
        t = tau * i / 14.0
        rf = rr * (1.0 + 0.14 * sin(7.0 * t + 0.4))
        ring.append(Vector((cx + rf * sin(t), yy, rf * cos(t))))
    tassel_rings.append(ring)
loft_rings(ks, tassel_rings, KS_S, smooth=True, cap_bottom=True, cap_bottom_mat=KS_S)

# --- Lock hardware: shield plate, bronze lock bar, hasp and staple ----------
# Shield on the front of the lid arch
phi_s = 1.513
ns = arch_n(phi_s)
vs = Vector((0.0, ns.z, -ns.y))
c_shield = arch_p(0.0, phi_s, -0.003)
emboss(ks, KS_B, c_shield, (1, 0, 0), vs, ns, 0.042, 0.027, 0.008,
       seg=14, levels=((1.0, 0.0), (0.80, 0.72)))

# Layered lock escutcheon on the skirt
emboss(ks, KS_Z, (0.0, 0.470, 0.3625), (1, 0, 0), (0, 1, 0), (0, 0, 1), 0.060, 0.022, 0.006,
       seg=16, levels=((1.0, 0.0), (0.82, 0.80)))
emboss(ks, KS_B, (0.0, 0.470, 0.364), (1, 0, 0), (0, 1, 0), (0, 0, 1), 0.052, 0.017, 0.008,
       seg=16, levels=((1.0, 0.0), (0.86, 0.72), (0.58, 0.95)))

# Chinese horizontal padlock body
lock_rows = [
    (0.347, 0.043, 0.016),
    (0.360, 0.053, 0.020),
    (0.370, 0.056, 0.021),
    (0.375, 0.049, 0.017),
]
loft_z(ks, lock_rows, KS_B, n=24, e=0.62, cx=0.0, cy=0.428, cap_back=True, cap_front=True)

# Bronze cloud keyplate and brass stud
emboss(ks, KS_Z, (0.0, 0.428, 0.373), (1, 0, 0), (0, 1, 0), (0, 0, 1), 0.018, 0.014, 0.0035,
       seg=12, levels=((1.0, 0.0), (0.62, 0.80)))
rivet(ks, KS_B, (0.0, 0.428, 0.3765), (0.0, 0.0, 1.0), r=0.0065, h=0.0030, seg=8)
for sx in (-1, 1):
    rivet(ks, KS_Z, (sx * 0.033, 0.428, 0.3738), (0.0, 0.0, 1.0), r=0.0072, h=0.0035, seg=8)

# Hanging hasp loop reaching up over the staple
hpts = [(-0.019, 0.446, 0.369), (-0.019, 0.463, 0.373), (-0.011, 0.475, 0.3745),
        (0.0, 0.479, 0.3745), (0.011, 0.475, 0.3745), (0.019, 0.463, 0.373),
        (0.019, 0.446, 0.369)]
add_tube(ks, KS_B, hpts, 0.0052, sides=6, caps=True)

# Staple on the lid shield
spts = [(-0.016, 0.477, 0.362), (-0.016, 0.486, 0.367), (-0.010, 0.491, 0.371),
        (0.0, 0.4925, 0.371), (0.010, 0.491, 0.371), (0.016, 0.486, 0.367), (0.016, 0.477, 0.362)]
add_tube(ks, KS_Z, spts, 0.0048, sides=6, caps=True)

# Skirt nail caps
for x in (-0.27, -0.20, 0.20, 0.27):
    z = skirt_front(x, 0.455) - 0.001
    rivet(ks, KS_B, (x, 0.455, z), (0.0, 0.0, 1.0), r=0.0080, h=0.0045, seg=8)

keepsake = ks.make()


# ===========================================================================
# ASSET 2: Cushion
# ===========================================================================
cu = Form('Cushion')
N_CS = 56

# --- Woven rattan base ------------------------------------------------------
RA_BASE = [
    (0.000, 0.462),
    (0.008, 0.505),
    (0.022, 0.538),
    (0.040, 0.556),
    (0.062, 0.566),
    (0.080, 0.570),
    (0.096, 0.558),
]


def rattan_mat(i, j):
    if j == 0 or j == 5:
        return CS_D
    if j == 4:
        return CS_R
    return CS_R if ((i + j) % 2 == 0) else CS_D


base_rings = [circ_ring(r, y, N_CS) for y, r in RA_BASE]
loft_rings(cu, base_rings, CS_R, mat_fn=rattan_mat, smooth=True, cap_bottom=True, cap_bottom_mat=CS_D)

# Three raised coil rings and a diagonal weave over the base flank
for yy in (0.026, 0.049, 0.072):
    rr = prof_r(RA_BASE, yy) + 0.003
    add_tube(cu, CS_R, circ_ring(rr, yy, 36), 0.0045, sides=4, closed=True)

for k in range(12):
    t0 = tau * k / 12.0 + 0.11
    sgn = 1.0 if (k % 2 == 0) else -1.0
    pts = []
    for m in range(4):
        f = m / 3.0
        yy = 0.023 + (0.075 - 0.023) * f
        tt = t0 + sgn * (f - 0.5) * 0.62
        rr = prof_r(RA_BASE, yy) + 0.0065
        pts.append(Vector((rr * sin(tt), yy, rr * cos(tt))))
    add_tube(cu, CS_D, pts, 0.0040, sides=4, caps=True)

# --- Indigo bound edge ------------------------------------------------------
IN_ROWS = [
    (0.080, 0.552),
    (0.091, 0.566),
    (0.109, 0.573),
    (0.133, 0.562),
    (0.152, 0.532),
]
make_loft(cu, [(y, r, r) for y, r in IN_ROWS], CS_I, n=N_CS, e=1.0)

# Gold piping top and bottom
for yy, rr in ((0.094, 0.568), (0.146, 0.542)):
    add_tube(cu, CS_G, circ_ring(rr, yy, 36), 0.0045, sides=5, closed=True)

# Eight embroidered cloud motifs around the binding
for k in range(8):
    th = tau * (k + 0.5) / 8.0
    nrm = Vector((sin(th), 0.0, cos(th)))
    ua = Vector((cos(th), 0.0, -sin(th)))
    va = Vector((0.0, 1.0, 0.0))
    base = Vector((0.569 * sin(th), 0.116, 0.569 * cos(th)))
    emboss(cu, CS_M, base, ua, va, nrm, 0.020, 0.010, 0.0045,
           seg=6, levels=((1.0, 0.0), (0.66, 0.72)))
    for ss in (-1, 1):
        c2 = base + ua * (ss * 0.021) + Vector((0.0, -0.0008, 0.0))
        emboss(cu, CS_K, c2, ua, va, nrm, 0.0115, 0.0075, 0.0040,
               seg=6, levels=((1.0, 0.0), (0.65, 0.75)))
    rivet(cu, CS_G, base + nrm * 0.0045, nrm, r=0.0042, h=0.0022, seg=6)

# Small gold diamonds between the cloud motifs
for k in range(8):
    th = tau * k / 8.0
    nrm = Vector((sin(th), 0.0, cos(th)))
    ua = Vector((cos(th), 0.0, -sin(th)))
    va = Vector((0.0, 1.0, 0.0))
    base = Vector((0.568 * sin(th), 0.116, 0.568 * cos(th)))
    emboss(cu, CS_G, base, ua, va, nrm, 0.0050, 0.0095, 0.0032,
           seg=6, levels=((1.0, 0.0), (0.55, 0.80)))

# --- Plump crimson fabric cushion ------------------------------------------
CUSH_SPECS = [
    (0.532, 0.140, 0.35),
    (0.546, 0.154, 0.55),
    (0.534, 0.170, 0.44),
    (0.492, 0.182, 0.28),
    (0.430, 0.190, 0.17),
    (0.355, 0.195, 0.10),
    (0.275, 0.198, 0.08),
    (0.195, 0.199, 0.12),
    (0.125, 0.194, 0.24),
    (0.060, 0.185, 0.38),
]
crings = []
for rr, yy, g in CUSH_SPECS:
    ring = []
    for i in range(N_CS):
        t = tau * i / N_CS
        wave = cos(12.0 * t + 0.5 * (yy - 0.14) * 6.0)
        rmod = 1.0 + g * (0.032 * wave + 0.010 * cos(5.0 * t + 0.7))
        rad = rr * rmod
        ymod = yy + g * 0.0045 * cos(12.0 * t + 0.15)
        ring.append(Vector((rad * sin(t), ymod, rad * cos(t))))
    crings.append(ring)

cids = loft_rings(cu, crings, CS_C, smooth=True)
topids = cids[-1]
ci = cu.vertex((0.0, 0.184, 0.0), (0.5, 0.5))
for i in range(N_CS):
    cu.face((topids[i], topids[(i + 1) % N_CS], ci), CS_C, True)

CUSH_TOP = sorted([
    (0.060, 0.185), (0.125, 0.194), (0.195, 0.199), (0.275, 0.198),
    (0.355, 0.195), (0.430, 0.190), (0.492, 0.182), (0.534, 0.170),
])


def cush_y(r):
    if r <= CUSH_TOP[0][0]:
        return CUSH_TOP[0][1]
    for a, b in zip(CUSH_TOP, CUSH_TOP[1:]):
        if r <= b[0]:
            f = (r - a[0]) / (b[0] - a[0])
            return a[1] + (b[1] - a[1]) * f
    return CUSH_TOP[-1][1]


# Embroidered thread rings
for rr, mat, rad in ((0.335, CS_G, 0.0038), (0.472, CS_K, 0.0035)):
    pts = circ_ring(rr, cush_y(rr) + 0.0020, 36)
    add_tube(cu, mat, pts, rad, sides=4, closed=True)

# Lotus petals: eight cream inner petals with gold veins, eight sky outer petals
inner_shape = lambda t: 1.0 + 0.10 * cos(2.0 * t)
outer_shape = lambda t: 1.0 + 0.08 * cos(2.0 * t)

for k in range(8):
    th = tau * k / 8.0 + pi / 8.0
    rdir = Vector((sin(th), 0.0, cos(th)))
    tdir = Vector((cos(th), 0.0, -sin(th)))
    rc = 0.252
    sy = cush_y(rc)
    c = Vector((rc * sin(th), sy - 0.0008, rc * cos(th)))
    emboss(cu, CS_M, c, rdir, tdir, (0, 1, 0), 0.064, 0.034, 0.0080,
           seg=10, levels=((1.0, 0.0), (0.68, 0.72)), shape=inner_shape)
    cv = Vector((rc * sin(th), sy + 0.0048, rc * cos(th)))
    emboss(cu, CS_G, cv, rdir, tdir, (0, 1, 0), 0.040, 0.0075, 0.0040,
           seg=6, levels=((1.0, 0.0), (0.55, 0.80)))

for k in range(8):
    th = tau * k / 8.0
    rdir = Vector((sin(th), 0.0, cos(th)))
    tdir = Vector((cos(th), 0.0, -sin(th)))
    rc = 0.400
    sy = cush_y(rc)
    c = Vector((rc * sin(th), sy - 0.0012, rc * cos(th)))
    emboss(cu, CS_K, c, rdir, tdir, (0, 1, 0), 0.047, 0.020, 0.0065,
           seg=8, levels=((1.0, 0.0), (0.62, 0.70)), shape=outer_shape)

# --- Central gold-thread knot ----------------------------------------------
# Domed gold button, top at exactly 0.210 m
emboss(cu, CS_G, (0.0, 0.183, 0.0), (1, 0, 0), (0, 0, -1), (0, 1, 0), 0.060, 0.060, 0.027,
       seg=16, levels=((1.0, 0.0), (0.86, 0.50), (0.60, 0.83), (0.32, 1.0)))

# Cream seed beads in the diagonal gaps
for k in range(8):
    th = pi / 8.0 + tau * k / 8.0
    rr = 0.074
    c = Vector((rr * sin(th), cush_y(rr) - 0.0005, rr * cos(th)))
    emboss(cu, CS_M, c, (1, 0, 0), (0, 0, -1), (0, 1, 0), 0.0075, 0.0075, 0.0045,
           seg=6, levels=((1.0, 0.0), (0.55, 0.80)))

# Four interlocking gold cord loops around the button
for th in (0.0, pi * 0.5, pi, pi * 1.5):
    pts = []
    for i in range(14):
        a = tau * i / 14.0
        u_off = 0.043 * cos(a)
        v_off = 0.032 * sin(a)
        rloc = sqrt((0.094 + u_off) ** 2 + v_off ** 2)
        ang = th + atan2(v_off, 0.094 + u_off)
        yy = cush_y(rloc) + 0.0034
        pts.append(Vector((rloc * sin(ang), yy, rloc * cos(ang))))
    add_tube(cu, CS_G, pts, 0.0040, sides=4, closed=True)

cushion = cu.make()


# ---------------------------------------------------------------------------
# Validation and save
# ---------------------------------------------------------------------------

def tri_count(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)


tris_k = tri_count(keepsake)
tris_c = tri_count(cushion)
total_tris = tris_k + tris_c
print(f"[casket] Keepsake: {tris_k} tris, {len(keepsake.data.materials)} materials")
print(f"[casket] Cushion:  {tris_c} tris, {len(cushion.data.materials)} materials")
print(f"[casket] Total:    {total_tris} tris (budget 19000)")
assert total_tris < 19000, f"Triangle budget exceeded: {total_tris}"
assert len(keepsake.data.materials) <= 7 and len(cushion.data.materials) <= 7

save('qingxi/casket.blend')
