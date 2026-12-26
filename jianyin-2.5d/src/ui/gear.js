// 装备窗口：左边是人和六个部位，右边是选中部位能换的东西
import { portrait } from './portrait.js';
import { SLOTS, TIERS, QUALITY, STAT_NAME, GEAR_RULE } from '../data/gear.js';
import { weaponAtk, base, gearStats, setBonus, wear, takeOff, wearBest, sellGear, price, forgeCost, forgeGear, makeGear, score } from '../game/gear.js';
import { WEAPONS, JADES, reachWord } from '../data/arts.js';
import { ORES, forgeNeed } from '../data/materials.js';
import { canForge, oreOf } from '../game/materials.js';
import { iconHtml } from './icons.js';
import { totalFish } from '../game/fishing.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const ALL = { weapon: '兵器', body: SLOTS.body, wrist: SLOTS.wrist, head: SLOTS.head, boots: SLOTS.boots, jade: '玉佩' };
const W_KIND = { sword: '剑', saber: '刀', bow: '弓', fist: '拳套' };
const show = (k, v) => STAT_NAME[k][1] ? (v * 100).toFixed(1).replace(/\.0$/, '') + '%' : String(Math.round(v * 10) / 10);
const list = v => Object.keys(STAT_NAME).filter(k => v[k]).map(k => `${STAT_NAME[k][0]} +${show(k, v[k])}`).join('　');
const title = it => `<span class="q${it.q}">${base(it).name}${it.plus ? ' +' + it.plus : ''}</span>`;
/** 与身上那件相比，涨的绿、跌的红 */
const versus = (it, now) => {
  const a = gearStats(it), b = now ? gearStats(now) : {};
  return Object.keys(STAT_NAME).map(k => [k, (a[k] || 0) - (b[k] || 0)]).filter(([k, d]) => Math.abs(d) > (STAT_NAME[k][1] ? .0005 : .05)).map(([k, d]) => `<span class="${d > 0 ? 'up' : 'down'}">${STAT_NAME[k][0]} ${d > 0 ? '+' : '−'}${show(k, Math.abs(d))}</span>`).join('　');
};
const card = (icon, name, desc, on) => el(`<div class="card ${on ? 'on' : ''}">${iconHtml(icon)}<div><b>${name}</b><p>${desc}</p></div></div>`);
const button = (text, fn, off) => { const b = el(`<button>${text}</button>`); b.disabled = !!off; b.onclick = fn; return b; };

export function tabs(ui, on) {
  const bar = el('<div class="pref-tabs"></div>'), fishN = totalFish(ui.G.save);
  const items = [['gear', '装备与兵器'], ['bag', '药品与材料'], ['fishBag', fishN ? `鱼篓（${fishN}）` : '鱼篓']];
  for (const [k, t] of items) {
    const b = button(t, () => { if (on === k) return; ui[k](); ui.kind = k; });
    b.className = on === k ? 'on' : 'ghost';
    bar.append(b);
  }
  return bar;
}


