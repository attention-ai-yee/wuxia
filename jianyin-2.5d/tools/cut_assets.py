"""从 jianghu/art 的手绘母版重新切图：按连通域抠出单件，补边色防白边，输出 webp。
用法：python tools/cut_assets.py（需要 pillow numpy scipy opencv-python-headless）"""
import json, os, sys
from PIL import Image
import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(os.path.dirname(HERE), 'jianghu', 'art')
NEW_ART = os.path.join(ART, 'new')
OUT = os.path.join(HERE, 'assets')

def pockets(mn):
    """枝叶、支架围起来的纯白空隙。画里的白布、白花都带一点颜色，不会这么白"""
    lab, n = nd.label(mn >= 248); big = np.flatnonzero(np.r_[0, nd.sum(mn >= 248, lab, range(1, n + 1))] >= 24)
    return np.isin(lab, big)

def cut_white(path, sat_max=28, lum_min=230, holes=()):
    """纯白底新图抠图：从四条边缘向外围白底漫水填充，保留内部米白粉墙与白布不被抠穿；holes 可补抠柱间封闭白洞"""
    im = np.array(Image.open(path).convert('RGBA'))
    rgb = im[..., :3].astype(np.int16)
    mx, mn = rgb.max(axis=-1), rgb.min(axis=-1)
    is_white = (mn >= lum_min) & ((mx - mn) <= sat_max)
    # 边缘种子
    seed = np.zeros_like(is_white)
    seed[0, :] = seed[-1, :] = seed[:, 0] = seed[:, -1] = True
    H, W = is_white.shape
    for rx, ry in holes:
        seed[int(ry * H), int(rx * W)] = True
    bg = nd.binary_propagation((seed | pockets(mn)) & is_white, mask=is_white)
    # 对紧邻背景的 2 像素浅灰抗锯齿边按明度做柔滑透明过渡，防白边
    fringe = nd.binary_dilation(bg, iterations=2) & (~bg)
    lum = rgb.mean(axis=-1)
    sat = (mx - mn)
    soft = np.clip((246 - lum) / 36.0 + sat / 45.0, 0.0, 1.0)
    alpha = np.where(bg, 0, np.where(fringe & (lum > 210) & (sat < 35), (soft * 255).astype(np.uint8), im[..., 3]))
    out = im.copy()
    out[..., 3] = alpha
    # 只保留主连通域及周边足够大的碎片，清掉孤立白噪点
    solid = alpha > 24
    if not solid.any(): return out
    lab, n = nd.label(nd.binary_dilation(solid, iterations=3))
    if n > 1:
        sizes = nd.sum(solid, lab, range(1, n + 1))
        big = max(sizes)
        keep = np.zeros_like(solid)
        for i, sz in enumerate(sizes, 1):
            if sz >= max(400, big * 0.01): keep |= (lab == i)
        out[~keep, 3] = 0
    ys, xs = np.where(out[..., 3] > 20)
    return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def cut_herbs(path):
    """把五丛彼此隔开的草药图拆为五个独立素材，按先上后下、从左到右排序"""
    im = np.array(Image.open(path).convert('RGBA'))
    rgb = im[..., :3].astype(np.int16)
    mx, mn = rgb.max(axis=-1), rgb.min(axis=-1)
    is_white = (mn >= 228) & ((mx - mn) <= 28)
    seed = np.zeros_like(is_white)
    seed[0, :] = seed[-1, :] = seed[:, 0] = seed[:, -1] = True
    bg = nd.binary_propagation((seed | pockets(mn)) & is_white, mask=is_white)
    fringe = nd.binary_dilation(bg, iterations=2) & (~bg)
    lum = rgb.mean(axis=-1)
    sat = mx - mn
    soft = np.clip((244 - lum) / 36.0 + sat / 45.0, 0.0, 1.0)
    alpha = np.where(bg, 0, np.where(fringe & (lum > 208) & (sat < 35), (soft * 255).astype(np.uint8), im[..., 3]))
    im[..., 3] = alpha
    mask = nd.binary_dilation(alpha > 24, iterations=4)
    lab, _ = nd.label(mask)
    H = im.shape[0]
    found = []
    for i, s in enumerate(nd.find_objects(lab)):
        own = lab[s] == i + 1
        if own.sum() < 2500: continue
        p = im[s].copy(); p[~own] = 0
        ys, xs = np.where(p[..., 3] > 20)
        p = p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        cy = (s[0].start + s[0].stop) / 2
        cx = (s[1].start + s[1].stop) / 2
        found.append((cy, cx, p))
    # 若分两排，按排再按左到右；单排则直接从左到右
    found.sort(key=lambda t: (round(t[0] / H * 3), t[1]))
    return [p for *_, p in found]

