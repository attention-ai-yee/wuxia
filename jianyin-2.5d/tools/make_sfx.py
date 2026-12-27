"""生成 2.5D 版的音效，写到 assets/audio/sfx/*.ogg。

    python3 tools/make_sfx.py            全部重做
    python3 tools/make_sfx.py hit_ step_ 只做名字以这些开头的

刀剑、拳脚、衣袖、锣鼓、兽吼、脚步是 tools/foley 里的真实录音（CC0，出处见该目录的 来源.md），
鼓架、铁砧、木梆来自 VSCO 2 CE（CC0）。滤波噪声只用来补风声。
虫鸟、风声、流水和蹚水声取自旧版 Demo（同样由本项目制作）。
所有单发音效最后统一到同一响度，游戏里只在 src/data/sounds.js 调音量。
"""

import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
sys.path.insert(0, str(REPO / "tools/audio"))
# ruff: noqa: E402
from library import change_speed, recorded
from voices import SR, TAU, air, clock, filt, phase, rand, release, rise, wire, hz

OUT = ROOT / "assets/audio/sfx"
OLD = REPO / "game/assets/audio"
LEVEL = -12.0  # 50 毫秒窗内的最大响度（dB），全部单发音效一致
MAKE = {}


def sound(*names):
    def deco(fn):
        for i, n in enumerate(names):
            MAKE[n] = (fn, i)
        return fn

    return deco


def loud(x):
    """响度按小喇叭能放出来的部分算（150 Hz 以上），低频多的声音才不会在笔记本上听不见"""
    w = round(0.05 * SR)
    x = filt(x, lo=150)
    x = np.pad(x, (w, w))
    return 10 * np.log10(np.convolve(x**2, np.ones(w) / w, "valid").max() + 1e-12)


def write(name, x, level=LEVEL):
    x = filt(x - x.mean(), lo=32)
    start = np.argmax(np.abs(x) > np.abs(x).max() * 0.012)  # 去掉开头的空白，按键即响
    x = x[max(0, start - 40) :]
    x[:40] *= np.linspace(0, 1, 40)
    if level is not None:
        for _ in range(8):  # 响度推到位，峰值用软限幅收住
            x = x * 10 ** ((level - loud(x)) / 20)
            x = np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + 0.29 * np.tanh((np.abs(x) - 0.6) / 0.29)), x)
        quiet = np.where(np.abs(x) > 0.0012)[0]
        x = x[: quiet[-1] + 1]
    n = min(len(x) // 4, round(0.04 * SR))
    x[-n:] *= np.linspace(1, 0, n) ** 2
    save(name, x)


def save(name, x, q="4"):
    ch = "1" if x.ndim == 1 else "2"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", ch, "-i", "-"]
        + ["-c:a", "libvorbis", "-q:a", q, str(OUT / f"{name}.ogg")],
        input=x.astype("<f4").tobytes(),
        check=True,
    )


def old(name):
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(OLD / name), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    )
    return np.frombuffer(raw, "<f4").astype(np.float64)


FOLEY = ROOT / "tools/foley"
TAPES = {}


def tape(name, take=0, slot=0.0, speed=1.0, dur=None, lo=None, hi=None):
    """一段真实录音。slot 是一个文件里每次录音占的秒数，take 选第几次；speed 变速兼变调"""
    if name not in TAPES:
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(FOLEY / f"{name}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
        TAPES[name] = np.frombuffer(raw, "<f4").astype(np.float64)
    x = TAPES[name]
    if slot:
        x = x[round(take * slot * SR) : round((take + 1) * slot * SR)]
    on = np.argmax(np.abs(x) > np.abs(x).max() * 0.06)
    x = x[max(0, on - 60) :]
    n = int(len(x) / speed)
    x = np.interp(np.arange(n) * speed, np.arange(len(x)), x)
    if lo or hi:
        x = filt(x, lo=lo, hi=hi) if lo and hi else filt(x, lo=lo) if lo else filt(x, hi=hi)
    if dur:
        x = x[: round(dur * SR)].copy()
        k = min(len(x), round(0.05 * SR))
        x[-k:] *= np.linspace(1, 0, k)
    return norm(x)


def clash(i, speed=1.0, dur=0.6):
    return tape("sword-clash", [0, 2, 4, 3, 7, 5][i % 6], 0.9, speed, dur)


def staff(i, speed=1.0, dur=0.4):
    """长杆挥过的风声"""
    return tape("whoosh-cuts", 2 + i % 6, 0.6, speed, dur)


def smack(i, speed=1.0, dur=0.35, lo=180, hi=None):
    """实录拳脚入肉声：避开闷鼓与空白段，默认滤掉 180 Hz 以下的闷轰，保留皮肉与衣料脆击"""
    take = [0, 6, 1, 2, 3, 7][i % 6]
    return tape("impact-hits", take, 0.7, speed, dur, lo=lo, hi=hi)


def snap(i, speed=1.35, dur=0.09):
    """短促干脆的筋骨/护具磕碰声"""
    x = tape("drum-rim", speed=speed + 0.08 * (i % 3), dur=dur, lo=320)
    return norm(x * np.exp(-np.arange(len(x)) / SR / 0.032))


def cloth(i, speed=1.0, dur=0.4, lo=420):
    return tape(f"cloth{1 + i % 4}", speed=speed, dur=dur, lo=lo)


# ---------- 基本材料 ----------
def norm(x):
    return x / (np.abs(x).max() + 1e-9)


def add(dst, src, at=0.0, g=1.0):
    i = round(at * SR)
    n = min(len(dst) - i, len(src))
    if n > 0:
        dst[i : i + n] += g * src[:n]
    return dst


def sweep(seed, dur, curve, width=0.5):
    """风声：噪声经过一条随时间移动的频带。curve(u) 返回 (中心频率, 响度)，u 从 0 到 1"""
    n, hop = 1024, 128
    m = round(dur * SR)
    noise = rand(seed).normal(0, 1, m + n * 2)
    win = np.hanning(n)
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 20)
    out = np.zeros(m + n * 2)
    for i in range(0, m + n, hop):
        c, g = curve(min(1.0, max(0.0, (i - n / 2) / m)))
        band = np.exp(-0.5 * (np.log2(f / c) / width) ** 2)
        out[i : i + n] += np.fft.irfft(np.fft.rfft(noise[i : i + n] * win) * band) * win * g
    return norm(out[n : n + m])


