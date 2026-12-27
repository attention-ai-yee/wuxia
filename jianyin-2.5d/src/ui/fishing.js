// 钓鱼深墨水景画布界面、行囊鱼篓页签与酒肆烹鱼卖鱼窗口
import { FISH, FISH_DISHES, FISHING_RULE as R, STYLE_LABEL, fishOfMap, formatWeight } from '../data/fishing.js';
import { ATLAS } from '../data/maps.js';
import { FishingSession, ensureFish, totalFish, sellFish, fishForDish, cookFishDish } from '../game/fishing.js';
import { tabs } from './gear.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

const WATER_MAPS = ['town', 'grove', 'valley', 'snow'];

const THEME = {
  town: {
    sky0: '#e9dfc9', sky1: '#cad0be', mist: 'rgba(232,226,204,.55)',
    hill0: '#8a9586', hill1: '#6c7a6c',
    top: '#729c94', mid: '#3b6461', bot: '#1b3536',
    ray: 'rgba(235,244,226,.09)', weed: '#1e3c36',
    bank: '#4d4436', bankHi: '#9b8b6c',
    flake: 'leaf', flakeCol: '#b85038',
  },
  grove: {
    sky0: '#e2e6d5', sky1: '#b7c7b0', mist: 'rgba(218,230,210,.52)',
    hill0: '#6c806a', hill1: '#4d614f',
    top: '#689381', mid: '#34594c', bot: '#183029',
    ray: 'rgba(220,242,225,.085)', weed: '#173227',
    bank: '#454336', bankHi: '#8a9677',
    flake: 'bamboo', flakeCol: '#476d42',
  },
  valley: {
    sky0: '#efe2d6', sky1: '#ced0c6', mist: 'rgba(242,232,222,.56)',
    hill0: '#809184', hill1: '#5d7169',
    top: '#6f9f9d', mid: '#38686f', bot: '#1c3943',
    ray: 'rgba(238,246,244,.095)', weed: '#1b3e42',
    bank: '#504538', bankHi: '#a9957b',
    flake: 'petal', flakeCol: '#d98896',
  },
  snow: {
    sky0: '#e6eaee', sky1: '#c2cdd8', mist: 'rgba(232,239,246,.52)',
    hill0: '#82909d', hill1: '#5f6f7e',
    top: '#7d9eae', mid: '#456478', bot: '#203647',
    ray: 'rgba(230,244,255,.10)', weed: '#264152',
    bank: '#4f5862', bankHi: '#d8e2ea',
    flake: 'snow', flakeCol: '#ffffff',
  },
};

/** 五型水墨鱼纹（用于结果卡与行囊鱼篓） */
export function fishSvg(shape, rare) {
  const fill = rare ? '#d8a445' : '#4a8576';
  const fin = rare ? '#a86f18' : '#285247';
  const paths = {
    broad: `<path d="M11 16 C16 5, 31 5, 41 16 C31 27, 16 27, 11 16 Z" fill="${fill}" fill-opacity=".22" stroke="${fin}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M12 16 L4 8 L7 16 L4 24 Z" fill="${fill}" fill-opacity=".35" stroke="${fin}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M20 8 C24 4, 29 4, 33 9" fill="none" stroke="${fin}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M22 24 C24 27, 29 27, 31 24" fill="none" stroke="${fin}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="34" cy="14.5" r="1.7" fill="${fin}"/>`,
    perch: `<path d="M10 16 C14 7, 26 7, 42 15 C36 22, 22 26, 10 16 Z" fill="${fill}" fill-opacity=".24" stroke="${fin}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M11 16 L3 9 L6 16 L3 23 Z" fill="${fill}" fill-opacity=".36" stroke="${fin}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M18 9 L21 4 L25 8 L28 4 L32 9" fill="none" stroke="${fin}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M20 14 L22 19 M26 12 L28 19 M32 13 L33 17" stroke="${fin}" stroke-width="1.2" stroke-opacity=".55" stroke-linecap="round"/>
      <circle cx="35.5" cy="13.5" r="1.7" fill="${fin}"/>`,
    long: `<path d="M10 16 C18 11, 32 11, 43 16 C32 21, 18 21, 10 16 Z" fill="${fill}" fill-opacity=".24" stroke="${fin}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M11 16 L3 13 L6 16 L3 19 Z" fill="${fill}" fill-opacity=".38" stroke="${fin}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M40 16 L45 19 M39 18 L43 22" fill="none" stroke="${fin}" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="36.5" cy="14.8" r="1.5" fill="${fin}"/>`,
    slim: `<path d="M11 16 C18 10, 32 10, 42 16 C32 22, 18 22, 11 16 Z" fill="${fill}" fill-opacity=".2" stroke="${fin}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M12 16 L3 9 L6 16 L3 23 Z" fill="${fill}" fill-opacity=".32" stroke="${fin}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M21 11 C25 7, 29 7, 32 11" fill="none" stroke="${fin}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M17 16 Q28 14.5 36 16" fill="none" stroke="${fin}" stroke-width="1.1" stroke-opacity=".48"/>
      <circle cx="35.5" cy="14.8" r="1.5" fill="${fin}"/>`,
    king: `<path d="M10 16 C15 6, 30 5, 42 16 C30 27, 15 26, 10 16 Z" fill="${fill}" fill-opacity=".32" stroke="${fin}" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M11 16 L2 6 L6 16 L2 26 Z" fill="${fill}" fill-opacity=".42" stroke="${fin}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M17 9 L21 3 L26 8 L31 3 L35 10" fill="none" stroke="${fin}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M18 23 C22 28, 28 28, 32 23" fill="none" stroke="${fin}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M18 16 Q27 12.5 36 16" fill="none" stroke="${fin}" stroke-width="1.4" stroke-opacity=".7"/>
      <circle cx="35" cy="14" r="1.9" fill="${fin}"/>`,
  };
  return `<svg viewBox="0 0 48 32" aria-hidden="true">${paths[shape] || paths.broad}</svg>`;
}

