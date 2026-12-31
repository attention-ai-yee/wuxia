// 钓鱼深墨水景画布界面、行囊鱼篓页签与酒肆烹鱼卖鱼窗口
import { FISH, FISH_DISHES, FISHING_RULE as R, STYLE_LABEL, fishOfMap, formatWeight } from '../data/fishing.js';
import { ATLAS } from '../data/maps.js';
import { FishingSession, ensureFish, totalFish, sellFish, fishForDish, cookFishDish } from '../game/fishing.js';
import { tabs } from './gear.js';
import { FishingScene } from './fishingScene.js';

const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

const WATER_MAPS = ['town', 'grove', 'valley', 'snow'];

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

/** 垂钓：取景实际江湖水面。四阶段控件共用同一张宣纸面板。 */
export function openFishing(ui, spot, fishOverride) {
  const g=ui.G, sess=g.fishing=new FishingSession(g,spot,fishOverride);
  const box=el(`<div class="fish-ui">
    <div class="fish-meta"><span class="fish-loc">${ATLAS[spot.map][2]}</span><div class="fish-phases" aria-label="垂钓阶段"><span data-phase="cast">抛竿</span><span data-phase="wait">候漂</span><span data-phase="bite">提竿</span><span data-phase="reel">收线</span></div><span class="fish-meta-r"><em class="fish-streak" hidden></em><b class="fish-bag-cnt"></b></span></div>
    <div class="fish-stage"><canvas class="fish-canvas" aria-label="实景垂钓水面"></canvas><div class="fish-water-hint" hidden>提竿！</div></div>
    <div class="fish-panel">
      <div class="fish-status"><strong class="fish-state"></strong><span class="fish-note"></span></div>
      <div class="fish-readout">
        <div class="fish-cast-control"><div class="fish-meter-label"><span>抛竿力度</span><b class="fish-cast-num"></b></div><div class="fish-meter fish-cast-meter"><i class="fish-sweet"></i><i class="fish-cast-mark"></i></div><div class="fish-scale"><span>浅滩</span><span>深潭</span></div></div>
        <div class="fish-wait-control" hidden><div class="fish-wait-rings"><i></i><i></i><i></i></div><span class="fish-wait-text"></span></div>
        <div class="fish-reel-control" hidden><div class="fish-stats"><div><span>收线</span><b class="fish-progress-num"></b><div class="fish-meter"><i class="fish-progress-fill"></i></div></div><div><span>线力</span><b class="fish-tension-num"></b><div class="fish-meter"><i class="fish-tension-fill"></i></div></div><div><span>内劲</span><b class="fish-qi-num"></b><div class="fish-meter"><i class="fish-qi-fill"></i></div></div></div><div class="fish-track" aria-label="游鱼控势"><i class="fish-zone"></i><span class="fish-target">${fishSvg('slim',false)}</span></div><div class="fish-scale"><span>松手回落</span><span>按住右移</span></div></div>
        <div class="fish-result" hidden></div>
      </div>
      <div class="fish-bar-act"><button class="fish-act"></button><button class="fish-jolt" hidden disabled>抖竿破劲</button><button class="ghost fish-leave">收竿离开</button></div>
      <div class="fish-how"><span><kbd>空格</kbd>或左键</span><span><kbd>E</kbd>抖竿</span><span><kbd>Esc</kbd>离开</span></div>
    </div>
  </div>`);
  const $=q=>box.querySelector(q), stage=$('.fish-stage'), noteEl=$('.fish-note'), resultEl=$('.fish-result'), actBtn=$('.fish-act'), joltBtn=$('.fish-jolt');
  const view=new FishingScene(g,spot,$('.fish-canvas'));
  let pointerHeld=false,keyHeld=false,raf=0,last=performance.now(),ended=0,resultShown=false,closed=false;
  const holding=()=>pointerHeld||keyHeld;
  const pct=v=>Math.max(0,Math.min(100,v));
  const width=(sel,v)=>$(sel).style.width=pct(v)+'%';
  const pctText=(sel,v)=>$(sel).textContent=Math.floor(pct(v))+'%';
  const stateLabels={cast:'抛竿',wait:'候漂',bite:'提竿',reel:'收线',caught:'起鱼',escaped:'鱼已逃脱',snapped:'鱼线崩断'};
  const render=()=>{
    const phase=sess.phase,reel=phase==='reel',done=sess.done,hold=holding();
    const mood=reel?(sess.stunT>0?'stun':sess.tension>70?'danger':sess.inZone?'go':'no'):phase;
    box.dataset.phase=phase;box.dataset.mood=mood;stage.dataset.mood=mood;
    $('.fish-state').textContent=stateLabels[phase]||'垂钓';noteEl.textContent=sess.note;
    $('.fish-bag-cnt').textContent=`鱼篓 ${totalFish(g.save)} 尾`;
    const streak=$('.fish-streak');streak.hidden=(sess.streak||0)<2;streak.textContent=`连中 ${sess.streak||0}`;
    const phases=['cast','wait','bite','reel'],idx=done?4:phases.indexOf(phase);
    for(const step of box.querySelectorAll('[data-phase]')){
      const i=phases.indexOf(step.dataset.phase);step.classList.toggle('on',i===idx);step.classList.toggle('past',i<idx);
    }
    $('.fish-water-hint').hidden=phase!=='bite';
    $('.fish-cast-control').hidden=phase!=='cast';$('.fish-wait-control').hidden=phase!=='wait'&&phase!=='bite';
    $('.fish-reel-control').hidden=!reel;resultEl.hidden=!done;
    $('.fish-cast-num').textContent=Math.floor(sess.castPower)+'%';
    $('.fish-cast-mark').style.left=pct(sess.castPower)+'%';
    const sweet=$('.fish-sweet');sweet.style.left=R.castSweet[0]+'%';sweet.style.width=(R.castSweet[1]-R.castSweet[0])+'%';
    $('.fish-wait-text').textContent=phase==='bite'?'浮漂沉下，立即提竿':'静候浮漂沉下';
    if(reel){
      pctText('.fish-progress-num',sess.progress);width('.fish-progress-fill',sess.progress);
      pctText('.fish-tension-num',sess.tension);width('.fish-tension-fill',sess.tension);
      pctText('.fish-qi-num',sess.qi);width('.fish-qi-fill',sess.qi);
      const zone=$('.fish-zone'),l=pct(sess.zonePos-sess.zoneWidth*.5),r=pct(sess.zonePos+sess.zoneWidth*.5);
      zone.style.left=l+'%';zone.style.width=(r-l)+'%';
      $('.fish-target').style.left=pct(sess.fishPos)+'%';
    }
    const ready=reel&&sess.qi>=100;joltBtn.hidden=!reel;joltBtn.disabled=!ready;joltBtn.classList.toggle('ready',ready);
    joltBtn.textContent=ready?'抖竿破劲！':'抖竿破劲';
    actBtn.classList.toggle('down',hold&&(reel||phase==='cast'));
    actBtn.textContent=done?'再抛一竿':phase==='cast'?(sess.casting?'松手抛竿':'按住蓄力'):phase==='wait'?'静候咬钩':phase==='bite'?'提竿！':hold?'控鱼中 · 松手回落':'按住右移控鱼';
    if(done&&!resultShown){
      ended=performance.now();resultShown=true;
      if(phase==='caught'){
        const f=sess.fish,have=g.save.fish?.bag?.[f.id]||0,tags=[];
        if(f.rare)tags.push('<em class="fish-tag rare">珍稀</em>');
        if(sess.grade==='king'&&!f.rare)tags.push('<em class="fish-tag rare">鱼王</em>');
        else if(sess.grade==='big')tags.push('<em class="fish-tag big">大尾</em>');
        if(sess.isFirstCatch)tags.push('<em class="fish-tag new">初获</em>');
        if(sess.isNewRecord&&!sess.isFirstCatch)tags.push('<em class="fish-tag rec">新纪录</em>');
        resultEl.className='fish-result caught'+(f.rare||sess.grade==='king'?' rare':'');
        resultEl.innerHTML=`<span class="fish-ic${f.rare?' rare':''}">${fishSvg(f.shape,f.rare)}</span><div><b>${f.name} · ${formatWeight(sess.weight)} ${tags.join(' ')}</b><p class="fr-meta">市价 ${f.price} 两 · ${STYLE_LABEL[f.style]||'稳游'} · 鱼篓已有 ${have} 尾</p><p class="fr-note">${f.note}</p></div>`;
      }else{resultEl.className='fish-result miss';resultEl.innerHTML=`<div><b>${phase==='snapped'?'鱼线崩断':'鱼已逃脱'}</b><p class="fr-note">${sess.note}</p></div>`;}
    }
  };
  const cleanup=()=>{if(closed)return;closed=true;cancelAnimationFrame(raf);removeEventListener('pointerup',onPointerUp);removeEventListener('pointercancel',onPointerUp);removeEventListener('blur',onBlur);removeEventListener('keydown',onKeyDown,true);removeEventListener('keyup',onKeyUp,true);if(ui.onClose===cleanup)ui.onClose=null;if(g.fishing===sess)g.fishing=null;};
  const restart=()=>{cleanup();openFishing(ui,spot);};
  const press=viaKey=>{actBtn.blur();if(sess.done){if(!viaKey||performance.now()-ended>350)restart();return;}if(sess.phase==='wait'){sess.hook();render();return;}if(sess.phase==='bite')sess.hook();if(viaKey)keyHeld=true;else pointerHeld=true;render();};
  const jolt=()=>{if(sess.jolt())render();};
  const onPointerUp=()=>{if(pointerHeld&&sess.phase==='cast'&&sess.casting)sess.releaseCast();pointerHeld=false;};
  const onBlur=()=>{pointerHeld=keyHeld=false;};
  const isAct=e=>['Space','KeyF','Enter'].includes(e.code);
  const onKeyDown=e=>{
    if(e.code==='Escape'){e.preventDefault();e.stopPropagation();cleanup();ui.close();return;}
    if(['KeyE','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat)jolt();return;}
    if(isAct(e)){e.preventDefault();e.stopPropagation();if(!e.repeat)press(true);}
  };
  const onKeyUp=e=>{if(isAct(e)){if(keyHeld&&sess.phase==='cast'&&sess.casting)sess.releaseCast();keyHeld=false;}};
  for(const target of [actBtn,stage]){target.addEventListener('pointerdown',e=>{if(e.button===2){e.preventDefault();jolt();return;}if(e.button!==0)return;e.preventDefault();press(false);});target.addEventListener('contextmenu',e=>e.preventDefault());}
  joltBtn.onclick=jolt;$('.fish-leave').onclick=()=>{cleanup();ui.close();};
  addEventListener('pointerup',onPointerUp);addEventListener('pointercancel',onPointerUp);addEventListener('blur',onBlur);addEventListener('keydown',onKeyDown,true);addEventListener('keyup',onKeyUp,true);
  const w=ui.frame(spot.name,box,'fish-win');w.classList.add('fish-shade');ui.onClose=cleanup;
  w.querySelector('.x').onclick=()=>{cleanup();ui.close();};w.onpointerdown=e=>{if(e.target===w){cleanup();ui.close();}};
  const loop=now=>{if(closed||!box.isConnected){cleanup();return;}const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;if(!location.hash.includes('manual'))sess.step(dt,holding());render();view.draw(sess,dt);raf=requestAnimationFrame(loop);};
  render();view.draw(sess,0);raf=requestAnimationFrame(loop);return sess;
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
