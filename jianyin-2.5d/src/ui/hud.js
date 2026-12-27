import { LIMIT } from '../data/summit.js';
import { reprisePoint } from '../game/reprise.js';
import { forbidden } from '../game/challenge.js';
import { challengeHud } from './summit.js';
import { drawFlow } from './flow.js';
import { FINISH, MARKS, roleOf } from '../data/combos.js';
import { closer, slotStates } from '../game/combos.js';
import { cooldown } from '../game/readiness.js';
import { drawWaiting } from './waiting.js';
import { MEDICINE_RULE, REMEDIES, stock, pickHeal } from '../data/medicine.js';
import { IconBar } from './icons.js';
import { Hotbar } from './hotbar.js';
// 平视界面：气血、武学栏、首领血条、飘字、小地图，全部画在一张画布上
import { SKILLS, INNER, WEAPONS, xpNeed, NEED_NAME } from '../data/arts.js';
import { SET_NAMES } from '../game/sets.js';
import { MAIN } from '../data/story.js';
import { TOWN_STALLS } from '../data/town.js';
import { TRANSITS } from '../data/zones.js';
import { drawTrail } from './trail.js';
import { transitOpen } from '../game/zones.js';
import { A } from '../engine/assets.js';
import { STRETCH, clamp } from '../engine/common.js';

