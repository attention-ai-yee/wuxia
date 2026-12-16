"""Qingxi wind-bell pavilion: a free-standing, four-sided Jiangnan timber pavilion.

Authoring axes: X across, Y up, Z fore/aft; metres.  The four cedar shafts are
centred on (X=+-2.05, Z=+-1.76), the walkable stone floor is at Y=0 and every
side has an open central passage.  The green-tiled pyramidal roof, flying
eaves, dougong, low meirenkao benches, wind chimes and carved woodwork are all
editable meshes made with studio.py.  Run from Blender, or import build_pavilion().
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *


COL_X = 2.05
COL_Z = 1.76
ROOF_A = 2.86
ROOF_B = 2.40
ROOF_EAVE = 3.56
ROOF_RISE = 1.86
CORNER_LIFT = 0.42
CORNER_FLARE = 0.05
FLOOR_SPAN_X = 4.98
FLOOR_SPAN_Z = 4.10


def start():
    global wood, rose, ink, gilt, stone, stone_dark, tile, slab, paving
    global hemp, bronze, red, lacquer, green, rice
    setup()
    wood = material("Cedar", "804329", .64, texture="cedar.jpg")
    rose = material("Lacquer", "792719", .49)
    ink = material("Ebon", "2c2020", .76)
    gilt = material("Foil", "c68d46", .4, .45)
    stone = material("CarvedStone", "777872", .89)
    stone_dark = material("CarvedStoneDeep", "5b5d59", .9)
    tile = material("Tile", "465461", .78, texture="slate.jpg")
    slab = material("Ceramic", "253641", .57)
    paving = material("Paving", "8a897f", .9, texture="paving.jpg")
    hemp = material("Hemp rope", "b19b72", .91)
    bronze = material("Aged bronze", "8b6a36", .45, .68)
    red = material("Wax", "ae3324", .77)
    lacquer = material("Glaze", "526f6c", .34)
    green = material("Green", "407159", .78)
    rice = material("Paper", "ffc477", .77, 0, .32)


# --- Shared spatial helpers -----------------------------------------------
def roof_pt(axis, sg, u, v, drop=0.0):
    """Square-ish pyramidal roof face. u runs across the eave, v eave->apex."""
    rr = 1.0 - v
    flare = 1.0 + CORNER_FLARE * abs(u) ** 6 * max(0.0, rr) ** 0.5
    y = (ROOF_EAVE + ROOF_RISE * (.32 * v + .68 * v * v)
         + CORNER_LIFT * abs(u) ** 5 * max(0.0, rr) ** 1.15 - drop)
    if axis == "z":
        return (u * ROOF_A * rr * flare, y, sg * ROOF_B * rr * flare)
    return (sg * ROOF_A * rr * flare, y, u * ROOF_B * rr * flare)


def side_xyz(axis, sg, p, y, out=0.0):
    """Canonical point on a side: p along the beam, out toward the eave."""
    if axis == "x":
        return (p, y, sg * (COL_Z + out))
    return (sg * (COL_X + out), y, p)


def add_bar(f, axis, sg, mat, p, y, out, length, height, thick):
    x, yy, z = side_xyz(axis, sg, p, y, out)
    if axis == "x":
        f.block(mat, (x, yy, z), (length, height, thick))
    else:
        f.block(mat, (x, yy, z), (thick, height, length))


def extrude_plate(f, mat, mapper, pts, thick):
    """Extrude a small 2D silhouette (used for the carved sparrow braces)."""
    n = len(pts)
    a = [f.vertex(mapper(px, py, thick * .5)) for px, py in pts]
    b = [f.vertex(mapper(px, py, -thick * .5)) for px, py in pts]
    f.face(a, mat, False)
    f.face(b[::-1], mat, False)
    for i in range(n):
        j = (i + 1) % n
        f.face((a[i], b[i], b[j], a[j]), mat, False)


# --- Masonry and timber body ---------------------------------------------
def add_plinth(f, x, z):
    f.block(stone, (x, .055, z), (.60, .11, .60))
    rows = [(.11, .287), (.145, .298), (.185, .268), (.225, .224),
            (.26, .202), (.30, .228), (.33, .266), (.35, .238)]
    f.profile(stone, [(y, r, r, z, x) for y, r in rows], 16)
    f.hoop(stone_dark, (x, .338, z), .245, .012, 14)
    for k in range(8):
        a = tau * (k + .5) / 8
        f.orb(stone, (x + sin(a) * .238, .22, z + cos(a) * .238),
              (.038, .056, .038), 6, 3)


def add_dougong(f, x, z):
    """Three carved bracket tiers over one column capital."""
    f.block(wood, (x, 2.945, z), (.34, .13, .34))
    tiers = [(3.060, 1.04, .115, .140, .44, .17, .08),
             (3.205, 1.36, .100, .130, .60, .17, .08),
             (3.335, 1.66, .095, .120, .75, .16, .075)]
    for cy, span, vh, dep, endoff, ew, eh in tiers:
        f.block(rose, (x, cy, z), (span, vh, dep))
        f.block(rose, (x, cy, z), (dep, vh, span))
        for sg in (-1, 1):
            f.block(wood, (x + sg * endoff, cy + vh * .5 + .04 + eh * .5, z),
                    (ew, eh, ew + .015))
            f.block(wood, (x, cy + vh * .5 + .04 + eh * .5, z + sg * endoff),
                    (ew + .015, eh, ew))


def add_mini_dougong(f, x, z):
    """Cap block and crossed arms fill the middle of each outer bay."""
    f.block(wood, (x, 2.945, z), (.28, .13, .28))
    f.block(rose, (x, 3.060, z), (.84, .10, .125))
    f.block(rose, (x, 3.060, z), (.125, .10, .84))
    for sg in (-1, 1):
        f.block(wood, (x + sg * .33, 3.145, z), (.155, .075, .16))
        f.block(wood, (x, 3.145, z + sg * .33), (.16, .075, .155))


def add_frieze(f, axis, sg):
    """Openwork fret hanging below the lower tie beam, with a gilt rosette."""
    add_bar(f, axis, sg, rose, 0, 2.432, 0, 3.14, .050, .07)
    add_bar(f, axis, sg, wood, 0, 2.168, 0, 3.14, .035, .06)
    for center in (-1.02, 0.0, 1.02):
        for yy in (2.38, 2.22):
            add_bar(f, axis, sg, wood, center, yy, 0, .46, .022, .045)
        for pp in (center - .218, center + .218):
            add_bar(f, axis, sg, wood, pp, 2.30, 0, .024, .160, .045)
        for yy in (2.334, 2.266):
            add_bar(f, axis, sg, rose, center, yy, 0, .242, .015, .05)
        for pp in (center - .108, center + .108):
            add_bar(f, axis, sg, rose, pp, 2.30, 0, .016, .068, .05)
    for pp in (-1.49, -.51, .51, 1.49):
        add_bar(f, axis, sg, wood, pp, 2.30, 0, .028, .248, .05)
    ring = []
    for i in range(17):
        a = tau * i / 16
        ring.append(side_xyz(axis, sg, cos(a) * .075, 2.30 + sin(a) * .075, .030))
    f.line(gilt, ring, .008, 4)
    f.orb(gilt, side_xyz(axis, sg, 0, 2.30, .038),
          (.058, .058, .021) if axis == "x" else (.021, .058, .058), 10, 4)


def add_sparrow_brace(f, axis, sg, edge):
    shape = [(0.0, 0.0), (.52, 0.0), (.50, -.030), (.43, -.050),
             (.37, -.080), (.30, -.095), (.24, -.120), (.18, -.160),
             (.12, -.220), (.075, -.280), (.03, -.300), (0.0, -.300)]
    if axis == "x":
        def mapper(a, b, c):
            return (edge * (COL_X - a), 2.455 + b, sg * COL_Z + c)
    else:
        def mapper(a, b, c):
            return (sg * COL_X + c, 2.455 + b, edge * (COL_Z - a))
    extrude_plate(f, rose, mapper, shape, .085)


def add_plaque(f):
    """Carved cloud-and-pearl plaque over the front entrance."""
    z = -COL_Z - .115
    f.block(rose, (0, 2.70, z), (1.68, .43, .05))
    f.block(ink, (0, 2.70, z - .034), (1.50, .32, .020))
    for yy in (2.866, 2.534):
        f.block(gilt, (0, yy, z - .048), (1.54, .024, .012))
    for xx in (-.764, .764):
        f.block(gilt, (xx, 2.70, z - .048), (.024, .32, .012))
    f.hoop(gilt, (0, 2.70, z - .049), .082, .011, 16, vertical=True)
    f.orb(gilt, (0, 2.70, z - .055), (.050, .050, .018), 10, 4)
    for sx in (-1, 1):
        f.orb(gilt, (sx * .35, 2.70, z - .049), (.075, .030, .012), 8, 3)
        f.orb(gilt, (sx * .235, 2.745, z - .049), (.030, .016, .012), 6, 3)
        f.orb(rice, (sx * .49, 2.70, z - .048), (.042, .042, .012), 8, 3)
    for sx in (-1, 1):
        for yy in (2.866, 2.534):
            f.orb(gilt, (sx * .73, yy, z - .056), (.022, .022, .010), 6, 3)


def add_finial(f):
    rows = [(5.32, .20), (5.37, .25), (5.43, .21), (5.49, .15), (5.56, .12)]
    f.profile(lacquer, [(y, r, r, 0, 0) for y, r in rows], 16)
    f.hoop(gilt, (0, 5.55, 0), .13, .018, 16)
    f.orb(gilt, (0, 5.70, 0), (.145, .16, .145), 16, 6)
    f.hoop(stone_dark, (0, 5.86, 0), .09, .018, 14)
    f.orb(gilt, (0, 5.94, 0), (.070, .080, .070), 12, 5)
    f.line(gilt, [(0, 5.97, 0), (0, 6.08, 0), (0, 6.19, 0)],
           [.030, .020, .006], 6)
    f.orb(gilt, (0, 6.205, 0), (.028, .038, .028), 8, 4)


def back_xy(t):
    key = [(0.0, .165, .445), (.25, .225, .54), (.55, .30, .66),
           (.80, .35, .76), (1.0, .335, .84)]
    for i in range(len(key) - 1):
        a, oa, ya = key[i]
        b, ob, yb = key[i + 1]
        if t <= b:
            q = (t - a) / (b - a)
            return oa + (ob - oa) * q, ya + (yb - ya) * q
    return key[-1][1], key[-1][2]


def add_meirenkao(f, sx, z0, z1):
    zc = (z0 + z1) * .5
    L = abs(z1 - z0)
    cx = sx * (COL_X - .055)
    for off in (-.148, 0.0, .148):
        f.block(wood, (cx + off, .422, zc), (.132, .050, L))
    for off in (-.145, .145):
        f.block(rose, (cx + off, .365, zc), (.038, .072, L - .10))
    for ee in (z0 + .11, z1 - .11):
        f.block(rose, (cx, .205, ee), (.075, .37, .075))
    def back_pt(u, t):
        ox, yy = back_xy(t)
        return (sx * (COL_X + ox), yy, z0 + (z1 - z0) * u)
    f.grid(wood, 5, 4, back_pt, uv=lambda u, t: (u * 2.0, t * 1.1),
           flip=(sx == 1))
    f.line(rose, [back_pt(i / 4, 1.0) for i in range(5)], .032, 6)
    f.line(wood, [back_pt(i / 4, .55) for i in range(5)], .018, 5)
    for uu in (.14, .86):
        f.line(rose, [back_pt(uu, i / 4) for i in range(5)], .020, 4)


def wind_chime(f, x, y, z, s=1.0):
    yb = y - (.30 + .17) * s
    f.line(hemp, [(x, y, z), (x, yb + .17 * s, z)], .0065, 4)
    f.orb(bronze, (x, yb + .182 * s, z), (.033 * s, .030 * s, .033 * s), 8, 3)
    rows = [(0.0, .092), (.012, .106), (.045, .098), (.090, .080),
            (.135, .061), (.170, .045)]
    f.profile(bronze, [(yb + t * s, r * s, r * s, z, x) for t, r in rows], 12)
    f.hoop(bronze, (x, yb + .009 * s, z), .098 * s, .011 * s, 12)
    f.line(hemp, [(x, yb + .06 * s, z), (x, yb - .045 * s, z)], .0055, 4)
    f.orb(gilt, (x, yb - .045 * s, z), (.022 * s, .033 * s, .022 * s), 6, 3)
    yl = yb - .22 * s
    f.line(hemp, [(x, yb - .075 * s, z), (x, yl + .07 * s, z)], .005, 4)
    f.block(gilt, (x, yl, z), (.085 * s, .135 * s, .012 * s), (0, 0, .785))
    for k in (-1, 0, 1):
        f.line(red if k else rice,
               [(x + k * .024 * s, yl - .055 * s, z),
                (x + k * .038 * s, yl - .175 * s, z)], .006 * s, 4)


def build_pavilion():
    start()

    # 1. Flush stone floor: every tile top is exactly at Y=0, so all four
    #    sides step in without a sill.  The inlaid medallion stays nearly flush.
    floor = Form("StoneFloor")
    nx, nz = 6, 5
    for i in range(nx):
        for j in range(nz):
            cx = (i - (nx - 1) / 2) * (FLOOR_SPAN_X / nx)
            cz = (j - (nz - 1) / 2) * (FLOOR_SPAN_Z / nz)
            floor.block(paving if (i + j) % 3 else stone, (cx, -.04, cz),
                        (FLOOR_SPAN_X / nx - .022, .08, FLOOR_SPAN_Z / nz - .022))
    floor.block(stone_dark, (0, -.070, 0), (FLOOR_SPAN_X + .06, .06, FLOOR_SPAN_Z + .06))
    for sz in (-1, 1):
        floor.block(stone_dark, (0, -.05, sz * (FLOOR_SPAN_Z * .5 + .075)),
                    (FLOOR_SPAN_X + .30, .10, .14))
    for sx in (-1, 1):
        floor.block(stone_dark, (sx * (FLOOR_SPAN_X * .5 + .075), -.05, 0),
                    (.14, .10, FLOOR_SPAN_Z + .30))
    floor.orb(stone, (0, .001, 0), (.33, .008, .33), 24, 3)
    floor.hoop(stone_dark, (0, .002, 0), .34, .009, 24)
    for k in range(8):
        a = tau * k / 8
        floor.orb(green, (sin(a) * .195, .004, cos(a) * .195),
                  (.050, .009, .125), 8, 3, rot=(0, a, 0))
    floor.orb(lacquer, (0, .006, 0), (.070, .018, .070), 12, 4)
    floor.make()

    # 2. Four carved stone plinths, with every column centred at the brief.
    bases = Form("StonePlinths")
    for sx in (-1, 1):
        for sz in (-1, 1):
            add_plinth(bases, sx * COL_X, sz * COL_Z)
    bases.make()

    columns = Form("Columns")
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * COL_X, sz * COL_Z
            columns.line(wood, [(x, .33, z), (x, .62, z), (x, 1.40, z),
                                (x, 2.20, z), (x, 2.65, z), (x, 2.88, z)],
                         [.174, .172, .160, .152, .143, .134], 16)
            columns.hoop(rose, (x, .46, z), .173, .016, 16)
            columns.hoop(gilt, (x, 2.58, z), .146, .012, 16)
    columns.make()

    # 3. Ring of tie beams (two levels), gold inlay and the carved plaque.
    beams = Form("TieBeams")
    for sz in (-1, 1):
        beams.block(rose, (0, 2.80, sz * COL_Z), (4.52, .18, .20))
        beams.block(wood, (0, 2.545, sz * COL_Z), (4.36, .17, .16))
        beams.block(ink, (0, 2.665, sz * COL_Z), (4.20, .060, .13))
    for sx in (-1, 1):
        beams.block(rose, (sx * COL_X, 2.80, 0), (.20, .18, 3.96))
        beams.block(wood, (sx * COL_X, 2.545, 0), (.16, .17, 3.86))
        beams.block(ink, (sx * COL_X, 2.665, 0), (.13, .060, 3.74))
    for sz in (-1, 1):
        beams.block(gilt, (0, 2.80, sz * (COL_Z + .101)), (4.22, .028, .012))
    for sx in (-1, 1):
        beams.block(gilt, (sx * (COL_X + .101), 2.80, 0), (.012, .028, 3.66))
    beams.make()

    plaque = Form("CarvedPlaque")
    add_plaque(plaque)
    plaque.make()

    # 4. Full dougong sets at the four columns and smaller sets mid-side.
    dg = Form("Dougong")
    for sx in (-1, 1):
        for sz in (-1, 1):
            add_dougong(dg, sx * COL_X, sz * COL_Z)
    for sg in (-1, 1):
        add_mini_dougong(dg, 0, sg * COL_Z)
        add_mini_dougong(dg, sg * COL_X, 0)
    dg.make()

    # 5. 回纹 openwork frieze on all four sides plus eight cloud-carved braces.
    carving = Form("LatticeAndCarvings")
    for sg in (-1, 1):
        add_frieze(carving, "x", sg)
        add_frieze(carving, "z", sg)
    for sz in (-1, 1):
        for sx in (-1, 1):
            add_sparrow_brace(carving, "x", sz, sx)
    for sx in (-1, 1):
        for sz in (-1, 1):
            add_sparrow_brace(carving, "z", sx, sz)
    carving.make()

    # 6. Low, outward-leaning meirenkao benches: a 1.1 m central gap on both
    #    X sides keeps all four approaches open.
    seats = Form("Meirenkao")
    for sx in (-1, 1):
        add_meirenkao(seats, sx, -1.50, -.91)
        add_meirenkao(seats, sx, .91, 1.50)
    seats.make()

    # 7. Green-tiled pyramidal roof: four concave sweeps, lifted corners,
    #    tile ribs, hip ridges, eave binding, soffit and exposed rafters.
    roof = Form("TiledRoof")
    # Flip flags make the tiled faces point up/out; the soffit uses the reverse.
    faces = [("z", 1, False), ("z", -1, True), ("x", -1, False), ("x", 1, True)]
    for axis, sg, flip in faces:
        fn = lambda u, v, axis=axis, sg=sg: roof_pt(axis, sg, u * 2 - 1, v)
        roof.grid(tile, 30, 12, fn, uv=lambda u, v: ((u * .5 + .5) * 5.5, (1 - v) * 3.5), flip=flip)
    roof.make()

    soffit = Form("RoofSoffit")
    for axis, sg, flip in faces:
        fn = lambda u, v, axis=axis, sg=sg: roof_pt(axis, sg, u * 2 - 1, .08 + .92 * v, drop=.13)
        soffit.grid(wood, 22, 8, fn, uv=lambda u, v: ((u * .5 + .5) * 4.2, (1 - v) * 2.5), flip=not flip)
    soffit.make()

    rooftrim = Form("RoofTrim")
    for axis, sg, flip in faces:
        eave = [roof_pt(axis, sg, -1 + 2 * i / 16, 0, drop=.035) for i in range(17)]
        rooftrim.line(slab, eave, .045, 5)
        for uu in (-.90, -.72, -.54, -.36, -.18, 0.0, .18, .36, .54, .72, .90):
            pts = [roof_pt(axis, sg, uu, .005 + .97 * i / 6) for i in range(7)]
            rooftrim.line(slab, pts, [.042, .041, .039, .037, .034, .030, .024], 4)
        for uu in (-.84, -.63, -.42, -.21, 0.0, .21, .42, .63, .84):
            pts = [roof_pt(axis, sg, uu, .012, drop=.165),
                   roof_pt(axis, sg, uu, .255, drop=.165)]
            rooftrim.line(wood, pts, .018, 4)
    for sx in (-1, 1):
        for sz in (-1, 1):
            vs = (1.0, .92, .80, .66, .52, .38, .24, .12, .04, 0.0)
            pts = [roof_pt("z", sz, sx, v) for v in vs]
            ox, oy, oz = pts[-1]
            pts = pts + [(ox + sx * .055, oy + .09, oz + sz * .047),
                         (ox + sx * .095, oy + .215, oz + sz * .078)]
            radii = [.036, .038, .041, .045, .049, .054, .060, .066, .072, .078, .052, .018]
            rooftrim.line(slab, pts, radii, 7)
            rooftrim.orb(gilt, pts[-1], (.050, .045, .050), 10, 4)
    rooftrim.make()

    finial = Form("RoofFinial")
    add_finial(finial)
    finial.make()

    # 8. Eight bronze wind chimes: four at the flying corners and four
    #    smaller bells at the mid eaves; bronze cups, clappers, gilt leaves.
    chimes = Form("WindChimes")
    for sx in (-1, 1):
        for sz in (-1, 1):
            p = roof_pt("z", sz, sx * .93, .02)
            wind_chime(chimes, p[0], p[1] - .17, p[2], 1.05)
    for sg in (-1, 1):
        p = roof_pt("z", sg, 0.0, .02)
        wind_chime(chimes, p[0], p[1] - .17, p[2], .88)
        p = roof_pt("x", sg, 0.0, .02)
        wind_chime(chimes, p[0], p[1] - .17, p[2], .88)
    chimes.make()

    save("qingxi/pavilion.blend")


if __name__ == "__main__":
    build_pavilion()
