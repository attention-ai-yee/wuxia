// 同一套寒山主战动作核对真气收支、断招、双掌、脱战和闲游。
export function finaleCases({J,begin,full,steps}) {
  const {game:g,ui}=J(), old=ui.set.diff, random=Math.random, bad=[];
  const check=(ok,m)=>{ if(!ok) bad.push(m); };
  function start() {
    begin(full({lv:23,map:'snow',main:15,slots:['xianglong','jingang','liumai'],inner:'yijin'}));
    const f=g.foes.find(e=>e.kind==='master'), p=g.player;
    g.foes=[f]; g.boss=f; g.banner=null;
    Object.assign(f,{aggro:true,seen:99,leashless:true,rest:20,face:-1,block:0,poiseV:1e5});
    g.place(p,f.x-2,f.z);
    Object.assign(p,{hp:g.stats.maxHp*.75,aim:0,inv:0,qi:80,guard:false,parry:0});
    g.freeze=g.slow=0;
    steps(1);
    return {f,p};
  }
  function channel(f,hp) {
    f.hp=Math.floor(f.maxHp*hp);
    f.sea.next=0; f.rest=f.stun=f.hurt=f.stagger=0;
    f.act=f.link=null; f.chained=false;
    g.freeze=g.slow=0;
    steps(1);
    check(f.act?.m.t==='tide','未按时蓄掌 '+[hp,f.act?.m.t,f.sea?.open,g.time]);
    return f.act;
  }
  function release(f) {
    const a=f.act;
    a.t=a.wind-.1; g.freeze=g.slow=0;
    steps(1);
    check(a.cue && !a.n,'吸功没有命中前的闪光');
    a.t=a.wind-.005; steps(1);
  }
  try {
    ui.set.diff=1; Math.random=()=>.5;
    {
      const {f,p}=start();
      check(f.sea?.phase===0 && !f.sea.stored,'起手状态有误');
      const swing=()=>f.act={m:f.moves[0],wind:.5,t:0,ang:Math.PI,n:0};
      const hit=()=>{p.aim=Math.atan2(f.z-p.z,f.x-p.x);p.inv=p.hurt=0;g.hurtPlayer(24,f);};
      const qi=p.qi;
      swing();p.shield=80;hit();p.shield=0;
      check(p.qi===qi && !f.sea.stored,'护盾全挡时仍被吸走内力');
      swing();hit();hit();
      check(p.qi===qi-4 && f.sea.stored===4,'同一招重复吸气或没有扣到玩家身上');
      swing();p.guard=true;hit();p.guard=false;
      const before=p.qi;
      const strike=started=>g.hitFoe(f,{type:'sword',normal:1,swing:{started},mul:.5,poise:0,el:null});
      strike(g.time-1);
      check(f.sea.stored===4 && p.qi===before,'旧箭替玩家夺气 '+[f.sea.stored,p.qi,before,p.inner,f.sea.start,g.time]);
      strike(g.time);
      const hp=p.hp;
      strike(g.time);
      check(!f.sea.stored && p.qi===before+4 && p.hp===hp,'主动还击未夺回内力或重复调息 '+[f.sea.stored,p.qi,before,p.hp,hp]);
      f.sea.stored=6;
      f.mark={k:'seal',t:4,life:4,tick:.5};
      g.src={id:'jingang',n:34,started:g.time};
      const was=p.qi;
      g.hitFoe(f,{type:'finger',mul:1,el:null});
      g.src=null;
      check(!f.sea.stored && p.qi===was+6 && p.hp===hp,'普通收尾应夺回内力，不能白得回血');
    }
    {
      const {f,p}=start(), a=channel(f,.8);
      const hp=f.hp, qi=p.qi;
      g.paused=true;steps(8);g.paused=false;
      check(!a.t,'暂停时仍在收掌');
      release(f);
      check(p.qi<qi && f.hp>hp && !f.sea.stored && f.sea.healed===f.hp-hp,
        '吸功命中后没有按实际内力结算');
      const cap=Math.floor(f.maxHp*.1);
      f.sea.healed=cap;
      channel(f,.78);
      const capped=f.hp;
      p.inv=0;release(f);
      check(f.hp===capped && f.sea.healed===cap,'疗伤超过整场一成上限');
    }
    {
      const {f,p}=start();
      channel(f,.55);
      check(f.phase && f.sea.phase===1,'气血过线未转入逆流');
      const distance=()=>Math.hypot(f.x-p.x,f.z-p.z), before=distance();
      steps(9);
      check(distance()<before,'逆流没有牵引');
      f.invul=0;
      f.sea.stored=12;
      f.mark={k:'off',t:4,life:4,tick:.5};
      g.src={id:'xianglong',n:77,started:g.time};
      g.hitFoe(f,{type:'fist',mul:1,poise:30});
      g.src=null;
      check(!f.act && !f.sea.channel && f.sea.open>g.time && !f.sea.stored && f.rest>1,'破绽收尾没有打断吸功、夺气或留出抢攻时间');
      const hp=p.hp;
      f.rest=10;steps(110);
      check(p.hp===hp,'被打断的吸功仍然结算');
    }
    {
      const {f,p}=start();
      channel(f,.25);
      check(f.sea.phase===2,'残血没有进入归海');
      g.place(p,f.x-7,f.z);
      const hp=p.hp;
      release(f);
      check(f.act?.second && !f.act.cue && !f.sea.open,'第一掌结束未单独预警回潮');
      release(f);
      check(p.hp===hp && f.sea.open>g.time,'双掌退出圈外仍受伤或没有抢攻时间');
      f.hp=f.maxHp*.4;steps(1);
      check(f.sea.phase===2,'回血导致阶段回退');
      g.time=f.sea.open+.1;
      g.place(p,f.x-2,f.z);
      channel(f,.26);ui.set.diff=0;steps(1);
      check(!f.sea && f.act?.m.t!=='tide','切到闲游仍持续吸功');
    }
    ui.set.diff=1;
    const {f}=start();
    const ordinary=g.hitFoe(f,{type:'dot',mul:1});
    g.rematch={rule:{}};
    const memory=g.hitFoe(f,{type:'dot',mul:1});
    check(memory>ordinary,'旧战重复套用了寒山护体');
    g.rematch=null;
    f.sea.stored=27;
    f.aggro=false;g.boss=null;f.asleep=true;steps(1);
    check(!f.sea,'脱战仍保留被吸走的内力');
  } finally {g.rematch=null;g.paused=false;g.src=null;ui.set.diff=old;Math.random=random;}
  return bad;
}
