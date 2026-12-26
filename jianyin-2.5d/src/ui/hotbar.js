// 鼠标与底部技能栏：悬停看说明，左键放招，右键换招。位置由 hud.slots 每帧登记
import { SKILLS, INNER, WEAPONS } from '../data/arts.js';
import { MARKS, MAKE, FINISH, SPREAD, PAIRS, roleOf } from '../data/combos.js';
import { REMEDIES, pickHeal } from '../data/medicine.js';
import { ripe, clickClose } from '../game/combos.js';

const HOVER = .25, PAD = 7;
const fighting = g => g.foes.some(f => f.aggro && !f.dead);

export class Hotbar {
  constructor() { this.spots = []; this.at = null; this.t = 0; }
  begin(u) { this.spots = []; this.u = u; }
  add(act, x, cy, size, i) { this.spots.push({ act, i, x, cy, size }); }
  hit(x, y) { return this.spots.find(s => Math.abs(x - s.x) <= s.size / 2 + 2 && Math.abs(y - s.cy) <= s.size / 2 + 2) || null; }
  /** 鼠标在整条栏里（含图标之间的空隙）时，人物朝向先不跟着转 */
  over(x, y) {
    const a = this.spots; if (!a.length) return false;
    const pad = PAD * this.u, l = Math.min(...a.map(s => s.x - s.size / 2)), r = Math.max(...a.map(s => s.x + s.size / 2)), h = Math.max(...a.map(s => s.size)) / 2;
    return x > l - pad && x < r + pad && Math.abs(y - a[0].cy) < h + pad;
  }
  /** 返回 true 表示这一下归技能栏管，不再当普攻或格挡 */
  click(g, button, x, y) {
    const s = this.hit(x, y); if (!s) return false;
    const id = s.act === 'art' && g.save.slots[s.i], calm = !fighting(g);
    // 交手时右键永远是格挡，免得手滑弹出窗口
    if (button === 2) { if (!calm || g.guide.active) return false; g.ui.open(s.act === 'pill' || s.act === 'second' || s.act === 'arm' ? 'bag' : 'arts'); return true; }
    if (button !== 0) return false;
    if (s.act !== 'art') { g.controls.perform(s.act, 'bar'); g.controls.release('bar'); return true; }
    if (!id) { if (!calm || g.guide.active) return false; g.ui.open('arts'); return true; }
    ripe(g, id) ? clickClose(g, s.i) : g.cast(s.i);
    return true;
  }
  /** 交手时不出说明，免得挡住人 */
  update(hud, g, dt) {
    const m = g.mouse, s = g.controls.device === 'pad' || g.ui.busy || g.paused ? null : this.hit(m.x, m.y);
    if (s?.act !== this.at?.act || s?.i !== this.at?.i) this.t = 0; this.at = s; this.t += dt;
    const cur = s ? 'pointer' : ''; if (this.cur !== cur) { this.cur = cur; hud.cv.style.cursor = cur; }
    if (s && this.t > HOVER && !fighting(g)) this.tip(hud, g, s);
  }
  info(g, s) {
    const v = g.save, out = (title, sub, text, extra = []) => ({ title, sub, lines: [[text, '#f1e4c6'], ...extra] });
    if (s.act === 'art') {
      const id = v.slots[s.i]; if (!id) return out('空位', '', '左键或右键打开武学，挑一门放进来。');
      const d = SKILLS[id], role = roleOf(id), mates = pairs(id).filter(k => v.slots.includes(k)), extra = [];
      if (role) extra.push([`${role.kind}　${role.text}`, role.mark ? MARKS[role.mark].c : '#bff4e4']);
      if (role?.mark) extra.push([mates.length ? `栏里能接：${mates.map(k => `${SKILLS[k].name}（${g.controls.name('art' + (v.slots.indexOf(k) + 1))}）`).join('、')}` : '栏里还没有能接的招', '#ffe2a0']);
      return out(d.name, `内力 ${d.cost}　冷却 ${+(d.cd * g.stats.cdr).toFixed(1)} 息`, d.desc, [...extra, ['左键施展　右键换招', '#bfb294']]);
    }
    if (s.act === 'set') return out(INNER[v.inner].name, '内功', INNER[v.inner].desc, [['左键换下一组套路　右键打开武学', '#bfb294']]);
    if (s.act === 'arm') { const w = WEAPONS[v.armed ? v.weapon : g.fistWeapon()]; return out(w.name, '兵器', w.desc, [['左键切换兵器与空手　右键打开行囊', '#bfb294']]); }
    if (s.act === 'ult') return out('绝技', '', g.hasUlt() ? '怒气攒满后施展。拳、剑、刀各有一式。' : '胜过谢孤鸿后领悟。');
    const id = s.act === 'pill' ? pickHeal(v, g.stats.maxHp - g.player.hp) : v.secondary, r = REMEDIES[id];
    return r ? out(r.name, '', r.desc, [['左键使用　右键打开行囊', '#bfb294']]) : out('副药', '', '在行囊里选一种副药。');
  }
  tip(hud, g, s) {
    const u = this.u, c = hud.g, d = this.info(g, s), w = 300 * u, size = 13.5 * u, rows = [];
    c.font = `${size}px "Noto","Microsoft YaHei",sans-serif`;
    for (const [text, col] of d.lines) { let row = ''; for (const ch of text || '') { if (c.measureText(row + ch).width > w - 28 * u && !'，。、；：）'.includes(ch)) { rows.push([row, col]); row = ''; } row += ch; } if (row) rows.push([row, col]); }
    const h = (48 + rows.length * 21) * u, x = Math.max(8, Math.min(innerWidth - w - 8, s.x - w / 2)), y = s.cy - 58 * u / 2 - 30 * u - h;
    c.fillStyle = 'rgba(28,22,17,.93)'; c.strokeStyle = 'rgba(214,186,128,.7)'; c.lineWidth = 1.3; c.beginPath(); c.roundRect(x, y, w, h, 5 * u); c.fill(); c.stroke();
    hud.text(d.title, x + 14 * u, y + 27 * u, 19 * u, '#fbe9c4', { w: 700, st: 0 }); hud.text(d.sub, x + w - 14 * u, y + 26 * u, 12.5 * u, '#cdbb92', { al: 'right', st: 0 });
    rows.forEach(([t, col], i) => hud.text(t, x + 14 * u, y + (52 + i * 21) * u, size, col, { st: 0 }));
  }
}

const marked = id => MAKE[id] ? Object.keys(FINISH).filter(k => FINISH[k].mark === MAKE[id]) : FINISH[id] ? Object.keys(MAKE).filter(k => MAKE[k] === FINISH[id].mark) : id === SPREAD.id ? Object.keys(MAKE) : [];
/** 接应：前后两门连着打中才触发的变化 */
export const linksOf = id => Object.values(PAIRS).filter(P => P.first === id || P.second === id);
/** 能和这门武学接上的其他武学 */
export const pairs = id => [...new Set([...marked(id), ...linksOf(id).map(P => (P.first === id ? P.second : P.first))])];
