import { jacket, collar, clenched } from './bearing.mjs';
import { sling } from './sling.mjs';
import { source, joint, offset, polar, points, elbowBend } from './parts.mjs';

const run = await source('stride');
const step = await source('stride', 1);
const strike = await source('shen', 1, 1);
const turn = await source('shen');

// 母版里的手掌和靴底不能和上臂、大腿一起缩放，分别绕腕和踝活动。
const head = run([285,70], '236,19 314,18 330,46 328,113 304,111 283,100 268,94 260,94 266,77 243,82');
const ribbon = run([268,79], '248,93 262,81 267,74 271,83 262,98 239,113 226,119 202,113 202,95');
const coat = run([266,211], '236,215 229,191 232,176 228,154 226,128 229,118 247,110 265,93 285,99 313,118 323,140 311,190 297,218');
const belt = run([266,211], '229,198 236,197 253,200 275,201 299,209 298,230 278,226 230,220');
const skirt = run([266,215], '232,211 298,224 298,254 292,272 280,296 265,318 246,335 223,361 192,341 181,351 163,347 155,338 141,325 113,334 100,279 178,263');
const inner = turn([266,219], '237,213 289,214 299,244 295,297 288,338 276,380 274,399 222,399 183,383 180,333 213,280 226,247');
const shoulder = turn([294,142], '274,128 288,117 309,124 321,156 319,172 342,186 328,233 303,232 286,209 280,185 275,157', [312,206]);
const frontSleeve = run([293,143], '276,132 290,121 304,123 313,131 326,179 328,212 304,235 281,226 273,207 276,175 273,154', [298,205]);
const fist = run([302,212], '314,203 325,198 354,195 381,204 377,249 315,231 307,227 316,218 319,207', [357,223]);
const bracer = strike([391,177], '393,158 466,143 482,192 392,197 395,186 396,173', [457,167]);
// 垂腕时后臂和衣片分开落下，露出袖与靴的轮廓。
const lap = turn([260,214], '234,208 290,213 303,233 300,274 269,347 255,384 272,395 268,403 238,396 213,405 187,393 169,375 192,313 210,278');
const cuff = turn([220,132], '180,110 209,109 217,123 218,150 230,184 225,204 212,227 185,199', [210,199]);
const palm = turn([210,202], '192,201 210,207 225,202 225,235 219,267 195,282', [213,258]);
const farSleeve = run([226,143], '224,120 229,136 230,165 211,169 197,186 179,184 162,174 151,133', [182,165]);
const farFist = run([179,170], '159,175 179,186 191,181 189,245 137,250 140,183', [167,227]);
const thigh = strike([261,305], '262,272 279,283 305,282 320,279 348,283 379,306 382,338 367,366 335,368 321,353 325,338 299,339 253,334 236,322', [351,331]);
const shin = step([271,373], '249,391 265,388 281,386 293,394 295,449 248,455', [260,451]);
const shoe = step([260,448], '235,446 267,444 283,442 322,439 320,489 225,491');

// 脚尖离地绕踝，着地绕脚掌。前脚落地后，膝仍在缓冲，不能把脚底拉离地面。
function leg(g, hip, [x, y, pitch = 0], fine) {
  const sole = [x, y], ankle = offset(sole, -2, -30, pitch);
  const knee = joint(hip, ankle, 111, 98, -1);
  // 膝盖向前送，后跟离地时小腿折回，避免跨步时膝盖顶到腰带。
  if (y < 485) {
    const tuck = Math.min(1,(485-y)/66);
    knee[0] -= 13*tuck;
    knee[1] += 10*tuck;
  }
  thigh(g, hip, knee, fine ? .88 : 1);
  shin(g, knee, ankle);
  const scale=fine ? .945+.055*Math.tanh(x/44) : x < -20 ? .87 : 1;
  shoe(g, ankle, pitch, scale);
}

