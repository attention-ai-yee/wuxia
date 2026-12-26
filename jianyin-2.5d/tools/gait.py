"""主角的正面、背面和持兵器走跑。
原画的迈步姿势自带自然的肩、臂和衣褶，所以上身直接用原画，两张迈步原画正好是左右摆臂的两头，中间帧在两张之间过渡；
腿从原画里整条切下来，用髋、膝、踝三个关节算步态，藏在衣襟后面活动。肩和头不参与变形，走起来不会晃。
"""
import numpy as np
import cv2
from rig import CH, CW, BASE, XX, YY, foot, ik, layer, over, rot, step, warp

P2 = 2 * np.pi

VIEW = {
 # way 是脚往前迈在画面上的方向：正面朝右下，背面朝右上；turn 是把原画的脚掌转到放平的角度
 'front': dict(
    leg=[(325, 254), (311, 285), (300, 304), (290, 318), (290, 380), (288, 402), (300, 417), (305, 414), (308, 430), (314, 455), (317, 470), (316, 502), (368, 502), (368, 462), (346, 455), (343, 440), (342, 412), (348, 398), (346, 385), (341, 375), (339, 350), (336, 320), (334, 300), (333, 280)],
    drop=[[(293, 332), (278, 356), (280, 376), (270, 400), (257, 415), (262, 440), (268, 460), (303, 462), (303, 425), (293, 400)], [(332, 262), (338, 290), (342, 330), (341, 377), (334, 377), (326, 300), (322, 264)]],
    lining=[(324, 256), (290, 318), (272, 352), (276, 372), (310, 382), (344, 372), (343, 320), (336, 285)],
    joints=[(322, 232), (321, 350), (329, 466)], ground=(306, 450), hips=[(-5, 3), (7, -5)], way=(1, .46), turn=12, hand=(242, 276), aim=4.55),
 'back': dict(
    leg=[(283, 406), (282, 418), (281, 440), (277, 455), (269, 475), (268, 502), (324, 502), (324, 478), (305, 462), (306, 440), (314, 424), (318, 408)],
    drop=[[(357, 280), (346, 310), (330, 350), (320, 384), (309, 397), (276, 388), (274, 420), (340, 425), (342, 445), (390, 445), (390, 392), (362, 392), (357, 366), (353, 340), (358, 318)]],
    lining=[(358, 272), (338, 326), (322, 366), (312, 392), (345, 384), (362, 362), (360, 320)],
    joints=[(322, 232), (308, 350), (291, 464)], thigh=(-13, 5), ground=(311, 452), hips=[(-4, -4), (7, 3)], way=(1, -.42), turn=-20, hand=(388, 252), aim=4.0),
 'armed': dict(
    leg=[(349, 256), (341, 300), (330, 350), (320, 392), (312, 408), (319, 418), (322, 450), (322, 502), (392, 502), (392, 470), (356, 456), (354, 422), (361, 402), (362, 380), (362, 330), (356, 285)],
    drop=[[(238, 402), (262, 407), (300, 405), (312, 410), (312, 500), (230, 500)]],
    lining=[(350, 252), (338, 310), (322, 372), (316, 402), (345, 402), (372, 392), (365, 330), (357, 285)],
    joints=[(338, 236), (342, 356), (338, 468)], ground=(322, 466), hips=[(-12, 3), (1, -4)], way=(1, 0), turn=0, wide=9),
}

def area(poly):
    m = np.zeros((CH, CW), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1); return m > 0

def premul(a):
    f = a.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; return f

def plain(f):
    a = f[..., 3:]; return np.dstack([np.where(a > 1, f[..., :3] * 255 / np.maximum(a, 1), 0), a[..., 0]]).clip(0, 255).astype(np.uint8)

def limb(cell, v):
    """整条腿；大腿往上补到腰带下面，抬腿时不会露出断口"""
    leg = layer(cell, area(v['leg'])); H, K, _ = v['joints']; yy = np.where((leg[..., 3] > 200).sum(1) > 16)[0]; top = yy.min() + 6
    row = leg[top:top + 40]; col = np.median(row[row[..., 3] > 200][:, :3], 0); mid = np.median(XX[top:top + 14][leg[top:top + 14, :, 3] > 200])
    t = np.clip((YY - H[1]) / max(top - H[1], 1), 0, 1); d = v.get('wide', 19) + 3 * t - np.abs(XX - (H[0] + (mid - H[0]) * t)); m = (YY > H[1] - 12) & (YY < top + 8) & (d > 0) & (leg[..., 3] < 200)
    leg[m, :3] = (col * (.5 + .5 * np.clip(d[m] / 5, 0, 1))[:, None]).astype(np.uint8); leg[m, 3] = (np.clip(d[m], 0, 1) * 255).astype(np.uint8)
    return leg

def trunk(cell, v):
    """去掉两腿的上身；衣襟开口里补上衣服的内衬"""
    out = layer(cell, ~area(v['leg']) & ~np.any([area(p) for p in v['drop']], 0)); n, lab, st, _ = cv2.connectedComponentsWithStats((out[..., 3] > 40).astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] < 300: out[lab == i] = 0
    m = area(v['lining']); lin = np.zeros_like(out); shade = 1 - .55 * np.clip((345 - YY) / 90, 0, 1); lin[..., :3] = (np.array([172, 161, 146]) * shade[..., None]).astype(np.uint8); lin[..., 3] = m * 255
    rim = m & (cv2.erode(m.astype(np.uint8), np.ones((3, 3))) == 0); lin[rim, :3] = 45
    return out, cv2.GaussianBlur(lin, (3, 3), 0)

