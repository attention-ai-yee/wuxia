import { drawActor, WTEX, K, TALL } from '../src/game/actor.js';
import { gripPoint } from '../src/engine/posture.js';
import { STRETCH } from '../src/engine/common.js';
import { SITE } from '../src/data/rules.js';
import { FOE_PAIR } from '../src/data/foes.js';
import { BOUT, PURSUIT } from '../src/data/foe-motion.js';
import { STRIDE, CUT, HOLD } from '../src/data/hero-motion.js';

export function foeMotion({ J, begin, full }) {
  const { game:g, view:v, A, FOES, makeFoe, rng } = J();
  const bad = new Set(), check = (ok,s) => { if (!ok && bad.size<24) bad.add(s); };
  const initial = { ...WTEX }, random = Math.random;
  const base = g.hurtPlayer, launch = g.shoot;
  let body, weapon, fired, foe;
  const sink = {
    ground:v.ground.bind(v), contact() {}, fx:{ put() {} },
    sprite(_,sp) { body = sp; },
    batch() { return { add(s) { weapon = s; } }; },
  };
  function draw(a,dt=1/60) {
    const { x,z,face,pose,dist,hp,act } = a;
    const m = A.meta.char[a.sheet], scale = a.scale || 1;
    const at = a.kind+' '+(act?.m.t || pose);
    const t = act?.t, n = act?.n;
    weapon = null;
    drawActor(sink,a,dt);
    check(x===a.x && z===a.z && face===a.face && pose===a.pose && dist===a.dist && hp===a.hp &&
      act===a.act && t===act?.t && n===act?.n, at+' 绘制改动了战斗状态');
    check(body.upright===1 && !body.rot && body.w===640*(K*scale),at+' 整人倾斜或缩放');
    const f = Math.round((1-body.uv[1])*m.rows-1)*m.cols+Math.round(body.uv[0]*m.cols);
    if (!a.motion) return f;
    check(f===a.motion.f && f>=0 && f<m.n,at+' 身法越界');
    if (a.wpn) {
      const h = m.hand[f], grip = { staff:.42, bow:.5, dagger:.18 }[a.wpn] ?? .13;
      if (!h || !weapon) { bad.add(at+' 缺握点或兵器'); return f; }
      const [px,py] = gripPoint(body,h);
      const u = weapon.x + weapon.face*Math.sin(weapon.rot)*weapon.h*grip;
      const y = weapon.y + Math.cos(weapon.rot)*weapon.h*grip*STRETCH;
      const dx = u - (body.x+body.face*px*K*scale);
      const dy = y - (body.y+(py+12)*K*scale*TALL*STRETCH);
      check(Math.hypot(dx,dy)<.0001 && weapon.z===z && weapon.upright===1,at+' 兵器脱手');
      check((weapon.bend>0)===!!a.motion.nock,at+' 弓弦没有跟随松手');
    } else check(!weapon,at+' 空手画出了兵器');
    return f;
  }

  function chase(kind) {
    for (const dir of ['side','front','back']) for (const run of [0,1]) {
      const a = makeFoe(kind,-12,4,3,{ aggro:true, face:1, dir, pose:run ? 'run' : 'walk' });
      const rows = new Set(), m = A.meta.char[a.sheet];
      const first = (m.bout || STRIDE)[dir][run];
      const v = run ? a.spd : 1.9;
      const length = !m.bout && dir!=='side' ? STRIDE.depthCycle[run] : (m.bout ? PURSUIT : STRIDE)[run ? 'run' : 'walk'];
      const size = length*K*(a.scale || 1);
      const dt = 1/60;
      let start;
      for (let i=0; i<100; i++) {
        if (dir==='side') a.x += v*dt;
        else { a.z += (dir==='front' ? 1 : -1)*v*dt; a.face *= -1; }
        const f = draw(a,dt);
        rows.add(f);
        check(f>=first && f<first+16,kind+' 追击选错方向');
        if (!i) start = body.face;
        check(body.face===start,kind+' 纵跑翻身');
        if (i===1) check(Math.abs(a.motion.phase-2/16-v*dt/size)<1e-6,kind+' 步幅没有跟上位移');
      }
      check(rows.size===16,kind+' 步态没有走完一周');
      const phase = a.motion.phase;
      for (let i=0;i<8;i++) { a.dist+=v*dt; draw(a,dt); }
      check(a.motion.phase===phase,kind+' 受阻仍在迈步');
      if (dir==='side') {
        a.x-=v*dt;
        draw(a,dt);
        check(Math.abs((phase-a.motion.phase+1)%1-v*dt/size)<1e-6,kind+' 后退方向错误');
      }
      a.pose = 'idle';
      draw(a);
      check(a.motion?.brake,kind+' 没有急停缓冲');
      for (let i=0;i<9;i++) draw(a);
      check(a.motion && Number.isInteger(a.motion.f),kind+' 脱离追击后没有站稳');
    }
  }

  function inspect(kind,move,rage) {
    const p = g.player, at = kind+' '+move.t;
    g.shots = []; g.queue = []; g.zones = []; g.freeze = g.slow = 0;
    p.inv = 9; p.hp = g.stats.maxHp; p.aim = 0;
    g.place(p,-10,4);
    const a = foe = makeFoe(kind,p.x-(move.min ? move.min+.5 : 1.55),p.z,6,
      { aggro:true, seen:99, rest:0, leashless:true, moves:[move], phase:+rage });
    if (move.t==='heal') a.hp = .35*a.maxHp;
    g.foes = [a];
    g.place(a,a.x,a.z);
    const frames = new Set(), cuts = new Set(), clips = new Set();
    let begun = false, drawBow = false;
    const contact = a.sheet==='hero' ? CUT.before.length : BOUT.before.length;
    for (let i=0;i<240;i++) {
      fired = false;
      g.update(1/60);
      const f = draw(a);
      if (!a.act) { if (begun) break; continue; }
      begun = true;
      const s = a.motion;
      check(!!s?.clip,at+' 没有出招动作');
      if (!s) continue;
      frames.add(f); clips.add(s.clip);
      if (s.pull) drawBow = true;
      if (a.act.cutAt===a.act.t) {
        cuts.add(s.part);
        check(s.index===contact,at+' 连斩与交锋错位');
      }
      if (fired && !['rain','charge','spin','nova'].includes(move.t))
        check(s.index===contact,at+' 实际判定和出手错帧');
      if (s.blade) check(s.elapsed>=0 && s.elapsed<CUT.blur,at+' 拖影早于判定或超时');
    }
    check(begun && !a.act && frames.size>=(move.t==='heal' ? 4 : 9),at+' 起招、出招或收招不完整');
    if (move.t==='combo' || move.t==='slash')
      check(cuts.size===(move.n || 1) && (move.t!=='combo' || clips.size>=2),at+' 连段数或换式错误');
    if (move.t==='shoot') check(drawBow && !a.motion?.pull,at+' 没有拉弓或松弦');
  }

  try {
    Math.random = rng(473);
    for (const w of ['sword','saber','staff','dagger','bow']) WTEX[w] = {image:{width:64,height:768}};
    begin(full({map:'grove',main:3,guide:null}));
    g.hurtPlayer = function(d,a,...rest) {
      if (a===foe) fired = true;
      return base.call(this,d,a,...rest);
    };
    g.shoot = function(s) {
      if (s.sender===foe) fired = true;
      return launch.call(this,s);
    };
    for (const [kind,d] of Object.entries(FOES)) {
      const idle=makeFoe(kind,-12,4,3,{aggro:false,face:1,dir:'side',pose:'idle'});
      const book=A.meta.char[idle.sheet].bout;
      check(draw(idle) === (book ? book.idle : HOLD.side),kind+' 平时没有自然站立');
      idle.aggro=true;
      check(draw(idle) === (book ? book.ready : HOLD.side+3),kind+' 戒备时错误地沿用进攻帧');
      chase(kind);
      for (const move of d.moves) inspect(kind,move,false);
      for (const move of d.rage || []) inspect(kind,move,true);
      const borrowed = SITE.guard.borrow[kind];
      if (borrowed) inspect(kind,FOES[borrowed[0]].moves[borrowed[1]],false);
      if (kind==='thug') inspect(kind,FOES.chief.moves[0],false);
      for (const [type,kinds] of [['snare',FOE_PAIR.snareKinds],['slam',FOE_PAIR.heavyKinds]]) {
        if (!kinds.includes(kind)) continue;
        const a = makeFoe(kind,-12,4,6,{ pose:'wind',act:{m:{t:type},wind:.6,t:.48} });
        draw(a);
        check(a.motion?.clip===(type==='snare' ? 'cast' : 'smash'),kind+' 配合技缺动作');
        a.act.t = .6;
        draw(a);
        a.pose = 'hurt';
        draw(a);
        check(!a.motion,kind+' 被打断后仍在挥招');
      }
    }
  } finally {
    Math.random = random;
    g.hurtPlayer = base;
    g.shoot = launch;
    for (const w in WTEX) if (!(w in initial)) delete WTEX[w];
    Object.assign(WTEX,initial);
  }
  return [...bad];
}
