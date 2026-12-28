// 后添的五门武学：每门守住自己的用处，也守住用错时的代价
import { NEW_ARTS as N } from '../src/data/newarts.js';

export function newArts({ J, begin, full }) {
  const { game: g, makeFoe, rng } = J(), bad = [];
  const ids = ['douzhuan', 'qishang', 'jili', 'shihou', 'huagu'], late = Object.fromEntries(ids.map(id => [id, 2]));
  const ready = (kind = 'brute', dist = 2, over = {}) => {
    begin(full({ map: 'temple', main: 12, lv: 15, slots: ids, skills: late, inners: { chunyang: 1 }, inner: 'chunyang', book: { foes: {}, links: {} }, ...over }));
    Math.random = rng(5);
    const p = g.player, b = g.map.boss, f = makeFoe(kind, b.x + dist, b.z, 14, { aggro: true, seen: 99, leashless: true });
    g.place(p, b.x, b.z); g.foes = [f]; g.place(f, b.x + dist, b.z); g.boss = f.boss ? f : null;
    f.stun = 99; f.ward = null;
    p.hp = g.stats.maxHp; p.qi = g.stats.maxQi; p.aim = 0;
    const q = J().view.project(f.x, 1, f.z); g.mouse.x = q.x; g.mouse.y = q.y;
    return { p, f };
  };
  const run = s => { for (let t = 0; t < s; t += 1 / 60) g.update(1 / 60); };
  const swing = (f, m, dmg = 40) => g.hurtPlayer(dmg, f, { act: m });
  const say = (ok, text) => { if (!ok) bad.push(text); };

  {
    const { p, f } = ready();
    g.cast(0); run(.1);
    const hp = p.hp, foe = f.hp;
    swing(f);
    say(p.hp === hp, '斗转星移没有化开近身一击');
    say(f.hp < foe && f.mark?.k === 'off', '斗转星移没有奉还或没有打出失衡');
    run(1.2); p.inv = 0; p.act = null; swing(f);
    say(p.hp < hp, '架势过后仍然挨不到打');
  }
  {
    const { p, f } = ready('archer', 6);
    g.cast(0); run(.1);
    g.shoot({ team: 'e', x: p.x + 1.2, z: p.z, vx: -12, vz: 0, r: .5, life: 2, dmg: 30, sender: f });
    const s = g.shots.at(-1), hp = p.hp;
    run(.2);
    say(p.hp === hp && s.team === 'p', '斗转星移没有把飞矢送回去');
  }
  {
    const { p, f } = ready();
    const hp = p.hp, foe = f.hp;
    g.cast(1); run(.7);
    const loss = (hp - p.hp) / hp;
    say(loss > .05 && loss < .12, '七伤拳自损不对 ' + loss.toFixed(3));
    say(f.hp < foe, '七伤拳打不着人');
    p.hp = 3; p.cds.qishang = 0; p.act = null; p.qi = 99; g.cast(1); run(.7);
    say(p.hp >= 1, '七伤拳把自己打死了');
  }
  {
    const { p, f } = ready('brute', 3);
    g.cast(2); run(.6);
    say(f.mark?.k === 'bleed' && f.slow > 0, '铁蒺藜没有流血或减速');
    for (let i = 0; i < 3; i++) { p.cds.jili = 0; p.qi = 99; p.act = null; g.cast(2); run(.5); }
    say(g.zones.filter(z => z.id === 'thorn' && !z.dead).length <= N.thorn.max, '铁蒺藜超过两处');
    const poise = f.poiseV;
    f.stun = 0;
    f.act = { m: { t: 'charge', wind: .1, act: 2, rec: .3, dmg: 1 }, t: .5, wind: .1, dir: Math.PI };
    run(.05);
    say(!f.act || f.act.m.t !== 'charge' || f.act.t < .3, '冲锋踩上铁蒺藜没有被绊住');
    say(f.poiseV <= poise, '绊住后没有削韧');
  }
  for (const boss of [false, true]) for (const wind of [true, false]) {
    if (!boss && !wind) continue;
    const { f } = ready(boss ? 'luohan' : 'brute', 3);
    f.stun = 0;
    // 首领只有正起手时吼得断
    f.act = { m: { t: 'swing', wind: 2, act: .3, rec: .3, dmg: 1, r: 3 }, t: wind ? .2 : 2.05, wind: 2, dir: Math.PI };
    const act = f.act;
    g.cast(3); run(.22);
    if (wind) say(f.act !== act && f.mark?.k === 'seal', (boss ? '首领' : '小兵') + '起手没有被狮子吼打断');
    else say(f.act === act || f.mark?.k !== 'seal', '首领出手以后仍被狮子吼断招');
  }
  {
    const burst = extra => {
      const { f } = ready('luohan', 2);
      f.def = 0;
      g.cast(4); run(.4);
      if (!f.palm) return 0;
      const src = g.src;
      if (extra) for (let i = 0; i < 4; i++) { f.inv = 0; g.hitFoe(f, { mul: 1, type: 'fist' }); }
      g.src = src;
      f.palm.t = .02; f.stun = 99;
      const hp = f.hp;
      run(.3);
      return hp - f.hp;
    };
    const alone = burst(false), busy = burst(true);
    say(alone > 0, '化骨绵掌单独使用没有发作');
    say(busy > alone * 1.3, `化骨绵掌没有记住期间伤害 ${alone.toFixed(0)}/${busy.toFixed(0)}`);
    say(busy < g.stats.atk * 8, '化骨绵掌发作过重');
  }
  return bad;
}
