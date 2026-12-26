import { notebook } from './notebook.js';
import { chooseLesson, ledger } from './aftergame.js';
import { EXTRA_SLOT } from '../game/legacy.js';
import { readSettings } from '../data/controls.js';
import { settings, help, refreshHints } from './settings.js';
// 窗口界面：标题、对话、行囊、武学、舆图、商店、设置
import { pharmacy, medicineBag } from './apothecary.js';
import { gearPanel, gearShop, forgeRows, tabs } from './gear.js';
import { journal } from './journal.js';
import { SKILLS, INNER, WEAPONS, JADES, RESO, SKILL_MAX, reso } from '../data/arts.js';
import { NPC, HERO, UNLOCK, DANGER, good, bountyText, MAIN, END } from '../data/story.js';
import { FOES } from '../data/foes.js';
import { ATLAS } from '../data/maps.js';
import { NEW } from '../game/game.js';
import { A } from '../engine/assets.js';
import { hasIcon, iconHtml } from './icons.js';

const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const css = c => `rgb(${c.map(v => Math.min(255, v * 255 | 0)).join(',')})`;
const TYPE = { fist: '拳掌', finger: '指法', sword: '剑法', saber: '刀法', hidden: '暗器', move: '身法', guard: '护体' };
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* 无痕模式下不保存 */ } }, del(k) { try { localStorage.removeItem(k); } catch { /* 同上 */ } } };
export { store };

export class UI {
  constructor(root, game, audio) { this.root = root; this.G = game; this.audio = audio; game.ui = this; this.title = true; this.reso = reso; this.bounty = bountyText; this.fadeEl = el('<div class="fade"></div>'); root.append(this.fadeEl); this.set = readSettings(store.get('jianyin25-set')); root.addEventListener('pointerover', e => { if (e.target.closest('button')) audio.play('hover'); }); root.addEventListener('click', e => { if (e.target.closest('button')) audio.play('click'); }); this.hintSel = 0; }
  get busy() { return !!this.win || !!this.dlg; }
  fade(on) { this.fadeEl.classList.toggle('on', on); }
  refreshHints() { refreshHints(this); if(this.G.guide.active) this.G.guide.render(true); }
  size() { this.root.style.fontSize='calc(clamp(13px, 1.75vh, 19px) * '+this.set.scale/100+')'; }
  applySet() { this.size(); const s = this.set; this.audio.vol = { music: s.music / 100, sfx: s.sfx / 100, amb: s.amb / 100 }; this.audio.setVol(); this.G.view.setQuality(s.q); store.set('jianyin25-set', JSON.stringify(s)); }
  close() { if(this.G.controls) {this.G.controls.capture=null;this.G.controls.reset();} this.win?.remove(); this.win = null; this.kind = null; if (!this.dlg && !this.title) this.G.paused = false; }
  frame(title, body, cls = '') { this.close(); this.G.paused = true; const w = this.win = el(`<div class="shade"><section class="win ${cls}"><header><h2>${title}</h2><button class="x" aria-label="关闭">✕</button></header><div class="body"></div></section></div>`); w.querySelector('.body').append(...[].concat(body)); w.querySelector('.x').onclick = () => this.close(); w.onpointerdown = e => { if (e.target === w) this.close(); }; this.root.append(w); return w; }
  open(k) { if (this.G.arena?.choices.length || this.dlg || this.title || this.G.player.hp <= 0) return; if (this.kind === k || k === 'bag' && this.kind === 'gear') return this.close(); this.audio.play('page'); ({ notebook: () => notebook(this), journal: () => journal(this), bag: () => this.gear(), arts: () => this.arts(), map: () => this.atlas(), menu: () => this.menu() })[k](); this.kind = k; }

