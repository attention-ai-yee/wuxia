import { TOWN_FOLK, TOWN_PERIODS } from '../data/town.js';
import { LIFE as L, DUTIES, TOWN_CASES } from '../data/folkLife.js';
import { FOLK_PATHS } from '../data/folkPaths.js';
import { news, shift, market } from './roadState.js';
import { pinZone } from './directions.js';

const names=Object.fromEntries(TOWN_FOLK.map(n=>[n.id,n.name]));
const workingTimes=TOWN_CASES.map((e,k)=>['go','stay'].map(branch=>
  Math.max(...e.cast.map(id=>{
    const path=FOLK_PATHS[id][k][branch][0];
    return path.slice(1).reduce((sum,[x,z],i)=>sum+Math.hypot(x-path[i][0],z-path[i][1]),0)/L.pace;
  })) + L.handover
));
const automatic = (s,k) => {
  const [guard,bandits,stock]=s.road.power;
  return k===0 ? market(s)===2 : k===1 ? guard>=bandits : guard>=L.ferry;
};

// 教学、过场和独立战场不能让玩家错过当班的求助。冻结的时间也随行迹保存。
export function townClock(s) { return Math.max(0,s.time-(s.flags.folkRest||0)); }
export function holdClock(g,real) {
  if(g.guide.active||g.cine||g.escort||g.arena||g.rematch||g.quests.duel||g.moving||g.boss||g.player.hp<=0) {
    const flags=g.save.flags;
    flags.folkRest=(flags.folkRest||0)+real;
  }
}

export function currentCase(s) {
  const clock=townClock(s);
  const round=Math.floor(clock/L.period)+1;
  const k=(round-1)%TOWN_PERIODS.length, t=clock%L.period;
  const f=s.flags, e=TOWN_CASES[k];
  const helped=f.folkHelp===round;
  const decided=f.folkChoice===round;
  const success=decided ? f.folkGood===round : helped||automatic(s,k);
  const open=t>=L.meet && t<L.decide && !helped && !decided;
  const leave=helped ? Math.min(L.decide,f.folkLeave??L.decide) : L.decide;
  const finish=leave+workingTimes[k][success?0:1];
  return {clock,round,k,t,e,helped,success,open,decided,leave,finish,done:f.folkDone===round};
}

function resolve(g,c) {
  const {e,round,success,helped,k}=c, s=g.save;
  if (s.flags.folkDone>=round) return;
  s.flags.folkDone=round;
  const idx=success?0:1;
  shift(s.road,e.effect[idx]);
  if(success && k===1)s.flags.messageCart=s.road.serial+1;
  if(helped && success) {
    if(e.silver)g.give({silver:e.silver});
    if(e.pills)g.give({pill:e.pills});
  }
  news(s.road,TOWN_PERIODS[k].name+' · '+e.result[idx]);
  if(g.map.id==='town'||helped)g.toast(e.result[idx],success?'gold':undefined);
  if (helped) g.persist(true);
}

// 日常与商路分开计时，人在别处时仍会处理已经发生的事。不补发旧行迹之前的奖励。
export function stepAffairs(g) {
  const s=g.save, f=s.flags;
  if (g.cine||g.guide.active||g.quests.duel||g.escort||g.moving||g.boss||g.player.hp<=0) return;
  const c=currentCase(s);
  if(f.folkSeen && f.folkSeen<c.round && f.folkSeen>(f.folkDone||0)) {
    const round=f.folkSeen,k=(round-1)%TOWN_CASES.length;
    const helped=f.folkHelp===round;
    resolve(g,{round,k,e:TOWN_CASES[k],helped,success:f.folkChoice===round ? f.folkGood===round : helped||automatic(s,k)});
  }
  if(c.t<L.meet) return;
  if (f.folkSeen!==c.round) {
    if(c.t>=c.finish) return;
    f.folkSeen=c.round;
    if(g.map.id==='town')g.toast(c.e.place+' · '+c.e.title+'　可在江湖风闻里指路');
  }
  if (c.t>=c.leave && !c.decided) {
    f.folkChoice=c.round;
    if(c.success) f.folkGood=c.round;
  }
  if (c.t>=c.finish && !c.done)resolve(g,c);
}

function follow(line,seconds) {
  let remaining=Math.max(0,seconds)*L.pace;
  for(let i=1;i<line.length;i++) {
    const [x,z]=line[i-1], dx=line[i][0]-x,dz=line[i][1]-z;
    const d=Math.hypot(dx,dz);
    if(remaining<d) return {x:x+dx*remaining/d,z:z+dz*remaining/d,dx,dz,walking:seconds>=0};
    remaining-=d;
  }
  const [x,z]=line.at(-1);
  return {x,z,walking:false};
}

// 折线由真实地图烘焙。换时段前就出门，跨过时段边界时前后两段共用落脚点。
export function itinerary(s,i,time=townClock(s),c=currentCase(s)) {
  const id=TOWN_FOLK[i].id;
  const k=c.k, t=Math.max(0,time-(c.round-1)*L.period);
  const row=FOLK_PATHS[id][k];
  const part=c.e.cast.indexOf(id);
  const branch=c.success?'go':'stay';
  const task=DUTIES[id][k][0];
  const back=L.depart+i*L.stagger;
  let line, elapsed, job;
  if (t>=back) {
    line=part<0?row.home:row[branch][1];
    elapsed=t-back;
    job=['去午市','收工回家','赶晨市'][k];
  } else if(part>=0 && t>=c.leave) {
    line=row[branch][0];
    elapsed=t-c.leave;
    job=c.e[branch][part][0];
  } else {
    const start=part>=0 ? L.early+part : L.workAt[i];
    line=row.to; elapsed=t-start;
    job=elapsed<0 ? L.ready[k][i] : task;
    if(part>=0 && t>=L.meet) job=c.helped?'准备动身':c.e.title;
  }
  const point=follow(line,elapsed);
  if(t>=back && !point.walking) job=['歇脚','回家','等开市'][k];
  return {...point,job,part};
}

