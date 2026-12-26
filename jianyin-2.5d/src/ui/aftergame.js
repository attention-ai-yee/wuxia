import { addRecords } from './reprise.js';
import { LESSONS } from '../data/lessons.js';
import { INNER } from '../data/arts.js';
import { FOES } from '../data/foes.js';
import { END } from '../data/story.js';
import { EXTRA_SLOT, inherit } from '../game/legacy.js';
import { NEW } from '../game/game.js';

function element(tag,text,cls='') {
  const el=document.createElement(tag);
  el.className=cls;
  if(text) el.textContent=text;
  return el;
}

export function chooseLesson(ui,ids) {
  const g=ui.G;
  const hint=element('p','第 '+g.arena.wave+' 阵已过。择一心得，只在本次论剑有效。','dim');
  const row=element('div','','lesson-row');
  for(const id of ids) {
    const [title,desc,school]=LESSONS[id];
    const button=element('button',null,'lesson');
    button.dataset.lesson=id;
    button.append(element('small',INNER[school].name+(school===g.save.inner?' · 相合':'')),
      element('b',title),element('span',g.arena.learned.includes(id)?'重温此篇，恢复内力。':desc));
    button.onclick=()=>g.school.pick(id);
    row.append(button);
  }
  const frame=ui.frame('论剑心得',[hint,row],'wide');
  frame.querySelector('.x').remove();
  frame.onpointerdown=null;
  ui.kind='lessons';
}

export function ledger(ui,box) {
  const g=ui.G,s=g.save;
  const b=element('div','','records');
  const more=element('button','战绩','ghost');
  more.onclick=()=>showRecords(ui);
  b.append(element('b','论剑最高 '+s.arenaBest+' 阵'),more);
  if(g.arena) {
    b.append(element('p','本次心得　'+(g.arena.learned.map(k=>LESSONS[k][0]).join('、') || '尚未领悟')));
  } else if(s.main>=END && !s.cycle && !g.escort && !g.quests.duel) {
    const btn=element('button','再入江湖');
    btn.onclick=()=>newJourney(ui);b.append(btn);
  }
  box.append(b);
}
export function showRecords(ui) {
  const s=ui.G.save;
  const list=element('div','','record-list');
  list.append(element('h3','论剑台　最高 '+s.arenaBest+' 阵'));
  for(const [k,f] of Object.entries(FOES)) {
    if(!f.boss) continue;
    const item=s.best?.[k];
    const p=element('div');
    p.append(element('b',item?f.name:'未有记录'),element('span',item?'最快 '+item.time.toFixed(2)+' 秒':'—'),
      element('span',item?'无伤 '+item.clean+' 次':'—'));
    list.append(p);
  }
  addRecords(ui.G,list);
  const back=element('button','返回行囊');
  back.onclick=()=>ui.bag();
  ui.frame('战绩',[list,back]);
}
function newJourney(ui) {
  const src=ui.G.save;
  let previous;
  try { previous=localStorage.getItem('jianyin25-'+EXTRA_SLOT); }
  catch { return ui.G.toast('行迹无法读取'); }
  const p=element('p','承继武学、内功、兵器、境界、战绩和见闻。故事从头开始。对手更强，首领起手就会用全部招式。');
  const note=element('p','另存为第四处行迹，原行迹保留。','dim');
  const action=element('button',previous?'第四处行迹已有进度，再按确认覆盖':'另存并出发');
  action.onclick=()=>{
    if(previous && !action.dataset.confirm) {
      action.dataset.confirm='1'; action.textContent='确定覆盖第四处行迹';
      return;
    }
    ui.G.persist(true);
    const next=inherit(src,NEW());
    try { localStorage.setItem('jianyin25-'+EXTRA_SLOT,JSON.stringify({...next,when:Date.now()})); }
    catch { note.textContent='行迹无法写入，原进度未动。';return; }
    ui.begin(next,EXTRA_SLOT,true);
  };
  const cancel=element('button','返回行囊','ghost');
  cancel.onclick=()=>ui.bag();
  const bar=element('div','','bar');
  bar.append(action,cancel);
  ui.frame('再入江湖',[p,note,bar]);
}
