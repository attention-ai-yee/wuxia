import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { NPC } from '../src/data/story.js';
import { ALL_ENCOUNTERS } from '../src/data/encounters.js';
import { TOWN_FOLK } from '../src/data/town.js';
import { fall } from '../src/game/impact.js';
import { STRIDE, CUT, TRAIL, HOLD, LOW_SWORD } from '../src/data/hero-motion.js';
import { PUPPET } from '../src/data/posture.js';
import { STRETCH } from '../src/engine/common.js';
import { frameAxis, gripPoint } from '../src/engine/posture.js';
import { SpriteBatch } from '../src/engine/sprites.js';
import { drawActor, HAND, K, TALL, WTEX } from '../src/game/actor.js';

// 独立记录发髻以下的头心与腰带中点。行囊、飘带、抬起的腿和伸出的手不能拿来量躯干。
const samples = JSON.parse(readFileSync(new URL('./axis-samples.json', import.meta.url)));
const inRow = ([first, n] = [], f) => first <= f && f < first + n;

function checkAtlas(char, check) {
  const points = [];
  const { rows, across } = PUPPET;
  const vertices = Array.from({ length: rows + 1 }, (_, y) =>
    Array.from({ length: across + 1 }, (_, x) => [(x / across - .5) * 640, y / rows * 512 - 12]));
  const area = (a, b, c) => (b[0]-a[0]) * (c[1]-a[1]) - (b[1]-a[1]) * (c[0]-a[0]);
  for (const [key, m] of Object.entries(char)) {
    const records = samples[key];
    if (!check(records?.length === m.n, key + ' 缺少中轴量点')) continue;
    for (let f = 0; f < m.n; f++) {
      const at = key + ' 第 ' + f + ' 帧';
      const sp = { axis: frameAxis(key, m, f), squash: 0, drive: 0, hem: 0 };
      const [x, y, bx, by] = records[f];
      const head = gripPoint(sp, [x, 500-y]), hip = gripPoint(sp, [bx, 500-by]);
      const attack = key === 'hero' ? (f >= 21 && f <= 23) || (f >= 56 && f < 66) || f === 81 || f >= 86 :
        f > 0 && (f < m.walk[0] || [m.wind, m.strike, m.hurt].some(r => inRow(r, f)));
      const degrees = Math.atan2(Math.abs(head[0]-hip[0]), (head[1]-hip[1])*TALL) * 180 / Math.PI;
      const error = at + ' 头腰偏角 ' + degrees.toFixed(2) + ' 度';
      if (key === 'hero' && f >= STRIDE.side[0]) {
        const pitch = Math.sign(head[0]-hip[0])*degrees;
        const frame=f>=TRAIL.stride && f<TRAIL.side ? f-TRAIL.stride+STRIDE.side[0] : f;
        if (frame < STRIDE.side[1]) check(pitch >= 2 && pitch <= 5, error);
        else if (frame < STRIDE.front[0]) check(pitch >= 7 && pitch <= 12, error);
        else if (frame < CUT.first) check(degrees <= 1 && Math.abs(head[0]) <= 6, error);
        else if (f < CUT.exit) check(pitch >= -6 && pitch <= 23, error);
        else if ([LOW_SWORD.frame,HOLD.front,HOLD.back,TRAIL.side,TRAIL.front,TRAIL.back].includes(f)) {
          const midFoot=(records[f][4]+records[f][6])/2;
          check(degrees<.5 && Math.abs(head[0]-midFoot)<2 && Math.abs(hip[0]-midFoot)<2,error);
        } else check(degrees <= 7, error);
      } else if (m.bout && f>=m.bout.side[0]) {
        const pitch = Math.sign(head[0]-hip[0])*degrees;
        if (f<m.bout.side[1]) check(pitch>=2 && pitch<=5,error);
        else if (f<m.bout.front[0]) check(pitch>=6 && pitch<=12,error);
        else if (f<m.bout.back[1]+STRIDE.count)
          check(degrees<=1 && Math.abs(head[0])<=6,error);
        else check(pitch>=-6 && pitch<=23,error);
      } else {
        check(degrees <= (attack ? 8 : 2), error);
        if (!attack) check(Math.abs(head[0]) <= 6, at + ' 头心离开脚下中轴');
      }
      points.push({ at, head, hip, degrees });
      // 检查发力和衣摆反向时的极值。三角形翻面会撕开衣袖，即使头腰仍在一条线上。
      for (const sign of [-1, 1]) {
        sp.hem = .12 * sign;
        sp.drive = -.18 * sign;
        let prev;
        for (const line of vertices) {
          const row = line.map(pt => gripPoint(sp, pt));
          if (prev) for (let j = 0; j < across; j++) {
            if (area(prev[j], prev[j+1], row[j+1]) > 0 && area(prev[j], row[j+1], row[j]) > 0) continue;
            check(false, at + ' 衣袖网格翻折');
            break;
          }
          prev = row;
        }
      }
    }
  }
  return points;
}

