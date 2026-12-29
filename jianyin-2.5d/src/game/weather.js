import { T } from '../engine/fx.js';
import { G, clamp, lerp, rng, smooth } from '../engine/common.js';
import { WEATHER } from '../data/effects.js';
import { MAP_WEATHER, WEATHER_RULE, WEATHER_TYPES } from '../data/weather.js';

const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const validId = id => !!(id && Object.prototype.hasOwnProperty.call(WEATHER_TYPES, id));
const range = (rand, a, b) => a + rand() * (b - a);

function pickNext(mapId, current, rand) {
  const pool = MAP_WEATHER[mapId] || MAP_WEATHER.town;
  const alts = pool.filter(([id]) => id !== current);
  const list = alts.length ? alts : pool;
  const total = list.reduce((sum, [, w]) => sum + w, 0);
  let roll = rand() * total;
  for (const [id, w] of list) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return list[list.length - 1][0];
}

function blended(w) {
  const a = WEATHER_TYPES[w.from] || WEATHER_TYPES.clear;
  const b = WEATHER_TYPES[w.to] || WEATHER_TYPES.clear;
  const t = smooth(0, 1, clamp(w.mix, 0, 1));
  return {
    sun: mix3(a.sun, b.sun, t),
    shade: mix3(a.shade, b.shade, t),
    fog: mix3(a.fog, b.fog, t),
    fogNear: lerp(a.fogNear, b.fogNear, t),
    fogFar: lerp(a.fogFar, b.fogFar, t),
    fogMax: lerp(a.fogMax, b.fogMax, t),
    lowFog: lerp(a.lowFog, b.lowFog, t),
    gain: mix3(a.gain, b.gain, t),
    lift: mix3(a.lift, b.lift, t),
    sat: lerp(a.sat, b.sat, t),
    haze: lerp(a.haze, b.haze, t),
    wind: lerp(a.wind, b.wind, t),
    rain: lerp(a.rain, b.rain, t),
    snow: lerp(a.snow, b.snow, t),
    dust: lerp(a.dust, b.dust, t),
    mist: lerp(a.mist, b.mist, t),
    leaf: lerp(a.leaf, b.leaf, t),
    storm: lerp(a.storm, b.storm, t),
    windAudio: lerp(a.windAudio, b.windAudio, t),
    birdScale: lerp(a.birdScale, b.birdScale, t),
  };
}

function saveState(g) {
  const w = g.weather;
  if (!g.save?.flags || !w) return;
  g.save.flags.weather = {
    map: g.map?.id || 'town',
    id: w.to,
    left: Math.max(0, Math.round(w.left)),
    seed: w.seed,
  };
}

export function initWeather(g) {
  const pref = g.ui?.set?.weather || 'auto';
  const saved = g.save?.flags?.weather;
  const mapId = g.map?.id || 'town';
  const mapSeed = (g.map?.seed || 11) * 7919 + 131;
  const sameMap = saved && saved.map === mapId && validId(saved.id);
  const seed = Number.isInteger(saved?.seed) ? saved.seed : mapSeed;
  const rand = rng(seed);
  const locked = validId(pref);
  const id = locked ? pref : sameMap ? saved.id : 'clear';
  const left = sameMap && saved.left > 0 ? saved.left : range(rand, WEATHER_RULE.minDur, WEATHER_RULE.maxDur);

  g.weather = {
    from: id,
    to: id,
    mix: 1,
    left,
    mode: locked ? 'fixed' : 'auto',
    seed,
    rand,
    flash: 0,
    boltIn: range(rand, WEATHER_RULE.lightningMin, WEATHER_RULE.lightningMax),
  };
  if (!locked) saveState(g);
  applyWeatherLight(g.view, g.weather, g.ui?.set?.dim);
  const cur = WEATHER_TYPES[id];
  g.audio?.setWeather?.(cur.windAudio, cur.birdScale);
}