NEW_SINGLE = [
    ('cloth_shop.png', 'b_clothshop', ()),
    ('smithy.png', 'b_smithy', ((.83, .55),)),
    ('drying_rack.png', 'p_drying_rack', ()),
    ('wash_steps.png', 'p_wash_steps', ()),
    ('millstone.png', 'p_millstone', ()),
    ('shrine.png', 'p_shrine', ()),
    ('dummy.png', 'p_dummy', ()),
]
HERB_NAMES = ['herb_sanqi', 'herb_rendong', 'herb_xuduan', 'herb_gusuibu', 'herb_huangjing']

def cut_new_world(meta):
    """切出 jianghu/art/new/ 中已到位的八张新图，写入 assets/world/ 与 meta['world']"""
    if not os.path.isdir(NEW_ART): return
    W = {}
    for fname, key, holes in NEW_SINGLE:
        p = os.path.join(NEW_ART, fname)
        if os.path.isfile(p): W[key] = cut_white(p, holes=holes)
    hp = os.path.join(NEW_ART, 'herbs.png')
    if os.path.isfile(hp):
        parts = cut_herbs(hp)
        if len(parts) == len(HERB_NAMES):
            W.update(zip(HERB_NAMES, parts))
        else:
            print(f'警告：herbs.png 切出 {len(parts)} 丛，应为 {len(HERB_NAMES)} 丛')
    for n, p in W.items():
        h, w = p.shape[:2]
        s = min(1, 1400 / max(w, h)) if n.startswith('b') else min(1, 900 / max(w, h))
        r = resize(p, s)
        save(r, f'world/{n}')
        meta['world'][n] = [r.shape[1], r.shape[0]]
        print(f'新图切出 {n}: {r.shape[1]}x{r.shape[0]}')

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

def crisp(a, k, n=3, g=9, edge=.35):
    """放大 k 倍再把线条收紧：沿明暗分界把两侧往外推，不留双线插值的虚边"""
    import cv2
    f = cv2.resize(a.astype(np.float32), None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4).clip(0, 255); m = np.ones((3, 3))
    for _ in range(n):
        y = cv2.GaussianBlur(cv2.cvtColor(f.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32), (0, 0), 1.8); L = np.clip(cv2.Laplacian(y, cv2.CV_32F, ksize=3) / g, -1, 1)[..., None]
        f = f + .16 * np.where(L < 0, (cv2.dilate(f, m) - f) * -L, (cv2.erode(f, m) - f) * L)
    return (f + edge * (f - cv2.GaussianBlur(f, (0, 0), 2))).clip(0, 255)
def portrait(cell_, box, k, path):
    """对话用的大图：直接从原画放大，不经过行走图的缩小"""
    import cv2
    x0, y0, x1, y1 = box; f = crisp(bleed(cell_)[y0:y1, x0:x1, :3], k); al = cv2.resize(cell_[y0:y1, x0:x1, 3].astype(np.float32), (f.shape[1], f.shape[0]), interpolation=cv2.INTER_LANCZOS4)
    t = np.clip((al / 255 - .25) / .5, 0, 1); os.makedirs(f'{OUT}/portrait', exist_ok=True)
    Image.fromarray(np.dstack([f, t * t * (3 - 2 * t) * 255]).astype(np.uint8)).save(f'{OUT}/portrait/{path}.webp', quality=86, alpha_quality=95, method=5, exact=True)
