import { EXCHANGE } from '../data/exchange.js';
import { drawPressure } from './pressure.js';
import { healingBlocked } from '../game/pressure.js';
import { LIMIT } from '../data/summit.js';
import { reprisePoint } from '../game/reprise.js';
import { forbidden } from '../game/challenge.js';
import { challengeHud } from './summit.js';
import { drawFlow } from './flow.js';
import { FINISH, MARKS, roleOf, CLOSE_KEYS } from '../data/combos.js';
import { closer, closerChoices, slotStates } from '../game/combos.js';
import { cooldown } from '../game/readiness.js';
import { drawWaiting } from './waiting.js';
import { MEDICINE_RULE, REMEDIES, stock, pickHeal } from '../data/medicine.js';
import { IconBar } from './icons.js';
import { Hotbar } from './hotbar.js';
// 平视界面：气血、武学栏、首领血条、飘字、小地图，全部画在一张画布上
import { SKILLS, INNER, WEAPONS, xpNeed, NEED_NAME } from '../data/arts.js';
import { SET_NAMES } from '../game/sets.js';
import { MAIN } from '../data/story.js';
import { drawFloor, drawNames } from './loot.js';
import { drawCard } from './lootCard.js';
import { LABELS } from '../data/labels.js';
import { LabelField } from './labelField.js';
import { interact, notices, menuKeys } from './notices.js';
import { enemyBars, floating } from './battleText.js';
import { direction, landmarks } from './landmarks.js';
import { drawTrail } from './trail.js';
import { wash, socket, foot, coin, LINE } from './ink.js';
import { A } from '../engine/assets.js';
import { weatherInfo } from '../game/weather.js';
import { clamp } from '../engine/common.js';

