"""Qingxi black-awning boat: an editable Jiangnan timber prop built on studio.py.

Authoring axes are X across, Y up and Z along the river; the bow points to -Z.
Distances are metres.  The 6 m x 1.8 m hull floats on the Y=0 waterline; the
oar, lantern, bamboo awning, ribs, caulked strakes and cargo stay inside that
footprint.  Run from Blender with this file, or import build_boat().
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *


FLOOR_Y = 0.205
CANOPY_HALF = 0.777
CANOPY_EAVE = 0.460
CANOPY_RISE = 1.050


def start():
    global cedar, lining, rose, ink, gilt, clay, glaze, paper, cream, wax
    global indigo, bamboo, bamboo_dark, straw, hemp, lamp
    setup()
    cedar = material("Cedar", "804329", .64, texture="cedar.jpg")
    lining = material("Hull lining", "5a3122", .74)
    rose = material("Lacquer", "792719", .49)
    ink = material("Ebon", "2c2020", .76)
    gilt = material("Foil", "c68d46", .4, .45)
    clay = material("Ceramic", "253641", .57)
    glaze = material("Glaze", "526f6c", .34)
    paper = material("Paper", "ffc477", .77, 0, .32)
    cream = material("Tea", "edd8a3", .65)
    wax = material("Wax", "ae3324", .77)
    indigo = material("Indigo", "21455a", .81)
    bamboo = material("Bamboo", "af8b55", .68)
    bamboo_dark = material("Smoked bamboo", "523720", .74)
    straw = material("Woven straw", "d2af70", .86, texture="straw.jpg")
    hemp = material("Hemp rope", "b19b72", .91)
    lamp = material("Lantern silk", "d72617", .42, 0, 2.2)


# --- Hull lines -----------------------------------------------------------
def z_at(v):
    return -3.0 + 6.0 * v


def hull_half(v):
    q = abs(2.0 * v - 1.0)
    return 0.87 * max(0.0, 1.0 - q ** 2.45) ** 0.62


def sheer(v):
    z = z_at(v)
    bow = smooth((-z - 1.35) / 1.65)
    stern = smooth((z - 1.55) / 1.45)
    return 0.44 + 0.52 * bow ** 1.25 + 0.28 * stern ** 1.55


def keel(v):
    z = z_at(v)
    bow = smooth((-z - 1.85) / 1.15)
    stern = smooth((z - 1.65) / 1.35)
    return -0.30 + 0.35 * bow ** 1.6 + 0.24 * stern ** 1.8


def hull_point(t, v):
    """Point on the outside skin; t=-1 port, t=0 keel, t=+1 starboard."""
    t = max(-1.0, min(1.0, t))
    w = hull_half(v)
    k = keel(v)
    h = sheer(v)
    return (t * w, k + (h - k) * abs(t) ** 2.25, z_at(v))


def inside_point(t, v):
    """Inset inner skin of the open hold."""
    t = max(-1.0, min(1.0, t))
    w = max(0.0, hull_half(v) - 0.058)
    k = keel(v) + 0.055
    h = sheer(v) - 0.02
    return (t * w, k + (h - k) * abs(t) ** 2.25, z_at(v))


def arch(u, v, lift=0.0):
    a = (u - 0.5) * pi
    c = max(0.0, cos(a))
    return ((CANOPY_HALF + lift) * sin(a),
            CANOPY_EAVE + lift + (CANOPY_RISE + lift) * c ** 0.82,
            z_at(v))


def seal(f, x, y, z, size=0.112):
    """A small red paper wine label with an abstract cut-paper seal."""
    th = 0.785
    f.block(wax, (x, y, z), (size, size, 0.012), (0, 0, th))
    c = cos(th)
    s = sin(th)
    def bar(dx, dy, sx, sy):
        f.block(ink, (x + dx * c - dy * s, y + dx * s + dy * c, z - 0.0075),
                (sx, sy, 0.006), (0, 0, th))
    bar(0, 0.027, 0.066, 0.010)
    bar(0, 0.002, 0.048, 0.010)
    bar(0, -0.025, 0.066, 0.010)
    bar(0, 0.0, 0.010, 0.052)


def wine_jar(f, x, z, h, r):
    body = [(0.0, .50), (.025, .66), (.08, .84), (.17, .95), (.31, 1.0),
            (.48, 1.0), (.63, .95), (.77, .85), (.88, .73), (.93, .64),
            (.965, .67), (1.0, .60)]
    rows = [(FLOOR_Y + h * t, r * w, r * w, z, x) for t, w in body]
    f.profile(clay, rows, 18)
    f.orb(paper, (x, FLOOR_Y + h * .985, z), (r * .68, .05, r * .68), 14, 4)
    f.hoop(wax, (x, FLOOR_Y + h * .925, z), r * .67, .014, 16)
    f.hoop(glaze, (x, FLOOR_Y + h * .48, z), r * 1.008, .012, 18)
    seal(f, x, FLOOR_Y + h * .50, z - r - .006)


def wicker_basket(f, x, z, h, r, cover, bands, wide_handle):
    section = [(0.0, .66), (.025, .82), (.09, .92), (.25, .97),
               (.48, 1.0), (.72, 1.0), (.90, .98), (1.0, .92)]
    def rad(t):
        for i in range(len(section) - 1):
            a, ra = section[i]
            b, rb = section[i + 1]
            if t <= b:
                return ra + (rb - ra) * (t - a) / (b - a)
        return section[-1][1]
    def wall(u, v):
        a = tau * u
        w = r * rad(v)
        return (x + sin(a) * w, FLOOR_Y + h * v, z + cos(a) * w)
    f.grid(straw, 20, 7, wall, uv=lambda u, v: (u * 3.3, v * 2.2))
    f.hoop(bamboo_dark, (x, FLOOR_Y + h * .975, z), r * .945, .021, 20)
    for frac, rr, n in bands:
        f.hoop(bamboo, (x, FLOOR_Y + h * frac, z), r * rr, .011, n)
    f.orb(cover, (x, FLOOR_Y + h * .955, z), (r * .83, .048, r * .83), 16, 5)
    if wide_handle:
        pts = [(x + cos(pi * i / 10) * r * .93,
                FLOOR_Y + h * .95 + sin(pi * i / 10) * h * .78, z) for i in range(11)]
        f.line(bamboo, pts, .020, 6)
    else:
        pts = [(x, FLOOR_Y + h * .95 + sin(pi * i / 8) * h * .78,
                z + cos(pi * i / 8) * r * .93) for i in range(9)]
        f.line(bamboo, pts, .020, 6)


def cargo_chest(f):
    cx, cz = 0.02, -1.18
    cy = FLOOR_Y + 0.14
    top = FLOOR_Y + 0.28
    f.block(cedar, (cx, cy, cz), (.46, .235, .31))
    for yy in (cy - .123, cy + .123):
        for zz in (cz - .175, cz + .175):
            f.block(cedar, (cx, yy, zz), (.56, .034, .030))
    for zz in (cz - .175, cz + .175):
        for i in range(5):
            f.block(rose, (cx + (i - 2) * .105, cy, zz), (.05, .245, .032))
    for s in (-1, 1):
        for i in range(3):
            f.block(rose, (cx + s * .27, cy, cz + (i - 1) * .105), (.032, .245, .05))
    for s in (-1, 1):
        f.block(cedar, (cx + s * .18, top + .008, cz), (.045, .032, .38))
    for sx in (-1, 1):
        for sz in (-1, 1):
            f.block(gilt, (cx + sx * .262, top - .014, cz + sz * .184),
                    (.032, .032, .032))
    f.hoop(hemp, (cx, FLOOR_Y + .145, cz), 1.0, .010, 26,
           axes=(.282, .207))
    f.orb(hemp, (cx, cy, cz - .203), (.026, .041, .022), 8, 4)
    # A folded indigo cloth bundle rides on the lid, tied with hemp.
    f.orb(indigo, (cx + .01, top + .070, cz), (.215, .065, .125), 16, 6,
          rot=(0, 0, .07))
    f.hoop(hemp, (cx + .01, top + .070, cz), 1.0, .009, 16,
           axes=(.207, .120))


def oar_blade(f, start_pt, end_pt, across, half_w=.110, half_t=.011):
    a = V(start_pt)
    b = V(end_pt)
    d = (b - a).normalized()
    w = (V(across) - d * V(across).dot(d)).normalized()
    n = d.cross(w).normalized()
    L = (b - a).length
    def mid(u, v):
        wide = half_w * sin(pi * v) ** .72 + .014
        return a + d * (L * v) + w * ((u - .5) * 2 * wide)
    def skin(u, v, sign):
        th = half_t * sin(pi * v) ** .55 + .0045
        return mid(u, v) + n * (sign * th)
    f.grid(cedar, 10, 6, lambda u, v: skin(u, v, 1),
           uv=lambda u, v: (u * 1.3, v * 2.2), flip=True)
    f.grid(cedar, 10, 6, lambda u, v: skin(u, v, -1),
           uv=lambda u, v: (u * 1.3, v * 2.2))
    for uu in (0, 1):
        f.line(rose, [mid(uu, i / 6) for i in range(7)], .017, 5)
    f.line(rose, [mid(i / 10, 1) for i in range(11)], .015, 4)
    f.line(rose, [mid(i / 10, 0) for i in range(11)], .015, 4)
    f.line(bamboo_dark, [skin(.5, i / 5, 1) + n * .003 for i in range(6)],
           .007, 4)


def build_boat():
    start()

    # 1. Double-skinned curved hull.  Grid normals face out on the outside
    #    and in on the lining, so the hold reads properly from above.
    hull = Form("Hull")
    hull.grid(cedar, 28, 62, lambda u, v: hull_point(2 * u - 1, v),
              uv=lambda u, v: (u * 4.2, v * 3.3))
    hull.grid(lining, 22, 48, lambda u, v: inside_point(2 * u - 1, v),
              uv=lambda u, v: (u * 3.2, v * 2.8), flip=True)
    hull.make()

    # 2. Floorboards, dark seams/sole, floor ribs and two sitting benches.
    deck = Form("Deck")
    v0, v1, count = .085, .925, 18
    step = (v1 - v0) / count
    for i in range(count):
        vc = v0 + (i + .5) * step
        zc = z_at(vc)
        ww = 2 * max(.065, hull_half(vc) * .77)
        zz = 6 * step - .024
        deck.block(ink, (0, .152, zc), (ww + .02, .035, zz + .024))
        deck.block(cedar if i % 4 else rose, (0, .181, zc), (ww, .05, zz))
    for vv in (.24, .34, .455, .575, .70, .82, .90):
        ww = 2 * hull_half(vv) * .69
        deck.block(rose, (0, .22, z_at(vv)), (ww, .036, .055))
    for zc in (-.72, 2.08):
        vc = (zc + 3.0) / 6.0
        ww = 2 * (hull_half(vc) - .08)
        for dz in (-.085, 0.0, .085):
            deck.block(cedar, (0, .36, zc + dz), (ww, .04, .075))
        for sx in (-1, 1):
            deck.block(rose, (sx * ww * .38, .30, zc), (.07, .19, .20))
    deck.make()

    # 3. Gunwale capping, rub rails, plank seams, nails and carved stems.
    trim = Form("HullTrim")
    for side in (-1, 1):
        pts = [(side * hull_half(v), sheer(v) + .028, z_at(v))
               for v in [.012 + .976 * i / 24 for i in range(25)]]
        trim.line(rose, pts, .030, 6)
    for t in (.91, .63):
        for side in (-1, 1):
            pts = [hull_point(side * t, .05 + .90 * i / 20) for i in range(21)]
            trim.line(ink, pts, .025 if t > .8 else .021, 5)
    nail_vs = {.77: (.30, .78), .59: (.22, .70), .40: (.38, .84), .22: (.15, .55)}
    for t in (.77, .59, .40, .22):
        for side in (-1, 1):
            pts = [hull_point(side * t, .045 + .91 * i / 13) for i in range(14)]
            trim.line(ink, pts, .009, 4)
            for vv in nail_vs[t]:
                trim.orb(ink, hull_point(side * t, vv), .014, 6, 3)
    trim.line(ink, [(0, keel(.04 + .92 * i / 14), z_at(.04 + .92 * i / 14))
                    for i in range(15)], .028, 5)
    for side, vv, ta, tb in [(-1, .26, .77, .93), (1, .36, .77, .93),
                             (-1, .57, .59, .77), (1, .49, .59, .77),
                             (-1, .82, .40, .59), (1, .70, .40, .59)]:
        trim.line(ink, [hull_point(side * (ta + (tb - ta) * i / 2), vv)
                        for i in range(3)], .008, 4)
    trim.line(rose, [(0, .03, -2.95), (0, .30, -2.956), (0, .57, -2.956),
                     (0, .82, -2.95), (0, 1.00, -2.92), (0, 1.085, -2.88),
                     (0, 1.10, -2.82)], [.040, .046, .050, .050, .048, .038, .026], 8)
    trim.line(rose, [(0, -.05, 2.95), (0, .25, 2.955), (0, .53, 2.955),
                     (0, .725, 2.94), (0, .815, 2.90), (0, .855, 2.84)],
              [.040, .046, .048, .046, .034, .024], 8)
    trim.orb(gilt, (0, 1.106, -2.84), (.045, .034, .045), 10, 4)
    trim.orb(gilt, (0, .86, 2.86), (.038, .032, .038), 10, 4)
    trim.hoop(gilt, (0, 1.025, -2.89), .035, .011, 12, vertical=True)
    trim.make()

    # 4. Curved frames inside the hold (hull ribs) plus deck ribs above.
    frames = Form("Frames")
    for vv in (.14, .24, .34, .465, .585, .71, .82, .90):
        pts = [inside_point(-.99 + 1.98 * i / 12, vv) for i in range(13)]
        frames.line(rose, pts, .031, 5)
    frames.make()

    # 5. Three overlapping woven-bamboo awning mats with hoops and battens.
    canopy = Form("Canopy")
    spans = [(.345, .487), (.497, .649), (.659, .807)]
    for va, vb in spans:
        def mat_surface(u, v, va=va, vb=vb):
            return arch(u, va + (vb - va) * v)
        canopy.grid(straw, 26, 6, mat_surface,
                    uv=lambda u, v: (u * 4.0, v * 2.4), flip=True)
    for vb in (.345, .487, .497, .649, .659, .807):
        pts = [arch(i / 14, vb) for i in range(15)]
        canopy.line(bamboo_dark, pts, .026, 6)
    for va, vb in spans:
        pts = [arch(i / 10, (va + vb) * .5) for i in range(11)]
        canopy.line(bamboo, pts, .014, 4)
    for uu in (.14, .30, .50, .70, .86):
        pts = [arch(uu, .343 + .466 * i / 14) for i in range(15)]
        canopy.line(bamboo_dark if uu == .5 else bamboo, pts, .017, 5)
    for uu in (0.0, 1.0):
        pts = [arch(uu, .342 + .468 * i / 13) for i in range(14)]
        canopy.line(bamboo, pts, .021, 5)
    canopy.make()

    # 6. The red lantern on its curved bamboo-standard at the bow.
    lan = Form("Lantern")
    pole = [(-.50, .20, -2.30), (-.53, .46, -2.27), (-.55, .77, -2.22),
            (-.54, 1.08, -2.20), (-.49, 1.38, -2.25), (-.40, 1.63, -2.37),
            (-.31, 1.69, -2.51)]
    lan.line(cedar, pole, [.035, .035, .033, .031, .028, .024, .019], 8)
    lan.hoop(hemp, (-.535, .70, -2.225), .043, .012, 12)
    lan.hoop(hemp, (-.545, 1.02, -2.20), .040, .012, 12)
    lan.line(gilt, [(-.31, 1.69, -2.51), (-.295, 1.675, -2.532),
                    (-.285, 1.64, -2.535)], .012, 6)
    xc, zc, y0, hh = -.285, -2.535, 1.07, .46
    profile_rows = [(0.0, .045), (.025, .078), (.08, .118), (.18, .152),
                    (.32, .178), (.47, .180), (.62, .158), (.76, .115),
                    (.88, .070), (.95, .050)]
    rows = [(y0 + hh * t, r, r, zc, xc) for t, r in profile_rows]
    lan.profile(lamp, rows, 20)
    for k in range(8):
        a = tau * k / 8
        pts = [(xc + sin(a) * r * 1.025, y0 + hh * t, zc + cos(a) * r * 1.025)
               for t, r in profile_rows]
        lan.line(gilt, pts, .0065, 4)
    lan.hoop(gilt, (xc, y0 + hh * .30, zc), .176, .011, 18)
    lan.hoop(gilt, (xc, y0 + hh * .64, zc), .160, .011, 18)
    lan.orb(gilt, (xc, y0 + hh + .012, zc), (.070, .035, .070), 14, 4)
    lan.orb(gilt, (xc, y0 - .012, zc), (.060, .025, .060), 14, 4)
    lan.orb(gilt, (xc, y0 + hh + .056, zc), (.036, .041, .036), 10, 4)
    lan.line(hemp, [(xc, 1.69, zc), (xc, y0 + hh + .012, zc)], .007, 4)
    lan.orb(wax, (xc, y0 - .054, zc), (.030, .034, .030), 10, 4)
    lan.hoop(gilt, (xc, y0 - .083, zc), .038, .010, 12)
    for k in range(7):
        a = tau * k / 7
        lan.line(wax, [(xc + sin(a) * .012, y0 - .09, zc + cos(a) * .012),
                       (xc + sin(a) * .035, y0 - .20, zc + cos(a) * .035),
                       (xc + sin(a) * .052, y0 - .32, zc + cos(a) * .052)],
                 [.008, .007, .003], 4)
    lan.make()

    # 7. A sculling oar resting over its thole pin on the starboard quarter.
    oar = Form("Oar")
    shaft = [(.82, .57, .10), (.825, .576, .60), (.83, .576, 1.10),
             (.828, .565, 1.55), (.835, .47, 1.95), (.845, .29, 2.30),
             (.85, .13, 2.52)]
    oar.line(cedar, shaft, [.027, .031, .034, .035, .035, .033, .030], 8)
    oar_blade(oar, shaft[-1], (.875, -.085, 2.94), (0.0, 1.0, 0.0))
    oar.line(ink, [(.74, .45, 1.62), (.74, .66, 1.62)], .026, 6)
    oar.block(ink, (.78, .61, 1.62), (.15, .032, .05))
    oar.hoop(hemp, (.743, .57, 1.62), .046, .010, 12)
    oar.make()

    # 8. Cargo in the open fore-hold: two sealed wine jars, two baskets,
    #    a slatted tea chest with an indigo bundle, and a coil of mooring rope.
    jars = Form("WineJars")
    wine_jar(jars, -.36, -1.85, .46, .220)
    wine_jar(jars, -.47, -1.34, .36, .165)
    jars.make()

    baskets = Form("Baskets")
    wicker_basket(baskets, .38, -1.77, .36, .235, cream,
                  [(.55, .985, 18), (.20, .925, 16)], True)
    wicker_basket(baskets, .49, -1.28, .29, .165, wax,
                  [(.48, .985, 16)], False)
    baskets.make()

    chest = Form("ChestAndCloth")
    cargo_chest(chest)
    chest.make()

    rope = Form("MooringRope")
    for rr, yy in ((.180, .224), (.140, .242), (.100, .260)):
        rope.hoop(hemp, (.10, yy, -2.26), rr, .014, 16)
    rope.orb(hemp, (.10, .274, -2.26), (.032, .022, .032), 8, 4)
    rope.line(hemp, [(.28, .224, -2.26), (.35, .225, -2.17),
                     (.40, .232, -2.06)], .011, 4)
    rope.make()

    save("qingxi/boat.blend")


if __name__ == "__main__":
    build_boat()
