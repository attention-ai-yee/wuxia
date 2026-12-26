// 钓鱼水墨画布界面、行囊鱼篓页签与酒肆烹鱼卖鱼窗口
import { FISH, FISH_DISHES, fishOfMap } from '../data/fishing.js';
import { ATLAS } from '../data/maps.js';
import { FishingSession, ensureFish, totalFish, sellFish, fishForDish, cookFishDish } from '../game/fishing.js';
import { tabs } from './gear.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

const LABEL = { wait: '等浮漂沉下', bite: '提竿！', caught: '再钓一竿', snapped: '再钓一竿', escaped: '再钓一竿' };
const WATER_MAPS = ['town', 'grove', 'valley', 'snow'];

const THEME = {
  town: {
    sky0: '#e9dfc6', sky1: '#d2d4bf', hill: '#8c9684',
    top: '#8bb0a6', mid: '#567f78', bot: '#314f4c',
    bank: '#6b5e4c', edge: '#b5a07f', leaf: '#b84b36', flake: 'leaf',
  },
  grove: {
    sky0: '#e1e5d3', sky1: '#bcccb7', hill: '#6e836e',
    top: '#7da594', mid: '#487061', bot: '#29453c',
    bank: '#5c5847', edge: '#9ca88c', leaf: '#4d7348', flake: 'bamboo',
  },
  valley: {
    sky0: '#efe2d3', sky1: '#d6d4c7', hill: '#859685',
    top: '#87b2b0', mid: '#4e8388', bot: '#2e5159',
    bank: '#6d5e4e', edge: '#bfaa8f', leaf: '#d98a96', flake: 'petal',
  },
  snow: {
    sky0: '#e6eaee', sky1: '#cad4dd', hill: '#7d8c9a',
    top: '#95b1be', mid: '#5c7c8e', bot: '#2f4757',
    bank: '#68737d', edge: '#dce3e8', leaf: '#ffffff', flake: 'snow',
  },
};

function fishSvg(rare) {
  const fill = rare ? '#d6a244' : '#4a8576', fin = rare ? '#a86f18' : '#2d584d';
  return `<svg viewBox="0 0 48 32" aria-hidden="true">
    <path d="M9 16 C14 7, 29 6, 39 16 C29 26, 14 25, 9 16 Z" fill="${fill}" fill-opacity=".22" stroke="${fin}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M10 16 L3 9 L5 16 L3 23 Z" fill="${fill}" fill-opacity=".35" stroke="${fin}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M19 9 C22 5, 27 5, 30 9" fill="none" stroke="${fin}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M21 23 C23 26, 27 26, 29 23" fill="none" stroke="${fin}" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M16 14 C19 16, 19 18, 16 20" fill="none" stroke="${fin}" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="32" cy="14.5" r="1.8" fill="${fin}"/>
  </svg>`;
}

