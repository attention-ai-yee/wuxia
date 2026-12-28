// 鸟雀只作点缀：人走近要飞走，暂停要停住，不能动用出招和掉落的随机数。
import { wildlife } from '../src/game/wildlife.js';
import { WILD, SCARE } from '../src/data/wildlife.js';

export function wildCase({ J, begin, full }) {
  const { game: g, view } = J(), bad = [], check = (ok, text) => { if (!ok) bad.push(text); };
  const batch = view.batch, random = Math.random, effects = view.fx.random;
  let rolls = 0, rows = [];
  view.batch = () => ({ add(row) { rows.push([row.x, row.y, row.z, row.uv[0]]); } });
  const draw = dt => { rows = []; wildlife(g, dt); return JSON.stringify(rows); };
  try {
    for (const map of Object.keys(WILD)) {
      begin(full({ map }));
      g.foes = [];
      view.look(g.player.x, 0, g.player.z, 0, true);
      Math.random = view.fx.random = () => { rolls++; return .5; };
      let most = 0;
      for (let i = 0; i < 2400; i++) { draw(1 / 60); most = Math.max(most, rows.length); }
      check(most > 0 && most <= 25, map + ' 的鸟虫数量不对：' + most);
      check(rows.flat().every(Number.isFinite), map + ' 的鸟虫位置出错');
      check(draw(0) === draw(0), map + ' 暂停时鸟虫还在动');
      const flock = view.wild.flocks.find(f => f.on && f.birds.some(b => b.mode === 'ground'));
      check(flock || !WILD[map].flocks, map + ' 没有鸟落地');
      if (flock) {
        g.player.x = flock.x + SCARE.near * .5;
        g.player.z = flock.z;
        for (let i = 0; i < 60; i++) draw(1 / 60);
        check(flock.birds.every(b => b.mode === 'flee' || b.mode === 'off'), map + ' 有人走近鸟却没飞');
        for (let i = 0; i < 480; i++) draw(1 / 60);
        check(flock.birds.every(b => b.mode === 'off'), map + ' 的鸟没有飞远');
      }
      Math.random = random;
      view.fx.random = effects;
    }
    check(!rolls, '鸟虫动用了公用随机数');
  } finally {
    Math.random = random;
    view.fx.random = effects;
    view.batch = batch;
  }
  return bad;
}