const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.min(1, v) * 255)).join(',')},${a})`;
const BR = '"Brush","KaiTi",serif', NO = '"Noto","Microsoft YaHei",sans-serif';
export class Hud {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.o = { x: 0, y: 0 }; this.show = { hp: 1, qi: 1, boss: 1 }; this.hotbar = new Hotbar(); }
  resize() { const d = Math.min(devicePixelRatio || 1, 2); this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; this.d = d; }
  portrait() { if (this.pt) return this.pt; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), im = A.tex.hero.image; g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 128, 128); g.translate(0, 128); g.scale(1, -1); const m = A.meta.char.hero, cw = im.width / m.cols, ch = im.height / m.rows, f = 15; /* 图已上下翻转 */ g.drawImage(im, f % m.cols * cw + cw * .40, im.height - (Math.floor(f / m.cols) + 1) * ch + ch * .755, cw * .19, cw * .19, 0, 0, 128, 128); return this.pt = c; }
  text(s, x, y, size, col, o = {}) { const g = this.g; g.font = `${o.w || ''} ${size}px ${o.f || NO}`; g.textAlign = o.al || 'left'; g.textBaseline = o.bl || 'alphabetic'; if (o.st !== 0) { g.lineWidth = o.st || 3; g.strokeStyle = o.sc || 'rgba(26,20,15,.8)'; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
  bar(x, y, w, h, k, k2, c0, c1) { const g = this.g; g.save(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - h * .8, y + h); g.lineTo(x, y + h); g.closePath(); g.fillStyle = 'rgba(28,22,17,.72)'; g.fill(); g.strokeStyle = 'rgba(226,206,160,.55)'; g.lineWidth = 1.2; g.stroke(); g.clip(); g.fillStyle = 'rgba(255,240,205,.55)'; g.fillRect(x, y, w * clamp(k2, 0, 1), h); const l = g.createLinearGradient(x, y, x, y + h); l.addColorStop(0, c0); l.addColorStop(1, c1); g.fillStyle = l; g.fillRect(x, y, w * clamp(k, 0, 1), h); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y + 1, w * clamp(k, 0, 1), h * .28); g.restore(); }
  /** 能收尾的敌人头顶：该按的键、招名和剩下的时间 */
  cue({ id, f, blood }, key, v, u) {
    const g = this.g, o = this.o, M = MARKS[f.mark.k], name = FINISH[id].name + (blood ? ' · 血−' + blood : ''); v.project(f.x, f.gy + 2.25 * (f.scale || 1) * STRETCH + (f.air || 0), f.z, o);
    g.font = `600 ${17 * u}px ${NO}`; const kw = Math.max(26 * u, g.measureText(key).width + 14 * u), nw = g.measureText(name).width, w = kw + nw + 22 * u, x = o.x - w / 2, y = o.y - 58 * u;
    g.fillStyle = 'rgba(24,18,14,.86)'; g.beginPath(); g.roundRect(x, y, w, 34 * u, 6 * u); g.fill();
    g.fillStyle = '#ffd76a'; g.beginPath(); g.roundRect(x + 5 * u, y + 4 * u, kw, 22 * u, 4 * u); g.fill();
    this.text(key, x + 5 * u + kw / 2, y + 21 * u, 17 * u, '#2a1c10', { al: 'center', w: 700, st: 0 }); this.text(name, x + kw + 13 * u, y + 21 * u, 17 * u, M.c, { w: 600 });
    g.fillStyle = M.c; g.fillRect(x + 5 * u, y + 29 * u, (w - 10 * u) * clamp(f.mark.t / f.mark.life, 0, 1), 2.5 * u);
  }
  draw(G, dt) {
    const g = this.g, W = innerWidth, H = innerHeight; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, W, H); if (!G.map || G.ui.title) return;
    const u = Math.min(W/1130,H/690,clamp(H / 900, .74, 1.4)*G.ui.set.scale/100), p = G.player, s = G.save, st = G.stats, v = G.view, o = this.o, sh = this.show; this.u = u; g.save();
    // 场景内标注
    for (const n of G.npcs) {
      const d = Math.hypot(n.x - p.x, n.z - p.z);
      if (n.talk && d < 15) { v.project(n.x, n.gy + 2.15 * STRETCH, n.z, o); g.globalAlpha = clamp((15 - d) / 4, 0, 1); if (G.quests.offer(n.talk)) this.text('!', o.x, o.y - 28 * u, 21 * u, '#8dfada', { al:'center', w:700 });
        this.text(n.name, o.x, o.y - 6 * u, 15 * u, '#fbf1d8', { al: 'center', w: 600 }); g.globalAlpha = 1; }
      if (n.chat && n.chat.t < 3.6 && d < 18) {
        v.project(n.x, n.gy + 2.25 * STRETCH, n.z, o);
        g.font = `${13.5 * u}px ${NO}`; const w = g.measureText(n.chat.s).width + 20 * u;
        g.globalAlpha = clamp(n.chat.t * 4, 0, 1) * clamp((3.6 - n.chat.t) * 2.5, 0, 1) * clamp((18 - d) / 4, 0, 1);
        g.fillStyle = 'rgba(248,240,220,.88)'; g.strokeStyle = 'rgba(78,58,38,.7)'; g.lineWidth = 1.2;
        g.beginPath(); g.roundRect(o.x - w / 2, o.y - 38 * u, w, 26 * u, 4); g.fill(); g.stroke();
        this.text(n.chat.s, o.x, o.y - 20 * u, 13.5 * u, '#3a2a1e', { al: 'center', st: 0 }); g.globalAlpha = 1;
      }
    }
    if (G.map.id === 'town') for (const st of TOWN_STALLS) { const d = Math.hypot(st.x - p.x, st.z - p.z); if (d < 14) { v.project(st.x, v.ground(st.x, st.z) + 2.05 * STRETCH, st.z, o); g.globalAlpha = clamp((14 - d) / 4, 0, 1); this.text(st.name, o.x, o.y - 4 * u, 14 * u, '#f3dfab', { al: 'center', w: 600 }); g.globalAlpha = 1; } }
    for (const e of G.encounters || []) { if (e.resolved || e.fighting) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < 15) { v.project(e.x, e.gy + 2.15 * STRETCH, e.z, o); g.globalAlpha = clamp((15 - d) / 4, 0, 1); this.text('？', o.x, o.y - 28 * u, 20 * u, '#ffd76a', { al: 'center', w: 700 }); this.text(e.name, o.x, o.y - 6 * u, 15 * u, '#fbf1d8', { al: 'center', w: 600 }); g.globalAlpha = 1; } }
    for (const sp of G.fishSpots || []) { const d = Math.hypot(sp.x - p.x, sp.z - p.z); if (d < 14) { v.project(sp.x, sp.gy + 1.8 * STRETCH, sp.z, o); g.globalAlpha = clamp((14 - d) / 4, 0, 1); this.text(sp.name, o.x, o.y - 4 * u, 14 * u, '#96f1da', { al: 'center', w: 600 }); g.globalAlpha = 1; } }
    for (const tr of TRANSITS[G.map.id] || []) { const d = Math.hypot(tr.x - p.x, tr.z - p.z); if (d < 14) { v.project(tr.x, v.ground(tr.x, tr.z) + 1.85 * STRETCH, tr.z, o); g.globalAlpha = clamp((14 - d) / 4, 0, 1); this.text(tr.name, o.x, o.y - 4 * u, 14 * u, transitOpen(G, tr) ? '#98f5df' : '#e6d8b8', { al: 'center', w: 600 }); g.globalAlpha = 1; } }
    for (const e of G.map.exits) { v.project(e.x, v.ground(e.x, e.z) + 1.9, e.z, o); if (Math.hypot(e.x - p.x, e.z - p.z) < 18) this.text(e.label, o.x, o.y, 21 * u, '#f6ead0', { al: 'center', f: BR, st: 4 }); }
    for (const f of G.foes) { if (f.dead || f.hidden || (f.alpha ?? 1) < .3) continue; const y = f.gy + (2.25 * (f.scale || 1)) * STRETCH + (f.air || 0); v.project(f.x, y, f.z, o); if (f.dummy) { const dd = Math.hypot(f.x - p.x, f.z - p.z); if (dd < 14) { g.globalAlpha = clamp((14 - dd) / 4, 0, 1); this.text(f.name, o.x, o.y - 4 * u, 14 * u, '#f3dfab', { al: 'center', w: 600 }); g.globalAlpha = 1; } continue; } if (f.say && f.say.t < 4.5) { f.say.t += dt; g.font = `${16 * u}px ${NO}`; const w = g.measureText(f.say.s).width + 26 * u; g.globalAlpha = clamp((4.5 - f.say.t) * 2, 0, 1); g.fillStyle = 'rgba(247,237,212,.94)'; g.strokeStyle = 'rgba(70,50,34,.8)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(o.x - w / 2, o.y - 48 * u, w, 32 * u, 5); g.fill(); g.stroke(); this.text(f.say.s, o.x, o.y - 27 * u, 16 * u, '#3a2a1e', { al: 'center', st: 0 }); g.globalAlpha = 1; } if(f.practice) { this.text(f.cued?'现在弹反':f.name,o.x,o.y-8*u,17*u,f.cued?'#ffdb78':'#fff4dc',{al:'center',w:650});continue; } if (!f.boss && (f.aggro || f.hp < f.maxHp)) { if (f.elite) this.text(f.name,o.x,o.y-11*u,15*u,'#ffe2a0',{al:'center',w:650});
      const w = 58 * u, k = f.hp / f.maxHp; f.hs = f.hs === undefined ? k : Math.max(k, f.hs - dt * .7); g.fillStyle = 'rgba(24,18,14,.75)'; g.fillRect(o.x - w / 2 - 1, o.y - 1, w + 2, 6 * u + 2); g.fillStyle = '#f4dfae'; g.fillRect(o.x - w / 2, o.y, w * f.hs, 6 * u); g.fillStyle = f.spare ? '#c9953a' : '#b8372b'; g.fillRect(o.x - w / 2, o.y, w * k, 6 * u); if (f.poise > 40) { g.fillStyle = '#e8c97a'; g.fillRect(o.x - w / 2, o.y + 7.5 * u, w * clamp(f.poiseV / f.poise, 0, 1), 2 * u); } } }
    this.states = slotStates(G);
    this.next = closer(G, this.states);
    const cue = this.next || closer(G, this.states, true);
    if (cue) this.cue(cue, G.controls.name(cue.blood ? 'art' + (cue.i + 1) : 'close'), v, u);
    if (G.escort) { const e = G.escort; v.project(e.x, e.gy + 3, e.z, o); this.bar(o.x - 60 * u, o.y, 120 * u, 9 * u, e.hp / e.max, 0, '#d9b45e', '#9c7428'); const n = e.left > 0 ? `　${Math.floor(e.left / 60)}:${String(Math.floor(e.left % 60)).padStart(2, '0')}` : ''; this.text('镖车' + n, o.x, o.y - 6 * u, 14 * u, '#fbf1d8', { al: 'center' }); }
    for (const t of G.texts) { if (t.input) continue; if (!G.ui.set.numbers && typeof t.s==='number') continue; const k = t.t, y = t.y + (t.slow ? k * .5 : (1 - (1 - k) ** 3) * 1.3); v.project(t.x, y * 1, t.z, o); const pop = k < .12 ? 1 + (1 - k / .12) * .7 : 1; g.globalAlpha = clamp((1 - k) * 3, 0, 1); this.text(t.s, o.x, o.y, (typeof t.s === 'number' ? (t.big ? 30 : 21) : t.big ? 27 : 17) * u * pop, t.c || '#fff', { al: 'center', f: typeof t.s === 'number' ? '"Georgia",serif' : BR, w: typeof t.s === 'number' ? 'bold' : '', st: 4 }); } g.globalAlpha = 1;
    // 左上：头像与气血
    const k = 1 - Math.exp(-dt * 5); sh.hp = Math.max(p.hp / st.maxHp, sh.hp + (p.hp / st.maxHp - sh.hp) * k * .6); sh.qi += (p.qi / st.maxQi - sh.qi) * k * 2; const px = 62 * u, py = 62 * u, R = 38 * u;
    g.fillStyle = 'rgba(28,22,17,.75)'; g.beginPath(); g.arc(px, py, R + 5 * u, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(px, py, R, 0, 7); g.clip(); g.drawImage(this.portrait(), px - R, py - R, R * 2, R * 2); g.restore(); g.lineWidth = 2; g.strokeStyle = '#c9a862'; g.beginPath(); g.arc(px, py, R, 0, 7); g.stroke();
    g.lineWidth = 4 * u; g.strokeStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(px, py, R + 5 * u, 0, 7); g.stroke(); const rk = G.hasUlt() ? p.rage / 100 : 0; g.strokeStyle = rk >= 1 ? `hsl(38 95% ${62 + Math.sin(G.time * 8) * 12}%)` : '#c8862e'; g.beginPath(); g.arc(px, py, R + 5 * u, -1.571, -1.571 + rk * 6.283); g.stroke();
    const bx = 112 * u, bw = 272 * u; this.bar(bx, 34 * u, bw, 19 * u, p.hp / st.maxHp, sh.hp, '#d0503c', '#8e2519'); this.bar(bx, 58 * u, bw * .86, 13 * u, p.qi / st.maxQi, sh.qi, '#5fb0a6', '#2b6f6d'); if (p.shield > 0) { g.fillStyle = 'rgba(255,212,110,.85)'; g.fillRect(bx, 31 * u, bw * clamp(p.shield / st.maxHp, 0, 1), 3 * u); }
    this.text(`${Math.ceil(p.hp)} / ${st.maxHp}`, bx + 10 * u, 48.5 * u, 13 * u, '#fff6e4', { w: 600, st: 2.5 }); this.text(`${s.name}${s.deeds?.title ? ' · ' + s.deeds.title : ''}　第 ${s.lv} 重`, bx, 26 * u, 15 * u, '#fbf1d8', { w: 600 }); g.fillStyle = 'rgba(28,22,17,.6)'; g.fillRect(bx, 76 * u, bw * .74, 3.5 * u); g.fillStyle = '#d8bf82'; g.fillRect(bx, 76 * u, bw * .74 * (s.lv >= LIMIT ? 1 : clamp(s.xp / xpNeed(s.lv), 0, 1)), 3.5 * u);
    for (let i = 0; i < st.dashes; i++) { g.fillStyle = i < p.dashN ? '#bfe9dd' : 'rgba(30,24,18,.6)'; g.beginPath(); g.ellipse(bx + bw * .74 + (14 + i * 16) * u, 78 * u, 6 * u, 3.4 * u, -.3, 0, 7); g.fill(); g.strokeStyle = 'rgba(28,22,17,.8)'; g.lineWidth = 1; g.stroke(); }
    { const x = bx + bw * .74 + (18 + st.dashes * 16) * u, y = 78 * u, r = 6 * u; g.fillStyle = p.parryCd > 0 ? 'rgba(30,24,18,.6)' : '#ffd76a'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke(); }   // 金菱亮着才弹得出来
    let ix = bx; for (const id in G.buffs) { const b = G.buffs[id]; this.text(`${b.name} ${Math.ceil(b.t)}`, ix, 98 * u, 13 * u, '#ffe2a0'); ix += 96 * u; } if (p.snare > 0) { this.text('被绊', ix, 98 * u, 13 * u, '#ff9b52'); ix += 56 * u; } if (p.poison > 0) this.text('中毒', ix, 98 * u, 13 * u, '#b4e57a'); if (s.sp > 0 && !G.guide.active) this.text(`修为 ${s.sp}　按 ${G.controls.name('arts')} 提升`, bx, 117 * u, 13 * u, '#ffd76a');
    // 主线
    challengeHud(this, G, u, bx);
    const m = G.guide.active || G.rematch || G.arena ? null : MAIN[s.main], qy = 142 * u; if (m) { g.fillStyle = 'rgba(28,22,17,.5)'; g.beginPath(); g.roundRect(20 * u, qy, 330 * u, 56 * u, 3); g.fill(); g.fillStyle = '#b23a2c'; g.fillRect(20 * u, qy, 3.5 * u, 56 * u); this.text(m.title, 36 * u, qy + 24 * u, 20 * u, '#fbe9c4', { f: BR, st: 0 }); this.text(m.n ? `${m.text}（${s.mainN}/${m.n}）` : m.text, 36 * u, qy + 44 * u, 12.5 * u, '#e9dcc0', { st: 0 }); }
    if (s.tracked && !G.quests.blocked && G.quests.objective()) this.text('支线　' + (G.quests.target()?G.quests.detail():'此地已清，离开后再来'), 24 * u, qy + (s.bounty ? 101 : 79) * u, 13 * u, '#96f1da');
    if (s.bounty && !G.rematch && !G.arena) { const b = s.bounty; this.text(`${b.failed ? "失手，回镇重揭" : "悬赏"}　${G.ui.bounty(b)} ${b.k}/${b.n}`, 24 * u, qy + 78 * u, 13 * u, b.k >= b.n ? '#ffd76a' : '#efe3c8'); }
    // 目标方向
    const mk = G.marker(); if (mk && !G.boss) { v.project(mk.x, v.ground(mk.x, mk.z) + 2.9, mk.z, o); const off = o.x < 60 || o.x > W - 60 || o.y < 70 || o.y > H - 130; if (off) { const cx = W / 2, cy = H / 2, a = Math.atan2(o.y - cy, o.x - cx), q = Math.min((W / 2 - 90 * u) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 215 * u) / Math.abs(Math.sin(a) || 1e-6)); g.save(); g.translate(cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.rotate(a); g.fillStyle = '#ffd26a'; g.strokeStyle = 'rgba(40,28,16,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(16 * u, 0); g.lineTo(-8 * u, -10 * u); g.lineTo(-3 * u, 0); g.lineTo(-8 * u, 10 * u); g.closePath(); g.stroke(); g.fill(); g.restore(); this.text(`${Math.round(Math.hypot(mk.x - p.x, mk.z - p.z))} 步`, cx + Math.cos(a) * (q - 34 * u), cy + Math.sin(a) * (q - 34 * u) + 5, 13 * u, '#ffe2a0', { al: 'center' }); } }
    drawFlow(this, G, u); this.slots(G, u, W, H); this.mini(G, u, W, dt);
    // 首领
    if (G.boss && !G.boss.dead) { const f = G.boss, w = Math.min(620 * u, W * .5), x = W / 2 - w / 2, y = 46 * u, q = f.hp / f.maxHp; sh.boss = sh.bf === f ? Math.max(q, sh.boss - dt * .25) : 1; sh.bf = f; this.text(f.name, W / 2, y - 8 * u, 25 * u, '#fbe9c4', { al: 'center', f: BR, st: 4 }); this.bar(x, y, w, 15 * u, q, sh.boss, '#c8452f', '#7a1c14'); g.fillStyle = 'rgba(28,22,17,.6)'; g.fillRect(x, y + 18 * u, w * .97, 4 * u); g.fillStyle = f.stagger > 0 ? '#ff9b3a' : '#e8c97a'; g.fillRect(x, y + 18 * u, w * .97 * (f.stagger > 0 ? 1 : clamp(f.poiseV / f.poise, 0, 1)), 4 * u); }
    if (p.combo > 3) { const c = clamp(p.comboT / .5, 0, 1); g.globalAlpha = c; this.text(`${p.combo}`, W - 150 * u, H * .44, 58 * u, '#ffe0a0', { al: 'right', f: BR, st: 5 }); this.text('连击', W - 142 * u, H * .44, 24 * u, '#fbf1d8', { f: BR, st: 4 }); g.globalAlpha = 1; }
    if (G.near && !G.ui.busy && !(G.foes.some(f => f.aggro && !f.dead) && G.near.t === 'npc')) { const key=G.controls.name('use'), space=Math.max(32,key.length*12), w = (174+space) * u, x = W / 2 - w / 2, y = H * .70; g.fillStyle = 'rgba(28,22,17,.72)'; g.beginPath(); g.roundRect(x, y, w, 34 * u, 4); g.fill(); g.fillStyle = '#e8cf93'; g.beginPath(); g.roundRect(x + 8 * u, y + 6 * u, space * u, 22 * u, 3); g.fill(); this.text(key, x + (8+space/2) * u, y + 22.5 * u, 14 * u, '#2c211a', { al: 'center', w: 700, st: 0 }); this.text(G.near.label, x + (space+16) * u, y + 23 * u, 15 * u, '#fbf1d8', { st: 0 }); }
    G.toasts.forEach((t, i) => { g.globalAlpha = clamp(((t.c === 'tip' ? 7 : 3.6) - t.t) * 2, 0, 1) * clamp(t.t * 6, 0, 1); this.text(t.s, W / 2, H * .22 + i * 27 * u, (t.c ? 18 : 16) * u, t.c === 'gold' ? '#ffd76a' : t.c === 'tip' ? '#c9f0e6' : '#fbf1d8', { al: 'center', w: 600, st: 4 }); }); g.globalAlpha = 1;
    if (G.banner) { const b = G.banner, a = clamp(b.t * 2.2, 0, 1) * clamp((3.2 - b.t) * 1.6, 0, 1), y = H * (b.boss ? .21 : .3); g.globalAlpha = a; const gr = g.createLinearGradient(W * .25, 0, W * .75, 0); gr.addColorStop(0, 'rgba(24,18,14,0)'); gr.addColorStop(.5, 'rgba(24,18,14,.62)'); gr.addColorStop(1, 'rgba(24,18,14,0)'); g.fillStyle = gr; g.fillRect(W * .25, y - 56 * u, W * .5, 104 * u); this.text(b.name, W / 2, y + 8 * u, 58 * u, b.boss ? '#ffb48f' : '#fdf3da', { al: 'center', f: BR, st: 5 }); this.text(b.sub, W / 2, y + 37 * u, 17 * u, '#ead9b0', { al: 'center', st: 3 }); g.globalAlpha = 1; }
    if (G.ultT) { const t = G.ultT.t, a = clamp(t * 6, 0, 1) * clamp((1.4 - t) * 3, 0, 1); g.globalAlpha = a; [...G.ultT.name].forEach((c, i) => this.text(c, W * .8 - t * 14, H * .26 + i * 92 * u, 92 * u, '#fff3cf', { al: 'center', f: BR, st: 9, sc: 'rgba(120,28,18,.9)' })); g.globalAlpha = 1; }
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
    const blank = (x, size) => { g.fillStyle = 'rgba(30,24,19,.5)'; g.beginPath(); g.roundRect(x - size / 2, cy - size / 2, size, size, size * .15); g.fill(); };
    this.icons ||= new IconBar(g); const spots = this.hotbar; spots.begin(u);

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
      if (this.next?.i === i) over(G.controls.name('close'), x, S, 17, '#ffd76a');
      else over(G.controls.name('art' + (i + 1)), x, S);
      spots.add('art', x, cy, S, i); if (!id) { blank(x, S); continue; }
      const d = SKILLS[id], state = this.states[i];
      const { cd, ready, need, blood } = state, hot = !!state.target;
      this.icons.draw('art' + i, id, x, cy, S, {
        ready, left: clamp(cd / (d.cd * G.stats.cdr), 0, 1),
        glow: hot ? .3 + .2 * Math.sin(now * 9) : 0,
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
      // 左下角的色点认搭配：空心是铺垫，实心是收尾，同色就能接
      const role = roleOf(id); if (role?.mark) { g.beginPath(); g.arc(x - S * .36, cy + S * .36, S * .09, 0, 7); g.fillStyle = role.kind === '收尾' ? MARKS[role.mark].c : 'rgba(24,18,14,.85)'; g.fill(); g.strokeStyle = role.kind === '收尾' ? 'rgba(24,18,14,.85)' : MARKS[role.mark].c; g.lineWidth = S * .05; g.stroke(); }
      if (hot) this.text(FINISH[id].name, x, y + S + 17 * u, 13 * u, MARKS[FINISH[id].mark].c, { al: 'center', w: 700 }); else under(d.name, x);
    }

    const w = WEAPONS[s.armed ? s.weapon : G.fistWeapon()], lx = x0 - 52 * u, rx = x0 + tot + 52 * u, nx = lx - 66 * u;
    spots.add('arm', lx, cy, side); spots.add('set', nx, cy, side); this.icons.draw('weapon', w.kind, lx, cy, side, {}, now); over(G.controls.name('attack'), lx);
    under(`${w.name}${s.weapons[s.weapon] && s.armed ? '+' + s.weapons[s.weapon] : ''}`, lx);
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
    const heal = pickHeal(s, G.stats.maxHp - p.hp), pills = stock(s, heal);
    spots.add('pill', px, cy, side); spots.add('second', tx, cy, side); this.icons.draw('pill', 'med_' + heal, px, cy, side, { ready: !noPill && pills > 0 && !wait, left: rest }, now);
    over(G.controls.name('pill'), px); under(noPill ? '禁药' : wait ? `${Math.ceil(wait)} 息` : `${REMEDIES[heal].name} ×${pills}`, px);
    if (med) this.icons.draw('second', 'med_' + s.secondary, tx, cy, side, { ready: !noPill && stock(s, s.secondary) > 0 && !wait, left: rest }, now); else blank(tx, side);
    over(G.controls.name('second'), tx); under(noPill ? '禁药' : wait ? `${Math.ceil(wait)} 息` : med ? `${med.name} ×${stock(s, s.secondary)}` : '副药', tx);
    this.text(`银两 ${s.silver}`, W - 24 * u, H - 22 * u, 14 * u, '#ecd28a', { al: 'right' }); const menu=[['bag','行囊'],['arts','武学'],['journal','任务簿'],['map','舆图'],['menu','菜单']];
    const label=menu.map(([id,title])=>G.controls.name(id)+' '+title).join('　');
    const size=Math.min(12*u,(lx-118*u)/(label.length*.82));
    this.text(label, 19*u, H-23*u, size, 'rgba(245,233,205,.94)');
  }
  mini(G, u, W, dt) {
    const g = this.g, m = G.map, T = G.view.ter, S = 168 * u, x = W - S - 22 * u, y = 22 * u, p = G.player; if (this.mm !== m) { this.mm = m; const c = this.mc = document.createElement('canvas'); c.width = T.nx; c.height = T.nz; const q = c.getContext('2d'), im = q.createImageData(T.nx, T.nz), sp = T.canvas.getContext('2d').getImageData(0, 0, T.canvas.width, T.canvas.height).data, fx = T.canvas.width / T.nx, fz = T.canvas.height / T.nz, wy = m.water ? m.water.y : -.8; for (let j = 0; j < T.nz; j++) for (let i = 0; i < T.nx; i++) { const k = (j * T.nx + i) * 4, o = ((j * fz | 0) * T.canvas.width + (i * fx | 0)) * 4, h = T.H[j * T.nx + i], sl = Math.abs(h - T.H[j * T.nx + Math.min(i + 1, T.nx - 1)]) + Math.abs(h - T.H[Math.min(j + 1, T.nz - 1) * T.nx + i]); let c3 = h < wy ? (m.water ? [118, 158, 150] : [214, 222, 222]) : sp[o] > 128 ? [203, 187, 156] : sp[o + 1] > 128 ? [184, 190, 142] : sp[o + 2] > 128 ? [160, 176, 132] : [219, 202, 164]; if (m.snow && h >= wy) c3 = c3.map(v => v * .4 + 145); const d = sl > .5 ? .72 : 1; im.data[k] = c3[0] * d; im.data[k + 1] = c3[1] * d; im.data[k + 2] = c3[2] * d; im.data[k + 3] = 255; } q.putImageData(im, 0, 0); const X = a => (a - T.x0) * 2, Z = a => (a - T.z0) * 2; for (const r of m.props) { if (r.w > 7.5 && r.k !== 'hills' && !['bank', 'rail', 'lanterns'].includes(r.k)) { q.fillStyle = '#6d5a48'; q.fillRect(X(r.x - r.w * .45), Z(r.z - 3.4), r.w * .9 * 2, 7); } else if (/pine|ginkgo|bamboo|peach|willow|maple|camphor/.test(r.k)) { q.fillStyle = r.k === 'peach' ? 'rgba(206,120,130,.75)' : r.k === 'maple' ? 'rgba(190,84,50,.75)' : 'rgba(84,110,72,.7)'; q.beginPath(); q.arc(X(r.x), Z(r.z), 3, 0, 7); q.fill(); } } for (const d of m.decks) { q.fillStyle = '#a98c62'; const w = d.axis === 'x' ? d.len : d.wid, h = d.axis === 'x' ? d.wid : d.len; q.fillRect(X(d.c[0] - w / 2), Z(d.c[1] - h / 2), w * 2, h * 2); } }
    const sc = S / (m.w > 140 ? 64 : 54), cx = x + S / 2, cy = y + S / 2; g.save(); g.beginPath(); g.arc(cx, cy, S / 2, 0, 7); g.fillStyle = '#d9ceb0'; g.fill(); g.clip(); g.drawImage(this.mc, cx + (T.x0 - p.x) * sc, cy + (T.z0 - p.z) * sc, T.W * sc, T.D * sc); const dot = (a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx + (a - p.x) * sc, cy + (b - p.z) * sc, r * u, 0, 7); g.fill(); }; drawTrail(g, G, u, cx, cy, sc, S / 2); for (const e of m.exits) dot(e.x, e.z, 5, '#3f8f7c');
    for (const s of m.stones) {
      if (s.ids.every(id => G.save.hearts.own[id])) continue;
      dot(s.x, s.z, 5, '#493527');
      dot(s.x, s.z, 3.6, '#fee39b');
    }
    const site = reprisePoint(G);
    if (site) dot(site.x, site.z, 4.4, '#ffe6a3');
    for (const n of G.npcs) if (n.talk) dot(n.x, n.z, 3.2, '#2f6fa0'); for (const h of G.herbs) if (h.on) dot(h.x, h.z, 2.4, '#3f9a4a'); for (const tr of TRANSITS[m.id] || []) { const tx = cx + (tr.x - p.x) * sc, ty = cy + (tr.z - p.z) * sc; g.save(); g.translate(tx, ty); g.rotate(.785); g.fillStyle = transitOpen(G, tr) ? '#7ef5d8' : '#cfc5aa'; g.strokeStyle = '#243a34'; g.lineWidth = 1.2; g.fillRect(-3.6 * u, -3.6 * u, 7.2 * u, 7.2 * u); g.strokeRect(-3.6 * u, -3.6 * u, 7.2 * u, 7.2 * u); g.restore(); } for (const f of G.foes) if (!f.dead) dot(f.x, f.z, f.boss || f.elite ? 5.5 : 3, f.dummy ? '#b89a64' : f.wanted ? '#9942a5' : '#b8372b'); const side = G.quests.target();
    if (side) {
      const dx = (side.x - p.x) * sc, dz = (side.z - p.z) * sc;
      const k = Math.min(1, (S/2 - 11*u) / (Math.hypot(dx,dz) || 1));
      g.beginPath(); g.arc(cx+dx*k,cy+dz*k,8*u,0,Math.PI*2);
      g.strokeStyle = '#214b48'; g.lineWidth = 4*u; g.stroke();
      g.strokeStyle = '#87ffe4'; g.lineWidth = 2*u; g.stroke();
    }
    const mk = G.marker(); if (mk) { let dx = (mk.x - p.x) * sc, dz = (mk.z - p.z) * sc; const l = Math.hypot(dx, dz), R = S / 2 - 9 * u; if (l > R) { dx *= R / l; dz *= R / l; } g.fillStyle = '#e89a1c'; g.strokeStyle = '#3a2614'; g.lineWidth = 1.4; g.save(); g.translate(cx + dx, cy + dz); g.rotate(.785); g.beginPath(); g.rect(-5 * u, -5 * u, 10 * u, 10 * u); g.fill(); g.stroke(); g.restore(); }
    g.translate(cx, cy); g.rotate(p.facing ?? p.aim); g.fillStyle = '#fffdf4'; g.strokeStyle = '#2c211a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(8 * u, 0); g.lineTo(-6 * u, -5 * u); g.lineTo(-3 * u, 0); g.lineTo(-6 * u, 5 * u); g.closePath(); g.fill(); g.stroke(); g.restore(); g.lineWidth = 5 * u; g.strokeStyle = 'rgba(38,29,22,.85)'; g.beginPath(); g.arc(cx, cy, S / 2, 0, 7); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = '#c9a862'; g.stroke(); const title = G.mapZone ? `${m.name} · ${G.mapZone.name}` : m.name; this.text(title, cx, y + S + 20 * u, (G.mapZone ? 16.5 : 21) * u, '#fbf1d8', { al: 'center', f: BR, st: 4 }); if (G.pin && G.trail) this.text(G.pin.label, cx, y + S + 40 * u, 14 * u, '#ffe29c', { al: 'center', st: 3 }); else if (G.zoneBanner) { const zb = G.zoneBanner; g.globalAlpha = clamp(zb.t * 4, 0, 1) * clamp((2.6 - zb.t) * 1.8, 0, 1); this.text(zb.name, cx, y + S + 40 * u, 14 * u, '#98f5df', { al: 'center', st: 3 }); g.globalAlpha = 1; } void dt;
  }
}