/** 行囊里的「鱼篓」页签：查看手中鲜鱼、总估值、各地图鉴与当前食效 */
export function fishBagPanel(ui) {
  const g = ui.G, s = g.save, f = ensureFish(s);
  const b = el('<div><div class="cols fish-bag"><div class="l"></div><div class="r"></div></div></div>');
  b.prepend(tabs(ui, 'fishBag'));
  const l = b.querySelector('.l'), r = b.querySelector('.r');

  const entries = Object.entries(f.bag)
    .filter(([id, n]) => n > 0 && FISH[id])
    .sort(([a], [z]) => (FISH[z].rare ? 1 : 0) - (FISH[a].rare ? 1 : 0) || FISH[z].price - FISH[a].price);
  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  const worth = entries.reduce((sum, [id, n]) => sum + n * FISH[id].price, 0);
  const allIds = Object.keys(FISH);
  const seenN = allIds.filter(id => (f.caught[id] || 0) > 0).length;
  const meal = f.meal && g.buffs.meal ? `${FISH_DISHES[f.meal.id]?.name}（余 ${Math.ceil(g.buffs.meal.t)} 秒）` : '无';

  l.append(el(`<div class="stat"><h3>鱼篓总览</h3><dl>
    <dt>鲜鱼</dt><dd>${total} 尾</dd>
    <dt>市价</dt><dd>${worth} 两</dd>
    <dt>图鉴</dt><dd>${seenN} / ${allIds.length}</dd>
    <dt>食效</dt><dd>${meal}</dd>
  </dl></div>`));

  const area = el('<div class="fish-areas"><h3>四处水边</h3></div>');
  for (const mapId of WATER_MAPS) {
    const list = fishOfMap(mapId), got = list.filter(([id]) => (f.caught[id] || 0) > 0).length;
    const row = el(`<div class="fish-area-row"><span>${ATLAS[mapId][2]}</span><b>${got} / ${list.length}</b></div>`);
    if (got >= list.length) row.classList.add('done');
    area.append(row);
  }
  l.append(area, el('<p class="dim fish-tip">鲜鱼可带回青溪镇酒肆，找顾掌柜烹鱼入菜或出售换银。</p>'));

  r.append(el(`<div class="pref-bar"><h3>鱼篓鲜鱼</h3><span>${total ? `${entries.length} 种 · 共 ${total} 尾` : ''}</span></div>`));
  if (!entries.length) {
    r.append(el('<p class="dim">鱼篓空空。去青溪镇、听竹林、回春谷或寒山雪岭水边按 F 下竿吧。</p>'));
  } else {
    for (const [id, n] of entries) {
      const fish = FISH[id];
      const card = el(`<div class="card fish-card${fish.rare ? ' rare' : ''}">
        <span class="fish-ic${fish.rare ? ' rare' : ''}">${fishSvg(fish.rare)}</span>
        <div>
          <b>${fish.name} ×${n}${fish.rare ? ' <em class="fish-rare-tag">珍稀</em>' : ''}</b>
          <p><i>${ATLAS[fish.map][2]} · 单价 ${fish.price} 两（共 ${n * fish.price} 两）</i>${fish.note}</p>
        </div>
      </div>`);
      r.append(card);
    }
  }
  ui.frame('行囊', b, 'wide');
}

