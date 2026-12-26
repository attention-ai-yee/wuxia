import { REMEDIES, readyRecipe, stock } from '../data/medicine.js';
import { brew } from '../game/medicine.js';

export function pharmacy(ui) {
  const g=ui.G, s=g.save;
  const group=document.createElement('div');
  const count=document.createElement('p');
  count.className='dim';
  count.textContent='草药 '+s.herbs+' 株　　银两 '+s.silver+' 两　　副药可在行囊中更换';
  group.append(count);
  for (const [id,m] of Object.entries(REMEDIES)) {
    const unlocked=readyRecipe(s,id);
    const need=m.need+' 株草药，'+m.price+' 两银';
    const row=ui.card('med_'+id,m.color,m.name+'　×'+stock(s,id),m.desc+'<br>'+ (unlocked?need:'完成「药渣」得方'));
    const b=document.createElement('button');
    b.textContent= !unlocked?'未得方':s.herbs<m.need?'草药不足':s.silver<m.price?'银两不足':'炼制';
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
  box.append(title);
  const priority=id=>(s.secondary===id ? 2 : stock(s,id) ? 1 : 0);
  for (const [id,m] of Object.entries(REMEDIES).sort(([a],[b])=>priority(b)-priority(a))) {
    if (id==='pill' || !readyRecipe(s,id)) continue;
    const on=s.secondary===id;
    const q=document.createElement('button');
    q.disabled=on || !stock(s,id);
    q.textContent=on?'已备':'备上';
    q.onclick=()=>{ s.secondary=id; g.persist(true); ui.redo('bag'); };
    const row=ui.card('med_'+id,m.color,m.name+' ×'+stock(s,id),m.desc,on);
    row.append(q); box.append(row);
  }
}