export function gearPanel(ui) {
  const G = ui.G, s = G.save, st = G.stats, slot = ui.gearSlot ??= 'weapon', again = () => ui.redo('gear');
  const b = el('<div><div class="cols gear"><div class="l"></div><div class="r"></div></div></div>'), l = b.querySelector('.l'), r = b.querySelector('.r'); b.prepend(tabs(ui, 'gear'));
  const wKeys = Object.keys(s.weapons).filter(k => k !== 'fist');
  const activeW = s.armed ? s.weapon : G.fistWeapon(), sheathed = !s.armed && s.weapon !== 'fist' && WEAPONS[s.weapon].kind !== 'fist';
  // 左：人像与六个部位
  const doll = el('<div class="doll"></div>'); doll.append(portrait('doll', G.player.dye));
  for (const k in ALL) {
    const w = WEAPONS[activeW], it = s.gear.on[k], j = JADES[s.jade];
    const cnt = k === 'weapon' ? wKeys.length : k === 'jade' ? s.jades.length : s.gear.bag.filter(q => q.slot === k).length;
    const wLabel = w.name + (s.weapons[activeW] ? ' +' + s.weapons[activeW] : '') + (sheathed ? '（未拔出）' : '');
    const [icon, name] = k === 'weapon' ? [w.kind, wLabel] : k === 'jade' ? [j && 'jade', j?.name] : [it && base(it).icon, it && title(it)];
    const q = el(`<button class="slot-${k} ${slot === k ? 'on' : ''}">${icon ? iconHtml(icon) : '<span class="ic none"></span>'}<small>${ALL[k]}${cnt ? ` · ${cnt}` : ''}</small><b>${name || '空'}</b></button>`); q.onclick = () => { ui.gearSlot = k; again(); }; doll.append(q);
  }
  l.append(doll, el(`<div class="sum"><span>攻击 <b>${st.atk.toFixed(0)}</b></span><span>气血 <b>${st.maxHp}</b></span><span>内力 <b>${st.maxQi}</b></span><span>减伤 <b>${(st.def * 100).toFixed(0)}%</b></span><span>会心 <b>${(st.crit * 100).toFixed(0)}%</b></span><span>身法 <b>${(st.speed / 5.1 * 100).toFixed(0)}%</b></span></div>`));
  const sets = setBonus(s); if (sets.length) l.append(el(`<div class="sets">${sets.map(q => `<p class="${q.on ? '' : 'no'}">${q.set}套（${Math.min(q.have, q.need)}/${q.need}）　${q.text}</p>`).join('')}</div>`));
  // 右：可换的东西
  const headText = slot === 'weapon' ? `兵器（共 ${wKeys.length} 件）` : ALL[slot];
  const bar = el(`<div class="pref-bar"><h3>${headText}</h3><span></span></div>`), rough = s.gear.bag.filter(q => q.q === 0);
  bar.append(button('换上最好的', () => { const n = wearBest(G); G.toast(n ? `换上 ${n} 件` : '身上已是最好的'); ui.audio.play(n ? 'draw' : 'deny'); again(); }));
  if (rough.length) bar.append(button(`卖掉凡品 ${rough.length} 件`, () => { sellGear(G, rough); again(); }));
  r.append(bar);
  if (slot === 'weapon') {
    const sorted = [...wKeys].sort((a, z) => {
      const aOn = (s.armed && s.weapon === a) || (!s.armed && G.fistWeapon() === a) ? 1 : 0;
      const zOn = (s.armed && s.weapon === z) || (!s.armed && G.fistWeapon() === z) ? 1 : 0;
      if (aOn !== zOn) return zOn - aOn;
      return weaponAtk(WEAPONS[z], s.weapons[z]) - weaponAtk(WEAPONS[a], s.weapons[a]);
    });
    for (const k of sorted) {
      const w = WEAPONS[k], n = s.weapons[k], isFist = w.kind === 'fist';
      const inUse = isFist ? (!s.armed && G.fistWeapon() === k) : (s.armed && s.weapon === k);
      const isSheathed = !isFist && !s.armed && s.weapon === k;
      const label = `${w.name}${n ? ` +${n}` : ''}　<i class="w-tag">${W_KIND[w.kind] || w.kind}</i>`;
      const desc = `攻击 +${weaponAtk(w, n)}　${reachWord(w)}　${w.desc}`;
      const c = card(w.kind, label, desc, inUse);
      if (isFist) {
        if (inUse) c.append(el('<em>空手生效中</em>'));
        else if (s.armed) c.append(button('改用空手', () => { s.armed = false; G.calc(); ui.audio.play('sheath'); again(); }));
        else c.append(el('<em>空手时生效</em>'));
      } else if (inUse) {
        const bs = el('<div class="bs"></div>');
        const sheathBtn = button('收起', () => { s.armed = false; G.calc(); ui.audio.play('sheath'); again(); });
        sheathBtn.className = 'ghost';
        bs.append(button('已佩', null, true), sheathBtn);
        c.append(bs);
      } else if (isSheathed) {
        c.append(button('拔出', () => { s.armed = true; G.calc(); ui.audio.play('draw'); again(); }));
      } else {
        c.append(button('佩带', () => { s.weapon = k; s.armed = true; G.calc(); ui.audio.play('draw'); again(); }));
      }
      r.append(c);
    }
    if (!wKeys.length) r.append(el('<p class="dim">眼下只有双拳。推进主线到镖局，或去铁匠铺、击败首领可得兵器。</p>'));
  } else if (slot === 'jade') for (const k of s.jades) {
    const on = s.jade === k, c = card('jade', JADES[k].name, JADES[k].desc, on); c.append(button(on ? '取下' : '佩戴', () => { s.jade = on ? null : k; G.calc(); again(); })); r.append(c);
  } else {
    const now = s.gear.on[slot], about = it => `<i>${QUALITY[it.q].name}　${TIERS[it.tier].name}${TIERS[it.tier].two ? '套' : ''}</i>${list(gearStats(it))}`;
    if (now) { const c = card(base(now).icon, title(now), about(now), true); c.append(button('脱下', () => { takeOff(G, slot); again(); })); r.append(c); }
    for (const it of s.gear.bag.filter(q => q.slot === slot).sort((a, z) => score(z) - score(a))) {
      const c = card(base(it).icon, title(it), about(it) + (now ? `<br>换上后　${versus(it, now) || '没有变化'}` : '')), bs = el('<div class="bs"></div>');
      bs.append(button('穿上', () => { wear(G, it); ui.audio.play('draw'); again(); }), button(`卖 ${price(it)} 两`, () => { sellGear(G, [it]); again(); })); bs.lastChild.className = 'ghost'; c.append(bs); r.append(c);
    }
  }
  if (slot !== 'weapon' && r.children.length < 2) r.append(el(`<p class="dim">还没有${ALL[slot]}。${slot === 'jade' ? '首领、木匣和镇上商铺里都有。' : '打败敌人、打开木匣会得到，铁匠铺也卖。精英和首领给的更好。'}</p>`));
  ui.frame('行囊', b, 'wide');
}

