import { PAINTED, PUPPET, RIG_ANGLE as RIG, RUN_DROP, STANCE } from '../data/posture.js';

const cache = new WeakMap();
const degree = Math.PI / 180;
const { across, rows, sole, joint, push, hem } = PUPPET;

function measure(key, m, f) {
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
attribute vec4 aAxis;
vec2 body(vec2 uv, vec2 size) {
  vec2 p=uv*vec2(640.,512.);
  float foot=aAxis.x, waist=aAxis.y, pivot=aAxis.z, turn=aAxis.w;
  float k=smoothstep(${sole}.0,pivot,p.y);
  float arm=p.x-waist, upper=max(0.,p.y-pivot);
  float c=cos(turn), s=sin(turn);
  float cloth=sin(clamp((p.y-32.)/(min(${hem}.0,pivot)-32.),0.,1.)*3.14159265);
  p.x+=mix(-foot,-waist,k)+(c-1.)*arm*k+upper*s;
  p.y+=(c-1.)*upper-min(arm*s,${joint}*(pivot-${sole}.0))*k;
  // 转幅越大，衣摆能单独摆动的余地越小。发力时头和腰一同进退。
  cloth*=1.-abs(s);
  p.x+=640.*(aPup.x*cloth+${push}*aPup.y*k);
  p.x*=1.+aPup.z*.6;
  p.y-=(p.y-12.)*aPup.z;
  return p*size/vec2(640.,512.);
}
`;

// 手不一定落在顶点上。按 Three 平面的同一个三角形插值，持械和空手特效共用这个位置。
export function gripPoint(sp, hand) {
  const [foot, waist, pivot, turn] = sp.axis;
  const c = Math.cos(turn), s = Math.sin(turn);
  const u = (hand[0] / 640 + .5) * across, v = (hand[1] + 12) / 512 * rows;
  const l = Math.floor(u), b = Math.floor(v), fx = u - l, fy = v - b;
  let x = 0, y = 0;
  function add(i, j, weight) {
    const px = (i / across - .5) * 640, py = j / rows * 512;
    const t = Math.max(0, Math.min(1, (py - sole) / (pivot - sole)));
    const k = t * t * (3 - 2 * t), arm = px - waist, upper = Math.max(0, py - pivot);
    const cloth = Math.sin(Math.PI * Math.max(0, Math.min(1, (py - 32) / (Math.min(hem, pivot) - 32))));
    x += weight * (px - foot + (foot - waist) * k + (c - 1) * arm * k + upper * s +
      640 * (sp.hem * cloth * (1 - Math.abs(s)) + push * sp.drive * k));
    y += weight * (py - 12 + (c - 1) * upper - Math.min(arm * s, joint * (pivot - sole)) * k);
  }
  add(l, b, 1 - Math.max(fx, fy));
  add(l + 1, b + 1, Math.min(fx, fy));
  if (fx > fy) add(l + 1, b, fx - fy);
  else add(l, b + 1, fy - fx);
  return [x * (1 + sp.squash * .6), y * (1 - sp.squash)];
}