export function walkFolk(g,n,i,dt,c,passing=false) {
  const s=g.save, prev=n.localTime;
  const jump=prev===undefined || c.clock<prev-L.rejoin || c.clock-prev>L.rejoin;
  const near=!passing && Math.hypot(g.player.x-n.x,g.player.z-n.z)<L.radius;
  if(!near)n.greet=0;
  else n.greet=(n.greet||0)+dt;
  const greet=near && n.greet<L.greet;
  n.localTime=jump ? c.clock : Math.max(prev,Math.min(c.clock,prev+(greet?0:dt*L.catchUp)));
  // 不在换班的瞬间从桥头跳到家里。
  const at=itinerary(s,i,n.localTime,c), d=Math.hypot(n.x-at.x,n.z-at.z);
  n.x=at.x;n.z=at.z;n.gy=g.view.ground(n.x,n.z);
  n.job=at.job;
  n.pose='idle';
  if (!jump && !greet && d>.0001 && at.walking) {
    n.pose='walk';n.dist+=d;
    n.dir=Math.abs(at.dz)>Math.abs(at.dx)*1.45 ? (at.dz>0?'front':'back') : 'side';
    if(Math.abs(at.dx)>.05)n.face=Math.sign(at.dx);
  } else if(near) {
    n.face=g.player.x>=n.x?1:-1;
    n.dir='side';
  }
  n.errand=c.open && at.part>=0 && !at.walking && !g.guide.active && !g.cine;
  if(n.folkId==='clerk' && c.k===0 && c.open && !at.walking && c.t>=L.helpAt && n.line!==c.round) {
    n.line=c.round;
    n.face=-1;
    n.chat={s:c.success?'柜上还有药，我来治！':'柜上缺药，谁有金创药？',t:0};
  }
  if (n.errand) {
    const a=c.t-L.meet-at.part*2.4;
    if(a>=0 && a<L.conversation && n.line!==c.round) {
      n.line=c.round;n.chat={s:c.e.say[at.part],t:0};
    }
    if (!near) n.face=at.part===0 ? 1 : -1;
  } else if(at.part>=0 && c.t>=c.leave && c.t<c.leave+2 && n.reply!==c.round) {
    n.reply=c.round;
    if(!at.part)n.chat={s:c.success?c.e.yes:c.e.no,t:0};
  }
  if(g.pin?.folkId===n.folkId) {
    g.pin.x=n.x;g.pin.z=n.z;
  }
}

export function markFolk(g,id) {
  const target=g.npcs.find(n=>n.folkId===id);
  if(!target)return;
  const key='folk-'+id;
  pinZone(g,{id:key,x:target.x,z:target.z,name:target.name});
  if(g.pin?.id===key)g.pin.folkId=id;
}

export function askFolk(g,n) {
  if(!g.town || !n.folkId || Math.hypot(n.x-g.player.x,n.z-g.player.z)>L.radius+.2)return;
  const c=currentCase(g.save);
  const line=c.open ? c.e.place+'出了点事，去问问'+names[c.e.cast[0]]+'吧。' :
    c.done ? c.e.result[c.success?0:1] :
    c.decided||c.helped ? names[c.e.cast[0]]+'已经动身了。' : '再过一会儿，去'+c.e.place+'瞧瞧。';
  const choices=[['告辞',null]];
  if (c.open) choices.unshift(['标出'+names[c.e.cast[0]]+'的位置',()=>markFolk(g,c.e.cast[0])]);
  g.ui.dialogue([{say:n.name+' · '+n.job+'　　“'+line+'”'}],choices);
}

export function helpFolk(g,n) {
  const s=g.save,c=currentCase(s),e=c.e;
  if (Math.hypot(n.x-g.player.x,n.z-g.player.z)>L.radius+.2 || !c.open || !n.errand || !c.e.cast.includes(n.folkId) || !g.town) return;
  const bag=e.give==='niupi'?s.ore:s;
  const afford=()=> (bag[e.give]||0)>=e.cost;
  const options=[];
  if(afford()) options.push([e.action,()=>{
    if (!afford() || !currentCase(s).open || currentCase(s).round!==c.round) return;
    bag[e.give]-=e.cost;
    s.flags.folkHelp=c.round;
    s.flags.folkLeave=c.t+L.thank;
    const lead=g.npcs.find(o=>o.folkId===e.cast[0]);
    if (lead) { lead.chat={s:e.yes,t:0};lead.reply=c.round; }
    g.toast('等他们办完，再看江湖风闻。','gold');
    g.persist(true);
  }]);
  options.push(['先看看',null]);
  const hint=afford()?'':'　还缺所需物品，稍后可再来。';
  g.ui.dialogue([{say:names[e.cast[0]]+'说：“'+e.say[0]+'”　'+e.detail+'　'+e.reward+hint}],options);
}
