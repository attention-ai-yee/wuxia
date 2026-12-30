import { EXCHANGE as E } from '../src/data/exchange.js';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { weaponBatch } from '../src/game/heroGrip.js';
import { View } from '../src/engine/view.js';
import { prepareLayers } from '../src/engine/sprites.js';
import { WEAPONS } from '../src/data/arts.js';
import { HOLD, CUT, STRIDE, TRAIL } from '../src/data/hero-motion.js';
import { GAIT } from '../src/data/rules.js';
import { PITCH, STRETCH } from '../src/engine/common.js';
import { gripPoint } from '../src/engine/posture.js';
import { T } from '../src/engine/fx.js';
import { HAND, K, TALL, WTEX } from '../src/game/actor.js';

const marks = JSON.parse(readFileSync(new URL('./axis-samples.json', import.meta.url))).hero;
const range = xs => Math.max(...xs) - Math.min(...xs);
const heading = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));

function drawingLayers(check) {
  const meta = { char: {}, world: {} }, layers = prepareLayers(meta, []);
  const view = {
    layers, dyn: {}, map: { water: true }, batch: View.prototype.batch,
    scene: new THREE.Scene(), shadowScene: new THREE.Scene(),
  };
  const rnd = Math.random;
  let count = 0;
  try {
    const track = () => { count++; return rnd(); };
    Math.random = track;
    for (const name of ['sword','saber','bow']) {
      const tex = WTEX[name];
      const base = count;
      const idle = weaponBatch(view,name,tex,true);
      idle.add({ x:1, z:0, w:1, h:1, upright:1, alpha:1, lightX:0 });
      check(idle.a.aPace.getZ(0) === 0 && idle.a.aPace.getW(0) === 1, name+' 持械受光原点丢失');
      idle.flush(false);
      check(idle.geo.instanceCount === 1 && idle.layer && idle.refl && idle.shadow &&
        !idle.refl.parent && !idle.shadow.visible &&
        weaponBatch(view,name,tex,true) === idle, name+' 脱战图层或批次复用不正确');
      check(count === base && Math.random === track, name+' 闲时手持改变随机序列');
      const battle = weaponBatch(view,name,tex,false);
      check(count > base && battle !== idle && weaponBatch(view,name,tex,true) === battle,
        name+' 已经有同类兵器时没有合批');
    }
  } finally {
    Math.random = rnd;
    for (const b of Object.values(view.dyn)) b.dispose(false);
    for (const mat of Object.values(layers.fade)) mat.material.dispose();
  }
  check(!view.scene.children.length && !view.shadowScene.children.length, '离图后仍有兵器图层');
}