/** 打开水边垂钓界面。水墨动态池塘，整个水面、按钮与空格都能操竿 */
export function openFishing(ui, spot, fishOverride) {
  const g = ui.G;
  const sess = g.fishing = new FishingSession(g, spot, fishOverride);
  const pal = THEME[spot.map] || THEME.town;
  const box = el(`
    <div class="fish-ui">
      <div class="fish-head">
        <span class="dim">${ATLAS[spot.map][2]} · ${spot.name}</span>
        <span class="fish-bag-cnt"></span>
      </div>
      <div class="fish-stage">
        <canvas class="fish-canvas" width="520" height="220"></canvas>
        <div class="fish-banner"></div>
      </div>
      <div class="fish-meters">
        <div class="fish-meter">
          <div class="fm-head"><span>深水</span><b>拉近岸边</b><span>岸边</span></div>
          <div class="fish-bar prog"><i></i></div>
        </div>
        <div class="fish-meter">
          <div class="fm-head"><span>松</span><b>鱼线张力</b><span>紧</span></div>
          <div class="fish-bar tens"><i></i></div>
        </div>
      </div>
      <div class="fish-result" hidden></div>
      <div class="fish-bar-act">
        <button class="fish-act"></button>
        <button class="ghost fish-leave">收竿离开</button>
      </div>
      <p class="fish-how">变<b class="go">绿</b>按住收线，变<b class="no">红</b>松手卸力；点按水面、按钮或空格均可。</p>
    </div>
  `);

  const $ = q => box.querySelector(q);
  const stage = $('.fish-stage'), cv = $('.fish-canvas'), ctx = cv.getContext('2d');
  const banner = $('.fish-banner'), bagCnt = $('.fish-bag-cnt');
  const progBar = $('.fish-bar.prog i'), tensBar = $('.fish-bar.tens i'), tensBox = $('.fish-bar.tens');
  const resultEl = $('.fish-result'), actBtn = $('.fish-act'), leaveBtn = $('.fish-leave');

  const W = 520, H = 220, WATER_Y = 92;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let pointerHeld = false, keyHeld = false, raf = 0, last = performance.now(), animT = 0, ended = 0;
  let ripples = [], splashes = [], castFx = 0;
  let flakes = Array.from({ length: 10 }, (_, i) => ({
    x: (i * 57 + 19) % W, y: (i * 23) % (WATER_Y + 35),
    s: 1.5 + (i % 3) * 1.1, v: 9 + (i % 4) * 4, p: i * 1.3,
  }));

  const isHolding = () => pointerHeld || keyHeld;
  const spawnRipple = (x, y, maxR, col, a = .55) => {
    ripples.push({ x, y, r: 4, maxR, col, a });
    if (ripples.length > 18) ripples.shift();
  };
  const spawnSplash = (x, y, n, col) => {
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * (.2 + Math.random() * .6);
      const sp = 28 + Math.random() * 58;
      splashes.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: .45 + Math.random() * .25, max: .7, col });
    }
    if (splashes.length > 36) splashes.splice(0, splashes.length - 36);
  };

  let rippleAcc = 0, resultShown = false;
  const moodOf = () => sess.phase === 'reel' ? (sess.surging ? 'no' : 'go') : sess.phase;

  const renderDom = () => {
    const mood = moodOf(), reel = sess.phase === 'reel', hold = isHolding();
    stage.className = 'fish-stage ' + mood;
    banner.textContent = sess.note;
    banner.className = 'fish-banner ' + mood;
    bagCnt.textContent = `鱼篓 ${totalFish(g.save)} 尾`;
    actBtn.className = 'fish-act ' + mood + (hold && reel ? ' down' : '');
    actBtn.textContent = reel ? (sess.surging ? '松手' : '按住收线') : LABEL[sess.phase];
    const prog = sess.phase === 'wait' || sess.phase === 'bite' ? 0 : Math.max(0, Math.min(100, sess.progress));
    const tens = Math.max(0, Math.min(100, sess.tension));
    progBar.style.width = `${prog}%`;
    tensBar.style.width = `${tens}%`;
    tensBox.classList.toggle('hot', tens > 60);
    if (sess.done) {
      if (!ended) ended = performance.now();
      if (!resultShown) {
        resultShown = true;
        resultEl.hidden = false;
        if (sess.phase === 'caught') {
          const f = sess.fish, have = g.save.fish?.bag?.[f.id] || 0;
          resultEl.className = 'fish-result caught' + (f.rare ? ' rare' : '');
          resultEl.innerHTML = `<span class="fish-ic${f.rare ? ' rare' : ''}">${fishSvg(f.rare)}</span>
            <div><b>钓得「${f.name}」${f.rare ? ' <em class="fish-rare-tag">珍稀</em>' : ''}</b>
            <p>市价 ${f.price} 两 · 鱼篓已有 ${have} 尾　${f.note}</p>
            <p class="dim">可在行囊「鱼篓」查看，或带回青溪酒肆烹菜、出售。</p></div>`;
        } else {
          resultEl.className = 'fish-result miss';
          resultEl.innerHTML = `<div><b>${sess.phase === 'snapped' ? '鱼线崩断' : '鱼已逃脱'}</b><p>${sess.note}</p></div>`;
        }
      }
    }
  };

  const drawFishShadow = (x, y, scale, ang, alpha, wag, tint) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.quadraticCurveTo(8, -10, -14, -4);
    ctx.lineTo(-28, -9 + wag * 6);
    ctx.lineTo(-23, wag * 3);
    ctx.lineTo(-28, 9 + wag * 6);
    ctx.lineTo(-14, 4);
    ctx.quadraticCurveTo(8, 10, 22, 0);
    ctx.fill();
    ctx.restore();
  };

  const drawCanvas = (dt) => {
    animT += dt;
    castFx = Math.max(0, castFx - dt * 2.5);
    const mood = moodOf(), reel = sess.phase === 'reel', hold = isHolding();
    const prog = Math.max(0, Math.min(100, sess.progress));
    const tens = Math.max(0, Math.min(100, sess.tension));
    const soonSurge = reel && !sess.surging && sess.surgeT < .32;

    // 天空宣纸渐变
    const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    sky.addColorStop(0, pal.sky0);
    sky.addColorStop(1, pal.sky1);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, WATER_Y);

    // 远山淡墨轮廓
    ctx.fillStyle = pal.hill;
    ctx.globalAlpha = .26;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(75, 42, 165, 68);
    ctx.quadraticCurveTo(255, 28, 355, 64);
    ctx.quadraticCurveTo(435, 36, W, 56);
    ctx.lineTo(W, WATER_Y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // 水体分层渲染 + 状态情绪微光
    const wt = ctx.createLinearGradient(0, WATER_Y, 0, H);
    wt.addColorStop(0, pal.top);
    wt.addColorStop(.45, pal.mid);
    wt.addColorStop(1, pal.bot);
    ctx.fillStyle = wt;
    ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

    if (mood === 'go') {
      ctx.fillStyle = `rgba(68,166,118,${.14 + .05 * Math.sin(animT * 5)})`;
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    } else if (mood === 'no') {
      ctx.fillStyle = `rgba(196,64,46,${.22 + .08 * Math.sin(animT * 11)})`;
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    } else if (mood === 'bite') {
      ctx.fillStyle = `rgba(235,190,74,${.18 + .08 * Math.sin(animT * 12)})`;
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    }

    // 冰潭冰裂纹理（寒山雪岭）
    if (spot.map === 'snow') {
      ctx.strokeStyle = 'rgba(235,244,250,.28)';
      ctx.lineWidth = 1.1;
      for (const [x0, y0, x1, y1] of [[24, 112, 96, 130], [96, 130, 145, 121], [35, 178, 120, 168], [260, 198, 345, 184]]) {
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }

    // 水面轻墨波线
    ctx.strokeStyle = mood === 'no' ? 'rgba(255,212,196,.42)' : mood === 'go' ? 'rgba(220,248,232,.4)' : 'rgba(245,238,220,.32)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const yy = WATER_Y + 6 + i * 21 + Math.sin(animT * 1.4 + i) * 1.5;
      const len = 58 + (i % 3) * 32;
      const xx = ((i * 110 + animT * (mood === 'no' ? 28 : 10)) % (W + len)) - len * .6;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.quadraticCurveTo(xx + len * .5, yy - (mood === 'no' ? 2.5 : 1), xx + len, yy);
      ctx.stroke();
    }

    // 岸边水平分割线
    ctx.strokeStyle = 'rgba(43,33,26,.22)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, WATER_Y); ctx.lineTo(W, WATER_Y); ctx.stroke();

    // 左侧芦苇剪影（带微垂苇穗）
    ctx.strokeStyle = 'rgba(48,44,32,.48)';
    ctx.fillStyle = 'rgba(84,72,54,.46)';
    for (let i = 0; i < 4; i++) {
      const bx = 22 + i * 13, sway = Math.sin(animT * 1.5 + i) * 4, topX = bx + 6 + sway, topY = WATER_Y - 40 - (i % 2) * 14;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(bx, WATER_Y + 12);
      ctx.quadraticCurveTo(bx + sway * .5, WATER_Y - 18, topX, topY);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(topX, topY, 2.2, 7.5, .2 + sway * .02, 0, Math.PI * 2);
      ctx.fill();
    }

    // 鱼影与浮漂位置
    const bobBaseX = reel ? 112 + prog * 2.75 : 228;
    const bobX = bobBaseX + (reel && sess.surging ? Math.sin(animT * 28) * 5 : 0) + (soonSurge ? Math.sin(animT * 24) * 2 : 0);
    const bobSink = sess.phase === 'bite' ? 14 : (reel && sess.surging ? 9 : (reel && hold ? 4 : Math.sin(animT * 2.8) * 2.5));
    const bobY = WATER_Y + 28 + bobSink;

    if (sess.phase === 'wait' && sess.wait < .85) {
      const k = 1 - Math.max(0, sess.wait) / .85;
      drawFishShadow(145 + k * 56, bobY + 12, .72, -.08, .22 + k * .22, Math.sin(animT * 8), '#132622');
    } else if (sess.phase === 'bite') {
      drawFishShadow(bobX - 18, bobY + 8, .85, -.18, .48, Math.sin(animT * 18), '#162823');
    } else if (reel) {
      const wag = Math.sin(animT * (sess.surging ? 28 : hold ? 16 : 9));
      const ang = sess.surging ? -.28 + Math.sin(animT * 20) * .22 : -.06;
      const fx = bobX - 24 - (sess.surging ? 6 : 0);
      drawFishShadow(fx, bobY + 14, sess.fish.rare ? 1.05 : .9, ang, .56, wag, sess.surging ? '#401812' : '#102420');
    } else if (sess.phase === 'escaped') {
      drawFishShadow(bobX - 75, bobY + 24, .82, .12, .22, Math.sin(animT * 16), '#142422');
    }

    // 右侧岸石与竹竿
    ctx.fillStyle = pal.bank;
    ctx.beginPath();
    ctx.moveTo(W, H);
    ctx.lineTo(W - 102, H);
    ctx.quadraticCurveTo(W - 76, WATER_Y + 38, W - 64, WATER_Y + 6);
    ctx.lineTo(W, WATER_Y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W - 102, H);
    ctx.quadraticCurveTo(W - 76, WATER_Y + 38, W - 64, WATER_Y + 6);
    ctx.lineTo(W, WATER_Y - 8);
    ctx.stroke();

    // 竹竿弯曲量随拉力和鱼挣扎程度变化
    const bend = (reel ? 18 + tens * .45 + (sess.surging ? 26 : hold ? 12 : 0) : sess.phase === 'bite' ? 14 : 6) + Math.sin(animT * (sess.surging ? 20 : 3)) * (sess.surging ? 4 : 1);
    const tipX = 368 + bend * .24 - (hold && reel ? 14 : 0);
    const tipY = 20 + bend * .72;
    ctx.strokeStyle = '#3d2f1e';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W - 14, WATER_Y + 12);
    ctx.quadraticCurveTo(440, 22 + bend * .18, tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = '#9c8353';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(W - 14, WATER_Y + 11);
    ctx.quadraticCurveTo(440, 21 + bend * .18, tipX, tipY);
    ctx.stroke();

    // 鱼线
    if (sess.phase !== 'snapped' && sess.phase !== 'caught') {
      const slack = reel && (hold || sess.surging) ? 2 : 18 + (1 - tens / 100) * 14;
      const midX = (tipX + bobX) * .5 + (reel && sess.surging ? Math.sin(animT * 36) * 4 : 0);
      const midY = (tipY + bobY) * .5 + slack;
      ctx.strokeStyle = tens > 60 ? '#cf3524' : tens > 30 ? '#c97b3e' : '#f4ebd4';
      ctx.lineWidth = tens > 55 ? 2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(midX, midY, bobX, bobY - 12);
      ctx.stroke();
    } else if (sess.phase === 'snapped') {
      ctx.strokeStyle = '#cf3524';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(tipX - 24, tipY + 34, tipX - 10, tipY + 56);
      ctx.stroke();
    }

    // 定期生成水波纹
    rippleAcc += dt;
    const ripGap = sess.phase === 'bite' ? .22 : (reel && sess.surging ? .14 : (reel && hold ? .24 : .68));
    if (rippleAcc >= ripGap && !sess.done) {
      rippleAcc = 0;
      const rCol = mood === 'no' ? '#ffb7a3' : mood === 'bite' ? '#f6d16a' : mood === 'go' ? '#d4f0df' : '#f0e7d0';
      spawnRipple(bobX, bobY + 4, mood === 'no' ? 42 : mood === 'bite' ? 48 : 30, rCol, mood === 'no' ? .7 : .45);
      if (reel && (sess.surging || hold)) spawnSplash(bobX - (hold ? 6 : 0), bobY + 2, sess.surging ? 4 : 2, rCol);
    }

    // 绘制水波纹圆环
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += dt * (mood === 'no' ? 76 : 42);
      const k = 1 - rp.r / rp.maxR;
      if (k <= 0 || rp.r <= 0) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = rp.col;
      ctx.globalAlpha = k * rp.a;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * .34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 浮漂（红白木漂）
    if (sess.phase !== 'caught') {
      ctx.save();
      ctx.translate(bobX, bobY);
      ctx.rotate(sess.phase === 'reel' && sess.surging ? Math.sin(animT * 24) * .4 : Math.sin(animT * 2.2) * .06);
      ctx.strokeStyle = '#33251b';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 8); ctx.stroke();
      ctx.fillStyle = '#c83e2b';
      ctx.beginPath(); ctx.ellipse(0, -4, 5, 7, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#faf1dc';
      ctx.beginPath(); ctx.ellipse(0, -4, 5, 7, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#2b211a';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(0, -4, 5, 7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else {
      // 起鱼瞬间跃出水面
      const jump = Math.sin(Math.min(1, animT * 2.4) * Math.PI * .5);
      drawFishShadow(360 + jump * 18, WATER_Y - 12 - Math.sin(animT * 3) * 14, sess.fish.rare ? 1.18 : 1.0, -.55, .92, Math.sin(animT * 18), sess.fish.rare ? '#c88d26' : '#3e7366');
    }

    // 溅起的水珠
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 155 * dt;
      sp.life -= dt;
      if (sp.life <= 0) { splashes.splice(i, 1); continue; }
      ctx.fillStyle = sp.col;
      ctx.globalAlpha = Math.max(0, sp.life / sp.max);
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 场景飘落点缀
    for (const fl of flakes) {
      fl.x += fl.v * dt + Math.sin(animT * 1.4 + fl.p) * 6 * dt;
      fl.y += (pal.flake === 'snow' ? 22 : 12) * dt;
      if (fl.x > W + 8) fl.x = -8;
      if (fl.y > WATER_Y + 45) { fl.y = -6; fl.x = Math.random() * W * .85; }
      ctx.fillStyle = pal.leaf;
      ctx.globalAlpha = pal.flake === 'snow' ? .7 : .5;
      ctx.beginPath();
      if (pal.flake === 'bamboo') ctx.ellipse(fl.x, fl.y, fl.s * 2.2, fl.s * .55, .4, 0, Math.PI * 2);
      else ctx.arc(fl.x, fl.y, fl.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (castFx > 0) {
      ctx.strokeStyle = 'rgba(255,248,228,.65)';
      ctx.globalAlpha = castFx;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bobX, bobY + 4, (1 - castFx) * 34 + 6, (1 - castFx) * 11 + 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  };

  let closed = false;
  const cleanup = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    removeEventListener('pointerup', onPointerUp);
    removeEventListener('pointercancel', onPointerUp);
    removeEventListener('blur', onBlur);
    removeEventListener('keydown', onKeyDown, true);
    removeEventListener('keyup', onKeyUp, true);
    if (ui.onClose === cleanup) ui.onClose = null;
    if (g.fishing === sess) g.fishing = null;
  };

  const restart = () => {
    cleanup();
    openFishing(ui, spot);
  };

  const pressDown = (viaKey) => {
    actBtn.blur();
    if (sess.done) {
      // 鼠标点「再钓一竿」立即响应；键盘连按留 350ms 缓冲避免跳过结果卡
      if (!viaKey || performance.now() - ended > 350) restart();
      return;
    }
    if (sess.phase === 'wait') {
      sess.hook();
      spawnRipple(228, WATER_Y + 32, 32, '#f4ebd4', .6);
      renderDom();
      return;
    }
    if (sess.phase === 'bite') {
      sess.hook();
      spawnSplash(228, WATER_Y + 28, 10, '#f8d772');
      spawnRipple(228, WATER_Y + 32, 46, '#f8d772', .75);
    }
    if (viaKey) keyHeld = true;
    else pointerHeld = true;
    renderDom();
  };

  const onPointerUp = () => { pointerHeld = false; };
  const onBlur = () => { pointerHeld = false; keyHeld = false; };

  const onKeyDown = e => {
    if (e.code === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      cleanup(); ui.close();
      return;
    }
    if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) pressDown(true);
    }
  };
  const onKeyUp = e => {
    if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') keyHeld = false;
  };

  for (const q of [actBtn, stage]) q.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    pressDown(false);
  });
  leaveBtn.onclick = () => { cleanup(); ui.close(); };

  addEventListener('pointerup', onPointerUp);
  addEventListener('pointercancel', onPointerUp);
  addEventListener('blur', onBlur);
  addEventListener('keydown', onKeyDown, true);
  addEventListener('keyup', onKeyUp, true);

  const w = ui.frame('垂钓', box, 'narrow');
  ui.onClose = cleanup;
  w.querySelector('.x').onclick = () => { cleanup(); ui.close(); };
  w.onpointerdown = e => { if (e.target === w) { cleanup(); ui.close(); } };

  const loop = now => {
    if (closed || !box.isConnected) { cleanup(); return; }
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000));
    last = now;
    if (!location.hash.includes('manual')) sess.step(dt, isHolding());
    renderDom();
    drawCanvas(dt);
    raf = requestAnimationFrame(loop);
  };
  renderDom();
  drawCanvas(0);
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
