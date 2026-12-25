// 浏览器里的系统检查。每项返回问题列表，空列表即通过
const J = () => window.__jy;
const hold = ms => new Promise(r => setTimeout(r, ms));
const steps = (n, cb) => { for (let i = 0; i < n; i++) { cb?.(i); J().game.update(1 / 60); } };
const full = (over = {}) => ({ v: 1, name: '沈行舟', lv: 12, xp: 0, sp: 9, silver: 5000, pill: 9, herbs: 6, skills: Object.fromEntries(['luohan', 'jingang', 'taiji', 'liumai', 'xianglong', 'dugu', 'podao', 'xuefeng', 'huayu', 'yiyang', 'lingbo', 'jinzhong'].map(k => [k, 2])), inners: { chunyang: 1, yijin: 1, zixia: 1, jiuyin: 1, taijixin: 1, beiming: 1 }, inner: 'yijin', slots: ['luohan', 'jingang', 'taiji', 'liumai', 'xianglong'], weapons: { fist: 0, iron: 2, wild: 1 }, weapon: 'iron', armed: true, jades: ['jade_wind'], jade: null, main: 17, mainN: 0, flags: {}, bounty: null, map: 'town', at: null, seen: ['town'], arenaBest: 0, time: 0, ...over });
function begin(save, slot = 3) { const { game, ui } = J(); ui.close(); ui.dlg?.remove(); ui.dlg = null; ui.tEl?.remove(); ui.tEl = null; ui.title = false; game.start(save, slot); game.cine = false; }
const nearest = () => { const g = J().game; let b, d = 1e9; for (const f of g.foes) { const e = Math.hypot(f.x - g.player.x, f.z - g.player.z); if (!f.dead && e < d) { d = e; b = f; } } return b; };
const until = async (f, ms = 4000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await hold(30); } return true; };