// 用真实按键、战斗队列和绘制函数。只接收提交给 GPU 的画格、手位和刃光。
export function heroMotion({ J, begin, full }) {
  const { game:g, A, view } = J(), bad = new Set();
  const check = (ok, text) => { if (!ok && bad.size < 25) bad.add(text); };
  const m = A.meta.char.hero, initial = { ...WTEX };
  let sp, held, edge, contact, batch, arrow;
  const draw = g.drawWorld, { sprite, batch: getBatch } = view, put = view.fx.put;
  // 连兵器该不该画也由游戏决定。Node 只接住提交给图集批次的最终数据。
  g.drawWorld = Object.getPrototypeOf(g).drawWorld;
  view.sprite = (key, row) => { if (key === 'hero' && row.alpha === 1) sp = row; };
  view.batch = name => ({ add(row) {
    if (name.startsWith('wpn_') && row.alpha === 1) {
      held = row;
      batch = name.replace(/_carry$/, '');
    }
  }});
  view.fx.put = (type, ...args) => {
    if (type === T.EDGE) edge = args;
    if (type === T.ARROW && args[5].ground !== undefined) arrow = args;
  };
  const cone = g.cone;
  g.cone = function(...args) { contact = args.slice(0,5); return cone.apply(this,args); };
  function start(weapon = 'iron') {
    begin(full({ map: 'grove', weapon, armed: weapon !== 'fist', main: 3 }));
    g.foes = [];
    g.npcs = [];
    const p = g.player;
    g.place(p, -12, 4);
    view.look(p.x, p.gy, p.z-1.6, 0, true);
    p.face = 1;
    p.combatT = 4;
    p.comboGap = 9;
    g.mouse.x = view.w*.9;
    g.mouse.y = view.h*.55;
    return p;
  }
  function sample(p, dt) {
    arrow = edge = contact = held = batch = sp = null;
    g.update(dt);
    const kind = g.kind(), empty = kind === 'fist';
    check(!!sp && (sp.pace || []).every(Number.isFinite), '人物位置异常 ' + p.pose);
    check(empty ? !held && !p.wpn : !!held && batch === 'wpn_'+kind && kind === p.wpn,
      g.save.weapon + ' 持械状态不同步 ' + p.pose);
    const f = Math.round((1-sp.uv[1])*m.rows-1)*m.cols + Math.round(sp.uv[0]*m.cols);
    const cel=sp.cel;
    const at=p.motion?.relaxed ? f+TRAIL.stride-STRIDE.side[0] : f;
    const details=m.oblique?.[p.motion?.oblique]?.[at]??m.cels?.[at];
    if (p.motion?.transfer) {
      const change=p.motion.transfer;
      const frames=m.links[p.motion.oblique||p.motion.dir][+(at<TRAIL.stride)];
      check(cel===(change.change!==undefined?frames.change[change.change]:frames.stop[change.stop][change.part]),
        '接步画格没有跟随肢体 '+f);
    } else if (details) check(details.includes(cel),'没有使用主角的独立画格 '+f);
    const [x,y,bx,by,...feet] = cel ? [...cel.axis,...cel.feet] : marks[f];
    const point = (x,y) => gripPoint(sp,[x,500-y]);
    const head = point(x,y), hip = point(bx,by);
    const tilt = Math.atan2(head[0]-hip[0], (head[1]-hip[1])*TALL)*180/Math.PI;
    const offhand = held && (p.motion?.free || p.act?.freeHand) && (m.off[f] || HOLD.off[f-86]);
    const h = offhand || cel?.hand || HAND.hero[f] || m.hand[f];
    const [u,v] = gripPoint(sp,h);
    if (held) {
      const handle = held.h*(kind === 'bow' ? .5 : .13), a = held.rot;
      const mount = p.motion?.mount;
      const [mx,my] = mount ? gripPoint(sp,mount) : [u,v];
      const dx = held.x + held.face*handle*Math.sin(a) - sp.x - sp.face*mx*K;
      const dy = held.y + handle*Math.cos(a)*STRETCH - sp.y - (my+12)*K*TALL*STRETCH;
      check(Math.hypot(dx,dy) < .0001, (mount?'剑柄偏离背带 ':'握柄偏离手心 ') + f);
      if (kind==='sword') {
        check(held.uv[3]===.25 && (held.uv[1]===.75)===!!mount,'剑鞘与出剑不同步 '+f);
        if(cel && !mount && !offhand)
          check(held.uv[1]===(held.dz<0?.5:0),'掌心与剑柄遮挡顺序错误 '+f);
      }
      if (p.act?.nock && p.act.looseAt === undefined && p.act.t < p.act.wind) {
        check(!!arrow && held.bend >= 0, '搭箭时弓弦缺失');
        if (arrow) {
          const [x,y,z,,,o] = arrow;
          const cross = (x-p.hx)*Math.sin(o.rot) - (y-p.hy)*Math.cos(o.rot)/STRETCH;
          check(Math.abs(cross)<.0001 && z === p.z, '箭身偏离弓把');
        }
      } else if (!p.act?.drawArrow) check(!arrow && !held.bend, '离弦后残留搭箭');
      const tip = my*K*TALL + (held.h-handle)*Math.cos(a);
      const end = my*K*TALL - handle*Math.cos(a);
      check(Math.min(tip,end) + (p.air || 0) > .04, kind + ' 兵器落到地面以下 ' + f);
      check(held.lightX === sp.x && held.ground === sp.ground && held.z === sp.z && held.upright && sp.upright &&
        !sp.rot, kind + ' 人物与兵器没有共用投影');
      if (mount) {
        const dir=p.motion.oblique||p.motion.dir;
        check((held.dz>0)===(dir==='back'||dir==='away'),'剑鞘遮挡错误');
        const tipX=mx+(held.h-handle)*Math.sin(a)/K;
        const across=(tipX-hip[0])*(dir==='front'||dir==='toward'?1:-1);
        check(across>30 && across<148 && tip/(K*TALL)>95 && tip/(K*TALL)<231,
          '鞘尾偏离腰胯 '+f+' '+Math.round(across)+' '+Math.round(tip/(K*TALL)));
        check(Math.abs(my-head[1])<59 && Math.abs(mx-head[0])>35 && Math.abs(mx-head[0])<108,
          '剑柄离开肩头 '+f);
        if (!p.drawAmount) check(my-v>55,'背剑时手臂仍在握剑 '+f);
      } else if (p.motion?.dir === 'back') check(held.dz < 0, kind + ' 背身时浮在衣物前');
      if (p.motion?.rest && !p.motion.trailing && p.motion.dir !== 'back') check(held.dz > 0, '正侧面待机时握把被挡');
    }
    return { f, cel, details, feet, tilt, head, hip, u, v, edge, contact, angle: held?.rot };
  }

  // 交锋时刻和命中扇面独立取自原来的判定，不从姿势反推。
  function combo(weapon, hits, radius, half, hz) {
    const p = start(weapon), id = weapon + ' ' + hz;
    const events = [], track = [];
    g.mouse.l = true;
    for (let i = 0; i < hz * 1.75; i++) {
      const r = sample(p, 1/hz);
      if (r.contact) {
        const n = events.length;
        events.push(i);
        check(r.f === CUT.first+n*CUT.count+5, id + ' 出手画格和判定错开');
        check(r.u > 183 && r.tilt > 10, id + ' 交锋时没有送肩伸手');
        check(Math.abs(r.contact[3]-radius[n]) < .0001 && r.contact[4] === half[n], id + ' 判定扇面改变');
        if (weapon !== 'fist') {
          check(Math.abs(r.angle - Math.PI/2) < .33 && r.edge,
            id + ' 剑锋或抹帧没有到位');
          check(Math.sign(r.edge?.[5].seed || 0) === sp.face*[1,-1,1,0][n], id + ' 刃光方向错误');
        } else check(!r.edge, id + ' 空手带出了刃光');
        if (events.length === hits.length) g.mouse.l = false;
      }
      if (p.act?.normal) {
        const n = p.step - 1;
        (track[n] ||= []).push(r);
        if (n && track[n].length === 1) {
          const last = track[n-1].at(-1);
          check(Math.hypot(last.u-r.u,last.v-r.v) < 50, id + ' 两式间的手位跳变');
          if (held) check(Math.abs(heading(r.angle,last.angle)) < .35, id + ' 转式时弹剑');
        }
      }
    }
    check(events.length === hits.length, id + ' 普攻段数改变');
    if (hz === 60) {
      check(events.join() === hits.join(), id + ' 普攻判定改在 ' + events);
      for (const row of track) {
        check(new Set(row.map(r=>r.f)).size >= 10, id + ' 出招缺少过渡帧');
        check(range(row.map(r=>r.hip[0])) > 35 && range(row.map(r=>r.hip[1])) > 17, id + ' 下盘未移动');
        check(range(row.map(r=>r.feet[0])) > 20, id + ' 没有垫步');
      }
    }
  }

  function run(keys, hz, gait = 'run', weapon = 'iron', combat=false) {
    const p = start(weapon), id = weapon + ' ' + keys + ' ' + hz + ' ' + gait;
    const walk = gait === 'walk', sprint = gait === 'sprint';
    const mode = +!walk;
    if (walk) p.chill = 5;
    p.combatT = combat ? 4 : 0;
    const trailing=weapon==='iron' && !combat;
    const flat = !keys.includes('W') && !keys.includes('S'), upright = keys.length === 1 && !flat;
    const direction = keys.includes('A') ? -1 : 1;
    const rows = [], drift = [], layers = new Set();
    let last;
    for (const k of keys) g.keys.add('Key'+k);
    if (sprint) g.keys.add('ShiftLeft');
    for (let n = 0; n < hz*.86; n++) {
      const r = sample(p,1/hz);
      if (n < hz*.18) continue;
      rows.push(r);
      const dir = upright ? keys === 'W' ? 'back' : 'front' : 'side';
      const i = r.f - STRIDE[dir][mode] - (trailing ? TRAIL.stride-STRIDE.side[0] : 0);
      layers.add(Math.sign(held.dz));
      check(i >= 0 && i < STRIDE.count, id + ' 未连续跑动 ' + r.f);
      if (upright) check(Math.abs(r.tilt) < 1 && sp.face === 1, id + ' 上下跑偏向一侧');
      else check(sp.face === direction && r.tilt >= (walk ? 1 : 4) && r.tilt <= (walk ? 5 : 12), id + ' 前倾幅度或方向不对');
      if (last) check((p.gait-last.gait)*hz <= (walk ? GAIT.walk : GAIT.run)+.001, id + ' 步频超限');
      const sub = r.details.indexOf(r.cel)/r.details.length-.5;
      const phase=(i+sub+STRIDE.count)%STRIDE.count;
      const leg=+(phase>=STRIDE.count/2), stance=phase%8;
      const j = (upright ? 1-leg : leg)*2;
      const [x,y] = gripPoint(sp, [r.feet[j],500-r.feet[j+1]]);
      const ground = [p.x/K+sp.face*x,p.z/K*Math.sin(PITCH)-y*TALL];
      if (last && last.leg === leg && stance < STRIDE.support[mode] && last.stance > 0)
        drift.push(Math.hypot(ground[0]-last.ground[0],ground[1]-last.ground[1]));
      last = { ground, leg, stance, gait:p.gait };
    }
    check(range(rows.map(r=>r.head[1])) > (walk ? 6 : 19), id + ' 没有下沉和腾起');
    if (trailing) {
      check(range(rows.map(r=>r.angle)) < .16,id+' 剑鞘随手臂甩动');
      check(range(rows.map(r=>r.u))+range(rows.map(r=>r.v))>16,id+' 背剑跑动时没有摆臂');
      check(layers.size===1 && layers.has(keys.includes('W')?1:-1),id+' 剑鞘在衣襟前闪动');
    } else check(range(rows.map(r=>r.angle)) > .08, id + ' 持械手腕僵直');
    if (!trailing && keys !== 'W') check(layers.size === 2, id + ' 手臂摆至身后没有层次变化');
    check(new Set(rows.map(r=>r.f)).size >= (hz === 30 ? 10 : 15), id + ' 跑动姿态太少');
    check(drift.length && Math.max(...drift) < 4, id + ' 支撑脚滑动 ' + Math.max(...drift).toFixed(1));
    if (process.env.JY_MOTION) console.log(id, '滑移', Math.max(...drift).toFixed(2));
    g.keys.clear();
  }

  function equipment() {
    const p = start();
    g.save.weapons = Object.fromEntries(Object.keys(WEAPONS).map(id => [id,0]));
    p.combatT = 0;
    // 行囊暂停时换装也要立即生效。拳套按兵器表算空手。
    g.paused = true;
    for (const [id, w] of Object.entries(WEAPONS)) {
      g.save.weapon = id;
      g.save.armed = w.kind !== 'fist';
      g.calc();
      sample(p,1/60);
      if (g.save.armed) {
        const projection=w.kind==='sword' ? TRAIL.projection[p.motion.dir] : 1;
        check(held?.h === ({sword:1.42,saber:1.35,bow:1.45})[w.kind]*projection, w.name+' 外形比例错误');
        g.toggleArm();
        sample(p,1/60);
        check(!held, w.name+' 卸下后仍有兵器');
        g.toggleArm();
        sample(p,1/60);
        check(held, w.name+' 拔出后没有兵器');
      }
    }
    g.paused = false;

    for (const weapon of ['iron','wild','hunt']) {
      const a = start(weapon);
      const bow = weapon === 'hunt';
      g.tap();
      let wind = false, release = false;
      const idle = [];
      for (let i = 0; i < 320; i++) {
        const r = sample(a,1/30);
        if (a.act?.normal) {
          wind ||= a.act.t < a.act.wind;
          release ||= a.act.t >= a.act.wind;
          if (bow) check(a.motion?.bow, '搭箭时仍用刀剑动作');
        }
        if (i > 225) {
          check(!(a.combatT > 0) && !a.act && r.f === (weapon==='iron'?TRAIL.side:HOLD.side), weapon+' 脱战站姿不符');
          check(weapon==='iron' ? r.angle < -2.95 && r.angle > -3.12 && !!a.motion.mount : bow ? r.angle > .7 && r.angle < 1 : r.angle > 2 && r.angle < 2.4,
            weapon+' 休息时横端或遮脸');
          idle.push(weapon==='iron'?r.head[1]:r.angle);
        }
      }
      check(wind && release && range(idle) > .04, weapon+' 没有走完起手、收招和呼吸');
      for (const id of ['town', 'grove']) {
        g.enter(id);
        g.npcs = g.foes = [];
        sample(a,1/60);
        check(g.map.id === id && !!held, weapon+' 换图后没有持械');
      }
    }
  }

  function defend(weapon) {
    const p = start(weapon), poses = new Set();
    p.combatT = 0;
    g.mouse.r = true;
    for (let i = 0; i < 90; i++) {
      if (i === 4) g.keys.add('KeyA');
      if (i === 20) p.jolt = .09;
      if (i === 28) {
        g.mouse.r = false;
        g.keys.clear();
        p.hurt = .18;
      }
      if (i === 50) {
        g.keys.add('KeyW');
        g.dash();
      }
      if (i === 63) g.keys.clear();
      sample(p, 1/60);
      poses.add(p.pose);
      check(!edge, weapon + ' 防守或闪避时画出了刃光');
    }
    for (const state of ['block','shuffle','jolt','hurt','run','idle'])
      check(poses.has(state), weapon + ' 缺少防守过渡 ' + state);
    check(p.motion?.rest && !!held, weapon + ' 受击闪避后没有恢复持械');
  }

  function change(weapon) {
    const p = start(weapon);
    p.combatT = 0;
    const frames = [];
    let prior,braked=false;
    for (let i = 0; i < 58; i++) {
      const k = i < 15 ? 'D' : i < 25 ? 'A' : i < 34 ? 'W' : '';
      g.keys.clear();
      if (k) g.keys.add('Key'+k);
      const r = sample(p, 1/60);
      frames.push(r.f); braked ||= !!p.motion?.brake;
      if (prior && i > 29) check(Math.abs(heading(prior.angle,r.angle)) < .32, '背身急停时转腕跳变');
      if (i === 13) check(sp.face === 1, '向右迈步后没有朝右');
      if (i === 24) check(sp.face === -1, '掉头后没有朝左');
      prior = r;
    }
    const sword = weapon==='iron';
    check(braked && frames.at(-1)===(sword ? TRAIL.back : HOLD.back), '折返或急停时没有收步');
    if(!sword) check(frames.includes(STRIDE.brake), '普通侧跑缺少收步帧');
    g.keys.add('KeyD');
    for (let i = 0; i < 20; i++) prior = sample(p,1/60);
    g.keys.clear();
    g.tap();
    let hit = false;
    for (let i = 0; i < 17; i++) {
      const r = sample(p,1/60);
      if (r.contact) {
        hit = true;
        g.paused = true;
        const wait = sample(p,1/60);
        check(wait.f === r.f && wait.angle === r.angle && wait.edge?.[5].t === r.edge?.[5].t, '暂停时仍在推招');
        g.paused = false;
      }
      if (!hit) check(Math.abs(heading(prior.angle,r.angle)) < 1.06, '跑转攻时抬腕过快');
      prior = r;
    }
    check(hit, '跑转攻没有命中判定');
    // 单击收招刚进过渡帧就恢复走位，不能带入无效的下沉量。
    for (let i=0; i<4; i++) sample(p,1/60);
    g.keys.add('KeyW');
    for (let i=0; i<12; i++) sample(p,1/60);
    g.dash();
    for (let i=0; i<5; i++) {
      const r = sample(p,1/60);
      check(!r.edge && p.motion?.moving && !sp.drive && sp.face === 1, '纵向闪避带入剑光或横倾');
    }
    g.keys.clear();
    check(p.ghosts.length && p.ghosts.every(h=>h.dir === 'back'), '纵向闪避残影转身');
  }

  function exchange(hz) {
    const dt=1/hz, id=hz+' 帧 ';
    const frames=new Set();
    const advance=(p,t)=>{for (let j=0;j<Math.ceil(t*hz);j++)frames.add(sample(p,dt).f);};
    const p=start(), attacker=J().makeFoe('thug',p.x+1.4,p.z,1,{rest:99,block:0,aggro:true});
    g.mouse.r=true;
    p.parryCd=p.inv=0;
    advance(p,.11);
    check(p.guard && p.motion.brace && frames.size>=3,id+'格挡没有举剑');
    p.aim=0;
    check(g.hurtPlayer(8,attacker)==='parry',id+'未弹开来刀');
    g.mouse.l=true;
    advance(p,.17);
    check(!p.act && p.riposte>0 && p.motion.deflect,id+'按住普攻误触反击或缺少弹剑');
    const time=p.riposte, at=p.motion.f;
    g.paused=true; advance(p,.11); g.paused=false;
    check(time===p.riposte && p.motion.f===at,id+'暂停时反击计时仍在走');
    g.tap();
    sample(p,dt);
    check(!p.guard && !p.parry && p.act?.motion?.counter && !p.riposte,id+'点按没有消耗一次反击');
    g.mouse.l=false;
    advance(p,.72);
    check(p.guard && !p.parry && !p.act && p.motion.brace,id+'反击后没有回防或白送弹反');
    p.aim=0;p.inv=p.parry=0;p.qi=100;
    g.hurtPlayer(8,attacker);
    frames.clear();advance(p,.20);
    check([...frames].some(f=>f>=E.brace && f<E.parry),id+'挡住后未卸力');
    g.tap();advance(p,.06);
    check(!p.act && p.guard,id+'普通格挡误触反击');
    g.want=null;g.mouse.r=false;
    advance(p,.25);
    check(p.motion.rest && !p.motion.brace,id+'松开格挡未落腕');
    p.inv=0;
    g.hurtPlayer(20,attacker);
    frames.clear();advance(p,.38);
    check([...frames].filter(f=>f>=E.hurt && f<E.end).length>=3,id+'受伤缺少回正动作');
    const a=start();
    g.tap();advance(a,.11);
    check(!a.act?.motion?.contact,id+'空挥误触命中回震');
    const b=start(), target=J().makeFoe('thug',b.x+1.5,b.z,1,{dummy:true,block:0});
    g.foes=[target];g.tap();
    let bound=false;
    // 木桩也应反馈命中，测试只读动作，不凭特效数量判断。
    for (let i=0;i<hz*.21;i++) {g.update(dt);bound ||= b.motion.bind>0;}
    check(bound,id+'命中没有回震');
    g.foes=[];g.mouse.r=g.mouse.l=false;
  }

  function upright() {
    for (const [weapon,combat] of [['fist',0],['fist',3],['iron',0],['iron',3]]) {
      const p=start(weapon);
      p.combatT=combat;
      for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2]) {
        p.faceHold=1/60;
        p.holdAim=angle;
        const r=sample(p,1/60);
        check(Math.abs(r.tilt)<.5 && Math.abs(r.head[0]-r.hip[0])<1.3,
          weapon+' 站定后头腰没有对齐 '+r.f);
      }
    }
  }

  // 连续按方向键和松开时都量两只靴底。单看支撑脚会漏掉空中那条腿的跳变。
  function footsteps() {
    for (const key of ['D','A','WD','SD','WA','SA','W','S']) for (const walk of [true,false]) {
      const p=start();
      const id=key+(walk?' 慢行':' 常速');
      p.combatT=0;
      if (walk) p.chill=5;
      for (const c of key) g.keys.add('Key'+c);
      const frames=new Set(), supported=new Set();
      let last, stopping=false;
      for (let i=0; i<92; i++) {
        if (i===68) g.keys.clear();
        const r=sample(p,1/60);
        check(r.cel && !p.ghosts.length,id+' 普通行走未使用单帧或出现残影');
        if (!r.cel) continue;
        if (i>=12 && i<68) {
          frames.add(r.cel);
          if (key.length===2) {
            const dir=key[0]==='W'?'away':'toward';
            check(p.motion.oblique===dir && sp.oblique,id+' 没有使用独立斜向画格');
            check(Math.abs(sp.step[0])<.035 && Math.abs(sp.step[1])<.035,
              id+' 斜向时重复压缩腿部');
          } else {
            const {feet,knees,axis,air}=r.cel;
            for (const j of [0,2]) {
              const point=[feet[j],76];
              const [x]=gripPoint(sp,point);
              const [bare]=gripPoint({...sp,hem:0},point);
              check(Math.abs(x-bare)<.01,id+' 衣摆拉弯了小腿');
              if (key==='W'||key==='S') {
                check(Math.abs(knees[j]-feet[j])<7,id+' 膝盖偏离靴口');
              } else if (!air[j/2] && Math.abs(feet[j])<=26) {
                supported.add(j);
                const error=Math.abs(knees[j]-(feet[j]+axis[2])/2);
                check(error<(walk?10:15),id+' 脚过身下时仍屈膝 '+error.toFixed(1));
              }
            }
          }
        }
        const pair=[0,2].map(j=>gripPoint(sp,[r.feet[j],500-r.feet[j+1]]));
        if (last && i>=12) {
          const d=Math.max(...pair.map(([x,y],j)=>Math.hypot(x-last[j][0],y-last[j][1])));
          check(d<54,id+' 第 '+i+' 拍靴底跳动 '+d.toFixed(1));
        }
        last=pair;
        stopping ||= p.motion.brake;
        if (i===73) {
          const held=p.motion;
          g.drawWorld(0);
          check(p.motion===held,id+' 暂停时继续收步');
        }
      }
      if (key==='D'||key==='A') check(supported.size===2,id+' 两腿没有分别承重');
      check(frames.size>=24 && stopping && p.motion.rest,id+' 走跑采样不足或收步不完整');
    }
  }

  function encounter() {
    const p=start('iron');
    p.combatT=0;
    p.dir='side';
    const first=sample(p,1/60);
    check(first.f===TRAIL.side && first.angle<0,'清静时没有负剑');
    const enemy=J().makeFoe('thug',p.x+5,p.z,2,{aggro:true,stun:5});
    g.foes=[enemy];
    const lifted=new Set();
    let grasped=false;
    for(let i=0;i<20;i++) {
      g.update(1/60);
      lifted.add(p.motion.f);
      if (!p.motion.mount && p.motion.f!==TRAIL.draw+3 && p.motion.f!==TRAIL.draw+2) {
        const wrist=(sp.cel?.hand || m.hand[p.motion.f])[2];
        check(Math.abs(heading(wrist,p.sWa))<.25,'拔剑后手腕折转 '+p.motion.f);
      }
      if (p.motion.mount && p.motion.f===TRAIL.draw+2) {
        const [x,y]=sp.cel?.hand || m.hand[p.motion.f];
        grasped=Math.hypot(x-p.motion.mount[0],y-p.motion.mount[1])<20;
      }
    }
    check(grasped && lifted.size>=TRAIL.count && p.drawAmount===1 && Math.sin(p.sWa)>0,'未出招时，来敌没有引出剑锋');
    // 只采集主角的兵器，来敌离场后仍会短暂保持戒备。
    g.foes=[];
    for (const dir of ['side','front','back']) {
      p.dir=dir;
      for (const face of [1,-1]) {
        p.face=face;
        p.faceHold=1/60;
        p.holdAim=dir==='side' ? (face===1 ? 0 : Math.PI) : (dir==='front' ? Math.PI/2 : -Math.PI/2);
        const r=sample(p,1/60);
        check(p.motion.dir===dir,dir+' 未保持指定朝向');
        const aim=held.face*Math.sin(r.angle);
        const sign=dir==='side' ? face : dir==='front' ? -1 : 1;
        const floor=(held.y-sp.ground)/STRETCH+held.h*Math.cos(r.angle);
        check(aim*sign>.20 && Math.cos(r.angle)<-.70,dir+' 持剑没有顺臂下垂');
        check(floor>.04 && floor<.21,dir+' 剑尖未靠近地面');
        check(Math.abs(heading((r.cel?.hand||m.hand[r.f])[2],r.angle))<(dir==='side' ? .10 : .48),
          dir+' 持剑偏离小臂');
      }
    }
    p.dir='side';p.face=1;p.facing=p.holdAim=0;
    g.paused=true;
    for(let i=0;i<120;i++) sample(p,1/60);
    check(p.drawAmount===1,'暂停时擅自收剑');
    g.paused=false;
    const lowered=new Set();
    for(let i=0;i<125;i++) lowered.add(sample(p,1/60).f);
    check(lowered.size>=TRAIL.count && p.drawAmount===0 && p.motion.trailing,'敌人离场未收剑');
    for(const dir of ['front','back','side']) {
      p.dir=dir;
      g.drawWorld(1/60);
      check(p.motion.f===TRAIL[dir],dir+' 站定后没有回到背剑姿势');
      const [x,y,u,v]=sp.cel?.feet||marks[p.motion.f].slice(4);
      check(Math.abs(u-x)<95 && Math.abs(y-v)<16,dir+' 站立两脚过分分开');
    }
  }

  function skills() {
    for (const [weapon,id] of [['iron','chaoshui'],['wild','podao'],['iron','jingang'],
        ['hunt','dianxue'],['hunt','chuanyun'],['wild','luohan'],['iron','saotang']]) {
      const p = start(weapon);
      g.save.slots = [id];
      p.qi = 999;
      g.cast(0);
      check(p.act, id+' 未起手');
      for (let i=0; i<100; i++) {
        const r = sample(p,1/60);
        if (p.act?.freeHand || p.act?.motion && !p.act.motion.blade) check(!r.edge && held?.dz < 0, id+' 空手发招仍用正手挥剑');
      }
      check(!p.act && p.motion?.rest && held, id+' 收招没有回到持械待机');
    }
  }

  const directions = ['D','A','W','S','WA','WD','SA','SD'];
  try {
    for (const [w,width] of [['sword',64],['saber',96],['bow',176]]) WTEX[w] = { image: { width, height:w==='sword'?1536:768 } };
    drawingLayers(check);
    equipment();
    for (const weapon of ['iron','wild','hunt']) defend(weapon);
    change('iron');
    change('wild');
    for (const hz of [30,60,120]) exchange(hz);
    upright();
    footsteps();
    encounter();
    skills();
    for (const hz of [30,60,120]) {
      combo('iron',[4,22,41,65],[2.8,2.8,3,3.4].map(v=>v*.72),[1.25,1.25,1.4,.75],hz);
      combo('wild',[7,32,63],[2.9,2.9,3.3].map(v=>v*.74),[1.4,1.4,1.7],hz);
      combo('fist',[4,20,36,57],[2.1,2.1,2.2,2.6].map(v=>v*.82),[1,1,1.1,1.2],hz);
      for (const key of directions) {
        run(key,hz);
        run(key,hz,'walk');
        run(key,hz,'walk','iron',true);
        run(key,hz,'run','iron',true);
        if (hz === 60) {
          for (const w of ['wild','hunt']) {
            run(key,hz,'walk',w);
            run(key,hz,'run',w);
          }
        }
      }
      run('D',hz,'sprint');
    }
  } finally {
    g.mouse.l = g.mouse.r = false;
    g.keys.clear();
    g.drawWorld = draw;
    view.sprite = sprite;
    view.batch = getBatch;
    view.fx.put = put;
    g.cone = cone;
    for (const k in WTEX) if (!(k in initial)) delete WTEX[k];
    Object.assign(WTEX, initial);
  }
  return [...bad];
}