def between(a, b):
    """两张上身原画之间的过渡：先对齐，再按光流各走一段后叠化"""
    pa, pb = premul(a), premul(b); g = lambda p: cv2.cvtColor((p[..., :3] + (255 - p[..., 3:]) * [.2, .7, .3]).clip(0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
    F = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); F.setFinestScale(0); fl = [cv2.GaussianBlur(F.calc(g(p), g(q), None), (0, 0), 3) for p, q in ((pa, pb), (pb, pa))]
    pull = lambda p, f, t: cv2.remap(p, (XX - f[..., 0] * t).astype(np.float32), (YY - f[..., 1] * t).astype(np.float32), cv2.INTER_CUBIC).clip(0, 255)
    def at(t):
        w = step(.5, .75, np.float32(t)); return pull(pa, fl[0], t) * (1 - w) + pull(pb, fl[1], 1 - t) * w
    return at

def cycle(view, top, lining, leg, n, reach, lift, stance, bob=0, lean=0, drift=3):
    """n 帧一个循环：第 0 帧近侧脚在前着地，半个循环后换另一只"""
    v = VIEW[view]; H, K, A = [np.array(p, float) for p in v['joints']]; way = np.array(v['way'], float); l1, l2 = np.hypot(*(K - H)), np.hypot(*(A - K)); F, L = [], []
    dim = leg.copy(); dim[..., :3] = (dim[..., :3] * .74).astype(np.uint8); ang = lambda p, q: np.arctan2(q[1] - p[1], q[0] - p[0]); W = rot(np.radians(lean))
    for i in range(n):
        p = i / n; rise = -bob * (.5 - .5 * np.cos(2 * P2 * p)); out = np.zeros((CH, CW, 4), np.float32)
        def body(x, y):
            w = step(300, 235, y); t = np.clip((y - 250) / 150, 0, 1) ** 2; ux, uy = x - H[0], y - 235
            qx, qy = W @ np.stack([ux, uy]); return x + (H[0] + qx - x) * w + t * drift * np.sin(2 * P2 * p + y / 60), y + (235 + qy - y) * w + rise
        out = over(out, warp(lining, body))
        for k in (1, 0):
            f = foot(p + k * .5, 1, lift, stance); off = np.array(v['hips'][k], float); h2 = H + off + [0, rise]; tgt = np.array(v['ground'], float) + off + way * f[0] * reach - [0, f[1]]
            far = np.hypot(*(tgt - h2)); s = far / ((l1 + l2) * (.992 - .075 * min(f[1] / 20, 1))); k2 = ik(h2, tgt, l1 * s, l2 * s); r1, r2 = rot(ang(h2, k2) - ang(H, K)), rot(ang(k2, tgt) - ang(K, A)); r3 = rot(np.radians(np.clip(f[2], -14, 22) + v['turn']))
            def move(x, y):
                q = np.stack([x, y]); g = lambda r, o, c: r @ (q - o[:, None]) + c[:, None]; w2, w3 = step(K[1] - 28, K[1] + 28, y), step(A[1] - 14, A[1] + 6, y)
                z = g(r1, H, h2) * (1 - w2) + g(r2, K, k2) * w2; return tuple(z * (1 - w3) + g(r3, A, tgt) * w3)
            out = over(out, warp(leg if k == 0 else dim, move))
        out = over(out, warp(plain(top(.5 - .5 * np.cos(P2 * p))), body)); F.append(plain(out))
        if 'hand' in v: q = body(*[np.array([float(c)]) for c in v['hand']]); L.append((float(q[0][0]) - 320, BASE - float(q[1][0]), v['aim']))
        else: L.append(None)
    return F, L

def hero(front, back, ready):
    """front、back 各是两张迈步原画；ready 是持兵器的站姿"""
    F, H = [], []; whole = limb(front[0], VIEW['front'])
    for name, art in (('front', front), ('back', back)):
        v = VIEW[name]; a, lin = trunk(art[0], v); leg = whole
        if 'thigh' in v:                              # 背面原画只露出靴子，大腿用正面那条，在裤脚处接上
            dx, dy = v['thigh']; cuff = np.interp(XX[0], [295, 304, 318, 338, 347], [419, 412, 401, 402, 400]); up = cv2.warpAffine(layer(whole, YY < cuff), np.float32([[1, 0, dx], [0, 1, dy]]), (CW, CH)); low = layer(art[0], area(v['leg'])); leg = plain(over(premul(low), premul(up)))
        # 第二张只取腰带以上和两臂，衣摆始终用第一张，免得来回跳
        b = art[1]; m = cv2.GaussianBlur(np.where(YY < 236, 1., 0.).astype(np.float32), (0, 0), 5)[..., None]; at = between(layer(art[0], YY < 300), layer(b, YY < 300)); base = premul(a)
        side_ = cv2.GaussianBlur(((np.abs(XX - 318) > np.interp(YY, [236, 300], [44, 62])) & (YY < 300)).astype(np.float32), (0, 0), 2)[..., None]; w = np.maximum(m, side_)
        top = lambda t, at=at, base=base, w=w: at(t) * w + base * (1 - w)
        for args in ((8, 31, 20, .6, 2, 0, 3), (8, 44, 44, .42, 6, 5, 5)):
            f, h = cycle(name, top, lin, leg, *args); F += f; H += h
    v = VIEW['armed']; a, lin = trunk(ready, v); leg = limb(ready, v); base = premul(a)
    f, _ = cycle('armed', lambda t: base, lin, leg, 8, 50, 22, .6, 2, 0, 4)
    return F, H, f
