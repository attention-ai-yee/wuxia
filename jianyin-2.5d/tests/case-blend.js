// 人物融入检查：七张图各有太阳和阴影处，相减取人物像素，核对亮部、色差、阴影响应、五档护具衣色与全部敌人

const MAPS = [
  ['town', 0],
  ['grove', 4],
  ['valley', 7],
  ['fort', 9],
  ['temple', 11],
  ['wudang', 13],
  ['snow', 15],
];

const SHADE_PROPS = new Set([
  'pine', 'ginkgo', 'bamboo', 'bamboo2', 'peach', 'willow', 'maple', 'camphor',
  'tavern', 'manor', 'escort', 'cottage', 'herbshop', 'clothshop', 'fortgate', 'winestreet', 'temple', 'tao',
]);

const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

function percentile(list, q) {
  if (!list.length) return 0;
  const s = Float32Array.from(list).sort();
  return s[Math.min(s.length - 1, Math.floor(s.length * q))];
}

function normChroma(rgb) {
  const sum = rgb[0] + rgb[1] + rgb[2] || 1;
  return [rgb[0] / sum, rgb[1] / sum, rgb[2] / sum];
}

export function actorSampler(g, view) {
  const gl = document.getElementById('gl');
  const ctx = gl.getContext('webgl2');

  const shot = () => {
    view.render();
    const d = new Uint8Array(gl.width * gl.height * 4);
    ctx.readPixels(0, 0, gl.width, gl.height, ctx.RGBA, ctx.UNSIGNED_BYTE, d);
    return d;
  };

  // 从实时阴影图读出指定世界坐标的阴影浓度（与 sprites.js 的 viewUv 一致）
  const shadowAt = (x, z) => {
    const f = view.top.position;
    const u = (x - f.x) / 52 + 0.5;
    const v = 1 - (z - f.z + 34) / 50;
    if (u < 0.05 || u > 0.95 || v < 0.05 || v > 0.95) return -1;
    const buf = new Uint8Array(4);
    view.r.readRenderTargetPixels(view.rtShadow, Math.floor(u * 1024), Math.floor(v * 1024), 1, 1, buf);
    return buf[0] / 255;
  };
  // 同一个站位测多套衣色或多种敌人时复用没人物的底图 b，大幅减少软件渲染次数
  const captureBg = (setAlpha) => {
    g.paused = true;
    setAlpha(0);
    g.update(0);
    const b = shot();
    setAlpha(1);
    g.paused = false;
    return b;
  };

  // 画一次有人物、复用没人物的底图，相减得到人物像素并统计周围景物像素
  const sampleActor = (actor, setAlpha, cachedBg = null) => {
    g.paused = true;
    setAlpha(1);
    g.update(0);
    const a = shot();
    let b = cachedBg;
    if (!b) {
      setAlpha(0);
      g.update(0);
      b = shot();
      setAlpha(1);
    }
    g.paused = false;

    const q = gl.width / view.w;
    const c = view.project(actor.x, actor.gy, actor.z);
    const h = view.project(actor.x, actor.gy + 2.4 * (actor.scale || 1), actor.z);
    // 以旧的 640×360 近景为基准，保持同一世界范围，不因镜头或窗口大小改变周围取样。
    const zoom = view.cam.zoom * view.h / 360;
    const y0 = Math.max(0, Math.round((view.h - c.y) * q));
    const y1 = Math.min(gl.height - 1, Math.round((view.h - h.y) * q));
    const x0 = Math.max(0, Math.round((c.x - 42 * zoom) * q));
    const x1 = Math.min(gl.width - 1, Math.round((c.x + 42 * zoom) * q));
    const bodyLo = y0 + (y1 - y0) * 0.14;
    const bodyHi = y0 + (y1 - y0) * 0.92;
    const torsoLo = y0 + (y1 - y0) * 0.30;
    const torsoHi = y0 + (y1 - y0) * 0.65;

    const cL = [], bgL = [];
    let cR = 0, cG = 0, cB = 0, cN = 0;
    let tCR = 0, tCG = 0, tCB = 0, tBR = 0, tBG = 0, tBB = 0, tN = 0;
    let sR = 0, sG = 0, sB = 0, sN = 0;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * gl.width + x) * 4;
        const e = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        if (e > 16 && y >= bodyLo && y <= bodyHi) {
          cL.push(lum(a[i], a[i + 1], a[i + 2]));
          cR += a[i]; cG += a[i + 1]; cB += a[i + 2];
          cN++;
          if (y >= torsoLo && y <= torsoHi) {
            tCR += a[i]; tCG += a[i + 1]; tCB += a[i + 2];
            tBR += b[i]; tBG += b[i + 1]; tBB += b[i + 2];
            tN++;
          }
        }
      }
    }

    const sx0 = Math.max(0, Math.round((c.x - 125 * zoom) * q));
    const sx1 = Math.min(gl.width - 1, Math.round((c.x + 125 * zoom) * q));
    const sy0 = Math.max(0, Math.round(y0 - (y1 - y0) * 0.3));
    const sy1 = Math.min(gl.height - 1, Math.round(y1 + (y1 - y0) * 0.5));
    for (let y = sy0; y <= sy1; y += 2) {
      for (let x = sx0; x <= sx1; x += 2) {
        const i = (y * gl.width + x) * 4;
        const e = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        if (e <= 12) {
          bgL.push(lum(b[i], b[i + 1], b[i + 2]));
          sR += b[i]; sG += b[i + 1]; sB += b[i + 2];
          sN++;
        }
      }
    }
    if (cN < 80 || tN < 24 || sN < 40) return null;

    const cAvg = [cR / cN / 255, cG / cN / 255, cB / cN / 255];
    const tCAvg = [tCR / tN / 255, tCG / tN / 255, tCB / tN / 255];
    const tBAvg = [tBR / tN / 255, tBG / tN / 255, tBB / tN / 255];
    const sAvg = [sR / sN / 255, sG / sN / 255, sB / sN / 255];
    const cn = normChroma(cAvg), sn = normChroma(sAvg);
    const cP90 = percentile(cL, 0.90);
    const cP92 = percentile(cL, 0.92);
    const cP95 = percentile(cL, 0.95);
    const bgP92 = percentile(bgL, 0.92);
    return {
      n: cN,
      cP90,
      cP92,
      cP95,
      bgP92,
      hiDiff: cP92 - bgP92,
      colorDiff: Math.hypot(cAvg[0] - sAvg[0], cAvg[1] - sAvg[1], cAvg[2] - sAvg[2]),
      contrast: Math.hypot(tCAvg[0] - tBAvg[0], tCAvg[1] - tBAvg[1], tCAvg[2] - tBAvg[2]),
      chromaDiff: Math.hypot(cn[0] - sn[0], cn[1] - sn[1], cn[2] - sn[2]),
    };
  };

  return { shadowAt, captureBg, sampleActor };
}

