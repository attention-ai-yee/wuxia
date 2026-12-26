import { PACE } from '../data/rules.js';
import { READ, MOVES, WISDOM, PEOPLE } from '../data/fieldnotes.js';
import { NPC } from '../data/story.js';
import { FOES } from '../data/foes.js';
import { RESO, SKILLS, INNER } from '../data/arts.js';
import { ATLAS } from '../data/maps.js';
import { FISH } from '../data/fishing.js';
import { iconHtml } from './icons.js';

const node=(tag,text,cls='')=>{
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=text;
  return el;
};
const badge=id=>{
  const el=node('span','','note-icon');
  el.innerHTML=iconHtml(id);
  return el;
};
const options=[
  ['foes','对手',FOES],['people','人物',NPC],['skills','武学',SKILLS],['links','共鸣',RESO],['fish','鱼鲜',FISH],
];
const nameOf=key=>{
  const [i,k]=key.split('+');
  return INNER[i].name+' · '+SKILLS[k].name;
};

function portrait(ui,box,id,label,enemy=false) {
  const face=ui.face(id,enemy);
  if(face) box.append(face.c);
  box.append(node('div',label,'note-caption'));
}

function moves(box,foe,id,entry) {
  const all=[...foe.moves,...(foe.rage || [])];
  const names=new Set();
  for(const m of all) {
    if(names.has(m.t)) continue;
    names.add(m.t);
    const [title,hint]=MOVES[m.t];
    const p=node('p','');
    p.append(node('b',title+(m.n && m.t==='combo'?' · '+m.n+'式':'')));
    if(entry.wins) p.append('　'+hint);
    box.append(p);
  }
  if(entry.wins>=READ.mastery) box.append(node('p',WISDOM[id],'note-tip'));
  else box.append(node('p',entry.wins ? '再胜 '+(READ.mastery-entry.wins)+' 次，补全交手心得。':'胜过此人，便能记下拆招的法子。','dim'));
}

function show(ui,box,page,key) {
  const s=ui.G.save, b=s.book;
  box.replaceChildren();
  box.dataset.entry=key;
  if(page==='foes') {
    const foe=FOES[key],entry=b.foes[key];
    portrait(ui,box,key,ATLAS[entry.at][2]+'　交手胜 '+entry.wins+' 次',true);
    box.append(node('h3',foe.name));
    if(foe.grit && entry.wins) box.append(node('p',PACE.grit[foe.grit].note,'note-tip'));
    moves(box,foe,key,entry);
  } else if(page==='people') {
    const n=NPC[key];
    portrait(ui,box,key,ATLAS[b.people[key]][2]+'　'+n.role);
    box.append(node('h3',n.name),node('p',PEOPLE[key]));
  } else if(page==='skills') {
    const a=SKILLS[key];
    box.append(badge(key),node('div','第 '+s.skills[key]+' 层　内力 '+a.cost+'　调息 '+a.cd+' 息','note-caption'));
    box.append(node('h3',a.name),node('p',a.desc));
    for(const id in RESO) {
      if(!id.endsWith('+'+key)) continue;
      const p=node('p',INNER[id.split('+')[0]].name+'　');
      if(b.links[id]) p.append(node('b',RESO[id][0]),'　'+RESO[id][1]);
      else p.append(a.name);
      box.append(p);
    }
  } else if (page === 'fish') {
    const f = FISH[key], n = s.fish?.caught?.[key] || 0;
    box.append(node('div', ATLAS[f.map][2] + (f.rare ? ' · 珍稀' : ' · 常见') + '　钓获 ' + n + ' 尾', 'note-caption'));
    box.append(node('h3', f.name), node('p', f.note), node('p', `市价 ${f.price} 两，可在青溪酒肆卖出或烹菜。`, 'dim'));
  } else {
    box.append(node('div',nameOf(key),'note-caption'));
    if(!b.links[key]) {
      box.append(node('span','？','note-seal'),node('h3','未曾领悟'),node('p','运转这门内功，再施展相配的武学。','dim'));
    } else box.append(badge(key.split('+')[1]),node('h3',RESO[key][0]),node('p',RESO[key][1]));
  }
  box.scrollTop=0;
}

export function notebook(ui) {
  const root=node('div','','notebook'), tabs=node('div','','note-tabs');
  const spread=node('div','','note-spread'), index=node('div','','note-index'), page=node('article','','note-body');
  spread.append(index,page);
  root.append(tabs,spread);
  const s=ui.G.save;
  const tab=(button,group,data)=>{
    for(const item of tabs.children) item.setAttribute('aria-pressed',String(item===button));
    index.replaceChildren();page.replaceChildren();
    const seen=group==='skills'?s.skills:group==='fish'?(s.fish?.caught || {}):s.book[group];
    const keys=Object.keys(data).filter(k=>group==='links' || seen[k]);
    if(group==='links') keys.sort((a,b)=>Number(!!seen[b])-Number(!!seen[a]));
    for(const k of keys) {
      const name=group==='links'?(seen[k]?data[k][0]:nameOf(k)):data[k].name;
      const q=node('button',name);
      q.dataset.note=k;
      const open=()=>{
        if(q.getAttribute('aria-pressed')==='true') return;
        for(const row of index.children) row.setAttribute('aria-pressed',String(row===q));
        show(ui,page,group,k);
      };
      q.onclick=q.onfocus=open;
      index.append(q);
    }
    index.scrollTop=0;
    if(!keys.length) {
      page.append(node('h3','尚待落笔'),node('p',group==='foes'?'往镇东走，听竹林里时有刀光。':group==='fish'?'青溪镇、听竹林、回春谷、寒山雪岭水边皆可下竿。':'走访江湖，遇见的人会记在这里。','dim'));
    } else index.firstChild.onclick();
  };
  for(const [group,title,data] of options) {
    const owned=group==='skills'?s.skills:group==='fish'?(s.fish?.caught || {}):s.book[group], keys=Object.keys(data);
    const count=keys.filter(k=>!!owned[k]).length;
    const button=node('button',title+'　'+count+' / '+keys.length);
    button.dataset.book=group;
    button.onclick=()=>tab(button,group,data);
    tabs.append(button);
  }
  ui.frame('见闻录',root,'wide');
  ui.kind='notebook';
  const first=Object.keys(s.book.foes).length?'foes':Object.keys(s.book.links).length?'links':Object.keys(s.book.people).length?'people':'skills';
  tabs.querySelector('[data-book="'+first+'"]').onclick();
}
