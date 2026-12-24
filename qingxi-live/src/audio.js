// 预解码 Web Audio SFX 缓冲 + 分区古风原创配乐（零重复网络请求、零 ERR_ABORTED、零延迟播放）

const SFX_FILES = {
  slash: './assets/audio/slash.wav',
  heavycut: './assets/audio/heavycut.wav',
  backcut: './assets/audio/backcut.wav',
  circlecut: './assets/audio/circlecut.wav',
  deflect: './assets/audio/deflect.wav',
  dash: './assets/audio/dash.wav',
  draw: './assets/audio/draw.wav',
  heal: './assets/audio/heal.wav',
  coins: './assets/audio/coins.wav',
  chime: './assets/audio/chime.wav',
  learn: './assets/audio/learn.wav',
  strike: './assets/audio/strike.wav',
  wound: './assets/audio/wound.wav',
  ui: './assets/audio/ui.wav',
};

const BGM_FILES = {
  town: './assets/bgm/qingxi.mp3',
  grove: './assets/bgm/bamboo.mp3',
  fort: './assets/bgm/battle.mp3',
};

export class WuxiaAudio {
  constructor() {
    this.muted = false;
    this.unlocked = false;
    this.ctx = null;
    this.buffers = {};
    this.loadingBuffers = false;
    this.bgmMap = {};
    this.currentBgmKey = null;
    this.rainNode = null;
    this.rainGain = null;
    this.isRain = false;
  }

  unlock() {
    this.unlocked = true;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.loadingBuffers) {
      this.loadingBuffers = true;
      this._preloadAllSfx();
    }
    if (this.currentBgmKey && !this.muted) {
      const a = this._getBgm(this.currentBgmKey);
      if (a && a.paused) a.play().catch(() => {});
    }
    if (this.isRain && !this.rainNode) {
      this._startRain();
    }
  }

  _getBgm(key) {
    if (!this.bgmMap[key] && BGM_FILES[key]) {
      const a = new Audio(BGM_FILES[key]);
      a.loop = true;
      a.volume = 0.22;
      a.muted = this.muted;
      this.bgmMap[key] = a;
    }
    return this.bgmMap[key] || null;
  }

  async _preloadAllSfx() {
    if (!this.ctx) return;
    await Promise.all(
      Object.entries(SFX_FILES).map(async ([k, url]) => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          this.buffers[k] = await this.ctx.decodeAudioData(arr);
        } catch {
          // ignore decode error
        }
      })
    );
  }

  toggleMute() {
    this.muted = !this.muted;
    for (const a of Object.values(this.bgmMap)) {
      a.muted = this.muted;
      if (!this.muted && this.unlocked && this.currentBgmKey && this.bgmMap[this.currentBgmKey] === a && a.paused) {
        a.play().catch(() => {});
      }
    }
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(this.muted || !this.isRain ? 0 : 0.055, this.ctx.currentTime, 0.15);
    }
    return this.muted;
  }

  setRegionMusic(regionId) {
    const key = regionId === 'fort' ? 'fort' : regionId === 'grove' || regionId === 'valley' ? 'grove' : 'town';
    if (key === this.currentBgmKey) return;
    if (this.currentBgmKey && this.bgmMap[this.currentBgmKey]) {
      this.bgmMap[this.currentBgmKey].pause();
    }
    this.currentBgmKey = key;
    if (this.unlocked && !this.muted) {
      const a = this._getBgm(key);
      if (a) {
        a.currentTime = 0;
        a.play().catch(() => {});
      }
    }
  }

  setRain(enabled) {
    this.isRain = enabled;
    if (!this.ctx) return;
    if (enabled && !this.rainNode) this._startRain();
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(enabled && !this.muted ? 0.055 : 0, this.ctx.currentTime, 0.25);
    }
  }

  _startRain() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * 2, sr);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = (last + 0.06 * (Math.random() * 2 - 1)) / 1.06;
      d[i] = last * 2.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    const gain = this.ctx.createGain();
    gain.gain.value = this.isRain && !this.muted ? 0.055 : 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
    this.rainNode = src;
    this.rainGain = gain;
  }

  _playSfx(key, volume = 0.5, rateJitter = 0.08) {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const buf = this.buffers[key];
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() - 0.5) * rateJitter * 2;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  playSwordSlash(combo = 0) {
    this._playSfx(combo === 0 ? 'slash' : combo === 1 ? 'backcut' : 'heavycut', 0.45);
  }
  playHeavySweep() {
    this._playSfx('circlecut', 0.58);
  }
  playDart() {
    this._playSfx('draw', 0.42, 0.14);
  }
  playHit(heavy = false) {
    this._playSfx(heavy ? 'wound' : 'strike', heavy ? 0.55 : 0.42);
  }
  playParry() {
    this._playSfx('deflect', 0.62);
  }
  playDash() {
    this._playSfx('dash', 0.48);
  }
  playDrink() {
    this._playSfx('heal', 0.52, 0.04);
  }
  playPickup() {
    this._playSfx('coins', 0.5, 0.05);
  }
  playRegionChime() {
    this._playSfx('chime', 0.42, 0.02);
  }
  playLearn() {
    this._playSfx('learn', 0.56, 0.01);
  }
  playAlert() {
    this._playSfx('ui', 0.36, 0.05);
  }
}
