// 弓：远处射得到，贴身要吃亏，输出比不过刀剑；箭术只认弓，刀剑武学不认弓
export function bow({ J, begin, full, steps }) {
  const { game: g, view, makeFoe } = J(), bad = [], check = (ok, m) => { if (!ok) bad.push(m); }, rnd = Math.random; Math.random = () => .5;
  try {
    const set = (weapon, d, slots = [], inner = 'chunyang', extraWeapons = {}) => {
      begin(full({ map: 'fort', weapon, armed: true, inner, inners: { [inner]: 1 }, slots, weapons: { fist: 0, iron: 0, wild: 0, hunt: 0, ...extraWeapons } })); const p = g.player; g.place(p, -28, 1);
      const f = makeFoe('brute', p.x + d, p.z, 1, { stun: 99 }); f.hp = f.maxHp = 1e6; f.armor = f.block = 0; f.poise = f.poiseV = 1e9; g.foes = [f]; const x = f.x, z = f.z;
      return { f, p, go(n, hold) { g.mouse.l = hold; steps(n, () => { const q = view.project(x, .6, z); g.mouse.x = q.x; g.mouse.y = q.y; f.x = x; f.z = z; f.stun = 9; f.frozen = 0; g.stats.crit = 0; p.inv = 1; p.qi = 99; }); g.mouse.l = false; return (1e6 - f.hp) / g.stats.atk; } };
    };
    const far = set('hunt', 8).go(300, true), near = set('hunt', 1.6).go(300, true), blade = set('iron', 1.6).go(300, true), miss = set('iron', 8);
    check(far > 4, `八步外五息只打出 ${far.toFixed(1)} 倍攻击`); check(near < far * .7, `贴身射箭没吃亏：${near.toFixed(1)} 对 ${far.toFixed(1)}`); check(far < blade * .75, `弓的输出 ${far.toFixed(1)} 压过了剑 ${blade.toFixed(1)}`);
    const fireBow = set('hunt', 8, [], 'zixia').go(300, true);
    const fireBlade = set('iron', 1.6, [], 'zixia').go(300, true);
    check(fireBow <= fireBlade * .75, '紫霞站桩射箭超过同档剑的四分之三 ' + fireBow + '/' + fireBlade);
    console.log('紫霞站桩 ' + JSON.stringify({ fireBow, fireBlade }));
    void miss; console.log('弓 ' + JSON.stringify({ far, near, blade }));
    const heavy = d => {
      const q = set('hunt', d, ['chuanyun']);
      q.go(2);
      g.cast(0);
      return q.go(66);
    };
    const arrow = heavy(7), squeezed = heavy(1.7);
    check(arrow > 1 && squeezed > 0 && squeezed < arrow * .7, '穿云箭没有受拉弓距离限制 ' + squeezed + '/' + arrow);
    let t = set('iron', 7, ['lianzhu', 'chaoshui', 'chuanyun']); g.cast(0); t.go(3); check(g.save.weapon === 'hunt', '放连珠箭没有换上弓'); check(t.go(80) > 1, '连珠箭没射中'); check(t.f.mark?.k === 'bleed', '连珠箭没留下流血');
    t.p.act = null; g.cast(2); const hp = t.f.hp; t.go(100); check(hp - t.f.hp > g.stats.atk * 2.5, '穿云箭没有收尾'); 
    t.p.act = null; t.p.cds = {}; g.cast(1); t.go(3); check(g.save.weapon !== 'hunt', '拿着弓放出了刀剑的燕子抄水');
    t = set('hunt', 8); g.mouse.l = true; steps(6); g.mouse.l = false; g.player.act = null; steps(40); check(t.f.hp === 1e6, '拉弦被打断，箭还是飞了出去');
    // 普通刀弓与赤沙断岳普攻不挂流血，仅屠龙、落日末击才挂流血
    t = set('hunt', 7); t.go(150, true); check(!t.f.mark, '普通猎弓普攻不应挂流血');
    t = set('sunset', 7, [], 'chunyang', { sunset: 0 }); t.go(150, true); check(t.f.mark?.k === 'bleed', '落日弓末箭未挂流血');
    t = set('wild', 1.8); t.go(110, true); check(!t.f.mark, '普通雁翎刀普攻不应挂流血');
    t = set('sand', 1.8, [], 'chunyang', { sand: 0 }); t.go(110, true); check(!t.f.mark, '赤沙断岳普攻不应挂流血');
    t = set('dragon', 1.8, [], 'chunyang', { dragon: 0 }); t.go(110, true); check(t.f.mark?.k === 'bleed', '屠龙末刀未挂流血');
  } finally { Math.random = rnd; }
  return bad;
}
