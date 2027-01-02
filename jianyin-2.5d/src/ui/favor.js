import { showTownLife } from './townLife.js';
import { showRealm } from './realm.js';
import { FAVOR as F, relations, owing } from '../data/favor.js';
import { HOUSES, REGIONS } from '../data/roads.js';
import { takeBill, canTake } from '../game/favor.js';
import { pinZone } from '../game/directions.js';

function markElder(ui) {
  const g=ui.G, here=g.map.id==='town', next=here?'town':g.route(g.map.id,'town');
  const point=here?g.npcs.find(n=>n.talk==='elder'):g.map.exits.find(e=>e.to===next);
  if(!point)return g.toast('此地暂时不能前往青溪镇');
  ui.close();
  pinZone(g,{id:'favor-elder',x:point.x,z:point.z,name:here?'药铺':'经'+REGIONS[next]+'回镇',guide:here?'elder':undefined});
}

function showFavor(ui,box) {
  const g=ui.G,s=g.save,w=s.road,f=s.flags;
  const {escort,heat,herbs}=relations(s);
  const gift=owing(s);
  const bill=f.waybill;
  const numbers=[escort,heat,herbs];
  const tier=[escort>=F.relief?3:escort>=F.contract?2:escort>0?1:0,Math.min(3,heat),Math.min(3,herbs)];
  const tips=[
    bill?'第'+bill+'趟亲护委托已接下。击退至少一名劫车刀客，护住药车，多得 '+F.pay+' 两。':
      escort>=F.contract?'可接下一趟亲护委托。亲自击退劫匪并护住药车，另得 '+F.pay+' 两。':'护住一趟药车或替镖局押镖，攒够 2 点交情，沈镖头便会托你办事。',
    heat>=F.vendetta?'追兵会在听竹林或赤沙寨找上门。击退一人消去 3 点旧怨，避开只能暂时甩掉他。':'护车与夺回失药都会结怨。满 3 点后，赤沙寨会派人寻仇。',
    gift?'白老郎中为你留了 '+gift+' 份谢礼。去青溪镇药铺，每份可领 '+F.pills+' 瓶金创药。':'救车、押镖各得 1 点，追回失药得 2 点。每 2 点可向白老郎中领一份药。',
  ];
  const alert=f.huntStarted?'追兵已出动':f.huntWarned?'追兵将至':f.huntRest>w.time?'追兵暂退':'击退追兵 '+(f.huntersBeaten||0)+' 人';
  const extra=[escort>=F.relief?'遇袭会有快马接应':'满 4 点必有援手',alert,'已领 '+(f.giftsTaken||0)+' 份'];
  box.innerHTML=`<p class="favor-summary">护车 ${w.rescued} 趟　·　追回失药 ${f.recoveredLoads||0} 次　·　亲护交差 ${f.waybillPaid||0} 次</p>`+
    HOUSES.map((d,i)=>`<article class="favor-row"><div><h4>${d.name}</h4><b>${F.tiers[i][tier[i]]}</b>
      <small>${['交情','旧怨','人情'][i]}　${numbers[i]}</small></div><p>${tips[i]}</p>
      <div class="favor-action"><strong>${extra[i]}</strong></div></article>`).join('');
  const actions=box.querySelectorAll('.favor-action');
  const action=(i,text,fn,disabled)=>{
    const el=document.createElement('button');
    el.type='button';el.textContent=text;el.disabled=disabled;el.onclick=fn;
    actions[i].append(el);
  };
  if(!bill && escort>=F.contract) action(0,canTake(g)?'接下委托':'暂不能接',()=>{
    if(takeBill(g))showFavor(ui,box);
  },!canTake(g));
  if(gift) action(2,'去药铺',()=>markElder(ui),!!(g.escort||g.arena||g.quests.duel||g.guide.active));
}

export function addFavorTab(ui,sheet) {
  const body=document.createElement('div'),people=document.createElement('div');
  while(sheet.firstChild)body.append(sheet.firstChild);
  const nav=document.createElement('nav');
  nav.className='road-tabs';
  nav.innerHTML='<button>商路消息</button><button>江湖人情</button><button>青溪百态</button><button>江湖风声</button>';
  const town=document.createElement('div'), realm=document.createElement('div'), pages=[body,people,town,realm];
  const select=index=>{
    pages.forEach((page,i)=>{
      page.hidden=i!==index;
      nav.children[i].setAttribute('aria-pressed',String(i===index));
    });
    if(index===1)showFavor(ui,people);
    if(index===2)showTownLife(ui,town);
    if(index===3)showRealm(ui,realm);
    sheet.closest('.body')?.scrollTo(0,0);
  };
  for(const [i,button] of Array.from(nav.children).entries())button.onclick=()=>select(i);
  sheet.append(nav,...pages);
  // 药车正遇袭时先看商路，平时先看这一旬的风声。
  const w=ui.G.save.road;
  select(w.cart?.phase==='raid' || ui.G.save.flags.stolenLoad || !ui.G.save.realm?.events.length ? 0 : 3);
}
