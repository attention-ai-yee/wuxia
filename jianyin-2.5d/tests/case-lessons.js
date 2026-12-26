export function lessons({J,begin,full,steps}) {
  const {game:g,ui,LESSONS,makeFoe}=J();
  const bad=[], check=(v,m)=>{if(!v)bad.push(m);};
  begin(full({map:'wudang',lv:20}));
  g.startArena(); g.school.choose(null);
  const p=g.player;
  for(let frame=0;frame<60*240 && g.arena.wave<16;frame++) {
    if(g.arena.choices.length) {
      const choices=[...ui.win.querySelectorAll('[data-lesson]')];
      check(choices.length===3 && new Set(g.arena.choices).size===3,'心得选择不齐');
      check(g.paused && !ui.win.querySelector('.x'),'领悟时仍在打斗');
      choices[0].click();
    }
    p.hp=g.stats.maxHp;
    const foe=g.foes.find(f=>!f.dead);
    if(foe && frame%35===0) g.killFoe(foe,{type:'fist'});
    g.update(1/60);
  }
  check(g.arena.wave===16 && g.arena.learned.length===3 && g.save.arenaBest===15,'十五阵未完成');
  g.school.leave();
  check(!g.arena && !g.boss && !g.zones.length && !g.queue.length,'离台未清空');
  check(JSON.parse(localStorage.getItem('jianyin25-3')).arenaBest===15,'最高阵数未保存');
  check(Object.keys(LESSONS).length>=15,'不足十五件心得');
  const checks={
    borrow(f) {
      g.parried(f,{},0);p.qi=0;
      g.cast(0);
      return p.cds.luohan>0 && !g.arena.free && p.qi===0;
    },
    frost(f) {
      const near=makeFoe('thug',f.x+.65,f.z,2);
      g.foes.push(near);g.applyEl(f,'chill',{elx:9});
      return near.hp<near.maxHp;
    },
    return() {p.hp=5;p.cds.taiji=5;g.stepArena(.25);return p.cds.taiji<5;},
    spark(f) {
      const near=makeFoe('thug',f.x+1,f.z,2);
      g.foes.push(near);f.burn=2;g.killFoe(f,{});
      return near.burn>0;
    },
    snow(f) {g.dash();return f.chill>=2;},
    feather(f) {p.dashN=0;g.parried(f,{},0);return p.dashN===g.stats.dashes;},
    lion(f) {f.poiseV=1;g.hitFoe(f,{type:'fist',mul:1});return p.rage>15;},
    spring(f) {p.qi=0;g.killFoe(f,{});return p.qi>0;},
    recover(f) {p.cds.taiji=9;g.killFoe(f,{});return p.cds.taiji<9;},
    remedy() {p.qi=0;p.hp=10;g.drink();return p.qi>0;},
    opening() {p.qi=p.dashN=0;g.school.wave();return p.qi>0 && p.dashN===g.stats.dashes;},
    last() {
      p.hp=5;g.hurtPlayer(500,null);
      return p.hp===1 && g.arena.last && !g.school.survive();
    },
    storm() {p.rage=100;p.cds.taiji=5;g.ult();return !p.cds.taiji;},
    edge(f) {g.save.armed=false;g.calc();p.step=2;p.comboGap=0;g.mouse.l=true;steps(155,()=>{ f.x=p.x+1;f.z=p.z;p.inv=1; const q=g.view.project(f.x,p.gy+.6,f.z);g.mouse.x=q.x;g.mouse.y=q.y; });g.mouse.l=false;return f.sunder>0;},
    cleanse(f) {p.burn=p.poison=p.chill=2;p.inv=p.dashT=.15;g.hurtPlayer(10,f);return !p.poison && !p.chill && !p.burn;},
  };
  for(const id of Object.keys(LESSONS)) {
    Object.assign(p,{hp:g.stats.maxHp,qi:80,inv:0,act:null,rage:0,cds:{},hurt:0,dashN:2,pillCd:0,dodged:false});
    g.startArena(); g.school.choose(null);g.arena.learned=[id];g.arena.rest=100;
    const f=makeFoe('thug',p.x+1,p.z,7,{stun:9,hp:1e6,maxHp:1e6});g.foes=[f];
    check(checks[id]?.(f),id+' 未生效');
    g.school.leave();
    check(!g.school.has(id) && !g.arena && !g.queue.length && !g.shots.length,id+' 离台残留');
  }
  g.startArena(); g.school.choose(null);
  g.arena.learned=['borrow','lion'];
  g.arena.free=true;g.buffs.wine={t:10};g.calc();
  g.revive();
  check(!g.arena && !g.buffs.wine && !p.rage && !p.combo && !g.school.has('borrow'),'落败后心得残留');
  return bad;
}

export async function rebirth({J,begin,full,steps,until}) {
  const {game:g,ui,FOES}=J(),bad=[];
  const check=(v,m)=>{if(!v)bad.push(m);};
  begin(full({map:'town',flags:{end:1}}));g.persist(true);
  const old=g.save;
  ui.bag();
  const click=name=>[...ui.win.querySelectorAll('button')].find(b=>b.textContent===name).click();
  click('再入江湖');click('另存并出发');
  await until(()=>g.slot===4);
  check(g.save.main===0 && g.save.cycle===1 && g.map.id==='town','再入江湖未从头开始');
  check(JSON.parse(localStorage.getItem('jianyin25-3')).main===17,'原行迹被覆盖');
  check(g.save.skills!==old.skills && g.save.inners.yijin===1 && g.save.weapons.iron===2,'传承错误');
  while(ui.dlg) ui.dlgNext();
  ui.close();
  g.save.main=4;g.enter('grove');
  const boss=g.foes.find(f=>f.boss);
  check(boss.phase===1 && boss.moves.length===FOES.ghost.moves.length+FOES.ghost.rage.length,'首领未开放整套武学');
  check(g.foes.every(f=>f.seasoned),'进阶杂兵缺失');
  const { RULES: { PACE, LEVEL, bossLevel }, ARENA } = J();
  const lv = bossLevel(g.map.lv, g.save.cycle), d = FOES.ghost;
  const expected = key => d[key] * PACE.boss[key] * (1 + LEVEL.boss * PACE.boss.grow[key]) * (1 + lv * PACE.gear[key]);
  check(boss.lv === lv && boss.maxHp === Math.round(Math.round(expected('hp')) * ARENA.bonus.hp)
    && Math.abs(boss.atkV - expected('atk') * ARENA.bonus.atk) < .001, '首领进阶应只按当轮地图计算额外等级');
  g.foes=[boss];g.place(g.player,boss.x-3,boss.z);boss.aggro=true;
  g.bossStart(boss);steps(45);g.killFoe(boss,{type:'sword'});
  check(g.save.best.ghost?.clean===1 && g.save.best.ghost.time>0,'计时或无伤记录遗漏');
  g.enter('grove');
  const again=g.foes.find(f=>f.boss);
  g.foes=[again];g.place(g.player,again.x-2,again.z);again.aggro=true;
  g.bossStart(again);steps(72);g.player.inv=0;g.hurtPlayer(1,again);
  g.killFoe(again,{type:'sword'});
  const r=g.save.best.ghost;
  check(r?.wins===2 && r.clean===1 && r.time<1,'受伤未计入或最快用时被覆盖');
  begin(old);
  const kept=localStorage.getItem('jianyin25-4');
  ui.bag();click('再入江湖');click('第四处行迹已有进度，再按确认覆盖');
  check(kept && kept===localStorage.getItem('jianyin25-4') && g.slot===3,'未确认就覆盖第四处行迹');
  click('返回行囊');ui.close();
  return bad;
}
