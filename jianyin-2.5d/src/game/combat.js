import { seaDefense, takeQi } from './finale.js';
import { swordDefense } from './swordWard.js';
import { swordReturn } from './ninth.js';
import { answerAttack, braced, frontGuard, guarded as inGuard } from './counterplay.js';
import { COUNTERPLAY } from '../data/counterplay.js';
import { ultimateKnown } from './training.js';
import { EXCHANGE } from '../data/exchange.js';
import { catchStroke } from './exchange.js';
import { checkPressure, counterPower, pursuing, recordStrike, resistance, seizeOpening, stealRate } from './pressure.js';
import { answer, crush, daunt, softened } from './wit.js';
import { returnSpeed, stepPalms, storePalm, turnAside } from './newarts.js';
import { passFire } from './embers.js';
import { strikeBell } from './bell.js';
import { BEARING } from '../data/effects.js';
import { clash, hitEnemy, hitPlayer } from './impact.js';
import { blocked } from './guard.js';
import { notice } from './notebook.js';
import { eliteGuard, struck } from './elites.js';
// 交手规则：命中结算、劲力状态、飞行物、场地与定时招式
import { T } from '../engine/fx.js';
import { afterHit, brand, finish, stepMarks } from './combos.js';
import { burnTime, burnPower, freezeTime, forcePoise } from '../data/innerLevels.js';
import { COL, INNER, FORCE, ULT_RULE } from '../data/arts.js';
import { AGGRO } from '../data/foes.js';
import { REMEDIES } from '../data/medicine.js';
import { PACE, PARRY } from '../data/rules.js';
import { ward, pull } from './breath.js';
import { HEARTS, SCHOOLS } from '../data/schools.js';
import { PRACTICE } from '../data/pilgrimage.js';
import { clamp, dist, angDiff, STRETCH, PITCH } from '../engine/common.js';

export const Y = 1.15;                          // 出手高度
export const scr = (dx, dz) => Math.atan2(-dz * Math.sin(PITCH), dx); // 地面方向在屏幕上的角度
export const toFoe = (g, x, z, r = 30, dir, spread = 7) => { let b = null, bd = r; for (const f of g.foes) { if (f.dead || f.friendly || f.hidden) continue; const d = Math.hypot(f.x - x, f.z - z); if (d < bd && (dir === undefined || Math.abs(angDiff(Math.atan2(f.z - z, f.x - x), dir)) < spread)) { bd = d; b = f; } } return b; };