// 一次性生成淡宣纸肌理离屏画布
let paperPat = null;
function getPaperPattern(ctx) {
  if (paperPat) return paperPat;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const g = c.getContext('2d');
  for (let i = 0; i < 420; i++) {
    const x = (i * 37) % 96, y = (i * 61 + (i % 7) * 5) % 96;
    const a = (i % 5 === 0) ? .035 : .018;
    g.fillStyle = i % 2 ? `rgba(255,248,225,${a})` : `rgba(38,28,18,${a})`;
    g.fillRect(x, y, i % 3 === 0 ? 2 : 1, 1);
  }
  paperPat = ctx.createPattern(c, 'repeat');
  return paperPat;
}

/** 行囊里的「鱼篓」页签：查看手中鲜鱼、总估值、各地图鉴、最重纪录与当前食效 */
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
      const best = f.best?.[id] ? ` · 最重 ${formatWeight(f.best[id])}` : '';
      const styleTag = STYLE_LABEL[fish.style] ? `<em class="fish-style-tag">${STYLE_LABEL[fish.style]}</em>` : '';
      const card = el(`<div class="card fish-card${fish.rare ? ' rare' : ''}">
        <span class="fish-ic${fish.rare ? ' rare' : ''}">${fishSvg(fish.shape, fish.rare)}</span>
        <div>
          <b>${fish.name} ×${n}${fish.rare ? ' <em class="fish-rare-tag">珍稀</em>' : ''} ${styleTag}</b>
          <p><i>${ATLAS[fish.map][2]} · 单价 ${fish.price} 两（共 ${n * fish.price} 两）${best}</i>${fish.note}</p>
        </div>
      </div>`);
      r.append(card);
    }
  }
  ui.frame('行囊', b, 'wide');
}

