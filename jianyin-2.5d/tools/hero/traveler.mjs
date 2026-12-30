import { profileParts as side } from './side.mjs';
import { depthParts as depth } from './depth.mjs';
import { collar, jacket, clenched } from './bearing.mjs';
import { points, offset, elbowBend, source } from './parts.mjs';
import { stridePose, changePace } from './stridePose.mjs';
import { sling } from './sling.mjs';

const idle=await source('shen');
const boot=idle([289,455],'268,436 302,441 302,458 351,459 348,508 267,507');
const frontal=await source('walk');
const rear=await source('walk',0,1);
const chestPanel=frontal([302,193],'267,195 301,195 305,253 292,395 273,395 242,390 226,374 253,284 262,212');
const rearSkirt=rear([291,191],'268,190 317,190 332,244 342,342 341,391 315,405 279,405 244,399 246,355 257,283');
const rightSleeve = idle([295,143],'279,130 306,112 326,133 321,164 343,187 336,227 305,232 281,195 273,162',[314,206]);

function paintLeg(g,p,leg) {
  const {knee,ankle,top,side:s,pitch}=leg;
  if(p.depth) {
    const sign=p.back?s:-s;
    const reach=p.idle ? 0 : Math.max(0,(leg.d*(p.back?-1:1)-38)/82);
    depth.thigh(g,top,knee,sign*(1.04+reach*.06));
    depth.calf(g,knee,ankle,sign*(1.18+reach*.14));
    const shoe=p.back?depth.heel:depth.boot;
    const scale=p.idle?1.12:1.16+.08*reach;
    shoe(g,ankle,sign*(p.back?3:-5),sign*scale,.98+.07*reach);
  } else {
    side.thigh(g,top,knee,.91);
    side.shin(g,knee,ankle,p.broadside?1.04:1.1);
    if(p.broadside) side.shoe(g,ankle,pitch,.98,.99);
    else if (p.back) boot(g,ankle,pitch-(p.idle?6:1),.9,.96);
    else depth.halfToe(g,ankle,pitch+(p.idle?5:0),1.06,.98);
  }
}

function paintArm(g,p,arm) {
  const {shoulder,elbow,hand,side:s,armed}=arm;
  if(armed) clenched(g,elbow,hand);
  else if (p.front && !p.run) depth.wrist(g,elbow,hand,s);
  else if (p.back && !p.run) depth.glove(g,elbow,hand,-s);
  else if (p.broadside && !p.run) depth.wrist(g,elbow,hand,-s);
  else side.bracer(g,elbow,hand,.96);
  if(p.broadside) {
    if(s===1) rightSleeve(g,shoulder,elbow,1.025);
    else side.cuff(g,shoulder,elbow);
  } else if(p.front) depth.upper(g,shoulder,elbow,s);
  else depth.sleeve(g,shoulder,elbow,s);
}

function paintRobe(g,p){
  const {x,hip,run,idle,back,front,broadside,wave,phase}=p;
  const spread=idle?0:Math.abs(p.near.d-p.far.d)/215;
  const motion=idle ? 0 : 1-(p.rest||0);
  const drape=1-motion*(.038+.052*run+spread*(.024+.032*run));
  const trail=motion*x*(4+8*run+2.6*Math.sin(2*phase-1.1));
  const fold=motion*Math.sin(phase-.63)*(3+3*run);
  if(broadside) {
    side.lap(g,offset(hip,-2,-2),-2-7*spread,-1.02,drape);
    side.lap(g,offset(hip,-2,-2),-3+trail+fold*.46,1.12,drape+.038);
  } else if(p.depth) {
    const sway=wave*(run?5:3.5);
    if (back) {
      rearSkirt(g,hip,2-fold*.4,1.15,drape+.025-.028*wave);
      rearSkirt(g,hip,-2+fold*.6,-1.14,drape+.015+.028*wave);
    } else {
      chestPanel(g,hip,-2-spread*3+sway,-1.06,drape+.032-.046*wave);
      chestPanel(g,hip,2+spread*3+sway,1.06,drape+.032+.046*wave);
    }
  } else if(back) {
    if (idle || p.rest>=.5) {
      rearSkirt(g,hip,fold*.2-6*spread,-1.08,drape);
      rearSkirt(g,hip,fold*.2+5*spread,1.1,drape);
    } else {
      rearSkirt(g,hip,trail*.31-7*spread,-1.18,drape);
      depth.flap(g,hip,-16+trail+fold*.52,1.02,drape*1.045);
    }
  } else if(front) {
    const fan=idle?1:3+spread*(run?8:5);
    chestPanel(g,offset(hip,0,-1),-fan+fold*.35+trail*.22,-1,drape);
    chestPanel(g,offset(hip,0,-1),fan+fold*.35+trail*.72,1.05,drape*1.02);
  }
}

function chest(g,p) {
  const {broadside,hip,lean,skull,held,back,wave,run,phase,idle}=p;
  const draw=!held;
  const breeze=idle?0:(1-(p.rest||0))*(12+12*run+Math.sin(phase*2-1.4)*(3+3*run));
  if(broadside){
    jacket(g,hip,lean);
    if(draw)sling(g,hip,'side',lean);
    collar(g,hip,skull,lean,-10+lean*.26,breeze);
    return;
  }
  const b=+back, turn=lean+wave*(1.3+.8*run);
  depth.torso[b](g,hip,turn,p.depth?1.02:.965,1.105);
  if(draw) {
    g.save(); g.translate(...hip); g.scale(.84,1); sling(g,[0,0],back?'back':'front',lean);
    g.restore();
  }
  depth.belt[b](g,hip,lean-wave*(run?4:2));
  const gaze=(back?-7:-6)+lean*.38;
  depth.head[b](g,skull,gaze);
  depth.hair[b](g,offset(skull,back?-11:-17,-7,gaze),-6+breeze,.99);
  if(back)depth.tail(g,offset(skull,-7,2,gaze),breeze+.6*lean);
}

export function traveler(g,dir,run,index,held,idle=false,reverse=false,transfer){
  const p=transfer===undefined ? stridePose(dir,+run,index,held,idle,reverse) :
    changePace(dir,index,held,transfer);
  const {hip,skull,near,far,right,left}=p;
  g.save();
  g.filter='brightness(88%)';
  if (!p.depth||p.back) paintArm(g,p,left);
  if (p.depth&&p.back&&!p.held) paintArm(g,p,right);
  paintLeg(g,p,far);
  g.restore();
  depth.lining(g,hip,p.x*p.run*5,.91,.88-.1*p.run);
  paintLeg(g,p,near);
  paintRobe(g,p);
  chest(g,p);
  if(p.depth&&p.front) paintArm(g,p,left);
  if(!p.depth||p.front||p.held) paintArm(g,p,right);
  const legs=p.depth?[far,near]:[near,far];
  const pose=points(skull,hip,right.hand,right.elbow,legs.map(a=>a.sole));
  pose.bend=elbowBend(right.shoulder,right.elbow,right.hand);
  pose.air=legs.map(a=>Math.round(a.lift*10)/10);
  pose.knees=legs.flatMap(a=>a.knee.map(v=>Math.round(v*10)/10));
  return pose;
}
