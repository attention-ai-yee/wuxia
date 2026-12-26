import assert from 'node:assert/strict';

// 只准备场景起点、装备和进度。运行原窗口的实时循环，不改敌人的出招、气血和刷新。
function prepare(id) {
  const {game:g,view}=window.__jy;
  const s=JSON.parse(localStorage.getItem('jianyin25-1'));
  const fort=id==='fort';
  if(id!=='town') Object.assign(s,{
    lv:fort?8:4, main:fort?9:4, mainN:0, xp:0, pill:12, armed:true,weapon:'iron',
    weapons:{fist:0,iron:fort?2:0}, inner:'chunyang',inners:{chunyang:2},
    skills:fort?{luohan:2,jingang:2,taiji:2,liumai:1}:{luohan:1,jingang:1},
    slots:fort?['luohan','jingang','taiji','liumai',null]:['luohan','jingang',null,null,null],
    jades:fort?['jade_heart']:[],jade:fort?'jade_heart':null,
  });
  g.controls.reset();
  s.map=id;
  s.at={town:[-11,2.5],grove:[22,3.1],fort:[16,-13]}[id];
  g.start(s,2);
  const p=g.player;
  const drive=window.drive={map:id,turn:1,skill:0,wait:0,next:0};
  const move=(x,z)=>{
    g.keys.clear();
    if(Math.abs(x)>.4) g.keys.add(x>0?'KeyD':'KeyA');
    if(Math.abs(z)>.4) g.keys.add(z>0?'KeyS':'KeyW');
  };
  drive.act=now=>{
    if(id==='town') {
      if(p.x>19) drive.turn=-1;
      if(p.x< -20) drive.turn=1;
      move(drive.turn,2.5-p.z);
      return;
    }
    const dist=f=>Math.hypot(f.x-p.x,f.z-p.z);
    const targets=g.foes.filter(f=>!f.dead && !f.hidden && (fort || !f.boss)).sort((a,b)=>dist(a)-dist(b));
    const f=targets[0];
    if(!f) return;
    const d=dist(f), q=view.project(f.x,p.gy+.6,f.z);
    g.mouse.x=q.x;g.mouse.y=q.y;g.mouse.r=false;
    if(d>2) move(f.x-p.x,f.z-p.z);else g.keys.clear();
    if(p.hp<g.stats.maxHp*.62 && g.drink()) return;
    const danger=targets.find(t=>t.act && dist(t)<5.2 && !t.act.n && t.act.t>t.act.wind-.105);
    if(danger) {
      if(['slam','charge','spin'].includes(danger.act.m.t) && !(p.dashT>0) && p.dashN>0) {
        move(p.x-danger.x,p.z-danger.z);
        g.dash();
      } else g.mouse.r=true;
      return;
    }
    if(d>3 || !g.canAct() || now<drive.wait) return;
    // 让寨主留在交战范围内。若已近收场，改以防守和闪避周旋。
    if(f.boss && f.hp<f.maxHp*.18) return;
    if(now>drive.next) {
      const i=drive.skill++%(fort?4:2);
      g.cast(i);
      drive.next=now+(fort?4200:7550);
    } else g.tap();
    drive.wait=now+(fort?680:1200);
  };
  drive.live=true;
  const steer=t=>{if(drive.live) {drive.act(t);requestAnimationFrame(steer);}};
  requestAnimationFrame(steer);
}