  // ---------- 标题 ----------
  showTitle() {
    this.G.guide.reset(); this.title = true; this.G.paused = true; this.close(); this.fade(false); const slots = [1, 2, 3, EXTRA_SLOT].map(i => { try { return JSON.parse(store.get('jianyin25-' + i)); } catch { return null; } }); const last = slots.map((s, i) => [s, i + 1]).filter(a => a[0]).sort((a, b) => b[0].when - a[0].when)[0];
    this.tEl?.remove(); const t = this.tEl = el(`<div class="title"><div class="ink"></div><div class="name"><h1><span>剑</span><span>隐</span><span>千</span><span>山</span></h1></div><nav></nav><p class="ver">2.5D · 即时战斗</p></div>`), nav = t.querySelector('nav'); const btn = (s, f, sub) => { const b = el(`<button>${s}${sub ? `<small>${sub}</small>` : ''}</button>`); b.onclick = async () => { await this.audio.init(); this.audio.play('click'); f(); }; nav.append(b); };
    if (last) btn('继续江湖', () => this.begin(last[0], last[1]), `${ATLAS[last[0].map][2]}　第 ${last[0].lv} 重`);
    btn('新的旅程', () => { const f = slots.slice(0,3).findIndex(s => !s); if (f >= 0) this.begin(NEW(), f + 1, true); else this.slotsWin(slots.slice(0,3), true); }); if (last) btn('行迹', () => this.slotsWin(slots[3]?slots:slots.slice(0,3))); btn('设置', () => this.settings()); this.root.append(t); this.refreshHints();
  }
  begin(save, slot, fresh) { this.close(); this.fade(true); setTimeout(() => { this.tEl?.remove(); this.tEl = null; this.title = false; this.G.start({ ...NEW(), ...save }, slot); this.fade(false); if (fresh) { this.G.cine = true; this.dialogue([{ who: '', say: '师父陆长风，三个月前说去沽酒，再没有回来。' }, { who: '', say: '山门里只剩一把扫帚、一套罗汉拳，和一封写了「莫寻」的信。' }, { who: 'me', say: '不寻，还算什么徒弟。' }], null, () => { this.G.cine = false; if(!this.G.save.cycle)this.G.guide.begin(); }); } }, 450); }
  slotsWin(slots, over) { const b = slots.map((s, i) => { const d = el(`<div class="slot"><b>行迹 ${i + 1}${s?.cycle ? " · 再入江湖" : ""}</b><span>${s ? `${ATLAS[s.map][2]}　第 ${s.lv} 重　${MAIN[s.main]?.title || '江湖自在'}　${Math.floor(s.time / 60)} 分钟` : '空'}</span></div>`); if (s) { const go = el(`<button>${over ? '覆盖此行迹' : '读取'}</button>`); go.onclick = () => over ? this.begin(NEW(), i + 1, true) : this.begin(s, i + 1); d.append(go); if (!over) { const x = el('<button class="ghost">删除</button>'); x.onclick = () => { if (x.dataset.s) { store.del('jianyin25-' + (i + 1)); this.close(); this.showTitle(); } else { x.dataset.s = 1; x.textContent = '确定删除？'; } }; d.append(x); } } else if (!over) { const n = el('<button>新的旅程</button>'); n.onclick = () => this.begin(NEW(), i + 1, true); d.append(n); } return d; }); this.frame(over ? '三处行迹已满，选一处覆盖' : '行迹', b, 'narrow'); }
  help() { help(this); }

