"""给只有一张站姿的手绘人物拆出腿和手臂，用骨骼算出走路、跑步、出招的动作帧。
坐标都在 640×512 的格子里，脚底在 y=500，人物朝右。

每个人物的配置：
  hem   衣摆折线，折线以下归腿，以上归身体
  split 两腿分界线
  near / far  近侧腿与远侧腿的 髋、膝、踝
  arms  可以小幅摆动的手臂（肩、手），不切开，只做柔性变形
  hold  手不切开时，握兵器的位置
  cut   战斗人物执兵器的手臂轮廓与肩点，切下来单独转动
"""
import numpy as np
import cv2

CW, CH, BASE = 640, 512, 500

RIG = {
 'keeper': dict(hem=[(235,356),(252,345),(262,325),(298,328),(300,368),(325,362),(335,350),(362,345),(384,330),(396,350)], split=[(318,350),(322,395),(330,500)], near=[(300,300),(279,385),(272,455)], far=[(345,300),(355,380),(353,432)], arms=[((252,150),(262,300)),((385,150),(394,285))]),
 'porter': dict(hem=[(255,295),(310,307),(311,321),(332,324),(335,305),(375,305),(385,295),(405,290)], split=[(333,324),(325,390),(335,500)], near=[(305,300),(285,390),(275,455)], far=[(355,300),(362,380),(366,430)]),
 'scholar': dict(hem=[(228,380),(248,400),(262,360),(280,306),(293,303),(295,392),(340,391),(358,376),(378,385),(396,388)], split=[(325,390),(330,500)], near=[(300,300),(283,385),(277,455)], far=[(345,310),(350,385),(357,430)]),
 'chief': dict(hem=[(200,432),(264,432),(266,362),(275,343),(318,357),(321,398),(344,384),(352,362),(368,348),(400,335),(422,330),(424,370)], split=[(345,385),(355,500)], near=[(315,300),(300,395),(287,455)], far=[(370,300),(383,385),(383,440)], arms=[((290,200),(304,285))], cut=dict(poly=[(400,200),(430,200),(436,286),(413,286),(408,254),(402,250)], pivot=(404,198), hand=(420,272))),
 'scout': dict(hem=[(250,375),(262,362),(290,368),(300,378),(310,398),(320,385),(325,362),(335,330),(365,332),(370,315),(398,320)], split=[(333,350),(340,500)], near=[(300,300),(278,385),(267,455)], far=[(350,300),(362,385),(362,435)], arms=[((262,140),(273,295))], cut=dict(poly=[(362,185),(366,120),(385,115),(402,200),(405,285),(388,292),(378,250),(372,212),(362,212)], pivot=(376,135), hand=(395,274))),
 'youth': dict(hem=[(248,356),(262,345),(285,322),(302,322),(340,320),(362,305),(385,295)], split=[(322,345),(322,395),(325,500)], near=[(310,300),(285,390),(270,455)], far=[(345,300),(345,380),(350,435)], arms=[((265,150),(266,295))], cut=dict(poly=[(366,150),(376,140),(388,185),(388,215),(401,290),(382,298),(366,225),(366,200)], pivot=(372,155), hand=(390,282))),
 'raider': dict(hem=[(232,325),(240,350),(258,340),(285,352),(302,356),(304,325),(320,320),(340,332),(342,305),(370,305),(390,320),(395,320)], split=[(320,335),(312,395),(325,500)], near=[(300,300),(275,395),(262,455)], far=[(350,300),(355,375),(357,425)], arms=[((248,150),(270,300))], cut=dict(poly=[(377,152),(393,142),(404,200),(414,285),(395,295),(383,262),(376,215),(376,200)], pivot=(385,152), hand=(401,276))),
 'guard': dict(hem=[(240,345),(262,352),(270,338),(290,338),(325,345),(333,330),(340,338),(378,342),(380,340)], split=[(322,345),(320,400),(322,500)], near=[(305,300),(283,385),(273,455)], far=[(340,300),(343,385),(340,455)]),
 'thug': dict(art=1, hem=[(240,293),(285,300),(310,300),(313,318),(338,318),(340,308),(375,300),(380,295)], split=[(310,335),(310,380),(330,500)], near=[(292,285),(255,385),(240,455)], far=[(342,285),(350,385),(357,455)], cut=dict(poly=[(358,150),(368,130),(388,200),(404,290),(380,293),(362,225),(358,195)], pivot=(364,150), hand=(389,280))),
 'elder': dict(robe=1, hem=[(220,385),(235,420),(250,425),(270,432),(300,437),(345,437),(380,417),(400,410)], split=[(318,437),(330,500)], near=[(305,290),(285,395),(272,455)], far=[(345,290),(355,385),(362,440)]),
 'granny': dict(robe=1, hem=[(228,437),(250,440),(265,457),(300,463),(328,458),(334,448),(372,443)], split=[(318,455),(318,500)], near=[(300,300),(290,390),(280,465)], far=[(335,300),(345,380),(345,452)]),
 'girl': dict(robe=1, hem=[(228,425),(250,448),(262,451),(315,453),(345,452),(372,447),(386,430)], split=[(325,455),(325,500)], near=[(300,300),(292,390),(283,462)], far=[(335,300),(342,385),(350,450)]),
 'picker': dict(robe=1, hem=[(245,432),(262,445),(275,452),(300,461),(340,456),(372,450),(388,430)], split=[(327,455),(330,500)], near=[(300,300),(296,390),(293,465)], far=[(335,300),(345,385),(355,452)]),
 'escort': dict(robe=1, shank=50, hem=[(208,362),(217,400),(260,402),(283,407),(310,410),(320,410),(345,402),(370,390),(400,380)], split=[(310,410),(315,500)], near=[(295,300),(265,395),(255,455)], far=[(345,300),(355,395),(350,460)], arms=[((385,150),(396,285))]),
 'herbgirl': dict(robe=1, hem=[(220,430),(235,445),(255,450),(265,455),(320,462),(360,462),(385,455),(405,445)], split=[(310,460),(310,500)], near=[(305,300),(270,385),(245,460)], far=[(325,300),(345,385),(360,468)]),
 'doctor': dict(robe=1, twin=1, hem=[(200,440),(240,470),(260,475),(290,487),(298,470),(303,456),(330,457),(370,460),(395,445)], split=[(640,300),(640,500)], near=[(315,300),(322,390),(325,468)], far=[(325,300),(332,390),(335,462)]),
 'blade': dict(art=1, hem=[(182,368),(208,420),(225,395),(250,402),(285,402),(290,412),(308,420),(318,395),(330,398),(345,393),(370,385),(375,405)], split=[(315,400),(315,500)], near=[(300,300),(262,395),(250,460)], far=[(340,300),(350,395),(343,455)], arms=[((262,150),(292,270))], cut=dict(poly=[(356,150),(364,160),(374,205),(385,295),(368,293),(362,230),(356,200)], pivot=(361,165), hand=(377,277))),
 'xie': dict(robe=1, hold=(417, 225), hem=[(215,385),(225,410),(245,435),(275,430),(300,442),(335,447),(345,425),(370,435),(378,420),(398,418)], split=[(345,445),(350,500)], near=[(315,300),(295,400),(290,470)], far=[(345,300),(372,400),(385,465)]),
 'lady': dict(robe=1, hem=None, near=[(300,300),(300,390),(300,460)], far=[(335,300),(335,390),(335,455)]),
}

