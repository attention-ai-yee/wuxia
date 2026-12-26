// 行囊里的药材、锻材清单，铁匠铺、药铺和杂货摊里的买料
import { HERBS, ORES, ORE_SHOP, SMELT } from '../data/materials.js';
import { GROCER_STOCK } from '../data/town.js';
import { addHerb, addOre, herbOf, loose, oreOf, smelt } from '../game/materials.js';

const title = t => { const h = document.createElement('h3'); h.textContent = t; return h; };
const button = (t, off, fn) => { const b = document.createElement('button'); b.textContent = t; b.disabled = off; b.onclick = fn; return b; };

export function materialBag(ui, box) {
  const s = ui.G.save, herbs = Object.keys(HERBS).filter(id => herbOf(s, id)), ores = Object.keys(ORES).filter(id => oreOf(s, id));
  if (herbs.length || loose(s)) box.append(title('药材'));
  for (const id of herbs) box.append(ui.card('herb_' + id, 0, `${HERBS[id].name} ×${herbOf(s, id)}`, HERBS[id].note));
  if (loose(s)) box.append(ui.card('med_clear', 0, `寻常草药 ×${loose(s)}`, '认不出名目的草药，能抵任意一味。'));
  if (ores.length) box.append(title('锻材'));
  for (const id of ores) box.append(ui.card('ore_' + id, 0, `${ORES[id].name} ×${oreOf(s, id)}`, ORES[id].note));
}

/** 药铺买药材 */
export function herbShop(ui) {
  const g = ui.G, s = g.save, b = document.createElement('div'); b.className = 'list';
  const p = document.createElement('p'); p.className = 'dim'; p.textContent = `银两 ${s.silver}`; b.append(p);
  for (const [id, h] of Object.entries(HERBS)) {
    if (h.rare) continue;
    const c = ui.card('herb_' + id, 0, `${h.name}　有 ${herbOf(s, id)}`, h.note), cost = Math.round(h.price * 1.5);
    c.append(button(cost + ' 两', s.silver < cost, () => { s.silver -= cost; addHerb(s, id); ui.audio.play('coins'); g.persist(true); herbShop(ui); })); b.append(c);
  }
  ui.frame('药材', b, 'narrow');
}

/** 铁匠铺里炼团钢、买料，接在锻造清单后面 */
export function oreRows(ui, box) {
  const g = ui.G, s = g.save, again = () => { g.persist(true); ui.forge(); };
  box.append(title('炼钢与买料'));
  const c = ui.card('ore_' + SMELT.out, 0, `炼团钢　有 ${oreOf(s, SMELT.out)}`, `${ORES[SMELT.out].note}<br>${Object.entries(SMELT.need).map(([id, n]) => `${ORES[id].name} ${oreOf(s, id)}/${n}`).join('　')}`);
  c.append(button(SMELT.silver + ' 两', s.silver < SMELT.silver || Object.entries(SMELT.need).some(([id, n]) => oreOf(s, id) < n), () => { if (smelt(s)) { ui.audio.play('forge'); again(); } })); box.append(c);
  for (const [id, gate] of ORE_SHOP) {
    if (s.main < gate) continue;
    const o = ORES[id], q = ui.card('ore_' + id, 0, `${o.name}　有 ${oreOf(s, id)}`, o.note);
    q.append(button(o.price + ' 两', s.silver < o.price, () => { s.silver -= o.price; addOre(s, id); ui.audio.play('coins'); again(); })); box.append(q);
  }
}

/** 西市杂货摊：卖锻材和药材，货单随主线进度扩充 */
export function grocerShop(ui) {
  const g = ui.G, s = g.save, b = document.createElement('div'); b.className = 'list';
  const p = document.createElement('p'); p.className = 'dim'; p.textContent = `银两 ${s.silver}　货随江湖行踪增补`; b.append(p);
  const ores = GROCER_STOCK.filter(([kind, , gate]) => kind === 'ore' && s.main >= gate);
  const herbs = GROCER_STOCK.filter(([kind, , gate]) => kind === 'herb' && s.main >= gate);
  if (ores.length) b.append(title('锻材'));
  for (const [, id] of ores) {
    const o = ORES[id], c = ui.card('ore_' + id, 0, `${o.name}　有 ${oreOf(s, id)}`, o.note);
    c.append(button(o.price + ' 两', s.silver < o.price, () => {
      s.silver -= o.price; addOre(s, id); ui.audio.play('coins'); g.persist(true); grocerShop(ui);
    }));
    b.append(c);
  }
  if (herbs.length) b.append(title('药材'));
  for (const [, id] of herbs) {
    const h = HERBS[id], cost = Math.round(h.price * 1.4), c = ui.card('herb_' + id, 0, `${h.name}　有 ${herbOf(s, id)}`, h.note);
    c.append(button(cost + ' 两', s.silver < cost, () => {
      s.silver -= cost; addHerb(s, id); ui.audio.play('coins'); g.persist(true); grocerShop(ui);
    }));
    b.append(c);
  }
  ui.frame('杂货摊', b, 'narrow');
}