export function side(g, v) {
  const { x, y, lean, turn, chin, scarf, tail, front, back, upper, lower, counter, fold } = v;
  // 跑姿母版的肩线和腰线有偏移，站直时分别校正衣领、肩胛与腰带。
  const tall = v.upright ?? 0;
  const poised=!!v.fine;
  const hip = [x,y], skull=polar(hip,poised ? 154 : 146+5*tall,lean);
  const gaze = poised ? -10 + chin*.55 : chin-5*tall;
  const facing = 1 + turn * .07;
  const tucked=v.drawArm ? Math.max(0, (16-v.drawArm[0])/58) : 0;
  const near = offset(hip, 25 + turn * (poised?12:18) - 29*tucked+(poised ? 3 : -5*tall), -69 + turn*4-(poised?1:5*tall), lean);
  const far = offset(hip, 43*tucked + (poised ? -20 : -21+turn*9+11*tall), -67 - turn * 5-(poised?2:5*tall), lean);
  const elbow = polar(near, 72, upper), wrist = polar(elbow, 69, lower);
  const rear = polar(far, 72, counter), free = polar(rear, 66, fold);
  if (v.drawArm) {
    [elbow[0],elbow[1]]=offset(hip,...v.drawArm.slice(0,2));
    [wrist[0],wrist[1]]=offset(hip,...v.drawArm.slice(2));
  }
  const farArm = () => {
    if (v.relaxed) {
      palm(g, rear, free);
      cuff(g, far, rear);
    } else {
      farFist(g, rear, free);
      farSleeve(g, far, rear);
    }
  };
  if (tucked && v.relaxed) {
    rear[0]+=9*tucked;
    free[0]+=11*tucked;
  }
  if (!v.pull && !poised) farArm();
  g.save();
  g.filter='brightness(85%)';
  leg(g, offset(hip, -16 - turn * 7, 39), back, poised);
  g.restore();
  inner(g, offset(hip, 2, 1), tail * .42 + 5, .94, .93);
  leg(g, offset(hip, 16 + turn * 7, 40), front, poised);
  if (poised && !v.relaxed) {
    const flare=Math.min(1,Math.abs(front[0]-back[0])/205);
    const lead = Math.max(front[0],back[0]);
    lap(g,offset(hip,-3,-2),1-lead*.087,-1.09,.96-.085*flare);
    lap(g,offset(hip,-2,-2),11+7*flare+(tail+10)*.28,1.16,.99);
  } else if (v.relaxed) {
    lap(g,offset(hip,-2,-2),-3+tall,-.98,1.045);
    lap(g,offset(hip,-2,-2),4+lean*1.3-9*tall,1.12,1.02);
  } else skirt(g, offset(hip, 2, -3), tail, 1, 1.04);
  if (poised) jacket(g,hip,lean);
  else coat(g, hip, lean - 8 + 7*tall, facing, 1+.05*tall);
  // 衣带下和背光的衣褶补一层淡青墨，顺着腰线淡出，不影响头脸和足下。
  g.save();
  g.globalCompositeOperation='source-atop';
  const wash=g.createLinearGradient(x,y-80,x,y+185);
  wash.addColorStop(0,'rgba(28,113,183,0)');
  wash.addColorStop(.40,poised?'rgba(51,92,110,.18)':'rgba(28,113,183,.30)');
  wash.addColorStop(.74,poised?'rgba(51,92,110,.14)':'rgba(28,113,183,.23)');
  wash.addColorStop(1,'rgba(28,113,183,0)');
  g.fillStyle=wash;
  g.beginPath();
  g.moveTo(x-51,y-80); g.lineTo(x+70,y-80);
  g.lineTo(x+110,y+185); g.lineTo(x-120,y+185);
  g.fill();
  g.restore();
  if (poised && !v.pull) {
    // 远手从衣身后面画入，肤色不能吃到衣襟上的青墨。
    g.save();
    g.globalCompositeOperation='destination-over';
    cuff(g,far,rear);
    if (v.relaxed) palm(g,rear,free);
    else clenched(g,rear,free);
    g.restore();
  }
  if (v.sling) sling(g,hip,'side',lean);
  if (poised) collar(g,hip,skull,lean,gaze,scarf+27);
  else {
    belt(g, hip, -turn * 11 - 5*tall, 1.04);
    head(g, skull, gaze);
    ribbon(g, offset(skull, -17, 9, gaze), scarf);
  }
  if (v.pull) farArm();
  const straight = v.drawArm || Math.abs(upper - lower) < 56;
  if (straight) bracer(g, elbow, wrist);
  else fist(g, elbow, wrist);
  (straight ? shoulder : frontSleeve)(g, near, elbow);
  const pose = points(skull, hip, wrist, elbow, [front.slice(0,2), back.slice(0,2)]);
  pose.bend = elbowBend(near,elbow,wrist);
  pose.off = points(skull, hip, free, rear, []).hand;
  return pose;
}

export const profileParts = { thigh, shin, shoe, bracer, lap, cuff };