export const Combat = {
  initCombat() { this.shots = []; this.zones = []; this.queue = []; this.texts = []; this.freeze = 0; this.slow = 0; },
  after(t, fn) { this.queue.push({ t, fn, src: this.src }); },
  text(x, y, z, s, o = {}) { 
    // 同一处的字错开排，重复的提示只留一条，连打时数字不会叠成一团
    const near = this.texts.filter(q => q.t < .55 && Math.hypot(q.x0 - x, q.z - z) < 1.5); if (typeof s === 'string' && near.some(q => q.s === s)) return;
    const n = near.length; this.texts.push({ x0: x, x: x + (n ? (n % 2 ? 1 : -1) * (.35 + Math.ceil(n / 2) % 3 * .42) : 0) + (this.fx.random() - .5) * .2, y: y + Math.floor(n / 3) % 3 * .4, z, s, t: 0, ...o }); if (this.texts.length > 60) this.texts.shift(); },

  /** 玩家命中敌人。o: mul 倍率, type 武学类别, kb 击退, dir 方向, poise 削韧, stun, crit, el */
  hitFoe(f, o) {
    if (f.dead || f.invul > 0 || f.hidden || (f.duel && !this.quests.allow(o.type))) return 0;
    // 同帧刚出现就挨打的敌人还没画过，飘字和受击特效也要有脚下高度。
    f.gy ??= this.view.ground(f.x, f.z);
    if(!f.dummy && !this.save.book.foes[f.kind]) notice(this,f);
    if (f.boss && !this.arena && !f.aggro && !this.boss) this.bossStart(f);
    const p = this.player, st = this.stats, inn = INNER[p.inner];
    if (f.block && !f.stagger && !f.act && Math.random() < f.block && o.type !== 'dot') { this.fx.spawn({ type: T.STAR, x: f.x, y: f.gy + 1.4, z: f.z, w: 1.6, life: .2, up: 1, color: COL.white, zb: 3 }); clash(this, f, o.dir ?? Math.atan2(f.z - p.z, f.x - p.x), 'block'); this.audio.play('block', f); this.text(f.x, f.gy + 2.6, f.z, '格挡', { c: '#cfd8d8' }); f.kx = Math.cos(o.dir || 0) * 3; f.kz = Math.sin(o.dir || 0) * 3; return 0; }
    const link = o.echo ? 1 : finish(this, f, o), flow = this.flow.power(); let d = st.atk * o.mul * link * flow.mul * (1 + (inn.bonus?.[o.type] || 0) * (1 + .12 * (p.inners[p.inner] - 1))) * st.dmg * (.92 + Math.random() * .16);
    const crit = o.type !== 'dot' && (Math.random() < st.crit + (o.crit || 0) || (f.stagger > 0 && Math.random() < .25)); if (crit) d *= 1.7;
    if (f.stagger > 0) d *= 1.35; if (f.frozen > 0 || f.bind > 0) d *= 1.25; if (f.armor && !(f.stagger > 0) && !o.pierce && !(f.sunder > 0)) d *= .72;
    if (f.elite) d *= eliteGuard(this,f,o); d *= this.mode.dealt;
    const guard=answerAttack(this,f,o);
    d*=guard*frontGuard(this,f,o,link);
    if (f.boss) d *= resistance(this, f) * softened(this, f, o, link) * swordDefense(this,f,o) * seaDefense(this,f,o,checkPressure);
    // 致命一击只显示实际扣掉的气血。练习木桩仍显示整招威力。
    d = Math.max(1, Math.round(d));
    const loss = f.dummy || f.practice ? d : Math.min(d, f.hp);
    f.hp -= loss; storePalm(f, loss, o); if (f.boss) f.lowest = Math.min(f.lowest ?? f.maxHp, f.hp); f.flash = 1; if (!f.dummy) { f.aggro = true; f.back = null; f.seen = f.boss ? AGGRO.bossSeen : AGGRO.seen; }
    this.text(f.x, f.gy + 2.5, f.z, Math.round(loss), { c: crit ? '#ffce54' : o.type === 'dot' ? (o.tc || '#ff9b52') : '#fff8e8', big: crit });
    const counter=p.armed && p.weapon==='sand' && f.counterUntil>this.time && o.type==='saber';
    const leech=guard<1?0:st.leech+(o.leech||0)+(counter?COUNTERPLAY.sandBonus:0);
    if (leech && !f.dummy) this.heal(loss * leech * stealRate(this, f), true);
    if (o.type !== 'dot') {
      if (!f.dummy) this.gainRage(o.ult ? 0 : clamp(o.mul * 2.2, .8, 6)); p.combo++; p.comboT = 2.6;
      const el = o.el === null ? null : o.el || inn.el;
      this.hitFx(f, o, crit, el); this.applyEl(f, el, o); if (!o.echo) afterHit(this, f, o); this.flow.hit(f, o, link > 1);
      if (f.boss) recordStrike(this, f, o);
      // 连续硬换时，开碑仍加伤、加削韧，但不再无视首领刚从破绽中站稳的保护。
      const pace = PACE[f.boss ? 'boss' : 'foe'];
      const firm = f.steady > 0 && (!flow.through || pursuing(this, f));
      if (!(f.stagger > 0)) f.poiseV -= (o.poise ?? o.mul * 16) * flow.poise * (crit ? 1.4 : 1) * (firm ? pace.firm : 1) * grit(f).take * (guard<1?COUNTERPLAY.poise:1);
      const heavy = f.armor || f.boss;
      if (f.poiseV <= 0) { if (!f.dummy) this.school.broken(); this.flow.broken(f); openUp(this, f); this.freeze = Math.max(this.freeze, .09); }
      else if (guard>=1 && (!heavy || (!f.act && !f.boss))) {
        // 蓄势过半（好手只要起了手）的敌人不会被轻招打断；连续受击后会短暂稳住身形，不能一直压着打
        const late = f.act && f.act.t > f.act.wind * (f.poise >= 70 ? .2 : .5) && o.mul < 1.4; if (this.time - (f.hurtAt ?? -9) > 1.6) f.hurtN = 0;
        if (!f.act?.super && !late && (f.hurtN || 0) < PACE.foe.flinch) { retryMelee(f, o); f.act = null; if (o.dir !== undefined && Math.abs(Math.cos(o.dir)) > .25) f.face = Math.cos(o.dir) > 0 ? -1 : 1; f.hurt = .28; f.hurtN = (f.hurtN || 0) + 1; f.hurtAt = this.time; }
        else answer(this, f, o);
      }
      const kb = f.dummy || guard<1 ? 0 : (o.kb ?? 2.2) * (f.boss ? .25 : f.armor ? .5 : 1); if (kb && o.dir !== undefined) { f.kx = Math.cos(o.dir) * kb; f.kz = Math.sin(o.dir) * kb; if (kb > 6 && !heavy) f.vy = 3.4; }
      if (!o.echo) pull(this.flow, f);
      if (o.stun && !f.boss) f.stun = Math.max(f.stun || 0, o.stun); else if (o.stun) f.stun = Math.max(f.stun || 0, o.stun * .3 * grit(f).take);
    }
    if(f.practice || f.dummy) f.hp=f.maxHp;
    if (f.elite) struck(this,f,o);
    if (f.hp <= 0) { if (o.dir !== undefined && Math.abs(Math.cos(o.dir)) > .25) f.face = Math.cos(o.dir) > 0 ? -1 : 1; this.killFoe(f, o); }   // 顺着劲力方向倒下
    return loss;
  },
  hitFx(f, o, crit, el) {
    this.freeze = Math.max(this.freeze, crit ? .075 : o.mul > 1.4 ? .065 : .034); if (o.dir !== undefined) this.view.kick(o.dir, crit ? 1.5 : clamp(o.mul * .7, .3, 1.3)); this.view.shake = Math.max(this.view.shake, crit ? .42 : clamp(o.mul * .2, .12, .5));
    catchStroke(this.player,o,crit);
    hitEnemy(this, f, o, crit, el);
    // 刀剑、拳掌、指力、暗器各有入肉声；重招再叠一层闷响
    const soft = o.mul < .5 ? -4 : 0; this.audio.play({ sword: 'hit_blade', saber: 'hit_blade', blade: 'hit_blade', finger: 'hit_qi', hidden: 'hit_dart', bow: 'hit_dart' }[o.type] || 'hit_fist', f, { v: soft }); if (crit || o.mul > 1.4) this.audio.play('hit_heavy', f);
  },
  applyEl(f, el, o) {
    if (!el || (el==='chill' && braced(this,f))) return; const p = this.player, lv = p.inners[p.inner];
    if (el === 'burn') { f.burn = burnTime(lv); f.burnD = Math.max(f.burnD || 0, this.stats.atk * burnPower(lv) * (o.elx || 1)); }
    else if (el === 'chill') { if (f.thawAt > this.time) return; f.chill = (f.chill || 0) + (o.elx || 1); f.chillT = 4; if (f.chill >= FORCE.freeze) { const bound = this.flow.chillBoss(f); f.chill = 0; if (!bound) { f.frozen = freezeTime(lv); f.act = null; } f.thawAt = this.time + (bound ? SCHOOLS.jiuyin.thaw : f.frozen + FORCE.thaw); this.school.frozen(f); this.audio.play('freeze', f); this.fx.spawn({ type: T.RING, x: f.x, y: f.gy + .1, z: f.z, w: 1, grow: 3.4, life: .4, color: COL.ice }); this.text(f.x, f.gy + 3, f.z, bound ? '寒缚' : '冻结', { c: '#a8e4ff' }); } }
    else if (el === 'force') { if (!(f.stagger > 0)) f.poiseV -= forcePoise(lv) * (f.steady > 0 ? PACE[f.boss ? 'boss' : 'foe'].firm : 1) * grit(f).take; } else if (el === 'poison') { f.poison = 5; f.poisonD = this.stats.atk * .14; }
  },
  /** 绝技领悟之前不攒怒气 */
  gainRage(n) { const p = this.player; if (this.hasUlt()) p.rage = Math.min(100, p.rage + n * ULT_RULE.gain); },
  hasUlt() { return ultimateKnown(this.save); },
  heal(n, quiet) { const p = this.player; if (p.hp <= 0) return; const b = p.hp; p.hp = Math.min(this.stats.maxHp, p.hp + n); if (!quiet && p.hp - b > 1) this.text(p.x, p.gy + 2.6, p.z, '+' + Math.round(p.hp - b), { c: '#a8ec8f' }); },

  /** 玩家受击，返回是否真的挨到 */
  hurtPlayer(dmg, from, o = {}) {
    const source = from?.sender || from, move = from?.sender ? from.attack : source?.act;
    const p = this.player, st = this.stats;
    if (p.hp > 0 && !this.cine && p.inv > 0 && p.dashT > 0) checkPressure(this, source, move);
    if (p.hp <= 0 || p.inv > 0 || this.cine) { if (p.dashT > 0 && !p.dodged && from) { this.school.dodge(); this.flow.slip(from); p.dodged = true; p.qi = Math.min(st.maxQi, p.qi + 6); this.text(p.x, p.gy + 2.8, p.z, '闪', { c: '#bfeee6' }); } return false; }
    const dir = from ? Math.atan2(p.z - from.z, p.x - from.x) : 0, front = !from || Math.abs(angDiff(dir + Math.PI, p.aim)) < 1.9;
    const projectile = !!(o.shot && (from?.vx || from?.vz));
    const incoming = projectile ? Math.atan2(from.vz, from.vx) : dir;
    const turned = turnAside(this, p, from, o, dir);
    if (turned) return turned === 'shot' ? 'turn' : 'turned';
    if (p.parry > 0 && front && !o.unblock) {
      checkPressure(this, source, move);
      return this.parried(from, o, dir, dmg, incoming);
    }
    if (source?.weakened > this.time) dmg *= HEARTS.huajin.mul;
    const brace = front && !o.shot && dmg >= PRACTICE.heavy;
    let guarded = false, broken = false;
    if (p.guard && front && !o.unblock) { dmg *= .28; const c = (7 + crush(source, move)) * (p.inner === 'taijixin' ? .5 : 1); if (p.qi >= c) { p.qi -= c; guarded = true; blocked(this, p, dir); clash(this, p, incoming, 'block'); this.flow.block(); } else { p.guard = false; broken = true; dmg *= 2.4; clash(this, p, incoming, 'break'); } }
    if(from?.practice) {
      if(p.guard && front && !o.unblock) this.guide.defend(false);
      else this.text(p.x,p.gy+2.8,p.z,'再来',{c:'#ffe6a3'});
      p.qi=st.maxQi;
      return true;
    }
    if (guarded) checkPressure(this, source, move, true);
    else {
      dmg *= counterPower(this, source, move);
      if (source?.overreach && inGuard(this,source)) {
        source.overreach=false;
        dmg*=COUNTERPLAY.punish;
        this.text(p.x,p.gy+3,p.z,'抢攻受制',{c:'#ffc39a'});
      }
    }
    dmg = Math.max(1, Math.round(dmg * (this.buffs.iron ? 1 - REMEDIES.iron.reduce : 1) * (1 - st.def) * this.mode.hurt));
    dmg = ward(this.flow, dmg);
    if (!dmg) return true;
    if (p.shield > 0) { const a = Math.min(p.shield, dmg); p.shield -= a; dmg -= a; this.audio.play('bell', p, { v: -7, rate: 1.7 }); strikeBell(this, p); if (p.shield <= 0) this.bellBurst(); if (dmg <= 0) return true; }
    if (!guarded && !broken) {
      const directed = projectile || from && Math.hypot(p.x - from.x, p.z - from.z) > BEARING.near;
      const el = this.buffs.clear ? null : o.el || (from?.elite === 'frost' ? 'chill' : null);
      hitPlayer(this, incoming, dmg, o.shot, directed, el);
    }
    if (!guarded) {
      seizeOpening(this, source, move);
      if (source?.kind==='master') takeQi(this,source,move);
    }
    if (this.boss) this.boss.wounded=true;
    p.hp -= dmg; this.taken = (this.taken || 0) + dmg; p.flash = guarded ? .16 : 1; p.inv = .35; p.combo = 0; this.hurtV = Math.min(1, .35 + dmg / st.maxHp * 2.4); this.view.shake = Math.max(this.view.shake, .5); this.audio.play('hurt', p, { v: dmg > st.maxHp * .15 ? 2 : 0 }); this.text(p.x, p.gy + 2.5, p.z, dmg, { c: '#ff6a55', big: dmg > st.maxHp * .15 });
    this.gainRage(5); const firm = this.flow.firm(); this.flow.road.take(from, brace); this.flow.hurt(dmg, from); if (!this.buffs.iron && !p.act?.super && !p.guard && !firm) { p.hurt = EXCHANGE.hurtTime; p.act = null; if (Math.abs(Math.cos(dir)) > .25) p.face = Math.cos(dir) > 0 ? -1 : 1; p.dir = 'side'; p.kx = Math.cos(dir) * 5; p.kz = Math.sin(dir) * 5; }
    if (!this.buffs.clear) {
      if (o.el === 'poison') { p.poison = 4; p.poisonD = st.maxHp * .012; } if (o.el === 'chill' || from?.elite==='frost') p.chill = 2.2; if (o.el === 'burn') { p.burn = 2.5; p.burnD = st.maxHp * .015; }
    }
    this.view.kick(dir, 1.4); this.freeze = Math.max(this.freeze, .05); if (p.hp <= 0) this.playerDown(); return true;
  },
  parried(from, o, dir, dmg, incoming = dir) {
    this.school.parry(); this.flow.parry(from, dmg, o.shot); clash(this, this.player, incoming, 'parry');
    if(from?.practice) this.guide.defend(true);
    const p = this.player; p.inv = .3; p.parryCd = PARRY.hit; p.qi = Math.min(this.stats.maxQi, p.qi + (p.jade === 'jade_cloud' ? 26 : 14)); this.gainRage(12); this.freeze = .11; this.view.shake = .45; this.audio.play('parry', p);
    const x = p.x + Math.cos(p.aim) * .7, z = p.z + Math.sin(p.aim) * .7; this.fx.spawn({ type: T.IMPACT, x, y: p.gy + 1.5, z, w: 1.95, h: .88, life: .15, a:.78, up: 1, rot: -dir - .87, color: COL.gold, zb: 5 }); this.fx.spawn({ type: T.RING, x, y: p.gy + 1.4, z, w: .65, grow: 1.75, life: .24, a:.65, up: 1, color: COL.gold }); this.text(p.x, p.gy + 2.9, p.z, '弹反', { c: '#ffd76a', big: true });
    this.flashLight(x, z, COL.gold, .86); p.riposte = EXCHANGE.counter; this.tip?.('parry');
    if (from?.poise && !o.shot) {
      daunt(this, from);
      const G = grit(from), firm = from.steady > 0 && from.boss ? PACE.boss.firm : 1; from.poiseV -= from.boss ? PACE.boss.parry * G.take * firm : 90;
      // 下盘稳的首领被弹开也不停手，后面的连招还得接着应付
      if (G.yield) { from.act = null; from.hurt = .5; from.kx = Math.cos(dir + Math.PI) * 5; from.kz = Math.sin(dir + Math.PI) * 5; }
      if (from.poiseV <= 0) openUp(this, from, .6);
    }
    if (from && !from.practice && !this.guide.active) swordReturn(this);
    return 'parry';
  },
  flashLight(x, z, c, k = 1.2, r = 5, life = .25) { this.glows.push({ x, z, c, k, r, t: 0, life }); },
  bellBurst() { const p = this.player, big = !!p.bellWide; p.shield = 0; const r = big ? 5.4 : 4; this.audio.play('bell', p); this.audio.play('burst', p, { v: -5 }); this.view.shake = .7; this.fx.spawn({ type: T.RING, x: p.x, y: p.gy + .15, z: p.z, w: 2, grow: r, life: .45, color: COL.gold }); this.fx.spawn({ type: T.CRACK, x: p.x, y: p.gy + .06, z: p.z, w: r * 1.8, life: 1.2, color: COL.gold }); this.flashLight(p.x, p.z, COL.gold, 2, 7); this.area(p.x, p.z, r, f => {
    // 钟声震得人立足不稳，正好接铁山靠。已有的破绽留着不盖。
    if (this.hitFoe(f, { mul: this.sk('jinzhong') * 1.6, type: 'fist', kb: 9, dir: Math.atan2(f.z - p.z, f.x - p.x), color: COL.gold, poise: 50 }) && !(f.mark?.t > 0 && !f.mark.spent)) brand(this, f, 'off');
  }); },
  area(x, z, r, fn) { r += this.src?.reach || 0; let n = 0; for (const f of [...this.foes]) if (!f.dead && Math.hypot(f.x - x, f.z - z) < r + f.rad) { fn(f); n++; } return n; },
  cone(x, z, dir, r, half, fn) { r += this.src?.reach || 0; let n = 0; for (const f of [...this.foes]) { if (f.dead || f.hidden) continue; const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz); if (d < r + f.rad && (d < .9 || Math.abs(angDiff(Math.atan2(dz, dx), dir)) < half)) { fn(f); n++; } } return n; },
  shoot(o) {
    if (o.team === 'p' && this.src?.reach && !o.o?.echo) o.r = (o.r || .45) + this.src.reach * .5;
    this.shots.push({ t: 0, life: 1.4, r: .45, y: Y, hit: new Set(), src: this.src, ...o }); },
  zone(o) { this.zones.push({ t: 0, every: .4, acc: 0, src: this.src, ...o }); return o; },

  stepCombat(dt) {
    const p = this.player, fx = this.fx;
    for (let i = 0; i < this.queue.length;) { const q = this.queue[i]; q.t -= dt; if (q.t <= 0) { this.queue.splice(i, 1); this.src = q.src; q.fn(); this.src = null; } else i++; }
    for (const s of this.shots) {
      if (s.dead) continue; this.src = s.team === 'p' ? s.src : null;
      s.t += dt; if (s.t > s.life) { s.dead = true; s.onEnd?.(s); continue; }
      if (s.homing) { const tg = s.team === 'p' ? (s.target && !s.target.dead ? s.target : (s.target = s.homing < 5 ? toFoe(this, s.x, s.z, 13, Math.atan2(s.vz, s.vx), 1.0) : toFoe(this, s.x, s.z, 13))) : p; if (tg) { const sp = Math.hypot(s.vx, s.vz), a = Math.atan2(s.vz, s.vx), w = angDiff(Math.atan2(tg.z - s.z, tg.x - s.x), a), k = clamp(w, -s.homing * dt, s.homing * dt); s.vx = Math.cos(a + k) * sp; s.vz = Math.sin(a + k) * sp; } }
      s.x += s.vx * dt; s.z += s.vz * dt; s.gy = this.view.ground(s.x, s.z); s.gy0 ??= s.gy; if (s.gy > s.gy0 + .9 || (!s.ghost && this.solidAt(s.x, s.z))) { s.dead = true; s.onEnd?.(s); fx.spawn({ type: T.STAR, x: s.x, y: s.gy0 + s.y, z: s.z, w: 1, life: .15, up: 1, color: s.color }); continue; }
      s.gy0 += clamp(s.gy - s.gy0, -4 * dt, 4 * dt); s.wy = s.gy0 + s.y;
      s.wake?.(this, s, dt);
      if (s.team === 'p') { for (const f of [...this.foes]) if (!f.dead && !f.hidden && !s.hit.has(f) && Math.hypot(f.x - s.x, f.z - s.z) < s.r + f.rad) { s.hit.add(f);
        const lit = f.burn > 0;
        const dealt = this.hitFoe(f, { ...s.o, dir: Math.atan2(s.vz, s.vx) });
        const pass = dealt && passFire(this, s, f, lit);
        s.onHit?.(f, s, dealt);
        if (!s.pierce && !pass) { s.dead = true; s.onEnd?.(s); break; } } }
      else {
        const touches = q => Math.hypot(q.x - s.x, q.z - s.z) < s.r + .38 && (q.air || 0) < 1.2;
        if (touches(p)) {
          const h = this.hurtPlayer(s.dmg, s, { shot: true, el: s.el });
          if (h === 'parry') { s.team = 'p'; s.vx *= -1.5; s.vz *= -1.5; s.t = 0; s.o = { mul: 1.4, type: 'finger', color: COL.gold }; s.hit = new Set(); s.color = COL.gold; this.flow.reflect(s); }
          else if (h === 'turn') { s.team = 'p'; s.vx *= -returnSpeed; s.vz *= -returnSpeed; s.t = 0; s.homing = 4; s.target = s.sender?.dead ? null : s.sender; s.o = { mul: 1, type: 'finger', color: s.color, el: null }; s.hit = new Set(); }
          else if (h || (p.dashT > 0 && p.inv > 0 && s.attack?.checked)) s.dead = true;
        } else if (s.sender?.boss && !s.attack?.checked) {
          // 闪出原位后要等飞刃真正越过身侧，顺着飞刃退仍可能被追上。
          if (p.dashT > 0 && p.dashFrom && touches(p.dashFrom)) s.evaded = true;
          if (s.evaded && (s.x - p.x) * s.vx + (s.z - p.z) * s.vz >= 0)
            checkPressure(this, s.sender, s.attack);
        }
      }
      s.draw?.(s, fx, dt); if (s.lamp) this.view.lamp(s.x, s.z, s.lamp, s.color, 1);
    }
    this.src = null; this.shots = this.shots.filter(s => !s.dead);
    for (const z of this.zones) { this.src = z.src; z.t += dt; if (z.follow) { z.x = z.follow.x; z.z = z.follow.z; } if (z.t >= z.life) { z.dead = true; z.onEnd?.(z); continue; } z.acc += dt; if (z.acc >= z.every) { z.acc -= z.every; z.tick?.(z); } z.step?.(z, dt); z.draw?.(z, fx); }
    this.src = null; this.zones = this.zones.filter(z => !z.dead); stepMarks(this, dt); stepPalms(this, dt);
    for (const t of this.texts) t.t += dt; this.texts = this.texts.filter(t => t.t < 1);
    for (const q of this.glows) { q.t += dt; this.view.lamp(q.x, q.z, q.r, q.c, q.k * Math.max(0, 1 - q.t / q.life)); } this.glows = this.glows.filter(q => q.t < q.life);
  },
};
// 小兵起手便记了整招冷却，硬直时又停表。普攻打断尚未出手的近身招时，
// 等一段前摇就可重试，重试仍要完整蓄势。
function retryMelee(f, o) {
  const a = f.act;
  if (!o.normal || !a || a.t >= a.wind || f.boss || f.armor || f.elite || f.practice) return;
  if (a.m.t !== 'slash' && a.m.t !== 'combo') return;
  const i = f.moves.indexOf(a.m);
  if (f.cds[i] > a.wind) f.cds[i] = a.wind;
}

