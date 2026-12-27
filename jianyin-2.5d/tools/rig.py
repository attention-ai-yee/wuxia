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
 'chief': dict(hem=[(200,432),(264,432),(266,362),(275,343),(318,357),(321,398),(344,384),(352,362),(368,348),(400,335),(422,330),(424,370)], split=[(345,385),(355,500)], near=[(315,300),(300,395),(287,455)], far=[(370,300),(383,385),(383,440)], arms=[((290,200),(304,285))], cut=dict(poly=[(400,200),(430,200),(436,286),(415,286),(409,254),(402,250)], pivot=(404,198), hand=(420,272))),
 'scout': dict(hem=[(250,375),(262,362),(290,368),(300,378),(310,398),(320,385),(325,362),(335,330),(365,332),(370,315),(398,320)], split=[(333,350),(340,500)], near=[(300,300),(278,385),(267,455)], far=[(350,300),(362,385),(362,435)], arms=[((262,140),(273,295))], cut=dict(poly=[(362,185),(366,120),(385,115),(402,200),(405,285),(391,290),(384,266),(379,248),(372,212),(362,212)], pivot=(376,135), hand=(395,274))),
 'youth': dict(hem=[(248,356),(262,345),(285,322),(302,322),(340,320),(362,305),(385,295)], split=[(322,345),(322,395),(325,500)], near=[(310,300),(285,390),(270,455)], far=[(345,300),(345,380),(350,435)], arms=[((265,150),(266,295))], cut=dict(poly=[(366,150),(376,140),(388,185),(388,215),(401,284),(393,296),(384,292),(379,270),(377,258),(366,225),(366,200)], pivot=(372,155), hand=(390,282))),
 'raider': dict(hem=[(232,325),(240,350),(258,340),(285,352),(302,356),(304,325),(320,320),(340,332),(342,305),(370,305),(390,320),(395,320)], split=[(320,335),(312,395),(325,500)], near=[(300,300),(275,395),(262,455)], far=[(350,300),(355,375),(357,425)], arms=[((248,150),(270,300))], cut=dict(poly=[(377,152),(393,142),(404,200),(414,280),(405,291),(395,292),(389,280),(385,262),(376,215),(376,200)], pivot=(385,152), hand=(401,276))),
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
            # 手臂贴着身体的一侧原画没有勾线，抬起来时补上；再量出每一段的粗细，肩头被衣服遮住的部分才能按肘部补足
            rim = arm & (cv2.erode((self.arm[..., 3] > 90).astype(np.uint8), np.ones((3, 3))) == 0) & (cv2.dilate((body & ~arm & (a[..., 3] > 90)).astype(np.uint8), np.ones((5, 5))) > 0)
            self.arm[rim, :3] = (self.arm[rim, :3] * .38).astype(np.uint8)
            P1, h1 = np.array(P0, float), np.array(spec['cut']['hand'], float); L = np.hypot(*(h1 - P1)); ax = (h1 - P1) / L; on = self.arm[..., 3] > 90
            u = (XX[on] - P1[0]) * ax[0] + (YY[on] - P1[1]) * ax[1]; v = (YY[on] - P1[1]) * ax[0] - (XX[on] - P1[0]) * ax[1]; self.us = np.arange(-10, L + 30, 5.)
            near_u = [v[np.abs(u - q) < 5] for q in self.us]; lo = np.array([np.percentile(q, 3) if len(q) > 5 else np.nan for q in near_u]); hi = np.array([np.percentile(q, 97) if len(q) > 5 else np.nan for q in near_u])
            ok = ~np.isnan(lo); lo, hi = np.interp(self.us, self.us[ok], lo[ok]), np.interp(self.us, self.us[ok], hi[ok]); self.mid = (lo + hi) / 2
            wide = np.interp(self.us, self.us, hi - lo); full = wide[(self.us > L * .3) & (self.us < L * .55)].max(); up = step(L * .55, L * .3, self.us)
            self.grow = 1 + (np.clip(full * .92 / np.maximum(wide, 4), 1, 3) - 1) * up
        self.body = keep(body); self.pelvis = None
        if not spec.get('robe') and spec['hem']:     # 两腿之间的衬里，迈开步子时衣摆底下不露空
            y1 = spec['split'][0][1] - 2; xa, xb = spec['near'][0][0] - 6, spec['far'][0][0] + 6; m = (XX > xa) & (XX < xb) & (YY > 290) & (YY < y1 - np.abs(XX - spec['split'][0][0]) * .5)
            c = np.median(a[n1 & (a[..., 3] > 200)][:, :3], 0) * .72; self.pelvis = np.dstack([np.broadcast_to(c, (CH, CW, 3)), np.where(m, 255, 0)]).astype(np.uint8)
        # 两只脚统一落到同一条地线：近侧脚底在 BASE，远侧脚因为站得靠里，略高一点。原画透视多出来的高度差用小腿补足
        self.sole = {}
        for k, im in (('near', self.near), ('far', self.far)):
            r = np.where((im[..., 3] > 128).any(1))[0]; self.sole[k] = (BASE if k == 'near' else BASE - 7) - (r.max() + 1 if len(r) else BASE)
        self.J = {k: [np.array(p, float) for p in spec[k]] for k in ('near', 'far')}
        self.cx = (self.J['near'][0][0] + self.J['far'][0][0]) / 2; self.hip = np.array([self.cx, 300.])

    def pose(self, near, far, lean=0, sway=0, spread=0, swing=0, arm=None, bob=0, level=False):
        """near/far: (脚的前后位置, 离地高度, 脚掌角度)；lean 上身前倾；arm 执兵器手臂抬起角度；level 走路时上身不随腿起伏，长短差由腿自己补"""
        T = {}; drop = -bob
        R = rot(np.radians(lean))
        for k, f in (('near', near), ('far', far)):
            H, K, A = self.J[k]; off = -7 if k == 'near' else 9
            pad = abs(f[2]) * .22 if f[1] == 0 else 0   # 着地旋转脚掌时微抬踝点，避免鞋尖鞋跟扎进地面
            tgt = np.array([self.cx + off + f[0], A[1] + self.sole[k] - f[1] - pad]); g = (A[1] + self.sole[k] - H[1]) / (A[1] - H[1]); l1, l2 = np.hypot(*(K - H)) * g, np.hypot(*(A - K)) * g; T[k] = (tgt, l1, l2, f[2], g)
            if level:
                k2 = np.hypot(*(tgt - H)) / ((l1 + l2) * (.99 - .06 * min(f[1] / 20, 1))); T[k] = (tgt, l1 * k2, l2 * k2, f[2], g * k2); continue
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
                q = np.stack([x - P[0], y - P[1]]); u = ax @ q; v = q[1] * ax[0] - q[0] * ax[1]
                if cut:                              # 上臂补足粗细，中线也收直，不从肩头斜着戳出来
                    lift = np.clip(((arm or 0) - 20) / 40, 0, 1); c = np.interp(u, self.us, self.mid); v = c * (1 - .5 * lift) + (v - c) * (1 + (np.interp(u, self.us, self.grow) - 1) * lift)
                v = np.array([[-ax[1]], [ax[0]]]) * v; return torso(*(r @ (ax[:, None] * u + v * fat) + P[:, None]))
            if cut: out = over(out, warp(self.arm, f))
            q = f(np.array([h[0]]), np.array([h[1]])); hand = (float(q[0][0]) - 320, BASE - float(q[1][0])); up = f(np.array([(P[0] + h[0]) / 2]), np.array([(P[1] + h[1]) / 2])); hand += (aim(up[0][0], up[1][0], q[0][0], q[1][0]),)
        if 'hold' in self.s:                         # 手不单独活动、但握着兵器的人
            q = torso(*[np.array([float(v)]) for v in self.s['hold']]); hand = (float(q[0][0]) - 320, BASE - float(q[1][0]), 2.1)
        a = out[..., 3:]; rgb = np.where(a > 1, out[..., :3] * 255 / np.maximum(a, 1), 0)
        return np.dstack([rgb, a[..., 0]]).clip(0, 255).astype(np.uint8), hand

