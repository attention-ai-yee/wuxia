// 直接走首领结算、研习、出招和存读档，防止菜单挡住了，别处却能先用。
export function trainingCases({J,begin,full}) {
  const {game:g,STORY,ui}=J(), bad=[];
  const check=(ok,msg)=>{ if(!ok) bad.push(msg); };
  const load=()=>begin(JSON.parse(localStorage.getItem('jianyin25-3')));
  const purse=()=>JSON.stringify([g.save.silver,g.save.sp,g.save.herbs,g.save.herb,g.save.ore]);
  const rejected=(fn,msg)=>{
    const before=purse();
    check(!fn() && before===purse(),msg);
  };
  begin(full({
    main:10,lv:12,sp:14,silver:1260,skills:{luohan:2},inners:{chunyang:4},inner:'chunyang',
    weapon:'fist',armed:false,slots:['luohan'],flags:{},herbs:4,herb:{fuling:4},
    ore:{shutie:2,tuangang:2},
  }));
  rejected(()=>g.studyArt('podao'),'未得刀谱就能研习');
  STORY.BOSS.chief.reward(g);
  ui.close();
  g.learnInner('taijixin');
  ui.close();
  check(g.save.flags.manual_podao && 'sand' in g.save.weapons && !g.save.skills.podao &&
    !g.save.slots.includes('podao'),'雷震天没有把刀与刀谱分开结算');
  check(g.save.flags.manual_taijixin && !g.save.inners.taijixin && g.save.inner==='chunyang',
    '只拿到太极心法时已经学会或自动运转');
  const qi=g.player.qi;
  g.save.slots[1]='podao';
  g.cast(1);
  check(g.player.qi===qi && !g.player.cds.podao && !g.player.act,'把未学的刀谱塞入快捷栏后能出招');
  g.persist(true);
  load();
  let s=g.save;
  check(!s.slots.includes('podao') && s.flags.manual_podao && s.flags.manual_taijixin,'读档丢了待研习的谱或装入未学武学');
  s.ore.shutie=1;
  rejected(()=>g.studyArt('podao'),'缺熟铁仍学会或被扣费');
  s.ore.shutie=2;
  check(g.studyArt('podao') && s.skills.podao===1 && !s.flags.manual_podao && !s.slots.includes('podao') &&
    s.silver===1080 && s.sp===13 && !s.ore.shutie,'研习破军刀没有单独扣料、从一层起练或擅自装配');
  rejected(()=>g.studyArt('podao'),'同一本刀谱重复扣费');
  check(g.studyArt('taijixin') && s.inners.taijixin===1 && s.inners.chunyang===4 && s.inner==='chunyang' &&
    s.herb.fuling===2 && s.herbs===2 && s.silver===720 && s.sp===11,'内功学习套用了别派层数、自动替换或没扣真药');
  rejected(()=>g.studyArt('ult'),'未过谢孤鸿就能研习绝技');
  s.main=14;
  STORY.BOSS.xie.reward(g);
  ui.close();
  g.gainRage(200);
  check(!g.hasUlt() && !g.player.rage && s.flags.manual_dugu && !s.skills.dugu,'解锁后直接学会独孤九剑或攒怒气');
  s.silver=900;
  rejected(()=>g.studyArt('ult'),'境界不足可以研习绝技');
  s.lv=16;
  check(g.studyArt('ult') && g.hasUlt() && s.sp===8 && !s.silver && !s.herb.fuling && !s.herbs &&
    !s.ore.tuangang && !s.skills.dugu,'研习总诀未按实扣费或把另一门剑谱一起学会了');
  rejected(()=>g.studyArt('ult'),'绝技重复扣费');
  load();
  check(g.hasUlt() && g.save.skills.podao===1 && g.save.inners.taijixin===1 && g.save.flags.manual_dugu,
    '读档混淆已学、未学状态');
  g.gainRage(200);
  check(g.player.rage===100,'研习完成后无法攒怒气');

  begin(full({lv:32,sp:100,silver:20000,skills:{taiji:8,podao:7},inner:'taijixin',
    inners:{chunyang:5,yijin:7,taijixin:5,jiuyin:8,beiming:1},
    herbs:100,herb:{huangjing:33,gusuibu:4,fuling:6,xuelian:4},
    ore:{bintie:8,cansi:6}}));
  s=g.save;
  const up=()=>g.upgrade('inner','taijixin');
  for(const [kind,id] of [['inner','chunyang'],['inner','yijin'],['skill','podao'],['skill','taijixin'],['inner','other']])
    rejected(()=>g.upgrade(kind,id),id+' 超过上限、无效或跨类别也能升');
  for(const [lv,need,fee] of [[5,21,1200],[6,24,2100],[7,28,3400],[8,32,5200]]){
    s.lv=need-1;
    rejected(up,'太极心法提前突破 '+(lv+1)+' 层');
    s.lv=need;
    g.calc();
    const money=s.silver, points=s.sp, before=g.stats.maxHp;
    s.silver=fee-1;
    rejected(up,'银两不足却能突破或先扣其他物资');
    s.silver=money;
    if(lv===8) {
      s.herb.xuelian=2;
      rejected(up,'用普通草药抵扣真雪莲');
      s.herb.xuelian=3;
    }
    check(up() && s.inners.taijixin===lv+1 && s.silver===money-fee && s.sp===points-lv &&
      g.stats.maxHp>before && s.inners.beiming===1 && s.inners.jiuyin===8,'层数、修为、银两或气血异常 '+(lv+1)+' 层');
    rejected(()=>g.upgrade('inner','taijixin',lv),'重复确认导致跨层扣费');
  }
  check(Object.values(s.herb).every(n=>n===0) && s.herbs===53,'六至九层真药和总数扣除不同步');
  rejected(up,'太极心法超过九层');
  check(g.upgrade('skill','taiji') && s.skills.taiji===9 && !s.ore.bintie && !s.ore.cansi,
    '太极剑第九层未扣镔铁和蚕丝');
  rejected(()=>g.upgrade('skill','taiji'),'太极剑超过九层');
  load();
  check(g.save.inners.taijixin===9 && g.save.skills.taiji===9 && g.save.inners.chunyang===5,
    '高层读档被重置或追平了入门内功');
  return bad;
}