// 从游戏选帧到真正写入实例缓冲。透明残影、换手、离地和前后层差都要走同一条轴。
function checkActors({ A, FOES }, check) {
  const mesh = new SpriteBatch({}, { dynamic: true, actor: true, reflect: true });
  const blade = new SpriteBatch({}, { dynamic: true });
  const roles = ['sword', 'saber', 'bow'].map(wpn => ({ sheet: 'hero', wpn }));
  roles.push({ sheet: 'escort', wpn: 'saber' }, ...Object.values(FOES),
    ...Object.values(NPC), ...TOWN_FOLK.map(n => ({ sheet: n.sprite })),
    ...ALL_ENCOUNTERS.map(n => ({ sheet: n.sprite || 'porter' })),
    ...Object.keys(A.meta.char).map(sheet => ({ sheet })));
  let sp, held;
  const sink = {
    ground: () => .7, contact() {},
    sprite(key, s) { sp = s; mesh.reset(); mesh.add(s); },
    batch: () => ({ add(s) { held = s; blade.reset(); blade.add(s); } }),
  };
  function release(a, prev) {
    // 纵跑中途战斗朝向已变，兵器脱手第一帧仍要与眼前的柄和刃重合。
    fall({ fx: { burst() {} } }, a, { dir: 0 });
    held = null;
    drawActor(sink, a, 0);
    check(held?.loose && held.upright === 1 && held.face === prev.face &&
      Math.hypot(prev.x-held.x, prev.y-held.y, prev.z-held.z, prev.rot-held.rot) < .0001,
      a.sheet + ' ' + a.wpn + ' 脱手时翻转或跳位');
  }
  const initial = { ...WTEX };
  try {
    for (const k of ['dagger', 'bow', 'sword', 'saber', 'staff'])
      WTEX[k] = { image: { width: 64, height: 768 } };
    for (const { sheet, wpn, scale = 1 } of roles) {
      const m = A.meta.char[sheet], hero = sheet === 'hero';
      if (!check(m, '人物未找到图集 ' + sheet)) continue;
      const draw = (a, hz = 60) => {
        held = null;
        drawActor(sink, a, 1 / hz);
        const f = Math.round((1 - sp.uv[1]) * m.rows - 1) * m.cols + Math.round(sp.uv[0] * m.cols);
        const at = sheet + ' ' + a.pose + ' ' + f;
        check(f >= 0 && f < m.n && mesh.a.aAxis.getZ(0) > 0 && mesh.a.aFx.getY(0) === 1 &&
          !mesh.a.aSize.getZ(0) && !mesh.a.aFx.getX(0), at + ' 牌片旋转、受风或未校正');
        if (!wpn || !check(held && blade.a.aFx.getY(0) === 1 && held.z === a.z &&
          held.ground === sp.ground, at + ' 兵器与人物没有共用投影原点')) return;
        const h = HAND[sheet]?.[f] || m.hand?.[f];
        if (!check(h, at + ' 缺少握点')) return;
        const [x,y] = gripPoint(sp, h);
        const grip = ({ staff: .42, bow: .5, dagger: .18 }[wpn] ?? .13) * held.h;
        const dx = held.x + held.face * Math.sin(held.rot) * grip - (sp.x + sp.face * x * K * scale);
        const dy = held.y + Math.cos(held.rot) * grip * STRETCH - (sp.y + (y+12) * K * scale * TALL * STRETCH);
        check(Math.hypot(dx, dy) < .0001, at + ' 手柄离手');
      };
      for (const face of [-1, 1]) {
        const a = { sheet, scale, wpn, x: 1, z: 2, face, dir: 'side', pose: 'idle', combatT: 2 };
        draw(a);
        for (const dir of ['front', 'back', 'side']) {
          for (const pose of ['walk', 'run']) {
            if (pose === 'run' && !hero && !m.run && sheet !== 'escort') continue;
            for (let i = 0; i < 12; i++) draw({ ...a, dir, pose, gait: i / 12, alpha: i % 2 ? .35 : 1 });
          }
        }
        if (!hero && !m.run) continue;
        for (const hz of [30, 60, 120]) {
          const actor = { ...a, air: .6, wa: 1.8, act: { t: .15, wind: .15, dur: .4 } };
          const states = ['wind', 'strike', 'hurt', ...(hero ? ['jolt', 'block', 'shuffle'] : []), 'strike'];
          for (const pose of states) {
            actor.pose = pose;
            draw(actor, hz);
          }
          Object.assign(actor, { pose: 'run', dir: 'back', dashT: .2, face: -face, act: null, gait: .25 });
          draw(actor, hz);
          check(!sp.drive && (!hero || sp.face === 1) && actor.sSw === undefined, sheet + ' 闪避带入上一招');
          const stable = sp.face;
          actor.face = face;
          draw(actor, hz);
          check(sp.face === stable && actor.face === face, sheet + ' 纵跑中途翻面或改变战斗朝向');
          if (held) release({ ...actor, deadT: 0 }, held);
          draw({ ...actor, dir: 'side', dashT: 0, pose: 'strike' });
          check(sp.face === face, sheet + ' 转身出招时没有切回战斗方向');
          draw({ ...actor, dir: 'side', dashT: 0, pose: 'idle', combatT: 0 });
          if (hero && !wpn) check(sp.face === 1, '正面站姿按上一次横跑翻面');
        }
      }
    }
  } finally {
    for (const k in WTEX) if (!(k in initial)) delete WTEX[k];
    Object.assign(WTEX, initial);
    mesh.dispose();
    blade.dispose();
  }
}

