import { JADES, WEAPONS } from '../data/arts.js';
import { FINE } from '../data/gear.js';
import { LOOT_RULE as R, SHINE, TREASURE } from '../data/loot.js';
import { base, stow, wear, betterGear, weaponAtk } from './gear.js';
import { landing } from './landing.js';

function describe(s, item) {
  if (item.gear) {
    const b = base(item.gear);
    return { ...item, q: item.gear.q, name: b.name, icon: b.icon };
  }
  const id = item.jade || item.weapon;
  const data = item.jade ? JADES[id] : WEAPONS[id];
  let q = TREASURE[id] ?? R.fine;
  while (!s.cycle && q && s.lv < FINE[q]) q--;
  return { ...item, q, name: data.name, icon: data.kind || 'jade' };
}

// 这里仅登记所有权。换装由玩家按键决定，不能偷偷改掉手上的兵器或玉佩。
function store(s, d) {
  if (d.gear) return stow(s, d.gear);
  if (d.jade) s.jades.push(d.jade);
  else s.weapons[d.weapon] = 0;
  return 0;
}

// 进包与提示分开。每次展示、换装前都和现用装备比，避免上张卡换过后又提示换回去。
export function upgradeDrop(g, d) {
  const s = g.save;
  if (d.gear) return s.gear.bag.includes(d.gear) && betterGear(d.gear, s.gear.on[d.gear.slot]);
  // 各块玉佩的取舍不同。已有佩玉时不按售价猜玩家偏好。
  if (d.jade) return !s.jade && s.jades.includes(d.jade);
  const current = s.armed ? s.weapon : g.fistWeapon();
  const attack = id => weaponAtk(WEAPONS[id], s.weapons[id] || 0);
  return Object.hasOwn(s.weapons, d.weapon) && attack(d.weapon) > attack(current);
}

export class Loot {
  constructor(game) {
    this.g = game;
    this.ground = [];
    this.cards = [];
  }

  start(s) {
    this.ground.length = this.cards.length = 0;
    if (s.flags.tip_recovered) {
      this.notify(s.flags.tip_recovered, s.flags.tip_sold);
      delete s.flags.tip_recovered;
      delete s.flags.tip_sold;
    }
  }

  notify(count, silver) {
    if (count) this.g.toast('已代收地上物品 ' + count + ' 件', 'gold');
    if (silver) this.g.toast('行囊已满，折银 ' + silver);
  }

  // 只在存档副本里代收，保留一次提示，不把地点、计时和卡片写进行迹。
  snapshot(s) {
    if (!this.ground.length) return s;
    const next = { ...s, flags: { ...s.flags, tip_recovered: this.ground.length },
      gear: { ...s.gear, bag: [...s.gear.bag] }, jades: [...s.jades], weapons: { ...s.weapons } };
    for (const d of this.ground) store(next, d);
    if (next.silver > s.silver) next.flags.tip_sold = next.silver - s.silver;
    return next;
  }

  scatter(item, from) {
    const g = this.g, d = describe(g.save, item);
    const target = landing(g, from, this.ground, d.q >= R.fine);
    if (!target) {
      this.receive(d);
      return;
    }
    this.ground.push({ ...d, ...target, x0: from.x, z0: from.z,
      y0: g.view.ground(from.x, from.z), t: 0 });
    // 远处另一场交手的战果不能拖慢眼前的出招。以来源距离为准，不受窗口尺寸影响。
    if (d.q === R.best && Math.hypot(from.x - g.player.x, from.z - g.player.z) <= R.vicinity)
      g.slow = Math.max(g.slow, R.slow);
  }

  receive(d) {
    const g = this.g, silver = store(g.save, d);
    if (silver) g.toast('行囊已满，折银 ' + silver);
    if (upgradeDrop(g, d)) this.cards.push({ ...d, age: 0 });
  }

  gather() {
    const g = this.g, count = this.ground.length;
    let silver = 0;
    for (const d of this.ground) silver += store(g.save, d);
    this.ground.length = this.cards.length = 0;
    this.notify(count, silver);
  }

  get hidden() {
    const g = this.g;
    return !!(g.rematch || g.arena || g.escort || g.quests.duel);
  }

  get card() {
    return this.cards[0];
  }

  get duration() {
    return this.cards.length > 1 ? R.stacked : R.card;
  }

  equip() {
    const d = this.card, g = this.g, s = g.save;
    if (!d || g.paused || g.cine || g.moving || g.player.hp <= 0 || this.hidden ||
        !upgradeDrop(g, d)) return;
    this.cards.shift();
    if (d.gear) wear(g, d.gear);
    else {
      if (d.jade) s.jade = d.jade;
      else { s.weapon = d.weapon; s.armed = true; }
      g.calc();
    }
    g.audio.play(d.weapon ? 'draw' : 'good', g.player);
    g.toast('已换上「' + d.name + '」', 'gold');
    g.persist(true);
  }

  step(dt) {
    if (!this.ground.length && !this.card) return;
    const g = this.g, p = g.player;
    if (g.paused || this.hidden) return;
    if (p.hp <= 0) return this.gather();
    if (!g.cine && this.card) {
      this.card.age += dt;
      if (this.card.age >= this.duration) this.cards.shift();
      while (this.card && !upgradeDrop(g, this.card)) this.cards.shift();
    }
    let picked = false;
    for (let i = 0; i < this.ground.length;) {
      const d = this.ground[i], flying = d.t < R.fly;
      d.t += dt;
      if (flying && d.t >= R.fly && SHINE[d.q].sound) g.audio.play(SHINE[d.q].sound, d);
      if (d.t < R.fly + R.linger || g.cine || g.moving) {
        i++;
        continue;
      }
      this.ground.splice(i, 1);
      this.receive(d);
      picked = true;
    }
    if (picked) {
      g.audio.play('pluck', p);
      g.persist(true);
    }
  }
}
