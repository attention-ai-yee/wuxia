import { addFavorTab } from './favor.js';
import { addTrail } from './pursuit.js';
import { ROAD, HOUSES, REGIONS } from '../data/roads.js';
import { market } from '../game/roadState.js';
import { pinZone } from '../game/directions.js';

const hour = w => Math.floor(w.time/ROAD.day)+1;
const title = w => {
  if (!w.started) return '镖局筹备药车';
  if (!w.cart) return '镖局整装中';
  return ({travel:'药车已出发',raid:'西路遇袭',safe:'劫匪已退'})[w.cart.phase];
};
const summary = w => {
  if (!w.started) return '取回师父的剑后，从青溪镇东门去听竹林。走进竹林西路，就能遇到第一趟药车。';
  if (!w.cart) return '下一趟药车约在 '+Math.ceil(w.next-w.time)+' 秒后动身。暂停时不计时。';
  if (w.cart.phase==='raid') return '还剩 '+w.cart.lives.filter(Boolean).length+' 名劫匪。药车还剩 '+Math.ceil(w.cart.hp/w.cart.max*100)+'% 耐久。击退劫车刀客，可得谢银 '+ROAD.silver+' 两。';
  return w.cart.phase==='safe' ? '药车已脱险，抵达后药行会补货。' : '镖师正从竹林西口赶往竹林深处。商队自行赶路，离开此地也会继续。';
};

export function addRoadButton(ui,win) {
  const button=document.createElement('button');
  button.className='road-open';
  const w=ui.G.save.road;
  button.textContent='江湖风闻'+(w.cart?.phase==='raid'?' · 药车遇袭':ui.G.save.flags.stolenLoad?' · 追赃':'');
  button.onclick=()=>showRoad(ui);
  win.querySelector('header .x').before(button);
}

function markRoad(ui) {
  const g=ui.G, local=g.map.id===ROAD.map;
  let x,z,label;
  if (local) {
    const c=g.save.road.cart;
    [x,z]=!g.save.road.started ? ROAD.path[0] : c && c.phase!=='travel' ? [c.x,c.z] : ROAD.path[ROAD.ambush];
    label='竹林药车';
  } else {
    const next=g.route(g.map.id,ROAD.map);
    const exit=g.map.exits.find(e=>e.to===next);
    if (!exit) return g.toast('此地暂时没有通往竹林的路');
    ({x,z}=exit);
    label='经'+REGIONS[next]+'去听竹林';
  }
  ui.close();
  pinZone(g,{id:'road-cart',x,z,name:label});
}

export function showRoad(ui) {
  const g=ui.G,w=g.save.road,c=w.cart;
  const sheet=document.createElement('div');
  sheet.className='road-news';
  const cost=['缺货 · 药价涨两成','平价 · 供应如常','充足 · 药价降一成半'][market(g.save)];
  sheet.innerHTML=`<div class="road-lead"><div class="road-seal">青溪<br>来报</div>
    <div><small>青溪镇　—　听竹林　·　第 ${hour(w)} 日</small>
    <h3>${title(w)}</h3><p>${summary(w)}</p></div>
    <button class="road-track">${g.pin?.id==='road-cart'?'收起路标':'标出路线'}</button></div>
    <div class="road-houses">${HOUSES.map((d,i)=>`<article><h4>${d.name}</h4>
    <div>${d.stat} <b>${w.power[i]}</b></div><i><span style="width:${w.power[i]}%"></span></i>
    <p>${d.text}</p></article>`).join('')}</div>
    <div class="road-stats"><b>金创药　${cost}</b><span>到达 ${w.passed}　遇劫失货 ${w.lost}　出手相救 ${w.rescued}</span></div>
    <h4>沿途消息</h4><ol>${w.news.map(n=>`<li><span>第 ${hour(n)} 日</span>${n.text}</li>`).join('')||'<li>镖局还没发车。到竹林西路走走，或去各地拔除营寨。</li>'}</ol>`;
  addTrail(ui,sheet);
  const track=sheet.querySelector('.road-track');
  track.onclick=()=>markRoad(ui);
  track.disabled=!!(g.escort || g.arena || g.quests.duel || g.guide.active);
  if (c?.phase==='raid') sheet.classList.add('urgent');
  addFavorTab(ui,sheet);
  ui.frame('江湖风闻',sheet,'road-window');
  ui.kind='road';
}
