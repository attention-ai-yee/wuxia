// 声音：采样音效 + 合成的内力声，配乐按场景与战斗交叉淡入
const FILES = ['backcut', 'bird', 'chime', 'circlecut', 'coins', 'dash', 'deflect', 'draw', 'heal', 'heavycut', 'learn', 'reversal', 'slash', 'step', 'strike', 'ui', 'weight', 'wound', 'page', 'good'];
export class Audio {
  constructor() { this.buf = {}; this.vol = { music: .5, sfx: .8 }; this.last = {}; }
  async init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext(); this.sfx = c.createGain(); const lim = c.createDynamicsCompressor(); this.sfx.connect(lim).connect(c.destination); this.setVol();
    await Promise.all(FILES.map(async n => { try { this.buf[n] = await c.decodeAudioData(await (await fetch(`assets/audio/${n}.ogg`)).arrayBuffer()); } catch { /* 单个音效缺失不影响游戏 */ } }));
  }
  setVol() { if (this.sfx) this.sfx.gain.value = this.vol.sfx; if (this.cur) this.cur.volume = this.vol.music * .7; }
  play(n, vol = 1, rate = 1) {
    const b = this.buf[n]; if (!b) return; const t = this.ctx.currentTime; if (t - (this.last[n] || 0) < .035) return; this.last[n] = t;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = vol; s.connect(g).connect(this.sfx); s.start();
  }
  /** 合成气劲声：f0→f1 滑音，noise 为风声比例 */
  zap(f0, f1, dur = .3, vol = .25, type = 'sine', noise = .4) {
    const c = this.ctx; if (!c) return; const t = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); g.connect(this.sfx);
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(g); o.start(t); o.stop(t + dur);
    if (noise) { if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain(); s.buffer = this.nb; f.type = 'bandpass'; f.frequency.setValueAtTime(f0 * 2, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, f1 * 2), t + dur); f.Q.value = .8; ng.gain.value = noise; s.connect(f).connect(ng).connect(g); s.start(t, Math.random() * .4, dur); }
  }
  music(name) {
    if (this.name === name) return; this.name = name; const old = this.cur; if (old) { const id = setInterval(() => { old.volume = Math.max(0, old.volume - .04); if (old.volume <= 0) { old.pause(); clearInterval(id); } }, 60); }
    if (!name) { this.cur = null; return; }
    const a = this.cur = new window.Audio(`assets/audio/${name}.${['valley', 'encounter', 'brook'].includes(name) ? 'ogg' : 'mp3'}`); a.loop = true; a.volume = 0; a.play().catch(() => { this.name = null; });
    const id = setInterval(() => { if (this.cur !== a) return clearInterval(id); a.volume = Math.min(this.vol.music * .7, a.volume + .025); if (a.volume >= this.vol.music * .7 - .001) clearInterval(id); }, 60);
  }
}