const FREE = { take: 1, hold: 1, yield: true };
/** 首领各有各的下盘，小兵一律照常 */
export const grit = f => PACE.grit[f.grit] || FREE;
/** 打出破绽：停手，过后站稳一阵 */
function openUp(g, f, extra = 0) {
  const pace = PACE[f.boss ? 'boss' : 'foe'], t = (pace.stagger + extra) * grit(f).hold; f.stagger = t; f.steady = t + pace.steady; f.poiseV = f.poise; f.act = null;
  clash(g, f, f.impact?.dir ?? Math.atan2(f.z - g.player.z, f.x - g.player.x), 'break');
  g.audio.play('stagger', f); g.text(f.x, f.gy + 3.1, f.z, '破绽', { c: '#ffb13d', big: true });
}
/** 贴地剑弧 */
export const arc = (g, a, dir, r, color, o = {}) => g.fx.spawn({ type: T.SLASH, x: a.x + Math.cos(dir) * .25, y: a.gy + (o.y ?? 1.05) + (a.air || 0) * STRETCH, z: a.z + Math.sin(dir) * .25, w: r * 2.15, h: r * 2.15 * (o.flip ? -1 : 1), life: o.life || .24, rot: dir, color, zb: .38, fade: 'none', a: o.a ?? 1, add: o.add ?? .9 });
export { dist, angDiff };
