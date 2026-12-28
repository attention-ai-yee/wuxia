import { PACE, PRESSURE } from '../data/rules.js';
import { READ, MOVES, WISDOM, PEOPLE } from '../data/fieldnotes.js';
import { NPC } from '../data/story.js';
import { FOES } from '../data/foes.js';
import { RESO, SKILLS, INNER } from '../data/arts.js';
import { ATLAS, MAP_IDS } from '../data/maps.js';
import { FISH, STYLE_LABEL, formatWeight } from '../data/fishing.js';
import { DEEDS, DEED_CATS, DEED_TIERS, DEED_DYES, MAP_REWARDS } from '../data/deeds.js';
import { ensureDeeds, mapProgress, syncDeeds } from '../game/deeds.js';
import { fillHearts } from './heartBook.js';
import { HEARTS } from '../data/schools.js';
import { fillRosterIndex, showRoster, rosterCount } from './roster.js';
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
  ['foes','对手',FOES],['people','人物',NPC],['skills','武学',SKILLS],['links','共鸣',RESO],['fish','鱼鲜',FISH],['deeds','阅历',DEEDS],['roster','名录',null],['hearts','心诀',HEARTS],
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
    if (PRESSURE.power[key]) {
      const rate = Math.round(PRESSURE.power[key] * 100);
      box.append(node('p', '反扑　连续削去对方 ' + Math.round(PRESSURE.loss * 100) + '% 气血后，挨招会让他得势。挡住、弹反或闪开来招可破。', 'note-tip'));
      box.append(node('p', '每层攻势让首领每招首击增伤 ' + rate + '%，减伤 ' + Math.round(PRESSURE.guard * 100) +
        '%。你的吸血逐层减少，三层时归零。打出破绽可绕过减伤。' + PRESSURE.seconds + ' 息不挨招，攻势消退。闲游无此变化。', 'dim'));
      const chase = PRESSURE.pursuit;
      if (chase.power[key]) box.append(node('p', '追击　连续削去 ' + Math.round(chase.loss * 100) +
        '% 气血且已有攻势，每层首击增伤改为 ' + Math.round(chase.power[key] * 100) +
        '%、减伤 ' + Math.round(chase.guard * 100) + '%。站稳时开碑削韧减少。近身连打后，打出破绽、挡闪破势、退到 ' + chase.reach + ' 步外或停手 ' + chase.rest + ' 息即可服用疗伤药。', 'dim'));
    }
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
    const best = s.fish?.best?.[key] ? `　最重 ${formatWeight(s.fish.best[key])}` : '';
    const st = STYLE_LABEL[f.style] ? ` · ${STYLE_LABEL[f.style]}` : '';
    box.append(node('div', ATLAS[f.map][2] + (f.rare ? ' · 珍稀' : ' · 常见') + st + '　钓获 ' + n + ' 尾' + best, 'note-caption'));
    box.append(node('h3', f.name), node('p', f.note), node('p', `市价 ${f.price} 两，可在青溪酒肆卖出或烹菜。`, 'dim'));
  } else if (page === 'deeds') {
    showDeed(ui, box, key);
  } else if (page === 'roster') {
    showRoster(ui, box, key);
  } else {
    box.append(node('div',nameOf(key),'note-caption'));
    if(!b.links[key]) {
      box.append(node('span','？','note-seal'),node('h3','未曾领悟'),node('p','运转这门内功，再施展相配的武学。','dim'));
    } else box.append(badge(key.split('+')[1]),node('h3',RESO[key][0]),node('p',RESO[key][1]));
  }
  box.scrollTop=0;
}