  // ---------- 对话 ----------
  face(who, enemy=false) { const n = who === 'me' ? { sheet: 'hero', name: HERO } : (!enemy && NPC[who]) || (FOES[who] && { sheet: FOES[who].sheet, dye: FOES[who].dye, name: FOES[who].name.split('·').pop().trim() }); if (!n) return null; const m = A.meta.char[n.sheet], im = A.tex[n.sheet].image, c = document.createElement('canvas'), cw = im.width / m.cols, ch = im.height / m.rows; c.width = 420; c.height = 520; const g = c.getContext('2d'); const fr = who === 'me' ? 15 : 0, col = fr % m.cols, row = Math.floor(fr / m.cols); g.save(); g.translate(0, 520); g.scale(1, -1); const sw = cw * .5, sh = sw * 520 / 420; g.imageSmoothingQuality = 'high'; g.drawImage(im, col * cw + cw * .25, im.height - (row + 1) * ch + ch - sh, sw, sh, 0, 0, 420, 520); g.restore(); if (n.dye) { const d = g.getImageData(0, 0, 420, 520), p = d.data, [r, gg, b, k] = n.dye; for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const mx = Math.max(p[i], p[i + 1], p[i + 2]) / 255, mn = Math.min(p[i], p[i + 1], p[i + 2]) / 255; const st = (a, b2, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b2 - a))); return t * t * (3 - 2 * t); }; const w = k ? st(.32, .16, (mx - mn) / Math.max(mx, .01)) * st(.22, .5, mx) * k : 1, q = k ? 1.12 : 1; p[i] *= 1 + (r * q - 1) * w; p[i + 1] *= 1 + (gg * q - 1) * w; p[i + 2] *= 1 + (b * q - 1) * w; } g.putImageData(d, 0, 0); } return { c, n }; }
  dialogue(pages, choices, done) {
    this.close(); this.dlg?.remove(); this.G.paused = true; const d = this.dlg = el('<div class="dlg"><div class="pt"></div><div class="box"><b></b><p></p><div class="ch"></div><i>继续</i></div></div>'); this.root.append(d); let i = -1, tm, full = ''; const p = d.querySelector('p');
    const fin = () => { clearInterval(tm); d.remove(); this.dlg = null; this.dlgNext = null; this.G.paused = false; done?.(); };
    const next = () => { if (p.textContent.length < full.length) { clearInterval(tm); p.textContent = full; after(); return; } if (i >= pages.length - 1) { if (!choices) fin(); return; } i++; const g = pages[i], f = this.face(g.who); d.classList.toggle('me', g.who === 'me'); d.classList.toggle('narr', !f); d.querySelector('b').textContent = f?.n.name || ''; const pt = d.querySelector('.pt'); if (this.lastFace !== g.who || !pt.firstChild) { pt.replaceChildren(...(f ? [f.c] : [])); this.lastFace = g.who; } full = g.say; p.textContent = ''; clearInterval(tm); tm = setInterval(() => { p.textContent = full.slice(0, p.textContent.length + 1); if (p.textContent.length >= full.length) { clearInterval(tm); after(); } }, 26); };
    const after = () => { if (i === pages.length - 1 && choices && !d.querySelector('.ch button')) { d.classList.add('hasch'); for (const [t, fn] of choices) { const b = el(`<button>${t}</button>`); b.onclick = e => { e.stopPropagation(); choices = null; fin(); fn?.(); }; d.querySelector('.ch').append(b); } } };
    d.onclick = next; this.dlgNext = next; next(); this.refreshHints();
  }
  scroll(kind, name, glyph, desc, foot) { this.sq ||= []; this.sq.push([kind, name, glyph, desc, foot]); if (this.sq.length === 1) this._scroll(); }
  _scroll() { const a = this.sq[0]; if (!a) return; const s = el(`<div class="scroll"><div class="g">${hasIcon(a[2]) ? iconHtml(a[2]) : a[2]}</div><div><small>${a[0]}</small><h3>${a[1]}</h3><p>${a[3]}</p><p class="f">${a[4] || ''}</p></div></div>`); this.root.append(s); setTimeout(() => s.classList.add('out'), 4200); setTimeout(() => { s.remove(); this.sq.shift(); this._scroll(); }, 4700); }
  death() { this.dlg?.remove(); this.dlg = null; this.frame('力竭', el('<div class="center"><p>江湖路远，胜负寻常。</p><p class="dim">'+(this.G.arena?'本次心得散去。回到台下，保留战绩。':'会从本处入口醒来，遗失少许银两。')+'</p></div>'), 'narrow'); this.win.querySelector('.x').remove(); this.win.onpointerdown = null; const b = el('<button class="big">再起</button>'); b.onclick = () => { this.close(); this.fade(true); setTimeout(() => { this.G.revive(); this.fade(false); }, 420); }; this.win.querySelector('.center').append(b); }
  ending() { const s = this.G.save; this.frame('剑隐千山', el(`<div class="center end"><p>寒山的雪停了。</p><p>沈行舟在酒肆坐到天亮，把半块玉放回柜上，背剑出门。</p><p class="dim">第 ${s.lv} 重　习得武学 ${Object.keys(s.skills).length} 门、内功 ${Object.keys(s.inners).length} 门　历时 ${Math.floor(s.time / 60)} 分钟</p><p class="dim">江湖仍可行走。行囊中可查战绩，另存新程，再入江湖。</p></div>`), 'narrow'); this.G.audio.music('valley'); }

  // ---------- 行囊 ----------
  pharmacy() { pharmacy(this); }
  lessons(ids) { chooseLesson(this,ids); }
  gear() { gearPanel(this); }
  gearShop() { gearShop(this); }
  bag() {
    const G = this.G, s = G.save, st = G.stats, b = el('<div class="cols"><div class="l"></div><div class="r"></div></div>'), l = b.firstChild, r = b.lastChild;
    l.append(el(`<div class="stat"><h3>沈行舟</h3><dl><dt>境界</dt><dd>第 ${s.lv} 重</dd><dt>气血</dt><dd>${Math.ceil(G.player.hp)} / ${st.maxHp}</dd><dt>内力</dt><dd>${Math.floor(G.player.qi)} / ${st.maxQi}</dd><dt>攻击</dt><dd>${st.atk.toFixed(0)}</dd><dt>会心</dt><dd>${(st.crit * 100).toFixed(0)}%</dd><dt>减伤</dt><dd>${(st.def * 100).toFixed(0)}%</dd><dt>银两</dt><dd>${s.silver}</dd><dt>草药</dt><dd>${s.herbs}</dd></dl></div>`));
    ledger(this,l);
    medicineBag(this,r);
    const box = el('<div></div>'); box.append(tabs(this, 'bag'), b); this.frame('行囊', box, 'wide');
  }
  redo(k) { const y = this.win?.querySelector('.r')?.scrollTop, y2 = this.win?.querySelector('.l')?.scrollTop; this[k](); this.kind = k; if (this.win.querySelector('.r')) { this.win.querySelector('.r').scrollTop = y; this.win.querySelector('.l').scrollTop = y2; } }
  card(glyph, col, name, desc, on) { return el(`<div class="card ${on ? 'on' : ''}">${hasIcon(glyph) ? iconHtml(glyph) : `<span class="gl" style="--c:${css(col)}">${glyph}</span>`}<div><b>${name}</b><p>${desc}</p></div></div>`); }
  // ---------- 武学 ----------
  arts() {
    const G = this.G, s = G.save, b = el(`<div><div class="bar"></div><div class="cols"><div class="l"><h3>内功</h3></div><div class="r"><h3>武学</h3></div></div></div>`), bar = b.querySelector('.bar'), l = b.querySelector('.l'), r = b.querySelector('.r'); this.sel ??= 0;
    s.slots.forEach((id, i) => { const d = SKILLS[id], q = el(`<button class="sl ${this.sel === i ? 'on' : ''}"><kbd data-hint="art${i + 1}">${this.G.controls.name("art"+(i+1))}</kbd>${d ? iconHtml(id) : '<span class="ic none"></span>'}${d?.name || '空'}</button>`); q.onclick = () => { this.sel = i; this.redo('arts'); }; bar.append(q); }); bar.append(el(`<p class="dim">先点选一格，再在右侧点「放入」。修为 <b>${s.sp}</b></p>`));
    if(G.guide.stage==='pair') bar.lastChild.textContent='点纯阳功旁的「运转」，再使一招罗汉拳。';
    for (const k in INNER) { const d = INNER[k], lv = s.inners[k], on = s.inner === k && G.guide.stage!=='pair'; if (!lv) continue; const c = this.card(k, d.color, `${d.name}　${lv} 层`, d.desc, on), rs = Object.keys(RESO).filter(q => q.startsWith(k + '+')); c.lastChild.append(el(`<p class="rs">共鸣：${rs.map(q => { const id = q.split('+')[1]; return `<span class="${s.skills[id] ? '' : 'no'}">${SKILLS[id].name}</span>`; }).join('、')}</p>`)); const bs = el('<div class="bs"></div>'), q = el(`<button ${on ? 'disabled' : ''}>${on ? '运转中' : '运转'}</button>`); q.onclick = () => { s.inner = k; G.calc(); this.audio.play('bell', null, { v: -5 }); if(!G.guide.pair(k))this.redo('arts'); }; bs.append(q, this.up('inner', k, lv)); c.append(bs); l.append(c); } const miss = Object.keys(INNER).filter(k => !s.inners[k]); if (miss.length) l.append(el(`<p class="dim">尚有 ${miss.length} 门内功未得。</p>`));
    for (const k in SKILLS) { const d = SKILLS[k], lv = s.skills[k]; if (!lv) { r.append(el(`<div class="card off">${iconHtml(k)}<div><b>${d.name}</b><p>${d.src ? '来历：' + d.src : ''}</p></div></div>`)); continue; } const rs = s.book.links[s.inner+'+'+k] && RESO[s.inner + '+' + k], c = this.card(k, d.color, `${d.name}　${lv} 层`, `<i>${TYPE[d.type]}${d.need ? (d.need === 'sword' ? '·需剑' : '·需刀') : ''}　内力 ${d.cost}　调息 ${d.cd} 息</i>${d.desc}`, s.slots.includes(k)); if (rs) c.querySelector('div').append(el(`<p class="rs hot">共鸣「${rs[0]}」：${rs[1]}</p>`)); const bs = el('<div class="bs"></div>'), q = el('<button>放入</button>'); q.onclick = () => { const o = s.slots.indexOf(k); if (o >= 0) s.slots[o] = s.slots[this.sel]; s.slots[this.sel] = k; this.redo('arts'); }; bs.append(q, this.up('skill', k, lv)); c.append(bs); r.append(c); } this.frame('武学', b, 'wide');
  }
  up(kind, k, lv) { const G = this.G, max = lv >= SKILL_MAX, q = el(`<button class="ghost" ${max || G.save.sp < lv ? 'disabled' : ''}>${max ? '圆满' : `提升（${lv} 修为）`}</button>`); q.onclick = () => { if (G.upgrade(kind, k)) this.redo('arts'); }; return q; }
  // ---------- 舆图 ----------
  atlas() { const G = this.G, s = G.save, b = el('<div class="atlas"><img src="assets/ui/map.webp" alt=""></div>'), m = MAIN[s.main], safe = !G.guide.active && !G.foes.some(f => f.aggro && !f.dead) && !G.arena && !G.escort; for (const k in ATLAS) { const [x, y, n] = ATLAS[k], open = s.main >= UNLOCK[k], here = G.map.id === k, q = el(`<button class="pin ${here ? 'here' : ''} ${m?.map === k ? 'goal' : ''}" style="left:${x}%;top:${y}%" ${open && safe && !here ? '' : 'disabled'}>${n}<small>${here ? '身在此处' : !open ? '谢孤鸿把守' : safe ? (DANGER[k] ? `前往　敌人约 ${DANGER[k]} 重` : '前往') : '战中不可行'}</small></button>`); q.onclick = () => { this.close(); const mp = { town: [-11, 2.5], grove: [-46, 2], valley: [-34, 22.5], fort: [-39, 6.5], temple: [0, 30], wudang: [-33, 19], snow: [-36, 22] }; G.travel(k, mp[k]); }; b.append(q); } this.frame('舆图', b, 'map'); }
  // ---------- 商店与锻造 ----------
  shop(title, list) { const G = this.G, s = G.save, b = el('<div class="list"></div>'); b.append(el(`<p class="dim">银两 ${s.silver}</p>`)); for (const id of list) { const d = good(id), own = d.own?.(G), c = this.card(d.kind || d.book || d.inner || (id === 'wine' ? 'wine' : 'med_pill'), [.8, .7, .5], d.name, `${d.sub ? d.sub + '　' : ''}${d.desc}`), q = el(`<button ${own || s.silver < d.price ? 'disabled' : ''}>${own ? '已有' : d.price + ' 两'}</button>`); q.onclick = () => { s.silver -= d.price; this.audio.play('coins'); if (!d.own) G.toast('买下 ' + d.name); d.buy(G); this.shop(title, list); }; c.append(q); b.append(c); } this.frame(title, b, 'narrow'); }
  forge() { const G = this.G, s = G.save, b = el('<div class="list"></div>'); b.append(el(`<p class="dim">银两 ${s.silver}　兵器每锻一次攻击提升一成二，护具提升八分，最高 +9。</p>`)); for (const k in s.weapons) { if (k === 'fist') continue; const w = WEAPONS[k], n = s.weapons[k], cost = Math.round((40 + w.atk * 6) * (1 + n * .7)), c = this.card(w.kind, [.9, .6, .4], `${w.name} +${n}`, `攻击 +${Math.round(w.atk * (1 + n * .12))} → +${Math.round(w.atk * (1 + (n + 1) * .12))}`), q = el(`<button ${n >= 9 || s.silver < cost ? 'disabled' : ''}>${n >= 9 ? '已至极' : cost + ' 两'}</button>`); q.onclick = () => { s.silver -= cost; s.weapons[k]++; G.calc(); this.audio.play('forge'); this.forge(); }; c.append(q); b.append(c); } forgeRows(this, b); if (b.children.length < 2) b.append(el('<p>身上没有可锻的东西。</p>')); this.frame('锻造', b, 'narrow'); }
  // ---------- 菜单 ----------
  menu() { const b = el('<div class="menu"></div>'), add = (t, f) => { const q = el(`<button>${t}</button>`); q.onclick = f; b.append(q); }; add('继续', () => this.close()); if(this.G.guide.active) add('跳过练习',()=>{this.close();this.G.guide.finish(false);}); if(this.G.arena) add('收剑离台',()=>{this.close();this.G.school.leave();}); else if(!this.G.escort && !this.G.quests.duel) add('存档', () => { this.G.persist(); this.close(); }); add('任务簿', () => this.open('journal')); add('见闻录', () => this.open('notebook')); add('操作说明', () => this.help()); add('设置', () => this.settings()); add('回到标题', () => { if(this.G.arena)this.G.school.leave(); this.G.persist(true); this.audio.music(null); this.audio.ambient(null); this.showTitle(); }); this.frame('歇脚', b, 'narrow'); }
  settings() { settings(this); }
  applySet2() { this.size(); this.refreshHints(); const s = this.set; this.audio.vol = { music: s.music / 100, sfx: s.sfx / 100, amb: s.amb / 100 }; this.audio.setVol(); store.set('jianyin25-set', JSON.stringify(s)); }
}
void END;