def bell_curve(u, at, w):
    return np.exp(-(((u - at) / w) ** 2))


def swish(seed, dur, lo, hi, at=0.4, w=0.2, width=0.5):
    """挥动：频率随速度先升后降"""
    return sweep(seed, dur, lambda u: (lo + (hi - lo) * bell_curve(u, at, w * 1.5), bell_curve(u, at, w)), width)


def drum(take="EthnicLargeMallet_hit_f_1", speed=1.0, dur=0.9):
    return norm(change_speed(recorded(take), speed, dur))


BASS, RIM, IRON, WOOD = "BDrumNewhit_v6_rr1_Sum", "EthnicLargeSticks_hit_f_1", "Anvil_Hit1_v3_Sum", "claves_mf"


def thump(f, decay, dur=0.8, drop=1.2):
    """低沉的一记：大鼓鼓心的录音，按需要的高低变速"""
    x = tape("drum-center-loud" if f < 120 else "drum-center-soft", speed=float(np.clip(f / 82, 0.72, 2.3)), dur=dur)
    return x * np.exp(-np.arange(len(x)) / SR / (decay * 2.6))


def burst(seed, lo, hi, decay, dur=0.5, attack=0.0008):
    t = clock(dur)
    return norm(air(rand(seed), t, lo, hi) * release(t, decay, attack))


def steel(seed, f, decay, dur=1.6, bright=1.0):
    """铁器相击的录音。f 越高越脆，decay 越短收得越快"""
    x = clash(seed, float(np.clip((f / 2100) ** 0.45, 0.6, 1.5)), min(dur, 0.85))
    x = filt(x, hi=3500 + 9000 * bright) * np.exp(-np.arange(len(x)) / SR / (decay * 2.2))
    return norm(x)


def grains(seed, dur, count, lo, hi, decay=0.004, spread=0.35):
    """碎响：衣料、沙石、骨节"""
    r = rand(seed)
    out = np.zeros(round(dur * SR))
    for _ in range(count):
        a = min(dur * 0.95, abs(r.normal(0, spread)) * dur)
        add(out, burst(int(r.integers(1e9)), lo * r.uniform(0.8, 1.3), hi, decay * r.uniform(0.5, 2), 0.04), a, r.uniform(0.2, 1))
    return norm(out)


def tail(x, sec=0.5, wet=0.16, seed=5, lo=250, hi=4200):
    """短促的空间余响，让干声落到场景里"""
    t = clock(sec)
    ir = air(rand(seed), t, lo, hi) * np.exp(-t * 6.9 / sec) * rise(t, 0.008, 0.012)
    y = np.pad(x, (0, len(t)))
    size = 2 ** int(np.ceil(np.log2(len(y) + len(t))))
    w = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(y)]
    return norm(x).max() * y / np.abs(x).max() + wet * norm(w)


def mix(dur, *parts):
    out = np.zeros(round(dur * SR))
    for at, g, x in parts:
        add(out, x, at, g)
    return out


# ---------- 挥动 ----------
@sound("swing_fist_1", "swing_fist_2", "swing_fist_3")
def _(i):  # 衣袖带风
    return mix(0.32, (0, 1, staff(i, 1.35 + 0.1 * i, 0.26)), (0, 0.5, cloth(i, 1.2, 0.26)))


@sound("swing_sword_1", "swing_sword_2", "swing_sword_3")
def _(i):
    return mix(0.42, (0, 1, staff(i + 2, 1.7 + 0.12 * i, 0.3)), (0, 0.55, swish(21 + i, 0.3, 900, 3300 + i * 260, 0.3, 0.15, 0.5)), (0.02, 0.12, tape("knifeSlice" + ["", "2", ""][i], speed=1.1 + 0.1 * i, dur=0.25, lo=1500)))