export function setWeather(g, id, instant = false, quiet = false) {
  if (!g.weather) initWeather(g);
  const w = g.weather;
  if (id === 'auto') {
    w.mode = 'auto';
    saveState(g);
    return w.to;
  }
  if (!validId(id)) return null;
  if (instant) {
    w.from = w.to = id;
    w.mix = 1;
    w.flash = 0;
  } else if (w.to !== id) {
    w.from = w.mix >= .5 ? w.to : w.from;
    w.to = id;
    w.mix = 0;
    if (id !== 'storm') w.flash = 0;
  }
  w.left = range(w.rand, WEATHER_RULE.minDur, WEATHER_RULE.maxDur);
  w.boltIn = range(w.rand, WEATHER_RULE.lightningMin, WEATHER_RULE.lightningMax);
  saveState(g);
  applyWeatherLight(g.view, w, g.ui?.set?.dim);
  const cur = blended(w);
  g.audio?.setWeather?.(cur.windAudio, cur.birdScale);
  if (!quiet && g.toast) {
    g.toast(id === 'clear' ? '云散天晴' : '天色渐转 · ' + WEATHER_TYPES[id].name);
  }
  return id;
}

export function syncWeather(g) {
  if (!g.weather) return;
  const pref = g.ui?.set?.weather || 'auto';
  if (validId(pref)) {
    g.weather.mode = 'fixed';
    setWeather(g, pref, true, true);
  } else {
    g.weather.mode = 'auto';
    saveState(g);
  }
}

export function weatherInfo(g) {
  const w = g.weather;
  const id = w?.to || 'clear';
  const def = WEATHER_TYPES[id] || WEATHER_TYPES.clear;
  return {
    id,
    name: def.name,
    tag: def.tag,
    color: def.color,
    from: w?.from || id,
    to: id,
    mix: w?.mix ?? 1,
    mode: w?.mode || 'auto',
  };
}

export function stepWeather(g, dt) {
  const w = g.weather;
  if (!w) return;
  const active = dt > 0 && !g.paused && !g.cine && !g.guide?.active
    && !g.arena && !g.rematch && !g.quests?.duel && g.player?.hp > 0;
  if (dt > 0) {
    if (w.mix < 1) w.mix = Math.min(1, w.mix + dt / WEATHER_RULE.blend);
    if (w.flash > 0) w.flash = Math.max(0, w.flash - dt * 2.8);
    if (active && w.mode === 'auto') {
      w.left -= dt;
      if (w.left <= 0) {
        const next = pickNext(g.map?.id || 'town', w.to, w.rand);
        setWeather(g, next, false, false);
      }
    }
    const cur = blended(w);
    if (cur.storm > .45 && g.view?.atmosphere !== false && dt > 0 && !g.paused) {
      w.boltIn -= dt;
      if (w.boltIn <= 0) {
        w.boltIn = range(w.rand, WEATHER_RULE.lightningMin, WEATHER_RULE.lightningMax);
        w.flash = 1;
      }
    }
    g.audio?.setWeather?.(cur.windAudio, cur.birdScale);
  }
  applyWeatherLight(g.view, w, g.ui?.set?.dim);
}

