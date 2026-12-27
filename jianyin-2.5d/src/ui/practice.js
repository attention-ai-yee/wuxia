import { PRACTICE as P } from '../data/fieldnotes.js';

export function lessonStrip(ui) {
  const g=ui.G;
  const box=document.createElement('aside');
  box.className='practice';
  box.setAttribute('aria-live','polite');
  const head=document.createElement('div'), count=document.createElement('small');
  const h=document.createElement('h3'), p=document.createElement('p');
  const exit=document.createElement('button');
  exit.type='button';exit.textContent='跳过练习';
  exit.onclick=()=>g.guide.finish(false);
  exit.dataset.skip='true';
  head.append(count,exit); box.append(head,h,p);
  ui.root.append(box);
  let shown='';
  return {
    remove:()=>box.remove(),
    show(stage,slot,cue,force) {
      const id=stage+slot+cue+g.controls.device;
      if(!force && id===shown) return;
      shown=id;
      const key=k=>g.controls.hint(k,' 或 ');
      const texts={
        walk:['走近两步','用 '+key('move')+' 走到我身边，陪我过两招。'],
        hit:['先递一拳','用 '+key('aim')+' 对准我，按 '+key('attack')+' 打中我。'],
        dash:['踏步闪身','按 '+key('dash')+' 闪开，配合方向可换落脚处。'],
        guard:['站稳接招','面向我，提前按住 '+key('guard')+'，挡住这一击。'],
        parry:['借力弹反',cue?'现在按 '+key('guard')+'！':'先松开 '+key('guard')+'，面向我。见亮光再按，借力弹反。'],
        skill:['罗汉拳','用 '+key('aim')+' 对准我，按 '+slot+'，以罗汉拳击中我。'],
        pair:['气随拳走','按 '+key('arts')+' 打开武学，点右侧的「运转」启用纯阳功。'],
        echo:['再递一拳','按 '+slot+'，用纯阳功催动罗汉拳。打中我，留意内力。'],
      };
      const [title,body] = g.guide.lessonArt === 'luohan'
        ? ['罗汉拳', '按 ' + key('arts') + ' 打开武学，点「放入」把罗汉拳放回招式栏。']
        : texts[stage];
      box.dataset.stage=stage;
      box.classList.toggle('cue',cue);
      count.textContent='沈镖头　·　'+(P.stages.indexOf(stage)+1)+' / '+P.stages.length;
      h.textContent=title;p.textContent=body;
    },
  };
}