YY, XX = np.mgrid[0:CH, 0:CW].astype(np.float32)
SS = 2                                               # 正向映射的过采样
fy, fx = np.mgrid[0:CH * SS, 0:CW * SS].astype(np.float32) / SS
step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
rot = lambda a: np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])

def warp(img, fn):
    """正向变形：fn(x, y) 给出每个点的新位置。先算出反查坐标，再统一采样，线条不会断"""
    pre = img.astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255
    m = cv2.dilate((img[..., 3] > 8).astype(np.uint8), np.ones((5, 5)))
    big = cv2.resize(m, (CW * SS, CH * SS), interpolation=cv2.INTER_NEAREST) > 0
    sx, sy = fx[big], fy[big]
    if not sx.size: return pre
    dx, dy = fn(sx, sy)
    ix, iy = np.round(dx).astype(int), np.round(dy).astype(int)
    ok = (ix >= 0) & (ix < CW) & (iy >= 0) & (iy < CH); k = iy[ok] * CW + ix[ok]
    n = np.bincount(k, minlength=CW * CH).astype(np.float32)
    mx = np.bincount(k, sx[ok] + (ix[ok] - dx[ok]), CW * CH); my = np.bincount(k, sy[ok] + (iy[ok] - dy[ok]), CW * CH)
    w = n.reshape(CH, CW); mx = mx.reshape(CH, CW).astype(np.float32); my = my.reshape(CH, CW).astype(np.float32)
    # 被拉开的小缝用邻近坐标补上
    g = lambda a: cv2.GaussianBlur(a, (5, 5), 1.1)
    w2 = g(w); hole = (w == 0) & (w2 > .02)
    u = np.where(w > 0, mx / np.maximum(w, 1), np.where(hole, g(mx) / np.maximum(w2, 1e-6), -9)).astype(np.float32)
    v = np.where(w > 0, my / np.maximum(w, 1), np.where(hole, g(my) / np.maximum(w2, 1e-6), -9)).astype(np.float32)
    return cv2.remap(pre, u, v, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0).clip(0, 255)

