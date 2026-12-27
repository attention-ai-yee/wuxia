import { cloudWin } from './cloud.js';
import { at } from '../engine/files.js';
import { posted, postBlock, ride as rideTo } from '../game/post.js';
import { pinZone } from '../game/directions.js';
import { ZONES, TRANSITS } from '../data/zones.js';
import { transitOpen, transitBlocked, transitTo } from '../game/zones.js';
import { REVIEW } from '../data/summit.js';
import { endReprise, reprisePoint } from '../game/reprise.js';
import { showReprise } from './reprise.js';
import { chooseHeart, chooseSchool } from './flow.js';
import { portrait } from './portrait.js';
import { notebook } from './notebook.js';
import { chooseLesson, ledger } from './aftergame.js';
import { EXTRA_SLOT } from '../game/legacy.js';
import { readSettings } from '../data/controls.js';
import { settings, help, refreshHints } from './settings.js';
// 窗口界面：标题、对话、行囊、武学、舆图、商店、设置
import { pharmacy, medicineBag } from './apothecary.js';
import { gearPanel, gearShop, forgeRows, tabs, useText } from './gear.js';
import { herbShop, grocerShop, materialBag, oreRows } from './materials.js';
import { canForge, payForge } from '../game/materials.js';
import { artsPanel } from './arts.js';
import { journal } from './journal.js';
import { openFishing, openFishKitchen, fishBagPanel } from './fishing.js';
import { totalFish } from '../game/fishing.js';
import { WEAPONS, JADES, reso } from '../data/arts.js';
import { training } from '../game/growth.js';
import { NPC, HERO, UNLOCK, good, bountyText, MAIN, END } from '../data/story.js';
import { FOES } from '../data/foes.js';
import { ATLAS } from '../data/maps.js';
import { mapPending } from '../game/atlas_info.js';
import { NEW, SAVE } from '../game/game.js';
import { weaponAtk } from '../game/gear.js';
import { A } from '../engine/assets.js';
import { hasIcon, iconHtml } from './icons.js';

const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const css = c => `rgb(${c.map(v => Math.min(255, v * 255 | 0)).join(',')})`;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* 无痕模式下不保存 */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* 同上 */ } } };
export { store };

export class UI {
  constructor(root, game, audio) { this.root = root; this.G = game; this.audio = audio; game.ui = this; this.title = true; this.reso = reso; this.bounty = bountyText; this.fadeEl = el('<div class="fade"></div>'); root.append(this.fadeEl); this.set = readSettings(store.get('jianyin25-set')); root.addEventListener('pointerover', e => { if (e.target.closest('button')) audio.play('hover'); }); root.addEventListener('click', e => { if (e.target.closest('button')) audio.play('click'); }); this.hintSel = 0; }
  get busy() { return !!this.win || !!this.dlg; }
  fade(on) { this.fadeEl.classList.toggle('on', on); }
  refreshHints() { refreshHints(this); if(this.G.guide.active) this.G.guide.render(true); }
  size() { this.root.style.fontSize='calc(clamp(13px, 1.75vh, 19px) * '+this.set.scale/100+')'; }
  applySet() { this.size(); const s = this.set; this.audio.vol = { music: s.music / 100, sfx: s.sfx / 100, amb: s.amb / 100 }; this.audio.setVol(); this.G.view.setQuality(s.q); store.set('jianyin25-set', JSON.stringify(s)); }
  close() { if (this.onClose) { const fn = this.onClose; this.onClose = null; fn(); } if(this.G.controls) {this.G.controls.capture=null;this.G.controls.reset(!!this.win || !!this.dlg || this.G.paused);} this.win?.remove(); this.win = null; this.kind = null; if (!this.dlg && !this.title) this.G.paused = false; }
  /** 同一扇窗口里做了操作：外壳不动，只换里面的内容，滚动位置照旧。整扇重开会闪一下 */
  refill(title, body, cls) {
    const w = this.win, tab = () => w.querySelector('.pref-tabs .on')?.textContent, roll = () => [...w.querySelectorAll('.body, .cols > div, .list')];
    if (!w?.isConnected || !w.querySelector('.x') || w.querySelector('h2').textContent !== title || w.firstChild.className !== `win ${cls}`) return false;
    const was = tab(), tops = roll().map(q => q.scrollTop);
    if (this.G.controls) { this.G.controls.capture = null; this.G.controls.reset(); }
    w.querySelector('.body').replaceChildren(...[].concat(body));
    const same = tab() === was; roll().forEach((q, i) => { q.scrollTop = same ? tops[i] || 0 : 0; });
    w.querySelector('.x').onclick = () => this.close(); w.onpointerdown = e => { if (e.target === w) this.close(); };
    return true;
  }
  frame(title, body, cls = '') { if (this.refill(title, body, cls)) return this.win; this.close(); this.G.paused = true; const w = this.win = el(`<div class="shade"><section class="win ${cls}"><header><h2>${title}</h2><button class="x" aria-label="关闭">✕</button></header><div class="body"></div></section></div>`); w.querySelector('.body').append(...[].concat(body)); w.querySelector('.x').onclick = () => this.close(); w.onpointerdown = e => { if (e.target === w) this.close(); }; this.root.append(w); return w; }
  hearts(id, school) { notebook(this, id, school); }
  reprise() { showReprise(this); }
  open(k) { if (this.G.rematch && k !== 'menu') return; if (this.G.arena?.choices.length || this.G.arena?.ask || this.dlg || this.title || this.G.player.hp <= 0) return; if (this.kind === k || k === 'bag' && (this.kind === 'gear' || this.kind === 'fishBag')) return this.close(); this.audio.play('page'); ({ notebook: () => notebook(this), journal: () => journal(this), bag: () => { this.gearSlot = 'weapon'; this.gear(); }, arts: () => this.arts(), map: () => this.atlas(), menu: () => this.menu() })[k](); this.kind = k; }