@sound("swing_saber_1", "swing_saber_2", "swing_saber_3")
def _(i):
    return mix(0.5, (0, 1, staff(i + 1, 1.05 + 0.07 * i, 0.42)), (0, 0.45, swish(61 + i, 0.4, 400, 1700, 0.34, 0.17, 0.55)), (0.03, 0.12, tape("knifeSlice2", speed=0.85, dur=0.3, lo=1200)))


@sound("swing_heavy_1", "swing_heavy_2")
def _(i):
    return mix(0.7, (0, 1, staff(i + 3, 0.72 + 0.06 * i, 0.6)), (0, 0.4, staff(i, 0.95, 0.5)), (0, 0.5, cloth(i + 2, 0.8, 0.5)))


# ---------- 命中（真实近战皮肉/布料/刀刃/筋骨质感，不叠大鼓闷响） ----------
@sound("hit_fist_1", "hit_fist_2", "hit_fist_3", "hit_fist_4")
def _(i):  # 拳掌入肉：实录脆打 + 紧实胸腹回弹 + 抖袖 + 轻骨脆
    return tail(
        mix(
            0.30,
            (0, 1.0, smack([0, 2, 3, 1][i], 1.04 + 0.06 * i, 0.24, lo=190)),
            (0, 0.55, smack([1, 5, 1, 4][i], 1.0 + 0.05 * i, 0.18, lo=165, hi=1400)),
            (0.002, 0.42, cloth(i, 1.45 + 0.08 * i, 0.14, lo=650)),
            (0, 0.24, snap(i, 1.55 + 0.1 * i, 0.06)),
        ),
        0.16,
        0.06,
        i,
    )


@sound("hit_blade_1", "hit_blade_2", "hit_blade_3", "hit_blade_4")
def _(i):  # 刀剑入肉：利刃破衣切肉 + 轻擦刃锋 + 干脆实打，不拖闷低音
    return tail(
        mix(
            0.34,
            (0, 0.95, tape("knifeSlice" if i % 2 else "knifeSlice2", speed=1.22 + 0.08 * i, dur=0.22, lo=1050)),
            (0.003, 0.72, smack([0, 1, 2, 3][i], 1.18 + 0.05 * i, 0.22, lo=230)),
            (0, 0.34, tape(f"drawKnife{1 + i % 3}", speed=1.35 + 0.08 * i, dur=0.14, lo=1800)),
            (0, 0.22, clash(i, 1.38 + 0.05 * i, 0.12)),
            (0.008, 0.36, cloth(i, 1.55, 0.14, lo=750)),
        ),
        0.16,
        0.06,
        i + 9,
    )


@sound("hit_qi_1", "hit_qi_2", "hit_qi_3")
def _(i):  # 指力/内劲命中：劲风抽打的脆爆声 + 衣料骤震
    return tail(
        mix(
            0.34,
            (0, 0.95, smack([0, 1, 2][i], 1.32 + 0.08 * i, 0.22, lo=240)),
            (0, 0.65, staff(i + 1, 2.25 + 0.12 * i, 0.18)),
            (0.002, 0.50, cloth(i + 1, 1.7 + 0.1 * i, 0.14, lo=850)),
            (0, 0.35, snap(i + 2, 1.9 + 0.12 * i, 0.07)),
        ),
        0.22,
        0.10,
        i + 19,
    )


@sound("hit_dart_1", "hit_dart_2", "hit_dart_3")
def _(i):
    return mix(
        0.22,
        (0, 1.0, tape("arrow", 2 + i, 0.8, 1.35, 0.19, lo=180)),
        (0, 0.25, tape("knifeSlice", speed=1.7, dur=0.11, lo=1800)),
    )


@sound("hit_heavy_1", "hit_heavy_2", "hit_heavy_3")
def _(i):  # 重击/会心：沉实撞击 + 筋骨护具脆裂 + 碎石摩擦质感，不用大鼓凑响
    return tail(
        mix(
            0.46,
            (0, 1.0, smack([0, 1, 2][i], 0.90 + 0.05 * i, 0.32, lo=165)),
            (0.004, 0.68, smack([1, 3, 5][i], 0.88 + 0.04 * i, 0.28, lo=150, hi=1200)),
            (0, 0.58, snap(i, 1.02 + 0.08 * i, 0.16)),
            (0.006, 0.45, tape(f"impactMining_00{i}", speed=1.05 + 0.08 * i, dur=0.26, lo=280)),
            (0.005, 0.38, cloth(i + 2, 1.15, 0.18, lo=550)),
        ),
        0.24,
        0.09,
        i + 29,
    )


# ---------- 格挡、弹反、破绽、受伤 ----------
@sound("block_1", "block_2", "block_3")
def _(i):  # 兵器格挡：刀盾硬磕 + 短脆震手，不带大鼓
    return tail(
        mix(
            0.46,
            (0, 0.85, tape("shield-block", [0, 1, 3][i], 0.6, 0.96 + 0.05 * i, 0.38, lo=260)),
            (0, 0.68, clash(i, 0.92 + 0.07 * i, 0.26)),
            (0, 0.36, snap(i, 1.18 + 0.08 * i, 0.09)),
        ),
        0.18,
        0.07,
        i + 39,
    )