const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.min(1, v) * 255)).join(',')},${a})`;
const BR = '"Brush","KaiTi",serif', NO = '"Noto","Microsoft YaHei",sans-serif';
export class Hud {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.o = { x: 0, y: 0 }; this.show = { hp: 1, qi: 1, boss: 1 }; this.hotbar = new Hotbar(); this.field = new LabelField(); }
  resize() { const d = Math.min(devicePixelRatio || 1, 2); this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; this.d = d; }
  portrait() { if (this.pt) return this.pt; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), im = A.tex.hero.image; g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 128, 128); g.translate(0, 128); g.scale(1, -1); const m = A.meta.char.hero, cw = im.width / m.cols, ch = im.height / m.rows, f = 15; /* 图已上下翻转 */ g.drawImage(im, f % m.cols * cw + cw * .40, im.height - (Math.floor(f / m.cols) + 1) * ch + ch * .755, cw * .19, cw * .19, 0, 0, 128, 128); return this.pt = c; }
  text(s, x, y, size, col, o = {}) { const g = this.g; g.font = `${o.w || ''} ${size}px ${o.f || NO}`; g.textAlign = o.al || 'left'; g.textBaseline = o.bl || 'alphabetic'; if (o.st !== 0) { g.lineWidth = o.st || 3; g.strokeStyle = o.sc || 'rgba(26,20,15,.8)'; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
  bar(x, y, w, h, k, k2, c0, c1) { const g = this.g; g.save(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - h * .8, y + h); g.lineTo(x, y + h); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,15,11,.8)'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(32,24,18,.88)'; g.fill(); g.strokeStyle = 'rgba(222,194,136,.8)'; g.lineWidth = 2; g.stroke(); g.clip(); g.fillStyle = 'rgba(255,240,205,.55)'; g.fillRect(x, y, w * clamp(k2, 0, 1), h); const l = g.createLinearGradient(x, y, x, y + h); l.addColorStop(0, c0); l.addColorStop(1, c1); g.fillStyle = l; g.fillRect(x, y, w * clamp(k, 0, 1), h); g.fillStyle = 'rgba(255,240,214,.16)'; g.fillRect(x, y + 1, w * clamp(k, 0, 1), h * .3); g.fillStyle = 'rgba(20,12,8,.26)'; for (let i = 1; i < 4; i++) g.fillRect(x + w * i / 4, y, 1, h); if (k > .01 && k < .995) { g.fillStyle = 'rgba(255,238,204,.8)'; g.fillRect(x + w * k - 1.5, y, 1.5, h); } g.restore(); }
  /** 能接招的敌人头顶：并排最多三张小牌（键名、图标、作用或原因），共用一条余时条 */
  cues(choices, G, v, u) {
    if (!choices?.length) return;
    const g = this.g, o = this.o, f = choices[0].f, M = MARKS[f.mark.k];
    v.projectActor(f, 2.25, o);
    const items = choices.map(c => ({
      c,
      key: G.controls.name(c.usable && c.blood ? 'art' + (c.i + 1) : c.key),
      sub: c.ready ? c.tag : c.reason,
      main: c.idx === 0,
    }));
    const measure = compact => {
      const gap = 5 * u, pad = 6 * u;
      let totalW = pad * 2 + gap * (items.length - 1), maxH = 0;
      const boxes = items.map(it => {
        const fs = (it.main ? 14.5 : 13) * u;
        const ic = (it.main ? 22 : 19) * u;
        g.font = `700 ${fs}px ${NO}`;
        const kw = Math.max((it.main ? 22 : 20) * u, g.measureText(it.key).width + 10 * u);
        g.font = `600 ${fs}px ${NO}`;
        const sw = compact ? 0 : g.measureText(it.sub).width + 6 * u;
        const h = (it.main ? 30 : 26) * u;
        const w = kw + ic + sw + 10 * u;
        if (h > maxH) maxH = h;
        return { it, w, h, kw, ic, fs };
      });
      totalW += boxes.reduce((a, b) => a + b.w, 0);
      return { boxes, totalW, maxH, gap, pad, totalH: maxH + 12 * u };
    };
    let lay = measure(false), compact = false;
    let at = this.field.fit(o.x, o.y - (lay.totalH * .5 + 22 * u), lay.totalW + 6 * u, lay.totalH + 6 * u, LABELS.reach.prompt);
    if (!at) {
      compact = true;
      lay = measure(true);
      at = this.field.fit(o.x, o.y - (lay.totalH * .5 + 22 * u), lay.totalW + 6 * u, lay.totalH + 6 * u, LABELS.reach.prompt);
    }
    if (!at) return;
    const x0 = at.x - lay.totalW / 2, y0 = at.y - lay.totalH / 2;
    if (Math.abs(at.x - o.x) > 12 * u || Math.abs(at.y - o.y + 41 * u) > 12 * u) {
      g.strokeStyle = M.c;
      g.lineWidth = 1.5 * u;
      g.beginPath();
      g.moveTo(at.x, y0 + lay.totalH);
      g.lineTo(o.x, o.y - 5 * u);
      g.stroke();
    }
    g.fillStyle = 'rgba(22,17,13,.88)';
    g.beginPath(); g.roundRect(x0, y0, lay.totalW, lay.totalH, 6 * u); g.fill();
    g.strokeStyle = LINE;
    g.lineWidth = 1;
    g.stroke();

    let cx = x0 + lay.pad;
    for (const b of lay.boxes) {
      const { c, key, sub, main } = b.it;
      const by = y0 + 3 * u + (lay.maxH - b.h) / 2;
      g.save();
      if (!c.usable) g.globalAlpha = .56;
      g.fillStyle = c.ready ? (main ? 'rgba(66,48,26,.92)' : 'rgba(42,33,24,.9)') : 'rgba(30,26,22,.82)';
      g.beginPath(); g.roundRect(cx, by, b.w, b.h, 4 * u); g.fill();
      g.strokeStyle = c.ready ? (main ? '#ffd76a' : M.c) : 'rgba(180,164,136,.32)';
      g.lineWidth = main && c.ready ? 1.6 * u : 1;
      g.stroke();

      // 按键徽标
      const kh = b.h - 6 * u, ky = by + 3 * u;
      g.fillStyle = c.ready ? (main ? '#ffd76a' : '#e6cf98') : 'rgba(110,98,80,.78)';
      g.beginPath(); g.roundRect(cx + 3 * u, ky, b.kw, kh, 3 * u); g.fill();
      this.text(key, cx + 3 * u + b.kw / 2, by + b.h * .5 + 1, b.fs, c.ready ? '#2a1c10' : '#f1e5ce', { al: 'center', bl: 'middle', w: 700, st: 0 });

      // 招式图标
      const ix = cx + 6 * u + b.kw + b.ic / 2, iy = by + b.h / 2;
      this.icons.blit(c.id, ix, iy, b.ic);

      // 作用或变暗原因
      if (!compact) {
        const tx = cx + 9 * u + b.kw + b.ic;
        const col = c.ready ? (main ? '#ffe7a6' : M.c) : '#d8ccb4';
        this.text(sub, tx, by + b.h * .5 + 1, b.fs, col, { bl: 'middle', w: 600, st: 2 * u });
      }
      g.restore();
      cx += b.w + lay.gap;
    }
    // 三个选项共用一条余时条
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.fillRect(x0 + 5 * u, y0 + lay.totalH - 5 * u, lay.totalW - 10 * u, 2.5 * u);
    g.fillStyle = M.c;
    g.fillRect(x0 + 5 * u, y0 + lay.totalH - 5 * u, (lay.totalW - 10 * u) * clamp(f.mark.t / f.mark.life, 0, 1), 2.5 * u);
  }
  draw(G, dt) {
    const g = this.g, W = innerWidth, H = innerHeight; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, W, H); if (!G.map || G.ui.title) return;
    const u = Math.min(W/1130,H/690,clamp(H / 900, .74, 1.4)*G.ui.set.scale/100), p = G.player, s = G.save, st = G.stats, v = G.view, o = this.o, sh = this.show; this.u = u; g.save();
    const field = this.field;
    field.reset(W, H, u);
    this.icons ||= new IconBar(g);
    drawFloor(this, G);
    this.states = slotStates(G);
    this.choices = closerChoices(G, this.states);
    this.next = closer(G, this.states, false, 0);
    // 左上：头像与气血
    const k = 1 - Math.exp(-dt * 5); sh.hp = Math.max(p.hp / st.maxHp, sh.hp + (p.hp / st.maxHp - sh.hp) * k * .6); sh.qi += (p.qi / st.maxQi - sh.qi) * k * 2; const px = 62 * u, py = 62 * u, R = 38 * u;
    g.fillStyle = 'rgba(28,22,17,.75)'; g.beginPath(); g.arc(px, py, R + 5 * u, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(px, py, R, 0, 7); g.clip(); g.drawImage(this.portrait(), px - R, py - R, R * 2, R * 2); g.restore(); g.lineWidth = 2; g.strokeStyle = '#c9a862'; g.beginPath(); g.arc(px, py, R, 0, 7); g.stroke();
    g.lineWidth = 4 * u; g.strokeStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(px, py, R + 5 * u, 0, 7); g.stroke(); const rk = G.hasUlt() ? p.rage / 100 : 0; g.strokeStyle = rk >= 1 ? `hsl(38 95% ${62 + Math.sin(G.time * 8) * 12}%)` : '#c8862e'; g.beginPath(); g.arc(px, py, R + 5 * u, -1.571, -1.571 + rk * 6.283); g.stroke();
    const bx = 112 * u, bw = 272 * u; this.bar(bx, 34 * u, bw, 19 * u, p.hp / st.maxHp, sh.hp, '#d0503c', '#8e2519'); this.bar(bx, 58 * u, bw * .86, 13 * u, p.qi / st.maxQi, sh.qi, '#5fb0a6', '#2b6f6d'); if (p.shield > 0) { g.fillStyle = 'rgba(255,212,110,.85)'; g.fillRect(bx, 31 * u, bw * clamp(p.shield / st.maxHp, 0, 1), 3 * u); }
    this.text(`${Math.ceil(p.hp)} / ${st.maxHp}`, bx + 10 * u, 48.5 * u, 13 * u, '#fff6e4', { w: 600, st: 2.5 }); this.text(`${s.name}${s.deeds?.title ? ' · ' + s.deeds.title : ''}　第 ${s.lv} 重`, bx, 26 * u, 15 * u, '#fbf1d8', { w: 600 }); g.fillStyle = 'rgba(28,22,17,.6)'; g.fillRect(bx, 76 * u, bw * .74, 3.5 * u); g.fillStyle = '#d8bf82'; g.fillRect(bx, 76 * u, bw * .74 * (s.lv >= LIMIT ? 1 : clamp(s.xp / xpNeed(s.lv), 0, 1)), 3.5 * u);
    for (let i = 0; i < st.dashes; i++) { g.fillStyle = i < p.dashN ? '#bfe9dd' : 'rgba(30,24,18,.6)'; g.beginPath(); g.ellipse(bx + bw * .74 + (14 + i * 16) * u, 78 * u, 6 * u, 3.4 * u, -.3, 0, 7); g.fill(); g.strokeStyle = 'rgba(28,22,17,.8)'; g.lineWidth = 1; g.stroke(); }
    { const x = bx + bw * .74 + (18 + st.dashes * 16) * u, y = 78 * u, r = 6 * u; g.fillStyle = p.parryCd > 0 ? 'rgba(30,24,18,.6)' : '#ffd76a'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke(); }   // 金菱亮着才弹得出来
    if (p.snare > 0 || p.poison > 0 || Object.keys(G.buffs).length) wash(g, bx - 10 * u, 84 * u, 290 * u, 20 * u, .55); let ix = bx; for (const id in G.buffs) { const b = G.buffs[id]; this.text(`${b.name} ${Math.ceil(b.t)}`, ix, 98 * u, 13 * u, '#ffe2a0'); ix += 96 * u; } if (p.snare > 0) { this.text('被绊', ix, 98 * u, 13 * u, '#ff9b52'); ix += 56 * u; } if (p.poison > 0) this.text('中毒', ix, 98 * u, 13 * u, '#b4e57a'); if (s.sp > 0 && !G.guide.active && !(p.combatT > 0)) wash(g, bx - 10 * u, 103 * u, 130 * u, 20 * u), this.text(`修为 ${s.sp}`, bx, 117 * u, 13 * u, '#ffd76a');
    // 主线
    challengeHud(this, G, u, bx);
    const m = G.guide.active || G.rematch || G.arena ? null : MAIN[s.main], qy = 142 * u; if (m) { wash(g, 20 * u, qy, 390 * u, 56 * u, .76); g.fillStyle = '#b23a2c'; g.fillRect(20 * u, qy + 2 * u, 3 * u, 52 * u); this.text(m.title, 36 * u, qy + 24 * u, 20 * u, '#fbe9c4', { f: BR, st: 0 }); this.text(m.n ? `${m.text}（${s.mainN}/${m.n}）` : m.text, 36 * u, qy + 44 * u, 13 * u, '#f0e4ca', { st: 2 }); }
    if (s.tracked && !G.quests.blocked && G.quests.objective()) wash(g, 20 * u, qy + (s.bounty ? 86 : 64) * u, 350 * u, 21 * u), this.text('支线　' + (G.quests.target()?G.quests.detail():'此地已清，离开后再来'), 30 * u, qy + (s.bounty ? 101 : 79) * u, 13 * u, '#96f1da');
    if (s.bounty && !G.rematch && !G.arena) { const b = s.bounty; wash(g, 20 * u, qy + 63 * u, 350 * u, 21 * u); this.text(`${b.failed ? "失手，回镇重揭" : "悬赏"}　${G.ui.bounty(b)} ${b.k}/${b.n}`, 30 * u, qy + 78 * u, 13 * u, b.k >= b.n ? '#ffd76a' : '#efe3c8'); }
    // 目标方向
    const mk = G.marker();
    if (!G.ui.dlg) this.slots(G, u, W, H);   // 对话框正压在技能栏上，露出半截图标很乱
    const deliveries=G.quests.handIns();
    this.mini(G, u, W, mk, deliveries);
    field.keep(0, 0, 400 * u, (G.arena || G.rematch ? 192 : 142) * u);
    if (m || s.bounty || s.tracked) field.keep(0, qy, 368 * u, (s.bounty && s.tracked ? 110 : s.tracked || s.bounty ? 86 : 62) * u);
    field.keep(W - 212 * u, 0, 212 * u, 238 * u);
    // 首领
    if (G.boss && !G.boss.dead) { const f = G.boss, w = Math.min(620 * u, W * .5, W - 2 * (bx + bw + 16 * u)), x = W / 2 - w / 2, y = 46 * u, q = f.hp / f.maxHp; sh.boss = sh.bf === f ? Math.max(q, sh.boss - dt * .25) : 1; sh.bf = f; field.keep(x, 0, w, 73 * u); this.text(f.name, W / 2, y - 8 * u, 25 * u, '#fbe9c4', { al: 'center', f: BR, st: 4 }); this.bar(x, y, w, 15 * u, q, sh.boss, '#c8452f', '#7a1c14'); g.fillStyle = 'rgba(28,22,17,.6)'; g.fillRect(x, y + 18 * u, w * .97, 4 * u); g.fillStyle = f.stagger > 0 ? '#ff9b3a' : '#e8c97a'; g.fillRect(x, y + 18 * u, w * .97 * (f.stagger > 0 ? 1 : clamp(f.poiseV / f.poise, 0, 1)), 4 * u); }
    if (G.boss) drawPressure(this, G, W / 2, u);
    if (p.combo > 3) { field.keep(W - 278 * u, H * .44 - 58 * u, 220 * u, 74 * u); const c = clamp(p.comboT / .5, 0, 1); g.globalAlpha = c; this.text(`${p.combo}`, W - 150 * u, H * .44, 58 * u, '#ffe0a0', { al: 'right', f: BR, st: 5 }); this.text('连击', W - 142 * u, H * .44, 24 * u, '#fbf1d8', { f: BR, st: 4 }); g.globalAlpha = 1; }
    if (G.banner) { const b = G.banner, a = clamp(b.t * 2.2, 0, 1) * clamp((3.2 - b.t) * 1.6, 0, 1), y = H * (b.boss ? .21 : .3); field.keep(W / 2 - 190 * u, y - 56 * u, 380 * u, 104 * u); g.globalAlpha = a; const gr = g.createLinearGradient(W * .25, 0, W * .75, 0); gr.addColorStop(0, 'rgba(24,18,14,0)'); gr.addColorStop(.5, 'rgba(24,18,14,.62)'); gr.addColorStop(1, 'rgba(24,18,14,0)'); g.fillStyle = gr; g.fillRect(W * .25, y - 56 * u, W * .5, 104 * u); this.text(b.name, W / 2, y + 8 * u, 58 * u, b.boss ? '#ffb48f' : '#fdf3da', { al: 'center', f: BR, st: 5 }); this.text(b.sub, W / 2, y + 37 * u, 17 * u, '#ead9b0', { al: 'center', st: 3 }); g.globalAlpha = 1; }
    if (G.ultT) {
      const { name, t } = G.ultT, x = Math.min(W * .8, W - 337 * u) - t * 14 * u;
      const y = H * .26;
      field.keep(x - 54 * u, y - 92 * u, 108 * u, (name.length * 92 + 20) * u);
      g.globalAlpha = clamp(t * 6, 0, 1) * clamp((1.4 - t) * 3, 0, 1);
      [...name].forEach((c, i) => this.text(c, x, y + i * 92 * u, 92 * u, '#fff3cf',
        { al: 'center', f: BR, st: 9 * u, sc: 'rgba(120,28,18,.9)' }));
      g.globalAlpha = 1;
    }
    v.projectActor(p, 0, o);
    const foot = o.y;
    v.projectActor(p, 2.1, o);
    field.keep(o.x - 21 * u, o.y, 42 * u, foot - o.y);
    drawFlow(this, G, u);
    const wagon = G.roadView?.visible && G.save.road.cart;
    if (G.escort || wagon) {
      const e = G.escort || G.roadView;
      v.project(e.x, e.gy + 3, e.z, o);
      const at = field.fit(o.x, o.y - 6 * u, 128 * u, 36 * u, LABELS.reach.prompt);
      if (at) {
        this.bar(at.x - 60 * u, at.y + 6 * u, 120 * u, 9 * u, e.hp / e.max, 0, '#d9b45e', '#9c7428');
        const n = e.left > 0 ? `　${Math.floor(e.left / 60)}:${String(Math.floor(e.left % 60)).padStart(2, '0')}` : '';
        let label = G.escort ? '镖车'+n : '青溪药车';
        if (!G.escort && wagon.phase==='raid') {
          label=s.flags.fallbackLoad===wagon.id ? '镖师将撤' : s.flags.signalLoad===wagon.id ? '药车求援' : '药车遇袭';
        }
        this.text(label, at.x, at.y, 14 * u, '#fbf1d8', { al: 'center' });
      }
    }
    if (this.choices.length) this.cues(this.choices, G, v, u);
    interact(this, G);
    drawCard(this, G);
    notices(this, G);
    direction(this, G, mk);
    enemyBars(this, G, G.paused ? 0 : dt);
    floating(this, G);
    drawNames(this, G);
    landmarks(this, G, deliveries);
    this.hotbar.update(this, G, dt);
    g.restore();
  }
  slots(G, u, W, H) {
    const g = this.g, s = G.save, p = G.player, now = G.time, warm = '#ffe2a0', plain = '#f1e4c6';
    const S = 58 * u, side = 48 * u, gap = 12 * u, n = s.slots.length, tot = n * S + (n - 1) * gap, x0 = W / 2 - tot / 2, y = H - S - 34 * u, cy = y + S / 2;
    const under = (t, x, size = 12) => this.text(t, x, y + S + 17 * u, size * u, plain, { al: 'center' });
    const over = (t, x, size = side, font = 12, color = warm) => {
      if (t.length < 4) return this.text(t, x, cy - size / 2 - 6 * u, font * u, color, { al: 'center', w: 700 });
      g.font = `700 ${font * u}px ${NO}`;
      const width = size + gap * .5;
      const scale = Math.min(1, width / g.measureText(t).width);
      this.text(t, x, cy - size / 2 - 6 * u, font * u * scale, color, { al: 'center', w: 700 });
    };
    const blank = (x, size) => socket(g, x, cy, size);
    foot(g, W, H, 128 * u);
    const spots = this.hotbar; spots.begin(u);

    // 收尾或接应打中时，在技能栏上方显示最近三招图标，两息后淡去
    const trail = p.comboTrail;
    this.trailBox = null;
    if (trail && trail.ids?.length) {
      const age = now - trail.at;
      if (age >= 0 && age < 2.4) {
        const alpha = clamp(age * 10, 0, 1) * clamp((2.4 - age) / .4, 0, 1);
        const sz = 30 * u, arrowW = 14 * u, pad = 12 * u;
        g.font = `700 ${14 * u}px ${NO}`;
        const nameW = trail.name ? g.measureText(trail.name).width + 12 * u : 0;
        const iconsW = trail.ids.length * sz + Math.max(0, trail.ids.length - 1) * arrowW;
        const bw = iconsW + nameW + pad * 2, bh = sz + 10 * u;
        const bx = W / 2 - bw / 2, by = y - bh - 22 * u;
        this.field.keep(bx - 3 * u, by - 3 * u, bw + 6 * u, bh + 6 * u);
        this.trailBox = { x: bx, y: by, w: bw, h: bh, alpha, ids: trail.ids };
        g.save();
        g.globalAlpha = alpha;
        g.fillStyle = 'rgba(26,20,15,.72)';
        g.strokeStyle = 'rgba(226,206,160,.6)';
        g.lineWidth = 1.2;
        g.beginPath(); g.roundRect(bx, by, bw, bh, 5 * u); g.fill(); g.stroke();
        let cx = bx + pad + sz / 2;
        const icy = by + bh / 2;
        trail.ids.forEach((id, idx) => {
          this.icons.blit(id, cx, icy, sz);
          if (idx < trail.ids.length - 1) {
            this.text('→', cx + sz / 2 + arrowW / 2, icy + 1, 14 * u, '#e6cf98', { al: 'center', bl: 'middle', st: 2 });
          }
          cx += sz + arrowW;
        });
        if (trail.name) {
          this.text(trail.name, bx + pad + iconsW + 8 * u, icy + 1, 14 * u, trail.color || '#ffd76a', { al: 'left', bl: 'middle', w: 700, st: 2.5 });
        }
        g.restore();
      }
    }

    for (let i = 0; i < n; i++) {
      const id = s.slots[i], x = x0 + i * (S + gap) + S / 2;
      const state = this.states[i], pick = state?.choice;
      if (pick) {
        const kLabel = G.controls.name(pick.usable && pick.blood ? 'art' + (i + 1) : CLOSE_KEYS[pick.idx]);
        over(kLabel, x, S, pick.usable ? (pick.idx === 0 ? 17 : 15) : 13, pick.usable ? '#ffd76a' : '#ccb98e');
      } else over(G.controls.name('art' + (i + 1)), x, S);
      spots.add('art', x, cy, S, i); if (!id) { blank(x, S); continue; }
      const d = SKILLS[id];
      const { cd, ready, need, blood } = state, hot = !!pick?.usable;
      this.icons.draw('art' + i, id, x, cy, S, {
        ready, left: clamp(cd / (d.cd * G.stats.cdr), 0, 1),
        glow: hot ? (pick.idx === 0 ? .32 : .2) + .18 * Math.sin(now * 9) : 0,
      }, now);
      const label = need ? '缺' + NEED_NAME[need] : cd ? cooldown(cd) : blood ? '血−' + blood : '';
      if (label) {
        const size = need || !cd ? (label.length > 3 ? 12 : 14) : 19;
        this.text(label, x, cy, size * u, need ? '#f1debf' : cd ? '#fff' : '#ffb4ab', {
          al: 'center', bl: 'middle', w: 700, st: 4 * u,
        });
      }
      // 有共鸣：右下角叠一枚小的内功图标
      if (!G.guide.plain && G.ui.reso(s.inner, id)) this.icons.blit(s.inner, x + S * .36, cy + S * .36, S * .42);
      // 色点只标破绽种类。实际可选招式由亮框、键名和头顶小牌指出。
      const role = roleOf(id); if (role?.mark) { g.beginPath(); g.arc(x - S * .36, cy + S * .36, S * .09, 0, 7); g.fillStyle = role.kind === '收尾' ? MARKS[role.mark].c : 'rgba(24,18,14,.85)'; g.fill(); g.strokeStyle = role.kind === '收尾' ? 'rgba(24,18,14,.85)' : MARKS[role.mark].c; g.lineWidth = S * .05; g.stroke(); }
      if (hot) {
        const mark = pick.f.mark;
        // 中段只接招，真正收尾时才显示变化后的招名。
        const name = pick.isMid ? d.name : FINISH[id]?.name || d.name;
        this.text(name, x, y + S + 17 * u, 13 * u, MARKS[mark.k].c, { al: 'center', w: 700 });
      } else under(d.name, x);
    }

    const w = WEAPONS[s.armed ? s.weapon : G.fistWeapon()], lx = x0 - 52 * u, rx = x0 + tot + 52 * u, nx = lx - 66 * u;
    spots.add('arm', lx, cy, side);
    spots.add('set', nx, cy, side);
    const counter=p.riposte>0 && p.hp>0;
    this.icons.draw('weapon', w.kind, lx, cy, side, {glow:counter ? .46 : 0}, now);
    over(G.controls.hint('attack'), lx, side, counter ? 14 : 12, counter ? '#ffda76' : warm);
    if (counter) {
      const x=lx-side/2, line=cy+side/2+2*u;
      g.fillStyle='#2b2018';
      g.fillRect(x,line,side,3*u);
      g.fillStyle='#ffda76';
      g.fillRect(x,line,side*clamp(p.riposte/EXCHANGE.counter,0,1),3*u);
      this.text('反击', lx, y+S+17*u, 14*u, '#ffda76', {al:'center',w:700});
    } else under(`${w.name}${s.weapons[s.weapon] && s.armed ? '+' + s.weapons[s.weapon] : ''}`, lx);
    this.icons.draw('inner', s.inner, nx, cy, side, {}, now);
    const setKey = G.controls.name('set'), set = SET_NAMES[s.sets.at];
    const long = setKey.length > 3;
    over(long ? setKey : setKey + ' ' + set, nx);
    under(long ? set.slice(-1) + '·' + INNER[s.inner].name : INNER[s.inner].name, nx, long ? 11 : 12);
    drawWaiting(this, G, u, W, y);

    // 没领悟绝技之前不露这一格，后面的药往前靠
    const known = G.hasUlt(), full = known && p.rage >= 100;
    if (known) { spots.add('ult', rx, cy, side); this.icons.draw('ult', 'ult', rx, cy, side, { ready: full, left: 1 - clamp(p.rage / 100, 0, 1), glow: full ? .22 + .18 * Math.sin(now * 6) : 0 }, now);
    over(G.controls.name('ult'), rx); under('绝技', rx); }

    const noPill = forbidden(G), wait = Math.max(0, p.pillCd || 0), rest = clamp(wait / MEDICINE_RULE.cooldown, 0, 1), px = rx + (known ? 66 : 0) * u, tx = px + 66 * u, med = REMEDIES[s.secondary];
    const heal = pickHeal(s, G.stats.maxHp - p.hp), pills = stock(s, heal), blocked = healingBlocked(G);
    spots.add('pill', px, cy, side); spots.add('second', tx, cy, side); this.icons.draw('pill', 'med_' + heal, px, cy, side, { ready: !noPill && !blocked && pills > 0 && !wait, left: rest }, now);
    over(G.controls.name('pill'), px); under(noPill ? '禁药' : wait ? `${Math.ceil(wait)} 息` : blocked && pills ? '停手或退开' : `${REMEDIES[heal].name} ×${pills}`, px);
    if (med) this.icons.draw('second', 'med_' + s.secondary, tx, cy, side, { ready: !noPill && stock(s, s.secondary) > 0 && !wait, left: rest }, now); else blank(tx, side);
    over(G.controls.name('second'), tx); under(noPill ? '禁药' : wait ? `${Math.ceil(wait)} 息` : med ? `${med.name} ×${stock(s, s.secondary)}` : '副药', tx);
    this.text(`银两 ${s.silver}`, W - 20 * u, H - 22 * u, 15 * u, '#f3dc9c', { al: 'right', w: 600 });
    coin(g, W - 32 * u - g.measureText(`银两 ${s.silver}`).width, H - 27.5 * u, 7 * u);
    menuKeys(this, G, nx - 55 * u);
  }
  mini(G, u, W, mk, deliveries) {
    const g = this.g, m = G.map, T = G.view.ter, S = 168 * u, x = W - S - 22 * u, y = 22 * u, p = G.player; if (this.mm !== m) { this.mm = m; const c = this.mc = document.createElement('canvas'); c.width = T.nx; c.height = T.nz; const q = c.getContext('2d'), im = q.createImageData(T.nx, T.nz), sp = T.canvas.getContext('2d').getImageData(0, 0, T.canvas.width, T.canvas.height).data, fx = T.canvas.width / T.nx, fz = T.canvas.height / T.nz, wy = m.water ? m.water.y : -.8; for (let j = 0; j < T.nz; j++) for (let i = 0; i < T.nx; i++) { const k = (j * T.nx + i) * 4, o = ((j * fz | 0) * T.canvas.width + (i * fx | 0)) * 4, h = T.H[j * T.nx + i], sl = Math.abs(h - T.H[j * T.nx + Math.min(i + 1, T.nx - 1)]) + Math.abs(h - T.H[Math.min(j + 1, T.nz - 1) * T.nx + i]); let c3 = h < wy ? (m.water ? [118, 158, 150] : [214, 222, 222]) : sp[o] > 128 ? [203, 187, 156] : sp[o + 1] > 128 ? [184, 190, 142] : sp[o + 2] > 128 ? [160, 176, 132] : [219, 202, 164]; if (m.snow && h >= wy) c3 = c3.map(v => v * .4 + 145); const d = sl > .5 ? .72 : 1; im.data[k] = c3[0] * d; im.data[k + 1] = c3[1] * d; im.data[k + 2] = c3[2] * d; im.data[k + 3] = 255; } q.putImageData(im, 0, 0); const X = a => (a - T.x0) * 2, Z = a => (a - T.z0) * 2; for (const r of m.props) { if (r.w > 7.5 && r.k !== 'hills' && !['bank', 'rail', 'lanterns'].includes(r.k)) { q.fillStyle = '#6d5a48'; q.fillRect(X(r.x - r.w * .45), Z(r.z - 3.4), r.w * .9 * 2, 7); } else if (/pine|ginkgo|bamboo|peach|willow|maple|camphor/.test(r.k)) { q.fillStyle = r.k === 'peach' ? 'rgba(206,120,130,.75)' : r.k === 'maple' ? 'rgba(190,84,50,.75)' : 'rgba(84,110,72,.7)'; q.beginPath(); q.arc(X(r.x), Z(r.z), 3, 0, 7); q.fill(); } } for (const d of m.decks) { q.fillStyle = '#a98c62'; const w = d.axis === 'x' ? d.len : d.wid, h = d.axis === 'x' ? d.wid : d.len; q.fillRect(X(d.c[0] - w / 2), Z(d.c[1] - h / 2), w * 2, h * 2); } }
    const sc = S / (m.w > 140 ? 64 : 54), cx = x + S / 2, cy = y + S / 2; g.save(); g.beginPath(); g.arc(cx, cy, S / 2, 0, 7); g.fillStyle = '#d9ceb0'; g.fill(); g.clip(); g.drawImage(this.mc, cx + (T.x0 - p.x) * sc, cy + (T.z0 - p.z) * sc, T.W * sc, T.D * sc); const dot = (a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx + (a - p.x) * sc, cy + (b - p.z) * sc, r * u, 0, 7); g.fill(); }; drawTrail(g, G, u, cx, cy, sc, S / 2); for (const e of m.exits) dot(e.x, e.z, 5, '#3f8f7c');
    for (const s of m.stones) {
      if (s.ids.every(id => G.save.hearts.own[id])) continue;
      dot(s.x, s.z, 5, '#493527');
      dot(s.x, s.z, 3.6, '#fee39b');
    }
    const site = reprisePoint(G);
    if (site) dot(site.x, site.z, 4.4, '#ffe6a3');
    for (const n of G.npcs) if (n.talk) {
      if (deliveries.has(n.talk)) {
        dot(n.x,n.z,5,'#513418');
        dot(n.x,n.z,3.6,'#ffcf52');
      } else dot(n.x,n.z,3.2,'#2f6fa0');
    }
    for (const h of G.herbs) if (h.on) dot(h.x, h.z, 2.4, '#3f9a4a'); for (const f of G.foes) if (!f.dead) dot(f.x, f.z, f.boss || f.elite ? 5.5 : 3, f.dummy ? '#b89a64' : f.wanted ? '#9942a5' : '#b8372b'); const side = G.quests.target();
    if (side) {
      const dx = (side.x - p.x) * sc, dz = (side.z - p.z) * sc;
      const k = Math.min(1, (S/2 - 11*u) / (Math.hypot(dx,dz) || 1));
      g.beginPath(); g.arc(cx+dx*k,cy+dz*k,8*u,0,Math.PI*2);
      g.strokeStyle = '#214b48'; g.lineWidth = 4*u; g.stroke();
      g.strokeStyle = '#87ffe4'; g.lineWidth = 2*u; g.stroke();
    }
    if (mk) { let dx = (mk.x - p.x) * sc, dz = (mk.z - p.z) * sc; const l = Math.hypot(dx, dz), R = S / 2 - 9 * u; if (l > R) { dx *= R / l; dz *= R / l; } g.fillStyle = '#e89a1c'; g.strokeStyle = '#3a2614'; g.lineWidth = 1.4; g.save(); g.translate(cx + dx, cy + dz); g.rotate(.785); g.beginPath(); g.rect(-5 * u, -5 * u, 10 * u, 10 * u); g.fill(); g.stroke(); g.restore(); }
    g.translate(cx, cy); g.rotate(p.facing ?? p.aim); g.fillStyle = '#fffdf4'; g.strokeStyle = '#2c211a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(8 * u, 0); g.lineTo(-6 * u, -5 * u); g.lineTo(-3 * u, 0); g.lineTo(-6 * u, 5 * u); g.closePath(); g.fill(); g.stroke(); g.restore(); g.lineWidth = 5 * u; g.strokeStyle = 'rgba(38,29,22,.85)'; g.beginPath(); g.arc(cx, cy, S / 2, 0, 7); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = '#c9a862'; g.beginPath(); g.arc(cx, cy, S / 2 + 2 * u, 0, 7); g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(201,168,98,.45)'; g.beginPath(); g.arc(cx, cy, S / 2 - 2.5 * u, 0, 7); g.stroke();
    // 小地图左上角天气签，始终留在既有 keep 区域内
    const wi = weatherInfo(G);
    const ww = (wi.tag.length > 1 ? 46 : 28) * u, wh = 20 * u, wx = x - 6 * u, wy = y + 4 * u;
    g.save();
    g.fillStyle = 'rgba(24,18,14,.84)';
    g.beginPath(); g.roundRect(wx, wy, ww, wh, 5 * u); g.fill();
    g.lineWidth = 1.2; g.strokeStyle = '#c9a862'; g.stroke();
    this.text(wi.tag, wx + ww / 2, wy + wh / 2 + .5 * u, 12 * u, wi.color, { al: 'center', bl: 'middle', w: 600, st: 2 });
    g.restore();
    wash(g, cx - 104 * u, y + S + 5 * u, 208 * u, 23 * u, .72, true); if (G.pin && G.trail) wash(g, cx - 90 * u, y + S + 28 * u, 180 * u, 18 * u, .6, true); const title = G.mapZone ? `${m.name} · ${G.mapZone.name}` : m.name; this.text(title, cx, y + S + 20 * u, (G.mapZone ? 16.5 : 21) * u, '#fbf1d8', { al: 'center', f: BR, st: 2.5 }); if (G.pin && G.trail) this.text(G.pin.label, cx, y + S + 40 * u, 14 * u, '#ffe29c', { al: 'center', st: 3 });
  }
}
