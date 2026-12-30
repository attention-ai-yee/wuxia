import { returnStep, iceSeal } from './ninth.js';
import { borrowedPower } from '../data/innerLevels.js';
// 流派心法。战斗代码只在命中、挨打、弹反、闪过、出招这些地方通知这里，数值见 src/data/schools.js
import { joint } from './joint.js';
import { SCHOOLS, HEARTS } from '../data/schools.js';
import { PRACTICE } from '../data/pilgrimage.js';
import { Mastery } from './heartRoad.js';
import { absorb, sunCast, sunHit } from './breath.js';
import { T } from '../engine/fx.js';
import { COL } from '../data/arts.js';
import { fireHit, retreat } from './embers.js';
import { fissure, guideShot, iceShade, returnBlow, stomp } from './heartMoves.js';
import { brand } from './combos.js';

const heavy = (S, o) => o.type !== 'dot' && ((o.poise ?? o.mul * 16) >= S.heavy || o.mul >= S.mul);

export class Flow {
  constructor(g) { this.g = g; this.road = new Mastery(g); this.reset(); }
  reset() {
    this.road.reset();
    this.jointAt = this.drainAt = this.wardAt = this.strengthAt = this.turnAt = this.shellUntil = -Infinity;
    this.sips = this.focus = this.shell = this.strength = this.turn = 0;
    this.n = 0; this.t = 0; this.still = 0; this.stood = false; this.gainAt = -9; this.trail = 0; this.dodge = null; this.shade = null; this.shadeAt = 0; this.frostAt = 0;
  }
  get school() { return SCHOOLS[this.g.player?.inner]; }
  is(id) { return this.g.player?.inner === id; }
  get hearts() {
    const g = this.g;
    if (g.arena) return g.arena.hearts || [];
    const s = g.save;
    return s?.hearts.on[s.inner] || [];
  }
  has(id) { return this.hearts.includes(id); }
  trained(school) {
    return this.is(school) || this.hearts.some(k => k && HEARTS[k]?.school === school);
  }
  regen() { return this.focus >= HEARTS.ningshen.wait && this.has('ningshen') ? HEARTS.ningshen.mul : 1; }
  blood(cost) {
    const g = this.g, p = g.player, missing = cost - p.qi, q = HEARTS.nimai;
    if (missing <= 0) return 0;
    const hp = Math.ceil(missing * q.cost);
    if (!this.has('nimai') || p.hp - hp < g.stats.maxHp * q.floor) return null;
    return hp;
  }
  cost(cost, pay = false) {
    const blood = this.blood(cost);
    if (blood == null) return false;
    if (blood && pay) {
      const g = this.g, p = g.player;
      p.hp -= blood;
      g.text(p.x, p.gy + 2.6, p.z, '逆脉 −' + blood, { c: '#ffaaa6' });
    }
    return true;
  }
  onKill() {
    const q = HEARTS.tonggui, g = this.g;
    if (this.has('tonggui') && g.player.hp > 0 && g.player.hp < g.stats.maxHp * q.low) {
      g.heal(g.stats.maxHp * q.heal);
    }
  }

  // 兼修另记劲和势，不占本派的提示格，也不白得开碑伤害和借势免耗。
  force() {
    if (this.is('yijin')) return this.gain();
    if (!this.trained('yijin')) return;
    const s = SCHOOLS.yijin;
    this.strength = Math.min(this.strength + 1, s.max);
    this.strengthAt = this.g.time + s.fade;
  }
  parryPower() {
    if (this.is('taijixin')) return this.gain();
    if (!this.trained('taijixin')) return;
    this.turn = Math.min(this.has('liushi') ? HEARTS.liushi.max : 1, this.turn + 1);
    this.turnAt = this.g.time + SCHOOLS.taijixin.life;
  }
  borrow(src) {
    if (this.strength >= SCHOOLS.yijin.max) {
      src.borrowed = true;
      this.strength = 0;
    }
    const twice = this.turn >= HEARTS.liushi.max;
    this.turn = 0;
    return twice;
  }
  get max() { const S = this.school; return !S ? 0 : S.max + (this.is('taijixin') && this.has('liushi') ? HEARTS.liushi.max - S.max : 0); }
  get full() { return this.max > 0 && this.n >= this.max; }