function record({id,ms}) {
  const {game:g,view,ui}=window.__jy;
  const p=g.player,d=window.drive, frames=[],buffers=[],boss=g.foes.find(f=>f.kind==='chief');
  const health=()=>boss ? Math.round(100*boss.hp/boss.maxHp) : null;
  const evidence={startBoss:health(),path:0,activeMs:0,attacks:0,enemyActs:0,potions:0,skills:0,dodges:0};
  const seen=new WeakSet();
  let start,prev,x=p.x,z=p.z,dodging=false;
  return new Promise((resolve,reject)=>{
    const one=t=>{
      try {
        if(g.paused || g.cine || d.map!==id || g.map.id!==id || p.hp<=0 || ui.busy ||
           !document.hasFocus() || document.hidden || !document.fullscreenElement || view.r.getContext().isContextLost())
          throw Error('采样中断，不计入记录。'+JSON.stringify([id,g.paused,g.cine,p.hp,document.hasFocus(),document.hidden]));
        if(id==='fort' && !(boss && g.boss===boss && boss.aggro && !boss.dead)) throw Error('寨主已离战');
        if(start===undefined) { start=prev=t; }
        else frames.push(+(t-prev).toFixed(3));
        const b=view.rtMain.width+'×'+view.rtMain.height;
        if(buffers.at(-1)?.size!==b) buffers.push({at:+((t-start)/1000).toFixed(2),size:b,auto:view.auto});
        const active=g.foes.filter(f=>!f.dead && f.aggro && Math.hypot(f.x-p.x,f.z-p.z)<15);
        if(active.length) evidence.activeMs+=t-prev;
        for(const f of active) if(f.act && !seen.has(f.act)) { seen.add(f.act); evidence.enemyActs++; }
        if(p.act && !seen.has(p.act)) {
          seen.add(p.act);
          if(p.act.dose) evidence.potions++;
          else if(p.act.normal) evidence.attacks++;
          else evidence.skills++;
        }
        if(p.dashT>0 && !dodging) evidence.dodges++;
        dodging=p.dashT>0;
        evidence.path+=Math.hypot(x-p.x,z-p.z);
        x=p.x;z=p.z;prev=t;
        if(t-start<ms) {requestAnimationFrame(one);return;}
        d.live=false;g.controls.reset();
        evidence.path=+evidence.path.toFixed(2);
        evidence.activeMs=Math.round(evidence.activeMs);
        evidence.endBoss=health();
        resolve({id,frames,buffers,evidence,quality:view.quality,difficulty:ui.set.diff,
          viewport:[innerWidth,innerHeight,devicePixelRatio],samples:view.rtMain.samples});
      } catch(e) { d.live=false;g.controls.reset();reject(e); }
    };
    requestAnimationFrame(one);
  });
}

export function stats(frames) {
  assert.ok(frames.length && frames.every(t=>Number.isFinite(t) && t>0));
  const list=frames.slice().sort((a,b)=>b-a),n=list.length,k=Math.ceil(n*.01);
  const sum=values=>values.reduce((a,b)=>a+b,0);
  const dur=sum(frames),slow=sum(list.slice(0,k))/k;
  const worst=frames.indexOf(list[0]);
  const fix=n=>+n.toFixed(2);
  return {n,seconds:+(dur/1000).toFixed(3),fps:fix(1000*n/dur),slowCount:k,low:fix(1000/slow),
    slowMs:fix(slow),p99Ms:fix(list[n-Math.ceil(n*.99)]),maxMs:fix(list[0]),
    maxAt:fix(sum(frames.slice(0,worst))/1000),over25:list.filter(t=>t>25).length};
}

export async function measure(page,id,shot,short=false) {
  const ms=short?7000:60000;
  await page.evaluate(prepare,id);
  await page.waitForFunction(id=>{
    const {game:g}=window.__jy;
    return !g.paused && !g.banner && (id==='town' || g.foes.some(f=>f.aggro && f.act));
  },id,{timeout:12000});
  await shot(page,id);
  // 截图和换图均在计时前，留出着色器预热与分辨率自适应时间。
  await page.waitForTimeout(1800);
  console.log('开始采样',id,ms/1000,'秒');
  const data=await page.evaluate(record,{id,ms});
  const result={...data,...stats(data.frames)};
  assert.ok(result.seconds*1000>=ms-1);
  if(id==='town') assert.ok(data.evidence.path>ms/1000,'镇上行走被阻挡');
  else {
    assert.ok(data.evidence.activeMs>.75*ms,'有效交战不足 '+JSON.stringify(data.evidence));
    assert.ok(data.evidence.enemyActs>0,'没有敌人出招');
  }
  return result;
}
