import { flashed } from './case-flash.js';

export function elites({J,full,begin,steps}) {
  const { game:g,makeFoe,view,ui }=J(), bad=[];
  const check=(v,m)=>{ if(!v) bad.push(m); };
  const random=Math.random;
  let seed=7;
  const seedIt=()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296; };
  const traits=['armour','quick','fire','frost','lead','stand'];
  const slots=['luohan','jingang','taiji','liumai','huayu'];
  const hero=()=>full({map:'fort',main:9,lv:9,slots,skills:Object.fromEntries(slots.map(k=>[k,2])),
    inners:{chunyang:1},inner:'chunyang',pill:3,weapons:{fist:0,iron:2},jades:[]});
  try {
    Math.random=seedIt;
    const results=[];
    // 单场受运气影响大，每种精英打三场取平均
    for (const id of traits) { let total=0; for (let n=0;n<3;n++) {
      begin(hero());
      const p=g.player;
      const f=makeFoe('brute',14,0,9,{aggro:true,seen:99,leashless:true});
      const h=f.maxHp;
      g.promote(f,id);
      check(f.maxHp===Math.round(2.6*h) && f.elite===id && f.name.includes('·') && f.silver>16,id+' 身份');
      g.foes=[f];
      g.place(f,14,0);g.place(p,14,5);
      let t=0, react=0, held=0;
      const seen=new WeakMap();
    while (t < 150 && !f.dead && p.hp > 0) {
      t += 1 / 60; ui.close(); ui.dlg?.remove(); ui.dlg = null; g.cine = g.paused = false; const d = Math.hypot(f.x - p.x, f.z - p.z), q = view.project(f.x, (f.gy || 0) + .6, f.z); g.mouse.x = q.x; g.mouse.y = q.y; g.keys.clear(); g.mouse.l = false; if (f.stagger > 0 || f.stun > 0 || f.hurt > 0 || f.frozen > 0) held += 1 / 60;
      if (d < 4.5 && flashed(f, seen)) react = Math.random() < .85 ? .1 + Math.random() * .05 : 0; if (react > 0 && (react -= 1 / 60) <= 0) { g.keys.add(p.x > f.x ? 'KeyD' : 'KeyA'); g.dash(); }
      if (p.hp < g.stats.maxHp * .35) g.drink(); if (p.rage >= 100) g.ult(); if (Math.random() < 1.1 / 60) { const i = Math.random() * 5 | 0; if (slots[i]) g.cast(i); }
      if (d > 2.4) { if (f.x - p.x > .35) g.keys.add('KeyD'); if (f.x - p.x < -.35) g.keys.add('KeyA'); if (f.z - p.z > .35) g.keys.add('KeyS'); if (f.z - p.z < -.35) g.keys.add('KeyW'); } else g.mouse.l = true; g.update(1 / 60);
    }

      total+=t; check(f.dead,id+' 没打赢，余血 '+f.hp);
      if (n===2) { const mean=total/3; results.push([id,+mean.toFixed(2)]); check(mean>=8 && mean<=28,id+' 平均用时 '+mean.toFixed(2)); }
    } }
    globalThis.__eliteTimes=results;
    console.info('精英用时',JSON.stringify(results));
    begin(hero());
    const p=g.player;
    g.place(p,14,1);
    const create=(id,dx=1)=>{
      const f=makeFoe('thug',p.x+dx,p.z,9,{aggro:true,rest:3,face:-1});
      g.promote(f,id);
      g.foes=[f];
      return f;
    };
    Math.random=()=>.6;
    const strike=f=>g.hitFoe(f,{mul:.4,type:'fist',dir:0,kb:0,poise:0});
    let f=create('armour'), a=strike(f);
    f.face=1;
    check(strike(f)>a,'铁衣背后仍然减伤');
    f=create('quick');const z=f.z;
    strike(f);steps(18);
    check(Math.abs(f.z-z)>.5,'疾影没有侧移');
    f=create('frost');
    p.inv=0;g.hurtPlayer(10,f);check(p.chill>0,'寒息没有减速');
    f=create('lead');
    const ally=makeFoe('thug',p.x-1,p.z,9,{aggro:true,rest:4});
    g.foes.push(ally);steps(15);
    check(4-ally.rest > (3-f.rest)*1.5 && 3>f.rest,'统领未催促同伙 '+ally.rest+' / '+f.rest);
    f=create('stand');f.hp=f.maxHp*.2;strike(f);
    check(f.grit>0 && !f.hurt,'不屈没有站稳');
    f.rest=10;steps(240);
    check(!(f.grit>0),'不屈未结束');
    f=create('fire');p.inv=0;p.chill=0;const hp=p.hp;
    g.killFoe(f,{type:'sword'});steps(52);
    check(p.hp===hp && g.zones.some(q=>q.id==='ashes'),'烈火没有预兆或提前命中');
    steps(35);check(p.hp<hp && p.burn>0,'烈火没有伤害 '+JSON.stringify([p.hp,hp,p.burn,p.x,p.z,f.x,f.z,p.inv,g.zones.map(z=>z.t)]));
    g.place(p,p.x-7,p.z);p.burn=0;p.kx=p.kz=0;const safe=p.hp;steps(230);
    check(p.hp===safe && !g.zones.some(q=>q.id==='ashes'),'烈火未散或越界');
  } finally {Math.random=random;}
  return bad;
}