  gain() {
    const g = this.g, p = g.player, S = this.school;
    this.t = S.life || S.fade;
    if (this.n >= this.max) return;
    this.n++;
    g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .1, z: p.z, w: 2.4, grow: .4, life: .3, color: S.color, a: .8 });
    if (this.full) { g.audio.play('qi_mid', p); g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .12, z: p.z, w: .8, grow: 3, life: .4, color: S.color }); }
  }
  /** 有势时，可以打断自己正在做的动作抢先出手 */
  swift() { const g = this.g, p = g.player; return this.is('taijixin') && this.n > 0 && p.hp > 0 && !g.cine && !(p.dashT > 0) && !p.leap && !p.act?.hide && !!p.act; }
  free() { return this.is('taijixin') && this.n > 0; }
  /** 出招时花掉攒下的东西。返回真表示这一招要再打一遍 */
  spend(src, cost = 0) {
    sunCast(this, src, cost);
    const again = this.borrow(src);
    if (!this.n) return again;
    if (this.is('yijin') && this.full) { src.open = true; this.n = 0; this.g.text(this.g.player.x, this.g.player.gy + 3.7, this.g.player.z, '开碑', { c: this.school.c }); }
    else if (this.is('taijixin')) { const twice = this.n > 1; src.lent = true; this.n = 0; return twice; }
    return again;
  }
  /** 这一下的威力和削韧各乘几 */
  power() { const s = this.g.src; return { mul: s?.lent ? borrowedPower(this.g.save.inners.taijixin||1) : s?.open ? SCHOOLS.yijin.open.power : 1, poise: s?.open ? SCHOOLS.yijin.open.poise : 1, through: !!s?.open }; }

  hit(f, o, finish = false) {
    const g = this.g, S = this.school, src = g.src; if (!S || o.type === 'dot' || o.echo) return;
    if (!f.practice && !g.guide.plain) {
      this.road.hit(f, src, finish);
      if (!o.payoff) returnStep(g,f,src);
      if (src?.sun) joint(g, 'chunyang', f);
      if (src?.open) joint(g, 'yijin', f);
      if (src?.lent) joint(g, 'taijixin', f);
      sunHit(this, f, o, src, finish);
      absorb(this, f);
    }
    fireHit(g, f, o);
    if (this.trained('yijin')) {
      if (src?.borrowed && !src.shook && this.has('kaishan')) { src.shook = true; fissure(g, f); }
      if (src?.open && !src.shook) { src.shook = true; this.shock(f); }
      else if (!src?.open && !src?.borrowed && heavy(SCHOOLS.yijin, o) && (src ? !src.counted : g.time - this.gainAt > .4)) { if (src) src.counted = true; this.gainAt = g.time; this.force(); }
    }
    if (src?.id && !this.is('jiuyin') && o.el !== 'chill' && o.el !== null &&
        this.trained('jiuyin') && !src.cold?.has(f)) {
      (src.cold ??= new Set()).add(f);
      g.applyEl(f, 'chill', { elx: PRACTICE.cold });
    }
    if (this.trained('jiuyin') && (f.frozen > 0 || f.bind > 0) && heavy(SCHOOLS.jiuyin, o)) this.shatter(f, o);
  }
  broken(f) {
    const src = this.g.src;
    this.road.broken(f, src);
    if (f.dummy || !(src?.open || src?.borrowed) || src.refund || !this.has('cuicheng')) return;
    src.refund = true;
    for (let i = 0; i < HEARTS.cuicheng.refund; i++) this.force();
  }
  /** 开碑：震开一圈 */
  shock(f) {
    const g = this.g, p = g.player, q = SCHOOLS.yijin.open, { x, z } = f, y = g.view.ground(x, z);
    if (this.has('kaishan')) fissure(g, f);
    g.audio.play('burst', f, { v: -4 }); g.view.shake = Math.max(g.view.shake, .6);
    g.fx.spawn({ type: T.CRACK, x, y: y + .05, z, w: 4.6, life: 1, color: [.3, .2, .12], add: 0 }); g.fx.spawn({ type: T.RING, x, y: y + .12, z, w: 1, grow: q.range * 2, life: .36, color: COL.gold });
    g.after(.05, () => g.area(x, z, q.range, e => g.hitFoe(e, { mul: e === f ? q.self : q.mul, type: 'fist', dir: Math.atan2(e.z - p.z, e.x - p.x), kb: e.boss ? q.kb : q.mobKb, poise: q.shock, color: COL.gold, el: null, echo: true })));
  }
  /** 重手打碎冰 */
  shatter(f, o) {
    const g = this.g, q = SCHOOLS.jiuyin.shatter, { x, z } = f, y = g.view.ground(x, z), H = HEARTS;
    const second = f.brittle > g.time;
    f.shatteredAt = g.time;
    if (!second && this.has('chegu')) {
      f.brittle = g.time + H.chegu.life;
      if (f.boss) f.bind = H.chegu.life; else f.frozen = H.chegu.life;
    } else f.brittle = f.bind = f.frozen = 0;
    f.chill = 0;
    const deliberate = g.src?.id && f.frozenBy !== g.src.n;
    if (deliberate && !second) joint(g, 'jiuyin', f);
    const quick = deliberate && !second && g.time - f.frozenAt <= q.early;
    const scale = second ? H.chegu.mul : quick ? q.quick : deliberate ? q.follow : q.incidental;
    if (quick) {
      iceSeal(g,f,brand);
      o.poise = (o.poise ?? o.mul * 16) + q.poise;
      o.kb = 0;
    }
    if (quick && !g.src.coldQi) {
      g.src.coldQi = true;
      g.player.qi = Math.min(g.stats.maxQi, g.player.qi + q.regain);
    }
    if (deliberate && !second) {
      // 趁寒缚补重招，下一轮更早能重新积寒。彻骨的第二次碎冰不再缩短间隔。
      f.thawAt = Math.max(g.time, (f.thawAt || 0) - q.trim);
    }
    g.audio.play('freeze', f, { rate: 1.35 }); g.text(x, y + 3, z, quick ? '碎冰追击' : deliberate && !second ? '碎冰重击' : '碎冰', { c: '#a8e4ff', big: true });
    g.fx.spawn({ type: T.RING, x, y: y + .7, z, w: .6, grow: q.range * 1.8, color: COL.ice, life: .3 }); g.flashLight(x, z, COL.ice, 1.6);
    g.fx.burst(12, (i, r) => ({ type: T.SPARK, x, y: y + 1.1, z, w: .5, h: .14, up: 1, life: .4 + r() * .3, color: COL.ice, rot: r() * 6.3, v: [(r() - .5) * 13, 2 + r() * 6, (r() - .5) * 10], g: 14, zb: 4 }));
    g.after(.04, () => {
      let count = 0;
      if (g.hitFoe(f, { mul: (f.boss ? q.boss : q.self) * scale, type: 'dot', tc: '#b1e3f1' })) count++;
      g.area(x, z, q.range, e => {
        if (e === f || e.friendly) return;
        if (g.hitFoe(e, { mul: q.mul * scale, type: 'dot', tc: '#b1e3f1' }) && this.road.ready(e)) count++;
        if (this.has('lianhuan')) g.applyEl(e, 'chill', { elx: H.lianhuan.chill });
      });
      this.road.shatter(f, count, deliberate, second);
      if (this.has('hanmang')) this.needles(f, x, z);
    });
  }
  needles(f, x, z) {
    const g = this.g, q = HEARTS.hanmang, near = g.foes.filter(e => e !== f && !e.dead && !e.hidden && !e.friendly).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    for (let i = 0; i < q.n; i++) {
      const to = near.length ? near[i % near.length] : f.dead ? null : f, a = to && to !== f ? Math.atan2(to.z - z, to.x - x) + (i - 1) * .5 : g.time * 3 + i * 2.1;
      g.shoot({ team: 'p', x, z, vx: Math.cos(a) * 13, vz: Math.sin(a) * 13, homing: 7, target: to, life: 1, r: .4, color: COL.ice, lamp: 1.6, hit: new Set(to === f ? [] : [f]), o: { mul: q.mul, type: 'hidden', color: COL.ice, kb: 1, poise: 8, el: 'chill', elx: q.chill },
        draw(s, fx) { const d = Math.atan2(s.vz, s.vx); fx.put(T.SPARK, s.x, s.wy, s.z, 1.5, .22, { rot: d, color: COL.ice }); fx.put(T.SOFT, s.x, s.wy, s.z, .7, .7, { up: 1, color: COL.ice, a: .5 }); } });
    }
  }
  /** 冻住首领时改成寒缚，返回真表示已经处理 */
  chillBoss(f) {
    f.frozenAt = this.g.time;
    f.frozenBy = this.g.src?.n;
    if (!f.boss) return false;
    f.bind = SCHOOLS.jiuyin.bind;
    return true;
  }

  hurt(dmg, from) {
    const g = this.g, p = g.player;
    if (this.has('xuanbing') && from?.poise && !from.dead && !p.guard && g.time >= this.frostAt) {
      this.frostAt = g.time + HEARTS.xuanbing.wait;
      g.applyEl(from, 'chill', { elx: HEARTS.xuanbing.chill });
    }
    if (!this.trained('yijin')) return;
    if (!p.guard) this.force();
    if (from?.poise && !from.dead && p.act && this.has('fanzhen')) { const q = HEARTS.fanzhen; g.text(from.x, from.gy + 3, from.z, q.name, { c: this.school.c }); g.hitFoe(from, { mul: q.mul + dmg / g.stats.maxHp * 4, type: 'fist', dir: Math.atan2(from.z - p.z, from.x - p.x), kb: 3, poise: q.poise, color: COL.gold, el: null, echo: true }); }
  }
  /** 有劲在身，挨打也不断招 */
  firm() { return this.is('yijin') && this.n > 0 || this.strength > 0; }
  block() { if (this.has('huanjin')) this.force(); }
  parry(from, damage, shot) {
    if (!shot && from?.poise && damage > 0 && this.has('boqian')) returnBlow(this.g, from, damage);
    const g = this.g, p = g.player;
    this.road.parried = from;
    this.parryPower();
    if (this.has('jieli')) {
      const q = HEARTS.jieli;
      g.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .1, z: p.z, w: 1, grow: q.range * 2, life: .35, color: COL.cyan });
      g.area(p.x, p.z, q.range, f => {
        if (f.hidden || f.friendly || f.dummy || f.practice) return;
        brand(g, f, 'off');
        if (f === from || f.boss || !f.aggro) return;
        const a = Math.atan2(f.z - p.z, f.x - p.x);
        f.stun = Math.max(f.stun || 0, q.gap);
        f.kx = Math.cos(a) * q.push;
        f.kz = Math.sin(a) * q.push;
      });
    }
  }
  reflect(shot) { if (this.has('yuanrong')) guideShot(this.g, shot); }
  pace(f, d) {
    const q = HEARTS.mianzhang;
    if (f.bind > 0) return SCHOOLS.jiuyin.slow;
    return (this.free() || this.turn > 0) && d < q.range && this.has('mianzhang') ? q.pace : 1;
  }
  lure(f) {
    const s = this.shade;
    return s && f.aggro && !f.boss && !f.practice && Math.hypot(f.x - s.x, f.z - s.z) < HEARTS.bingying.range ? s : this.g.player;
  }
  land() { if (this.has('qianjin')) stomp(this.g); }
  /** 闪避起步：记下眼看就要打到的那一招，躲过了才算数 */
  dash() {
    if (this.has('tuihuo')) retreat(this.g);
    if (this.has('bingying')) iceShade(this);
    const g = this.g, p = g.player, q = SCHOOLS.taijixin.slip; this.dodge = null;
    const f = g.foes.find(e => !e.dead && e.act && e.act.t < e.act.wind && e.act.wind - e.act.t < q.soon && Math.hypot(e.x - p.x, e.z - p.z) < Math.min(e.act.m.range || 2, 3.4) + q.range);
    if (f) this.dodge = { f, act: f.act, hp: p.hp };
  }
  /** 贴身闪过 */
  slip(from) {
    const g = this.g, p = g.player; this.dodge = null; this.road.parried = null; this.parryPower();
    if (!from?.poise || from.dead || !this.has('qianyin')) return;
    const q = HEARTS.qianyin, a = p.dashA + Math.PI, x = p.x + Math.cos(a) * q.gap, z = p.z + Math.sin(a) * q.gap;
    if (!from.boss) g.place(from, x, z);
    from.act = null; from.face = Math.cos(a) > 0 ? 1 : -1; from.stun = Math.max(from.stun || 0, from.boss ? q.boss : q.stun);
    g.fx.spawn({ type: T.RING, x: from.x, y: from.gy + .1, z: from.z, w: 2, grow: .5, life: .3, color: COL.cyan }); g.text(from.x, from.gy + 3, from.z, q.name, { c: '#a8f0e6' });
  }
  frost(x, z) {
    const g = this.g, q = HEARTS.shuangbu, y = g.view.ground(x, z);
    g.zone({ x, z, id: 'frost', life: q.life, every: q.every, acc: q.every, tick: () => g.area(x, z, q.range, f => { if (this.g.time < (f.frostAt || 0)) return; f.frostAt = g.time + q.every * .9; g.applyEl(f, 'chill', {}); }),
      draw(s, fx) { fx.put(T.SOFT, x, y + .07, z, q.range * 2.2, q.range * 2.2, { color: COL.ice, a: .5 * (1 - s.t / q.life) }); } });
  }
  step(dt) {
    const g = this.g, p = g.player, S = this.school;
    if (p.inner !== this.last) {
      if (this.last) for (const f of g.foes) { f.embers = 0; f.brittle = 0; }
      this.last = p.inner;
      this.reset();
    }
    if (p.dashT > 0 && this.has('shuangbu') && (this.trail -= dt) <= 0) { this.trail = .05; this.frost(p.x, p.z); }
    const w = this.dodge; if (w) { if (w.f.dead || w.f.act !== w.act || p.hp < w.hp) this.dodge = null; else if (w.act.t > w.act.wind + .06) { g.text(p.x, p.gy + 2.8, p.z, '闪', { c: '#bfeee6' }); this.slip(w.f); } }
    if (!S) return;
    // 易筋的劲在交手时不散，太极的势四息就散
    if (this.n && (S.life || !g.foes.some(f => f.aggro && !f.dead)) && (this.t -= dt) <= 0) { this.n = S.life ? this.n - 1 : 0; this.t = S.life || 0; }
    this.road.tick();
    if (this.sips && g.time >= this.fadeAt) this.sips = 0;
    if (this.shell && g.time >= this.shellUntil) this.shell = 0;
    if (g.time >= this.turnAt) this.turn = 0;
    if (g.time >= this.strengthAt) this.strength = 0;
    this.focus = p.vel > .6 || p.dashT > 0 || p.leap ? 0 : this.focus + dt;
    if (this.has('budong')) {
      if (p.vel > .6 || p.dashT > 0 || p.act) { this.still = 0; this.stood = false; }
      else if (!this.stood && g.foes.some(f => f.aggro && !f.dead) && (this.still += dt) > HEARTS.budong.wait) { this.stood = true; this.force(); }
    }
  }
}