@sound("parry_1", "parry_2")
def _(i):  # 弹反：清冽金铁交鸣 + 震开刀锋，去掉闷鼓
    return tail(
        mix(
            1.4,
            (0, 0.72, steel(251 + i, 1220 + i * 130, 0.48, 1.35, 0.95)),
            (0, 0.66, drum(IRON, 1.32 + i * 0.12, 1.2)),
            (0.0, 0.52, burst(261 + i, 2600, 11000, 0.012)),
            (0, 0.38, snap(i, 1.25, 0.08)),
            (0.03, 0.22, swish(263 + i, 0.45, 950, 3600, 0.3, 0.22, 0.4)),
        ),
        0.75,
        0.18,
        i + 49,
    )


@sound("stagger")
def _(i):  # 破防露破绽：架势崩开、兵甲脆裂，不用大鼓轰鸣
    return tail(
        mix(
            0.78,
            (0, 0.85, tape("shield-block", 4, 0.6, 0.84, 0.5, lo=240)),
            (0, 0.90, tape("drum-rim", speed=0.92, dur=0.45, lo=260)),
            (0.008, 0.72, smack(0, 0.85, 0.32, lo=165)),
            (0.012, 0.58, tape("impactMining_002", speed=0.9, dur=0.42, lo=260)),
            (0.015, 0.45, clash(3, 0.78, 0.45)),
        ),
        0.42,
        0.14,
        59,
    )


@sound("hurt_1", "hurt_2", "hurt_3")
def _(i):  # 主角受击：利脆切身 + 衣裂 + 紧实闷震，一听即知挨打而非敲鼓
    return tail(
        mix(
            0.38,
            (0, 1.0, smack([0, 2, 1][i], 0.96 + 0.05 * i, 0.28, lo=170)),
            (0, 0.48, tape("knifeSlice" if i % 2 else "knifeSlice2", speed=1.1 + 0.1 * i, dur=0.16, lo=1100)),
            (0.004, 0.45, cloth(i, 1.05, 0.24, lo=520)),
            (0, 0.42, snap(i + 1, 1.12 + 0.08 * i, 0.11)),
        ),
        0.18,
        0.07,
        i + 69,
    )


@sound("fall_1", "fall_2")
def _(i):  # 衣风在前，身子落地在后（去掉闷鼓低频）
    return mix(0.85, (0, 0.42, cloth(i, 0.75, 0.45, lo=380)), (0.34, 1, tape("land", [1, 2][i], 0.7, 1.0, 0.48, lo=165)), (0.34, 0.48, smack(1 + i, 0.85, 0.28, lo=180)))


@sound("cue")
def _(i):  # 敌人出手前的兵器闪光
    return mix(0.42, (0, 0.8, clash(0, 1.55, 0.36)), (0, 0.4, tape("drawKnife3", speed=1.6, dur=0.2, lo=2000)))


# ---------- 身法、弓矢 ----------
@sound("dash_1", "dash_2", "dash_3")
def _(i):
    return mix(0.5, (0, 1, staff(i + 2, 1.15 + 0.08 * i, 0.4)), (0, 0.7, cloth(i, 1.0, 0.4)), (0, 0.3, tape("footstep-grass", 5 + i, 0.4, 1.0, 0.2, lo=300)))


@sound("blink")
def _(i):
    return tail(mix(0.7, (0, 1, staff(1, 0.95, 0.5)), (0.05, 0.6, staff(4, 1.6, 0.3)), (0, 0.4, cloth(3, 0.8, 0.5))), 0.4, 0.2, 79)


@sound("bow_1", "bow_2")
def _(i):
    return mix(0.6, (0, 1, tape("arrow", i, 0.8, 1.1, 0.55)), (0.01, 0.4, staff(i, 1.9, 0.25)))


@sound("throw")
def _(i):
    x = np.zeros(round(0.5 * SR))
    for k in range(7):
        add(x, staff(k, 2.1 + 0.12 * k, 0.2), k * 0.022, 0.5)
    return add(x, cloth(1, 1.4, 0.3), 0, 0.5)


# ---------- 内力：聚气与各门武学 ----------
@sound("qi_light", "qi_mid", "qi_heavy")
def _(i):
    dur, top, low = [(0.24, 1500, 150), (0.36, 1050, 100), (0.55, 760, 64)][i]
    t = clock(dur)
    up = sweep(401 + i, dur, lambda u: (top * 0.22 * (4.5 ** u), u**1.6 * (1 - max(0, u - 0.9) * 7)), 0.55)
    hum = np.sin(phase(low * (1 + 0.9 * t / dur))) * (t / dur) ** 1.8 * rise(-t, -dur, 0.04)
    return mix(dur + 0.05, (0, 0.9, up), (0, 0.35 + 0.2 * i, hum))