def warp8(img, fn):
    o = warp(img, fn); a = o[..., 3:]; return np.dstack([np.where(a > 1, o[..., :3] * 255 / np.maximum(a, 1), 0), a[..., 0]]).clip(0, 255).astype(np.uint8)

def foot(p, S, lift, stance=.58):
    """一只脚在步态周期 p 处的位置：着地段匀速后移，离地段抬脚前摆（控住脚掌角度防鞋尖陷地）"""
    p %= 1
    if p < stance:
        t = p / stance; return S * (1 - 2 * t), 0, -9 * max(0, 1 - t * 6) + 14 * max(0, (t - .74) / .26)
    t = (p - stance) / (1 - stance); e = t * t * (3 - 2 * t); return S * (2 * e - 1), lift * np.sin(np.pi * t) ** .8, 14 + (-23) * t

def animate(cell, name, fight=False):
    """返回 帧列表、每帧持兵器的手、步长信息。走路 12 帧、跑步 10 帧、出招多帧连贯"""
    s = RIG[name]; P = Puppet(cell, s); robe = s.get('robe'); S = 40 if robe else 66; F, H = [], []
    def add(*a, **k): f, h = P.pose(*a, **k); F.append(f); H.append(h)
    for i in range(12):
        p = i / 12; a, b = foot(p, S, 16 if robe else 24), foot(p + .5, S, 16 if robe else 24); c = np.cos(2 * np.pi * p - .22)
        add(a, b, lean=1.5, sway=-4 - 1.8 * np.sin(4 * np.pi * p - .35), spread=3 * np.cos(4 * np.pi * p), swing=c * 7, level=True)
    meta = {'walk': [1, 12], 'wcycle': round(2 * S / .58)}
    if fight:
        S = 50 if robe else 96
        for i in range(10):
            p = i / 10; a, b = foot(p, S, 56, .38), foot(p + .5, S, 56, .38); c = np.cos(2 * np.pi * p - .25)
            add(a, b, lean=8, sway=-9.5 - 2.0 * np.sin(4 * np.pi * p - .4), spread=6 * np.cos(4 * np.pi * p), swing=c * 10, bob=8 * (.5 - .5 * np.cos(4 * np.pi * p)), arm=(24 - 22 * c) if 'cut' in s and not s.get('art') else None)
        bow = name == 'scout'
        # 蓄势 3 帧：逐步后蓄抬臂
        if bow:
            add((-20, 0, 0), (20, 0, 0), lean=-2, sway=1, arm=42)
            add((-34, 0, 0), (28, 0, 0), lean=-4.5, sway=2.5, arm=70)
            add((-46, 0, 0), (34, 0, 0), lean=-7, sway=4, arm=90)
        else:
            add((-18, 0, 0), (16, 0, 0), lean=-2, sway=1, arm=52)
            add((-34, 0, 0), (26, 0, 0), lean=-5, sway=2.5, arm=94)
            add((-46, 0, 0), (34, 0, 0), lean=-8, sway=4, arm=128)
        # 出招 3 帧：发力前冲 → 充分伸展 → 收势回稳
        if bow:
            add((-62, 0, 10), (50, 0, 0), lean=2, sway=-6, arm=94)
            add((-82, 0, 18), (68, 0, 0), lean=4, sway=-12, arm=90)
            add((-56, 0, 8), (44, 0, 0), lean=1, sway=-5, arm=76)
        else:
            add((-64, 0, 12), (52, 0, 0), lean=8, sway=-7, arm=108)
            add((-84, 0, 20), (70, 0, 0), lean=14, sway=-13, arm=82)
            add((-56, 0, 8), (44, 0, 0), lean=7, sway=-6, arm=62)
        # 受击 2 帧：后仰 → 稳住重心
        add((-34, 0, 0), (26, 4, -8), lean=-14, sway=10, arm=30)
        add((-20, 0, 0), (16, 0, -4), lean=-7, sway=4, arm=22)
        meta |= {'run': [13, 10], 'rcycle': round(2 * S / .38), 'wind': [23, 3], 'strike': [26, 3], 'hurt': [29, 2]}
    return F, H, meta


