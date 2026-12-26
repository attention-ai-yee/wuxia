"""从 jianghu/art 的手绘母版重新切图：按连通域抠出单件，补边色防白边，输出 webp。
用法：python tools/cut_assets.py（需要 pillow numpy scipy opencv-python-headless）"""
import json, os
from PIL import Image
import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(os.path.dirname(HERE), 'jianghu', 'art')
OUT = os.path.join(HERE, 'assets')

def pieces(name):
    """按从上到下、从左到右的顺序返回每个独立图件（只保留自己的像素，不带邻件碎边）"""
    im = np.array(Image.open(f'{ART}/{name}.png').convert('RGBA'))
    mask = nd.binary_dilation(im[..., 3] > 24, iterations=5)
    lab, _ = nd.label(mask)
    out = []
    for i, s in enumerate(nd.find_objects(lab)):
        own = lab[s] == i + 1
        if own.sum() < 3000: continue
        p = im[s].copy(); p[~own] = 0
        ys, xs = np.where(p[..., 3] > 20)
        p = p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        out.append(((s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2, p))
    H = im.shape[0]
    out.sort(key=lambda t: (round(t[0] / H * 6), t[1]))
    return [p for *_, p in out]

def rows(name, n):
    """n 行排列的角色图：先按行再按列"""
    im = Image.open(f'{ART}/{name}.png'); H = im.size[1]
    ps = np.array(im.convert('RGBA'))
    mask = nd.binary_dilation(ps[..., 3] > 24, iterations=5)
    lab, _ = nd.label(mask); out = []
    for i, s in enumerate(nd.find_objects(lab)):
        own = lab[s] == i + 1
        if own.sum() < 3000: continue
        p = ps[s].copy(); p[~own] = 0
        ys, xs = np.where(p[..., 3] > 20)
        p = p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        out.append((int((s[0].start + s[0].stop) / 2 / H * n), s[1].start, p))
    out.sort(key=lambda t: t[:2])
    return [p for *_, p in out]

def bleed(a):
    """透明处填最近的不透明颜色，缩放采样时不会出现浅色毛边"""
    solid = a[..., 3] > 200
    if not solid.any(): return a
    idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = a[..., :3][idx[0], idx[1]]
    out = a.copy(); out[..., :3] = np.where(solid[..., None], a[..., :3], rgb)
    return out

def resize(a, s):
    if s == 1: return a
    h, w = a.shape[:2]
    size = (max(1, round(w * s)), max(1, round(h * s)))
    rgb = Image.fromarray(bleed(a)[..., :3]).resize(size, Image.LANCZOS)
    al = Image.fromarray(a[..., 3]).resize(size, Image.LANCZOS)
    return np.dstack([np.array(rgb), np.array(al)])

def save(a, path, q=88):
    Image.fromarray(bleed(a)).save(f'{OUT}/{path}.webp', quality=q, alpha_quality=95, method=4, exact=True)

# ---------- 角色 ----------
import rig
CW, CH, BASE = 640, 512, 500
def sheet(name, frames, cols, scale=.6, more=()):
    n = len(frames) + len(more); r = -(-n // cols)
    S = np.zeros((r * CH, cols * CW, 4), np.uint8); hs = []
    for k, p in enumerate(frames):
        h, w = p.shape[:2]
        a, b = int(h * .38), int(h * .55)
        ax = np.median(np.where(p[a:b, :, 3] > 128)[1])      # 腰部中线做锚点，换帧时身体不跳
        x0 = int(np.clip(k % cols * CW + CW / 2 - ax, k % cols * CW, k % cols * CW + CW - w))
        y0 = k // cols * CH + BASE - h
        S[y0:y0 + h, x0:x0 + w] = p; hs.append(h)
    for k, c in enumerate(more, len(frames)): S[k // cols * CH:(k // cols + 1) * CH, k % cols * CW:(k % cols + 1) * CW] = c
    save(resize(S, scale), f'char/{name}')
    return {'cols': cols, 'rows': r, 'n': n, 'h': int(max(hs))}

def cell(p):
    S = np.zeros((CH, CW, 4), np.uint8); h, w = p.shape[:2]; a, b = int(h * .38), int(h * .55)
    x0 = int(np.clip(CW / 2 - np.median(np.where(p[a:b, :, 3] > 128)[1]), 0, CW - w)); S[BASE - h:BASE, x0:x0 + w] = p
    return S

def rigged(name, art, cols, fight=False, extra=0):
    """手绘的原画排在前面，后面接骨骼算出的走路（和跑步、出招）帧"""
    F, H, m = rig.animate(cell(art[0]), name, fight); n0 = len(art) - 1
    if extra: F, H = F[:extra], H[:extra]                    # 出招有手绘原画的，只补走路和跑步
    cells = [cell(p) for p in art] + F; r = -(-len(cells) // cols); S = np.zeros((r * CH, cols * CW, 4), np.uint8)
    for k, c in enumerate(cells): S[k // cols * CH:(k // cols + 1) * CH, k % cols * CW:(k % cols + 1) * CW] = c
    save(resize(S, .6), f'char/{name}')
    out = {'cols': cols, 'rows': r, 'n': len(cells), 'h': int(art[0].shape[0]), 'walk': [m['walk'][0] + n0, 8], 'wcycle': m['wcycle']}
    if fight:
        out |= {'run': [m['run'][0] + n0, 6], 'rcycle': m['rcycle']}
        if not extra: out |= {k: m[k] for k in ('wind', 'strike', 'hurt')}
    if H[0]: out['hand'] = {str(i + len(art)): [round(h[0]), round(h[1])] + list(h[2:]) for i, h in enumerate(H)}
    return out

meta = {'cell': [CW, CH], 'base': BASE, 'char': {}, 'world': {}}
shen, walk, paces, stride = rows('shen', 2), rows('walk', 2), rows('paces', 2), rows('stride', 2)
# 0 立 1-8 走 9-14 跑 15-17 正面 18-20 背面 21 蓄 22 击 23 受，后面是补的帧：
# 24-31 正面走 32-39 正面跑 40-47 背面走 48-55 背面跑 56-61 挥兵器（手臂从高到低） 62 备战 63 格挡 64-71 持兵器走
extra, hands = rig.hero([cell(walk[1]), cell(walk[2])], [cell(walk[4]), cell(walk[5])], cell(shen[0]), cell(shen[4]))
meta['char']['hero'] = sheet('hero', [shen[0]] + paces + stride + walk + shen[3:], 8, more=extra) | {'wcycle': 530, 'rcycle': 764, 'fcycle': 470, 'frcycle': 640, 'acycle': 167, 'hand': {str(i + 24): [round(h[0]), round(h[1]), h[2]] for i, h in enumerate(hands)}}      # 步幅按原画两脚间距量得
meta['char']['xie'] = rigged('xie', rows('hero', 2), 5, True, 14)   # 0立 1-2疾行 3蓄 4击 5受 6-13走 14-19跑
act, folk = rows('actors', 2), rows('folk', 2)
meta['char']['blade'] = rigged('blade', act[:3], 6, True, 14)     # 0立 1跨步 2击 3-10走 11-16跑
meta['char']['thug'] = rigged('thug', folk[:3], 6, True, 14)
loc = rows('locals', 2)
names = ['keeper', 'porter', 'scholar', 'elder', 'chief', 'scout', 'youth', 'raider', 'granny', 'girl', 'picker', 'lady']
singles = dict(zip(names, loc), escort=folk[3], herbgirl=folk[4], guard=act[3], doctor=act[4])
for n, p in singles.items():                                      # 0立 1-8走；能打的再加 9-14跑 15蓄 16击 17受
    f = n in ('chief', 'scout', 'youth', 'raider', 'lady'); meta['char'][n] = rigged(n, [p], 6 if f else 3, f)

# ---------- 场景 ----------
W = {}
W.update(zip(['b_tavern', 'b_apothecary', 'b_escort', 'b_cottage'], pieces('houses')))
W.update(zip(['b_gate_fort', 'p_bridge', 'p_dock', 'p_boat'], pieces('landmarks')))
W.update(zip(['p_stall', 'p_well', 'p_signpost', 'p_fence', 'p_baskets', 'p_table'], pieces('market')))
q = rows('quayside', 3); W.update(zip(['p_quay', 'p_rail'], [x for x in q if x.shape[1] > 1400]))
W.update(zip(['p_boat2', 'p_lion', 'p_jars'], [x for x in q if x.shape[1] < 1400]))
W.update(zip(['p_teastall', 'p_umbrella', 'p_lanterns', 'b_archway'], rows('arcade', 2)))
W.update(zip(['b_manor', 'b_herbshop'], rows('courtyard', 2)))
W.update(zip(['w0', 'w1', 'w2', 'w3', 'w4', 'w5'], rows('woods', 2)))
W.update(zip(['x0', 'x1', 'x2', 'x3'], rows('willow', 2)))
W.update(zip(['p_stairs', 'p_bank', 'p_rocks'], rows('riverbank', 3)))
W['b_winestreet'] = rows('wine_street', 1)[0]
W['bg_hills'] = rows('hills', 1)[0]
W['p_cart'], W['p_herbcart'] = act[5], folk[5]
for n, p in W.items():
    h, w = p.shape[:2]; s = 1 if n.startswith('b') else min(1, 1400 / w)
    r = resize(p, s); save(r, f'world/{n}'); meta['world'][n] = [r.shape[1], r.shape[0]]
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)

for n in ['slabs', 'earths', 'xuan']:
    Image.open(f'{ART}/{n}.png').convert('RGB').save(f'{OUT}/tile/{n}.webp', quality=90)
