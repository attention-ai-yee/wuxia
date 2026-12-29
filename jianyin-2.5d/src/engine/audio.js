// 声音：音效按用途播放（总表在 data/sounds.js），带方位、远近与变体；环境声循环；配乐交叉淡入，重击时让位
import { at } from './files.js';
import { rng } from './common.js';
import { SOUNDS, AMBIENT, SOUND_RULE } from '../data/sounds.js';

const amp = db => 10 ** (db / 20), VOICES = 28;
const FILES = [...new Set([...Object.values(SOUNDS).flatMap(s => s.f), ...Object.values(AMBIENT).flatMap(a => a.loop.map(l => l[0]))])];
export class Audio {
  // 声轨的加载进度和同时发声上限会改变选音次数，不能扰动交手与掉落。
  random = rng(Date.now());
  constructor() { this.buf = {}; this.vol = { music: .5, sfx: .8, amb: .7 }; this.last = {}; this.pick = {}; this.live = {}; this.n = 0; this.ear = { x: 0, z: 0 }; this.duckV = 0; this.log = null; }
  async init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const c = this.ctx = new AudioContext(); this.sfx = c.createGain(); this.amb = c.createGain();
    // 只在众声齐发时收一收，平时不动
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .16; this.sfx.connect(lim).connect(c.destination); this.amb.connect(c.destination); this.setVol();
    // 先把按键声备好就放行，其余在后台解码，网慢时点了按钮也不用干等
    this.ready = Promise.all(FILES.map(async n => { try { this.buf[n] = await c.decodeAudioData(await this.fetch(n)); } catch { /* 单个音效缺失不影响游戏 */ } finally { delete this.raw[n]; } }))
      .then(() => { if (this.place) { const p = this.place; this.place = null; this.ambient(p); } });
    await Promise.race([this.ready, new Promise(done => setTimeout(done, 120))]);
  }
  raw = {};
  fetch(n) { return this.raw[n] ||= fetch(at(`assets/audio/sfx/${n}.ogg`)).then(r => r.arrayBuffer()); }
  /** 贴图取完以后趁空闲先下好，第一次点按钮时只剩解码 */
  async preload() { for (const n of FILES) if (!this.ctx) await this.fetch(n).catch(() => { delete this.raw[n]; }); }
  setVol() { if (this.ctx) { this.sfx.gain.value = this.vol.sfx * .92; this.amb.gain.value = this.vol.amb; } if (this.cur && !this.fading) this.cur.volume = this.level(); }
  level() { return Math.max(0, Math.min(1, this.vol.music * SOUND_RULE.music * 2 * (1 - this.duckV * .55))); }
  /** 按用途出声。at 为声音所在的位置（人或落点），省略则在正中；o.v 额外音量 dB，o.rate 音高 */
  play(id, at, o = {}) {
    const s = SOUNDS[id]; if (!s) { console.error('未登记的声音 ' + id); return; } this.log?.push([id, at]);
    if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, live = this.live[id] ||= [];
    if (t - (this.last[id] ?? -9) < (s.gap ?? .035)) return; while (live.length && live[0] < t) live.shift(); if (live.length >= (s.max || 4)) return;
    const loud = s.v + (o.v || 0); if (this.n >= VOICES && loud < -7) return;   // 太拥挤时先舍去轻的
    let pan = 0, g = amp(loud); if (at) { const dx = at.x - this.ear.x, d = Math.hypot(dx, (at.z - this.ear.z) * 1.2); if (d > 26) return; pan = Math.max(-.75, Math.min(.75, dx / 13)); g /= 1 + (d / 11) ** 2; }
    // 变体：轮着来，不连着重复
    const k = s.f.length; let i = this.pick[id] ?? -1; i = s.seq ? (t - (this.last[id] ?? -9) > .5 ? 0 : (i + 1) % k) : k > 1 ? (i + 1 + (this.random() * (k - 1) | 0)) % k : 0; this.pick[id] = i; this.last[id] = t;
    const b = this.buf[s.f[i]]; if (!b) return; const src = this.ctx.createBufferSource(), a = this.ctx.createGain(), j = s.j ?? .05, rate = (s.rate || 1) * (o.rate || 1) * (1 + (this.random() * 2 - 1) * j);
    src.buffer = b; src.playbackRate.value = rate; a.gain.value = g; let end = src.connect(a); if (pan) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; end = end.connect(p); } end.connect(this.sfx); src.start(); live.push(t + b.duration / rate); this.n++; src.onended = () => { this.n--; end.disconnect(); };
    if (s.duck) this.duckV = Math.max(this.duckV, s.duck);
  }
  /** 每帧：听者位置、环境声远近、随机虫鸟、配乐让位 */
  update(dt, x, z, river) {
    this.ear.x = x; this.ear.z = z; if (this.duckV > 0) { this.duckV = Math.max(0, this.duckV - dt * .9); if (this.cur && !this.fading) this.cur.volume = this.level(); }
    const m = AMBIENT[this.place]; if (!m || !this.ctx) return; if (this.riverG) { const near = river === undefined ? 1 : 1 / (1 + (Math.max(0, river - 3) / 7) ** 2); this.riverG.gain.setTargetAtTime(this.riverV * Math.max(.04, near), this.ctx.currentTime, .3); }
    for (const [i, [id, every]] of m.spot.entries()) { this.spotT[i] -= dt; if (this.spotT[i] < 0) { const scale = this.birdScale ?? 1; this.spotT[i] = every * (.5 + this.random()) / (id === 'bird' ? Math.max(.25, scale) : 1); if (id === 'bird' && scale < .25) continue; this.play(id, { x: x + (this.random() - .5) * 18, z: z - 4 - this.random() * 6 }); } }
  }
  /** 天气风声与虫鸟密度调节（复用已载入的 amb_wind） */
  setWeather(windBoost = 0, birdScale = 1) {
    this.birdScale = birdScale;
    this.windBoost = windBoost;
    if (!this.ctx || !this.place) return;
    const target = Math.max(0, windBoost) * amp(-13);
    if (!this.wWind && target > .001) {
      const b = this.buf['amb_wind'];
      if (!b) return;
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      s.buffer = b; s.loop = true; g.gain.value = 0;
      s.connect(g).connect(this.amb);
      s.start(0, this.random() * b.duration);
      this.wWind = { s, g };
    }
    if (this.wWind) {
      const t = this.ctx.currentTime;
      this.wWind.g.gain.cancelScheduledValues(t);
      this.wWind.g.gain.setTargetAtTime(target, t, .6);
    }
  }
  /** 换到某张地图的环境声，旧的淡出；传空则静下来 */
  ambient(id) {
    if (this.place === id) return; this.place = id; if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    for (const l of this.loops || []) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .4); l.s.stop(t + 2); } this.loops = []; this.riverG = null;
    if (this.wWind) { this.wWind.g.gain.cancelScheduledValues(t); this.wWind.g.gain.setTargetAtTime(0, t, .4); this.wWind.s.stop(t + 2); this.wWind = null; }
    const m = AMBIENT[id]; if (!m) return; this.spotT = m.spot.map(([, e]) => e * (.3 + this.random() * .7));
    for (const [f, db] of m.loop) { const b = this.buf[f]; if (!b) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(amp(db), t, .8); s.connect(g).connect(this.amb); s.start(t, this.random() * b.duration); this.loops.push({ s, g }); if (m.river === f) { this.riverG = g; this.riverV = amp(db); } }
    if (this.windBoost > 0) this.setWeather(this.windBoost, this.birdScale ?? 1);
  }
  music(name) {
    if (this.name === name) return; this.name = name; const old = this.cur; if (old) { const id = setInterval(() => { old.volume = Math.max(0, old.volume - .04); if (old.volume <= 0) { old.pause(); clearInterval(id); } }, 60); }
    if (!name) { this.cur = null; return; }
    const a = this.cur = new window.Audio(at(`assets/audio/${name}.mp3`)); a.loop = true; a.volume = 0; this.fading = true; a.play().catch(() => { this.name = null; });
    const id = setInterval(() => { if (this.cur !== a) return clearInterval(id); a.volume = Math.min(this.level(), a.volume + .025); if (a.volume >= this.level() - .001) { this.fading = false; clearInterval(id); } }, 60);
  }
}
