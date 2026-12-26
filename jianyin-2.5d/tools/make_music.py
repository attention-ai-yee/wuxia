"""重新编配配乐：旋律沿用 tools/audio/songbook.py，弹拨、鼓、锣全部改用真实乐器录音。

用法：python tools/make_music.py [曲名…]    曲名：valley bamboo highlands encounter summit
需要 numpy scipy 和 ffmpeg，输出 assets/audio/<曲名>.mp3。

旧编配电子感重的三个来源，这里逐一换掉：
  弦音由正弦波逐个泛音叠成        → 尼龙弦、钢弦、扬琴的单音录音
  鼓声叠了正弦低音，锣完全合成    → 只用录音
  箫、二胡掺了合成气声与锯齿弓弦  → 只用长笛、小提琴录音
"""
import json
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / "tools/audio"))
import songbook  # noqa: E402
from library import change_speed, decode, play, recorded  # noqa: E402
from voices import SR, clock, filt, halo, rand, rise, rms  # noqa: E402

TONES = ROOT / "tools/tones"
INDEX = json.loads((TONES / "index.json").read_text("utf8"))
OUT = ROOT / "assets/audio"
SECONDS = {"qin": 4.2, "zheng": 3.0, "pi": 1.9}
# 高频上限：古琴最暗，力度越轻越暗
BRIGHT = {"qin": 3600, "zheng": 6800, "pi": 7600}


@lru_cache(None)
def tone(name):
    return decode(TONES / f"{name}.flac")


def bend(turn, t):
    """吟猱绰注：-1 上滑入音，-2 按后下滑，正数为推弦再放回"""
    if turn == -1:
        return -1.9 * (1 - rise(t, 0.03, 0.13))
    if turn == -2:
        return -1.8 * rise(t, 0.3, 0.22)
    if turn:
        return turn * rise(t, 0.09, 0.14) * (1 - rise(t, 0.38, 0.2))
    return np.zeros_like(t)


@lru_cache(2048)
def string(kind, n, variant=0, turn=0, soft=0):
    if kind == "fan":
        return play("harp", n, 2.9, variant, 0.0)
    if kind == "pi" and n < 56:
        kind = "zheng"
    near = sorted((k for k, v in INDEX.items() if v["kind"] == kind), key=lambda k: abs(INDEX[k]["note"] - n))
    # 同一个音反复弹时换用邻近的另一段录音，不会一模一样
    key = near[1] if variant == 2 and abs(INDEX[near[1]]["note"] - n) < 5 else near[0]
    src, rng = tone(key), rand(n * 131 + variant * 17 + int(turn * 7) + 5)
    shift = n - INDEX[key]["note"] + rng.uniform(-0.035, 0.035)
    sec = min(SECONDS[kind], len(src) / SR / 2 ** (max(shift, shift + turn) / 12) - 0.01)
    t = clock(sec)
    vib = rise(t, 0.22, 0.3) * np.sin(2 * np.pi * 4.6 * t) * (0.14 if turn else 0.025)
    y = change_speed(src, 2 ** ((shift + bend(turn, t) + vib) / 12), sec)
    # 录音末尾还有余音，按自然衰减收掉
    y = y * np.exp(-3.2 * np.clip(t / sec - 0.45, 0, 1) ** 2 * 4) * (1 - rise(t, sec - 0.12, 0.115))
    y = filt(y, lo=60 if kind == "qin" else 110, hi=BRIGHT[kind] * (0.62 if soft else 1))
    return (y / max(0.02, rms(y[: int(SR * 0.22)]) * 2.7)).astype(np.float32)


@lru_cache(64)
def skin(kind, level=1):
    take = ["pp", "mf", "f"][level]
    name, speed, sec = {
        "drum": (f"EthnicLargeMallet_hit_{take}_1", 0.9, 1.7),
        "rim": (f"EthnicLargeSticks_hit_{take}_1", 1.05, 1.15),
        "bass": (f"BDrumNewhit_v{6 if level > 1 else 4}_rr1_Sum", 0.97, 2.5),
        "wood": ("claves_mf" if level else "claves_mp", 0.62, 0.38),
        "iron": ("Anvil_Hit1_v1_Sum", 0.68, 1.8),
    }[kind]
    src = recorded(name)
    t = clock(min(sec, len(src) / SR / speed - 0.01))
    y = change_speed(src, speed, t[-1] + 1 / SR)
    if kind == "drum":
        big = change_speed(tone("drum_Drum"), 0.86, min(t[-1], 1.1))
        y[: len(big)] += 0.55 * big[: len(y)] * rms(y[:4410]) / rms(big[:4410])
    if kind == "wood":
        y = filt(y, lo=250, hi=3200)
    y = y * (1 - rise(t, t[-1] - 0.17, 0.17))
    return (y * 0.34 / max(0.013, rms(y[: round(SR * 0.198)]))).astype(np.float32)


