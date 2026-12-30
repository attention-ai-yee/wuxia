import { STUDY_REWARDS, materialReward } from '../data/training.js';
import { SIDE } from '../data/side.js';
import { MAIN, NPC } from '../data/story.js';
import { ATLAS } from '../data/maps.js';

const source = id => id === 'granny' ? '采药阿婆' : NPC[SIDE[id].npc].name;
const title = id => id === 'granny' ? '古井药香' : SIDE[id].title;
const endText = {
  blade:'剑尖归炉，老陈替你重铸了一件兵器。',
  dregs:'白老郎中传了铁骨膏、火油两方。',
  flag:'镖旗完璧归赵，往后镖银多两成。',
  questions:'能收得住，才叫有余力。',
  master:'七处风景看罢，余路自己走。',
  spring:'六个伤者都醒了，苏女医教了你一阳指。',
  steps:'循着水边的脚印，得了凌波微步的步谱。',
  bloodsaber:'老陈补全了收势，血刀不再伤己。',
  purple:'看过三处日出，得了紫霞神功的功谱。',
  ninefold:'残卷合一，九阴真经归你保管。',
  sugar:'桂花糖放在了竹林口小碑前，旧镖师替孩子留着念想。',
  forty8:'第四十八次试药由紫转清，花想容的方子终究成了。',
  stair:'当年那扇没上闩的窗，原是白老郎中一念慈悲。',
  granny:'采药阿婆赠你一枚追风佩。',
};

export function journal(ui) {
  const g=ui.G, s=g.save, box=document.createElement('div');
  box.className='journal';
  const main=MAIN[s.main];
  box.innerHTML='<div class="journal-main"><h3>主线</h3><div></div></div><div class="journal-grid">' +
    '<div><h3>进行中</h3><div class="active"></div></div>' +
    '<div><h3>已了结</h3><div class="completed"></div></div></div>';
  const primary=box.querySelector('.journal-main div');
  primary.textContent=main ? main.title+'　'+ATLAS[main.map][2]+' · '+main.text+
    (main.n?'（'+s.mainN+'/'+main.n+'）':'') : '半块玉已归还，江湖任行。';
  const active=box.querySelector('.active'), completed=box.querySelector('.completed');
  for (const id of ['granny',...Object.keys(SIDE)]) {
    const state=s.side[id];
    const done=id==='granny' ? s.flags.granny : state?.done;
    if (!state && !done) continue;
    const row=document.createElement('article'), chosen=s.tracked===id;
    row.className='quest-row'+(chosen && !done ? ' chosen' : '');
    const name=document.createElement('b'), text=document.createElement('p');
    name.textContent=title(id)+'　·　'+source(id);
    row.append(name,text);
    if (done) {
      text.textContent=id==='letter'
        ? (state.choice==='deliver' ? '迟了三年的信，终于到了苏女医手里。' : '书生亲手焚了旧信。')
        : id==='badges'
          ? (state.branch==='spare' ? '腰牌送还了朔北旧卒，城墙上不缺人守。' : '遗落的腰牌封进熟铁匣，陪葬在赤沙寨高坡下。')
          : endText[id] || '此事已了。';
      completed.append(row);
    } else {
      const button=document.createElement('button');
      button.textContent=chosen?'取消追踪':'追踪';
      button.className=chosen?'':'ghost';
      button.onclick=()=>{
        s.tracked=chosen?null:id;
        g.persist(true);
        journal(ui);
      };
      if (g.quests.ready(id)) name.classList.add('hand-in');
      text.textContent=g.quests.detail(id);
      const reward=materialReward(STUDY_REWARDS[id]);
      if(reward) text.append('　可得'+reward);
      row.append(button);
      active.append(row);
    }
  }
  if (!active.childElementCount) active.textContent='与头顶有青色叹号的人交谈，听听近况。';
  if (!completed.childElementCount) completed.textContent='尚无了结之事。';
  const foot=document.createElement('p');
  foot.className='dim';
  foot.textContent='青色叹号接差事，金色叹号交差。小地图金点标出交付人，青环标出追踪目标。';
  box.append(foot);
  ui.frame('任务簿',box,'wide');
  ui.kind='journal';
}
