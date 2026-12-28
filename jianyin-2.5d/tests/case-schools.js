// 流派：每派的心法和每条心诀都要触发一次；换派后旧状态清干净；论剑台能选派，下台换回来
import { lessonTests } from './case-mastery.js';
import { breathTests } from './case-breath.js';
import { moreHearts } from './case-hearts.js';

export function schools({ J, begin, full, steps }) {
  const { game: g, makeFoe, SCHOOL } = J(), bad = [], check = (v, m) => { if (!v) bad.push(m); }, P = { x: -28, z: 1 }, { HEARTS, SCHOOLS } = SCHOOL;
  const setup = (inner, hearts = [], boss = 0) => {
    begin(full({ map: 'fort', lv: 15, inner, inners: { [inner]: 3 }, slots: ['luohan', 'saotang', 'tieshan', null, null, null] }));
    const p = g.player, mk = (x, z) => { const f = makeFoe('thug', x, z, 1, { hp: 1e6, maxHp: 1e6, poiseV: 1e6, poise: 1e6, aggro: true, seen: 99, leashless: true, boss }); g.place(f, x, z); f.gy = g.view.ground(f.x, f.z); f.stun = 99; return f; };
    const a = mk(P.x + 1.6, P.z), b = mk(P.x + 2.4, P.z + 1.4); g.foes = [a, b]; g.initCombat(); g.boss = null; g.flow.reset(); g.flow.last = inner;
    if (hearts.length) g.arena = { hearts, learned: [], choices: [], wave: 1, rest: 99, ask: null, back: {} };
    Object.assign(p, P, { act: null, qi: 90, cds: {}, inv: 0, hurt: 0, aim: 0, kx: 0, kz: 0, vel: 0, dashT: 0 }); p.gy = g.view.ground(p.x, p.z); p.hp = g.stats.maxHp; g.mouse.l = g.mouse.r = false; g.keys.clear();
    return [p, a, b, g.flow];
  };
  const run = n => { for (let i = 0; i < n; i++) { g.freeze = 0; steps(1); } };
  // 易筋
  let [p, a, b, F] = setup('yijin');
  for (let i = 0; i < 3; i++) { p.inv = 0; g.hurtPlayer(5, a); } check(F.full, '易筋挨三下没有攒满劲');
  { p.inv = 0; p.hurt = 0; p.act = { t: 0, wind: 0, dur: 1 }; g.hurtPlayer(5, a); check(p.act, '劲满时挨打仍断招'); p.act = null; p.hurt = 0; }
  { const h = b.hp; g.cast(1); run(30); check(F.n < 3 && b.hp < h, '开碑没有放出来'); }
  [p, a, b, F] = setup('yijin'); g.hitFoe(a, { mul: 1.6, type: 'fist', dir: 0 }); check(F.n === 1, '重手没有攒劲');
  [p, a, b, F] = setup('yijin', ['fanzhen']); p.act = { t: 0, wind: 0, dur: 1 }; { const h = a.hp; g.hurtPlayer(20, a); check(a.hp < h, '反震没有伤到对手'); }
  [p, a, b, F] = setup('yijin', ['huanjin']); p.guard = true; g.hurtPlayer(5, a); check(F.n === 1, '以守换劲没有攒劲');
  [p, a, b, F] = setup('yijin', ['budong']); run(40); check(F.n === 1, '不动如山没有攒劲'); run(60); check(F.n === 1, '不动如山站着一直涨');
  // 太极
  [p, a, b, F] = setup('taijixin'); g.parried(a, {}, 0); check(F.n === 1, '弹反没有得势'); p.qi = 0; p.act = { t: 0, wind: .3, dur: 2 }; g.cast(0); check(p.cds.luohan > 0 && F.n === 0, '有势时不能抢先出手'); 
  [p, a, b, F] = setup('taijixin'); g.parried(a, {}, 0); run(260); check(F.n === 0, '势没有散');
  [p, a, b, F] = setup('taijixin', ['jieli']); g.parried(a, {}, 0); check(b.mark?.k === 'off', '借力没有带到旁人');
  [p, a, b, F] = setup('taijixin', ['qianyin']); g.dash(); p.inv = .2; g.hurtPlayer(5, a); check(F.n === 1 && a.x < p.x && a.stun > 0, '牵引没有把人带到身后');
  { const hits = twice => { [p, a, b, F] = setup('taijixin', ['liushi']); g.parried(a, {}, 0); if (twice) g.parried(a, {}, 0); const h = a.hp; let n = 0; const real = g.hitFoe; g.hitFoe = function (f, o) { if (f === a) n++; return real.call(this, f, o); }; p.aim = 0; g.cast(1); run(70); g.hitFoe = real; return n; }; const one = hits(false), two = hits(true); check(two > one, `留势没有打两遍 ${one} ${two}`); }
  // 九阴
  [p, a, b, F] = setup('jiuyin'); g.applyEl(a, 'chill', { elx: 9 }); check(a.frozen > 0, '没有冻住'); { const h = b.hp; g.hitFoe(a, { mul: 1.6, type: 'fist', dir: 0 }); run(6); check(!(a.frozen > 0) && b.hp < h, '重手没有碎冰'); }
  [p, a, b, F] = setup('jiuyin', [], 1); a.stun = 0; g.applyEl(a, 'chill', { elx: 9 }); check(a.bind > 0 && !(a.frozen > 0), '首领没有寒缚');
  [p, a, b, F] = setup('jiuyin', ['lianhuan']); g.applyEl(a, 'chill', { elx: 9 }); g.hitFoe(a, { mul: 1.6, type: 'fist', dir: 0 }); run(6); check(b.chill >= 4, '连环碎没有积寒');
  [p, a, b, F] = setup('jiuyin', ['hanmang']); g.applyEl(a, 'chill', { elx: 9 }); g.hitFoe(a, { mul: 1.6, type: 'fist', dir: 0 }); run(4); check(g.shots.length === HEARTS.hanmang.n, '寒芒没有飞出冰针'); run(60); check(b.chill > 0, '冰针没有打中旁人');
  [p, a, b, F] = setup('jiuyin', ['shuangbu']); p.aim = 0; g.keys.add('KeyD'); g.dash(); run(30); g.keys.clear(); check(g.zones.some(z => z.id === 'frost') && (a.chill > 0 || b.chill > 0), '霜步没有结霜');
  moreHearts({ J, setup, run, check });
  breathTests({ J, setup, run, check });
  lessonTests({ J, setup, run, check });
  // 换派清空，论剑台选派
  [p, a, b, F] = setup('yijin'); F.gain(); g.save.inners.taijixin = 1; g.save.inner = 'taijixin'; g.calc(); run(1); check(F.n === 0, '换派后劲没有清掉');
  begin(full({ map: 'wudang', lv: 20, inner: 'chunyang', inners: { chunyang: 4 } }));
  // 从群战开局的中线和两翼实走，须能拉出紫霞满距，不借南桥。
  const { x, z } = g.map.boss;
  for (const dx of [-4, 0, 4]) {
    const at = { x: x + dx, z: z + 5, rad: g.player.rad };
    const retreat = SCHOOLS.zixia.fullRange + 1;
    g.move(at, 0, retreat);
    check(Math.abs(at.x - x - dx) < .01 && at.z >= z + 5 + retreat - .01, '武当云台南侧没有留足远战退路');
  }
  check(Object.values(HEARTS).every(h => SCHOOLS[h.school]), '心诀没有流派');
  return bad;
}