export function applyWeatherLight(v, w, dim = false) {
  const base = v?.baseLight;
  if (!base || !w) return;
  if (w.from === 'clear' && w.to === 'clear' && w.flash <= 0) {
    G.uSun.value.set(...base.sun);
    G.uShade.value.set(...base.shade);
    G.uFog.value.set(...base.fog);
    G.uFogRange.value.set(...base.fogRange);
    G.uWind.value = base.wind;
    G.uHaze.value = base.haze;
    v.grade.uGain.value.set(...base.gain);
    v.grade.uLift.value.set(...base.lift);
    v.grade.uSat.value = base.sat;
    v.grade.uFlash.value.set(1, 1, 1, 0);
    v.r?.setClearColor?.(_tmpCol.setRGB(...base.fog), 1);
    return;
  }
  const p = blended(w);
  const f = [
    clamp(base.fog[0] * p.fog[0], 0, 1),
    clamp(base.fog[1] * p.fog[1], 0, 1),
    clamp(base.fog[2] * p.fog[2], 0, 1),
  ];
  G.uSun.value.set(base.sun[0] * p.sun[0], base.sun[1] * p.sun[1], base.sun[2] * p.sun[2]);
  G.uShade.value.set(base.shade[0] * p.shade[0], base.shade[1] * p.shade[1], base.shade[2] * p.shade[2]);
  G.uFog.value.set(f[0], f[1], f[2]);
  const near = Math.max(2, base.fogRange[0] + p.fogNear);
  const far = Math.max(near + 8, base.fogRange[1] + p.fogFar);
  const maxFog = clamp(base.fogRange[2] + p.fogMax, 0, .99);
  const lowFog = clamp(Math.max(base.fogRange[3], p.lowFog), 0, .99);
  G.uFogRange.value.set(near, far, maxFog, lowFog);
  G.uWind.value = base.wind * p.wind;
  G.uHaze.value = base.haze > 0 ? Math.min(.22, base.haze + p.haze) : 0;
  v.grade.uGain.value.set(base.gain[0] * p.gain[0], base.gain[1] * p.gain[1], base.gain[2] * p.gain[2]);
  v.grade.uLift.value.set(base.lift[0] + p.lift[0], base.lift[1] + p.lift[1], base.lift[2] + p.lift[2]);
  v.grade.uSat.value = clamp(base.sat * p.sat, .45, 1.3);
  if (v.grade.uFlash) {
    const a = w.flash * (dim ? WEATHER_RULE.dimAlpha : WEATHER_RULE.lightningAlpha);
    v.grade.uFlash.value.set(.88, .94, 1, a);
  }
  if (v.r?.setClearColor) {
    _tmpCol.setRGB(f[0], f[1], f[2]);
    v.r.setClearColor(_tmpCol, 1);
  }
}

const _tmpCol = { r: 0, g: 0, b: 0, isColor: true, setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }, copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; } };