@sound("skill_jingang")
def _(i):  # 指劲破空：木石俱裂的一声，再拖一道长啸
    beam = sweep(411, 0.5, lambda u: (3600 * (0.08 ** u) + 180, np.exp(-u * 3.4) * min(1, u * 60)), 0.6)
    return tail(mix(0.95, (0, 1, tape("drum-rim", speed=0.85, dur=0.7, lo=240)), (0, 0.8, tape("impactMining_001", speed=0.9, dur=0.5, lo=220)), (0, 0.6, beam), (0, 0.65, staff(3, 0.88, 0.55))), 0.6, 0.16, 89)


@sound("skill_liumai_1", "skill_liumai_2", "skill_liumai_3", "skill_liumai_4", "skill_liumai_5", "skill_liumai_6")
def _(i):  # 六道剑气，一道比一道高，拨弦一声、破空一声
    n = ["hp-a4", "hp-c5", "hp-d4", "hp-e5", "hp-g5", "hp-b5"][i]
    pluck = tape(n, speed=[1, 1, 2, 1, 1, 1][i], dur=0.45) * np.exp(-clock(0.45)[: round(0.45 * SR)] * 6)
    return tail(mix(0.6, (0, 0.4, pluck), (0, 1, staff(i, 2.0 + 0.08 * i, 0.25)), (0, 0.4, tape("arrow", 0, 0.8, 1.7, 0.3, lo=600))), 0.35, 0.12, i + 99)


@sound("skill_yiyang")
def _(i):
    pluck = tape("hp-g5", dur=1.0) * np.exp(-clock(1.0)[: round(1.0 * SR)] * 3)
    return tail(mix(1.2, (0, 0.9, staff(1, 1.8, 0.3)), (0.01, 0.45, pluck), (0, 0.7, tape("impactSoft_heavy_003", speed=1.3, dur=0.3))), 0.7, 0.22, 109)


@sound("skill_taiji")
def _(i):  # 剑圈：来回流转的风
    x = np.zeros(round(1.6 * SR))
    for k in range(6):
        add(x, staff(k, 0.85 + 0.06 * (k % 3), 0.55), k * 0.21, 1 - 0.1 * k)
        add(x, cloth(k, 0.8, 0.4), k * 0.21 + 0.05, 0.3)
    return tail(mix(1.6, (0, 1, norm(x)), (0, 0.2, tape("drawKnife1", speed=0.8, dur=0.6, lo=1200)), (0, 0.4, thump(82, 0.12, 0.6))), 0.7, 0.18, 119)


@sound("skill_dragon")
def _(i):  # 降龙掌：兽吼压低，叠大鼓和掌风
    roar = tape("monster-growl", 1, 3.2, 0.72, 1.3, lo=90, hi=2600) * np.exp(-clock(1.3)[: round(1.3 * SR)] * 1.6)
    return tail(mix(1.6, (0, 0.7, roar), (0, 1, tape("drum-center-loud", speed=0.8, dur=1.4)), (0, 0.9, staff(3, 0.6, 0.8)), (0, 0.5, tape("impactMining_003", speed=0.6, dur=0.7))), 0.9, 0.2, 129)


@sound("loot_chime")
def _(i):
    # 磬声只留一记，压低锣边的杂响，让落地那一瞬清楚。
    bell = tape("gong-1", speed=2.55, dur=1.65, lo=380, hi=4300)
    bell *= np.exp(-np.arange(len(bell)) / SR * 2.75)
    tip = tape("impactMining_002", speed=1.8, dur=0.13, lo=1500, hi=6500)
    return tail(mix(1.7, (0, 1, norm(bell)), (0, 0.16, norm(tip))), 0.55, 0.14, 752)


@sound("loot_jade")
def _(i):
    # 绝品用较厚的锣心，竖琴泛音随铜声一起消散。单独留给这一档。
    bell = tape("gong-1", speed=1.74, dur=2.35, lo=275, hi=3900)
    bell *= np.exp(-np.arange(len(bell)) / SR * 1.65)
    ring = tape("hp-e5", dur=2.5, lo=480, hi=4600)
    tip = tape("impactMining_004", speed=1.3, dur=0.22, lo=900, hi=5200)
    return tail(mix(2.6, (0, 0.21, norm(tip)), (0, 1, norm(bell)), (0.012, 0.58, norm(ring))), 1.05, 0.22, 753)


@sound("skill_bell")
def _(i):  # 金钟罩：铜锣轻击，去掉炸响的头
    g = tape("gong-1", speed=1.5, dur=2.4)
    g = g * np.exp(-np.arange(len(g)) / SR * 1.3)
    return tail(mix(2.6, (0, 1, g), (0, 0.5, tape("impactSoft_heavy_004", speed=0.8, dur=0.5)), (0, 0.4, thump(74, 0.12, 0.6))), 0.8, 0.16, 139)