export function schoolMenu({ J, begin, full, steps }) {
  const { game: g, ui, SCHOOL } = J(), bad = [], check = (v, m) => { if (!v) bad.push(m); };
  const run = n => { for (let i = 0; i < n; i++) { g.freeze = 0; steps(1); } };
  begin(full({ map: 'wudang', lv: 20, inner: 'chunyang', inners: { chunyang: 4 } }));
  g.startArena(); run(2);
  check(ui.win?.querySelectorAll('[data-school]:not([data-school=""])').length === SCHOOL.TRIAL.schools.length, '论剑台没有列全试招流派');
  ui.win?.querySelector('[data-school="jiuyin"]')?.click(); check(g.save.inner === 'jiuyin' && g.save.inners.jiuyin === 4, '论剑台没有换上流派'); check(g.player.inners.jiuyin === 4, '主角身上的内功层数没有跟着换'); run(2);
  check(ui.win?.querySelectorAll('[data-heart]').length === 3, '没有三条心诀可选');
  const hand = [...g.school.hearts()];
  check(new Set(hand).size === 3 && g.school.hearts().every((k, i) => k === hand[i]), '三选一中途重抽或重复');
  const absent = SCHOOL.heartsOf('jiuyin').find(k => !hand.includes(k)); g.school.take(absent);
  check(g.arena.hearts.length === 0, '能选到本轮没给出的心诀'); ui.win?.querySelector('[data-heart]')?.click(); check(g.arena.hearts.length === 1, '没有装上心诀');
  for (let i = 0; i < 60 * 60 && g.arena.wave < 4; i++) { ui.win?.querySelector('[data-heart]')?.click(); g.player.hp = g.stats.maxHp; const f = g.foes.find(q => !q.dead); if (f && i % 30 === 0) g.killFoe(f, { type: 'fist' }); g.update(1 / 60); }
  check(g.arena.hearts.length === 2, '过了第二阵没有再得心诀'); g.school.leave(); check(g.save.inner === 'chunyang' && !g.save.inners.jiuyin, '下台后没有换回内功');
  return bad;
}