function checkCamera(v, points, check) {
  for (const [w, h] of [[1920, 1080], [1024, 600], [1280, 960], [3440, 1440]]) {
    v.w = w;
    v.h = h;
    v.cam.aspect = w / h;
    v.cam.updateProjectionMatrix();
    v.look(0, .7, 0, 0, true);
    const m = v.cam;
    for (const z of [-7, 0, 6]) for (const side of [-1, 0, 1]) {
      const a = { x: 0, z, gy: .7, scale: 1.2, air: .3 };
      const foot = new THREE.Vector3(0, a.gy, z).applyMatrix4(m.matrixWorldInverse);
      const unit = -.5 * h * m.projectionMatrix.elements[5] / foot.z;
      a.x = v.focus.x + side * .414 * w / unit;
      const base = v.project(a.x, a.gy, a.z);
      // 用实际镜头复投每张图的头腰。左中右和近远处可以缩放，不能再改变斜率。
      const screen = ([x, y]) => v.projectActor({ ...a, x: a.x + x * K * a.scale }, y * K * TALL);
      for (const { at, head, hip, degrees } of points) {
        const t = screen(head), b = screen(hip);
        const error = Math.abs(Math.atan2(Math.abs(t.x - b.x), b.y - t.y) * 180 / Math.PI - degrees);
        if (!(error < .001)) check(false, at + ' 景深或横移改变了头腰倾角');
      }
      for (const height of [0, .6, 1.1, 2.25]) {
        const at = v.projectActor(a, height);
        check(Math.abs(at.x - base.x) < .001 && Math.abs(at.y - base.y +
          (height * a.scale + a.air) * unit) < .001, w + '×' + h + ' 人物挂点偏离脚下投影');
      }
    }
  }
}

export function actorAxis({ J, begin, full }) {
  const bad = new Set();
  const check = (ok, reason) => {
    if (!ok && bad.size < 20) bad.add(reason);
    return !!ok;
  };
  begin(full({ map: 'grove', main: 3 }));
  const points = checkAtlas(J().A.meta.char, check);
  checkActors(J(), check);
  checkCamera(J().view, points, check);
  return [...bad];
}
