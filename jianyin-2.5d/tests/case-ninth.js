// 同一套武学用八、九层各走一次实际命中。界面写了圆满效果，战斗也要真的发生。
export function ninthCases({J,begin,full}) {
  const {game:g,ui,view,makeFoe}=J(), bad=[];
  const old=ui.set.diff, rnd=Math.random;
  const check=(ok,why)=>{ if(!ok) bad.push(why); };
  const mark=k=>({k,t:4,life:4,tick:.5});
  const strike=(f,id,n=12)=> {
    g.src={id,n};
    try { return g.hitFoe(f,{type:'sword',mul:1,poise:38,kb:0,el:null}); }
    finally { g.src=null; }
  };
  function fresh(inner,level) {
    const slots=['liumai','taiji','dugu','xianglong','jingang'];
    begin(full({lv:32,map:'snow',main:15,weapon:'heaven',weapons:{fist:0,heaven:9},armed:true,
      inner,inners:{[inner]:inner==='chunyang'?5:level},slots,
      skills:{liumai:level,taiji:level,dugu:level,xianglong:level,jingang:7}}));
    const p=g.player, b=g.map.boss;
    g.place(p,b.x-4,b.z); p.aim=0; p.inv=0;
    const foe=(kind,dx)=>makeFoe(kind,p.x+dx,p.z,23,{aggro:true,seen:99,leashless:true,
      gy:p.gy,hp:1e5,maxHp:1e5,block:0,poiseV:1e5,face:-1,rest:30});
    const f=foe('master',4), other=foe('blood',6);
    g.foes=[f,other]; g.boss=f;
    const q=view.project(f.x,f.gy+.6,f.z); g.mouse.x=q.x; g.mouse.y=q.y;
    return {p,f,other};
  }
  try {
    Math.random=()=>.5; ui.set.diff=1;
    for (const level of [8,9]) {
      const nine=level===9, layer=level+' 层';
      {
        const {p,f}=fresh('taijixin',level);
        p.dashN=0;
        g.flow.slip(f);
        g.cast(1);
        const src=g.zones.find(z=>z.id==='taiji').src;
        g.src=src;
        for (let i=0;i<3;i++) g.hitFoe(f,{type:'sword',mul:.2,el:null});
        g.src=null;
        check(p.dashN===(nine?1:0),layer+' 借势回闪次数错误');
        const parry=()=>{
          f.act={m:f.moves[0],ang:Math.PI,t:0,wind:.5,n:0};
          p.parry=.1; p.inv=0; p.aim=0;
          g.hurtPlayer(30,f);
          g.stepCombat(.08);
        };
        const hp=f.hp;
        parry();const after=f.hp; parry();
        check((after<hp)===nine && f.hp===after,layer+' 剑圈弹反没有回锋或重复回锋');
      }
      {
        const {f}=fresh('jiuyin',level);
        f.bind=2; f.frozenAt=g.time; f.frozenBy=11;
        strike(f,'jingang');
        check((f.mark?.k==='seal')===nine && !f.bind,layer+' 换重招碎冰后的封穴有误');
        f.mark=null;f.bind=2;f.frozenAt=g.time;f.frozenBy=13;
        strike(f,'jingang',13);
        check(!f.mark,layer+' 同招积寒碎冰也能白得封穴');
      }
      {
        const {f,other}=fresh('beiming',level);
        f.x-=1.5;g.flow.sips=2;
        strike(f,'jingang');
        g.stepCombat(.12);
        check((f.sunder>0)===nine && (other.kx<0)===nine,layer+' 三吸反掌未按层数破甲或聚敌');
      }
      {
        const {f}=fresh('chunyang',level);
        f.mark=mark('bleed');f.closed=f.overreach=true;
        strike(f,'dugu');
        check((!f.closed && !f.overreach && f.openUntil>g.time)===nine,layer+' 独孤流血收尾破守有误');
      }
      {
        const {f,other}=fresh('chunyang',level);
        f.mark=mark('off');
        g.shots=[{team:'e',x:f.x,z:f.z},{team:'e',x:f.x,z:f.z,big:true},{team:'p',x:f.x,z:f.z}];
        strike(f,'xianglong');
        check(!!g.shots[0].dead===nine && (other.stun>0)===nine && !g.shots[1].dead && !g.shots[2].dead,
          layer+' 降龙收尾没有震退群敌、震散飞矢或误伤重箭和友方飞矢');
      }
      {
        const {f,other}=fresh('chunyang',level);
        f.mark=mark('seal');
        g.cast(0);g.stepCombat(.081);
        const ray=g.shots.find(s=>s.src?.id==='liumai');
        if(!ray) {bad.push('六脉未发出'); continue;}
        ray.x=f.x;ray.z=f.z;
        g.stepCombat(0);
        check(!!ray.dead!==nine && ray.hit.has(f),layer+' 封穴接六脉未穿透');
        ray.x=other.x;ray.z=other.z;
        g.stepCombat(0);
        check(ray.dead && ray.hit.has(other)===nine,layer+' 六脉命中后排人数有误');
      }
    }
    const {p,f,other}=fresh('chunyang',9);
    const hit=foe=>g.hitFoe(foe,{type:'sword',normal:1,mul:1,poise:0,kb:0,el:null});
    const front=hit(other);
    other.face=1;
    const back=hit(other);
    check(front<back && Math.abs(front/back-.8)<.02,'雪岭正面护劲或绕背有误');
    for(let i=0;i<6;i++)hit(f);
    check(f.closed && f.overreach,'后期首领没有对连续撞守的剑招准备反击');
    f.act={m:f.moves[0],ang:Math.PI,t:0,wind:.5,n:0};
    p.guard=true; p.aim=0; p.inv=0; g.hurtPlayer(30,f);
    check(!f.closed && !f.overreach && f.counterUntil>g.time,'格挡没有化解后期反击');
    ui.set.diff=0; other.face=-1;
    check(hit(other)>front,'闲游受到后期正面护劲影响');
  } finally { g.src=null; ui.set.diff=old; Math.random=rnd; }
  return bad;
}

