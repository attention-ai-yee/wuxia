export function installDuelist() {
  // 与「打斗节奏」用同一随机序列。每次键鼠验收独占一个页面，便于复现敌群与三选一。
  let seed = 7;
  Math.random = () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const { game: g, view, SKILLS } = window.__jy;
  const range = f => Math.hypot(f.x - g.player.x, f.z - g.player.z);
  const aim = f => {
    const q = view.project(f.x, (f.gy || 0) + .6, f.z);
    g.mouse.x = q.x;
    g.mouse.y = q.y;
  };
  const walk = (x, z) => {
    if (Math.abs(x) > .35) g.keys.add(x > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(z) > .35) g.keys.add(z > 0 ? 'KeyS' : 'KeyW');
  };
  // 论剑没有赶路，可以等对手露出破绽。遇到围攻先退到同一侧，再用掌劲和剑气。
  // 连斩每刀各有一次亮光，第一刀结束后不能把余下的招当成收势。
  const nextCut = a => a.m.t === 'combo' && a.n > 0 && a.followCue === a.n - 1;
  let turn = 0;
  window.__duel = dt => {
    const p = g.player, s = g.save;
    const live = g.foes.filter(f => !f.dead && !f.hidden).sort((a,b) => range(a) - range(b));
    const f = live[0];
    g.keys.clear();
    g.mouse.l = g.mouse.r = false;
    turn -= dt;
    if (!f) {
      walk(5 - p.x, -5 - p.z);
      g.keys.add('ShiftLeft');
      if (p.hp < g.stats.maxHp * .78 && s.pill) g.drink();
      return;
    }
    const d = range(f);
    aim(f);
    if (p.dashT > 0) return;
    const danger = live.find(q => q.act && nextCut(q.act) && range(q) < 3.4) ||
      live.find(q => q.act && q.act.wind > q.act.t &&
        q.act.wind - q.act.t < .34 && range(q) < (q.act.m.t === 'charge' ? 7 : 4.5));
    if (p.rage >= 100 && g.hasUlt() && d < 6 && g.canAct() && (live.length > 1 || f.boss || p.hp < g.stats.maxHp * .4)) {
      g.ult();
      return;
    }
    if (danger && !(p.inv > 0)) {
      aim(danger);
      if (danger.act.wind - danger.act.t > .15) return;
      if (!p.act) g.mouse.r = true;
      else if (p.dashN && !p.shield && !p.act?.super) {
        walk(p.x - danger.x, p.z - danger.z);
        g.dash();
      }
      return;
    }
    const ranged = live.every(q => q.kind === 'poison' || q.kind === 'archer') || !(p.combatT > 0);
    if (d > 2.3 && (d < 5 || d > 10 || live.length === 1 || ranged)) {
      walk(f.x - p.x, f.z - p.z);
      g.keys.add('ShiftLeft');
    }
    if (turn <= 0 && g.canAct()) {
      turn = .18;
      if (p.hp < g.stats.maxHp * .77 && s.pill && g.drink()) return;
      const order = [];
      if (d < 4.6 && !p.shield && (live.length > 1 || f.boss)) order.push('jinzhong');
      if (d < 6.2 && live.length > 1) order.push('xianglong', 'liumai');
      if (d < 3 && (live.length === 1 || p.shield || p.qi < 32)) order.push('luohan');
      if (d < 8 && (live.length > 1 || f.boss || d > 4)) order.push('liumai', 'jingang', 'xianglong');
      const id = order.find(k => s.slots.includes(k) && !(p.cds[k] > 0)
        && (g.arena.free || p.qi >= SKILLS[k].cost));
      if (id) return g.cast(s.slots.indexOf(id));
    }
    g.mouse.l = d < 2.5;
  };
}
