import { NINTH, perfect } from '../data/ninth.js';
import { INNER, SKILLS, INNER_SRC } from '../data/arts.js';
import { NUM, SUPPLY, ULT_STUDY, capOf, rankPrice, studyPrice, manualArt } from '../data/training.js';
import { HERBS, ORES } from '../data/materials.js';
import { innerEffects } from './innerLevels.js';
import { skillEffects } from './skillLevels.js';
import { training, studyOffer, waiting } from '../game/training.js';
import { iconHtml } from './icons.js';

const tag=(html)=>{
  const template=document.createElement('template');
  template.innerHTML=html.trim();
  return template.content.firstChild;
};
const nameOf=id=>(SKILLS[id]||INNER[id]||ULT_STUDY).name;
const levelName=n=>NUM[n-1]+'层';

function benefit(g,id,n) {
  if(id==='ult') return '可积怒气，蓄满后按 '+g.controls.name('ult')+' 施展当前兵器的绝技。';
  const effects=INNER[id]?innerEffects(g,id):skillEffects(id);
  return effects.map(([,label,value])=>label+' '+value(n)).join('　');
}

function itemRow(label,have,need,source) {
  const diff=need-have;
  return `<div class="cost-row${diff>0?' short':''}"><b>${label}</b><span>${have} / ${need}</span>
    <strong>${diff>0?'缺 '+diff:'足够'}</strong><small>${source}</small></div>`;
}

export function trainingRoom(ui,id,preview) {
  const game=ui.G, s=game.save, inner=!!INNER[id], kind=inner?'inner':'skill';
  const learning=waiting(s,id);
  const offer=learning?studyOffer(game,id):training(game,kind,id);
  if(!offer) return;
  const locked=!learning && !offer.level;
  const source=INNER_SRC[id] || SKILLS[id]?.src || '自幼所学';
  const current=learning?0:offer.level;
  const cap=id==='ult'?1:capOf(id);
  const next=Math.min(cap,current+1);
  const n=preview??next;
  if (!Number.isInteger(n) || n<1 || n>cap) return;
  const action=learning?'研习':'突破';
  const price=n===1?studyPrice(id):rankPrice(kind,id,n);
  const items=Object.entries(price.items).map(([k,need])=>itemRow((ORES[k]||HERBS[k]).name,
    (ORES[k]?s.ore:s.herb)?.[k]||0,need,SUPPLY[k])).join('');
  const compare=current && current!==n ? current : n>1?1:0;
  const row=compare?`<p>${compare===current?'当前':'初学'} · ${levelName(compare)}　${benefit(game,id,compare)}</p>`:'';
  const cost=n===1 && (!learning && (!locked || !manualArt(id)))?'<p class="dim">'+(locked?'习得途径　'+source:'此层已学会。')+'</p>':
    itemRow('境界',s.lv,price.need,'主线、拆招与营地历练')+
    itemRow('修为',s.sp,price.cost,'升重、支线、护镖与悬赏')+
    (price.silver?itemRow('银两',s.silver,price.silver,'护镖、揭榜、支线或变卖收获'):'')+items;
  const can=!locked && n===current+1 && offer.ready;
  const lock=locked?(manualArt(id)?'尚未得到功谱':'尚未习得'):offer.blocked?'结束当前差事再练':n<=current?'这一层已练成':
    n!==next?'须逐层修炼':!offer.ready?'条件未满足':'';
  const title=id==='ult'?'兵器绝技　待研习':(inner?'内功':'武学')+'　'+(current?levelName(current):locked?'未学会':'待研习')+' / '+levelName(cap);
  const desc=id==='ult'?'击败谢孤鸿后得到总诀。先研习，再积怒气。':(INNER[id]||SKILLS[id]).desc;
  const hint=id==='ult'?'拳、剑、刀、弓共用这一本总诀。':
    locked?'来历　'+source:learning?'确认后才会扣除右侧用料。研习后自行装配。':
    '点层数可预览效果与花费。确认突破才扣除用料。';
  const note=perfect(id,n)?
    `<p class="ninth-detail"><b>九层 · ${NINTH[id].name}</b>　${NINTH[id].desc}</p>`:
    `<p class="dim">${hint}</p>`;
  const box=tag(`<article class="study-room" data-study="${id}">
    <div class="study-title">${iconHtml(id)}<div><small>${title}</small><h3>${nameOf(id)}</h3></div></div>
    <div class="study-grid"><section><p>${desc}</p>
    <div class="study-ranks" style="--ranks:${cap}"></div><div class="study-result">${id==='ult'?'研习所得':levelName(n)+'效果'}
      ${row}<strong>${benefit(game,id,n)}</strong></div>
    ${note}</section>
    <section class="study-cost"><h3>${n===1?'研习':levelName(n)+'突破'}所需</h3>
      <div class="cost-row cost-head"><b>名目</b><span>已有 / 所需</span><strong>缺口</strong></div>${cost}</section></div>
    <div class="study-actions"><button class="ghost" data-return>返回武学</button>
    <button data-confirm ${can?'':'disabled'}>${lock||'确认'+action}</button></div>
  </article>`);
  for(let level=1;level<=cap && cap>1;level++) {
    const node=tag(`<button class="ghost${level===n?' chosen':''}${level<=current?' done':''}" aria-pressed="${level===n}" data-rank="${level}">${levelName(level)}</button>`);
    node.onclick=()=>trainingRoom(ui,id,level);
    box.querySelector('.study-ranks').append(node);
  }
  const back=()=>{if(id!=='ult') ui.art=id;ui.redo('arts');};
  box.querySelector('[data-return]').onclick=back;
  const confirm=box.querySelector('[data-confirm]');
  confirm.onclick=()=>{
    if (!can || !box.isConnected || game.save!==s) return;
    confirm.disabled=true;
    if (learning?game.studyArt(id):game.upgrade(kind,id,current)) back();
    else trainingRoom(ui,id);
  };
  ui.frame('研习与突破',box,'wide');
  ui.kind='training';
  if(game.controls.device==='pad')box.querySelector('[data-return]').focus();
}

export function upgradeButton(ui,kind,id) {
  const g=ui.G, plan=training(g,kind,id);
  const {max,cost,need,level,ready}=plan;
  const q=tag('<button class="ghost"></button>');
  q.dataset.train=id;
  const early=level===1;
  q.disabled=max||plan.blocked||need>g.save.lv||(early&&!ready);
  q.textContent=max?'圆满':need>g.save.lv?`需 ${need} 重 · ${cost} 修为`:
    early ? (ready?'提升（1 修为）':'需 1 修为') : '突破 · '+levelName(level+1);
  q.onclick=()=>{
    if(!q.isConnected) return;
    if(early) { if(g.upgrade(kind,id,level))ui.redo('arts'); }
    else trainingRoom(ui,id);
  };
  return q;
}

export function studyLink(ui,id) {
  const btn=tag(`<button class="study-link" data-learn="${id}">研习${id==='ult'?'绝技':'此谱'}</button>`);
  btn.onclick=()=>trainingRoom(ui,id);
  return btn;
}
