"""崖壁贴图：斧劈皴的石面，四边接得上。
原来的崖面全靠着色器里拉长的云纹，走近了是一条条糊开的竖纹。这里把石块、墨线和皴笔画实。
运行 python3 tools/cliff.py，写出 assets/tile/cliff.webp。"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

N, ROOT = 1024, Path(__file__).resolve().parent.parent
rand = np.random.default_rng(2716)
Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N


def cloud(fx, fy, octaves=4):
    """无缝云纹，fx、fy 是横竖各多少格。"""
    out, amp, total = np.zeros((N, N), np.float32), 1., 0.
    for _ in range(octaves):
        grid = rand.random((fy, fx)).astype(np.float32)
        out += amp * map_coordinates(grid, [Y * fy, X * fx], order=3, mode='grid-wrap')
        total += amp
        amp, fx, fy = amp * .5, fx * 2, fy * 2
    return out / total


def facets(nx, ny, warp, lean):
    """错开排的石块。返回到边线的距离、块号和块内坐标。"""
    u, v = (X + warp[0]) * nx, (Y + warp[1]) * ny
    u = u + lean * np.sin(v * 2 * np.pi / ny)
    jx, jy = rand.random((2, ny, nx)).astype(np.float32) * .84 + .08
    f1 = np.full((N, N), 9., np.float32); f2 = f1.copy()
    who = np.zeros((N, N), np.int32); du = f1 * 0; dv = f1 * 0
    ci, cj = np.floor(u).astype(int), np.floor(v).astype(int)
    for a in range(-2, 3):
        for b in range(-2, 3):
            i, j = ci + a, cj + b
            wi, wj = i % nx, j % ny
            x, y = u - i - jx[wj, wi] - (wj % 2) * .5, v - j - jy[wj, wi]
            # 石块上缘平、两侧直，不要圆鹅卵石
            d = np.maximum(np.abs(x) * .94 + np.abs(y) * .3, np.abs(y) * .86 + np.abs(x) * .22)
            near = d < f1
            f2 = np.where(near, f1, np.minimum(f2, d)); f1 = np.where(near, d, f1)
            who = np.where(near, wj * nx + wi, who); du = np.where(near, x, du); dv = np.where(near, y, dv)
    return f2 - f1, who, du, dv


def band(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


w1, w2 = cloud(5, 5) - .5, cloud(6, 4) - .5
fine = (cloud(40, 28, 3) - .5) * .02
big = facets(7, 5, (w1 * .13 + fine, w2 * .11 + fine), .25)
small = facets(17, 11, (w2 * .07 + fine, w1 * .08 - fine), .2)

tone = np.full((N, N), .60, np.float32)
for (edge, who, du, dv), n, k in ((big, 35, 1.), (small, 187, .5)):
    side = rand.random(n)[who]
    # 每块石头左上迎光，右下背光，块与块之间深浅不一
    tone += k * (.13 * (side - .5) - .15 * np.clip(du, -.6, .6) - .17 * np.clip(dv, -.6, .6))
    # 上缘一道受光的棱，下缘一片积暗
    tone += k * .10 * band(.20, .05, edge) * band(.0, -.25, dv)
    tone -= k * .15 * band(.30, .0, edge) * band(-.05, .3, dv)

# 皴笔：顺着石块斜下的短干笔，浓淡断续
slant = X * 64 + (w1 * 5) + Y * 10
stroke = np.abs(((slant + cloud(9, 7) * 3) % 1) - .5) * 2
dry = cloud(90, 14, 3)
hatch = band(.36, .08, stroke) * band(.47, .62, dry) * band(.05, .22, big[0])
tone -= .13 * hatch
tone += (cloud(128, 96, 2) - .5) * .10 + (cloud(6, 5) - .5) * .16

press = cloud(11, 11, 3)          # 墨线有轻有重，有的地方断开
line = band(.075, .012, big[0]) * band(.30, .52, press) * .92
line = np.maximum(line, band(.06, .01, small[0]) * band(.44, .62, press[::-1]) * .62)
line = gaussian_filter(line, .7, mode='wrap')

tone = np.clip(tone, .16, .95)[..., None]
warm = np.clip((cloud(4, 4) - .35) * 2.4, 0, 1)[..., None]
color = tone * (np.array([.985, 1., 1.0]) * (1 - warm) + np.array([1.05, 1., .90]) * warm)
moss = (band(.56, .72, cloud(9, 12)) * band(.10, -.25, big[3]))[..., None] * .34
color = color * (1 - moss) + tone * np.array([.80, .95, .60]) * moss
color = color * (1 - line[..., None]) + np.array([.17, .145, .125]) * line[..., None]
out = ROOT / 'assets/tile/cliff.webp'
Image.fromarray((np.clip(color, 0, 1) * 255).astype(np.uint8)).save(out, quality=82, method=6)
print(out, out.stat().st_size)
