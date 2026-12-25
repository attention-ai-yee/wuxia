"""生成 2.5D 版的音效，写到 assets/audio/sfx/*.ogg。

    python3 tools/make_sfx.py            全部重做
    python3 tools/make_sfx.py hit_ step_ 只做名字以这些开头的

鼓、铁砧、木梆是 VSCO 2 CE（CC0）的真实录音，其余为滤波噪声与泛音合成。
脚步、虫鸟、风声、流水取自旧版 Demo（同样由本项目制作）。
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
    t = clock(dur)
    return np.sin(phase(f * (1 + drop * np.exp(-t * 45)))) * release(t, decay, 0.0012)


def burst(seed, lo, hi, decay, dur=0.5, attack=0.0008):
    t = clock(dur)
    return norm(air(rand(seed), t, lo, hi) * release(t, decay, attack))


def steel(seed, f, decay, dur=1.6, bright=1.0):
    """铁器相击：不成整数倍的泛音，每个泛音成对微微拍频，高音先灭"""
    t, r = clock(dur), rand(seed)
    out = np.zeros_like(t)
    for i, k in enumerate([1.0, 1.52, 2.09, 2.76, 3.41, 4.23, 5.37, 6.8]):
        k *= r.uniform(0.985, 1.015)
        if f * k > 15000:
            break
        g = bright**i / (1 + i * 0.32) * r.uniform(0.7, 1.2)
        a = TAU * f * k * t + r.uniform(0, 6)
        out += g * (np.sin(a) + 0.7 * np.sin(a * (1 + r.uniform(0.0008, 0.0026)))) * release(t, decay / (1 + i * 0.42), 0.0006)
    return norm(out)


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
def _(i):
    return mix(0.28, (0, 1, swish(11 + i, 0.24, 260, 760 + i * 90, 0.36, 0.17, 0.62)), (0.02, 0.16, grains(41 + i, 0.16, 12, 1800, 6000)))


@sound("swing_sword_1", "swing_sword_2", "swing_sword_3")
def _(i):
    x = mix(0.42, (0, 1, swish(21 + i, 0.32, 620, 2700 + i * 260, 0.38, 0.15, 0.42)), (0, 0.45, swish(31 + i, 0.32, 260, 900, 0.44, 0.19, 0.6)))
    return add(x, steel(51 + i, 2350 + i * 190, 0.09, 0.3, 0.7) * rise(clock(0.3), 0, 0.03), 0.07, 0.07)


@sound("swing_saber_1", "swing_saber_2", "swing_saber_3")
def _(i):
    x = mix(0.5, (0, 1, swish(61 + i, 0.42, 300, 1350 + i * 120, 0.42, 0.17, 0.5)), (0, 0.8, swish(71 + i, 0.42, 110, 380, 0.46, 0.2, 0.55)))
    return add(x, steel(81 + i, 1320 + i * 90, 0.1, 0.3, 0.6) * rise(clock(0.3), 0, 0.03), 0.12, 0.05)


@sound("swing_heavy_1", "swing_heavy_2")
def _(i):
    return mix(0.66, (0, 1, swish(91 + i, 0.56, 180, 1050 + i * 140, 0.5, 0.17, 0.62)), (0, 0.9, swish(95 + i, 0.56, 70, 240, 0.52, 0.2, 0.6)), (0.16, 0.25, grains(97 + i, 0.3, 20, 900, 5000, 0.006)))


# ---------- 命中 ----------
@sound("hit_fist_1", "hit_fist_2", "hit_fist_3", "hit_fist_4")
def _(i):
    s = [1.35, 1.5, 1.22, 1.42][i]
    return tail(mix(0.42, (0, 0.8, drum("EthnicLargeMallet_hit_f_1", s, 0.4)), (0, 0.75, thump(92 + i * 9, 0.055, 0.35)), (0, 0.6, burst(101 + i, 500, 2600, 0.016)), (0.004, 0.3, grains(111 + i, 0.12, 14, 1500, 6500))), 0.22, 0.12, i)


@sound("hit_blade_1", "hit_blade_2", "hit_blade_3", "hit_blade_4")
def _(i):
    cut = sweep(121 + i, 0.2, lambda u: (5200 * (0.17 ** u) + 500, np.exp(-u * 4.2) * min(1, u * 40)), 0.6)
    return tail(mix(0.42, (0, 0.95, cut), (0.006, 0.6, burst(131 + i, 260, 1300, 0.032)), (0.004, 0.7, thump(104 + i * 11, 0.05, 0.3)), (0, 0.16, steel(141 + i, 2900 + i * 230, 0.07, 0.3)), (0.02, 0.22, grains(151 + i, 0.16, 16, 900, 4200, 0.007))), 0.22, 0.12, i + 9)


@sound("hit_qi_1", "hit_qi_2", "hit_qi_3")
def _(i):
    zip_ = sweep(161 + i, 0.16, lambda u: (3800 * (0.12 ** u) + 260, np.exp(-u * 3.6) * min(1, u * 30)), 0.45)
    return tail(mix(0.5, (0, 0.8, zip_), (0, 0.7, thump(130 + i * 16, 0.07, 0.4, 2.2)), (0, 0.4, burst(171 + i, 700, 3400, 0.014)), (0.005, 0.14, norm(wire("pi", 81 + i * 2)[: round(0.4 * SR)].astype(float)))), 0.3, 0.16, i + 19)


@sound("hit_dart_1", "hit_dart_2", "hit_dart_3")
def _(i):
    return mix(0.2, (0, 0.9, burst(181 + i, 2200, 7800, 0.007, 0.15)), (0.002, 0.6, burst(191 + i, 420, 1500, 0.017, 0.15)), (0, 0.25, steel(201 + i, 4100 + i * 300, 0.035, 0.15)))


@sound("hit_heavy_1", "hit_heavy_2", "hit_heavy_3")
def _(i):
    return tail(mix(0.9, (0, 1, drum(BASS, 1.25 - i * 0.09, 0.8)), (0, 0.7, drum(RIM, 0.9 + i * 0.07, 0.6)), (0, 0.55, burst(211 + i, 380, 2100, 0.03)), (0.01, 0.35, grains(221 + i, 0.3, 26, 700, 4600, 0.009))), 0.4, 0.17, i + 29)


# ---------- 格挡、弹反、破绽、受伤 ----------
@sound("block_1", "block_2", "block_3")
def _(i):
    return tail(mix(0.6, (0, 0.55, steel(231 + i, 780 + i * 110, 0.11, 0.6, 0.86)), (0, 0.6, drum(IRON, 1.05 + i * 0.11, 0.35) * np.exp(-clock(0.35) * 14)), (0, 0.5, thump(150 + i * 14, 0.04, 0.3)), (0, 0.35, burst(241 + i, 1500, 6800, 0.009))), 0.25, 0.12, i + 39)


@sound("parry_1", "parry_2")
def _(i):
    return tail(mix(1.7, (0, 0.62, steel(251 + i, 1180 + i * 130, 0.5, 1.6, 0.93)), (0, 0.62, drum(IRON, 1.32 + i * 0.12, 1.4)), (0.0, 0.5, burst(261 + i, 2600, 11000, 0.012)), (0, 0.55, thump(120, 0.07, 0.4)), (0.03, 0.2, swish(263 + i, 0.5, 900, 3600, 0.3, 0.25, 0.4))), 0.9, 0.2, i + 49)


@sound("stagger")
def _(i):
    return tail(mix(1.3, (0, 1, drum(BASS, 0.98, 1.2)), (0, 0.6, drum(RIM, 0.72, 0.8)), (0.0, 0.2, steel(271, 610, 0.14, 1.0, 0.9)), (0.02, 0.5, grains(272, 0.5, 40, 500, 5200, 0.011)), (0, 0.45, burst(273, 300, 1800, 0.05))), 0.7, 0.22, 59)


@sound("hurt_1", "hurt_2", "hurt_3")
def _(i):
    return tail(mix(0.6, (0, 1, thump(74 + i * 6, 0.09, 0.5)), (0, 0.65, drum("EthnicLargeMallet_hit_f_1", 0.86 + i * 0.06, 0.5)), (0, 0.95, burst(281 + i, 420, 1700, 0.04)), (0.01, 0.4, swish(291 + i, 0.3, 400, 1300, 0.3, 0.2))), 0.3, 0.12, i + 69)


@sound("fall_1", "fall_2")
def _(i):
    x = mix(1.0, (0, 0.35, swish(301 + i, 0.4, 260, 800, 0.35, 0.25)), (0.34, 1, drum("EthnicLargeMallet_hit_mf_1", 0.8 + i * 0.1, 0.5)), (0.34, 0.8, thump(68 + i * 6, 0.07, 0.4)), (0.47, 0.45, drum("EthnicLargeMallet_hit_pp_1", 1.0, 0.4)))
    return add(x, grains(311 + i, 0.4, 34, 700, 4800, 0.009), 0.33, 0.4)


@sound("cue")
def _(i):  # 敌人出手前的兵器闪光
    return mix(0.4, (0, 0.8, steel(321, 2650, 0.075, 0.35, 0.9)), (0, 0.35, burst(322, 4200, 11000, 0.01, 0.2)), (0.03, 0.35, steel(323, 3540, 0.05, 0.3, 0.8)))


# ---------- 身法、弓矢 ----------
@sound("dash_1", "dash_2", "dash_3")
def _(i):
    return mix(0.5, (0, 1, swish(331 + i, 0.42, 240, 1150 + i * 130, 0.24, 0.2, 0.62)), (0, 0.4, grains(341 + i, 0.3, 30, 1400, 7000, 0.006)), (0, 0.4, burst(351 + i, 180, 700, 0.03)))


@sound("blink")
def _(i):
    x = sweep(361, 0.55, lambda u: (300 * 14 ** (1 - abs(u * 2 - 1)), np.sin(np.pi * u) ** 1.4), 0.38)
    return tail(mix(0.7, (0, 1, x), (0.26, 0.4, thump(150, 0.06, 0.3))), 0.5, 0.25, 79)


@sound("bow_1", "bow_2")
def _(i):
    s = norm(wire("qin", 46 + i * 3)[: round(0.35 * SR)].astype(float)) * np.exp(-clock(0.35) * 16)
    return mix(0.5, (0, 0.9, s), (0, 0.6, drum(WOOD, 0.7 + i * 0.08, 0.2)), (0.015, 0.7, swish(371 + i, 0.34, 900, 3300, 0.2, 0.2, 0.4)))


@sound("throw")
def _(i):
    x = np.zeros(round(0.5 * SR))
    for k in range(9):
        add(x, swish(381 + k, 0.2, 1700, 5200 + k * 220, 0.3, 0.16, 0.35), k * 0.017, 0.5 + 0.06 * k)
        add(x, steel(391 + k, 3300 + k * 260, 0.03, 0.12), k * 0.017, 0.16)
    return x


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
    beam = sweep(411, 0.62, lambda u: (4600 * (0.07 ** u) + 180, np.exp(-u * 3.4) * min(1, u * 60)), 0.42)
    return tail(mix(1.0, (0, 1, beam), (0, 0.9, thump(88, 0.13, 0.7, 3)), (0, 0.6, drum(RIM, 0.95, 0.6)), (0, 0.45, burst(412, 900, 5200, 0.02)), (0.0, 0.3, drum(IRON, 0.62, 0.8))), 0.8, 0.22, 89)


@sound("skill_liumai_1", "skill_liumai_2", "skill_liumai_3", "skill_liumai_4", "skill_liumai_5", "skill_liumai_6")
def _(i):  # 六脉各应一音，如琵琶轮指，剑气随弦而出
    pluck = norm(wire("pi", [69, 72, 74, 76, 79, 81][i])[: round(0.5 * SR)].astype(float)) * np.exp(-clock(0.5) * 5)
    cut = sweep(421 + i, 0.26, lambda u: (5400 * (0.2 ** u), np.exp(-u * 3.4) * min(1, u * 40)), 0.34)
    return tail(mix(0.6, (0, 0.62, pluck), (0, 0.9, cut)), 0.4, 0.14, i + 99)


@sound("skill_yiyang")
def _(i):
    p = norm(wire("fan", 81).astype(float))[: round(1.2 * SR)]
    cut = sweep(431, 0.3, lambda u: (2600 * (2.0 ** u), np.exp(-u * 4) * min(1, u * 40)), 0.26)
    return tail(mix(1.3, (0, 0.9, cut), (0.01, 0.7, p), (0, 0.5, thump(190, 0.05, 0.3))), 0.8, 0.25, 109)


@sound("skill_taiji")
def _(i):  # 剑圈：来回流转的风
    x = sweep(441, 1.5, lambda u: (620 + 520 * np.sin(u * 15.7), (0.55 + 0.45 * np.sin(u * 15.7 - 0.6)) * np.sin(np.pi * min(1, u * 1.6 if u < 0.31 else 0.5 + (u - 0.31) * 0.72))), 0.5)
    return tail(mix(1.6, (0, 1, x), (0, 0.16, steel(442, 1480, 0.7, 1.5, 0.75) * rise(clock(1.5), 0, 0.08)), (0, 0.4, thump(82, 0.2, 0.7, 0.4))), 0.8, 0.2, 119)


@sound("skill_dragon")
def _(i):  # 降龙掌：低吼加鼓
    t = clock(1.3)
    f = 74 + 46 * np.exp(-((t - 0.16) / 0.16) ** 2) - 22 * t
    p = phase(f)
    roar = np.tanh(2.2 * (np.sin(p) + 0.55 * np.sin(2.01 * p + 1) + 0.4 * np.sin(3.02 * p) + 0.5 * filt(rand(451).normal(0, 1, len(t)), 90, 800)))
    roar = filt(roar, 60, 1500) * rise(t, 0, 0.05) * np.exp(-t * 2.8)
    wind = sweep(452, 1.0, lambda u: (1700 * (0.16 ** u) + 150, np.exp(-u * 2.6) * min(1, u * 14)), 0.62)
    return tail(mix(1.5, (0, 0.95, norm(roar)), (0, 0.8, wind), (0, 1, drum(BASS, 0.86, 1.3)), (0, 0.5, drum(RIM, 0.66, 0.8))), 1.0, 0.22, 129)


@sound("skill_bell")
def _(i):  # 金钟罩
    t = clock(2.6)
    x = np.zeros_like(t)
    for k, (r, g, d) in enumerate([(0.5, 0.8, 1.1), (1, 1, 0.9), (1.19, 0.55, 0.7), (1.56, 0.4, 0.55), (2.0, 0.5, 0.45), (2.66, 0.3, 0.3), (3.0, 0.2, 0.25), (4.1, 0.14, 0.16)]):
        x += g * (np.sin(TAU * 236 * r * t + k) + 0.6 * np.sin(TAU * 236 * r * 1.0016 * t)) * release(t, d, 0.002)
    return tail(mix(2.7, (0, 1, norm(x)), (0, 0.4, drum(IRON, 0.5, 0.6)), (0, 0.4, thump(70, 0.15, 0.6))), 1.0, 0.2, 139)


@sound("skill_break")
def _(i):  # 破军刀、裂地
    return tail(mix(1.5, (0, 1, drum(BASS, 0.78, 1.4)), (0, 0.7, drum(RIM, 0.6, 0.9)), (0, 0.6, burst(461, 160, 1100, 0.11, 0.8)), (0.03, 0.6, grains(462, 1.0, 90, 350, 4200, 0.014, 0.3)), (0, 0.35, steel(463, 520, 0.2, 0.8, 0.7))), 0.9, 0.2, 149)


@sound("skill_flash")
def _(i):  # 独孤九剑：剑光一闪
    x = sweep(471, 0.3, lambda u: (1500 * (5.0 ** u), np.exp(-(((u - 0.45) / 0.22) ** 2))), 0.36)
    return tail(mix(0.7, (0, 1, x), (0.1, 0.3, steel(472, 2900, 0.22, 0.6, 0.86))), 0.5, 0.18, 159)


@sound("skill_lingbo")
def _(i):
    x = sweep(481, 0.9, lambda u: (420 + 900 * u + 260 * np.sin(u * 20), np.sin(np.pi * u) ** 0.8), 0.45)
    notes = np.zeros(round(1.3 * SR))
    for k, n in enumerate([74, 76, 79, 81, 86]):
        add(notes, norm(wire("fan", n).astype(float)), 0.05 + k * 0.07, 0.4 + 0.08 * k)
    return tail(mix(1.4, (0, 0.8, x), (0, 0.45, notes)), 0.8, 0.25, 169)


@sound("skill_palm")
def _(i):  # 远掌、气弹
    x = sweep(491, 0.6, lambda u: (950 * (0.22 ** u) + 120, np.exp(-u * 3) * min(1, u * 16)), 0.66)
    return tail(mix(1.0, (0, 0.9, x), (0, 1, thump(76, 0.14, 0.7, 1.8)), (0, 0.5, drum("EthnicLargeMallet_hit_f_1", 0.7, 0.8))), 0.7, 0.2, 179)


@sound("skill_fan_1", "skill_fan_2")
def _(i):  # 扇面飞射
    x = sweep(501 + i, 0.4, lambda u: (3000 * (0.25 ** u), np.exp(-u * 3.4) * min(1, u * 24)), 0.5)
    return tail(mix(0.6, (0, 1, x), (0, 0.5, thump(170, 0.05, 0.3))), 0.4, 0.15, 189)


@sound("skill_sword_rain_1", "skill_sword_rain_2", "skill_sword_rain_3")
def _(i):  # 飞剑落地
    return tail(mix(0.7, (0, 0.8, sweep(511 + i, 0.18, lambda u: (4800 * (0.2 ** u), u**0.6 * (1 - u) ** 0.5), 0.36)), (0.13, 0.7, steel(521 + i, 1650 + i * 170, 0.16, 0.5)), (0.13, 0.8, drum(RIM, 1.1 + 0.08 * i, 0.4))), 0.4, 0.14, 199 + i)


@sound("freeze")
def _(i):
    x = np.zeros(round(1.1 * SR))
    r = rand(531)
    for _k in range(16):
        add(x, steel(int(r.integers(1e9)), r.uniform(2600, 6200), r.uniform(0.03, 0.14), 0.5, 0.8), abs(r.normal(0, 0.13)), r.uniform(0.15, 0.6))
    return tail(mix(1.2, (0, 0.9, norm(x)), (0, 0.5, grains(532, 0.4, 40, 2600, 9000, 0.005))), 0.7, 0.2, 209)


@sound("rage")
def _(i):  # 首领怒起、绝技起手
    x = sweep(541, 0.9, lambda u: (140 * (5.5 ** u), u**1.3 * (1 - max(0, u - 0.94) * 14)), 0.75)
    return tail(mix(1.9, (0, 0.6, x), (0.0, 0.9, drum(BASS, 0.7, 1.0)), (0.2, 0.7, drum(BASS, 0.76, 1.0)), (0.36, 0.7, drum(BASS, 0.82, 1.0)), (0.5, 1, drum(BASS, 0.66, 1.3)), (0.5, 0.4, drum(RIM, 0.6, 0.8))), 0.9, 0.2, 219)


@sound("ult")
def _(i):  # 绝技出手
    x = sweep(551, 1.1, lambda u: (3600 * (0.06 ** u) + 90, np.exp(-u * 2.6) * min(1, u * 40)), 0.7)
    return tail(mix(2.2, (0, 0.8, x), (0, 1, drum(BASS, 0.6, 2.0)), (0, 0.6, drum(RIM, 0.55, 1.0)), (0, 0.16, steel(552, 420, 0.3, 1.8, 0.92)), (0.03, 0.4, grains(553, 1.2, 80, 400, 4500, 0.014))), 1.2, 0.25, 229)


# ---------- 兵器收放 ----------
@sound("draw")
def _(i):
    x = sweep(561, 0.42, lambda u: (2300 + 2600 * u, (0.35 + 0.65 * u) * (1 - max(0, u - 0.85) * 5)), 0.3)
    return tail(mix(1.4, (0, 0.55, x), (0.0, 0.3, grains(562, 0.35, 30, 2600, 8000, 0.004, 0.5)), (0.36, 0.5, steel(563, 1980, 0.4, 1.0, 0.9))), 0.6, 0.18, 239)


@sound("sheath")
def _(i):
    x = sweep(571, 0.34, lambda u: (4200 - 2700 * u, 0.4 + 0.6 * u), 0.3)
    return mix(0.6, (0, 0.5, x), (0.31, 1, drum(WOOD, 0.6, 0.25)), (0.31, 0.5, thump(170, 0.03, 0.2)), (0.31, 0.2, steel(572, 1500, 0.05, 0.25)))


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
STEPS = {f"step_{k}_{i + 1}": f"{k}{s}.wav" for k in ("soil", "tile", "wood", "snow", "water") for i, s in enumerate(("", "_b", "_c"))}
KEEP = {"bird_1": "bird.wav", "bird_2": "bird_b.wav", "bird_3": "bird_c.wav", "coins": "coins.wav", "page": "page.wav", "learn": "learn.wav", "good": "good.wav", "heal": "heal.wav", "temple_bell": "temple.wav"}
LOOPS = {"amb_brook": "brook.ogg", "amb_breeze": "breeze.ogg", "amb_wind": "summit_wind.ogg", "amb_crickets": "crickets.ogg"}


def loop(name, src):
    """环境循环：统一平均响度，首尾交叠，接缝听不出来"""
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(OLD / src), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"])
    x = np.frombuffer(raw, "<f4").astype(np.float64).reshape(-1, 2)
    x = x[: min(len(x), 18 * SR)]
    n = round(1.2 * SR)
    k = np.linspace(0, np.pi / 2, n)[:, None]
    head = x[:n] * np.sin(k) + x[-n:] * np.cos(k)
    x = np.concatenate([head, x[n:-n]])
    x *= 10 ** (-26 / 20) / np.sqrt((x**2).mean())
    save(name, np.clip(x, -0.95, 0.95), "2")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    want = tuple(sys.argv[1:])
    ok = lambda n: not want or n.startswith(want)  # noqa: E731
    for n, (fn, i) in MAKE.items():
        if ok(n):
            write(n, fn(i))
    for n, f in {**STEPS, **KEEP}.items():
        if ok(n):
            write(n, old(f))
    for n, f in LOOPS.items():
        if ok(n):
            loop(n, f)
    done = list(OUT.glob("*.ogg"))
    print(len(done), "个文件", sum(f.stat().st_size for f in done) // 1024, "KB")
