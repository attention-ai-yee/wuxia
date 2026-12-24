// 顶配手绘连环画 2D 广角俯视渲染引擎（无缝手绘地表 + 原仓建筑/桥/船/植被 + 精确手心剑刃挂点）

import {
  WORLD_W,
  WORLD_H,
  BRIDGES,
  BUILDINGS,
  WALLS,
  PROPS,
  getRiverCenterX,
  getRiverHalfWidth,
} from './world.js';
import { FRAME_META, drawSpriteAnchored } from './assets.js';

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function inkPoly(ctx, pts, fill, stroke = '#2c241d', lineWidth = 1.6) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export class WuxiaRenderer {
  constructor(canvas, minimapCanvas, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = minimapCanvas;
    this.mctx = minimapCanvas.getContext('2d');
    this.assets = assets;

    this.chunkW = 1900;
    this.chunkH = 1150;
    this.terrainChunks = [];
    this.minimapBase = null;
    this.frameCount = 0;

    this._bakeTerrainChunks();
    this._bakeMinimapBase();
  }

  _makePattern(ctx, key, scale = 0.65) {
    const img = this.assets.get(key);
    if (!img) return null;
    const p = ctx.createPattern(img, 'repeat');
    if (p && p.setTransform) {
      const m = new DOMMatrix().scale(scale, scale);
      p.setTransform(m);
    }
    return p;
  }

  _bakeTerrainChunks() {
    this.terrainChunks = [];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const ox = col * this.chunkW;
        const oy = row * this.chunkH;
        const c = document.createElement('canvas');
        c.width = this.chunkW;
        c.height = this.chunkH;
        const ctx = c.getContext('2d');
        ctx.save();
        ctx.translate(-ox, -oy);
        this._paintWorldTerrain(ctx, ox, oy, this.chunkW, this.chunkH);
        ctx.restore();
        this.terrainChunks.push({ canvas: c, ox, oy });
      }
    }
  }

  _paintWorldTerrain(ctx, vx, vy, vw, vh) {
    const patDirt = this._makePattern(ctx, 'tile_dirt', 0.62);
    const patSlabs = this._makePattern(ctx, 'tile_slabs', 0.56);
    const patGrass = this._makePattern(ctx, 'tile_grass', 0.62);
    const patMoss = this._makePattern(ctx, 'tile_moss', 0.62);

    // 1. 基底：手绘黄土与古卷底色
    ctx.fillStyle = patDirt || '#decba6';
    ctx.fillRect(vx, vy, vw, vh);

    // 2. 听竹林落叶苔地（柔和径向羽化遮罩，杜绝生硬切边！）
    this._paintFeatheredBiome(ctx, patMoss, 2240, 930, 760, 680, 0.85, vx, vy, vw, vh);

    // 3. 回春谷青碧草地（柔和羽化渐变过渡）
    this._paintFeatheredBiome(ctx, patGrass, 2660, 1860, 1220, 600, 0.94, vx, vy, vw, vh);

    // 4. 赤沙寨暖赭石土坪淡染
    const fortGrad = ctx.createRadialGradient(3220, 740, 120, 3220, 740, 640);
    fortGrad.addColorStop(0, 'rgba(196, 138, 76, 0.44)');
    fortGrad.addColorStop(0.75, 'rgba(182, 124, 68, 0.22)');
    fortGrad.addColorStop(1, 'rgba(182, 124, 68, 0)');
    ctx.fillStyle = fortGrad;
    ctx.fillRect(2640, 120, 1160, 1300);

    // 5. 青溪镇 & 青溪渡：真实手绘无缝青石板长街与渡口码头！
    if (patSlabs) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(120, 690, 1235, 840, 26);
      ctx.fillStyle = patSlabs;
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 58, 42, 0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // 6. 蜿蜒黄土官道（先统一外边，再统一主土路，零交界黑线！）
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const roads = [
      {
        width: 102,
        pts: [
          [1270, 1035],
          [1750, 1035],
          [2060, 1020],
          [2380, 935],
          [2700, 770],
          [2990, 750],
          [3390, 750],
        ],
      },
      {
        width: 82,
        pts: [
          [2240, 1015],
          [2460, 1295],
          [2585, 1620],
          [2685, 1875],
          [2910, 1900],
        ],
      },
      {
        width: 72,
        pts: [
          [790, 1500],
          [990, 1855],
          [1680, 1868],
          [2240, 1885],
          [2665, 1885],
        ],
      },
    ];
    for (const r of roads) {
      ctx.strokeStyle = 'rgba(104, 82, 54, 0.32)';
      ctx.lineWidth = r.width + 14;
      ctx.beginPath();
      ctx.moveTo(r.pts[0][0], r.pts[0][1]);
      for (let i = 1; i < r.pts.length; i++) ctx.lineTo(r.pts[i][0], r.pts[i][1]);
      ctx.stroke();
    }
    for (const r of roads) {
      ctx.strokeStyle = patDirt || '#dcc599';
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.moveTo(r.pts[0][0], r.pts[0][1]);
      for (let i = 1; i < r.pts.length; i++) ctx.lineTo(r.pts[i][0], r.pts[i][1]);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(110, 84, 52, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([20, 14]);
    for (const r of roads) {
      for (const off of [-16, 16]) {
        ctx.beginPath();
        ctx.moveTo(r.pts[0][0], r.pts[0][1] + off);
        for (let i = 1; i < r.pts.length; i++) ctx.lineTo(r.pts[i][0], r.pts[i][1] + off);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 7. 青溪江河道 + 回春谷瀑潭
    this._paintRiver(ctx);
    this._paintValleyPond(ctx);

    // 8. 北岸远山叠翠画卷（使用原仓 hills.png！）
    const hills = this.assets.get('bg_hills');
    if (hills) {
      ctx.save();
      ctx.globalAlpha = 0.88;
      for (let hx = -60; hx < WORLD_W + 200; hx += 980) {
        ctx.drawImage(hills, hx, -35, 1080, 345);
      }
      ctx.restore();
    }
  }

  _paintFeatheredBiome(ctx, pattern, cx, cy, rx, ry, maxAlpha, vx, vy, vw, vh) {
    if (!pattern) return;
    // 用离屏缓存做径向羽化遮罩，使黄土/苔地/草地像国画淡彩一样自然晕染过渡
    const tmp = document.createElement('canvas');
    tmp.width = vw;
    tmp.height = vh;
    const tctx = tmp.getContext('2d');
    tctx.save();
    tctx.translate(-vx, -vy);
    tctx.fillStyle = pattern;
    tctx.fillRect(vx, vy, vw, vh);
    tctx.globalCompositeOperation = 'destination-in';
    tctx.translate(cx, cy);
    tctx.scale(rx, ry);
    const g = tctx.createRadialGradient(0, 0, 0.45, 0, 0, 1.0);
    g.addColorStop(0, `rgba(0,0,0,${maxAlpha})`);
    g.addColorStop(0.72, `rgba(0,0,0,${maxAlpha * 0.75})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    tctx.fillStyle = g;
    tctx.beginPath();
    tctx.arc(0, 0, 1.05, 0, Math.PI * 2);
    tctx.fill();
    tctx.restore();
    ctx.drawImage(tmp, vx, vy);
  }

  _paintRiver(ctx) {
    const leftPts = [];
    const rightPts = [];
    for (let y = -20; y <= WORLD_H + 20; y += 28) {
      const cx = getRiverCenterX(y);
      const hw = getRiverHalfWidth(y);
      leftPts.push([cx - hw, y]);
      rightPts.push([cx + hw, y]);
    }

    // 驳岸水影
    ctx.beginPath();
    ctx.moveTo(leftPts[0][0] - 14, leftPts[0][1]);
    for (const p of leftPts) ctx.lineTo(p[0] - 14, p[1]);
    for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i][0] + 14, rightPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = 'rgba(92, 104, 84, 0.48)';
    ctx.fill();

    // 青碧水体
    ctx.beginPath();
    ctx.moveTo(leftPts[0][0], leftPts[0][1]);
    for (const p of leftPts) ctx.lineTo(p[0], p[1]);
    for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1]);
    ctx.closePath();
    const waterGrad = ctx.createLinearGradient(1280, 0, 1620, 0);
    waterGrad.addColorStop(0, '#6c8d82');
    waterGrad.addColorStop(0.45, '#8cab9d');
    waterGrad.addColorStop(1, '#688a7f');
    ctx.fillStyle = waterGrad;
    ctx.fill();

    // 西岸厚石驳岸与东岸土岸线
    ctx.strokeStyle = '#382f25';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(leftPts[0][0], leftPts[0][1]);
    for (const p of leftPts) ctx.lineTo(p[0], p[1]);
    ctx.stroke();

    ctx.strokeStyle = '#4c4536';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rightPts[0][0], rightPts[0][1]);
    for (const p of rightPts) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  }

  _paintValleyPond(ctx) {
    inkPoly(
      ctx,
      [
        [3300, 1545],
        [3470, 1515],
        [3610, 1595],
        [3640, 1785],
        [3445, 1765],
        [3290, 1695],
      ],
      '#93907e',
      '#342e27',
      2
    );
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(3320, 1830, 172, 110, 0, 0, Math.PI * 2);
    const pGrad = ctx.createRadialGradient(3335, 1800, 20, 3320, 1830, 172);
    pGrad.addColorStop(0, '#b5cec3');
    pGrad.addColorStop(0.7, '#84a599');
    pGrad.addColorStop(1, '#6a897d');
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.strokeStyle = '#484135';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  _bakeMinimapBase() {
    const mw = this.minimapCanvas.width;
    const mh = this.minimapCanvas.height;
    const c = document.createElement('canvas');
    c.width = mw;
    c.height = mh;
    const ctx = c.getContext('2d');
    const sx = mw / WORLD_W;
    const sy = mh / WORLD_H;

    ctx.fillStyle = '#e7dbc0';
    ctx.fillRect(0, 0, mw, mh);

    ctx.fillStyle = 'rgba(130, 154, 112, 0.35)';
    ctx.fillRect(1720 * sx, 160 * sy, 1080 * sx, 1340 * sy);
    ctx.fillStyle = 'rgba(132, 168, 118, 0.45)';
    ctx.fillRect(1720 * sx, 1500 * sy, 2060 * sx, 780 * sy);
    ctx.fillStyle = 'rgba(194, 148, 92, 0.42)';
    ctx.fillRect(2800 * sx, 180 * sy, 980 * sx, 1220 * sy);

    ctx.strokeStyle = '#75978b';
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let y = 0; y <= WORLD_H; y += 60) {
      const x = getRiverCenterX(y) * sx;
      if (y === 0) ctx.moveTo(x, y * sy);
      else ctx.lineTo(x, y * sy);
    }
    ctx.stroke();

    ctx.fillStyle = '#c4b494';
    for (const b of BRIDGES) {
      ctx.fillRect(b.x1 * sx, b.y1 * sy, (b.x2 - b.x1) * sx, (b.y2 - b.y1) * sy);
    }
    ctx.fillStyle = '#5e4c3a';
    for (const b of BUILDINGS) {
      ctx.fillRect((b.x - 110) * sx, (b.y - 70) * sy, 220 * sx, 110 * sy);
    }
    ctx.fillStyle = '#7a4b2a';
    for (const w of WALLS) {
      ctx.fillRect(w.x * sx, w.y * sy, Math.max(2, w.w * sx), Math.max(2, w.h * sy));
    }
    this.minimapBase = c;
  }

  render(state, time) {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const cam = state.camera;

    ctx.save();
    ctx.clearRect(0, 0, cw, ch);

    const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 8 : 0;
    const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 8 : 0;
    // 子像素丝滑摄像机，杜绝整数取整造成的角色抖动感
    const viewX = cam.x - cw * 0.5 + shakeX;
    const viewY = cam.y - ch * 0.5 + shakeY;

    ctx.translate(-viewX, -viewY);

    // 1. 烘焙好的无缝手绘地表
    for (const chunk of this.terrainChunks) {
      if (
        chunk.ox + this.chunkW < viewX ||
        chunk.ox > viewX + cw ||
        chunk.oy + this.chunkH < viewY ||
        chunk.oy > viewY + ch
      ) {
        continue;
      }
      ctx.drawImage(chunk.canvas, chunk.ox, chunk.oy);
    }

    // 2. 动态水波与瀑布
    this._drawWaterAnimations(ctx, viewX, viewY, cw, ch, time);

    // 3. 手绘青溪石拱桥 & 南渡木栈桥
    for (const b of BRIDGES) this._drawBridge(ctx, b);

    // 4. 地面铁蒺藜
    this._drawGroundEffects(ctx, state);

    // 5. Y-Sort 纵深排序列表
    const renderList = [];

    for (const b of BUILDINGS) {
      if (b.x < viewX - 420 || b.x > viewX + cw + 420 || b.y < viewY - 260 || b.y > viewY + ch + 300) continue;
      renderList.push({ sortY: b.y, draw: () => this._drawBuilding(ctx, b, time) });
    }
    for (const w of WALLS) {
      renderList.push({ sortY: w.y + w.h, draw: () => this._drawWall(ctx, w) });
    }
    for (const p of PROPS) {
      if (p.x < viewX - 240 || p.x > viewX + cw + 240 || p.y < viewY - 240 || p.y > viewY + ch + 260) continue;
      renderList.push({ sortY: p.y, draw: () => this._drawProp(ctx, p, time, state.player) });
    }
    for (const h of state.herbs) {
      if (!h.picked) renderList.push({ sortY: h.y, draw: () => this._drawHerb(ctx, h, time) });
    }
    for (const c of state.chests) {
      renderList.push({ sortY: c.y, draw: () => this._drawChest(ctx, c) });
    }
    if (state.escort && state.escort.active) {
      const cart = state.escort;
      renderList.push({ sortY: cart.y, draw: () => this._drawEscortCart(ctx, cart, time) });
    }
    for (const npc of state.npcs) {
      renderList.push({ sortY: npc.y, draw: () => this._drawNpc(ctx, npc, time) });
    }
    for (const e of state.enemies) {
      if (!e.alive) continue;
      if (e.x < viewX - 150 || e.x > viewX + cw + 150 || e.y < viewY - 150 || e.y > viewY + ch + 150) continue;
      renderList.push({ sortY: e.y, draw: () => this._drawEnemy(ctx, e, time) });
    }
    renderList.push({ sortY: state.player.y, draw: () => this._drawPlayer(ctx, state.player, time) });

    renderList.sort((a, b) => a.sortY - b.sortY);
    for (const item of renderList) item.draw();

    // 6. 剑弧、暗器箭矢、粒子与跳字
    this._drawSlashArcs(ctx, state.slashes);
    this._drawProjectiles(ctx, state.projectiles);
    this._drawParticles(ctx, state.particles);
    this._drawFloatTexts(ctx, state.floatTexts);
    this._drawAimReticle(ctx, state.mouseWorld.x, state.mouseWorld.y, state.player);

    ctx.restore();

    // 7. 秋阳 / 夜雨 / 江雾天气与灯笼暖光
    this._drawWeatherOverlay(ctx, state, viewX, viewY, cw, ch, time);
    this.frameCount = (this.frameCount + 1) % 4;
    if (this.frameCount === 0) this._renderMinimap(state);
  }

  _drawWaterAnimations(ctx, vx, vy, vw, vh, time) {
    ctx.save();
    ctx.strokeStyle = 'rgba(246, 240, 224, 0.38)';
    ctx.lineWidth = 1.5;
    for (let y = Math.max(20, Math.floor(vy / 52) * 52); y < Math.min(WORLD_H - 20, vy + vh + 52); y += 52) {
      const cx = getRiverCenterX(y);
      const hw = getRiverHalfWidth(y) - 18;
      for (let k = -1; k <= 1; k++) {
        const wx = cx + k * hw * 0.45 + Math.sin(time * 1.4 + y * 0.04 + k) * 9;
        const wy = y + ((time * 18 + k * 25) % 40);
        ctx.beginPath();
        ctx.moveTo(wx - 13, wy);
        ctx.quadraticCurveTo(wx, wy + 4, wx + 13, wy);
        ctx.stroke();
      }
    }

    // 回春谷瀑布白练
    const wfX = 3420;
    const wfTop = 1560;
    const wfBot = 1765;
    ctx.fillStyle = 'rgba(246, 242, 232, 0.8)';
    ctx.fillRect(wfX - 18, wfTop, 36, wfBot - wfTop);
    ctx.strokeStyle = 'rgba(102, 138, 128, 0.55)';
    ctx.lineWidth = 1.8;
    for (let i = -12; i <= 12; i += 6) {
      const dashOff = (time * 95 + i * 11) % 36;
      ctx.beginPath();
      ctx.moveTo(wfX + i, wfTop + dashOff * 0.5);
      ctx.lineTo(wfX + i, wfBot);
      ctx.stroke();
    }
    const r = 18 + ((time * 24) % 32);
    ctx.strokeStyle = `rgba(245, 240, 228, ${Math.max(0, 0.65 - r / 55)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(wfX, wfBot + 10, r * 1.35, r * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawBridge(ctx, b) {
    const w = b.x2 - b.x1;
    const h = b.y2 - b.y1;
    ctx.save();
    ctx.fillStyle = 'rgba(26, 38, 32, 0.28)';
    ctx.fillRect(b.x1 + 12, b.y2 - 4, w - 24, 18);

    if (b.style === 'stone') {
      const img = this.assets.get('b_bridge');
      if (img) {
        // 使用原仓手绘青溪石拱桥！
        ctx.drawImage(img, b.x1 - 14, b.y1 - 36, w + 28, h + 68);
        ctx.restore();
        return;
      }
    }
    ctx.fillStyle = '#a47d53';
    ctx.fillRect(b.x1, b.y1, w, h);
    ctx.strokeStyle = '#3c2918';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x1, b.y1, w, h);
    for (let x = b.x1 + 18; x < b.x2; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, b.y1);
      ctx.lineTo(x, b.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBuilding(ctx, b, time) {
    ctx.save();
    const img = this.assets.get(b.spriteKey);
    if (img) {
      const scale = b.drawH / img.naturalHeight;
      const drawW = img.naturalWidth * scale;
      // 柔和落地投影
      ctx.fillStyle = 'rgba(30, 22, 14, 0.18)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 6, drawW * 0.44, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(img, b.x - drawW * 0.5, b.y - b.drawH + 10, drawW, b.drawH);
    }

    // 柔和古风地名牌匾（位于建筑上檐醒目位置）
    if (b.name) {
      const pw = b.name.length * 14 + 16;
      const px = b.x - pw * 0.5;
      const py = b.y - b.drawH + 22;
      ctx.fillStyle = 'rgba(58, 38, 22, 0.9)';
      ctx.fillRect(px, py, pw, 20);
      ctx.strokeStyle = '#d8ae56';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px + 1, py + 1, pw - 2, 18);
      ctx.fillStyle = '#f8e9c4';
      ctx.font = 'bold 13px KaiTi, serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.name, b.x, py + 14);
    }
    ctx.restore();
  }

  _drawWall(ctx, w) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 22, 16, 0.22)';
    ctx.fillRect(w.x + 6, w.y + 8, w.w, w.h);
    const horizontal = w.w > w.h;
    if (horizontal) {
      for (let x = w.x; x < w.x + w.w; x += 14) {
        inkPoly(ctx, [[x, w.y - 12], [x + 6, w.y - 22], [x + 12, w.y - 12], [x + 12, w.y + w.h], [x, w.y + w.h]], '#7b593a', '#2c1e12', 1.3);
      }
      ctx.fillStyle = '#5c3f26';
      ctx.fillRect(w.x, w.y + 6, w.w, 8);
    } else {
      for (let y = w.y; y < w.y + w.h; y += 16) {
        inkPoly(ctx, [[w.x, y - 10], [w.x + w.w * 0.5, y - 18], [w.x + w.w, y - 10], [w.x + w.w, y + 14], [w.x, y + 14]], '#7b593a', '#2c1e12', 1.3);
      }
    }
    ctx.restore();
  }

  _drawProp(ctx, p, time, player) {
    ctx.save();
    if (p.type === 'sprite') {
      const img = this.assets.get(p.spriteKey);
      if (img) {
        const scale = p.drawH / img.naturalHeight;
        const drawW = img.naturalWidth * scale;
        const bob = p.bobOffset !== undefined ? Math.sin(time * 1.8 + p.bobOffset) * 3 : 0;
        const sway = p.sway ? Math.sin(time * 1.3 + p.x * 0.015) * 0.018 : 0;

        // 树冠智能半透：当主角走到高大树冠后方时自动透显人物，绝不遮挡视线！
        if (
          player &&
          p.spriteKey.startsWith('t_') &&
          player.y < p.y &&
          player.y > p.y - p.drawH * 0.88 &&
          Math.abs(player.x - p.x) < drawW * 0.48
        ) {
          ctx.globalAlpha = 0.42;
        }

        if (p.spriteKey !== 'p_quay_wall' && p.spriteKey !== 'p_stone_rail' && p.spriteKey !== 'p_dock') {
          ctx.fillStyle = 'rgba(28, 22, 16, 0.17)';
          ctx.beginPath();
          ctx.ellipse(p.x + 6, p.y + 2, Math.min(drawW * 0.36, 56), 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.translate(p.x, p.y + bob);
        if (sway) ctx.transform(1, 0, sway, 1, 0, 0);
        ctx.drawImage(img, -drawW * 0.5, -p.drawH + 6, drawW, p.drawH);
      }
    } else if (p.type === 'campfire') {
      ctx.fillStyle = 'rgba(30, 22, 16, 0.25)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 3, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4e3520';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x - 14, p.y + 4);
      ctx.lineTo(p.x + 14, p.y - 4);
      ctx.moveTo(p.x - 12, p.y - 4);
      ctx.lineTo(p.x + 12, p.y + 5);
      ctx.stroke();
      const flick = Math.sin(time * 12 + p.x) * 3;
      inkPoly(ctx, [[p.x - 10, p.y + 2], [p.x, p.y - 24 - flick], [p.x + 10, p.y + 2]], '#e3642b', '#7d2612', 1.3);
      inkPoly(ctx, [[p.x - 5, p.y + 1], [p.x, p.y - 14 - flick * 0.6], [p.x + 5, p.y + 1]], '#f6c858', null);
      for (let s = 0; s < 3; s++) {
        const phase = (time * 0.7 + s * 0.33) % 1;
        ctx.fillStyle = `rgba(110, 104, 96, ${(1 - phase) * 0.28})`;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(phase * 5 + s) * 8, p.y - 22 - phase * 48, 6 + phase * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawHerb(ctx, h, time) {
    const pulse = 0.6 + Math.sin(time * 3.6 + h.x) * 0.28;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.strokeStyle = `rgba(68, 148, 108, ${pulse * 0.6})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    const bush = this.assets.get('t_bush');
    if (bush) {
      drawSpriteAnchored(ctx, bush, 0, 4, 34, 1);
    }
    ctx.fillStyle = '#f2c85b';
    ctx.beginPath();
    ctx.arc(0, -14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawChest(ctx, c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = 'rgba(30, 22, 15, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    inkPoly(ctx, [[-18, -14], [18, -14], [18, 6], [-18, 6]], c.opened ? '#6c5a44' : '#8d5b30', '#291b10', 1.8);
    if (!c.opened) {
      ctx.fillStyle = '#d4a644';
      ctx.fillRect(-4, -6, 8, 7);
      ctx.strokeStyle = '#2e1e10';
      ctx.strokeRect(-4, -6, 8, 7);
      ctx.fillStyle = '#b83228';
      ctx.fillRect(-16, -14, 32, 3.5);
    }
    ctx.restore();
  }

  _drawEscortCart(ctx, cart, time) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 24, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cart.x, cart.y + 4, 38, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = this.assets.get('cart');
    const bob = Math.sin(time * 9) * 1.5;
    drawSpriteAnchored(ctx, img, cart.x, cart.y, 82, -1, { bobY: bob, footOffset: 6 });

    ctx.strokeStyle = '#3a2716';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cart.x - 10, cart.y - 52);
    ctx.lineTo(cart.x - 10, cart.y - 92);
    ctx.stroke();
    inkPoly(ctx, [[cart.x - 10, cart.y - 90], [cart.x + 22, cart.y - 84], [cart.x + 18, cart.y - 66], [cart.x - 10, cart.y - 68]], '#efe0be', '#3c2a1b', 1.4);
    ctx.fillStyle = '#a4261e';
    ctx.font = 'bold 12px KaiTi, serif';
    ctx.textAlign = 'center';
    ctx.fillText('药', cart.x + 6, cart.y - 74);
    ctx.restore();
  }

  _drawNpc(ctx, npc, time) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 24, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = Math.sin(time * 2.2 + npc.x) * 1.0;
    const img = this.assets.get(npc.spriteKey);
    drawSpriteAnchored(ctx, img, npc.x, npc.y, 76, npc.facing, { bobY: bob });

    if (npc.accessory === 'spear') {
      ctx.strokeStyle = '#5a3a1e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(npc.x + 15, npc.y - 2);
      ctx.lineTo(npc.x + 15, npc.y - 84);
      ctx.stroke();
      inkPoly(ctx, [[npc.x + 12, npc.y - 84], [npc.x + 15, npc.y - 98], [npc.x + 18, npc.y - 84]], '#dfe5e7', '#26211d', 1.2);
      ctx.fillStyle = '#c23026';
      ctx.fillRect(npc.x + 12, npc.y - 83, 6, 4);
    }

    const nw = npc.name.length * 13 + 12;
    ctx.fillStyle = 'rgba(245, 236, 216, 0.9)';
    ctx.fillRect(npc.x - nw * 0.5, npc.y - 94, nw, 18);
    ctx.strokeStyle = 'rgba(90, 62, 40, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(npc.x - nw * 0.5, npc.y - 94, nw, 18);
    ctx.fillStyle = '#241d17';
    ctx.font = 'bold 12px KaiTi, serif';
    ctx.textAlign = 'center';
    ctx.fillText(npc.name, npc.x, npc.y - 81);
    ctx.restore();
  }

  _drawEnemy(ctx, e, time) {
    ctx.save();
    const isBoss = e.kind === 'boss';
    const isRaider = e.kind === 'raider';
    const targetH = isBoss ? 96 : 78;

    ctx.fillStyle = 'rgba(28, 22, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 2, isBoss ? 24 : 17, isBoss ? 10 : 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 起手预警红圈
    if (e.state === 'windup') {
      const pulse = 0.48 + Math.sin(time * 24) * 0.25;
      ctx.strokeStyle = `rgba(190, 42, 32, ${pulse})`;
      ctx.lineWidth = isBoss ? 3 : 2;
      if (e.attackType === 'arrow') {
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y - 34);
        ctx.lineTo(e.x + Math.cos(e.attackAngle) * 220, e.y - 34 + Math.sin(e.attackAngle) * 220);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const reach = isBoss ? 96 : 64;
        ctx.beginPath();
        ctx.arc(e.x, e.y - 8, reach, e.attackAngle - 0.85, e.attackAngle + 0.85);
        ctx.stroke();
      }
    }

    let key = 'bandit_idle';
    let bob = 0;
    if (isBoss) {
      key = 'boss_chief';
      if (e.state === 'chase' || e.state === 'patrol') bob = Math.abs(Math.sin(e.animTime * 10)) * -4;
    } else if (isRaider && (e.state === 'idle' || e.state === 'patrol')) {
      key = 'bandit_raider';
    } else if (e.state === 'attack' || e.state === 'windup') {
      key = 'bandit_attack';
    } else if (e.state === 'chase' || e.state === 'patrol') {
      key = Math.floor(e.animTime * 7) % 2 === 0 ? 'bandit_run' : 'bandit_idle';
      bob = Math.abs(Math.sin(e.animTime * 11)) * -3.5;
    }

    // 精确手心武器锚点（避免刀穿胸口）
    const handTable = {
      bandit_idle: { dx: 12, dy: -36 },
      bandit_run: { dx: 24, dy: -48 },
      bandit_attack: { dx: 42, dy: -52 },
      boss_chief: { dx: 18, dy: -46 },
      bandit_raider: { dx: 14, dy: -38 },
    };
    const h = handTable[key] || handTable.bandit_idle;
    const weaponBehind = Math.sin(e.attackAngle) < -0.4;

    if (weaponBehind) this._drawEnemyWeapon(ctx, e, isBoss, h.dx, h.dy + bob);

    const img = this.assets.get(key);
    drawSpriteAnchored(ctx, img, e.x, e.y, targetH, e.facing, {
      anchorX: (FRAME_META[key] && FRAME_META[key].anchorX) || 0.5,
      bobY: bob,
      hitFlash: e.hitFlash,
    });

    if (!weaponBehind) this._drawEnemyWeapon(ctx, e, isBoss, h.dx, h.dy + bob);

    if (isBoss) {
      ctx.fillStyle = '#a8221a';
      ctx.font = 'bold 13.5px KaiTi, serif';
      ctx.textAlign = 'center';
      ctx.fillText(e.name, e.x, e.y - targetH - 16);
    }
    if (e.alertTimer > 0) {
      ctx.fillStyle = '#c43025';
      ctx.font = 'bold 18px KaiTi, serif';
      ctx.textAlign = 'center';
      ctx.fillText('！', e.x, e.y - targetH - 18);
    }
    if (e.hp < e.maxHp || isBoss) {
      const bw = isBoss ? 74 : 40;
      const bh = isBoss ? 6 : 4;
      const bx = e.x - bw * 0.5;
      const by = e.y - targetH - 10;
      ctx.fillStyle = 'rgba(28, 22, 18, 0.8)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#c2362a';
      ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
    }
    ctx.restore();
  }

  _drawEnemyWeapon(ctx, e, isBoss, dx, dy) {
    ctx.save();
    ctx.translate(e.x + e.facing * dx, e.y + dy);
    let relAngle = e.attackAngle - (e.facing >= 0 ? 0 : Math.PI);
    while (relAngle > Math.PI) relAngle -= Math.PI * 2;
    while (relAngle < -Math.PI) relAngle += Math.PI * 2;
    relAngle = Math.max(-1.2, Math.min(1.2, relAngle));
    const baseAngle = (e.facing >= 0 ? 0 : Math.PI) + relAngle;
    ctx.rotate(e.state === 'windup' ? baseAngle - e.facing * 0.62 : baseAngle);

    if (e.kind === 'archer') {
      ctx.strokeStyle = '#6b4726';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(4, 0, 15, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#efe6d0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(11, -13);
      ctx.lineTo(11, 13);
      ctx.stroke();
    } else {
      const len = isBoss ? 44 : 30;
      ctx.fillStyle = '#5e3b1f';
      ctx.fillRect(-5, -2, 7, 4);
      ctx.fillStyle = '#c29842';
      ctx.fillRect(1, -4.5, 2.5, 9);
      ctx.fillStyle = '#dce2e4';
      ctx.strokeStyle = '#25211e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(3, -2);
      ctx.lineTo(len, -4);
      ctx.quadraticCurveTo(len + 6, 1, len - 3, 5);
      ctx.lineTo(3, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPlayer(ctx, p, time) {
    ctx.save();
    const targetH = 84;

    // 轻功残影（丝滑渐变拖尾）
    for (const ghost of p.afterimages) {
      const gImg = this.assets.get(ghost.spriteKey);
      const gm = FRAME_META[ghost.spriteKey];
      drawSpriteAnchored(ctx, gImg, ghost.x, ghost.y, targetH, ghost.facing, {
        anchorX: (gm && gm.anchorX) || 0.54,
        alpha: ghost.alpha * 0.45,
      });
    }

    // 脚底柔和投影
    ctx.fillStyle = 'rgba(28, 22, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 26 帧多向步幅同步状态机：站立呼吸 / 8帧侧步 / 6帧疾奔 / 南北3/4走动 / 蓄力出剑受击
    let key = 'p_front_0';
    let bob = 0;
    let scaleY = 1;
    let drawFacing = p.facing;

    if (p.hurtTimer > 0) {
      key = 'p_hurt';
    } else if (p.dashTimer > 0) {
      key = 'p_dash';
      bob = -4;
    } else if (p.attackAnim > 0) {
      key = p.attackAnim > 0.15 ? 'p_windup' : 'p_attack';
    } else if (p.isMoving) {
      if (p.isSprinting) {
        const idx = Math.floor(p.strideDist / 38) % 6;
        key = `p_run_${idx}`;
        bob = -Math.abs(Math.sin((p.strideDist / 38) * Math.PI * 0.5)) * 3.5;
      } else if (p.moveDir === 'front') {
        const seq = ['p_front_0', 'p_front_1', 'p_front_0', 'p_front_2'];
        key = seq[Math.floor(p.strideDist / 34) % 4];
        bob = -Math.abs(Math.sin((p.strideDist / 34) * Math.PI)) * 1.8;
      } else if (p.moveDir === 'back') {
        const seq = ['p_back_0', 'p_back_1', 'p_back_0', 'p_back_2'];
        key = seq[Math.floor(p.strideDist / 34) % 4];
        bob = -Math.abs(Math.sin((p.strideDist / 34) * Math.PI)) * 1.8;
      } else {
        const idx = Math.floor(p.strideDist / 26) % 8;
        key = `p_walk_${idx}`;
        bob = -Math.abs(Math.sin((p.strideDist / 52) * Math.PI)) * 2.0;
      }
    } else {
      // 柔和呼吸感
      scaleY = 1 + Math.sin(time * 2.6) * 0.008;
      if (p.combatTimer > 0) {
        key = 'p_idle';
      } else if (p.moveDir === 'back') {
        key = 'p_back_0';
      } else {
        key = 'p_front_0';
      }
    }

    const img = this.assets.get(key);
    const meta = FRAME_META[key] || { anchorX: 0.5, fistX: 0.9, fistY: 0.45 };

    // 平时漫步剑归鞘（paces/walk 自带腰间佩剑）；拔剑出招与交战架势中才持剑于拳心！
    const showDrawnSword = p.attackAnim > 0 || p.combatTimer > 0;
    const drawW = img && img.naturalHeight ? (img.naturalWidth * targetH) / img.naturalHeight : 44;
    const handDx = (meta.fistX - meta.anchorX) * drawW;
    const handDy = (meta.fistY - 1.0) * targetH;
    const swordBehind = key === 'p_windup' || (key !== 'p_attack' && Math.sin(p.aimAngle) < -0.52);

    if (showDrawnSword && swordBehind) {
      this._drawPlayerSword(ctx, p, key, handDx, handDy, bob);
    }

    drawSpriteAnchored(ctx, img, p.x, p.y, targetH, drawFacing, {
      anchorX: meta.anchorX,
      bobY: bob,
      lean: p.attackAnim > 0 ? 0 : p.lean,
      scaleY,
      hitFlash: p.hitFlash,
      alpha: p.invulnTimer > 0 && Math.floor(time * 24) % 2 === 0 ? 0.65 : 1,
    });

    if (showDrawnSword && !swordBehind) {
      this._drawPlayerSword(ctx, p, key, handDx, handDy, bob);
    }
    ctx.restore();
  }

  _drawPlayerSword(ctx, p, poseKey, handDx, handDy, bob) {
    ctx.save();
    ctx.translate(p.x + p.facing * handDx, p.y + handDy + bob);

    let relAim = p.aimAngle - (p.facing >= 0 ? 0 : Math.PI);
    while (relAim > Math.PI) relAim -= Math.PI * 2;
    while (relAim < -Math.PI) relAim += Math.PI * 2;
    relAim = Math.max(-1.12, Math.min(1.12, relAim));

    let drawAngle;
    if (poseKey === 'p_windup') {
      drawAngle = (p.facing >= 0 ? 0 : Math.PI) + p.facing * -1.35;
    } else if (poseKey === 'p_attack') {
      const swingProgress = 1 - Math.min(1, p.attackAnim / 0.15);
      const sweep = (swingProgress - 0.5) * 1.05 * p.swingDir;
      drawAngle = (p.facing >= 0 ? 0 : Math.PI) + relAim + sweep;
    } else if (poseKey === 'p_hurt') {
      drawAngle = (p.facing >= 0 ? 0 : Math.PI) + p.facing * -0.45;
    } else {
      const blended = relAim * 0.5 + p.facing * 0.42 * 0.5;
      drawAngle = (p.facing >= 0 ? 0 : Math.PI) + blended;
    }
    ctx.rotate(drawAngle);

    ctx.fillStyle = '#4c321d';
    ctx.fillRect(-6, -1.8, 8, 3.6);
    ctx.fillStyle = '#c99b3c';
    ctx.fillRect(2, -5, 3, 10);

    const bladeLen = p.swordTier >= 2 ? 38 : p.swordTier === 1 ? 35 : 32;
    const bladeColor = p.swordTier >= 2 ? '#e4f3f5' : p.swordTier === 1 ? '#eef2f2' : '#d8dedf';
    ctx.fillStyle = bladeColor;
    ctx.strokeStyle = '#23201d';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(5, -2.2);
    ctx.lineTo(bladeLen, -1.1);
    ctx.lineTo(bladeLen + 7, 0);
    ctx.lineTo(bladeLen, 1.1);
    ctx.lineTo(5, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(70, 80, 86, 0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(bladeLen + 3, 0);
    ctx.stroke();
    ctx.restore();
  }

  _drawGroundEffects(ctx, state) {
    for (const trap of state.caltrops) {
      ctx.save();
      ctx.translate(trap.x, trap.y);
      ctx.strokeStyle = '#2b2622';
      ctx.lineWidth = 1.6;
      for (const [dx, dy] of [[-7, -3], [6, -4], [0, 5], [-5, 6], [8, 4]]) {
        ctx.beginPath();
        ctx.moveTo(dx - 3, dy);
        ctx.lineTo(dx + 3, dy);
        ctx.moveTo(dx, dy - 3);
        ctx.lineTo(dx, dy + 3);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawSlashArcs(ctx, slashes) {
    for (const s of slashes) {
      const t = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y - 34);
      ctx.strokeStyle = s.isEnemy
        ? `rgba(150, 32, 24, ${t * 0.8})`
        : s.heavy
        ? `rgba(24, 22, 20, ${t * 0.9})`
        : `rgba(34, 30, 26, ${t * 0.8})`;
      ctx.lineWidth = (s.heavy ? 18 : 11) * t;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, s.angle - s.span * 0.5, s.angle + s.span * 0.5);
      ctx.stroke();

      ctx.strokeStyle = s.heavy ? `rgba(235, 242, 240, ${t * 0.85})` : `rgba(248, 244, 232, ${t * 0.8})`;
      ctx.lineWidth = (s.heavy ? 5 : 3) * t;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius + 3, s.angle - s.span * 0.42, s.angle + s.span * 0.42);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawProjectiles(ctx, projectiles) {
    for (const pr of projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y - 32);
      ctx.rotate(pr.angle);
      if (pr.kind === 'dart') {
        ctx.fillStyle = '#dde4e6';
        ctx.strokeStyle = '#201c18';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-4, -3);
        ctx.lineTo(-9, 0);
        ctx.lineTo(-4, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(40, 34, 28, 0.38)';
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(-24, 0);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#5c3c20';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.fillStyle = '#c43228';
        ctx.fillRect(-13, -3, 5, 6);
        ctx.fillStyle = '#d6dcde';
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(8, -3);
        ctx.lineTo(8, 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawParticles(ctx, particles) {
    for (const pt of particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'leaf') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawFloatTexts(ctx, list) {
    for (const ft of list) {
      const a = Math.min(1, ft.life / 0.35);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = ft.big ? 'bold 20px KaiTi, serif' : 'bold 16px KaiTi, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(246, 238, 220, 0.92)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  _drawAimReticle(ctx, mx, my, player) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.strokeStyle = 'rgba(42, 34, 26, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#b43026';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(player.x, player.y - 2);
    ctx.strokeStyle = 'rgba(178, 50, 40, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, player.aimAngle - 0.38, player.aimAngle + 0.38);
    ctx.stroke();
    ctx.restore();
  }

  _drawWeatherOverlay(ctx, state, vx, vy, cw, ch, time) {
    ctx.save();
    if (state.weather === 'autumn') {
      const sun = ctx.createLinearGradient(0, 0, cw, ch);
      sun.addColorStop(0, 'rgba(255, 220, 146, 0.14)');
      sun.addColorStop(1, 'rgba(190, 128, 60, 0.05)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, cw, ch);
    } else if (state.weather === 'rain') {
      ctx.fillStyle = 'rgba(16, 26, 44, 0.44)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'lighter';
      const drawLight = (wx, wy, rad, col) => {
        const sx = wx - vx;
        const sy = wy - vy;
        if (sx < -rad || sx > cw + rad || sy < -rad || sy > ch + rad) return;
        const g = ctx.createRadialGradient(sx, sy, 6, sx, sy, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      };
      for (const b of BUILDINGS) {
        for (const l of b.lanterns) drawLight(l.x, l.y, 145, 'rgba(235, 88, 42, 0.35)');
      }
      for (const p of PROPS) {
        if (p.type === 'campfire') drawLight(p.x, p.y, 170, 'rgba(245, 132, 48, 0.38)');
        if (p.spriteKey === 'p_boat_lantern') drawLight(p.x, p.y - 45, 125, 'rgba(245, 160, 62, 0.3)');
      }
      drawLight(state.player.x, state.player.y - 26, 155, 'rgba(240, 188, 110, 0.22)');
      ctx.globalCompositeOperation = 'source-over';

      ctx.strokeStyle = 'rgba(195, 214, 232, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 150; i++) {
        const rx = ((hash2(i, 11) * cw * 1.4 - time * 260) % (cw + 160) + (cw + 160)) % (cw + 160) - 80;
        const ry = (hash2(i, 23) * ch * 1.3 + time * 680) % (ch + 80);
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 10, ry + 26);
      }
      ctx.stroke();
    } else if (state.weather === 'mist') {
      ctx.fillStyle = 'rgba(240, 242, 235, 0.16)';
      ctx.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 6; i++) {
        const mx = ((i * 340 + time * (16 + i * 3)) % (cw + 500)) - 250;
        const my = (i * 155) % ch;
        const g = ctx.createRadialGradient(mx, my, 30, mx, my, 240);
        g.addColorStop(0, 'rgba(248, 245, 235, 0.36)');
        g.addColorStop(1, 'rgba(248, 245, 235, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(mx, my, 240, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const vig = ctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.36, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(34, 26, 18, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
  }

  _renderMinimap(state) {
    const ctx = this.mctx;
    const mw = this.minimapCanvas.width;
    const mh = this.minimapCanvas.height;
    const sx = mw / WORLD_W;
    const sy = mh / WORLD_H;

    ctx.clearRect(0, 0, mw, mh);
    if (this.minimapBase) ctx.drawImage(this.minimapBase, 0, 0);

    ctx.fillStyle = '#c99220';
    for (const c of state.chests) {
      if (!c.opened) ctx.fillRect(c.x * sx - 2, c.y * sy - 2, 4, 4);
    }
    ctx.fillStyle = '#4e915c';
    for (const h of state.herbs) {
      if (!h.picked) ctx.fillRect(h.x * sx - 1.5, h.y * sy - 1.5, 3, 3);
    }
    ctx.fillStyle = '#247568';
    for (const n of state.npcs) {
      ctx.beginPath();
      ctx.arc(n.x * sx, n.y * sy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.escort && state.escort.active) {
      ctx.fillStyle = '#d98a1c';
      ctx.fillRect(state.escort.x * sx - 3, state.escort.y * sy - 3, 6, 6);
    }
    for (const e of state.enemies) {
      if (!e.alive) continue;
      ctx.fillStyle = e.kind === 'boss' ? '#9e1914' : '#cf382b';
      ctx.beginPath();
      ctx.arc(e.x * sx, e.y * sy, e.kind === 'boss' ? 4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    const px = state.player.x * sx;
    const py = state.player.y * sy;
    ctx.fillStyle = '#181410';
    ctx.strokeStyle = '#fff9ec';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
