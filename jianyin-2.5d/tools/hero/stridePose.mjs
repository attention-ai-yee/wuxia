import { PITCH } from '../../src/engine/common.js';
import { DETAIL, FOOTWORK, STRIDE } from '../../src/data/hero-motion.js';
import { angle, clamp, length, lerp, offset, polar, rad } from './parts.mjs';

const tau=2*Math.PI, slope=Math.sin(PITCH)/.93;
const diagonal=Math.SQRT1_2;
const headings={
  side:[1,0], front:[0,1], back:[0,-1], away:[diagonal,-diagonal], toward:[diagonal,diagonal],
};

// 脚掌与膝盖分开定时。承重中段膝盖伸展，脚离地后才明显屈膝。
function curve(a,b,t) {
  const u=clamp(t,0,1);
  return lerp(a,b,u*u*(3-2*u));
}

function footAt(index,run) {
  const down=STRIDE.support[run];
  const rate=DETAIL.length[run]/STRIDE.count;
  const half=down*rate*.5, offset=DETAIL.trail[run];
  const k=FOOTWORK.keys[run];
  if (index<=down) {
    const t=index/down;
    const pitch=curve(-2,0,t/.12)+curve(0,k.heel,(t-.79)/.21);
    const flex=k.land+curve(0,k.cushion-k.land,t/.18)
      +curve(0,k.tall-k.cushion,(t-.18)/.35)+curve(0,k.push-k.tall,(t-.68)/.32);
    return {d:half-index*rate-offset,lift:0,pitch,flex};
  }
  const n=STRIDE.count-down, t=(index-down)/n;
  // 离地和落地两端接上反向步速，靴底不能在地上蹭回去。
  const ramp=run?.12:.112, end=-n*rate;
  const middle=(2*half-ramp*end)/(1-ramp);
  const distance=u=>u<ramp ? end*u+(middle-end)*u*u/(2*ramp) : middle*u+(end-middle)*ramp*.5;
  const d=t<.5 ? distance(t)-half : half-distance(1-t);
  const lift=k.lift*Math.sin(t*Math.PI)**2*(1+.42*Math.cos(t*Math.PI));
  const pitch=curve(k.heel,k.toe,t/.21)+curve(0,-k.toe-2,(t-.21)/.48);
  const flex=curve(k.push,k.fold,t/.34)+curve(0,k.land-k.fold,(t-.34)/.55);
  return {d:d-offset,lift,pitch,flex};
}

// 先在行进方向求屈膝，再沿画面中的胯和同侧靴口连线定膝。
// 前后行走时屈膝只改变进深，不能把膝盖推向另一条腿。
function kneeAt(top, ankle, travel, drop, flex, x, z) {
  const {thigh,shin}=FOOTWORK;
  const a=flex*rad, c=Math.cos(a);
  const chord2=thigh*thigh+shin*shin+2*thigh*shin*c;
  const t=thigh*(thigh+shin*c)/chord2;
  const normal=thigh*shin*Math.sin(a)/chord2;
  return [
    lerp(top[0],ankle[0],t)+normal*drop*x,
    lerp(top[1],ankle[1],t)+normal*(drop*z*slope-travel),
  ];
}

// 后跟先碰地、前掌最后离地。固定受力点转动整只靴子，靴口随脚掌走。
function footPivot(sole, pitch, x, z, idle, reach) {
  if (idle) return [sole[0]-2*x,sole[1]-30];
  if (!x) return [sole[0],sole[1]-(z>0?36:32)-reach*2];
  const h=z===0?32:z<0?35:30;
  const bearing=pitch>0 ? (z===0?34:27) : -11;
  const a=pitch*rad;
  return [
    sole[0]-2*x+bearing*(1-Math.cos(a))+h*Math.sin(a),
    sole[1]-h*Math.cos(a)-bearing*Math.sin(a),
  ];
}

