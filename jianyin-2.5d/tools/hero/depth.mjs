import { STRIDE } from '../../src/data/hero-motion.js';
import { PITCH } from '../../src/engine/common.js';
import { source, offset, points } from './parts.mjs';

const face = await source('walk', 1), rear = await source('walk', 1, 1);
const still = await source('walk', 0, 1);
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
const forearm = rear([313,193], '320,198 329,190 337,194 358,242 339,256 315,208 313,201', [337,236]);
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
const boot = face([273,455], '250,451 276,443 318,462 295,495 256,491');
const heel = rear([221,459], '205,448 235,449 266,471 248,493 192,480');

function leg(g, hip, side, foot, lead, front, lift) {
  const knee = offset(hip, side * (8 + 5 * lift) + 8 * lead, (foot[1] - hip[1] - 23) * .52 - 4 * lift);
  const ankle = offset(foot, -6 + 5 * lift, -31 + lift * 6);
  const width = side * (1 + .05 * lead);
  thigh(g, hip, knee, width);
  calf(g, knee, ankle, width);
  if (front && lead > -.5 || !front && lift > .2) boot(g, ankle, lead * -7, width);
  else heel(g, ankle, lead * 6, width);
}

// 肩和反侧髋一起送出，前臂向观者收短，不能把正面原画的整条胳膊单纯左右甩。
function arm(g, back, side, shoulder, lead, running) {
  const bend = running ? 1 : .42;
  const lift = (.5 + .5 * lead) * bend;
  const elbow = offset(shoulder, side * (26 + 8 * lift), 70 - Math.abs(lead) * 17 * bend);
  const hand = back ? offset(elbow, -side * (running ? 7 + 22 * lead : 3 + 15 * lead),
    running ? 39 - 10 * lead : 58 - 13 * lead) : offset(elbow,
      side * (running ? -27 - 22 * lead - 12 * (1-lead*lead) : -7 - 11 * lead),
      running ? -3 - 56 * lead : 57 - 20 * lead);
  if (!back && side < 0 && running) {
    // 握把从胸外通过，给刀环和弓弦留出位置，避免手背抬到脸边。
    hand[0] -= 24*lift;
    hand[1] += 23*lift;
  }
  if (back) {
    glove(g, elbow, hand, -side);
    sleeve(g, shoulder, elbow, side);
  } else {
    upper(g, shoulder, elbow, -side);
    if (running) forearm(g, elbow, hand, side * 1.15);
    else wrist(g, elbow, hand, -side);
  }
  return { hand, elbow };
}

export function depth(g, dir, running, i, lead, trail, idle = false) {
  const back = dir === 'back', b = +back, t = i / STRIDE.count * 2 * Math.PI;
  const beat = idle ? 0 : Math.sin(2*t - .18), advance = idle ? 0 : Math.cos(t + .45);
  const r = running ? 1 : .42;
  const x = 4 * Math.sin(t + 1) * r, y = (running ? 205 : 201) + beat * (running ? 12 : 4);
  const hip = [x, y], skull = [x + 1.6 * Math.sin(t - .7), y - 134 + 1.3 * Math.sin(2*t - 1)];
  const sign = back ? -1 : 1;
  const sole = idle ? 497 : 500 - STRIDE.rise[+running], slope = sign * Math.sin(PITCH) / .93;
  const feet = [];
  for (const s of [-1, 1]) {
    const [along, up] = s === 1 ? lead : trail;
    const lift = up / (running ? 129 : 61);
    const pos = [s * ((idle ? 36 : 30) - 5 * lift) + along * .037, sole + along * slope - up * (running ? .37 : .56)];
    feet.push(pos);
    leg(g, offset(hip, s * 20, 38), s, pos, along / 145, !back, lift);
  }
  const hands = [];
  const swing = s => {
    const shoulder = offset(hip, s * (44 - 4 * advance) - advance * 5, -69 - 8 * advance * s * r);
    hands[+(s > 0)] = arm(g, back, s, shoulder, -s * advance, running);
  };
  const far = advance * sign >= 0 ? 1 : -1;
  swing(far);
  const fold = (running ? 1 : .65) * (8 * Math.cos(t - .28) + 3 * Math.sin(2*t - .55));
  lining(g, offset(hip, 0, -2), fold * .61, .92, running ? .52 : .72);
  if (back) {
    flap(g, offset(hip, 3, -3), fold - (running ? 7 : 15), -.75, running ? .78 : .92);
    flap(g, offset(hip, -1, -3), fold + (running ? 4 : 13), .83, running ? .79 : .95);
  } else {
    for (const s of [far, -far]) panel(g, offset(hip, 13*s, -2), fold + (running ? 12 : 17)*s, -1.18*s, running ? .83 : 1.03);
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
