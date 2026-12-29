import { INNER, SKILLS, SKILL_GROW, ART_RULE } from '../data/arts.js';
import { NUM, SUPPLY, ULT_STUDY, capOf, rankPrice, studyPrice } from '../data/training.js';
import { HERBS, ORES } from '../data/materials.js';
import { innerHp, innerRegen, forcePoise, burnPower, freezeTime, borrowedPower, drainScale, glideTime } from '../data/innerLevels.js';
import { training, studyOffer, waiting } from '../game/training.js';
import { worn } from '../game/gear.js';
import { mealEffect } from '../game/fishing.js';
import { iconHtml } from './icons.js';

const tag=(html)=>{
  const template=document.createElement('template');
  template.innerHTML=html.trim();
  return template.content.firstChild;
};
const nameOf=id=>(SKILLS[id]||INNER[id]||ULT_STUDY).name;
const number=n=>String(+n.toFixed(2));
const percent=n=>number(n*100)+'%';
const levelName=n=>NUM[n-1]+'层';

function benefit(g,id,n) {
  if(id==='ult') return '可积怒气，蓄满后按 '+g.controls.name('ult')+' 施展当前兵器的绝技。';
  const s=g.save, d=INNER[id];
  if(d) {
    const gear=worn(s), meal=mealEffect(s,g.buffs);
    const list=['气血 '+innerHp(s.lv,d,n,gear)];
    if (d.regen!==0) list.push('每息回气 '+number(innerRegen(d,n,gear,meal)));
    if(id==='zixia')list.push('灼伤 '+percent(burnPower(n)));
    if(id==='jiuyin')list.push('冻结 '+number(freezeTime(n))+' 息');
    if(id==='yijin')list.push('削韧 +'+forcePoise(n));
    if(id==='taijixin')list.push('借势 '+number(borrowedPower(n))+' 倍');
    if(id==='beiming')list.push('吸气 '+number(drainScale(n))+' 倍');
    return list.join('　');
  }
  if(n===1)return '内力 '+SKILLS[id].cost+'　调息 '+SKILLS[id].cd+' 息';
  if(id==='lingbo')return '疾行 '+number(glideTime(n))+' 息';
  if(id==='jinzhong')return '护盾为气血上限的 '+percent(ART_RULE.bell+ART_RULE.bellGrow*(n-1));
  const skill=SKILLS[id];
  const power=1+(skill.grow??SKILL_GROW)*(n-1);
  return '招式威力为初学的 '+percent(power)+(id==='taiji'?'　可挡飞矢 '+(ART_RULE.deflect+n-1)+' 枚':'');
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
  if(!offer || !learning && !offer.level) return;
  const current=learning?0:offer.level;
  const cap=id==='ult'?1:capOf(id);
  const next=Math.min(cap,current+1);
  const n=preview??next;
  const action=learning?'研习':'突破';
  const price=n===1?studyPrice(id):rankPrice(kind,id,n);
  const items=Object.entries(price.items).map(([k,need])=>itemRow((ORES[k]||HERBS[k]).name,
    (ORES[k]?s.ore:s.herb)?.[k]||0,need,SUPPLY[k])).join('');
  const row=n>1?`<p>上层　${benefit(game,id,n-1)}</p>`:'';
  const cost=n===1&&!learning?'<p class="dim">此层已学会。</p>':
    itemRow('境界',s.lv,price.need,'主线、拆招与营地历练')+
    itemRow('修为',s.sp,price.cost,'升重、支线、护镖与悬赏')+
    (price.silver?itemRow('银两',s.silver,price.silver,'护镖、揭榜、支线或变卖收获'):'')+items;
  const can=n===current+1 && offer.ready;
  const lock=offer.blocked?'结束当前差事再练':n<=current?'这一层已练成':
    n!==next?'须逐层修炼':!offer.ready?'条件未满足':'';
  const title=id==='ult'?'兵器绝技　待研习':(inner?'内功':'武学')+'　'+(current?levelName(current):'待研习')+' / '+levelName(cap);
  const desc=id==='ult'?'击败谢孤鸿后得到总诀。先研习，再积怒气。':(INNER[id]||SKILLS[id]).desc;
  const box=tag(`<article class="study-room" data-study="${id}">
    <div class="study-title">${iconHtml(id)}<div><small>${title}</small><h3>${nameOf(id)}</h3></div></div>
    <div class="study-grid"><section><p>${desc}</p>
    <div class="study-ranks" style="--ranks:${cap}"></div><div class="study-result">${id==='ult'?'研习所得':levelName(n)+'效果'}
      ${row}<strong>${benefit(game,id,n)}</strong></div>
    <p class="dim">${id==='ult'?'拳、剑、刀、弓共用这一本总诀。':learning?'确认后才会扣除右侧用料。研习后自行装配。':'层数逐门修炼。选上方层数可提前查看所需。'}</p></section>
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
