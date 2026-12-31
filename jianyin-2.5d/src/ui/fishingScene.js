// 垂钓使用本地图实景而非另一张卡通图。取景一次，水纹和浮漂按实际水面坐标绘制，不推进世界时间。
import { FISHING_RULE as R } from '../data/fishing.js';
const W=880,H=396;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;

function wetPoints(g,spot) {
  const m=g.map,v=g.view,points=[];
  if(!m.water) return points;
  for(let dz=-13;dz<=13;dz+=.6) for(let dx=-13;dx<=13;dx+=.6) {
    const x=spot.x+dx,z=spot.z+dz,d=Math.hypot(dx,dz);
    if(d>12 || Math.abs(x-m.ox)>m.w/2-1 || Math.abs(z-m.oz)>m.d/2-1) continue;
    if(v.ter.height(x,z)<m.water.y-.24) points.push({x,z,d});
  }
  return points.sort((a,b)=>a.d-b.d);
}

function cropFor(w,h) {
  const width=Math.min(w,h*W/H),height=Math.min(h,w*H/W);
  return {x:(w-width)/2,y:(h-height)/2,w:width,h:height};
}

/** 独立取景后恢复世界镜头，保存的是实际成品渲染结果，不保存玩家位置或资源。 */
export function captureFishingScene(g,spot) {
  const v=g.view,points=wetPoints(g,spot),water=g.map.water?.y??0;
  const snap=document.createElement('canvas');snap.width=W;snap.height=H;
  const sc=snap.getContext('2d'),previous=v.focus.clone();
  const center=points.reduce((best,p)=>Math.abs(p.d-5)<Math.abs(best.d-5)?p:best,points[0]||{x:spot.x,z:spot.z,d:0});
  const p=g.player,near=Math.hypot(p.x-spot.x,p.z-spot.z)<2.5;
  const shore=near?p:{x:spot.x,z:spot.z,gy:v.ground(spot.x,spot.z)};
  const dx=center.x-spot.x,dz=center.z-spot.z,length=Math.hypot(dx,dz)||1;
  let frame=null, project=null, line=null,cast=[],hand=null,tip=null;
  try {
    // 让岸边人物和真实的水域一起进入画面，避免在狭窄河岸把视线移到陆地。
    v.look(mix(spot.x,center.x,.72),Math.max(water,shore.gy??0),mix(spot.z,center.z,.62)-1,0,true);
    v.occlude([p],0,true);g.drawWorld(0);v.render();
    const gl=v.r.domElement,crop=cropFor(v.w,v.h);
    sc.drawImage(gl,crop.x*gl.width/v.w,crop.y*gl.height/v.h,crop.w*gl.width/v.w,crop.h*gl.height/v.h,0,0,W,H);
    // 实景可能因设备失去图形上下文而是一片黑，不能把坏画面当成功。
    const pixel=sc.getImageData(W/2|0,H/2|0,1,1).data;
    if(pixel[0]+pixel[1]+pixel[2]>4) {
      frame=snap;
      project=(x,y,z)=>{const q=v.project(x,y,z);return {x:(q.x-crop.x)*W/crop.w,y:(q.y-crop.y)*H/crop.h};};
      const visible=q=>q.x>24&&q.x<W-24&&q.y>30&&q.y<H-30;
      const wet=(x,z)=>v.ter.height(x,z)<water-.24;
      const candidates=points.map(a=>({...a,...project(a.x,water+.025,a.z),wx:a.x,wz:a.z})).filter(visible);
      // 抛竿距离仅从与岸边相连的水域取，画面上的落点不会跑到岸上。
      const pool=candidates.length?candidates:points.map(a=>({...project(a.x,water+.025,a.z),wx:a.x,wz:a.z,d:a.d}));
      if(pool.length) {
        const ordered=pool.sort((a,b)=>a.d-b.d);
        cast=ordered.slice(Math.floor((ordered.length-1)*.18),Math.max(1,Math.ceil(ordered.length*.82)));
        // 取较中间的水面点，用连续的水面直线表达游鱼来回牵扯。
        const c=pool.reduce((best,q)=>Math.abs(q.d-5)<Math.abs(best.d-5)?q:best,pool[0]);let best=null;
        for(let i=0;i<16;i++){
          const rad=i*Math.PI/16,ux=Math.cos(rad),uz=Math.sin(rad);
          let low=0,high=0;
          for(let n=.5;n<=5;n+=.5){const x=c.wx-n*ux,z=c.wz-n*uz;if(!wet(x,z)||!visible(project(x,water+.025,z)))break;low=n;}
          for(let n=.5;n<=5;n+=.5){const x=c.wx+n*ux,z=c.wz+n*uz;if(!wet(x,z)||!visible(project(x,water+.025,z)))break;high=n;}
          const l=project(c.wx-low*ux,water+.025,c.wz-low*uz),r=project(c.wx+high*ux,water+.025,c.wz+high*uz);
          const score=Math.abs(r.x-l.x)+Math.abs(r.y-l.y)*.25;
          if(!best||score>best.score)best={score,ends:l.x<=r.x?[l,r]:[r,l]};
        }
        line=best?.ends;
      }
      hand=project(shore.x,(shore.gy??v.ground(shore.x,shore.z))+1.05,shore.z);
      tip=project(shore.x+dx/length*2.8,(shore.gy??0)+2.75,shore.z+dz/length*2.8);
    }
  } catch {/* 图形设备临时不可用时保留水面操作，不影响垂钓状态机。 */}
  finally {v.look(previous.x,previous.y,previous.z,0,true);v.occlude([p],0,true);}
  const defaultPoint={x:W*.53,y:H*.52};
  return {frame,cast,line,hand:hand||{x:W*.92,y:H*.78},tip:tip||{x:W*.69,y:H*.32},point(s){
    if(s.phase==='reel'&&line) return {x:mix(line[0].x,line[1].x,s.fishPos/100),y:mix(line[0].y,line[1].y,s.fishPos/100)};
    if(cast.length) {
      // 选一个实际水面点，不能在两个不相邻的水域之间插值。
      return cast[Math.round(clamp(s.castPower/100,0,1)*(cast.length-1))];
    }
    return defaultPoint;
  }};
}