  // ---------- 标题 ----------
  showTitle() {
    this.G.guide.reset(); this.title = true; this.G.paused = true; this.close(); this.fade(false); const slots = [1, 2, 3, EXTRA_SLOT].map(i => { try { const s = JSON.parse(store.get('jianyin25-' + i)); return s?.v === SAVE ? s : null; } catch { return null; } }); const last = slots.map((s, i) => [s, i + 1]).filter(a => a[0]).sort((a, b) => b[0].when - a[0].when)[0];
    this.tEl?.remove(); const t = this.tEl = el(`<div class="title"><div class="ink"></div><div class="name"><h1><span>剑</span><span>隐</span><span>千</span><span>山</span></h1></div><nav></nav><p class="ver">2.5D · 即时战斗</p></div>`), nav = t.querySelector('nav'); const btn = (s, f, sub) => { const b = el(`<button>${s}${sub ? `<small>${sub}</small>` : ''}</button>`); b.onclick = async () => { await this.audio.init(); this.audio.play('click'); f(); }; nav.append(b); };
    if (last) btn('继续江湖', () => this.begin(last[0], last[1]), `${ATLAS[last[0].map][2]}　第 ${last[0].lv} 重`);
    btn('新的旅程', () => { const f = slots.slice(0,3).findIndex(s => !s); if (f >= 0) this.begin(NEW(), f + 1, true); else this.slotsWin(slots.slice(0,3), true); }); if (last) btn('行迹', () => this.slotsWin(slots[3]?slots:slots.slice(0,3))); btn('设置', () => this.settings()); if (this.cloud?.on) btn('云存档', () => cloudWin(this)); this.root.append(t); this.refreshHints();
  }
  begin(save, slot, fresh) { this.close(); this.fade(true); setTimeout(() => { this.tEl?.remove(); this.tEl = null; this.title = false; this.G.start({ ...NEW(), ...save }, slot); this.fade(false); if (fresh) { this.G.cine = true; this.dialogue([{ who: '', say: '师父陆长风，三个月前说去沽酒，再没有回来。' }, { who: '', say: '山门里只剩一把扫帚、一套罗汉拳，和一封写了「莫寻」的信。' }, { who: '', say: '信纸折得很齐，字却抖得厉害，不像他平日的笔迹。' }, { who: '', say: '你往山下走了三天，打听到最后一个见过他的人，在青溪镇开酒肆。' }, { who: 'me', say: '不寻，还算什么徒弟。' }], null, () => { this.G.cine = false; if(!this.G.save.cycle)this.G.guide.begin(); }); } }, 450); }
  slotsWin(slots, over) { const b = slots.map((s, i) => { const d = el(`<div class="slot"><b>行迹 ${i + 1}${s?.cycle ? " · 再入江湖" : ""}</b><span>${s ? `${ATLAS[s.map][2]}　第 ${s.lv} 重　${MAIN[s.main]?.title || '江湖自在'}　${Math.floor(s.time / 60)} 分钟` : '空'}</span></div>`); if (s) { const go = el(`<button>${over ? '覆盖此行迹' : '读取'}</button>`); go.onclick = () => over ? this.begin(NEW(), i + 1, true) : this.begin(s, i + 1); d.append(go); if (!over) { const x = el('<button class="ghost">删除</button>'); x.onclick = () => { if (x.dataset.s) { store.del('jianyin25-' + (i + 1)); this.close(); this.showTitle(); } else { x.dataset.s = 1; x.textContent = '确定删除？'; } }; d.append(x); } } else if (!over) { const n = el('<button>新的旅程</button>'); n.onclick = () => this.begin(NEW(), i + 1, true); d.append(n); } return d; }); this.frame(over ? '三处行迹已满，选一处覆盖' : '行迹', b, 'narrow'); }
  help() { help(this); }

