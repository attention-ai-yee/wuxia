"""《剑隐千山》原创江南林野 · 成年梅花鹿（雄性，带角），Blender 5.3 / studio.py。

坐标：米；Y 朝上，站地面 Y=0，-Z 为正前，+X 为鹿的右侧。
全部 6 个网格以场景原点 (0,0,0) 为统一原点建模，顶点坐标已在世界空间，
对象变换保持单位矩阵，方便在 Godot 中直接按下列轴心做顶点/骨骼动画。

==================== 游戏坐标系旋转轴心（X 右 / Y 上 / -Z 前，单位：米）====================
网格      主旋转轴心                              次级关节轴心
LegFL     肩关节 (-0.145, 0.700, -0.490)          肘 (-0.124, 0.596, -0.452)
                                                 腕/前膝 (-0.116, 0.372, -0.477)
                                                 球节 (-0.120, 0.118, -0.477)
                                                 蹄底中心 (-0.120, 0.000, -0.538)
LegFR     肩关节 (+0.145, 0.700, -0.490)          肘 (+0.124, 0.596, -0.452)
                                                 腕/前膝 (+0.116, 0.372, -0.477)
                                                 球节 (+0.120, 0.118, -0.477)
                                                 蹄底中心 (+0.120, 0.000, -0.538)
LegBL     髋关节 (-0.152, 0.725, 0.382)           膝/后膝 (-0.136, 0.558, 0.305)
                                                 飞节 (-0.110, 0.355, 0.525)
                                                 球节 (-0.114, 0.130, 0.485)
                                                 蹄底中心 (-0.114, 0.000, 0.438)
LegBR     髋关节 (+0.152, 0.725, 0.382)           膝/后膝 (+0.136, 0.558, 0.305)
                                                 飞节 (+0.110, 0.355, 0.525)
                                                 球节 (+0.114, 0.130, 0.485)
                                                 蹄底中心 (+0.114, 0.000, 0.438)
HeadNeck  颈根摇摆轴心 (0.000, 0.800, -0.500)     枕寰关节 (0.000, 1.225, -0.820)

旋转说明：
  * 四肢主旋转绕 X 轴（左右横轴）。对四条腿，绕 +X 正角摆动时蹄端向 -Z（前）摆，
    绕 -X 负角时向 +Z（后）摆；膝、飞节、球节可在次级轴心叠加绕 X 的屈伸。
  * HeadNeck 以颈根轴心为主：绕 +X 正角抬头（口鼻向上后方），绕 -X 低头；
    绕 Y 轴左右转头，绕 Z 轴侧倾。鹿角、耳、眼鼻均随 HeadNeck 刚性运动。
==================== 体尺：肩高 0.95 m，鼻端到尾尖约 1.63 m（鼻端至臀后约 1.59 m）====================
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *
from math import floor

# ---------------------------------------------------------------------------
# 基础常量与材质（全部为脚本内置 Principled 材质，无任何外部贴图/外部库）
# ---------------------------------------------------------------------------
X_AXIS = V((1.0, 0.0, 0.0))
M = {}

PALETTE = {
    # key: (材料名, 十六进制颜色, 粗糙度, [金属度, [自发光]])
    'coat':       ('Deer_Coat',       '#965b38', 0.68),
    'crown':      ('Deer_Crown',      '#6b422a', 0.72),
    'dark':       ('Deer_Dark',       '#2f2119', 0.70),
    'white':      ('Deer_White',      '#efe3cf', 0.72),
    'cream':      ('Deer_Cream',      '#e3d1b8', 0.75),
    'belly':      ('Deer_Belly',      '#dcc8ac', 0.78),
    'leg_pale':   ('Deer_LegPale',    '#cfb492', 0.76),
    'spot':       ('Deer_Spot',       '#f6ecd9', 0.66),
    'rump':       ('Deer_Rump',       '#f4ead7', 0.72),
    'eye_ring':   ('Deer_EyeRing',    '#c7aa86', 0.70),
    'ear_inner':  ('Deer_EarInner',   '#d9bfa8', 0.78),
    'ear_rim':    ('Deer_EarRim',     '#3b2a20', 0.70),
    'ear_vein':   ('Deer_EarVein',    '#b99e89', 0.75),
    'eye':        ('Deer_Eye',        '#0c0806', 0.08),
    'eye_glint':  ('Deer_EyeGlint',   '#fff8ea', 0.12, 0.0, 0.35),
    'nose':       ('Deer_Nose',       '#231b19', 0.28),
    'nostril':    ('Deer_Nostril',    '#090606', 0.16),
    'mouth':      ('Deer_Mouth',      '#1b1210', 0.45),
    'hoof':       ('Deer_Hoof',       '#2b231f', 0.44),
    'hoof_sole':  ('Deer_HoofSole',   '#171310', 0.58),
    'lower':      ('Deer_LowerLeg',   '#6b4a34', 0.66),
    'callus':     ('Deer_Callus',     '#4e4036', 0.80),
    'antler':     ('Deer_Antler',     '#c9b595', 0.48),
    'antler_tip': ('Deer_AntlerTip',  '#e4d7bd', 0.30),
    'antler_base':('Deer_AntlerBase', '#6e5b47', 0.62),
    'antler_burr':('Deer_AntlerBurr', '#544334', 0.68),
}


def make_palette():
    global M
    M = {}
    for key, spec in PALETTE.items():
        name, col, rough = spec[0], spec[1], spec[2]
        metal = spec[3] if len(spec) > 3 else 0.0
        glow = spec[4] if len(spec) > 4 else 0.0
        M[key] = material(name, col, rough=rough, metal=metal, glow=glow)


# ---------------------------------------------------------------------------
# 通用小工具：样条、局部椭球、鹿角
# ---------------------------------------------------------------------------
def span(value, lo, hi):
    """studio.clamp 仅接受单参数（0..1），这里补一个任意区间夹取。"""
    return max(lo, min(hi, value))


def catmull_vec(p0, p1, p2, p3, t):
    t2 = t * t
    t3 = t2 * t
    return (p1 * 2.0 + (p2 - p0) * t + (p0 * 2.0 - p1 * 5.0 + p2 * 4.0 - p3) * t2
            + (p1 * 3.0 - p2 * 3.0 + p3 - p0) * t3) * 0.5


def catmull_scalar(p0, p1, p2, p3, t):
    t2 = t * t
    t3 = t2 * t
    return 0.5 * (2.0 * p1 + (-p0 + p2) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                  + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3)


def curve_points(ctrl, sub=3):
    pts = [V(p) for p in ctrl]
    if len(pts) <= 1:
        return pts
    if len(pts) == 2:
        return [pts[0].lerp(pts[1], s / sub) for s in range(sub + 1)]
    out = []
    n = len(pts)
    for i in range(n - 1):
        p0 = pts[max(0, i - 1)]
        p1 = pts[i]
        p2 = pts[i + 1]
        p3 = pts[min(n - 1, i + 2)]
        for s in range(sub):
            out.append(catmull_vec(p0, p1, p2, p3, s / sub))
    out.append(pts[-1])
    return out


def curve_scalars(ctrl, sub=3):
    if len(ctrl) == 2:
        return [mix(ctrl[0], ctrl[1], s / sub) for s in range(sub + 1)]
    out = []
    n = len(ctrl)
    for i in range(n - 1):
        p0 = ctrl[max(0, i - 1)]
        p1 = ctrl[i]
        p2 = ctrl[i + 1]
        p3 = ctrl[min(n - 1, i + 2)]
        for s in range(sub):
            out.append(max(0.0012, catmull_scalar(p0, p1, p2, p3, s / sub)))
    out.append(max(0.0012, ctrl[-1]))
    return out


def ellipsoid_basis(form, mat, center, bx, by, bz, size, n=12, k=7):
    """以右手正交基 (bx, by, bz) 生成椭球，bz 为局部厚度/外法线轴。"""
    bx = V(bx).normalized()
    by = V(by).normalized()
    bz = V(bz).normalized()

    def fn(u, v):
        a = tau * u
        b = (v - 0.5) * (pi - 0.001)
        return (V(center) + bx * (sin(a) * cos(b) * size[0])
                + by * (sin(b) * size[1]) + bz * (cos(a) * cos(b) * size[2]))

    form.grid(mat, n, k, fn, uv=lambda u, v: (u, v))


def add_burr_ring(form, mat, center, direction, radius, tube_r=0.0055, lobes=12):
    """鹿角基部珍珠盘/角座环，略带瘤状起伏。"""
    c = V(center)
    d = V(direction).normalized()
    a = d.orthogonal().normalized()
    b = d.cross(a).normalized()
    pts = []
    for i in range(lobes + 1):
        ang = tau * i / lobes
        rr = radius * (1.0 + 0.085 * sin(3.0 * ang + 0.7) + 0.05 * cos(5.0 * ang))
        pts.append(c + (a * cos(ang) + b * sin(ang)) * rr)
    form.line(mat, pts, tube_r, n=6, caps=False)


def add_tipped_tube(form, controls, radii, mat, tip_mat, side=1, sub=3, n=10, tip_from=0.76):
    """沿三维控制点生成鹿角干/枝；末端叠一层略粗的浅色抛光角尖。"""
    ctrl = [(side * p[0], p[1], p[2]) for p in controls]
    pts = curve_points(ctrl, sub)
    rr = curve_scalars(radii, sub)
    form.line(mat, pts, rr, n=n, caps=True)
    if tip_mat is not None:
        idx = int(round(tip_from * (len(pts) - 1)))
        idx = max(1, min(len(pts) - 2, idx))
        form.line(tip_mat, pts[idx:], [r * 1.045 for r in rr[idx:]], n=n, caps=True)


# ---------------------------------------------------------------------------
# 身体躯干：Body（胸、腹、肩背、臀、尾、被毛斑纹、白臀斑、背脊线、腹白）
# ---------------------------------------------------------------------------
# (z, 中心 y, 椭圆半宽 rx, 椭圆半高 ry)，从胸前(-Z)到臀后(+Z)
TORSO = [
    (-0.600, 0.748, 0.052, 0.070),
    (-0.586, 0.732, 0.095, 0.112),
    (-0.558, 0.718, 0.136, 0.158),
    (-0.520, 0.709, 0.160, 0.188),
    (-0.475, 0.704, 0.175, 0.213),
    (-0.420, 0.703, 0.183, 0.236),
    (-0.360, 0.705, 0.181, 0.245),   # 肩高最高点 y = 0.705 + 0.245 = 0.950 m
    (-0.295, 0.709, 0.173, 0.236),
    (-0.225, 0.713, 0.163, 0.219),
    (-0.145, 0.718, 0.150, 0.198),
    (-0.065, 0.723, 0.138, 0.178),
    ( 0.025, 0.728, 0.128, 0.164),
    ( 0.110, 0.730, 0.128, 0.158),   # 收腹腰窝
    ( 0.190, 0.733, 0.140, 0.158),
    ( 0.270, 0.734, 0.159, 0.160),
    ( 0.345, 0.731, 0.172, 0.164),   # 臀股
    ( 0.415, 0.722, 0.175, 0.162),
    ( 0.475, 0.708, 0.154, 0.148),
    ( 0.525, 0.694, 0.122, 0.125),
    ( 0.566, 0.684, 0.086, 0.093),
    ( 0.594, 0.678, 0.045, 0.056),
]

TAIL = [
    (0.552, 0.742, 0.036, 0.040),
    (0.576, 0.742, 0.042, 0.047),
    (0.596, 0.733, 0.039, 0.044),
    (0.612, 0.717, 0.034, 0.038),
    (0.626, 0.698, 0.027, 0.030),
    (0.635, 0.680, 0.018, 0.020),
    (0.638, 0.665, 0.007, 0.009),
]


def torso_params(z):
    rows = TORSO
    if z <= rows[0][0]:
        return rows[0][1], rows[0][2], rows[0][3]
    if z >= rows[-1][0]:
        return rows[-1][1], rows[-1][2], rows[-1][3]
    lo, hi = 0, len(rows) - 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if rows[mid][0] <= z:
            lo = mid
        else:
            hi = mid
    z0, cy0, rx0, ry0 = rows[lo]
    z1, cy1, rx1, ry1 = rows[hi]
    f = (z - z0) / (z1 - z0)
    return (cy0 + (cy1 - cy0) * f, rx0 + (rx1 - rx0) * f, ry0 + (ry1 - ry0) * f)


def torso_raw(z, t):
    cy, rx, ry = torso_params(z)
    return V((rx * cos(t), cy + ry * sin(t), z))


def torso_norm(z, t):
    e = 0.002
    z0 = max(TORSO[0][0], z - e)
    z1 = min(TORSO[-1][0], z + e)
    pt1 = torso_raw(z, t + e)
    pt0 = torso_raw(z, t - e)
    pz1 = torso_raw(z1, t)
    pz0 = torso_raw(z0, t)
    n = pt1 - pt0
    n = n.cross(pz1 - pz0)
    if n.length < 1e-8:
        return V((cos(t), sin(t), 0.0)).normalized()
    return n.normalized()


def torso_pt(z, t, off=0.0):
    p = torso_raw(z, t)
    if off:
        p = p + torso_norm(z, t) * off
    return p


def add_torso_band(form, mat, z0, z1, ac, half_fn, n=4, k=20, off=0.002):
    """在躯干参数面 (t,z) 上贴一条随轮廓弯曲的色带/斑块。"""
    def fn(u, v):
        z = z0 + (z1 - z0) * v
        half = half_fn(v)
        t = ac + (2.0 * u - 1.0) * half
        return torso_pt(z, t, off)

    form.grid(mat, n, k, fn, uv=lambda u, v: (u, v))


def add_torso_spot(form, mat, zc, tc, rz, rt, seg=12, phase=0.0, off=0.0023):
    base = torso_pt(zc, tc, off)
    ids = [form.vertex(base, (0.5, 0.5))]
    for i in range(seg):
        ang = tau * i / seg
        mod = 1.0 + 0.075 * sin(3.0 * ang + phase) + 0.045 * sin(5.0 * ang + 2.0 * phase)
        z = zc + rz * mod * sin(ang)
        t = tc + rt * mod * cos(ang)
        p = torso_pt(z, t, off)
        ids.append(form.vertex(p, (0.5 + 0.5 * cos(ang), 0.5 + 0.5 * sin(ang))))
    for i in range(seg):
        form.face((ids[0], ids[1 + i], ids[1 + (i + 1) % seg]), mat)


def build_tail(form):
    n = 18
    ids = []
    for j, (z, cy, rx, ry) in enumerate(TAIL):
        ring = []
        for i in range(n):
            a = tau * i / n
            ring.append(form.vertex((rx * cos(a), cy + ry * sin(a), z), (i / n, j / (len(TAIL) - 1))))
        ids.append(ring)
    for j in range(len(TAIL) - 1):
        for i in range(n):
            i1 = (i + 1) % n
            am = tau * (i + 0.5) / n
            mat = M['dark'] if sin(am) > 0.06 else M['rump']
            form.face((ids[j][i], ids[j][i1], ids[j + 1][i1], ids[j + 1][i]), mat)
    form.face(list(reversed(ids[0])), M['coat'], False)
    form.face(list(ids[-1]), M['dark'], False)


def build_body(form):
    # --- 主躯干椭圆截面放样（外法线朝外，前后封口） ---
    n = 44
    rows = TORSO
    zmin, zmax = rows[0][0], rows[-1][0]
    ids = []
    for j, (z, cy, rx, ry) in enumerate(rows):
        ring = []
        for i in range(n):
            t = tau * i / n
            ring.append(form.vertex((rx * cos(t), cy + ry * sin(t), z),
                                    (i / n, (z - zmin) / (zmax - zmin))))
        ids.append(ring)
    for j in range(len(rows) - 1):
        for i in range(n):
            i1 = (i + 1) % n
            form.face((ids[j][i], ids[j][i1], ids[j + 1][i1], ids[j + 1][i]), M['coat'])
    form.face(list(reversed(ids[0])), M['coat'], False)
    form.face(list(ids[-1]), M['coat'], False)

    # --- 腹部浅色毛、胸前浅色毛 ---
    add_torso_band(form, M['belly'], -0.588, 0.430, 1.5 * pi,
                   lambda v: 0.42 + 0.20 * (max(0.0, sin(pi * v)) ** 0.55),
                   n=12, k=22, off=0.0019)
    add_torso_band(form, M['belly'], -0.596, -0.520, 1.5 * pi,
                   lambda v: 0.40 + 0.12 * (max(0.0, sin(pi * v)) ** 0.6),
                   n=8, k=6, off=0.0019)

    # --- 深色背脊线（从肩隆延伸到尾根） ---
    add_torso_band(form, M['dark'], -0.462, 0.594, 0.5 * pi,
                   lambda v: 0.032 + 0.016 * (max(0.0, sin(pi * v)) ** 0.7),
                   n=4, k=24, off=0.0020)

    # --- 梅花鹿标志性白臀斑：深色边圈 + 白色主斑 ---
    def rump_half(v):
        return 1.02 * (0.56 + 0.44 * (max(0.0, sin(pi * v)) ** 0.45))

    add_torso_band(form, M['dark'], 0.446, 0.593, 0.5 * pi,
                   lambda v: rump_half(v) + 0.075, n=22, k=10, off=0.0017)
    add_torso_band(form, M['rump'], 0.455, 0.590, 0.5 * pi,
                   rump_half, n=22, k=10, off=0.0026)

    # --- 躯干两侧 5 排精细白斑（左右镜像，带轻微有机不对称） ---
    spot_rows = [
        (1.295, [-0.335, -0.230, -0.125, -0.020, 0.085, 0.190, 0.295], 0.108, 0.027),
        (1.045, [-0.385, -0.285, -0.185, -0.085, 0.015, 0.115, 0.215, 0.315], 0.122, 0.030),
        (0.795, [-0.340, -0.240, -0.140, -0.040, 0.060, 0.160, 0.260, 0.360], 0.126, 0.031),
        (0.545, [-0.390, -0.290, -0.190, -0.090, 0.010, 0.110, 0.210, 0.310], 0.126, 0.030),
        (0.295, [-0.345, -0.245, -0.145, -0.045, 0.055, 0.155, 0.255, 0.350], 0.118, 0.028),
    ]
    for side in (1, -1):
        for ri, (tbase, zs, rt0, rz0) in enumerate(spot_rows):
            tc = tbase if side > 0 else (pi - tbase)
            for idx, zc in enumerate(zs):
                jz = 0.005 * sin(idx * 2.3 + ri * 1.7 + side * 0.9)
                rz = rz0 * (0.88 + 0.18 * sin(idx * 1.37 + ri * 2.1 + side))
                rt = rt0 * (0.90 + 0.16 * cos(idx * 1.11 + ri * 0.8 + side * 1.3))
                add_torso_spot(form, M['spot'], zc + jz, tc, rz, rt, seg=12,
                               phase=ri * 0.9 + idx * 0.7 + side * 0.6, off=0.0023)

    build_tail(form)


# ---------------------------------------------------------------------------
# 颈、头、耳、眼鼻、鹿角的参数流形（HeadNeck）
# ---------------------------------------------------------------------------
# (中心 y, 中心 z, 半宽 rx, 垂直轴半高 ru)，颈从胸腔内向头部递增
NECK = [
    (0.775, -0.455, 0.126, 0.135),
    (0.815, -0.500, 0.118, 0.132),
    (0.860, -0.548, 0.105, 0.122),
    (0.910, -0.596, 0.092, 0.108),
    (0.962, -0.642, 0.080, 0.094),
    (1.015, -0.684, 0.071, 0.085),
    (1.068, -0.721, 0.066, 0.080),
    (1.120, -0.752, 0.066, 0.080),
    (1.172, -0.778, 0.072, 0.086),
    (1.215, -0.800, 0.080, 0.092),
    (1.242, -0.815, 0.086, 0.095),
]

# (中心 y, 中心 z, 半宽 rx, 垂直轴半高 ru)，头从枕部向鼻端递增
HEAD = [
    (1.232, -0.792, 0.078, 0.082),
    (1.226, -0.822, 0.080, 0.084),
    (1.205, -0.852, 0.076, 0.078),
    (1.182, -0.880, 0.067, 0.072),
    (1.154, -0.906, 0.056, 0.061),
    (1.124, -0.929, 0.045, 0.050),
    (1.097, -0.951, 0.039, 0.042),
    (1.075, -0.968, 0.036, 0.036),
    (1.063, -0.978, 0.029, 0.027),
]


def make_frames(table):
    """每一控制环的局部标架：T 为沿颈/头向上的切线，U = T × X（腹侧向下）。"""
    pts = [V((0.0, row[0], row[1])) for row in table]
    frames = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        u = t.cross(X_AXIS).normalized()
        frames.append((p, t, u))
    return frames


NECK_FR = make_frames(NECK)
HEAD_FR = make_frames(HEAD)


def ring_point(table, frames, i, a):
    _, _, rx, ru = table[i]
    c, _, u = frames[i]
    return c + X_AXIS * (rx * cos(a)) + u * (ru * sin(a))


def raw_sweep(table, frames, r, a):
    r = span(r, 0.0, len(table) - 1.0)
    i0 = min(int(floor(r)), len(table) - 2)
    f = r - i0
    return ring_point(table, frames, i0, a).lerp(ring_point(table, frames, i0 + 1, a), f)


def sweep_normal(table, frames, r, a):
    r = span(r, 0.0, len(table) - 1.0)
    i0 = min(int(floor(r)), len(table) - 2)
    f = r - i0
    rx = table[i0][2] + (table[i0 + 1][2] - table[i0][2]) * f
    ru = table[i0][3] + (table[i0 + 1][3] - table[i0][3]) * f
    t = frames[i0][1].lerp(frames[i0 + 1][1], f).normalized()
    u = t.cross(X_AXIS).normalized()
    n = X_AXIS * (cos(a) / max(rx, 1e-5)) + u * (sin(a) / max(ru, 1e-5))
    return n.normalized()


def sweep_pt(table, frames, r, a, off=0.0):
    p = raw_sweep(table, frames, r, a)
    if off:
        p = p + sweep_normal(table, frames, r, a) * off
    return p


def interp_tangent(table, frames, r):
    r = span(r, 0.0, len(table) - 1.0)
    i0 = min(int(floor(r)), len(table) - 2)
    f = r - i0
    return frames[i0][1].lerp(frames[i0 + 1][1], f).normalized()


def build_sweep(form, mat, table, frames, n=26, cap_start=True, cap_end=True):
    ids = []
    for i, (cy, cz, rx, ru) in enumerate(table):
        ring = []
        for k in range(n):
            a = tau * k / n
            p = ring_point(table, frames, i, a)
            ring.append(form.vertex(p, (k / n, i / (len(table) - 1))))
        ids.append(ring)
    for j in range(len(table) - 1):
        for k in range(n):
            k1 = (k + 1) % n
            form.face((ids[j][k], ids[j][k1], ids[j + 1][k1], ids[j + 1][k]), mat)
    if cap_start:
        form.face(list(reversed(ids[0])), mat, False)
    if cap_end:
        form.face(list(ids[-1]), mat, False)


def add_sweep_patch(form, mat, table, frames, r0, r1, ac, half_fn, n=8, k=16, off=0.0018):
    def fn(u, v):
        r = r0 + (r1 - r0) * v
        half = half_fn(v)
        a = ac + (2.0 * u - 1.0) * half
        return sweep_pt(table, frames, r, a, off)

    form.grid(mat, n, k, fn, uv=lambda u, v: (u, v))


def add_sweep_spot(form, mat, table, frames, rc, ac, rr, ra, seg=10, phase=0.0, off=0.0022):
    base = sweep_pt(table, frames, rc, ac, off)
    ids = [form.vertex(base, (0.5, 0.5))]
    for i in range(seg):
        ang = tau * i / seg
        mod = 1.0 + 0.075 * sin(3.0 * ang + phase) + 0.045 * sin(5.0 * ang + 2.0 * phase)
        r = rc + rr * mod * sin(ang)
        a = ac + ra * mod * cos(ang)
        p = sweep_pt(table, frames, r, a, off)
        ids.append(form.vertex(p, (0.5 + 0.5 * cos(ang), 0.5 + 0.5 * sin(ang))))
    for i in range(seg):
        form.face((ids[0], ids[1 + i], ids[1 + (i + 1) % seg]), mat)


def add_ear(form, side, mats):
    """大型叶状鹿耳：内凹浅色耳廓 + 深色耳缘 + 外侧被毛 + 耳内中脉。"""
    B = V((side * 0.050, 1.247, -0.812))
    U = V((side * 0.640, 0.760, 0.100)).normalized()
    N0 = V((side * 0.340, 0.060, -0.940))
    N = (N0 - U * N0.dot(U)).normalized()
    W = N.cross(U).normalized()
    L = 0.166

    def sw(s):
        return max(0.0, sin(pi * clamp(s)))

    def Hw(s):
        return 0.036 * (sw(s) ** 0.62) * (1.0 - 0.12 * s)

    def Cup(s):
        return 0.017 * (sw(s) ** 0.80)

    def Th(s):
        return 0.0052 * (sw(s) ** 0.50)

    def Pad(s):
        return 0.0022 * (sw(s) ** 0.50)

    def inner(s, c):
        return B + U * (L * s) + W * (Hw(s) * c) - N * (Cup(s) * (1.0 - c * c))

    def outer(s, c):
        return (B + U * (L * s) + W * ((Hw(s) + Pad(s)) * c)
                - N * (Cup(s) * (1.0 - c * c) + Th(s)))

    nc, ns = 8, 14

    def ear_surface(fn, mat_fn, flip):
        grid = []
        for j in range(ns + 1):
            s = j / ns
            row = []
            for i in range(nc + 1):
                c = -1.0 + 2.0 * i / nc
                row.append(form.vertex(fn(s, c), (i / nc, s)))
            grid.append(row)
        for j in range(ns):
            for i in range(nc):
                ids = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
                if flip:
                    ids.reverse()
                c_mid = -1.0 + 2.0 * (i + 0.5) / nc
                s_mid = (j + 0.5) / ns
                form.face(ids, mat_fn(s_mid, c_mid))

    ear_surface(inner, lambda s, c: mats['ear_rim'] if abs(c) > 0.80 else mats['ear_inner'], True)
    ear_surface(outer, lambda s, c: mats['ear_rim'] if (abs(c) > 0.86 or s > 0.86) else mats['coat'], False)

    # 耳缘封边，形成薄而有厚度的耳廓边缘
    for ec in (-1.0, 1.0):
        for j in range(ns):
            s0, s1 = j / ns, (j + 1) / ns
            I0 = form.vertex(inner(s0, ec))
            I1 = form.vertex(inner(s1, ec))
            O1 = form.vertex(outer(s1, ec))
            O0 = form.vertex(outer(s0, ec))
            q = [I0, I1, O1, O0]
            if ec < 0:
                q.reverse()
            form.face(q, mats['ear_rim'])

    # 耳内中脉/软骨折痕
    vein_pts = [inner(s, 0.0) + N * 0.0012 for s in (0.08, 0.22, 0.38, 0.55, 0.72, 0.84)]
    form.line(mats['ear_vein'], vein_pts, [0.0034, 0.0032, 0.0028, 0.0023, 0.0017, 0.0009],
              n=5, caps=True)


def add_eye(form, side, mats):
    """杏仁形鹿眼 + 浅色眼眶毛环 + 高光点。"""
    r_e, a_e = 3.10, -0.35
    P = sweep_pt(HEAD, HEAD_FR, r_e, a_e, 0.0)
    n = sweep_normal(HEAD, HEAD_FR, r_e, a_e)
    T = interp_tangent(HEAD, HEAD_FR, r_e)
    U = T.cross(X_AXIS).normalized()
    up = -U
    by = (up - n * up.dot(n)).normalized()
    bx = by.cross(n).normalized()
    bz = n
    if side < 0:
        # 镜像到左侧，同时保持 (bx,by,bz) 右手系与 bz 朝外
        P = V((-P.x, P.y, P.z))
        bx = V((bx.x, -bx.y, -bx.z))
        by = V((-by.x, by.y, by.z))
        bz = V((-bz.x, bz.y, bz.z))

    C = P + bz * 0.0018
    ellipsoid_basis(form, mats['eye'], C, bx, by, bz, (0.0235, 0.0138, 0.0068), n=12, k=7)

    # 浅色眼眶斑（参数面环形贴片，uv 方向为径向/环向，保证朝外）
    ac = a_e if side > 0 else (pi - a_e)

    def ring_fn(u, v):
        s = 0.68 + 0.32 * u
        th = tau * v
        rr = r_e + 0.50 * s * sin(th)
        aa = ac + 0.29 * s * cos(th)
        return sweep_pt(HEAD, HEAD_FR, rr, aa, 0.0022)

    form.grid(mats['eye_ring'], 2, 18, ring_fn, uv=lambda u, v: (u, v))

    # 湿润眼神光（左眼基向量 bx 因保持右手系而反向，故乘以 -1 使高光仍位于眼前上方）
    gx = 0.0078 if side > 0 else -0.0078
    G = C + bz * (0.0068 * 0.92) + bx * gx + by * 0.0050
    ellipsoid_basis(form, mats['eye_glint'], G, bx, by, bz, (0.0032, 0.0027, 0.0020), n=8, k=5)


def add_antler(form, side, mats):
    """梅花鹿雄鹿角：每侧一主干 + 眉枝 + 中枝 + 顶部分叉（共四尖），琴形后弯上挑。"""
    def mx(p):
        return V((side * p[0], p[1], p[2]))

    beam = [(0.043, 1.302, -0.853), (0.060, 1.352, -0.844), (0.088, 1.418, -0.837),
            (0.122, 1.486, -0.843), (0.154, 1.548, -0.858), (0.178, 1.602, -0.886),
            (0.184, 1.648, -0.925), (0.171, 1.684, -0.963)]
    beam_r = [0.0160, 0.0148, 0.0132, 0.0118, 0.0104, 0.0088, 0.0068, 0.0042]

    brow = [(0.059, 1.354, -0.847), (0.057, 1.369, -0.882), (0.049, 1.402, -0.923),
            (0.038, 1.438, -0.956), (0.031, 1.468, -0.977)]
    brow_r = [0.0108, 0.0098, 0.0082, 0.0062, 0.0038]

    bez = [(0.089, 1.423, -0.840), (0.087, 1.452, -0.873), (0.080, 1.491, -0.907),
           (0.068, 1.534, -0.938), (0.059, 1.571, -0.961)]
    bez_r = [0.0102, 0.0092, 0.0078, 0.0060, 0.0036]

    trez = [(0.154, 1.548, -0.861), (0.146, 1.578, -0.893), (0.128, 1.620, -0.923),
            (0.105, 1.665, -0.949), (0.082, 1.706, -0.971), (0.066, 1.729, -0.984)]
    trez_r = [0.0098, 0.0090, 0.0077, 0.0062, 0.0045, 0.0028]

    # 角柄（额骨顶部长出，基部深色）
    a0 = mx((0.040, 1.270, -0.858))
    a1 = mx(beam[0])
    form.line(mats['antler_base'], [a0, a1], [0.0230, 0.0170], n=10, caps=True)
    dirv = mx(beam[1]) - mx(beam[0])
    add_burr_ring(form, mats['antler_burr'], a1, dirv, 0.0220, 0.0055, lobes=12)

    add_tipped_tube(form, beam, beam_r, mats['antler'], mats['antler_tip'], side, sub=3, n=10, tip_from=0.78)
    add_tipped_tube(form, brow, brow_r, mats['antler'], mats['antler_tip'], side, sub=3, n=9, tip_from=0.72)
    add_tipped_tube(form, bez, bez_r, mats['antler'], mats['antler_tip'], side, sub=3, n=9, tip_from=0.72)
    add_tipped_tube(form, trez, trez_r, mats['antler'], mats['antler_tip'], side, sub=3, n=9, tip_from=0.74)


def add_face_details(form, mats):
    # 湿润深色鼻镜
    form.orb(mats['nose'], (0.0, 1.068, -0.974), (0.036, 0.031, 0.023), n=16, k=8)
    # 鼻孔（微凸的深黑椭圆形，贴合鼻镜前侧）
    for side in (1, -1):
        form.orb(mats['nostril'], (side * 0.0165, 1.074, -0.9918), (0.0100, 0.0060, 0.0042),
                 n=10, k=6, rot=(0.14, 0.0, side * 0.38))
    # 人中沟
    form.line(mats['mouth'],
              [(0.0, 1.067, -0.9970), (0.0, 1.057, -0.9900), (0.0, 1.049, -0.9810)],
              [0.0019, 0.0019, 0.0016], n=5, caps=True)

    # 下颌、下巴白斑、下唇
    form.orb(mats['cream'], (0.0, 1.064, -0.918), (0.029, 0.017, 0.038), n=12, k=7, rot=(-0.40, 0.0, 0.0))
    form.orb(mats['white'], (0.0, 1.050, -0.948), (0.026, 0.013, 0.032), n=12, k=7, rot=(-0.28, 0.0, 0.0))
    form.orb(mats['white'], (0.0, 1.048, -0.980), (0.014, 0.007, 0.010), n=10, k=6, rot=(-0.30, 0.0, 0.0))

    # 左右嘴裂线：沿口鼻参数面下缘走向，再收拢于下唇
    line_ra = [(4.20, 0.93), (4.90, 1.04), (5.60, 1.14), (6.30, 1.24),
               (6.95, 1.32), (7.50, 1.38), (7.90, 1.44)]
    radii = [0.0030, 0.0029, 0.0027, 0.0025, 0.0023, 0.0021, 0.0019, 0.0017, 0.0015]
    for side in (1, -1):
        pts = [sweep_pt(HEAD, HEAD_FR, r, a, 0.0026) for r, a in line_ra]
        if side < 0:
            pts = [V((-p.x, p.y, p.z)) for p in pts]
        pts = pts + [V((side * 0.004, 1.048, -0.972)), V((side * 0.001, 1.043, -0.985))]
        form.line(mats['mouth'], pts, radii, n=6, caps=True)


def build_head_neck(form):
    # 颈与头：同一 HeadNeck 网格内的两个相交流形，接缝被同色被毛与白喉斑掩盖
    build_sweep(form, M['coat'], NECK, NECK_FR, n=26, cap_start=True, cap_end=True)
    build_sweep(form, M['coat'], HEAD, HEAD_FR, n=28, cap_start=True, cap_end=True)

    # 白喉/白胸斑（自颈根延伸至下巴）
    add_sweep_patch(form, M['white'], NECK, NECK_FR, 0.2, 7.35, 0.5 * pi,
                    lambda v: 0.50 + 0.14 * (max(0.0, sin(pi * v)) ** 0.8),
                    n=10, k=22, off=0.0019)
    # 颈背深色脊线
    add_sweep_patch(form, M['dark'], NECK, NECK_FR, 0.3, 7.2, -0.5 * pi,
                    lambda v: 0.085 + 0.035 * (max(0.0, sin(pi * v)) ** 0.7),
                    n=4, k=20, off=0.0020)
    # 头下白斑/白下颌
    add_sweep_patch(form, M['white'], HEAD, HEAD_FR, 0.4, 6.55, 0.5 * pi,
                    lambda v: 0.32 + 0.32 * (max(0.0, sin(pi * v)) ** 0.6),
                    n=10, k=18, off=0.0019)
    # 额顶深色冠毛
    add_sweep_patch(form, M['crown'], HEAD, HEAD_FR, 0.15, 2.95, -0.5 * pi,
                    lambda v: 0.15 + 0.36 * ((1.0 - v) ** 1.1),
                    n=8, k=12, off=0.0020)

    # 颈部白斑两排（与躯干斑纹的顶排/上排顺接）
    for side in (1, -1):
        plan = [(-1.02, [1.85, 2.78, 3.72, 4.66, 5.56]),
                (-0.50, [2.30, 3.24, 4.18, 5.12, 5.86])]
        for ri, (abase, rs) in enumerate(plan):
            ac = abase if side > 0 else (pi - abase)
            for idx, r in enumerate(rs):
                rr = 0.30 + 0.05 * sin(idx * 1.6 + ri * 2.2 + side * 0.7)
                ra = 0.118 + 0.022 * cos(idx * 1.2 + ri * 1.1 + side * 0.5)
                add_sweep_spot(form, M['spot'], NECK, NECK_FR, r, ac, rr, ra, seg=10,
                               phase=ri * 1.3 + idx * 0.8 + side * 0.6, off=0.0022)

    # 耳、眼、面部细节、鹿角
    add_ear(form, 1, M)
    add_ear(form, -1, M)
    add_eye(form, 1, M)
    add_eye(form, -1, M)
    add_face_details(form, M)
    add_antler(form, 1, M)
    add_antler(form, -1, M)


# ---------------------------------------------------------------------------
# 四肢：LegFL / LegFR / LegBL / LegBR（各自独立网格，含肩胛/股部、膝/飞节、蹄、悬蹄）
# ---------------------------------------------------------------------------
# 肩胛与股部顶环 (F00/H00) 均埋在躯干内部，不露封口。
# 右侧前腿：行序由肩胛顶到蹄冠；左侧仅将中心 X 取负，截面与绕序保持朝外。
FRONT_LEG = [
    (0.108, 0.822, -0.410, 0.022, 0.055),  # 0 肩胛顶（埋入躯干）
    (0.136, 0.800, -0.422, 0.032, 0.078),  # 1 肩胛板上部
    (0.158, 0.778, -0.446, 0.048, 0.082),  # 2 肩胛肌/冈下肌隆起
    (0.162, 0.738, -0.472, 0.056, 0.070),  # 3 肩端（肩胛结节）
    (0.145, 0.700, -0.490, 0.055, 0.058),  # 4 肩关节 ← 主旋转轴心
    (0.134, 0.662, -0.494, 0.049, 0.050),  # 5 肱骨上段
    (0.129, 0.628, -0.476, 0.045, 0.045),  # 6 肱骨下段
    (0.124, 0.596, -0.452, 0.042, 0.044),  # 7 肘关节
    (0.121, 0.555, -0.447, 0.038, 0.040),  # 8 前臂上段
    (0.119, 0.500, -0.454, 0.033, 0.035),  # 9 前臂
    (0.117, 0.445, -0.464, 0.029, 0.031),  # 10 前臂下段
    (0.116, 0.402, -0.472, 0.031, 0.034),  # 11 腕关节上
    (0.116, 0.372, -0.477, 0.034, 0.038),  # 12 腕关节/前膝 ← 次级轴心
    (0.117, 0.342, -0.479, 0.027, 0.030),  # 13 腕下
    (0.118, 0.300, -0.479, 0.022, 0.025),  # 14 炮骨上段
    (0.119, 0.235, -0.478, 0.020, 0.022),  # 15 炮骨中段
    (0.119, 0.170, -0.477, 0.019, 0.021),  # 16 炮骨下段
    (0.120, 0.140, -0.476, 0.022, 0.024),  # 17 球节上
    (0.120, 0.118, -0.477, 0.027, 0.030),  # 18 球节（悬蹄所在）
    (0.120, 0.094, -0.486, 0.022, 0.026),  # 19 系部上
    (0.120, 0.074, -0.498, 0.021, 0.025),  # 20 系部
    (0.120, 0.058, -0.512, 0.021, 0.025),  # 21 系部下
    (0.120, 0.045, -0.522, 0.022, 0.027),  # 22 蹄冠（埋入蹄壳）
]

HIND_LEG = [
    (0.118, 0.790, 0.365, 0.030, 0.060),   # 0 股根（埋入躯干）
    (0.140, 0.765, 0.375, 0.048, 0.094),   # 1 臀股上部
    (0.152, 0.725, 0.382, 0.064, 0.112),   # 2 髋/股部 ← 主旋转轴心
    (0.154, 0.675, 0.370, 0.064, 0.112),   # 3 股部
    (0.150, 0.630, 0.345, 0.056, 0.101),   # 4 股部下段
    (0.144, 0.590, 0.316, 0.047, 0.082),   # 5 后膝上
    (0.136, 0.558, 0.305, 0.040, 0.066),   # 6 后膝/膝关节 ← 次级轴心
    (0.130, 0.528, 0.326, 0.037, 0.058),   # 7 小腿上段
    (0.124, 0.485, 0.368, 0.035, 0.050),   # 8 小腿
    (0.118, 0.435, 0.420, 0.031, 0.043),   # 9 小腿下段
    (0.113, 0.395, 0.470, 0.027, 0.038),   # 10 飞节上
    (0.111, 0.372, 0.505, 0.025, 0.040),   # 11 跟骨部
    (0.110, 0.355, 0.525, 0.027, 0.045),   # 12 飞节/跗关节 ← 次级轴心
    (0.110, 0.330, 0.511, 0.027, 0.037),   # 13 飞节下
    (0.111, 0.300, 0.497, 0.023, 0.030),   # 14 炮骨上端
    (0.112, 0.250, 0.489, 0.020, 0.025),   # 15 炮骨
    (0.113, 0.195, 0.485, 0.019, 0.022),   # 16 炮骨下段
    (0.114, 0.155, 0.484, 0.020, 0.023),   # 17 球节上
    (0.114, 0.130, 0.485, 0.025, 0.029),   # 18 球节（悬蹄所在）
    (0.114, 0.108, 0.487, 0.026, 0.030),   # 19 球节下/系部上
    (0.114, 0.088, 0.482, 0.022, 0.026),   # 20 系部
    (0.114, 0.070, 0.470, 0.021, 0.025),   # 21 系部下
    (0.114, 0.052, 0.457, 0.021, 0.026),   # 22 蹄冠（埋入蹄壳）
]

FRONT_CFG = {
    'foot_cx': 0.120, 'z_top': -0.504, 'z_ground': -0.538,
    'bottom_from': 19, 'strip': (7.8, 18.2, 0.60),
    'dew_y': 0.108, 'dew_z': -0.447, 'callus': (0.116, 0.371, -0.514),
}
HIND_CFG = {
    'foot_cx': 0.114, 'z_top': 0.468, 'z_ground': 0.438,
    'bottom_from': 19, 'strip': (6.5, 19.0, 0.60),
    'dew_y': 0.120, 'dew_z': 0.517, 'callus': None,
}

# 蹄壳 6 个横截面：s=0 蹄冠 → s=1 地面；(半宽 wx, 前后半长 wz, 双趾中心横向偏移 xoff)
HOOF_S = [0.0, 0.20, 0.42, 0.64, 0.84, 1.0]
HOOF_WX = [0.0098, 0.0118, 0.0130, 0.0136, 0.0135, 0.0130]
HOOF_WZ = [0.0200, 0.0270, 0.0325, 0.0355, 0.0370, 0.0370]
HOOF_XO = [0.0105, 0.0122, 0.0138, 0.0152, 0.0158, 0.0158]


def build_leg_mesh(form, rows, side, bottom_from, mats, n=18):
    ids = []
    for j, (cx, y, cz, rx, rz) in enumerate(rows):
        ring = []
        xc = side * cx
        for i in range(n):
            t = tau * i / n
            ring.append(form.vertex((xc + rx * cos(t), y, cz + rz * sin(t)),
                                    (i / n, j / (len(rows) - 1))))
        ids.append(ring)
    for j in range(len(rows) - 1):
        mat = mats['lower'] if j >= bottom_from else mats['coat']
        for i in range(n):
            i1 = (i + 1) % n
            form.face((ids[j][i], ids[j][i1], ids[j + 1][i1], ids[j + 1][i]), mat)
    form.face(list(reversed(ids[0])), mats['coat'], False)
    form.face(list(ids[-1]), mats['lower'], False)


def leg_point(rows, side, r, t, off=0.0):
    r = span(r, 0.0, len(rows) - 1.0)
    i0 = min(int(floor(r)), len(rows) - 2)
    f = r - i0
    cx0, y0, cz0, rx0, rz0 = rows[i0]
    cx1, y1, cz1, rx1, rz1 = rows[i0 + 1]
    cx = cx0 + (cx1 - cx0) * f
    y = y0 + (y1 - y0) * f
    cz = cz0 + (cz1 - cz0) * f
    rx = rx0 + (rx1 - rx0) * f
    rz = rz0 + (rz1 - rz0) * f
    c, s = cos(t), sin(t)
    x = side * cx + rx * c
    z = cz + rz * s
    if off:
        nx = c / max(rx, 1e-4)
        nz = s / max(rz, 1e-4)
        ln = sqrt(nx * nx + nz * nz)
        x += off * nx / ln
        z += off * nz / ln
    return V((x, y, z))


def add_leg_strip(form, rows, side, r0, r1, tc, half, mat, n=6, k=13, off=0.0020):
    """四肢内侧浅色毛带，贴合椭圆截面。"""
    def fn(u, v):
        r = r0 + (r1 - r0) * v
        t = tc + (2.0 * u - 1.0) * half
        return leg_point(rows, side, r, t, off)

    form.grid(mat, n, k, fn, uv=lambda u, v: (u, v))


def build_hoof(form, cx, z_top, z_ground, mats, n=12, height=0.070):
    """偶数趾有蹄类：两枚并列独立蹄趾形成前侧蹄裂，底缘为深色蹄底。"""
    last = len(HOOF_S) - 1
    for sgn in (-1.0, 1.0):
        ids = []
        for j in range(len(HOOF_S)):
            s = HOOF_S[j]
            y = height * (1.0 - s)
            zc = z_top + (z_ground - z_top) * s
            wx, wz, xoff = HOOF_WX[j], HOOF_WZ[j], HOOF_XO[j]
            xc = cx + sgn * xoff
            ring = []
            for i in range(n):
                t = tau * i / n
                ring.append(form.vertex((xc + wx * cos(t), y, zc + wz * sin(t)),
                                        (i / n, 1.0 - s)))
            ids.append(ring)
        for j in range(last):
            mat = mats['hoof_sole'] if j == last - 1 else mats['hoof']
            for i in range(n):
                i1 = (i + 1) % n
                form.face((ids[j][i], ids[j][i1], ids[j + 1][i1], ids[j + 1][i]), mat)
        form.face(list(reversed(ids[0])), mats['hoof'], False)
        form.face(list(ids[-1]), mats['hoof_sole'], False)


def build_leg(form, rows, side, cfg, mats):
    build_leg_mesh(form, rows, side, cfg['bottom_from'], mats, n=18)

    r0, r1, half = cfg['strip']
    tc = pi if side > 0 else 0.0  # 右腿内侧是 -X(π)，左腿内侧是 +X(0)
    add_leg_strip(form, rows, side, r0, r1, tc, half, mats['leg_pale'], n=6, k=13, off=0.0020)

    fx = side * cfg['foot_cx']
    build_hoof(form, fx, cfg['z_top'], cfg['z_ground'], mats, n=12, height=0.070)

    # 悬蹄（两枚小角质趾，位于球节后侧）
    for dx in (-0.0100, 0.0100):
        form.orb(mats['hoof'], (fx + dx, cfg['dew_y'], cfg['dew_z']), (0.0062, 0.0150, 0.0082),
                 n=8, k=5, rot=(0.42, 0.0, 0.0))

    # 前膝前侧裸皮胼胝
    cal = cfg.get('callus')
    if cal:
        ccx, ccy, ccz = cal
        form.orb(mats['callus'], (side * ccx, ccy, ccz), (0.0135, 0.0210, 0.0085), n=10, k=6)


# ---------------------------------------------------------------------------
# 入口：setup() -> 六个 Form.make() -> save('qingxi/deer.blend')
# ---------------------------------------------------------------------------
def main():
    setup()
    make_palette()

    body = Form('Body')
    build_body(body)

    head_neck = Form('HeadNeck')
    build_head_neck(head_neck)

    legs = [
        ('LegFL', FRONT_LEG, -1, FRONT_CFG),
        ('LegFR', FRONT_LEG,  1, FRONT_CFG),
        ('LegBL', HIND_LEG,  -1, HIND_CFG),
        ('LegBR', HIND_LEG,   1, HIND_CFG),
    ]

    body.make()
    head_neck.make()
    for name, rows, side, cfg in legs:
        leg = Form(name)
        build_leg(leg, rows, side, cfg, M)
        leg.make()

    save('qingxi/deer.blend')


if __name__ == '__main__':
    main()
