// 行囊里的药材、锻材清单，铁匠铺、药铺和杂货摊里的买料
import { HERBS, ORES, ORE_SHOP, SMELT } from '../data/materials.js';
import { campPrice } from '../game/realm.js';
import { REMEDIES, readyRecipe } from '../data/medicine.js';
import { GROCER_STOCK } from '../data/town.js';
import { addHerb, addOre, herbOf, lacking, loose, oreOf, smelt } from '../game/materials.js';
import { iconHtml } from './icons.js';

const title = t => { const h = document.createElement('h3'); h.textContent = t; return h; };
const button = (t, off, fn) => { const b = document.createElement('button'); b.textContent = t; b.disabled = off; b.onclick = fn; return b; };

export function materialBag(ui, box) {
  const s = ui.G.save, ores = Object.keys(ORES).filter(id => oreOf(s, id));
  box.append(title('药材（按可炼之药）'));
  const groups = document.createElement('div');
  groups.className = 'herb-groups';
  for (const [rid, m] of Object.entries(REMEDIES)) {
    const unlocked = readyRecipe(s, rid), gap = lacking(s, m.need);
    const gEl = document.createElement('div');
    gEl.className = 'herb-group' + (unlocked && !gap ? ' ready' : !unlocked ? ' locked' : '');
    gEl.dataset.remedy = rid;
    const head = document.createElement('div');
    head.className = 'hg-head';
    head.innerHTML = `${iconHtml('med_' + rid)}<b>${m.name}</b><span class="hg-state">${!unlocked ? '未得方' : gap ? `缺 ${gap} 味` : '可炼'}</span>`;
    const list = document.createElement('div');
    list.className = 'hg-need';
    for (const [hid, need] of Object.entries(m.need)) {
      const have = herbOf(s, hid), ok = have >= need;
      const chip = document.createElement('span');
      chip.className = 'hg-chip ' + (ok ? 'ok' : 'miss');
      chip.dataset.herb = hid;
      chip.textContent = ok ? `${HERBS[hid].name} ${have}/${need}` : `${HERBS[hid].name} 缺 ${need - have}`;
      list.append(chip);
    }
    gEl.append(head, list);
    groups.append(gEl);
  }
  box.append(groups);
  const wild = loose(s), snow = herbOf(s, 'xuelian');
  if (wild || snow) {
    const extra = [];
    if (snow) extra.push(`雪莲 ×${snow}`);
    if (wild) extra.push(`寻常草药 ×${wild}`);
    const note = document.createElement('p');
    note.className = 'dim';
    note.textContent = `通用替补（可抵任意一味）：${extra.join('　')}`;
    box.append(note);
  }
  if (ores.length) box.append(title('锻材'));
  for (const id of ores) box.append(ui.card('ore_' + id, 0, `${ORES[id].name} ×${oreOf(s, id)}`, ORES[id].note));
}

/** 药铺买药材 */
export function herbShop(ui) {
  const g = ui.G, s = g.save, b = document.createElement('div'); b.className = 'list';
  const p = document.createElement('p'); p.className = 'dim'; p.textContent = `银两 ${s.silver}`; b.append(p);
  for (const [id, h] of Object.entries(HERBS)) {
    if (h.rare) continue;
    const c = ui.card('herb_' + id, 0, `${h.name}　有 ${herbOf(s, id)}`, h.note), cost = Math.round(h.price * 1.5 * campPrice(s, 'herb'));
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
    const o = ORES[id], cost = Math.round(o.price * campPrice(s, 'ore')), q = ui.card('ore_' + id, 0, `${o.name}　有 ${oreOf(s, id)}`, o.note);
    q.append(button(cost + ' 两', s.silver < cost, () => { s.silver -= cost; addOre(s, id); ui.audio.play('coins'); again(); })); box.append(q);
  }
}

/** 西市杂货摊：卖锻材和药材，货单随主线进度扩充 */
export function grocerShop(ui) {
  const g = ui.G, s = g.save, b = document.createElement('div'); b.className = 'list';
  const disc = ['yes', 'paid'].includes(s.enc?.chain?.peddler_saved) ? .9 : 1;
  const p = document.createElement('p'); p.className = 'dim'; p.textContent = `银两 ${s.silver}　货随江湖行踪增补${disc < 1 ? '（货郎谢恩九折）' : ''}`; b.append(p);
  const ores = GROCER_STOCK.filter(([kind, , gate]) => kind === 'ore' && s.main >= gate);
  const herbs = GROCER_STOCK.filter(([kind, , gate]) => kind === 'herb' && s.main >= gate);
  if (ores.length) b.append(title('锻材'));
  for (const [, id] of ores) {
    const o = ORES[id], cost = Math.max(1, Math.round(o.price * disc * campPrice(s, 'ore'))), c = ui.card('ore_' + id, 0, `${o.name}　有 ${oreOf(s, id)}`, o.note);
    c.append(button(cost + ' 两', s.silver < cost, () => {
      s.silver -= cost; addOre(s, id); ui.audio.play('coins'); g.persist(true); grocerShop(ui);
    }));
    b.append(c);
  }
  if (herbs.length) b.append(title('药材'));
  for (const [, id] of herbs) {
    const h = HERBS[id], cost = Math.max(1, Math.round(h.price * 1.4 * disc * campPrice(s, 'herb'))), c = ui.card('herb_' + id, 0, `${h.name}　有 ${herbOf(s, id)}`, h.note);
    c.append(button(cost + ' 两', s.silver < cost, () => {
      s.silver -= cost; addHerb(s, id); ui.audio.play('coins'); g.persist(true); grocerShop(ui);
    }));
    b.append(c);
  }
  ui.frame('杂货摊', b, 'narrow');
}