BUST, WHOLE = (160, 0, 480, 396), (211, 26, 429, 512)

# 新原画和处理脚本都放在当前版本。旧版素材只作为输入。
SCENES = {
    'escort_gate': 'b_escort',
    'manor34': 'b_manor',
    'fort_gate34': 'b_gate_fort',
    'archway34': 'b_archway',
    'temple_hall': 'b_temple',
    'tao_hall': 'b_tao',
    'horse_stand': 'p_packhorse',
    'escort_wagon': 'p_wagon',
    'tent': 'p_tent',
    'watchtower': 'p_watchtower',
    'weapon_rack': 'p_weapon_rack',
    'cage': 'p_cage',
    'incense': 'p_incense',
    'stone_lantern': 'p_stone_lantern',
    'stele': 'p_stele',
    'ruin_wall': 'p_ruin_wall',
    'pavilion': 'p_pavilion',
    'hay': 'p_hay',
    'fishing_spot': 'p_fishing_spot',
    'pagoda': 'p_pagoda',
    'wudao_stone': 'p_wudao_stone',
    'wooden_dummy': 'p_dummy',
    'camp_flag': 'p_camp_flag',
}


def cut_scenes(meta):
    root = os.path.join(HERE, 'tools', 'art')
    for name, key in SCENES.items():
        path = os.path.join(root, name + '.png')
        if not os.path.isfile(path):
            raise FileNotFoundError(path)
        # 牌坊底部连成整条石阶，三个门洞的白底与画面边缘不连通。
        holes = ((.24, .73), (.5, .64), (.77, .72)) if key == 'b_archway' else ()
        source = cut_white(path, holes=holes)
        h, w = source.shape[:2]
        limit = 1312 if key.startswith('b_') else 768 if key in ('p_watchtower', 'p_pavilion') else 512
        tile = resize(source, min(1, limit / max(w, h)))
        save(tile, f'world/{key}')
        meta['world'][key] = [tile.shape[1], tile.shape[0]]
        print(f'场景 {key}: {tile.shape[1]}x{tile.shape[0]}')


if '--scenes' in sys.argv:
    meta = json.load(open(f'{OUT}/meta.json', 'r'))
    cut_scenes(meta)
    json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
    sys.exit(0)

if '--new' in sys.argv:
    meta = json.load(open(f'{OUT}/meta.json', 'r'))
    cut_new_world(meta)
    cut_scenes(meta)
    json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
    sys.exit(0)

# ---------- 角色 ----------
import rig
CW, CH, BASE = 640, 512, 500
def even(c, light=(215, 202, 189), dark=(92, 83, 74)):
    """几张原画的深浅不同，换动作时衣服会忽明忽暗。按衣料的亮处和靴裤的暗处把每帧拉到同一档"""
    f = c[..., :3].astype(np.float32); L = f.mean(-1); sat = f.max(-1) - f.min(-1); on = c[..., 3] > 200
    a, b = on & (L > 150) & (sat < 60), on & (L > 60) & (L < 115) & (sat < 40)
    if a.sum() < 400 or b.sum() < 400: return c
    hi, lo = np.median(f[a], 0), np.median(f[b], 0); k = np.clip((np.array(light) - dark) / np.maximum(hi - lo, 1), .85, 1.15)
    return np.dstack([(dark + (f - lo) * k).clip(0, 255), c[..., 3]]).astype(np.uint8)