function ellipse(ctx,x,y,rx,ry,col,alpha=1,width=1.5) {
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function paintedWater(ctx) {
  const c=ctx.createLinearGradient(0,0,0,H);c.addColorStop(0,'#91a69c');c.addColorStop(1,'#294d48');ctx.fillStyle=c;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#d1dcc3';ctx.globalAlpha=.18;for(let i=0;i<24;i++){ctx.beginPath();ctx.ellipse((i*91)%W,25+i*15,30+(i%4)*13,3,0,0,Math.PI);ctx.stroke();}ctx.globalAlpha=1;
}
function paintFloat(ctx,x,y,active,t) {
  ctx.save();ctx.translate(x,y);ctx.rotate(active?Math.sin(t*22)*.18:Math.sin(t*2)*.045);
  ctx.shadowColor='rgba(13,27,24,.6)';ctx.shadowBlur=4;
  ctx.lineWidth=1.5;ctx.strokeStyle='#332f29';ctx.fillStyle='#f8efdc';
  ctx.beginPath();ctx.ellipse(0,-6,4.5,10,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.save();ctx.beginPath();ctx.rect(-7,-18,14,13);ctx.clip();ctx.fillStyle='#a9352b';ctx.beginPath();ctx.ellipse(0,-6,4.5,10,0,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.strokeStyle='#dfc798';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(0,-15);ctx.stroke();ctx.restore();
}

/** 实景上只画垂钓必需的线、漂、波纹，不画一堆仪表或遮挡景色。 */
export class FishingScene {
  constructor(g,spot,cv) {
    this.bg=captureFishingScene(g,spot);cv.dataset.scene=this.bg.frame?'world':'fallback';this.ctx=cv.getContext('2d');
    const dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=W*dpr;cv.height=H*dpr;this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.t=0;this.ripples=[];this.lastWave=0;this.phase='cast';this.caughtAt=0;
  }
  draw(s,dt) {
    const ctx=this.ctx,bg=this.bg;this.t+=dt;
    if(bg.frame)ctx.drawImage(bg.frame,0,0,W,H);else paintedWater(ctx);
    // 淡色边缘为白色鱼线和鱼漂留对比度；不把整个场景压成一片黑。
    const shade=ctx.createRadialGradient(W*.5,H*.45,W*.13,W*.5,H*.5,W*.64);
    shade.addColorStop(0,'rgba(19,32,26,0)');shade.addColorStop(1,'rgba(15,30,25,.27)');ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
    let q=bg.point(s), x=clamp(q.x,20,W-20),y=clamp(q.y,20,H-20);
    const active=s.phase==='bite'||s.surging, reel=s.phase==='reel', ready=s.stunT>0;
    const shift=active?Math.sin(this.t*24)*3:Math.sin(this.t*3)*1.3;
    y+=s.phase==='bite'?5:shift;
    const {hand,tip}=bg,tension=clamp(s.tension/100,0,1);
    const tx=tip.x+(reel?Math.sin(this.t*4)*3*tension:0),ty=tip.y+(reel?tension*12:0);
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#433023';ctx.lineWidth=3.2;
    ctx.beginPath();ctx.moveTo(hand.x,hand.y);ctx.quadraticCurveTo(mix(hand.x,tx,.66),mix(hand.y,ty,.66)-16,tx,ty);ctx.stroke();
    ctx.lineWidth=1;ctx.strokeStyle='#ddc18a';ctx.stroke();ctx.restore();
    if(!s.done&&s.phase!=='cast'){
      ctx.strokeStyle=tension>.70?'#a73528':'#fff8df';ctx.lineWidth=tension>.70?1.9:1.3;
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(mix(tx,x,.54),mix(ty,y,.54)+(reel?4:16),x,y-9);ctx.stroke();
    }
    if(this.phase!==s.phase){this.phase=s.phase;this.lastWave=-1;if(s.done)this.caughtAt=this.t;}
    if(!s.done&&s.phase!=='cast' && this.t-this.lastWave>(active?.22:.70)){
      this.ripples.push({x,y,t:0,c:ready?'#ffe3a2':active?'#ffdf9b':'#f7f3dc'});this.lastWave=this.t;
    }
    for(const r of this.ripples){r.t+=dt;ellipse(ctx,r.x,r.y,8+r.t*44,3+r.t*14,r.c,(1-r.t)*.75,active?2:1.3);}
    this.ripples=this.ripples.filter(r=>r.t<1);
    if(!s.done&&s.phase!=='cast') {
      if(reel||s.phase==='bite'){
        // 轻淡鱼影贴着水面，让实际水景仍为主体。
        ctx.save();ctx.translate(x,y+11);ctx.globalAlpha=.48;ctx.fillStyle=ready?'#78582b':'#193b33';
        if(s.fishVel<0)ctx.scale(-1,1);ctx.beginPath();ctx.ellipse(0,0,12,4.5,-.12,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-19,-5+shift);ctx.lineTo(-17,4+shift);ctx.closePath();ctx.fill();ctx.restore();
      }
      paintFloat(ctx,x,y,active,this.t);
    }
    if(s.phase==='bite')ellipse(ctx,x,y-5,18+20*clamp(s.biteT/R.biteWindow,0,1),18+20*clamp(s.biteT/R.biteWindow,0,1),'#ffe5a4',.95,2.5);
    if(s.joltFx>0)ellipse(ctx,x,y,12+(1-s.joltFx)*60,5+(1-s.joltFx)*16,'#fff3b9',s.joltFx,2.5);
    if(s.phase==='caught'&&this.t-this.caughtAt<1)ellipse(ctx,x,y,12+(this.t-this.caughtAt)*50,4+(this.t-this.caughtAt)*18,'#f8efd0',1-(this.t-this.caughtAt),2);
  }
}