const seeded = sd => () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** 每派一位会用它的模拟玩家。要打得赢；要比只运转纯阳功的普通打法明显快；乱打不能反而更快；各派之间不能差太多 */
export function power({ J, begin, full, circuit = false }) {
  const tally = {};
  const { game: g, ui, view, makeFoe, RULES, SCHOOL, SKILLS } = J(), bad = [], rnd = Math.random, N = 8, FPS = 1 / 60;
  const melee = ['luohan', 'saotang', 'tieshan', 'dianxue', 'jingang', 'qinna'], HEAVY = new Set(['tieshan', 'jingang', 'xianglong']);
  const FIGHTS = [['temple', ['luohan'], 14], ['wudang', ['xie'], 18], ['temple', ['monk', 'monk', 'brute', 'thug', 'archer'], 14]];
  const fight = (school, smart, [map, kinds, lv], n, ordinary = false) => {
    const ranged = school === 'zixia';
    const slots = ranged ? ['lianzhu', 'chuanyun', 'huayu', 'jingang', 'yiyang', 'feihuang'] : melee;
    const gear = ranged ? { weapons: { fist: 0, hunt: 3 }, weapon: 'hunt', armed: true } : { weapons: { fist: 0, iron: 3 }, armed: false };
    Math.random = seeded(500 + n);
    begin(full({ map, main: 14, lv, gear: null, pill: 3, meds: { pill3: 3 }, slots: [...slots], skills: Object.fromEntries(slots.map(s => [s, 3])), inners: { [school]: 3 }, inner: school, ...gear, jades: [] }));
    Math.random = seeded(600 + n);
    const p = g.player, b = g.map.boss, boss = kinds.length === 1; const hearts = {
      // 六派实战遇群敌改带火羽，让箭带火穿向后排。远近对照始终沿用同一套。
      zixia: circuit && !boss ? ['huoyu', 'juyan', 'yujin'] : ['juyan', 'yujin', 'xiazhao'],
      chunyang: ['juqi', 'yiqi', 'changhong'],
      beiming: ['huajin', 'tiegu', 'daoliu'],
    };
    g.arena = { hearts: ordinary ? [] : hearts[school] || SCHOOL.heartsOf(school).slice(0, SCHOOL.TRIAL.choices), learned: [], choices: [], wave: 1, rest: 1e9, ask: null, back: {} };
    g.foes = kinds.map((k, i) => { const f = makeFoe(k, b.x + (i - kinds.length / 2) * 1.6, b.z, boss ? RULES.bossLevel(g.map.lv) : lv + 1, { base: g.map.lv, aggro: true, seen: 99, leashless: true }); g.place(f, f.x, f.z); return f; });
    const cnt = tally[school + (smart ? '+' : '')] ??= {}, wrap = (o, k) => { const own = Object.getPrototypeOf(o)[k]; o[k] = function (...a) { cnt[k] = (cnt[k] || 0) + 1; return own.apply(this, a); }; }; for (const k of ['gain', 'shock', 'shatter', 'parry', 'slip', 'hurt']) wrap(g.flow, k);
    g.place(p, b.x, b.z + 5); g.boss = boss ? g.foes[0] : null; p.hp = g.stats.maxHp;
    const all = [...g.foes];
    // 被夹击时只对同一次起手做一次反应。两把刀同时举起，不能每帧轮换目标重抽闪避。
    const seen = new WeakSet();
    let t = 0, react = 0, think = 0, hold = 0;
    while (t < 150 && g.foes.some(f => !f.dead) && p.hp > 0) {
      t += FPS; if (ui.win) ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false;
      const F = g.flow, live = g.foes.filter(f => !f.dead).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z));
      const f = (smart && school === 'jiuyin' && live.find(q => (q.frozen > 0 || q.bind > 0) && Math.hypot(q.x - p.x, q.z - p.z) < 3.6)) || live[0], d = Math.hypot(f.x - p.x, f.z - p.z), q = view.project(f.x, (f.gy || 0) + .6, f.z);
      g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false; if ((hold -= FPS) <= 0) g.mouse.r = false;
      const foe = react <= 0 && live.find(e => e.act?.cue && !seen.has(e.act) && Math.hypot(e.x - p.x, e.z - p.z) < (ranged && smart ? 8 : 4.5));
      if (foe) { seen.add(foe.act); react = Math.random() < .85 ? Math.max(.06, foe.act.wind - foe.act.t - (smart && school === 'taijixin' ? .12 : .1)) : 0; }
      if (react > 0 && (react -= FPS) <= 0) {
        // 被三人以上围住时，会用的人不站着硬换，也不只顾弹眼前一刀，先闪出来
        const mobbed = smart && live.length > 2 && p.dashN > 0;
        if (smart && school === 'taijixin' && !(p.parryCd > 0) && !mobbed) { g.mouse.r = true; hold = .15; }
        else if (!(smart && school === 'yijin' && ((p.act && F.n > 0) || (!F.full && p.hp > g.stats.maxHp * (mobbed ? .85 : .65))))) { g.keys.add(p.x > f.x ? 'KeyD' : 'KeyA'); g.dash(); }
      }
      if (p.hp < g.stats.maxHp * .5) g.drink();   // 敌人一下能打掉两成，剩三成再喝来不及
      if (ranged) {
        // 远近两组使用同样的兵器、心诀和出招顺序，只改变想要保持的距离。
        const range = smart ? 6.6 : 1.8;
        const step = d > range + .9 ? 1 : d < range - 1 ? -1 : 0;
        const u = f.x - p.x, v = f.z - p.z;
        if (step) {
          const blocked = !g.walkable(p.x + u / d * step * 1.6, p.z + v / d * step * 1.6, p.gy);
          const x = blocked ? v : u * step, z = blocked ? -u : v * step;
          if (Math.abs(x) > .3) g.keys.add(x > 0 ? 'KeyD' : 'KeyA');
          if (Math.abs(z) > .3) g.keys.add(z > 0 ? 'KeyS' : 'KeyW');
        }
        if (d < 10.5) {
          if ((think -= FPS) <= 0 && g.canAct()) {
            const marked = f.mark?.k === 'bleed' && f.mark.t > 0 && !f.mark.spent;
            const order = marked ? [1, 2, 0, 3, 4, 5] : [0, 3, 4, 5];
            const i = order.find(k => !(p.cds[slots[k]] > 0) && p.qi >= SKILLS[slots[k]].cost);
            if (i !== undefined) { g.cast(i); think = .3; }
          }
          g.mouse.l = true;
        }
        g.update(FPS);
        continue;
      }
      const rush = smart && (school === 'taijixin' && F.n > 0 || school === 'yijin' && F.full || school === 'jiuyin' && (f.frozen > 0 || f.bind > 0) && slots.some(id => HEAVY.has(id) && !(p.cds[id] > 0) && p.qi >= SKILLS[id].cost));
      if (((think -= FPS) <= 0 || rush) && d < 4 && !(smart && school === 'taijixin' && (react > 0 || g.mouse.r) && !rush)) {
        think = .6 + Math.random() * .7; const pick = a => a[Math.random() * a.length | 0];
        const ready = slots.map((id, i) => id && !(p.cds[id] > 0) && p.qi >= (F.free() ? 0 : SKILLS[id].cost) ? i : -1).filter(i => i >= 0), big = ready.filter(i => HEAVY.has(slots[i])), small = ready.filter(i => !HEAVY.has(slots[i]));
        let i = pick(ready);
        const priority = (...ids) => ids.map(k => slots.indexOf(k)).find(n => ready.includes(n));
        const mark = f.mark?.t > 0 && !f.mark.spent ? f.mark.k : null;
        const finish = mark === 'off' ? priority('luohan', 'tieshan') : mark === 'seal' ? priority('jingang') : undefined;
        if (smart && school === 'jiuyin') {
          // 八重之前尽量留一门重手。对手已有失衡或封穴时，优先用能一起收尾的重手。
          if (f.frozen > 0 || f.bind > 0) {
            i = (mark === 'off' ? priority('tieshan') : mark === 'seal' ? priority('jingang') : undefined)
              ?? pick(big) ?? pick(small);
          } else if (f.thawAt > g.time + 3) i = finish ?? pick(ready);
          else if (f.chill >= 5) i = priority('luohan') ?? pick(small) ?? (big.length > 1 ? pick(big) : undefined);
          else i = priority('luohan') ?? finish ?? pick(ready);
        }
        else if (smart && school === 'chunyang') {
          // 普攻蓄气，留足满劲再出手，有破绽先收尾。
          i = p.qi >= g.stats.maxQi * SCHOOL.SCHOOLS.chunyang.threshold
            ? (finish ?? priority('saotang', 'dianxue', 'qinna') ?? pick(ready)) : undefined;
        }
        else if (smart && school === 'beiming') i = finish ?? priority('luohan', 'saotang') ?? pick(ready);
        else if (smart && school === 'taijixin' && rush) i = finish ?? pick(big) ?? pick(small);
        else if (smart && rush) i = school === 'yijin' ? (ready.find(k => slots[k] === 'jingang') ?? ready.find(k => slots[k] === 'luohan') ?? big[0] ?? (slots.some(id => (HEAVY.has(id) || id === 'luohan') && p.cds[id] < 1.2) ? undefined : pick(small))) : pick(big) ?? pick(small);
        else if (smart && school === 'yijin') i = F.n === 2 && big.length <= 1 ? pick(small) : pick(ready);   // 劲快满时留重手，平时正常轮换
        if (i !== undefined) {
          g.cast(i);
          if (smart && school === 'beiming') think = .35;
        }
      }
      if (d > 2.4) { if (f.x - p.x > .35) g.keys.add('KeyD'); if (f.x - p.x < -.35) g.keys.add('KeyA'); if (f.z - p.z > .35) g.keys.add('KeyS'); if (f.z - p.z < -.35) g.keys.add('KeyW'); } else if (!g.mouse.r) g.mouse.l = true;
      g.update(FPS);
    }
    // 如今会打输。早早倒下的用时短，直接平均会显得更快，要按打掉的气血折算成打完整场
    const whole = all.reduce((n, f) => n + f.maxHp, 0), left = all.reduce((n, f) => n + (f.dead ? 0 : f.hp), 0);
    return [t / Math.max(.2, 1 - left / whole), p.hp > 0 && g.foes.every(f => f.dead)];
  };
  try {
    if (circuit) {
      const foes = [
        ['grove', ['ghost'], 5], ['valley', ['duniang'], 8], ['fort', ['chief'], 12],
        ['temple', ['luohan'], 15], ['wudang', ['xie'], 19], ['snow', ['master'], 26],
        ['grove', ['thug', 'thug', 'archer', 'blade'], 6],
        ['temple', ['monk', 'monk', 'brute', 'thug', 'archer'], 14],
        ['wudang', ['disciple', 'disciple', 'blood', 'assassin', 'archer'], 20],
      ];
      // 分别取五次的中位数，倒下按耗尽时限计算，不能靠早死缩短时长。
      const timing = {}, order = SCHOOL.TRIAL.schools;
      for (const k of order) {
        const rows = timing[k] = [];
        for (const row of foes) {
          const rounds = [0, 1, 2, 3, 4].map(seed => fight(k, true, row, seed));
          const wins = rounds.filter(r => r[1]).length;
          const time = rounds.map(([t, won]) => won ? t : 150).sort((a, b) => a - b)[2];
          rows.push([+time.toFixed(1), wins]);
          if (wins < 3) bad.push(k + ' 对 ' + row[1].join('、') + ' 五场只赢 ' + wins + ' 场');
        }
      }
      const sum = (k, n) => timing[k].slice(0, n).reduce((t, r) => t + r[0], 0);
      const compare = (n, title) => {
        const times = order.map(k => sum(k, n)).sort((a, b) => a - b);
        const mid = (times[2] + times[3]) / 2;
        for (const k of order) {
          const t = sum(k, n);
          if (Math.abs(t / mid - 1) > .15) bad.push(k + ' ' + title + '用时 ' + t.toFixed(1) +
            ' 秒，和中位数 ' + mid.toFixed(1) + ' 秒相差超过一成半');
        }
      };
      console.log('六派实战 ' + JSON.stringify(timing));
      compare(6, '六位首领');
      compare(9, '九组对手');
      return bad;
    }
    const all = {}, base = FIGHTS.map(row => { let t = 0; for (let n = 0; n < N; n++) t += fight('chunyang', false, row, n, true)[0]; return +(t / N).toFixed(1); });
    for (const school of SCHOOL.TRIAL.schools) all[school] = [false, true].map(smart => FIGHTS.map(row => { let t = 0, w = 0; for (let n = 0; n < N; n++) { const [s, ok] = fight(school, smart, row, n); t += s; w += ok; } return [+(t / N).toFixed(1), w]; }));
    console.log('门派强弱 ' + JSON.stringify(all) + ' 普通 ' + base + '\n每十二场各触发几次 ' + JSON.stringify(tally)); const sum = r => r.reduce((s, q) => s + q[0], 0), good = Object.entries(all).map(([k, r]) => [k, sum(r[1])]), mid = [...good].sort((a, b) => a[1] - b[1])[good.length >> 1][1];
    for (const [k, [plain, smart]] of Object.entries(all)) {
      if (smart.reduce((s, q) => s + q[1], 0) < N * FIGHTS.length * .6) bad.push(`${k} 会用也常输 ${JSON.stringify(smart)}`);
      const gain = 1 - sum(smart) / base.reduce((s, q) => s + q, 0), lazy = 1 - sum(smart) / sum(plain);
      if (k === 'zixia' && smart.reduce((n, r) => n + r[1], 0) < plain.reduce((n, r) => n + r[1], 0)) bad.push('远射的胜场少于贴身');
      if (k === 'zixia' && lazy < .2) bad.push('紫霞拉开距离后没有快两成，实际快了' + (lazy * 100).toFixed(1) + '%');
      if (gain < .1) bad.push(`${k} 只比普通打法快 ${(gain * 100).toFixed(0)}%`); if (lazy < -.05) bad.push(`${k} 乱打反而快 ${(-lazy * 100).toFixed(0)}%`);
    }
    for (const [k, t] of good) if (Math.abs(t / mid - 1) > .25) bad.push(`${k} 用时 ${t.toFixed(0)} 秒，和中位数 ${mid.toFixed(0)} 秒差得太多`);
  } finally { Math.random = rnd; g.keys.clear(); g.mouse.l = g.mouse.r = false; }
  return bad;
}
