// 钓鱼小游戏窗口与酒肆烹鱼卖鱼窗口
import { FISH, FISH_DISHES } from '../data/fishing.js';
import { ATLAS } from '../data/maps.js';
import { FishingSession, ensureFish, sellFish, fishForDish, cookFishDish } from '../game/fishing.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

/** 打开水边垂钓界面：等漂 → 提竿 → 按住/松开控张力收线 */
export function openFishing(ui, spot, fishOverride) {
  const g = ui.G;
  const sess = g.fishing = new FishingSession(g, spot, fishOverride);
  const box = el(`
    <div class="fish-ui">
      <p class="dim">${ATLAS[spot.map][2]} · ${spot.name}</p>
      <div class="fish-pond">
        <div class="fish-bob"></div>
        <div class="fish-msg">${sess.note}</div>
      </div>
      <div class="fish-meters">
        <label><span>收线进度</span><div class="fbar"><i class="fprog"></i></div></label>
        <label><span>鱼丝张力</span><div class="fbar"><i class="ftens"></i></div></label>
      </div>
      <div class="fish-acts">
        <button class="fish-act">提竿 / 按住收线（空格或左键）</button>
        <button class="ghost fish-again" style="display:none">再抛一竿</button>
        <button class="ghost fish-leave">收竿离开</button>
      </div>
    </div>
  `);

  const bob = box.querySelector('.fish-bob');
  const msg = box.querySelector('.fish-msg');
  const prog = box.querySelector('.fprog');
  const tens = box.querySelector('.ftens');
  const actBtn = box.querySelector('.fish-act');
  const againBtn = box.querySelector('.fish-again');
  const leaveBtn = box.querySelector('.fish-leave');

  let holding = false, raf = 0, last = performance.now();

  const render = () => {
    msg.textContent = sess.note;
    bob.className = 'fish-bob ' + sess.phase + (sess.surging ? ' surge' : '');
    prog.style.width = `${Math.round(sess.progress)}%`;
    tens.style.width = `${Math.round(sess.tension)}%`;
    tens.classList.toggle('hot', sess.tension >= 72);
    if (sess.done) {
      actBtn.disabled = true;
      againBtn.style.display = '';
    }
  };

  const pressDown = () => {
    if (sess.done) return;
    if (sess.phase === 'bite' || sess.phase === 'wait') sess.hook();
    holding = true;
    render();
  };
  const pressUp = () => { holding = false; };

  const onKeyDown = e => {
    if (e.code === 'Space' || e.code === 'KeyF') { e.preventDefault(); if (!e.repeat) pressDown(); }
    if (e.code === 'Escape') { e.preventDefault(); cleanup(); ui.close(); }
  };
  const onKeyUp = e => {
    if (e.code === 'Space' || e.code === 'KeyF') pressUp();
  };

  actBtn.addEventListener('pointerdown', e => { e.preventDefault(); pressDown(); });
  addEventListener('pointerup', pressUp);
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);

  const cleanup = () => {
    cancelAnimationFrame(raf);
    removeEventListener('pointerup', pressUp);
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    if (g.fishing === sess) g.fishing = null;
  };

  leaveBtn.onclick = () => { cleanup(); ui.close(); };
  againBtn.onclick = () => { cleanup(); openFishing(ui, spot); };

  const w = ui.frame('垂钓', box, 'narrow');
  const closeBtn = w.querySelector('.x');
  closeBtn.onclick = () => { cleanup(); ui.close(); };
  w.onpointerdown = e => { if (e.target === w) { cleanup(); ui.close(); } };

  const loop = now => {
    if (!box.isConnected) { cleanup(); return; }
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (!location.hash.includes('manual')) sess.step(dt, holding);
    render();
    if (!sess.done) raf = requestAnimationFrame(loop);
  };
  render();
  raf = requestAnimationFrame(loop);
  return sess;
}

/** 酒肆烹鱼与卖鱼窗口 */
export function openFishKitchen(ui) {
  const g = ui.G, s = g.save, f = ensureFish(s);
  const box = el('<div class="fish-kitchen"></div>');
  const head = el(`<p class="dim">银两 ${s.silver}　食效同时只留一种，新菜会顶替旧菜。${f.meal && g.buffs.meal ? `当前：${FISH_DISHES[f.meal.id]?.name}（余 ${Math.ceil(g.buffs.meal.t)} 秒）` : ''}</p>`);
  box.append(head);

  box.append(el('<h3>烹鱼入菜</h3>'));
  for (const [id, d] of Object.entries(FISH_DISHES)) {
    const hasFish = !!fishForDish(s, id);
    const needLabel = d.rare ? '需任意珍稀鱼 1 尾' : `需${ATLAS[d.map][2]}鲜鱼 1 尾`;
    const c = el(`<div class="card"><div><b>${d.name}</b><p>${d.desc}　<span class="dim">${needLabel} · 加工费 ${d.cost} 两</span></p></div></div>`);
    const btn = el(`<button data-dish="${id}">${d.cost} 两烹食</button>`);
    btn.disabled = !hasFish || s.silver < d.cost;
    btn.onclick = () => { if (cookFishDish(g, id)) openFishKitchen(ui); };
    c.append(btn);
    box.append(c);
  }

  box.append(el('<h3>鱼篓出售</h3>'));
  const entries = Object.entries(f.bag).filter(([id, n]) => n > 0 && FISH[id]);
  if (!entries.length) {
    box.append(el('<p class="dim">鱼篓空空。去青溪镇、听竹林、回春谷或寒山雪岭水边按 F 下竿吧。</p>'));
  } else {
    const total = entries.reduce((sum, [id, n]) => sum + n * FISH[id].price, 0);
    const allBtn = el(`<button class="sell-all-fish">全部卖出（得 ${total} 两）</button>`);
    allBtn.onclick = () => { sellFish(g); openFishKitchen(ui); };
    box.append(allBtn);
    for (const [id, n] of entries) {
      const fish = FISH[id];
      const c = el(`<div class="card"><div><b>${fish.name} ×${n}${fish.rare ? '（珍稀）' : ''}</b><p>${fish.note}</p></div></div>`);
      const btn = el(`<button>卖出 ${n * fish.price} 两</button>`);
      btn.onclick = () => { sellFish(g, id); openFishKitchen(ui); };
      c.append(btn);
      box.append(c);
    }
  }
  ui.frame('酒肆鱼灶', box, 'narrow');
}