  // ---------- 对话 ----------
  face(who, enemy=false) { const n = who === 'me' ? { sheet: 'hero', name: HERO } : (!enemy && NPC[who]) || (FOES[who] && { sheet: FOES[who].sheet, dye: FOES[who].dye, name: FOES[who].name.split('·').pop().trim() }); if (!n) return null; return { c: portrait(who === 'me' ? 'me' : n.sheet, n.dye), n }; }
  dialogue(pages, choices, done) {
    this.close(); this.dlg?.remove(); this.G.paused = true; const d = this.dlg = el('<div class="dlg"><div class="pt"></div><div class="box"><b></b><p></p><div class="ch"></div><i>继续</i></div></div>'); this.root.append(d); let i = -1, tm, full = ''; const p = d.querySelector('p');
    const fin = () => { clearInterval(tm); d.remove(); this.dlg = null; this.dlgNext = null; this.G.paused = false; done?.(); };
    const next = () => { if (p.textContent.length < full.length) { clearInterval(tm); p.textContent = full; after(); return; } if (i >= pages.length - 1) { if (!choices) fin(); return; } i++; const g = pages[i], f = this.face(g.who); d.classList.toggle('me', g.who === 'me'); d.classList.toggle('narr', !f); d.querySelector('b').textContent = f?.n.name || ''; const pt = d.querySelector('.pt'); if (this.lastFace !== g.who || !pt.firstChild) { pt.replaceChildren(...(f ? [f.c] : [])); this.lastFace = g.who; } full = g.say; p.textContent = ''; clearInterval(tm); tm = setInterval(() => { p.textContent = full.slice(0, p.textContent.length + 1); if (p.textContent.length >= full.length) { clearInterval(tm); after(); } }, 26); };
    const after = () => { if (i === pages.length - 1 && choices && !d.querySelector('.ch button')) { d.classList.add('hasch'); for (const [t, fn] of choices) { const b = el(`<button>${t}</button>`); b.onclick = e => { e.stopPropagation(); choices = null; fin(); fn?.(); }; d.querySelector('.ch').append(b); } } };
    d.onclick = next; this.dlgNext = next; next(); this.refreshHints();
  }
  scroll(kind, name, glyph, desc, foot) { this.sq ||= []; this.sq.push([kind, name, glyph, desc, foot]); if (this.sq.length === 1) this._scroll(); }
  _scroll() { const a = this.sq[0]; if (!a) return; const s = el(`<div class="scroll"><div class="g">${hasIcon(a[2]) ? iconHtml(a[2]) : a[2]}</div><div><small>${a[0]}</small><h3>${a[1]}</h3><p>${a[3]}</p><p class="f">${a[4] || ''}</p></div></div>`); this.root.append(s); setTimeout(() => s.classList.add('out'), 4200); setTimeout(() => { s.remove(); this.sq.shift(); this._scroll(); }, 4700); }
  death() { this.dlg?.remove(); this.dlg = null; this.frame('力竭', el('<div class="center"><p>江湖路远，胜负寻常。</p><p class="dim">'+(this.G.arena?'本次心得散去。回到台下，保留战绩。':'会从本处入口醒来，遗失少许银两。')+'</p></div>'), 'narrow'); this.win.querySelector('.x').remove(); this.win.onpointerdown = null; const b = el('<button class="big">再起</button>'); b.onclick = () => { this.close(); this.fade(true); setTimeout(() => { this.G.revive(); this.fade(false); }, 420); }; const center = this.win.querySelector('.center');
    const q = this.G.kit?.review;
    if (q && !this.G.arena) {
      const detail = document.createElement('div');
      detail.className = 'review-notes';
      const title = document.createElement('b'), line = document.createElement('p');
      title.textContent = q.name + '　' + q.level + ' 重';
      line.textContent = '气血最低剩 ' + q.hp + '%　拆招 ' + q.n + ' / ' + REVIEW.points.length +
        (q.xp ? '　历练 +' + q.xp : '');
      detail.append(title, line, document.createTextNode(REVIEW.notes[q.kind]));
      center.append(detail);
    }
    center.append(b);
  }
  ending() { const s = this.G.save; this.frame('剑隐千山', el(`<div class="center end"><p>寒山的雪停了。</p><p>${s.flags.homeEnd ? '酒肆后院多了个洗碗的老头，总把碟子打碎。沈行舟背剑出门时，他在门口站了很久。' : '沈行舟在酒肆坐到天亮，把半块玉放回柜上，背剑出门。'}</p><p>${s.flags.spare ? '朔北的城墙上，重新挂起了六十三块腰牌。' : '赤沙寨的腰牌收进了县衙的库房，少了一块。'}</p><p class="dim">第 ${s.lv} 重　习得武学 ${Object.keys(s.skills).length} 门、内功 ${Object.keys(s.inners).length} 门　历时 ${Math.floor(s.time / 60)} 分钟</p><p class="dim">江湖仍可行走。行囊中可查战绩，另存新程，再入江湖。</p></div>`), 'narrow'); this.G.audio.music('valley'); }

