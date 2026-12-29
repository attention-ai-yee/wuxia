import { cargo } from '../game/pursuit.js';
import { ROAD, REGIONS } from '../data/roads.js';
import { pinZone } from '../game/directions.js';

export function addTrail(ui,sheet) {
  const g=ui.G,a=cargo(g.save);
  if (!a) return;
  const findKeeper=a.hidden && !a.known;
  const target=findKeeper?'town':ROAD.map;
  const line=document.createElement('section');
  line.className='road-loss';
  const title=findKeeper?'失药 · 线索断了':a.hidden?'失药 · '+a.route.name:'追赃 · '+a.route.hint;
  const text=findKeeper?'回青溪酒肆向顾掌柜打听，或在竹林找药箱。':a.hidden?'赶到藏药处，靠近药箱取回。':'追上携药逃匪，击败他就能收回这批药材。';
  line.innerHTML=`<div><b>${title}</b><p>${text}</p></div><button class="trace-load"></button>`;
  const button=line.querySelector('button');
  button.textContent=g.pin?.id==='lost-load'?'收起路标':findKeeper?'去酒肆':a.hidden?'去找药':'追赶逃匪';
  button.disabled=!!(g.arena||g.escort||g.quests.duel||g.guide.active);
  button.onclick=()=>{
    const pin={id:'lost-load',name:findKeeper?'顾掌柜':a.hidden?'失药':'携药逃匪',x:a.x,z:a.z};
    if (g.map.id!==target) {
      const next=g.route(g.map.id,target);
      const exit=g.map.exits.find(e=>e.to===next);
      if (!exit) return g.toast('此地暂时无路可走');
      Object.assign(pin,{x:exit.x,z:exit.z,name:'经'+REGIONS[next]+'去'+REGIONS[target]});
    } else if (findKeeper) {
      pin.guide='keeper';
    }
    ui.close();
    pinZone(g,pin);
  };
  sheet.querySelector('.road-lead').after(line);
}