export const tests = {
  // 从入口真实行走能否到达每个人物、出口、草药、木匣、首领
  地图可达() {
    const bad = [], g = J().game;
    for (const [id, main] of [['town', 0], ['grove', 4], ['valley', 7], ['fort', 9], ['temple', 11], ['wudang', 13], ['snow', 15]]) {
      begin(full({ map: id, main })); const p = g.player, S = .5, key = (x, z) => Math.round(x / S) + ',' + Math.round(z / S), seen = new Set([key(p.x, p.z)]), q = [[p.x, p.z]], a = { rad: .4 };
      while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const k = key(x + dx, z + dz); if (seen.has(k)) continue; a.x = x; a.z = z; g.move(a, dx, dz); if (Math.hypot(a.x - x - dx, a.z - z - dz) > .3) continue; seen.add(k); q.push([a.x, a.z]); } }
      const ok = (o, r = 2) => { for (let x = -r; x <= r; x += S) for (let z = -r; z <= r; z += S) if (seen.has(key(o.x + x, o.z + z))) return true; };
      for (const n of g.npcs) if (n.talk && !ok(n)) bad.push(`${id} 人物 ${n.name}`);
      for (const n of g.map.exits) if (!ok(n)) bad.push(`${id} 出口 ${n.to}`);
      for (const n of g.herbs) if (!ok(n)) bad.push(`${id} 草药 ${n.x},${n.z}`);
      for (const n of g.chests) if (!ok(n)) bad.push(`${id} 木匣 ${n.id}`);
      for (const n of g.foes) if (!ok(n)) bad.push(`${id} 敌人 ${n.name} ${n.x.toFixed(0)},${n.z.toFixed(0)}`);
    }
    return bad;
  },
  武学内功兵器组合() {
    const bad = [], g = J().game; begin(full({ map: 'grove', main: 4 })); const s = g.save, f = g.foes[0];
    for (const inner of Object.keys(s.inners)) for (const id of Object.keys(s.skills)) {
      s.inner = inner; s.slots[0] = id; g.calc(); const p = g.player; g.place(p, f.x - 2, f.z); f.hp = f.maxHp = 1e6; f.dead = false; p.act = null; p.hurt = 0; p.hp = g.stats.maxHp; p.qi = 999; p.cds = {}; p.dashT = 0; const q = J().view.project(f.x, 1, f.z); g.mouse.x = q.x; g.mouse.y = q.y; steps(1);
      const h = f.hp; g.cast(0); if (!(p.cds[id] > 0)) bad.push(`${inner}+${id} 没有出手`); steps(50, () => { p.inv = 1; }); if (h === f.hp && !['lingbo', 'jinzhong'].includes(id)) bad.push(`${inner}+${id} 没有伤害`);
      if (!Number.isFinite(p.x + p.hp + p.qi + f.hp)) bad.push(`${inner}+${id} 数值异常`);
    }
    for (const w of ['fist', 'iron', 'wild']) { s.weapon = w; s.armed = w !== 'fist'; g.calc(); g.player.rage = 100; g.player.act = null; g.ult(); if (g.player.rage >= 100) bad.push(`${w} 绝技没有出手`); steps(150, () => { g.player.inv = 1; }); }
    return bad;
  },
  弹反与格挡() {
    const bad = [], g = J().game; begin(full({ map: 'grove', main: 4 })); const p = g.player, f = g.foes[0]; g.place(p, f.x - 1.5, f.z); p.aim = 0; p.act = null; p.inv = 0; const h = p.hp;
    p.parry = .2; if (g.hurtPlayer(30, f) !== 'parry' || p.hp !== h) bad.push('弹反无效'); p.parry = 0; p.inv = 0; p.guard = true; p.qi = 50; g.hurtPlayer(30, f); const a = h - p.hp; p.hp = h; p.inv = 0; p.guard = false; g.hurtPlayer(30, f); if (!(a < h - p.hp)) bad.push('格挡没有减伤'); return bad;
  },
  预输入与取消() {
    const bad = [], g = J().game; begin(full({ map: 'town', main: 17 })); const p = g.player; g.cine = false; g.place(p, 6, 3); g.foes = []; g.mouse.l = g.mouse.r = false; g.keys.clear(); steps(5);
    p.hurt = .18; g.tap(); steps(14); if (!p.act?.normal) bad.push('受击时点左键没有接上');
    g.press('Digit1'); steps(24); if (!(p.cds.luohan > 0)) bad.push('连招中按武学没有接上'); steps(120);
    g.tap(); steps(2); const x = p.x; p.kx = p.kz = 0; g.keys.add('KeyD'); steps(8); if (!(p.x > x + .1)) bad.push('出招时不能挪步'); g.keys.clear(); steps(60);
    g.tap(); steps(6); g.mouse.r = true; steps(3); if (p.act) bad.push('格挡没有取消普通招式'); g.mouse.r = false; steps(60);
    const x0 = p.x, z0 = p.z; g.keys.add('KeyA'); g.press('Space'); steps(6); g.press('Space'); steps(11); g.keys.clear(); if (!(p.dashT > 0)) bad.push('连按闪避没有接上'); steps(40); const d = Math.hypot(p.x - x0, p.z - z0); if (d < 6 || d > 11) bad.push('两段闪避距离异常 ' + d.toFixed(1)); return bad;
  },
  async 死亡与复活() {
    const bad = [], { game: g, ui } = J(); begin(full({ map: 'fort', main: 9, silver: 1000 })); g.player.inv = 0; g.hurtPlayer(1e6, g.foes[0]); g.hurtPlayer(1e6, g.foes[0]); if (g.player.hp > 0) bad.push('没有倒下');
    if (!await until(() => ui.win?.querySelector('.big'))) return ['没有出现力竭窗口']; ui.win.querySelector('.big').click(); await until(() => g.player.hp > 0);
    if (g.player.hp !== g.stats.maxHp) bad.push('没有回满'); if (g.save.silver !== 920) bad.push('银两扣得不对 ' + g.save.silver); if (!g.foes.some(f => f.boss)) bad.push('首领没有重现'); if (ui.win || g.paused) bad.push('界面没有关闭'); return bad;
  },
  存档读档() {
    const bad = [], g = J().game; begin(full({ map: 'town', silver: 777 }), 3); g.place(g.player, 6, 3); const at = [g.player.x, g.player.z]; g.save.weapons.lake = 4; g.persist(true); const s = JSON.parse(localStorage.getItem('jianyin25-3')); begin(s); if (s.silver !== 777 || s.weapons.lake !== 4) bad.push('内容丢失'); if (Math.hypot(g.player.x - at[0], g.player.z - at[1]) > .1) bad.push('位置不对'); localStorage.removeItem('jianyin25-3'); return bad;
  },
  悬赏() {
    const bad = [], g = J().game; begin(full({ map: 'grove' })); const kind = g.foes[0].kind; g.save.bounty = { map: 'grove', kind, n: 1, k: 0, silver: 100, xp: 10 }; g.killFoe(g.foes[0], {}); if (g.save.bounty.k !== 1) bad.push('击败没有计数'); const s = g.save.silver, sp = g.save.sp; g.claimBounty(); if (g.save.silver !== s + 100 || g.save.sp <= sp || g.save.bounty) bad.push('领赏不对'); if (g.bountyOffers().length !== 3) bad.push('没有三张榜'); return bad;
  },
  论剑台() {
    const bad = [], g = J().game; begin(full({ map: 'wudang', lv: 20 })); g.startArena(); const p = g.player; for (let i = 0; i < 60 * 90 && g.arena?.wave < 7; i++) { p.hp = g.stats.maxHp; const f = nearest(); if (f && i % 40 === 0) g.killFoe(f, {}); g.update(1 / 60); if (g.arena?.wave === 5 && g.foes.some(q => q.boss)) bad.boss = 1; }
    if (!(g.arena?.wave >= 7)) bad.push('卡在第 ' + g.arena?.wave + ' 阵'); if (!bad.boss) bad.push('第五阵没有高手'); if (g.save.arenaBest < 6) bad.push('成绩没有记录'); if (g.cine) bad.push('剧情锁没有解除'); return [...bad];
  },
  async 护镖() {
    const bad = [], g = J().game; begin(full({ map: 'town' })); const sp = g.save.sp; g.startEscort(); if (!await until(() => g.escort)) return ['没有开始']; const p = g.player; let far = 0;
    for (let i = 0; i < 60 * 150 && g.escort; i++) { const e = g.escort; p.hp = g.stats.maxHp; p.inv = 1; if (i % 20 === 0) { g.place(p, e.x - 1.5, e.z + 1.2); const f = nearest(); if (f && Math.hypot(f.x - p.x, f.z - p.z) < 14) g.killFoe(f, {}); } far = e.x; g.update(1 / 60); }
    if (g.escort) bad.push('药车停在 ' + far.toFixed(1)); else if (g.save.sp <= sp) bad.push('没有到达，止于 ' + far.toFixed(1)); return bad;
  },
  商店与锻造() {
    const bad = [], { game: g, ui } = J(); begin(full()); ui.shop('试', ['wild', 'glove', 'lake', 'frost', 'dragon', 'book:zixia', 'pill', 'pill5', 'wine']); const s = g.save, m = s.silver; const b = [...ui.win.querySelectorAll('button:not(.x):not([disabled])')]; b.find(q => q.textContent.startsWith('380')).click(); if (s.silver !== m - 380 || !('lake' in s.weapons)) bad.push('买剑不对'); ui.forge(); const w = s.weapons.iron; ui.win.querySelector('.list button:not([disabled])').click(); if (s.weapons.iron !== w + 1) bad.push('锻造不对');
    for (const k of ['bag', 'arts', 'map', 'menu']) { ui.close(); ui.open(k); if (!ui.win) bad.push(k + ' 打不开'); } ui.close(); return bad;
  },
};