// 固定节拍生成，沿用正常帧率下的风雪雨雾密度。暂停、关闭薄雾与长帧都不补发积压粒子。
export function weather(v, dt, w) {
  if (!dt || v.atmosphere === false) return;
  const { fx, map: m, focus: F } = v, r = fx.random;
  const prof = w ? blended(w) : WEATHER_TYPES.clear;
  const wind = (m.light?.wind ?? 1) * prof.wind;
  const fogCol = [G.uFog.value.x, G.uFog.value.y, G.uFog.value.z];
  const count = (fx.weatherTicks || 0) + Math.min(dt, WEATHER.limit) * WEATHER.rate;
  fx.weatherTicks = count - Math.floor(count);

  const snowAmt = (m.snow ? WEATHER.snow : 0) + prof.snow;
  const dustAmt = (m.dust ? WEATHER.dust : 0) + prof.dust;
  const mistAmt = (m.mist ? WEATHER.fog : m.id === 'grove' ? WEATHER.grove : 0) + prof.mist;

  for (let tick = 0; tick < Math.floor(count); tick++) {
    // 落雪
    if (snowAmt > 0) {
      const n = Math.floor(snowAmt);
      const total = n + (r() < snowAmt - n ? 1 : 0);
      for (let i = 0; i < total; i++) {
        fx.spawn({
          type: T.SOFT, weather: true, x: F.x + (r() - .5) * 38, y: F.y + 9, z: F.z + (r() - .75) * 24,
          w: .1 + r() * .14, up: 1, life: 4.2, color: [1, 1, 1], a: .95, add: .3,
          v: [1.4 * wind + r(), -2.3 - r(), .3], fade: 'in',
        });
      }
    } else if (m.leaf?.length && r() < WEATHER.leaf * wind * prof.leaf) {
      const c = m.leaf[(r() * m.leaf.length) | 0];
      fx.spawn({
        type: T.LEAF, weather: true, x: F.x + (r() - .5) * 34 - 4, y: F.y + 5 + r() * 4,
        z: F.z + (r() - .7) * 22, w: .2 + r() * .12, up: 1, life: 6, color: c, add: 0,
        v: [.9 + r() * wind, -.9 - r() * .5, .2], spin: (r() - .5) * 5, rot: r() * 6,
        floor: F.y + .05, fade: 'in',
      });
    }

    // 细雨与雷雨：斜落雨丝 + 地面/水面水花
    if (prof.rain > 0) {
      const drops = Math.floor(prof.rain * 2.1) + (r() < (prof.rain * 2.1) % 1 ? 1 : 0);
      const vx = 2.6 * wind, vy = -15.5 - prof.storm * 3.5;
      const rot = Math.atan2(vy, vx);
      for (let i = 0; i < drops; i++) {
        const x = F.x + (r() - .5) * 36 - 2, z = F.z + (r() - .72) * 24;
        const life = .42 + r() * .2;
        fx.spawn({
          type: T.RAIN, weather: true, x, y: F.y + 7.5 + r() * 3, z,
          w: .75 + prof.storm * .38, h: .048 + prof.storm * .014, rot, up: 1,
          life, color: [.82, .9, .98], a: .48 + prof.storm * .14, add: .18,
          v: [vx, vy, .5], fade: 'none',
        });
      }
      if (r() < .32 * prof.rain) {
        const sx = F.x + (r() - .5) * 28, sz = F.z + (r() - .7) * 18;
        const gy = Math.max(v.ground ? v.ground(sx, sz) : F.y, m.water ? m.water.y : -99);
        fx.spawn({
          type: T.RING, weather: true, x: sx, y: gy + .05, z: sz,
          w: .18, grow: 2.8, life: .42, color: [.84, .92, .98], a: .42, add: .08,
        });
      }
    }

    // 风沙：低空黄沙阵 + 疾掠细砾
    if (dustAmt > 0 && r() < dustAmt) {
      fx.spawn({
        type: T.SMOKE, weather: true, x: F.x - 18 + r() * 20, y: F.y + .7 + r() * 1.4, z: F.z + (r() - .7) * 22,
        w: 4.5 + r() * 4.5, h: 2.2, up: 1, life: 3.2, color: [.86, .68, .46],
        a: prof.dust > .2 ? .24 : .16, add: 0, v: [4.2 + prof.dust * 5, .15, 0], fade: 'in',
      });
      if (prof.dust > .1) {
        fx.spawn({
          type: T.SPARK, weather: true, x: F.x - 15 + r() * 18, y: F.y + .8 + r() * 2.6, z: F.z + (r() - .72) * 20,
          w: .55 + r() * .4, h: .06, rot: -.08, up: 1, life: 1.1,
          color: [.9, .74, .5], a: .46, add: 0, v: [12 + r() * 5, -.3, .2], fade: 'in',
        });
      }
    }

    // 薄雾与浓雾
    if (mistAmt > 0 && r() < mistAmt) {
      const heavy = prof.mist > .12;
      fx.spawn({
        type: T.SMOKE, weather: true, x: F.x + (r() - .5) * 40,
        y: m.mist ? -1.4 + r() : F.y + .45 + (heavy ? r() * 1.2 : 0),
        z: F.z + (r() - .8) * 28, w: 9 + r() * (heavy ? 9 : 7), h: heavy ? 4.2 : 3.4,
        up: 1, life: 7, color: fogCol, a: m.mist ? .5 : heavy ? .34 : .22,
        add: 0, v: [.45 + prof.mist, .03, 0], fade: 'in',
      });
    }
  }
}