def gong(freq=102.0, length=4.4):
    src, speed = tone("gong_Crash"), 0.3 + freq / 1000
    t = clock(min(length, len(src) / SR / speed - 0.01))
    y = filt(change_speed(src, speed, t[-1] + 1 / SR), lo=70, hi=3400) * rise(t, 0, 0.012) * (1 - rise(t, t[-1] * 0.5, t[-1] * 0.49))
    return y * 0.5 / max(0.01, rms(y[: SR // 2]))


class Song(songbook.Song):
    def pluck(self, at, n, g=0.68, kind="zheng", turn=0, pan=None):
        pan = dict(qin=-0.26, pi=0.37, zheng=0.169, fan=0.45)[kind] if pan is None else pan
        delay = self.r.normal(0, 0.006 if kind == "pi" else 0.011)
        y = string(kind, n, int(self.r.integers(0, 3)), turn, int(g < 0.33))
        self.add(at, y, g * self.r.uniform(0.84, 1.1) * 0.8, pan, 0.4, delay)

    def tremolo(self, at, n, beats, vol, kind="pi"):
        # 手轮指不会完全均匀：间隔和力度都带起伏
        count = max(3, round(beats * self.q * 9.2))
        for i in range(count):
            f = (i + self.r.uniform(-0.12, 0.12)) / count
            g = vol * (0.42 + 0.5 * np.sin(max(0, f) * np.pi)) * (0.8 if i % 2 else 1.0)
            self.pluck(at + beats * max(0, f), n, g, kind, pan=0.36)

    def lead(self, at, part, kind="xiao", volume=0.55, pan=-0.09):
        if kind not in ("xiao", "di", "hu"):
            return super().lead(at, part, kind, volume, pan)
        voice, gain, room = ("solo", 0.93, 0.5) if kind == "hu" else ("flute", 1.02, 0.44)
        for entry in part:
            pos, n, beats, start, end, dyn = (list(entry) + [0, 0, 1][len(entry) - 3 :])[:6]
            sec = round(beats * self.q, 4) + 0.09
            y = play(voice, n, sec, int(self.r.integers(0, 4)), start, end)
            if kind == "xiao":
                y = filt(y, lo=120, hi=2600)
            self.add(at + pos, y, volume * dyn * self.r.uniform(0.9, 1.06) * gain, pan, room, self.r.normal(0, 0.012))

    def master_track(self, live=False):
        # 去掉原来跟着拍子走的回声，只留一间屋子的自然混响
        wet = halo(self.send, 1.3 if live else 2.0, 0.022, 5200, 6222, loop=True)
        mix = filt(np.concatenate([self.master + wet * (0.5 if live else 0.62)] * 2), lo=38, hi=12500)[self.n :]
        win = 2205
        length = len(mix) // win * win
        strength = np.sqrt(np.mean(mix[:length].reshape(-1, win, 2) ** 2, axis=(1, 2)))
        avg = np.sqrt(sum(np.roll(strength, i) ** 2 for i in range(-3, 11)) / 14)
        curve = np.clip((0.153 / np.maximum(0.057, avg)) ** 0.3, 0.55, 1.35)
        mix = mix * np.interp(np.arange(len(mix)), np.arange(len(avg)) * win, curve, period=len(mix))[:, None]
        mix *= 10 ** ((-17 if live else -18.5) / 20) / rms(mix)
        mix = 0.9 * np.tanh(mix / 0.9)
        # 首尾接平，循环处不会咔嗒一声
        k = int(SR * 0.008)
        mix[-k:] += rise(np.arange(k), 0, k - 1)[:, None] * (mix[0] - mix[-1])
        print(f"{self.name:10} {len(mix) / SR:6.1f} 秒  峰值 {20 * np.log10(abs(mix).max()):.1f} dB")
        subprocess.run(
            ["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-",
             "-codec:a", "libmp3lame", "-q:a", "3", "-metadata", "title=" + self.name, str(OUT / f"{self.name}.mp3")],
            input=mix.astype("<f4").tobytes(), check=True)


songbook.Song, songbook.gong, songbook.skin = Song, gong, skin
TRACKS = {
    "valley": songbook.valley, "bamboo": songbook.bamboo, "highlands": songbook.highlands,
    "encounter": songbook.duel, "summit": lambda: songbook.duel(True),
}
if __name__ == "__main__":
    for name in sys.argv[1:] or TRACKS:
        TRACKS[name]()
