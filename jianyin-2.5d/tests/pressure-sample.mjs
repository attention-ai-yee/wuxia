// 只用于复核抢攻与挡闪，和正式的六派、打斗节奏样本分开。每场新开内存行迹。
import { runLogic } from './node-game.mjs';

const lv = Number(process.argv[2] || 24);
if (![21, 24].includes(lv)) throw new Error('请选 21 或 24 重');
const slots = ['saotang', 'tieshan', 'luohan', 'dianxue', 'jingang', 'podao'];
const skills = Object.fromEntries(slots.map((name, i) => [name, [3, 4, 5, 3, 5, 3][i]]));

function fight(J, n, smart) {
  const { game: g, ui, view, makeFoe, rng, RULES: { bossLevel }, SKILLS } = J();
  const move = (x, z) => {
    if (Math.abs(x) > .28) g.keys.add(x > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(z) > .28) g.keys.add(z > 0 ? 'KeyS' : 'KeyW');
  };
  Math.random = rng(4100 + n);
  ui.set.diff = 1;
  ui.begin({
    map: 'snow', main: 16, lv, gear: null, pill: 0, meds: { pill3: 3 },
    skills: { ...skills }, slots: [...slots], inners: { yijin: 5 }, inner: 'yijin',
    armed: true, weapon: 'sand', weapons: { fist: 0, sand: lv === 21 ? 3 : 4 }, jades: [], jade: null,
  }, 3);
  g.scenes.off = true;
  const { player: p, map: { boss: b } } = g;
  const f = makeFoe('master', b.x, b.z, bossLevel(g.map.lv), { base: g.map.lv, aggro: true, seen: 99, leashless: true });
  g.boss = f; g.foes = [f]; g.place(f, b.x, b.z); g.place(p, b.x, b.z + 5);
  g.taken = 0;
  Math.random = rng(8100 + n);
  let frames = 0, meds = 0;
  for (; frames < 90 * 60 && !f.dead && p.hp > 0; frames++) {
    ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false;
    const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz);
    const q = view.project(f.x, (f.gy || 0) + .6, f.z);
    g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = g.mouse.r = false;
    const a = f.act;
    const rain = smart && a?.pts?.find(c => c.x != null && !c.hit && Math.hypot(p.x - c.x, p.z - c.z) < a.m.r + .45);
    const incoming = smart && g.shots.some(s => s.team === 'e' && Math.hypot(p.x - s.x, p.z - s.z) < 2.5 &&
      (p.x - s.x) * s.vx + (p.z - s.z) * s.vz > 0);
    const near = a && d < 5.5 && a.t >= a.wind - .24 &&
      ['combo', 'spin', 'charge', 'blink', 'palm', 'fan', 'nova'].includes(a.m.t);
    if (rain) {
      move((p.x - rain.x) * 5, (p.z - rain.z) * 5);
      if (a.t - a.wind - rain.d > .6) g.dash();
    } else if (smart && (incoming || near)) {
      g.mouse.r = true;
      if (p.qi < 7 || a?.m.t === 'spin') { g.keys.add(p.x > f.x ? 'KeyD' : 'KeyA'); g.dash(); }
    } else {
      // 首领会掉药。只数成功服药的次数，不用战后存量倒推。
      if (p.hp < .42 * g.stats.maxHp && meds < 3 && g.save.meds.pill3 && g.canAct() && !(p.pillCd > 0) && g.drink()) meds++;
      if (d > 2.35) move(dx, dz);
      else {
        g.mouse.l = true;
        if (p.rage >= 100) g.ult();
        if (frames % 15 === 0) {
          const i = slots.findIndex(k => !(p.cds[k] > 0) && SKILLS[k].cost <= p.qi);
          if (i >= 0) g.cast(i);
        }
      }
    }
    g.update(1 / 60);
  }
  return { win: !!f.dead, time: frames / 60, meds, taken: g.taken / g.stats.maxHp };
}

for (const smart of [false, true]) {
  const rows = [];
  for (let n = 1; n <= 8; n++) rows.push(await runLogic('终战复核', J => fight(J, n, smart)));
  const wins = rows.filter(r => r.win);
  const sum = (list, key) => list.reduce((s, r) => s + r[key], 0);
  console.log(lv + '重', smart ? '挡闪' : '抢攻', '胜场', wins.length, '胜局均时',
    wins.length ? (sum(wins, 'time') / wins.length).toFixed(1) : '无',
    '用药总数', sum(rows, 'meds'), '场均直伤占比', (sum(rows, 'taken') / rows.length).toFixed(2));
}
