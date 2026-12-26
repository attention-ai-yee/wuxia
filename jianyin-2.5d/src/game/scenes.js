// 剧情过场的触发与首领败后的抉择。台词在 data/scenes.js
import { FATE, SCENES } from '../data/scenes.js';

const WAIT = 1.2; // 进图或上一段说完后先走几步，再出下一段

export class Scenes {
  constructor(g) { this.g = g; this.wait = WAIT; this.off = false; }
  get busy() {
    const g = this.g, p = g.player;
    return !!(this.off || g.paused || g.cine || g.moving || g.ui.dlg || g.ui.win || g.guide.active || g.arena || g.escort || g.quests.duel || g.boss || p.hp <= 0 || p.act ||
      g.foes.some(f => !f.dead && f.aggro && Math.hypot(f.x - p.x, f.z - p.z) < 14));
  }
  next() {
    const g = this.g, s = g.save;
    return Object.keys(SCENES).find(id => { const c = SCENES[id]; return c.map === g.map.id && s.main >= c.main[0] && s.main <= c.main[1] && !s.flags['sc_' + id] && c.at(g.player); });
  }
  update(dt) {
    if (this.busy) { this.wait = Math.max(this.wait, WAIT * .5); return; }
    if ((this.wait -= dt) > 0) return;
    this.wait = .25;
    const id = this.next(); if (id) this.play(id);
  }
  play(id) {
    const g = this.g, c = SCENES[id];
    g.save.flags['sc_' + id] = 1; g.keys.clear(); g.mouse.l = g.mouse.r = false;
    g.ui.dialogue(typeof c.pages === 'function' ? c.pages(g) : c.pages, null, () => { c.run?.(g); g.persist(true); });
  }
  /** 有抉择的首领先让玩家选，再往下走 */
  fate(kind, done) {
    const g = this.g, f = FATE[kind]; if (!f) { done(); return; }
    g.ui.dialogue(f.ask.map(([who, say]) => ({ who, say })), f.picks.map(p => [p.text, () => g.ui.dialogue(p.say, null, () => { p.gain(g); done(); })]));
  }
}