def sheet(name, frames, cols, scale=.6, more=(), tone=False):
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
    if tone:
        for k in range(n): q = np.s_[k // cols * CH:(k // cols + 1) * CH, k % cols * CW:(k % cols + 1) * CW]; S[q] = even(S[q])
    save(resize(S, scale), f'char/{name}')
    return {'cols': cols, 'rows': r, 'n': n, 'h': int(max(hs))}

def cell(p):
    S = np.zeros((CH, CW, 4), np.uint8); h, w = p.shape[:2]; a, b = int(h * .38), int(h * .55)
    x0 = int(np.clip(CW / 2 - np.median(np.where(p[a:b, :, 3] > 128)[1]), 0, CW - w)); S[BASE - h:BASE, x0:x0 + w] = p
    return S

def rigged(name, art, cols, fight=False, extra=0):
    """手绘的原画排在前面，后面接骨骼算出的走路（和跑步、出招）帧"""
    # 重切村民时不能把敌人的连段和追击图集截回旧版。
    if fight and not FOE_SOURCE and 'bout' in published[name]:
        return published[name]
    F, H, m = rig.animate(cell(art[0]), name, fight); n0 = len(art) - 1
    if extra: F, H = F[:extra], H[:extra]                    # 出招有手绘原画的，只补走路和跑步
    if fight:
        # 纵跑帧放在原动作之后，已有招式帧号和兵器手位不变。
        depth, grips = rig.depth_run(cell(art[0]), name)
        depth_run = [len(art) + len(F), len(depth)]
        F.extend(depth)
        H.extend(grips)
    cells = [cell(p) for p in art] + F; r = -(-len(cells) // cols); S = np.zeros((r * CH, cols * CW, 4), np.uint8)
    for k, c in enumerate(cells): S[k // cols * CH:(k // cols + 1) * CH, k % cols * CW:(k % cols + 1) * CW] = c
    save(resize(S, .6), f'char/{name}')
    out = {'cols': cols, 'rows': r, 'n': len(cells), 'h': int(art[0].shape[0]), 'walk': [m['walk'][0] + n0, m['walk'][1]], 'wcycle': m['wcycle']}
    if fight:
        out |= {'run': [m['run'][0] + n0, m['run'][1]], 'rcycle': m['rcycle'], 'depthRun': depth_run}
        if not extra:
            for k in ('wind', 'strike', 'hurt'):
                v = m[k]; out[k] = [v[0] + n0, v[1]] if isinstance(v, list) else v + n0
    if H[0]: out['hand'] = {str(i + len(art)): [round(h[0]), round(h[1])] + list(h[2:]) for i, h in enumerate(H)}
    return out

CHAR_ONLY = '--char' in sys.argv
meta = json.load(open(f'{OUT}/meta.json', 'r')) if CHAR_ONLY else {'cell': [CW, CH], 'base': BASE, 'char': {}, 'world': {}}
meta['cell'] = [CW, CH]; meta['base'] = BASE; meta['char'] = {}
shen, walk = rows('shen', 2), rows('walk', 2)
if '--hero-source' in sys.argv:
    # 先在成品目录外生成旧姿势，不能把游戏使用的完整动作图集截回 92 帧。
    OUT = os.path.join(HERE, 'dist', 'hero-source')
    os.makedirs(f'{OUT}/char', exist_ok=True)
    paces, stride = rows('paces', 2), rows('stride', 2)
    # 0 立 1-8 走 9-14 跑 15-17 正面 18-20 背面 21 蓄 22 击 23 受，后面是补的帧：
    # 24-31 正面走 32-39 正面跑 40-47 背面走 48-55 背面跑 56-65 挥兵器 10 帧（躯干随动） 66 备战 67 格挡 68-79 持兵器走 12 帧
    # 80 架住 81 挨打后沉 82-85 架着挪步 86-88 空手蓄势 3 帧 89-91 空手出击 3 帧
    extra, hands = rig.hero([cell(walk[1]), cell(walk[2])], [cell(walk[4]), cell(walk[5])], cell(shen[0]), cell(shen[4]), cell(shen[3]))
    import stance
    for f, h in stance.guard(cell(shen[5])): extra.append(f); hands.append(h)
    uf, uh = rig.hero_unarmed(cell(shen[3]), cell(shen[4])); extra += uf; hands += uh
    meta['char']['hero'] = sheet('hero', [shen[0]] + paces + stride + walk + shen[3:], 10, scale=.6, more=extra, tone=True) | {'wcycle': 530, 'rcycle': 764, 'fcycle': 470, 'frcycle': 640, 'acycle': 167, 'hand': {str(i + 24): [round(h[0]), round(h[1]), h[2]] for i, h in enumerate(hands)}}      # 步幅按原画两脚间距量得
    json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
    sys.exit(0)
# 主角动作单独由 tools/hero/build.mjs 编排，重切其余角色时保留它。
published = json.load(open(f'{OUT}/meta.json'))['char']
meta['char']['hero'] = published['hero']
FOE_SOURCE = '--foe-source' in sys.argv
if FOE_SOURCE:
    OUT = os.path.join(HERE, 'dist', 'foe-source')
    os.makedirs(f'{OUT}/char', exist_ok=True)
meta['char']['xie'] = rigged('xie', rows('hero', 2), 6, True, 22)   # 0立 1-2疾行 3蓄 4击 5受 6-17走 18-27跑
act, folk = rows('actors', 2), rows('folk', 2)
meta['char']['blade'] = rigged('blade', act[:3], 6, True, 22)     # 0立 1跨步 2击 3-14走 15-24跑
meta['char']['thug'] = rigged('thug', folk[:3], 6, True, 22)
loc = rows('locals', 2)
names = ['keeper', 'porter', 'scholar', 'elder', 'chief', 'scout', 'youth', 'raider', 'granny', 'girl', 'picker', 'lady']
singles = dict(zip(names, loc), escort=folk[3], herbgirl=folk[4], guard=act[3], doctor=act[4])
for n, p in singles.items():                                      # 0立 1-12走；能打的再加 13-22跑 23-25蓄 26-28击 29-30受
    f = n in ('chief', 'scout', 'youth', 'raider', 'lady'); meta['char'][n] = rigged(n, [p], 6 if f else 4, f)

if CHAR_ONLY or FOE_SOURCE:
    json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)
    print('已生成敌人动作母版' if FOE_SOURCE else '已重切未单独编排的角色图集')
    sys.exit(0)

faces = {'me': walk[0], 'hero': shen[0], 'xie': rows('hero', 2)[0], 'blade': act[0], 'thug': folk[0]} | singles
for n, p in faces.items(): portrait(cell(p), BUST, 2.25, n)
portrait(cell(walk[0]), WHOLE, 2, 'doll')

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
cut_new_world(meta)
cut_scenes(meta)
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1)

for n in ['slabs', 'xuan']:
    Image.open(f'{ART}/{n}.png').convert('RGB').save(f'{OUT}/tile/{n}.webp', quality=90)

# 四合一的地表图拆开，各放大到 1024；四周先接上对边再处理，拼起来没有接缝
E = np.array(Image.open(f'{ART}/earths.png').convert('RGB')); H = E.shape[0] // 2; P = 16
for i, n in enumerate(['brick', 'dirt', 'grass', 'moss']):
    x, y = i % 2 * H + 5, i // 2 * H + 5; t = np.array(Image.fromarray(E[y:y + H - 10, x:x + H - 10]).resize((640, 640), Image.LANCZOS)); t = np.pad(t, ((P, P), (P, P), (0, 0)), 'wrap')
    q = round(P * 1.6); t = crisp(t, 1.6, 3, 8, .4)[q:q + 1024, q:q + 1024]; Image.fromarray(t.astype(np.uint8)).save(f'{OUT}/tile/{n}.webp', quality=88, method=5)