@sound("skill_break")
def _(i):  # 破军刀、裂地：碎石裂甲之声为主，收住过闷大鼓
    return tail(mix(1.1, (0, 0.95, tape("impactMining_000", speed=0.75, dur=0.75, lo=200)), (0, 0.8, tape("drum-rim", speed=0.82, dur=0.55, lo=220)), (0, 0.7, tape("land", 2, 0.7, 0.82, 0.65, lo=160)), (0.03, 0.55, tape("impactMining_004", speed=0.85, dur=0.5, lo=240)), (0.06, 0.4, tape("footstep-grass", 7, 0.4, 0.6, 0.55, lo=300))), 0.6, 0.16, 149)


@sound("skill_flash")
def _(i):  # 独孤九剑：剑光一闪
    return tail(mix(0.7, (0, 1, staff(5, 2.0, 0.28)), (0.0, 0.5, tape("knifeSlice2", speed=1.3, dur=0.3, lo=900)), (0.05, 0.28, clash(2, 1.35, 0.4))), 0.4, 0.14, 159)


@sound("skill_lingbo")
def _(i):
    notes = np.zeros(round(1.3 * SR))
    for k, n in enumerate(["hp-d4", "hp-a4", "hp-c5", "hp-e5", "hp-g5"]):
        add(notes, tape(n, dur=0.8) * np.exp(-clock(0.8)[: round(0.8 * SR)] * 4), 0.03 + k * 0.08, 0.5 + 0.08 * k)
    return tail(mix(1.4, (0, 1, staff(0, 0.8, 0.6)), (0.12, 0.7, cloth(2, 0.8, 0.5)), (0.3, 0.6, staff(4, 1.0, 0.5)), (0, 0.4, norm(notes))), 0.7, 0.22, 169)


@sound("skill_palm")
def _(i):  # 远掌、气弹：疾风推掌 + 脆震，不再闷咚
    return tail(mix(0.75, (0, 1, staff(1, 0.9, 0.5)), (0, 0.85, smack(1, 0.95, 0.3, lo=175)), (0, 0.48, cloth(0, 1.0, 0.32, lo=450)), (0, 0.32, snap(1, 1.2, 0.12))), 0.45, 0.14, 179)


@sound("skill_fan_1", "skill_fan_2")
def _(i):  # 扇面飞射
    return tail(mix(0.6, (0, 1, staff(i, 1.6, 0.35)), (0.03, 0.7, staff(i + 2, 1.9, 0.3)), (0, 0.5, cloth(i, 1.3, 0.3))), 0.3, 0.12, 189)


@sound("skill_sword_rain_1", "skill_sword_rain_2", "skill_sword_rain_3")
def _(i):  # 飞剑落地：破风 + 金铁入石
    return tail(mix(0.65, (0, 0.8, staff(i, 2.0, 0.2)), (0.11, 0.72, clash(i + 1, 0.98 + 0.08 * i, 0.38)), (0.11, 0.75, tape(f"impactMining_00{i}", speed=1.15, dur=0.32, lo=260)), (0.11, 0.35, snap(i, 1.5, 0.08))), 0.3, 0.11, 199 + i)


@sound("freeze")
def _(i):
    x = np.zeros(round(1.1 * SR))
    r = rand(531)
    for _k in range(16):
        add(x, steel(int(r.integers(1e9)), r.uniform(2600, 6200), r.uniform(0.03, 0.14), 0.5, 0.8), abs(r.normal(0, 0.13)), r.uniform(0.15, 0.6))
    return tail(mix(1.2, (0, 0.9, norm(x)), (0, 0.5, grains(532, 0.4, 40, 2600, 9000, 0.005))), 0.7, 0.2, 209)


@sound("rage")
def _(i):  # 首领怒起、绝技起手：大鼓由疏到密
    d = lambda sp, l: tape("drum-center-loud", speed=sp, dur=l)
    return tail(mix(1.9, (0, 0.8, d(0.95, 0.6)), (0.22, 0.75, d(1.0, 0.5)), (0.38, 0.8, d(1.05, 0.5)), (0.52, 1, d(0.8, 1.3)), (0.52, 0.5, tape("drum-rim", speed=0.8, dur=0.7)), (0.1, 0.35, tape("monster-growl", 0, 3.2, 0.8, 1.2, hi=1800))), 0.8, 0.18, 219)


@sound("ult")
def _(i):  # 绝技出手
    g = tape("gong-1", speed=1.1, dur=2.0)
    return tail(mix(2.2, (0, 1, tape("drum-center-loud", speed=0.68, dur=2.0)), (0, 0.8, staff(3, 0.5, 1.0)), (0, 0.5, tape("impactMining_002", speed=0.5, dur=1.0)), (0, 0.32, g * np.exp(-np.arange(len(g)) / SR * 2)), (0, 0.6, smack(4, 0.6, 0.8))), 1.0, 0.2, 229)


# ---------- 基础武学 ----------
@sound("skill_sweep")
def _(i):  # 扫堂腿：裤脚带风，鞋底擦地
    return tail(mix(0.6, (0, 1, staff(1, 0.95, 0.42)), (0, 0.6, cloth(1, 0.8, 0.4)), (0.06, 0.6, tape("footstep-grass", 7, 0.4, 0.8, 0.4, lo=250))), 0.2, 0.08, 301)