function showDeed(ui, box, key) {
  const g = ui.G, s = g.save, d = ensureDeeds(s);
  if (key === 'overview') {
    const doneN = Object.keys(d.done).length;
    box.append(node('div', `全局事迹 ${doneN} / ${DEEDS.length}　称号不加属性，仅作名号展示`, 'note-caption'));
    box.append(node('h3', '江湖阅历与衣色'));
    const tierRow = node('p', '阶段奖赏：' + DEED_TIERS.map(t => `${t.need}条「${t.title}」${d.tiers[t.need] ? '✓' : ''}`).join('　'));
    box.append(tierRow);
    const tBox = node('div', '', 'deed-picks');
    tBox.append(node('span', '佩戴称号：'));
    const mkTitle = (val, label) => {
      const b = node('button', label, d.title === val ? 'on' : 'ghost');
      b.onclick = () => { d.title = val; g.persist(true); showDeed(ui, box, 'overview'); };
      tBox.append(b);
    };
    mkTitle(null, '不佩戴');
    for (const t of d.titles) mkTitle(t, t);
    box.append(tBox);
    const dBox = node('div', '', 'deed-picks');
    dBox.append(node('span', '衣服颜色：'));
    const mkDye = (val, label) => {
      const b = node('button', label, d.dye === val ? 'on' : 'ghost');
      b.onclick = () => { d.dye = val; g.calc(); g.persist(true); showDeed(ui, box, 'overview'); };
      dBox.append(b);
    };
    mkDye(null, '默认衣色');
    for (const id of d.dyes) if (DEED_DYES[id]) mkDye(id, DEED_DYES[id].name);
    box.append(dBox);
    if (!d.titles.length && !d.dyes.length) box.append(node('p', '走满任一张地图，或每攒够十条事迹，皆可获赠称号、修为与衣服颜色。', 'dim'));
  } else if (key.startsWith('map:')) {
    const mapId = key.slice(4), prog = mapProgress(s, mapId), rew = MAP_REWARDS[mapId];
    box.append(node('div', `完成度 ${prog.pct}%（约 ${(prog.pct / 10).toFixed(1)} 成）`, 'note-caption'));
    box.append(node('h3', ATLAS[mapId][2]));
    const list = node('div', '', 'deed-list');
    for (const r of prog.rows) {
      const row = node('div', '', 'deed-row' + (r.total > 0 && r.done >= r.total ? ' done' : ''));
      const pct = r.total ? Math.round(r.done / r.total * 100) : 100;
      row.append(node('b', r.label), node('span', r.total ? `${r.done} / ${r.total}（${pct}%）` : '此地无此项'));
      list.append(row);
    }
    box.append(list);
    box.append(node('p', prog.missing.length ? `尚缺：${prog.missing.join('、')}（仅示类别，不标具体位置）。` : `本图六项已全部走满！奖赏：称号「${rew.title}」、衣色「${DEED_DYES[rew.dye].name}」、修为 +${rew.sp}。`, prog.missing.length ? 'dim' : 'note-tip'));
  } else if (key.startsWith('cat:')) {
    const cat = key.slice(4), label = DEED_CATS.find(c => c[0] === cat)?.[1] || '';
    const items = DEEDS.filter(x => x.cat === cat), okN = items.filter(x => d.done[x.id]).length;
    box.append(node('div', `${label}类事迹　已完成 ${okN} / ${items.length}`, 'note-caption'));
    box.append(node('h3', `${label}事迹`));
    const list = node('div', '', 'deed-list');
    for (const item of items) {
      const ok = !!d.done[item.id];
      const row = node('div', '', 'deed-row' + (ok ? ' done' : ''));
      row.append(node('b', (ok ? '✓ ' : '· ') + item.name), node('span', item.desc));
      list.append(row);
    }
    box.append(list);
  }
}

export function notebook(ui, heart = null, manual = null) {
  syncDeeds(ui.G);
  const root=node('div','','notebook'), tabs=node('div','','note-tabs');
  const spread=node('div','','note-spread'), index=node('div','','note-index'), page=node('article','','note-body');
  spread.append(index,page);
  root.append(tabs,spread);
  const s=ui.G.save;
  const tab=(button,group,data)=>{
    for(const item of tabs.children) item.setAttribute('aria-pressed',String(item===button));
    index.replaceChildren();page.replaceChildren();
    if (group === 'hearts') {
      fillHearts(ui, index, page, heart, manual);
      return;
    }
    if (group === 'roster') {
      fillRosterIndex(ui, index, page);
      return;
    }
    if (group === 'deeds') {
      const entries = [
        ['overview', '总览与换装'],
        ...MAP_IDS.map(m => ['map:' + m, `${ATLAS[m][2]}　${mapProgress(s, m).pct}%`]),
        ...DEED_CATS.map(([c, label]) => ['cat:' + c, `${label}事迹`]),
      ];
      for (const [k, label] of entries) {
        const q = node('button', label);
        q.dataset.note = k;
        const open = () => {
          if (q.getAttribute('aria-pressed') === 'true') return;
          for (const row of index.children) row.setAttribute('aria-pressed', String(row === q));
          show(ui, page, 'deeds', k);
        };
        q.onclick = q.onfocus = open;
        index.append(q);
      }
      index.scrollTop = 0;
      index.firstChild.onclick();
      return;
    }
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
    let count, total;
    if (group === 'hearts') {
      count = Object.keys(HEARTS).filter(id => s.hearts.own[id]).length;
      total = Object.keys(HEARTS).length;
    } else if (group === 'roster') {
      const rc = rosterCount(s); count = rc.done; total = rc.total;
    } else {
      const owned=group==='skills'?s.skills:group==='fish'?(s.fish?.caught || {}):group==='deeds'?ensureDeeds(s).done:s.book[group], keys=group==='deeds'?DEEDS.map(x=>x.id):Object.keys(data);
      count=keys.filter(k=>!!owned[k]).length; total=keys.length;
    }
    const button=node('button',title+'　'+count+' / '+total);
    button.dataset.book=group;
    button.onclick=()=>tab(button,group,data);
    tabs.append(button);
  }
  ui.frame('见闻录',root,'wide');
  ui.kind='notebook';
  const first=heart || manual ? 'hearts' : Object.keys(s.book.foes).length?'foes':Object.keys(s.book.links).length?'links':Object.keys(s.book.people).length?'people':'skills';
  tabs.querySelector('[data-book="'+first+'"]').onclick();
}