export function swordWardCases({J,begin,full,steps}) {
  const {game:g,ui}=J(), old=ui.set.diff, random=Math.random, bad=[];
  const check=(yes,msg)=>{if(!yes) bad.push(msg);};
  try {
    ui.set.diff=1;
    Math.random=()=>.5;
    begin(full({map:'wudang',main:13,lv:19,inner:'chunyang',inners:{chunyang:1}}));
    const p=g.player, f=g.foes.find(e=>e.kind==='xie');
    g.foes=[f];g.boss=f;
    Object.assign(f,{aggro:true,leashless:true,seen:99,rest:10,block:0,poiseV:1e5});
    g.place(p,f.x-2,f.z);
    p.hp=g.stats.maxHp*.5;
    const attack=(started=g.time)=>g.hitFoe(f,{type:'sword',normal:1,swing:{started},mul:.45,poise:0,kb:0,el:null});
    const block=move=>{
      f.act=move || {m:f.moves[0],t:0,wind:.5,ang:Math.PI,n:0};
      Object.assign(p,{guard:true,parry:0,inv:0,hurt:0,aim:0,qi:g.stats.maxQi});
      g.hurtPlayer(20,f);
      p.guard=false;
      return f.act;
    };
    attack();
    check(f.swordWard?.left===3,'云台开场没有三层剑罡');
    const move=block(), hp=p.hp;
    g.hitFoe(f,{type:'dot',mul:.2});
    attack(g.time-1);
    check(f.swordWard.left===3,'余伤或提前射出的箭削了剑罡');
    attack();
    check(f.swordWard.left===2 && p.hp>hp,'挡住后及时还击没有破罡调息');
    block(move);attack();
    check(f.swordWard.left===2,'同一招的余段重复计算破罡');
    block();attack();block();attack();
    check(!f.swordWard.left && f.swordWard.until>g.time,'剑罡清空后没有抢攻时间');
    const free=attack();
    g.time=f.swordWard.until+.01;
    const guarded=attack();
    check(f.swordWard.left===3 && free>guarded*2,'抢攻结束后没有重新起罡');
    f.phase=1;attack();
    check(f.swordWard.left===4,'第二阶段没有四层剑罡');
    f.act=null;ui.set.diff=0;steps(1);
    check(!f.swordWard,'切换到闲游后仍有剑罡');
  } finally {
    ui.set.diff=old;
    Math.random=random;
  }
  return bad;
}