// 先在行进方向上求骨架。落脚、膝盖和肩肘分别投影，衣和靴按自身厚度绘制。
export function stridePose(direction,run,index,held,idle=false,reverse=false) {
  const [x,z]=headings[direction];
  const broadside=direction==='side', depth=x===0;
  const back=z<0, front=z>0;
  const phase=index*tau/STRIDE.count;
  const wave=idle?0:Math.cos(phase-.12);
  const dip=idle?0:Math.sin(phase*2+DETAIL.beat[run]);
  const lateral=idle?0:Math.sin(phase+.28)*(run?5.3:4.4);
  const hip=[(idle?0:2.4*x*Math.sin(2*phase-.2))-z*lateral,
    (idle?203:run?217:208)+(idle?0:Math.abs(z)*(run?8:4))+DETAIL.bob[run]*dip];
  const lean=idle?0:x*(run?8.3+1.05*Math.sin(2*phase-.5):2.75+.43*Math.sin(2*phase-.7));
  const skull=polar(hip, (broadside?153:147)-(run?2:0),lean);
  const shift=(run?9:5)*wave;
  const stepWidth=idle?27:depth?25:run?14:17;
  function leg(side) {
    const near=side>0;
    const at=(index+(near?0:8))%16;
    const rest=broadside?(reverse?-36:36):back?12:-12;
    const pose=idle ? {d:side*rest,pitch:0,lift:0,flex:0} : footAt(at,run);
    const {d,pitch,lift}=pose;
    const along=side*(idle?0:(run?10:6))*wave;
    const lane=side*(depth&&idle?29:stepWidth);
    const strideDepth=z*d+(broadside?0:x*lane);
    const ground=(broadside?(near?499:494):496)+strideDepth*slope;
    const anklePitch=depth ? 0 : pitch;
    const sole=[x*d-z*lane,ground-lift];
    const top=offset(hip,along*x-z*side*21,44+side*2*wave);
    const reach=depth&&!idle ? Math.max(0,z*d/120) : 0;
    const ankle=footPivot(sole,anklePitch,x,z,idle,reach);
    const travel=d-along+ankle[0]-sole[0];
    const drop=ankle[1]-top[1]-strideDepth*slope;
    const knee=idle ? [d*.56*x-z*side*21,361+(z*d*.56+(broadside?0:x*side*21))*slope] :
      kneeAt(top,ankle,travel,drop,pose.flex,x,z);
    knee[1]+=reach*12;
    return {side,sole,ankle,knee,top,lift,pitch:anklePitch,d};
  }

  function arm(side) {
    const armed=held&&side===1;
    const twist=-side*shift;
    const span=broadside?side*19:-z*side*(depth?42:55);
    const shoulder=offset(hip,span+twist*x,-75+z*twist*.29+side*wave*(run?2.6:1.5),lean);
    const swing=idle?0:-side*Math.cos(phase-.16);
    let high=(run?-12:-4)+(run?23:16)*swing;
    let low=high+(run?53+7*Math.sin(phase)*side:12+2*Math.sin(phase)*side);
    if (idle) {high=-2;low=4;}
    if (armed) {
      high=(front?-4:idle?12:run?12:8)+swing*(run?9:5);
      low=high+(idle?9:run?26:12);
    }
    const limb=(base,len,angle,spread,upper=false)=>{
      const advance=len*Math.sin(angle*rad)*(broadside || armed ? 1 : .87);
      const drop=len*Math.cos(angle*rad);
      const f=upper ? Math.max(54,Math.min(74,drop+z*advance*slope*.22)) :
        Math.max(39,Math.min(71,drop+z*advance*slope*.32));
      return offset(base,advance*x-z*side*spread,x===1 ? drop : f);
    };
    if (depth && !idle) {
      // 迎面过步时臂摆主要体现在肘的开合和掌心的高低，手不能缩进袖中。
      const outside=-z*side;
      const push=(swing+1)/2;
      const reach=armed?.28:1;
      const elbow=offset(shoulder,outside*(12+(run?7:2)*(1-push)),
        68-Math.abs(swing)*(run?13:5)*reach);
      const across=armed?17:(run ? 7-25*push : 7-14*push);
      const drop=armed? (run?48:58)-4*swing : (run?49-13*swing:62-6*swing);
      const hand=offset(elbow,outside*across,drop);
      return {shoulder,elbow,hand,side,swing,armed};
    }
    const elbow=limb(shoulder,71,high,armed?15:11,true);
    const hand=limb(elbow,67,low,armed?18:(4-6*swing));
    return {shoulder,elbow,hand,side,swing,armed};
  }

  return {direction,x,z,depth,back,front,broadside,held,run,idle,hip,skull,lean,wave,phase,dip,
    near:leg(1),far:leg(-1),right:arm(1),left:arm(-1)};
}

// 在关节上接步。肘腕沿角度的短弧转，不能在屏幕上叠两张半透明的人。
export function changePace(dir,phase,held,rest) {
  const slowing=rest>0, t=slowing?rest:.5;
  const reverse=phase>4 && phase<12;
  const a=stridePose(dir,0,phase,held);
  const b=stridePose(dir,slowing?0:1,phase,held,slowing,reverse);
  const mix=(x,y)=>lerp(x,y,t);
  const point=(x,y)=>[mix(x[0],y[0]),mix(x[1],y[1])];
  function segment(root,u,v,p,q) {
    const first=angle(u,v), delta=(angle(p,q)-first)*rad;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))/rad;
    return polar(root,mix(length(u,v),length(p,q)),first+turn*t);
  }
  function hand(x,y) {
    const shoulder=point(x.shoulder,y.shoulder);
    const elbow=segment(shoulder,x.shoulder,x.elbow,y.shoulder,y.elbow);
    const hand=segment(elbow,x.elbow,x.hand,y.elbow,y.hand);
    return {...x,shoulder,elbow,hand};
  }
  function leg(x,y) {
    const ankle=point(x.ankle,y.ankle), top=point(x.top,y.top);
    return {...x,ankle,top,knee:point(x.knee,y.knee),sole:point(x.sole,y.sole),
      pitch:mix(x.pitch,y.pitch),lift:mix(x.lift,y.lift),d:mix(x.d,y.d)};
  }
  return {
    ...a,run:slowing?0:t,rest,hip:point(a.hip,b.hip),skull:point(a.skull,b.skull),
    wave:mix(a.wave,b.wave),lean:mix(a.lean,b.lean),
    left:hand(a.left,b.left),right:hand(a.right,b.right),
    near:leg(a.near,b.near),far:leg(a.far,b.far),
  };
}
