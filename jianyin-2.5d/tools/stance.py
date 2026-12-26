"""格挡架势：由受击那张原画改成。上身从后仰转回正中，两条小臂抬到面前；
0 站定架住 1 挨打时往后一沉 2-5 架着挪步。每帧返回（图，握兵器那只手的位置，小臂指向）"""
import numpy as np
import cv2
from rig import warp, over, step, aim, CW, CH, BASE

HIP = (300, 330)                                                  # 上身绕这里前倾
NEAR = dict(poly=[(324,214),(343,186),(343,160),(392,160),(392,206),(347,240),(329,236)], elbow=(330,228), fist=(364,183))
FAR = dict(poly=[(272,168),(292,142),(292,114),(338,114),(338,146),(314,166),(300,190),(284,178)], elbow=(286,176), fist=(313,136))

def turn(x, y, c, a):
    dx, dy = x - c[0], y - c[1]
    return c[0] + dx * np.cos(a) - dy * np.sin(a), c[1] + dx * np.sin(a) + dy * np.cos(a)

def pose(cell, lean, near, far, close=0, lift=(0, 0)):
    """lean 上身转回多少；near、far 两条小臂再抬多少；close 两脚收拢几成；lift 后脚、前脚离地"""
    def torso(x, y):
        x, y = turn(x, y, HIP, lean * step(335, 235, y)); t = step(330, 470, y)
        return x - (x - HIP[0]) * close * t, y - np.where(x < HIP[0], *lift) * step(400, 470, y)
    rest = cell.copy(); arms = []
    for s, a in ((FAR, far), (NEAR, near)):
        m = np.zeros((CH, CW), np.uint8); cv2.fillPoly(m, [np.array(s['poly'])], 255); m = m > 0
        part = cell.copy(); part[~m] = 0; rest[m] = 0
        f = lambda x, y, s=s, a=a: torso(*turn(x, y, s['elbow'], a)); arms.append(warp(part, f))
    out = over(over(arms[0], warp(rest, torso)), arms[1])
    at = lambda q: [float(v[0]) for v in torso(*turn(np.array([float(q[0])]), np.array([float(q[1])]), NEAR['elbow'], near))]
    e, h = at(NEAR['elbow']), at(NEAR['fist'])
    return out.astype(np.uint8), (h[0] - CW / 2, BASE - h[1], aim(*e, *h))

def guard(cell):
    up = dict(lean=.4, near=-.8, far=-.5)
    return [pose(cell, **up), pose(cell, .2, -.95, -.62, -.06)] + [pose(cell, **up, close=c, lift=l) for c, l in ((.08, (0, 0)), (.22, (0, 9)), (.3, (0, 0)), (.2, (8, 0)))]