@sound("skill_point")
def _(i):  # 点穴：连着三下干脆利落的点戳
    x = np.zeros(round(0.45 * SR))
    for k in range(3):
        add(x, smack(k, 1.45 + 0.1 * k, 0.12, lo=260), 0.03 + k * 0.055, 0.7 + 0.12 * k)
        add(x, snap(k, 1.9 + 0.12 * k, 0.05), 0.03 + k * 0.055, 0.42)
        add(x, staff(k, 2.5, 0.11), k * 0.055, 0.42)
    return x


@sound("skill_swallow")
def _(i):  # 燕子抄水：人掠过去，刃在后头
    return tail(mix(0.7, (0, 1, staff(0, 1.25, 0.4)), (0.04, 0.8, staff(5, 1.8, 0.3)), (0.05, 0.45, tape("knifeSlice", speed=1.1, dur=0.35, lo=1000)), (0, 0.5, cloth(3, 1.1, 0.35))), 0.3, 0.12, 311)


@sound("skill_pebble_1", "skill_pebble_2", "skill_pebble_3")
def _(i):
    return mix(0.3, (0, 1, staff(i, 2.3 + 0.15 * i, 0.18)), (0, 0.35, cloth(i, 1.8, 0.14)))


@sound("skill_grab")
def _(i):  # 擒拿：袖子一抖缠住，再拽回来
    return tail(mix(0.6, (0, 1, cloth(2, 1.3, 0.3)), (0, 0.6, staff(2, 1.5, 0.3)), (0.13, 0.9, cloth(0, 0.8, 0.35)), (0.16, 0.6, smack(2, 1.3, 0.2))), 0.2, 0.08, 321)


@sound("skill_ram")
def _(i):  # 铁山靠：踏步发力，沉肩硬撞，去掉大鼓轰响
    return tail(
        mix(
            0.55,
            (0, 0.65, tape("land", 1, 0.7, 1.0, 0.28, lo=180)),
            (0, 0.55, cloth(0, 1.05, 0.26, lo=480)),
            (0.04, 1.0, smack(0, 0.88, 0.36, lo=160)),
            (0.04, 0.58, snap(2, 0.95, 0.16)),
        ),
        0.26,
        0.10,
        331,
    )


@sound("combo")
def _(i):  # 收尾打出来的提示：鼓边一脆，锣音一点
    g = tape("gong-1", speed=2.4, dur=0.7)
    return tail(mix(0.7, (0, 1, tape("drum-rim", speed=1.15, dur=0.4, lo=280)), (0, 0.45, g * np.exp(-np.arange(len(g)) / SR * 6)), (0, 0.5, smack(1, 1.05, 0.24, lo=200))), 0.32, 0.12, 341)


# ---------- 兵器收放 ----------
@sound("draw")
def _(i):
    return tail(mix(1.1, (0, 1, tape("drawKnife1", speed=0.9, dur=0.8)), (0.1, 0.4, tape("drawKnife2", speed=0.8, dur=0.7))), 0.4, 0.12, 239)


@sound("sheath")
def _(i):
    x = tape("drawKnife3", speed=1.0, dur=0.4)[::-1]
    return mix(0.7, (0, 0.6, x), (len(x) / SR - 0.02, 1, drum(WOOD, 0.6, 0.25)), (len(x) / SR - 0.02, 0.5, tape("impactSoft_heavy_000", speed=1.4, dur=0.2)))


# ---------- 脚步 ----------
def sole(x, lo, hi, scuff, i, soft=0.004):
    """布靴落地：削掉低频的“咚”和高处的脆响，起音放软，再带一点鞋底擦地"""
    x = filt(x, lo=lo, hi=hi)
    x = filt(x, lo=lo)
    k = round(soft * SR)
    on = max(0, np.argmax(np.abs(x) > np.abs(x).max() * 0.1) - k)
    x = x[on:].copy()
    x[:k] *= np.linspace(0, 1, k) ** 2
    rub = tape("footstep-grass", [2, 4, 7][i], 0.4, 1.2, 0.16, lo=500, hi=3600)
    return mix(0.24, (0, 1, norm(x)[: round(0.2 * SR)]), (0.012, scuff, rub))


@sound("step_tile_1", "step_tile_2", "step_tile_3")
def _(i):
    return sole(tape("footstep-stone", [1, 4, 5][i], 0.45, 1.0, 0.2), 260, 2300, 0.5, i)


@sound("step_soil_1", "step_soil_2", "step_soil_3")
def _(i):
    return sole(tape("footstep-grass", [3, 6, 7][i], 0.4, 0.9, 0.24), 230, 3000, 0.2, i)


@sound("step_wood_1", "step_wood_2", "step_wood_3")
def _(i):
    return sole(tape(f"footstep_wood_00{i}", speed=1.0, dur=0.2), 240, 2200, 0.35, i)


@sound("step_snow_1", "step_snow_2", "step_snow_3")
def _(i):
    return sole(tape(f"footstep_snow_00{i}", speed=0.95, dur=0.24), 260, 4200, 0.25, i)


