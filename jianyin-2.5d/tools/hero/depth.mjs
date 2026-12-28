import { STRIDE } from '../../src/data/hero-motion.js';
import { PITCH } from '../../src/engine/common.js';
import { source, offset, points } from './parts.mjs';

const face = await source('walk', 1), rear = await source('walk', 1, 1);
const still = await source('walk', 0, 1);
const standing = await source('walk');
const torso = [
  face([264,194], '209,108 235,94 250,78 278,78 309,110 302,158 293,192 237,199 224,163'),
  rear([258,194], '207,109 239,92 250,76 275,82 308,109 296,163 283,201 231,197 218,149'),
];
const head = [
  face([265,60], '232,11 294,13 294,95 278,93 273,103 252,86 251,79 239,58'),
  rear([257,59], '231,16 285,20 292,94 273,88 247,79 225,73'),
];
const hair = [
  face([248,49], '247,46 252,54 235,80 212,98 202,106 188,84 230,56'),
  rear([246,53], '246,49 251,59 230,89 210,98 189,98 218,70'),
];
const tail = rear([250,62], '239,80 248,58 251,66 245,91 230,123 222,126 227,107');
const upper = face([217,123], '212,109 216,110 228,131 230,150 211,204 188,207 166,187 179,137', [194,190]);
const sleeve = rear([293,124], '281,119 296,104 316,117 340,172 322,206 308,205 291,190 282,172 280,144', [312,188]);
const wrist = face([190,194], '174,196 204,201 197,277 160,280 164,221', [183,258]);
const glove = rear([189,190], '176,194 199,199 199,274 171,273 169,227', [184,256]);
const belt = [
  face([264,194], '226,180 247,183 282,182 298,179 300,206 278,208 222,205'),
  rear([258,194], '227,179 268,185 288,179 293,206 236,209'),
];
const sheath = face([292,194], '284,188 296,184 333,353 318,359 294,269');
const panel = face([249,201], '235,199 256,207 269,238 254,268 234,293 198,332 181,370 153,350 158,308 215,247');
const flap = rear([256,201], '237,197 285,201 290,242 283,276 264,317 242,381 213,375 202,384 169,372 149,338 216,283');
const lining = still([289,208], '259,206 316,205 331,259 338,293 353,362 339,394 309,403 237,394 220,388 240,313');
const thigh = face([254,293], '244,284 257,257 267,270 274,304 281,340 286,371 280,391 258,387 239,396 232,386 230,316', [258,381]);
const calf = face([260,387], '239,394 253,386 279,382 290,463 258,465', [271,455]);
// 只取正面朝前的左靴和背面对应的后跟。落地、过步都沿同一条胫骨轴。
const boot = standing([257,448], '242,431 273,433 276,484 235,489');
const halfToe = standing([323,444], '307,434 339,430 347,448 368,456 367,478 307,479');
const heel = still([256,447], '239,431 270,430 271,482 236,484');
const gown = standing([291,194],'270,197 324,196 346,392 310,401 291,395 220,391 225,316 253,259');
const rearGown = still([288,193],'261,193 312,195 339,384 332,400 265,408 220,401 237,302');
function leg(g, hip, side, foot, lead, front, lift, idle) {
  const width = (idle ? 1 : 1.12)+.04*lead;
  const ankle = offset(foot, -side*2, front ? -35 : -32);
  const knee = offset(hip, (ankle[0]-hip[0])*.52+side*2, (ankle[1]-hip[1])*.54-5*lift);
  thigh(g, hip, knee, side*width);
  calf(g, knee, ankle, side*width);
  const tilt=side*(front ? -6 : 4);
  if(idle && front && side===1) halfToe(g,ankle,10,.79,1);
  else (front ? boot : heel)(g,ankle,tilt,side*width,1-.08*lift);
}

// 肩和反侧髋一起送出，前臂向观者收短，不能把正面原画的整条胳膊单纯左右甩。
function arm(g, back, side, shoulder, lead, running) {
  const bend = running ? .85 : .38;
  const lift = (.5 + .5 * lead) * bend;
  const elbow = offset(shoulder, side * (16 + 5 * lift), 70 - Math.abs(lead) * 17 * bend);
  const hand = back ? offset(elbow, -side * (running ? 7 + 22 * lead : 3 + 15 * lead),
    running ? 39 - 10 * lead : 58 - 13 * lead) : offset(elbow,
      side * (running ? -10 - 13 * lead - 9 * (1-lead*lead) : -2 - 8 * lead),
      running ? 30 - 19 * lead : 61 - 10 * lead);
  if (!back && running) hand[0]+=side*6;
  if (back) {
    glove(g, elbow, hand, -side);
    sleeve(g, shoulder, elbow, side);
  } else {
    upper(g, shoulder, elbow, -side);
    wrist(g, elbow, hand, -side);
  }
  return { hand, elbow };
}