export function blend({ J, begin, full }) {
  const { game: g, view, FOES, TIERS, makeFoe, RULES: { BLEND_RULE: R, SCENE_RULE: SR } } = J();
  const { shadowAt, captureBg, sampleActor } = actorSampler(g, view);
  const bad = [];
  const log = {};

  const findSpots = (p) => {
    const sd = g.map.light?.dir || [0.95, 0.5];
    const cand = [[p.x, p.z]];
    for (const n of g.npcs) if (n.talk) cand.push([n.x + 1.4, n.z + 0.5]);
    for (const h of g.herbs) cand.push([h.x, h.z + 0.8]);
    for (const pr of g.map.props) {
      if (SHADE_PROPS.has(pr.k)) {
        cand.push([pr.x + 2.2, pr.z + 1.2], [pr.x + 3.5, pr.z + 1.8], [pr.x - 3.0, pr.z + 2.5]);
      }
    }
    const occluded = (x, z) => view.occl.some(o => !o.bob && o.z - z > 0.15 && o.z - z < o.h * 1.5 && Math.abs(o.x - x) < o.w * 0.52 + 0.25);
    let sun = null, shade = null;
    for (const [cx, cz] of cand) {
      if (!g.walkable(cx, cz)) continue;
      g.place(p, cx, cz);
      if (Math.hypot(p.x - cx, p.z - cz) > 1.2) continue;
      if (occluded(p.x, p.z)) continue;
      view.look(p.x, p.gy, p.z - 1.6, 0, true);
      view.occlude([p], 0, true);
      g.paused = true; g.update(0); g.paused = false;
      view.render();
      const sh = shadowAt(p.x - sd[0] * 0.45, p.z - sd[1] * 0.45);
      if (sh < 0) continue;
      if (!sun && sh < 0.06) sun = [p.x, p.z];
      if (!shade && sh > 0.48) shade = [p.x, p.z];
      if (sun && shade) break;
    }
    return { sun, shade };
  };

  const checkOne = (label, m, { snow = false, checkChroma = false } = {}) => {
    if (!m) { bad.push(`${label}：未能取到人物像素`); return; }
    const peakLim = snow ? R.snowPeak : R.peak;
    if (m.hiDiff > R.hi[1]) bad.push(`${label}：亮部比周围景物高 ${m.hiDiff.toFixed(3)}（上限 ${R.hi[1]}）`);
    if (m.hiDiff < R.hi[0]) bad.push(`${label}：亮部比周围景物低 ${m.hiDiff.toFixed(3)}（下限 ${R.hi[0]}）`);
    if (m.cP95 > peakLim) bad.push(`${label}：高光过白 ${m.cP95.toFixed(3)}（上限 ${peakLim}）`);
    if (m.colorDiff < R.color[0]) bad.push(`${label}：与周围景物平均色差仅 ${m.colorDiff.toFixed(3)}，几乎融没了`);
    if (m.colorDiff > R.color[1]) bad.push(`${label}：与周围景物平均色差过大 ${m.colorDiff.toFixed(3)}（上限 ${R.color[1]}）`);
    if (m.contrast < SR.contrast) bad.push(`${label}：与脚下地面只差 ${m.contrast.toFixed(3)}，看不清人`);
    if (checkChroma && m.chromaDiff > R.chroma) {
      bad.push(`${label}：衣色与场景色偏过大 ${m.chromaDiff.toFixed(3)}（上限 ${R.chroma}）`);
    }
  };

  // 一、七张图：各有太阳处与阴影处，测试五档护具衣色
  for (const [id, main] of MAPS) {
    begin(full({ map: id, main }));
    g.foes = [];
    g.banner = null;
    g.toasts = [];
    const p = g.player;
    p.face = 1;
    p.dir = 'front';
    const snow = !!g.map.snow;
    const { sun, shade } = findSpots(p);
    if (!sun) { bad.push(`${id}：找不到晴日取样点`); continue; }
    if (!shade) { bad.push(`${id}：找不到阴影取样点`); continue; }

    g.place(p, sun[0], sun[1]);
    view.look(p.x, p.gy, p.z - 1.6, 0, true);
    for (let i = 0; i < 6; i++) g.update(1 / 60);
    const sunBg = captureBg(v => { p.alpha = v; });
    let sunBuyi = null;
    for (const tier of TIERS) {
      p.dye = tier.dye || undefined;
      const m = sampleActor(p, v => { p.alpha = v; }, sunBg);
      log[`${id}_sun_${tier.name}`] = m && [+m.hiDiff.toFixed(3), +m.cP95.toFixed(3), +m.chromaDiff.toFixed(3), +m.contrast.toFixed(3)];
      checkOne(`${id} 太阳·${tier.name}`, m, { snow, checkChroma: true });
      if (tier === TIERS[0]) sunBuyi = m;
    }

    // 阴影处：测布衣与云台两档，同时验证进阴影后亮部确实变暗
    g.place(p, shade[0], shade[1]);
    view.look(p.x, p.gy, p.z - 1.6, 0, true);
    for (let i = 0; i < 6; i++) g.update(1 / 60);
    const shadeBg = captureBg(v => { p.alpha = v; });
    for (const tier of [TIERS[0], TIERS[3]]) {
      p.dye = tier.dye || undefined;
      const m = sampleActor(p, v => { p.alpha = v; }, shadeBg);
      log[`${id}_shade_${tier.name}`] = m && [+m.hiDiff.toFixed(3), +m.cP95.toFixed(3), +m.chromaDiff.toFixed(3), +m.contrast.toFixed(3)];
      checkOne(`${id} 阴影·${tier.name}`, m, { snow, checkChroma: true });
      if (tier === TIERS[0] && sunBuyi && m) {
        const drop = sunBuyi.cP90 - m.cP90;
        if (drop < R.shade) bad.push(`${id}：走进阴影后亮部只降了 ${drop.toFixed(3)}（应至少 ${R.shade}）`);
      }
    }

    // 青溪镇额外验一次发招闪白/发光依然清晰可见
    if (id === 'town') {
      g.place(p, sun[0], sun[1]);
      view.look(p.x, p.gy, p.z - 1.6, 0, true);
      const flBg = captureBg(v => { p.alpha = v; });
      p.dye = TIERS[3].dye;
      p.flash = 0; p.glow = 0;
      const base = sampleActor(p, v => { p.alpha = v; }, flBg);
      p.flash = 1; p.glow = 0.6;
      const litUp = sampleActor(p, v => { p.alpha = v; }, flBg);
      p.flash = 0; p.glow = 0;
      if (base && litUp && litUp.cP90 - base.cP90 < R.flash) {
        bad.push(`发招闪白提亮不足（仅 ${(litUp.cP90 - base.cP90).toFixed(3)}，应至少 ${R.flash}）`);
      }
    }
  }

  // 二、全部敌人：在暖色大太阳（赤沙寨）逐一核对亮部和平均色差
  begin(full({ map: 'fort', main: 9 }));
  g.banner = null;
  g.toasts = [];
  const p = g.player;
  p.alpha = 0;
  p.hide = true;
  g.foes = [];
  const probeFoe = makeFoe('thug', 16, 1.0, 12);
  g.place(probeFoe, 16, 1.0);
  view.look(probeFoe.x, probeFoe.gy, probeFoe.z - 1.6, 0, true);
  const foeBg = captureBg(() => {});
  for (const [kind, def] of Object.entries(FOES)) {
    const f = makeFoe(kind, 16, 1.0, 12);
    g.place(f, 16, 1.0);
    f.aggro = false;
    f.act = null;
    f.face = 1;
    f.alpha = 1;
    g.foes = [f];
    view.look(f.x, f.gy, f.z - 1.6, 0, true);
    const m = sampleActor(f, v => { f.alpha = v; }, foeBg);
    log[`foe_${kind}`] = m && [+m.hiDiff.toFixed(3), +m.cP95.toFixed(3), +m.colorDiff.toFixed(3), +m.contrast.toFixed(3)];
    checkOne(`敌人 ${def.name}`, m, { snow: false, checkChroma: false });
  }
  p.alpha = 1;
  p.hide = false;

  window.__blend = log;
  return bad;
}