/** 绘制圆角矩形路径 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** 打开水边垂钓界面：深墨宣金水墨框 + 四步交互画布 */
export function openFishing(ui, spot, fishOverride) {
  const g = ui.G;
  const sess = g.fishing = new FishingSession(g, spot, fishOverride);
  const pal = THEME[spot.map] || THEME.town;
  const box = el(`
    <div class="fish-ui">
      <div class="fish-meta">
        <span class="fish-loc">${ATLAS[spot.map][2]}</span>
        <span class="fish-meta-r">
          <em class="fish-streak" hidden></em>
          <b class="fish-bag-cnt"></b>
        </span>
      </div>
      <div class="fish-stage">
        <canvas class="fish-canvas" width="640" height="290"></canvas>
        <div class="fish-note"></div>
        <div class="fish-result" hidden></div>
      </div>
      <div class="fish-bar-act">
        <button class="fish-act"></button>
        <button class="fish-jolt" disabled>抖竿破劲</button>
        <button class="ghost fish-leave">收竿离开</button>
      </div>
      <p class="fish-how"><b>左键 / 空格</b> 蓄力抛竿、提竿、右移控鱼　<b>右键 / E</b> 满劲抖竿定鱼　<b>Esc</b> 离开</p>
    </div>
  `);

  const $ = q => box.querySelector(q);
  const stage = $('.fish-stage'), cv = $('.fish-canvas'), ctx = cv.getContext('2d');
  const noteEl = $('.fish-note'), bagCnt = $('.fish-bag-cnt'), streakEl = $('.fish-streak');
  const resultEl = $('.fish-result'), actBtn = $('.fish-act'), joltBtn = $('.fish-jolt'), leaveBtn = $('.fish-leave');

  const W = 640, H = 290, WATER_Y = 114;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let pointerHeld = false, keyHeld = false, raf = 0, last = performance.now(), animT = 0, ended = 0;
  let ripples = [], splashes = [], floats = [], lastCalloutSeq = 0;
  let flakes = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 53 + 17) % W, y: (i * 29) % (WATER_Y + 60),
    s: 1.4 + (i % 3) * .9, v: 8 + (i % 4) * 3.5, p: i * 1.1,
  }));

  const isHolding = () => pointerHeld || keyHeld;
  const spawnRipple = (x, y, maxR, col, a = .55) => {
    ripples.push({ x, y, r: 4, maxR, col, a });
    if (ripples.length > 24) ripples.shift();
  };
  const spawnSplash = (x, y, n, col) => {
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI * (.18 + Math.random() * .64);
      const sp = 34 + Math.random() * 68;
      splashes.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: .42 + Math.random() * .28, max: .7, col });
    }
    if (splashes.length > 48) splashes.splice(0, splashes.length - 48);
  };
  const pushCallout = (text, tone) => {
    floats.push({ text, tone, x: W * .46, y: WATER_Y - 12, t: 0, dur: 1.15 });
  };

  let rippleAcc = 0, resultShown = false;
  const moodOf = () => {
    if (sess.phase === 'reel') {
      if (sess.stunT > 0) return 'stun';
      if (sess.tension > 70) return 'danger';
      return sess.inZone ? 'go' : 'no';
    }
    return sess.phase;
  };

  const renderDom = () => {
    const mood = moodOf(), reel = sess.phase === 'reel', hold = isHolding();
    stage.className = 'fish-stage ' + mood;
    noteEl.textContent = sess.note;
    noteEl.className = 'fish-note ' + mood;
    noteEl.hidden = sess.done;
    bagCnt.textContent = `鱼篓 ${totalFish(g.save)} 尾`;
    const st = sess.streak || 0;
    streakEl.hidden = st < 2;
    if (st >= 2) streakEl.textContent = `连中 ${st}`;

    const qiReady = reel && sess.qi >= 100;
    joltBtn.disabled = !qiReady;
    joltBtn.classList.toggle('ready', qiReady);
    joltBtn.textContent = qiReady ? '抖竿破劲！' : reel ? `内劲 ${Math.floor(sess.qi)}%` : '抖竿破劲';

    actBtn.className = 'fish-act ' + mood + (hold && (reel || sess.phase === 'cast') ? ' down' : '');
    if (sess.done) actBtn.textContent = '再抛一竿';
    else if (sess.phase === 'cast') actBtn.textContent = sess.casting ? '松手抛竿' : '按住蓄力抛竿';
    else if (sess.phase === 'wait') actBtn.textContent = '静候咬钩';
    else if (sess.phase === 'bite') actBtn.textContent = '提竿！';
    else actBtn.textContent = hold ? '右移控鱼中' : '按住右移控鱼';

    if (sess.done) {
      if (!ended) ended = performance.now();
      if (!resultShown) {
        resultShown = true;
        resultEl.hidden = false;
        if (sess.phase === 'caught') {
          const f = sess.fish, have = g.save.fish?.bag?.[f.id] || 0;
          const tags = [];
          if (f.rare) tags.push('<em class="fish-tag rare">珍稀</em>');
          if (sess.grade === 'king' && !f.rare) tags.push('<em class="fish-tag rare">鱼王</em>');
          else if (sess.grade === 'big') tags.push('<em class="fish-tag big">大尾</em>');
          if (sess.isFirstCatch) tags.push('<em class="fish-tag new">初获</em>');
          if (sess.isNewRecord && !sess.isFirstCatch) tags.push('<em class="fish-tag rec">新纪录</em>');
          resultEl.className = 'fish-result caught' + (f.rare || sess.grade === 'king' ? ' rare' : '');
          resultEl.innerHTML = `<span class="fish-ic${f.rare ? ' rare' : ''}">${fishSvg(f.shape, f.rare)}</span>
            <div>
              <b>${f.name} · ${formatWeight(sess.weight)} ${tags.join(' ')}</b>
              <p class="fr-meta">市价 ${f.price} 两 · ${STYLE_LABEL[f.style] || '稳游'} · 鱼篓已有 ${have} 尾</p>
              <p class="fr-note">${f.note}</p>
            </div>`;
        } else {
          resultEl.className = 'fish-result miss';
          resultEl.innerHTML = `<div><b>${sess.phase === 'snapped' ? '鱼线崩断' : '鱼已逃脱'}</b><p class="fr-note">${sess.note}</p></div>`;
        }
      }
    }
  };

  /** 画水中动态多节摆尾鱼影（分五种体型） */
  const drawFishShadow = (x, y, shape, scale, ang, alpha, wag, tint, glow) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(scale, scale);
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 12;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = tint;
    const len = shape === 'long' ? 30 : shape === 'slim' ? 25 : 22;
    const wid = shape === 'broad' ? 12 : shape === 'king' ? 11.5 : shape === 'perch' ? 10 : shape === 'long' ? 5.5 : 7;
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.quadraticCurveTo(len * .35, -wid, -len * .65, -wid * .38);
    ctx.lineTo(-len * 1.32, -wid * .85 + wag * 6.5);
    ctx.lineTo(-len * 1.05, wag * 3.5);
    ctx.lineTo(-len * 1.32, wid * .85 + wag * 6.5);
    ctx.lineTo(-len * .65, wid * .38);
    ctx.quadraticCurveTo(len * .35, wid, len, 0);
    ctx.fill();
    if (shape === 'perch' || shape === 'king') {
      ctx.beginPath();
      ctx.moveTo(-2, -wid * .7);
      ctx.lineTo(4, -wid * 1.35);
      ctx.lineTo(10, -wid * .65);
      ctx.fill();
    }
    ctx.restore();
  };

  /** 绘制四地专属水墨远景 */
  const drawBackdrop = () => {
    // 远山两层墨影
    ctx.fillStyle = pal.hill0;
    ctx.globalAlpha = .24;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(95, 34, 210, 74);
    ctx.quadraticCurveTo(320, 22, 430, 68);
    ctx.quadraticCurveTo(540, 32, W, 58);
    ctx.lineTo(W, WATER_Y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.hill1;
    ctx.globalAlpha = .28;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    ctx.quadraticCurveTo(130, 72, 240, 88);
    ctx.quadraticCurveTo(360, 58, 480, 92);
    ctx.quadraticCurveTo(575, 70, W, 82);
    ctx.lineTo(W, WATER_Y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    if (spot.map === 'town') {
      // 青溪石拱桥与水倒影
      ctx.fillStyle = 'rgba(72,66,58,.46)';
      ctx.beginPath();
      ctx.moveTo(145, WATER_Y);
      ctx.quadraticCurveTo(215, 72, 285, WATER_Y);
      ctx.lineTo(264, WATER_Y);
      ctx.quadraticCurveTo(215, 86, 166, WATER_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,212,190,.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(148, WATER_Y - 1);
      ctx.quadraticCurveTo(215, 74, 282, WATER_Y - 1);
      ctx.stroke();
      // 垂柳丝
      ctx.strokeStyle = 'rgba(66,86,58,.42)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 6; i++) {
        const bx = 26 + i * 16, sw = Math.sin(animT * 1.3 + i * .7) * 5;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.quadraticCurveTo(bx + sw * .6, 44, bx + 4 + sw, 68 + (i % 3) * 14);
        ctx.stroke();
      }
    } else if (spot.map === 'grove') {
      // 层叠墨竹
      for (let i = 0; i < 7; i++) {
        const bx = 36 + i * 24, sw = Math.sin(animT * 1.1 + i) * 2.5;
        ctx.strokeStyle = i % 2 ? 'rgba(42,60,44,.42)' : 'rgba(56,78,56,.26)';
        ctx.lineWidth = 3 + (i % 2) * 1.5;
        ctx.beginPath();
        ctx.moveTo(bx, WATER_Y);
        ctx.quadraticCurveTo(bx + sw, 52, bx + sw * 1.6, 0);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(220,235,212,.22)';
        ctx.lineWidth = 1;
        for (let y = 26; y < WATER_Y; y += 26) {
          ctx.beginPath(); ctx.moveTo(bx - 3, y); ctx.lineTo(bx + 3, y); ctx.stroke();
        }
      }
    } else if (spot.map === 'valley') {
      // 瀑布白练与雾气
      const wf = ctx.createLinearGradient(0, 38, 0, WATER_Y);
      wf.addColorStop(0, 'rgba(248,252,250,.56)');
      wf.addColorStop(1, 'rgba(220,238,240,.22)');
      ctx.fillStyle = wf;
      for (let i = 0; i < 4; i++) {
        const wx = 198 + i * 11, jitter = Math.sin(animT * 5 + i) * 1.5;
        ctx.fillRect(wx + jitter, 38, 6 - (i % 2), WATER_Y - 38);
      }
      ctx.fillStyle = 'rgba(245,248,246,.38)';
      ctx.beginPath();
      ctx.ellipse(218, WATER_Y, 46, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (spot.map === 'snow') {
      // 寒山雪峰尖顶
      ctx.fillStyle = 'rgba(245,250,255,.42)';
      for (const [cx, topY, half] of [[155, 28, 36], [320, 18, 42], [472, 34, 30]]) {
        ctx.beginPath();
        ctx.moveTo(cx, topY);
        ctx.lineTo(cx - half, topY + 34);
        ctx.lineTo(cx + half, topY + 34);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 山岚薄雾带
    const mist = ctx.createLinearGradient(0, WATER_Y - 26, 0, WATER_Y + 6);
    mist.addColorStop(0, 'rgba(255,255,255,0)');
    mist.addColorStop(1, pal.mist);
    ctx.fillStyle = mist;
    ctx.fillRect(0, WATER_Y - 26, W, 32);
  };

  /** 画内嵌水墨控鱼横轨 + 玉条进度 / 线力 / 内劲 */
  const drawReelHud = (mood) => {
    const padX = 48, trackW = W - 168, trackY = H - 56, trackH = 22;
    const barY = trackY - 17;

    // 顶部三根精致细条：起鱼进度 / 线力 / 内劲
    const segGap = 12;
    const wProg = (trackW - segGap * 2) * .42;
    const wTens = (trackW - segGap * 2) * .30;
    const wQi = (trackW - segGap * 2) * .28;
    const xProg = padX, xTens = xProg + wProg + segGap, xQi = xTens + wTens + segGap;

    const drawMiniBar = (x, w, pct, fill, label, hot) => {
      ctx.fillStyle = 'rgba(18,16,14,.6)';
      roundRect(ctx, x, barY, w, 6, 3);
      ctx.fill();
      ctx.strokeStyle = hot ? 'rgba(220,168,78,.9)' : 'rgba(205,180,128,.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      const fw = Math.max(0, Math.min(1, pct)) * w;
      if (fw > 1) {
        ctx.fillStyle = fill;
        roundRect(ctx, x, barY, fw, 6, 3);
        ctx.fill();
      }
      ctx.font = '600 10px Noto, sans-serif';
      ctx.fillStyle = hot ? '#ffe394' : 'rgba(244,234,210,.88)';
      ctx.textAlign = 'left';
      ctx.fillText(label, x, barY - 4);
    };

    const gProg = ctx.createLinearGradient(xProg, 0, xProg + wProg, 0);
    gProg.addColorStop(0, '#4f9e83');
    gProg.addColorStop(1, '#8be0b8');
    drawMiniBar(xProg, wProg, sess.progress / 100, gProg, `收线 ${Math.floor(sess.progress)}%`, false);

    const gTens = ctx.createLinearGradient(xTens, 0, xTens + wTens, 0);
    gTens.addColorStop(0, '#c8a258');
    gTens.addColorStop(.65, '#d16b3b');
    gTens.addColorStop(1, '#be2e22');
    drawMiniBar(xTens, wTens, sess.tension / 100, gTens, '线力', sess.tension > 70);

    const qiReady = sess.qi >= 100;
    const gQi = qiReady ? `rgba(245,204,96,${.78 + .22 * Math.sin(animT * 10)})` : '#b98f46';
    drawMiniBar(xQi, wQi, sess.qi / 100, gQi, qiReady ? '抖竿破劲！' : `内劲 ${Math.floor(sess.qi)}%`, qiReady);

    // 竹节控鱼轨道
    ctx.fillStyle = 'rgba(14,17,16,.66)';
    roundRect(ctx, padX, trackY, trackW, trackH, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(205,176,120,.58)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 轨道刻度微痕
    ctx.strokeStyle = 'rgba(240,228,196,.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const tx = padX + trackW * (i / 4);
      ctx.beginPath(); ctx.moveTo(tx, trackY + 4); ctx.lineTo(tx, trackY + trackH - 4); ctx.stroke();
    }

    // 控鱼气圈（温润青玉，脱圈转暗朱，定鱼转烫金）
    const zx = padX + ((sess.zonePos - sess.zoneWidth * .5) / 100) * trackW;
    const zw = (sess.zoneWidth / 100) * trackW;
    const zCol = sess.stunT > 0 ? 'rgba(230,188,88,.48)' : sess.inZone ? 'rgba(92,190,148,.42)' : 'rgba(190,72,54,.28)';
    const zBorder = sess.stunT > 0 ? '#f4d377' : sess.inZone ? '#9de6c4' : '#e07a66';
    ctx.fillStyle = zCol;
    roundRect(ctx, zx, trackY + 2, zw, trackH - 4, 9);
    ctx.fill();
    ctx.strokeStyle = zBorder;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 游鱼图标点
    const fx = padX + (sess.fishPos / 100) * trackW;
    const fy = trackY + trackH * .5;
    const fCol = sess.stunT > 0 ? '#ffe68c' : sess.surging ? '#ff8b70' : '#f8f0d8';
    ctx.save();
    ctx.translate(fx, fy);
    if (sess.fishVel < -4) ctx.scale(-1, 1);
    ctx.fillStyle = fCol;
    ctx.shadowColor = sess.surging ? '#d6452e' : sess.stunT > 0 ? '#f0c44d' : 'rgba(255,248,220,.5)';
    ctx.shadowBlur = sess.surging || sess.stunT > 0 ? 10 : 5;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.quadraticCurveTo(2, -6, -6, -2);
    ctx.lineTo(-10, -5);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-10, 5);
    ctx.lineTo(-6, 2);
    ctx.quadraticCurveTo(2, 6, 9, 0);
    ctx.fill();
    ctx.restore();

    // 轨道两端暗标
    ctx.font = '500 9.5px Noto, sans-serif';
    ctx.fillStyle = 'rgba(232,218,186,.55)';
    ctx.textAlign = 'left';
    ctx.fillText('岸边', padX + 4, trackY + trackH + 12);
    ctx.textAlign = 'right';
    ctx.fillText('深水', padX + trackW - 4, trackY + trackH + 12);

    if (mood === 'danger') {
      ctx.strokeStyle = `rgba(210,60,42,${.28 + .18 * Math.sin(animT * 14)})`;
      ctx.lineWidth = 5;
      ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
    }
  };

  /** 画 cast 阶段的半弧蓄力墨尺 */
  const drawCastArc = (cx, cy) => {
    const r = 68, a0 = Math.PI * .78, a1 = Math.PI * 1.48, span = a1 - a0;
    ctx.save();
    // 底槽
    ctx.strokeStyle = 'rgba(20,18,15,.58)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();

    // 金色完美区 [76, 94]
    const sa0 = a0 + span * (R.castSweet[0] / 100);
    const sa1 = a0 + span * (R.castSweet[1] / 100);
    ctx.strokeStyle = 'rgba(228,182,76,.88)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, r, sa0, sa1); ctx.stroke();

    // 蓄力填充
    const k = Math.max(0, Math.min(1, sess.castPower / 100));
    if (k > .01) {
      const inSweet = sess.castPower >= R.castSweet[0] && sess.castPower <= R.castSweet[1];
      ctx.strokeStyle = inSweet ? '#ffe38d' : '#7fd1b0';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, r, a0, a0 + span * k); ctx.stroke();
    }

    // 指针
    const pa = a0 + span * k;
    const px = cx + Math.cos(pa) * r, py = cy + Math.sin(pa) * r;
    ctx.fillStyle = '#fff3cf';
    ctx.strokeStyle = '#3b2b18';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.font = '600 11px Noto, sans-serif';
    ctx.fillStyle = 'rgba(42,32,20,.8)';
    ctx.textAlign = 'center';
    ctx.fillText('深潭', cx + Math.cos(sa0 + (sa1 - sa0) * .5) * (r + 16), cy + Math.sin(sa0 + (sa1 - sa0) * .5) * (r + 16) + 3);
    ctx.fillText('浅滩', cx + Math.cos(a0) * (r + 18), cy + Math.sin(a0) * (r + 18) + 4);
    ctx.restore();
  };

  const drawCanvas = (dt) => {
    animT += dt;
    if (sess.callout && sess.callout.seq !== lastCalloutSeq) {
      lastCalloutSeq = sess.callout.seq;
      pushCallout(sess.callout.text, sess.callout.tone);
    }

    const mood = moodOf(), reel = sess.phase === 'reel', hold = isHolding();
    const tens = Math.max(0, Math.min(100, sess.tension));

    // 天空宣纸渐变
    const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    sky.addColorStop(0, pal.sky0);
    sky.addColorStop(1, pal.sky1);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, WATER_Y);

    drawBackdrop();

    // 水体分层渲染
    const wt = ctx.createLinearGradient(0, WATER_Y, 0, H);
    wt.addColorStop(0, pal.top);
    wt.addColorStop(.45, pal.mid);
    wt.addColorStop(1, pal.bot);
    ctx.fillStyle = wt;
    ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

    // 水下光柱
    ctx.fillStyle = pal.ray;
    for (let i = 0; i < 4; i++) {
      const rx = 80 + i * 130 + Math.sin(animT * .4 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(rx, WATER_Y);
      ctx.lineTo(rx + 36, WATER_Y);
      ctx.lineTo(rx - 22, H);
      ctx.lineTo(rx - 68, H);
      ctx.closePath();
      ctx.fill();
    }

    // 摇曳水草
    ctx.strokeStyle = pal.weed;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const wx = 44 + i * 18, sw = Math.sin(animT * 1.4 + i * .9) * 8;
      ctx.beginPath();
      ctx.moveTo(wx, H);
      ctx.quadraticCurveTo(wx + sw, H - 46, wx + sw * 1.4, H - 72 - (i % 3) * 18);
      ctx.stroke();
    }

    // 寒山冰裂纹理
    if (spot.map === 'snow') {
      ctx.strokeStyle = 'rgba(232,244,252,.26)';
      ctx.lineWidth = 1.2;
      for (const [x0, y0, x1, y1] of [[30, 138, 118, 160], [118, 160, 184, 146], [42, 224, 152, 210], [340, 232, 430, 218]]) {
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }

    // 情绪微晕
    if (mood === 'stun') {
      ctx.fillStyle = `rgba(230,192,84,${.16 + .06 * Math.sin(animT * 10)})`;
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    } else if (mood === 'danger' || (reel && sess.surging)) {
      ctx.fillStyle = `rgba(196,62,44,${.16 + .08 * Math.sin(animT * 12)})`;
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    } else if (mood === 'bite') {
      ctx.fillStyle = `rgba(236,192,76,${.16 + .08 * Math.sin(animT * 12)})`;
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    }

    // 水面墨波线
    ctx.strokeStyle = reel && sess.surging ? 'rgba(255,212,196,.38)' : 'rgba(244,238,220,.26)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const yy = WATER_Y + 8 + i * 26 + Math.sin(animT * 1.4 + i) * 1.5;
      const len = 64 + (i % 3) * 34;
      const xx = ((i * 125 + animT * (reel && sess.surging ? 28 : 10)) % (W + len)) - len * .6;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.quadraticCurveTo(xx + len * .5, yy - 1.5, xx + len, yy);
      ctx.stroke();
    }

    // 岸边分割线
    ctx.strokeStyle = 'rgba(43,33,26,.24)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, WATER_Y); ctx.lineTo(W, WATER_Y); ctx.stroke();

    // 浮漂与水下鱼影坐标
    const bobBaseX = reel ? 110 + (sess.fishPos / 100) * 340 : sess.phase === 'cast' ? 372 : 245 + (1 - sess.castPower / 100) * 115;
    const bobX = bobBaseX + (reel && sess.surging ? Math.sin(animT * 30) * 5 : 0);
    const bobSink = sess.phase === 'bite' ? 14 : (sess.nibbleFx > 0 ? Math.sin(animT * 26) * 4 + 3 : (reel && sess.surging ? 8 : Math.sin(animT * 2.6) * 2.4));
    const bobY = WATER_Y + 34 + bobSink;

    if (sess.phase === 'wait' && (sess.wait < .9 || sess.nibbleFx > 0)) {
      const k = Math.min(1, 1 - Math.max(0, sess.wait) / .9);
      drawFishShadow(bobX - 58 + k * 34, bobY + 26, sess.fish?.shape || 'broad', .78, -.08, Math.sin(animT * 9), .22 + k * .22, '#0e1f1c');
    } else if (sess.phase === 'bite') {
      drawFishShadow(bobX - 18, bobY + 14, sess.fish?.shape || 'broad', .92, -.16, Math.sin(animT * 18), .52, '#0f211e', sess.fish?.rare ? '#e2b14a' : null);
    } else if (reel) {
      const wag = Math.sin(animT * (sess.stunT > 0 ? 6 : sess.surging ? 30 : 15));
      const ang = sess.stunT > 0 ? 0 : (sess.fishVel < -4 ? Math.PI : 0) + (sess.surging ? Math.sin(animT * 22) * .18 : -.04);
      const scale = (sess.fish?.rare ? 1.15 : .98) + (sess.stunT > 0 ? .06 : 0);
      const tint = sess.stunT > 0 ? '#5b4b1e' : sess.surging ? '#4f1812' : '#0f2420';
      const glow = sess.stunT > 0 ? '#f4cf66' : sess.fish?.rare ? '#d6a444' : null;
      drawFishShadow(bobX, bobY + 24, sess.fish?.shape || 'broad', scale, ang, wag, .62, tint, glow);
    } else if (sess.phase === 'escaped') {
      drawFishShadow(bobX - 88, bobY + 28, sess.fish?.shape || 'broad', .86, .12, Math.sin(animT * 16), .24, '#0f211e');
    }

    // 右侧岸石与木桩
    ctx.fillStyle = pal.bank;
    ctx.beginPath();
    ctx.moveTo(W, H);
    ctx.lineTo(W - 118, H);
    ctx.quadraticCurveTo(W - 88, WATER_Y + 42, W - 76, WATER_Y + 6);
    ctx.lineTo(W, WATER_Y - 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.bankHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W - 118, H);
    ctx.quadraticCurveTo(W - 88, WATER_Y + 42, W - 76, WATER_Y + 6);
    ctx.lineTo(W, WATER_Y - 10);
    ctx.stroke();

    // 竹竿（cast 蓄力后仰，reel 随张力弹性弯曲）
    const pullBack = sess.phase === 'cast' ? (sess.castPower / 100) * 42 : 0;
    const bend = (reel ? 16 + tens * .5 + (sess.surging ? 24 : 0) : sess.phase === 'bite' ? 14 : 6) + Math.sin(animT * (sess.surging ? 24 : 3)) * (sess.surging ? 4.5 : 1);
    const tipX = 438 + pullBack + bend * .22 - (hold && reel ? 16 : 0);
    const tipY = 24 + bend * .72 - pullBack * .24;
    const baseX = W - 18, baseY = WATER_Y + 14;
    ctx.strokeStyle = '#2d2115';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.quadraticCurveTo(526 + pullBack * .4, 24 + bend * .18, tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = '#a88c58';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY - 1);
    ctx.quadraticCurveTo(526 + pullBack * .4, 23 + bend * .18, tipX, tipY);
    ctx.stroke();

    // cast 阶段在竿旁画半弧蓄力墨尺
    if (sess.phase === 'cast') drawCastArc(498, 96);

    // 鱼线
    if (sess.phase !== 'snapped' && sess.phase !== 'caught') {
      const slack = reel && (sess.surging || !sess.inZone || hold) ? 2 : 18;
      const midX = (tipX + bobX) * .5 + (reel && sess.surging ? Math.sin(animT * 38) * 4 : 0);
      const midY = (tipY + bobY) * .5 + slack;
      ctx.strokeStyle = tens > 70 ? '#e03e2c' : tens > 38 ? '#d68842' : '#f6edd8';
      ctx.lineWidth = tens > 65 ? 2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(midX, midY, bobX, bobY - 10);
      ctx.stroke();
    } else if (sess.phase === 'snapped') {
      ctx.strokeStyle = '#d64531';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(tipX - 24, tipY + 34, tipX - 8, tipY + 62);
      ctx.stroke();
    }

    // 定期生成水波纹
    rippleAcc += dt;
    const ripGap = sess.phase === 'bite' ? .2 : (sess.joltFx > 0 ? .1 : (reel && sess.surging ? .14 : .62));
    if (rippleAcc >= ripGap && !sess.done && sess.phase !== 'cast') {
      rippleAcc = 0;
      const rCol = sess.stunT > 0 ? '#ffe082' : mood === 'bite' ? '#f8d268' : (reel && sess.surging) ? '#ffb4a0' : '#f0e7d0';
      spawnRipple(bobX, bobY + 4, mood === 'bite' ? 54 : (reel && sess.surging ? 44 : 30), rCol, mood === 'bite' ? .8 : .48);
      if (reel && (sess.surging || sess.inZone)) spawnSplash(bobX, bobY + 2, sess.surging ? 4 : 1, rCol);
    }

    // 水波纹圆环
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += dt * (mood === 'bite' ? 72 : 44);
      const k = 1 - rp.r / rp.maxR;
      if (k <= 0) { ripples.splice(i, 1); continue; }
      ctx.strokeStyle = rp.col;
      ctx.globalAlpha = k * rp.a;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * .32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 抖竿金环冲击波
    if (sess.joltFx > 0) {
      ctx.strokeStyle = '#ffe38c';
      ctx.globalAlpha = sess.joltFx * .85;
      ctx.lineWidth = 3.2 * sess.joltFx;
      const jr = (1 - sess.joltFx) * 86 + 16;
      ctx.beginPath();
      ctx.ellipse(bobX, bobY + 12, jr, jr * .4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 浮漂（非 cast 非 caught）
    if (sess.phase !== 'cast' && sess.phase !== 'caught') {
      ctx.save();
      ctx.translate(bobX, bobY);
      ctx.rotate(reel && sess.surging ? Math.sin(animT * 26) * .42 : Math.sin(animT * 2.2) * .06);
      ctx.strokeStyle = '#2b1e14';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 8); ctx.stroke();
      ctx.fillStyle = '#c83e2b';
      ctx.beginPath(); ctx.ellipse(0, -4, 4.8, 6.8, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#faf1dc';
      ctx.beginPath(); ctx.ellipse(0, -4, 4.8, 6.8, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#2b211a';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(0, -4, 4.8, 6.8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // 咬钩瞬间收缩的「神钩」金环
      if (sess.phase === 'bite') {
        const k = Math.max(0, 1 - sess.biteElapsed / R.perfectBite);
        if (k > 0) {
          ctx.strokeStyle = '#ffe384';
          ctx.lineWidth = 2.6;
          ctx.globalAlpha = .85;
          ctx.beginPath();
          ctx.arc(bobX, bobY - 4, 14 + k * 28, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.font = '700 18px Brush, KaiTi, serif';
        ctx.fillStyle = '#ffe68c';
        ctx.strokeStyle = '#3d1d12';
        ctx.lineWidth = 3.5;
        ctx.textAlign = 'center';
        ctx.strokeText('提！', bobX, bobY - 28 - Math.sin(animT * 18) * 3);
        ctx.fillText('提！', bobX, bobY - 28 - Math.sin(animT * 18) * 3);
      }
    } else if (sess.phase === 'caught') {
      // 起鱼跃水瞬间
      const jump = Math.sin(Math.min(1, animT * 2.2) * Math.PI * .5);
      drawFishShadow(340 + jump * 24, WATER_Y - 8 - Math.sin(animT * 2.8) * 14, sess.fish?.shape || 'broad', sess.fish?.rare ? 1.25 : 1.08, -.52, Math.sin(animT * 18), .95, sess.fish?.rare ? '#c88d26' : '#3d7466', sess.fish?.rare ? '#ffde7d' : null);
    }

    // 溅起水珠
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 165 * dt;
      sp.life -= dt;
      if (sp.life <= 0) { splashes.splice(i, 1); continue; }
      ctx.fillStyle = sp.col;
      ctx.globalAlpha = Math.max(0, sp.life / sp.max);
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 飘落点缀（竹叶 / 桃花 / 落叶 / 雪花）
    for (const fl of flakes) {
      fl.x += fl.v * dt + Math.sin(animT * 1.4 + fl.p) * 6 * dt;
      fl.y += (pal.flake === 'snow' ? 20 : 12) * dt;
      if (fl.x > W + 8) fl.x = -8;
      if (fl.y > WATER_Y + 55) { fl.y = -6; fl.x = Math.random() * W * .85; }
      ctx.fillStyle = pal.flakeCol;
      ctx.globalAlpha = pal.flake === 'snow' ? .68 : .48;
      ctx.beginPath();
      if (pal.flake === 'bamboo') ctx.ellipse(fl.x, fl.y, fl.s * 2.4, fl.s * .55, .42, 0, Math.PI * 2);
      else ctx.arc(fl.x, fl.y, fl.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 内嵌控鱼横轨
    if (reel) drawReelHud(mood);

    // 落竿波纹
    if (sess.castFx > 0) {
      ctx.strokeStyle = sess.perfectCast ? '#ffe284' : 'rgba(255,248,228,.7)';
      ctx.globalAlpha = sess.castFx;
      ctx.lineWidth = sess.perfectCast ? 2.8 : 2;
      ctx.beginPath();
      ctx.ellipse(bobX, bobY + 4, (1 - sess.castFx) * 44 + 8, (1 - sess.castFx) * 14 + 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 浮墨大字（「落竿如针」「神钩破水」「抖竿破劲」）
    for (let i = floats.length - 1; i >= 0; i--) {
      const fl = floats[i];
      fl.t += dt;
      if (fl.t >= fl.dur) { floats.splice(i, 1); continue; }
      const k = fl.t / fl.dur;
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.min(1, k * 3.5) * Math.PI * .5) * (1 - k * k);
      ctx.font = '400 26px Brush, KaiTi, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = fl.tone === 'jade' ? '#b8f5da' : '#ffe38d';
      ctx.strokeStyle = '#241a12';
      ctx.lineWidth = 4;
      const yy = fl.y - k * 36;
      ctx.strokeText(fl.text, fl.x, yy);
      ctx.fillText(fl.text, fl.x, yy);
      ctx.restore();
    }

    // 淡宣纸肌理覆盖
    const pat = getPaperPattern(ctx);
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, W, H);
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
      if (!viaKey || performance.now() - ended > 350) restart();
      return;
    }
    if (sess.phase === 'wait') {
      sess.hook();
      spawnRipple(245 + (1 - sess.castPower / 100) * 115, WATER_Y + 34, 34, '#f4ebd4', .58);
      renderDom();
      return;
    }
    if (sess.phase === 'bite') {
      sess.hook();
      spawnSplash(245 + (1 - sess.castPower / 100) * 115, WATER_Y + 30, 12, '#f8d772');
      spawnRipple(245 + (1 - sess.castPower / 100) * 115, WATER_Y + 34, 52, '#f8d772', .78);
    }
    if (viaKey) keyHeld = true;
    else pointerHeld = true;
    renderDom();
  };

  const triggerJolt = () => {
    if (sess.jolt()) {
      const bx = 110 + (sess.fishPos / 100) * 340;
      spawnSplash(bx, WATER_Y + 34, 14, '#ffe38c');
      spawnRipple(bx, WATER_Y + 36, 62, '#ffe38c', .85);
      renderDom();
    }
  };

  const onPointerUp = () => {
    if (pointerHeld && sess.phase === 'cast' && sess.casting) sess.releaseCast();
    pointerHeld = false;
  };
  const onBlur = () => { pointerHeld = false; keyHeld = false; };

  const onKeyDown = e => {
    if (e.code === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      cleanup(); ui.close();
      return;
    }
    if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) triggerJolt();
      return;
    }
    if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      if (!e.repeat) pressDown(true);
    }
  };
  const onKeyUp = e => {
    if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter') {
      if (keyHeld && sess.phase === 'cast' && sess.casting) sess.releaseCast();
      keyHeld = false;
    }
  };

  for (const q of [actBtn, stage]) {
    q.addEventListener('pointerdown', e => {
      if (e.button === 2) { e.preventDefault(); triggerJolt(); return; }
      if (e.button !== 0) return;
      e.preventDefault();
      pressDown(false);
    });
    q.addEventListener('contextmenu', e => e.preventDefault());
  }
  joltBtn.onclick = () => triggerJolt();
  leaveBtn.onclick = () => { cleanup(); ui.close(); };

  addEventListener('pointerup', onPointerUp);
  addEventListener('pointercancel', onPointerUp);
  addEventListener('blur', onBlur);
  addEventListener('keydown', onKeyDown, true);
  addEventListener('keyup', onKeyUp, true);

  const w = ui.frame(spot.name, box, 'fish-win');
  w.classList.add('fish-shade');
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