/** 铁匠铺的护具：按境界给一档，每次见面货色固定 */
export function gearShop(ui) {
  const G = ui.G, s = G.save, b = el('<div class="list"></div>'); let tier = 0; TIERS.forEach((t, i) => { if (s.lv >= t.lv && i < 4) tier = i; });
  b.append(el(`<p class="dim">银两 ${s.silver}　铁匠铺只有良品。更好的要靠自己去打。</p>`));
  for (const slot in SLOTS) {
    const it = { slot, tier, q: 1, plus: 0, lines: [] }, cost = Math.round((60 + tier * tier * 70) * (slot === 'body' ? 1.4 : 1)), now = s.gear.on[slot], c = card(base(it).icon, title(it), `${SLOTS[slot]}　${list(gearStats(it))}，另带一条随机词条<br>换上后　${versus(it, now) || '没有变化'}`);
    c.append(button(cost + ' 两', () => { s.silver -= cost; ui.audio.play('coins'); const got = makeGear(s, tier, 1, slot); s.gear.bag.push(got); G.toast(`买下「${base(got).name}」，按 ${G.controls.name('bag')} 换上`); gearShop(ui); }, s.silver < cost)); b.append(c);
  }
  ui.frame('护具', b, 'narrow');
}

/** 锻一次要的料，写成「熟铁 2/1」 */
export const useText = (s, kind, plus) => { const id = forgeNeed(kind, plus); return `${ORES[id].name} ${oreOf(s, id)}/1`; };

/** 锻造窗口里身上的护具 */
export function forgeRows(ui, box) {
  const G = ui.G;
  for (const it of Object.values(G.save.gear.on)) {
    const full = it.plus >= GEAR_RULE.max, cost = forgeCost(it), c = card(base(it).icon, title(it), full ? list(gearStats(it)) : `${list(gearStats(it))}<br>锻后　${versus({ ...it, plus: it.plus + 1 }, it)}<br>用料　${useText(G.save, 'gear', it.plus)}`);
    c.append(button(full ? '已至极' : cost + ' 两', () => { if (forgeGear(G, it)) { ui.audio.play('forge'); ui.forge(); } }, full || G.save.silver < cost || !canForge(G.save, 'gear', it.plus))); box.append(c);
  }
}