  // ---------- 行囊 ----------
  pharmacy() { pharmacy(this); }
  openFishing(spot, ov) { return openFishing(this, spot, ov); }
  openFishKitchen() { openFishKitchen(this); }
  fishBag() { fishBagPanel(this); }
  lessons(ids) { chooseLesson(this,ids); }
  school(ask) { (ask === 'school' ? chooseSchool : chooseHeart)(this); }
  gear() { gearPanel(this); }
  gearShop() { gearShop(this); }
  bag() {
    const G = this.G, s = G.save, st = G.stats, b = el('<div class="cols"><div class="l"></div><div class="r"></div></div>'), l = b.firstChild, r = b.lastChild;
    l.append(el(`<div class="stat"><h3>沈行舟</h3><dl><dt>境界</dt><dd>第 ${s.lv} 重</dd><dt>气血</dt><dd>${Math.ceil(G.player.hp)} / ${st.maxHp}</dd><dt>内力</dt><dd>${Math.floor(G.player.qi)} / ${st.maxQi}</dd><dt>攻击</dt><dd>${st.atk.toFixed(0)}</dd><dt>会心</dt><dd>${(st.crit * 100).toFixed(0)}%</dd><dt>减伤</dt><dd>${(st.def * 100).toFixed(0)}%</dd><dt>银两</dt><dd>${s.silver}</dd><dt>药材</dt><dd>${s.herbs}</dd><dt>兵器</dt><dd>${Object.keys(s.weapons).filter(k => k !== 'fist').length} 件</dd><dt>鱼篓</dt><dd>${totalFish(s)} 尾</dd></dl></div>`));
    ledger(this,l);
    medicineBag(this,r);
    materialBag(this,r);
    const box = el('<div></div>'); box.append(tabs(this, 'bag'), b); this.frame('行囊', box, 'wide');
  }
  redo(k) { this[k](); this.kind = k; }
  card(glyph, col, name, desc, on) { return el(`<div class="card ${on ? 'on' : ''}">${hasIcon(glyph) ? iconHtml(glyph) : `<span class="gl" style="--c:${css(col)}">${glyph}</span>`}<div><b>${name}</b><p>${desc}</p></div></div>`); }
  // ---------- 武学 ----------
  arts() { artsPanel(this); }
  up(kind, k) {
    const G = this.G, { max, cost, need, ready } = training(G, kind, k);
    const q = el('<button class="ghost"></button>');
    q.disabled = !ready;
    q.textContent = max ? '圆满' : need > G.save.lv ? `需 ${need} 重 · ${cost} 修为` :
      G.save.sp < cost ? `需 ${cost} 修为` : `提升（${cost} 修为）`;
    q.onclick = () => { if (G.upgrade(kind, k)) this.redo('arts'); };
    return q;
  }
  // ---------- 舆图 ----------
  /** ride 为真时是在驿站选去处；平时按键打开只能看 */
  atlas(ride = false) {
    const G = this.G, s = G.save, b = el(`<div class="atlas"><img src="${at('assets/ui/map.webp')}" alt=""></div>`), m = MAIN[s.main], safe = !G.guide.active && !G.foes.some(f => f.aggro && !f.dead) && !G.arena && !G.escort && !G.rematch;
    for (const k in ATLAS) {
      const [x, y, n] = ATLAS[k], open = s.main >= UNLOCK[k], here = G.map.id === k;
      const pend = mapPending(G, k), tags = [];
      if (pend.side) tags.push(`支线 ${pend.side}`);
      if (pend.camp) tags.push(`营地 ${pend.camp}`);
      if (pend.guard) tags.push(`强敌 ${pend.guard}`);
      if (pend.chest) tags.push(`木匣 ${pend.chest}`);
      const meta = tags.length ? tags.join(' · ') : '已清';
      const q = el(`<button class="pin ${here ? 'here' : ''} ${m?.map === k ? 'goal' : ''}" data-map="${k}" style="left:${x}%;top:${y}%" ${ride && open && safe && !postBlock(G, k) ? '' : 'disabled'}>${n}<small>${here ? '身在此处' : !open ? '谢孤鸿把守' : posted(s, k) ? '驿站已通' : '驿站未到'}</small><span class="pin-meta">${meta}</span></button>`);
      q.onclick = () => { this.close(); ride && rideTo(G, k); };
      b.append(q);
    }
    const zones = ZONES[G.map.id] || [], trs = TRANSITS[G.map.id] || [];
    if (zones.length || trs.length) {
      const bar = el('<div class="atlas-local"></div>');
      const zBox = el('<div class="al-zones"><span class="al-lbl">本图片区 · 点选指路</span></div>');
      const point = reprisePoint(G);
      for (const z of point ? [...zones, point] : zones) {
        const here = G.mapZone?.id === z.id, pinned = G.pin?.id === z.id;
        const person = z.guide && G.npcs.find(n => n.talk === z.guide);
        const title = person ? '引路人 · ' + person.name : (here ? '身在此处' : '在小地图标出路线');
        const btn = el('<button class="al-tag' + (here ? ' on' : '') + '" data-zone="' + z.id +
          '" aria-pressed="' + pinned + '" title="' + (pinned ? '再选一次收起路标' : title) + '">' + z.name + '</button>');
        btn.onclick = () => { this.close(); pinZone(G, z); };
        zBox.append(btn);
      }
      const tBox = el('<div class="al-trans"><span class="al-lbl">区内中转</span></div>');
      const canJump = !transitBlocked(G) && (G.map.safe || trs.some(t => Math.hypot(G.player.x - t.x, G.player.z - t.z) <= 6));
      for (const t of trs) {
        const open = transitOpen(G, t), near = Math.hypot(G.player.x - t.x, G.player.z - t.z) <= 3.5;
        const bt = el(`<button class="al-btn ${open ? 'open' : ''} ${near ? 'here' : ''}" data-transit="${t.id}" ${canJump && open && !near ? '' : 'disabled'}>${t.name}<small>${near ? '身在此处' : open ? '已通' : '未到'}</small></button>`);
        bt.onclick = () => { this.close(); transitTo(G, t); };
        tBox.append(bt);
      }
      bar.append(zBox, tBox);
      b.append(bar);
    }
    this.frame(ride ? '驿站 · 去哪里' : '舆图　远行请到驿站找驿夫', b, 'map'); this.kind = 'map';
  }
  // ---------- 商店与锻造 ----------
  shop(title, list) { const G = this.G, s = G.save, b = el('<div class="list"></div>'); b.append(el(`<p class="dim">银两 ${s.silver}</p>`)); for (const id of list) { const d = good(id), own = d.own?.(G), c = this.card(d.kind || (id.startsWith('note') ? 'book' : id === 'wine' ? 'wine' : JADES[id] ? 'jade' : 'med_' + id.replace('5', '')), [.8, .7, .5], d.name, `${d.sub ? d.sub + '　' : ''}${d.desc}`), q = el(`<button ${own || s.silver < d.price ? 'disabled' : ''}>${own ? '已有' : d.price + ' 两'}</button>`); q.onclick = () => { s.silver -= d.price; this.audio.play('coins'); if (!d.own) G.toast('买下 ' + d.name); d.buy(G); G.persist(true); this.shop(title, list); }; c.append(q); b.append(c); } this.frame(title, b, 'narrow'); }
  forge() { const G = this.G, s = G.save, b = el('<div class="list"></div>'); b.append(el(`<p class="dim">银两 ${s.silver}　兵器每锻一次攻击提升约一成，护具提升半成，最高 +9。</p>`)); for (const k in s.weapons) { if (k === 'fist') continue; const w = WEAPONS[k], n = s.weapons[k], cost = Math.round((40 + w.atk * 6) * (1 + n * .7)), c = this.card(w.kind, [.9, .6, .4], `${w.name} +${n}`, `攻击 +${weaponAtk(w, n)}${n < 9 ? ` → +${weaponAtk(w, n + 1)}` : ''}${n < 9 ? '<br>用料　' + useText(s, 'weapon', n) : ''}`), q = el(`<button ${n >= 9 || s.silver < cost || !canForge(s, 'weapon', n) ? 'disabled' : ''}>${n >= 9 ? '已至极' : cost + ' 两'}</button>`); q.onclick = () => { if (!payForge(s, 'weapon', n)) return; s.silver -= cost; s.weapons[k]++; G.calc(); this.audio.play('forge'); this.forge(); }; c.append(q); b.append(c); } forgeRows(this, b); if (b.children.length < 2) b.append(el('<p>身上没有可锻的东西。</p>')); oreRows(this, b); this.frame('锻造', b, 'narrow'); }
  herbShop() { herbShop(this); }
  grocerShop() { grocerShop(this); }
  // ---------- 菜单 ----------
  menu() { const b = el('<div class="menu"></div>'), add = (t, f) => { const q = el(`<button>${t}</button>`); q.onclick = f; b.append(q); }; add('继续', () => this.close()); if(this.G.guide.active) add('跳过练习',()=>{this.close();this.G.guide.finish(false);}); if(this.G.rematch) add('收招回身',()=>{ this.close(); endReprise(this.G); }); else if(this.G.arena) add('收剑离台',()=>{this.close();this.G.school.leave();}); else if(!this.G.escort && !this.G.quests.duel) add('存档', () => { this.G.persist(); this.close(); }); if (!this.G.rematch) { add('任务簿', () => this.open('journal')); add('见闻录', () => this.open('notebook')); } add('操作说明', () => this.help()); add('设置', () => this.settings()); add('回到标题', () => { if(this.G.arena)this.G.school.leave(); if(this.G.rematch)endReprise(this.G); this.G.persist(true); this.audio.music(null); this.audio.ambient(null); this.showTitle(); }); this.frame('歇脚', b, 'narrow'); }
  settings() { settings(this); }
  applySet2() { this.size(); this.refreshHints(); const s = this.set; this.audio.vol = { music: s.music / 100, sfx: s.sfx / 100, amb: s.amb / 100 }; this.audio.setVol(); store.set('jianyin25-set', JSON.stringify(s)); }
}
void END;