export function depth(g, dir, running, i, lead, trail, idle = false, trailing = false) {
  const back = dir === 'back', b = +back, t = i / STRIDE.count * 2 * Math.PI;
  const beat = idle ? 0 : Math.sin(2*t - .18), advance = idle ? 0 : Math.cos(t + .45);
  const r = running ? 1 : .42;
  const x = 4 * Math.sin(t + 1) * r, y = (running ? 205 : 201) + beat * (running ? 10.8 : 4);
  const hip = [x, y], skull = [x + 1.6 * Math.sin(t - .7), y - 134 + 1.3 * Math.sin(2*t - 1)];
  const sign = back ? -1 : 1;
  const sole = idle ? 492 : 500 - STRIDE.rise[+running], slope = sign * Math.sin(PITCH) / .93;
  const feet = [];
  const ratio=STRIDE.depthCycle[+running]/(running?STRIDE.run:STRIDE.walk);
  for (const s of [-1, 1]) {
    const [along, up] = s === 1 ? lead : trail;
    const lift = up / (running ? 40 : 15);
    const contact=(s===1 ? i : (i+8)%16)<=STRIDE.support[+running];
    const depth=along*slope*ratio;
    // 过步时后脚向前收，脚跟略提，不把整条小腿藏进衣摆。
    const floor=contact ? depth : Math.max(-37,Math.min(43,depth-up*.14));
    const pos = [s*(idle ? 29 : 26)+along*.009, sole+(idle ? -s*6 : floor)];
    feet.push(pos);
    leg(g, offset(hip, s * 20, 38), s, pos, along / 145, !back, lift, idle);
  }
  const hands = [];
  const swing = s => {
    const shoulder = offset(hip, s * (44 - 4 * advance) - advance * 5, -69 - 8 * advance * s * r);
    if (trailing && s === -sign) {
      const elbow=offset(hip,s*(68+3*advance),-3);
      const hand=offset(hip,s*(back?10:19),14+advance*3);
      if (back) {
        sleeve(g,shoulder,elbow,s);
        glove(g,elbow,hand,-s);
      } else {
        wrist(g,elbow,hand,-s);
        upper(g,shoulder,elbow,-s);
      }
      hands[b]={hand,elbow};
    } else hands[+(s > 0)] = arm(g, back, s, -s===sign?shoulder:offset(shoulder,0,3), -s * advance, running);
  };
  const far = trailing ? -1 : advance * sign >= 0 ? 1 : -1;
  swing(far);
  const fold = (idle ? 0 : running ? .65 : .47) * (8 * Math.cos(t - .28) + 3 * Math.sin(2*t - .55));
  lining(g, offset(hip, 0, -2), fold * .61, .92, running ? .6 : .74);
  if (idle) (back ? rearGown : gown)(g,hip,0,1.04,1);
  else if (back) {
    flap(g, offset(hip, 3, -3), fold - (running ? 6 : 5), -.75, running ? .91 : 1);
    flap(g, offset(hip, -1, -3), fold + (running ? 4 : 5), .83, running ? .91 : 1);
  } else {
    for (const s of [far, -far]) panel(g, offset(hip, 13*s, -2), fold + (running ? 13 : 16)*s, -1.09*s, running ? .89 : 1.01);
  }
  sheath(g, offset(hip, 31 * sign, -1), 7 * Math.sin(t - .3), sign, .92);
  torso[b](g, hip, -advance * r * 3.5, 1 - .035 * Math.abs(advance));
  belt[b](g, hip, advance * 5 * r);
  swing(-far);
  head[b](g, skull, beat * 1.1);
  hair[b](g, offset(skull, back ? -11 : -17, -7), -8 + 12 * Math.sin(t - .9), .98);
  if (back) tail(g, offset(skull, -7, 2), 14 * Math.sin(t - .7));
  const { hand, elbow } = hands[b];
  return points(skull, hip, hand, elbow, feet);
}