def over(dst, src): return src + dst * (1 - src[..., 3:] / 255)

def aim(x0, y0, x1, y1):
    """小臂指向：0 朝上，顺时针（朝右）为正，单位弧度"""
    return round(float(np.arctan2(x1 - x0, y0 - y1)) % (2 * np.pi), 2)

def ik(h, a, l1, l2):
    """两节骨头够到脚踝，膝盖朝前"""
    d = a - h; L = min(np.hypot(*d), (l1 + l2) * .999); u = d / np.hypot(*d)
    c = (l1 * l1 + L * L - l2 * l2) / (2 * L); s = np.sqrt(max(l1 * l1 - c * c, 0))
    n = np.array([u[1], -u[0]]);  n = n if n[0] > 0 else -n
    return h + u * c + n * s

class Puppet:
    def __init__(self, cell, spec):
        self.s = spec; self.cell = cell; a = cell.copy()
        hx, hy = np.array(spec['hem'] or [(0, 640), (640, 640)], float).T
        line = np.interp(XX[0], hx, hy)[None, :] + 3; below = YY > line
        px, py = np.array(spec.get('split', [(0, 0), (0, 500)]), float).T
        left = XX < np.interp(YY[:, 0], py, px)[:, None]
        keep = lambda m: np.dstack([a[..., :3], np.where(m, a[..., 3], 0)]).astype(np.uint8)
        def leg(m, H, A):
            if spec.get('robe'): m = m & ((YY > A[1]) | (np.abs(XX - A[0]) < spec.get('shank', 24)))   # 裙边的残线不算腿
            # 只留最大的一块，零碎的衣角还给身体；再把衣摆遮住的那段腿向上补出来
            q = (m & (a[..., 3] > 40)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(q)
            if n > 1: q = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
            q = cv2.dilate(q, np.ones((3, 3))) > 0
            base = keep(m & q); amp = 9 if spec.get('robe') else 34; up = 13 if spec.get('robe') else 70
            d = np.clip(line + 2 - YY, 0, None); tri = amp - np.abs(d % (2 * amp) - amp)
            src = cv2.remap(base, XX, np.where(d > 0, line + 2 + tri, YY).astype(np.float32), cv2.INTER_LINEAR)
            # 补出来的部分收在大腿的宽度里，免得从胯侧露出来
            t = np.clip((YY - H[1]) / np.maximum(line - H[1], 12), 0, 1); mid = np.median(XX[m & q & (YY < line + 25)]) if (m & q & (YY < line + 25)).any() else H[0]
            r = np.hypot(XX - (H[0] + (mid - H[0]) * t), np.minimum(YY - H[1], 0)); lim = spec.get('shank', 20) if spec.get('robe') else 32 + 16 * t
            src[..., 3] = src[..., 3] * np.clip(lim - r, 0, 1); src[d > up] = 0; out = np.where((d > 0)[..., None], src, base)
            if spec.get('robe') and (m & q).any():   # 裙摆下的小腿原画没有画，按脚踝处的颜色补一段，抬脚时不会和裙子脱开
                ys = np.where((m & q).any(1))[0]; top = m & q & (YY < ys.min() + 14) & (a[..., 3] > 200); col = np.median(a[top][:, :3], 0) if top.any() else np.array([70, 60, 55])
                t2 = np.clip((YY - H[1]) / (A[1] - H[1]), 0, 1); e = 10.5 - np.abs(XX - (H[0] + (A[0] - H[0]) * t2)); sh = (e > 0) & (YY > H[1] + 40) & (YY < A[1] + 4) & (out[..., 3] < 200)
                out[sh, :3] = (col * (.52 + .3 * np.clip(e[sh] / 4, 0, 1))[:, None]).astype(np.uint8); out[sh, 3] = np.maximum(out[sh, 3], (np.clip(e[sh], 0, 1) * 255)).astype(np.uint8)
            return out, m & q
        (self.near, n1), (self.far, n2) = leg(below & left, spec['near'][0], spec['near'][2]), leg(below & ~left, spec['far'][0], spec['far'][2])
        below = n1 | n2 | (bool(spec.get('robe')) & (YY > line + 8))
        if spec.get('twin'):                         # 两脚重叠的画法：复制一只略暗的作远侧脚
            f = self.near.copy(); f[..., :3] = (f[..., :3] * .82).astype(np.uint8); self.far = warp8(f, lambda x, y: (x + 10, y - 6))
        body = ~below; self.arm = None
        n, lab, st, _ = cv2.connectedComponentsWithStats((body & (a[..., 3] > 40)).astype(np.uint8))
        for i in range(1, n):
            if st[i, 4] < 400 and st[i, 1] > 280: body &= lab != i
        if 'cut' in spec:
            m = np.zeros((CH, CW), np.uint8); cv2.fillPoly(m, [np.array(spec['cut']['poly'], np.int32)], 1); arm = (m > 0) & body
            self.arm = keep(arm); P0 = spec['cut']['pivot']; b = keep(body & ~(arm & (np.hypot(XX - P0[0], YY - P0[1]) > 17)))
            # 手臂拿开后，露出的身体边缘补一道墨线
            edge = (cv2.dilate(arm.astype(np.uint8), np.ones((7, 7))) > 0) & (b[..., 3] > 0) & (cv2.erode((b[..., 3] > 90).astype(np.uint8), np.ones((5, 5))) == 0)
            b[edge, :3] = (b[edge, :3] * .32).astype(np.uint8); self.bare = b
        self.body = keep(body); self.pelvis = None
        if not spec.get('robe') and spec['hem']:     # 两腿之间的衬里，迈开步子时衣摆底下不露空
            y1 = spec['split'][0][1] + 10; xa, xb = spec['near'][0][0] - 6, spec['far'][0][0] + 6; m = (XX > xa) & (XX < xb) & (YY > 290) & (YY < y1 - np.abs(XX - spec['split'][0][0]) * .5)
            c = np.median(a[n1 & (a[..., 3] > 200)][:, :3], 0) * .5; self.pelvis = np.dstack([np.broadcast_to(c, (CH, CW, 3)), np.where(m, 255, 0)]).astype(np.uint8)
        # 两只脚统一落到同一条地线：近侧脚底在 BASE，远侧脚因为站得靠里，略高一点。原画透视多出来的高度差用小腿补足
        self.sole = {}
        for k, im in (('near', self.near), ('far', self.far)):
            r = np.where((im[..., 3] > 128).any(1))[0]; self.sole[k] = (BASE if k == 'near' else BASE - 7) - (r.max() + 1 if len(r) else BASE)
        self.J = {k: [np.array(p, float) for p in spec[k]] for k in ('near', 'far')}
        self.cx = (self.J['near'][0][0] + self.J['far'][0][0]) / 2; self.hip = np.array([self.cx, 300.])

    def pose(self, near, far, lean=0, sway=0, spread=0, swing=0, arm=None, bob=0):
        """near/far: (脚的前后位置, 离地高度, 脚掌角度)；lean 上身前倾；arm 执兵器手臂抬起角度"""
        T = {}; drop = -bob
        R = rot(np.radians(lean))
        for k, f in (('near', near), ('far', far)):
            H, K, A = self.J[k]; off = -7 if k == 'near' else 9
            tgt = np.array([self.cx + off + f[0], A[1] + self.sole[k] - f[1]]); g = (A[1] + self.sole[k] - H[1]) / (A[1] - H[1]); l1, l2 = np.hypot(*(K - H)) * g, np.hypot(*(A - K)) * g; T[k] = (tgt, l1, l2, f[2], g)
            reach = (l1 + l2) * .985; dx = tgt[0] - H[0]; drop = max(drop, (tgt[1] - np.sqrt(max(reach ** 2 - dx * dx, 400))) - H[1])
        if not self.s['hem']: drop = -bob              # 裙子及地的人不露脚，不跟着腿下沉
        out = np.zeros((CH, CW, 4), np.float32)
        if self.pelvis is not None: out = over(out, warp(self.pelvis, lambda x, y: (x, y + drop)))
        for k, img in (('far', self.far), ('near', self.near)):
            H, K, A = self.J[k]; tgt, l1, l2, fa, g = T[k]; h2 = H + [0, drop]; k2 = ik(h2, tgt, l1, l2)
            ang = lambda p, q: np.arctan2(q[1] - p[1], q[0] - p[0])
            r1, r2, r3 = rot(ang(h2, k2) - ang(H, K)), rot(ang(k2, tgt) - ang(K, A)), rot(np.radians(fa))
            a2 = k2 + (tgt - k2) / np.hypot(*(tgt - k2)) * l2
            grow = lambda p, q: np.eye(2) + (g - 1) * np.outer(q - p, q - p) / ((q - p) @ (q - p)); r1, r2 = r1 @ grow(H, K), r2 @ grow(K, A)   # 只沿骨头方向伸长，腿不会变粗
            def leg(x, y, H=H, K=K, A=A, h2=h2, k2=k2, a2=a2):
                p = np.stack([x, y]); f = lambda r, o, n: r @ (p - o[:, None]) + n[:, None]
                w2 = step(K[1] - 20, K[1] + 20, y); w3 = step(A[1] - 5, A[1] + 9, y)
                q = f(r1, H, h2) * (1 - w2) + f(r2, K, k2) * w2; return tuple(q * (1 - w3) + f(r3, A, a2) * w3)
            out = over(out, warp(img, leg))
        def torso(x, y):
            if self.s.get('robe') or self.s['hem']:   # 下摆随步子开合摆动
                w = step(285, 470, y); x = x + w * (sway + (x - self.cx) / 70 * spread)
            for i, (S, h) in enumerate(self.s.get('arms', [])):
                if not swing: break
                S, h = np.array(S, float), np.array(h, float); d = h - S; L2 = d @ d; t = np.clip(((x - S[0]) * d[0] + (y - S[1]) * d[1]) / L2, 0, 1.12)
                dist = np.hypot(x - S[0] - t * d[0], y - S[1] - t * d[1]); w = step(46, 20, dist) * step(.05, .5, t); a = np.radians(swing * (1 if S[0] < self.cx else -1)) * w
                ux, uy = x - S[0], y - S[1]; x, y = S[0] + ux * np.cos(a) - uy * np.sin(a), S[1] + ux * np.sin(a) + uy * np.cos(a)
            w = step(330, 250, y); a = np.radians(lean) * (.35 + .65 * w if self.s['hem'] else w)
            ux, uy = x - self.hip[0], y - self.hip[1]; return self.hip[0] + ux * np.cos(a) - uy * np.sin(a), self.hip[1] + drop + ux * np.sin(a) + uy * np.cos(a)
        self.torso = torso; cut = self.arm is not None and arm is not None
        out = over(out, warp(self.bare if cut else self.body, torso))
        hand = None
        if 'cut' in self.s:
            P, h = np.array(self.s['cut']['pivot'], float), np.array(self.s['cut']['hand'], float); r = rot(-np.radians(arm or 0)); ax = (h - P) / np.hypot(*(h - P)); fat = 1 + .32 * np.clip((arm or 0) / 70, 0, 1)
            def f(x, y):                             # 抬起的手臂离观者更近，略微加粗
                q = np.stack([x - P[0], y - P[1]]); u = ax @ q; v = q - ax[:, None] * u; return torso(*(r @ (ax[:, None] * u + v * fat) + P[:, None]))
            if cut: out = over(out, warp(self.arm, f))
            q = f(np.array([h[0]]), np.array([h[1]])); hand = (float(q[0][0]) - 320, BASE - float(q[1][0])); up = f(np.array([(P[0] + h[0]) / 2]), np.array([(P[1] + h[1]) / 2])); hand += (aim(up[0][0], up[1][0], q[0][0], q[1][0]),)
        if 'hold' in self.s:                         # 手不单独活动、但握着兵器的人
            q = torso(*[np.array([float(v)]) for v in self.s['hold']]); hand = (float(q[0][0]) - 320, BASE - float(q[1][0]), 2.1)
        a = out[..., 3:]; rgb = np.where(a > 1, out[..., :3] * 255 / np.maximum(a, 1), 0)
        return np.dstack([rgb, a[..., 0]]).clip(0, 255).astype(np.uint8), hand

def warp8(img, fn):
    o = warp(img, fn); a = o[..., 3:]; return np.dstack([np.where(a > 1, o[..., :3] * 255 / np.maximum(a, 1), 0), a[..., 0]]).clip(0, 255).astype(np.uint8)

def foot(p, S, lift, stance=.58):
    """一只脚在步态周期 p 处的位置：着地段匀速后移，离地段抬脚前摆"""
    p %= 1
    if p < stance:
        t = p / stance; return S * (1 - 2 * t), 0, -14 * max(0, 1 - t * 6) + 24 * max(0, (t - .72) / .28)
    t = (p - stance) / (1 - stance); e = t * t * (3 - 2 * t); return S * (2 * e - 1), lift * np.sin(np.pi * t) ** .8, 24 + (-38) * t

def animate(cell, name, fight=False):
    """返回 帧列表、每帧持兵器的手、步长信息"""
    s = RIG[name]; P = Puppet(cell, s); robe = s.get('robe'); S = 40 if robe else 66; F, H = [], []
    def add(*a, **k): f, h = P.pose(*a, **k); F.append(f); H.append(h)
    for i in range(8):
        p = i / 8; a, b = foot(p, S, 16 if robe else 24), foot(p + .5, S, 16 if robe else 24); c = np.cos(2 * np.pi * p)
        add(a, b, lean=1.5, sway=-5 - 3 * np.sin(4 * np.pi * p), spread=(9 if robe else 5) * np.cos(4 * np.pi * p), swing=c * 9)
    meta = {'walk': [1, 8], 'wcycle': round(2 * S / .58)}
    if fight:
        S = 50 if robe else 96
        for i in range(6):
            p = i / 6; a, b = foot(p, S, 58, .38), foot(p + .5, S, 58, .38); c = np.cos(2 * np.pi * p)
            add(a, b, lean=13, sway=-10, spread=6 * np.cos(4 * np.pi * p), swing=c * 16, bob=9 * (.5 - .5 * np.cos(4 * np.pi * p)), arm=(24 - 20 * c) if 'cut' in s and not s.get('art') else None)
        bow = name == 'scout'
        add((-46, 0, 0), (34, 0, 0), lean=-7, sway=4, arm=90 if bow else 128)             # 蓄势
        add((-88, 0, 22), (76, 0, 0), lean=4 if bow else 15, sway=-14, arm=90 if bow else 84)   # 出招
        add((-34, 0, 0), (26, 6, -10), lean=-15, sway=10, arm=30)                        # 受击
        meta |= {'run': [9, 6], 'rcycle': round(2 * S / .38), 'wind': 15, 'strike': 16, 'hurt': 17}
    return F, H, meta


# ---------- 主角的正面与背面 ----------
# 原画的两张正面步子迈的是同一条腿，来回播放像一瘸一拐。这里从正面、背面站姿拆出两腿、两臂和衣摆，算出左右交替的走路和跑步
VIEW = {
 'front': dict(
    hem=[(236, 386), (258, 392), (264, 399), (285, 404), (310, 410), (316, 398), (322, 392), (334, 405), (356, 402), (376, 394)], slit=(323, 285), split=314, dir=1,
    legs=[dict(x=282, sole=498), dict(x=341, sole=486)],
    arms=[dict(poly=[(250, 116), (272, 122), (287, 150), (291, 180), (291, 207), (275, 222), (279, 262), (280, 302), (246, 302), (234, 215), (234, 180)], pivot=(266, 132), elbow=(258, 215), hand=(262, 282)),
          dict(poly=[(358, 116), (372, 122), (394, 185), (396, 292), (374, 292), (370, 252), (361, 222), (355, 203), (358, 160)], pivot=(364, 134), elbow=(377, 215), hand=(383, 266))], held=0, skirt=[[(290, 216), (283, 222), (275, 262), (267, 302), (300, 302)], [(350, 216), (364, 222), (376, 392), (345, 392)]]),
 'back': dict(
    hem=[(240, 392), (252, 396), (264, 403), (285, 414), (310, 417), (328, 411), (350, 402), (362, 398), (384, 392)], slit=(362, 285), split=315, dir=-1,
    legs=[dict(x=282, sole=494), dict(x=343, sole=498)],
    arms=[dict(poly=[(256, 116), (284, 130), (290, 185), (289, 214), (276, 224), (272, 246), (268, 262), (260, 284), (248, 264), (242, 215), (240, 185)], pivot=(272, 134), elbow=(262, 220), hand=(262, 266)),
          dict(poly=[(348, 116), (366, 122), (390, 195), (390, 240), (396, 262), (390, 294), (366, 292), (372, 258), (360, 226), (339, 212), (335, 180)], pivot=(354, 134), elbow=(373, 220), hand=(380, 276))], held=1, skirt=[[(292, 220), (277, 224), (254, 390), (300, 390)], [(345, 220), (362, 226), (383, 390), (345, 390)]]),
}

def layer(a, m): return np.dstack([a[..., :3], np.where(m, a[..., 3], 0)]).astype(np.uint8)

def slim(m, E, h, wide=16):
    """小臂和手只留轴线两侧这么宽，不带上旁边的衣摆和剑鞘"""
    E, h = np.array(E, float), np.array(h, float); d = (h - E) / np.hypot(*(h - E)); u = (XX - E[0]) * d[0] + (YY - E[1]) * d[1]; v = np.abs((XX - E[0]) * d[1] - (YY - E[1]) * d[0])
    return m & ((u < 6) | (v < wide))

def nearest(m):
    """每个点离 m 里最近的点在哪"""
    from scipy import ndimage as nd
    return nd.distance_transform_edt(~m, return_distances=False, return_indices=True)

def facing(cell, name):
    """正面或背面：走路 8 帧、跑步 8 帧。迈向镜头的脚在画面上更低、略大，远离镜头的更高、略小"""
    v = VIEW[name]; hx, hy = np.array(v['hem'], float).T; line = np.interp(XX[0], hx, hy)[None, :]; below = YY > line + 1
    legs = []
    for i, L in enumerate(v['legs']):
        m = below & ((XX < v['split']) if i == 0 else (XX >= v['split'])); g = layer(cell, m)
        # 衣摆遮住的裤腿补上去，抬脚、掀摆时不会露空
        band = m & (YY < line + 16) & (cell[..., 3] > 200); col = np.median(cell[band][:, :3], 0); w = 23 - 3 * np.clip((400 - YY) / 100, 0, 1); d = w - np.abs(XX - L['x']); up = (YY <= line + 5) & (YY > 285) & (d > 0)
        g[up, :3] = (col * (.55 + .45 * np.clip(d[up] / 5, 0, 1))[:, None]).astype(np.uint8); g[up, 3] = (np.clip(d[up], 0, 1) * 255).astype(np.uint8); legs.append(g)
    arms, body, solid = [], ~below, ~below
    for A in v['arms']:
        m = np.zeros((CH, CW), np.uint8); cv2.fillPoly(m, [np.array(A['poly'], np.int32)], 1); m = slim((m > 0) & body, A['elbow'], A['hand']); arms.append(layer(cell, m)); P = A['pivot']; solid &= ~(m & (np.hypot(XX - P[0], YY - P[1]) > 20))
    top = layer(cell, solid); under = np.zeros((CH, CW), np.uint8)
    for q in v['skirt']: cv2.fillPoly(under, [np.array(q, np.int32)], 1)
    gap = (under > 0) & body & ~solid; far = nearest(solid & (cell[..., 3] > 200) & (cell[..., :3].sum(-1) > 620)); top[gap, :3] = cell[far[0][gap], far[1][gap], :3]; rim = gap & (cv2.erode(under, np.ones((5, 5))) == 0) & (np.abs(XX - 320) > 40); top[rim, :3] = (top[rim, :3] * .35).astype(np.uint8); top[gap, 3] = 255; solid = solid | gap   # 手后面被挡住的衣摆补回来
    n, lab, st, _ = cv2.connectedComponentsWithStats((top[..., 3] > 40).astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] < 400: top[lab == i] = 0
    edge = (cv2.dilate((body & ~solid).astype(np.uint8), np.ones((5, 5))) > 0) & (top[..., 3] > 0) & (cv2.erode((top[..., 3] > 90).astype(np.uint8), np.ones((3, 3))) == 0); top[edge, :3] = (top[edge, :3] * .4).astype(np.uint8)
    lining = layer(cell, solid & (YY > 230) & (np.abs(XX - v['slit'][0]) < 34) & (YY < line - 6)); lining[..., :3] = (62, 56, 52)
    cx = 315.; F, H = [], []
    def frame(p, reach, lift, stance, bob, swing, bend, flare, lean):
        z = [];
        for k in (0, .5): x, up, _ = foot(p + k, 1, 1, stance); z.append((x, up))
        apart = abs(z[0][0] - z[1][0]) / 2; c = np.cos(2 * np.pi * p); air = bob * (1 - abs(c)) if lift > 30 else -bob * apart
        out = np.zeros((CH, CW, 4), np.float32); near = [zz[0] * v['dir'] for zz in z]
        hang = lambda x, y: (np.clip((y - 215) / 185, 0, 1.1))
        def robe(x, y):
            t = hang(x, y); side = np.where(x < v['slit'][0], 0, 1) if name == 'front' else np.clip((x - cx) / 60 + .5, 0, 1); n = near[0] * (1 - side) + near[1] * side
            dx = t * t * (-(1 - 2 * side) * flare * (.45 + .55 * np.clip(n, 0, 1)) - c * flare * .8 + np.sin(4 * np.pi * p + y / 38) * flare * .22); dy = t * t * (n * flare * .55 - flare * .3)
            r = np.radians(1.3 * c) * np.clip((400 - y) / 300, 0, 1); ux, uy = x - cx, y - 330
            return cx + ux * np.cos(r) - uy * np.sin(r) + dx, 330 + ux * np.sin(r) + uy * np.cos(r) + dy - air + lean * np.clip((215 - y) / 150, 0, 1)
        def limb(i):
            L = v['legs'][i]; dep, up = near[i], z[i][1]; sole = 499 - reach * (1 - dep) - up * lift; s = 1 + .06 * dep; short = 1 - .16 * up
            return lambda x, y: (L['x'] + (x - L['x']) * s + (cx - L['x']) * .16 * (reach / 30), sole + (y - L['sole']) * s * short)
        out = over(out, warp(lining, robe))
        for i in sorted((0, 1), key=lambda i: near[i]): out = over(out, warp(legs[i], limb(i)))
        out = over(out, warp(top, robe)); hand = None
        for i, A in enumerate(v['arms']):
            f = -z[i][0]; fwd = f * v['dir']; sgn = 1 if i == 0 else -1; P = np.array(A['pivot'], float)      # 手和同侧的脚反着摆
            r = np.radians(swing * (-f if f > 0 else -f * .8)) * -sgn * -1; ln = 1 - bend * (.55 + .45 * abs(f)) - (.06 * -fwd if fwd < 0 else 0)
            def g(x, y, r=r, ln=ln, P=P):
                ux, uy = x - P[0], (y - P[1]); uy = np.where(uy > 0, uy * ln, uy); return robe(P[0] + ux * np.cos(r) - uy * np.sin(r), P[1] + ux * np.sin(r) + uy * np.cos(r))
            out = over(out, warp(arms[i], g))
            if i == v['held']: q = g(np.array([float(A['hand'][0])]), np.array([float(A['hand'][1])])); hand = (float(q[0][0]) - 320, BASE - float(q[1][0]), 4.55 if name == 'front' else 4.0)
        a = out[..., 3:]; F.append(np.dstack([np.where(a > 1, out[..., :3] * 255 / np.maximum(a, 1), 0), a[..., 0]]).clip(0, 255).astype(np.uint8)); H.append(hand)
    for i in range(8): frame(i / 8, 19, 15, .58, 4, 6, .05, 10, 0)
    for i in range(8): frame(i / 8, 27, 42, .40, 9, 17, .24, 19, 7)
    return F, H

def bend(cell, poly, pivot, hand, angles, keep=20, wide=99):
    """把前手连袖子切下来绕关节转，得到挥兵器的中间帧"""
    m = np.zeros((CH, CW), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1); m = slim(m > 0, pivot, hand, wide); arm = layer(cell, m); P = np.array(pivot, float); near = np.hypot(XX - P[0], YY - P[1]) < keep
    base = layer(cell, ~m | near); n, lab, st, _ = cv2.connectedComponentsWithStats((base[..., 3] > 40).astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] < 400: base[lab == i] = 0
    edge = (cv2.dilate((m & ~near).astype(np.uint8), np.ones((5, 5))) > 0) & (base[..., 3] > 0) & (cv2.erode((base[..., 3] > 90).astype(np.uint8), np.ones((3, 3))) == 0); base[edge, :3] = (base[edge, :3] * .4).astype(np.uint8)
    F, H = [], []
    for deg in angles:
        r = rot(np.radians(deg)); f = lambda x, y: tuple(r @ np.stack([x - P[0], y - P[1]]) + P[:, None])
        pre = base.astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255; out = over(pre, warp(arm, f)); a = out[..., 3:]; q = f(np.array([float(hand[0])]), np.array([float(hand[1])]))
        F.append(np.dstack([np.where(a > 1, out[..., :3] * 255 / np.maximum(a, 1), 0), a[..., 0]]).clip(0, 255).astype(np.uint8)); H.append((float(q[0][0]) - 320, BASE - float(q[1][0]), aim(*P, float(q[0][0]), float(q[1][0]))))
    return F, H

ARMED = dict(robe=1, shank=26, hem=[(220, 376), (240, 398), (262, 402), (300, 402), (318, 403), (330, 402), (366, 402), (376, 400), (386, 392)], split=[(300, 400), (300, 500)], near=[(290, 300), (262, 395), (256, 455)], far=[(335, 300), (338, 395), (338, 470)])
def hero(stand, front, back, lunge):
    """主角补的帧：正面走 8、正面跑 8、背面走 8、背面跑 8、挥兵器 6、备战 1、格挡 1、持兵器走 8"""
    F, H = facing(front, 'front'); F2, H2 = facing(back, 'back')
    F3, H3 = bend(lunge, [(386, 182), (410, 171), (440, 162), (470, 162), (520, 156), (556, 162), (556, 214), (520, 216), (480, 220), (432, 234), (400, 238), (380, 216)], (390, 194), (530, 183), [-56, -38, -18, 2, 22, 42], 24)
    F4, H4 = bend(stand, [(346, 224), (384, 212), (410, 282), (406, 304), (370, 304), (360, 262)], (368, 222), (389, 277), [-38, -84], 15, 17)
    # 持兵器走路：上身保持备战的姿势，只有腿和衣摆在动，兵器不会在两只手之间跳
    x, y, a = H4[0]; RIG['hero'] = dict(ARMED, hold=(x + 320, BASE - y)); F5, H5, _ = animate(F4[0], 'hero')
    return F + F2 + F3 + F4 + F5, H + H2 + H3 + H4 + [(h[0], h[1], a) for h in H5]
