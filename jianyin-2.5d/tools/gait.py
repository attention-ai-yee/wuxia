"""主角的正面、背面和持兵器走跑。
上身直接用原画；两臂沿袖子切下来，绕肩和肘前后摆，和同侧的腿一前一后；
腿从原画里整条切下来，用髋、膝、踝三个关节算步态，藏在衣襟后面活动。头和躯干不参与变形，走起来不会晃。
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
    joints=[(322, 232), (321, 350), (329, 466)], ground=(306, 450), hips=[(-5, 3), (7, -5)], way=(1, .46), turn=12, aim=4.55,
    arms=[dict(poly=[(262, 140), (286, 158), (288, 172), (283, 188), (279, 197), (272, 209), (264, 218), (264, 250), (262, 292), (222, 292), (224, 200), (238, 160)], joints=[(272, 138), (246, 204), (243, 270)], leg=1, over=1, grip=1),
          dict(poly=[(386, 136), (364, 150), (361, 180), (363, 204), (376, 224), (386, 230), (388, 274), (418, 274), (418, 190), (400, 150)], joints=[(369, 138), (396, 210), (401, 254)], leg=0, over=0, rest=-7)]),
 'back': dict(
    leg=[(283, 406), (282, 418), (281, 440), (277, 455), (269, 475), (268, 502), (324, 502), (324, 478), (305, 462), (306, 440), (314, 424), (318, 408)],
    drop=[[(357, 280), (346, 310), (330, 350), (320, 384), (309, 397), (276, 388), (274, 420), (340, 425), (342, 445), (390, 445), (390, 392), (362, 392), (357, 366), (353, 340), (358, 318)]],
    lining=[(358, 272), (338, 326), (322, 366), (312, 392), (345, 384), (362, 362), (360, 320)],
    joints=[(322, 232), (308, 350), (291, 464)], thigh=(-13, 5), ground=(311, 452), hips=[(-4, -4), (7, 3)], way=(1, -.42), turn=-20, aim=4.0,
    arms=[dict(poly=[(266, 138), (283, 152), (289, 172), (285, 196), (277, 212), (268, 222), (266, 258), (262, 274), (256, 287), (232, 287), (234, 200), (250, 155)], joints=[(275, 138), (252, 210), (253, 268)], leg=1, over=0),
          dict(poly=[(364, 126), (343, 148), (344, 172), (355, 196), (360, 206), (362, 228), (380, 234), (392, 268), (424, 270), (424, 225), (402, 192), (386, 145)], joints=[(365, 136), (384, 208), (405, 252)], leg=0, over=1, grip=1, rest=-9)]),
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

def sleeves(cell, v):
    """把两条手臂切成单独的图层，返回 (去掉手臂的画, 手臂图层)"""
    m = np.zeros((CH, CW), bool); L = []
    for a in v['arms']: q = area(a['poly']); L.append(layer(cell, q)); m |= q
    rest = layer(cell, ~m); n, lab, st, _ = cv2.connectedComponentsWithStats((rest[..., 3] > 40).astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] < 300: rest[lab == i] = 0
    # 手臂摆开后露出的身侧补一道墨线
    edge = (cv2.dilate(m.astype(np.uint8), np.ones((7, 7))) > 0) & (rest[..., 3] > 0) & (cv2.erode((rest[..., 3] > 90).astype(np.uint8), np.ones((4, 4))) == 0) & (YY > 168); rest[edge, :3] = (rest[edge, :3] * .4).astype(np.uint8)
    return rest, L

def reach_arm(a, swing, flex):
    """swing 整条手臂绕肩转的角度，往前为正；flex 肘弯。肩头不动，往下渐渐跟上，袖子不会裂开"""
    S, E, W = [np.array(p, float) for p in a['joints']]; d = E - S; r1, r2 = rot(-np.radians(swing)), rot(-np.radians(swing + flex)); e2 = S + r1 @ d
    def move(x, y):
        q = np.stack([x, y]); t = ((x - S[0]) * d[0] + (y - S[1]) * d[1]) / (d @ d); w = step(.02, .5, t); k = step(.82, 1.12, t)
        up = r1 @ (q - S[:, None]) + S[:, None]; low = r2 @ (q - E[:, None]) + e2[:, None]; z = up * (1 - k) + low * k; return tuple(q * (1 - w) + z * w)
    return move

def cycle(view, top, lining, leg, n, reach, lift, stance, bob=0, lean=0, drift=3, arms=(), swing=0, flex=(0, 0)):
    """n 帧一个循环：第 0 帧近侧脚在前着地，半个循环后换另一只"""
    v = VIEW[view]; H, K, A = [np.array(p, float) for p in v['joints']]; way = np.array(v['way'], float); l1, l2 = np.hypot(*(K - H)), np.hypot(*(A - K)); F, L = [], []
    dim = leg.copy(); dim[..., :3] = (dim[..., :3] * .74).astype(np.uint8); ang = lambda p, q: np.arctan2(q[1] - p[1], q[0] - p[0]); W = rot(np.radians(lean))
    for i in range(n):
        p = i / n; rise = -bob * (.5 - .5 * np.cos(2 * P2 * p)); out = np.zeros((CH, CW, 4), np.float32)
        def body(x, y):
            w = step(300, 235, y); t = np.clip((y - 250) / 150, 0, 1) ** 2; ux, uy = x - H[0], y - 235
            qx, qy = W @ np.stack([ux, uy]); return x + (H[0] + qx - x) * w + t * drift * np.sin(2 * P2 * p - .35 + y / 58), y + (235 + qy - y) * w + rise
        # 手臂与同侧的腿错开半个循环，肘弯略滞后一拍更柔顺；flex 是往后、往前摆到头时的肘弯
        pose = []
        for a in v.get('arms', ()): c = -np.cos(P2 * (p + a['leg'] * .5)); ce = -np.cos(P2 * (p + a['leg'] * .5) - .28); pose.append((swing * c + a.get('rest', 0), flex[0] + (flex[1] - flex[0]) * (.5 + .5 * ce)))
        moves = [(lambda f: lambda x, y: body(*f(x, y)))(reach_arm(a, *q)) for a, q in zip(v.get('arms', ()), pose)]
        for a, im, f in zip(v.get('arms', ()), arms, moves):
            if not a['over']: out = over(out, warp(im, f))
        out = over(out, warp(lining, body))
        for k in (1, 0):
            f = foot(p + k * .5, 1, lift, stance); off = np.array(v['hips'][k], float); h2 = H + off + [0, rise]; tgt = np.array(v['ground'], float) + off + way * f[0] * reach - [0, f[1]]
            far = np.hypot(*(tgt - h2)); s = far / ((l1 + l2) * (.992 - .075 * min(f[1] / 20, 1))); k2 = ik(h2, tgt, l1 * s, l2 * s); r1, r2 = rot(ang(h2, k2) - ang(H, K)), rot(ang(k2, tgt) - ang(K, A)); r3 = rot(np.radians(np.clip(f[2], -14, 22) + v['turn']))
            def move(x, y):
                q = np.stack([x, y]); g = lambda r, o, c: r @ (q - o[:, None]) + c[:, None]; w2, w3 = step(K[1] - 28, K[1] + 28, y), step(A[1] - 14, A[1] + 6, y)
                z = g(r1, H, h2) * (1 - w2) + g(r2, K, k2) * w2; return tuple(z * (1 - w3) + g(r3, A, tgt) * w3)
            out = over(out, warp(leg if k == 0 else dim, move))
        out = over(out, warp(top, body))
        for a, im, f in zip(v.get('arms', ()), arms, moves):
            if a['over']: out = over(out, warp(im, f))
        F.append(plain(out))
        for a, q, f in zip(v.get('arms', ()), pose, moves):
            if a.get('grip'): h = f(*[np.array([float(c)]) for c in a['joints'][2]]); L.append((float(h[0][0]) - 320, BASE - float(h[1][0]), round(v['aim'] - np.radians(sum(q)), 2)))
        if 'arms' not in v: L.append(None)
    return F, L

def hero(front, back, ready):
    """front、back 是迈步原画，取第一张；ready 是持兵器的站姿"""
    F, H = [], []; whole = limb(front[0], VIEW['front'])
    for name, art in (('front', front), ('back', back)):
        v = VIEW[name]; a, lin = trunk(art[0], v); leg = whole
        if 'thigh' in v:                              # 背面原画只露出靴子，大腿用正面那条，在裤脚处接上
            dx, dy = v['thigh']; cuff = np.interp(XX[0], [295, 304, 318, 338, 347], [419, 412, 401, 402, 400]); up = cv2.warpAffine(layer(whole, YY < cuff), np.float32([[1, 0, dx], [0, 1, dy]]), (CW, CH)); low = layer(art[0], area(v['leg'])); leg = plain(over(premul(low), premul(up)))
        rest, arms = sleeves(a, v)
        for args, sw in (((8, 31, 20, .6, 2, 0, 3), dict(swing=17, flex=(4, 20))), ((8, 44, 44, .42, 6, 5, 5), dict(swing=25, flex=(22, 52)))):
            f, h = cycle(name, rest, lin, leg, *args, arms=arms, **sw); F += f; H += h
    v = VIEW['armed']; a, lin = trunk(ready, v); leg = limb(ready, v)
    f, _ = cycle('armed', a, lin, leg, 12, 50, 22, .6, 1.5, 0, 4)
    return F, H, f
