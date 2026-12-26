import { REMEDIES, HEALS, readyRecipe, stock } from '../data/medicine.js';
import { HERBS } from '../data/materials.js';
import { herbOf, lacking, loose } from '../game/materials.js';
import { brew } from '../game/medicine.js';

export function pharmacy(ui) {
  const g=ui.G, s=g.save;
  const group=document.createElement('div');
  const count=document.createElement('p');
  count.className='dim';
  count.textContent='药材 '+s.herbs+' 份'+(loose(s)?'，其中寻常草药 '+loose(s)+' 份可抵任意一味':'')+'　　银两 '+s.silver+' 两　　副药可在行囊中更换';
  group.append(count);
  for (const [id,m] of Object.entries(REMEDIES)) {
    const unlocked=readyRecipe(s,id);
    const need=Object.entries(m.need).map(([k,n])=>HERBS[k].name+' '+herbOf(s,k)+'/'+n).join('　')+'　'+m.price+' 两银';
    const row=ui.card('med_'+id,m.color,m.name+'　×'+stock(s,id),m.desc+'<br>'+ (unlocked?need:m.lv?'境界到第 '+m.lv+' 重得方':'完成「药渣」得方'));
    const b=document.createElement('button');
    b.textContent= !unlocked?'未得方':lacking(s,m.need)?'药材不足':s.silver<m.price?'银两不足':'炼制';
    b.disabled=b.textContent!=='炼制';
    b.onclick=()=>{ if(brew(g,id)) pharmacy(ui); };
    row.append(b);
    group.append(row);
  }
  ui.frame('炼药',group,'wide');
}

export function medicineBag(ui,box) {
  const g=ui.G,s=g.save, title=document.createElement('h3');
  title.textContent='副药';
  box.classList.add("supplies");
  const heals=document.createElement('h3'); heals.textContent='疗伤药'; box.append(heals);
  for (const id of HEALS) if (stock(s,id) || id==='pill') box.append(ui.card('med_'+id,REMEDIES[id].color,REMEDIES[id].name+' ×'+stock(s,id),REMEDIES[id].desc));
  const tip=document.createElement('p'); tip.className='dim'; tip.textContent='按 '+g.controls.name('pill')+' 服用，自动挑够用的那一档。'; box.append(tip);
  box.append(title);
  const priority=id=>(s.secondary===id ? 2 : stock(s,id) ? 1 : 0);
  for (const [id,m] of Object.entries(REMEDIES).sort(([a],[b])=>priority(b)-priority(a))) {
    if (m.heal || !readyRecipe(s,id)) continue;
    const on=s.secondary===id;
    const q=document.createElement('button');
    q.disabled=on || !stock(s,id);
    q.textContent=on?'已备':'备上';
    q.onclick=()=>{ s.secondary=id; g.persist(true); ui.redo('bag'); };
    const row=ui.card('med_'+id,m.color,m.name+' ×'+stock(s,id),m.desc,on);
    row.append(q); box.append(row);
  }
}
