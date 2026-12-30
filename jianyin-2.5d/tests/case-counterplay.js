import { DUELS, duel } from './case-challenge-boss.js';

// 同一把刀，同样的三份疗伤药，分别只按普攻、乱按武学、看招挡闪后接破绽。
export function saberBalance(ctx) {
  const {ui}=ctx.J(), old=ui.set.diff, random=Math.random, bad=[];
  const slots=['podao','chaoshui','saotang','tieshan','luohan','dianxue'];
  const result={hold:0,mash:0,read:0}, n=8;
  try {
    ui.set.diff=1;
    for(const [map,kind,main,level] of DUELS.slice(3)) {
      const row=[map,kind,main,level,slots];
      for(const style of Object.keys(result)) {
        let wins=0;
        for(let i=0;i<n;i++) {
          const outcome=duel(ctx,row,style,i,{
            lv:level+2,inner:'yijin',inners:{yijin:5},weapon:'sand',armed:true,
            weapons:{fist:0,sand:4},skills:Object.fromEntries(slots.map(k=>[k,5])),
            slots:[...slots],flags:{},meds:{pill3:3},pill:0,
          });
          if(outcome.win) wins++;
        }
        result[style]+=wins;
        if(style==='hold' && wins) bad.push(kind+' 赤沙刀一路平砍过关 '+wins+' 场');
        if(style==='mash' && wins>3) bad.push(kind+' 赤沙刀乱打仍赢了 '+wins+' 场');
        if(style==='read' && wins<6) bad.push(kind+' 赤沙刀看招只赢了 '+wins+' 场');
      }
    }
    if(result.mash>6) bad.push('赤沙刀乱打的总胜率超过四分之一');
    console.log('赤沙刀每种打法二十四场，平砍、乱打、看招各胜 '+Object.values(result).join('、')+' 场');
  } finally {
    ui.set.diff=old;
    Math.random=random;
  }
  return bad;
}

export function guardCases({J,begin,full}) {
  const {game:g,ui,makeFoe}=J(), bad=[], old=ui.set.diff, random=Math.random;
  const check=(ok,msg)=>{ if(!ok) bad.push(msg); };
  try {
    ui.set.diff=1;
    begin(full({lv:23,map:'snow',main:15,inner:'chunyang',inners:{chunyang:3},
      weapon:'sand',weapons:{fist:0,sand:4},armed:true,jades:[]}));
    const b=g.map.boss, p=g.player;
    g.place(p,b.x-2,b.z);
    const make=kind=>{
      const f=makeFoe(kind,p.x+2,p.z,23,{aggro:true,seen:99,leashless:true});
      g.foes=[f]; g.boss=f.boss?f:null;
      Object.assign(f,{block:0,poiseV:1e5,hp:1e6,maxHp:1e6,face:-1});
      return f;
    };
    const swing=(f,o={})=>g.hitFoe(f,{type:'saber',mul:1,normal:true,el:null,pierce:true,...o});
    const defend=(f,block)=>{
      f.act={m:f.moves[0],t:0,wind:.5,ang:Math.PI,n:0};
      Object.assign(p,{guard:block,aim:0,inv:0,hurt:0,parry:0,qi:g.stats.maxQi});
      const hp=p.hp;
      g.hurtPlayer(30,f);
      p.guard=false;
      f.act=null;
      return hp-p.hp;
    };
    Math.random=()=>.5;
    const f=make('master');
    const first=swing(f);
    g.src={id:'xuefeng',n:1};
    for(let i=0;i<10;i++) swing(f,{normal:false});
    g.src=null;
    swing(f,{normal:false,type:'dot'});
    check(f.reckless===2 && !f.closed,'一门旋斩或持续伤害重复触发守势');
    swing(f); swing(f);
    p.hp=g.stats.maxHp*.4;
    const hp=p.hp, stopped=swing(f);
    check(f.closed && f.overreach && stopped<first*.5 && p.hp===hp,'抢攻后首领未架刀、仍吸血或未预备反击');
    const punished=defend(f,false), plain=defend(f,false);
    check(punished>plain*1.5 && !f.overreach,'反击无额外伤害或持续重复加伤');
    const block=defend(f,true);
    check(block<plain && !f.closed && f.counterUntil>g.time,'正面格挡未破守');
    const before=p.hp;
    check(swing(f)>stopped*2 && p.hp>before,'挡住后赤沙刀无法反击回血');
    const guard=make('monk');
    const a=swing(guard);
    swing(guard);
    check(swing(guard)<a*.5 && guard.closed,'正面连砍未被熟手挡住');
    guard.face=1;
    check(swing(guard)>a*.8 && !guard.closed,'绕背仍被架刀');
    ui.set.diff=0;
    const easy=make('master');
    for(let i=0;i<12;i++) swing(easy);
    check(!easy.closed && !easy.overreach,'闲游还会触发硬拼惩罚');
  } finally {
    ui.set.diff=old;
    g.src=null;
    Math.random=random;
  }
  return bad;
}