# ---------- 界面与拾取 ----------
@sound("ui_hover")
def _(i):
    return mix(0.09, (0, 1, drum(WOOD, 1.25, 0.08) * np.exp(-clock(0.08) * 60)))


@sound("ui_click")
def _(i):
    return mix(0.25, (0, 1, drum(WOOD, 0.8, 0.2)), (0, 0.4, thump(260, 0.02, 0.15)))


@sound("ui_deny")
def _(i):
    return mix(0.3, (0, 1, drum(WOOD, 0.42, 0.14)), (0.1, 0.9, drum(WOOD, 0.36, 0.18)))


@sound("pluck")
def _(i):  # 采草药：枝叶一折
    return mix(0.4, (0, 0.8, grains(581, 0.3, 34, 1600, 7500, 0.006)), (0.05, 0.7, drum(WOOD, 1.1, 0.1) * np.exp(-clock(0.1) * 50)))


@sound("chest")
def _(i):
    return tail(mix(0.9, (0, 0.8, drum(WOOD, 0.5, 0.3)), (0.03, 0.7, sweep(591, 0.4, lambda u: (380 + 330 * u, np.sin(np.pi * u) * (0.6 + 0.4 * np.sin(u * 90))), 0.22)), (0.42, 1, drum("EthnicLargeMallet_hit_mf_1", 1.2, 0.4))), 0.4, 0.15, 249)


@sound("lowhp")
def _(i):  # 重伤时的心跳
    return mix(0.6, (0, 1, thump(56, 0.07, 0.3, 0.5)), (0.2, 0.75, thump(50, 0.08, 0.35, 0.5)))


# ---------- 取自旧版 Demo ----------
STEPS = {f"step_water_{i + 1}": f"water{s}.wav" for i, s in enumerate(("", "_b", "_c"))}
KEEP = {"bird_1": "bird.wav", "bird_2": "bird_b.wav", "bird_3": "bird_c.wav", "coins": "coins.wav", "page": "page.wav", "learn": "learn.wav", "good": "good.wav", "heal": "heal.wav", "temple_bell": "temple.wav"}
LOOPS = {"amb_breeze": "breeze.ogg", "amb_wind": "summit_wind.ogg", "amb_crickets": "crickets.ogg"}


def loop(name, src):
    """环境循环：统一平均响度，首尾交叠，接缝听不出来"""
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(OLD / src), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"])
    x = np.frombuffer(raw, "<f4").astype(np.float64).reshape(-1, 2)
    seam(name, x[: min(len(x), 18 * SR)])


def seam(name, x):
    n = round(1.2 * SR)
    k = np.linspace(0, np.pi / 2, n)[:, None]
    head = x[:n] * np.sin(k) + x[-n:] * np.cos(k)
    x = np.concatenate([head, x[n:-n]])
    x *= 10 ** (-26 / 20) / np.sqrt((x**2).mean())
    save(name, np.clip(x, -0.95, 0.95), "2")


def brook():
    """流水。旧版的水泡是两千赫上下一声声往上挑的单音，贴着河走像在“吱吱”叫。
    这里以低沉的水声为底，水泡放低、放密、放轻，听不出单独一声"""
    n = 18 * SR
    r = np.random.default_rng(77)
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1)
    shape = np.exp(-(np.log2(f / 420) ** 2) / 2.6) + 0.1 * np.exp(-(np.log2(f / 1500) ** 2) / 1.6)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for ch in range(2):
        x = np.fft.irfft(np.fft.rfft(r.standard_normal(n)) * shape, n)
        sway = sum(np.sin(2 * np.pi * k * t / 18 + r.uniform(0, 6.28)) / k**0.5 for k in (2, 5, 9, 17))
        out[:, ch] = x / x.std() * (1 + 0.13 * sway)
    for _ in range(18 * 260):
        hz, at = 260 * 2 ** r.uniform(0, 1.7), r.integers(0, n - SR // 8)
        k = np.arange(int(SR * r.uniform(0.02, 0.055))) / SR
        b = np.sin(2 * np.pi * hz * (k + 1.5 * k * k)) * np.hanning(len(k)) * r.uniform(0.2, 1.1) ** 1.5
        pan = r.uniform(0.25, 0.75)
        out[at : at + len(k)] += b[:, None] * [1 - pan, pan]
    return out


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    want = tuple(sys.argv[1:])
    ok = lambda n: not want or n.startswith(want)  # noqa: E731
    for n, (fn, i) in MAKE.items():
        if ok(n):
            write(n, fn(i))
    for n, f in {**STEPS, **KEEP}.items():
        if ok(n):
            write(n, filt(old(f), hi=1500) if n in STEPS else old(f))  # 踩水声去掉尖的那一截
    for n, f in LOOPS.items():
        if ok(n):
            loop(n, f)
    if ok("amb_brook"):
        seam("amb_brook", brook())
    done = list(OUT.glob("*.ogg"))
    print(len(done), "个文件", sum(f.stat().st_size for f in done) // 1024, "KB")