def depth_run(cell, name):
    """只有侧身原画的敌人纵向追击时，缩短横向步幅，保留抬腿、摆臂和衣摆开合。"""
    s = RIG[name]
    puppet = Puppet(cell, s)
    stride = 26 if s.get('robe') else 46
    frames, hands = [], []
    for i in range(8):
        p = i / 8
        c = np.cos(2 * np.pi * p - .25)
        wave = np.cos(4 * np.pi * p)
        arm = 24 - 22 * c if 'cut' in s and not s.get('art') else None
        frame, hand = puppet.pose(
            foot(p, stride, 44, .42), foot(p + .5, stride, 44, .42),
            sway=3 * np.sin(2 * np.pi * p), spread=5 * wave,
            swing=10 * c, bob=4 * (1 - wave), arm=arm)
        frames.append(frame)
        hands.append(hand)
    return frames, hands


def layer(a, m): return np.dstack([a[..., :3], np.where(m, a[..., 3], 0)]).astype(np.uint8)

def slim(m, E, h, wide=16):
    """小臂和手只留轴线两侧这么宽，不带上旁边的衣摆和剑鞘"""
    E, h = np.array(E, float), np.array(h, float); d = (h - E) / np.hypot(*(h - E)); u = (XX - E[0]) * d[0] + (YY - E[1]) * d[1]; v = np.abs((XX - E[0]) * d[1] - (YY - E[1]) * d[0])
    return m & ((u < 6) | (v < wide))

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

