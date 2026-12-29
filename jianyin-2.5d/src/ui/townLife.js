import { TOWN_FOLK, TOWN_PERIODS } from '../data/town.js';
import { TOWN_CASES, LIFE } from '../data/folkLife.js';
import { REGIONS } from '../data/roads.js';
import { currentCase, itinerary, markFolk } from '../game/folkLife.js';
import { pinZone } from '../game/directions.js';

function locate(ui,folk) {
  const g=ui.G, local=g.map.id==='town';
  if(local){ui.close();markFolk(g,folk.id);return;}
  const next=g.route(g.map.id,'town');
  const target=g.map.exits.find(e=>e.to===next);
  if(!target)return g.toast('暂时找不到路');
  ui.close();
  const id='folk-'+folk.id;
  pinZone(g,{id,x:target.x,z:target.z,name:'经'+REGIONS[next]+'回青溪镇'});
}

export function showTownLife(ui,box) {
  const g=ui.G,s=g.save,c=currentCase(s);
  const local=g.map.id==='town';
  const locked=!!(g.guide.active || g.escort || g.arena || g.rematch || g.quests.duel || g.boss);
  const which=c.e.cast[0], person=TOWN_FOLK.find(f=>f.id===which);
  const state=c.t>=c.finish&&!c.done?'已散场':c.done?'已落定':c.decided?'正在办事':c.helped?'已相助':c.open?'求助中':'赶路中';
  const hint=c.t>=c.finish&&!c.done?'这一场已经散了，下个时段再来看看。':c.done?c.e.result[c.success?0:1]:c.decided?(c.success?c.e.yes:c.e.no):
    c.helped?'你已经帮了忙，等他们办完，风闻里会有消息。':c.open?c.e.detail:
    person.name+'正要去'+c.e.place+'，稍后可以跟过去看看。';
  box.innerHTML=`<div class="life-times">${TOWN_PERIODS.map((period,i)=>
    `<div class="${i===c.k?'current':''}"><b>${period.name}</b><span>${TOWN_CASES[i].title}</span></div>`).join('')}</div>
    <section class="life-case"><div><small>${c.e.place} · ${state}</small><h4>${c.e.title}</h4>
    <p>${hint}</p>${c.open?'<p class="life-help">靠近按 '+g.controls.name('use')+' 交谈 · '+c.e.action+' · 还剩 '+Math.ceil(LIFE.decide-c.t)+' 秒</p>':''}</div>
    <button class="life-guide">${local?'找'+person.name:'回青溪镇'}</button></section>
    <div class="life-label"><b>青溪镇民</b><small>点人物标路 · ${Math.ceil(LIFE.period-c.t)} 秒后换班</small></div>
    <div class="life-list"></div>`;
  const lead=box.querySelector('.life-guide');
  lead.disabled=locked;
  lead.onclick=()=>locate(ui,person);
  const list=box.querySelector('.life-list');
  TOWN_FOLK.forEach((d,i)=>{
    const member=local&&g.npcs.find(n=>n.folkId===d.id);
    const plan=itinerary(s,i);
    const b=document.createElement('button');
    b.className='life-person';
    b.disabled=locked;
    b.classList.toggle('involved',plan.part>=0 && !c.done);
    b.setAttribute('aria-pressed',String(g.pin?.folkId===d.id));
    b.innerHTML=`<b>${d.name}</b><span>${member?.job||plan.job}</span>`;
    b.title=local?'在小地图追踪'+d.name:'标出回镇的路';
    b.onclick=()=>locate(ui,d);
    list.append(b);
  });
}
