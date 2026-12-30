import { PAINTED, PUPPET, RIG_ANGLE as RIG, RUN_DROP, STANCE } from '../data/posture.js';
import { STRIDE } from '../data/hero-motion.js';

const cache = new WeakMap();
const STILL = [0, 0, 0, 0];
const degree = Math.PI / 180;
const { across, rows, sole, joint, push, hem } = PUPPET;

function measure(key, m, f) {
  // 新动作的倾角已经由胯、肩、颈分别摆好，不再把头心拉回腰带正上方。
  if ((key === 'hero' && f >= STRIDE.side[0]) || f >= m.bout?.side[0]) return [0, 0, 256, 0];
  const hand = PAINTED[key]?.[f];
  let [head, crown, x, y, root = 0, keep = 0] = hand || STANCE[key];
  let turn = keep * degree - Math.atan2(head - x, y - crown);
  if (!hand) {
    const inRow = r => r && f >= r[0] && f < r[0] + r[1];
    let tilt = 0, drop = 0;
    if (inRow(m.walk)) tilt = RIG.walk;
    if (inRow(m.run)) {
      tilt = RIG.run;
      drop = RUN_DROP[key][f - m.run[0]];
    }
    for (const pose of ['wind', 'strike', 'hurt']) {
      if (!inRow(m[pose])) continue;
      const angles = key === 'scout' && RIG.bow[pose] || RIG[pose];
      tilt = angles[f - m[pose][0]];
    }
    const angle = tilt * degree;
    x += (RIG.hip - y) * Math.sin(angle);
    y += drop;
    turn -= angle;
  }
  // 腰线落在相邻两排顶点之间时，把支点顺着中轴下移到下一排，避免插值把腰折弯。
  const pivot = Math.ceil(y * rows / 512) * 512 / rows;
  return [root, x + (pivot - y) * Math.tan(turn), 512 - pivot, turn];
}

export function frameAxis(key, m, f) {
  let sheet = cache.get(m);
  if (!sheet) cache.set(m, sheet = []);
  return sheet[f] ??= measure(key, m, f);
}

// 在原画坐标里扶正躯干。脚下固定，过膝后逐渐跟随腰部。反侧衣袖的下沉量受限，不能把网格折回去。
export const POSTURE = /* glsl */`
#ifdef MAIN_HERO
attribute vec4 aCel;
attribute vec4 aStep;  // 步频达到上限后的步幅、进深和画幅余量
#endif
attribute vec4 aAxis;
attribute vec4 aPace; // 落脚横差、纵差、腰线升降、起步前倾
vec2 body(vec2 uv, vec2 size) {
  vec2 p=uv*vec2(640.,512.);
#ifdef MAIN_HERO
  p.y+=(uv.y-1.)*aStep.w;
#endif
  float foot=aAxis.x, waist=aAxis.y, pivot=aAxis.z, turn=aAxis.w;
  float k=smoothstep(${sole}.0,pivot,p.y);
  float arm=p.x-waist, upper=max(0.,p.y-pivot);
  float c=cos(turn), s=sin(turn);
  float cloth=sin(clamp((p.y-32.)/(min(${hem}.0,pivot)-32.),0.,1.)*3.14159265);
  p.x+=mix(-foot,-waist,k)+(c-1.)*arm*k+upper*s;
  p.y+=(c-1.)*upper-min(arm*s,${joint}*(pivot-${sole}.0))*k;
  // 转幅越大，衣摆能单独摆动的余地越小。发力时头和腰一同进退。
  cloth*=1.-abs(s);
  float boot=smoothstep(128.,288.,p.y);
  bool movingFeet=aPace.y!=0.;
#ifdef MAIN_HERO
  // 横走时进深为零。独立画格的小腿仍要避开衣摆的横向偏移。
  movingFeet=movingFeet||aCel.w>0.;
#endif
  if(movingFeet) cloth*=smoothstep(128.,200.,p.y);
  p.x+=640.*(aPup.x*cloth+${push}*aPup.y*k);
#ifdef MAIN_HERO
  // 画格自带朝向，只校正转向过程和速度余量。
  float base=clamp(uv.x*640.,-160.,160.);
  p.x+=base*aStep.x*(1.-boot);
  p.y+=(base*aStep.y+(p.y-12.)*aStep.z)*(1.-boot);
#endif
  p.x+=aPace.x*(1.-boot)+aPace.w*max(0.,p.y-286.)/146.;
  p.y+=mix(aPace.y,aPace.z,boot);
  p.x*=1.+aPup.z*.6;
  p.y-=(p.y-12.)*aPup.z;
  return p*size/vec2(640.,512.);
}
`;

// 手不一定落在顶点上。按 Three 平面的同一个三角形插值，持械和空手特效共用这个位置。
export function gripPoint(sp, hand) {
  const [foot, waist, pivot, turn] = sp.axis;
  const c = Math.cos(turn), s = Math.sin(turn);
  const pad=sp.step?.[3] || 0;
  const u = (hand[0] / 640 + .5) * across, v = (hand[1] + 12 + pad) / (512+pad) * rows;
  const l = Math.floor(u), b = Math.floor(v), fx = u - l, fy = v - b;
  let x = 0, y = 0;
  const [toe, floor, lift, lean] = sp.pace || STILL;
  const [scale,grade,stretch] = sp.step || STILL;
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
  function add(i, j, weight) {
    const px = (i / across - .5) * 640, py = j / rows * (512+pad) - pad;
    const t = Math.max(0, Math.min(1, (py - sole) / (pivot - sole)));
    const k = t * t * (3 - 2 * t), arm = px - waist, upper = Math.max(0, py - pivot);
    const cloth = Math.sin(Math.PI * Math.max(0, Math.min(1, (py - 32) / (Math.min(hem, pivot) - 32))));
    const height = py + (c - 1)*upper - Math.min(arm*s, joint*(pivot-sole))*k;
    const boot = smooth((height-128)/160);
    const above = floor || sp.cel ? smooth((height-128)/72) : 1;
    const base=Math.max(-160,Math.min(160,px));
    x += weight * ((toe+base*scale)*(1-boot) + lean*Math.max(0, height-286)/146 + px - foot + (foot - waist) * k + (c - 1) * arm * k + upper * s +
      640 * (sp.hem * cloth * above * (1 - Math.abs(s)) + push * sp.drive * k));
    y += weight * (height - 12 + (floor+base*grade+(height-12)*stretch)*(1-boot) + lift*boot);
  }
  add(l, b, 1 - Math.max(fx, fy));
  add(l + 1, b + 1, Math.min(fx, fy));
  if (fx > fy) add(l + 1, b, fx - fy);
  else add(l, b + 1, fy - fx);
  return [x * (1 + sp.squash * .6), y * (1 - sp.squash)];
}