def hero_swing(cell, poly, pivot, hand, angles, leans, sways, keep=24, wide=99):
    """主角挥兵器 10 帧：手臂旋转同时耦合轻度躯干蓄势/前送与下摆随动，脚底钉死不离地"""
    m = np.zeros((CH, CW), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 1); m = slim(m > 0, pivot, hand, wide); arm = layer(cell, m); P = np.array(pivot, float); near = np.hypot(XX - P[0], YY - P[1]) < keep
    base = layer(cell, ~m | near); n, lab, st, _ = cv2.connectedComponentsWithStats((base[..., 3] > 40).astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] < 400: base[lab == i] = 0
    edge = (cv2.dilate((m & ~near).astype(np.uint8), np.ones((5, 5))) > 0) & (base[..., 3] > 0) & (cv2.erode((base[..., 3] > 90).astype(np.uint8), np.ones((3, 3))) == 0); base[edge, :3] = (base[edge, :3] * .4).astype(np.uint8)
    hip = np.array([320., 325.]); F, H = [], []
    for deg, ld, sw in zip(angles, leans, sways):
        r = rot(np.radians(deg)); la = np.radians(ld)
        def torso(x, y, la=la, sw=sw):
            wt = step(340, 210, y); a = la * wt
            ux, uy = x - hip[0], y - hip[1]
            tx = hip[0] + ux * np.cos(a) - uy * np.sin(a)
            ty = hip[1] + ux * np.sin(a) + uy * np.cos(a)
            hw = np.sin(np.clip((y - 290) / 170, 0, 1) * np.pi)
            return tx + sw * hw, ty
        def f(x, y, r=r, torso=torso):
            ax, ay = r @ np.stack([x - P[0], y - P[1]]) + P[:, None]
            return torso(ax, ay)
        pre = base.astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255
        out = over(warp(base, torso), warp(arm, f)); a = out[..., 3:]
        p2 = torso(np.array([float(P[0])]), np.array([float(P[1])]))
        q2 = f(np.array([float(hand[0])]), np.array([float(hand[1])]))
        F.append(np.dstack([np.where(a > 1, out[..., :3] * 255 / np.maximum(a, 1), 0), a[..., 0]]).clip(0, 255).astype(np.uint8))
        H.append((float(q2[0][0]) - 320, BASE - float(q2[1][0]), aim(float(p2[0][0]), float(p2[1][0]), float(q2[0][0]), float(q2[1][0]))))
    return F, H

def hero_unarmed(wind_cell, strike_cell):
    """由手绘蓄势、出击原画派生各 3 帧渐进动作（含微沉重心、转腰前送与衣摆惯性），脚底严格贴地"""
    hip = np.array([320., 325.]); F, H = [], []
    def mk(cell, specs, hand_xy, base_aim):
        hx, hy = hand_xy
        for ld, dy, sw in specs:
            la = np.radians(ld)
            def torso(x, y, la=la, dy=dy, sw=sw):
                wt = step(350, 210, y); a = la * wt
                ux, uy = x - hip[0], y - hip[1]
                tx = hip[0] + ux * np.cos(a) - uy * np.sin(a)
                ty = hip[1] + ux * np.sin(a) + uy * np.cos(a) + dy * step(465, 310, y)
                hw = np.sin(np.clip((y - 290) / 170, 0, 1) * np.pi)
                return tx + sw * hw, ty
            out = warp(cell, torso); a = out[..., 3:]
            F.append(np.dstack([np.where(a > 1, out[..., :3] * 255 / np.maximum(a, 1), 0), a[..., 0]]).clip(0, 255).astype(np.uint8))
            qx, qy = torso(np.array([float(hx)]), np.array([float(hy)]))
            H.append((float(qx[0]) - 320, BASE - float(qy[0]), round(base_aim + la, 2)))
    mk(wind_cell, [(-1.5, 2, 1.5), (-3.5, 4, 3.5), (-5.5, 6, 5.5)], (367, 33), .35)
    mk(strike_cell, [(1.5, 2, -2.0), (4.0, 4, -6.0), (2.0, 1, -3.0)], (532, 185), 1.53)
    return F, H

def hero(front, back, stand, lunge, wind_cell=None):
    """主角补的帧：正面走 8、正面跑 8、背面走 8、背面跑 8、挥兵器 10、备战 1、格挡 1、持兵器走 12；（空手蓄势3+出击3由 cut_assets 接在格挡之后）"""
    import gait
    F3, H3 = hero_swing(lunge, [(386, 182), (410, 171), (440, 162), (470, 162), (520, 156), (556, 162), (556, 214), (520, 216), (480, 220), (432, 234), (400, 238), (380, 216)], (390, 194), (530, 183),
                        [-60, -47, -34, -21, -8, 5, 18, 30, 40, 48],
                        [-3.0, -2.5, -1.8, -0.8, 0.2, 1.2, 2.2, 2.8, 2.2, 1.2],
                        [5.0, 4.0, 2.5, 1.0, -1.0, -3.5, -6.0, -8.0, -6.5, -4.0], 24)
    F4, H4 = bend(stand, [(346, 224), (384, 212), (410, 282), (406, 304), (370, 304), (360, 262)], (368, 222), (389, 277), [-38, -84], 15, 17)
    F, H, F5 = gait.hero(front, back, F4[0])      # 持兵器走路：上身保持备战的姿势，兵器不会在两只手之间跳
    return F + F3 + F4 + F5, H + H3 + H4 + [H4[0]] * len(F5)
